/**
 * Feature cases: does the product actually DO what it promises?
 *
 * docs/50-test-cases.md covers privilege escalation and boundaries. Those all
 * pass, but they say nothing about the business logic the company cares about:
 * the refill reminder threshold, the admin summary numbers, the schedule filter.
 * This suite covers that gap.
 *
 * NOTE ON DUPLICATION: the ~30 line require-hook below is intentionally a copy of
 * the one in run-cases.js. Two entry points is fine; if a third suite appears,
 * extract tools/local-test/harness.js.
 *
 * USAGE: node tools/local-test/run-features.js
 */

'use strict';

const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..');
const MOCK = path.join(__dirname, 'mock-cloud.js');

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;

function load(name) {
  return require(path.join(ROOT, 'cloudfunctions', name, 'index.js'));
}

const login = load('login');
const oilRecord = load('oilRecord');
const shiftList = load('shiftList');
const userList = load('userList');
const tenantMigrate = load('tenantMigrate');

const ADMIN = 'openid_admin';
const USER1 = 'openid_user1';
const USER2 = 'openid_user2';
const STAFF1 = 'openid_staff1';
const STAFF2 = 'openid_staff2';

function user(openid, role, extra) {
  return Object.assign(
    { _id: 'doc_' + openid, _openid: openid, nick_name: openid, role: role, is_active: true },
    extra || {}
  );
}

const BASE = {
  users: [user(ADMIN, 'admin'), user(USER1, 'user'), user(USER2, 'user'), user(STAFF1, 'staff')],
  oil_records: [],
  shifts: [],
};

function codeOf(res) {
  return res && res.ok === false ? res.code : 'OK';
}

/** 第 22 轮：本地用例跑在"tenant_id 回填已完成"的世界里（种子数据补 tenant_id = 磊城，同时回归迁移函数） */
async function resetWithMigrate(seed) {
  mock.reset(seed || {});
  mock.setOpenid(''); // 控制台通道（无 OPENID）→ 迁移不受角色限制
  await tenantMigrate.main({});
}

function withUsers(list) {
  return Object.assign({}, BASE, { users: list });
}
function withShifts(list) {
  return Object.assign({}, BASE, { shifts: list });
}
function withRecords(list, users) {
  return Object.assign({}, BASE, users ? { users: users } : {}, { oil_records: list });
}

const cases = [];
function must(id, desc, spec) {
  cases.push(Object.assign({ id: id, desc: desc, kind: 'must' }, spec));
}

// ---------- login / register ----------
must('F-01', 'login: unknown openid is not registered', {
  actor: 'openid_new',
  seed: BASE,
  fn: () => login.main({ action: 'login' }),
  check: (res) => ({
    pass: res.ok === true && res.data.isRegistered === false && res.data.role === '',
    note: 'isRegistered=' + (res.data && res.data.isRegistered) + ' role=' + JSON.stringify(res.data && res.data.role),
  }),
});

must('F-02', 'login: registered user gets role from db', {
  actor: USER1,
  seed: BASE,
  fn: () => login.main({ action: 'login' }),
  check: (res) => ({
    pass: res.data.isRegistered === true && res.data.role === 'user',
    note: 'role=' + res.data.role,
  }),
});

must('F-03', 'login: db-backed admin keeps admin role', {
  actor: ADMIN,
  seed: BASE,
  fn: () => login.main({ action: 'login' }),
  check: (res) => ({ pass: res.data.role === 'admin', note: 'role=' + res.data.role }),
});

must('F-04', 'login: unsupported action is rejected', {
  actor: USER1,
  seed: BASE,
  fn: () => login.main({ action: 'nope' }),
  check: (res) => ({ pass: codeOf(res) === 'INVALID_PARAM', note: codeOf(res) }),
});

must('F-05', 'AE-B02: legacy register refuses a new openid with zero auth writes', {
  actor: 'openid_fresh',
  seed: BASE,
  fn: async () => {
    const collections = ['users', 'accounts', 'account_credentials', 'account_sessions'];
    const snapshotted = () => JSON.stringify(collections.map((name) => mock.snapshot(name)));
    const before = snapshotted();
    const res = await login.main({ action: 'register', profile: { nick_name: '  laowang  ', phone: '13800138000', oil_capacity: -5 } });
    return {
      code: codeOf(res),
      unchanged: before === snapshotted(),
      freshRows: mock.snapshot('users').filter((u) => u._openid === 'openid_fresh').length,
      accountRows: mock.snapshot('accounts').length,
      credentialRows: mock.snapshot('account_credentials').length,
      sessionRows: mock.snapshot('account_sessions').length,
    };
  },
  check: (res) => {
    return {
      pass: res.code === 'UPGRADE_REQUIRED' && res.unchanged === true && res.freshRows === 0 &&
        res.accountRows === 0 && res.credentialRows === 0 && res.sessionRows === 0,
      note: 'code=' + res.code + ' unchanged=' + res.unchanged + ' user/account/credential/session=' +
        [res.freshRows, res.accountRows, res.credentialRows, res.sessionRows].join('/'),
    };
  },
});

