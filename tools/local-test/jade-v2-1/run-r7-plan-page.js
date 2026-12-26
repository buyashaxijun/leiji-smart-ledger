'use strict';

const assert = require('assert/strict');
const wxMock = require('../mock-wx');

wxMock.install();

const session = require('../../../utils/session-state');
const cloud = require('../../../utils/cloud');
const state = wxMock.state;

const calls = [];
let loginCalls = 0;
let paymentCalls = 0;
let paymentPayload = null;
let cloudHandler = null;

cloud.call = async function (name, data) {
  const event = Object.assign({}, data || {});
  calls.push({ name: name, data: event });
  if (!cloudHandler) throw Object.assign(new Error('NO_MOCK_HANDLER'), { code: 'INTERNAL' });
  if (event.action === 'listMembershipCards') return {cards: [
    {planCode:'premium',term:'month',priceCents:5000,durationDays:30},
    {planCode:'supreme',term:'month',priceCents:10000,durationDays:30},
    {planCode:'premium',term:'quarter',priceCents:13500,durationDays:90},
  ]};
  const result = await cloudHandler(name, event);
  if (event.action === 'createMembershipOrder') return Object.assign({
    planCode:event.planCode,term:event.term,amountCents:event.term==='quarter'?13500:(event.planCode==='premium'?5000:10000),
  },result);
  return result;
};

session.capture = function () { return { accountId: 'acct-r7', scope: 'r7-page' }; };
session.alive = function () { return true; };
session.authState = function () {
  return {
    accountId: 'mock-page-account', tenant: {tenantId:'mock-tenant'},
    contextToken: 'ctx-r7-plan-page-1234567890',
    sessionToken: 'session-r7-plan-page-1234567890',
  };
};
session.requestId = function () { return 'r7-plan-page-1234567890'; };
session.themeOf = function () { return 'light'; };

function reset(system, options) {
  wxMock.reset();
  calls.length = 0;
  loginCalls = 0;
  paymentCalls = 0;
  paymentPayload = null;
  cloudHandler = options && options.handler || null;
  global.wx.getSystemInfoSync = function () { return Object.assign({}, system || {}); };
  global.wx.canIUse = function () { return !!(options && options.canIUse); };
  global.wx.login = function (input) {
    loginCalls += 1;
    if (input && typeof input.success === 'function') input.success({ code: 'login-code-r7-1234567890abcdef' });
  };
  global.wx.requestVirtualPayment = function (input) {
    paymentCalls += 1;
    paymentPayload = Object.assign({}, input || {});
    if (options && options.paymentFailure) input.fail({ errCode: -2, errMsg: 'cancel' });
    else input.success({ errMsg: 'requestVirtualPayment:ok' });
  };
  state.app = {
    globalData: {
      auth: {
        sessionToken: 'session-r7-plan-page-1234567890',
        contextToken: 'ctx-r7-plan-page-1234567890',
      },
    },
  };
}

function page() {
  return wxMock.instantiate(wxMock.loadPage('pages/admin/agent-plan/agent-plan.js'));
}

const tests = [];
function test(id, title, fn) { tests.push({ id: id, title: title, fn: fn }); }

test('R7-PAGE-01', '基础库低于 2.19.2 时不建单、不拉起支付', async function () {
  reset({ platform: 'android', SDKVersion: '2.19.1', version: '8.0.50' }, {
    canIUse: false,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      throw new Error('unexpected call ' + name);
    },
  });
  const p = page();
  await p.onLoad();
  await p.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  assert.equal(p.data.paySupported, false);
  assert.equal(loginCalls, 0);
  assert.equal(calls.filter(function (call) { return call.name === 'paymentService'; }).length, 0);
  assert(p.data.notice.indexOf('基础库') === -1, '页面按微信版本给出提示');
  return 'SDK2.19.1 禁购，支付调用0';
});

