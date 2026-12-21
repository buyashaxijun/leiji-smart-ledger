/**
 * 云函数：ledgerList（财务 + 老板）。
 *
 * 统一读取两种账：
 *   1. oil_records：订单自动账，只把已收 paid_amount 当收入；欠款在发生时不算收入；
 *   2. ledger_entries：手工收入/支出，以及 userList.settleDebt 生成的欠款回收收入。
 *
 * 所有身份、确认和白名单判断均在云函数内完成；前端从不直连两个集合。
 *
 * 第 20 轮（B20-3）：新增 `remove` —— 账面明细行**长按删除**。
 *   · 角色只认 admin / finance（与其它动作同一道门），staff 与普通用户一律 FORBIDDEN；
 *   · **软删除**：该条写 `{deleted: true, deleted_at, deleted_by}`，**不物理删**（AGENTS.md 硬规则 4）；
 *     `deleted_by` 只存当时的**名称快照**，不存 openid（响应里也不下发这三个字段）；
 *   · 找不到 / 已删 → `NOT_FOUND`；重复删除同一条也走这条（不幂等，如实报错）；
 *   · 删除后 overview / annualOverview / list / detail 都不再算它 —— 月读取（monthRows）本来就过滤
 *     `deleted === true`，detail 的 oil_record 分支本轮补上了同一条过滤。
 *
 * JADE-02-B02（2026-10-06 · B02 财务服务端收口）：
 *   · overview / annualOverview 按 DEV-06 做**服务端角色白名单投影**；
 *   · finance 只回对账标量（overview: month/income/expense/balance/pendingCount；
 *     annualOverview: year/income/expense/balance），不再返回 rankBy / ranking /
 *     months / categoryBreakdown；rankBy 等分析参数对 finance 忽略且不返回排行；
 *   · admin 过渡期保留全部旧字段（旧客户端兼容），新统计切 statistics 后另行清理；
 *   · list / detail / pendingRecords 保持原租户业务数据与原分页，不新增客户画像。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const amendments21 = require('./lib/amendments');
const debtState = require('./lib/debt-state');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = amendments21.createLedgerDatabase(cloud.database(), require('./lib/context-v2'), cloud, 'ledgerList');
const _ = db.command;

// B05：V2 动作面依赖（云函数独立打包，不引用兄弟云函数目录）。
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');

const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_OIL_RECORDS: 'oil_records',
  COLLECTION_LEDGER_ENTRIES: 'ledger_entries',
  ROLE: { FINANCE: 'finance', ADMIN: 'admin' },
  DIRECTION: { INCOME: 'income', EXPENSE: 'expense' },
  SOURCE: { MANUAL: 'manual', DEBT_SETTLEMENT: 'debt_settlement' },
  CATEGORY: {
    transport: '运输',
    purchase: '进货',
    fuel: '加油',
    loss: '损耗',
    reimbursement: '报销',
    travel: '差旅',
    stove: '灶具',
    deposit: '押金',
    oil_barrel: '油桶',
    other: '其他',
    debt_settlement: '欠款回收',
  },
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    NOT_FOUND: 'NOT_FOUND',
    INTERNAL: 'INTERNAL',
  },
  MONEY_MAX: 1000000,
  REMARK_MAX: 200,
  CATEGORY_TEXT_MAX: 20,
  LIST_LIMIT: 100,
  LIST_LIMIT_MAX: 200,
  READ_BATCH: 500,
  CHANGE_LOG_MAX: 200,
  // 第 22 轮：默认租户 + 平台超管名单（跨租户**只读**）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
};

function ok(data) {
  return { ok: true, data: data };
}

function fail(code, message) {
  return { ok: false, code: code, message: message };
}

async function getCaller(openid) {
  if (!openid) return null;
  const res = await db.collection(C.COLLECTION_USERS).where({ _openid: openid }).limit(1).get();
  return (res.data && res.data[0]) || null;
}

function canUseLedger(caller) {
  return !!caller && caller.is_active !== false &&
    (caller.role === C.ROLE.FINANCE || caller.role === C.ROLE.ADMIN);
}

/** 第 22 轮：调用者租户（只从 users 记录读；缺字段按默认租户兜底 —— 前端传的一律不认） */
function tenantOf(user) {
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/** 平台超管（跨租户**只读**）：名单写在云函数内、默认空 */
function isPlatformAdmin(openid) {
  return !!openid && C.PLATFORM_ADMINS.indexOf(openid) !== -1;
}

/** 读路径租户条件：普通角色只看本租户；平台超管不加约束（只读） */
function readWhere(cond, scope) {
  if (scope && scope.platformAdmin) return cond || null;
  const tenant = { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
  if (!cond || !Object.keys(cond).length) return tenant;
  return _.and([cond, tenant]);
}

/** 写路径租户条件：平台超管也不放宽（命中者只能跨租户**读**） */
function ownTenant(scope) {
  return { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
}

/** 读单条：跨租户 = 不存在（NOT_FOUND，不泄漏存在性）；平台超管可读 */
function readableInTenant(row, scope) {
  if (!row) return false;
  if (scope && scope.platformAdmin) return true;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

/** 写单条：只认本租户 */
function writableInTenant(row, scope) {
  if (!row) return false;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

function pad(value) {
  return String(value).padStart(2, '0');
}

/** 自然月边界固定按亚洲/上海（UTC+8）换算成 UTC Date。 */
function monthRange(value) {
  const hit = /^(\d{4})-(\d{2})$/.exec(String(value || ''));
  let year;
  let month;
  if (hit) {
    year = Number(hit[1]);
    month = Number(hit[2]);
  } else {
    const shifted = new Date(Date.now() + 8 * 60 * 60 * 1000);
    year = shifted.getUTCFullYear();
    month = shifted.getUTCMonth() + 1;
  }
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  const startMs = Date.UTC(year, month - 1, 1) - 8 * 60 * 60 * 1000;
  const endMs = Date.UTC(year, month, 1) - 8 * 60 * 60 * 1000;
  return {
    month: year + '-' + pad(month),
    start: new Date(startMs),
    end: new Date(endMs),
  };
}

/** 自然年边界同样固定按亚洲/上海（UTC+8）换算成 UTC Date。 */
function yearRange(value) {
  const hit = /^(\d{4})$/.exec(String(value || ''));
  if (!hit) return null;
  const year = Number(hit[1]);
  if (year < 2000 || year > 2100) return null;
  const startMs = Date.UTC(year, 0, 1) - 8 * 60 * 60 * 1000;
  const endMs = Date.UTC(year + 1, 0, 1) - 8 * 60 * 60 * 1000;
  return { year: String(year), start: new Date(startMs), end: new Date(endMs) };
}

function timeValue(value) {
  if (value && value.__serverDate) return Date.now();
  const date = value instanceof Date ? value : new Date(value || 0);
  const time = date.getTime();
  return Number.isFinite(time) ? time : 0;
}

function moneyCents(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

function centsMoney(value) {
  return Math.round(Number(value) || 0) / 100;
}

function monthWhere(field, range, scope) {
  const left = {};
  const right = {};
  left[field] = _.gte(range.start);
  right[field] = _.lt(range.end);
  // 第 22 轮：月读取同样卡租户（平台超管读时不加）
  const parts = [left, right];
  if (!(scope && scope.platformAdmin)) parts.push(ownTenant(scope));
  return _.and(parts);
}

async function fetchAll(collectionName, where, orderField) {
  const rows = [];
  let offset = 0;
  while (true) {
    let query = db.collection(collectionName);
    if (where) query = query.where(where);
    if (orderField) query = query.orderBy(orderField, 'desc');
    const res = await query.skip(offset).limit(C.READ_BATCH).get();
    const page = (res && res.data) || [];
    rows.push.apply(rows, page);
    if (page.length < C.READ_BATCH) return rows;
    offset += page.length;
  }
}

async function monthRows(range, scope) {
  const results = await Promise.all([
    fetchAll(C.COLLECTION_OIL_RECORDS, monthWhere('recorded_at', range, scope), 'recorded_at'),
    fetchAll(
      C.COLLECTION_LEDGER_ENTRIES,
      monthWhere('occurred_at', range, scope),
      'occurred_at'
    ),
    // 门店快照映射用的用户表：同样限本租户（平台超管读时放宽）
    fetchAll(C.COLLECTION_USERS, readWhere(null, scope) || null),
  ]);
  const userByOpenid = {};
  const userById = {};
  results[2].forEach(function (user) {
    userByOpenid[user._openid] = user;
    userById[user._id] = user;
  });
  return {
    oil: results[0].filter(function (record) { return record.deleted !== true; }),
    ledger: results[1].filter(function (entry) { return entry.deleted !== true; }),
    userByOpenid: userByOpenid,
    userById: userById,
  };
}

function shanghaiDateKey(value) {
  const shifted = new Date(timeValue(value) + 8 * 60 * 60 * 1000);
  return shifted.getUTCFullYear() + '-' + pad(shifted.getUTCMonth() + 1) + '-' + pad(shifted.getUTCDate());
}

function shanghaiMonthIndex(value) {
  const shifted = new Date(timeValue(value) + 8 * 60 * 60 * 1000);
  return shifted.getUTCMonth();
}

/**
 * 保持旧版数字 cursor，同时保证新生成的页永远不会把上海自然日拆开。
 * 若单日条数超过 pageSize，该页会完整返回这一天。
 */
function completeDayPage(entries, cursor, limit) {
  const start = Math.min(entries.length, Math.max(0, cursor));
  let end = Math.min(entries.length, start + limit);
  if (end > start && end < entries.length) {
    const terminalDay = shanghaiDateKey(entries[end - 1].occurred_at);
    while (end < entries.length && shanghaiDateKey(entries[end].occurred_at) === terminalDay) end += 1;
  }
  return {
    list: entries.slice(start, end),
    next: end,
  };
}

function storeText(user) {
  if (!user) return '未关联门店';
  return user.shop_address || user.nick_name || '未关联门店';
}

function toOilEntry(record, user) {
  return {
    id: record._id,
    source: 'oil_record',
    source_type: 'order',
    direction: C.DIRECTION.INCOME,
    category_key: record.category_key || 'fuel',
    category_text: record.category_text || C.CATEGORY.fuel,
    amount: Number(record.paid_amount) || 0,
    occurred_at: record.recorded_at,
    store_id: (user && user._id) || '',
    store_name_snapshot: storeText(user),
    remark: record.remark || '',
    remarkFileIds: Array.isArray(record.remarkFileIds) ? record.remarkFileIds.map(String).slice(0, 5) : [],
    confirmed: record.confirmed !== false,
    confirmed_at: record.confirmed_at || null,
    confirmed_by_name: record.confirmed_by_name || '',
    request_id: record.request_id || '',
    oil_amount: Number(record.amount) || 0,
    debt_amount: Number(record.debt_amount) || 0,
    change_logs: record.ledger_change_logs || [],
  };
}

function toManualEntry(entry) {
  return {
    id: entry._id,
    source: 'ledger_entry',
    source_type: entry.source_type || C.SOURCE.MANUAL,
    direction: entry.direction === C.DIRECTION.EXPENSE ? C.DIRECTION.EXPENSE : C.DIRECTION.INCOME,
    category_key: entry.category_key || 'other',
    category_text: entry.category_text || C.CATEGORY.other,
    amount: Number(entry.amount) || 0,
    occurred_at: entry.occurred_at,
    store_id: entry.store_id || '',
    store_name_snapshot: entry.store_name_snapshot || '未关联门店',
    remark: entry.remark || '',
    remarkFileIds: Array.isArray(entry.remarkFileIds) ? entry.remarkFileIds.map(String).slice(0, 5) : [],
    confirmed: entry.confirmed === true,
    confirmed_at: entry.confirmed_at || null,
    confirmed_by_name: entry.confirmed_by_name || '',
    change_logs: entry.change_logs || [],
  };
}

function mergedEntries(rows) {
  const oil = rows.oil.map(function (record) {
    return toOilEntry(record, rows.userByOpenid[record.user_openid]);
  });
  const manual = rows.ledger.map(toManualEntry);
  return oil.concat(manual);
}

function validDirection(value) {
  return value === C.DIRECTION.INCOME || value === C.DIRECTION.EXPENSE;
}

function readAmount(value) {
  const amount = Number(value);
  const cents = moneyCents(amount);
  return Number.isFinite(amount) && cents > 0 && cents <= C.MONEY_MAX * 100
    ? centsMoney(cents)
    : null;
}

function cleanRemark(value) {
  return String(value || '').trim().slice(0, C.REMARK_MAX);
}

function cleanRemarkFileIds(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 5) return null;
  const ids = value.map(function (item) { return String(item || '').trim(); });
  if (ids.some(function (id) { return !/^cloud:\/\//.test(id); })) return null;
  return Array.from(new Set(ids.filter(Boolean)));
}

/**
 * `settlement_key` 有唯一索引，手工账也必须写非空唯一值。
 * 只用服务端安全随机源，不含 openid，也不接受 event 覆盖。
 */
function manualSettlementKey() {
  return 'manual_' + crypto.randomBytes(24).toString('hex');
}

function categoryOf(keyValue, textValue, allowDebtSettlement) {
  const key = String(keyValue || 'other');
  if (key === 'debt_settlement' && allowDebtSettlement) {
    return { key: key, text: C.CATEGORY.debt_settlement };
  }
  if (!Object.prototype.hasOwnProperty.call(C.CATEGORY, key) || key === 'debt_settlement') return null;
  let text = String(textValue || '').trim();
  if (key === 'other') {
    if (!text || text === C.CATEGORY.other || text.length > C.CATEGORY_TEXT_MAX) return null;
  } else {
    text = C.CATEGORY[key];
  }
  return { key: key, text: text };
}

function occurredAtOf(value) {
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  if (!Number.isFinite(time)) return null;
  const year = date.getUTCFullYear();
  if (year < 2000 || year > 2100) return null;
  return date;
}

async function resolveStore(storeId, scope) {
  const id = String(storeId || '');
  if (!id) return { id: '', name: '' };
  const res = await db.collection(C.COLLECTION_USERS).doc(id).get().catch(function () { return null; });
  const user = res && res.data;
  // 第 22 轮：门店（= 客户用户）必须**同租户**，跨租户当不存在
  if (!user || !writableInTenant(user, scope) || user.role !== 'user' || user.is_active === false) return null;
  return { id: user._id, name: storeText(user) };
}

function rankRows(entries, rankBy) {
  const sums = {};
  entries.forEach(function (entry) {
    if (!entry.confirmed || entry.direction !== C.DIRECTION.INCOME || !(entry.amount > 0)) return;
    const label = rankBy === 'store'
      ? (entry.store_name_snapshot || '未关联门店')
      : (entry.category_text || C.CATEGORY.other);
    sums[label] = (sums[label] || 0) + moneyCents(entry.amount);
  });
  return Object.keys(sums)
    .map(function (label) { return { label: label, amount: centsMoney(sums[label]) }; })
    .sort(function (a, b) { return b.amount - a.amount || a.label.localeCompare(b.label, 'zh-CN'); });
}

function annualOverview(range, entries) {
  const incomeByMonth = new Array(12).fill(0);
  const expenseByMonth = new Array(12).fill(0);
  const categorySums = {};
  let incomeCents = 0;
  let expenseCents = 0;

  entries.forEach(function (entry) {
    if (!entry.confirmed) return;
    // B07：收入侧加入券抵扣（旧 V1 entry 无该字段=0，行为不变）；消费口径见 DEV-03。
    const couponCents = entry.direction === C.DIRECTION.EXPENSE
      ? 0 : Math.max(0, Math.round(Number(entry.coupon_amount_cents) || 0));
    const cents = moneyCents(entry.amount) + couponCents;
    if (!(cents > 0)) return;
    const monthIndex = shanghaiMonthIndex(entry.occurred_at);
    if (entry.direction === C.DIRECTION.EXPENSE) {
      expenseCents += cents;
      expenseByMonth[monthIndex] += cents;
      return;
    }
    incomeCents += cents;
    incomeByMonth[monthIndex] += cents;
    const label = entry.category_text || (entry.source === 'oil_record' ? C.CATEGORY.fuel : C.CATEGORY.other);
    categorySums[label] = (categorySums[label] || 0) + cents;
  });

  const months = incomeByMonth.map(function (income, index) {
    const expense = expenseByMonth[index];
    return {
      month: range.year + '-' + pad(index + 1),
      income: centsMoney(income),
      expense: centsMoney(expense),
      balance: centsMoney(income - expense),
    };
  });
  return {
    year: range.year,
    income: centsMoney(incomeCents),
    expense: centsMoney(expenseCents),
    balance: centsMoney(incomeCents - expenseCents),
    months: months,
    categoryBreakdown: Object.keys(categorySums)
      .map(function (label) { return { label: label, amount: centsMoney(categorySums[label]) }; })
      .sort(function (a, b) { return b.amount - a.amount || a.label.localeCompare(b.label, 'zh-CN'); }),
  };
}

function changed(before, after) {
  if (before instanceof Date || after instanceof Date) return timeValue(before) !== timeValue(after);
  return JSON.stringify(before === undefined ? null : before) !== JSON.stringify(after === undefined ? null : after);
}

/* ===================== B05：V2 动作面（schemaVersion 2 ＋ contextToken） =====================
 * 命中 8 个动作且 schemaVersion:2 → V2 处理器；旧请求路径（openid 判定/旧信封）逐字节不动。
 * manager＝owner(admin) 或 user(role=finance)；bookId 语义见 receipt-B05-start-addendum 裁定 2；
 * 金额双写 amountCents（权威）＋amount（元镜像），读层 cents 优先。
 */

const V2 = {
  ACTIONS: ['list', 'overview', 'annualOverview', 'detail', 'addManual', 'updateManual', 'confirmManual', 'remove'].concat(amendments21.actions),
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
};

const V2C = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  books: 'ledger_books',
};

const V2_MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  LINKED_ENTRY_READ_ONLY: '关联账目不可单独删除，请从原订单冲账或更正回款',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

function v2RequestId() {
  return 'll-' + crypto.randomBytes(8).toString('hex');
}

function v2ok(data) {
  return { code: 0, data: data };
}

function v2fail(code, requestId, retryable, message) {
  return {
    code: code,
    message: message || V2_MESSAGES[code] || V2_MESSAGES.RETRYABLE,
    requestId: requestId,
    retryable: !!retryable,
  };
}

function v2Hash(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function codePoints2(text) {
  return Array.from(String(text === undefined || text === null ? '' : text));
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
  return { record: record, verdict: verdict, account: account };
}

function v2ManagerOf(loaded) {
  const verdict = loaded.verdict;
  const profile = loaded.account && loaded.account.personalProfile;
  const actorName = profile && profile.displayName ? String(profile.displayName) : (verdict.role === 'admin' ? '老板' : '财务');
  if (verdict.identity === 'owner') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), memberId: '',
      role: 'admin', actorName: actorName };
  }
  if (verdict.identity === 'user' && verdict.role === 'finance') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId),
      memberId: String(verdict.memberId || ''), role: 'finance', actorName: actorName };
  }
  return null;
}

function v2ExtraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

function v2WorkId(tenantId) {
  return 'work:' + tenantId;
}

/** bookId 解析：缺省（范围读）= work；显式 bookId 必须命中 work 或本租户 ledger_books 行。 */
async function v2ResolveBook(tenantId, rawBookId, required) {
  const value = rawBookId === undefined || rawBookId === null ? '' : String(rawBookId);
  if (!value) {
    if (required) return { ok: false, code: 'INVALID_PARAM' };
    return { ok: true, bookId: v2WorkId(tenantId) };
  }
  const bookId = value;
  if (bookId === v2WorkId(tenantId)) return { ok: true, bookId: bookId };
  const row = await v2GetFirst(V2C.books, { bookId: bookId, tenantId: tenantId });
  if (!row) return { ok: false, code: 'NOT_FOUND' };
  return { ok: true, bookId: bookId };
}

function v2EntryBookId(row, tenantId) {
  return row && row.bookId ? String(row.bookId) : v2WorkId(tenantId);
}

/** 金额（分）：amountCents 优先；旧行缺 cents 时 Math.round(amount×100)。 */
function v2CentsOf(row) {
  if (row && row.amountCents !== undefined && row.amountCents !== null && Number.isFinite(Number(row.amountCents))) {
    return Math.round(Number(row.amountCents));
  }
  return Math.round((Number(row && row.amount) || 0) * 100);
}

function v2ViewOil(record, user, tenantId) {
  const view = toOilEntry(record, user);
  view.bookId = v2WorkId(tenantId);
  view.amountCents = Math.round((Number(record.paid_amount) || 0) * 100);
  // B07：订单行带券抵扣额（入账=实收+券；券附属支出单列）＋真实记录版本。
  view.coupon_amount_cents = Math.max(0, Math.round(Number(record.couponAmountCents) || 0));
  view.version = Number(record.version) || 1;
  view.linked_main_record_id = record.linked_main_record_id || null;
  view.linked_entry_id = record.linked_entry_id || null;
  return view;
}

function v2ViewManual(entry, tenantId) {
  const view = toManualEntry(entry);
  view.bookId = v2EntryBookId(entry, tenantId);
  view.amountCents = v2CentsOf(entry);
  view.coupon_amount_cents = Number(entry.coupon_amount_cents) || (entry.source_type === 'coupon' ? v2CentsOf(entry) : 0);
  view.version = Number(entry.version) || 1;
  view.linked_main_record_id = entry.linked_main_record_id || null;
  view.linked_entry_id = entry.linked_entry_id || null;
  return view;
}

/** 某账本的当月视图（oil 恒 work；manual 按记录 bookId，缺省 work）。 */
async function v2BookEntries(bookId, range, tenantId) {
  const rows = await monthRows(range, { tenantId: tenantId, platformAdmin: false });
  const oil = rows.oil.map(function (record) {
    return v2ViewOil(record, rows.userByOpenid[record.user_openid], tenantId);
  }).filter(function (entry) { return entry.bookId === bookId; });
  const manual = rows.ledger.map(function (entry) {
    return v2ViewManual(entry, tenantId);
  }).filter(function (entry) { return entry.bookId === bookId; });
  return { oil: oil, manual: manual, all: oil.concat(manual) };
}

function v2RequestKeyId(action, tenantId, accountId, clientRequestId) {
  return 'rk_' + v2Hash([tenantId, accountId, 'ledgerList.' + action, clientRequestId].join('|')).slice(0, 40);
}

async function v2ReadKey(keyId, requestHash) {
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (!existing || Number(existing.expiresAt) <= Date.now()) return { state: 'none' };
  if (String(existing.requestHash) !== String(requestHash)) return { state: 'conflict' };
  return { state: 'replay', resultData: existing.resultData };
}

async function v2WriteKey(keyId, action, ctx, clientRequestId, requestHash, resultData) {
  const now = Date.now();
  await db.collection(V2C.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'ledgerList.' + action, tenantId: ctx.tenantId, accountId: ctx.accountId,
      clientRequestId: clientRequestId, requestHash: requestHash, resultData: resultData,
      createdAt: now, expiresAt: now + V2.REQUEST_KEY_TTL_MS,
    },
  });
}

