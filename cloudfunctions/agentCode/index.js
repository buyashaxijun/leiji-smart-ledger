/**
 * 第 23 轮：**代理码**（挂在代理上的一个码）——独立云函数，别家不受影响。
 *
 * 口径（需求方 2026-10-02，`docs/76` §十四）：
 *   · 一个代理一个码；磊城 = `ZZZZZZ`（**永不过期**），其余代理由后端随机发 **6 位数字**、默认 **30 天**；
 *   · 码的生成 / 续期 / 停用**只在后端**（平台超管名单，写在云函数内）——**不做超管页面**；
 *   · 用户扫码只**自动填码**，点确认才 `bind`（写 `users.tenant_id`，留痕）；
 *   · 换代理 = 用户申请 → **目标代理的 admin** 接受（`acceptChange`）才生效，历史单据一字不动。
 *   · 旧的"门店码 / `?t=&s=` / 选店页"已停用，本函数不碰 `stores`。
 */
'use strict';

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const crypto = require('crypto');
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');
const legacyBridge = require('./lib/legacy-bridge');

const COLLECTION_USERS = 'users';
const COLLECTION_CODES = 'agent_codes';

const TENANT_NAMES = { leicheng: '莆田', yincheng: '银城' };
const DEFAULT_TENANT = 'leicheng';
const DEFAULT_DAYS = 30;
const CODE_RE = /^[A-Z0-9]{6}$/;
const LOG_MAX = 20;
const PLAN_LIMITS = Object.freeze({ free: 10, premium: 100, supreme: 1000 });
const PLAN_NAMES = Object.freeze({ free: '免费版', premium: '初级会员', supreme: '高级会员' });

/* ===================== B03：推广签名（receipt-B03-start-addendum 裁定4） =====================
 * REFERRAL_TOKEN_SECRET（环境变量；不入库、不下发、不进日志/错误/响应）。
 * token = 'ref_' + base64url(JSON payload) + '.' + base64url(HMAC-SHA256 截 16B)；
 * 域分离 'b03.referral|'；载荷 {v,tenantId,salesMemberId,issuedAt,expiresAt}；
 * 校验＝恒时比较＋过期拒绝＋版本拒绝＋租户/成员有效性复核。
 * TTL 为工程默认，随部署授权冻结（离线断言只要求含 expired 负例）。
 */
const REFERRAL_DOMAIN = 'b03.referral|';
const REFERRAL_SCENE_DOMAIN = 'b03.referral.scene|';
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const REFERRAL_SCENE_RE = /^v1[A-Za-z0-9_-]{16}$/;

let referralSecret = process.env.REFERRAL_TOKEN_SECRET || '';

function refB64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function refUnb64url(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64');
}

function refSign(payloadText) {
  return refB64url(crypto.createHmac('sha256', Buffer.from(String(referralSecret), 'utf8'))
    .update(REFERRAL_DOMAIN + payloadText, 'utf8').digest().slice(0, 16));
}

function buildReferralToken(payload) {
  const text = JSON.stringify(payload);
  return 'ref_' + refB64url(text) + '.' + refSign(text);
}

function buildReferralSceneRef(tenantId, salesMemberId) {
  const digest = crypto.createHmac('sha256', Buffer.from(String(referralSecret), 'utf8'))
    .update(REFERRAL_SCENE_DOMAIN + String(tenantId) + '\0' + String(salesMemberId), 'utf8')
    .digest().slice(0, 12);
  return 'v1' + refB64url(digest);
}

function sameSceneRef(left, right) {
  const a = Buffer.from(String(left || ''), 'utf8');
  const b = Buffer.from(String(right || ''), 'utf8');
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

async function verifyReferralSceneRef(sceneRef, tenantId) {
  if (!referralSecret) return { ok: false, code: 'INTERNAL', message: '服务暂未配置完成，请稍后重试' };
  if (typeof sceneRef !== 'string' || !REFERRAL_SCENE_RE.test(sceneRef)) {
    return { ok: false, code: 'INVALID_PARAM', message: '推广二维码无效' };
  }
  const rows = await contextV2.scan(db, 'tenant_memberships', { tenantId: String(tenantId), role: 'sales' });
  const member = rows.filter(function (row) {
    return row && row.deleted !== true && row.isActive !== false &&
      sameSceneRef(buildReferralSceneRef(tenantId, row.memberId), sceneRef);
  })[0] || null;
  if (!member) return { ok: false, code: 'INVALID_PARAM', message: '推广业务员不可用' };
  return { ok: true, member: member };
}

/** 校验 token：签名/版本/过期/租户一致；成员有效性由调用方再查（async 版见 verifyReferralToken）。 */
function decodeReferralToken(token) {
  if (typeof token !== 'string' || token.indexOf('ref_') !== 0) return null;
  const body = token.slice(4);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  const text = refUnb64url(body.slice(0, dot)).toString('utf8');
  const expected = refSign(text);
  const actual = body.slice(dot + 1);
  if (expected.length !== actual.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) return null;
  let payload;
  try {
    payload = JSON.parse(text);
  } catch (err) {
    return null;
  }
  if (!payload || payload.v !== 1) return null;
  return payload;
}

/** bind 侧完整校验：验签 → 版本/过期 → 租户一致 → 目标为在职 sales。返回 {ok} 或 {ok:false,code,message}。 */
async function verifyReferralToken(token, tenantId) {
  if (!referralSecret) return { ok: false, code: 'INTERNAL', message: '服务暂未配置完成，请稍后重试' };
  const payload = decodeReferralToken(token);
  if (!payload) return { ok: false, code: 'FORBIDDEN', message: '推广凭证无效' };
  const expiresAt = new Date(payload.expiresAt).getTime();
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return { ok: false, code: 'FORBIDDEN', message: '推广凭证已过期' };
  }
  if (String(payload.tenantId || '') !== String(tenantId)) {
    return { ok: false, code: 'FORBIDDEN', message: '推广凭证不属于该代理' };
  }
  const res = await db.collection('tenant_memberships').where({ memberId: String(payload.salesMemberId || '') }).limit(1).get().catch(() => null);
  const member = (res && res.data && res.data[0]) || null;
  if (!member || String(member.tenantId || '') !== String(tenantId) ||
      String(member.role || '') !== 'sales' || member.isActive === false) {
    return { ok: false, code: 'INVALID_PARAM', message: '推广业务员不可用' };
  }
  return { ok: true, payload: payload };
}

