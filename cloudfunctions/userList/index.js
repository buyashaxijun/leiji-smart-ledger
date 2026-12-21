/**
 * 云函数：userList（管理端）
 * 职责：后台明细 —— 用户列表、汇总统计、启用/停用用户、结清欠款、暂时解开欠款限制。
 *
 * 设计要点（这是全项目安全等级最高的一段代码）：
 * 1. 每个 action 开头**都必须**先过岗位判定，没有例外。
 *    「汇总统计 summary」是**账面**：财务(finance) + 老板(admin) 都能看（B-12）；
 *    其余动作（用户列表 / 启停 / 结清 / 暂时解开）属于**用户管理**，只有老板能碰。
 * 2. 权限判断放在云函数里；前端隐藏按钮只是体验，不是安全措施。
 * 3. 手机号默认脱敏返回，避免后台页面截图泄漏客户资料。
 * 4. JADE-02-B02（2026-10-06）：summary 按 DEV-06 做服务端角色投影 —— finance 只回
 *    totalDebt / periodPaid / pendingRequests 三项账面标量；人数/员工/记录数汇总只在
 *    admin（老板）保留，过渡兼容旧客户端，新客户统计走 statistics。其它 action 不变。
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// B03：V2 动作面依赖（云函数独立打包，不引用兄弟云函数目录）。
const crypto = require('crypto');
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');
const customerQuery = require('./lib/customer-query');
const selectionLib = require('./lib/selection');
const assignmentLib = require('./lib/assignment');
const confirmV2 = require('./lib/confirm-v2');
const debtState = require('./lib/debt-state');
const db = confirmV2.createLedgerDatabase(cloud.database(), contextV2, cloud, 'userList');
const employeeQuery = require('./lib/employee-query');
const memberWrite = require('./lib/member-write');

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步 */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_OIL_RECORDS: 'oil_records',
  COLLECTION_LEDGER_ENTRIES: 'ledger_entries',
  COLLECTION_REQUESTS: 'requests',
  COLLECTION_STORES: 'stores',
  STATUS: { PENDING: 'pending' },
  ROLE: { USER: 'user', STAFF: 'staff', FINANCE: 'finance', ADMIN: 'admin' },
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    NOT_FOUND: 'NOT_FOUND',
    INTERNAL: 'INTERNAL',
  },
  PAGE_SIZE: 20,
  PAGE_SIZE_MAX: 100,
  // "暂时解开"的天数（第 4 轮，需求方 2026-09-28 定）：默认 30 天。
  // ⚠️ 与 utils/config.js 的 debt.unlockDays 是**两个副本**（云函数独立打包读不到 config），
  //    tools/local-test/run-consistency.js 的 K-12 会看着它们别漂移。不接受前端传天数。
  DEBT_UNLOCK_DAYS: 30,
  // "待入账"列表一次最多回多少条
  // ⚠️ 第 24 轮 B24-2.2：口径改成**全量、最新在前**（不再截 50 条），用 1000 上限兜底
  LIST_LIMIT: 1000,
  // 第 22 轮：默认租户 + 平台超管名单（跨租户**只读**）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
  STORE_LOG_MAX: 50,
  ROLE_LOG_MAX: 50,
};

/** 第 22 轮 B2：可改的角色白名单（与 utils/config.js 的 ROLE 一一对应；K-10 也守 CODE/角色字面量） */
const ALL_ROLES = [C.ROLE.USER, C.ROLE.STAFF, C.ROLE.FINANCE, C.ROLE.ADMIN];

/** 旧客户详情只负责把同一租户客户/员工改成三类经营岗位；admin 资格和 user 降级不走此入口。 */
const ROLE_CHANGE_TARGETS = [C.ROLE.STAFF, 'sales', C.ROLE.FINANCE];

/* ===================== B03：V2 动作面（schemaVersion 2 ＋ contextToken） =====================
 * 新动作（API-03 冻结原名）：customersV2 / employeesV2 / customerDetailV2 / updateCustomerV2 /
 * assignSales / assignmentStatus / createCustomerSelection。
 * 旧动作路径原样保留；本块只在 action 命中上面 7 个名字时由 exports.main 分流进入。
 * 认证：只从 account_sessions(kind:'context') 复核（B02 context-v2 的逐字节一致副本）；
 * 权限：manager＝owner(admin) 或 user(role=finance)；sales 仅 customersV2（强制 assignedTo=self）
 * 与本人客户 customerDetailV2（receipt-B03-start-addendum 裁定2 / DEV-01 / API-03）。
 */

/** 服务端专用集合（X00-F6 已登记；不用 COLLECTION_ 前缀，避免 K-11 客户端集合比对误伤）。 */
const V2C = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  credentials: 'account_credentials',
  coupons: 'coupons',
  couponEvents: 'coupon_events',
};

const V2 = {
  ACTIONS: ['customersV2', 'employeesV2', 'customerDetailV2', 'updateCustomerV2',
    'updateReferenceOilPriceV2',
    'assignSales', 'assignmentStatus', 'createCustomerSelection', 'bulkCustomerAction', 'confirmRecordV2',
    'employeeDetailV2', 'setEmployeeRoleV2', 'setEmployeeActiveV2', 'recordDetailV2',
    'seedVirtualCustomers'],
  RESERVED: contextV2.reservedFields,
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  MAX_SCAN_ROWS: 5000,
};

const VIRTUAL_CUSTOMER_BATCH = 'virtual-customers-20261117';
const VIRTUAL_CUSTOMERS = [
  { name: '安然便利店', phone: '19900000001', address: '城厢区荔城中大道 18 号', registeredAt: '2026-01-08T02:20:00.000Z' },
  { name: '百顺车行', phone: '19900000002', address: '涵江区国欢东路 72 号', registeredAt: '2026-03-19T06:40:00.000Z' },
  { name: '陈记早点', phone: '19900000003', address: '荔城区延寿中街 39 号', registeredAt: '2026-05-03T00:15:00.000Z' },
  { name: '福源物流', phone: '19900000004', address: '秀屿区笏石工业园 6 号', registeredAt: '2026-06-27T08:05:00.000Z' },
  { name: '海盛农场', phone: '19900000005', address: '城厢区华亭镇郊尾村 12 号', registeredAt: '2026-07-18T03:30:00.000Z' },
  { name: '金禾饭店', phone: '19900000006', address: '荔城区文献东路 101 号', registeredAt: '2026-08-09T10:10:00.000Z' },
  { name: '林氏建材', phone: '19900000007', address: '涵江区白塘镇集奎路 27 号', registeredAt: '2026-09-24T05:45:00.000Z' },
  { name: '明达车队', phone: '19900000008', address: '秀屿区东峤镇前沁路 8 号', registeredAt: '2026-10-11T01:55:00.000Z' },
  { name: '启程汽修', phone: '19900000009', address: '城厢区霞林街道荔园路 66 号', registeredAt: '2026-11-02T07:25:00.000Z' },
  { name: '周家超市', phone: '19900000010', address: '荔城区黄石镇南洋东街 53 号', registeredAt: '2026-11-14T09:35:00.000Z' }
].map(function (row, index) {
  const suffix = String(index + 1).padStart(2, '0');
  return {
    ...row,
    id: 'virtual_customer_20261117_' + suffix,
    openid: 'virtual:customer:20261117:' + suffix,
    internalCode: 'VC20261117' + suffix,
  };
});

const V2_MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  VERSION_CONFLICT: '资料已在其他设备修改，请刷新后重试',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  COUPON_UNAVAILABLE: '券不可用或与原订单不匹配',
  COUPON_OWNER_MISMATCH: '该券不属于该订单客户',
  PAPER_EVIDENCE_REQUIRED: '纸券照片与面额缺失或无效',
  PAPER_NOT_CHECKED: '请先核对照片、金额并确认收回纸质券',
  ORDER_STATE_CONFLICT: '订单当前状态不允许该操作',
  SELECTION_INVALID: '选择快照无效或已过期，请重新选择',
  SELECTION_STALE: '选择快照与当前数据不一致，请重新选择',
  JOB_INVALID: '任务编号无效或已过期',
  CUSTOMER_SCAN_LIMIT: '客户数量超出本版扫描上限，请分片处理',
  DATA_SCAN_LIMIT: '数据量超出本版扫描上限，请分片处理',
  SECRET_UNAVAILABLE: '服务暂未配置完成，请稍后重试',
  AGENT_SUBSCRIPTION_REQUIRED: '代理套餐尚未初始化，请稍后重试',
  AGENT_MEMBER_LIMIT_REACHED: '当前代理成员已达上限，升级会员后才能继续挂载',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

// REFERRAL_TOKEN_SECRET（部署授权冻结的变量名；不入库、不下发、不进日志）。
let v2Secret = process.env.REFERRAL_TOKEN_SECRET || '';
let v2Romanizer = null;

