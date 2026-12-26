'use strict';

const assert = require('assert');
const path = require('path');
const crypto = require('crypto');
const t = require('./run-r4-entry-auth');
const h = t.h;

const activation = require(path.join(h.ROOT, 'cloudfunctions/activationService'));
const agentCode = require(path.join(h.ROOT, 'cloudfunctions/agentCode'));
const paymentService = require(path.join(h.ROOT, 'cloudfunctions/paymentService'));
const paymentCallback = require(path.join(h.ROOT, 'cloudfunctions/paymentCallback'));
const membership = paymentService._test.membership;

// 仅替身，SDK、HTTP、云数据库均由当前测试进程注入。
t.CONFIG.environmentId = t.WX.ENV = 'cloud1-d0g54l5o1508c879f';
t.CONFIG.appId = t.WX.APPID = 'wx18411c8100c8cf95';
let pass = 0;
let fail = 0;
let queryStatus = 1;
let queryFee = 5000;
let queryOrderId = '';

function test(name, fn) {
  return Promise.resolve().then(fn).then(function () {
    pass += 1;
    console.log('PASS ' + name);
  }).catch(function (error) {
    fail += 1;
    console.log('FAIL ' + name + ' :: ' + error.message);
  });
}

function configurePayment() {
  process.env.MEMBERSHIP_PAYMENT_ENABLED = '1';
  process.env.MINIPROGRAM_APPID = h.cloud.getWXContext().APPID;
  process.env.WX_APP_SECRET = 'payment-test-app-secret';
  process.env.VIRTUAL_PAY_OFFER_ID = 'offer-test-001';
  process.env.VIRTUAL_PAY_APP_KEY = 'virtual-pay-app-key';
  process.env.VIRTUAL_PAY_NOTIFY_SOURCE = 'mock_push';
  process.env.VIRTUAL_PAY_ENV = '0';
  process.env.VIRTUAL_PAY_QUERY_ENABLED = '1';
  process.env.VIRTUAL_PAY_PRODUCT_PREMIUM = 'product_premium_30d';
  process.env.VIRTUAL_PAY_PRODUCT_SUPREME = 'product_supreme_30d';
}

function mockHttp(options) {
  const url = String(options.url || '');
  if (url.indexOf('/sns/jscode2session') !== -1) {
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      openid: h.cloud.getWXContext().OPENID,
      session_key: 'session-key-test',
    }) });
  }
  if (url.indexOf('/cgi-bin/token') !== -1) {
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      access_token: 'access-token-test',
      expires_in: 7200,
    }) });
  }
  if (url.indexOf('/xpay/query_order') !== -1) {
    const body = JSON.parse(String(options.body || '{}'));
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      errcode: 0,
      errmsg: '',
      order: {
        order_id: queryOrderId || body.order_id,
        wx_order_id: 'wx-order-test',
        status: queryStatus,
        order_fee: queryFee,
        paid_fee: queryStatus >= 2 ? queryFee : 0,
        paid_time: queryStatus >= 2 ? Math.floor(Date.now() / 1000) : 0,
        order_type: 0,
      },
    }) });
  }
  return Promise.reject(new Error('UNEXPECTED_HTTP ' + url));
}

paymentService._test.virtualPay.setHttpClient(mockHttp);
paymentCallback._test.virtualQuery.setHttpClient(mockHttp);

function resetPaymentState() {
  t.reset();
  t.setTime(Date.parse('2026-11-28T12:00:00.000Z'));
  paymentService._test.virtualPay.resetCache();
  paymentCallback._test.virtualQuery.resetCache();
  queryStatus = 1;
  queryFee = 5000;
  queryOrderId = '';
  configurePayment();
}