/* ===================== B03：V2 referralCode（schemaVersion 2 ＋ contextToken） ===================== */

const REFERRAL_RESERVED = contextV2.reservedFields;

async function refGetDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(() => null);
  return (res && res.data) || null;
}

async function refGetFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function handleReferralCode(event) {
  const requestId = 'ac-' + crypto.randomBytes(8).toString('hex');
  const failV2 = function (code, retryable, message) {
    return { code: code, message: message || code, requestId: requestId, retryable: !!retryable };
  };
  try {
    if (!event || typeof event !== 'object' || event.schemaVersion !== 2) return failV2('INVALID_PARAM', false);
    for (let i = 0; i < REFERRAL_RESERVED.length; i += 1) {
      if (event[REFERRAL_RESERVED[i]] !== undefined) return failV2('INVALID_PARAM', false);
    }
    const extra = contextV2.invalidFields(event, ['contextToken']);
    if (extra.length) return failV2('INVALID_PARAM', false);
    if (!(typeof event.contextToken === 'string' && contextV2.isValidTokenFormat(event.contextToken))) {
      return failV2('CONTEXT_EXPIRED', false);
    }
    const record = await refGetFirst('account_sessions', { kind: 'context', tokenHash: contextV2.hashToken(event.contextToken) });
    if (!record) return failV2('CONTEXT_EXPIRED', false);
    const account = await refGetDoc('accounts', record.accountId);
    const membership = record.identity === contextV2.constants.IDENTITY_USER
      ? await refGetFirst('tenant_memberships', { memberId: record.memberId })
      : null;
    const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
      ? await refGetFirst('owner_entitlements', { accountId: record.accountId, tenantId: record.tenantId })
      : null;
    const verdict = contextV2.verifyContextRecord({
      record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
    });
    if (!verdict.ok) return failV2('CONTEXT_EXPIRED', false);
    if (!(verdict.identity === 'user' && verdict.role === 'sales')) return failV2('FORBIDDEN', false);
    if (!referralSecret) return failV2('SECRET_UNAVAILABLE', true, '服务暂未配置完成，请稍后重试');
    const view = await currentCodeOf(verdict.tenantId);
    if (!view || !view.code) return failV2('NOT_FOUND', false, '本代理还没有公开码');
    const now = Date.now();
    const payload = {
      v: 1,
      tenantId: verdict.tenantId,
      salesMemberId: String(verdict.memberId || ''),
      issuedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + REFERRAL_TTL_MS).toISOString(),
    };
    const salesRef = buildReferralSceneRef(verdict.tenantId, verdict.memberId);
    let qrFileId = null;
    try {
      const image = await cloud.openapi.wxacode.getUnlimited({
        scene: 'c=' + String(view.code) + '&s=' + salesRef,
        page: 'pages/index/index',
        checkPath: false,
        envVersion: 'trial',
        width: 430,
      });
      if (image && image.buffer) qrFileId = 'data:image/png;base64,' + image.buffer.toString('base64');
    } catch (_) {
      qrFileId = null;
    }
    return {
      code: 0,
      data: {
        publicCode: String(view.code),
        referralToken: buildReferralToken(payload),
        qrFileId: qrFileId,
      },
    };
  } catch (err) {
    console.error('[agentCode] referralCode 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return failV2('RETRYABLE', true, '服务暂时不可用，请稍后重试');
  }
}

function expiryText(row) {
  const end = Number(row.periodEndAt);
  if (row.planCode === 'free' || !Number.isSafeInteger(end) || end <= 0 || end > 8640000000000000 - 28800000) return '';
  return new Date(end + 28800000).toISOString().slice(0, 19).replace('T', ' ');
}

