/**
 * 第 13 轮账面回归：统一账目、编辑确认、欠款回收事务与订单账白名单。
 *
 * USAGE: node tools/local-test/run-ledger.js
 * LIMIT: 内存替身只证明 JS 业务逻辑；真数据库权限、索引、部署与真机另验。
 *
 * JADE-02-B02（X 热修 2026-10-06）：B02 起 finance 不再收到分析字段——
 * L-04/L-05/L-20/L-29/L-30/L-41/L-42 七条改为以 **admin** 身份执行（admin 过渡期保留
 * rankBy/ranking/months/categoryBreakdown），断言语义与 ID/总数不变；finance 负例由
 * tools/local-test/run-jade-finance.js FJ-01..04 承接。任务书 §4 白名单漏列本文件的
 * 责任记 X（冲突单 JADE-02-B02-CONFLICT-01，X 裁定按 B 建议口径执行）。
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

const cloudMock = require(MOCK);
const mock = cloudMock.__mock;
const ledgerList = require(path.join(ROOT, 'cloudfunctions', 'ledgerList', 'index.js'));
const oilRecord = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const ledgerUtils = require(path.join(ROOT, 'utils', 'ledger.js'));
const CONFIG = require(path.join(ROOT, 'utils', 'config.js'));
const tenantMigrate = require(path.join(ROOT, 'cloudfunctions', 'tenantMigrate', 'index.js'));

const CUSTOMER = 'openid_customer';
const STAFF = 'openid_staff';
const FINANCE = 'openid_finance';
const ADMIN = 'openid_admin';

function user(openid, role, extra) {
  return Object.assign({
    _id: 'doc_' + openid,
    _openid: openid,
    nick_name: role + '-name',
    shop_address: role === 'user' ? '测试路 8 号' : '',
    role: role,
    is_active: true,
    debt_settled_total: 0,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  }, extra || {});
}

function at(day, hour) {
  return new Date('2026-09-' + String(day).padStart(2, '0') + 'T' + String(hour || 4).padStart(2, '0') + ':00:00.000Z');
}

function baseSeed() {
  return {
    users: [
      user(CUSTOMER, 'user'),
      user(STAFF, 'staff'),
      user(FINANCE, 'finance'),
      user(ADMIN, 'admin'),
    ],
    requests: [],
    oil_records: [
      { _id: 'o-paid', user_openid: CUSTOMER, amount: 20, paid_amount: 200, debt_amount: 0, confirmed: true, recorded_at: at(5, 4), remark: '' },
      { _id: 'o-partial', user_openid: CUSTOMER, amount: 10, paid_amount: 100, debt_amount: 50, confirmed: true, recorded_at: at(6, 5), category_key: 'fuel', category_text: '加油', remark: '' },
      { _id: 'o-debt', user_openid: CUSTOMER, amount: 8, paid_amount: 0, debt_amount: 80, confirmed: true, recorded_at: at(7, 6), remark: '' },
      { _id: 'o-pending', user_openid: CUSTOMER, amount: 6, paid_amount: 60, debt_amount: 20, confirmed: false, recorded_at: at(8, 7), remark: '' },
      { _id: 'o-old', user_openid: CUSTOMER, amount: 4, paid_amount: 40, debt_amount: 0, recorded_at: at(9, 8), remark: '' },
    ],
    ledger_entries: [
      {
        _id: 'm-income', direction: 'income', category_key: 'stove', category_text: '灶具', amount: 150,
        occurred_at: at(10, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
      },
      {
        _id: 'm-expense', direction: 'expense', category_key: 'reimbursement', category_text: '报销', amount: 70,
        occurred_at: at(11, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
      },
      {
        _id: 'm-pending', direction: 'income', category_key: 'other', category_text: '配件', amount: 90,
        occurred_at: at(12, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: false, deleted: false, change_logs: [],
      },
      {
        _id: 'm-settlement', direction: 'income', category_key: 'debt_settlement', category_text: '欠款回收', amount: 80,
        occurred_at: at(13, 4), store_id: 'doc_' + CUSTOMER, store_name_snapshot: '测试路 8 号', remark: '欠款结清',
        source_type: 'debt_settlement', confirmed: true, deleted: false, change_logs: [],
      },
      {
        _id: 'm-deleted', direction: 'income', category_key: 'other', category_text: '不应统计', amount: 999,
        occurred_at: at(14, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: true, change_logs: [],
      },
    ],
  };
}

const results = [];

/** 第 22 轮：本地用例跑在"tenant_id 回填已完成"的世界里（种子数据补 tenant_id = 磊城，同时回归迁移函数） */
async function resetWithMigrate(seed) {
  mock.reset(seed || {});
  mock.setOpenid(''); // 控制台通道（无 OPENID）→ 迁移不受角色限制
  await tenantMigrate.main({});
}

async function run(id, desc, options, fn, check) {
  await resetWithMigrate((options && options.seed) || baseSeed());
  mock.setOpenid(options && options.actor !== undefined ? options.actor : FINANCE);
  let actual;
  try {
    actual = await fn();
  } catch (err) {
    actual = { __threw: String((err && err.message) || err) };
  }
  let verdict;
  try {
    verdict = check(actual, mock.snapshot);
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!verdict.pass, note: verdict.note || '' });
}