async function ownerFixture() {
  t.setWX({ OPENID: 'payment-owner', APPID: t.WX.APPID, ENV: t.WX.ENV, CLIENTIP: '127.0.0.1' });
  t.auth._test.setQuickPhoneResolver(async function () {
    return { errCode: 0, phoneInfo: {
      purePhoneNumber: '13900000000',
      countryCode: '86',
      watermark: { appid: t.WX.APPID },
    } };
  });
  const login = await t.auth.main({
    schemaVersion: 2,
    action: 'loginOrRegister',
    method: 'wechatPhone',
    phoneToken: 'payment-phone-token',
    registrationConsent: t.consent,
    clientRequestId: t.key(),
    entryRevision: 'ae-20261108-v1',
  });
  assert.strictEqual(login.code, 0, 'ENTRY:' + login.code);
  const selected = await t.auth.main({
    schemaVersion: 2,
    action: 'selectEntryIdentity',
    sessionToken: login.data.sessionToken,
    identity: 'owner',
    profileMode: 'defer',
    expectedOnboardingVersion: 1,
    clientRequestId: t.key(),
  });
  assert.strictEqual(selected.code, 0, 'SELECT:' + selected.code);
  const context = await t.auth.main({
    schemaVersion: 2,
    action: 'refreshContext',
    sessionToken: login.data.sessionToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(context.code, 0, 'CONTEXT:' + context.code);
  const boot = await activation.main({
    schemaVersion: 2,
    action: 'bootstrapOwner',
    contextToken: context.data.contextToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(boot.code, 0, 'BOOTSTRAP:' + boot.code);
  return {
    sessionToken: login.data.sessionToken,
    tenantId: boot.data.tenantId,
    publicCode: boot.data.publicCode,
    contextToken: context.data.contextToken,
  };
}

function hmac(secret, text) {
  return crypto.createHmac('sha256', String(secret)).update(String(text), 'utf8').digest('hex');
}

async function createOrder(owner, planCode, requestId, term) {
  return await paymentService.main({
    schemaVersion: 2,
    action: 'createMembershipOrder',
    sessionToken: owner.sessionToken,
    planCode: planCode, term,
    loginCode: 'login-code-' + Math.random().toString(36).slice(2),
    clientRequestId: requestId || t.key(),
  });
}

async function notifyOrder(orderId, options) {
  const opt = options || {};
  const order = t.rows('payment_orders').find(function (row) { return row._id === orderId; });
  queryStatus = opt.queryStatus === undefined ? 2 : opt.queryStatus;
  queryFee = opt.queryFee === undefined ? order.amountCents : opt.queryFee;
  queryOrderId = opt.queryOrderId === undefined ? order.outTradeNo : opt.queryOrderId;
  const original = h.cloud.getWXContext();
  if (!opt.client) t.setWX({...original,OPENID:'',SOURCE:'mock_push'});
  try { return await paymentCallback.main({
    MsgType: 'event',
    Event: 'xpay_goods_deliver_notify',
    OpenId: order.payerOpenId,
    OutTradeNo: order.outTradeNo,
    WeChatPayInfo: { MchOrderNo: 'wx-order-' + order._id },
    GoodsInfo: { ProductId: opt.productId || order.productId, Quantity: opt.quantity === undefined ? 1 : opt.quantity },
  }); } finally { t.setWX(original); }
}

async function run() {
  await test('R17 cloud transport is ignored, untrusted business fields stay rejected',async()=>{
    resetPaymentState();
    const request={schemaVersion:2,action:'listMembershipCards',userInfo:{openId:'fake'},tcbContext:{role:'owner'}};
    assert.equal((await paymentService.main(request)).code,'UNAUTHORIZED');
    const owner=await ownerFixture();
    request.sessionToken=owner.sessionToken;
    assert.equal((await paymentService.main(request)).code,0);
    for(const key of ['role','tenantId','accountId','amountCents','unknown'])
      assert.equal((await paymentService.main({...request,[key]:'fake'})).code,'INVALID_PARAM');
  });
  await test('R17 closed and refunded orders must never reissue pay data or benefits',async()=>{
    for(const status of ['closed','refunded','refund_pending','applied']){
      resetPaymentState();const owner=await ownerFixture(),key=t.key();
      const order=(await createOrder(owner,'premium',key)).data;
      await t.db.collection('payment_orders').doc(order.orderId).update({data:{status}});
      assert.notEqual((await createOrder(owner,'premium',key)).code,0);
      assert.equal((await notifyOrder(order.orderId)).ErrCode,1);
      const reply=await paymentService.main({schemaVersion:2,action:'queryMembershipOrder',
        sessionToken:owner.sessionToken,orderId:order.orderId});
      if(['closed','refunded'].includes(status))assert.equal(reply.data.status,status);
      else assert.notEqual(reply.code,0);
      assert.equal(t.rows('tenant_subscriptions')[0].planCode,'free');
    }
  });
  await test('R17 test rejects live, client callbacks and unsigned HTTP',async()=>{
    const original=t.WX.ENV;
    try {
      t.CONFIG.environmentId=t.WX.ENV='test-d6go69838dda39cd3';
      resetPaymentState();const owner=await ownerFixture();
      assert.equal((await createOrder(owner,'premium')).code,'PAYMENT_NOT_ENABLED');
      assert.equal(t.rows('payment_orders').length,0);
      process.env.VIRTUAL_PAY_ENV='1';
      const created=await createOrder(owner,'premium');assert.equal(created.code,0);
      const id=created.data.orderId;
      assert.equal((await notifyOrder(id,{client:true})).ErrMsg,'UNTRUSTED_SOURCE');
      assert.equal((await paymentCallback.main({httpMethod:'POST',body:'unverified'})).ErrMsg,'UNTRUSTED_SOURCE');
      process.env.VIRTUAL_PAY_ENV='0';assert.equal((await notifyOrder(id)).ErrCode,1);
      assert.equal(t.rows('tenant_subscriptions')[0].planCode,'free');
      process.env.VIRTUAL_PAY_ENV='1';assert.equal((await notifyOrder(id)).ErrCode,0);
    } finally { t.CONFIG.environmentId=t.WX.ENV=original;resetPaymentState(); }
  });
  await test('R7-PAY-01 ordering uses server catalog and two official HMAC signatures', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 0, JSON.stringify(created));
    assert.strictEqual(created.data.amountCents, 5000);
    assert.strictEqual(created.data.payData.mode, 'short_series_goods');
    assert.strictEqual(created.data.payData.paySig, hmac('virtual-pay-app-key', 'requestVirtualPayment&' + created.data.payData.signData));
    assert.strictEqual(created.data.payData.signature, hmac('session-key-test', created.data.payData.signData));
    const row = t.rows('payment_orders')[0];
    assert.strictEqual(row.amountCents, 5000);
    assert.strictEqual(row.productId, 'product_premium_30d');
    assert(!JSON.stringify(row).includes('session-key-test'));
  });

  await test('R7-PAY-02 same clientRequestId replays same order and rejects plan change', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const key = t.key();
    const first = await createOrder(owner, 'premium', key);
    const replay = await createOrder(owner, 'premium', key);
    assert.strictEqual(first.data.orderId, replay.data.orderId);
    assert.strictEqual(t.rows('payment_orders').length, 1);
    const conflict = await createOrder(owner, 'supreme', key);
    assert.strictEqual(conflict.code, 'IDEMPOTENCY_CONFLICT');
  });

  await test('R7-PAY-03 query pending cannot grant membership', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    queryStatus = 1; queryFee = 5000; queryOrderId = created.data.outTradeNo;
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 0);
    assert.strictEqual(queried.data.paid, false);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-04 valid delivery notify applies premium exactly once', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    const first = await notifyOrder(created.data.orderId);
    assert.strictEqual(first.ErrCode, 0, JSON.stringify(first));
    const sub = t.rows('tenant_subscriptions')[0];
    assert.strictEqual(sub.planCode, 'premium');
    assert.strictEqual(sub.memberLimit, 100);
    const version = sub.version;
    const second = await notifyOrder(created.data.orderId);
    assert.strictEqual(second.ErrCode, 0);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].version, version);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].activeMemberCount, 0);
  });

  await test('R7-PAY-05 amount mismatch is rejected with zero entitlement writes', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    const result = await notifyOrder(created.data.orderId, { queryFee: 1 });
    assert.strictEqual(result.ErrCode, 1);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-06 product or quantity mismatch is rejected', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    queryStatus = 2; queryFee = 5000; queryOrderId = created.data.outTradeNo;
    const wrongProduct = await paymentCallback.main({
      Event: 'xpay_goods_deliver_notify',
      OutTradeNo: created.data.outTradeNo,
      WeChatPayInfo: { MchOrderNo: 'wx-product-mismatch' },
      GoodsInfo: { ProductId: 'wrong', Quantity: 1 },
    });
    assert.strictEqual(wrongProduct.ErrCode, 1);
    const wrongQty = await paymentCallback.main({
      Event: 'xpay_goods_deliver_notify',
      OutTradeNo: created.data.outTradeNo,
      WeChatPayInfo: { MchOrderNo: 'wx-qty-mismatch' },
      GoodsInfo: { ProductId: 'product_premium_30d', Quantity: 2 },
    });
    assert.strictEqual(wrongQty.ErrCode, 1);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-07 query order can apply membership when push is lost', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'supreme');
    queryStatus = 2; queryFee = 10000; queryOrderId = created.data.outTradeNo;
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 0, JSON.stringify(queried));
    assert.strictEqual(queried.data.status, 'applied');
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'supreme');
  });

  await test('R7-PAY-08 cross-account order query returns NOT_FOUND', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    t.setWX({ OPENID: 'payment-other', APPID: t.WX.APPID, ENV: t.WX.ENV, CLIENTIP: '127.0.0.1' });
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 'UNAUTHORIZED');
  });

  await test('R7-PAY-09 disabled configuration fails closed without order write', async function () {
    resetPaymentState();
    process.env.MEMBERSHIP_PAYMENT_ENABLED = '0';
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 'PAYMENT_NOT_ENABLED');
    assert.strictEqual(t.rows('payment_orders').length, 0);
  });

  await test('R7-PAY-10 same-plan renewal extends from current paid period', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const first = await createOrder(owner, 'premium');
    await notifyOrder(first.data.orderId);
    const beforeEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    t.setTime(Date.now() + 1000);
    const renewal = await createOrder(owner, 'premium');
    await notifyOrder(renewal.data.orderId);
    const afterEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    assert.strictEqual(afterEnd - beforeEnd, membership.DAY_MS * 30);
  });

  await test('R7-PAY-11 upgrade preserves remaining period and raises quota', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const premium = await createOrder(owner, 'premium');
    await notifyOrder(premium.data.orderId);
    const premiumEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    const supreme = await createOrder(owner, 'supreme');
    await notifyOrder(supreme.data.orderId);
    const sub = t.rows('tenant_subscriptions')[0];
    assert.strictEqual(sub.planCode, 'supreme');
    assert.strictEqual(sub.memberLimit, 1000);
    assert.strictEqual(sub.periodEndAt, premiumEnd + membership.DAY_MS * 30);
  });

  await test('R7-PAY-12 downgrade below active usage is blocked before payment', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    await t.db.collection('tenant_subscriptions').doc(owner.tenantId).update({ data: {
      planCode: 'supreme', planName: '高级会员', priceCents: 10000, durationDays: 30,
      memberLimit: 1000, activeMemberCount: 101, usageVersion: 2, status: 'active',
      periodStartAt: Date.now() - 86400000, periodEndAt: Date.now() + 29 * 86400000, version: 2,
    } });
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 'PLAN_CAPACITY_TOO_LOW');
    assert.strictEqual(t.rows('payment_orders').length, 0);
  });

  await test('R7-PAY-13 legacy callback missing success/mch fields fails closed', async function () {
    resetPaymentState();
    await ownerFixture();
    process.env.WX_PAY_SUB_MCH_ID = 'sub-mch-test';
    await t.db.collection('payment_orders').doc('legacy-callback-sec').set({ data: {
      _id: 'legacy-callback-sec',
      accountId: 'legacy-owner-account',
      purpose: 'owner_activation_test',
      outTradeNo: 'LEGACY-CALLBACK-SEC',
      amountCents: 10,
      payerOpenId: 'payment-owner',
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } });
    const missingFields = await paymentCallback.main({ outTradeNo: 'LEGACY-CALLBACK-SEC' });
    assert.strictEqual(missingFields.errcode, 1);
    assert.strictEqual(t.rows('payment_orders').find(function (row) {
      return row._id === 'legacy-callback-sec';
    }).status, 'pending');
    const missingMch = await paymentCallback.main({
      outTradeNo: 'LEGACY-CALLBACK-SEC',
      returnCode: 'SUCCESS',
      resultCode: 'SUCCESS',
      totalFee: 10,
      subOpenid: 'payment-owner',
    });
    assert.strictEqual(missingMch.errcode, 1);
    assert.strictEqual(t.rows('payment_orders').find(function (row) {
      return row._id === 'legacy-callback-sec';
    }).status, 'pending');
  });

  await test('R7-PAY-14 query-order 40001 clears cached access_token and retries with a fresh token', async function () {
    resetPaymentState();
    let tokenCalls = 0;
    let queryCalls = 0;
    paymentCallback._test.virtualQuery.setHttpClient(async function (options) {
      const url = String(options.url || '');
      if (url.indexOf('/cgi-bin/token') !== -1) {
        tokenCalls += 1;
        return { statusCode: 200, body: JSON.stringify({ access_token: 'fresh-token-' + tokenCalls, expires_in: 7200 }) };
      }
      if (url.indexOf('/xpay/query_order') !== -1) {
        queryCalls += 1;
        if (queryCalls === 1) {
          return { statusCode: 200, body: JSON.stringify({ errcode: 40001, errmsg: 'invalid credential' }) };
        }
        assert(url.indexOf('access_token=fresh-token-2') !== -1);
        return { statusCode: 200, body: JSON.stringify({
          errcode: 0,
          order: { order_id: 'VP-TOKEN-REFRESH', wx_order_id: 'wx-token', status: 2, order_fee: 5000, paid_fee: 5000, paid_time: 1 },
        }) };
      }
      throw new Error('UNEXPECTED_HTTP ' + url);
    });
    const input = {
      appid: t.WX.APPID,
      appSecret: 'token-refresh-secret',
      appKey: 'token-refresh-key',
      env: 0,
      openid: 'payment-owner',
      outTradeNo: 'VP-TOKEN-REFRESH',
    };
    await assert.rejects(paymentCallback._test.virtualQuery.queryOrder(input), /QUERY_ORDER_FAILED/);
    const result = await paymentCallback._test.virtualQuery.queryOrder(input);
    assert.strictEqual(result.orderId, 'VP-TOKEN-REFRESH');
    assert.strictEqual(tokenCalls, 2);
    assert.strictEqual(queryCalls, 2);
    paymentCallback._test.virtualQuery.setHttpClient(mockHttp);
    paymentCallback._test.virtualQuery.resetCache();
  });

  await test('R10-P01 missing environment, wrong app and disabled query block new orders', async () => {
    resetPaymentState();
    const owner = await ownerFixture();
    for (const [name,value] of [['VIRTUAL_PAY_ENV',''], ['VIRTUAL_PAY_ENV','2'],
      ['MINIPROGRAM_APPID','wrong-app'], ['VIRTUAL_PAY_QUERY_ENABLED','0'],
      ['VIRTUAL_PAY_PRODUCT_SUPREME','product_premium_30d']]) {
      configurePayment();
      process.env[name] = value;
      assert.equal((await createOrder(owner,'premium')).code, 'PAYMENT_NOT_ENABLED');
    }
    assert.equal(t.rows('payment_orders').length,0);
  });

  await test('R10-P02 invalid payer, missing product, wrong amount and refund proof never grant', async () => {
    resetPaymentState();
    const owner = await ownerFixture();
    const order = (await createOrder(owner,'premium')).data;
    queryStatus = 2; queryFee = 5000;
    const query = () => paymentService.main({schemaVersion:2,action:'queryMembershipOrder',
      orderId:order.orderId,sessionToken:owner.sessionToken});
    for (const status of [3,4,5,6,8]) {
      queryStatus = status;
      assert.equal((await query()).data.status,'pending');
    }
    queryStatus = 2;
    for (const extra of [{paid_fee:1},{order_type:1},{order_type:false},{wx_order_id:''},{status:null},{status:''},{status:false}]) {
      const http = async options => {
        const response = await mockHttp(options);
        const parsed = JSON.parse(response.body);
        if (parsed.order) Object.assign(parsed.order,extra);
        return {...response,body:JSON.stringify(parsed)};
      };
      paymentService._test.virtualPay.setHttpClient(http);
      paymentCallback._test.virtualQuery.setHttpClient(http);
      try {
        assert.equal((await query()).code,'status' in extra?'PAYMENT_QUERY_FAILED':'PAYMENT_MISMATCH');
        assert.equal((await notifyOrder(order.orderId)).ErrCode,1);
      } finally {
        paymentService._test.virtualPay.setHttpClient(mockHttp);
        paymentCallback._test.virtualQuery.setHttpClient(mockHttp);
      }
    }
    const row = t.rows('payment_orders')[0];
    for (const [openid,product] of [['wrong',row.productId],[row.payerOpenId,'']]) {
      const reply = await paymentCallback.main({Event:'xpay_goods_deliver_notify',OutTradeNo:row.outTradeNo,
        OpenId:openid,GoodsInfo:{ProductId:product,Quantity:1}});
      assert.equal(reply.ErrCode,1);
    }
    assert.equal(t.rows('tenant_subscriptions')[0].planCode,'free');
  });

  await test('R10-P03 stop new purchases, query old paid order and ignore repeat push', async () => {
    resetPaymentState();
    const owner = await ownerFixture();
    const order = (await createOrder(owner,'premium')).data;
    queryStatus=2; queryFee=5000;
    process.env.MEMBERSHIP_PAYMENT_ENABLED='0';
    assert.equal((await createOrder(owner,'premium')).code,'PAYMENT_NOT_ENABLED');
    const result=await paymentService.main({schemaVersion:2,action:'queryMembershipOrder',
      orderId:order.orderId,sessionToken:owner.sessionToken});
    assert.equal(result.data.status,'applied');
    const version = t.rows('tenant_subscriptions')[0].version;
    assert.equal((await notifyOrder(order.orderId)).ErrCode,0);
    assert.equal(t.rows('tenant_subscriptions')[0].version,version);
  });

  await test('R10-P04 live tenant refuses sandbox orders and sandbox entitlement delivery', async () => {
    const savedEnv = t.WX.ENV;
    try {
      // The mock SDK remains installed. Only its synthetic context changes.
      t.CONFIG.environmentId = t.WX.ENV = 'cloud1-d0g54l5o1508c879f';
      resetPaymentState();
      const owner = await ownerFixture();
      process.env.VIRTUAL_PAY_ENV = '1';
      assert.equal((await createOrder(owner,'premium')).code,'PAYMENT_NOT_ENABLED');
      assert.equal(t.rows('payment_orders').length,0);
      process.env.VIRTUAL_PAY_ENV = '0';
      const created = await createOrder(owner,'premium');
      assert.equal(created.code,0);
      await t.db.collection('payment_orders').doc(created.data.orderId).update({data:{env:1}});
      process.env.VIRTUAL_PAY_ENV = '1';
      assert.equal((await notifyOrder(created.data.orderId)).ErrCode,1);
      assert.equal(t.rows('tenant_subscriptions')[0].planCode,'free');
    } finally {
      t.CONFIG.environmentId = t.WX.ENV = savedEnv;
      resetPaymentState();
    }
  });

  const reminder = require('../../../cloudfunctions/membershipReminder');
  const day = 86400000;
  const templateId = 'fake-member-template';
  async function reminderFixture() {
    resetPaymentState();
    process.env.MEMBERSHIP_REMINDER_ENABLED = '1';
    process.env.MEMBERSHIP_REMINDER_TEMPLATE_ID = templateId;
    const owner = await ownerFixture();
    const order = (await createOrder(owner, 'premium')).data;
    assert.equal(order.renewalTemplateId, templateId);
    const event = { schemaVersion: 2, action: 'subscribeRenewalReminder', templateId,
      sessionToken: owner.sessionToken, orderId: order.orderId };
    return { owner, order, event };
  }

  await test('R11-EXPIRY Beijing display and exact expiry instant', async function () {
    const end = Date.parse('2026-12-31T16:05:00Z');
    const plan = now => agentCode._test.effectiveSubscription({ planCode:'premium', periodEndAt:end }, now);
    assert.equal(plan(end - 1).expiryText,'2027-01-01 00:05:00');
    assert.equal(plan(end - 1).planName, '初级会员');
    assert.equal(plan(end).planCode, 'free');
    assert.equal(plan(end).expiredPaidPlan,'premium');
  });

  await test('R11-REMINDER consent before delivery, exact date, replay safe', async function () {
    const { event, order } = await reminderFixture();
    assert.equal((await paymentService.main({ ...event, templateId: 'wrong' })).code, 'INVALID_PARAM');
    assert.equal((await paymentService.main({ ...event, touser:'other' })).code, 'INVALID_PARAM');
    assert.equal((await paymentService.main(event)).code, 0);
    assert.equal((await paymentService.main(event)).code, 0);
    const messages = [];
    const send = async m => { messages.push(m); return {errCode:0}; };
    const run = now => reminder._test.run(now, send);
    assert.equal((await run(Date.now()+27*day)).sent, 0);
    assert.equal((await notifyOrder(order.orderId)).ErrCode, 0);
    const end = t.rows('tenant_subscriptions')[0].periodEndAt;
    assert.equal(t.rows('payment_orders')[0].membershipEndsAt, end);
    assert.equal((await run(end-4*day)).sent, 0);
    assert.equal((await reminder.main({ Type:'Timer', TriggerName:'membershipRenewal' })).disabled, true);
    assert.equal((await run(end-3*day)).sent, 1);
    assert.equal((await run(end-3*day)).sent, 0);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].data.short_thing1.value, '初级会员');
    assert.deepStrictEqual(Object.keys(messages[0].data),['short_thing1','time2','thing3']);
    assert.equal(messages[0].data.time2.value, new Date(end+28800000).toISOString().slice(0,16).replace('T',' '));
    assert.equal(messages[0].touser, t.rows('payment_orders')[0].payerOpenId);
    assert.notEqual((await paymentService.main(event)).code, 0);
  });

  await test('R11-QUERY accept after query, missing template and send failure do not re-send', async function () {
    const { event } = await reminderFixture();
    queryStatus = 2;
    const {templateId: ignored, ...query} = event;
    assert.equal((await paymentService.main({...query,action:'queryMembershipOrder'})).data.status,'applied');
    const due = t.rows('tenant_subscriptions')[0].periodEndAt - 3*day;
    assert.equal((await paymentService.main(event)).code,0);
    delete process.env.MEMBERSHIP_REMINDER_TEMPLATE_ID;
    assert.equal((await reminder._test.run(due)).disabled,true);
    process.env.MEMBERSHIP_REMINDER_TEMPLATE_ID = templateId;
    let attempts = 0;
    const send = async () => { attempts++; throw Error('unknown outcome'); };
    assert.equal((await reminder._test.run(due,send)).failed,1);
    await reminder._test.run(due,send);
    assert.equal(attempts,1);
  });

  await test('R11-STALE newer paid order or revoked owner invalidates reminder', async function () {
    for (const revoke of [false,true]) {
      const {event,order,owner} = await reminderFixture();
      assert.equal((await notifyOrder(order.orderId)).ErrCode,0);
      assert.equal((await paymentService.main(event)).code,0);
      const due = t.rows('tenant_subscriptions')[0].periodEndAt - 3*day;
      if (revoke) {
        await t.db.collection('owner_entitlements').doc(t.rows('owner_entitlements')[0]._id).update({data:{state:'revoked'}});
        assert.equal((await paymentService.main(event)).code,'FORBIDDEN');
      } else {
        const newer = await createOrder(owner,'supreme');
        assert.equal((await notifyOrder(newer.data.orderId)).ErrCode,0);
      }
      assert.equal((await reminder._test.run(due,async()=>{throw Error('unreachable');})).skipped,1);
    }
  });

  await test('R11-ORDER any time before expiry renews, exact expiry and later start new', async function () {
    for (const offset of [-365*day,-30*day,-4*day,-3*day,-1,0,1,day,2*day,3*day]) {
      resetPaymentState();
      const owner = await ownerFixture();
      const end = Date.now() - offset;
      await t.db.collection('tenant_subscriptions').doc(owner.tenantId).update({data:{
        periodEndAt:end,planCode:'premium',planName:'初级会员',status:'active',memberLimit:100,
      }});
      const order = await createOrder(owner,'premium');
      assert.equal(order.code,0);
      assert.equal(order.data.purchaseKind,offset<0?'renew':'new');
      assert.equal((await notifyOrder(order.data.orderId)).ErrCode,0);
      assert.equal(t.rows('payment_orders')[0].purchaseKind,offset<0?'renew':'new');
      assert.equal(t.rows('tenant_subscriptions')[0].periodEndAt,Math.max(Date.now(),end)+30*day);
    }
  });

  await test('R11-CROSS purchase created before expiry but confirmed afterwards starts at confirmation', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    await t.db.collection('tenant_subscriptions').doc(owner.tenantId).update({data:{
      periodEndAt:Date.now()+1000,planCode:'premium',status:'active',memberLimit:100,
    }});
    const order = await createOrder(owner,'premium');
    assert.equal(order.data.purchaseKind,'renew');
    t.setTime(Date.now()+2000);
    assert.equal((await notifyOrder(order.data.orderId)).ErrCode,0);
    assert.equal(t.rows('payment_orders')[0].purchaseKind,'new');
    assert.equal(t.rows('tenant_subscriptions')[0].periodEndAt,Date.now()+30*day);
  });

  await test('R11-CARDS six fixed prices, term replay conflicts, delivery via callback and query', async function () {
    const list = owner => paymentService.main({action:'listMembershipCards',schemaVersion:2,sessionToken:owner.sessionToken});
    const keys = ['PREMIUM_QUARTER','PREMIUM_YEAR','SUPREME_QUARTER','SUPREME_YEAR'].map(k=>'VIRTUAL_PAY_PRODUCT_'+k);
    try {
      resetPaymentState();
      const initial = await ownerFixture();
      for (const key of keys) process.env[key] = 'mock_'+key;
      delete process.env.MEMBERSHIP_LONG_CARDS_ENABLED;
      assert.equal((await list(initial)).data.cards.length,2);
      assert.equal((await createOrder(initial,'premium',null,'quarter')).code,'PAYMENT_NOT_ENABLED');
      process.env.MEMBERSHIP_LONG_CARDS_ENABLED = '1';
      const cards = (await list(initial)).data.cards;
      assert.deepStrictEqual(cards.map(c=>[c.priceCents,c.durationDays]),
        [[5000,30],[13500,90],[48000,365],[10000,30],[27000,90],[96000,365]]);
      for (const c of cards) {
        resetPaymentState();
        const owner=await ownerFixture(), key=t.key();
        const created=await createOrder(owner,c.planCode,key,c.term);
        assert.equal(created.code,0);
        const order=created.data;
        assert.equal(JSON.parse(order.payData.signData).goodsPrice,c.priceCents);
        assert.equal(order.term,c.term);
        assert.equal((await createOrder(owner,c.planCode,key,c.term==='year'?'month':'year')).code,'IDEMPOTENCY_CONFLICT');
        if (c.planCode==='premium') assert.equal((await notifyOrder(order.orderId)).ErrCode,0);
        else {
          queryStatus=2; queryFee=c.priceCents;
          process.env.MEMBERSHIP_LONG_CARDS_ENABLED='0';
          const reply=await paymentService.main({schemaVersion:2,sessionToken:owner.sessionToken,action:'queryMembershipOrder',orderId:order.orderId});
          assert.equal(reply.data.status,'applied');
          process.env.MEMBERSHIP_LONG_CARDS_ENABLED='1';
        }
        const sub=t.rows('tenant_subscriptions')[0];
        assert.equal(sub.periodEndAt,Date.now()+c.durationDays*day);
        assert.equal(sub.term,c.term);
      }
      resetPaymentState();
      const owner = await ownerFixture();
      process.env[keys[0]]=process.env.VIRTUAL_PAY_PRODUCT_SUPREME;
      assert.equal((await createOrder(owner,'premium',null,'quarter')).code,'PAYMENT_NOT_ENABLED');
      assert.equal((await createOrder(owner,'supreme')).code,'PAYMENT_NOT_ENABLED');
      assert.equal((await createOrder(owner,'supreme',null,'other')).code,'INVALID_PARAM');
    } finally {
      for (const key of keys) delete process.env[key];
      delete process.env.MEMBERSHIP_LONG_CARDS_ENABLED;
    }
  });

  console.log('MEMBERSHIP-PAYMENT PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; REAL PAY/IAP/CALLBACK PUSH NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
}

run().catch(function (error) {
  console.error('MEMBERSHIP_PAYMENT_RUNNER_FAILURE ' + (error && error.stack || error));
  process.exitCode = 1;
});