// ---------- refill reminder ----------
must('F-06', 'oilRecord/list: brand new user waits for five completed orders', {
  actor: USER1,
  seed: BASE,
  fn: () => oilRecord.main({ action: 'list' }),
  check: (res) => ({
    pass: res.data.shouldRemind === false && res.data.remainPercent === null &&
      res.data.oilEstimate && res.data.oilEstimate.eligible === false,
    note: 'shouldRemind=' + res.data.shouldRemind + ' pct=' + res.data.remainPercent +
      ' reason=' + (res.data.oilEstimate && res.data.oilEstimate.reason),
  }),
});

must('F-07', 'oilRecord/list: five-order estimate 15% DOES remind (threshold 20%)', {
  actor: USER1,
  seed: withRecords(
    [
      { _id: 'r1', request_id: 'order-1', user_openid: USER1, amount: 80, recorded_at: new Date(Date.now() - 5.133333 * 86400000).toISOString() },
      { _id: 'r2', request_id: 'order-2', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 4.133333 * 86400000).toISOString() },
      { _id: 'r3', request_id: 'order-3', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 3.133333 * 86400000).toISOString() },
      { _id: 'r4', request_id: 'order-4', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 2.133333 * 86400000).toISOString() },
      { _id: 'r5', request_id: 'order-5', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 1.133333 * 86400000).toISOString() },
    ],
    [user(ADMIN, 'admin'), user(USER1, 'user'), user(USER2, 'user'), user(STAFF1, 'staff')]
  ),
  fn: () => oilRecord.main({ action: 'list' }),
  check: (res) => ({
    pass: res.data.remainPercent === 15 && res.data.shouldRemind === true,
    note: 'pct=' + res.data.remainPercent + ' remind=' + res.data.shouldRemind,
  }),
});

must('F-08', 'oilRecord/list: five-order estimate 50% does NOT remind', {
  actor: USER1,
  seed: withRecords(
    [
      { _id: 'r1', request_id: 'order-1', user_openid: USER1, amount: 80, recorded_at: new Date(Date.now() - 4.666667 * 86400000).toISOString() },
      { _id: 'r2', request_id: 'order-2', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 3.666667 * 86400000).toISOString() },
      { _id: 'r3', request_id: 'order-3', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 2.666667 * 86400000).toISOString() },
      { _id: 'r4', request_id: 'order-4', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 1.666667 * 86400000).toISOString() },
      { _id: 'r5', request_id: 'order-5', user_openid: USER1, amount: 60, recorded_at: new Date(Date.now() - 0.666667 * 86400000).toISOString() },
    ],
    [user(ADMIN, 'admin'), user(USER1, 'user'), user(USER2, 'user'), user(STAFF1, 'staff')]
  ),
  fn: () => oilRecord.main({ action: 'list' }),
  check: (res) => ({
    pass: res.data.remainPercent === 50 && res.data.shouldRemind === false,
    note: 'pct=' + res.data.remainPercent + ' remind=' + res.data.shouldRemind,
  }),
});

must('F-09', 'oilRecord/list: own records only, newest first', {
  actor: USER1,
  seed: withRecords([
    { _id: 'a', user_openid: USER1, amount: 1, remain: 10, recorded_at: '2026-09-01' },
    { _id: 'b', user_openid: USER1, amount: 1, remain: 20, recorded_at: '2026-09-20' },
    { _id: 'c', user_openid: USER2, amount: 9, remain: 90, recorded_at: '2026-09-25' },
  ]),
  fn: () => oilRecord.main({ action: 'list' }),
  check: (res) => {
    const list = res.data.list || [];
    return { pass: list.length === 2 && list[0]._id === 'b', note: 'n=' + list.length + ' first=' + (list[0] && list[0]._id) };
  },
});