function effectiveSubscription(row, now) {
  if (!row || !PLAN_LIMITS[row.planCode]) return null;
  const expired = row.planCode !== 'free' && Number(row.periodEndAt) > 0 && Number(row.periodEndAt) <= now;
  const planCode = expired ? 'free' : row.planCode;
  const memberLimit = PLAN_LIMITS[planCode];
  const activeMemberCount = Number.isSafeInteger(row.activeMemberCount) && row.activeMemberCount >= 0 ? row.activeMemberCount : 0;
  return {
    planCode: planCode,
    planName: PLAN_NAMES[planCode],
    memberLimit: memberLimit,
    activeMemberCount: activeMemberCount,
    remaining: Math.max(0, memberLimit - activeMemberCount),
    expiryText: expiryText(row),
    expiredPaidPlan: expired ? row.planCode : null,
    periodStartAt: row.periodStartAt || null,
    periodEndAt: row.periodEndAt || null,
    status: expired ? 'expired' : row.status || 'active',
    upgradeAvailable: false,
    version: contextV2.version(row.version),
  };
}

async function handlePlanStatus(event) {
  const requestId = 'plan-' + crypto.randomBytes(8).toString('hex');
  const failV2 = function (code, message) {
    return { code: code, message: message || code, requestId: requestId, retryable: false };
  };
  try {
    if (!event || event.schemaVersion !== 2 || contextV2.invalidFields(event, ['contextToken']).length ||
        typeof event.contextToken !== 'string' || !contextV2.isValidTokenFormat(event.contextToken)) return failV2('INVALID_PARAM');
    const record = await refGetFirst('account_sessions', { kind: 'context', tokenHash: contextV2.hashToken(event.contextToken) });
    const account = record && await refGetDoc('accounts', record.accountId);
    const membership = record && record.identity === contextV2.constants.IDENTITY_USER
      ? await refGetFirst('tenant_memberships', { memberId: record.memberId }) : null;
    const entitlement = record && record.identity === contextV2.constants.IDENTITY_OWNER
      ? await refGetFirst('owner_entitlements', { accountId: record.accountId, tenantId: record.tenantId }) : null;
    const verdict = contextV2.verifyContextRecord({ record, account, membership, entitlement, now: Date.now() });
    if (!verdict.ok) return failV2('CONTEXT_EXPIRED');
    if (verdict.identity !== 'owner' || verdict.role !== 'admin') return failV2('FORBIDDEN');
    const tenantId = verdict.tenantId;
    const code = await currentCodeOf(tenantId);
    const subscription = await refGetDoc('tenant_subscriptions', tenantId);
    return {
      code: 0,
      data: {
        tenantId: tenantId,
        code: code || null,
        plan: effectiveSubscription(subscription, Date.now()),
        subscriptionRequired: !subscription,
      },
    };
  } catch (_) {
    return failV2('RETRYABLE', '服务暂时不可用，请稍后重试');
  }
}

// ⚠️ B0 契约（自检第 5 项）：**云函数里不许写 openid 管理员名单** —— 超管身份单一来源于
//    `users.platform_admin === true`（需求方 2026-10-02：超管只做兜底/备份，**不铺页面**；
//    开关在控制台给用户记录加一个字段即可）。

const ok = (data) => ({ ok: true, data });
const fail = (code, message) => ({ ok: false, code, message });

function tenantName(tenantId) {
  return TENANT_NAMES[tenantId] || ''; // never expose an internal tenant id as a display name
}

function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

function isPlatformAdmin(user) {
  return !!(user && user.platform_admin === true);
}

/** 找码：返回 { row, expired, expiresAt } 或 null（不存在 / 已停用 / 格式不对） */
async function findCode(raw) {
  const code = normalizeCode(raw);
  if (!CODE_RE.test(code)) return null;
  const res = await db
    .collection(COLLECTION_CODES)
    .where({ code: code, active: _.neq(false) })
    .limit(1)
    .get()
    .catch(() => null);
  const row = res && res.data && res.data[0];
  if (!row) return null;
  const exp = row.expires_at ? new Date(row.expires_at).getTime() : 0;
  return { row: row, code: code, expired: exp > 0 && exp <= Date.now(), expiresAt: row.expires_at || null };
}

function codeView(found) {
  if (!found) return { valid: false, reason: 'NOT_FOUND' };
  const base = {
    code: found.code,
    tenantId: found.row.tenant_id,
    tenantName: tenantName(found.row.tenant_id),
    expiresAt: found.expiresAt,
  };
  if (found.expired) return Object.assign({ valid: false, reason: 'EXPIRED' }, base);
  return Object.assign({ valid: true, reason: '' }, base);
}

/** 当前调用者（openid + users 文档） */
async function callerInfo() {
  const openid = cloud.getWXContext().OPENID;
  const res = await db.collection(COLLECTION_USERS).where({ _openid: openid }).limit(1).get().catch(() => null);
  return { openid: openid, user: (res && res.data && res.data[0]) || null };
}

/** 某代理当前生效的那个码（磊城 = ZZZZZZ，永不过期） */
async function currentCodeOf(tenantId) {
  const res = await db
    .collection(COLLECTION_CODES)
    .where({ tenant_id: tenantId, active: _.neq(false) })
    .limit(20)
    .get()
    .catch(() => null);
  const rows = (res && res.data) || [];
  if (!rows.length) return null;
  const now = Date.now();
  const alive = rows.filter((row) => !row.expires_at || new Date(row.expires_at).getTime() > now);
  const row = alive[0] || rows[0];
  const exp = row.expires_at ? new Date(row.expires_at).getTime() : 0;
  return {
    code: row.code,
    expiresAt: row.expires_at || null,
    infinite: !row.expires_at,
    expired: exp > 0 && exp <= now,
    daysLeft: exp ? Math.max(0, Math.ceil((exp - now) / 86400000)) : null,
  };
}