async function v2Atomic21(keyId, requestHash, writer) {
  return db.runTransaction(async function (transaction) {
    const state = await v2ReadKey(keyId, requestHash);
    if (state.state === 'conflict') throw db.ledger21.error('IDEMPOTENCY_CONFLICT');
    if (state.state === 'replay') return v2ok(state.resultData);
    return writer(transaction);
  });
}

async function v2List(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['bookId', 'month', 'type', 'confirmState', 'cursor', 'limit']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const book = await v2ResolveBook(ctx.tenantId, event.bookId, false);
  if (!book.ok) return v2fail(book.code, requestId, false);
  const range = monthRange(event.month);
  if (!range) return v2fail('INVALID_PARAM', requestId, false);
  const type = event.type === C.DIRECTION.INCOME || event.type === C.DIRECTION.EXPENSE ? event.type : 'all';
  const confirmState = event.confirmState === 'pending' || event.confirmState === 'all' ? event.confirmState : 'confirmed';
  const cursor = Math.max(0, Number(event.cursor) || 0);
  const limit = Math.min(C.LIST_LIMIT_MAX, Math.max(1, Number(event.limit) || C.LIST_LIMIT));
  const views = (await v2BookEntries(book.bookId, range, ctx.tenantId)).all.filter(function (entry) {
    if (type !== 'all' && entry.direction !== type) return false;
    if (confirmState === 'pending' && entry.confirmed) return false;
    if (confirmState === 'confirmed' && !entry.confirmed) return false;
    if (confirmState !== 'pending' && entry.confirmed && entry.source === 'oil_record' &&
      !(entry.amount > 0) && !(Number(entry.coupon_amount_cents) > 0)) return false;
    return true;
  });
  views.sort(function (a, b) { return timeValue(b.occurred_at) - timeValue(a.occurred_at); });
  const page = completeDayPage(views, cursor, limit);
  return v2ok({
    bookId: book.bookId,
    month: range.month,
    list: page.list,
    total: views.length,
    nextCursor: page.next < views.length ? String(page.next) : '',
    hasMore: page.next < views.length,
  });
}

