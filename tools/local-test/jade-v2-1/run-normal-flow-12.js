'use strict';

/**
 * Business-flow audit: 12 scenario families x 12 deterministic iterations.
 *
 * This runner is intentionally separate from run-r7-regression.js. The R7
 * orchestrator proves that selected existing assertions still pass; this file
 * drives stateful journeys through the real cloud-function handlers backed by
 * the in-memory database substitute.
 *
 * LIMIT: mock DB only. It does not prove real CloudBase MVCC, indexes, deployed
 * bytes, WeChat transport, timer overlap, real subscribe-message delivery,
 * Android/iPhone behavior, or independent review.
 */

const assert = require('assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const h = require('./run-membership-sync');

const agentCode = require('../../../cloudfunctions/agentCode');
const ledgerList = require('../../../cloudfunctions/ledgerList');
const oilRecord = require('../../../cloudfunctions/oilRecord');
const oilReminder = require('../../../cloudfunctions/oilReminder');
const oilRequest = require('../../../cloudfunctions/oilRequest');
const userList = require('../../../cloudfunctions/userList');

const ROOT = path.resolve(__dirname, '../../..');
const REPORT_DIR = path.join(ROOT, 'output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/normal-flow-12');
const NOW = Date.parse('2026-11-28T09:00:00+08:00');
const TENANT = 'tenant-flow-sim';
const WORK = 'work:' + TENANT;
const ITERATIONS = 12;
const logs = [];
const originalLog = console.log;

h.setTime(NOW);

function teeLog(value) {
  const line = String(value);
  logs.push(line);
  originalLog(line);
}

function json(value) {
  return JSON.stringify(value);
}

function clone(value) {
  return structuredClone(value);
}

function requestId(scenario, iteration, suffix) {
  return ('sim' + scenario + '-' + String(iteration).padStart(2, '0') + '-' + suffix + '-' +
    '20261128abcd').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
}

function event(action, token, extra) {
  return Object.assign({ action, schemaVersion: 2, contextToken: token }, extra || {});
}

function v2ok(result, label) {
  assert.equal(result && result.code, 0, label + ': ' + json(result));
  return result.data;
}

function legacyOk(result, label) {
  assert.equal(result && result.ok, true, label + ': ' + json(result));
  return result.data;
}

function rows(name) {
  return h.mock.snapshot(name);
}

function rowOf(name, id) {
  return rows(name).filter(function (row) { return row._id === id; })[0] || null;
}

function membershipOf(memberId) {
  return rowOf('tenant_memberships', memberId);
}

function subscription() {
  return rowOf('tenant_subscriptions', TENANT);
}

function randomSeries(seed) {
  let value = seed >>> 0;
  return function next() {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function makeWorld(options) {
  const o = options || {};
  const ownerEnt = {
    _id: 'ent-owner', accountId: 'acct-owner', tenantId: TENANT,
    state: 'active', version: 1, deleted: false,
  };
  const memberships = [
    {
      _id: 'mem-user', memberId: 'mem-user', accountId: 'acct-user', tenantId: TENANT,
      role: 'user', isActive: true, version: 1,
    },
    {
      _id: 'mem-staff', memberId: 'mem-staff', accountId: 'acct-staff', tenantId: TENANT,
      role: 'staff', isActive: true, version: 1,
    },
    {
      _id: 'mem-sales', memberId: 'mem-sales', accountId: 'acct-sales', tenantId: TENANT,
      role: 'sales', isActive: true, version: 1,
    },
  ];
  const seed = {
    accounts: [
      h.account('acct-owner', { personalProfile: { displayName: '总老板', contactPhone: '' } }),
      h.account('acct-user', { personalProfile: { displayName: '客户甲', contactPhone: '' } }),
      h.account('acct-staff', { personalProfile: { displayName: '技术甲', contactPhone: '' } }),
      h.account('acct-sales', { personalProfile: { displayName: '业务甲', contactPhone: '' } }),
    ],
    users: [
      {
        _id: 'bridge_acct-owner', _openid: 'openid-owner', accountId: 'acct-owner',
        tenant_id: TENANT, role: 'admin', is_active: true, nick_name: '总老板', deleted: false,
      },
      {
        _id: 'u-user', _openid: 'openid-user', accountId: 'acct-user',
        tenant_id: TENANT, role: 'user', is_active: true, nick_name: '甲店',
        shop_address: '甲路 1 号', internalCode: '甲', phone: '13800138000',
        customerVersion: 1, profile_version: 1, debt_settled_total: 0, deleted: false,
      },
      {
        _id: 'u-staff', _openid: 'openid-staff', accountId: 'acct-staff',
        tenant_id: TENANT, role: 'staff', is_active: true, nick_name: '技术甲', deleted: false,
      },
      {
        _id: 'u-sales', _openid: 'openid-sales', accountId: 'acct-sales',
        tenant_id: TENANT, role: 'sales', is_active: true, nick_name: '业务甲', deleted: false,
      },
    ],
    tenant_memberships: memberships,
    owner_entitlements: [ownerEnt],
    tenant_settings: [{
      _id: TENANT, tenantDisplayName: '流程模拟代理', agentContactText: '13900001111',
      agentProfileVersion: 1, employeeScopeVersion: 1, version: 1, deleted: false,
    }],
    tenant_subscriptions: [{
      _id: TENANT, tenantId: TENANT, planCode: 'free', planName: '免费版',
      memberLimit: o.memberLimit || 10, activeMemberCount: memberships.filter(function (m) {
        return m.isActive !== false;
      }).length,
      usageVersion: 1, status: 'active', periodStartAt: null, periodEndAt: null, version: 1,
    }],
    agent_codes: [{
      _id: 'code-ABC123', tenant_id: TENANT, code: 'ABC123', active: true,
      expires_at: new Date(NOW + 30 * 86400000), created_at: NOW,
    }],
    account_sessions: [],
    account_credentials: [],
    account_device_grants: [],
    requests: [],
    oil_records: [],
    ledger_entries: [],
    ledger_books: [{ _id: WORK, tenant_id: TENANT, name: '模拟工作账', deleted: false }],
    ledger_amendments: [],
    ledger_revisions: [],
    stat_aggregates: [],
    customer_contributions: [],
    request_keys: [],
    coupons: [],
    coupon_events: [],
  };
  seed.tokens = {
    owner: h.context(seed, 'acct-owner', 'owner', null, ownerEnt),
    user: h.context(seed, 'acct-user', 'user', memberships[0], null),
    staff: h.context(seed, 'acct-staff', 'user', memberships[1], null),
    sales: h.context(seed, 'acct-sales', 'user', memberships[2], null),
  };
  return seed;
}

function addDraftAccount(seed, accountId) {
  seed.accounts.push(h.account(accountId, {
    personalProfile: { displayName: accountId, contactPhone: '' },
  }));
  seed.tokens[accountId] = h.context(seed, accountId, 'account', null, null);
}

function activate(seed) {
  const data = clone(seed);
  delete data.tokens;
  h.mock.reset(data);
  h.setWX('');
  return seed.tokens;
}

async function createOrder(tokens, scenario, iteration, amountCents, suffix) {
  const data = v2ok(await oilRequest.main(event('createV2', tokens.user, {
    clientRequestId: requestId(scenario, iteration, 'create-' + suffix),
    requestUnit: 'yuan',
    requestedAmountCents: amountCents,
    expectAt: '今天下午',
    remark: '正常流程模拟',
  })), 'createV2');
  assert.equal(data.status, 'pending');
  assert.equal(data.version, 1);
  return data.orderId;
}

async function acceptOrder(tokens, orderId, scenario, iteration, suffix) {
  const data = v2ok(await oilRequest.main(event('updateStatus', tokens.owner, {
    requestId: orderId,
    status: 'accepted',
    expectedVersion: 1,
    note: '接单',
    clientRequestId: requestId(scenario, iteration, 'accept-' + suffix),
  })), 'accept order');
  assert.equal(data.version, 2);
  return data;
}

async function completeOrder(tokens, orderId, scenario, iteration, accounting, suffix) {
  return v2ok(await oilRecord.main(event('completeV2', tokens.owner, {
    orderId: orderId,
    expectedVersion: 2,
    receivableAmountCents: accounting.receivableCents,
    paidAmountCents: accounting.paidCents,
    actualLitres: accounting.actualLitres,
    actualPaymentMethods: accounting.paidCents > 0 ? ['cash'] : [],
    clientRequestId: requestId(scenario, iteration, 'complete-' + suffix),
  })), 'completeV2');
}

async function mySummary(token) {
  return v2ok(await oilRecord.main(event('mySummary', token)), 'mySummary');
}

async function scenarioValidAgentCode(context) {
  const seed = makeWorld();
  addDraftAccount(seed, 'acct-new');
  const tokens = activate(seed);
  agentCode._test.setReferralSecret('simulation-referral-secret-20261128');
  const salesRef = agentCode._test.buildReferralSceneRef(TENANT, 'mem-sales');
  const result = await agentCode.main(event('bindV2', tokens['acct-new'], {
    publicCode: 'ABC123',
    salesRef: salesRef,
    referralToken: null,
    expectedBindingVersion: 1,
    clientRequestId: requestId('NF01', context.iteration, 'bind'),
  }));
  const data = v2ok(result, 'valid agent-code bind');
  const member = membershipOf(data.memberId);
  const bridge = rowOf('users', data.customerId);
  const account = rowOf('accounts', 'acct-new');
  assert(member && member.role === 'user' && member.tenantId === TENANT);
  assert(bridge && bridge.assignedSalesId === 'mem-sales' && bridge.assignedVia === 'referral');
  assert(account.userBinding && account.userBinding.tenantId === TENANT);
  assert.equal(subscription().activeMemberCount, 4);
  return { note: '代理码绑定成功；客户+业务归属+额度计数同步' };
}

async function scenarioInvalidAgentCode(context) {
  const seed = makeWorld();
  addDraftAccount(seed, 'acct-new');
  seed.agent_codes[0].expires_at = new Date(NOW - 1);
  const tokens = activate(seed);
  const beforeMembers = rows('tenant_memberships').length;
  const beforeCount = subscription().activeMemberCount;
  const result = await agentCode.main(event('bindV2', tokens['acct-new'], {
    publicCode: 'ABC123',
    referralToken: null,
    expectedBindingVersion: 1,
    clientRequestId: requestId('NF02', context.iteration, 'expired'),
  }));
  assert.equal(result.code, 'INVALID_PARAM');
  assert.equal(rows('tenant_memberships').length, beforeMembers);
  assert.equal(subscription().activeMemberCount, beforeCount);
  return { note: '过期代理码拒绝且成员/额度零写' };
}

async function scenarioQuotaBoundary(context) {
  const seed = makeWorld();
  const currentCount = 9;
  seed.tenant_subscriptions[0].memberLimit = 10;
  seed.tenant_subscriptions[0].activeMemberCount = currentCount;
  for (let i = seed.tenant_memberships.length; i < currentCount; i += 1) {
    seed.tenant_memberships.push({
      _id: 'mem-fill-' + i,
      memberId: 'mem-fill-' + i,
      accountId: 'acct-fill-' + i,
      tenantId: TENANT,
      role: 'user',
      isActive: true,
      version: 1,
    });
  }
  addDraftAccount(seed, 'acct-new-a');
  addDraftAccount(seed, 'acct-new-b');
  const tokens = activate(seed);
  const results = await Promise.all([
    agentCode.main(event('bindV2', tokens['acct-new-a'], {
      publicCode: 'ABC123', referralToken: null, expectedBindingVersion: 1,
      clientRequestId: requestId('NF03', context.iteration, 'bind-a'),
    })),
    agentCode.main(event('bindV2', tokens['acct-new-b'], {
      publicCode: 'ABC123', referralToken: null, expectedBindingVersion: 1,
      clientRequestId: requestId('NF03', context.iteration, 'bind-b'),
    })),
  ]);
  const okCount = results.filter(function (r) { return r.code === 0; }).length;
  const limitCount = results.filter(function (r) { return r.code === 'AGENT_MEMBER_LIMIT_REACHED'; }).length;
  if (okCount !== 1 || limitCount !== 1) {
    return {
      bug: {
        id: 'BUG-QUOTA-CONCURRENT-OVERSET',
        severity: 'P1',
        title: '最后一个会员额度被并发注册同时占用',
        evidence: {
          responses: results,
          configuredLimit: subscription().memberLimit,
          storedActiveMemberCount: subscription().activeMemberCount,
          membershipRows: rows('tenant_memberships').length,
        },
      },
    };
  }
  assert.equal(okCount, 1, json(results));
  assert.equal(limitCount, 1, json(results));
  assert.equal(subscription().activeMemberCount, currentCount + 1);
  assert.equal(rows('tenant_memberships').length, currentCount + 1);
  return { note: '仅剩1席并发注册：1成功/1额度拒绝，未超卖' };
}

async function scenarioIdentityRoleRace(context) {
  const seed = makeWorld();
  const userToken = seed.tokens.user;
  activate(seed);
  const beforeCount = subscription().activeMemberCount;
  h.setWX({ OPENID: 'openid-owner', APPID: 'simulation:app', ENV: 'mock' });
  const promoted = legacyOk(await userList.main({
    action: 'setRole',
    userId: 'u-user',
    role: 'staff',
  }), 'promote customer to staff');
  assert.equal(promoted.role, 'staff');
  assert.equal(membershipOf('mem-user').role, 'staff');
  assert.equal(rowOf('users', 'u-user').role, 'staff');
  assert.equal(subscription().activeMemberCount, beforeCount + 1);
  const stale = await oilRequest.main(event('createV2', userToken, {
    requestUnit: 'yuan',
    requestedAmountCents: 10000,
    clientRequestId: requestId('NF04', context.iteration, 'stale'),
  }));
  assert.equal(stale.code, 'CONTEXT_EXPIRED');
  assert.equal(rows('requests').length, 0);
  return { note: '后台客户转技术岗后旧上下文立即失效，额度只增1' };
}

async function scenarioCreateAccept(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const amount = 50000 + context.iteration * 100;
  const orderId = await createOrder(tokens, 'NF05', context.iteration, amount, 'main');
  await acceptOrder(tokens, orderId, 'NF05', context.iteration, 'main');
  const order = rowOf('requests', orderId);
  assert.equal(order.status, 'accepted');
  assert.equal(order.version, 2);
  assert.equal(order.status_logs.map(function (x) { return x.status; }).join(','), 'pending,accepted');
  return { note: '客户提交→后台接单，状态/版本/日志同步' };
}

async function scenarioCompleteConsistent(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const receivable = 80000 + context.iteration * 250;
  const paid = 50000 + context.iteration * 100;
  const orderId = await createOrder(tokens, 'NF06', context.iteration, receivable, 'main');
  await acceptOrder(tokens, orderId, 'NF06', context.iteration, 'main');
  const completed = await completeOrder(tokens, orderId, 'NF06', context.iteration, {
    receivableCents: receivable,
    paidCents: paid,
    actualLitres: 40 + context.iteration,
  }, 'main');
  const order = rowOf('requests', orderId);
  const record = rowOf('oil_records', completed.recordId);
  const summary = await mySummary(tokens.user);
  const customers = v2ok(await userList.main(event('customersV2', tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'customersV2');
  const customer = customers.items.filter(function (item) { return item.customerId === 'u-user'; })[0];
  assert.equal(order.status, 'done');
  assert.equal(order.confirmed, true);
  assert.equal(order.receivableAmountCents, receivable);
  assert.equal(order.paid_amount, paid / 100);
  assert.equal(order.debt_amount, (receivable - paid) / 100);
  assert.equal(record.confirmed, true);
  assert.equal(record.receivableAmountCents, receivable);
  assert.equal(record.debt_amount, (receivable - paid) / 100);
  assert.equal(summary.outstandingCents, receivable - paid);
  assert(customer && customer.currentDebtCents === receivable - paid);
  return { note: '订单确认状态、账单金额、客户欠款三面一致' };
}

async function scenarioAccountingMismatch(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const orderId = await createOrder(tokens, 'NF07', context.iteration, 100000, 'main');
  await acceptOrder(tokens, orderId, 'NF07', context.iteration, 'main');
  const before = json({
    requests: rows('requests'),
    oil_records: rows('oil_records'),
    request_keys: rows('request_keys'),
  });
  const debtMismatch = await oilRecord.main(event('completeV2', tokens.owner, {
    orderId: orderId,
    expectedVersion: 2,
    receivableAmountCents: 100000,
    paidAmountCents: 50000,
    debtAmountCents: 60000,
    actualLitres: 50,
    actualPaymentMethods: ['cash'],
    clientRequestId: requestId('NF07', context.iteration, 'debt'),
  }));
  assert.equal(debtMismatch.code, 'INVALID_PARAM');
  const overpay = await oilRecord.main(event('completeV2', tokens.owner, {
    orderId: orderId,
    expectedVersion: 2,
    receivableAmountCents: 50000,
    paidAmountCents: 50001,
    actualLitres: 50,
    actualPaymentMethods: ['cash'],
    clientRequestId: requestId('NF07', context.iteration, 'over'),
  }));
  assert.equal(overpay.code, 'OVERPAYMENT_NOT_ALLOWED');
  assert.equal(json({
    requests: rows('requests'),
    oil_records: rows('oil_records'),
    request_keys: rows('request_keys'),
  }), before);
  return { note: '完成金额不一致/超收均拒绝，订单/账单/幂等键零写' };
}

async function scenarioDoneBypass(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const orderId = await createOrder(tokens, 'NF08', context.iteration, 70000, 'main');
  await acceptOrder(tokens, orderId, 'NF08', context.iteration, 'main');
  const direct = await oilRequest.main(event('updateStatus', tokens.owner, {
    requestId: orderId,
    status: 'done',
    expectedVersion: 2,
    note: '绕过完成记账',
    clientRequestId: requestId('NF08', context.iteration, 'direct-done'),
  }));
  const order = rowOf('requests', orderId);
  const recordCount = rows('oil_records').length;
  if (direct.code === 0 && order.status === 'done' && recordCount === 0) {
    return {
      bug: {
        id: 'BUG-ORDER-DONE-BYPASS',
        severity: 'P1',
        title: 'updateStatus 可直接把已接订单改成已完成，绕过 completeV2 记账',
        evidence: {
          responseCode: direct.code,
          orderStatus: order.status,
          orderVersion: order.version,
          oilRecordCount: recordCount,
        },
      },
    };
  }
  return { note: '已完成状态仍被记账入口独占' };
}

async function scenarioTerminateCompleted(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const orderId = await createOrder(tokens, 'NF09', context.iteration, 90000, 'main');
  await acceptOrder(tokens, orderId, 'NF09', context.iteration, 'main');
  const completed = await completeOrder(tokens, orderId, 'NF09', context.iteration, {
    receivableCents: 90000,
    paidCents: 50000,
    actualLitres: 45,
  }, 'main');
  const detailBefore = v2ok(await oilRequest.main(event('detailV2', tokens.owner, {
    orderId: orderId,
  })), 'detail before terminate');
  const terminated = await oilRequest.main(event('updateStatus', tokens.owner, {
    requestId: orderId,
    status: 'terminated',
    expectedVersion: detailBefore.version,
    note: '并发/异常终止',
    clientRequestId: requestId('NF09', context.iteration, 'terminate'),
  }));
  assert.equal(terminated.code, 'CORRECTION_REQUIRED');
  const voided = v2ok(await oilRecord.main(event('voidCompletedV2', tokens.owner, {
    orderId: orderId,
    expectedOrderVersion: detailBefore.version,
    expectedRecordVersion: detailBefore.recordVersion,
    note: '完成单冲账',
    clientRequestId: requestId('NF09', context.iteration, 'void-completed'),
  })), 'voidCompletedV2');
  const order = rowOf('requests', orderId);
  const record = rowOf('oil_records', completed.recordId);
  const summary = await mySummary(tokens.user);
  assert.equal(detailBefore.capabilities.canTerminate, false);
  assert.equal(detailBefore.capabilities.canVoidCompleted, true);
  assert.equal(voided.accountingVoided, true);
  assert.equal(order.status, 'terminated');
  assert.equal(record.deleted, true);
  assert.equal(summary.outstandingCents, 0);
  return { note: '旧状态终止被拒；完成冲账原子软删账单并归零消费/欠款' };
}

async function scenarioConcurrentCorrection(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const receivable = 100000;
  const initialPaid = 50000;
  const orderId = await createOrder(tokens, 'NF10', context.iteration, receivable, 'main');
  await acceptOrder(tokens, orderId, 'NF10', context.iteration, 'main');
  const completed = await completeOrder(tokens, orderId, 'NF10', context.iteration, {
    receivableCents: receivable,
    paidCents: initialPaid,
    actualLitres: 50,
  }, 'main');
  const paidA = 55000;
  const paidB = 60000;
  const results = await Promise.all([
    ledgerList.main(event('correctRecord', tokens.owner, {
      bookId: WORK,
      recordRef: { source: 'oil_record', id: completed.recordId },
      expectedVersion: 1,
      patch: { paidAmountCents: paidA },
      clientRequestId: requestId('NF10', context.iteration, 'correct-a'),
    })),
    ledgerList.main(event('correctRecord', tokens.owner, {
      bookId: WORK,
      recordRef: { source: 'oil_record', id: completed.recordId },
      expectedVersion: 1,
      patch: { paidAmountCents: paidB },
      clientRequestId: requestId('NF10', context.iteration, 'correct-b'),
    })),
  ]);
  const success = results.filter(function (result) { return result.code === 0; });
  assert.equal(success.length, 1, json(results));
  assert.equal(results.filter(function (result) { return result.code === 'AMENDMENT_STALE'; }).length, 1, json(results));
  const record = rowOf('oil_records', completed.recordId);
  const order = rowOf('requests', orderId);
  const expectedPaidCents = Math.round(Number(record.paid_amount) * 100);
  assert(expectedPaidCents === paidA || expectedPaidCents === paidB);
  assert.equal(order.paid_amount, record.paid_amount);
  assert.equal(order.debt_amount, record.debt_amount);
  const summary = await mySummary(tokens.user);
  assert.equal(summary.outstandingCents, receivable - expectedPaidCents);
  assert.equal(rows('ledger_amendments').length, 0);
  return { note: '同版本双更正：仅1笔提交，订单镜像与客户欠款取同一胜者' };
}

async function scenarioDebtThresholds(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const targets = [99900, 100000, 100001, 250000];
  const debt = targets[context.iteration % targets.length];
  const paid = debt >= 250000 ? 0 : 1000;
  const receivable = paid + debt;
  const orderId = await createOrder(tokens, 'NF11', context.iteration, receivable, 'main');
  await acceptOrder(tokens, orderId, 'NF11', context.iteration, 'main');
  await completeOrder(tokens, orderId, 'NF11', context.iteration, {
    receivableCents: receivable,
    paidCents: paid,
    actualLitres: 60,
  }, 'main');
  const summary = await mySummary(tokens.user);
  assert.equal(summary.outstandingCents, debt);
  assert.equal(summary.reviewLimitCents, 100000);
  assert.equal(summary.hardLimitCents, 250000);
  const action = debt >= summary.hardLimitCents ? 'blocked'
    : debt > summary.reviewLimitCents ? 'review' : 'continue';
  const expected = debt >= 250000 ? 'blocked'
    : debt > 100000 ? 'review' : 'continue';
  assert.equal(action, expected);
  return { note: '欠款' + debt + '分→' + action + '，完成订单与客户汇总同步' };
}

async function scenarioOilReminderConcurrency(context) {
  const sendDelays = 8;
  let sends = 0;
  const originalOpenapi = h.cloud.openapi;
  process.env.OIL_REMINDER_ENABLED = '1';
  process.env.OIL_REMINDER_TEMPLATE_ID = 'simulation-template';
  h.cloud.openapi = {
    subscribeMessage: {
      send: async function () {
        await new Promise(function (resolve) { setTimeout(resolve, sendDelays); });
        sends += 1;
        return { errCode: 0 };
      },
    },
  };
  const records = [];
  for (let i = 0; i < 5; i += 1) {
    records.push({
      _id: 'oil-sim-' + context.iteration + '-' + i,
      tenant_id: TENANT,
      user_openid: 'openid-user',
      actualLitres: i === 0 ? 80 : 60,
      confirmed: true,
      deleted: false,
      recorded_at: new Date(NOW - (6 - i) * 86400000),
    });
  }
  h.mock.reset({
    oil_reminder_profiles: [{
      _id: 'oilrem_simulation', tenantId: TENANT, userOpenid: 'openid-user',
      enabled: true, deleted: false, authorizationState: 'accepted',
      createdAt: NOW - 10 * 86400000, updatedAt: NOW - 10 * 86400000,
    }],
    oil_records: records,
  });
  let summaries;
  const logger = console.log;
  console.log = function () {};
  try {
    summaries = await Promise.all([oilReminder.main(), oilReminder.main()]);
  } finally {
    console.log = logger;
    if (originalOpenapi === undefined) delete h.cloud.openapi;
    else h.cloud.openapi = originalOpenapi;
    delete process.env.OIL_REMINDER_ENABLED;
    delete process.env.OIL_REMINDER_TEMPLATE_ID;
  }
  if (sends > 1) {
    return {
      bug: {
        id: 'BUG-OIL-REMINDER-DUPLICATE',
        severity: 'P2',
        title: '油量提醒两个执行实例并发运行时会给同一客户重复发送',
        evidence: {
          sends: sends,
          summaries: summaries,
          lastNotifiedOrderId: (rows('oil_reminder_profiles')[0] || {}).lastNotifiedOrderId || null,
        },
      },
    };
  }
  return { note: '并发提醒只发送1次' };
}

async function probeReservedCouponOmission(context) {
  const seed = makeWorld();
  const orderId = 'o-coupon-' + context.iteration;
  const couponId = 'cp-' + context.iteration;
  seed.requests.push({
    _id: orderId,
    tenant_id: TENANT,
    user_openid: 'openid-user',
    accountId: 'acct-user',
    customerId: 'u-user',
    couponId: couponId,
    couponState: 'reserved',
    status: 'accepted',
    version: 1,
    status_logs: [],
    requestUnit: 'yuan',
    requestedAmountCents: 100000,
    deleted: false,
  });
  seed.coupons.push({
    _id: couponId,
    tenantId: TENANT,
    customerId: 'u-user',
    status: 'reserved',
    reservedOrderId: orderId,
    faceValueCents: 5000,
    version: 1,
    validUntilExclusive: new Date(NOW + 86400000).toISOString(),
    deleted: false,
  });
  const tokens = activate(seed);
  const result = await oilRecord.main(event('completeV2', tokens.owner, {
    orderId: orderId,
    expectedVersion: 1,
    receivableAmountCents: 100000,
    paidAmountCents: 95000,
    actualLitres: 50,
    actualPaymentMethods: ['cash'],
    clientRequestId: requestId('SP01', context.iteration, 'omit-coupon'),
  }));
  const coupon = rowOf('coupons', couponId);
  const order = rowOf('requests', orderId);
  if (result.code === 0 && coupon.status === 'reserved' && order.status === 'done') {
    return {
      bug: {
        id: 'BUG-RESERVED-COUPON-STRANDED',
        severity: 'P2',
        title: '带预留电子券的订单在客户端漏传券类型后仍可完成，券永久停在 reserved',
        evidence: {
          responseCode: result.code,
          orderStatus: order.status,
          couponStatus: coupon.status,
          couponReservedOrderId: coupon.reservedOrderId,
          couponAmountCents: result.data.couponAmountCents,
          debtAmountCents: result.data.debtAmountCents,
        },
      },
    };
  }
  return { note: '预留券完成路径未形成永久孤儿' };
}

async function probeConcurrentCreateIdempotency(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const clientRequestId = requestId('SP02', context.iteration, 'same-create');
  const amountA = 10000 + context.iteration;
  const amountB = 20000 + context.iteration;
  const makeEvent = function (amount) {
    return event('createV2', tokens.user, {
      requestUnit: 'yuan',
      requestedAmountCents: amount,
      clientRequestId: clientRequestId,
    });
  };
  const results = await Promise.all([
    oilRequest.main(makeEvent(amountA)),
    oilRequest.main(makeEvent(amountB)),
  ]);
  const success = results.filter(function (r) { return r.code === 0; });
  const conflicts = results.filter(function (r) { return r.code === 'IDEMPOTENCY_CONFLICT'; });
  const order = rows('requests')[0] || null;
  if (success.length > 1 || conflicts.length !== 1) {
    return {
      bug: {
        id: 'BUG-CREATE-IDEMPOTENCY-RACE',
        severity: 'P2',
        title: '同一 clientRequestId 的并发提交使用不同金额时，两次都成功并由后写覆盖',
        evidence: {
          responseCodes: results.map(function (r) { return r.code; }),
          finalRequestedAmountCents: order && order.requestedAmountCents,
          attemptedAmounts: [amountA, amountB],
          requestKeyCount: rows('request_keys').filter(function (r) {
            return r.clientRequestId === clientRequestId;
          }).length,
        },
      },
    };
  }
  return { note: '不同载荷使用同一请求ID时仅一个成功' };
}

async function probeConcurrentStatusIdempotency(context) {
  const seed = makeWorld();
  const tokens = activate(seed);
  const orderId = await createOrder(tokens, 'SP03', context.iteration, 90000, 'main');
  await acceptOrder(tokens, orderId, 'SP03', context.iteration, 'main');
  const clientRequestId = requestId('SP03', context.iteration, 'same-status');
  const makeEvent = function (status) {
    return event('updateStatus', tokens.owner, {
      requestId: orderId,
      status: status,
      expectedVersion: 2,
      note: status,
      clientRequestId: clientRequestId,
    });
  };
  const results = await Promise.all([
    oilRequest.main(makeEvent('cancelled')),
    oilRequest.main(makeEvent('terminated')),
  ]);
  const success = results.filter(function (r) { return r.code === 0; });
  const conflicts = results.filter(function (r) { return r.code === 'IDEMPOTENCY_CONFLICT'; });
  const order = rowOf('requests', orderId);
  if (success.length > 1 || conflicts.length !== 1) {
    return {
      bug: {
        id: 'BUG-STATUS-IDEMPOTENCY-RACE',
        severity: 'P2',
        title: '同一订单的并发状态请求共用 clientRequestId 但载荷不同，两次都成功',
        evidence: {
          responseCodes: results.map(function (r) { return r.code; }),
          finalStatus: order.status,
          finalVersion: order.version,
          finalLogCount: (order.status_logs || []).length,
          requestKeyCount: rows('request_keys').filter(function (r) {
            return r.clientRequestId === clientRequestId;
          }).length,
        },
      },
    };
  }
  return { note: '不同状态载荷使用同一请求ID时仅一个成功' };
}

const SCENARIOS = [
  { id: 'NF01', title: '客户用有效代理码注册并绑定业务员', run: scenarioValidAgentCode },
  { id: 'NF02', title: '过期代理码注册失败且零写', run: scenarioInvalidAgentCode },
  { id: 'NF03', title: '仅剩一个会员额度时双客户并发注册', run: scenarioQuotaBoundary },
  { id: 'NF04', title: '手动身份上下文与后台客户转岗位竞争', run: scenarioIdentityRoleRace },
  { id: 'NF05', title: '客户提交订单并后台接单', run: scenarioCreateAccept },
  { id: 'NF06', title: '完成订单并记账，订单/客户欠款同步', run: scenarioCompleteConsistent },
  { id: 'NF07', title: '完成金额不一致与超收整体拒绝', run: scenarioAccountingMismatch },
  { id: 'NF08', title: '禁止绕过完成记账直接把订单改完成', run: scenarioDoneBypass },
  { id: 'NF09', title: '已完成订单不得终止成账单/欠款孤儿', run: scenarioTerminateCompleted },
  { id: 'NF10', title: '同一账单并发更正且订单镜像不半写', run: scenarioConcurrentCorrection },
  { id: 'NF11', title: '客户欠款1000/2500阈值与汇总同步', run: scenarioDebtThresholds },
  { id: 'NF12', title: '油量提醒并发执行幂等', run: scenarioOilReminderConcurrency },
];

const SUPPLEMENTAL_PROBES = [
  { id: 'SP01', title: '预留电子券漏传券类型', run: probeReservedCouponOmission },
  { id: 'SP02', title: 'createV2 并发幂等冲突', run: probeConcurrentCreateIdempotency },
  { id: 'SP03', title: 'updateStatus 并发幂等冲突', run: probeConcurrentStatusIdempotency },
];

async function main() {
  const findings = new Map();
  async function runGroup(definitions, label) {
    const scenarioResults = [];
    let passCount = 0;
    let bugCount = 0;
    let harnessErrorCount = 0;
    teeLog(label + ': ' + definitions.length + ' groups x ' + ITERATIONS + ' iterations');
    for (const scenario of definitions) {
      const iterations = [];
      for (let iteration = 1; iteration <= ITERATIONS; iteration += 1) {
        try {
          const outcome = await scenario.run({
            iteration,
            rand: randomSeries(20261128 + iteration * 97 + scenario.id.charCodeAt(3)),
          });
          if (outcome && outcome.bug) {
            bugCount += 1;
            const prior = findings.get(outcome.bug.id) || Object.assign({}, outcome.bug, {
              occurrences: 0,
              firstScenario: scenario.id,
              firstIteration: iteration,
            });
            prior.occurrences += 1;
            findings.set(outcome.bug.id, prior);
            iterations.push({
              iteration,
              status: 'BUG',
              bugId: outcome.bug.id,
              evidence: outcome.bug.evidence,
            });
            teeLog(scenario.id + ' #' + String(iteration).padStart(2, '0') +
              ' BUG ' + outcome.bug.id + ' ' + json(outcome.bug.evidence));
          } else {
            passCount += 1;
            iterations.push({ iteration, status: 'PASS', note: outcome && outcome.note || '' });
            teeLog(scenario.id + ' #' + String(iteration).padStart(2, '0') +
              ' PASS ' + (outcome && outcome.note || ''));
          }
        } catch (error) {
          harnessErrorCount += 1;
          iterations.push({
            iteration,
            status: 'ERROR',
            error: String(error && error.stack || error),
          });
          teeLog(scenario.id + ' #' + String(iteration).padStart(2, '0') +
            ' ERROR ' + String(error && error.message || error));
        }
      }
      scenarioResults.push({
        id: scenario.id,
        title: scenario.title,
        pass: iterations.filter(function (x) { return x.status === 'PASS'; }).length,
        bug: iterations.filter(function (x) { return x.status === 'BUG'; }).length,
        error: iterations.filter(function (x) { return x.status === 'ERROR'; }).length,
        iterations: iterations,
      });
      const summary = scenarioResults[scenarioResults.length - 1];
      teeLog(scenario.id + ' SUMMARY pass=' + summary.pass + ' bug=' + summary.bug +
        ' error=' + summary.error);
    }
    return {
      scenarioResults: scenarioResults,
      passCount: passCount,
      bugCount: bugCount,
      harnessErrorCount: harnessErrorCount,
    };
  }

  const primary = await runGroup(SCENARIOS, 'PRIMARY');
  const supplemental = await runGroup(SUPPLEMENTAL_PROBES, 'SUPPLEMENTAL');
  const passCount = primary.passCount + supplemental.passCount;
  const bugCount = primary.bugCount + supplemental.bugCount;
  const harnessErrorCount = primary.harnessErrorCount + supplemental.harnessErrorCount;

  const distinctFindings = Array.from(findings.values());
  teeLog('');
  teeLog('TOTAL journeys=' + ((SCENARIOS.length + SUPPLEMENTAL_PROBES.length) * ITERATIONS) +
    ' pass=' + passCount + ' bug=' + bugCount +
    ' harnessError=' + harnessErrorCount + ' distinctFindings=' + distinctFindings.length);
  for (const finding of distinctFindings) {
    teeLog('FINDING ' + finding.id + ' [' + finding.severity + '] ' + finding.title +
      ' occurrences=' + finding.occurrences);
  }
  teeLog('LIMIT: mock DB only; real MVCC/cloud/timer overlap/subscribe delivery/device/C-review NOT_RUN.');

  const report = {
    contractRevision: 'normal-flow-simulation/v1',
    executedAt: new Date(NOW).toISOString(),
    iterationsPerScenario: ITERATIONS,
    totalPrimaryJourneys: SCENARIOS.length * ITERATIONS,
    totalSupplementalJourneys: SUPPLEMENTAL_PROBES.length * ITERATIONS,
    totalJourneys: (SCENARIOS.length + SUPPLEMENTAL_PROBES.length) * ITERATIONS,
    passJourneys: passCount,
    bugJourneys: bugCount,
    harnessErrorJourneys: harnessErrorCount,
    scenarios: primary.scenarioResults,
    supplementalProbes: supplemental.scenarioResults,
    distinctFindings: distinctFindings,
    staticRisks: [{
      id: 'RISK-OIL-REMINDER-1000-CAP',
      severity: 'P2',
      title: '油量提醒只读取前1000个启用档案，没有分页，超过部分会静默漏发',
      source: 'cloudfunctions/oilReminder/index.js:86-87',
      status: 'SOURCE_CONFIRMED_RUNTIME_NOT_RUN',
    }, {
      id: 'RISK-OIL-REMINDER-SERIAL-TIMEOUT',
      severity: 'P2',
      title: '提醒循环串行发送，配置20秒超时时大批量可能提前结束',
      source: 'cloudfunctions/oilReminder/index.js:89-108; cloudbaserc.json:20-24',
      status: 'NOT_MEASURED',
    }],
    limits: [
      'in-memory database substitute only',
      'real CloudBase MVCC and write-conflict retry NOT_RUN',
      'deployed source readback NOT_RUN',
      'subscribe-message real delivery and timer overlap NOT_RUN',
      'WeChat simulator and Android/iPhone NOT_RUN',
      'independent C review NOT_RUN',
    ],
  };

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const reportPath = path.join(REPORT_DIR, 'report.json');
  const logPath = path.join(REPORT_DIR, 'run.log');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  fs.writeFileSync(logPath, logs.join('\n') + '\n', 'utf8');
  teeLog('REPORT ' + reportPath);
  teeLog('LOG ' + logPath);

  process.exitCode = harnessErrorCount ? 1 : (bugCount ? 2 : 0);
}

module.exports = {
  SCENARIOS,
  makeWorld,
  addDraftAccount,
  activate,
  scenarioQuotaBoundary,
  createOrder,
  acceptOrder,
  completeOrder,
  requestId,
  rowOf,
  rows,
  subscription,
};

if (require.main === module) {
  console.log = teeLog;
  main().catch(function (error) {
    console.error(error && error.stack || error);
    process.exitCode = 1;
  });
}
