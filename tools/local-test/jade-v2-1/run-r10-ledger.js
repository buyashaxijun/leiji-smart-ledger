'use strict';
// Offline only. Use the same synthetic tenant and fake SDK as the R9 suites.
const assert = require('node:assert/strict');
const h = require('./run-membership-sync');
const nf = require('./run-normal-flow-12');
const ledger = require('../../../cloudfunctions/ledgerList');
const user = require('../../../cloudfunctions/userList');
const record = require('../../../cloudfunctions/oilRecord');
const request = require('../../../cloudfunctions/oilRequest');
const tenant = 'tenant-flow-sim';
const owner = { OPENID: 'openid-owner', APPID: 'offline', ENV: 'offline-only' };
let tokens;

function reset(seed = nf.makeWorld()) {
  tokens = nf.activate(seed);
  h.setWX(owner);
}

function event(action, extra, contextToken = tokens.owner) {
  return { schemaVersion: 2, contextToken, action, ...extra };
}

function ok(result) {
  assert.equal(result.code, 0, result.message || String(result.code));
  return result.data;
}

async function add(label, paidCents = 40000) {
  const orderId = await nf.createOrder(tokens, 'D05', 1, 100000, label);
  await nf.acceptOrder(tokens, orderId, 'D05', 1, label);
  const { recordId, debtAmountCents } = await nf.completeOrder(tokens, orderId, 'D05', 1, {
    receivableCents: 100000, paidCents, actualLitres: 50,
  }, label);
  assert.equal(debtAmountCents, 100000 - paidCents);
  return { orderId, recordId };
}

async function summary() {
  return ok(await record.main(event('mySummary', {}, tokens.user))).outstandingCents / 100;
}

const settleRequest = { action: 'settleDebt', userId: 'u-user' };
async function settle() {
  const result = await user.main(settleRequest);
  assert.equal(result.ok, true, result.code);
  return result.data;
}

const paid = () => nf.rowOf('users', 'u-user').debt_settled_total;
const amounts = () => nf.rows('ledger_entries')
  .filter(row => !row.deleted && row.source_type === 'debt_settlement').map(row => row.amount);

async function correction() {
  reset();
  await add('first');
  const first = await settle();
  assert.equal(first.cleared, 600);
  ok(await ledger.main(event('correctRecord', {
    bookId: 'work:' + tenant, recordRef: { source: 'ledger_entry', id: first.ledgerId },
    expectedVersion: 1, patch: { amountCents: 50000 }, clientRequestId: 'audit-correct-20261220',
  })));
  assert.deepEqual(amounts(), [500]);
  assert.equal(paid(), 500);
  assert.equal(await summary(), 100);
  const second = await settle();
  assert.notEqual(first.ledgerId, second.ledgerId);
  assert.equal(second.cleared, 100);
  assert.equal(paid(), 600);
  assert.equal(await summary(), 0);
  assert.equal((await settle()).cleared, 0);
  assert.deepEqual(amounts(), [500, 100]);
  console.log('PASS L01 correction and second settlement preserve both receipts');
}

async function linkedRemoval() {
  reset();
  const { orderId, recordId } = await add('first');
  const first = await settle();
  const detail = ok(await request.main(event('detailV2', { orderId })));
  const guarded = await record.main(event('voidCompletedV2', {
    orderId, expectedOrderVersion: detail.version, expectedRecordVersion: detail.recordVersion,
    note: 'mock void', clientRequestId: 'audit-void-test-20261220',
  }));
  assert.equal(guarded.code, 'RELATED_DEBT_CONFLICT');
  for (const [source, id] of [['oil_record', recordId], ['ledger_entry', first.ledgerId]]) {
    const legacy = await ledger.main({ action: 'remove', source, id });
    assert.equal(legacy.code, 'LINKED_ENTRY_READ_ONLY');
    const v2 = await ledger.main(event('remove', {
      source, id, bookId: 'work:' + tenant, clientRequestId: 'audit-remove-test-' + source,
    }));
    assert.equal(v2.code, 'LINKED_ENTRY_READ_ONLY');
  }
  assert.notEqual(nf.rowOf('oil_records', recordId).deleted, true);
  assert.equal(ok(await request.main(event('detailV2', { orderId }))).status, 'done');
  await add('next', 80000);
  assert.deepEqual(amounts(), [600]);
  assert.equal(await summary(), 200);
  console.log('PASS L02 legacy/V2 removal refused, new debt visible');
}

async function groupLimits() {
  for (const [mode, count] of [['debt', 999], ['debt', 1000], ['settled', 0], ['settled', 1000]]) {
    const seed = nf.makeWorld();
    const others = Array.from({ length: count }, (_, i) => ({
      _id: 'fake-user-' + i, _openid: 'fake-' + i, role: 'user', tenant_id: tenant,
      is_active: true, deleted: false, debt_settled_total: 0,
    }));
    seed.users = others.concat(seed.users);
    seed.oil_records = mode === 'debt' ? others.map((row, i) => ({
      _id: 'fake-bill-' + i, tenant_id: tenant, user_openid: row._openid, request_id: 'fake-order-' + i,
      debt_amount: 1, paid_amount: 0, confirmed: true, deleted: false, recorded_at: new Date(),
    })) : [];
    if (mode === 'settled') {
      reset();
      await add('target');
      await settle();
      for (const name of ['oil_records', 'ledger_entries', 'customer_debt_states', 'oil_requests', 'users']) {
        seed[name] = nf.rows(name);
      }
      seed.users = others.concat(seed.users);
    }
    reset(seed);
    if (mode === 'debt') await add('target');
    const before = await summary();
    const report = await user.main({ action: 'summary' });
    assert.equal(report.data.totalDebt, mode === 'debt' ? count + 600 : 0);
    assert.equal(before, mode === 'debt' ? 600 : 0);
    assert.equal((await settle()).cleared, before);
    assert.equal(await summary(), 0);
    assert.equal(paid(), 600);
    assert.deepEqual(amounts(), [600]);
    console.log('PASS L03', mode, count);
  }
}

(async () => {
  await correction();
  await linkedRemoval();
  await groupLimits();
  console.log('R10-LEDGER PASS=6 FAIL=0 MOCK_ONLY');
})().catch(error => { console.error(error); process.exitCode = 1; });