test('R7-PAGE-02', 'iOS 微信 8.0.67 禁购，8.0.68 放行', async function () {
  reset({ platform: 'ios', SDKVersion: '2.33.0', version: '8.0.67' }, {
    canIUse: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      return null;
    },
  });
  const old = page();
  await old.onLoad();
  await old.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  assert.equal(old.data.paySupported, false);
  assert(old.data.notice.indexOf('8.0.68') !== -1);
  assert.equal(loginCalls, 0);

  reset({ platform: 'ios', SDKVersion: '2.33.0', version: '8.0.68' }, {
    canIUse: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      if (name === 'paymentService' && event.action === 'createMembershipOrder') {
        return { orderId: 'vpm-page', status: 'pending', payData: { signData: '{}', mode: 'short_series_goods', paySig: 'ps', signature: 'us' } };
      }
      if (name === 'paymentService' && event.action === 'queryMembershipOrder') return { status: 'applied', planCode: 'premium' };
      throw new Error('unexpected call ' + name);
    },
  });
  const ready = page();
  await ready.onLoad();
  await ready.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  assert.equal(loginCalls, 1);
  assert.equal(paymentCalls, 1);
  return 'iOS67禁用；iOS68完成login→create→request→query';
});

test('R7-PAGE-03', '前端 success 只触发查单，服务端 applied 后才显示会员生效', async function () {
  let queryCount = 0;
  reset({ platform: 'android', SDKVersion: '2.33.0', version: '8.0.50' }, {
    canIUse: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      if (name === 'paymentService' && event.action === 'createMembershipOrder') {
        return { orderId: 'vpm-page-happy', status: 'pending', payData: { signData: '{"a":1}', mode: 'short_series_goods', paySig: 'ps', signature: 'us' } };
      }
      if (name === 'paymentService' && event.action === 'queryMembershipOrder') {
        queryCount += 1;
        return queryCount < 2 ? { status: 'pending' } : { status: 'applied', planCode: 'premium' };
      }
      throw new Error('unexpected call ' + name);
    },
  });
  const p = page();
  await p.onLoad();
  await p.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  const order = calls.filter(function (call) { return call.name === 'paymentService'; });
  assert.deepEqual(order.map(function (call) { return call.data.action; }), [
    'listMembershipCards', 'createMembershipOrder', 'queryMembershipOrder', 'queryMembershipOrder',
  ]);
  assert.equal(loginCalls, 1);
  assert.equal(paymentCalls, 1);
  assert.deepEqual(paymentPayload, { signData: '{"a":1}', mode: 'short_series_goods', paySig: 'ps', signature: 'us', success: paymentPayload.success, fail: paymentPayload.fail });
  assert(p.data.notice.indexOf('已生效') !== -1);
  assert.equal(p.data.paying, false);
  return '前端success→查单2次→applied 才生效';
});

test('R7-PAGE-04', '前端 success 但服务端仍 pending 时明确“确认中”，不本地授益', async function () {
  reset({ platform: 'android', SDKVersion: '2.33.0', version: '8.0.50' }, {
    canIUse: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      if (name === 'paymentService' && event.action === 'createMembershipOrder') {
        return { orderId: 'vpm-page-pending', status: 'pending', payData: { signData: '{}', mode: 'short_series_goods', paySig: 'ps', signature: 'us' } };
      }
      if (name === 'paymentService' && event.action === 'queryMembershipOrder') return { status: 'pending' };
      throw new Error('unexpected call ' + name);
    },
  });
  const p = page();
  await p.onLoad();
  await p.onBuy({ currentTarget: { dataset: { planCode: 'supreme' } } });
  assert(p.data.notice.indexOf('到账确认中') !== -1);
  assert.equal(p.data.notice.indexOf('已生效'), -1);
  assert.equal(p.data.plan.planCode, 'free');
  return 'pay success + server pending：不本地改会员';
});