async function v2Overview(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['bookId', 'month']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const book = await v2ResolveBook(ctx.tenantId, event.bookId, false);
  if (!book.ok) return v2fail(book.code, requestId, false);
  const range = monthRange(event.month);
  if (!range) return v2fail('INVALID_PARAM', requestId, false);
  const entries = (await v2BookEntries(book.bookId, range, ctx.tenantId)).all;
  let incomeCents = 0;
  let expenseCents = 0;
  let pending = 0;
  entries.forEach(function (entry) {
    if (!entry.confirmed) { pending += 1; return; }
    if (entry.direction === C.DIRECTION.EXPENSE) {
      expenseCents += moneyCents(entry.amount);
      return;
    }
    // B07：入账收入=实际收款+券抵扣（DEV-03）；券附属在支出侧单列，不双算。
    incomeCents += moneyCents(entry.amount) + Math.max(0, Math.round(Number(entry.coupon_amount_cents) || 0));
  });
  return v2ok({
    bookId: book.bookId,
    month: range.month,
    income: centsMoney(incomeCents),
    expense: centsMoney(expenseCents),
    balance: centsMoney(incomeCents - expenseCents),
    pendingCount: pending,
  });
}

async function v2Annual(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['bookId', 'year']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const book = await v2ResolveBook(ctx.tenantId, event.bookId, false);
  if (!book.ok) return v2fail(book.code, requestId, false);
  const range = yearRange(event.year);
  if (!range) return v2fail('INVALID_PARAM', requestId, false);
  const entries = (await v2BookEntries(book.bookId, range, ctx.tenantId)).all;
  const data = annualOverview(range, entries);
  return v2ok(Object.assign({ bookId: book.bookId }, data));
}