async function main() {
  await run('L-01', '普通用户不能读取账面', { actor: CUSTOMER },
    () => ledgerList.main({ action: 'overview', month: '2026-09' }),
    (res) => ({ pass: res.ok === false && res.code === 'FORBIDDEN', note: 'code=' + res.code }));

  await run('L-02', '停用财务不能读取账面', {
    actor: FINANCE,
    seed: Object.assign(baseSeed(), {
      users: baseSeed().users.map((row) => row._openid === FINANCE ? Object.assign({}, row, { is_active: false }) : row),
    }),
  }, () => ledgerList.main({ action: 'list', month: '2026-09' }),
  (res) => ({ pass: res.ok === false && res.code === 'FORBIDDEN', note: 'code=' + res.code }));

  await run('L-03', '月统计排除待确认、软删除和纯欠款订单', {},
    () => ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'category' }),
    (res) => {
      const data = res.data || {};
      return {
        pass: res.ok === true && data.income === 570 && data.expense === 70 && data.balance === 500 && data.pendingCount === 2,
        note: 'income=' + data.income + ' expense=' + data.expense + ' balance=' + data.balance + ' pending=' + data.pendingCount,
      };
    });

  await run('L-04', '用途收入排行只统计已确认收入', { actor: ADMIN },
    () => ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'category' }),
    (res) => {
      const ranking = (res.data && res.data.ranking) || [];
      return {
        pass: ranking.length === 3 && ranking[0].label === '加油' && ranking[0].amount === 340 &&
          ranking[1].label === '灶具' && ranking[1].amount === 150 && ranking[2].label === '欠款回收' && ranking[2].amount === 80,
        note: JSON.stringify(ranking),
      };
    });

  await run('L-05', '门店排行把未关联手工收入归入未关联门店', { actor: ADMIN },
    () => ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'store' }),
    (res) => {
      const ranking = (res.data && res.data.ranking) || [];
      return {
        pass: ranking.length === 2 && ranking[0].label === '测试路 8 号' && ranking[0].amount === 420 &&
          ranking[1].label === '未关联门店' && ranking[1].amount === 150,
        note: JSON.stringify(ranking),
      };
    });

  await run('L-06', '已确认列表不出现待确认和零现金纯欠款', {},
    () => ledgerList.main({ action: 'list', month: '2026-09', confirmState: 'confirmed' }),
    (res) => {
      const list = (res.data && res.data.list) || [];
      const ids = list.map((row) => row.id);
      return {
        pass: list.length === 6 && !ids.includes('o-debt') && !ids.includes('o-pending') &&
          !ids.includes('m-pending') && !ids.includes('m-deleted'),
        note: ids.join(','),
      };
    });

  await run('L-07', '待确认列表保留订单待确认与手工待确认', {},
    () => ledgerList.main({ action: 'list', month: '2026-09', confirmState: 'pending' }),
    (res) => {
      const ids = ((res.data && res.data.list) || []).map((row) => row.id).sort();
      return { pass: ids.join(',') === 'm-pending,o-pending', note: ids.join(',') };
    });

  await run('L-08', '旧订单缺用途字段时按加油展示', {},
    () => ledgerList.main({ action: 'detail', source: 'oil_record', id: 'o-old' }),
    (res) => ({
      pass: res.ok === true && res.data.entry.category_key === 'fuel' && res.data.entry.category_text === '加油',
      note: res.ok ? res.data.entry.category_key + '/' + res.data.entry.category_text : res.code,
    }));

  await run('L-09', '财务新增手工账保持待确认', {},
    () => ledgerList.main({
      action: 'addManual', direction: 'expense', categoryKey: 'reimbursement', amount: 35,
      occurredAt: at(15, 4).toISOString(), storeId: '', remark: '差旅',
    }),
    (res, snapshot) => {
      const added = snapshot('ledger_entries').filter((row) => row._id === (res.data && res.data.id))[0];
      return { pass: res.ok === true && res.data.confirmed === false && added && added.confirmed === false, note: JSON.stringify(res.data) };
    });

  await run('L-10', '老板新增手工账直接确认', { actor: ADMIN },
    () => ledgerList.main({
      action: 'addManual', direction: 'income', categoryKey: 'stove', amount: 35,
      occurredAt: at(15, 4).toISOString(), storeId: 'doc_' + CUSTOMER, remark: '',
    }),
    (res, snapshot) => {
      const added = snapshot('ledger_entries').filter((row) => row._id === (res.data && res.data.id))[0];
      return { pass: res.ok === true && res.data.confirmed === true && added && added.confirmed === true && added.store_name_snapshot === '测试路 8 号', note: JSON.stringify(res.data) };
    });

  await run('L-11', '其他用途必须填写自定义用途', {},
    () => ledgerList.main({
      action: 'addManual', direction: 'income', categoryKey: 'other', categoryText: '其他', amount: 10,
      occurredAt: at(15, 4).toISOString(), storeId: '', remark: '',
    }),
    (res) => ({ pass: res.ok === false && res.code === 'INVALID_PARAM', note: 'code=' + res.code }));

  await run('L-12', 'V2.1：财务直改已确认手工账被更正前置拒绝（改走草稿→核对→确认），原账不变', {},
    () => ledgerList.main({ action: 'updateManual', id: 'm-income', amount: 155, remark: '已调整' }),
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-income')[0];
      return {
        pass: res.ok === false && res.code === 'CORRECTION_REQUIRED' && row.amount === 150 && row.remark === '' &&
          row.confirmed === true && row.change_logs.length === 0,
        note: 'code=' + res.code + ' amount=' + row.amount + ' confirmed=' + row.confirmed + ' logs=' + row.change_logs.length,
      };
    });

  await run('L-13', 'V2.1：老板直改已确认手工账同样转更正前置（CORRECTION_REQUIRED），原账不变', { actor: ADMIN },
    () => ledgerList.main({ action: 'updateManual', id: 'm-income', amount: 160 }),
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-income')[0];
      return {
        pass: res.ok === false && res.code === 'CORRECTION_REQUIRED' && row.amount === 150 && row.confirmed === true,
        note: 'code=' + res.code + ' amount=' + row.amount + ' confirmed=' + row.confirmed,
      };
    });

  await run('L-14', '只有老板能确认手工账', {},
    async () => {
      const finance = await ledgerList.main({ action: 'confirmManual', id: 'm-pending' });
      mock.setOpenid(ADMIN);
      const admin = await ledgerList.main({ action: 'confirmManual', id: 'm-pending' });
      return { finance: finance, admin: admin };
    },
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-pending')[0];
      return {
        pass: res.finance.ok === false && res.finance.code === 'FORBIDDEN' && res.admin.ok === true && row.confirmed === true,
        note: 'finance=' + res.finance.code + ' admin=' + res.admin.ok,
      };
    });

  await run('L-15', 'V2.1：订单账直改用途/备注同样转更正前置；金额/欠款/确认状态零变化', {},
    () => oilRecord.main({ action: 'updateLedgerMeta', recordId: 'o-partial', categoryKey: 'other', categoryText: '上门服务', remark: '补充说明', paidAmount: 999, debtAmount: 999 }),
    (res, snapshot) => {
      const row = snapshot('oil_records').filter((item) => item._id === 'o-partial')[0];
      return {
        pass: res.ok === false && res.code === 'CORRECTION_REQUIRED' && row.category_text === '加油' && row.remark === '' &&
          row.paid_amount === 100 && row.debt_amount === 50 && row.confirmed === true,
        note: 'code=' + res.code + ' paid=' + row.paid_amount + ' debt=' + row.debt_amount + ' category=' + row.category_text + ' confirmed=' + row.confirmed,
      };
    });

  const debtSeed = () => ({
    users: [user(CUSTOMER, 'user'), user(ADMIN, 'admin')],
    requests: [],
    oil_records: [
      { _id: 'debt-row', user_openid: CUSTOMER, amount: 12, paid_amount: 0, debt_amount: 120, confirmed: true, recorded_at: at(20, 4) },
    ],
    ledger_entries: [],
  });

  await run('L-16', '欠款结清生成一条已确认收入，重复调用不重复生成', { actor: ADMIN, seed: debtSeed() },
    async () => {
      const first = await userList.main({ action: 'settleDebt', userId: 'doc_' + CUSTOMER });
      const second = await userList.main({ action: 'settleDebt', userId: 'doc_' + CUSTOMER });
      return { first: first, second: second };
    },
    (res, snapshot) => {
      const entries = snapshot('ledger_entries');
      const target = snapshot('users').filter((row) => row._id === 'doc_' + CUSTOMER)[0];
      return {
        pass: res.first.ok === true && res.first.data.cleared === 120 && res.first.data.ledgerCreated === true &&
          res.second.ok === true && res.second.data.cleared === 0 && entries.length === 1 && entries[0].amount === 120 &&
          entries[0].confirmed === true && entries[0].source_type === 'debt_settlement' &&
          /^ds_[a-f0-9]{40}$/.test(entries[0].settlement_key) &&
          entries[0].settlement_key === entries[0]._id && entries[0]._id === res.first.data.ledgerId &&
          target.debt_settled_total === 120,
        note: 'first=' + JSON.stringify(res.first.data) + ' second=' + JSON.stringify(res.second.data) +
          ' entries=' + entries.length + ' key=' + (entries[0] && entries[0].settlement_key),
      };
    });

  await run('L-17', '零欠款不生成收入', {
    actor: ADMIN,
    seed: { users: [user(CUSTOMER, 'user'), user(ADMIN, 'admin')], requests: [], oil_records: [], ledger_entries: [] },
  }, () => userList.main({ action: 'settleDebt', userId: 'doc_' + CUSTOMER }),
  (res, snapshot) => ({
    pass: res.ok === true && res.data.cleared === 0 && res.data.ledgerCreated === false && snapshot('ledger_entries').length === 0,
    note: JSON.stringify(res.data),
  }));

  await run('L-18', '欠款收入写失败时结清累计也回滚', { actor: ADMIN, seed: debtSeed() },
    async () => {
      mock.breakCollection('ledger_entries');
      // 这是预期故障注入；吞掉函数内部的 console.error，避免 PowerShell 把 stderr 当成套件崩溃。
      const oldError = console.error;
      console.error = function () {};
      try {
        return await userList.main({ action: 'settleDebt', userId: 'doc_' + CUSTOMER });
      } finally {
        console.error = oldError;
      }
    },
    (res, snapshot) => {
      const target = snapshot('users').filter((row) => row._id === 'doc_' + CUSTOMER)[0];
      return {
        pass: res.ok === false && res.code === 'INTERNAL' && res.message === '服务异常，请稍后重试' &&
          !/openid|stack|database|collection/i.test(res.message) &&
          target.debt_settled_total === 0 && snapshot('ledger_entries').length === 0,
        note: 'code=' + res.code + ' message=' + res.message + ' settled=' + target.debt_settled_total,
      };
    });

  const range = ledgerList._test.monthRange('2026-09');
  results.push({
    id: 'L-19',
    desc: '月份边界按亚洲/上海换算',
    pass: !!range && range.start.toISOString() === '2026-08-31T16:00:00.000Z' && range.end.toISOString() === '2026-09-30T16:00:00.000Z',
    note: range ? range.start.toISOString() + ' -> ' + range.end.toISOString() : 'null',
  });

  const bulkEntries = [];
  for (let index = 0; index < 1005; index += 1) {
    bulkEntries.push({
      _id: 'bulk-' + index,
      direction: 'income',
      category_key: 'other',
      category_text: '批量测试',
      amount: 1,
      occurred_at: at(16, 4),
      store_id: '',
      store_name_snapshot: '未关联门店',
      remark: '',
      source_type: 'manual',
      confirmed: true,
      deleted: false,
      change_logs: [],
    });
  }
  await run('L-20', '单月超过 1000 条账目时分页读全，不静默截断', {
    actor: ADMIN,
    seed: {
      users: [user(FINANCE, 'finance'), user(ADMIN, 'admin')],
      requests: [],
      oil_records: [],
      ledger_entries: bulkEntries,
    },
  }, () => ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'category' }),
  (res) => ({
    pass: res.ok === true && res.data.income === 1005 && res.data.ranking[0].amount === 1005,
    note: res.ok ? 'income=' + res.data.income : 'code=' + res.code,
  }));

  await run('L-21', '手工账只能关联启用中的门店用户', {},
    () => ledgerList.main({
      action: 'addManual', direction: 'income', categoryKey: 'stove', amount: 10,
      occurredAt: at(15, 4).toISOString(), storeId: 'doc_' + STAFF, remark: '',
    }),
    (res) => ({ pass: res.ok === false && res.code === 'NOT_FOUND', note: 'code=' + res.code }));

  const grouped = ledgerUtils.groupByDay([
    { id: 'pending-income', direction: 'income', amount: 90, occurred_at: at(22, 4), confirmed: false },
    { id: 'confirmed-expense', direction: 'expense', amount: 20, occurred_at: at(22, 5), confirmed: true },
  ]);
  results.push({
    id: 'L-22',
    desc: '待确认账保留在日卡列表但不进入日收入/支出合计',
    pass: grouped.length === 1 && grouped[0].entries.length === 2 && grouped[0].income === 0 && grouped[0].expense === 20,
    note: grouped.length ? 'entries=' + grouped[0].entries.length + ' income=' + grouped[0].income + ' expense=' + grouped[0].expense : 'no day',
  });

  await run('L-23', '连续新增两笔手工账都写不同的服务端 manual 唯一键', { actor: ADMIN },
    async () => {
      const input = {
        action: 'addManual', direction: 'income', categoryKey: 'stove', amount: 10,
        occurredAt: at(23, 4).toISOString(), storeId: '', remark: '',
      };
      const first = await ledgerList.main(input);
      const second = await ledgerList.main(Object.assign({}, input, { amount: 20 }));
      return { first: first, second: second };
    },
    (res, snapshot) => {
      const ids = [res.first.data && res.first.data.id, res.second.data && res.second.data.id];
      const rows = snapshot('ledger_entries').filter((row) => ids.indexOf(row._id) !== -1);
      const keys = rows.map((row) => row.settlement_key);
      return {
        pass: res.first.ok === true && res.second.ok === true && rows.length === 2 &&
          keys.every((key) => /^manual_[a-f0-9]+$/.test(key) && key.length <= 80 && /^[\x00-\x7F]+$/.test(key) && !/openid/i.test(key)) &&
          keys[0] !== keys[1],
        note: 'created=' + rows.length + ' keys=' + keys.join(','),
      };
    });

  await run('L-24', '前端伪造 settlement_key 不会覆盖服务端手工键', { actor: ADMIN },
    () => ledgerList.main({
      action: 'addManual', direction: 'expense', categoryKey: 'reimbursement', amount: 30,
      occurredAt: at(24, 4).toISOString(), storeId: '', remark: '',
      settlement_key: 'manual_attacker', settlementKey: 'manual_attacker_alias',
    }),
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === (res.data && res.data.id))[0];
      return {
        pass: res.ok === true && row && /^manual_[a-f0-9]+$/.test(row.settlement_key) &&
          row.settlement_key !== 'manual_attacker' && row.settlement_key !== 'manual_attacker_alias',
        note: 'stored=' + (row && row.settlement_key),
      };
    });

  await run('L-25', '旧缺 key 手工账仍可查看、修改和确认，且修改不补写或覆盖 key', { actor: ADMIN },
    async () => {
      const detail = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'm-pending' });
      const update = await ledgerList.main({ action: 'updateManual', id: 'm-pending', remark: '旧账仍可修改' });
      const confirm = await ledgerList.main({ action: 'confirmManual', id: 'm-pending' });
      return { detail: detail, update: update, confirm: confirm };
    },
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-pending')[0];
      return {
        pass: res.detail.ok === true && res.update.ok === true && res.confirm.ok === true &&
          row.remark === '旧账仍可修改' && row.confirmed === true && row.settlement_key === undefined &&
          res.detail.data.entry.settlement_key === undefined,
        note: 'detail=' + res.detail.ok + ' update=' + res.update.ok + ' confirm=' + res.confirm.ok +
          ' key=' + String(row.settlement_key),
      };
    });

  await run('L-26', '列表和详情不下发内部 key、openid 或内部创建者', { actor: ADMIN },
    async () => {
      const list = await ledgerList.main({ action: 'list', month: '2026-09', confirmState: 'confirmed' });
      const detail = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'm-settlement' });
      return { list: list, detail: detail };
    },
    (res) => {
      const payload = JSON.stringify({ list: res.list.data, detail: res.detail.data });
      const keys = [];
      const visit = function (value) {
        if (!value || typeof value !== 'object') return;
        Object.keys(value).forEach(function (key) {
          keys.push(key);
          visit(value[key]);
        });
      };
      visit({ list: res.list.data, detail: res.detail.data });
      const forbidden = ['settlement_key', 'created_by_openid', '_openid', 'user_openid', 'operator_openid'];
      return {
        pass: res.list.ok === true && res.detail.ok === true &&
          forbidden.every((key) => keys.indexOf(key) === -1),
        note: 'payloadBytes=' + Buffer.byteLength(payload, 'utf8') +
          ' forbiddenKeys=' + forbidden.filter((key) => keys.indexOf(key) !== -1).join(','),
      };
    });

  const dayBoundaryEntries = [];
  for (let index = 0; index < 101; index += 1) {
    dayBoundaryEntries.push({
      _id: 'day-new-' + index, direction: 'income', category_key: 'stove', category_text: '灶具', amount: 1,
      occurred_at: new Date('2026-09-20T' + String(15 - Math.floor(index / 60)).padStart(2, '0') + ':' + String(index % 60).padStart(2, '0') + ':00.000Z'),
      store_id: '', store_name_snapshot: '未关联门店', remark: '', source_type: 'manual', confirmed: true, deleted: false,
    });
  }
  dayBoundaryEntries.push({
    _id: 'day-old', direction: 'expense', category_key: 'reimbursement', category_text: '报销', amount: 2,
    occurred_at: new Date('2026-09-18T04:00:00.000Z'), store_id: '', store_name_snapshot: '未关联门店', remark: '',
    source_type: 'manual', confirmed: true, deleted: false,
  });
  await run('L-27', '默认页长命中日卡中间时扩展到上海自然日结束，下一页从下一天开始', {
    seed: { users: [user(FINANCE, 'finance')], requests: [], oil_records: [], ledger_entries: dayBoundaryEntries },
  }, async () => {
    const first = await ledgerList.main({ action: 'list', month: '2026-09' });
    const second = await ledgerList.main({ action: 'list', month: '2026-09', cursor: first.data.nextCursor });
    return { first: first, second: second };
  }, (res) => {
    const first = res.first.data || {};
    const second = res.second.data || {};
    const firstDays = new Set((first.list || []).map((row) => ledgerUtils.dayKey(row.occurred_at)));
    return {
      pass: res.first.ok === true && first.list.length === 101 && first.nextCursor === '101' && first.hasMore === true &&
        firstDays.size === 1 && res.second.ok === true && second.list.length === 1 &&
        ledgerUtils.dayKey(second.list[0].occurred_at) === '2026-09-18' && second.hasMore === false,
      note: 'first=' + first.list.length + '/' + first.nextCursor + ' days=' + Array.from(firstDays).join(',') +
        ' second=' + second.list.length + '/' + (second.list[0] && ledgerUtils.dayKey(second.list[0].occurred_at)),
    };
  });

  await run('L-28', '上海月末 23:59:59 属当月，次日 00:00:00 严格排除', {
    seed: {
      users: [user(FINANCE, 'finance')], requests: [], oil_records: [],
      ledger_entries: [
        { _id: 'sep-last', direction: 'income', category_text: '月末', amount: 1, occurred_at: new Date('2026-09-30T15:59:59.000Z'), confirmed: true, deleted: false },
        { _id: 'oct-first', direction: 'income', category_text: '次月', amount: 2, occurred_at: new Date('2026-09-30T16:00:00.000Z'), confirmed: true, deleted: false },
      ],
    },
  }, () => ledgerList.main({ action: 'list', month: '2026-09' }),
  (res) => {
    const ids = ((res.data && res.data.list) || []).map((row) => row.id);
    return { pass: res.ok === true && ids.join(',') === 'sep-last', note: ids.join(',') };
  });

  const annualSeed = {
    users: [user(FINANCE, 'finance'), user(ADMIN, 'admin'), user(CUSTOMER, 'user')], requests: [],
    oil_records: [
      { _id: 'year-oil-old', user_openid: CUSTOMER, paid_amount: 10.01, debt_amount: 5, confirmed: true, recorded_at: new Date('2026-12-31T15:59:59.000Z') },
      { _id: 'next-year', user_openid: CUSTOMER, paid_amount: 99, confirmed: true, recorded_at: new Date('2026-12-31T16:00:00.000Z') },
    ],
    ledger_entries: [
      { _id: 'year-income', direction: 'income', category_text: '灶具', amount: 20.02, occurred_at: new Date('2026-01-01T00:00:00.000Z'), confirmed: true, deleted: false },
      { _id: 'year-expense', direction: 'expense', category_text: '报销', amount: 3.03, occurred_at: new Date('2026-05-01T00:00:00.000Z'), confirmed: true, deleted: false },
      { _id: 'year-pending', direction: 'income', category_text: '配件', amount: 100, occurred_at: new Date('2026-06-01T00:00:00.000Z'), confirmed: false, deleted: false },
      { _id: 'year-deleted', direction: 'income', category_text: '删除', amount: 100, occurred_at: new Date('2026-07-01T00:00:00.000Z'), confirmed: true, deleted: true },
    ],
  };
  await run('L-29', '年度汇总固定 12 月、分单位累加，并严格遵守上海年界', { actor: ADMIN, seed: annualSeed },
    () => ledgerList.main({ action: 'annualOverview', year: '2026' }),
    (res) => {
      const data = res.data || {};
      const december = (data.months || [])[11] || {};
      return {
        pass: res.ok === true && data.year === '2026' && data.months.length === 12 &&
          data.income === 30.03 && data.expense === 3.03 && data.balance === 27 &&
          december.month === '2026-12' && december.income === 10.01 &&
          data.categoryBreakdown.length === 2 && data.categoryBreakdown[0].label === '灶具' &&
          data.categoryBreakdown[1].label === '加油',
        note: 'totals=' + data.income + '/' + data.expense + '/' + data.balance +
          ' months=' + ((data.months || []).length) + ' categories=' + JSON.stringify(data.categoryBreakdown),
      };
    });

  await run('L-30', '年度接口只返回固定白名单且不含敏感身份与内部字段', { actor: ADMIN, seed: annualSeed },
    () => ledgerList.main({ action: 'annualOverview', year: '2026' }),
    (res) => {
      const data = res.data || {};
      const top = Object.keys(data).sort().join(',');
      const monthKeys = Object.keys((data.months || [])[0] || {}).sort().join(',');
      const categoryKeys = Object.keys((data.categoryBreakdown || [])[0] || {}).sort().join(',');
      const payload = JSON.stringify(data);
      return {
        pass: res.ok === true && top === 'balance,categoryBreakdown,expense,income,months,year' &&
          monthKeys === 'balance,expense,income,month' && categoryKeys === 'amount,label' &&
          !/openid|settlement_key|created_by|operator/i.test(payload),
        note: 'top=' + top + ' month=' + monthKeys + ' category=' + categoryKeys + ' bytes=' + Buffer.byteLength(payload, 'utf8'),
      };
    });

  await run('L-31', '年度接口拒绝普通用户、staff 与停用财务', { actor: CUSTOMER, seed: annualSeed },
    async () => {
      const ordinary = await ledgerList.main({ action: 'annualOverview', year: '2026' });
      await resetWithMigrate({ users: [user(STAFF, 'staff')], requests: [], oil_records: [], ledger_entries: [] });
      mock.setOpenid(STAFF);
      const staff = await ledgerList.main({ action: 'annualOverview', year: '2026' });
      const disabledSeed = JSON.parse(JSON.stringify(annualSeed));
      disabledSeed.users = [user(FINANCE, 'finance')];
      disabledSeed.users[0].is_active = false;
      await resetWithMigrate(disabledSeed);
      mock.setOpenid(FINANCE);
      const disabled = await ledgerList.main({ action: 'annualOverview', year: '2026' });
      return { ordinary: ordinary, staff: staff, disabled: disabled };
    },
    (res) => ({
      pass: res.ordinary.ok === false && res.ordinary.code === 'FORBIDDEN' &&
        res.staff.ok === false && res.staff.code === 'FORBIDDEN' &&
        res.disabled.ok === false && res.disabled.code === 'FORBIDDEN',
      note: 'ordinary=' + res.ordinary.code + ' staff=' + res.staff.code + ' disabled=' + res.disabled.code,
    }));

  const mergedAcrossPages = ledgerUtils.mergeEntries(
    [{ id: 'a', source: 'ledger_entry', occurred_at: new Date('2026-09-20T02:00:00.000Z'), confirmed: true, amount: 1 }],
    [
      { id: 'a', source: 'ledger_entry', occurred_at: new Date('2026-09-20T02:00:00.000Z'), confirmed: true, amount: 1 },
      { id: 'b', source: 'ledger_entry', occurred_at: new Date('2026-09-20T01:00:00.000Z'), confirmed: false, amount: 2 },
    ]
  );
  const mergedDays = ledgerUtils.groupByDay(mergedAcrossPages);
  results.push({
    id: 'L-32',
    desc: '前端追加分页会去重、稳定倒序并把同一天合并成一张日卡',
    pass: mergedAcrossPages.length === 2 && mergedAcrossPages[0].id === 'a' && mergedDays.length === 1 &&
      mergedDays[0].entries.length === 2 && mergedDays[0].income === 1,
    note: 'entries=' + mergedAcrossPages.map((row) => row.id).join(',') + ' days=' + mergedDays.length +
      ' total=' + (mergedDays[0] && mergedDays[0].income),
  });

  // ---------- 第 16 轮：短金额 / 日卡不截断 / 柱状图命中 ----------
  // 端到端复现"日卡会不会被翻页切开"：一天 5 条 + 前一条 3 条，pageSize=3 分两页取。
  // 期望：第 1 页为了不切开这一天**自动多给**（云函数第 15 轮的 completeDayPage），
  // 前端 mergeEntries + groupByDay 之后同一天只有一张卡、条目一条不少也不重。
  const dayDense = [];
  for (let index = 0; index < 5; index += 1) {
    dayDense.push({
      _id: 'd16-' + index, direction: 'income', category_key: 'fuel', category_text: '加油',
      amount: 100 + index, occurred_at: at(12, 4 + index), store_id: '', store_name_snapshot: '未关联门店',
      remark: '', source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
    });
  }
  for (let index = 0; index < 3; index += 1) {
    dayDense.push({
      _id: 'd10-' + index, direction: 'expense', category_key: 'reimbursement', category_text: '报销',
      amount: 50 + index, occurred_at: at(10, 4 + index), store_id: '', store_name_snapshot: '未关联门店',
      remark: '', source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
    });
  }
  await run('L-36', '第16轮日卡不截断（端到端）：一天 5 条 + pageSize=3，云函数不切开这一天，前端仍是一张卡',
    // 只留这 8 条自造账：不要 baseSeed 里的订单账，否则第 2 页会混进别的日期、断不清
    { seed: { users: baseSeed().users, requests: [], oil_records: [], ledger_entries: dayDense } },
    async () => {
      const first = await ledgerList.main({ action: 'list', month: '2026-09', confirmState: 'confirmed', pageSize: 3 });
      const second = await ledgerList.main({
        action: 'list', month: '2026-09', confirmState: 'confirmed', pageSize: 3, cursor: first.data.nextCursor,
      });
      const merged = ledgerUtils.mergeEntries(first.data.list || [], second.data.list || []);
      const days = ledgerUtils.groupByDay(merged);
      return {
        firstCount: (first.data.list || []).length,
        firstHasMore: first.data.hasMore,
        firstCursor: first.data.nextCursor,
        secondCount: (second.data.list || []).length,
        secondHasMore: second.data.hasMore,
        days: days.length,
        denseEntries: (days[0] || {}).entries ? days[0].entries.length : 0,
        denseKey: (days[0] || {}).key || '',
        total: merged.length,
      };
    },
    (res) => ({
      pass:
        res.firstCount === 5 && res.firstHasMore === true && res.firstCursor === '5' &&
        res.secondCount === 3 && res.secondHasMore === false &&
        res.days === 2 && res.denseKey === '2026-09-12' && res.denseEntries === 5 && res.total === 8,
      note: '第1页=' + res.firstCount + '条(hasMore=' + res.firstHasMore + ',cursor=' + res.firstCursor + ')' +
        ' 第2页=' + res.secondCount + '条(hasMore=' + res.secondHasMore + ')' +
        ' 合并=' + res.total + '条/日卡=' + res.days + '张' +
        ' 密集日(' + res.denseKey + ')=' + res.denseEntries + '条（期望 5：不许被翻页切开）',
    }));

  const shortMoney = require(path.join(ROOT, 'utils', 'format.js')).shortMoney;
  const expenseEntry = ledgerUtils.decorateEntry({
    id: 'x', source: 'ledger_entry', direction: 'expense', amount: 12345,
    occurred_at: at(3, 4), confirmed: true,
  });
  const incomeEntry = ledgerUtils.decorateEntry({
    id: 'y', source: 'ledger_entry', direction: 'income', amount: 980,
    occurred_at: at(3, 4), confirmed: true,
  });
  results.push({
    id: 'L-33',
    desc: '第16轮短金额：<1万 整数元、>=1万 x.x万（整万不带 .0）；明细行金额跟着走',
    pass:
      shortMoney(980) === '¥980' && shortMoney(9999) === '¥9999' &&
      shortMoney(10000) === '¥1万' && shortMoney(12345) === '¥1.2万' &&
      shortMoney(123456) === '¥12.3万' &&
      expenseEntry.amountText === '−¥1.2万' && incomeEntry.amountText === '+¥980' &&
      expenseEntry.amountStyle.indexOf('nowrap') !== -1,
    note: '980=' + shortMoney(980) + ' 9999=' + shortMoney(9999) + ' 10000=' + shortMoney(10000) +
      ' 12345=' + shortMoney(12345) + ' 123456=' + shortMoney(123456) +
      ' 支出明细=' + expenseEntry.amountText + ' 收入明细=' + incomeEntry.amountText,
  });

  // 一天 5 条、分两页回来：日卡必须只有一张（"日卡被截断成两张"的负向对照）
  const oneDayRows = [];
  for (let index = 0; index < 5; index += 1) {
    oneDayRows.push({
      id: 'd' + index,
      source: 'ledger_entry',
      direction: index % 2 === 0 ? 'income' : 'expense',
      amount: 100 + index,
      occurred_at: at(12, 4 + index),
      confirmed: true,
    });
  }
  const firstPageDays = ledgerUtils.groupByDay(ledgerUtils.mergeEntries([], oneDayRows.slice(0, 2)));
  const secondPageDays = ledgerUtils.groupByDay(ledgerUtils.mergeEntries(oneDayRows.slice(0, 2), oneDayRows.slice(2)));
  results.push({
    id: 'L-34',
    desc: '第16轮日卡不截断：一天 5 条、分两页回来仍然只有一张卡且条目齐全、合计等于明细',
    pass:
      firstPageDays.length === 1 && firstPageDays[0].entries.length === 2 &&
      secondPageDays.length === 1 && secondPageDays[0].entries.length === 5 &&
      secondPageDays[0].income === 306 && secondPageDays[0].expense === 204 &&
      secondPageDays[0].incomeText === '¥306' && secondPageDays[0].expenseText === '¥204',
    note: '第一页 cards=' + firstPageDays.length + '/entries=' + firstPageDays[0].entries.length +
      ' 第二页 cards=' + secondPageDays.length + '/entries=' + secondPageDays[0].entries.length +
      ' 合计=' + secondPageDays[0].incomeText + '/' + secondPageDays[0].expenseText +
      '（期望一张卡 5 条 ¥306/¥204）',
  });

  // 柱状图命中：柱内 → 下标；±8px 仍命中；再往外 / 月缝 → -1
  const barGap = 300 / 12;
  const barWidth = Math.max(2, barGap * 0.24) * 2 + 2;
  const hits = [];
  for (let index = 0; index < 12; index += 1) {
    hits.push({ index: index, x: index * barGap + barGap * 0.18, width: barWidth, top: 12 });
  }
  const firstCenter = hits[0].x + barWidth / 2;
  const lastCenter = hits[11].x + barWidth / 2;
  results.push({
    id: 'L-35',
    desc: '第16轮柱状图命中测试：柱内/±8px 边界→命中，再往外与月缝→-1（12 根都能点到）',
    pass:
      ledgerUtils.hitBar(hits, firstCenter, 8) === 0 &&
      ledgerUtils.hitBar(hits, firstCenter + 8, 8) === 0 &&
      ledgerUtils.hitBar(hits, firstCenter - 8, 8) === 0 &&
      ledgerUtils.hitBar(hits, firstCenter + 8.01, 8) === -1 &&
      ledgerUtils.hitBar(hits, firstCenter + 12, 8) === -1 &&
      ledgerUtils.hitBar(hits, lastCenter, 8) === 11 &&
      ledgerUtils.hitBar(hits, 0 - 50, 8) === -1 &&
      ledgerUtils.hitBar(hits, lastCenter + 30, 8) === -1 &&
      ledgerUtils.hitBar([], 10, 8) === -1 &&
      ledgerUtils.hitBar(hits, undefined, 8) === -1,
    note: '格宽=' + barGap.toFixed(1) + ' 柱宽=' + barWidth + ' 月0中心=' + firstCenter.toFixed(1) +
      '：中心→' + ledgerUtils.hitBar(hits, firstCenter, 8) +
      ' +8→' + ledgerUtils.hitBar(hits, firstCenter + 8, 8) +
      ' +8.01→' + ledgerUtils.hitBar(hits, firstCenter + 8.01, 8) +
      ' 月缝→' + ledgerUtils.hitBar(hits, firstCenter + 12, 8) +
      ' 末根→' + ledgerUtils.hitBar(hits, lastCenter, 8),
  });

  // ---------- 第 18 轮：柱子 / 饼图的纯几何（画图与点击共用同一套数学） ----------
  const barMonths = [];
  for (let index = 1; index <= 12; index += 1) {
    const zero = index === 7;
    barMonths.push({
      month: '2026-' + String(index).padStart(2, '0'),
      income: zero ? 0 : index * 100,
      expense: zero ? 0 : index * 50,
    });
  }
  const bars = ledgerUtils.barLayout(barMonths, 300, 200, 48 * 375 / 750);
  const pie = ledgerUtils.pieLayout([{ amount: 50 }, { amount: 30 }, { amount: 20 }], 300, 200, 0.36);
  const anglePoint = function (deg, ratio) {
    const rad = (-90 + deg) * Math.PI / 180;
    return [pie.cx + pie.radius * (ratio || 0.6) * Math.cos(rad), pie.cy + pie.radius * (ratio || 0.6) * Math.sin(rad)];
  };
  const p45 = anglePoint(45);
  const p200 = anglePoint(200);
  const p330 = anglePoint(330);
  const blocks = ledgerUtils.buildStreamBlocks(
    [
      { id: 'a', source: 'ledger_entry', direction: 'income', amount: 100, occurred_at: at(12, 4), confirmed: true },
      { id: 'b', source: 'ledger_entry', direction: 'expense', amount: 50, occurred_at: new Date('2026-08-12T04:00:00.000Z'), confirmed: true },
    ],
    { '2026-08': { income: 0, expense: 50 } }
  );
  results.push({
    id: 'L-37',
    desc: '第19轮柱子 / 圆环纯几何（中线 0.62、圆环内径 0.55、含 U-19 读数带）+ 连续流水分块：画图与命中共用同一套数学（不量 DOM）',
    pass:
      // 柱子：中线 = 高度 × barMidRatio（第 19 轮 B19-1 由"正中"下移）、柱宽就是传进去的 px、
      // 零数据格两根都不画（top 落在中线上）、格内居中
      Math.abs(bars.mid - 200 * Number(CONFIG.ledger.barMidRatio)) < 0.001 &&
      Math.abs(bars.barWidth - 24) < 0.001 &&
      bars.slots.length === 12 &&
      bars.slots[6].incomeHeight === 0 && bars.slots[6].expenseHeight === 0 &&
      Math.abs(bars.slots[6].top - bars.mid) < 0.001 &&
      bars.incomeUsable > Math.max(20, 100 - Number(CONFIG.ledger.chartReadBandPx) - 12) &&
      bars.slots[0].incomeHeight > 0 && Math.abs(bars.slots[0].left - (bars.gap - bars.barWidth) / 2) < 0.001 &&
      // U-19 读数带：任何一根柱子的顶都不进带（top ≥ chartReadBandPx），气泡钉在 chartTipTopPx
      Math.min.apply(null, bars.slots.map(function (s) { return s.top; })) >= Number(CONFIG.ledger.chartReadBandPx) &&
      Number(CONFIG.ledger.chartReadBandPx) >= Number(CONFIG.ledger.chartTipHeightPx) + Number(CONFIG.ledger.chartTipTopPx) &&
      // U-19 圆环：圆顶离画布顶 ≥ 读数带 + 8；第 19 轮 B19-6①：内径 = 半径 × 0.55、洞里不是扇区
      // 圆环：从 12 点顺时针切，角度 → 扇区
      pie.total === 100 && pie.slices.length === 3 &&
      Math.abs(pie.innerRadius - pie.radius * Number(CONFIG.ledger.chartDonutInnerRatio)) < 0.001 &&
      pie.slices[0].percentText === '50.0%' && Math.abs(pie.slices[0].midAngle - (-Math.PI / 2 + 0.5 * Math.PI)) < 0.001 &&
      (pie.cy - pie.radius) >= (Number(CONFIG.ledger.chartReadBandPx) + 8) &&
      ledgerUtils.hitPie(pie, p45[0], p45[1]) === 0 &&
      ledgerUtils.hitPie(pie, p200[0], p200[1]) === 1 &&
      ledgerUtils.hitPie(pie, p330[0], p330[1]) === 2 &&
      ledgerUtils.hitPie(pie, pie.cx, pie.cy) === -1 &&
      ledgerUtils.hitPie(pie, 2, 2) === -1 &&
      ledgerUtils.hitPie(pie, undefined, 5) === -1 &&
      ledgerUtils.hitPie(ledgerUtils.pieLayout([], 300, 200, 0.36), 150, 100) === -1 &&
      // 连续流水分块：月份分隔行 + 日卡，且带汇总
      blocks.length === 4 && blocks[0].type === 'month' && blocks[0].month === '2026-09' &&
      blocks[0].hasSummary === false && blocks[0].summaryText === '' &&
      blocks[2].type === 'month' && blocks[2].summaryText === '总支出 ¥50 ・ 总入账 ¥0' &&
      blocks[1].type === 'day' && blocks[3].type === 'day',
    note: '柱：mid=' + bars.mid + '（读数带下收入侧可用高=' + bars.incomeUsable + '）柱宽=' + bars.barWidth +
      ' 零数据格高度=' + bars.slots[6].incomeHeight +
      '/' + bars.slots[6].expenseHeight + ' 首格居中=' + Math.abs(bars.slots[0].left - (bars.gap - bars.barWidth) / 2).toFixed(3) +
      ' ｜ 圆环：r=' + pie.radius.toFixed(1) + ' 内径=' + pie.innerRadius.toFixed(1) +
      '（' + pie.slices[0].percentText + '）45°→' + ledgerUtils.hitPie(pie, p45[0], p45[1]) +
      ' 200°→' + ledgerUtils.hitPie(pie, p200[0], p200[1]) +
      ' 330°→' + ledgerUtils.hitPie(pie, p330[0], p330[1]) +
      ' 洞里→' + ledgerUtils.hitPie(pie, pie.cx, pie.cy) +
      ' 圆外→' + ledgerUtils.hitPie(pie, 2, 2) + ' 无数据→' + ledgerUtils.hitPie(ledgerUtils.pieLayout([], 300, 200, 0.36), 150, 100) +
      ' ｜ 块=' + blocks.map(function (b) { return b.type + ':' + b.key + (b.summaryText ? '(' + b.summaryText + ')' : ''); }).join(' | '),
  });

  // ---------- 第 20 轮 B20-3：长按删账（ledgerList.remove，软删除） ----------
  // 基线种子（2026-09）：已确认收入 200+100+40（订单）+150（灶具）+80（欠款回收）＝570；
  // 已确认支出 70；待确认 2 笔；结余 500。以下几条就以这组数字核对"删了以后联动"。

  await run('L-38', '删账权限：staff 与普通用户被拒（FORBIDDEN），记录一条没动', { actor: STAFF },
    async () => {
      const staff = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-income' });
      mock.setOpenid(CUSTOMER);
      const customer = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-income' });
      return { staff: staff, customer: customer };
    },
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-income')[0];
      return {
        pass: res.staff.ok === false && res.staff.code === 'FORBIDDEN' &&
          res.customer.ok === false && res.customer.code === 'FORBIDDEN' &&
          row.deleted !== true && row.deleted_at === undefined && row.deleted_by === undefined,
        note: 'staff=' + res.staff.code + ' 普通用户=' + res.customer.code +
          ' 记录 deleted=' + row.deleted + '（三个软删除字段都没写）',
      };
    });

  const disabledFinanceSeed = function () {
    const seed = baseSeed();
    seed.users = seed.users.map(function (row) {
      return row._openid === FINANCE ? Object.assign({}, row, { is_active: false }) : row;
    });
    return seed;
  };

  await run('L-39', '停用财务删账被拒；老板（admin）能删 —— 权限门在函数入口', {
    actor: FINANCE, seed: disabledFinanceSeed(),
  },
    async () => {
      const disabled = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-expense' });
      mock.setOpenid(ADMIN);
      const admin = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-expense' });
      return { disabled: disabled, admin: admin };
    },
    (res, snapshot) => {
      const row = snapshot('ledger_entries').filter((item) => item._id === 'm-expense')[0];
      return {
        pass: res.disabled.ok === false && res.disabled.code === 'FORBIDDEN' &&
          res.admin.ok === true && res.admin.data.removed === true &&
          row.deleted === true && row.deleted_by === 'admin-name' && !!row.deleted_at,
        note: '停用财务=' + res.disabled.code + ' 老板=' + JSON.stringify(res.admin.data) +
          ' deleted_by=' + row.deleted_by + '（名称快照，不是 openid）',
      };
    });

  await run('L-40', '财务软删手工账：记录仍在、deleted/deleted_at/deleted_by 落库；待确认与已确认都能删', {},
    async () => {
      const confirmed = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-income' });
      const pending = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-pending' });
      return { confirmed: confirmed, pending: pending };
    },
    (res, snapshot) => {
      const rows = snapshot('ledger_entries');
      const income = rows.filter((item) => item._id === 'm-income')[0];
      const pending = rows.filter((item) => item._id === 'm-pending')[0];
      return {
        pass: res.confirmed.ok === true && res.pending.ok === true &&
          rows.length === 5 &&
          income.deleted === true && income.deleted_by === 'finance-name' && !!income.deleted_at &&
          income.amount === 150 && income.category_text === '灶具' &&
          pending.deleted === true && !!pending.deleted_at,
        note: '条数=' + rows.length + '（还是 5 条，不物理删）已确认 deleted=' + income.deleted +
          '/deleted_by=' + income.deleted_by + ' 待确认 deleted=' + pending.deleted +
          ' 金额字段保留=' + income.amount,
      };
    });

  await run('L-41', '删一条已确认收入后：当月合计 -150、用途排行里灶具消失、list 不再返回', { actor: ADMIN },
    async () => {
      const before = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const removed = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'm-income' });
      const after = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      return { before: before, removed: removed, after: after, list: list };
    },
    (res) => {
      const ids = ((res.list.data && res.list.data.list) || []).map((item) => item.id);
      const labels = ((res.after.data && res.after.data.ranking) || []).map((item) => item.label);
      return {
        pass: res.before.data.income === 570 && res.removed.ok === true &&
          res.after.data.income === 420 && res.after.data.expense === 70 && res.after.data.balance === 350 &&
          res.after.data.pendingCount === 2 &&
          labels.indexOf('灶具') === -1 && labels.indexOf('加油') !== -1 &&
          ids.indexOf('m-income') === -1 && ids.indexOf('m-expense') !== -1,
        note: '收入 570→' + res.after.data.income + '（-150）支出=' + res.after.data.expense +
          ' 结余=' + res.after.data.balance + ' 待确认=' + res.after.data.pendingCount +
          ' 排行=' + labels.join(',') + ' list 仍含 m-income=' + (ids.indexOf('m-income') !== -1),
      };
    });

  await run('L-42', '删订单账（oil_record）：软删除 + 合计/排行联动 + 重复删 / 不存在 / 非法 source 的返回', { actor: ADMIN },
    async () => {
      const removed = await ledgerList.main({ action: 'remove', source: 'oil_record', id: 'o-paid' });
      const again = await ledgerList.main({ action: 'remove', source: 'oil_record', id: 'o-paid' });
      const missing = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'no-such-id' });
      const badSource = await ledgerList.main({ action: 'remove', source: 'requests', id: 'm-income' });
      const noId = await ledgerList.main({ action: 'remove', source: 'ledger_entry' });
      const overview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const detail = await ledgerList.main({ action: 'detail', source: 'oil_record', id: 'o-paid' });
      return {
        removed: removed, again: again, missing: missing, badSource: badSource, noId: noId,
        overview: overview, list: list, detail: detail,
      };
    },
    (res, snapshot) => {
      const row = snapshot('oil_records').filter((item) => item._id === 'o-paid')[0];
      const ids = ((res.list.data && res.list.data.list) || []).map((item) => item.id);
      const fuel = ((res.overview.data && res.overview.data.ranking) || [])
        .filter((item) => item.label === '加油')[0] || {};
      return {
        pass: res.removed.ok === true && res.removed.data.removed === true &&
          row && row.deleted === true && !!row.deleted_at && row.deleted_by === 'admin-name' &&
          res.again.ok === false && res.again.code === 'NOT_FOUND' &&
          res.missing.code === 'NOT_FOUND' &&
          res.badSource.code === 'INVALID_PARAM' && res.noId.code === 'INVALID_PARAM' &&
          res.detail.code === 'NOT_FOUND' &&
          res.overview.data.income === 370 && fuel.amount === 140 &&
          ids.indexOf('o-paid') === -1,
        note: '软删=' + row.deleted + '/deleted_by=' + row.deleted_by +
          ' 收入 570→' + res.overview.data.income + ' 加油排行 340→' + fuel.amount +
          ' 重复删=' + res.again.code + ' 不存在=' + res.missing.code +
          ' 非法 source=' + res.badSource.code + ' 缺 id=' + res.noId.code +
          ' 已删 detail=' + res.detail.code + ' list 仍含 o-paid=' + (ids.indexOf('o-paid') !== -1),
      };
    });

  await run('L-43', '删除后日卡联动：同一天两条收入删掉一条，重拉列表只剩一条、日卡合计跟着少', {
    seed: {
      users: [user(FINANCE, 'finance'), user(ADMIN, 'admin')],
      requests: [],
      oil_records: [],
      ledger_entries: [
        {
          _id: 'd1', direction: 'income', category_key: 'stove', category_text: '灶具', amount: 120,
          occurred_at: at(12, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
          source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
        },
        {
          _id: 'd2', direction: 'income', category_key: 'other', category_text: '配件', amount: 80,
          occurred_at: at(12, 6), store_id: '', store_name_snapshot: '未关联门店', remark: '',
          source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
        },
      ],
    },
  },
    async () => {
      const removed = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'd1' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const days = ledgerUtils.groupByDay((list.data && list.data.list) || []);
      return { removed: removed, list: list, days: days };
    },
    (res) => {
      const day = res.days[0] || { entries: [], income: 0, incomeText: '' };
      return {
        pass: res.removed.ok === true && res.list.ok === true &&
          res.days.length === 1 && day.entries.length === 1 &&
          day.entries[0].id === 'd2' && day.income === 80 && day.incomeText === '¥80',
        note: '日卡数=' + res.days.length + ' 剩余条目=' + day.entries.length +
          '（id=' + (day.entries[0] || {}).id + '）日卡合计=' + day.incomeText + '（删前 ¥200 → 删后 ¥80）',
      };
    });

  // ===== R4-R4 B01/B02：账单月条精确小数与期间行触顶接替（页面坐标） =====
  const decimalSeed = {
    users: [user(ADMIN, 'admin')],
    requests: [],
    oil_records: [],
    ledger_entries: [
      {
        _id: 'inc-d', direction: 'income', category_key: 'other', category_text: '入账', amount: 11027,
        occurred_at: at(2, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
      },
      {
        _id: 'exp-d', direction: 'expense', category_key: 'other', category_text: '支出', amount: 2002.23,
        occurred_at: at(2, 5), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [],
      },
    ],
  };

  function instantiateSummaryPage(wxMock, overview, list) {
    wxMock.state.app = { globalData: { role: 'admin', openid: ADMIN } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.entries = (list && list.data && list.data.list) || [];
    page.streamMonths = ['2026-09'];
    page.monthCache = { '2026-09': (overview && overview.data) || {} };
    return page;
  }

  await run('L-44', 'R4-R4 B02 月显示小数：分隔行从同月 overview 原始元值派生 ¥2,002.23/¥11,027（不缩字、不省略；旧 summaryText 保留）', { actor: ADMIN, seed: decimalSeed },
    async () => {
      const wxMock = require('./mock-wx'); wxMock.install();
      const overview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const page = instantiateSummaryPage(wxMock, overview, list);
      const months = page.buildBlocks().filter(function (b) { return b.type === 'month'; });
      return { overview: overview.data, first: months[0] || {} };
    },
    (res) => {
      const first = res.first || {};
      return {
        pass: res.overview.income === 11027 && res.overview.expense === 2002.23 &&
          first.monthText === '2026年9月' && first.expenseText === '¥2,002.23' && first.incomeText === '¥11,027' &&
          String(first.summaryText || '').indexOf('总支出') === 0,
        note: 'overview=' + res.overview.income + '/' + res.overview.expense +
          ' 月=' + first.monthText + ' 支出=' + first.expenseText + ' 入账=' + first.incomeText,
      };
    });

  await run('L-45', 'R4-R4 B01 接替：阈值＝期间行文档坐标−实际导航下沿（297），±2px 回差；显示/隐藏不发 pageScrollTo、不重建 days', { actor: ADMIN, seed: decimalSeed },
    async () => {
      const wxMock = require('./mock-wx'); wxMock.install();
      const overview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const page = instantiateSummaryPage(wxMock, overview, list);
      page.navH = 91; page.streamTopDoc = 103; page.periodSlotTopDoc = 400;
      page.refreshNavBottomStyle();
      const days = page.buildBlocks();
      page.setData({ month: '2026-09', baseMonth: '2026-09', monthText: '2026年9月', days: days });
      const threshold = page.monthBarThresholdPx();
      const keys = [];
      const orig = page.setData.bind(page);
      page.setData = function (p) { keys.push(Object.keys(p || {}).join(',')); return orig(p); };
      let scrollCalls = 0;
      const prevTo = global.wx.pageScrollTo;
      global.wx.pageScrollTo = function () { scrollCalls += 1; };
      page.onPageScroll({ scrollTop: 298 });
      const at298 = page.data.monthBarVisible;
      keys.length = 0;
      page.onPageScroll({ scrollTop: 299 });
      const shown = { visible: page.data.monthBarVisible, style: page.data.monthBarStyle,
        expense: page.data.monthBarExpenseText, income: page.data.monthBarIncomeText, keys: keys.join(' | ') };
      keys.length = 0;
      page.onPageScroll({ scrollTop: 600 });
      const deepKeys = keys.join(' | ');
      page.onPageScroll({ scrollTop: 296 });
      const at296 = page.data.monthBarVisible;
      page.onPageScroll({ scrollTop: 295 });
      const at295 = page.data.monthBarVisible;
      global.wx.pageScrollTo = prevTo;
      return { threshold: threshold, at298: at298, shown: shown, deepKeys: deepKeys, at296: at296, at295: at295,
        scrollCalls: scrollCalls, daysLen: page.data.days.length, daysBeforeLen: days.length };
    },
    (res) => ({
      pass: res.threshold === 297 && res.at298 === false && res.shown.visible === true &&
        res.shown.style === 'top:103px;' && res.shown.expense === '¥2,002.23' && res.shown.income === '¥11,027' &&
        res.at296 === true && res.at295 === false &&
        res.deepKeys.indexOf('days') === -1 && res.shown.keys.indexOf('days') === -1 &&
        res.scrollCalls === 0 && res.daysLen === res.daysBeforeLen,
      note: '阈值=' + res.threshold + ' 298=' + res.at298 + ' 299=' + res.shown.visible + '/' + res.shown.style +
        ' 296=' + res.at296 + ' 295=' + res.at295 + ' 深滚keys=[' + res.deepKeys + '] pageScrollTo=' + res.scrollCalls,
    }));

  await run('L-46', 'R4-R4 B01 遮挡判定线：固定条实高计入表头月份判定（同样滚动量：无条=10 月、有条=9 月），锚定基准不动', { actor: ADMIN, seed: decimalSeed },
    async () => {
      const wxMock = require('./mock-wx'); wxMock.install();
      const overview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const page = instantiateSummaryPage(wxMock, overview, list);
      page.streamMonths = ['2026-10', '2026-09'];
      page.monthCache = { '2026-10': { income: 1, expense: 1 }, '2026-09': (overview && overview.data) || {} };
      page.monthOffsets = { '2026-10': 0, '2026-09': 300 };
      const slack = Number(CONFIG.ledger.streamHeaderSlackPx) || 0;
      const barH = 36;
      const s = 300 - slack - barH + 1;
      page.monthBarShown = false; page.monthBarH = barH;
      const without = page.headerMonthFor(s);
      page.monthBarShown = true;
      const withBar = page.headerMonthFor(s);
      return { s: s, slack: slack, without: without, withBar: withBar };
    },
    (res) => ({
      pass: res.without === '2026-10' && res.withBar === '2026-09' && res.s > 0,
      note: '滚动=' + res.s + '（slack=' + res.slack + '）无条=' + res.without + ' 有条=' + res.withBar,
    }));

  let pass = 0;
  let fail = 0;
  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  results.forEach(function (row) {
    if (row.pass) pass += 1;
    else fail += 1;
    console.log([row.id.padEnd(5), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  console.log('');
  console.log('FEATURE PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  console.log('LIMIT: 内存替身，不代表真数据库权限、索引、部署或真机。');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