test('R7-PAGE-05', '用户取消后先核对原单，未配置不调起支付', async function () {
  reset({ platform: 'android', SDKVersion: '2.33.0', version: '8.0.50' }, {
    canIUse: true,
    paymentFailure: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      if (name === 'paymentService' && event.action === 'createMembershipOrder') {
        return { orderId: 'vpm-page-cancel', status: 'pending', payData: { signData: '{}', mode: 'short_series_goods', paySig: 'ps', signature: 'us' } };
      }
      throw new Error('unexpected call ' + name);
    },
  });
  const cancelled = page();
  await cancelled.onLoad();
  await cancelled.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  assert.equal(cancelled.data.pendingOrder,true);
  assert(!cancelled.data.notice.includes('未扣款'));
  assert(cancelled.data.notice.includes('勿重复付款'));
  cloudHandler=async(name,event)=>event.action==='queryMembershipOrder'?{status:'applied'}:
    {plan:{planCode:'premium',activeMemberCount:0,memberLimit:100}};
  await cancelled.onQuery();
  assert.equal(cancelled.data.pendingOrder,false);
  assert.equal(cancelled.data.plan.planCode,'premium');
  assert.equal(paymentCalls,1);
  assert.equal(calls.filter(c=>c.data.action==='queryMembershipOrder').length,2);

  reset({ platform: 'android', SDKVersion: '2.33.0', version: '8.0.50' }, {
    canIUse: true,
    handler: function (name, event) {
      if (name === 'agentCode' && event.action === 'planStatus') return { plan: { planCode: 'free', planName: '免费版', activeMemberCount: 0, memberLimit: 10 } };
      if (name === 'paymentService' && event.action === 'createMembershipOrder') {
        throw Object.assign(new Error('disabled'), { code: 'PAYMENT_NOT_ENABLED', retryable: false });
      }
      throw new Error('unexpected call ' + name);
    },
  });
  const disabled = page();
  await disabled.onLoad();
  await disabled.onBuy({ currentTarget: { dataset: { planCode: 'premium' } } });
  assert.equal(disabled.data.notice, '会员支付尚未完成平台配置');
  assert.equal(paymentCalls, 0);
  return '取消保留订单并查单，PAYMENT_NOT_ENABLED 不拉起支付';
});

test('R10-PAGE-06', '断网后重进只查原单，不再拉起付款', async function () {
  let offline = true;
  reset({platform:'android',SDKVersion:'2.33.0',version:'8.0.50'}, {
    canIUse:true,
    handler(name, event) {
      if (name === 'agentCode') return {plan:{planCode:offline?'free':'premium'}};
      if (event.action === 'createMembershipOrder') return {orderId:'vpm_test',payData:{signData:'mock'}};
      if (offline) throw new Error('offline');
      assert.equal(event.orderId,'vpm_test');
      return {status:'applied'};
    },
  });
  const first=page();
  await first.onLoad();
  await first.onBuy({currentTarget:{dataset:{planCode:'premium'}}});
  assert.equal(first.data.pendingOrder,true);
  first.onUnload();
  offline=false;
  const second=page();
  await second.onLoad();
  assert.equal(second.data.pendingOrder,false);
  assert(second.data.notice.includes('已生效'));
  assert.equal(paymentCalls,1);
  assert.equal(calls.filter(c=>c.data.action==='createMembershipOrder').length,1);
  return 'one payment, original order recovered';
});

test('R11-PAGE-01', '每次支付成功请求一次提醒，拒绝或登记失败不影响到账', async function () {
  for (const mode of ['accept','reject','error','register-error','cancel']) {
    let prompts = 0, saves = 0;
    reset({ platform:'android', SDKVersion:'2.33.0' }, {
      paymentFailure: mode === 'cancel',
      handler(name, event) {
        if (name === 'agentCode') return {plan:{planCode:'premium'}};
        if (event.action === 'createMembershipOrder') return { orderId:'vpm_'+paymentCalls,
          payData:{signData:'mock'}, renewalTemplateId:'tmpl' };
        if (event.action === 'subscribeRenewalReminder') {
          saves++;
          assert.equal(event.templateId,'tmpl');
          if (mode === 'register-error') throw Error('offline');
          return {registered:true};
        }
        return {status:'applied'};
      },
    });
    wx.requestSubscribeMessage = input => {
      prompts++;
      if (mode === 'error') return input.fail({});
      input.success({tmpl:mode === 'reject' ? 'reject' : 'accept'});
    };
    const p=page();
    await p.onLoad();
    for (let i=0;i<2;i++) {
      await p.onBuy({currentTarget:{dataset:{planCode:'premium'}}});
      await p.onQuery();
      if (mode !== 'cancel') assert(p.data.notice.includes('已生效'));
      if (mode === 'accept') assert(p.data.reminderNotice.includes('已登记'));
      if (mode === 'register-error') assert(p.data.reminderNotice.includes('未能'));
    }
    assert.equal(prompts, mode === 'cancel' ? 0 : 2);
    assert.equal(saves, ['accept','register-error'].includes(mode) ? 2 : 0);
  }
});