function v2RequestId() {
  return 'ul-' + crypto.randomBytes(8).toString('hex');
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

function v2Iso(ms) {
  return new Date(Number(ms)).toISOString();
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
  return { verdict: verdict, record, account, membership, entitlement };
}

function v2IsManager(verdict) {
  return verdict.identity === 'owner' || (verdict.identity === 'user' && verdict.role === 'finance');
}

function v2IsSales(verdict) {
  return verdict.identity === 'user' && verdict.role === 'sales';
}

function v2CanEditReferenceOilPrice(verdict, row) {
  if (v2IsManager(verdict)) return true;
  return v2IsSales(verdict) && !!row && row.assignedSalesId &&
    String(row.assignedSalesId) === String(verdict.memberId);
}

function v2ScopeKey(verdict) {
  return v2Hash([verdict.tenantId, verdict.identity, verdict.role || '', verdict.memberId || ''].join('|')).slice(0, 16);
}

function v2ExtraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

/** 本租户未注销 users 行（分页稳定 _id 升序；上限 MAX_SCAN_ROWS 防无界扫描）。 */
async function v2LoadTenantUsers(tenantId) {
  const rows = [];
  const pageSize = 100;
  for (let i = 0; i < 200; i += 1) {
    const res = await db.collection(C.COLLECTION_USERS)
      .where({ tenant_id: tenantId, deleted: db.command.neq(true) })
      .orderBy('_id', 'asc').skip(rows.length).limit(pageSize).get();
    const batch = res.data || [];
    batch.forEach(function (row) { rows.push(row); });
    if (batch.length < pageSize) return { rows: rows, complete: true };
    if (rows.length >= V2.MAX_SCAN_ROWS) return { rows: rows, complete: false };
  }
  return { rows: rows, complete: false };
}

/** 每客户欠款和（元）：oil_records(confirmed!==false ∧ deleted!==true) 按 user_openid 分组。 */
async function v2DebtMap(tenantId) {
  const res = await moneyGroups(C.COLLECTION_OIL_RECORDS,
    { tenant_id: tenantId, confirmed: db.command.neq(false), deleted: db.command.neq(true) },
    'user_openid', 'debt_amount', 'debt');
  const out = {};
  (res.list || []).forEach(function (row) {
    if (row._id) out[row._id] = Number(row.debt) || 0;
  });
  return out;
}

/**
 * 期间消费（分）：实收＋原始欠款＋券（DEV-03 消费口径），按客户分组。
 * 实现：分页读 oil_records（_id 升序稳定）后在 JS 内按期间汇总 —— 不依赖
 * `field: _.gte().and()` 这类替身与真云行为不一致的复合字段条件；超 MAX_SCAN_ROWS → DATA_SCAN_LIMIT。
 */
async function v2ConsumptionMap(tenantId, bounds) {
  const out = {};
  const rows = [];
  const pageSize = 100;
  let complete = false;
  while (rows.length < V2.MAX_SCAN_ROWS) {
    const res = await db.collection(C.COLLECTION_OIL_RECORDS)
      .where({ tenant_id: tenantId, deleted: db.command.neq(true) })
      .orderBy('_id', 'asc').skip(rows.length).limit(pageSize).get();
    const batch = res.data || [];
    batch.forEach(function (row) { rows.push(row); });
    if (batch.length < pageSize) { complete = true; break; }
  }
  if (!complete) return { error: 'DATA_SCAN_LIMIT' };
  rows.forEach(function (row) {
    if (row.confirmed === false || !row.user_openid) return;
    const raw = row.recorded_at;
    const ts = typeof raw === 'number' ? raw : (raw ? Date.parse(String(raw)) : 0);
    if (!(ts >= bounds.start && ts < bounds.endExclusive)) return;
    const cents = Math.round(((Number(row.paid_amount) || 0) + (Number(row.debt_amount) || 0)) * 100) +
      (Number(row.couponAmountCents) || 0);
    out[row.user_openid] = Math.max(0, (out[row.user_openid] || 0) + cents);
  });
  return { map: out };
}

/**
 * 本租户客户视图（含当前欠款分与期间消费分）；period 为空则不算消费。
 * complete=false（>5000 行）→ CUSTOMER_SCAN_LIMIT（不返回部分结果）。
 */
async function v2BuildViews(tenantId, period) {
  const usersRes = await v2LoadTenantUsers(tenantId);
  if (!usersRes.complete) return { error: 'CUSTOMER_SCAN_LIMIT' };
  const debt = await v2DebtMap(tenantId);
  const bounds = period ? customerQuery.periodBounds(period) : null;
  let consumption = {};
  if (bounds) {
    const consumptionRes = await v2ConsumptionMap(tenantId, bounds);
    if (consumptionRes.error) return { error: consumptionRes.error };
    consumption = consumptionRes.map;
  }
  const groups = new Map();
  usersRes.rows.forEach(function (row) {
    if (!customerQuery.isCustomerRow(row)) return;
    const openid = String(row._openid || '');
    const key = String(row.tenant_id || tenantId) + '\u0000' + openid;
    if (!openid) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });
  const views = [];
  groups.forEach(function (rows) {
    rows.sort(function (a, b) {
      const accountRank = (b.accountId ? 1 : 0) - (a.accountId ? 1 : 0);
      if (accountRank) return accountRank;
      const activeRank = (b.is_active === false ? 0 : 1) - (a.is_active === false ? 0 : 1);
      if (activeRank) return activeRank;
      const at = Number(new Date(b.updated_at || b.created_at || 0));
      const bt = Number(new Date(a.updated_at || a.created_at || 0));
      if (at !== bt) return at - bt;
      return String(a._id).localeCompare(String(b._id));
    });
    const canonical = rows[0];
    const view = customerQuery.buildView(canonical);
    const displayRow = rows.filter(function (row) {
      return String(row.nick_name || '').trim();
    }).sort(function (a, b) {
      return Number(new Date(b.updated_at || b.created_at || 0)) - Number(new Date(a.updated_at || a.created_at || 0));
    })[0] || canonical;
    const remarkRow = rows.filter(function (row) {
      return String(row.internalCode || '').trim();
    }).sort(function (a, b) {
      return Number(new Date(b.updated_at || b.created_at || 0)) - Number(new Date(a.updated_at || a.created_at || 0));
    })[0] || null;
    const priceRow = rows.filter(function (row) {
      return Number.isInteger(Number(row.referenceOilPriceFenPerLitre)) &&
        Number(row.referenceOilPriceFenPerLitre) >= 0;
    }).sort(function (a, b) {
      return Number(new Date(b.referenceOilPriceUpdatedAt || 0)) - Number(new Date(a.referenceOilPriceUpdatedAt || 0));
    })[0] || null;
    view.customerId = String(canonical._id);
    view.displayName = String(displayRow.nick_name || view.displayName || '');
    view.internalCode = remarkRow ? String(remarkRow.internalCode || '') : view.internalCode;
    view.remark = view.internalCode;
    if (view.internalCode) {
      try {
        view.remarkPinyinKey = customerQuery.buildPinyinKey(view.internalCode, v2Romanizer || undefined);
      } catch (err) {
        view.remarkPinyinKey = String(remarkRow && remarkRow.remarkPinyinKey || '');
      }
    } else {
      view.remarkPinyinKey = '';
    }
    view.phone = String(canonical.phone || rows.map(function (row) { return row.phone; }).filter(Boolean)[0] || '');
    view.assignedSalesId = canonical.assignedSalesId ? String(canonical.assignedSalesId) : null;
    view.referenceOilPriceFenPerLitre = priceRow
      ? Number(priceRow.referenceOilPriceFenPerLitre) : view.referenceOilPriceFenPerLitre;
    view.referenceOilPriceUpdatedAt = priceRow && priceRow.referenceOilPriceUpdatedAt
      ? priceRow.referenceOilPriceUpdatedAt : null;
    view.version = Number(canonical.customerVersion !== undefined
      ? canonical.customerVersion : (canonical.profile_version || 1)) || 1;
    view.compatRowIds = rows.map(function (row) { return String(row._id); });
    view._openid = String(canonical._openid || '');
    if (view.displayName) {
      try {
        view.namePinyinKey = customerQuery.buildPinyinKey(view.displayName, v2Romanizer || undefined);
      } catch (err) {
        view.namePinyinKey = '';
      }
    }
    if (view.internalCode && !view.remarkPinyinKey) {
      try {
        view.remarkPinyinKey = customerQuery.buildPinyinKey(view.internalCode, v2Romanizer || undefined);
      } catch (err) {
        view.remarkPinyinKey = '';
      }
    }
    const settled = rows.reduce(function (sum, row) {
      return sum + (Number(row.debt_settled_total) || 0);
    }, 0);
    view.currentDebtCents = Math.max(0, Math.round(
      ((Number(debt[view._openid]) || 0) - settled) * 100
    ));
    view.consumptionCents = Math.max(0, Number(consumption[view._openid]) || 0);
    const letterKey = String(view.remarkPinyinKey || view.namePinyinKey || '').toUpperCase();
    view.sortLetter = /^[A-Z]/.test(letterKey) ? letterKey.charAt(0) : '#';
    views.push(view);
  });
  return { views: views };
}

async function v2CompatCustomerRows(tenantId, openid) {
  if (!openid) return [];
  const result = await db.collection(C.COLLECTION_USERS)
    .where({ tenant_id: tenantId, _openid: String(openid), deleted: db.command.neq(true) })
    .limit(20)
    .get();
  return (result.data || []).filter(function (row) {
    return row && row.deleted !== true && customerQuery.isCustomerRow(row);
  });
}

function v2SortedFiltered(views, query, filter, period, sort) {
  const filtered = views.filter(function (view) {
    return customerQuery.matchQuery(view, query);
  }).filter(function (view) {
    return customerQuery.filterPass(view, filter, period, view.currentDebtCents).keep === true;
  });
  return filtered.slice().sort(function (a, b) { return customerQuery.compareViews(a, b, sort); });
}

function v2ItemOf(view) {
  return {
    customerId: view.customerId,
    displayName: view.displayName,
    remark: view.remark,
    phoneMasked: maskPhone(view.phone),
    internalCode: view.internalCode,
    assignedSalesId: view.assignedSalesId,
    registeredAt: view.registeredAt ? v2Iso(view.registeredAt) : null,
    currentDebtCents: view.currentDebtCents,
    consumptionCents: view.consumptionCents,
    referenceOilPriceFenPerLitre: view.referenceOilPriceFenPerLitre,
    sortLetter: view.sortLetter || '#',
    version: view.version,
  };
}

async function v2CustomersV2(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['query', 'sort', 'filter', 'period', 'limit', 'cursor']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict) && !v2IsSales(verdict)) return v2fail('FORBIDDEN', requestId, false);
  const sort = event.sort === undefined || event.sort === null || event.sort === '' ? 'nameAsc' : String(event.sort);
  if (customerQuery.SORTS.indexOf(sort) === -1) return v2fail('INVALID_PARAM', requestId, false);
  const filter = event.filter === undefined || event.filter === null || event.filter === '' ? 'all' : String(event.filter);
  if (['all', 'debt', 'new'].indexOf(filter) === -1) return v2fail('INVALID_PARAM', requestId, false);
  const period = event.period === undefined || event.period === null ? '' : String(event.period);
  if (filter === 'new' && !customerQuery.periodBounds(period)) return v2fail('INVALID_PARAM', requestId, false);
  const built = await v2BuildViews(verdict.tenantId, period);
  if (built.error) return v2fail(built.error, requestId, false);
  let views = built.views;
  if (!v2IsManager(verdict)) {
    views = views.filter(function (view) { return view.assignedSalesId === String(verdict.memberId); });
  }
  const query = event.query === undefined || event.query === null ? '' : String(event.query);
  views = v2SortedFiltered(views, query, filter, period, sort);
  const binding = { filter: filter, period: period, query: query, scopeKey: v2ScopeKey(verdict) };
  const page = customerQuery.paginate(views, event.limit, event.cursor, binding, sort);
  if (!page.ok) return v2fail('INVALID_PARAM', requestId, false);
  return v2ok({
    items: page.items.map(v2ItemOf),
    total: page.total,
    nextCursor: page.nextCursor,
    scopeVersion: v2ScopeKey(verdict),
    asOf: v2Iso(Date.now()),
  });
}

