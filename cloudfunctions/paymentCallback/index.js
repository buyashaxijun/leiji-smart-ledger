'use strict';

const cloud = require('wx-server-sdk');
const membership = require('./lib/membership');
const virtualQuery = require('./lib/virtual-pay-query');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const OWNER_TEST_AMOUNT_CENTS = 10;

function value(event, camel, snake) {
  return event && (event[camel] !== undefined ? event[camel] : event[snake]);
}

function xmlValue(text, tag) {
  const safe = String(tag).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp('<' + safe + '>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</' + safe + '>', 'i').exec(text);
  return match ? String(match[1]).trim() : '';
}

function virtualEventOf(event) {
  if (event && typeof event === 'object' && event.Event) {
    return {
      eventName: String(event.Event || ''),
      openid: String(event.OpenId || event.OpenID || ''),
      outTradeNo: String(event.OutTradeNo || event.outTradeNo || ''),
      wxOrderId: String(event.WeChatPayInfo && event.WeChatPayInfo.MchOrderNo || ''),
      productId: String(event.GoodsInfo && event.GoodsInfo.ProductId || ''),
      quantity: Number(event.GoodsInfo && event.GoodsInfo.Quantity),
    };
  }
  const xml = typeof event === 'string'
    ? event
    : Buffer.isBuffer(event)
      ? event.toString('utf8')
      : event && (typeof event.xml === 'string' ? event.xml : (typeof event.body === 'string' ? event.body : ''));
  if (!xml) return null;
  const eventName = xmlValue(xml, 'Event');
  if (!eventName) return null;
  return {
    eventName: eventName,
    openid: xmlValue(xml, 'OpenId') || xmlValue(xml, 'OpenID'),
    outTradeNo: xmlValue(xml, 'OutTradeNo'),
    wxOrderId: xmlValue(xml, 'MchOrderNo'),
    productId: xmlValue(xml, 'ProductId'),
    quantity: Number(xmlValue(xml, 'Quantity')),
  };
}

function virtualSuccess() {
  return { ErrCode: 0, ErrMsg: 'success', errcode: 0, errmsg: 'success' };
}

function virtualFailure(code) {
  return { ErrCode: 1, ErrMsg: String(code || 'failed'), errcode: 1, errmsg: String(code || 'failed') };
}

function legacyReply(errmsg) {
  return { errcode: errmsg ? 1 : 0, errmsg: errmsg || 'ok' };
}

function virtualConfig() {
  return {
    appid: String(process.env.MINIPROGRAM_APPID || '').trim(),
    appSecret: String(process.env.WX_APP_SECRET || '').trim(),
    appKey: String(process.env.VIRTUAL_PAY_APP_KEY || '').trim(),
    env: /^[01]$/.test(process.env.VIRTUAL_PAY_ENV || '') ? Number(process.env.VIRTUAL_PAY_ENV) : NaN,
  };
}

async function orderByOutTradeNo(outTradeNo) {
  if (!outTradeNo) return null;
  const found = await db.collection('payment_orders').where({ outTradeNo: String(outTradeNo) }).limit(1).get();
  return found && found.data && found.data[0] || null;
}

