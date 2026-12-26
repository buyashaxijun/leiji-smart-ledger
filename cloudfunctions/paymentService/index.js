'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const auth = require('./lib/auth');
const membership = require('./lib/membership');
const virtualPay = require('./lib/virtual-pay-client');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const AMOUNT_CENTS = 10;
const PURPOSE = 'owner_activation_test';

function requestId() { return 'pay-' + crypto.randomBytes(8).toString('hex'); }
function ok(data) { return { code: 0, data: data }; }
function fail(code, id, retryable) { return { code: code, message: code, requestId: id, retryable: !!retryable }; }
function config() {
  return {
    enabled: process.env.PAYMENT_ENABLED === '1', subMchId: String(process.env.WX_PAY_SUB_MCH_ID || '').trim(),
    envId: String(process.env.WX_PAY_ENV_ID || process.env.R4_ENTRY_ENV_ID || '').trim(), callback: 'paymentCallback',
  };
}
function configured(c) { return !!(cloud.getWXContext().ENV !== 'test-d6go69838dda39cd3' && c.enabled && c.subMchId && c.envId); }
function productIdFor(planCode, term = 'month') {
  const suffix = term === 'month' ? '' : '_' + term.toUpperCase();
  return String(process.env['VIRTUAL_PAY_PRODUCT_' + planCode.toUpperCase() + suffix] || '').trim();
}

function available(card) {
  if (card.term !== 'month' && process.env.MEMBERSHIP_LONG_CARDS_ENABLED !== '1') return false;
  const id = productIdFor(card.planCode, card.term);
  if (!id) return false;
  let count = 0;
  for (const code of ['premium', 'supreme']) {
    for (const term of ['month', 'quarter', 'year']) {
      if (productIdFor(code, term) === id) count++;
    }
  }
  return count === 1;
}

async function listMembershipCards(loaded) {
  await ownerTenantOf(loaded);
  const cards = [];
  for (const planCode of ['premium', 'supreme']) {
    for (const term of ['month', 'quarter', 'year']) {
      const card = membership.cardOf(planCode, term);
      const config = virtualConfig(planCode, term);
      if (config.enabled && config.queryEnabled && config.appid === loaded.wx.appid &&
          virtualConfigured(config) && available(card)) cards.push(card);
    }
  }
  return ok({ cards });
}

function virtualConfig(planCode, term) {
  const plan = membership.planOf(planCode);
  return {
    enabled: process.env.MEMBERSHIP_PAYMENT_ENABLED === '1',
    appid: String(process.env.MINIPROGRAM_APPID || '').trim(),
    appSecret: String(process.env.WX_APP_SECRET || '').trim(),
    offerId: String(process.env.VIRTUAL_PAY_OFFER_ID || '').trim(),
    appKey: String(process.env.VIRTUAL_PAY_APP_KEY || '').trim(),
    env: /^[01]$/.test(process.env.VIRTUAL_PAY_ENV || '') ? Number(process.env.VIRTUAL_PAY_ENV) : NaN,
    productId: plan ? productIdFor(plan.planCode, term) : '',
    queryEnabled: process.env.VIRTUAL_PAY_QUERY_ENABLED !== '0',
  };
}
function virtualConfigured(c) {
  // 项目 9 当前业务库不得接收沙箱会员权益。
  const runtime = cloud.getWXContext();
  const allowed = runtime.ENV === 'test-d6go69838dda39cd3' ? 1 :
    runtime.ENV === 'cloud1-d0g54l5o1508c879f' ? 0 : null;
  return !!(c.appid && c.appSecret && c.offerId && c.appKey && c.productId &&
    c.appid === 'wx18411c8100c8cf95' && runtime.APPID === c.appid && allowed !== null && c.env === allowed);
}
function orderIdFor(accountId, clientRequestId) { return 'po_' + auth.hash(accountId + '\0' + clientRequestId).slice(0, 40); }
function outTradeNoFor(accountId, clientRequestId) { return 'OT' + auth.hash(accountId + '\0' + clientRequestId).slice(0, 30); }
function publicOrder(row) {
  return { orderId: row._id, outTradeNo: row.outTradeNo, amountCents: row.amountCents, status: row.status,
    payment: row.payment || null, paidAt: row.paidAt || null };
}
async function getOrder(id) { const r = await db.collection('payment_orders').doc(id).get().catch(function () { return null; }); return r && r.data || null; }