async function v2Detail(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['source', 'id', 'bookId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const source = String(event.source || '');
  const id = String(event.id || '');
  if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) return v2fail('INVALID_PARAM', requestId, false);
  const requested = event.bookId === undefined || event.bookId === null ? '' : String(event.bookId);
  if (source === 'oil_record') {
    const record = await v2GetDoc(C.COLLECTION_OIL_RECORDS, id);
    if (!record || record.deleted === true || String(record.tenant_id || '') !== ctx.tenantId) {
      return v2fail('NOT_FOUND', requestId, false);
    }
    if (requested && requested !== v2WorkId(ctx.tenantId)) return v2fail('NOT_FOUND', requestId, false);
    const users = await db.collection(C.COLLECTION_USERS).where({ _openid: record.user_openid }).limit(1).get();
    const entry = v2ViewOil(record, (users.data && users.data[0]) || null, ctx.tenantId);
    const detail = await amendments21.service(db, ctx).detail({ source, id }, entry.bookId);
    return v2ok(Object.assign(detail, { entry, bookId: entry.bookId,
      allowed: { edit: detail.capabilities.canEditPending, fields: detail.allowedFields, confirm: detail.capabilities.canConfirm } }));
  }
  const row = await v2GetDoc(C.COLLECTION_LEDGER_ENTRIES, id);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== ctx.tenantId) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const bookId = v2EntryBookId(row, ctx.tenantId);
  if (requested && requested !== bookId) return v2fail('NOT_FOUND', requestId, false);
  const entry = v2ViewManual(row, ctx.tenantId);
  const editable = entry.source_type === C.SOURCE.MANUAL;
  const detail = await amendments21.service(db, ctx).detail({ source, id }, bookId);
  return v2ok(Object.assign(detail, {
    entry: entry,
    bookId: bookId,
    allowed: {
      edit: editable && !entry.confirmed,
      fields: detail.allowedFields,
      confirm: editable && !entry.confirmed,
    },
  }));
}

function v2ReadAmountCents(value) {
  const cents = Number(value);
  if (!Number.isInteger(cents) || cents <= 0 || cents > C.MONEY_MAX * 100) return null;
  return cents;
}

function v2YuanMirror(cents) {
  return Number((cents / 100).toFixed(2));
}

