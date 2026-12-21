'use strict';

const assert = require('assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const h = require('./run-membership-sync');
// 仅在内存替身中覆盖旧发送链路。
process.env.OIL_REMINDER_ENABLED = '1';
const oilReminder = require('../../../cloudfunctions/oilReminder');
const oilRecord = require('../../../cloudfunctions/oilRecord');

const NOW = Date.parse('2026-11-28T09:00:00+08:00');
const DAY = 86400000;
const TENANT = 'r8-reminder-tenant';

h.setTime(NOW);
oilReminder._test.setClock(NOW);

function digest(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function profileId(tenantId, openid) {
  return 'oilrem_' + digest(String(tenantId) + '|' + String(openid)).slice(0, 40);
}

function rows(name) {
  return h.mock.snapshot(name);
}

function dueRecords(openid, suffix) {
  const records = [];
  for (let i = 0; i < 5; i += 1) {
    records.push({
      _id: 'order-' + suffix + '-' + i, request_id: 'request-' + suffix + '-' + i,
      tenant_id: TENANT,
      user_openid: openid,
      actualLitres: i === 0 ? 80 : 60,
      confirmed: true,
      deleted: false,
      recorded_at: new Date(NOW - (6 - i) * DAY),
    });
  }
  return records;
}

function profile(openid, suffix, extra) {
  return Object.assign({
    _id: profileId(TENANT, openid),
    tenantId: TENANT,
    userOpenid: openid,
    enabled: true,
    authorizationState: 'accepted',
    lastNotifiedOrderId: '',
    lastNotifiedAt: 0,
    lastAttemptAt: 0,
    attemptedOrderId: '',
    attemptedAt: 0,
    attemptOutcome: '',
    lastError: '',
    deleted: false,
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 10 * DAY,
  }, extra || {});
}

function reset(seed) {
  h.mock.reset(seed);
  h.setWX({ OPENID: '', APPID: 'r8-test', ENV: 'offline-only' });
  oilReminder._test.setClock(NOW);
  oilReminder._test.setSoftBudgetMs(null);
  oilReminder._test.setFailpoint(null);
  oilReminder._test.setSender(null);
}

function withTemplate(value) {
  if (value === null || value === undefined || value === '') delete process.env.OIL_REMINDER_TEMPLATE_ID;
  else process.env.OIL_REMINDER_TEMPLATE_ID = String(value);
}

async function quietMain() {
  const original = console.log;
  console.log = function () {};
  try {
    return await oilReminder.main();
  } finally {
    console.log = original;
  }
}

let pass = 0;
let fail = 0;

async function test(id, fn) {
  try {
    await fn();
    pass += 1;
    console.log(id + ' PASS');
  } catch (err) {
    fail += 1;
    console.log(id + ' FAIL ' + (err && err.message || err));
  } finally {
    withTemplate(null);
    oilReminder._test.setSender(null);
    oilReminder._test.setFailpoint(null);
    oilReminder._test.setSoftBudgetMs(null);
  }
}

(async function main() {
  await test('R8-S07-CONCURRENT-SINGLE-SEND', async function () {
    const pid = profileId(TENANT, 'openid-concurrent');
    reset({
      oil_reminder_profiles: [profile('openid-concurrent', 'c')],
      oil_records: dueRecords('openid-concurrent', 'c'),
    });
    withTemplate('template-r8');
    let sends = 0;
    oilReminder._test.setSender(async function () { sends += 1; return { errCode: 0 }; });
    const summaries = await Promise.all([quietMain(), quietMain()]);
    assert.equal(sends, 1);
    assert.equal(summaries.reduce(function (sum, row) { return sum + row.sent; }, 0), 1);
    const saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.attemptedOrderId, 'order-c-4');
    assert.equal(saved.lastNotifiedOrderId, 'order-c-4');
    assert.equal(saved.attemptOutcome, 'sent');
  });

  await test('R8-S07-TEMPLATE-MISSING-THEN-NEXT-DAY', async function () {
    const pid = profileId(TENANT, 'openid-template');
    reset({
      oil_reminder_profiles: [profile('openid-template', 't')],
      oil_records: dueRecords('openid-template', 't'),
    });
    withTemplate(null);
    const missing = await quietMain();
    assert.equal(missing.templateMissing, 1);
    let saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.attemptedOrderId || '', '');

    withTemplate('template-r8');
    let sends = 0;
    oilReminder._test.setClock(NOW + DAY);
    oilReminder._test.setSender(async function () { sends += 1; return { errCode: 0 }; });
    const sent = await quietMain();
    assert.equal(sent.sent, 1);
    assert.equal(sends, 1);
  });

  await test('R8-S07-CRASH-AFTER-CLAIM', async function () {
    const pid = profileId(TENANT, 'openid-crash-claim');
    reset({
      oil_reminder_profiles: [profile('openid-crash-claim', 'cc')],
      oil_records: dueRecords('openid-crash-claim', 'cc'),
    });
    withTemplate('template-r8');
    let sends = 0;
    oilReminder._test.setSender(async function () { sends += 1; return { errCode: 0 }; });
    oilReminder._test.setFailpoint('after-claim');
    const crashed = await quietMain();
    assert.equal(sends, 0);
    assert.equal(crashed.failed, 1);
    let saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.attemptedOrderId, 'order-cc-4');

    oilReminder._test.setFailpoint(null);
    oilReminder._test.setClock(NOW + DAY);
    const next = await quietMain();
    assert.equal(sends, 0);
    assert.equal(next.alreadySent, 1);
    saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.lastNotifiedOrderId || '', '');
  });

  await test('R8-S07-CRASH-AFTER-SEND', async function () {
    const pid = profileId(TENANT, 'openid-crash-send');
    reset({
      oil_reminder_profiles: [profile('openid-crash-send', 'cs')],
      oil_records: dueRecords('openid-crash-send', 'cs'),
    });
    withTemplate('template-r8');
    let sends = 0;
    oilReminder._test.setSender(async function () { sends += 1; return { errCode: 0 }; });
    oilReminder._test.setFailpoint('after-send');
    await quietMain();
    assert.equal(sends, 1);
    let saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.attemptedOrderId, 'order-cs-4');

    oilReminder._test.setFailpoint(null);
    oilReminder._test.setClock(NOW + DAY);
    const next = await quietMain();
    assert.equal(sends, 1);
    assert.equal(next.alreadySent, 1);
    saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.lastNotifiedOrderId || '', '');
  });

  await test('R8-S07-SETTINGS-PRESERVE-ATTEMPT', async function () {
    const openid = 'openid-settings';
    const pid = profileId(TENANT, openid);
    const records = dueRecords(openid, 'settings');
    const oldProfile = profile(openid, 'settings', {
      eligibleAt: new Date(NOW - 20 * DAY).toISOString(),
      enabled: true,
      attemptedOrderId: 'order-settings-4',
      attemptedAt: NOW - 1000,
      attemptOutcome: 'claimed',
    });
    reset({
      users: [{
        _id: 'r8-reminder-user', _openid: openid, tenant_id: TENANT, role: 'user',
        is_active: true, nick_name: '提醒客户', deleted: false, accountId: '',
      }],
      oil_reminder_profiles: [oldProfile],
      oil_records: records,
    });
    h.setWX({ OPENID: openid, APPID: 'r8-test', ENV: 'offline-only' });
    withTemplate('template-r8');
    delete process.env.OIL_REMINDER_ENABLED;
    try {
      assert.deepEqual(await oilReminder.main(), { disabled: true, sent: 0 });
      const blocked = await oilRecord.main({ action: 'updateOilReminder', enabled: true });
      assert.equal(blocked.code, 'FEATURE_RETIRED');
      const list = await oilRecord.main({ action: 'list' });
      assert.equal(list.data.oilReminder.unavailable, true);
      assert.equal(list.data.oilEstimate.eligible, true);
      assert.equal(list.data.oilEstimate.remainingLitres, 0);
    } finally { process.env.OIL_REMINDER_ENABLED = '1'; }
    const result = await oilRecord.main({ action: 'updateOilReminder', prompted: true, enabled: true, authorizationState: 'accepted' });
    assert.equal(result.ok, true, JSON.stringify(result));
    const saved = rows('oil_reminder_profiles').find(function (row) { return row._id === pid; });
    assert.equal(saved.attemptedOrderId, 'order-settings-4');
    assert.equal(saved.attemptedAt, NOW - 1000);
    assert.equal(saved.attemptOutcome, 'claimed');
  });

  await test('R8-S08-PAGINATION-1001', async function () {
    const profiles = [];
    const records = [];
    const dueProfile = profile('openid-page-0001', 'p1');
    dueProfile._id = 'oilrem_0000000000000000000000000000000000000000';
    profiles.push(dueProfile);
    records.push.apply(records, dueRecords('openid-page-0001', 'p1'));
    for (let i = 2; i <= 1001; i += 1) {
      profiles.push(profile('openid-page-' + String(i).padStart(4, '0'), 'p' + i));
    }
    profiles.sort(function (a, b) { return a._id < b._id ? -1 : a._id > b._id ? 1 : 0; });
    reset({ oil_reminder_profiles: profiles, oil_records: records });
    withTemplate('template-r8');
    let sends = 0;
    oilReminder._test.setSender(async function () {
      sends += 1;
      oilReminder._test.setClock(NOW + 2);
      return { errCode: 0 };
    });
    oilReminder._test.setSoftBudgetMs(1);
    const first = await quietMain();
    assert.equal(first.incomplete, true);
    assert.ok(first.nextProfileId);
    assert.equal(first.scanned, 1);

    oilReminder._test.setClock(NOW);
    oilReminder._test.setSoftBudgetMs(15000);
    oilReminder._test.setSender(async function () { sends += 1; return { errCode: 0 }; });
    const second = await quietMain();
    assert.equal(second.scanned, 1000);
    assert.equal(first.scanned + second.scanned, 1001);
    assert.equal(second.incomplete, false);
    const attemptedCount = rows('oil_reminder_profiles').filter(function (row) {
      return row.kind !== 'run-state' && row.attemptedOrderId;
    }).length;
    assert.equal(sends, 1, JSON.stringify({
      first: first, second: second, attemptedCount: attemptedCount,
      profileCount: rows('oil_reminder_profiles').filter(function (row) { return row.kind !== 'run-state'; }).length,
      recordCount: rows('oil_records').length,
      dueUsers: Array.from(new Set(rows('oil_records').map(function (row) { return row.user_openid; }))).length,
    }));

    const sameDay = await quietMain();
    assert.equal(sameDay.alreadyCompleted, true);

    oilReminder._test.setClock(NOW + DAY);
    const nextDay = await quietMain();
    assert.equal(nextDay.scanned, 1001);
    assert.equal(nextDay.alreadySent, 1);
    assert.equal(sends, 1, JSON.stringify({
      first: first, second: second, sameDay: sameDay, nextDay: nextDay,
      profileCount: rows('oil_reminder_profiles').filter(function (row) { return row.kind !== 'run-state'; }).length,
      recordCount: rows('oil_records').length,
    }));
  });

  await test('R8-S08-TIMER-CONFIG', async function () {
    const root = path.resolve(__dirname, '../../..');
    const functionConfig = JSON.parse(fs.readFileSync(
      path.join(root, 'cloudfunctions/oilReminder/config.json'), 'utf8'
    ));
    const cloudbase = JSON.parse(fs.readFileSync(path.join(root, 'cloudbaserc.json'), 'utf8'));
    const fn = cloudbase.functions.find(function (row) { return row.name === 'oilReminder'; });
    assert.equal(functionConfig.triggers[0].config, '0 */10 9 * * * *');
    assert.equal(fn.timeout, 20);
    assert.equal(fn.triggers[0].config, '0 */10 9 * * * *');
  });

  console.log('R8-OIL-REMINDER PASS=' + pass + ' FAIL=' + fail);
  console.log('MOCK_ONLY; real timer/subscribe/device/deploy NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
})().catch(function (err) {
  console.error('RUNNER_FAILURE ' + (err && err.stack || err));
  process.exitCode = 1;
});
