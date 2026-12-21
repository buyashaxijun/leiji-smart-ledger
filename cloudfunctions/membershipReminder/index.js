'use strict';

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const DAY = 86400000;
const OFFSET = 8 * 3600000;
const names = { premium: '初级会员', supreme: '高级会员' };

function configuration() {
  const templateId = String(process.env.MEMBERSHIP_REMINDER_TEMPLATE_ID || '').trim();
  if (process.env.MEMBERSHIP_REMINDER_ENABLED !== '1' || !/^[a-zA-Z0-9_-]{1,128}$/.test(templateId)) return null;
  return { templateId };
}

function payload(order, config) {
  const expiry = new Date(order.membershipEndsAt + OFFSET).toISOString().slice(0, 16).replace('T', ' ');
  const data = {
    short_thing1: { value: names[order.planCode] },
    time2: { value: expiry },
    thing3: { value: '会员即将到期，可按需手动续费' },
  };
  return { touser: order.payerOpenId, templateId: config.templateId, page: 'pages/admin/agent-plan/agent-plan', data };
}

// 事务只领取，不在事务内调用微信。发送结果未知时保留领取状态，不能重复消耗授权。
async function claim(row, config, start, now) {
  const owners = await db.collection('owner_entitlements').where({
    accountId: row.accountId, tenantId: row.tenantId, state: 'active',
  }).limit(1).get();
  const owner = owners.data[0];
  return db.runTransaction(async tx => {
    const ref = tx.collection('payment_orders').doc(row._id);
    const order = (await ref.get()).data;
    if (!order || order.renewalState !== 'waiting' || order.status !== 'applied' ||
        order.membershipEndsAt < start || order.membershipEndsAt >= start + DAY) return null;
    const sub = (await tx.collection('tenant_subscriptions').doc(order.tenantId).get()).data;
    const account = (await tx.collection('accounts').doc(order.accountId).get()).data;
    const active = owner && (await tx.collection('owner_entitlements').doc(owner._id).get()).data;
    const valid = order.appliedAt && order.payerOpenId && !order.deleted &&
      order.renewalTemplateId === config.templateId && order.purpose === 'membership_' + order.planCode &&
      Object.prototype.hasOwnProperty.call(names, order.planCode) &&
      active && active.state === 'active' && !active.deleted &&
      active.tenantId === order.tenantId && active.accountId === order.accountId &&
      account && account.status === 'active' && !account.deleted &&
      sub && !sub.deleted && sub.status === 'active' && sub.planCode === order.planCode &&
      sub.lastOrderId === order._id && sub.periodEndAt === order.membershipEndsAt;
    await ref.update({ data: { renewalState: valid ? 'claimed' : 'skipped', renewalCheckedAt: now } });
    return valid ? order : null;
  });
}

async function run(now, send) {
  const config = configuration();
  const result = { scanned: 0, sent: 0, failed: 0, skipped: 0 };
  if (!config) return { ...result, disabled: true };
  const today = Math.floor((now + OFFSET) / DAY) * DAY - OFFSET;
  const start = today + 3 * DAY;
  const cmd = db.command;
  const batch = await db.collection('payment_orders').where(cmd.and([
    { status: 'applied', renewalState: 'waiting' },
    { membershipEndsAt: cmd.gte(start) }, { membershipEndsAt: cmd.lt(start + DAY) },
  ])).orderBy('membershipEndsAt', 'asc').limit(50).get();
  const deadline = Date.now() + 15000;
  for (const row of batch.data) {
    if (Date.now() >= deadline) break;
    result.scanned++;
    try {
      const order = await claim(row, config, start, now);
      if (!order) { result.skipped++; continue; }
      let sent = false;
      try {
        const response = await send(payload(order, config));
        sent = !!response && (response.errCode === 0 || response.errcode === 0);
      } catch (_) { /* 不记录微信返回的用户信息 */ }
      if (sent) result.sent++;
      else result.failed++;
      await db.collection('payment_orders').doc(row._id).update({
        data: { renewalState: sent ? 'sent' : 'failed', renewalFinishedAt: Date.now() },
      });
    } catch (_) { result.errors = (result.errors || 0) + 1; }
  }
  return result;
}

exports.main = async function (event = {}) {
  if ((cloud.getWXContext() || {}).OPENID || event.Type !== 'Timer' ||
      event.TriggerName !== 'membershipRenewal') return { disabled: true, sent: 0 };
  return run(Date.now(), input => cloud.openapi.subscribeMessage.send(input));
};
exports._test = { run, configuration };
