/**
 * 云函数：oilRecord
 * 职责：记录一次用油/加油（含收款与欠款），并查询"该不该提醒补油"。
 * 动作：add / list / updateLedgerMeta。
 *
 * 设计要点：
 * 1. `user_openid`（记录归属）**只从云函数上下文或数据库取**，绝不接受前端传入 ——
 *    否则用户 A 就能把记录写到用户 B 名下。
 * 2. **工作人员 / 财务代客户记录**（B3 + B-12）：走 `requestId` 或 `userId` 定位客户，
 *    **不接受前端直接传客户 openid**；归属由云函数从数据库里读出来。
 * 3. 普通用户**不能**给自己填收款/欠款 —— 那两个字段只有 staff / finance / admin 能写，
 *    普通用户传了会被静默忽略（同 A-07 的口径：伪造字段不该有副作用）。
 * 4. 从申报单记账时，若该单是 `accepted`，**记账即完成**（状态推到 `done`）。
 * 5. 列表走字段白名单：三个 openid（`_openid` / `user_openid` / `operator_openid`）都不下发。
 * 6. 日志不打 openid（AGENTS.md 硬规则 6）。
 */

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const completeV2 = require('./lib/complete-v2');
const debtState = require('./lib/debt-state');
const migrationGate = require('./lib/migration-gate');
const oilEstimate = require('./lib/oil-estimate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = completeV2.createLedgerDatabase(cloud.database(), contextV2, cloud, 'oilRecord');
const _ = db.command;

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步 */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_OIL_RECORDS: 'oil_records',
  COLLECTION_REQUESTS: 'requests',
  COLLECTION_OIL_REMINDER_PROFILES: 'oil_reminder_profiles',
  ROLE: { STAFF: 'staff', FINANCE: 'finance', ADMIN: 'admin' },
  REQUEST_STATUS: {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    DONE: 'done',
    CANCELLED: 'cancelled',
    TERMINATED: 'terminated', // 第 6 轮：管理端强制中止的终态
  },
  PAY_METHOD: { CASH: 'cash', TRANSFER: 'transfer', CREDIT: 'credit' },
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    NOT_FOUND: 'NOT_FOUND',
    INTERNAL: 'INTERNAL',
  },
  // 剩余量低于该百分比 → 提示补油
  WARN_PERCENT: 20,
  OIL_REMINDER_MIN_SAMPLE: 5,
  OIL_REMINDER_PROMPT_DAYS: 14,
  // 单次记录的最大加油量（升），防脏数据
  AMOUNT_MAX: 10000,
  // 单次收款 / 欠款上限（元）
  MONEY_MAX: 1000000,
  // R5: 欠款软提醒与硬限制（元）。与 utils/config.js 的 debt.reviewLimit/debt.limit 同步。
  DEBT_REVIEW_LIMIT: 1000,
  DEBT_LIMIT: 2500,
  // 列表默认返回条数
  LIST_LIMIT: 20,
  REMARK_MAX: 100,
  LEDGER_REMARK_MAX: 200,
  LEDGER_CATEGORY_TEXT_MAX: 20,
  LEDGER_CHANGE_LOG_MAX: 200,
  // 累计欠款走**数据库侧聚合**（B-17）：不再把该用户的流水全拉回 JS 求和（原来是 1000 条上限）
  // 第 22 轮：默认租户 + 平台超管名单（跨租户**只读**）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
};

const ALL_PAY_METHOD = [C.PAY_METHOD.CASH, C.PAY_METHOD.TRANSFER, C.PAY_METHOD.CREDIT];

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

/** 调用者在 users 里的记录；未注册返回 null */
async function getCaller(openid) {
  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get();
  return (res.data && res.data[0]) || null;
}