async function applyMembership(order, query, notify, now) {
  await db.runTransaction(async function (tx) {
    const freshOrderDoc = await tx.collection('payment_orders').doc(order._id).get();
    const freshOrder = freshOrderDoc && freshOrderDoc.data;
    if (!freshOrder) throw membership.error('ORDER_NOT_FOUND');
    if (freshOrder.deleted || !['pending', 'paid', 'applied'].includes(freshOrder.status) ||
        freshOrder.payerOpenId !== notify.openid || freshOrder.accountId !== order.accountId ||
        freshOrder.tenantId !== order.tenantId || freshOrder.env !== order.env ||
        freshOrder.offerId !== order.offerId) throw membership.error('PAYMENT_MISMATCH');
    if ((freshOrder.status === 'applied') !== !!freshOrder.appliedAt) throw membership.error('PAYMENT_MISMATCH');
    if (freshOrder.appliedAt) return;
    if (String(freshOrder.outTradeNo) !== String(query.orderId) ||
        Number(freshOrder.amountCents) !== Number(query.orderFee)) throw membership.error('PAYMENT_MISMATCH');
    if (notify.productId && String(notify.productId) !== String(freshOrder.productId)) throw membership.error('PAYMENT_MISMATCH');
    if (Number(notify.quantity) !== 1) throw membership.error('PAYMENT_MISMATCH');
    const subscriptionRef = tx.collection('tenant_subscriptions').doc(String(freshOrder.tenantId));
    const subscriptionDoc = await subscriptionRef.get();
    const subscription = subscriptionDoc && subscriptionDoc.data;
    const next = membership.applyMembershipToSubscription(subscription, freshOrder, now);
    await subscriptionRef.update({ data: next });
    const settings = await tx.collection('tenant_settings').doc(String(freshOrder.tenantId)).get().catch(function () { return null; });
    if (settings && settings.data) {
      await tx.collection('tenant_settings').doc(String(freshOrder.tenantId)).update({
        data: {
          employeeScopeVersion: Math.max(1, Number(settings.data.employeeScopeVersion) || 1) + 1,
          updatedAt: now,
        },
      });
    }
    await tx.collection('payment_orders').doc(String(freshOrder._id)).update({
      data: {
        status: 'applied',
        paidAt: now,
        appliedAt: now,
        membershipEndsAt: next.periodEndAt,
        purchaseKind: next.lastPurchaseKind,
        wxOrderId: String(query.wxOrderId || notify.wxOrderId || ''),
        platformStatus: Number(query.status),
        paidTime: Number(query.paidTime) || 0,
        callbackEvent: 'xpay_goods_deliver_notify',
        updatedAt: now,
        version: Math.max(1, Number(freshOrder.version) || 1) + 1,
      },
    });
  });
}

async function handleVirtualNotify(event) {
  if (!event || event.eventName !== 'xpay_goods_deliver_notify') return virtualFailure('UNSUPPORTED_EVENT');
  const order = await orderByOutTradeNo(event.outTradeNo);
  if (!order || String(order.purpose || '').indexOf('membership_') !== 0) {
    return virtualFailure('ORDER_NOT_FOUND');
  }
  if (order.deleted || !['pending', 'paid', 'applied'].includes(order.status) ||
      !event.openid || event.openid !== order.payerOpenId || !event.productId ||
      event.productId !== order.productId || event.quantity !== 1) return virtualFailure('PAYMENT_MISMATCH');
  const c = virtualConfig();
  const runtime = cloud.getWXContext();
  const expectedEnv = runtime.ENV === 'test-d6go69838dda39cd3' ? 1 :
    runtime.ENV === 'cloud1-d0g54l5o1508c879f' ? 0 : null;
  if (!c.appSecret || !c.appKey || expectedEnv === null || c.env !== expectedEnv || order.env !== c.env ||
      c.appid !== 'wx18411c8100c8cf95' || (runtime.APPID && runtime.APPID !== c.appid)) {
    return virtualFailure('PAYMENT_NOT_CONFIGURED');
  }
  if ((order.status === 'applied') !== !!order.appliedAt) return virtualFailure('PAYMENT_MISMATCH');
  if (order.appliedAt) return virtualSuccess();
  let query;
  try {
    query = await virtualQuery.queryOrder({
      appid: c.appid,
      appSecret: c.appSecret,
      appKey: c.appKey,
      env: Number(order.env),
      openid: order.payerOpenId,
      outTradeNo: order.outTradeNo,
    });
  } catch (_) {
    return virtualFailure('PAYMENT_QUERY_FAILED');
  }
  if (query.orderId !== order.outTradeNo ||
      Number(query.orderFee) !== Number(order.amountCents) ||
      query.paidFee !== order.amountCents || !query.wxOrderId ||
      ![0, 7].includes(query.orderType) || ![2, 3].includes(query.status)) {
    return virtualFailure('PAYMENT_MISMATCH');
  }
  try {
    await applyMembership(order, query, event, Date.now());
    return virtualSuccess();
  } catch (err) {
    console.error('[paymentCallback] membership apply failed', {
      code: String(err && err.code || 'PAYMENT_APPLY_FAILED').slice(0, 80),
      orderId: String(order._id).slice(0, 80),
    });
    return virtualFailure('PAYMENT_APPLY_FAILED');
  }
}

