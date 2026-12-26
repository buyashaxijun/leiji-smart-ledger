'use strict';

const assert = require('assert');
const path = require('path');
const t = require('./run-r4-entry-auth');
const h = t.h;
const activation = require(path.join(h.ROOT, 'cloudfunctions/activationService'));
const agentCode = require(path.join(h.ROOT, 'cloudfunctions/agentCode'));
const userList = require(path.join(h.ROOT, 'cloudfunctions/userList'));
const oilRequest = require(path.join(h.ROOT, 'cloudfunctions/oilRequest'));
const statistics = require(path.join(h.ROOT, 'cloudfunctions/statistics'));
const ledgerList = require(path.join(h.ROOT, 'cloudfunctions/ledgerList'));

let pass = 0;
let fail = 0;
let phoneSeq = 0;

function quickResolver() {
  t.auth._test.setQuickPhoneResolver(async () => ({ errCode: 0, phoneInfo: {
    purePhoneNumber: '13800000000', countryCode: '86', watermark: { appid: t.WX.APPID },
  } }));
}

async function test(name, fn) {
  try {
    await fn();
    pass += 1;
    console.log('PASS ' + name);
  } catch (error) {
    fail += 1;
    console.log('FAIL ' + name + ' :: ' + error.message);
  }
}

async function baseEntry(identity, profileMode) {
  t.reset();
  quickResolver();
  phoneSeq += 1;
  const login = await t.auth.main({
    schemaVersion: 2,
    action: 'loginOrRegister',
    method: 'wechatPhone',
    phoneToken: 'r6-phone-' + phoneSeq,
    registrationConsent: t.consent,
    clientRequestId: t.key(),
    entryRevision: 'ae-20261108-v1',
  });
  assert.strictEqual(login.code, 0, 'LOGIN:' + login.code);
  const selected = await t.auth.main({
    schemaVersion: 2,
    action: 'selectEntryIdentity',
    sessionToken: login.data.sessionToken,
    identity,
    profileMode,
    expectedOnboardingVersion: 1,
    clientRequestId: t.key(),
  });
  assert.strictEqual(selected.code, 0, 'SELECT:' + selected.code);
  if (profileMode === 'fill') {
    const completed = await t.auth.main({
      schemaVersion: 2,
      action: 'completeIdentityProfile',
      sessionToken: login.data.sessionToken,
      identity,
      expectedPersonalVersion: 1,
      expectedOnboardingVersion: 2,
      personalProfile: { displayName: identity === 'owner' ? '测试老板' : '测试客户', contactPhone: '' },
      identityProfile: identity === 'owner' ? { tenantDisplayName: '自动码代理' } : { shopName: '自动码门店', shopAddress: '' },
      clientRequestId: t.key(),
    });
    assert.strictEqual(completed.code, 0, 'PROFILE:' + completed.code);
  }
  const context = await t.auth.main({
    schemaVersion: 2,
    action: 'refreshContext',
    sessionToken: login.data.sessionToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(context.code, 0, 'CONTEXT:' + context.code);
  return { accountId: login.data.accountId, sessionToken: login.data.sessionToken, context: context.data };
}

async function bootstrapOwner(profileMode) {
  const base = await baseEntry('owner', profileMode);
  const requestId = t.key();
  const first = await activation.main({
    schemaVersion: 2,
    action: 'bootstrapOwner',
    contextToken: base.context.contextToken,
    clientRequestId: requestId,
  });
  assert.strictEqual(first.code, 0, 'BOOTSTRAP:' + first.code);
  return { base, requestId, first };
}

async function customerBase() {
  const openid = 'r6-customer-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  t.setWX({ ...t.WX, OPENID: openid });
  const created = await t.newAccount();
  const credential = t.rows('account_credentials').find((row) => row.accountId === created.accountId && row.kind === 'wechat');
  const source = t.rows('account_sessions').find((row) => row.accountId === created.accountId && row.kind === 'session');
  await t.db.collection('account_credentials').doc(credential._id).update({ data: { wechatOpenId: openid } });
  await t.db.collection('account_sessions').doc(source._id).update({ data: { transportOpenId: openid } });
  const selected = await t.auth.main({
    schemaVersion: 2,
    action: 'selectEntryIdentity',
    sessionToken: created.sessionToken,
    identity: 'user',
    profileMode: 'defer',
    expectedOnboardingVersion: 1,
    clientRequestId: t.key(),
  });
  assert.strictEqual(selected.code, 0, 'CUSTOMER_SELECT:' + selected.code);
  const context = await t.auth.main({
    schemaVersion: 2,
    action: 'refreshContext',
    sessionToken: created.sessionToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(context.code, 0, 'CUSTOMER_CONTEXT:' + context.code);
  return { accountId: created.accountId, sessionToken: created.sessionToken, context: context.data };
}

async function switchOwner(base) {
  const switched = await t.auth.main({
    schemaVersion: 2,
    action: 'switchIdentity',
    sessionToken: base.sessionToken,
    identity: 'owner',
    clientRequestId: t.key(),
  });
  assert.strictEqual(switched.code, 0, 'SWITCH:' + switched.code);
  return switched.data;
}

async function run() {
  await test('R6 owner defer bootstraps tenant, free plan and stable random code', async () => {
    const { base, requestId, first } = await bootstrapOwner('defer');
    assert(/^[A-Z0-9]{6}$/.test(first.data.publicCode));
    assert.strictEqual(first.data.planCode, 'free');
    assert.strictEqual(first.data.memberLimit, 10);
    assert.strictEqual(t.rows('owner_entitlements').length, 1);
    assert.strictEqual(t.rows('tenant_subscriptions').length, 1);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].activeMemberCount, 0);
    assert.strictEqual(t.rows('agent_codes').length, 1);
    assert.strictEqual(t.rows('ledger_books').length, 1);
    const replay = await activation.main({ schemaVersion: 2, action: 'bootstrapOwner', contextToken: base.context.contextToken, clientRequestId: requestId });
    assert.strictEqual(replay.code, 0);
    assert.strictEqual(replay.data.publicCode, first.data.publicCode);
    assert.strictEqual(t.rows('owner_entitlements').length, 1);
    assert.strictEqual(t.rows('agent_codes').length, 1);
  });

  await test('R12 existing owner uses current tier name without rewriting stored data', async () => {
    const { base, first } = await bootstrapOwner('defer');
    const ref = t.db.collection('tenant_subscriptions').doc(first.data.tenantId);
    for (const [planCode, expected, memberLimit] of [['premium','初级会员',100],['supreme','高级会员',1000]]) {
      await ref.update({data:{planCode,planName:'历史名称',memberLimit}});
      const replay = await activation.main({schemaVersion:2,action:'bootstrapOwner',
        contextToken:base.context.contextToken,clientRequestId:t.key()});
      assert.strictEqual(replay.code,0);
      assert.strictEqual(replay.data.planCode,planCode);
      assert.strictEqual(replay.data.planName,expected);
      assert.strictEqual(replay.data.memberLimit,memberLimit);
      assert.strictEqual((await ref.get()).data.planName,'历史名称');
    }
  });

  await test('R17 existing paid owner expiry boundaries match plan status without mutation', async () => {
    const {base,first}=await bootstrapOwner('defer');
    const ref=t.db.collection('tenant_subscriptions').doc(first.data.tenantId);
    for (const end of [Date.now()+60000,Date.now(),Date.now()-1]) {
      await ref.update({data:{planCode:'supreme',periodEndAt:end,memberLimit:1000}});
      const res=await activation.main({schemaVersion:2,action:'bootstrapOwner',contextToken:base.context.contextToken,clientRequestId:t.key()});
      assert.strictEqual(res.code,0);
      assert.strictEqual(res.data.planCode,end>Date.now()?'supreme':'free');
      assert.strictEqual(res.data.memberLimit,end>Date.now()?1000:10);
      assert.strictEqual((await ref.get()).data.planCode,'supreme');
    }
  });

  await test('R6 owner fill uses profile name and planStatus returns authoritative usage', async () => {
    const { base, first } = await bootstrapOwner('fill');
    assert.strictEqual(t.rows('tenant_settings')[0].tenantDisplayName, '自动码代理');
    const owner = await switchOwner(base);
    const status = await agentCode.main({ schemaVersion: 2, action: 'planStatus', contextToken: owner.contextToken });
    assert.strictEqual(status.code, 0);
    assert.strictEqual(status.data.code.code, first.data.publicCode);
    assert.strictEqual(status.data.plan.planCode, 'free');
    assert.strictEqual(status.data.plan.memberLimit, 10);
    assert.strictEqual(status.data.plan.activeMemberCount, 0);
  });

  await test('R6 owner legacy order bridge and empty statistics are usable', async () => {
    const { base, first } = await bootstrapOwner('defer');
    const bridge = t.rows('users').find((row) => row.accountId === base.accountId && row.deleted !== true);
    assert(bridge, 'BRIDGE_MISSING');
    assert.strictEqual(bridge._id, 'bridge_' + base.accountId);
    assert.strictEqual(bridge.legacyBridge, true);
    assert.strictEqual(bridge.activeIdentity, 'owner');
    assert.strictEqual(bridge.tenant_id, first.data.tenantId);
    assert.strictEqual(bridge.role, 'admin');
    assert.strictEqual(bridge.is_active, true);
    const orders = await oilRequest.main({ action: 'list', scope: 'all' });
    assert.strictEqual(orders.ok, true, 'ORDER_BRIDGE:' + orders.code);
    assert.deepStrictEqual(orders.data.list, []);
    const switched = await t.auth.main({
      schemaVersion: 2, action: 'switchIdentity', sessionToken: base.sessionToken, identity: 'owner', clientRequestId: t.key(),
    });
    assert.strictEqual(switched.code, 0, 'OWNER_CONTEXT:' + switched.code);
    const bridgeVersion = t.rows('users').find((row) => row._id === bridge._id).version;
    const replay = await activation.main({
      schemaVersion: 2, action: 'bootstrapOwner', contextToken: switched.data.contextToken, clientRequestId: t.key(),
    });
    assert.strictEqual(replay.code, 0, 'BOOTSTRAP_REPLAY:' + replay.code);
    assert.strictEqual(t.rows('users').find((row) => row._id === bridge._id).version, bridgeVersion, 'BRIDGE_REPLAY_WRITE');
    const money = await statistics.main({
      schemaVersion: 2, action: 'moneyOverview', contextToken: switched.data.contextToken,
      periodType: 'month', period: '2026-11', bookId: first.data.workBookId,
    });
    assert.strictEqual(money.code, 0, 'EMPTY_STATS:' + money.code);
    assert.strictEqual(money.data.incomeCents, 0);
    assert.strictEqual(money.data.expenseCents, 0);
    const customers = await statistics.main({
      schemaVersion: 2, action: 'customerOverview', contextToken: switched.data.contextToken,
      periodType: 'month', period: '2026-11', bookId: first.data.workBookId,
    });
    assert.strictEqual(customers.code, 0, 'EMPTY_CUSTOMERS:' + customers.code);
    assert.strictEqual(customers.data.orderCount, 0);
    assert.strictEqual(customers.data.consumptionCents, 0);
    const added = await ledgerList.main({
      schemaVersion: 2, action: 'addManual', contextToken: switched.data.contextToken,
      direction: 'income', categoryKey: 'fuel', amountCents: 1,
      occurredAt: new Date().toISOString(), storeId: '', remark: '默认工作账本回归',
      clientRequestId: t.key(),
    });
    assert.strictEqual(added.code, 0, 'DEFAULT_WORK_BOOK_ADD:' + added.code);
    const entry = t.rows('ledger_entries').find((row) => row._id === added.data.id);
    assert(entry && entry.bookId === first.data.workBookId, 'DEFAULT_WORK_BOOK_ROUTE');
    const missingBook = await ledgerList.main({
      schemaVersion: 2, action: 'addManual', contextToken: switched.data.contextToken,
      bookId: 'manual_missing', direction: 'income', categoryKey: 'fuel', amountCents: 1,
      occurredAt: new Date().toISOString(), storeId: '', remark: '',
      clientRequestId: t.key(),
    });
    assert.strictEqual(missingBook.code, 'NOT_FOUND', 'EXPLICIT_BOOK_MUST_EXIST');
  });

  await test('R6 conflicting legacy mapping fails closed without merge', async () => {
    const { base } = await bootstrapOwner('defer');
    await t.db.collection('users').doc('v21test:conflicting-bridge').set({ data: {
      accountId: base.accountId, tenant_id: 'v21test:foreign-tenant', role: 'admin',
      is_active: true, deleted: false, nick_name: '冲突映射',
    } });
    const switched = await t.auth.main({
      schemaVersion: 2, action: 'switchIdentity', sessionToken: base.sessionToken,
      identity: 'owner', clientRequestId: t.key(),
    });
    assert.strictEqual(switched.code, 'MEMBERSHIP_SYNC_REQUIRED');
    const rowsForAccount = t.rows('users').filter((row) => row.accountId === base.accountId && row.deleted !== true);
    assert.strictEqual(rowsForAccount.length, 2);
    assert(rowsForAccount.some((row) => row._id === 'v21test:conflicting-bridge'));
  });

  await test('R6 tenth member succeeds and eleventh is blocked with zero extra writes', async () => {
    const { first } = await bootstrapOwner('defer');
    const tenantId = first.data.tenantId;
    await t.db.collection('tenant_subscriptions').doc(tenantId).update({ data: { activeMemberCount: 9, usageVersion: 2 } });
    const tenth = await customerBase();
    const ok = await agentCode.main({
      schemaVersion: 2,
      action: 'bindV2',
      contextToken: tenth.context.contextToken,
      publicCode: first.data.publicCode,
      referralToken: null,
      expectedBindingVersion: tenth.context.bindingVersion,
      clientRequestId: t.key(),
    });
    assert.strictEqual(ok.code, 0, 'TENTH:' + ok.code);
    assert.strictEqual(t.rows('tenant_subscriptions').find((r) => r._id === tenantId).activeMemberCount, 10);
    const eleventh = await customerBase();
    const beforeUsers = t.rows('users').length;
    const beforeMembers = t.rows('tenant_memberships').length;
    const blocked = await agentCode.main({
      schemaVersion: 2,
      action: 'bindV2',
      contextToken: eleventh.context.contextToken,
      publicCode: first.data.publicCode,
      referralToken: null,
      expectedBindingVersion: eleventh.context.bindingVersion,
      clientRequestId: t.key(),
    });
    assert.strictEqual(blocked.code, 'AGENT_MEMBER_LIMIT_REACHED');
    assert.strictEqual(t.rows('users').length, beforeUsers);
    assert.strictEqual(t.rows('tenant_memberships').length, beforeMembers);
    assert.strictEqual(t.rows('tenant_subscriptions').find((r) => r._id === tenantId).activeMemberCount, 10);
  });

  await test('R6 concurrent bindings cannot exceed the free limit', async () => {
    const { first } = await bootstrapOwner('defer');
    const tenantId = first.data.tenantId;
    await t.db.collection('tenant_subscriptions').doc(tenantId).update({ data: { activeMemberCount: 9, usageVersion: 2 } });
    const a = await customerBase();
    const b = await customerBase();
    // The local harness uses one serialized transaction queue; one slot is available.
    const results = await Promise.all([
      agentCode.main({ schemaVersion: 2, action: 'bindV2', contextToken: a.context.contextToken, publicCode: first.data.publicCode,
        referralToken: null, expectedBindingVersion: a.context.bindingVersion, clientRequestId: t.key() }),
      agentCode.main({ schemaVersion: 2, action: 'bindV2', contextToken: b.context.contextToken, publicCode: first.data.publicCode,
        referralToken: null, expectedBindingVersion: b.context.bindingVersion, clientRequestId: t.key() }),
    ]);
    assert.strictEqual(results.filter((r) => r.code === 0).length, 1);
    assert.strictEqual(results.filter((r) => r.code === 'AGENT_MEMBER_LIMIT_REACHED').length, 1);
    assert.strictEqual(t.rows('tenant_subscriptions').find((r) => r._id === tenantId).activeMemberCount, 10);
  });

  await test('R6 member deactivation releases a slot and activation consumes it atomically', async () => {
    const fixture = h.seedEmployees();
    h.mock.reset(fixture.seed);
    const target = fixture.seed.tenant_memberships.find((m) => m.role === 'staff' && m.isActive !== false);
    const before = fixture.seed.tenant_subscriptions[0].activeMemberCount;
    const disabled = await userList.main({
      schemaVersion: 2,
      action: 'setEmployeeActiveV2',
      contextToken: fixture.token,
      targetMemberId: target.memberId,
      isActive: false,
      expectedVersion: target.version || 1,
      clientRequestId: t.key(),
    });
    assert.strictEqual(disabled.code, 0, 'DISABLE:' + disabled.code);
    assert.strictEqual(h.mock.snapshot('tenant_subscriptions')[0].activeMemberCount, before - 1);
    const enabled = await userList.main({
      schemaVersion: 2,
      action: 'setEmployeeActiveV2',
      contextToken: fixture.token,
      targetMemberId: target.memberId,
      isActive: true,
      expectedVersion: disabled.data.version,
      clientRequestId: t.key(),
    });
    assert.strictEqual(enabled.code, 0, 'ENABLE:' + enabled.code);
    assert.strictEqual(h.mock.snapshot('tenant_subscriptions')[0].activeMemberCount, before);
  });

  await test('R6 plan page and yellow limit prompt are wired', async () => {
    const fs = require('fs');
    const root = h.ROOT;
    const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
    const bindWxml = fs.readFileSync(path.join(root, 'pages/account/bind/bind.wxml'), 'utf8');
    const bindJs = fs.readFileSync(path.join(root, 'pages/account/bind/bind.js'), 'utf8');
    const agentWxml = fs.readFileSync(path.join(root, 'pages/admin/agent-code/agent-code.wxml'), 'utf8');
    const planWxml = fs.readFileSync(path.join(root, 'pages/admin/agent-plan/agent-plan.wxml'), 'utf8');
    const planJs = fs.readFileSync(path.join(root, 'pages/admin/agent-plan/agent-plan.js'), 'utf8');
    assert(app.pages.includes('pages/admin/agent-plan/agent-plan'));
    assert(bindWxml.includes('bind-limit-warning'));
    assert(bindJs.includes('AGENT_MEMBER_LIMIT_REACHED'));
    assert(agentWxml.includes('data-part="agent-plan-summary"'));
    const { names } = require('../../../utils/membership-display');
    assert.strictEqual(names.premium,'初级会员');
    assert.strictEqual(names.supreme,'高级会员');
    assert(planWxml.includes('bindtap="onBuy"') && planWxml.includes('立即购买'));
    assert(planJs.includes('wx.requestVirtualPayment'));
    assert(planJs.includes('createMembershipOrder') && planJs.includes('queryMembershipOrder'));
    assert(planJs.includes("compareVersion(sys.SDKVersion, '2.19.2')"));
    assert(planJs.includes("compareVersion(sys.version, '8.0.68')"));
    assert(planWxml.includes('前端支付成功不代表已到账'));
  });

  console.log('R6_AGENT_PLAN PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/DEVICE/C-review NOT RUN');
  process.exitCode = fail ? 1 : 0;
}

run().catch((error) => {
  console.error('R6_AGENT_PLAN_RUNNER_FAILURE ' + error.message);
  process.exitCode = 1;
});