/** 随机 6 位数字，全局唯一（不复用历史码） */
async function nextRandomCode() {
  for (let i = 0; i < 12; i += 1) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    const hit = await db.collection(COLLECTION_CODES).where({ code: candidate }).limit(1).get().catch(() => null);
    if (!hit || !hit.data || !hit.data.length) return candidate;
  }
  return null;
}

// Each deployed function owns its target check; no cross-function require.
function bindingDraft(account, context) {
  const required = account.onboardingRevision === 1 || !!account.onboarding || account.initialIdentity === 'owner' ||
    !!(context && context.identityScope && context.identityScope.selectedIdentity === 'owner');
  if (!required) return null; // unmarked pre-R4 original identity flow
  const user = account.onboarding && account.onboarding.user, draft = user && user.serviceDraft;
  const completed = !!user && Number.isSafeInteger(user.profileCompletedAt) && user.profileCompletedAt > 0;
  const deferred = !!user && Number.isSafeInteger(user.profileDeferredAt) && user.profileDeferredAt > 0;
  if (deferred && !completed) return { draft: draft || { shopName: '', shopAddress: '', contactPhone: '' }, profilePending: true };
  if (!user || !completed || !draft ||
      typeof draft.shopName !== 'string' || !draft.shopName.trim() || Array.from(draft.shopName.trim()).length > 30 ||
      typeof draft.shopAddress !== 'string' || Array.from(draft.shopAddress).length > 60 || typeof draft.contactPhone !== 'string' ||
      draft.contactPhone && !/^\d{11}$/.test(draft.contactPhone)) throw contextV2.error('FORBIDDEN');
  return { draft, profilePending: false };
}
async function bindV2(event) {
  const requestId = 'bind-' + crypto.randomBytes(8).toString('hex');
  const rejected = (code) => ({ code, message: code, requestId, retryable: code === 'RETRYABLE' });
  try {
    if (event.schemaVersion !== 2 || contextV2.invalidFields(event, ['contextToken', 'publicCode', 'referralToken', 'salesRef', 'expectedBindingVersion', 'clientRequestId']).length ||
        !contextV2.validRequestId(event.clientRequestId) || !Number.isSafeInteger(event.expectedBindingVersion) || event.expectedBindingVersion < 1 ||
        typeof event.publicCode !== 'string' || !contextV2.isValidTokenFormat(event.contextToken)) return rejected('INVALID_PARAM');
    if (event.salesRef !== undefined && event.salesRef !== null &&
        (typeof event.salesRef !== 'string' || !REFERRAL_SCENE_RE.test(event.salesRef))) return rejected('INVALID_PARAM');
    if (event.salesRef && event.referralToken) return rejected('INVALID_PARAM');
    const record = await refGetFirst('account_sessions', { kind: 'context', tokenHash: contextV2.hashToken(event.contextToken) });
    const account = record && await contextV2.readDoc(db, 'accounts', record.accountId);
    if (account) bindingDraft(account, record);
    if (record && account && record.revokeReason === 'binding_completed') {
      const oldKey = contextV2.requestKey(account._id, 'bindV2', event.clientRequestId);
      const old = await contextV2.readDoc(db, 'request_keys', oldKey);
      const hash = contextV2.hashToken(contextV2.stable({ publicCode: normalizeCode(event.publicCode), referralTokenHash: event.referralToken ? contextV2.hashToken(event.referralToken) : null, salesRefHash: event.salesRef ? contextV2.hashToken(event.salesRef) : null, expectedBindingVersion: event.expectedBindingVersion }));
      const grant = record.grantId && await contextV2.readDoc(db, 'account_device_grants', record.grantId);
      if (old && old.sourceContextId === record._id && record.expiresAt > Date.now() && account.status === 'active' && !account.deleted &&
          account.authVersion === record.authVersion && contextV2.version(account.securityVersion) === contextV2.version(record.securityVersion) &&
          (!record.grantId || grant && grant.status === 'active')) return old.requestHash === hash ? { code: 0, data: old.resultData } : rejected('IDEMPOTENCY_CONFLICT');
    }
    if (!contextV2.verifyContextRecord({ record, account, now: Date.now() }).ok) return rejected('CONTEXT_EXPIRED');
    if (record.identity !== 'account') return rejected('FORBIDDEN');
    const found = await findCode(event.publicCode);
    if (!found || found.expired) return rejected('INVALID_PARAM');
    const tenantId = found.row.tenant_id;
    const settings = await contextV2.readDoc(db, 'tenant_settings', tenantId);
    if (!settings || settings.deleted) return rejected('NOT_FOUND');
    const key = contextV2.requestKey(account._id, 'bindV2', event.clientRequestId);
    const requestHash = contextV2.hashToken(contextV2.stable({ publicCode: normalizeCode(event.publicCode), referralTokenHash: event.referralToken ? contextV2.hashToken(event.referralToken) : null, salesRefHash: event.salesRef ? contextV2.hashToken(event.salesRef) : null, expectedBindingVersion: event.expectedBindingVersion }));
    const [members, wxCredentials] = await Promise.all([
      contextV2.scan(db, 'tenant_memberships', { accountId: account._id }), contextV2.scan(db, 'account_credentials', { accountId: account._id, kind: 'wechat' })
    ]);
    const prior = await contextV2.readDoc(db, 'request_keys', key);
    if (!prior && members.length) return rejected(members.length !== 1 ? 'MEMBERSHIP_SYNC_REQUIRED' : 'BINDING_REQUIRED');
    if (wxCredentials.length > 1) return rejected('MEMBERSHIP_SYNC_REQUIRED');
    const openid = wxCredentials.length ? wxCredentials[0].wechatOpenId : null;
    await legacyBridge.assertNoConflict(db, contextV2, account._id, openid);
    let referralMember = null;
    if (event.salesRef) {
      const checked = await verifyReferralSceneRef(event.salesRef, tenantId);
      if (!checked.ok) return rejected(checked.code);
      referralMember = checked.member;
    } else if (event.referralToken != null && event.referralToken !== '') {
      if (typeof event.referralToken !== 'string') return rejected('INVALID_PARAM');
      const checked = await verifyReferralToken(event.referralToken, tenantId);
      if (!checked.ok) return rejected(checked.code);
      referralMember = await refGetFirst('tenant_memberships', { memberId: checked.payload.salesMemberId });
    }
    const memberId = 'member_' + contextV2.hashToken(account._id + '\0' + tenantId).slice(0, 40);
    const customerId = legacyBridge.bridgeId(account._id);
    const result = await db.runTransaction(async (tx) => {
      const a = await contextV2.readDoc(tx, 'accounts', account._id);
      const c = await contextV2.readDoc(tx, 'account_sessions', record._id);
      if (!contextV2.verifyContextRecord({ record: c, account: a, now: Date.now() }).ok || c.identity !== 'account') throw contextV2.error('CONTEXT_EXPIRED');
      const draftInfo = bindingDraft(a, c); // before replay and every business write
      const old = await contextV2.readDoc(tx, 'request_keys', key);
      if (old) { if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
      if (contextV2.version(a.bindingVersion) !== event.expectedBindingVersion) throw contextV2.error('VERSION_CONFLICT');
      if (a.userBinding || a.userMemberId) throw contextV2.error('BINDING_REQUIRED');
      const code = await contextV2.readDoc(tx, 'agent_codes', found.row._id);
      const ts = await contextV2.readDoc(tx, 'tenant_settings', tenantId);
      if (!code || code.active === false || code.tenant_id !== tenantId || normalizeCode(code.code) !== normalizeCode(event.publicCode) || code.expires_at && new Date(code.expires_at).getTime() <= Date.now() || !ts || ts.deleted) throw contextV2.error('NOT_FOUND');
      const subscription = await contextV2.readDoc(tx, 'tenant_subscriptions', tenantId);
      const plan = effectiveSubscription(subscription, Date.now());
      if (!plan) throw contextV2.error('AGENT_SUBSCRIPTION_REQUIRED');
      if (plan.activeMemberCount >= plan.memberLimit) throw contextV2.error('AGENT_MEMBER_LIMIT_REACHED');
      if (await contextV2.readDoc(tx, 'tenant_memberships', memberId)) throw contextV2.error('MEMBERSHIP_SYNC_REQUIRED');
      if (referralMember) {
        const sales = await contextV2.readDoc(tx, 'tenant_memberships', referralMember._id);
        if (!sales || sales.deleted || sales.isActive === false || sales.role !== 'sales' || sales.tenantId !== tenantId || sales.version !== referralMember.version) throw contextV2.error('FORBIDDEN');
      }
      const now = Date.now();
      const membership = { memberId, accountId: a._id, tenantId, role: 'user', isActive: true, version: 1, customerId, createdAt: now };
      await tx.collection('tenant_memberships').doc(memberId).set({ data: membership });
      await legacyBridge.sync(tx, contextV2, Object.assign(legacyBridge.targetFor(a, {
        selectedIdentity: 'user',
        routeState: 'ready',
        member: membership,
        entitlement: null,
        openid: openid,
        profileVersion: contextV2.version(a.personalProfileVersion),
        profileStatus: draftInfo && draftInfo.profilePending ? 'pending' : 'active',
        now: now,
      }), referralMember ? {
        assignedSalesId: String(referralMember.memberId || referralMember._id),
        assignedAt: now,
        assignedVia: 'referral',
      } : {}));
      await tx.collection('accounts').doc(a._id).update({ data: { bindingVersion: event.expectedBindingVersion + 1, permissionRevision: contextV2.version(a.permissionRevision) + 1, userBinding: { tenantId, memberId, customerId }, userMemberId: memberId } });
      await tx.collection('account_sessions').doc(c._id).update({ data: { revokedAt: now, revokeReason: 'binding_completed' } });
      await tx.collection('tenant_settings').doc(tenantId).update({ data: { employeeScopeVersion: contextV2.version(ts.employeeScopeVersion) + 1 } });
      await tx.collection('tenant_subscriptions').doc(tenantId).update({ data: {
        activeMemberCount: plan.activeMemberCount + 1,
        usageVersion: contextV2.version(subscription.usageVersion) + 1,
        updatedAt: now,
      } });
      const data = { contractRevision: '2.1', memberId, customerId, tenantDisplayName: contextV2.tenantDisplayName(ts, tenantId), bindingVersion: event.expectedBindingVersion + 1, requiresContextRefresh: true };
      await tx.collection('request_keys').doc(key).set({ data: { action: 'bindV2', accountId: a._id, sourceContextId: c._id, requestHash, resultData: data, createdAt: now } });
      return data;
    });
    return { code: 0, data: result };
  } catch (e) {
    return rejected(['INVALID_PARAM', 'CONTEXT_EXPIRED', 'FORBIDDEN', 'NOT_FOUND', 'BINDING_REQUIRED', 'MEMBERSHIP_SYNC_REQUIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT', 'AGENT_SUBSCRIPTION_REQUIRED', 'AGENT_MEMBER_LIMIT_REACHED'].includes(e.code) ? e.code : 'RETRYABLE');
  }
}

exports.main = async (event = {}) => {
  const gate = migrationGate.guard('agentCode', event);
  if (gate) return gate;
  const action = String(event.action || '');
  // B03：V2 新动作走独立分支（V2 信封＋contextToken）；旧动作路径原样保留。
  if (action === 'referralCode') return handleReferralCode(event);
  if (action === 'planStatus') return handlePlanStatus(event);
  if (action === 'bindV2') return bindV2(event);
  try {
    // ---------- 只读：校验一个码（扫码/输入后先看它属于谁，不写库） ----------
    if (action === 'resolve') {
      const found = await findCode(event.code);
      return ok(codeView(found));
    }

    // ---------- 绑定：用户点确认后才写 users.tenant_id（留痕） ----------
    if (action === 'bind') {
      const me = await callerInfo();
      if (!me.user) return fail('NOT_FOUND', '请先完成注册');
      if (me.user.accountId) return fail('MEMBERSHIP_SYNC_REQUIRED', '已映射账号请使用新版绑定与归属审批');
      const found = await findCode(event.code);
      if (!found) return fail('INVALID_PARAM', '码不存在或已停用');
      if (found.expired) return fail('INVALID_PARAM', '这个码已过期，请找代理要新码');
      const tenantId = found.row.tenant_id;
      const currentTenant = me.user.tenant_id ? String(me.user.tenant_id) : '';
      // 第 24 轮 B24-1.1（R23-C-01）：已有归属且目标不是本家 = 换代理 ——
      // 必须走 requestChange + 目标代理 admin 接受，禁止用 bind 直切（前端隐藏按钮不算权限控制）
      if (currentTenant && currentTenant !== tenantId) {
        return fail('FORBIDDEN', '换代理请先发起申请，由目标代理管理员接受');
      }
      // B03（裁定4）：可选 referralToken —— 验签/过期/版本/租户/成员全部在写之前完成，
      // 失败不半写；不带该字段时行为与旧版逐字节一致（返回字段不变）。
      const hasReferral = event.referralToken !== undefined && event.referralToken !== null && event.referralToken !== '';
      let referral = null;
      if (hasReferral) {
        const checked = await verifyReferralToken(String(event.referralToken), tenantId);
        if (!checked.ok) return fail(checked.code, checked.message);
        referral = checked.payload;
      }
      const existingAssignment = me.user.assignedSalesId ? String(me.user.assignedSalesId) : '';
      const willAssign = !!referral && !existingAssignment;
      if (currentTenant === tenantId) {
        if (!hasReferral) {
          return ok({ tenantId: tenantId, tenantName: tenantName(tenantId), unchanged: true });
        }
        if (!willAssign) {
          return ok({
            tenantId: tenantId, tenantName: tenantName(tenantId), unchanged: true,
            assignedSalesId: existingAssignment || null, assignmentSkipped: true,
          });
        }
        await db.collection(COLLECTION_USERS).doc(me.user._id).update({
          data: {
            assignedSalesId: String(referral.salesMemberId),
            assignedAt: db.serverDate(),
            assignedVia: 'referral',
            updated_at: db.serverDate(),
          },
        });
        return ok({
          tenantId: tenantId, tenantName: tenantName(tenantId), unchanged: true,
          assignedSalesId: String(referral.salesMemberId), assignmentSkipped: false,
        });
      }
      const logs = (me.user.tenant_change_logs || [])
        .concat([{ from: currentTenant, to: tenantId, code: found.code, at: db.serverDate(), by: me.user.nick_name || '' }])
        .slice(-LOG_MAX);
      const data = {
        tenant_id: tenantId,
        tenant_bound_code: found.code,
        tenant_change_logs: logs,
        updated_at: db.serverDate(),
      };
      if (willAssign) {
        data.assignedSalesId = String(referral.salesMemberId);
        data.assignedAt = db.serverDate();
        data.assignedVia = 'referral';
      }
      await db.collection(COLLECTION_USERS).doc(me.user._id).update({ data: data });
      if (!hasReferral) {
        return ok({ tenantId: tenantId, tenantName: tenantName(tenantId), unchanged: false });
      }
      return ok({
        tenantId: tenantId, tenantName: tenantName(tenantId), unchanged: false,
        assignedSalesId: willAssign ? String(referral.salesMemberId) : (existingAssignment || null),
        assignmentSkipped: !willAssign,
      });
    }

    // ---------- 用户管理页用：本代理当前码 + 时效（只读；超管可传 tenant 查别家） ----------
    if (action === 'status') {
      const me = await callerInfo();
      let tenantId = me.user && me.user.tenant_id;
      if (event.tenant && isPlatformAdmin(me.user)) tenantId = String(event.tenant);
      if (!tenantId) return fail('NOT_FOUND', '还没有归属代理');
      const view = await currentCodeOf(tenantId);
      return ok({ tenantId: tenantId, tenantName: tenantName(tenantId), code: view });
    }

    // ---------- 二维码：官方小程序码（scene = c=<code>），不引第三方库 ----------
    if (action === 'image') {
      const code = normalizeCode(event.code);
      if (!CODE_RE.test(code)) return fail('INVALID_PARAM', '码格式不对');
      const res = await cloud.openapi.wxacode.getUnlimited({
        scene: 'c=' + code,
        page: 'pages/index/index',
        checkPath: false,
        envVersion: 'trial',
        width: 430,
      });
      if (!res || !res.buffer) return fail('INTERNAL', '小程序码生成失败（未发布版本下用输入码即可）');
      return ok({ code: code, image: 'data:image/png;base64,' + res.buffer.toString('base64') });
    }

    // ---------- 后端发放（平台超管；不铺页面） ----------
    if (action === 'seed' || action === 'issue' || action === 'renew' || action === 'disable') {
      const me = await callerInfo();
      // bootstrap 例外：默认代理（磊城）的 admin 可以把 `ZZZZZZ` 这条种子码种进去；
      // 其余发放/续期/停用仍然只认 `users.platform_admin === true`。
      // 第 24 轮 B24-1.2（R23-S-01）：例外只看**调用者自己的租户**，不再认前端传的 tenant；
      // 且 seed 的 code 只允许 `ZZZZZZ`（见下），杜绝"同代理两码并存"。
      const callerTenant = me.user && me.user.tenant_id ? String(me.user.tenant_id) : DEFAULT_TENANT;
      const canSeed =
        isPlatformAdmin(me.user) ||
        (action === 'seed' && me.user && me.user.role === 'admin' && callerTenant === DEFAULT_TENANT);
      if (!canSeed) return fail('FORBIDDEN', '只有平台超管能维护代理码');
      // seed 只服务磊城的 ZZZZZZ；issue/renew/disable 才认 event.tenant（平台超管用）
      const tenantId = action === 'seed' ? DEFAULT_TENANT : String(event.tenant || DEFAULT_TENANT);
      const now = db.serverDate();

      if (action === 'seed') {
        // 集合不存在时真云会直接抛错（"服务异常"）—— 这里幂等地建一次，建过就算了
        await db.createCollection(COLLECTION_CODES).catch(() => null);
        const code = normalizeCode(event.code || 'ZZZZZZ');
        if (code !== 'ZZZZZZ') return fail('INVALID_PARAM', 'seed 仅用于磊城 ZZZZZZ');
        const res = await db.collection(COLLECTION_CODES).where({ code: code }).limit(1).get();
        if (res && res.data && res.data.length) return ok({ code: code, created: false });
        await db.collection(COLLECTION_CODES).add({
          data: {
            tenant_id: tenantId,
            code: code,
            active: true,
            expires_at: null,
            created_at: now,
            created_by: 'seed',
            disabled_at: null,
          },
        });
        return ok({ code: code, created: true });
      }

      if (action === 'issue') {
        await db.createCollection(COLLECTION_CODES).catch(() => null);
        const code = await nextRandomCode();
        if (!code) return fail('INTERNAL', '暂时发不出新码，请重试');
        const days = Math.max(1, Math.min(365, Number(event.days) || DEFAULT_DAYS));
        const expiresAt = new Date(Date.now() + days * 86400000);
        const old = await currentCodeOf(tenantId);
        if (old && !old.expired) {
          await db
            .collection(COLLECTION_CODES)
            .where({ tenant_id: tenantId, code: old.code })
            .update({ data: { active: false, disabled_at: now } });
        }
        await db.collection(COLLECTION_CODES).add({
          data: {
            tenant_id: tenantId,
            code: code,
            active: true,
            expires_at: expiresAt,
            created_at: now,
            created_by: me.user ? me.user.nick_name || '' : 'platform',
            disabled_at: null,
          },
        });
        return ok({ tenantId: tenantId, code: code, days: days, expiresAt: expiresAt });
      }

      if (action === 'renew') {
        const days = Math.max(1, Math.min(365, Number(event.days) || DEFAULT_DAYS));
        const view = await currentCodeOf(tenantId);
        if (!view) return fail('NOT_FOUND', '这个代理还没有码，先用 issue 发一个');
        const expiresAt = new Date(Date.now() + days * 86400000);
        await db
          .collection(COLLECTION_CODES)
          .where({ tenant_id: tenantId, code: view.code })
          .update({ data: { active: true, expires_at: expiresAt, disabled_at: null } });
        return ok({ tenantId: tenantId, code: view.code, days: days, expiresAt: expiresAt });
      }

      // disable
      const view = await currentCodeOf(tenantId);
      if (!view) return fail('NOT_FOUND', '这个代理还没有码');
      await db
        .collection(COLLECTION_CODES)
        .where({ tenant_id: tenantId, code: view.code })
        .update({ data: { active: false, disabled_at: now } });
      return ok({ tenantId: tenantId, code: view.code, disabled: true });
    }

    // ---------- 换代理：用户申请 → 目标代理 admin 接受 ----------
    if (action === 'requestChange') {
      const me = await callerInfo();
      if (!me.user) return fail('NOT_FOUND', '请先完成注册');
      const found = await findCode(event.code);
      if (!found) return fail('INVALID_PARAM', '码不存在或已停用');
      if (found.expired) return fail('INVALID_PARAM', '这个码已过期');
      if (found.row.tenant_id === me.user.tenant_id) return fail('INVALID_PARAM', '已经在「' + tenantName(found.row.tenant_id) + '」了');
      await db.collection(COLLECTION_USERS).doc(me.user._id).update({
        data: {
          tenant_change_request: {
            to_tenant_id: found.row.tenant_id,
            code: found.code,
            requested_at: db.serverDate(),
            status: 'pending',
          },
          updated_at: db.serverDate(),
        },
      });
      return ok({ requested: true, toTenantId: found.row.tenant_id, toTenantName: tenantName(found.row.tenant_id) });
    }

    // 待我（目标代理 admin）接受的申请
    if (action === 'pendingChanges') {
      const me = await callerInfo();
      if (!me.user || me.user.role !== 'admin') return fail('FORBIDDEN', '只有管理员能看换代理申请');
      const res = await db
        .collection(COLLECTION_USERS)
        .where({ 'tenant_change_request.status': 'pending', 'tenant_change_request.to_tenant_id': me.user.tenant_id })
        .limit(50)
        .get();
      return ok({
        list: (res.data || []).map((row) => ({
          id: row._id,
          nick: row.nick_name || '',
          from: tenantName(row.tenant_id),
          code: (row.tenant_change_request || {}).code || '',
        })),
      });
    }

    if (action === 'acceptChange' || action === 'rejectChange') {
      const me = await callerInfo();
      if (!me.user || me.user.role !== 'admin') return fail('FORBIDDEN', '只有管理员能处理换代理申请');
      const userId = String(event.userId || '');
      if (!userId) return fail('INVALID_PARAM', '缺少用户标识');
      const targetRes = await db.collection(COLLECTION_USERS).doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      if (!target) return fail('NOT_FOUND', '用户不存在');
      const req = target.tenant_change_request || {};
      if (req.status !== 'pending') return fail('INVALID_PARAM', '这条申请已经处理过了');
      if (req.to_tenant_id !== me.user.tenant_id) return fail('FORBIDDEN', '这条申请不是发给你的代理的');

      if (action === 'rejectChange') {
        await db.collection(COLLECTION_USERS).doc(userId).update({
          data: {
            tenant_change_request: { to_tenant_id: req.to_tenant_id, code: req.code || '', requested_at: req.requested_at || null, status: 'rejected' },
            updated_at: db.serverDate(),
          },
        });
        return ok({ rejected: true });
      }

      if (target.accountId) return fail('MEMBERSHIP_SYNC_REQUIRED', '已映射账号归属变更须先核对成员同步');
      const logs = (target.tenant_change_logs || [])
        .concat([{ from: target.tenant_id || '', to: me.user.tenant_id, code: req.code || '', at: db.serverDate(), by: me.user.nick_name || '' }])
        .slice(-LOG_MAX);
      await db.collection(COLLECTION_USERS).doc(userId).update({
        data: {
          tenant_id: me.user.tenant_id,
          tenant_bound_code: req.code || '',
          tenant_change_request: { to_tenant_id: req.to_tenant_id, code: req.code || '', requested_at: req.requested_at || null, status: 'accepted' },
          tenant_change_logs: logs,
          updated_at: db.serverDate(),
        },
      });
      return ok({ accepted: true, tenantId: me.user.tenant_id, tenantName: tenantName(me.user.tenant_id) });
    }

    return fail('INVALID_PARAM', '不支持的操作');
  } catch (err) {
    console.error('[agentCode] 执行失败', { code: 'READ_FAILED' });
    return fail('INTERNAL', '服务异常，请稍后重试');
  }
};

// B03：测试专用注入（生产不调用；密钥/构造器不暴露给前端）。
exports._test = {
  effectiveSubscription,
  setReferralSecret: function (value) {
    referralSecret = value === undefined || value === null ? '' : String(value);
  },
  buildReferralToken: function (payload) {
    return buildReferralToken(payload);
  },
  buildReferralSceneRef: function (tenantId, salesMemberId) {
    return buildReferralSceneRef(tenantId, salesMemberId);
  },
  constants: { referralTtlMs: REFERRAL_TTL_MS, v2Actions: ['referralCode'] },
};
