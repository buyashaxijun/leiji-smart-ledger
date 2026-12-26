/**
 * 云函数：activationService —— 开通服务（JADE-V2 B02；真实支付锁定，DEC-03 PAY）。
 *
 * 动作：
 *   · `status`：任意有效上下文（含基础账号上下文）→ {needsActivation, purchaseMode:'simulation'|'disabled'}；
 *     不返回任何预设实付价格；生产默认 disabled（无真实收费通道）。
 *   · `redeemActivation`：基础/用户/owner 上下文 + activationCode + tenantName(1—50码点) + publicAgentCode
 *     + clientRequestId → **单一原子事务**：激活码核销 + owner_entitlements + tenant_settings +
 *     ledger_books(work 行确定性 ID) + agent_codes(本事务新建一行)；失败全 0；request_keys 幂等重放同一结果。
 * 不部署、不建集合、不建索引；真实支付/发码未授权。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const redeem = require('./lib/redeem');
const migrationGate = require('./lib/migration-gate');
const legacyBridge = require('./lib/legacy-bridge');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const C = {
  V2_COLLECTIONS: {
    accounts: 'accounts',
    memberships: 'tenant_memberships',
    entitlements: 'owner_entitlements',
    sessions: 'account_sessions',
    tenantSettings: 'tenant_settings',
    activationCodes: 'activation_codes',
    agentCodes: 'agent_codes',
    tenantSubscriptions: 'tenant_subscriptions',
    ledgerBooks: 'ledger_books',
    requestKeys: 'request_keys',
  },
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  CODE: {
    INVALID_PARAM: 'INVALID_PARAM',
    CONTEXT_EXPIRED: 'CONTEXT_EXPIRED',
    FORBIDDEN: 'FORBIDDEN',
    ACTIVATION_CODE_INVALID: 'ACTIVATION_CODE_INVALID',
    ACTIVATION_CODE_USED: 'ACTIVATION_CODE_USED',
    AGENT_CODE_TAKEN: 'AGENT_CODE_TAKEN',
    AGENT_SUBSCRIPTION_REQUIRED: 'AGENT_SUBSCRIPTION_REQUIRED',
    OWNER_ALREADY_ACTIVE: 'OWNER_ALREADY_ACTIVE',
    PAYMENT_NOT_ENABLED: 'PAYMENT_NOT_ENABLED',
    IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
    RETRYABLE: 'RETRYABLE',
  },
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  ACTIVATION_CODE_INVALID: '开通码无效',
  ACTIVATION_CODE_USED: '开通码已被使用',
  AGENT_CODE_TAKEN: '该公开码已被占用',
  AGENT_SUBSCRIPTION_REQUIRED: '代理套餐尚未初始化，请稍后重试',
  OWNER_ALREADY_ACTIVE: '该账号已开通',
  PAYMENT_NOT_ENABLED: '真实支付未开通',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

let simulationEnabled = false; // 仅 _test 打开；生产 purchaseMode 恒为 disabled
let failNextTransaction = false;

function publicRequestId() {
  return 'act-' + crypto.randomBytes(8).toString('hex');
}

function ok(data) {
  return { code: 0, data: data };
}

function fail(code, requestId, retryable) {
  return { code: code, message: MESSAGES[code] || MESSAGES.RETRYABLE, requestId: requestId, retryable: !!retryable };
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

async function getDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function getFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function loadContext(token) {
  if (typeof token !== 'string' || token === '') return { error: 'INVALID_PARAM' };
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await getFirst(C.V2_COLLECTIONS.sessions, {
    kind: 'context',
    tokenHash: contextV2.hashToken(token),
  });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await getDoc(C.V2_COLLECTIONS.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await getFirst(C.V2_COLLECTIONS.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  return { record: record, account: account, verdict: verdict, membership, entitlement };
}

function profileFlow(a, c) { return a.onboardingRevision === 1 || !!a.onboarding || a.initialIdentity === 'user' ||
  !!(c && c.identityScope && c.identityScope.selectedIdentity === 'user'); }
function ownerDraft(a) {
  const o = a.onboarding && a.onboarding.owner;
  const completed = !!o && Number.isSafeInteger(o.profileCompletedAt) && o.profileCompletedAt > 0;
  const deferred = !!o && Number.isSafeInteger(o.profileDeferredAt) && o.profileDeferredAt > 0;
  if (!o || !completed && !deferred || !o.agentDraft || typeof o.agentDraft.tenantDisplayName !== 'string') throw contextV2.error('FORBIDDEN');
  return o;
}
async function redeemProfile(event, loaded, tenantName, publicCode) {
  if (!Number.isSafeInteger(event.expectedOnboardingVersion) || event.expectedOnboardingVersion < 1) throw contextV2.error('INVALID_PARAM');
  const accountId = loaded.account._id, codeId = redeem.activationCodeHash(event.activationCode);
  const key = 'rk_' + sha256Hex(['', accountId, 'redeemActivation', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = sha256Hex('redeemActivation:r4|' + contextV2.stable({ codeId, tenantName, publicCode, expectedOnboardingVersion: event.expectedOnboardingVersion }));
  await db.createCollection(C.V2_COLLECTIONS.tenantSubscriptions).catch(function () {});
  const active = await getFirst('owner_entitlements', { accountId, state: 'active' });
  const taken = await getFirst('agent_codes', { code: publicCode });
  return db.runTransaction(async tx => {
    const now = Date.now(), a = await contextV2.readDoc(tx, 'accounts', accountId), c = await contextV2.readDoc(tx, 'account_sessions', loaded.record._id);
    const m = loaded.membership && await contextV2.readDoc(tx, 'tenant_memberships', loaded.membership._id);
    const e = loaded.entitlement && await contextV2.readDoc(tx, 'owner_entitlements', loaded.entitlement._id);
    if (!contextV2.verifyContextRecord({ record: c, account: a, membership: m, entitlement: e, now }).ok) throw contextV2.error('CONTEXT_EXPIRED');
    const grant = c.grantId && await contextV2.readDoc(tx, 'account_device_grants', c.grantId);
    if (c.grantId && (!grant || grant.status !== 'active' || grant.accountId !== accountId || contextV2.version(grant.securityVersion) !== contextV2.version(a.securityVersion))) throw contextV2.error('CONTEXT_EXPIRED');
    const owner = ownerDraft(a);
    const old = await contextV2.readDoc(tx, 'request_keys', key);
    if (old) { if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
    if (a.onboarding.version !== event.expectedOnboardingVersion) throw contextV2.error('VERSION_CONFLICT');
    if (await contextV2.readDoc(tx, 'owner_entitlements', 'ent_' + accountId) || active && await contextV2.readDoc(tx, 'owner_entitlements', active._id)) throw contextV2.error('OWNER_ALREADY_ACTIVE');
    const code = await contextV2.readDoc(tx, 'activation_codes', codeId);
    if (!code) throw contextV2.error('ACTIVATION_CODE_INVALID');
    if (code.state !== 'issued') throw contextV2.error('ACTIVATION_CODE_USED');
    const bootstrapTenantId = redeem.existingTenantBootstrap(code, process.env.MIGRATION_BOOTSTRAP_ENABLED === '1');
    let tenantId = bootstrapTenantId;
    let book = null;
    if (bootstrapTenantId) {
      const settings = await contextV2.readDoc(tx, 'tenant_settings', bootstrapTenantId);
      book = await contextV2.readDoc(tx, 'ledger_books', 'work:' + bootstrapTenantId);
      if (!settings || !book) throw contextV2.error('INVALID_PARAM');
    } else {
      if (await contextV2.readDoc(tx, 'agent_codes', 'public_' + publicCode) || taken && await contextV2.readDoc(tx, 'agent_codes', taken._id)) throw contextV2.error('AGENT_CODE_TAKEN');
      tenantId = redeem.buildTenantId(publicCode);
      book = redeem.buildWorkBookRow(tenantId, now);
      if (await contextV2.readDoc(tx, 'tenant_settings', tenantId) || await contextV2.readDoc(tx, 'ledger_books', book.bookId)) throw contextV2.error('AGENT_CODE_TAKEN');
    }
    const changed = owner.agentDraft.tenantDisplayName !== tenantName;
    const profileReady = !!String(a.personalProfile && a.personalProfile.displayName || '').trim();
    const completionChanged = profileReady && !(Number.isSafeInteger(owner.profileCompletedAt) && owner.profileCompletedAt > 0);
    const version = event.expectedOnboardingVersion + (changed || completionChanged ? 1 : 0);
    const patch = { permissionRevision: contextV2.version(a.permissionRevision) + 1 };
    if (changed || completionChanged) patch.onboarding = { ...a.onboarding, version,
      owner: { ...owner, ...(completionChanged ? { profileCompletedAt: now, profileDeferredAt: null } : {}), agentDraft: { tenantDisplayName: tenantName } } };
    await tx.collection('accounts').doc(accountId).update({ data: patch });
    await tx.collection('activation_codes').doc(codeId).update({ data: { state: 'used', usedBy: accountId, tenantId, usedAt: now } });
    await tx.collection('owner_entitlements').doc('ent_' + accountId).set({ data: redeem.buildEntitlementRow(accountId, tenantId, codeId, now) });
    if (!bootstrapTenantId) {
      await tx.collection('tenant_settings').doc(tenantId).set({ data: { ...redeem.buildTenantSettingsRow(tenantId, now), tenantDisplayName: tenantName, agentProfileVersion: 1 } });
      await tx.collection('ledger_books').doc(book.bookId).set({ data: book });
      await tx.collection('agent_codes').doc('public_' + publicCode).set({ data: redeem.buildAgentCodeRow(tenantId, publicCode, now) });
      await tx.collection(C.V2_COLLECTIONS.tenantSubscriptions).doc(tenantId).set({ data: redeem.buildSubscriptionRow(tenantId, 'free', now) });
    }
    const resultData = { tenantId, entitlement: { state: 'active' }, publicCode, workBookId: book.bookId, nextIdentity: 'owner', onboardingVersion: version,
      profileReady: completionChanged || Number.isSafeInteger(owner.profileCompletedAt) && owner.profileCompletedAt > 0,
      profileDeferred: !profileReady || !(completionChanged || Number.isSafeInteger(owner.profileCompletedAt) && owner.profileCompletedAt > 0) };
    await tx.collection('request_keys').doc(key).set({ data: { action: 'redeemActivation', accountId, tenantId, requestHash, resultData, createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS } });
    if (failNextTransaction) { failNextTransaction = false; throw new Error('INJECTED_TX_FAILURE'); }
    return resultData;
  });
}

async function currentCodeDoc(tenantId) {
  const res = await db.collection(C.V2_COLLECTIONS.agentCodes)
    .where({ tenant_id: tenantId, active: true })
    .limit(20)
    .get()
    .catch(function () { return null; });
  const rows = (res && res.data) || [];
  return rows.find(function (row) { return row.active !== false; }) || null;
}

async function existingOwnerBootstrap(loaded) {
  const accountId = loaded.account._id;
  const entitlement = await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: accountId, state: 'active' });
  if (!entitlement) return null;
  await legacyBridge.assertNoConflict(db, contextV2, accountId, loaded.record.transportOpenId);
  await db.runTransaction(async function (tx) {
    const account = await contextV2.readDoc(tx, C.V2_COLLECTIONS.accounts, accountId);
    const activeEntitlement = await contextV2.readDoc(tx, C.V2_COLLECTIONS.entitlements, entitlement._id);
    if (!account || account.deleted || account.status !== 'active' ||
        !activeEntitlement || activeEntitlement.deleted || activeEntitlement.state !== 'active' ||
        activeEntitlement.accountId !== accountId || activeEntitlement.tenantId !== entitlement.tenantId) {
      throw contextV2.error('CONTEXT_EXPIRED');
    }
    const personal = account.personalProfile || {};
    const ownerDraft = account.onboarding && account.onboarding.owner && account.onboarding.owner.agentDraft || {};
    await legacyBridge.sync(tx, contextV2, {
      accountId: accountId,
      openid: loaded.record.transportOpenId,
      activeIdentity: 'owner',
      tenantId: activeEntitlement.tenantId,
      role: 'admin',
      active: true,
      nickName: personal.displayName || ownerDraft.tenantDisplayName || '',
      phone: personal.contactPhone || '',
      shopAddress: ownerDraft.tenantDisplayName || '',
      profileVersion: contextV2.version(account.personalProfileVersion),
      now: Date.now(),
    });
  });
  const code = await currentCodeDoc(entitlement.tenantId);
  const subscription = await getDoc(C.V2_COLLECTIONS.tenantSubscriptions, entitlement.tenantId);
  const end = Number(subscription && subscription.periodEndAt);
  const expired = end > 0 && end <= Date.now();
  const tier = redeem.planFor(!expired && subscription && subscription.planCode || 'free') || redeem.planFor('free');
  return {
    contractRevision: '2.1-r6',
    tenantId: entitlement.tenantId,
    entitlement: { state: 'active' },
    publicCode: code && code.code || null,
    planCode: tier.planCode,
    planName: tier.planName,
    memberLimit: tier.memberLimit,
    activeMemberCount: subscription && Number.isSafeInteger(subscription.activeMemberCount) ? subscription.activeMemberCount : 0,
    workBookId: 'work:' + entitlement.tenantId,
    nextIdentity: 'owner',
    alreadyActive: true,
  };
}

async function bootstrapOwner(event, loaded) {
  const accountId = loaded.account._id;
  const existing = await existingOwnerBootstrap(loaded);
  if (existing) return existing;
  const selected = loaded.account.onboarding && loaded.account.onboarding.selectedIdentity;
  if (selected !== 'owner') throw contextV2.error('FORBIDDEN');
  const owner = ownerDraft(loaded.account);
  const tenantName = redeem.normalizeTenantName(owner.agentDraft.tenantDisplayName) || '我的代理';
  const publicCode = redeem.generatePublicCode();
  const tenantId = redeem.buildTenantId(publicCode);
  const key = 'rk_' + sha256Hex(['', accountId, 'bootstrapOwner', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = sha256Hex('bootstrapOwner:v1');
  const nowForRows = Date.now();
  const settingsRow = {
    ...redeem.buildTenantSettingsRow(tenantId, nowForRows),
    tenantDisplayName: tenantName,
    agentProfileVersion: 1,
  };
  const workBook = redeem.buildWorkBookRow(tenantId, nowForRows);
  const entitlementRow = redeem.buildEntitlementRow(accountId, tenantId, 'bootstrap_' + accountId, nowForRows);
  const agentCodeRow = redeem.buildAgentCodeRow(tenantId, publicCode, nowForRows);
  const subscriptionRow = redeem.buildSubscriptionRow(tenantId, 'free', nowForRows);
  await legacyBridge.assertNoConflict(db, contextV2, accountId, loaded.record.transportOpenId);
  await db.createCollection(C.V2_COLLECTIONS.tenantSubscriptions).catch(function () {});
  return db.runTransaction(async function (tx) {
    const now = Date.now();
    const a = await contextV2.readDoc(tx, C.V2_COLLECTIONS.accounts, accountId);
    const c = await contextV2.readDoc(tx, C.V2_COLLECTIONS.sessions, loaded.record._id);
    const m = loaded.membership && await contextV2.readDoc(tx, C.V2_COLLECTIONS.memberships, loaded.membership._id);
    const e = loaded.entitlement && await contextV2.readDoc(tx, C.V2_COLLECTIONS.entitlements, loaded.entitlement._id);
    if (!contextV2.verifyContextRecord({ record: c, account: a, membership: m, entitlement: e, now }).ok) throw contextV2.error('CONTEXT_EXPIRED');
    const grant = c.grantId && await contextV2.readDoc(tx, 'account_device_grants', c.grantId);
    if (c.grantId && (!grant || grant.status !== 'active' || grant.accountId !== accountId ||
        contextV2.version(grant.securityVersion) !== contextV2.version(a.securityVersion))) throw contextV2.error('CONTEXT_EXPIRED');
    if (!a.onboarding || a.onboarding.selectedIdentity !== 'owner') throw contextV2.error('FORBIDDEN');
    ownerDraft(a);
    const old = await contextV2.readDoc(tx, C.V2_COLLECTIONS.requestKeys, key);
    if (old) {
      if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
      return old.resultData;
    }
    if (await contextV2.readDoc(tx, C.V2_COLLECTIONS.entitlements, 'ent_' + accountId)) throw contextV2.error('OWNER_ALREADY_ACTIVE');
    if (await contextV2.readDoc(tx, C.V2_COLLECTIONS.agentCodes, 'public_' + publicCode)) throw contextV2.error('AGENT_CODE_TAKEN');
    if (await contextV2.readDoc(tx, C.V2_COLLECTIONS.tenantSettings, tenantId) ||
        await contextV2.readDoc(tx, C.V2_COLLECTIONS.tenantSubscriptions, tenantId) ||
        await contextV2.readDoc(tx, C.V2_COLLECTIONS.ledgerBooks, workBook.bookId)) throw contextV2.error('RETRYABLE');
    await tx.collection(C.V2_COLLECTIONS.entitlements).doc('ent_' + accountId).set({ data: entitlementRow });
    await tx.collection(C.V2_COLLECTIONS.tenantSettings).doc(tenantId).set({ data: settingsRow });
    await tx.collection(C.V2_COLLECTIONS.ledgerBooks).doc(workBook.bookId).set({ data: workBook });
    await tx.collection(C.V2_COLLECTIONS.agentCodes).doc('public_' + publicCode).set({ data: agentCodeRow });
    await tx.collection(C.V2_COLLECTIONS.tenantSubscriptions).doc(tenantId).set({ data: subscriptionRow });
    const personal = a.personalProfile || {};
    await legacyBridge.sync(tx, contextV2, {
      accountId: accountId,
      openid: loaded.record.transportOpenId,
      activeIdentity: 'owner',
      tenantId: tenantId,
      role: 'admin',
      active: true,
      nickName: personal.displayName || owner.agentDraft.tenantDisplayName || tenantName,
      phone: personal.contactPhone || '',
      shopAddress: '',
      profileVersion: contextV2.version(a.personalProfileVersion),
      now: now,
    });
    await tx.collection(C.V2_COLLECTIONS.accounts).doc(accountId).update({
      data: { permissionRevision: contextV2.version(a.permissionRevision) + 1 },
    });
    const resultData = {
      contractRevision: '2.1-r6',
      tenantId: tenantId,
      entitlement: { state: 'active' },
      publicCode: publicCode,
      planCode: 'free',
      planName: '免费版',
      memberLimit: 10,
      activeMemberCount: 0,
      workBookId: workBook.bookId,
      nextIdentity: 'owner',
      alreadyActive: false,
    };
    await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(key).set({
      data: { action: 'bootstrapOwner', accountId: accountId, tenantId: tenantId, requestHash: requestHash,
        clientRequestId: event.clientRequestId, resultData: resultData, createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS },
    });
    return resultData;
  });
}

exports.main = async function (event) {
  const gate = migrationGate.guard('activationService', event);
  if (gate) return gate;
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return fail(C.CODE.INVALID_PARAM, requestId, false);
    if (event.schemaVersion !== 2) return fail(C.CODE.INVALID_PARAM, requestId, false);
    const reserved = contextV2.reservedFields.concat(['paid']);
    if (reserved.some(function (key) { return event[key] !== undefined; })) {
      return fail(C.CODE.INVALID_PARAM, requestId, false);
    }
    const action = event.action;
    const allowed = action === 'redeemActivation' ? ['contextToken', 'activationCode', 'tenantName', 'publicAgentCode', 'clientRequestId', 'expectedOnboardingVersion'] : ['contextToken', 'clientRequestId'];
    if (contextV2.invalidFields(event, allowed).length) return fail('INVALID_PARAM', requestId, false);

    if (action === 'status') {
      const loaded = await loadContext(event.contextToken);
      if (loaded.error) return fail(loaded.error, requestId, false);
      const entitlement = await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: loaded.account._id, state: 'active' });
      return ok({
        needsActivation: !entitlement,
        purchaseMode: simulationEnabled ? 'simulation' : 'disabled',
        entitlement: entitlement ? { state: 'active', tenantId: entitlement.tenantId } : null,
      });
    }

    if (action === 'bootstrapOwner') {
      if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
        return fail(C.CODE.INVALID_PARAM, requestId, false);
      }
      const loaded = await loadContext(event.contextToken);
      if (loaded.error) return fail(loaded.error, requestId, false);
      if (!['account', 'owner'].includes(loaded.verdict.identity)) return fail(C.CODE.FORBIDDEN, requestId, false);
      return ok(await bootstrapOwner(event, loaded));
    }

    if (action === 'redeemActivation') {
      if (event.expectedOnboardingVersion !== undefined && (!Number.isSafeInteger(event.expectedOnboardingVersion) || event.expectedOnboardingVersion < 1)) return fail('INVALID_PARAM', requestId, false);
      if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
        return fail(C.CODE.INVALID_PARAM, requestId, false);
      }
      const activationCode = String(event.activationCode || '');
      const tenantName = redeem.normalizeTenantName(event.tenantName);
      const publicCode = redeem.normalizePublicCode(event.publicAgentCode);
      if (!redeem.isValidActivationCode(activationCode)) return fail(C.CODE.ACTIVATION_CODE_INVALID, requestId, false);
      if (!tenantName) return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (!redeem.isValidPublicCode(publicCode)) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const loaded = await loadContext(event.contextToken);
      if (loaded.error) return fail(loaded.error, requestId, false);
      const accountId = loaded.account._id;
      if (profileFlow(loaded.account, loaded.record)) return ok(await redeemProfile(event, loaded, tenantName, publicCode));

      const keyId = 'rk_' + sha256Hex(['', accountId, 'redeemActivation', event.clientRequestId].join('|')).slice(0, 40);
      const requestHash = sha256Hex('redeemActivation|' + JSON.stringify({
        code: redeem.activationCodeHash(activationCode), tenantName: tenantName, publicCode: publicCode,
      }));
      const existing = await getDoc(C.V2_COLLECTIONS.requestKeys, keyId);
      if (existing && Number(existing.expiresAt) > Date.now()) {
        if (existing.requestHash !== requestHash) return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
        return ok(existing.resultData);
      }

      const already = await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: accountId, state: 'active' });
      if (already) return fail(C.CODE.OWNER_ALREADY_ACTIVE, requestId, false);
      const codeId = redeem.activationCodeHash(activationCode);
      const codeRow = await getDoc(C.V2_COLLECTIONS.activationCodes, codeId);
      if (!codeRow) return fail(C.CODE.ACTIVATION_CODE_INVALID, requestId, false);
      if (codeRow.state !== 'issued') return fail(C.CODE.ACTIVATION_CODE_USED, requestId, false);
      const bootstrapTenantId = redeem.existingTenantBootstrap(codeRow, process.env.MIGRATION_BOOTSTRAP_ENABLED === '1');
      const taken = bootstrapTenantId ? null : await getFirst(C.V2_COLLECTIONS.agentCodes, { code: publicCode });
      if (taken) return fail(C.CODE.AGENT_CODE_TAKEN, requestId, false);

      const now = Date.now();
      const tenantId = bootstrapTenantId || redeem.buildTenantId(publicCode);
      const workBook = bootstrapTenantId
        ? await getDoc(C.V2_COLLECTIONS.ledgerBooks, 'work:' + bootstrapTenantId)
        : redeem.buildWorkBookRow(tenantId, now);
      if (!workBook) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const settingsRow = bootstrapTenantId ? null : redeem.buildTenantSettingsRow(tenantId, now);
      if (settingsRow) settingsRow.tenantDisplayName = tenantName;
      const entitlementRow = redeem.buildEntitlementRow(accountId, tenantId, codeId, now);
      const agentCodeRow = bootstrapTenantId ? null : redeem.buildAgentCodeRow(tenantId, publicCode, now);
      await db.createCollection(C.V2_COLLECTIONS.tenantSubscriptions).catch(function () {});

      try {
        await db.runTransaction(async function (transaction) {
          const freshCode = await contextV2.readDoc(transaction, C.V2_COLLECTIONS.activationCodes, codeId);
          const freshAccount = await contextV2.readDoc(transaction, C.V2_COLLECTIONS.accounts, accountId);
          const freshContext = await contextV2.readDoc(transaction, C.V2_COLLECTIONS.sessions, loaded.record._id);
          if (!freshCode || freshCode.state !== 'issued' || !freshAccount || freshAccount.status !== 'active' || freshAccount.authVersion !== loaded.account.authVersion ||
              !freshContext || freshContext.revokedAt || freshContext.expiresAt <= Date.now()) throw new Error('STALE_AUTHORIZATION');
          if (await contextV2.readDoc(transaction, C.V2_COLLECTIONS.entitlements, 'ent_' + accountId) ||
              (!bootstrapTenantId && await contextV2.readDoc(transaction, C.V2_COLLECTIONS.agentCodes, 'public_' + publicCode))) throw new Error('EXISTING_ACTIVATION');
          await transaction.collection(C.V2_COLLECTIONS.activationCodes).doc(codeId).update({
            data: { state: 'used', usedBy: accountId, tenantId: tenantId, usedAt: now },
          });
          await transaction.collection(C.V2_COLLECTIONS.entitlements).doc('ent_' + accountId).set({
            data: entitlementRow,
          });
          if (!bootstrapTenantId) {
            await transaction.collection(C.V2_COLLECTIONS.tenantSettings).doc(tenantId).set({
              data: settingsRow,
            });
            await transaction.collection(C.V2_COLLECTIONS.ledgerBooks).doc(workBook.bookId).set({
              data: {
                bookId: workBook.bookId, tenantId: workBook.tenantId, name: workBook.name,
                nameNormalized: workBook.nameNormalized, type: workBook.type,
                isDefault: workBook.isDefault, version: workBook.version, createdAt: workBook.createdAt,
              },
            });
            await transaction.collection(C.V2_COLLECTIONS.agentCodes).doc('public_' + publicCode).set({ data: agentCodeRow });
            await transaction.collection(C.V2_COLLECTIONS.tenantSubscriptions).doc(tenantId).set({
              data: redeem.buildSubscriptionRow(tenantId, 'free', now),
            });
          }
          await transaction.collection(C.V2_COLLECTIONS.requestKeys).doc(keyId).set({
            data: {
              key: keyId, action: 'redeemActivation', accountId: accountId, tenantId: tenantId,
              clientRequestId: event.clientRequestId, requestHash: requestHash,
              resultData: {
                tenantId: tenantId, entitlement: { state: 'active' }, publicCode: publicCode,
                planCode: 'free', memberLimit: 10, activeMemberCount: 0,
                workBookId: workBook.bookId, nextIdentity: 'owner',
              },
              createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS,
            },
          });
          // 失败注入放最后：所有写完成后再抛，验证事务整体回滚（全 0 次）。
          if (failNextTransaction) {
            failNextTransaction = false;
            throw new Error('INJECTED_TX_FAILURE');
          }
        });
      } catch (err) {
        // 事务失败：全部不生效（含幂等键），直接可重试。
        return fail(C.CODE.RETRYABLE, requestId, true);
      }
      const data = {
        tenantId: tenantId,
        entitlement: { state: 'active' },
        publicCode: publicCode,
        planCode: 'free',
        memberLimit: 10,
        activeMemberCount: 0,
        workBookId: workBook.bookId,
        nextIdentity: 'owner',
      };
      return ok(data);
    }

    return fail(C.CODE.INVALID_PARAM, requestId, false);
  } catch (err) {
    if (err && ['INVALID_PARAM', 'FORBIDDEN', 'CONTEXT_EXPIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT', 'ACTIVATION_CODE_INVALID', 'ACTIVATION_CODE_USED', 'OWNER_ALREADY_ACTIVE', 'AGENT_CODE_TAKEN', 'AGENT_SUBSCRIPTION_REQUIRED'].includes(err.code)) return fail(err.code, requestId, false);
    console.error('[activationService] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail(C.CODE.RETRYABLE, requestId, true);
  }
};

exports._test = {
  constants: { requestKeyTtlMs: C.REQUEST_KEY_TTL_MS },
  enableSimulation: function (flag) {
    simulationEnabled = flag !== false;
  },
  failNextTransaction: function () {
    failNextTransaction = true;
  },
  clearFailNextTransaction: function () {
    failNextTransaction = false;
  },
};