async function v2AddManual(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['bookId', 'direction', 'categoryKey', 'categoryText', 'amountCents', 'occurredAt', 'storeId', 'remark', 'remarkFileIds', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  // “记一笔”在工作账本默认路径不带 bookId；缺省必须落到本租户 work，
  // 只有显式手工账本才要求命中 ledger_books。
  const book = await v2ResolveBook(ctx.tenantId, event.bookId, false);
  if (!book.ok) return v2fail(book.code, requestId, false);
  const requestHash = v2Hash('ledgerList.addManual|' + JSON.stringify({
    bookId: book.bookId, direction: event.direction === undefined ? null : String(event.direction),
    categoryKey: event.categoryKey === undefined ? null : String(event.categoryKey),
    categoryText: event.categoryText === undefined ? null : String(event.categoryText),
    amountCents: event.amountCents === undefined ? null : event.amountCents,
    occurredAt: event.occurredAt === undefined ? null : String(event.occurredAt),
    storeId: event.storeId === undefined ? null : String(event.storeId),
    remark: event.remark === undefined ? null : String(event.remark),
    remarkFileIds: event.remarkFileIds === undefined ? null : event.remarkFileIds,
  }));
  const keyId = v2RequestKeyId('addManual', ctx.tenantId, ctx.accountId, event.clientRequestId);
  const keyState = await v2ReadKey(keyId, requestHash);
  if (keyState.state === 'conflict') return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return v2ok(keyState.resultData);
  const direction = String(event.direction || '');
  const category = categoryOf(event.categoryKey, event.categoryText, false);
  const cents = v2ReadAmountCents(event.amountCents);
  const occurredAt = occurredAtOf(event.occurredAt);
  const store = await resolveStore(event.storeId, { tenantId: ctx.tenantId, platformAdmin: false });
  const remarkFileIds = cleanRemarkFileIds(event.remarkFileIds);
  if (!validDirection(direction)) return v2fail('INVALID_PARAM', requestId, false);
  if (!category) return v2fail('INVALID_PARAM', requestId, false);
  if (cents === null) return v2fail('INVALID_PARAM', requestId, false);
  if (!occurredAt) return v2fail('INVALID_PARAM', requestId, false);
  if (!store) return v2fail('NOT_FOUND', requestId, false);
  if (remarkFileIds === null) return v2fail('INVALID_PARAM', requestId, false);
  const now = db.serverDate();
  const doc = {
    tenant_id: ctx.tenantId,
    bookId: book.bookId,
    schemaVersion: 2,
    direction: direction,
    category_key: category.key,
    category_text: category.text,
    amountCents: cents,
    amount: v2YuanMirror(cents),
    occurred_at: occurredAt,
    store_id: store.id,
    store_name_snapshot: store.name,
    remark: cleanRemark(event.remark),
    remarkFileIds: remarkFileIds,
    source_type: C.SOURCE.MANUAL,
    settlement_key: manualSettlementKey(),
    version: 1,
    confirmed: true,
    confirmed_at: now,
    confirmed_by_member_id: ctx.memberId || ctx.role,
    deleted: false,
    change_logs: [],
    created_at: now,
    updated_at: now,
    created_by_member_id: ctx.memberId || ctx.role,
    created_by_account_id: ctx.accountId,
    created_by_role: ctx.role,
  };
  return v2Atomic21(keyId, requestHash, async function () {
  const added = await db.collection(C.COLLECTION_LEDGER_ENTRIES).add({ data: doc });
  const resultData = { id: added._id, bookId: book.bookId, confirmed: true, amountCents: cents };
  await v2WriteKey(keyId, 'addManual', ctx, event.clientRequestId, requestHash, resultData);
  return v2ok(resultData);
  });
}

async function v2UpdateManual(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['id', 'bookId', 'direction', 'categoryKey', 'categoryText', 'amountCents', 'occurredAt', 'storeId', 'remark', 'remarkFileIds', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const id = String(event.id || '');
  if (!id) return v2fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = v2Hash('ledgerList.updateManual|' + JSON.stringify({
    id: id, bookId: event.bookId === undefined ? null : String(event.bookId),
    direction: event.direction === undefined ? null : String(event.direction),
    categoryKey: event.categoryKey === undefined ? null : String(event.categoryKey),
    categoryText: event.categoryText === undefined ? null : String(event.categoryText),
    amountCents: event.amountCents === undefined ? null : event.amountCents,
    occurredAt: event.occurredAt === undefined ? null : String(event.occurredAt),
    storeId: event.storeId === undefined ? null : String(event.storeId),
    remark: event.remark === undefined ? null : String(event.remark),
    remarkFileIds: event.remarkFileIds === undefined ? null : event.remarkFileIds,
  }));
  const keyId = v2RequestKeyId('updateManual', ctx.tenantId, ctx.accountId, event.clientRequestId);
  const keyState = await v2ReadKey(keyId, requestHash);
  if (keyState.state === 'conflict') return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return v2ok(keyState.resultData);
  const row = await v2GetDoc(C.COLLECTION_LEDGER_ENTRIES, id);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== ctx.tenantId) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  if (event.bookId !== undefined && String(event.bookId) !== v2EntryBookId(row, ctx.tenantId)) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  if (row.source_type !== C.SOURCE.MANUAL) return v2fail('FORBIDDEN', requestId, false);
  if (row.confirmed === true) return v2fail('CORRECTION_REQUIRED', requestId, false);
  const patch = {};
  const logs = [];
  function pushLog(field, from, to) {
    logs.push({ field: field, from: from, to: to, at: db.serverDate(), by_member_id: ctx.memberId || ctx.role, by_role: ctx.role });
  }
  if (event.direction !== undefined) {
    if (!validDirection(event.direction)) return v2fail('INVALID_PARAM', requestId, false);
    if (changed(row.direction, event.direction)) pushLog('direction', row.direction, event.direction);
    patch.direction = event.direction;
  }
  if (event.categoryKey !== undefined || event.categoryText !== undefined) {
    const category = categoryOf(event.categoryKey || row.category_key, event.categoryText, false);
    if (!category) return v2fail('INVALID_PARAM', requestId, false);
    if (changed(row.category_key, category.key)) pushLog('category', row.category_key, category.key);
    patch.category_key = category.key;
    patch.category_text = category.text;
  }
  if (event.amountCents !== undefined) {
    const cents = v2ReadAmountCents(event.amountCents);
    if (cents === null) return v2fail('INVALID_PARAM', requestId, false);
    if (changed(v2CentsOf(row), cents)) pushLog('amountCents', v2CentsOf(row), cents);
    patch.amountCents = cents;
    patch.amount = v2YuanMirror(cents);
  }
  if (event.occurredAt !== undefined) {
    const occurredAt = occurredAtOf(event.occurredAt);
    if (!occurredAt) return v2fail('INVALID_PARAM', requestId, false);
    if (changed(row.occurred_at, occurredAt)) pushLog('occurred_at', row.occurred_at, occurredAt);
    patch.occurred_at = occurredAt;
  }
  if (event.storeId !== undefined) {
    const store = await resolveStore(event.storeId, { tenantId: ctx.tenantId, platformAdmin: false });
    if (!store) return v2fail('NOT_FOUND', requestId, false);
    if (changed(row.store_id, store.id)) pushLog('store', row.store_id, store.id);
    patch.store_id = store.id;
    patch.store_name_snapshot = store.name;
  }
  if (event.remark !== undefined) {
    const remark = cleanRemark(event.remark);
    if (changed(row.remark, remark)) pushLog('remark', row.remark, remark);
    patch.remark = remark;
  }
  if (event.remarkFileIds !== undefined) {
    const fileIds = cleanRemarkFileIds(event.remarkFileIds);
    if (fileIds === null) return v2fail('INVALID_PARAM', requestId, false);
    if (JSON.stringify(row.remarkFileIds || []) !== JSON.stringify(fileIds)) pushLog('remarkFileIds', row.remarkFileIds || [], fileIds);
    patch.remarkFileIds = fileIds;
  }
  if (!logs.length) {
    const noop = { id: id, bookId: v2EntryBookId(row, ctx.tenantId), changed: 0, confirmed: row.confirmed === true };
    await v2WriteKey(keyId, 'updateManual', ctx, event.clientRequestId, requestHash, noop);
    return v2ok(noop);
  }
  return v2Atomic21(keyId, requestHash, async function () {
  patch.change_logs = (row.change_logs || []).concat(logs).slice(-C.CHANGE_LOG_MAX);
  patch.version = (Number(row.version) || 1) + 1;
  patch.updated_at = db.serverDate();
  await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).update({ data: patch });
  const resultData = { id: id, bookId: v2EntryBookId(row, ctx.tenantId), changed: logs.length, confirmed: row.confirmed === true };
  await v2WriteKey(keyId, 'updateManual', ctx, event.clientRequestId, requestHash, resultData);
  return v2ok(resultData);
  });
}