async function handleLegacyOwnerTest(event) {
  const outTradeNo = String(value(event, 'outTradeNo', 'out_trade_no') || '');
  if (!outTradeNo) return legacyReply('missing_out_trade_no');
  const row = await orderByOutTradeNo(outTradeNo);
  if (!row || row.purpose !== 'owner_activation_test' || row.amountCents !== OWNER_TEST_AMOUNT_CENTS) {
    return legacyReply('order_not_found');
  }
  const returnCode = String(value(event, 'returnCode', 'return_code') || '').toUpperCase();
  const resultCode = String(value(event, 'resultCode', 'result_code') || '').toUpperCase();
  if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') return legacyReply('payment_not_success');
  const subMchId = String(value(event, 'subMchId', 'sub_mch_id') || '');
  if (process.env.WX_PAY_SUB_MCH_ID && subMchId !== process.env.WX_PAY_SUB_MCH_ID) return legacyReply('mch_mismatch');
  const amount = Number(value(event, 'totalFee', 'total_fee'));
  const openid = String(value(event, 'subOpenid', 'sub_openid') || value(event, 'openid', 'openid') || '');
  if (amount !== OWNER_TEST_AMOUNT_CENTS) return legacyReply('amount_mismatch');
  if (row.payerOpenId && openid && row.payerOpenId !== openid) return legacyReply('openid_mismatch');
  const now = Date.now();
  await db.runTransaction(async function (tx) {
    const fresh = await tx.collection('payment_orders').doc(row._id).get();
    const current = fresh && fresh.data;
    if (!current) throw new Error('ORDER_MISSING');
    if (current.status === 'paid') return;
    await tx.collection('payment_orders').doc(row._id).update({
      data: {
        status: 'paid',
        paidAt: now,
        transactionId: String(value(event, 'transactionId', 'transaction_id') || ''),
        updatedAt: now,
        callbackVerifiedAt: now,
      },
    });
  });
  return legacyReply(null);
}

exports.main = async function (event = {}) {
  try {
    // 仅允许管理员实测确认的云端消息来源。HTTP 网关须另行验签解密。
    const runtime = cloud.getWXContext();
    const source = String(process.env.VIRTUAL_PAY_NOTIFY_SOURCE || '').trim();
    if (!source || source !== runtime.SOURCE || runtime.OPENID || /client|devtools|http/i.test(source) ||
        (event && (event.headers || event.httpMethod || event.requestContext))) {
      return virtualFailure('UNTRUSTED_SOURCE');
    }
    const notify = virtualEventOf(event);
    if (notify) return await handleVirtualNotify(notify);
    if (runtime.ENV !== 'cloud1-d0g54l5o1508c879f' || process.env.PAYMENT_ENABLED !== '1') return legacyReply('disabled');
    return await handleLegacyOwnerTest(event);
  } catch (_) {
    return virtualFailure('CALLBACK_FAILED');
  }
};

exports._test = {
  OWNER_TEST_AMOUNT_CENTS: OWNER_TEST_AMOUNT_CENTS,
  virtualEventOf: virtualEventOf,
  virtualConfig: virtualConfig,
  virtualQuery: virtualQuery,
  membership: membership,
  applyMembership: applyMembership,
};