async function v2EmployeesV2(event, verdict, requestId) {
  if (v2ExtraParams(event, ['limit', 'cursor']).length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  return v2ok(await employeeQuery.page(db, event, verdict, v2Secret));
}

async function v2CustomerDetailV2(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['customerId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const customerId = String(event.customerId || '');
  if (!customerId) return v2fail('INVALID_PARAM', requestId, false);
  const row = await v2GetDoc(C.COLLECTION_USERS, customerId);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== verdict.tenantId || !customerQuery.isCustomerRow(row)) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const manager = v2IsManager(verdict);
  const assigned = row.assignedSalesId ? String(row.assignedSalesId) : null;
  if (!manager && !(v2IsSales(verdict) && assigned === String(verdict.memberId))) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const compatRows = await v2CompatCustomerRows(verdict.tenantId, row._openid);
  const groupRows = compatRows.length ? compatRows : [row];
  const settledTotal = groupRows.reduce(function (sum, item) {
    return sum + (Number(item.debt_settled_total) || 0);
  }, 0);
  const priceRow = groupRows.filter(function (item) {
    return Number.isInteger(Number(item.referenceOilPriceFenPerLitre)) &&
      Number(item.referenceOilPriceFenPerLitre) >= 0;
  }).sort(function (a, b) {
    return Number(new Date(b.referenceOilPriceUpdatedAt || 0)) - Number(new Date(a.referenceOilPriceUpdatedAt || 0));
  })[0] || null;
  const debt = await v2DebtMap(verdict.tenantId);
  const view = customerQuery.buildView(row);
  const canEditReferenceOilPrice = v2CanEditReferenceOilPrice(verdict, row);
  const account = row.accountId ? await v2GetDoc(V2C.accounts, String(row.accountId)) : null;
  const personal = account && account.personalProfile && typeof account.personalProfile === 'object'
    ? account.personalProfile : {};
  const ownerEntitlement = await v2GetFirst(V2C.entitlements, {
    tenantId: verdict.tenantId, state: 'active',
  });
  const ownerAccount = ownerEntitlement && ownerEntitlement.accountId
    ? await v2GetDoc(V2C.accounts, String(ownerEntitlement.accountId)) : null;
  const ownerName = ownerAccount && ownerAccount.personalProfile &&
    typeof ownerAccount.personalProfile.displayName === 'string'
    ? ownerAccount.personalProfile.displayName : '';
  const contactPhone = view.phone ? String(view.phone) : '';
  const personalPhone = typeof personal.contactPhone === 'string' ? personal.contactPhone : '';
  let credentialPhone = '';
  if (!contactPhone && !personalPhone && row.accountId) {
    const credential = await v2GetFirst(V2C.credentials, {
      accountId: String(row.accountId),
      kind: 'phone',
    });
    if (credential && credential.deleted !== true && credential.status !== 'revoked' &&
        typeof credential.phoneE164 === 'string') {
      credentialPhone = credential.phoneE164.replace(/^\+86/, '');
    }
  }
  const phone = contactPhone || personalPhone || credentialPhone;
  const phoneSource = contactPhone ? 'contact' : personalPhone ? 'personal' : credentialPhone ? 'credential' : null;
  const currentDebtCents = Math.max(0, Math.round(
    ((Number(debt[row._openid]) || 0) - settledTotal) * 100
  ));
  const recentActivity = [];
  if (manager) {
    const groupIds = groupRows.map(function (item) { return String(item._id); });
    const [recordsRes, settlementsRes] = await Promise.all([
      db.collection(C.COLLECTION_OIL_RECORDS)
        .where({ tenant_id: verdict.tenantId, user_openid: String(row._openid), deleted: db.command.neq(true) })
        .orderBy('recorded_at', 'desc').limit(20).get(),
      db.collection(C.COLLECTION_LEDGER_ENTRIES)
        .where({
          tenant_id: verdict.tenantId,
          source_type: 'debt_settlement',
          confirmed: true,
          deleted: db.command.neq(true),
          store_id: db.command.in(groupIds),
        })
        .orderBy('occurred_at', 'desc').limit(20).get(),
    ]);
    (recordsRes.data || []).forEach(function (item) {
      recentActivity.push({
        kind: 'oil_record',
        id: String(item._id),
        occurredAt: v2Iso(item.recorded_at || item.created_at),
        categoryText: String(item.category_text || '加油'),
        amountCents: 0,
        actualLitres: Math.max(0, Number(item.actualLitres != null ? item.actualLitres : item.amount) || 0),
        paidCents: Math.max(0, Math.round((Number(item.paid_amount) || 0) * 100)),
        debtCents: Math.max(0, Math.round((Number(item.debt_amount) || 0) * 100)),
        confirmed: item.confirmed !== false,
        actorName: String(item.operator_name || item.created_by_name || ''),
      });
    });
    (settlementsRes.data || []).forEach(function (item) {
      recentActivity.push({
        kind: 'debt_settlement',
        id: String(item._id),
        occurredAt: v2Iso(item.occurred_at || item.created_at),
        categoryText: String(item.category_text || '欠款回收'),
        amountCents: Math.max(0, Math.round((Number(item.amountCents) || (Number(item.amount) || 0) * 100))),
        actualLitres: null,
        paidCents: 0,
        debtCents: 0,
        confirmed: item.confirmed === true,
        actorName: String(item.confirmed_by_name || item.created_by_name || ''),
      });
    });
    recentActivity.sort(function (a, b) {
      return Date.parse(b.occurredAt || 0) - Date.parse(a.occurredAt || 0);
    });
  }
  return v2ok({
    profile: {
      customerId: view.customerId,
      displayName: view.displayName,
      shopName: view.displayName,
      ownerName: ownerName,
      shopAddress: typeof row.shop_address === 'string' ? row.shop_address : '',
      phoneMasked: maskPhone(phone),
      phoneSource: phoneSource,
      registeredAt: view.registeredAt ? v2Iso(view.registeredAt) : null,
      currentDebtCents: currentDebtCents,
    },
    remark: view.remark,
    internalCode: view.internalCode,
    assignedSalesId: view.assignedSalesId,
    referenceOilPriceFenPerLitre: priceRow ? Number(priceRow.referenceOilPriceFenPerLitre) : view.referenceOilPriceFenPerLitre,
    version: view.version,
    capabilities: {
      canUpdate: manager,
      canAssign: manager,
      canUpdateReferenceOilPrice: canEditReferenceOilPrice,
    },
    recentActivity: recentActivity.slice(0, 20),
    editableContact: manager ? { shopAddress: typeof row.shop_address === 'string' ? row.shop_address : '' } : null,
  });
}

async function v2UpdateCustomerV2(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['customerId', 'contactFields', 'internalCode', 'version', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const customerId = String(event.customerId || '');
  const expectedVersion = Number(event.version);
  if (!customerId) return v2fail('INVALID_PARAM', requestId, false);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return v2fail('INVALID_PARAM', requestId, false);
  const contact = event.contactFields === undefined || event.contactFields === null ? {} : event.contactFields;
  if (typeof contact !== 'object' || Array.isArray(contact)) return v2fail('INVALID_PARAM', requestId, false);
  const contactKeys = Object.keys(contact);
  const allowedContact = ['nick_name', 'phone', 'shop_address'];
  if (contactKeys.some(function (key) { return allowedContact.indexOf(key) === -1; })) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (contactKeys.indexOf('nick_name') !== -1) {
    const name = String(contact.nick_name === undefined || contact.nick_name === null ? '' : contact.nick_name);
    const points = customerQuery.toCodePoints(name).length;
    if (points < 1 || points > 50) return v2fail('INVALID_PARAM', requestId, false);
  }
  if (contactKeys.indexOf('phone') !== -1) {
    const phone = String(contact.phone === undefined || contact.phone === null ? '' : contact.phone);
    if (phone === '' || phone.length > 20) return v2fail('INVALID_PARAM', requestId, false);
  }
  if (contactKeys.indexOf('shop_address') !== -1) {
    const address = String(contact.shop_address === undefined || contact.shop_address === null ? '' : contact.shop_address);
    if (customerQuery.toCodePoints(address).length > 100) return v2fail('INVALID_PARAM', requestId, false);
  }
  let internalCode;
  if (event.internalCode !== undefined) {
    if (event.internalCode === null || event.internalCode === '') {
      internalCode = null;
    } else {
      const text = String(event.internalCode);
      if (customerQuery.toCodePoints(text).length > 32) return v2fail('INVALID_PARAM', requestId, false);
      internalCode = text;
    }
  }
  const row = await v2GetDoc(C.COLLECTION_USERS, customerId);
  if (!row || row.deleted === true || String(row.tenant_id || '') !== verdict.tenantId || !customerQuery.isCustomerRow(row)) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const currentVersion = Number(row.customerVersion !== undefined ? row.customerVersion : (row.profile_version || 1)) || 1;
  if (currentVersion !== expectedVersion) return v2fail('VERSION_CONFLICT', requestId, false);
  const keyId = 'rk_' + v2Hash([verdict.tenantId, verdict.memberId || verdict.identity, 'updateCustomerV2', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = v2Hash('updateCustomerV2|' + JSON.stringify({
    customerId: customerId,
    contactFields: contact,
    hasInternalCode: event.internalCode !== undefined,
    internalCode: internalCode === undefined ? null : internalCode,
    version: expectedVersion,
  }));
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (existing.requestHash !== requestHash) return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2ok(existing.resultData);
  }
  const data = {
    customerVersion: expectedVersion + 1,
    profile_version: expectedVersion + 1,
    updated_at: db.serverDate(),
    updatedByMemberId: String(verdict.memberId || verdict.identity),
  };
  if (contactKeys.indexOf('nick_name') !== -1) {
    const name = String(contact.nick_name);
    data.nick_name = name;
    try {
      data.namePinyinKey = customerQuery.buildPinyinKey(name, v2Romanizer || undefined);
    } catch (err) {
      return v2fail('RETRYABLE', requestId, true, '拼音库未就绪，请稍后重试');
    }
  }
  if (contactKeys.indexOf('phone') !== -1) data.phone = String(contact.phone);
  if (contactKeys.indexOf('shop_address') !== -1) data.shop_address = String(contact.shop_address);
  if (internalCode !== undefined) data.internalCode = internalCode;
  if (internalCode !== undefined) {
    const displayName = internalCode || String(row.nick_name || '');
    try {
      data.remarkPinyinKey = customerQuery.buildPinyinKey(displayName, v2Romanizer || undefined);
    } catch (err) {
      return v2fail('RETRYABLE', requestId, true, '拼音库未就绪，请稍后重试');
    }
  }
  await db.collection(C.COLLECTION_USERS).doc(customerId).update({ data: data });
  const resultData = {
    customerId: customerId,
    version: expectedVersion + 1,
    internalCode: internalCode === undefined
      ? ((row.internalCode === undefined || row.internalCode === null || row.internalCode === '') ? null : String(row.internalCode))
      : internalCode,
  };
  await db.collection(V2C.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'updateCustomerV2', tenantId: verdict.tenantId,
      accountId: verdict.memberId || verdict.identity, clientRequestId: event.clientRequestId,
      requestHash: requestHash, resultData: resultData,
      createdAt: Date.now(), expiresAt: Date.now() + V2.REQUEST_KEY_TTL_MS,
    },
  });
  return v2ok(resultData);
}

async function v2UpdateReferenceOilPriceV2(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['customerId', 'referenceOilPriceFenPerLitre', 'version', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const manager = v2IsManager(verdict);
  if (!manager && !v2IsSales(verdict)) return v2fail('FORBIDDEN', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const customerId = String(event.customerId || '');
  const expectedVersion = Number(event.version);
  const fen = Number(event.referenceOilPriceFenPerLitre);
  if (!customerId || !Number.isInteger(expectedVersion) || expectedVersion < 1 ||
      !Number.isInteger(fen) || fen < 0 || fen > 1000000) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const keyId = 'rk_' + v2Hash([verdict.tenantId, verdict.memberId || verdict.identity,
    'updateReferenceOilPriceV2', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = v2Hash('updateReferenceOilPriceV2|' + JSON.stringify({
    customerId: customerId, referenceOilPriceFenPerLitre: fen, version: expectedVersion,
  }));
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (existing.requestHash !== requestHash) return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2ok(existing.resultData);
  }
  const target = await v2GetDoc(C.COLLECTION_USERS, customerId);
  if (!target || target.deleted === true || String(target.tenant_id || '') !== verdict.tenantId ||
      !customerQuery.isCustomerRow(target)) return v2fail('NOT_FOUND', requestId, false);
  if (!v2CanEditReferenceOilPrice(verdict, target)) return v2fail('FORBIDDEN', requestId, false);
  const compatRows = await v2CompatCustomerRows(verdict.tenantId, target._openid);
  const rowIds = Array.from(new Set((compatRows.length ? compatRows : [target]).map(function (row) {
    return String(row._id);
  }).concat([customerId])));
  let resultData = null;
  await db.runTransaction(async function (transaction) {
    const replay = await transaction.collection(V2C.requestKeys).doc(keyId).get().catch(function () { return null; });
    const replayRow = replay && replay.data;
    if (replayRow && Number(replayRow.expiresAt) > Date.now()) {
      if (replayRow.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
      resultData = replayRow.resultData;
      return;
    }
    const got = await transaction.collection(C.COLLECTION_USERS).doc(customerId).get().catch(function () { return null; });
    const row = got && got.data;
    if (!row || row.deleted === true || String(row.tenant_id || '') !== verdict.tenantId ||
        !customerQuery.isCustomerRow(row)) throw contextV2.error('NOT_FOUND');
    if (!v2CanEditReferenceOilPrice(verdict, row)) throw contextV2.error('FORBIDDEN');
    const currentVersion = Number(row.customerVersion !== undefined ? row.customerVersion : (row.profile_version || 1)) || 1;
    if (currentVersion !== expectedVersion) throw contextV2.error('VERSION_CONFLICT');
    const nextVersion = expectedVersion + 1;
    const now = new Date();
    let canonicalVersion = nextVersion;
    for (let i = 0; i < rowIds.length; i += 1) {
      const id = rowIds[i];
      const gotCompat = await transaction.collection(C.COLLECTION_USERS).doc(id).get().catch(function () { return null; });
      const compat = gotCompat && gotCompat.data;
      if (!compat || compat.deleted === true || String(compat.tenant_id || '') !== verdict.tenantId ||
          String(compat._openid || '') !== String(row._openid || '')) continue;
      const rowVersion = Number(compat.customerVersion !== undefined ? compat.customerVersion : (compat.profile_version || 1)) || 1;
      const compatNext = rowVersion + 1;
      if (id === customerId) canonicalVersion = compatNext;
      await transaction.collection(C.COLLECTION_USERS).doc(id).update({
        data: {
          referenceOilPriceFenPerLitre: fen,
          referenceOilPriceUpdatedAt: now,
          referenceOilPriceUpdatedBy: String(verdict.memberId || verdict.identity),
          customerVersion: compatNext,
          profile_version: compatNext,
          updated_at: now,
          updatedByMemberId: String(verdict.memberId || verdict.identity),
        },
      });
    }
    resultData = {
      customerId: customerId,
      referenceOilPriceFenPerLitre: fen,
      version: canonicalVersion,
      updatedRows: rowIds.length,
    };
    const nowMs = now.getTime();
    await transaction.collection(V2C.requestKeys).doc(keyId).set({
      data: {
        key: keyId,
        action: 'updateReferenceOilPriceV2',
        tenantId: verdict.tenantId,
        accountId: verdict.memberId || verdict.identity,
        clientRequestId: event.clientRequestId,
        requestHash: requestHash,
        resultData: resultData,
        createdAt: nowMs,
        expiresAt: nowMs + V2.REQUEST_KEY_TTL_MS,
      },
    });
  });
  return v2ok(resultData);
}

/** selection 快照重解析（执行时二次校验对象范围；digest 不一致 → SELECTION_STALE）。 */
function v2ResolveSelection(payload, views) {
  const sort = String(payload.sort || 'nameAsc');
  if (customerQuery.SORTS.indexOf(sort) === -1) return { ok: false, code: 'SELECTION_INVALID' };
  const filter = String(payload.filter || 'all');
  if (['all', 'debt', 'new'].indexOf(filter) === -1) return { ok: false, code: 'SELECTION_INVALID' };
  const period = payload.period ? String(payload.period) : '';
  if (filter === 'new' && !customerQuery.periodBounds(period)) return { ok: false, code: 'SELECTION_INVALID' };
  const list = v2SortedFiltered(views, payload.query, filter, period, sort).map(function (view) { return view.customerId; });
  const ids = selectionLib.applyIncludeExclude(list, payload.include, payload.exclude);
  return { ok: true, ids: ids, digest: selectionLib.digestIds(ids) };
}

async function v2AssignSales(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['customerIds', 'selectionId', 'salesMemberId', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (!v2Secret) return v2fail('SECRET_UNAVAILABLE', requestId, true);
  const salesMemberId = String(event.salesMemberId || '');
  if (!salesMemberId) return v2fail('INVALID_PARAM', requestId, false);
  const sales = await v2GetFirst(V2C.memberships, { memberId: salesMemberId });
  if (!sales || String(sales.tenantId || '') !== verdict.tenantId ||
      String(sales.role || '') !== 'sales' || sales.isActive === false) {
    return v2fail('INVALID_PARAM', requestId, false, '目标业务员不存在或不可用');
  }
  const built = await v2BuildViews(verdict.tenantId, '');
  if (built.error) return v2fail(built.error, requestId, false);
  const allIds = built.views.map(function (view) { return view.customerId; });
  let ids = [];
  if (event.selectionId !== undefined) {
    const payload = selectionLib.decode(String(event.selectionId || ''), v2Secret);
    if (!payload || payload.tenantId !== verdict.tenantId || Number(payload.expiresAt) <= Date.now()) {
      return v2fail('SELECTION_INVALID', requestId, false);
    }
    const resolved = v2ResolveSelection(payload, built.views);
    if (!resolved.ok) return v2fail(resolved.code, requestId, false);
    if (resolved.digest !== payload.digest) return v2fail('SELECTION_STALE', requestId, false);
    ids = resolved.ids;
  } else if (Array.isArray(event.customerIds)) {
    event.customerIds.forEach(function (id) {
      const value = String(id);
      if (value && ids.indexOf(value) === -1) ids.push(value);
    });
  } else {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (!ids.length) return v2fail('INVALID_PARAM', requestId, false);
  const keyId = 'rk_' + v2Hash([verdict.tenantId, verdict.memberId || verdict.identity, 'assignSales', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = v2Hash('assignSales|' + JSON.stringify({
    salesMemberId: salesMemberId,
    selectionId: event.selectionId ? String(event.selectionId) : null,
    customerIds: event.selectionId ? null : ids.slice().sort(),
  }));
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (existing.requestHash !== requestHash) return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2ok(existing.resultData);
  }
  const valid = [];
  const itemsErrors = [];
  ids.forEach(function (id) {
    if (allIds.indexOf(id) !== -1) valid.push(id);
    else itemsErrors.push({ customerId: id, code: 'NOT_FOUND' });
  });
  const nowMs = Date.now();
  const nowIso = v2Iso(nowMs);
  const jobId = assignmentLib.encodeJob({
    v: 1, tenantId: verdict.tenantId, salesMemberId: salesMemberId,
    selectedCount: valid.length, failed: itemsErrors,
    createdAt: nowIso, expiresAt: nowMs + assignmentLib.JOB_TTL_MS,
  }, v2Secret);
  const byId = {};
  built.views.forEach(function (view) { byId[view.customerId] = view; });
  const chunks = assignmentLib.chunk(valid, assignmentLib.CHUNK_SIZE);
  for (let i = 0; i < chunks.length; i += 1) {
    for (let j = 0; j < chunks[i].length; j += 1) {
      const customerId = chunks[i][j];
      const fields = assignmentLib.assignmentFields(byId[customerId], salesMemberId, jobId, verdict.memberId || verdict.identity, nowIso);
      await db.collection(C.COLLECTION_USERS).doc(customerId).update({
        data: Object.assign({}, fields, { updated_at: db.serverDate() }),
      });
    }
  }
  const resultData = {
    jobId: jobId, selectedCount: valid.length, succeeded: valid.length,
    failed: itemsErrors.length, itemsErrors: itemsErrors,
  };
  await db.collection(V2C.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'assignSales', tenantId: verdict.tenantId,
      accountId: verdict.memberId || verdict.identity, clientRequestId: event.clientRequestId,
      requestHash: requestHash, resultData: resultData,
      createdAt: Date.now(), expiresAt: Date.now() + V2.REQUEST_KEY_TTL_MS,
    },
  });
  return v2ok(resultData);
}

async function v2BulkCustomerAction(event, verdict, requestId, loaded) {
  const extra = v2ExtraParams(event, ['customerIds', 'selectionId', 'operation', 'referenceOilPriceFenPerLitre', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  const manager = v2IsManager(verdict);
  const ownerOnly = verdict.identity === 'owner' && verdict.role === 'admin';
  if (!manager) return v2fail('FORBIDDEN', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (event.selectionId !== undefined && !v2Secret) return v2fail('SECRET_UNAVAILABLE', requestId, true);
  const operation = String(event.operation || '');
  if (['referenceOilPrice', 'deactivate'].indexOf(operation) === -1) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (operation === 'deactivate' && !ownerOnly) return v2fail('FORBIDDEN', requestId, false);
  const fen = operation === 'referenceOilPrice' ? Number(event.referenceOilPriceFenPerLitre) : null;
  if (operation === 'referenceOilPrice' && (!Number.isInteger(fen) || fen < 0 || fen > 1000000)) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const built = await v2BuildViews(verdict.tenantId, '');
  if (built.error) return v2fail(built.error, requestId, false);
  const byId = {};
  built.views.forEach(function (view) { byId[view.customerId] = view; });
  let ids = [];
  if (event.selectionId !== undefined) {
    const payload = selectionLib.decode(String(event.selectionId || ''), v2Secret);
    if (!payload || payload.tenantId !== verdict.tenantId || Number(payload.expiresAt) <= Date.now()) {
      return v2fail('SELECTION_INVALID', requestId, false);
    }
    const resolved = v2ResolveSelection(payload, built.views);
    if (!resolved.ok) return v2fail(resolved.code, requestId, false);
    if (resolved.digest !== payload.digest) return v2fail('SELECTION_STALE', requestId, false);
    ids = resolved.ids;
  } else if (Array.isArray(event.customerIds)) {
    event.customerIds.forEach(function (id) {
      const value = String(id || '');
      if (value && ids.indexOf(value) === -1) ids.push(value);
    });
  } else {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (!ids.length) return v2fail('INVALID_PARAM', requestId, false);
  if (ids.length > 200) return v2fail('BULK_LIMIT', requestId, false, '单次最多处理 200 位客户');

  const keyId = 'rk_' + v2Hash([verdict.tenantId, verdict.memberId || verdict.identity,
    'bulkCustomerAction', event.clientRequestId].join('|')).slice(0, 40);
  const requestHash = v2Hash('bulkCustomerAction|' + JSON.stringify({
    operation: operation,
    referenceOilPriceFenPerLitre: fen,
    selectionId: event.selectionId ? String(event.selectionId) : null,
    customerIds: event.selectionId ? null : ids.slice().sort(),
  }));
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (existing.requestHash !== requestHash) return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2ok(existing.resultData);
  }

  let actorRow = verdict.accountId ? await v2GetFirst(C.COLLECTION_USERS, {
    tenant_id: verdict.tenantId, accountId: String(verdict.accountId), deleted: db.command.neq(true),
  }) : null;
  if (!actorRow && verdict.accountId) {
    actorRow = await v2GetFirst(C.COLLECTION_USERS, {
      tenant_id: verdict.tenantId, accountId: String(verdict.accountId),
    });
  }
  const itemsErrors = [];
  let succeeded = 0;
  let updatedRows = 0;

  async function setPriceForView(view) {
    const rowIds = (view.compatRowIds || [view.customerId]).map(String);
    await db.runTransaction(async function (transaction) {
      const targetResult = await transaction.collection(C.COLLECTION_USERS).doc(view.customerId).get().catch(function () { return null; });
      const targetRow = targetResult && targetResult.data;
      if (!targetRow || targetRow.deleted === true || String(targetRow.tenant_id || '') !== verdict.tenantId) {
        throw contextV2.error('NOT_FOUND');
      }
      const currentVersion = Number(targetRow.customerVersion !== undefined
        ? targetRow.customerVersion : (targetRow.profile_version || 1)) || 1;
      if (currentVersion !== Number(view.version)) throw contextV2.error('VERSION_CONFLICT');
      const now = new Date();
      for (let i = 0; i < rowIds.length; i += 1) {
        const got = await transaction.collection(C.COLLECTION_USERS).doc(rowIds[i]).get().catch(function () { return null; });
        const row = got && got.data;
        if (!row || row.deleted === true || String(row.tenant_id || '') !== verdict.tenantId ||
            String(row._openid || '') !== String(targetRow._openid || '')) continue;
        const version = Number(row.customerVersion !== undefined ? row.customerVersion : (row.profile_version || 1)) || 1;
        await transaction.collection(C.COLLECTION_USERS).doc(rowIds[i]).update({
          data: {
            referenceOilPriceFenPerLitre: fen,
            referenceOilPriceUpdatedAt: now,
            referenceOilPriceUpdatedBy: String(verdict.memberId || verdict.identity),
            customerVersion: version + 1,
            profile_version: version + 1,
            updated_at: now,
            updatedByMemberId: String(verdict.memberId || verdict.identity),
          },
        });
      }
    });
    return rowIds.length;
  }

  async function deactivateView(view) {
    const target = await v2GetDoc(C.COLLECTION_USERS, view.customerId);
    if (!target || target.deleted === true || String(target.tenant_id || '') !== verdict.tenantId ||
        !customerQuery.isCustomerRow(target)) throw contextV2.error('NOT_FOUND');
    if (actorRow && String(actorRow._openid || '') === String(target._openid || '')) {
      throw contextV2.error('SELF_FORBIDDEN');
    }
    if (target.accountId) {
      await memberWrite.write(db.ledger21 && db.ledger21.raw ? db.ledger21.raw : db, {
        action: 'active', targetUserId: target._id, isActive: false,
        tenantId: verdict.tenantId, actorAccountId: verdict.accountId,
        contextId: loaded.record._id,
        actorMemberDocId: loaded.membership && loaded.membership._id,
        entitlementId: loaded.entitlement && loaded.entitlement._id,
      });
    }
    const rowIds = (view.compatRowIds || [target._id]).map(String);
    const now = new Date();
    for (let i = 0; i < rowIds.length; i += 1) {
      if (rowIds[i] === String(target._id) && target.accountId) continue;
      await db.collection(C.COLLECTION_USERS).doc(rowIds[i]).update({
        data: { is_active: false, updated_at: now, updatedByMemberId: String(verdict.memberId || verdict.identity) },
      });
    }
    return rowIds.length;
  }

  for (let i = 0; i < ids.length; i += 1) {
    const id = ids[i];
    const view = byId[id];
    if (!view) {
      itemsErrors.push({ customerId: id, code: 'NOT_FOUND' });
      continue;
    }
    try {
      const count = operation === 'referenceOilPrice'
        ? await setPriceForView(view)
        : await deactivateView(view);
      updatedRows += count;
      succeeded += 1;
    } catch (err) {
      itemsErrors.push({ customerId: id, code: String(err && (err.code || err.__code) || 'RETRYABLE') });
    }
  }
  const resultData = {
    operation: operation,
    selected: ids.length,
    succeeded: succeeded,
    failed: itemsErrors.length,
    updatedRows: updatedRows,
    itemsErrors: itemsErrors.slice(0, 50),
  };
  await db.collection(V2C.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'bulkCustomerAction', tenantId: verdict.tenantId,
      accountId: verdict.memberId || verdict.identity, clientRequestId: event.clientRequestId,
      requestHash: requestHash, resultData: resultData,
      createdAt: Date.now(), expiresAt: Date.now() + V2.REQUEST_KEY_TTL_MS,
    },
  });
  return v2ok(resultData);
}

async function v2AssignmentStatus(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['jobId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  const jobId = String(event.jobId || '');
  if (!jobId) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2Secret) return v2fail('SECRET_UNAVAILABLE', requestId, true);
  const payload = assignmentLib.decodeJob(jobId, v2Secret);
  if (!payload || payload.tenantId !== verdict.tenantId ||
      Number(new Date(payload.expiresAt).getTime()) <= Date.now()) {
    return v2fail('JOB_INVALID', requestId, false);
  }
  const countRes = await db.collection(C.COLLECTION_USERS)
    .where({ tenant_id: verdict.tenantId, assignmentJobId: jobId, assignedSalesId: payload.salesMemberId })
    .count();
  const succeeded = Number(countRes.total) || 0;
  return v2ok({
    succeeded: succeeded,
    failed: (payload.failed || []).length,
    pending: Math.max(0, Number(payload.selectedCount) - succeeded),
    itemsErrors: payload.failed || [],
  });
}

async function v2CreateCustomerSelection(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['query', 'sort', 'filter', 'period', 'include', 'exclude']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  if (!v2Secret) return v2fail('SECRET_UNAVAILABLE', requestId, true);
  const sort = event.sort === undefined || event.sort === null || event.sort === '' ? 'nameAsc' : String(event.sort);
  if (customerQuery.SORTS.indexOf(sort) === -1) return v2fail('INVALID_PARAM', requestId, false);
  const filter = event.filter === undefined || event.filter === null || event.filter === '' ? 'all' : String(event.filter);
  if (['all', 'debt', 'new'].indexOf(filter) === -1) return v2fail('INVALID_PARAM', requestId, false);
  const period = event.period === undefined || event.period === null ? '' : String(event.period);
  if (filter === 'new' && !customerQuery.periodBounds(period)) return v2fail('INVALID_PARAM', requestId, false);
  const built = await v2BuildViews(verdict.tenantId, period);
  if (built.error) return v2fail(built.error, requestId, false);
  const allIds = built.views.map(function (view) { return view.customerId; });
  const include = Array.isArray(event.include) ? event.include.map(String) : [];
  const exclude = Array.isArray(event.exclude) ? event.exclude.map(String) : [];
  const badEdit = include.concat(exclude).filter(function (id) { return allIds.indexOf(id) === -1; });
  if (badEdit.length) return v2fail('INVALID_PARAM', requestId, false);
  const query = event.query === undefined || event.query === null ? '' : String(event.query);
  const baseIds = v2SortedFiltered(built.views, query, filter, period, sort).map(function (view) { return view.customerId; });
  const ids = selectionLib.applyIncludeExclude(baseIds, include, exclude);
  const now = Date.now();
  const payload = {
    v: 1, tenantId: verdict.tenantId, query: query, sort: sort, filter: filter, period: period,
    include: include, exclude: exclude, digest: selectionLib.digestIds(ids), count: ids.length,
    issuedAt: v2Iso(now), expiresAt: now + selectionLib.SELECTION_TTL_MS,
  };
  return v2ok({ selectionId: selectionLib.encode(payload, v2Secret), count: ids.length, expiresAt: v2Iso(payload.expiresAt) });
}

/* ===================== B07：confirmRecordV2（确认/核销/券附属账） =====================
 * 冻结口径：receipt-B07-start D4/D5/D7/D8 ＋ addendum 三条精化——
 *   · 同一事务：主记录确认＋电子券核销（reserved→redeemed）＋券附属支出（coupon-expense:<recordId>）
 *     ＋订单镜像＋幂等结果；失败全部回滚（0/0/0/0），重试经 request_keys 恢复 1 组；
 *   · version＝每次状态变更 +1（动态读→+1，不硬编码）；
 *   · 纸券：需 paperChecked=true（PAPER_NOT_CHECKED）＋有效 paperEvidence（PAPER_EVIDENCE_REQUIRED）；
 *   · 核销与附属**只在此事务内**发生（无前端裸核销面）。
 */

// B07 测试缝：注入持久化阶段失败（生产不设置；仅 exports._test 可注入）。
let confirmV2Failpoint = null;

function v2TxError(code) {
  const err = new Error(code);
  err.__code = code;
  return err;
}

/** 操作人名字快照（users.accountId 映射；不读/不写 openid）。 */
async function v2OperatorNameOf(verdict) {
  const row = verdict && verdict.accountId
    ? await v2GetFirst(C.COLLECTION_USERS, { accountId: String(verdict.accountId) })
    : null;
  if (row && row.nick_name) return String(row.nick_name);
  if (verdict && verdict.identity === 'owner') return '老板';
  return verdict && verdict.role === 'finance' ? '财务' : '工作人员';
}

async function v2ConfirmRecordV2(event, verdict, requestId) {
  const extra = v2ExtraParams(event, ['recordId', 'expectedVersion', 'paperChecked', 'clientRequestId']);
  if (extra.length) return v2fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  const recordId = String(event.recordId || '');
  if (!recordId) return v2fail('INVALID_PARAM', requestId, false);
  const expectedVersion = Number(event.expectedVersion);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return v2fail('INVALID_PARAM', requestId, false);
  if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
  const tenantId = verdict.tenantId;
  const accountId = String(verdict.accountId || '');
  const paperChecked = event.paperChecked === true;
  const requestHash = v2Hash('userList.confirmRecordV2|' + JSON.stringify({
    recordId: recordId, expectedVersion: expectedVersion, paperChecked: paperChecked,
  }));
  const keyId = 'rk_' + v2Hash([tenantId, accountId, 'userList.confirmRecordV2', event.clientRequestId].join('|')).slice(0, 40);
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (String(existing.requestHash) !== requestHash) return v2fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2ok(existing.resultData);
  }
  const record = await v2GetDoc(C.COLLECTION_OIL_RECORDS, recordId);
  if (!record || record.deleted === true || String(record.tenant_id || '') !== tenantId) {
    return v2fail('NOT_FOUND', requestId, false);
  }
  const kind = confirmV2.couponKindOf(record);
  const couponCents = confirmV2.couponAmountOf(record);
  if (kind === 'paper') {
    if (!record.paperEvidence || couponCents <= 0) return v2fail('PAPER_EVIDENCE_REQUIRED', requestId, false);
    if (!paperChecked) return v2fail('PAPER_NOT_CHECKED', requestId, false);
  }
  if (kind === 'electronic' && couponCents <= 0) return v2fail('COUPON_UNAVAILABLE', requestId, false);
  // 幂等路径：已确认且版本与当前一致 → 返回同形态（不重复写）。
  if (record.confirmed === true) {
    if (confirmV2.versionOf(record) !== expectedVersion) return v2fail('VERSION_CONFLICT', requestId, false);
    return v2ok({
      recordId: recordId,
      couponExpenseEntryId: kind ? confirmV2.entryIdOf(recordId) : null,
      confirmed: true,
      version: confirmV2.versionOf(record),
    });
  }
  if (confirmV2.versionOf(record) !== expectedVersion) return v2fail('VERSION_CONFLICT', requestId, false);
  const operatorName = await v2OperatorNameOf(verdict);
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  let resultData = null;
  try {
    await db.runTransaction(async function (transaction) {
      const replay = await v2GetDoc(V2C.requestKeys, keyId);
      if (replay) {
        if (replay.requestHash !== requestHash) throw v2TxError('IDEMPOTENCY_CONFLICT');
        resultData = replay.resultData;
        return;
      }
      const got = await transaction.collection(C.COLLECTION_OIL_RECORDS).doc(recordId).get().catch(function () { return null; });
      const row = got && got.data;
      if (!row || row.deleted === true || String(row.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
      if (row.confirmed === true) throw v2TxError('VERSION_CONFLICT');
      if (confirmV2.versionOf(row) !== expectedVersion) throw v2TxError('VERSION_CONFLICT');
      const kindTx = confirmV2.couponKindOf(row);
      const couponCentsTx = confirmV2.couponAmountOf(row);
      if (kindTx === 'paper') {
        if (!row.paperEvidence || couponCentsTx <= 0) throw v2TxError('PAPER_EVIDENCE_REQUIRED');
        if (!paperChecked) throw v2TxError('PAPER_NOT_CHECKED');
      }
      if (kindTx === 'electronic' && couponCentsTx <= 0) throw v2TxError('COUPON_UNAVAILABLE');
      let entryId = null;
      if (kindTx === 'electronic') {
        const couponId = String(row.couponId || '');
        if (!couponId) throw v2TxError('COUPON_UNAVAILABLE');
        const cRes = await transaction.collection(V2C.coupons).doc(couponId).get().catch(function () { return null; });
        const coupon = cRes && cRes.data;
        if (!coupon || String(coupon.tenantId) !== tenantId) throw v2TxError('COUPON_UNAVAILABLE');
        if (row.customerId && String(coupon.customerId) !== String(row.customerId)) throw v2TxError('COUPON_OWNER_MISMATCH');
        if (String(coupon.reservedOrderId || '') !== String(row.request_id || '')) throw v2TxError('COUPON_UNAVAILABLE');
        if (String(coupon.status) !== 'reserved') throw v2TxError('COUPON_UNAVAILABLE');
        const redeemPatch = confirmV2.buildCouponRedeemPatch({
          orderId: row.request_id || '',
          currentVersion: Number(coupon.version) || 1,
          nowIso: nowIso,
        });
        await transaction.collection(V2C.coupons).doc(couponId).update({ data: redeemPatch });
        if (confirmV2Failpoint === 'after-redeem') throw v2TxError('FAILPOINT');
        const ev = confirmV2.buildRedeemedEventRow({
          tenantId: tenantId, couponId: couponId, orderId: row.request_id || '',
          newVersion: redeemPatch.version, actorAccountId: accountId, nowIso: nowIso,
        });
        await transaction.collection(V2C.couponEvents).doc(ev.idempotencyKey).set({ data: ev });
        if (confirmV2Failpoint === 'after-event') throw v2TxError('FAILPOINT');
      }
      if (kindTx === 'electronic' || kindTx === 'paper') {
        entryId = confirmV2.entryIdOf(recordId);
        const entryRow = confirmV2.buildCouponExpenseRow({
          tenantId: tenantId,
          couponCents: couponCentsTx,
          recordId: recordId,
          customerId: row.customerId || null,
          bookId: confirmV2.workBookIdOf(tenantId),
          occurredAt: row.recorded_at || nowIso,
          nowIso: nowIso,
          operatorName: operatorName,
          accountId: accountId,
          role: verdict.role || (verdict.identity === 'owner' ? 'admin' : ''),
          memberId: verdict.memberId || null,
        });
        await transaction.collection(C.COLLECTION_LEDGER_ENTRIES).doc(entryId).set({ data: entryRow });
        if (confirmV2Failpoint === 'after-entry') throw v2TxError('FAILPOINT');
      }
      const patch = confirmV2.buildRecordConfirmPatch({
        nowIso: nowIso,
        operatorName: operatorName,
        accountId: accountId,
        expectedVersion: expectedVersion,
        entryId: entryId,
      });
      await transaction.collection(C.COLLECTION_OIL_RECORDS).doc(recordId).update({ data: patch });
      const touched = await debtState.touchDebtState(
        transaction, tenantId, row.user_openid, nowMs, 'userList.confirmRecordV2'
      );
      if (confirmV2Failpoint === 'after-record') throw v2TxError('FAILPOINT');
      if (row.request_id) {
        const reqId = String(row.request_id);
        const reqRes = await transaction.collection(C.COLLECTION_REQUESTS).doc(reqId).get().catch(function () { return null; });
        const req = reqRes && reqRes.data;
        if (req && String(req.tenant_id || '') === tenantId) {
          const reqPatch = { confirmed: true, updated_at: nowIso };
          if (kindTx === 'electronic') reqPatch.couponState = 'redeemed';
          await transaction.collection(C.COLLECTION_REQUESTS).doc(reqId).update({ data: reqPatch });
        }
      }
      if (confirmV2Failpoint === 'after-mirror') throw v2TxError('FAILPOINT');
      resultData = {
        recordId: recordId,
        couponExpenseEntryId: entryId,
        confirmed: true,
        version: patch.version,
        debtRevision: touched.revision,
      };
      if (confirmV2Failpoint === 'before-key') throw v2TxError('FAILPOINT');
      await transaction.collection(V2C.requestKeys).doc(keyId).set({
        data: {
          key: keyId, action: 'userList.confirmRecordV2', tenantId: tenantId, accountId: accountId,
          clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
          createdAt: nowMs, expiresAt: nowMs + V2.REQUEST_KEY_TTL_MS,
        },
      });
    });
  } catch (err) {
    if (err && err.__code) {
      if (err.__code === 'FAILPOINT') return v2fail('RETRYABLE', requestId, true);
      return v2fail(err.__code, requestId, false);
    }
    throw err;
  }
  return v2ok(resultData);
}

async function v2SeedVirtualCustomers(event, verdict, requestId) {
  if (v2ExtraParams(event, ['clientRequestId']).length || !contextV2.validRequestId(event.clientRequestId)) {
    return v2fail('INVALID_PARAM', requestId, false);
  }
  if (!(verdict.identity === 'owner' && verdict.role === 'admin')) return v2fail('FORBIDDEN', requestId, false);
  let rows;
  try {
    rows = VIRTUAL_CUSTOMERS.map(function (spec) {
      return {
        ...spec,
        namePinyinKey: customerQuery.buildPinyinKey(spec.name, v2Romanizer || undefined),
      };
    });
  } catch (error) {
    return v2fail('RETRYABLE', requestId, true, '拼音库未就绪，请稍后重试');
  }
  const nowIso = v2Iso(Date.now());
  const result = await db.runTransaction(async function (transaction) {
    let created = 0, existing = 0;
    for (const spec of rows) {
      const current = await contextV2.readDoc(transaction, C.COLLECTION_USERS, spec.id);
      if (current) {
        if (String(current.tenant_id || '') !== verdict.tenantId || current.deleted === true ||
            current.virtual !== true || current.isTestData !== true || current.seedBatchId !== VIRTUAL_CUSTOMER_BATCH) {
          const conflict = new Error('VIRTUAL_CUSTOMER_CONFLICT');
          conflict.code = 'INVALID_PARAM';
          throw conflict;
        }
        existing += 1;
        continue;
      }
      await transaction.collection(C.COLLECTION_USERS).doc(spec.id).set({
        data: {
          _openid: spec.openid,
          accountId: null,
          activeIdentity: 'user',
          tenant_id: verdict.tenantId,
          role: 'user',
          is_active: true,
          active: true,
          deleted: false,
          nick_name: spec.name,
          namePinyinKey: spec.namePinyinKey,
          phone: spec.phone,
          shop_address: spec.address,
          internalCode: spec.internalCode,
          assignedSalesId: null,
          profile_status: 'active',
          profile_version: 1,
          customerVersion: 1,
          debt_settled_total: 0,
          debt_unlock_until: 0,
          registered_at: spec.registeredAt,
          created_at: spec.registeredAt,
          updated_at: nowIso,
          virtual: true,
          isTestData: true,
          seedBatchId: VIRTUAL_CUSTOMER_BATCH,
          source: 'owner_virtual_customer_seed',
        },
      });
      created += 1;
    }
    return { created: created, existing: existing, total: rows.length };
  });
  return v2ok({
    contractRevision: '2.1',
    batchId: VIRTUAL_CUSTOMER_BATCH,
    tenantId: verdict.tenantId,
    created: result.created,
    existing: result.existing,
    total: result.total,
    customerIds: rows.map(function (row) { return row.id; }),
  });
}

async function handleV2Actions(event) {
  const requestId = v2RequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return v2fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < V2.RESERVED.length; i += 1) {
      if (event[V2.RESERVED[i]] !== undefined) return v2fail('INVALID_PARAM', requestId, false);
    }
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2fail(loaded.error, requestId, false);
    const verdict = loaded.verdict;
    const action = String(event.action || '');
    if (action === 'recordDetailV2') {
      if (contextV2.invalidFields(event, ['contextToken', 'recordId']).length || typeof event.recordId !== 'string' || !event.recordId) return v2fail('INVALID_PARAM', requestId, false);
      if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
      const row = await v2GetDoc(C.COLLECTION_OIL_RECORDS, event.recordId);
      if (!row || row.deleted === true || row.tenant_id !== verdict.tenantId) return v2fail('NOT_FOUND', requestId, false);
      const order = row.request_id ? await v2GetDoc(C.COLLECTION_REQUESTS, row.request_id) : null;
      if (order && (order.tenant_id !== verdict.tenantId || order.user_openid !== row.user_openid)) return v2fail('NOT_FOUND', requestId, false);
      const paid = Math.round(Number(row.paid_amount || 0) * 100), debt = Math.round(Number(row.debt_amount || 0) * 100);
      const coupon = confirmV2.couponAmountOf(row);
      const receivable = row.receivableAmountCents === undefined || row.receivableAmountCents === null
        ? null : Number(row.receivableAmountCents);
      const confirmed = row.confirmed !== false;
      return v2ok({ contractRevision: '2.1', recordId: event.recordId, recordRef: { source: 'oil_record', id: event.recordId },
        version: contextV2.version(row.version), confirmed, orderId: row.request_id || null, customerId: row.customerId || null,
        requestUnit: order && order.requestUnit || 'litre', requestedAmountCents: order && order.requestedAmountCents != null ? order.requestedAmountCents : null,
        requestedLitres: order ? (order.requestedLitres != null ? order.requestedLitres : !order.requestUnit ? order.amount || null : null) : null,
        actualLitres: row.actualLitres == null ? (row.amount == null ? null : row.amount) : row.actualLitres,
        receivableAmountCents: Number.isInteger(receivable) && receivable >= 0 ? receivable : null,
        paidAmountCents: paid, debtAmountCents: debt, couponAmountCents: coupon, consumptionCents: paid + debt + coupon,
        actualPaymentMethods: row.actualPaymentMethods || (row.pay_method && row.pay_method !== 'credit' ? [row.pay_method] : []),
        couponType: row.couponType || null, couponId: row.couponId || null, paperEvidence: row.paperEvidence || null,
        occurredAt: row.recorded_at, remark: row.remark || '',
        capabilities: { canCorrect: true, canEditPending: !confirmed, canCreateAmendment: false, canConfirm: !confirmed,
          canConfirmAmendment: false, canWithdrawAmendment: false, editViaMain: false, reason: null } });
    }
    if (action === 'employeeDetailV2') {
      if (v2ExtraParams(event, ['employeeRef']).length) return v2fail('INVALID_PARAM', requestId, false);
      if (!v2IsManager(verdict)) return v2fail('FORBIDDEN', requestId, false);
      return v2ok(await employeeQuery.detail(db, event.employeeRef, verdict));
    }
    if (action === 'setEmployeeRoleV2' || action === 'setEmployeeActiveV2') {
      const changingRole = action === 'setEmployeeRoleV2';
      if (contextV2.invalidFields(event, ['contextToken', 'targetMemberId', changingRole ? 'newRole' : 'isActive', 'expectedVersion', 'clientRequestId']).length ||
          !contextV2.validRequestId(event.clientRequestId) || !Number.isSafeInteger(event.expectedVersion) || event.expectedVersion < 1 || typeof event.targetMemberId !== 'string') return v2fail('INVALID_PARAM', requestId, false);
      if (!v2IsManager(verdict) || (changingRole && verdict.role !== 'admin')) return v2fail('FORBIDDEN', requestId, false);
      const result = await memberWrite.write(db, { action: changingRole ? 'role' : 'active', employeeOnly: true,
        allowUserDowngrade: changingRole, targetMemberId: event.targetMemberId,
        newRole: event.newRole, isActive: event.isActive, expectedVersion: event.expectedVersion, clientRequestId: event.clientRequestId,
        tenantId: verdict.tenantId, actorAccountId: loaded.account._id, contextId: loaded.record._id, actorMemberDocId: loaded.membership && loaded.membership._id, entitlementId: loaded.entitlement && loaded.entitlement._id });
      return v2ok(result);
    }
    if (action === 'customersV2') return await v2CustomersV2(event, verdict, requestId);
    if (action === 'employeesV2') return await v2EmployeesV2(event, verdict, requestId);
    if (action === 'customerDetailV2') return await v2CustomerDetailV2(event, verdict, requestId);
    if (action === 'updateCustomerV2') return await v2UpdateCustomerV2(event, verdict, requestId);
    if (action === 'updateReferenceOilPriceV2') return await v2UpdateReferenceOilPriceV2(event, verdict, requestId);
    if (action === 'assignSales') return await v2AssignSales(event, verdict, requestId);
    if (action === 'assignmentStatus') return await v2AssignmentStatus(event, verdict, requestId);
    if (action === 'createCustomerSelection') return await v2CreateCustomerSelection(event, verdict, requestId);
    if (action === 'bulkCustomerAction') return await v2BulkCustomerAction(event, verdict, requestId, loaded);
    if (action === 'confirmRecordV2') return await v2ConfirmRecordV2(event, verdict, requestId);
    if (action === 'seedVirtualCustomers') return await v2SeedVirtualCustomers(event, verdict, requestId);
    return v2fail('INVALID_PARAM', requestId, false);
  } catch (err) {
    if (err && err.ledger21) return v2fail(err.code, requestId, err.code === 'RETRYABLE');
    if (err && ['INVALID_PARAM', 'NOT_FOUND', 'FORBIDDEN', 'CONTEXT_EXPIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT', 'MEMBERSHIP_SYNC_REQUIRED', 'SCOPE_CHANGED', 'SECRET_UNAVAILABLE', 'AGENT_SUBSCRIPTION_REQUIRED', 'AGENT_MEMBER_LIMIT_REACHED'].includes(err.code)) return v2fail(err.code, requestId, false);
    // 不打印 token/请求原文；只留固定诊断码。
    console.error('[userList] V2 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return v2fail('RETRYABLE', requestId, true);
  }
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
  return db.command.and([cond, tenant]);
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

/** 门店归属留痕（只存名字/角色快照，不存 openid） */
function storeLog(from, to, byName, byRole, note) {
  return {
    from: String(from || ''),
    to: String(to || ''),
    at: db.serverDate(),
    by_name: byName || '',
    by_role: byRole || '',
    note: note || '',
  };
}

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

/**
 * 取调用者在 users 里的记录（岗位与 is_active 的唯一数据源）。
 *
 * ⚠️ **判定规则只有一处**（`users.role` 且未被停用），
 * 但**每个云函数里都留了一份实现**——这是微信云开发的平台限制，不是疏忽：
 * 云函数独立打包上传，既 require 不到小程序端的 utils/config.js，也引用不到兄弟目录。
 * 历史版本曾用"管理员 openid 白名单"解决这个问题，结果白名单被复制成 3 份副本
 * （改一处漏两处就会权限不一致）。现在改为**零名单副本 + 单一判定来源 + 自检拦截**
 * （tools/selfcheck.ps1 第 5 项会拦住白名单复活，判据见该脚本注释）。
 */
async function getCaller(openid) {
  if (!openid) return null;

  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get();
  return (res.data && res.data[0]) || null;
}

/** 手机号脱敏：138****8888 */
function maskPhone(phone) {
  if (!phone) return '';
  const value = String(phone);
  if (value.length !== 11) return '****';
  return value.slice(0, 3) + '****' + value.slice(7);
}

/** 本月 1 日 00:00。"本期收款"按**自然月**算 —— 口径未定，先这么定并标注（docs/76 Y-3） */
function monthStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/**
 * 欠款口径（docs/05 A3-6 / docs/72 B4）：
 *   某个客户的累计欠款 = 他所有记录的 `debt_amount` 之和 − `users.debt_settled_total`
 *   全部客户的累计欠款 = 各客户累计欠款之和（每个客户都按 0 兜底，不出现负数）
 *
 * ⚠️ **B-17（2026-09-28）：改成数据库侧聚合** —— 原来是把 users / oil_records 全量拉回来
 *    在 JS 里算（有 1000 条截断的风险）。现在三段聚合：
 *      ① 每个客户的欠款和（group by `user_openid`）
 *      ② 每个客户的已结清合计（group by `_openid`）
 *      ③ 本月收款合计（先 match `recorded_at >= 月初`，再 group 求和）
 *    合并 ①② 时按客户兜底为 0；聚合结果里的 openid 只做内部 map 的 key，不下发前端。
 */
async function moneyGroups(collection, where, groupKey, amountKey, alias) {
  const result = await db.collection(collection).aggregate().match(where)
    .group({ _id: '$' + groupKey, [alias]: db.command.aggregate.sum('$' + amountKey) })
    .limit(1000).end();
  if (!Array.isArray(result.list)) throw new Error('AGGREGATION_INCOMPLETE');
  if (result.list.length < 1000) return result;
  // 满页可能已截断。按文档主键游标重算，避免两份聚合的分组顺序不同。
  const cents = new Map();
  let cursor = '';
  for (;;) {
    const filter = cursor ? Object.assign({}, where, { _id: db.command.gt(cursor) }) : where;
    let query = db.collection(collection).where(filter).orderBy('_id', 'asc').limit(100);
    if (typeof query.field === 'function') query = query.field({ _id: true, [groupKey]: true, [amountKey]: true });
    const page = (await query.get()).data;
    if (!Array.isArray(page)) throw new Error('AGGREGATION_INCOMPLETE');
    for (const row of page) {
      const key = row[groupKey];
      if (key) cents.set(key, (cents.get(key) || 0) + Math.round(Number(row[amountKey] || 0) * 100));
    }
    if (page.length < 100) break;
    const last = page[page.length - 1]._id;
    if (!last || cursor === last) throw new Error('AGGREGATION_INCOMPLETE');
    cursor = last;
  }
  return { list: Array.from(cents, ([key, value]) => ({ _id: key, [alias]: value / 100 })) };
}

// 写路径永远只查目标租户和客户，兼容同一客户的多条 users 投影。
async function outstandingFor(scope, openid) {
  const [records, users] = await Promise.all([
    moneyGroups(C.COLLECTION_OIL_RECORDS, Object.assign(ownTenant(scope), {
      user_openid: openid, confirmed: db.command.neq(false), deleted: db.command.neq(true),
    }), 'user_openid', 'debt_amount', 'debt'),
    moneyGroups(C.COLLECTION_USERS, Object.assign(ownTenant(scope), { _openid: openid }),
      '_openid', 'debt_settled_total', 'settled'),
  ]);
  const debt = Math.round(Number((records.list[0] || {}).debt || 0) * 100);
  const settled = Math.round(Number((users.list[0] || {}).settled || 0) * 100);
  if (!Number.isSafeInteger(debt) || !Number.isSafeInteger(settled)) throw new Error('INVALID_DEBT');
  return Math.max(0, debt - settled) / 100;
}

async function debtReport(scope) {
  const $ = db.command.aggregate;
  const tenantOrNone = scope && scope.platformAdmin ? {} : ownTenant(scope);
  const [debtRes, settledRes, paidRes] = await Promise.all([
    moneyGroups(C.COLLECTION_OIL_RECORDS,
      Object.assign({ confirmed: db.command.neq(false), deleted: db.command.neq(true) }, tenantOrNone),
      'user_openid', 'debt_amount', 'debt'),
    moneyGroups(C.COLLECTION_USERS, tenantOrNone, '_openid', 'debt_settled_total', 'settled'),
    db.collection(C.COLLECTION_OIL_RECORDS)
      .aggregate()
      .match(Object.assign(
        // 第 24 轮 hotfix：软删的记录不再计入本期收款
        { recorded_at: db.command.gte(monthStart()), confirmed: db.command.neq(false), deleted: db.command.neq(true) },
        tenantOrNone
      ))
      .group({ _id: null, paid: $.sum('$paid_amount') })
      .limit(1) // 单组也要写：养成为"每个 group 都显式 limit"的习惯（R4-C-01）
      .end(),
  ]);

  const settled = {};
  (settledRes.list || []).forEach((row) => {
    if (row._id) settled[row._id] = Number(row.settled) || 0;
  });

  const byUser = {};
  let total = 0;
  (debtRes.list || []).forEach((row) => {
    if (!row._id) return;
    const value = Math.max(0, (Number(row.debt) || 0) - (settled[row._id] || 0));
    byUser[row._id] = value;
    total += value;
  });

  const paidRow = (paidRes.list && paidRes.list[0]) || {};
  return { total: total, byUser: byUser, periodPaid: Number(paidRow.paid) || 0 };
}

/** 去掉不该返回给前端的字段（如 _openid 之外的内部字段） */
function toSafeUser(user, totalDebt, storeName, isSelf) {
  return {
    _id: user._id,
    nick_name: user.nick_name,
    phone_masked: maskPhone(user.phone),
    shop_address: user.shop_address || '',
    role: user.role,
    is_active: user.is_active !== false,
    // 第 22 轮：门店归属（store_id 指向 stores._id；改店只改这一个字段）
    store_id: user.store_id || '',
    store_name: storeName || '',
    total_debt: Number(totalDebt) || 0, // 该客户的累计欠款（元）—— 列表上带出来，不用再点进去
    // 已结清金额（第 6 轮）：管理端"欠相关（含已结清）标红"要用它
    debt_settled_total: Number(user.debt_settled_total) || 0,
    // "暂时解开"的到期时间戳（第 4 轮）：0 / 空 = 没解锁（或已过期由前端按 now 判断）
    debt_unlock_until: Number(user.debt_unlock_until) || 0,
    created_at: user.created_at,
    // 第 24 轮 B24-2.1：自己的那一行 —— 改角色 / 停用 / 注销渲染成禁用态
    // （只回布尔，不下发 openid；真拦截在云函数各动作里）
    isSelf: !!isSelf,
  };
}

exports.main = async (event = {}) => {
  // B03：V2 动作面与旧动作完全分流（旧动作路径一个字节不改；V2 走 contextToken 认证）。
  if (event && typeof event === 'object' && V2.ACTIONS.indexOf(String(event.action || '')) !== -1) {
    return handleV2Actions(event);
  }

  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  try {
    // ===== 岗位判定（唯一数据源：users.role + is_active）=====
    // 口径（docs/05 Q-5 / docs/72 B7，B-12 落地）：
    //   老板 admin   = 全部（用户管理 + 账面 + 全部订单）
    //   财务 finance = 账面 + 全部订单（**不含用户管理** → 只有 summary 放行）
    const caller = await getCaller(OPENID);
    const active = !!caller && caller.is_active !== false;
    const isAdmin = active && caller.role === C.ROLE.ADMIN;
    const isFinance = active && caller.role === C.ROLE.FINANCE;
    // 第 22 轮：租户只从 caller 记录读（前端传的一律不认）；读放宽给平台超管、写一律按本租户
    const scope = {
      tenantId: tenantOf(caller),
      platformAdmin: isPlatformAdmin(OPENID),
    };
    const tenantRead = readWhere(null, scope) || {};

    const action = event.action || 'list';
    const users = db.collection(C.COLLECTION_USERS);

    // ---------- 汇总统计（账面：财务 + 老板）----------
    if (action === 'summary') {
      if (!isAdmin && !isFinance) {
        // 只返回"没有权限"，不透露接口存在哪些功能
        return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
      }

      const [totalRes, activeRes, staffRes, userRes, oilRes, debt, pendingRes] = await Promise.all([
        // 第 22 轮：汇总/计数一律卡租户（平台超管读时放宽）
        users.where(Object.assign({ deleted: db.command.neq(true) }, tenantRead)).count(),
        users.where(Object.assign({ is_active: true, deleted: db.command.neq(true) }, tenantRead)).count(),
        users.where(Object.assign({ role: C.ROLE.STAFF, deleted: db.command.neq(true) }, tenantRead)).count(),
        users.where(Object.assign({ role: C.ROLE.USER, deleted: db.command.neq(true) }, tenantRead)).count(),
        // 第 24 轮 hotfix：用油记录总数不含软删
        db.collection(C.COLLECTION_OIL_RECORDS).where(Object.assign({ deleted: db.command.neq(true) }, tenantRead)).count(),
        debtReport(scope),
        db.collection(C.COLLECTION_REQUESTS)
          .where(Object.assign({ status: C.STATUS.PENDING }, tenantRead)).count(),
      ]);

      const data = {
        totalUsers: totalRes.total,
        activeUsers: activeRes.total,
        staffCount: staffRes.total,
        customerCount: userRes.total,
        totalOilRecords: oilRes.total,
        // ===== 账面三项（docs/72 B4）=====
        totalDebt: debt.total,        // 累计欠款（元）
        periodPaid: debt.periodPaid,  // 本期收款（元，按自然月）
        pendingRequests: pendingRes.total, // 待接申报单数
      };
      // JADE-02-B02 角色投影：finance 只回账面三项；admin 过渡期保留旧汇总字段（旧客户端兼容）。
      if (isAdmin) return ok(data);
      return ok({
        totalDebt: data.totalDebt,
        periodPaid: data.periodPaid,
        pendingRequests: data.pendingRequests,
      });
    }

    // ===== 以下都是用户管理动作：默认只有老板 =====
    // 例外（第 24 轮 B24-2.2）：待确认订单是**账面**的一部分，finance 可只读；
    // B03（DEV-01/D3）：finance 另可执行**经营成员**启停与门店归属（动作内再逐目标校验）。
    // 确认入账 / 改角色 / 结清 / 注销等其它动作仍然只有 admin。
    if (!isAdmin && !(isFinance && (action === 'pendingRecords' || action === 'setActive' || action === 'setStore'))) {
      // 只返回"没有权限"，不透露接口存在哪些功能
      return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
    }

    // ---------- 用户列表 ----------
    if (action === 'list') {
      const page = Math.max(1, Number(event.page) || 1);
      const pageSize = Math.min(C.PAGE_SIZE_MAX, Math.max(1, Number(event.pageSize) || C.PAGE_SIZE));
      const keyword = event.keyword ? String(event.keyword).trim() : '';

      // 关键词：**名称 或 手机号**模糊匹配（第 6 轮"搜索用户"；手动记账选客户也走这条）。
      // 先转义，避免把用户输入直接当正则；仍走服务端过滤 + 分页。
      const safe = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // 第 24 轮 B24-2.4：注销（deleted:true）的用户不再出现在列表与计数里
      const notDeleted = { deleted: db.command.neq(true) };
      const where = keyword
        ? db.command.and([
            db.command.or([
              { nick_name: db.RegExp({ regexp: safe, options: 'i' }) },
              { phone: db.RegExp({ regexp: safe, options: 'i' }) },
            ]),
            tenantRead,
            notDeleted,
          ].filter((part) => Object.keys(part).length))
        : db.command.and([tenantRead, notDeleted].filter((part) => Object.keys(part).length));

      const countRes = await users.where(where).count();
      const listRes = await users
        .where(where)
        .orderBy('created_at', 'desc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get();

      // 只给这一页的用户算欠款，不是给全表算 —— 代价小得多
      const debt = await debtReport(scope);

      // 第 22 轮：把门店名一起带出来（stores 与 users 同租户）
      const storeRes = await db.collection(C.COLLECTION_STORES)
        .where(tenantRead)
        .limit(1000)
        .get()
        .catch(() => null);
      const storeName = {};
      ((storeRes && storeRes.data) || []).forEach((row) => {
        storeName[row._id] = row.name || '';
      });

      return ok({
        list: (listRes.data || []).map((u) =>
          toSafeUser(u, debt.byUser[u._openid], storeName[u.store_id] || '', u._openid === OPENID)
        ),
        total: countRes.total,
        page,
        pageSize,
      });
    }

    // ---------- 启用 / 停用用户 ----------
    if (action === 'setActive') {
      // 用文档 _id 定位用户，而不是 openid。
      // 原因：_id 是内部标识，暴露它没有安全风险；openid 是身份凭证，不应下发给前端。
      const userId = event.userId ? String(event.userId) : '';
      const isActive = !!event.isActive;

      if (!userId) {
        return fail(C.CODE.INVALID_PARAM, '缺少目标用户标识');
      }

      const targetRes = await users.doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!target || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }

      // B03（DEV-01/D3）：finance 只能启停经营成员；不得触碰客户/老板/平台账号。
      if (isFinance && !isAdmin) {
        const targetRole = String(target.role || '');
        if (['staff', 'sales', 'finance'].indexOf(targetRole) === -1) {
          return fail(C.CODE.FORBIDDEN, '财务只能启停经营成员');
        }
        if (target.platform_admin === true) {
          return fail(C.CODE.FORBIDDEN, '不能操作平台账号');
        }
      }

      // 防呆：不允许停用管理员自己，避免把自己锁在门外
      if (target._openid === OPENID && !isActive) {
        return fail(C.CODE.INVALID_PARAM, '不能停用当前登录的管理员账号');
      }

      if (target.accountId || memberWrite.EMPLOYEE_ROLES.includes(target.role)) {
        try { return ok(await memberWrite.write(db, { action: 'active', targetUserId: target._id, isActive, tenantId: scope.tenantId, actorUserId: caller._id })); }
        catch (e) { if (e.code) return fail(e.code, '成员资料需要刷新或同步'); throw e; }
      }

      await users.doc(target._id).update({
        data: { is_active: isActive, updated_at: db.serverDate() },
      });

      // 高危操作留痕：出问题时能查到是谁改的
      // 审计只记"改了谁、改成什么"，不记 openid（见 AGENTS.md 硬规则 6：日志不打印 openid）。
      // 需要可追溯的审计，应写入 audit_logs 集合，而不是控制台日志。
      console.log('[userList] setActive', { targetId: userId, isActive });

      return ok({ updated: true });
    }

    // ---------- 第 22 轮 B22-4.3：改**门店归属**（门店归属可改字段）----------
    // 口径：只改 `users.store_id` 一个字段 + 留痕；**不动任何历史数据**
    //   （`requests` / `oil_records` / `ledger_entries` 的 tenant_id、金额、归属快照一个字不改）。
    // 权限：本租户 admin（finance 可看不可改 —— 上面那道 `if (!isAdmin)` 已经挡住了）。
    // `storeId` 传空串 = 清空归属（未落店）。目标用户 / 门店都必须**同租户**，否则 NOT_FOUND。
    if (action === 'setStore') {
      const userId = event.userId ? String(event.userId) : '';
      if (!userId) {
        return fail(C.CODE.INVALID_PARAM, '缺少目标用户标识');
      }

      const targetRes = await users.doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      if (!target || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }

      // B03（DEV-01/D3）：finance 只能调整经营成员的门店归属；不得触碰客户/老板/平台账号。
      if (isFinance && !isAdmin) {
        const targetRole = String(target.role || '');
        if (['staff', 'sales', 'finance'].indexOf(targetRole) === -1) {
          return fail(C.CODE.FORBIDDEN, '财务只能调整经营成员的门店归属');
        }
        if (target.platform_admin === true) {
          return fail(C.CODE.FORBIDDEN, '不能操作平台账号');
        }
      }

      const storeId = event.storeId ? String(event.storeId) : '';
      let store = null;
      if (storeId) {
        const storeRes = await db
          .collection(C.COLLECTION_STORES)
          .doc(storeId)
          .get()
          .catch(() => null);
        store = storeRes && storeRes.data;
        if (!store || !writableInTenant(store, scope) || store.deleted === true || store.active === false) {
          return fail(C.CODE.NOT_FOUND, '门店不存在');
        }
      }

      const logs = (target.store_change_logs || [])
        .concat([storeLog(target.store_id, store ? store._id : '', caller.nick_name || '', caller.role, '管理端改归属')])
        .slice(-C.STORE_LOG_MAX);

      await users.doc(target._id).update({
        data: {
          store_id: store ? store._id : '',
          store_change_logs: logs,
          updated_at: db.serverDate(),
        },
      });

      // 留痕只记"改了谁、从哪到哪"，不记 openid（AGENTS.md 硬规则 6）
      console.log('[userList] setStore', { targetId: target._id, from: target.store_id || '', to: store ? store._id : '' });

      return ok({ storeId: store ? store._id : '', storeName: (store && store.name) || '' });
    }

    // ---------- 第 22 轮 B2：改**角色**（需求方 2026-10-02 选"做成功能"）----------
    // 口径：
    //   · 只有本租户 **admin** 能调（finance / staff / 普通用户在函数入口就 FORBIDDEN）；
    //   · `role` 白名单 = user / staff / finance / admin，其余 INVALID_PARAM；
    //   · **不能改自己**（防把自己降权锁死）→ FORBIDDEN；
    //   · 目标必须**同租户**（跨租户 NOT_FOUND，与 tenant 口径一致）；
    //   · 写入 `role` + `role_changed_at` + `role_changed_by`（**昵称快照，不存 openid**）+ 一条
    //     **只读留痕**（`role_change_logs`：只由云函数追加，前端没有任何写入口）。
    if (action === 'setRole') {
      const userId = event.userId ? String(event.userId) : '';
      const role = event.role ? String(event.role) : '';
      if (!userId) {
        return fail(C.CODE.INVALID_PARAM, '缺少目标用户标识');
      }
      if (ROLE_CHANGE_TARGETS.indexOf(role) === -1) {
        return fail(C.CODE.INVALID_PARAM, '角色值不合法');
      }

      const targetRes = await users.doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      if (!target || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }
      // 用 _openid 判"是不是自己"：_id 是文档 id、openid 才是身份
      if (target._openid === OPENID) {
        return fail(C.CODE.FORBIDDEN, '不能修改自己的角色');
      }

      try {
        return ok(await memberWrite.write(db, {
          action: 'role', allowUserPromotion: true, targetUserId: target._id,
          newRole: role, tenantId: scope.tenantId, actorUserId: caller._id,
        }));
      }
      catch (e) { if (e.code) return fail(e.code, '成员资料需要刷新或同步'); throw e; }
    }

    // ---------- 标记"已结清"（解除欠款限制）----------
    // docs/05 Q-3 的保守默认：只有管理员能解除，方式是把"已结清金额"抬到当前欠款额。
    // 这样做的原因：**流水一条都不删**（AGENTS.md 硬规则 4），欠款是算出来的，不是存出来的。
    if (action === 'settleDebt') {
      const userId = event.userId ? String(event.userId) : '';
      if (!userId) {
        return fail(C.CODE.INVALID_PARAM, '缺少目标用户标识');
      }

      const targetRes = await users.doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!target || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }

      const stateAtStart = await debtState.readDebtState(db, scope.tenantId, target._openid);
      const cleared = await outstandingFor(scope, target._openid);
      const stateBefore = await debtState.readDebtState(db, scope.tenantId, target._openid);
      const expectedRevision = stateBefore.revision;
      if (expectedRevision !== stateAtStart.revision) {
        return {
          ok: false,
          code: 'DEBT_SNAPSHOT_STALE',
          message: '欠款刚刚发生变化，请刷新后重试',
          retryable: true,
        };
      }

      // 零欠款不生成收入。仍把过期的临时解锁清掉，但不制造一条 0 元流水。
      if (!(cleared > 0)) {
        await users.doc(target._id).update({
          data: { debt_unlock_until: 0, updated_at: db.serverDate() },
        });
        return ok({ cleared: 0, ledgerCreated: false, idempotent: true, debtRevision: expectedRevision });
      }

      const settledBefore = Number(target.debt_settled_total) || 0;
      const settledAfter = (Math.round(settledBefore * 100) + Math.round(cleared * 100)) / 100;
      // 更正会降低累计金额。以事务内复核的修订号标识这次结清，避免覆盖旧流水。
      const ledgerId = 'ds_' + v2Hash(JSON.stringify([scope.tenantId, target._id, expectedRevision])).slice(0, 40);
      const now = db.serverDate();

      // **同一事务**内写欠款回收收入 + 抬高结清额。ledger_entries 不存在、写失败或事务冲突时，
      // users 的欠款也不会被单独结清，杜绝"账清了但收入没记"。
      let transactionResult;
      try {
        transactionResult = await db.runTransaction(async (transaction) => {
        const latestRes = await transaction.collection(C.COLLECTION_USERS).doc(target._id).get().catch(function () { return null; });
        const latest = latestRes && latestRes.data;
        const latestState = await debtState.readDebtState(transaction, scope.tenantId, target._openid);
        if (!latest || !writableInTenant(latest, scope) ||
            (Number(latest.debt_settled_total) || 0) !== settledBefore ||
            latestState.revision !== expectedRevision) {
          return { stale: true };
        }

        // ⚠️ 第 22 轮修：`set()` 与 `update()` 一样必须写 `{ data: {...} }`（旧代码直接传字段，
        //   事务里抛 `parameter.data should be object instead of undefined`，前端只见"服务异常"）。
        const income = transaction.collection(C.COLLECTION_LEDGER_ENTRIES).doc(ledgerId);
        const previous = await income.get().catch(function (error) {
          if (error && (error.code === 'DATABASE_DOCUMENT_NOT_EXIST' ||
              /document.*(not exist|not found)/i.test(String(error.message || '')))) return null;
          throw error;
        });
        if (previous && previous.data) return { stale: true };
        await income.set({
          data: {
            tenant_id: scope.tenantId, // 第 22 轮：从 caller 继承（欠款回收收入也是本租户的账）
            direction: 'income',
            category_key: 'debt_settlement',
            category_text: '欠款回收',
            amount: cleared,
            occurred_at: now,
            store_id: target._id,
            store_name_snapshot: target.shop_address || target.nick_name || '未关联门店',
            remark: '欠款结清',
            source_type: 'debt_settlement',
            confirmed: true,
            confirmed_at: now,
            confirmed_by_name: caller.nick_name || '',
            deleted: false,
            change_logs: [],
            settlement_key: ledgerId,
            created_at: now,
            updated_at: now,
            created_by_openid: OPENID,
            created_by_name: caller.nick_name || '',
            created_by_role: caller.role,
          },
        });
        // ⚠️ 第 22 轮修：这里原来漏了 `data:` 包装（`update()` 必须写 `{ data: {...} }`），
        //   事务里直接抛 `parameter.data should be object instead of undefined` → 前端只看到"服务异常"。
        await transaction.collection(C.COLLECTION_USERS).doc(target._id).update({
          data: {
            // 累加而不是覆盖：结清之后又产生的新欠款，下次不会再被这笔抵消掉。
            debt_settled_total: settledAfter,
            // 结清时把"暂时解开"窗口清零，避免之后的新欠款继续借用旧窗口。
            debt_unlock_until: 0,
            debt_settled_at: now,
            debt_settlement_key: ledgerId,
            updated_at: now,
          },
        });
        const touched = await debtState.touchDebtState(
          transaction, scope.tenantId, target._openid, Date.now(), 'userList.settleDebt'
        );
          return { stale: false, debtRevision: touched.revision };
        });
      } catch (transactionError) {
        const transient = /INJECTED_TRANSACTION_FAILURE|transaction.*(abort|conflict)|deadlock|timeout|network|concurrent/i
          .test(String(transactionError && transactionError.message || ''));
        if (transient) throw db.ledger21.error('RETRYABLE');
        throw transactionError;
      }

      if (transactionResult && transactionResult.stale) {
        return {
          ok: false,
          code: 'DEBT_SNAPSHOT_STALE',
          message: '欠款刚刚发生变化，请刷新后重试',
          retryable: true,
        };
      }

      // 高危操作留痕：只记"清了谁的多少"，不记 openid（AGENTS.md 硬规则 6）
      console.log('[userList] settleDebt', { targetId: userId, cleared: cleared });

      return ok({
        cleared: cleared,
        ledgerCreated: true,
        ledgerId: ledgerId,
        debtRevision: transactionResult.debtRevision,
      });
    }

    // ---------- 暂时解开一个月（第 4 轮：需求方 2026-09-28 定的第二种解除方式）----------
    // 只抬 `debt_unlock_until` 这个**到期时间**，不动任何流水、也不改结清金额；
    // 到期后 `oilRequest` 里"判定时比时间"会自然恢复限制（不做定时任务）。
    if (action === 'unlockDebt') {
      const userId = event.userId ? String(event.userId) : '';
      if (!userId) {
        return fail(C.CODE.INVALID_PARAM, '缺少目标用户标识');
      }

      const targetRes = await users.doc(userId).get().catch(() => null);
      const target = targetRes && targetRes.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!target || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }

      const now = Date.now();
      // 续期语义：已解锁且没到期 → 从原到期时间往后加；否则从现在起算
      const base = Math.max(now, Number(target.debt_unlock_until) || 0);
      const until = base + C.DEBT_UNLOCK_DAYS * 24 * 60 * 60 * 1000;

      await users.doc(target._id).update({
        data: {
          debt_unlock_until: until,
          debt_unlock_at: db.serverDate(),
          updated_at: db.serverDate(),
        },
      });

      // 高危操作留痕：只记"解开了谁、多少天"，不记 openid（AGENTS.md 硬规则 6）
      console.log('[userList] unlockDebt', { targetId: userId, days: C.DEBT_UNLOCK_DAYS });

      return ok({ unlockUntil: until, days: C.DEBT_UNLOCK_DAYS });
    }

    // ---------- 注销用户（第 24 轮 B24-2.4）：软删除 + 同微信号可重新注册 ----------
    // 一条流水都不删（AGENTS.md 硬规则 4）；注销后列表 / 统计不再包含它。
    if (action === 'deleteUser') {
      const userId = event.userId ? String(event.userId) : '';
      if (!userId) return fail(C.CODE.INVALID_PARAM, '缺少用户标识');
      const found = await db.collection(C.COLLECTION_USERS).doc(userId).get().catch(() => null);
      const target = found && found.data;
      if (!target || target.deleted === true || !writableInTenant(target, scope)) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }
      if (target.platform_admin === true) {
        return fail(C.CODE.FORBIDDEN, '不能注销平台超管');
      }
      // 最后一个启用中的管理员不许注销 —— 否则本租户没人能再做用户管理。
      // ⚠️ 这条放在"不能注销自己"之前：唯一管理员注销自己时，给的是"至少保留一个管理员"（安全优先）。
      if (target.role === C.ROLE.ADMIN && target.is_active !== false) {
        const adminRes = await users
          .where(Object.assign({ role: C.ROLE.ADMIN, is_active: true, deleted: db.command.neq(true) }, ownTenant(scope)))
          .count();
        if (adminRes.total <= 1) {
          return fail(C.CODE.INVALID_PARAM, '至少保留一个管理员');
        }
      }
      if (String(target._openid || '') === String(OPENID)) {
        return fail(C.CODE.FORBIDDEN, '不能注销自己');
      }
      if (target.accountId) return fail('MEMBERSHIP_SYNC_REQUIRED', '已映射账号请先按成员契约停用；注销需另核对');
      await users.doc(target._id).update({
        data: {
          deleted: true,
          is_active: false,
          deleted_at: db.serverDate(),
          deleted_by_name: caller.nick_name || '',
          updated_at: db.serverDate(),
        },
      });
      // 高危操作留痕：只记"注销了谁"，不记 openid（AGENTS.md 硬规则 6）
      console.log('[userList] deleteUser', { targetId: target._id });
      return ok({ deleted: true });
    }

    // ---------- 待入账列表（第 6 轮）：只列"待确认"的记账，给管理端确认用 ----------
    // 口径：管理端**两类都看得到**（待确认 + 已确认）；这条只回待确认的。
    if (action === 'pendingRecords') {
      const [recordRes, userRes] = await Promise.all([
        db.collection(C.COLLECTION_OIL_RECORDS)
          // 第 24 轮 hotfix：软删的待确认记录不再出现在"待确认订单"里
          .where(Object.assign({ confirmed: false, deleted: db.command.neq(true) }, tenantRead))
          .orderBy('recorded_at', 'desc')
          .limit(C.LIST_LIMIT)
          .get(),
        db.collection(C.COLLECTION_USERS).where(tenantRead).limit(1000).get(),
      ]);
      const nameByOpenid = {};
      (userRes.data || []).forEach((u) => {
        nameByOpenid[u._openid] = u.nick_name || '';
      });
      const list = (recordRes.data || []).map((r) => ({
        _id: r._id,
        customer_name: nameByOpenid[r.user_openid] || '（未知客户）',
        operator_name: r.operator_openid ? nameByOpenid[r.operator_openid] || '（未知操作人）' : '客户自记',
        amount: Number(r.amount) || 0,
        paid_amount: Number(r.paid_amount) || 0,
        debt_amount: Number(r.debt_amount) || 0,
        pay_method: r.pay_method || '',
        remark: r.remark || '',
        request_id: r.request_id || '',
        recorded_at: r.recorded_at,
        // R-JV2-A04-01：V2 读面投影（只增；字段缺失→null、显式 0 保留）。
        version: r.version === undefined || r.version === null
          ? null : (Number.isInteger(Number(r.version)) ? Number(r.version) : null),
        couponType: r.couponType === undefined || r.couponType === null || r.couponType === ''
          ? null : String(r.couponType),
        couponAmountCents: (function () {
          if (r.couponAmountCents === undefined || r.couponAmountCents === null) return null;
          const n = Number(r.couponAmountCents);
          return Number.isFinite(n) ? n : null;
        })(),
        // paperEvidence 只透传三字段（fileIds/faceValueCents/remark），不含上传者等内部信息。
        paperEvidence: (r.paperEvidence && typeof r.paperEvidence === 'object' && !Array.isArray(r.paperEvidence))
          ? {
              fileIds: Array.isArray(r.paperEvidence.fileIds) ? r.paperEvidence.fileIds.map(String) : [],
              faceValueCents: Number(r.paperEvidence.faceValueCents) || 0,
              remark: r.paperEvidence.remark === undefined || r.paperEvidence.remark === null
                ? '' : String(r.paperEvidence.remark),
            }
          : null,
      }));
      return ok({ list: list, total: list.length });
    }

    // ---------- 用户详情（第 25 轮 B25-11，admin only）----------
    // 同租户、未删才可看；跨租户一律 NOT_FOUND。返回资料 + 实时欠款 + 最近 10 条记录，不下发 openid。
    if (action === 'detail') {
      const userId = event.userId ? String(event.userId) : '';
      if (!userId) return fail(C.CODE.INVALID_PARAM, '缺少用户标识');
      const found = await db.collection(C.COLLECTION_USERS).doc(userId).get().catch(() => null);
      const target = found && found.data;
      if (!target || target.deleted === true || String(tenantOf(target)) !== String(tenantOf(caller))) {
        return fail(C.CODE.NOT_FOUND, '用户不存在');
      }
      const [debt, storeRes, recordRes] = await Promise.all([
        debtReport(scope),
        target.store_id
          ? db.collection(C.COLLECTION_STORES).doc(target.store_id).get().catch(() => null)
          : Promise.resolve(null),
        db.collection(C.COLLECTION_OIL_RECORDS)
          .where(Object.assign({ user_openid: target._openid, deleted: db.command.neq(true) }, ownTenant(scope)))
          .orderBy('recorded_at', 'desc')
          .limit(10)
          .get(),
      ]);
      const storeRow = storeRes && storeRes.data;
      const store = storeRow && String(storeRow.tenant_id || '') === String(tenantOf(target)) && storeRow.deleted !== true
        ? storeRow
        : null;
      return ok({
        user: {
          nick_name: target.nick_name || '',
          phone_masked: maskPhone(target.phone),
          role: target.role || C.ROLE.USER,
          is_active: target.is_active !== false,
          store_name: (store && store.name) || '',
          created_at: target.created_at,
          total_debt: debt.byUser[target._openid] || 0,
          debt_settled_total: Number(target.debt_settled_total) || 0,
          debt_unlock_until: Number(target.debt_unlock_until) || 0,
          isSelf: String(target._openid || '') === String(OPENID),
        },
        recent: (recordRes.data || []).map((r) => ({
          id: r._id,
          amount: Number(r.amount) || 0,
          paid_amount: Number(r.paid_amount) || 0,
          debt_amount: Number(r.debt_amount) || 0,
          confirmed: r.confirmed !== false,
          recorded_at: r.recorded_at,
          category_text: r.category_text || '',
        })),
      });
    }

    // ---------- 确认入账（第 6 轮）：需求方"所有的订单在管理处确认才能入真正的账" ----------
    // 只允许 admin（要不要放开 finance 由需求方定，本处刻意不放开 —— 一行可改）。
    if (action === 'confirmRecord') {
      const recordId = event.recordId ? String(event.recordId) : '';
      const requestId = event.requestId ? String(event.requestId) : '';
      if (!recordId && !requestId) {
        return fail(C.CODE.INVALID_PARAM, '缺少记录标识');
      }

      let record = null;
      if (recordId) {
        // recordId 优先（第 24 轮 B24-2.2）
        const found = await db.collection(C.COLLECTION_OIL_RECORDS).doc(recordId).get().catch(() => null);
        record = found && found.data;
      } else {
        // 只有 requestId：在同租户未删、且还没确认的记录里找（找不到 = NOT_FOUND）
        const res = await db
          .collection(C.COLLECTION_OIL_RECORDS)
          .where(Object.assign({ request_id: requestId, confirmed: false, deleted: db.command.neq(true) }, ownTenant(scope)))
          .orderBy('recorded_at', 'desc')
          .limit(1)
          .get();
        record = (res.data && res.data[0]) || null;
      }
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      // 第 24 轮 hotfix：软删的记录同样按"不存在"处理（不能再被确认）
      if (!record || record.deleted === true || !writableInTenant(record, scope)) {
        return fail(C.CODE.NOT_FOUND, '记录不存在');
      }

      if (record.couponType || Number(record.couponAmountCents) > 0) return fail('CORRECTION_REQUIRED', '用券记录须使用统一核对入口');
      if (record.confirmed !== false) return ok({ confirmed: true, requestUpdated: false });
      let requestUpdated = false;
      await db.runTransaction(async function (transaction) {
        const latest = await transaction.collection(C.COLLECTION_OIL_RECORDS).doc(record._id).get();
        const latestRecord = latest && latest.data;
        if (!latestRecord || latestRecord.tenant_id !== scope.tenantId || latestRecord.confirmed !== false) {
          throw db.ledger21.error('VERSION_CONFLICT');
        }
        const nowMs = Date.now();
        const now = db.serverDate();

        await transaction.collection(C.COLLECTION_OIL_RECORDS).doc(record._id).update({
          data: {
            confirmed: true,
            confirmed_at: now,
            confirmed_by_name: caller.nick_name || '',
          },
        });

        // 单据上镜像一份：订单列表要能把"已完成"显示成 待确认 → 已确认
        if (latestRecord.request_id) {
          const requestId = String(latestRecord.request_id);
          const reqRes = await transaction.collection(C.COLLECTION_REQUESTS)
            .doc(requestId).get().catch(function () { return null; });
          if (reqRes && reqRes.data) {
            // 第 22 轮：镜像的单也必须同租户（跨租户就不动它，避免写进别人的单）
            if (writableInTenant(reqRes.data, scope)) {
              await transaction.collection(C.COLLECTION_REQUESTS).doc(requestId).update({
                data: { confirmed: true, updated_at: now },
              });
              requestUpdated = true;
            }
          }
        }
        if (Number(latestRecord.debt_amount) > 0) {
          await debtState.touchDebtState(
            transaction, scope.tenantId, latestRecord.user_openid, nowMs, 'userList.confirmRecord'
          );
        }
      });

      // 高危操作留痕：只记"确认了哪条、有没有带上订单"，不记 openid（AGENTS.md 硬规则 6）
      console.log('[userList] confirmRecord', { recordId: record._id, requestUpdated: requestUpdated });

      return ok({ confirmed: true, requestUpdated: requestUpdated });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    if (err && err.ledger21) return fail(err.code, err.code);
    console.error('[userList] 执行失败', err);
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

// 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
exports._test = {
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
  // B03：REFERRAL_TOKEN_SECRET 注入（生产从环境变量读；测试专用，不暴露、不落库）。
  setReferralSecret: function (value) {
    v2Secret = value === undefined || value === null ? '' : String(value);
  },
  // B03：拼音 romanizer 注入（离线不装 pinyin-pro；生产用真库默认实现）。
  setRomanizer: function (fn) {
    v2Romanizer = typeof fn === 'function' ? fn : null;
  },
  // B07：confirmRecordV2 各持久化阶段失败注入（生产不调用；null 清除）。
  setConfirmV2Failpoint: function (stage) {
    confirmV2Failpoint = stage === undefined || stage === null || stage === '' ? null : String(stage);
  },
  v2Constants: {
    actions: V2.ACTIONS.slice(),
    maxScanRows: V2.MAX_SCAN_ROWS,
    selectionTtlMs: selectionLib.SELECTION_TTL_MS,
    jobTtlMs: assignmentLib.JOB_TTL_MS,
  },
};

// B02: request-local ledger fence; other B01 actions keep their original handlers.
const originalMain21 = exports.main;
exports.main = async function (event = {}) {
  const gate = migrationGate.guard('userList', event);
  if (gate) return gate;
  try { return await db.withRequest(event, () => originalMain21(event)); }
  catch (error) {
    const code = error && error.ledger21 ? error.code : 'RETRYABLE';
    return event.schemaVersion === 2 ? { code, message: code, retryable: code === 'RETRYABLE' } : { ok: false, code, message: code };
  }
};