async function v2ConfirmManual(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['id', 'bookId', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const id = String(event.id || '');
  if (!id) return v2fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = v2Hash('ledgerList.confirmManual|' + JSON.stringify({ id: id, bookId: event.bookId === undefined ? null : String(event.bookId) }));
  const keyId = v2RequestKeyId('confirmManual', ctx.tenantId, ctx.accountId, event.clientRequestId);
  const keyState = await v2ReadKey(keyId, requestHash);
  if (keyState.state === 'conflict') return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return v2ok(keyState.resultData);
  const row = await v2GetDoc(C.COLLECTION_LEDGER_ENTRIES, id);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== ctx.tenantId) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  if (event.bookId !== undefined && String(event.bookId) !== v2EntryBookId(row, ctx.tenantId)) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  if (row.source_type !== C.SOURCE.MANUAL) return v2fail('FORBIDDEN', requestId, false);
  const now = db.serverDate();
  return v2Atomic21(keyId, requestHash, async function () {
  await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).update({
    data: {
      confirmed: true,
      confirmed_at: now,
      confirmed_by_member_id: ctx.memberId || ctx.role,
      version: (Number(row.version) || 1) + 1,
      updated_at: now,
    },
  });
  const resultData = { id: id, bookId: v2EntryBookId(row, ctx.tenantId), confirmed: true };
  await v2WriteKey(keyId, 'confirmManual', ctx, event.clientRequestId, requestHash, resultData);
  return v2ok(resultData);
  });
}

function linkedEntry(source, row) {
  if (source === 'oil_record') return !!row.request_id || Number(row.couponAmountCents) > 0;
  return row.source_type === 'debt_settlement' || row.source_type === 'coupon';
}

async function v2Remove(event, ctx, requestId) {
  const extra = v2ExtraParams(event, ['id', 'source', 'bookId', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const source = String(event.source || '');
  const id = String(event.id || '');
  if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) return v2fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = v2Hash('ledgerList.remove|' + JSON.stringify({
    id: id, source: source, bookId: event.bookId === undefined ? null : String(event.bookId),
  }));
  const keyId = v2RequestKeyId('remove', ctx.tenantId, ctx.accountId, event.clientRequestId);
  const keyState = await v2ReadKey(keyId, requestHash);
  if (keyState.state === 'conflict') return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return v2ok(keyState.resultData);
  const collection = source === 'oil_record' ? C.COLLECTION_OIL_RECORDS : C.COLLECTION_LEDGER_ENTRIES;
  const row = await v2GetDoc(collection, id);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== ctx.tenantId) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const bookId = source === 'oil_record' ? v2WorkId(ctx.tenantId) : v2EntryBookId(row, ctx.tenantId);
  if (event.bookId !== undefined && String(event.bookId) !== bookId) return v2fail('NOT_FOUND', requestId, false);
  if (linkedEntry(source, row) && row.source_type !== 'coupon') return v2fail('LINKED_ENTRY_READ_ONLY', requestId, false);
  if (source === 'ledger_entry' && row.source_type === 'coupon') {
    return v2fail('FORBIDDEN', requestId, false, '未定用券作废策略前不能单独操作附属账');
  }
  return v2Atomic21(keyId, requestHash, async function (transaction) {
  const latestRes = await transaction.collection(collection).doc(id).get().catch(function () { return null; });
  const latest = latestRes && latestRes.data;
  if (!latest || latest.deleted === true || String(latest.tenant_id || '') !== ctx.tenantId) {
    throw db.ledger21.error('NOT_FOUND');
  }
  const latestBookId = source === 'oil_record' ? v2WorkId(ctx.tenantId) : v2EntryBookId(latest, ctx.tenantId);
  if (latestBookId !== bookId) throw db.ledger21.error('NOT_FOUND');
  if (linkedEntry(source, latest)) throw db.ledger21.error('LINKED_ENTRY_READ_ONLY');
  await transaction.collection(collection).doc(id).update({
    data: {
      deleted: true,
      deleted_at: db.serverDate(),
      deleted_by_member_id: ctx.memberId || ctx.role,
      version: (Number(latest.version) || 1) + 1,
    },
  });
  let debtRevision = null;
  if (source === 'oil_record' && latest.confirmed !== false) {
    const touched = await debtState.touchDebtState(
      transaction, ctx.tenantId, latest.user_openid, Date.now(), 'ledgerList.remove'
    );
    debtRevision = touched.revision;
  }
  const resultData = { removed: true, source: source, id: id, bookId: bookId, debtRevision: debtRevision };
  await v2WriteKey(keyId, 'remove', ctx, event.clientRequestId, requestHash, resultData);
  return v2ok(resultData);
  });
}

async function handleLedgerV2(event) {
  const requestId = v2RequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return v2fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < V2.RESERVED.length; i += 1) {
      if (event[V2.RESERVED[i]] !== undefined) return v2fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2fail(loaded.error, requestId, false);
    const ctx = v2ManagerOf(loaded);
    if (!ctx) return v2fail('FORBIDDEN', requestId, false);
    if (action === 'list') return await v2List(event, ctx, requestId);
    if (action === 'overview') return await v2Overview(event, ctx, requestId);
    if (action === 'annualOverview') return await v2Annual(event, ctx, requestId);
    if (action === 'detail') return await v2Detail(event, ctx, requestId);
    if (amendments21.actions.includes(action)) return v2ok(await amendments21.service(db, ctx).execute(action, event));
    if (action === 'addManual') return await v2AddManual(event, ctx, requestId);
    if (action === 'updateManual') return await v2UpdateManual(event, ctx, requestId);
    if (action === 'confirmManual') return await v2ConfirmManual(event, ctx, requestId);
    if (action === 'remove') return await v2Remove(event, ctx, requestId);
    return v2fail('INVALID_PARAM', requestId, false);
  } catch (err) {
    if (err && err.ledger21) return v2fail(err.code, requestId, err.code === 'RETRYABLE');
    console.error('[ledgerList] V2 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return v2fail('RETRYABLE', requestId, true);
  }
}