// ---------- admin detail ----------
must('F-10', 'userList/list: masks phone and never returns an owner openid', {
  actor: ADMIN,
  seed: withUsers(BASE.users.concat([user('openid_c1', 'user', { nick_name: 'shopA', phone: '13800138000' })])),
  fn: () => userList.main({ action: 'list' }),
  check: (res) => {
    const list = res.data.list || [];
    const row = list.find((u) => u.nick_name === 'shopA');
    const noOwnerField = list.every((u) => u._openid === undefined);
    return {
      pass: !!row && row.phone_masked === '138****8000' && noOwnerField && res.data.total === 5,
      note: 'masked=' + (row && row.phone_masked) + ' total=' + res.data.total + ' noOwnerField=' + noOwnerField,
    };
  },
});

must('F-11', 'userList/list: keyword search by name', {
  actor: ADMIN,
  seed: withUsers(BASE.users.concat([user('openid_c1', 'user', { nick_name: 'shopA' })])),
  fn: () => userList.main({ action: 'list', keyword: 'shopA' }),
  check: (res) => ({
    pass: res.data.total === 1 && (res.data.list[0] || {}).nick_name === 'shopA',
    note: 'total=' + res.data.total,
  }),
});

must('F-20', 'userList/list: keyword searches the phone number too (第 6 轮"搜索用户"）', {
  actor: ADMIN,
  seed: withUsers(
    BASE.users.concat([
      user('openid_c1', 'user', { nick_name: 'shopA', phone: '13800138000' }),
      user('openid_c2', 'user', { nick_name: 'shopB', phone: '13900139000' }),
    ])
  ),
  fn: () => userList.main({ action: 'list', keyword: '1380013' }),
  check: (res) => ({
    pass:
      res.data.total === 1 &&
      (res.data.list[0] || {}).nick_name === 'shopA' &&
      // 手机号仍然只以掩码形式下发
      (res.data.list[0] || {}).phone_masked === '138****8000',
    note: 'total=' + res.data.total + ', row=' + JSON.stringify(res.data.list[0] || {}),
  }),
});

must('F-12', 'userList/list: pagination honours pageSize', {
  actor: ADMIN,
  seed: BASE,
  fn: () => userList.main({ action: 'list', pageSize: 2, page: 1 }),
  check: (res) => ({
    pass: (res.data.list || []).length === 2 && res.data.total === 4 && res.data.pageSize === 2,
    note: 'rows=' + (res.data.list || []).length + ' total=' + res.data.total + ' pageSize=' + res.data.pageSize,
  }),
});

must('F-13', 'userList/summary: counts add up', {
  actor: ADMIN,
  seed: Object.assign({}, BASE, {
    users: BASE.users.concat([user('openid_c1', 'user'), user('openid_off', 'user', { is_active: false })]),
    oil_records: [{ _id: 'o1', user_openid: USER1, amount: 1 }],
  }),
  fn: () => userList.main({ action: 'summary' }),
  check: (res) => {
    const d = res.data;
    const ok = d.totalUsers === 6 && d.activeUsers === 5 && d.staffCount === 1 && d.customerCount === 4 && d.totalOilRecords === 1;
    return { pass: ok, note: JSON.stringify(d) };
  },
});

must('F-14', 'userList/setActive: admin disables a normal user', {
  actor: ADMIN,
  seed: BASE,
  fn: () => userList.main({ action: 'setActive', userId: 'doc_' + USER2, isActive: false }),
  check: (res, snap) => {
    const row = snap('users').find((u) => u._openid === USER2);
    return { pass: res.ok === true && row.is_active === false, note: 'is_active=' + row.is_active };
  },
});

must('F-15', 'userList/setActive: admin cannot disable self', {
  actor: ADMIN,
  seed: BASE,
  fn: () => userList.main({ action: 'setActive', userId: 'doc_' + ADMIN, isActive: false }),
  check: (res) => ({ pass: codeOf(res) === 'INVALID_PARAM', note: codeOf(res) }),
});

must('F-16', 'userList/setActive: unknown target returns NOT_FOUND', {
  actor: ADMIN,
  seed: BASE,
  fn: () => userList.main({ action: 'setActive', userId: 'no_such_doc', isActive: false }),
  check: (res) => ({ pass: codeOf(res) === 'NOT_FOUND', note: codeOf(res) }),
});

must('F-17', 'userList: no openid at all is UNAUTHORIZED', {
  actor: '',
  seed: BASE,
  fn: () => userList.main({ action: 'list' }),
  check: (res) => ({ pass: codeOf(res) === 'UNAUTHORIZED', note: codeOf(res) }),
});