/** 调用者租户：只从 users 记录读；缺字段（未回填）按默认租户兜底 —— 前端传的一律不认 */
function tenantOf(user) {
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/** 平台超管（跨租户**只读**）：名单写在云函数内、默认空 */
function isPlatformAdmin(openid) {
  return !!openid && C.PLATFORM_ADMINS.indexOf(openid) !== -1;
}

/** 读路径的租户条件：普通角色只看自己租户；平台超管不加约束（只读） */
function readWhere(cond, scope) {
  if (scope && scope.platformAdmin) return cond || {};
  const tenant = { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
  if (!cond || !Object.keys(cond).length) return tenant;
  return _.and([cond, tenant]);
}

/** 写路径的租户条件：**平台超管也不放宽**（B22-3.3"命中者可跨租户只读"） */
function ownTenant(scope) {
  return { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
}

/** 读单条：跨租户 = 不存在（NOT_FOUND，不泄漏存在性）；平台超管可读 */
function readableInTenant(row, scope) {
  if (!row) return false;
  if (scope && scope.platformAdmin) return true;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

/** 写单条：只认本租户（平台超管写操作也按本租户） */
function writableInTenant(row, scope) {
  if (!row) return false;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

/**
 * 能代客户记账的人：staff / finance / admin，且账号没被停用。
 * 岗位口径（docs/05 Q-5 / docs/72 B7）：财务要在订单页把单记完（含收款/欠款），
 * 所以和工作人员同级；两者的差别在**看得到哪些单**（在 oilRequest 里）。
 */
function canRecordForCustomer(user) {
  if (!user) return false;
  if (user.is_active === false) return false;
  return (
    user.role === C.ROLE.STAFF ||
    user.role === C.ROLE.FINANCE ||
    user.role === C.ROLE.ADMIN
  );
}

/** 字段白名单：记录里三个 openid 一个都不下发 */
function toPublicRecord(record) {
  return {
    _id: record._id,
    amount: record.amount,
    remain: record.remain === undefined ? null : record.remain,
    remark: record.remark || '',
    paid_amount: Number(record.paid_amount) || 0,
    debt_amount: Number(record.debt_amount) || 0,
    pay_method: record.pay_method || '',
    request_id: record.request_id || '',
    recorded_at: record.recorded_at,
  };
}

function oilReminderProfileId(tenantId, openid) {
  return 'oilrem_' + v2Hash(String(tenantId) + '|' + String(openid)).slice(0, 40);
}

async function readOilReminderProfile(tenantId, openid) {
  const result = await db.collection(C.COLLECTION_OIL_REMINDER_PROFILES)
    .doc(oilReminderProfileId(tenantId, openid)).get().catch(function () { return null; });
  const row = result && result.data;
  return row && row.deleted !== true ? row : null;
}

function oilReminderView(profile, estimate, templateId) {
  const milestone = profile && profile.eligibleAt || estimate.eligibleAt;
  const milestoneMs = milestone ? Date.parse(milestone) : 0;
  const promptAtMs = Number.isFinite(milestoneMs) ? milestoneMs + 14 * 24 * 60 * 60 * 1000 : 0;
  const promptReached = Number.isFinite(promptAtMs) && promptAtMs > 0 && Date.now() >= promptAtMs;
  return {
    eligible: !!estimate.eligible,
    promptReached: promptReached,
    promptDue: promptReached && !(profile && profile.promptedAt),
    promptedAt: profile && profile.promptedAt || 0,
    enabled: !!(profile && profile.enabled),
    authorizationState: profile && profile.authorizationState || 'unknown',
    promptAt: promptReached || promptAtMs ? new Date(promptAtMs).toISOString() : null,
    templateId: String(templateId || ''),
    templateConfigured: !!String(templateId || '').trim(),
  };
}

async function ensureOilReminderProfile(tenantId, openid, accountId, estimate) {
  const old = await readOilReminderProfile(tenantId, openid);
  if (old || !estimate.eligible) return old;
  const now = Date.now();
  const profile = {
    tenantId: tenantId,
    userOpenid: openid,
    accountId: String(accountId || ''),
    enabled: false,
    authorizationState: 'unknown',
    eligibleAt: estimate.eligibleAt,
    promptedAt: 0,
    lastNotifiedOrderId: '',
    lastNotifiedAt: 0,
    lastAttemptAt: 0,
    attemptedOrderId: '',
    attemptedAt: 0,
    attemptOutcome: '',
    lastError: '',
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.collection(C.COLLECTION_OIL_REMINDER_PROFILES).doc(oilReminderProfileId(tenantId, openid)).set({ data: profile });
  return profile;
}

/** 金额字段：空 / 未传 → 0；其余交给 Number（非法值由校验拦下） */
function readMoney(value) {
  if (value === undefined || value === null || value === '') return 0;
  return Number(value);
}

/** 第 13 轮：订单账用途。旧记录缺字段时固定按「加油」展示。 */
function ledgerCategory(keyValue, textValue) {
  const labels = { fuel: '加油', stove: '灶具', reimbursement: '报销', other: '其他' };
  const key = String(keyValue || 'fuel');
  if (!Object.prototype.hasOwnProperty.call(labels, key)) return null;
  if (key !== 'other') return { key: key, text: labels[key] };
  const text = String(textValue || '').trim();
  if (!text || text === labels.other || text.length > C.LEDGER_CATEGORY_TEXT_MAX) return null;
  return { key: key, text: text };
}

/**
 * 累计欠款 = 该用户所有记录的 `debt_amount` 之和 − `users.debt_settled_total`（已结清金额）。
 *
 * ⚠️ 两点写在明面上：
 * 1. **B-17（2026-09-28）：求和改成数据库侧聚合** —— 原来是把该用户流水全拉回来在 JS 里加
 *    （有 1000 条上限），现在用 `aggregate().match().group($.sum)`，没有上限也不搬数据。
 * 2. 结果最小为 0：管理员结清的金额可能大于当前流水之和（比如手工调过），不该显示负数欠款。
 */
async function totalDebtFor(openid, settledTotal, scope) {
  const $ = db.command.aggregate;
  const res = await db
    .collection(C.COLLECTION_OIL_RECORDS)
    .aggregate()
    // 第 6 轮：待确认的记账**不进欠款**（客户"看不到却挨罚"是最糟的组合）
    // 第 22 轮：同租户（欠款只算本租户的流水）
    // 第 24 轮 hotfix：软删（deleted:true）的记录不再计入欠款（软删一致性）
    .match(Object.assign({ user_openid: openid, confirmed: _.neq(false), deleted: _.neq(true) }, ownTenant(scope)))
    .group({ _id: null, total: $.sum('$debt_amount') })
    .limit(1)
    .end();
  const row = (res.list && res.list[0]) || {};
  const sum = Number(row.total) || 0;
  return Math.max(0, sum - (Number(settledTotal) || 0));
}

/* ===================== B07：V2 动作面（completeV2） =====================
 * 旧动作路径一个字节不改；completeV2 走 contextToken 认证（B02 context-v2 副本 #13）。
 * 冻结口径：receipt-B07-start D1—D10 ＋ addendum 裁定 2＋三条精化——
 *   · 电子券面额服务端只读；券保持 reserved，核销只在 userList.confirmRecordV2 事务内；
 *   · 确认规则（D7）：所有用券单 confirmed=false；无券单 manager 直接确认、staff 待确认；
 *   · 确定性 recordId（同订单唯一）；预期版本=订单 version 的 CAS（不符 VERSION_CONFLICT）；
 *   · 失败全 0（事务回滚）；重试经 request_keys 幂等。
 */

const V2C = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  requests: C.COLLECTION_REQUESTS,
  records: C.COLLECTION_OIL_RECORDS,
  coupons: 'coupons',
  couponEvents: 'coupon_events',
  ledgerEntries: 'ledger_entries',
};

const V2B = {
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
};

const V2_MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  VERSION_CONFLICT: '订单已在其他设备更新，请刷新后重试',
  ORDER_STATE_CONFLICT: '订单当前状态不允许完成',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  CORRECTION_REQUIRED: '完成单作废必须走完成冲账',
  RELATED_DEBT_CONFLICT: '存在关联欠款结清或多条主账，需人工处理回款后再作废',
  COUPON_UNAVAILABLE: '券不可用或与原订单不匹配',
  COUPON_OWNER_MISMATCH: '该券不属于该订单客户',
  OVERPAYMENT_NOT_ALLOWED: '实收与代金券合计不能超过本单应收',
  PAPER_EVIDENCE_REQUIRED: '纸券照片与面额必填，且必须为本人上传的云存储文件',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

// 纸券云文件真实性校验缝：默认按形状放行（cloud:// 前缀已在纯函数层校验）；
// 真实 MIME/租户/上传者绑定=部署前置（receipt-B07-start-addendum 裁定 2），离线以注入缝证明拒绝路径。
let paperFileVerifier = null;

function v2RequestId() {
  return 'or-' + crypto.randomBytes(8).toString('hex');
}

function v2Ok(data) {
  return { code: 0, data: data };
}

function v2Fail(code, requestId, retryable, message, diagnostic) {
  const result = {
    code: code,
    message: message || V2_MESSAGES[code] || V2_MESSAGES.RETRYABLE,
    requestId: requestId,
    retryable: !!retryable,
  };
  if (typeof diagnostic === 'string' && /^[A-Z0-9_]{8,80}$/.test(diagnostic)) result.diagnostic = diagnostic;
  return result;
}

function v2Hash(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function v2TxError(code) {
  const err = new Error(code);
  err.__code = code;
  return err;
}

/** 只从错误里提取固定分类，不回传/记录 SDK 原文。 */
function v2SafeDiagnostic(err) {
  const text = [err && err.code, err && err.name, err && err.message].join(' ').toUpperCase();
  if (/TIMEOUT|TIMEDOUT|DEADLINE|ETIMEDOUT/.test(text)) return 'TX_TIMEOUT';
  if (/CONFLICT|WRITE_CONFLICT|ABORTED|TRANSACTION_RETRY|CONTENTION/.test(text)) return 'TX_CONFLICT';
  if (/UNAVAILABLE|RESOURCE_EXHAUSTED|BUSY/.test(text)) return 'TX_UNAVAILABLE';
  if (/PERMISSION|FORBIDDEN/.test(text)) return 'TX_PERMISSION';
  return 'TX_UNCLASSIFIED';
}

/** 安全错误原子：只保留固定错误名/码，不记录原始消息、对象或堆栈。 */
function v2SafeErrorAtom(value) {
  const text = String(value == null ? '' : value).toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return text || 'NONE';
}

function v2ExtraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

async function v2GetDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function v2GetFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function v2LoadContext(token) {
  if (typeof token !== 'string' || token === '') return { error: 'INVALID_PARAM' };
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await v2GetFirst(V2C.sessions, { kind: 'context', tokenHash: contextV2.hashToken(token) });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await v2GetDoc(V2C.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await v2GetFirst(V2C.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await v2GetFirst(V2C.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  return { record: record, verdict: verdict };
}

function profilePending(account) {
  if (!account || account.onboardingRevision !== 1 || !account.onboarding || account.onboarding.selectedIdentity !== 'user') return false;
  const user = account.onboarding.user || {};
  if (Number.isSafeInteger(user.profileCompletedAt) && user.profileCompletedAt > 0) return false;
  return !String(account.personalProfile && account.personalProfile.displayName || '').trim() ||
    !String(user.serviceDraft && user.serviceDraft.shopName || '').trim();
}

/** completeV2 操作者：owner=admin；user(role=finance|staff)。sales/user/其他拒绝。 */
function v2OperatorOf(verdict) {
  if (!verdict) return null;
  if (verdict.identity === contextV2.constants.IDENTITY_OWNER) {
    return { kind: 'admin', role: 'admin', accountId: verdict.accountId, memberId: null, tenantId: verdict.tenantId };
  }
  if (verdict.identity === contextV2.constants.IDENTITY_USER) {
    const role = String(verdict.role || '');
    if (role === 'finance' || role === 'staff') {
      return { kind: role, role: role, accountId: verdict.accountId, memberId: verdict.memberId || null, tenantId: verdict.tenantId };
    }
  }
  return null;
}

/** 客户本人：只认 user/member 身份，不再由前端提交任何账号或租户字段。 */
function v2UserSelfOf(loaded) {
  const verdict = loaded && loaded.verdict;
  if (!verdict || verdict.identity !== contextV2.constants.IDENTITY_USER || verdict.role !== 'user') return null;
  return {
    tenantId: String(verdict.tenantId),
    accountId: String(loaded.record && loaded.record.accountId || ''),
    memberId: String(verdict.memberId || ''),
  };
}

async function v2OwnCustomerOf(self) {
  if (!self || !self.tenantId || !self.accountId) return null;
  const res = await db.collection(C.COLLECTION_USERS).where({
    tenant_id: self.tenantId,
    accountId: self.accountId,
    role: 'user',
    deleted: _.neq(true),
  }).limit(20).get();
  const rows = (res.data || []).filter(function (row) {
    return row && row.deleted !== true && String(row.tenant_id || '') === self.tenantId;
  });
  if (!rows.length) return null;
  const canonical = rows[0];
  // 迁移后同一 openid 可能保留多条兼容客户行；欠款结清必须按它们之和读取，
  // 否则后台更新了其中一条，客户主页仍会从另一条读到旧结清额。
  const settled = rows.filter(function (row) {
    return String(row._openid || '') === String(canonical._openid || '');
  }).reduce(function (sum, row) {
    return sum + (Number(row.debt_settled_total) || 0);
  }, 0);
  return Object.assign({}, canonical, { debt_settled_total: settled });
}

/**
 * 操作人名字快照：兼容投影行主键固定为 bridge_<accountId>，按主键直取。
 * 不使用 users.accountId 的集合查询——该查询失败会让整个完成记账在事务前中止。
 * 投影行缺失或停用时只回落固定角色文案，不读/不写 openid。
 */
async function v2OperatorName(operator) {
  const row = await v2GetDoc(C.COLLECTION_USERS, 'bridge_' + operator.accountId);
  if (row && row.deleted !== true && row.is_active !== false && row.nick_name) return String(row.nick_name);
  return operator.role === 'admin' ? '老板' : (operator.role === 'finance' ? '财务' : '工作人员');
}

function estimateOrders(rows) {
  // 只使用有来源订单的确认记录，排除手工账和旧个人自记。
  return oilEstimate.estimate(rows.filter(row => typeof row.request_id === 'string' && row.request_id.length > 0),
    Date.now(), C.WARN_PERCENT);
}

async function handleMySummaryV2(event) {
  const requestId = v2RequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event) || event.schemaVersion !== 2) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    if (v2ExtraParams(event, ['includeOilEstimate']).length ||
        (event.includeOilEstimate !== undefined && typeof event.includeOilEstimate !== 'boolean')) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2Fail(loaded.error, requestId, false);
    const self = v2UserSelfOf(loaded);
    if (!self) return v2Fail('FORBIDDEN', requestId, false);
    const own = await v2OwnCustomerOf(self);
    if (!own) return v2Fail('FORBIDDEN', requestId, false);
    const $ = db.command.aggregate;
    const result = await db.collection(C.COLLECTION_OIL_RECORDS)
      .aggregate()
      .match(_.and([{
        tenant_id: self.tenantId,
        user_openid: own._openid,
        confirmed: _.neq(false),
        deleted: _.neq(true),
      }, {
        // 只统计由订单完成生成的账；客户个人自记和手工账不进入消费/欠款口径。
        request_id: db.RegExp({ regexp: '.+', options: '' }),
      }]))
      .group({
        _id: null,
        paidYuan: $.sum('$paid_amount'),
        debtYuan: $.sum('$debt_amount'),
        couponCents: $.sum('$couponAmountCents'),
      })
      .limit(1)
      .end();
    const row = (result.list && result.list[0]) || {};
    const paidCents = Math.round((Number(row.paidYuan) || 0) * 100);
    const debtCents = Math.round((Number(row.debtYuan) || 0) * 100);
    const couponCents = Math.round(Number(row.couponCents) || 0);
    const settledCents = Math.round((Number(own.debt_settled_total) || 0) * 100);
    if (![paidCents, debtCents, couponCents, settledCents].every(Number.isSafeInteger)) {
      return v2Fail('RETRYABLE', requestId, true);
    }
    const totalConsumptionCents = paidCents + debtCents + couponCents;
    const paidIncludingCouponCents = paidCents + couponCents;
    const outstandingCents = Math.max(0, debtCents - settledCents);
    if (![totalConsumptionCents, paidIncludingCouponCents, outstandingCents].every(Number.isSafeInteger)) {
      return v2Fail('RETRYABLE', requestId, true);
    }
    const extra = {};
    if (event.includeOilEstimate) {
      try {
        const recent = await db.collection(C.COLLECTION_OIL_RECORDS).where({
          tenant_id: self.tenantId, user_openid: own._openid,
          confirmed: _.neq(false), deleted: _.neq(true),
        }).orderBy('recorded_at', 'desc').limit(50).get();
        const estimate = estimateOrders(recent.data || []);
        extra.oilEstimate = estimate.eligible ? {
          eligible: true, remainingLitres: estimate.remainingLitres, remainPercent: estimate.remainPercent,
        } : { eligible: false, reason: estimate.reason };
      } catch (_) { extra.oilEstimate = null; } // 估算失败不能干扰欠款判断
    }
    return v2Ok({
      ...extra,
      contractRevision: '2.2',
      totalConsumptionCents,
      paidIncludingCouponCents,
      outstandingCents,
      reviewLimitCents: C.DEBT_REVIEW_LIMIT * 100,
      hardLimitCents: C.DEBT_LIMIT * 100,
      asOf: new Date().toISOString(),
    });
  } catch (err) {
    if (err && err.ledger21) return v2Fail(err.code, requestId, err.code === 'RETRYABLE');
    console.error('[oilRecord] mySummary 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return v2Fail('RETRYABLE', requestId, true);
  }
}

async function handleCompleteV2(event) {
  const requestId = v2RequestId();
  let stage = 'VALIDATE';
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2Fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return v2Fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < V2B.RESERVED.length; i += 1) {
      if (event[V2B.RESERVED[i]] !== undefined) return v2Fail('INVALID_PARAM', requestId, false);
    }
    const extra = v2ExtraParams(event, ['orderId', 'expectedVersion', 'receivableAmountCents', 'paidAmountCents', 'debtAmountCents',
      'actualLitres', 'actualPaymentMethods', 'couponType', 'paperEvidence', 'remark', 'clientRequestId']);
    if (extra.length) return v2Fail('INVALID_PARAM', requestId, false);
    if (!(typeof event.clientRequestId === 'string' && V2B.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const orderId = String(event.orderId || '');
    if (!orderId) return v2Fail('INVALID_PARAM', requestId, false);
    const expectedVersion = Number(event.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return v2Fail('INVALID_PARAM', requestId, false);
    // 缺省（undefined）=0；显式 null 不偷换 0（任务书 §6）。
    if (event.paidAmountCents === null || event.debtAmountCents === null || event.receivableAmountCents === null) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const paid = completeV2.readCents(event.paidAmountCents === undefined ? 0 : event.paidAmountCents);
    if (paid === null) return v2Fail('INVALID_PARAM', requestId, false);
    const debtInput = event.debtAmountCents === undefined ? null : completeV2.readCents(event.debtAmountCents);
    if (event.debtAmountCents !== undefined && debtInput === null) return v2Fail('INVALID_PARAM', requestId, false);
    const receivableInput = event.receivableAmountCents === undefined
      ? null : completeV2.readCents(event.receivableAmountCents);
    if (event.receivableAmountCents !== undefined && receivableInput === null) return v2Fail('INVALID_PARAM', requestId, false);
    const litres = completeV2.readLitres(event.actualLitres);
    if (litres === null) return v2Fail('INVALID_PARAM', requestId, false);
    const methodsRes = completeV2.readPayMethods(event.actualPaymentMethods);
    if (!methodsRes.ok) return v2Fail('INVALID_PARAM', requestId, false);
    if (paid > 0 && methodsRes.methods.length === 0) return v2Fail('INVALID_PARAM', requestId, false);
    const couponTypeRaw = (event.couponType === undefined || event.couponType === null || event.couponType === '')
      ? null : String(event.couponType);
    if (couponTypeRaw !== null && completeV2.COUPON_TYPES.indexOf(couponTypeRaw) === -1) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    let paperEvidence = null;
    if (couponTypeRaw === 'paper') {
      const pe = completeV2.readPaperEvidence(event.paperEvidence);
      if (!pe.ok) return v2Fail(pe.code, requestId, false);
      paperEvidence = pe.evidence;
    } else if (event.paperEvidence !== undefined && event.paperEvidence !== null) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const remark = event.remark === undefined || event.remark === null ? '' : String(event.remark).trim();
    if (Array.from(remark).length > completeV2.REMARK_MAX) return v2Fail('INVALID_PARAM', requestId, false);

    stage = 'LOAD_CONTEXT';
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2Fail(loaded.error, requestId, false);
    const operator = v2OperatorOf(loaded.verdict);
    if (!operator) return v2Fail('FORBIDDEN', requestId, false);
    const tenantId = operator.tenantId;
    if (paperEvidence && typeof paperFileVerifier === 'function') {
      const verdict = paperFileVerifier(paperEvidence, { tenantId: tenantId, accountId: operator.accountId, memberId: operator.memberId });
      if (!verdict || !verdict.ok) return v2Fail('PAPER_EVIDENCE_REQUIRED', requestId, false);
    }

    const requestHash = v2Hash('oilRecord.completeV2|' + JSON.stringify({
      orderId: orderId, expectedVersion: expectedVersion, receivable: receivableInput,
      paid: paid, hasDebtInput: event.debtAmountCents !== undefined, debt: debtInput, litres: litres,
      methods: methodsRes.methods, couponType: couponTypeRaw, paperEvidence: paperEvidence, remark: remark,
    }));
    const keyId = 'rk_' + v2Hash([tenantId, operator.accountId, 'oilRecord.completeV2', event.clientRequestId].join('|')).slice(0, 40);
    stage = 'IDEMPOTENCY_READ';
    const existing = await v2GetDoc(V2C.requestKeys, keyId);
    if (existing && Number(existing.expiresAt) > Date.now()) {
      if (String(existing.requestHash) !== requestHash) return v2Fail('IDEMPOTENCY_CONFLICT', requestId, false);
      return v2Ok(existing.resultData);
    }
    stage = 'OPERATOR_NAME';
    const operatorName = await v2OperatorName(operator);
    const recordId = completeV2.recordIdOf(tenantId, orderId);
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    let resultData = null;
    stage = 'TRANSACTION';
    try {
      await db.runTransaction(async function (transaction) {
        // R8：先读幂等键，再读订单/券。并发同键请求不得产生第二次业务副作用。
        const keyGot = await transaction.collection(V2C.requestKeys).doc(keyId).get().catch(function () { return null; });
        const keyRow = keyGot && keyGot.data;
        if (keyRow && Number(keyRow.expiresAt) > nowMs) {
          if (String(keyRow.requestHash) !== requestHash) throw v2TxError('IDEMPOTENCY_CONFLICT');
          resultData = keyRow.resultData;
          return;
        }
        const gotOrder = await transaction.collection(V2C.requests).doc(orderId).get().catch(function () { return null; });
        const order = gotOrder && gotOrder.data;
        if (!order || String(order.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
        if (String(order.status) !== C.REQUEST_STATUS.ACCEPTED) throw v2TxError('ORDER_STATE_CONFLICT');
        const currentVersion = Number(order.version) || 1;
        if (currentVersion !== expectedVersion) throw v2TxError('VERSION_CONFLICT');
        const dup = await transaction.collection(V2C.records).doc(recordId).get().catch(function () { return null; });
        if (dup && dup.data && dup.data.deleted !== true) throw v2TxError('ORDER_STATE_CONFLICT');
        let couponAmount = 0;
        let couponId = null;
        if (order.couponId && String(order.couponState || '') === 'reserved' && couponTypeRaw !== 'electronic') {
          throw v2TxError('COUPON_UNAVAILABLE');
        }
        if (couponTypeRaw === 'electronic') {
          couponId = order.couponId ? String(order.couponId) : '';
          if (!couponId) throw v2TxError('COUPON_UNAVAILABLE');
          if (String(order.couponState || '') !== 'reserved') throw v2TxError('COUPON_UNAVAILABLE');
          const cRes = await transaction.collection(V2C.coupons).doc(couponId).get().catch(function () { return null; });
          const coupon = cRes && cRes.data;
          if (!coupon || String(coupon.tenantId) !== tenantId) throw v2TxError('COUPON_UNAVAILABLE');
          if (String(coupon.customerId) !== String(order.customerId || '')) throw v2TxError('COUPON_OWNER_MISMATCH');
          if (String(coupon.reservedOrderId || '') !== orderId) throw v2TxError('COUPON_UNAVAILABLE');
          if (String(coupon.status) !== 'reserved') throw v2TxError('COUPON_UNAVAILABLE');
          couponAmount = Math.max(0, Math.round(Number(coupon.faceValueCents) || 0));
          if (couponAmount <= 0) throw v2TxError('COUPON_UNAVAILABLE');
        } else if (couponTypeRaw === 'paper') {
          if (order.couponId) throw v2TxError('INVALID_PARAM');
          couponAmount = paperEvidence.faceValueCents;
        }
        const accounting = completeV2.deriveAccounting({
          receivableCents: receivableInput,
          paidCents: paid,
          debtCents: debtInput,
          couponCents: couponAmount,
        });
        if (!accounting.ok) throw v2TxError(accounting.code);
        const debt = accounting.debtCents;
        const consumption = accounting.consumptionCents;
        const confirmed = completeV2.autoConfirm(operator.kind, couponTypeRaw !== null);
        const row = completeV2.buildRecordRow({
          userOpenid: order.user_openid,
          tenantId: tenantId,
          customerId: order.customerId || null,
          actualLitres: litres,
          remark: remark,
          receivableAmountCents: accounting.receivableCents,
          paidAmountCents: paid,
          debtAmountCents: debt,
          operatorAccountId: operator.accountId,
          operatorRole: operator.role,
          operatorName: operatorName,
          orderId: orderId,
          couponAmountCents: couponAmount,
          couponType: couponTypeRaw,
          couponId: couponId,
          paperEvidence: paperEvidence,
          methods: methodsRes.methods,
          bookId: 'work:' + tenantId,
          confirmed: confirmed,
          recordedAt: new Date(nowMs),
        });
        await transaction.collection(V2C.records).doc(recordId).set({ data: row });
        const patch = completeV2.buildOrderPatch({
          expectedVersion: expectedVersion,
          confirmed: confirmed,
          receivableAmountCents: accounting.receivableCents,
          paidAmountCents: paid,
          debtAmountCents: debt,
          updatedAt: new Date(nowMs),
        });
        patch.status_logs = (order.status_logs || []).concat([
          { status: C.REQUEST_STATUS.DONE, at: nowIso, by: operator.accountId, note: '完成' },
        ]);
        await transaction.collection(V2C.requests).doc(orderId).update({ data: patch });
        let debtRevision = null;
        if (confirmed && debt > 0) {
          const touched = await debtState.touchDebtState(
            transaction, tenantId, order.user_openid, nowMs, 'oilRecord.completeV2'
          );
          debtRevision = touched.revision;
        }
        resultData = {
          recordId: recordId,
          confirmed: confirmed,
          receivableAmountCents: accounting.receivableCents,
          paidAmountCents: paid,
          couponAmountCents: couponAmount,
          debtAmountCents: debt,
          consumptionCents: consumption,
          debtRevision: debtRevision,
        };
        await transaction.collection(V2C.requestKeys).doc(keyId).set({
          data: {
            key: keyId, action: 'oilRecord.completeV2', tenantId: tenantId, accountId: operator.accountId,
            clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
            createdAt: nowMs, expiresAt: nowMs + V2B.REQUEST_KEY_TTL_MS,
          },
        });
      });
    } catch (err) {
      if (err && err.__code) return v2Fail(err.__code, requestId, false);
      const diagnostic = v2SafeDiagnostic(err);
      console.error('[oilRecord] completeV2 事务失败', { requestId: requestId, diagnostic: diagnostic });
      return v2Fail('RETRYABLE', requestId, true, undefined, diagnostic);
    }
    return v2Ok(resultData);
  } catch (err) {
    if (err && err.ledger21) return v2Fail(err.code, requestId, err.code === 'RETRYABLE');
    const diagnostic = v2SafeDiagnostic(err);
    console.error('[oilRecord] completeV2 执行失败', {
      code: 'READ_FAILED', requestId: requestId, stage: stage, diagnostic: diagnostic,
      errorName: v2SafeErrorAtom(err && err.name), errorCode: v2SafeErrorAtom(err && err.code),
    });
    return v2Fail('RETRYABLE', requestId, true, undefined, diagnostic + '_AT_' + stage);
  }
}

/* ===================== R8：完成单原子冲账 ===================== */

async function handleVoidCompletedV2(event) {
  const requestId = v2RequestId();
  let stage = 'VALIDATE';
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2Fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return v2Fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < V2B.RESERVED.length; i += 1) {
      if (event[V2B.RESERVED[i]] !== undefined) return v2Fail('INVALID_PARAM', requestId, false);
    }
    const extra = v2ExtraParams(event, ['orderId', 'expectedOrderVersion', 'expectedRecordVersion',
      'note', 'clientRequestId']);
    if (extra.length) return v2Fail('INVALID_PARAM', requestId, false);
    if (!(typeof event.clientRequestId === 'string' && V2B.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const orderId = String(event.orderId || '');
    const expectedOrderVersion = Number(event.expectedOrderVersion);
    if (!orderId || !Number.isInteger(expectedOrderVersion) || expectedOrderVersion < 1) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const hasExpectedRecord = event.expectedRecordVersion !== undefined &&
      event.expectedRecordVersion !== null && event.expectedRecordVersion !== '';
    const expectedRecordVersion = hasExpectedRecord ? Number(event.expectedRecordVersion) : null;
    if (hasExpectedRecord && (!Number.isInteger(expectedRecordVersion) || expectedRecordVersion < 1)) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    const note = event.note === undefined || event.note === null ? '' : String(event.note).trim();
    if (Array.from(note).length > 50) return v2Fail('INVALID_PARAM', requestId, false);

    stage = 'LOAD_CONTEXT';
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2Fail(loaded.error, requestId, false);
    const operator = v2OperatorOf(loaded.verdict);
    if (!operator || (operator.role !== 'admin' && operator.role !== 'finance')) {
      return v2Fail('FORBIDDEN', requestId, false);
    }
    const tenantId = operator.tenantId;
    const requestHash = v2Hash('oilRecord.voidCompletedV2|' + JSON.stringify({
      orderId: orderId,
      expectedOrderVersion: expectedOrderVersion,
      expectedRecordVersion: expectedRecordVersion,
      note: note,
    }));
    const keyId = 'rk_' + v2Hash([
      tenantId, operator.accountId, 'oilRecord.voidCompletedV2', event.clientRequestId,
    ].join('|')).slice(0, 40);

    stage = 'IDEMPOTENCY_READ';
    const existing = await v2GetDoc(V2C.requestKeys, keyId);
    if (existing && Number(existing.expiresAt) > Date.now()) {
      if (String(existing.requestHash) !== requestHash) return v2Fail('IDEMPOTENCY_CONFLICT', requestId, false);
      return v2Ok(existing.resultData);
    }

    const order = await v2GetDoc(V2C.requests, orderId);
    if (!order || order.deleted === true || String(order.tenant_id || '') !== tenantId) {
      return v2Fail('NOT_FOUND', requestId, false);
    }
    if (String(order.status) !== C.REQUEST_STATUS.DONE) return v2Fail('ORDER_STATE_CONFLICT', requestId, false);
    if ((Number(order.version) || 1) !== expectedOrderVersion) return v2Fail('VERSION_CONFLICT', requestId, false);

    // 事务 API 只做 doc 读写：先在事务外取得候选 ID，事务内逐条重读并最终判定。
    const recordIds = new Set([completeV2.recordIdOf(tenantId, orderId)]);
    if (order.recordId) recordIds.add(String(order.recordId));
    const recordMatches = await db.collection(V2C.records)
      .where({ tenant_id: tenantId, request_id: orderId, deleted: _.neq(true) })
      .limit(10)
      .get();
    (recordMatches.data || []).forEach(function (row) {
      if (row && row._id) recordIds.add(String(row._id));
    });
    const candidateRecordIds = Array.from(recordIds);

    const customerIds = new Set();
    if (order.customerId) customerIds.add(String(order.customerId));
    if (order.user_openid) {
      const customerMatches = await db.collection(C.COLLECTION_USERS)
        .where({ tenant_id: tenantId, _openid: String(order.user_openid), deleted: _.neq(true) })
        .limit(20)
        .get();
      (customerMatches.data || []).forEach(function (row) {
        if (row && row._id) customerIds.add(String(row._id));
      });
    }

    const operatorName = await v2OperatorName(operator);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let resultData = null;

    stage = 'TRANSACTION';
    try {
      await db.runTransaction(async function (transaction) {
        const keyGot = await transaction.collection(V2C.requestKeys).doc(keyId).get().catch(function () { return null; });
        const keyRow = keyGot && keyGot.data;
        if (keyRow && Number(keyRow.expiresAt) > nowMs) {
          if (String(keyRow.requestHash) !== requestHash) throw v2TxError('IDEMPOTENCY_CONFLICT');
          resultData = keyRow.resultData;
          return;
        }

        const orderGot = await transaction.collection(V2C.requests).doc(orderId).get().catch(function () { return null; });
        const currentOrder = orderGot && orderGot.data;
        if (!currentOrder || currentOrder.deleted === true ||
            String(currentOrder.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
        if (String(currentOrder.status) !== C.REQUEST_STATUS.DONE) throw v2TxError('ORDER_STATE_CONFLICT');
        const currentOrderVersion = Number(currentOrder.version) || 1;
        if (currentOrderVersion !== expectedOrderVersion) throw v2TxError('VERSION_CONFLICT');

        const mainRecords = [];
        for (let i = 0; i < candidateRecordIds.length; i += 1) {
          const rowGot = await transaction.collection(V2C.records)
            .doc(candidateRecordIds[i]).get().catch(function () { return null; });
          const row = rowGot && rowGot.data;
          if (!row) continue;
          if (String(row.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
          if (row.deleted === true) continue;
          if (String(row.request_id || '') !== orderId) throw v2TxError('RELATED_DEBT_CONFLICT');
          mainRecords.push(row);
        }
        if (mainRecords.length > 1) throw v2TxError('RELATED_DEBT_CONFLICT');
        const mainRecord = mainRecords[0] || null;
        const currentRecordVersion = mainRecord ? (Number(mainRecord.version) || 1) : null;
        if (mainRecord && (expectedRecordVersion === null || currentRecordVersion !== expectedRecordVersion)) {
          throw v2TxError(expectedRecordVersion === null ? 'INVALID_PARAM' : 'VERSION_CONFLICT');
        }

        let settledTotal = 0;
        const customerIdList = Array.from(customerIds);
        for (let i = 0; i < customerIdList.length; i += 1) {
          const customerGot = await transaction.collection(C.COLLECTION_USERS)
            .doc(customerIdList[i]).get().catch(function () { return null; });
          const customer = customerGot && customerGot.data;
          if (!customer) continue;
          if (String(customer.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
          settledTotal += Number(customer.debt_settled_total) || 0;
        }
        if (mainRecord && Number(mainRecord.debt_amount) > 0 && settledTotal > 0) {
          throw v2TxError('RELATED_DEBT_CONFLICT');
        }

        let coupon = null;
        let couponState = 'none';
        if (mainRecord && mainRecord.couponType === 'paper') couponState = 'not_electronic';
        if (mainRecord && mainRecord.couponType === 'electronic' && !currentOrder.couponId) {
          throw v2TxError('COUPON_UNAVAILABLE');
        }
        if (mainRecord && mainRecord.couponId &&
            String(mainRecord.couponId) !== String(currentOrder.couponId || '')) {
          throw v2TxError('COUPON_UNAVAILABLE');
        }
        if (currentOrder.couponId) {
          const couponGot = await transaction.collection(V2C.coupons)
            .doc(String(currentOrder.couponId)).get().catch(function () { return null; });
          coupon = couponGot && couponGot.data;
          if (!coupon || String(coupon.tenantId || '') !== tenantId) throw v2TxError('NOT_FOUND');
          if (String(coupon.customerId || '') !== String(currentOrder.customerId || '')) {
            throw v2TxError('COUPON_UNAVAILABLE');
          }
          const linkedOrderId = String(coupon.reservedOrderId || coupon.redeemedOrderId || '');
          if (linkedOrderId !== orderId) throw v2TxError('COUPON_UNAVAILABLE');
          if (['reserved', 'redeemed'].indexOf(String(coupon.status)) === -1) {
            throw v2TxError('COUPON_UNAVAILABLE');
          }
          const until = Date.parse(String(coupon.validUntilExclusive || ''));
          couponState = Number.isFinite(until) && until > nowMs ? 'available' : 'expired';
        }

        let auxiliary = null;
        let auxiliaryId = null;
        if (mainRecord) {
          auxiliaryId = mainRecord.linked_entry_id
            ? String(mainRecord.linked_entry_id)
            : 'coupon-expense:' + String(mainRecord._id);
          const auxGot = await transaction.collection(V2C.ledgerEntries)
            .doc(auxiliaryId).get().catch(function () { return null; });
          auxiliary = auxGot && auxGot.data;
          if (auxiliary) {
            if (String(auxiliary.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
            if (auxiliary.deleted === true || String(auxiliary.linked_main_record_id || '') !== String(mainRecord._id)) {
              throw v2TxError('RELATED_DEBT_CONFLICT');
            }
          }
        }

        const nextOrderVersion = currentOrderVersion + 1;
        const nextRecordVersion = mainRecord ? currentRecordVersion + 1 : null;
        const orderLogs = (currentOrder.status_logs || []).concat([{
          status: C.REQUEST_STATUS.TERMINATED,
          at: nowIso,
          by: operator.accountId,
          note: note || '管理端终止（作废）',
        }]);
        await transaction.collection(V2C.requests).doc(orderId).update({
          data: {
            status: C.REQUEST_STATUS.TERMINATED,
            status_logs: orderLogs,
            version: nextOrderVersion,
            updated_at: new Date(nowMs),
            voidedAt: nowIso,
            voidedByAccountId: operator.accountId,
            voidedByName: operatorName,
            voidReason: note,
          },
        });

        if (mainRecord) {
          const voidPatch = {
            deleted: true,
            voided: true,
            voidedAt: nowIso,
            voidedOrderId: orderId,
            voidedByAccountId: operator.accountId,
            voidedByName: operatorName,
            voidReason: note,
            updated_at: nowIso,
            version: nextRecordVersion,
          };
          await transaction.collection(V2C.records).doc(String(mainRecord._id)).update({ data: voidPatch });
          if (auxiliaryId && auxiliary) {
            await transaction.collection(V2C.ledgerEntries).doc(auxiliaryId).update({
              data: {
                deleted: true,
                voided: true,
                voidedAt: nowIso,
                voidedOrderId: orderId,
                voidedByAccountId: operator.accountId,
                voidedByName: operatorName,
                voidReason: note,
                updated_at: nowIso,
                version: (Number(auxiliary.version) || 1) + 1,
              },
            });
          }
        }

        if (coupon) {
          const nextCouponVersion = (Number(coupon.version) || 1) + 1;
          await transaction.collection(V2C.coupons).doc(String(coupon._id || currentOrder.couponId)).update({
            data: {
              status: couponState,
              reservedOrderId: null,
              releasedAt: nowIso,
              releasedOrderId: orderId,
              releasedByAccountId: operator.accountId,
              releasedByName: operatorName,
              voidedOrderId: orderId,
              voidedAt: nowIso,
              voidReason: note,
              version: nextCouponVersion,
              updatedAt: nowIso,
            },
          });
          const eventType = couponState === 'expired' ? 'expired' : 'released';
          const eventKey = 'coupon_events:' + String(currentOrder.couponId) + ':' + eventType + ':' + nextCouponVersion;
          await transaction.collection(V2C.couponEvents).doc(eventKey).set({
            data: {
              tenantId: tenantId,
              couponId: String(currentOrder.couponId),
              orderId: orderId,
              eventType: eventType,
              actorAccountId: operator.accountId,
              at: nowIso,
              idempotencyKey: eventKey,
            },
          });
        }

        let debtRevision = null;
        if (mainRecord && mainRecord.confirmed !== false) {
          const touched = await debtState.touchDebtState(
            transaction, tenantId, mainRecord.user_openid, nowMs, 'oilRecord.voidCompletedV2'
          );
          debtRevision = touched.revision;
        }
        resultData = {
          orderId: orderId,
          orderStatus: C.REQUEST_STATUS.TERMINATED,
          orderVersion: nextOrderVersion,
          recordId: mainRecord ? String(mainRecord._id) : null,
          recordVersion: nextRecordVersion,
          accountingVoided: !!mainRecord,
          couponState: couponState,
          voidedAt: nowIso,
          debtRevision: debtRevision,
        };
        await transaction.collection(V2C.requestKeys).doc(keyId).set({
          data: {
            key: keyId,
            action: 'oilRecord.voidCompletedV2',
            tenantId: tenantId,
            accountId: operator.accountId,
            clientRequestId: event.clientRequestId,
            requestHash: requestHash,
            resultData: resultData,
            createdAt: nowMs,
            expiresAt: nowMs + V2B.REQUEST_KEY_TTL_MS,
          },
        });
      });
    } catch (err) {
      if (err && err.__code) return v2Fail(err.__code, requestId, false);
      const diagnostic = v2SafeDiagnostic(err);
      console.error('[oilRecord] voidCompletedV2 事务失败', {
        requestId: requestId,
        diagnostic: diagnostic,
      });
      return v2Fail('RETRYABLE', requestId, true, undefined, diagnostic);
    }
    return v2Ok(resultData);
  } catch (err) {
    if (err && err.ledger21) return v2Fail(err.code, requestId, err.code === 'RETRYABLE');
    const diagnostic = v2SafeDiagnostic(err);
    console.error('[oilRecord] voidCompletedV2 执行失败', {
      code: 'READ_FAILED',
      requestId: requestId,
      stage: stage,
      diagnostic: diagnostic,
    });
    return v2Fail('RETRYABLE', requestId, true, undefined, diagnostic + '_AT_' + stage);
  }
}

exports.main = async (event = {}) => {
  // B07：completeV2 走 V2 面（contextToken 认证；旧动作路径一个字节不改）。
  if (event && typeof event === 'object' && event.action === 'mySummary') {
    return handleMySummaryV2(event);
  }
  if (event && typeof event === 'object' && event.action === 'completeV2') {
    return handleCompleteV2(event);
  }
  if (event && typeof event === 'object' && event.action === 'voidCompletedV2') {
    return handleVoidCompletedV2(event);
  }
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  const action = event.action || 'list';

  try {
    // 第 22 轮：先取 caller 的租户 —— 后面所有读写都按它（**前端传的一律不认**）
    const callerNow = await getCaller(OPENID);
    const scope = {
      tenantId: tenantOf(callerNow),
      platformAdmin: isPlatformAdmin(OPENID),
    };

    // ---------- 新增一条用油记录 ----------
    if (action === 'add') {
      // 未注册的 openid 不允许写业务数据：
      // 否则会产生"没有对应客户"的孤儿记录，后台看不到归属、统计也对不上。
      const caller = callerNow;
      if (!caller) {
        return fail(C.CODE.FORBIDDEN, '请先完成注册后再记录用油');
      }
      if (caller.is_active === false) {
        return fail(C.CODE.FORBIDDEN, '账号已停用，请联系管理员');
      }
      if (caller.accountId) {
        const account = await v2GetDoc('accounts', caller.accountId);
        if (profilePending(account)) return fail('PROFILE_REQUIRED', '请先完善个人称呼和门店资料');
      }

      const operator = canRecordForCustomer(caller);

      const amount = Number(event.amount);
      const remain = event.remain === undefined || event.remain === '' ? null : Number(event.remain);
      if (!(amount > 0) || amount > C.AMOUNT_MAX) {
        return fail(C.CODE.INVALID_PARAM, `加油量需大于 0 且不超过 ${C.AMOUNT_MAX} 升`);
      }
      if (remain !== null && (!(remain >= 0) || remain > C.AMOUNT_MAX)) {
        return fail(C.CODE.INVALID_PARAM, '剩余量不合法');
      }

      // ===== 归属：谁来记、记给谁 =====
      let targetOpenid = OPENID;
      let requestId = '';
      let targetRequest = null;

      if (operator) {
        // 工作人员 / 财务代客户记录：必须指明"哪一单"或"哪个客户"，
        // 而且**只认文档 id**，不认前端传来的 openid。
        requestId = event.requestId ? String(event.requestId) : '';
        const userId = event.userId ? String(event.userId) : '';

        if (requestId) {
          const found = await db
            .collection(C.COLLECTION_REQUESTS)
            .doc(requestId)
            .get()
            .catch(() => null);
          targetRequest = (found && found.data) || null;
          // 第 22 轮：跨租户的单当"不存在"（写路径只认本租户）
          if (!targetRequest || !writableInTenant(targetRequest, scope)) {
            return fail(C.CODE.NOT_FOUND, '申报单不存在');
          }
          if (targetRequest.status === C.REQUEST_STATUS.PENDING) {
            return fail(C.CODE.INVALID_PARAM, '请先接单，再接单之前不能记账');
          }
          if (targetRequest.status === C.REQUEST_STATUS.CANCELLED) {
            return fail(C.CODE.INVALID_PARAM, '已取消的申报单不能再记账');
          }
          // 第 6 轮：「终止」（管理端强制中止）与"已取消"同理 —— 不能再记账
          if (targetRequest.status === C.REQUEST_STATUS.TERMINATED) {
            return fail(C.CODE.INVALID_PARAM, '已终止的申报单不能再记账');
          }
          // 第 24 轮 hotfix（§53.5 处置）：同一申报单只允许存在一条未删记录 ——
          // 重复点"完成"不再双计（曾出现同 request_id 隔 10~12 秒写两条、收入被计两遍）。
          // 被软删的记录不算重复（删除即作废，允许补记）；真云唯一索引属控制台可选加固。
          const dupRes = await db
            .collection(C.COLLECTION_OIL_RECORDS)
            .where({ request_id: requestId, deleted: _.neq(true) })
            .limit(1)
            .get();
          if (dupRes.data && dupRes.data.length) {
            return fail(C.CODE.INVALID_PARAM, '这笔订单已经记过账了，请刷新后查看');
          }
          targetOpenid = targetRequest.user_openid;
        } else if (userId) {
          const foundUser = await db
            .collection(C.COLLECTION_USERS)
            .doc(userId)
            .get()
            .catch(() => null);
          const targetUser = foundUser && foundUser.data;
          if (!targetUser || !writableInTenant(targetUser, scope)) {
            return fail(C.CODE.NOT_FOUND, '客户不存在');
          }
          targetOpenid = targetUser._openid;
        } else {
          return fail(C.CODE.INVALID_PARAM, '内部人员记账必须指明申报单或客户');
        }
      }

      // ===== 收款与欠款：只有内部岗位（staff / finance / admin）能写 =====
      let paidAmount = 0;
      let debtAmount = 0;
      let payMethod = '';

      if (operator) {
        paidAmount = readMoney(event.paidAmount);
        debtAmount = readMoney(event.debtAmount);
        payMethod = event.payMethod ? String(event.payMethod) : '';

        if (!(paidAmount >= 0) || paidAmount > C.MONEY_MAX) {
          return fail(C.CODE.INVALID_PARAM, '本次收款金额不合法');
        }
        if (!(debtAmount >= 0) || debtAmount > C.MONEY_MAX) {
          return fail(C.CODE.INVALID_PARAM, '新增欠款金额不合法');
        }
        if (payMethod && ALL_PAY_METHOD.indexOf(payMethod) === -1) {
          return fail(C.CODE.INVALID_PARAM, '收款方式不合法');
        }
        // 收了钱就必须说明怎么收的；一分没收（纯欠账）时收款方式没有意义
        if (paidAmount > 0 && !payMethod) {
          return fail(C.CODE.INVALID_PARAM, '填了收款金额就必须选择收款方式');
        }
      }

      // ===== 入账确认（第 6 轮，需求方 2026-09-29："所有的订单在管理处确认才能入真正的账"）=====
      // 规则：
      //   · 内部人员（staff / finance）记的账 → **待确认**（confirmed=false），客户看不到、不进账面、不参与超限；
      //   · **老板（admin）自己录的** → 直接已确认（"自己录的自己认"，§5.4 的默认口径）；
      //   · 客户自己记的那条 → 视为已确认：它不是"订单入账"，没有钱、也没有经手人，
      //     而且要立刻出现在客户自己的"我的记录 / 余量"里，否则等于把用户刚写的东西藏起来。
      const autoConfirmed = !operator || caller.role === C.ROLE.ADMIN;

      const doc = {
        user_openid: targetOpenid, // 关键：来自上下文或数据库，前端改不了
        // 第 22 轮：租户从 caller 继承（前端传的一律不认）；业务集合的 store_id 语义不变
        tenant_id: scope.tenantId,
        amount,
        remain,
        remark: event.remark ? String(event.remark).slice(0, C.REMARK_MAX) : '',
        paid_amount: paidAmount,
        debt_amount: debtAmount,
        pay_method: paidAmount > 0 ? payMethod : '',
        operator_openid: operator ? OPENID : '', // 客户自己记的没有经手人
        request_id: requestId,
        // 入账确认（见上）：缺字段 = 已确认（旧数据兼容），所以未确认一律**显式写 false**
        confirmed: autoConfirmed,
        confirmed_at: autoConfirmed ? db.serverDate() : null,
        confirmed_by_name: autoConfirmed && operator ? caller.nick_name || '' : '',
        recorded_at: db.serverDate(),
      };

      let added;
      let requestStatus = '';
      const addedRecordId = 'or_' + crypto.randomBytes(20).toString('hex');
      await db.runTransaction(async function (transaction) {
      if (targetRequest) {
        const latest = await transaction.collection(C.COLLECTION_REQUESTS).doc(targetRequest._id).get();
        // V2.1：合法可记账状态＝已接单；已完成的单允许"软删后补记"（A-27 口径，不得比旧行为更严）。
        if (!latest.data || latest.data.tenant_id !== scope.tenantId ||
          (latest.data.status !== C.REQUEST_STATUS.ACCEPTED && latest.data.status !== C.REQUEST_STATUS.DONE)) {
          throw db.ledger21.error('ORDER_STATE_CONFLICT');
        }
      }
      await transaction.collection(C.COLLECTION_OIL_RECORDS).doc(addedRecordId).set({ data: doc });
      added = { _id: addedRecordId };

      // ===== 记账即完成：从申报单记的账，把单推到 done =====
      if (targetRequest) {
        requestStatus = targetRequest.status;
        if (targetRequest.status === C.REQUEST_STATUS.ACCEPTED) {
          const now = db.serverDate();
          await transaction.collection(C.COLLECTION_REQUESTS).doc(targetRequest._id).update({
              data: {
                status: C.REQUEST_STATUS.DONE,
                status_logs: (targetRequest.status_logs || []).concat([
                  { status: C.REQUEST_STATUS.DONE, at: now, by: OPENID, note: '记账完成' },
                ]),
                // 单据上也镜像一份确认状态：订单列表要显示"待确认 / 已确认"（缺字段 = 已确认）
                confirmed: autoConfirmed,
                // 第 7 轮：金额镜像两份一起写（订单卡要显示"收款 + 欠款"）。
                // ⚠️ 这只是**显示用的镜像**；红档已经改成实时现算（见 oilRequest 的 alertOf），
                //    镜像不参与判红，也不回填老订单。
                paid_amount: paidAmount,
                debt_amount: debtAmount,
                updated_at: now,
              },
          });
          requestStatus = C.REQUEST_STATUS.DONE;
        }
      }
      if (doc.confirmed !== false && debtAmount > 0) {
        await debtState.touchDebtState(
          transaction, scope.tenantId, targetOpenid, Date.now(), 'oilRecord.add'
        );
      }
      });

      return ok({
        recordId: added._id,
        requestId: requestId,
        requestStatus: requestStatus,
        confirmed: autoConfirmed,
      });
    }

    // ---------- 修改订单账用途 / 备注（第 13 轮）----------
    // 只有财务与老板可改；金额、油量、欠款、确认状态均不在白名单里，前端伪造也不会生效。
    if (action === 'updateLedgerMeta') {
      const caller = callerNow;
      const allowed = !!caller && caller.is_active !== false &&
        (caller.role === C.ROLE.FINANCE || caller.role === C.ROLE.ADMIN);
      if (!allowed) return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');

      const recordId = event.recordId ? String(event.recordId) : '';
      if (!recordId) return fail(C.CODE.INVALID_PARAM, '缺少账目标识');
      const found = await db.collection(C.COLLECTION_OIL_RECORDS).doc(recordId).get().catch(() => null);
      const record = found && found.data;
      // 第 22 轮：跨租户 / 不存在 → 统一 NOT_FOUND
      if (!record || !writableInTenant(record, scope)) return fail(C.CODE.NOT_FOUND, '账目不存在');

      const category = ledgerCategory(event.categoryKey, event.categoryText);
      if (!category) return fail(C.CODE.INVALID_PARAM, '用途不正确；选其他时请填写用途');
      const remark = String(event.remark || '').trim();
      if (remark.length > C.LEDGER_REMARK_MAX) {
        return fail(C.CODE.INVALID_PARAM, '备注不能超过 ' + C.LEDGER_REMARK_MAX + ' 个字');
      }

      const beforeCategoryKey = record.category_key || 'fuel';
      const beforeCategoryText = record.category_text || '加油';
      const beforeRemark = record.remark || '';
      const logs = (record.ledger_change_logs || []).slice();
      const now = db.serverDate();
      let changed = 0;
      if (beforeCategoryKey !== category.key || beforeCategoryText !== category.text) {
        logs.push({
          field: 'category',
          from: beforeCategoryText,
          to: category.text,
          at: now,
          by_name: caller.nick_name || '',
          by_role: caller.role,
        });
        changed += 1;
      }
      if (beforeRemark !== remark) {
        logs.push({
          field: 'remark',
          from: beforeRemark,
          to: remark,
          at: now,
          by_name: caller.nick_name || '',
          by_role: caller.role,
        });
        changed += 1;
      }
      if (changed) {
        await db.collection(C.COLLECTION_OIL_RECORDS).doc(recordId).update({
          data: {
            category_key: category.key,
            category_text: category.text,
            remark: remark,
            ledger_change_logs: logs.slice(-C.LEDGER_CHANGE_LOG_MAX),
            updated_at: now,
          },
        });
      }
      return ok({ changed: changed, confirmed: record.confirmed !== false });
    }

    const oilPushEnabled = process.env.OIL_REMINDER_ENABLED === '1';
    if (action === 'updateOilReminder') {
      if (!oilPushEnabled) return fail('FEATURE_RETIRED', '微信低油提醒暂不开放');
      const wantsEnabled = event.enabled === true;
      const marksPrompted = event.prompted === true;
      const authorizationState = String(event.authorizationState || '');
      if (event.enabled !== undefined && typeof event.enabled !== 'boolean' ||
          event.prompted !== undefined && typeof event.prompted !== 'boolean' ||
          authorizationState && ['accepted', 'rejected', 'unknown'].indexOf(authorizationState) === -1) {
        return fail(C.CODE.INVALID_PARAM, '提醒设置不完整');
      }
      if (!wantsEnabled && !marksPrompted && event.enabled !== false &&
          !authorizationState) return fail(C.CODE.INVALID_PARAM, '缺少提醒设置');
      const records = await db.collection(C.COLLECTION_OIL_RECORDS)
        .where(readWhere({ user_openid: OPENID, confirmed: _.neq(false), deleted: _.neq(true) }, scope))
        .orderBy('recorded_at', 'desc').limit(20).get();
      const estimate = oilEstimate.estimate(records.data || [], Date.now(), C.WARN_PERCENT);
      const profileId = oilReminderProfileId(scope.tenantId, OPENID);
      const old = await ensureOilReminderProfile(scope.tenantId, OPENID, callerNow && callerNow.accountId, estimate);
      const milestoneMs = old && old.eligibleAt ? Date.parse(old.eligibleAt) : 0;
      const promptAtMs = Number.isFinite(milestoneMs) ? milestoneMs + C.OIL_REMINDER_PROMPT_DAYS * 24 * 60 * 60 * 1000 : 0;
      const promptReached = promptAtMs > 0 && Date.now() >= promptAtMs;
      if ((wantsEnabled || marksPrompted) && !promptReached) {
        return fail(C.CODE.INVALID_PARAM, '完成5次订单满14天后才可开启提醒');
      }
      const templateId = String(process.env.OIL_REMINDER_TEMPLATE_ID || '').trim();
      if (wantsEnabled && !templateId) return fail(C.CODE.SERVICE_UNAVAILABLE, '微信提醒模板尚未配置');
      if (wantsEnabled && authorizationState !== 'accepted') {
        return fail(C.CODE.INVALID_PARAM, '请先完成微信订阅授权');
      }
      const now = Date.now();
      const next = {
        tenantId: scope.tenantId,
        userOpenid: OPENID,
        accountId: String(callerNow && callerNow.accountId || ''),
        eligibleAt: old && old.eligibleAt || estimate.eligibleAt || null,
        enabled: event.enabled === undefined ? !!(old && old.enabled) : wantsEnabled,
        authorizationState: authorizationState || (old && old.authorizationState) || 'unknown',
        promptedAt: marksPrompted ? now : Number(old && old.promptedAt) || 0,
        lastNotifiedOrderId: old && old.lastNotifiedOrderId || '',
        lastNotifiedAt: Number(old && old.lastNotifiedAt) || 0,
        lastAttemptAt: Number(old && old.lastAttemptAt) || 0,
        attemptedOrderId: old && old.attemptedOrderId || '',
        attemptedAt: Number(old && old.attemptedAt) || 0,
        attemptOutcome: old && old.attemptOutcome || '',
        lastError: old && old.lastError || '',
        deleted: false,
        updatedAt: now,
        createdAt: Number(old && old.createdAt) || now,
      };
      await db.collection(C.COLLECTION_OIL_REMINDER_PROFILES).doc(profileId).set({ data: next });
      return ok({
        oilEstimate: estimate,
        oilReminder: oilReminderView(next, estimate, templateId),
      });
    }

    // ---------- 查询自己的记录 + 是否该提醒 ----------
    if (action === 'list') {
      // 第 6 轮：客户侧**只看已确认**的记账（`confirmed !== false` —— 旧数据缺字段 = 已确认）
      const res = await db
        .collection(C.COLLECTION_OIL_RECORDS)
        // 第 24 轮 hotfix：软删的记录不再出现在客户"我的记录"里
        .where(readWhere({ user_openid: OPENID, confirmed: _.neq(false), deleted: _.neq(true) }, scope))
        .orderBy('recorded_at', 'desc')
        .limit(50)
        .get();

      const list = (res.data || []).map(toPublicRecord);

      // 取用户配置的容器容量，用来把"剩余量"换算成百分比
      const userRes = await db
        .collection(C.COLLECTION_USERS)
        .where({ _openid: OPENID })
        .limit(20)
        .get();
      const userRows = (userRes.data || []).filter(function (row) { return row && row.deleted !== true; });
      const user = userRows[0] || null;
      const settledTotal = userRows.reduce(function (sum, row) {
        return sum + (Number(row.debt_settled_total) || 0);
      }, 0);
      // 累计欠款：客户主页/加油页的**红字警示**用它（docs/05 A3-6 第一条）
      const totalDebt = await totalDebtFor(OPENID, settledTotal, scope);
      const latest = list[0] || null;
      const estimate = estimateOrders(res.data || []);
      const reminderProfile = oilPushEnabled
        ? await ensureOilReminderProfile(scope.tenantId, OPENID, callerNow && callerNow.accountId, estimate) : null;
      const templateId = String(process.env.OIL_REMINDER_TEMPLATE_ID || '').trim();
      const reminder = oilPushEnabled ? oilReminderView(reminderProfile, estimate, templateId)
        : { enabled: false, promptDue: false, templateConfigured: false, unavailable: true };

      return ok({
        list,
        latest,
        capacity: estimate.eligible ? estimate.capacityLitres : 0,
        remainPercent: estimate.eligible ? estimate.remainPercent : null,
        shouldRemind: !!estimate.shouldRemind,
        warnPercent: C.WARN_PERCENT,
        totalDebt,
        oilEstimate: estimate,
        oilReminder: reminder,
        pushEnabled: !!(reminder.enabled && reminder.templateConfigured),
      });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    if (err && err.ledger21) return fail(err.code, err.code);
    console.error('[oilRecord] 执行失败', err);
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

// 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
exports._test = {
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
  // B07：纸券云文件真实性校验缝（生产=部署前置真实绑定校验；离线注入证明拒绝路径）。
  setPaperFileVerifier: function (fn) {
    paperFileVerifier = typeof fn === 'function' ? fn : null;
  },
  extraParams: v2ExtraParams,
};

// B02: request-local ledger fence; other B01 actions keep their original handlers.
const originalMain21 = exports.main;
exports.main = async function (event = {}) {
  const gate = migrationGate.guard('oilRecord', event);
  if (gate) return gate;
  try { return await db.withRequest(event, () => originalMain21(event)); }
  catch (error) {
    const code = error && error.ledger21 ? error.code : 'RETRYABLE';
    return event.schemaVersion === 2 ? { code, message: code, retryable: code === 'RETRYABLE' } : { ok: false, code, message: code };
  }
};
