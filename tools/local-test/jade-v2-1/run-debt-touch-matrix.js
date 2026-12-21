'use strict';

/**
 * R9 debt revision touch matrix.
 *
 * LIMIT: in-memory CloudBase substitute. It proves handler wiring and rollback
 * behavior, not real CloudBase MVCC, deployed bytes, WeChat, or device behavior.
 */

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const h = require('./run-membership-sync');
const nf = require('./run-normal-flow-12');
const debtState = require(path.join(ROOT, 'cloudfunctions/userList/lib/debt-state'));
const ledgerList = require(path.join(ROOT, 'cloudfunctions/ledgerList'));
const oilRecord = require(path.join(ROOT, 'cloudfunctions/oilRecord'));
const oilRequest = require(path.join(ROOT, 'cloudfunctions/oilRequest'));
const userList = require(path.join(ROOT, 'cloudfunctions/userList'));

const TENANT = 'tenant-flow-sim';
const WORK_ID = 'work:' + TENANT;
const OPENID_USER = 'openid-user';
const OUTPUT_DIR = path.join(ROOT, 'output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B02');
const cases = [];

function event(action, token, extra) {
  return Object.assign({ action: action, schemaVersion: 2, contextToken: token }, extra || {});
}

function requestId(prefix, suffix) {
  return ('r9-' + prefix + '-' + suffix + '-20261129abcd').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
}

function v2ok(result, label) {
  assert.equal(result && result.code, 0, label + ': ' + JSON.stringify(result));
  return result.data;
}

function legacyOk(result, label) {
  assert.equal(result && result.ok, true, label + ': ' + JSON.stringify(result));
  return result.data;
}

async function revision() {
  return (await debtState.readDebtState(h.db, TENANT, OPENID_USER)).revision;
}

function setOwner() {
  h.setWX({ OPENID: 'openid-owner', APPID: 'r9-matrix', ENV: 'offline-only' });
}

function setStaff() {
  h.setWX({ OPENID: 'openid-staff', APPID: 'r9-matrix', ENV: 'offline-only' });
}

function freshWorld() {
  const seed = nf.makeWorld();
  const tokens = nf.activate(seed);
  setOwner();
  return { seed: seed, tokens: tokens };
}

async function acceptedOrder(tokens, label, amountCents) {
  const orderId = await nf.createOrder(tokens, 'D05', 1, amountCents, label);
  await nf.acceptOrder(tokens, orderId, 'D05', 1, label);
  return orderId;
}

async function completedDebtOrder(tokens, label, paidCents) {
  const orderId = await acceptedOrder(tokens, label, 100000);
  const completed = await nf.completeOrder(tokens, orderId, 'D05', 1, {
    receivableCents: 100000,
    paidCents: paidCents,
    actualLitres: 50,
  }, label);
  return { orderId: orderId, completed: completed };
}

async function detailOf(orderId, token) {
  return v2ok(await oilRequest.main(event('detailV2', token, { orderId: orderId })), 'detailV2');
}

async function runCase(id, title, fn) {
  try {
    const evidence = await fn();
    cases.push({ id: id, title: title, status: 'PASS', evidence: evidence || null });
    console.log('PASS ' + id + ' ' + title);
  } catch (error) {
    cases.push({
      id: id,
      title: title,
      status: 'FAIL',
      error: String(error && error.stack || error),
    });
    console.log('FAIL ' + id + ' ' + title + ' :: ' + String(error && error.message || error));
  }
}