// ---------- retired schedule ----------
must('F-18', 'shiftList/mine is retired and preserves rows', {
  actor: STAFF1,
  seed: withShifts([
    { _id: 's2', staff_openid: STAFF1, work_date: '2026-10-02', start_time: '09:00', end_time: '12:00' },
    { _id: 's1', staff_openid: STAFF1, work_date: '2026-10-01', start_time: '09:00', end_time: '12:00' },
    { _id: 's3', staff_openid: STAFF2, work_date: '2026-10-01', start_time: '09:00', end_time: '12:00' },
  ]),
  fn: () => shiftList.main({ action: 'mine' }),
  check: (res, snap) => {
    return { pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 3, note: codeOf(res) + ', rows=' + snap('shifts').length };
  },
});

must('F-19', 'shiftList/all is retired for administrators too', {
  actor: ADMIN,
  seed: withShifts([
    { _id: 's1', staff_openid: STAFF1, work_date: '2026-10-01', start_time: '09:00', end_time: '12:00' },
    { _id: 's2', staff_openid: STAFF2, work_date: '2026-10-02', start_time: '09:00', end_time: '12:00' },
  ]),
  fn: () => shiftList.main({ action: 'all', workDate: '2026-10-01' }),
  check: (res, snap) => ({ pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 2, note: codeOf(res) + ', rows=' + snap('shifts').length }),
});

// ---------- 第 22 轮：门店码 / 归属（B22-2 / B22-4）----------
const T_A = 'leicheng';
const T_B = 'yincheng';

function storeSeed() {
  return {
    users: BASE.users,
    stores: [
      { _id: 'store-a', tenant_id: T_A, name: 'A一号店', code: 'a1', active: true, deleted: false },
      { _id: 'store-a2', tenant_id: T_A, name: 'A二号店', code: 'a2', active: true, deleted: false },
      { _id: 'store-off', tenant_id: T_A, name: 'A停用店', code: 'a9', active: false, deleted: false },
      { _id: 'store-b', tenant_id: T_B, name: 'B一号店', code: 'b1', active: true, deleted: false },
    ],
  };
}

must('F-21', 'AE-B02：旧 register 的邀请/默认归属建号关闭，四分支均升级且零 legacy 写', {
  actor: 'openid_new',
  seed: storeSeed(),
  fn: async () => {
    const collections = ['users', 'accounts', 'account_credentials', 'account_sessions', 'stores'];
    const attempt = async (openid, nickName, invite) => {
      mock.reset(storeSeed());
      mock.setOpenid(openid);
      const before = JSON.stringify(collections.map((name) => mock.snapshot(name)));
      const event = { action: 'register', profile: { nick_name: nickName } };
      if (invite) event.invite = invite;
      const res = await login.main(event);
      const after = JSON.stringify(collections.map((name) => mock.snapshot(name)));
      return {
        code: codeOf(res),
        unchanged: before === after,
        userRows: mock.snapshot('users').filter((u) => u._openid === openid).length,
        accounts: mock.snapshot('accounts').length,
        credentials: mock.snapshot('account_credentials').length,
        sessions: mock.snapshot('account_sessions').length,
      };
    };
    const okRes = await attempt('openid_new', '新店一号', { t: T_A, s: 'a1' });
    const badStore = await attempt('openid_new2', '新店二号', { t: T_A, s: 'zz' });
    const badTenant = await attempt('openid_new3', '新店三号', { t: 'nope', s: 'x1' });
    const noCode = await attempt('openid_new4', '新店四号');
    return {
      ok: okRes,
      badStore: badStore,
      badTenant: badTenant,
      noCode: noCode,
    };
  },
  check: (res) => ({
    pass: [res.ok, res.badStore, res.badTenant, res.noCode].every((row) =>
      row.code === 'UPGRADE_REQUIRED' && row.unchanged === true && row.userRows === 0 &&
      row.accounts === 0 && row.credentials === 0 && row.sessions === 0),
    note: '合法码/坏店/坏租户/无码=' + [res.ok, res.badStore, res.badTenant, res.noCode]
      .map((row) => row.code + '/' + row.unchanged + '/user' + row.userRows).join('|'),
  }),
});

