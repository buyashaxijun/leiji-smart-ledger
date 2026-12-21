'use strict';

// Local R5 contract runner: serialized mock only; no real phone SDK, cloud, SMS or payment.
const t = require('./run-r4-entry-auth');
const assert = require('assert');

let pass = 0, fail = 0;
async function test(name, fn) {
  try { await fn(); pass += 1; console.log('PASS ' + name); }
  catch (error) { fail += 1; console.log('FAIL ' + name + ' :: ' + error.message); }
}
function quickResolver() {
  t.auth._test.setQuickPhoneResolver(async () => ({ errCode: 0, phoneInfo: {
    purePhoneNumber: '13800000000', countryCode: '86', watermark: { appid: t.WX.APPID },
  } }));
}
function entry(method, extra) {
  return t.auth.main(Object.assign({ schemaVersion: 2, action: 'loginOrRegister', method, registrationConsent: t.consent,
    clientRequestId: t.key(), entryRevision: 'ae-20261108-v1' }, extra || {}));
}
async function run() {
  await test('R5 quick phone creates one base account with one phone credential', async () => {
    t.reset(); quickResolver();
    const r = await entry('wechatPhone', { phoneToken: 'quick-token-12345678' });
    assert.strictEqual(r.code, 0); assert.strictEqual(r.data.contractRevision, '2.1-r5'); assert.strictEqual(r.data.nextStep, 'chooseIdentity');
    assert.strictEqual(t.rows('accounts').length, 1); assert.strictEqual(t.rows('account_credentials').length, 1);
    assert.strictEqual(t.rows('account_credentials')[0].kind, 'phone');
    assert.strictEqual(t.rows('users').length + t.rows('tenant_memberships').length + t.rows('owner_entitlements').length, 0);
  });
  await test('R5 quick phone repeated login reuses account', async () => {
    t.reset(); quickResolver();
    const a = await entry('wechatPhone', { phoneToken: 'quick-token-a' });
    const b = await entry('wechatPhone', { phoneToken: 'quick-token-b' });
    assert.strictEqual(a.code, 0); assert.strictEqual(b.code, 0); assert.strictEqual(t.rows('accounts').length, 1);
  });
  await test('R5 quick phone distinguishes permission outage from invalid token', async () => {
    t.reset(); t.auth._test.setQuickPhoneResolver(async () => { throw { errCode: -604101 }; });
    const unavailable = await entry('wechatPhone', { phoneToken: 'quick-token-permission' });
    assert.strictEqual(unavailable.code, 'SERVICE_UNAVAILABLE');
    t.auth._test.setQuickPhoneResolver(async () => ({ errCode: 40029 }));
    const invalid = await entry('wechatPhone', { phoneToken: 'quick-token-invalid' });
    assert.strictEqual(invalid.code, 'AUTH_FAILED');
  });
  await test('R5 wechat-only entry is disabled and creates no account', async () => {
    t.reset(); quickResolver();
    const a = await entry('wechat'); assert.strictEqual(a.code, 'INVALID_PARAM');
    assert.strictEqual(t.rows('accounts').length, 0); assert.strictEqual(t.rows('account_credentials').length, 0);
  });
  await test('R5 identity defer skips profile and exposes readiness false', async () => {
    t.reset(); quickResolver();
    const r = await entry('wechatPhone', { phoneToken: 'quick-token-defer' });
    const s = await t.auth.main({ schemaVersion: 2, action: 'selectEntryIdentity', sessionToken: r.data.sessionToken, identity: 'user',
      profileMode: 'defer', expectedOnboardingVersion: 1, clientRequestId: t.key() });
    assert.strictEqual(s.code, 0); assert.strictEqual(s.data.nextStep, 'bindAgent');
    assert.strictEqual(s.data.profileReady, false); assert.strictEqual(s.data.profileDeferred, true);
    assert(s.data.missingFields.includes('displayName') && s.data.missingFields.includes('shopName'));
  });
  await test('R5 identity fill remains gated by profile form', async () => {
    t.reset(); quickResolver();
    const r = await entry('wechatPhone', { phoneToken: 'quick-token-fill' });
    const s = await t.auth.main({ schemaVersion: 2, action: 'selectEntryIdentity', sessionToken: r.data.sessionToken, identity: 'owner',
      profileMode: 'fill', expectedOnboardingVersion: 1, clientRequestId: t.key() });
    assert.strictEqual(s.code, 0); assert.strictEqual(s.data.nextStep, 'ownerProfile'); assert.strictEqual(s.data.profileDeferred, false);
  });
  await test('R5 login sheet has no password entry and defaults to phone quick', async () => {
    const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../../..');
    const js = fs.readFileSync(path.join(root, 'components/login-sheet/login-sheet.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(root, 'components/login-sheet/login-sheet.wxml'), 'utf8');
    assert(js.includes("mode: 'wechatPhone'")); assert(wxml.includes('open-type="getPhoneNumber"'));
    assert(!wxml.includes('密码登录')); assert(!wxml.includes('>注册账号</button>'));
    assert(!js.includes("mode: smsAvailable ? 'sms'")); assert(!wxml.includes('验证码未配置'));
    assert(wxml.includes('!termsAvailable || !consentAccepted'));
    assert(js.includes('registrationTimeout') && js.includes('retryRegistrationOptions'));
    assert(wxml.includes('正在读取注册配置') && wxml.includes('注册配置读取失败 · 点击重试'));
  });
  await test('R5 quick phone declares cloud openapi permission and binds request to openid', async () => {
    const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../../..');
    const cloudDir = path.join(root, 'cloudfunctions/authAccount');
    const config = JSON.parse(fs.readFileSync(path.join(cloudDir, 'config.json'), 'utf8'));
    const source = fs.readFileSync(path.join(cloudDir, 'index.js'), 'utf8');
    assert.deepStrictEqual(config.permissions.openapi, ['phonenumber.getPhoneNumber']);
    assert(source.includes('openid: wx.transportOpenId'));
  });
  await test('R5 payment amount is server-fixed ten cents and not owner entitlement', async () => {
    const pay = require('../../../cloudfunctions/paymentService');
    t.reset(); quickResolver();
    const login = await entry('wechatPhone', { phoneToken: 'quick-token-payment' });
    const sessionToken = login.data.sessionToken;
    const selected = await t.auth.main({ schemaVersion: 2, action: 'selectEntryIdentity', sessionToken,
      identity: 'owner', profileMode: 'defer', expectedOnboardingVersion: 1, clientRequestId: t.key() });
    assert.strictEqual(selected.code, 0);
    const event = { schemaVersion: 2, action: 'createOwnerTestOrder', sessionToken, clientRequestId: t.key() };
    const old = t.h.cloud.cloudPay;
    const env = ['PAYMENT_ENABLED','WX_PAY_SUB_MCH_ID','WX_PAY_ENV_ID'].map(k => [k, process.env[k]]);
    const before = JSON.stringify(t.rows('owner_entitlements'));
    try {
      process.env.PAYMENT_ENABLED = '0';
      assert.strictEqual((await pay.main(event)).code, 'PAYMENT_NOT_ENABLED');
      assert.strictEqual(t.rows('payment_orders').length, 0);
      t.h.cloud.cloudPay = { unifiedOrder: async input => {
        assert.strictEqual(input.totalFee, 10);
        return {returnCode:'SUCCESS', resultCode:'SUCCESS', payment:{mock:true}};
      }};
      Object.assign(process.env, {PAYMENT_ENABLED:'1', WX_PAY_SUB_MCH_ID:'mock-only', WX_PAY_ENV_ID:'mock-only'});
      assert.strictEqual((await pay.main({...event, amountCents:1})).code, 'INVALID_PARAM');
      const created = await pay.main(event);
      assert.strictEqual(created.code, 0, created.code);
      assert.strictEqual(created.data.amountCents, 10);
      assert.strictEqual(JSON.stringify(t.rows('owner_entitlements')), before);
    } finally {
      t.h.cloud.cloudPay = old;
      for (const [k,v] of env) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    }
  });
  await test('R14 owner keeps free bootstrap and uses the standard landing route', async () => {
    const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../../..');
    const source = fs.readFileSync(path.join(root, 'utils/session-state.js'), 'utf8');
    assert(source.includes("action: 'bootstrapOwner'"));
    assert(!source.includes('/pages/admin/agent-code/agent-code'));
    assert(!fs.readFileSync(path.join(root,'pages/account/activation/activation.js'),'utf8').includes('/pages/admin/agent-code/agent-code'));
    assert(source.includes("current.routeState === 'needsActivation'"));
    assert(source.includes('async function bootstrapEntryOwner'));
  });
  await test('R6 activation bootstrap creates free subscription and crypto-generated code', async () => {
    const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../../..');
    const service = fs.readFileSync(path.join(root, 'cloudfunctions/activationService/index.js'), 'utf8');
    const redeem = fs.readFileSync(path.join(root, 'cloudfunctions/activationService/lib/redeem.js'), 'utf8');
    assert(service.includes("action: 'bootstrapOwner'"));
    assert(service.includes("C.V2_COLLECTIONS.tenantSubscriptions"));
    assert(redeem.includes('crypto.randomBytes(6)'));
    assert(redeem.includes("memberLimit: 10") && redeem.includes("memberLimit: 100") && redeem.includes("memberLimit: 1000"));
  });
  console.log('R5_ENTRY PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/SMS/PAYMENT/DEVICE/C-review NOT RUN');
  process.exitCode = fail ? 1 : 0;
}
run().catch(() => { console.error('R5_ENTRY_RUNNER_FAILURE'); process.exitCode = 1; });