exports.main = async function (event) {
  event = event || {};
  // B05：命中 8 个动作且 schemaVersion:2 → V2 处理器；旧路径逐字节不动。
  if (typeof event === 'object' && event.schemaVersion === 2 && V2.ACTIONS.indexOf(String(event.action || '')) !== -1) {
    return handleLedgerV2(event);
  }
  const context = cloud.getWXContext();
  const openid = context && context.OPENID;
  if (!openid) return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');

  try {
    const caller = await getCaller(openid);
    if (!canUseLedger(caller)) return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
    const isAdmin = caller.role === C.ROLE.ADMIN;
    const action = event.action || 'list';
    // 第 22 轮：租户只从 caller 记录读（前端传的一律不认）；读放宽给平台超管、写一律按本租户
    const scope = {
      tenantId: tenantOf(caller),
      platformAdmin: isPlatformAdmin(openid),
    };

    if (action === 'overview') {
      const range = monthRange(event.month);
      if (!range) return fail(C.CODE.INVALID_PARAM, '月份格式不正确');
      const rankBy = event.rankBy === 'store' ? 'store' : 'category';
      const rows = await monthRows(range, scope);
      const entries = mergedEntries(rows);
      let incomeCents = 0;
      let expenseCents = 0;
      let pending = 0;
      entries.forEach(function (entry) {
        if (!entry.confirmed) {
          pending += 1;
          return;
        }
        if (!(entry.amount > 0)) return;
        if (entry.direction === C.DIRECTION.EXPENSE) expenseCents += moneyCents(entry.amount);
        else incomeCents += moneyCents(entry.amount);
      });
      const income = centsMoney(incomeCents);
      const expense = centsMoney(expenseCents);
      // JADE-02-B02 角色投影：finance 只回对账标量；admin 过渡期保留旧字段（rankBy/ranking）。
      const data = {
        month: range.month,
        income: income,
        expense: expense,
        balance: income - expense,
        pendingCount: pending,
      };
      if (isAdmin) {
        data.rankBy = rankBy;
        data.ranking = rankRows(entries, rankBy);
      }
      return ok(data);
    }

    if (action === 'annualOverview') {
      const range = yearRange(event.year);
      if (!range) return fail(C.CODE.INVALID_PARAM, '年份格式不正确');
      const rows = await monthRows(range, scope);
      const data = annualOverview(range, mergedEntries(rows));
      // JADE-02-B02 角色投影：finance 只回年度标量；admin 过渡期保留 months/categoryBreakdown。
      if (isAdmin) return ok(data);
      return ok({ year: data.year, income: data.income, expense: data.expense, balance: data.balance });
    }

    if (action === 'list') {
      const range = monthRange(event.month);
      if (!range) return fail(C.CODE.INVALID_PARAM, '月份格式不正确');
      const type = event.type === C.DIRECTION.INCOME || event.type === C.DIRECTION.EXPENSE ? event.type : 'all';
      const confirmState = event.confirmState === 'pending' || event.confirmState === 'all'
        ? event.confirmState
        : 'confirmed';
      const cursor = Math.max(0, Number(event.cursor) || 0);
      const limit = Math.min(C.LIST_LIMIT_MAX, Math.max(1, Number(event.pageSize) || C.LIST_LIMIT));
      const rows = await monthRows(range, scope);
      let entries = mergedEntries(rows).filter(function (entry) {
        if (type !== 'all' && entry.direction !== type) return false;
        if (confirmState === 'pending' && entry.confirmed) return false;
        if (confirmState === 'confirmed' && !entry.confirmed) return false;
        // 已确认的纯欠款订单没有当月现金流；欠款回收时会另生成收入。
        // 第 25 轮 hotfix：**待确认**的纯欠款单必须保留（否则混排视图里待确认会凭空消失，见 docs/80 §63）。
        if (confirmState !== 'pending' && entry.confirmed && entry.source === 'oil_record' && !(entry.amount > 0)) return false;
        return true;
      });
      entries.sort(function (a, b) { return timeValue(b.occurred_at) - timeValue(a.occurred_at); });
      const page = completeDayPage(entries, cursor, limit);
      return ok({
        month: range.month,
        list: page.list,
        nextCursor: page.next < entries.length ? String(page.next) : '',
        hasMore: page.next < entries.length,
      });
    }

    if (action === 'detail') {
      const source = String(event.source || '');
      const id = String(event.id || '');
      if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) {
        return fail(C.CODE.INVALID_PARAM, '账目标识不正确');
      }
      if (source === 'oil_record') {
        const found = await db.collection(C.COLLECTION_OIL_RECORDS).doc(id).get().catch(function () { return null; });
        const record = found && found.data;
        // 第 20 轮 B20-3：软删除过的订单账与"不存在"同口径 —— 不给前端留存在性探针。
        // 第 22 轮：跨租户同样当"不存在"（平台超管可读）。
        if (!record || record.deleted === true || !readableInTenant(record, scope)) {
          return fail(C.CODE.NOT_FOUND, '账目不存在');
        }
        const users = await db.collection(C.COLLECTION_USERS).where({ _openid: record.user_openid }).limit(1).get();
        const entry = toOilEntry(record, (users.data && users.data[0]) || null);
        return ok({
          entry: entry,
          // 订单账确认必须调用 userList.confirmRecord；confirmManual 只接受手工账。
          // 这里的布尔值只告诉详情页是否展示确认入口，不代表本云函数提供确认动作。
          allowed: { edit: true, fields: ['category', 'remark'], confirm: isAdmin && !entry.confirmed },
        });
      }
      const found = await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).get().catch(function () { return null; });
      const row = found && found.data;
      if (!row || row.deleted === true || !readableInTenant(row, scope)) {
        return fail(C.CODE.NOT_FOUND, '账目不存在');
      }
      const entry = toManualEntry(row);
      const editable = entry.source_type === C.SOURCE.MANUAL;
      return ok({
        entry: entry,
        allowed: {
          edit: editable,
          fields: editable ? ['direction', 'category', 'amount', 'occurred_at', 'store', 'remark'] : [],
          confirm: isAdmin && editable && !entry.confirmed,
        },
      });
    }

    /**
     * 第 20 轮 B20-3：软删除一条账（订单账 / 手工账都能删；待确认与已确认都能删）。
     * ⚠️ 权限已在函数入口统一判过（只有启用中的 finance / admin 能走到这里）；
     *    staff、普通用户、停用账号在入口就 FORBIDDEN，不会进这一支。
     */
    if (action === 'remove') {
      const source = String(event.source || '');
      const id = String(event.id || '');
      if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) {
        return fail(C.CODE.INVALID_PARAM, '账目标识不正确');
      }
      const collection = source === 'oil_record'
        ? C.COLLECTION_OIL_RECORDS
        : C.COLLECTION_LEDGER_ENTRIES;
      const found = await db.collection(collection).doc(id).get().catch(function () { return null; });
      const row = found && found.data;
      // 第 22 轮：写路径只认本租户（平台超管也不能跨租户删）
      if (!row || row.deleted === true || !writableInTenant(row, scope)) {
        return fail(C.CODE.NOT_FOUND, '账目不存在');
      }
      if (linkedEntry(source, row)) return fail('LINKED_ENTRY_READ_ONLY', V2_MESSAGES.LINKED_ENTRY_READ_ONLY);
      // 只打标记 + 留痕：字段保留、不物理删；deleted_by 是名称快照，不是 openid。
      await db.runTransaction(async function (transaction) {
        const latestRes = await transaction.collection(collection).doc(id).get().catch(function () { return null; });
        const latest = latestRes && latestRes.data;
        if (!latest || latest.deleted === true || !writableInTenant(latest, scope)) {
          throw db.ledger21.error('NOT_FOUND');
        }
        if (linkedEntry(source, latest)) throw db.ledger21.error('LINKED_ENTRY_READ_ONLY');
        await transaction.collection(collection).doc(id).update({
          data: {
            deleted: true,
            deleted_at: db.serverDate(),
            deleted_by: caller.nick_name || '',
          },
        });
        if (source === 'oil_record' && latest.confirmed !== false) {
          await debtState.touchDebtState(
            transaction, scope.tenantId, latest.user_openid, Date.now(), 'ledgerList.remove'
          );
        }
      });
      return ok({ removed: true, source: source, id: id });
    }

    if (action === 'stores') {
      const keyword = String(event.keyword || '').trim();
      const lowered = keyword.toLocaleLowerCase('zh-CN');
      // 第 22 轮：门店（= 客户用户）只列本租户的（平台超管读时放宽）
      const rows = await fetchAll(C.COLLECTION_USERS, readWhere({ role: 'user' }, scope) || { role: 'user' });
      const list = rows.filter(function (user) {
        if (user.is_active === false) return false;
        if (!lowered) return true;
        return String(user.nick_name || '').toLocaleLowerCase('zh-CN').includes(lowered) ||
          String(user.shop_address || '').toLocaleLowerCase('zh-CN').includes(lowered);
      }).slice(0, 50);
      return ok({
        list: list.map(function (user) {
          return { id: user._id, name: storeText(user) };
        }),
      });
    }

    if (action === 'addManual') {
      const direction = String(event.direction || '');
      const category = categoryOf(event.categoryKey, event.categoryText, false);
      const amount = readAmount(event.amount);
      const occurredAt = occurredAtOf(event.occurredAt);
      const store = await resolveStore(event.storeId, scope);
      const remarkFileIds = cleanRemarkFileIds(event.remarkFileIds);
      if (!validDirection(direction)) return fail(C.CODE.INVALID_PARAM, '请选择收入或支出');
      if (!category) return fail(C.CODE.INVALID_PARAM, '用途不正确；选其他时请填写用途');
      if (amount === null) return fail(C.CODE.INVALID_PARAM, '金额需大于 0 且不超过 ' + C.MONEY_MAX + ' 元');
      if (!occurredAt) return fail(C.CODE.INVALID_PARAM, '发生时间不正确');
      if (!store) return fail(C.CODE.NOT_FOUND, '所选门店不存在');
      if (remarkFileIds === null) return fail(C.CODE.INVALID_PARAM, '备注图片格式不正确');
      const autoConfirmed = isAdmin;
      const now = db.serverDate();
      const doc = {
        tenant_id: scope.tenantId, // 第 22 轮：从 caller 继承（前端传的一律不认）
        direction: direction,
        category_key: category.key,
        category_text: category.text,
        amount: amount,
        occurred_at: occurredAt,
        store_id: store.id,
        store_name_snapshot: store.name,
        remark: cleanRemark(event.remark),
        remarkFileIds: remarkFileIds,
        source_type: C.SOURCE.MANUAL,
        settlement_key: manualSettlementKey(),
        confirmed: autoConfirmed,
        confirmed_at: autoConfirmed ? now : null,
        confirmed_by_name: autoConfirmed ? (caller.nick_name || '') : '',
        deleted: false,
        change_logs: [],
        created_at: now,
        updated_at: now,
        created_by_openid: openid,
        created_by_name: caller.nick_name || '',
        created_by_role: caller.role,
      };
      const added = await db.collection(C.COLLECTION_LEDGER_ENTRIES).add({ data: doc });
      return ok({ id: added._id, confirmed: autoConfirmed });
    }

    if (action === 'updateManual') {
      const id = String(event.id || '');
      if (!id) return fail(C.CODE.INVALID_PARAM, '缺少账目标识');
      const found = await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).get().catch(function () { return null; });
      const row = found && found.data;
      // 第 22 轮：跨租户当"不存在"（写路径只认本租户）
      if (!row || row.deleted === true || !writableInTenant(row, scope)) {
        return fail(C.CODE.NOT_FOUND, '账目不存在');
      }
      if (row.source_type !== C.SOURCE.MANUAL) return fail(C.CODE.FORBIDDEN, '这类账目不能在这里修改');

      const patch = {};
      if (event.direction !== undefined) {
        if (!validDirection(event.direction)) return fail(C.CODE.INVALID_PARAM, '请选择收入或支出');
        patch.direction = event.direction;
      }
      if (event.categoryKey !== undefined || event.categoryText !== undefined) {
        const category = categoryOf(event.categoryKey || row.category_key, event.categoryText, false);
        if (!category) return fail(C.CODE.INVALID_PARAM, '用途不正确；选其他时请填写用途');
        patch.category_key = category.key;
        patch.category_text = category.text;
      }
      if (event.amount !== undefined) {
        const amount = readAmount(event.amount);
        if (amount === null) return fail(C.CODE.INVALID_PARAM, '金额需大于 0 且不超过 ' + C.MONEY_MAX + ' 元');
        patch.amount = amount;
      }
      if (event.occurredAt !== undefined) {
        const occurredAt = occurredAtOf(event.occurredAt);
        if (!occurredAt) return fail(C.CODE.INVALID_PARAM, '发生时间不正确');
        patch.occurred_at = occurredAt;
      }
      if (event.storeId !== undefined) {
        const store = await resolveStore(event.storeId, scope);
        if (!store) return fail(C.CODE.NOT_FOUND, '所选门店不存在');
        patch.store_id = store.id;
        patch.store_name_snapshot = store.name;
      }
      if (event.remark !== undefined) patch.remark = cleanRemark(event.remark);
      if (event.remarkFileIds !== undefined) {
        const fileIds = cleanRemarkFileIds(event.remarkFileIds);
        if (fileIds === null) return fail(C.CODE.INVALID_PARAM, '备注图片格式不正确');
        patch.remarkFileIds = fileIds;
      }

      const fieldMap = {
        direction: 'direction',
        category_key: 'category',
        category_text: 'category',
        amount: 'amount',
        occurred_at: 'occurred_at',
        store_id: 'store',
        store_name_snapshot: 'store',
        remark: 'remark',
        remarkFileIds: 'remarkFileIds',
      };
      const logByField = {};
      Object.keys(patch).forEach(function (field) {
        if (!changed(row[field], patch[field])) {
          delete patch[field];
          return;
        }
        const logField = fieldMap[field];
        if (!logByField[logField]) {
          logByField[logField] = {
            field: logField,
            from: row[field],
            to: patch[field],
            at: db.serverDate(),
            by_name: caller.nick_name || '',
            by_role: caller.role,
          };
        }
      });
      const logs = Object.keys(logByField).map(function (field) { return logByField[field]; });
      if (!logs.length) return ok({ changed: 0, confirmed: row.confirmed === true });

      patch.change_logs = (row.change_logs || []).concat(logs).slice(-C.CHANGE_LOG_MAX);
      patch.updated_at = db.serverDate();
      if (!isAdmin) {
        // 财务改已确认手工账后必须重新由老板确认；本来待确认的仍保持待确认。
        patch.confirmed = false;
        patch.confirmed_at = null;
        patch.confirmed_by_name = '';
      }
      await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).update({ data: patch });
      return ok({ changed: logs.length, confirmed: isAdmin ? row.confirmed === true : false });
    }

    if (action === 'confirmManual') {
      if (!isAdmin) return fail(C.CODE.FORBIDDEN, '只有老板可以确认入账');
      const id = String(event.id || '');
      if (!id) return fail(C.CODE.INVALID_PARAM, '缺少账目标识');
      const found = await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).get().catch(function () { return null; });
      const row = found && found.data;
      // 第 22 轮：跨租户当"不存在"
      if (!row || row.deleted === true || !writableInTenant(row, scope)) {
        return fail(C.CODE.NOT_FOUND, '账目不存在');
      }
      if (row.source_type !== C.SOURCE.MANUAL) return fail(C.CODE.FORBIDDEN, '这类账目不能手工确认');
      await db.collection(C.COLLECTION_LEDGER_ENTRIES).doc(id).update({
        data: {
          confirmed: true,
          confirmed_at: db.serverDate(),
          confirmed_by_name: caller.nick_name || '',
          updated_at: db.serverDate(),
        },
      });
      return ok({ confirmed: true });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    if (err && err.ledger21) return fail(err.code, err.code);
    console.error('[ledgerList] 执行失败', { message: err && err.message, code: err && err.errCode });
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

exports._test = {
  // 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
  v2Constants: { actions: V2.ACTIONS.slice(), requestKeyTtlMs: V2.REQUEST_KEY_TTL_MS },
  v2EntryBookId: v2EntryBookId,
  v2CentsOf: v2CentsOf,
  v2ManagerOf: v2ManagerOf,
  monthRange: monthRange,
  yearRange: yearRange,
  completeDayPage: completeDayPage,
  annualOverview: annualOverview,
  toOilEntry: toOilEntry,
  toManualEntry: toManualEntry,
};

// B02: request-local ledger fence; other B01 actions keep their original handlers.
const originalMain21 = exports.main;
exports.main = async function (event = {}) {
  const gate = migrationGate.guard('ledgerList', event);
  if (gate) return gate;
  try { return await db.withRequest(event, () => originalMain21(event)); }
  catch (error) {
    const code = error && error.ledger21 ? error.code : 'RETRYABLE';
    return event.schemaVersion === 2 ? { code, message: code, retryable: code === 'RETRYABLE' } : { ok: false, code, message: code };
  }
};