async function ownerTenantOf(loaded) {
  const found = await db.collection('owner_entitlements').where({
    accountId: loaded.account._id,
    state: 'active',
  }).limit(1).get();
  const row = found && found.data && found.data[0];
  if (!row || row.deleted === true || !row.tenantId) {
    const e = new Error('FORBIDDEN');
    e.code = 'FORBIDDEN';
    throw e;
  }
  return String(row.tenantId);
}

function membershipPublic(order) {
  return membership.publicMembershipOrder(order);
}

function membershipPayData(order, sessionKey, c) {
  const signData = String(order.signData || '');
  return {
    signData: signData,
    mode: 'short_series_goods',
    paySig: membership.paySig(signData, c.appKey),
    signature: membership.userSignature(signData, sessionKey),
  };
}

async function paymentDoc(ref) {
  try {
    const result = await ref.get();
    return result && result.data || null;
  } catch (e) {
    if (e && (e.code === 'DATABASE_DOCUMENT_NOT_EXIST' ||
        /document.*(not exist|not found)/i.test(String(e.message || '')))) return null;
    throw e;
  }
}

async function applyMembershipOrder(orderId, proof, nowMs) {
  return await db.runTransaction(async function (tx) {
    const fresh = await tx.collection('payment_orders').doc(String(orderId)).get().catch(function () { return null; });
    const order = fresh && fresh.data;
    if (!order) throw membership.error('ORDER_NOT_FOUND');
    if (order.deleted || !['pending', 'applied', 'paid'].includes(order.status) ||
        order.payerOpenId !== proof.payerOpenId || order.accountId !== proof.accountId ||
        order.tenantId !== proof.tenantId || order.productId !== proof.productId ||
        order.env !== proof.env || order.offerId !== proof.offerId) throw membership.error('PAYMENT_MISMATCH');
    if ((order.status === 'applied') !== !!order.appliedAt) throw membership.error('PAYMENT_MISMATCH');
    if (order.appliedAt) return membershipPublic(order);
    if (String(order.outTradeNo) !== String(proof.outTradeNo) ||
        Number(order.amountCents) !== Number(proof.orderFee)) throw membership.error('PAYMENT_MISMATCH');
    const subscriptionRef = tx.collection('tenant_subscriptions').doc(String(order.tenantId));
    const subscriptionDoc = await subscriptionRef.get().catch(function () { return null; });
    const subscription = subscriptionDoc && subscriptionDoc.data;
    if (!subscription) throw membership.error('SUBSCRIPTION_NOT_FOUND');
    const next = membership.applyMembershipToSubscription(subscription, order, nowMs);
    await subscriptionRef.update({ data: next });
    const settings = await tx.collection('tenant_settings').doc(String(order.tenantId)).get().catch(function () { return null; });
    if (settings && settings.data) {
      await tx.collection('tenant_settings').doc(String(order.tenantId)).update({
        data: {
          employeeScopeVersion: Math.max(1, Number(settings.data.employeeScopeVersion) || 1) + 1,
          updatedAt: nowMs,
        },
      });
    }
    const patch = {
      status: 'applied',
      paidAt: Number(order.paidAt) || nowMs,
      appliedAt: nowMs,
      membershipEndsAt: next.periodEndAt,
      purchaseKind: next.lastPurchaseKind,
      wxOrderId: String(proof.wxOrderId || order.wxOrderId || ''),
      platformStatus: Number(proof.status) || Number(order.platformStatus) || 0,
      paidTime: Number(proof.paidTime) || Number(order.paidTime) || 0,
      updatedAt: nowMs,
      version: Math.max(1, Number(order.version) || 1) + 1,
    };
    await tx.collection('payment_orders').doc(String(orderId)).update({ data: patch });
    return membershipPublic(Object.assign({}, order, patch));
  });
}