test('R11-PAGE-02', '有效期内任意时间开通季卡，到期后为新购，金额变化阻断支付', async function () {
  let expired = false;
  let mismatch = false;
  reset({platform:'android',SDKVersion:'2.33.0'}, {
    handler(name, event) {
      if (name === 'agentCode') return {plan:expired ? {planCode:'free',expiredPaidPlan:'premium'} : {planCode:'premium'}};
      if (event.action === 'createMembershipOrder') return {orderId:'vpm_quarter',
        amountCents:mismatch?5000:13500, payData:{signData:'mock'}};
      return {status:'applied'};
    },
  });
  const p=page();
  await p.onLoad();
  const click = () => p.onBuy({currentTarget:{dataset:{planCode:'premium',term:'quarter'}}});
  assert.equal(p.data.plans[0].renewing,true);
  await click();
  assert.equal(paymentCalls,1);
  assert.equal(calls.find(c=>c.data.action==='createMembershipOrder').data.term,'quarter');
  expired = true;
  await p.onShow();
  assert.equal(p.data.plans[0].renewing,false);
  mismatch = true;
  await click();
  assert.equal(paymentCalls,1);
  assert(p.data.notice.includes('套餐已变化'));
});

test('R12-NAME', '代理码和会员页按档位显示现名，兼容旧云函数', async function () {
  for (const [planCode, expected] of [['free','免费版'],['premium','初级会员'],['supreme','高级会员']]) {
    const plan = {planCode,planName:'历史名称',activeMemberCount:7};
    reset({platform:'android',SDKVersion:'2.33.0'}, {handler: () => ({plan})});
    const detail = page();
    const agent = wxMock.instantiate(wxMock.loadPage('pages/admin/agent-code/agent-code.js'));
    agent.setData({role:'admin'});
    await detail.onLoad();
    await agent.loadCode(false);
    for (const view of [detail,agent]) {
      assert.equal(view.data.plan.planName, expected);
      assert.equal(view.data.plan.activeMemberCount,7);
      assert.equal(view.data.plan.planCode,planCode);
    }
    assert.deepEqual(detail.data.plans.map(p=>p.planName),['初级会员','高级会员']);
    assert.equal(plan.planName,'历史名称');
  }
});

test('R17-END','本地原单确认已关闭或已退款后解除等待，不拉起支付',async()=>{
 for(const status of ['closed','refunded']){
   reset({platform:'android',SDKVersion:'2.33.0',version:'8.0.50'}, {
     canIUse:true,handler(name,event){
       if(name==='agentCode')return {plan:{planCode:'free'}};
       assert.equal(event.action,'queryMembershipOrder');return {status};
     },
   });
   wx.setStorageSync('membership.pending.mock-page-account.mock-tenant','vpm_test');
   const p=page();await p.onLoad();assert.equal(p.data.pendingOrder,false);
   assert(p.data.notice.includes(status==='closed'?'已关闭':'已退款'));
   assert.equal(paymentCalls,0);
 }
});
test('R17-DATE','北京时间临期、到期和满额提示',async()=>{
 const {displayPlan}=require('../../../utils/membership-display');
 const now=Date.UTC(2026,0,1,16),day=86400000;
 const plan={planCode:'premium',activeMemberCount:100,memberLimit:100,periodEndAt:now+4*day-1};
 assert(displayPlan(plan,now).expiryNotice.includes('3 天'));
 assert(displayPlan(plan,now).capacityNotice.includes('已满'));
 assert(!displayPlan({...plan,periodEndAt:now+4*day},now).expiryNotice);
 assert(displayPlan({...plan,periodEndAt:now+1},now).expiryNotice.includes('今天'));
 const expired=displayPlan({...plan,planCode:'free',expiredPaidPlan:'premium',memberLimit:10,periodEndAt:now},now);
 assert(expired.expiryNotice.includes('到期'));assert(expired.capacityNotice.includes('超出'));
 assert(!displayPlan({planCode:'free',memberLimit:10,activeMemberCount:9},now).capacityNotice);
});
(async function main() {
  let pass = 0;
  let fail = 0;
  for (const item of tests) {
    try {
      const note = await item.fn();
      pass += 1;
      console.log('[PASS] ' + item.id + ' ' + item.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      console.log('[FAIL] ' + item.id + ' ' + item.title + ' -- ' + ((err && err.message) || err));
      if (process.env.R7_DEBUG) console.error(err && err.stack || err);
    }
  }
  console.log('R7-PLAN-PAGE PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; WECHAT/DEVICE/REAL PAY NOT VERIFIED');
  process.exit(fail ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