must('F-22', '第22轮：码校验与选店 —— resolveInvite 只回本码；listStores 只列同租户；pickStore 跨租户 NOT_FOUND', {
  actor: USER1,
  seed: storeSeed(),
  fn: async () => {
    const good = await login.main({ action: 'resolveInvite', t: T_A, s: 'a1' });
    const off = await login.main({ action: 'resolveInvite', t: T_A, s: 'a9' });
    const ghost = await login.main({ action: 'resolveInvite', t: 'nope', s: '' });
    const stores = await login.main({ action: 'listStores' });
    const cross = await login.main({ action: 'pickStore', storeId: 'store-b' });
    const pick = await login.main({ action: 'pickStore', storeId: 'store-a' });
    const row = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    return {
      good: [good.data.valid, good.data.attribution.storeName].join('|'),
      off: [off.data.valid, off.data.attribution.tenantId].join('|'),
      ghost: ghost.data.valid,
      storeNames: (stores.data.list || []).map((s) => s.name).sort().join(','),
      cross: codeOf(cross),
      pick: [codeOf(pick), row.store_id, (row.store_change_logs || []).length].join('|'),
    };
  },
  check: (res) => ({
    pass:
      res.good === 'true|A一号店' && res.off === 'false|' + T_A && res.ghost === false &&
      res.storeNames === 'A一号店,A二号店' &&
      res.cross === 'NOT_FOUND' && res.pick === 'OK|store-a|1',
      note: '合法码=' + res.good + ' 停用码=' + res.off + ' 未知租户=' + res.ghost +
      ' 同租户门店=' + res.storeNames + ' 跨租户选店=' + res.cross + ' 选店=' + res.pick,
  }),
});

must('F-23', '第22轮：管理端改门店归属 —— 只改 users.store_id + 留痕；历史数据逐字段不变；财务不可改', {
  actor: ADMIN,
  seed: (function () {
    const seed = storeSeed();
    seed.users = seed.users.map((u) => (u._openid === USER1 ? Object.assign({}, u, { tenant_id: T_A, store_id: 'store-a' }) : u));
    seed.requests = [{ _id: 'h-req', _openid: USER1, user_openid: USER1, contact_name: '老店名', amount: 8, status: 'done', paid_amount: 80, debt_amount: 20, store_id: 'doc_old_store', store_name_snapshot: '老门店快照', tenant_id: T_A }];
    seed.oil_records = [{ _id: 'h-rec', user_openid: USER1, amount: 8, paid_amount: 80, debt_amount: 20, confirmed: true, tenant_id: T_A }];
    seed.ledger_entries = [{ _id: 'h-led', direction: 'income', category_key: 'fuel', category_text: '加油', amount: 80, store_id: 'doc_old_store', store_name_snapshot: '老门店快照', source_type: 'manual', confirmed: true, deleted: false, tenant_id: T_A }];
    return seed;
  })(),
  fn: async () => {
    const historyBefore = JSON.stringify([mock.snapshot('requests'), mock.snapshot('oil_records'), mock.snapshot('ledger_entries')]);
    const move = await userList.main({ action: 'setStore', userId: 'doc_' + USER1, storeId: 'store-a2' });
    const historyAfter = JSON.stringify([mock.snapshot('requests'), mock.snapshot('oil_records'), mock.snapshot('ledger_entries')]);
    const row = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    const cross = await userList.main({ action: 'setStore', userId: 'doc_' + USER1, storeId: 'store-b' });
    return {
      moved: [codeOf(move), row.store_id, (row.store_change_logs || []).length, move.data.storeName].join('|'),
      historySame: historyBefore === historyAfter,
      cross: codeOf(cross),
    };
  },
  check: (res) => ({
    pass:
      res.moved === 'OK|store-a2|1|A二号店' && res.historySame === true && res.cross === 'NOT_FOUND',
    note: '改店=' + res.moved + ' 历史逐字段未变=' + res.historySame + ' 跨租户门店=' + res.cross,
  }),
});

must('F-24', '第22轮：财务改归属被拒（finance 可看不可改）；staff/普通用户连列表都进不去', {
  actor: 'openid_finance_x',
  seed: (function () {
    const seed = storeSeed();
    seed.users = seed.users.concat([{ _id: 'doc_openid_finance_x', _openid: 'openid_finance_x', nick_name: '财务', role: 'finance', is_active: true, tenant_id: T_A }]);
    return seed;
  })(),
  fn: async () => {
    const list = await userList.main({ action: 'list' });
    const move = await userList.main({ action: 'setStore', userId: 'doc_' + USER1, storeId: 'store-a2' });
    mock.setOpenid(STAFF1);
    const staffList = await userList.main({ action: 'list' });
    return { list: codeOf(list), move: codeOf(move), staffList: codeOf(staffList) };
  },
  check: (res) => ({
    pass: res.list === 'FORBIDDEN' && res.move === 'FORBIDDEN' && res.staffList === 'FORBIDDEN',
    note: '财务 list=' + res.list + ' 财务改店=' + res.move + ' staff list=' + res.staffList,
  }),
});