// 到期前可随时续费，发货时再按实际生效时间确定起算点。
function purchaseKind(subscription, plan, now) {
  if (!subscription) throw membership.error('SUBSCRIPTION_NOT_FOUND');
  if (Number(subscription.activeMemberCount) > plan.memberLimit) throw membership.error('PLAN_CAPACITY_TOO_LOW');
  if (!membership.planOf(subscription.planCode) || !(Number(subscription.periodEndAt) > now)) return 'new';
  if (subscription.planCode === plan.planCode) return 'renew';
  return plan.planCode === 'supreme' ? 'upgrade' : 'change';
}

async function createMembershipOrder(event, loaded, id) {
  const plan = membership.cardOf(event.planCode, event.term);
  if (!plan || typeof event.loginCode !== 'string' || !event.loginCode ||
      !/^[A-Za-z0-9_-]{16,128}$/.test(String(event.clientRequestId || ''))) {
    return fail('INVALID_PARAM', id, false);
  }
  const tenantId = await ownerTenantOf(loaded);
  const c = virtualConfig(plan.planCode, plan.term);
  if (!c.enabled || !c.queryEnabled || c.appid !== loaded.wx.appid ||
      !available(plan) ||
      !virtualConfigured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  const subscriptionDoc = await db.collection('tenant_subscriptions').doc(tenantId).get().catch(function () { return null; });
  const subscription = subscriptionDoc && subscriptionDoc.data;
  if (!subscription) return fail('SUBSCRIPTION_NOT_FOUND', id, false);
  if (Number(subscription.activeMemberCount) > plan.memberLimit) return fail('PLAN_CAPACITY_TOO_LOW', id, false);

  const identity = membership.orderIdentity(loaded.account._id, event.clientRequestId);
  const login = await virtualPay.code2Session({
    appid: c.appid, appSecret: c.appSecret, loginCode: event.loginCode,
  });
  if (login.openid !== loaded.wx.openid) return fail('AUTH_FAILED', id, false);
  const cardKey = plan.term === 'month' ? plan.planCode : plan.planCode + '_' + plan.term;
  const requestHash = auth.hash([tenantId, cardKey, event.clientRequestId].join('\0'));
  // 并发重试必须在同一事务内读旧单，不能将已发货订单重新写成待付款。
  const order = await db.runTransaction(async function (tx) {
    const ref = tx.collection('payment_orders').doc(identity.orderId);
    const existing = await paymentDoc(ref);
    if (existing && (existing.status !== 'pending' || existing.requestHash !== requestHash)) return existing;
    const current = await paymentDoc(tx.collection('tenant_subscriptions').doc(tenantId));
    const kind = purchaseKind(current, plan, Date.now());
    if (existing) return existing;
    const signData = membership.signDataText({
      offerId: c.offerId,
      env: c.env,
      productId: c.productId,
      amountCents: plan.priceCents,
      outTradeNo: identity.outTradeNo,
      attach: identity.orderId,
    });
    const now = Date.now();
    const data = {
      accountId: loaded.account._id,
      accountRef: loaded.account._id,
      tenantId: tenantId,
      clientRequestId: event.clientRequestId,
      requestHash: requestHash,
      outTradeNo: identity.outTradeNo,
      payerOpenId: loaded.wx.openid,
      purpose: 'membership_' + plan.planCode,
      planCode: plan.planCode,
      planName: plan.planName,
      term: plan.term,
      purchaseKind: kind,
      durationDays: plan.durationDays,
      memberLimit: plan.memberLimit,
      productId: c.productId,
      offerId: c.offerId,
      env: c.env,
      amountCents: plan.priceCents,
      currency: 'CNY',
      mode: 'short_series_goods',
      signData: signData,
      status: 'pending',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    await ref.set({data: data});
    return Object.assign({_id: identity.orderId}, data);
  });
  if (order.accountId !== loaded.account._id || order.tenantId !== tenantId ||
      order.planCode !== plan.planCode || (order.term || 'month') !== plan.term || order.requestHash !== requestHash ||
      order.payerOpenId !== loaded.wx.openid || order.env !== c.env ||
      order.productId !== c.productId || order.offerId !== c.offerId ||
      order.amountCents !== plan.priceCents) return fail('IDEMPOTENCY_CONFLICT', id, false);
  if (order.deleted || (order.status === 'applied') !== !!order.appliedAt || !['pending', 'applied', 'paid'].includes(order.status)) return fail('PAYMENT_MISMATCH', id, false);
  if (order.status === 'applied' || order.status === 'paid') {
    return ok(Object.assign(membershipPublic(order), { payData: null }));
  }
  return ok(Object.assign(membershipPublic(order), {
    payData: membershipPayData(order, login.sessionKey, c),
    renewalTemplateId: renewalTemplateId(),
  }));
}

function renewalTemplateId() {
  const template = String(process.env.MEMBERSHIP_REMINDER_TEMPLATE_ID || '').trim();
  return process.env.MEMBERSHIP_REMINDER_ENABLED === '1' && /^[a-zA-Z0-9_-]{1,128}$/.test(template) ? template : '';
}

// 登记意愿与发货可任意先后。定时任务仅处理已发货的最新订单。
async function subscribeRenewalReminder(event, loaded, id) {
  const template = renewalTemplateId();
  if (!template || template !== event.templateId || typeof event.orderId !== 'string' ||
      !/^vpm_[0-9a-f]{36}$/.test(event.orderId)) return fail('INVALID_PARAM', id, false);
  const tenantId = await ownerTenantOf(loaded);
  return db.runTransaction(async function (tx) {
    const ref = tx.collection('payment_orders').doc(event.orderId);
    const order = await paymentDoc(ref);
    if (!order || order.tenantId !== tenantId || order.accountId !== loaded.account._id ||
        order.payerOpenId !== loaded.wx.openid || !membership.planOf(order.planCode) ||
        order.purpose !== 'membership_' + order.planCode || !['pending', 'applied'].includes(order.status)) {
      return fail('FORBIDDEN', id, false);
    }
    if (!order.renewalState) {
      await ref.update({ data: {
        renewalState: 'waiting', renewalTemplateId: template, renewalAcceptedAt: Date.now(),
      } });
    } else if (order.renewalState !== 'waiting' || order.renewalTemplateId !== template) {
      return fail('INVALID_PARAM', id, false);
    }
    return ok({ registered: true });
  });
}

async function queryMembershipOrder(event, loaded, id) {
  const order = await getOrder(String(event.orderId || ''));
  if (!order || order.accountId !== loaded.account._id ||
      String(order.purpose || '').indexOf('membership_') !== 0) {
    return fail('NOT_FOUND', id, false);
  }
  if (order.deleted || order.payerOpenId !== loaded.wx.openid || order.tenantId !== await ownerTenantOf(loaded)) {
    return fail('NOT_FOUND', id, false);
  }
  if (['closed', 'refunded'].includes(order.status)) return ok(membershipPublic(order));
  if ((order.status === 'applied') !== !!order.appliedAt || !['pending', 'applied', 'paid'].includes(order.status)) return fail('PAYMENT_MISMATCH', id, false);
  if (order.status === 'applied') return ok(membershipPublic(order));
  if (!membership.cardOf(order.planCode, order.term)) return fail('PAYMENT_MISMATCH', id, false);
  const c = virtualConfig(order.planCode, order.term);
  // 停开新单后仍允许已有订单查单。环境、账号及支付人不能混用。
  if (!virtualConfigured(c) || !c.queryEnabled || c.appid !== loaded.wx.appid) return fail('PAYMENT_NOT_ENABLED', id, false);
  if (order.payerOpenId !== loaded.wx.openid || order.env !== c.env ||
      order.offerId !== c.offerId || order.productId !== c.productId) return fail('PAYMENT_MISMATCH', id, false);
  let query;
  try {
    query = await virtualPay.queryOrder({
      appid: c.appid,
      appSecret: c.appSecret,
      appKey: c.appKey,
      env: Number(order.env),
      openid: order.payerOpenId,
      outTradeNo: order.outTradeNo,
    });
  } catch (_) {
    return fail('PAYMENT_QUERY_FAILED', id, true);
  }
  if (query.orderId !== order.outTradeNo) return fail('PAYMENT_MISMATCH', id, false);
  if (Number(query.orderFee) !== Number(order.amountCents)) return fail('PAYMENT_MISMATCH', id, false);
  if (query.status === 2 && (query.paidFee !== order.amountCents || !query.wxOrderId ||
      ![0, 7].includes(query.orderType))) return fail('PAYMENT_MISMATCH', id, false);
  // 3 发货中、4 已发货均不能作为补发依据。未找到本地发货记录时待核对。
  if (query.status !== 2) {
    return ok(Object.assign(membershipPublic(order), {
      platformStatus: query.status,
      paid: false,
    }));
  }
  try {
    return ok(await applyMembershipOrder(order._id, Object.assign({}, query, {
      outTradeNo: query.orderId,
      payerOpenId: order.payerOpenId, accountId: order.accountId, tenantId: order.tenantId,
      productId: order.productId, env: order.env, offerId: order.offerId,
    }), Date.now()));
  } catch (err) {
    const code = String(err && err.code || 'PAYMENT_APPLY_FAILED');
    return fail(['PLAN_CAPACITY_TOO_LOW', 'PAYMENT_MISMATCH', 'SUBSCRIPTION_NOT_FOUND'].includes(code) ? code : 'RETRYABLE',
      id, !['PLAN_CAPACITY_TOO_LOW', 'PAYMENT_MISMATCH', 'SUBSCRIPTION_NOT_FOUND'].includes(code));
  }
}

async function createOwnerTestOrder(event, loaded, id) {
  if (!auth.tokenFormat(event.sessionToken) || !/^[A-Za-z0-9_-]{16,128}$/.test(String(event.clientRequestId || ''))) return fail('INVALID_PARAM', id, false);
  const c = config();
  if (!configured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  const accountId = loaded.account._id, orderId = orderIdFor(accountId, event.clientRequestId), outTradeNo = outTradeNoFor(accountId, event.clientRequestId);
  const old = await getOrder(orderId);
  if (old) {
    if (old.accountId !== accountId || old.clientRequestId !== event.clientRequestId || old.amountCents !== AMOUNT_CENTS || old.purpose !== PURPOSE) return fail('IDEMPOTENCY_CONFLICT', id, false);
    if (old.payment && ['pending', 'paid'].includes(old.status)) return ok(publicOrder(old));
    if (old.status === 'creating') return fail('RETRYABLE', id, true);
    return fail(old.status === 'paid' ? 'ALREADY_PAID' : 'ORDER_CLOSED', id, false);
  }
  const now = Date.now();
  const row = { accountId: accountId, accountRef: accountId, clientRequestId: event.clientRequestId, outTradeNo: outTradeNo,
    payerOpenId: loaded.wx.openid, purpose: PURPOSE, amountCents: AMOUNT_CENTS, currency: 'CNY', status: 'creating', createdAt: now, updatedAt: now };
  try { await db.createCollection('payment_orders').catch(function () {}); await db.collection('payment_orders').doc(orderId).set({ data: row }); }
  catch (_) { return fail('RETRYABLE', id, true); }
  try {
    const response = await cloud.cloudPay.unifiedOrder({
      body: '磊记老板开通支付链路测试', outTradeNo: outTradeNo, spbillCreateIp: loaded.wx.ip || '127.0.0.1',
      subMchId: c.subMchId, subAppid: loaded.wx.appid, subOpenid: loaded.wx.openid, totalFee: AMOUNT_CENTS,
      envId: c.envId, functionName: c.callback,
    });
    if (!response || response.returnCode !== 'SUCCESS' || response.resultCode !== 'SUCCESS' || !response.payment) {
      await db.collection('payment_orders').doc(orderId).update({ data: { status: 'failed', updatedAt: Date.now(), errorCode: String(response && (response.errCode || response.returnCode) || 'PAYMENT_FAILED') } });
      return fail('PAYMENT_FAILED', id, true);
    }
    await db.collection('payment_orders').doc(orderId).update({ data: { status: 'pending', prepayId: String(response.prepayId || ''), payment: response.payment, updatedAt: Date.now() } });
    return ok(publicOrder({ ...row, _id: orderId, status: 'pending', payment: response.payment }));
  } catch (_) {
    await db.collection('payment_orders').doc(orderId).update({ data: { status: 'failed', updatedAt: Date.now(), errorCode: 'PAYMENT_REQUEST_FAILED' } }).catch(function () {});
    return fail('PAYMENT_FAILED', id, true);
  }
}

async function queryOwnerTestOrder(event, loaded, id) {
  if (typeof event.orderId !== 'string' || !event.orderId) return fail('INVALID_PARAM', id, false);
  const row = await getOrder(event.orderId);
  if (!row || row.accountId !== loaded.account._id || row.purpose !== PURPOSE) return fail('NOT_FOUND', id, false);
  if (row.status === 'paid') return ok(publicOrder(row));
  const c = config();
  if (!configured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  let response;
  try { response = await cloud.cloudPay.queryOrder({ subMchId: c.subMchId, subAppid: loaded.wx.appid, outTradeNo: row.outTradeNo }); }
  catch (_) { return fail('RETRYABLE', id, true); }
  if (!response || response.returnCode !== 'SUCCESS') return fail('PAYMENT_QUERY_FAILED', id, true);
  const success = response.tradeState === 'SUCCESS' || response.trade_state === 'SUCCESS';
  if (!success) return ok(publicOrder(row));
  const amount = Number(response.totalFee !== undefined ? response.totalFee : response.total_fee);
  const openid = String(response.subOpenid || response.sub_openid || '');
  if (amount !== AMOUNT_CENTS || openid && openid !== loaded.wx.openid) return fail('PAYMENT_MISMATCH', id, false);
  const now = Date.now();
  await db.runTransaction(async function (tx) {
    const fresh = await tx.collection('payment_orders').doc(row._id).get().catch(function () { return null; });
    if (!fresh || !fresh.data || fresh.data.status === 'paid') return;
    await tx.collection('payment_orders').doc(row._id).update({ data: { status: 'paid', paidAt: now, transactionId: String(response.transactionId || response.transaction_id || ''), updatedAt: now } });
  });
  return ok(publicOrder(await getOrder(row._id)));
}

exports.main = async function (event = {}) {
  const id = requestId();
  try {
    if (!event || event.schemaVersion !== 2) return fail('INVALID_PARAM', id, false);
    const fields = {
      createOwnerTestOrder: ['schemaVersion', 'action', 'sessionToken', 'clientRequestId'],
      queryTestOrder: ['schemaVersion', 'action', 'sessionToken', 'orderId'],
      listMembershipCards: ['schemaVersion', 'action', 'sessionToken'],
      createMembershipOrder: ['schemaVersion', 'action', 'sessionToken', 'planCode', 'term', 'loginCode', 'clientRequestId'],
      subscribeRenewalReminder: ['schemaVersion', 'action', 'sessionToken', 'orderId', 'templateId'],
      queryMembershipOrder: ['schemaVersion', 'action', 'sessionToken', 'orderId'],
    };
    const allowed = fields[event.action];
    if (!allowed) return fail('INVALID_PARAM', id, false);
    // 微信云调用附加的传输字段不参与认证。身份只从 SDK 上下文和服务端会话读取。
    if (Object.keys(event).some(key => key !== 'userInfo' && key !== 'tcbContext' && !allowed.includes(key))) return fail('INVALID_PARAM', id, false);
    const loaded = await auth.loadSession(db, event.sessionToken, cloud);
    if (loaded.error) return fail(loaded.error, id, false);
    if (event.action === 'createOwnerTestOrder') return await createOwnerTestOrder(event, loaded, id);
    if (event.action === 'queryTestOrder') return await queryOwnerTestOrder(event, loaded, id);
    if (event.action === 'listMembershipCards') return await listMembershipCards(loaded);
    if (event.action === 'createMembershipOrder') return await createMembershipOrder(event, loaded, id);
    if (event.action === 'subscribeRenewalReminder') return await subscribeRenewalReminder(event, loaded, id);
    if (event.action === 'queryMembershipOrder') return await queryMembershipOrder(event, loaded, id);
    return fail('INVALID_PARAM', id, false);
  } catch (err) {
    const code = String(err && err.code || 'RETRYABLE');
    if (['FORBIDDEN', 'SUBSCRIPTION_NOT_FOUND', 'PAYMENT_MISMATCH', 'PLAN_CAPACITY_TOO_LOW', 'AUTH_FAILED'].includes(code)) {
      return fail(code, id, false);
    }
    return fail('RETRYABLE', id, true);
  }
};

exports._test = {
  AMOUNT_CENTS: AMOUNT_CENTS,
  PURPOSE: PURPOSE,
  config: config,
  virtualConfig: virtualConfig,
  virtualPay: virtualPay,
  membership: membership,
  applyMembershipOrder: applyMembershipOrder,
};