async function main() {
  const startedAt = Date.now();

  await runCase('R9-D05-01', 'completeV2确认欠款后revision+1', async function () {
    const world = freshWorld();
    const before = await revision();
    const done = await completedDebtOrder(world.tokens, 'complete', 40000);
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(done.completed.debtAmountCents, 60000);
    return { before: before, after: after, recordId: done.completed.recordId };
  });

  await runCase('R9-D05-02', 'voidCompletedV2作废已确认主账后revision+1', async function () {
    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'void', 40000);
    const detail = await detailOf(done.orderId, world.tokens.owner);
    const before = await revision();
    const result = v2ok(await oilRecord.main(event('voidCompletedV2', world.tokens.owner, {
      orderId: done.orderId,
      expectedOrderVersion: detail.version,
      expectedRecordVersion: detail.recordVersion,
      note: 'R9矩阵冲账',
      clientRequestId: requestId('void', 'a'),
    })), 'voidCompletedV2');
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(result.debtRevision, after);
    return { before: before, after: after };
  });

  await runCase('R9-D05-03', 'correctRecord改实收后revision+1', async function () {
    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'paid', 40000);
    const detail = await detailOf(done.orderId, world.tokens.owner);
    const before = await revision();
    const result = v2ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: { source: 'oil_record', id: done.completed.recordId },
      expectedVersion: detail.recordVersion,
      patch: { paidAmountCents: 50000 },
      clientRequestId: requestId('paid', 'a'),
    })), 'correctRecord paid');
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(result.recordVersion, detail.recordVersion + 1);
    return { before: before, after: after };
  });

  await runCase('R9-D05-04', 'correctRecord改应收/欠款后revision+1', async function () {
    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'debt', 40000);
    const detail = await detailOf(done.orderId, world.tokens.owner);
    const before = await revision();
    v2ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: { source: 'oil_record', id: done.completed.recordId },
      expectedVersion: detail.recordVersion,
      patch: { debtAmountCents: 70000 },
      clientRequestId: requestId('debt', 'a'),
    })), 'correctRecord debt');
    const after = await revision();
    assert.equal(after, before + 1);
    return { before: before, after: after };
  });

  await runCase('R9-D05-05', 'confirmRecordV2待确认转已确认后revision+1', async function () {
    const world = freshWorld();
    const orderId = await acceptedOrder(world.tokens, 'confirmv2', 100000);
    const completed = v2ok(await oilRecord.main(event('completeV2', world.tokens.staff, {
      orderId: orderId,
      expectedVersion: 2,
      receivableAmountCents: 100000,
      paidAmountCents: 40000,
      actualLitres: 50,
      actualPaymentMethods: ['cash'],
      clientRequestId: requestId('confirmv2', 'staff'),
    })), 'completeV2 staff');
    assert.equal(completed.confirmed, false);
    const before = await revision();
    const result = v2ok(await userList.main(event('confirmRecordV2', world.tokens.owner, {
      recordId: completed.recordId,
      expectedVersion: 1,
      clientRequestId: requestId('confirmv2', 'a'),
    })), 'confirmRecordV2');
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(result.debtRevision, after);
    return { before: before, after: after };
  });

  await runCase('R9-D05-06', 'legacy confirmRecord确认欠款后revision+1', async function () {
    const world = freshWorld();
    setStaff();
    const added = legacyOk(await oilRecord.main({
      action: 'add',
      userId: 'u-user',
      amount: 10,
      paidAmount: 0,
      debtAmount: 50,
      payMethod: 'credit',
    }), 'legacy add for confirm');
    assert.equal(added.confirmed, false);
    setOwner();
    const before = await revision();
    legacyOk(await userList.main({ action: 'confirmRecord', recordId: added.recordId }), 'legacy confirmRecord');
    const after = await revision();
    assert.equal(after, before + 1);
    return { before: before, after: after };
  });

  await runCase('R9-D05-07', 'legacy oilRecord.add直接确认欠款后revision+1', async function () {
    const world = freshWorld();
    const before = await revision();
    const added = legacyOk(await oilRecord.main({
      action: 'add',
      userId: 'u-user',
      amount: 10,
      paidAmount: 0,
      debtAmount: 50,
      payMethod: 'credit',
    }), 'legacy add debt');
    const after = await revision();
    assert.equal(added.confirmed, true);
    assert.equal(after, before + 1);
    return { before: before, after: after };
  });

  await runCase('R9-D05-08', '订单关联主账拒绝单删；无关联旧记录软删后revision+1', async function () {
    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'remove', 40000);
    const before = await revision();
    const remove = id => ledgerList.main(event('remove', world.tokens.owner, {
      source: 'oil_record', id, bookId: WORK_ID, clientRequestId: requestId('remove', id),
    }));
    assert.equal((await remove(done.completed.recordId)).code, 'LINKED_ENTRY_READ_ONLY');
    assert.equal(await revision(), before);
    await h.db.collection('oil_records').doc('old-standalone').set({ data: {
      tenant_id: TENANT, user_openid: OPENID_USER, confirmed: true, deleted: false,
      recorded_at: new Date(), debt_amount: 20,
    } });
    const result = v2ok(await remove('old-standalone'), 'remove standalone');
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(result.debtRevision, after);
    return { before: before, after: after };
  });

  await runCase('R9-D05-09', 'correctRecord改结清收入时revision+1', async function () {
    const world = freshWorld();
    await h.db.collection('oil_records').doc('r9-debt-row').set({
      data: {
        tenant_id: TENANT,
        user_openid: OPENID_USER,
        paid_amount: 0,
        debt_amount: 100,
        confirmed: true,
        deleted: false,
        recorded_at: new Date(Date.now()),
      },
    });
    setOwner();
    const settled = legacyOk(await userList.main({ action: 'settleDebt', userId: 'u-user' }), 'settle before correction');
    const before = await revision();
    const ledgerRef = { source: 'ledger_entry', id: settled.ledgerId };
    v2ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: ledgerRef,
      expectedVersion: 1,
      patch: { amountCents: 8000 },
      clientRequestId: requestId('settlement', 'a'),
    })), 'correct debt settlement');
    const after = await revision();
    assert.equal(after, before + 1);
    assert.equal(Number(h.mock.snapshot('users').find(function (row) { return row._id === 'u-user'; }).debt_settled_total), 80);
    return { before: before, after: after };
  });

  await runCase('R9-D05-10', '纯分类/备注不递增revision', async function () {
    freshWorld();
    setStaff();
    const pending = legacyOk(await oilRecord.main({
      action: 'add',
      userId: 'u-user',
      amount: 10,
      paidAmount: 0,
      debtAmount: 50,
      payMethod: 'credit',
    }), 'pending add');
    setOwner();
    const pendingBefore = await revision();
    legacyOk(await oilRecord.main({
      action: 'updateLedgerMeta',
      recordId: pending.recordId,
      categoryKey: 'reimbursement',
      categoryText: '报销',
      remark: '纯备注',
    }), 'updateLedgerMeta');
    const pendingAfter = await revision();
    assert.equal(pendingAfter, pendingBefore);

    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'meta', 40000);
    const detail = await detailOf(done.orderId, world.tokens.owner);
    const confirmedBefore = await revision();
    v2ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: { source: 'oil_record', id: done.completed.recordId },
      expectedVersion: detail.recordVersion,
      patch: { category: { key: 'reimbursement', text: '报销' }, remark: '纯备注' },
      clientRequestId: requestId('meta', 'a'),
    })), 'correctRecord metadata');
    const confirmedAfter = await revision();
    assert.equal(confirmedAfter, confirmedBefore);
    return {
      pendingLegacy: { before: pendingBefore, after: pendingAfter },
      confirmedCorrection: { before: confirmedBefore, after: confirmedAfter },
    };
  });

  await runCase('R9-D05-11', '纯升数更正不递增revision', async function () {
    const world = freshWorld();
    const done = await completedDebtOrder(world.tokens, 'litres', 40000);
    const detail = await detailOf(done.orderId, world.tokens.owner);
    const before = await revision();
    v2ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: { source: 'oil_record', id: done.completed.recordId },
      expectedVersion: detail.recordVersion,
      patch: { actualLitres: 51 },
      clientRequestId: requestId('litres', 'a'),
    })), 'correct litres');
    const after = await revision();
    assert.equal(after, before);
    return { before: before, after: after };
  });

  await runCase('R9-D05-12', '当前源码无legacy oilRecord.updateRecord入口且零写', async function () {
    const world = freshWorld();
    const beforeRows = JSON.stringify(h.mock.snapshot('oil_records'));
    const before = await revision();
    setOwner();
    const result = await oilRecord.main({ action: 'updateRecord', recordId: 'missing' });
    const after = await revision();
    assert.equal(result.code, 'INVALID_PARAM');
    assert.equal(JSON.stringify(h.mock.snapshot('oil_records')), beforeRows);
    assert.equal(after, before);
    return { currentActionExposed: false, code: result.code, before: before, after: after };
  });

  const pass = cases.filter(function (row) { return row.status === 'PASS'; }).length;
  const fail = cases.length - pass;
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'test-results.json'), JSON.stringify({
    suite: 'R9-DEBT-TOUCH-MATRIX',
    executedAt: new Date().toISOString(),
    elapsedMs: Date.now() - startedAt,
    pass: pass,
    fail: fail,
    cases: cases,
    limits: [
      'in-memory CloudBase substitute only',
      'real CloudBase MVCC NOT_RUN',
      'deployment/readback NOT_RUN',
      'WeChat/device/C-review NOT_RUN',
    ],
  }, null, 2) + '\n', 'utf8');
  console.log('R9-DEBT-TOUCH-MATRIX PASS=' + pass + ' FAIL=' + fail + ' (total ' + cases.length + ')');
  process.exitCode = fail ? 1 : 0;
}

main().catch(function (error) {
  console.error(error && error.stack || error);
  process.exitCode = 1;
});