must('F-25', '第23轮 b2：listStores 查询失败 → 明确 STORES_UNAVAILABLE（≠ 空列表、≠ 笼统 INTERNAL）；正常 / 空集合 / 未注册不回归', {
  actor: USER1,
  seed: storeSeed(),
  fn: async () => {
    // ① 正常：有门店 → 只回本租户启用门店
    const normal = await login.main({ action: 'listStores' });

    // ② 空集合：正常回空列表（这是"没有门店"，不是失败）
    mock.reset({ users: BASE.users, stores: [] });
    mock.setOpenid(USER1);
    const empty = await login.main({ action: 'listStores' });

    // ③ 查询抛错（集合缺失 / 不可读）：必须明确失败，不能伪装成空列表或笼统 INTERNAL
    mock.reset(storeSeed());
    mock.setOpenid(USER1);
    mock.breakCollection('stores');
    // 负向分支会故意触发云函数的 console.error；这里把它收进 logs 断言，别让 stderr 直冲 selfcheck
    // （Windows PowerShell 5.1 的 $ErrorActionPreference='Stop' 会把 node 的 stderr 当终止错误）
    const logs = [];
    const realError = console.error;
    console.error = function () { logs.push(Array.prototype.join.call(arguments, ' ')); };
    let broken;
    try {
      broken = await login.main({ action: 'listStores' });
    } finally {
      console.error = realError;
    }

    // ④ 未注册者：本来就不该碰门店表，即使表坏了也照旧 ok({list:[]})
    mock.reset(storeSeed());
    mock.setOpenid('openid_ghost');
    mock.breakCollection('stores');
    const ghost = await login.main({ action: 'listStores' });

    return {
      normal: (normal.data.list || []).map((s) => s.name).sort().join(','),
      normalCode: normal.ok ? 'OK' : normal.code,
      empty: [empty.ok, (empty.data && empty.data.list || []).length].join('|'),
      broken: [broken.ok, broken.code, broken.message].join('|'),
      brokenIsInternal: broken.code === 'INTERNAL',
      brokenHasNoList: !(broken.data && broken.data.list),
      logged: logs.join(' ').indexOf('listStores') !== -1 && logs.join(' ').indexOf('Db or Table not exist') !== -1,
      ghost: [ghost.ok, (ghost.data && ghost.data.list || []).length].join('|'),
    };
  },
  check: (res) => ({
    pass:
      res.normal === 'A一号店,A二号店' && res.normalCode === 'OK' &&
      res.empty === 'true|0' &&
      res.broken === 'false|STORES_UNAVAILABLE|门店列表暂时读不到，请稍后重试' &&
      res.brokenIsInternal === false && res.brokenHasNoList === true && res.logged === true &&
      res.ghost === 'true|0',
    note: '正常=' + res.normal + ' 空集合=' + res.empty + ' 查询失败=' + res.broken +
      '（是 INTERNAL=' + res.brokenIsInternal + ' 无 list=' + res.brokenHasNoList +
      ' 有服务端日志=' + res.logged + '）未注册+表坏=' + res.ghost,
  }),
});

// ---------- runner ----------
async function main() {
  let pass = 0;
  let fail = 0;

  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');

  for (const c of cases) {
    await resetWithMigrate(c.seed || {});
    mock.setOpenid(c.actor || '');
    let actual;
    try {
      actual = await c.fn();
    } catch (err) {
      actual = { __threw: String((err && err.message) || err) };
    }
    let verdict;
    try {
      verdict = c.check(actual, mock.snapshot);
    } catch (err) {
      verdict = { pass: false, note: 'checker threw: ' + ((err && err.message) || err) };
    }
    if (verdict.pass) { pass += 1; } else { fail += 1; }
    console.log([c.id.padEnd(5), (verdict.pass ? 'PASS' : 'FAIL').padEnd(6), c.desc + ' -> ' + verdict.note].join('  '));
  }

  console.log('');
  console.log('========================================');
  console.log('FEATURE PASS=' + pass + '  FAIL=' + fail + '  (total ' + cases.length + ')');
  console.log('LIMIT: mock environment. Proves JS logic, not real DB rules or UI.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
