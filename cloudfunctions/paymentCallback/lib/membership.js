'use strict';

const DAY_MS = 24 * 60 * 60 * 1000;
const PLANS = Object.freeze({
  premium: Object.freeze({ planCode: 'premium', planName: '初级会员', priceCents: 5000, durationDays: 30, memberLimit: 100 }),
  supreme: Object.freeze({ planCode: 'supreme', planName: '高级会员', priceCents: 10000, durationDays: 30, memberLimit: 1000 }),
});

function error(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function planOf(planCode) {
  return typeof planCode === 'string' && Object.prototype.hasOwnProperty.call(PLANS, planCode) ? PLANS[planCode] : null;
}

// 服务端固定金额。季卡和年卡仅在建单开关开启且对应道具配置完整后可售。
function cardOf(planCode, term = 'month') {
  const plan = planOf(planCode);
  if (!plan || !['month', 'quarter', 'year'].includes(term)) return null;
  if (term === 'month') return { ...plan, term };
  const priceCents = term === 'quarter' ? (planCode === 'premium' ? 13500 : 27000)
    : (planCode === 'premium' ? 48000 : 96000);
  return { ...plan, term, priceCents, durationDays: term === 'quarter' ? 90 : 365 };
}

function applyMembershipToSubscription(subscription, order, nowMs) {
  if (!subscription) throw error('SUBSCRIPTION_NOT_FOUND');
  const plan = cardOf(order && order.planCode, order && order.term);
  if (!plan || Number(order.amountCents) !== plan.priceCents ||
      (order.term !== undefined && order.durationDays !== plan.durationDays) ||
      String(order.purpose || '') !== 'membership_' + plan.planCode) {
    throw error('ORDER_PLAN_MISMATCH');
  }
  const now = Number(nowMs);
  const activeCount = Number.isSafeInteger(subscription.activeMemberCount) && subscription.activeMemberCount >= 0
    ? subscription.activeMemberCount : 0;
  if (activeCount > plan.memberLimit) throw error('PLAN_CAPACITY_TOO_LOW');
  const currentCode = String(subscription.planCode || 'free');
  const currentEnd = Number(subscription.periodEndAt) || 0;
  const currentPaidActive = !!planOf(currentCode) && currentEnd > now;
  const extensionBase = currentPaidActive ? currentEnd : now;
  return {
    tenantId: String(subscription.tenantId || ''),
    planCode: plan.planCode,
    planName: plan.planName,
    priceCents: plan.priceCents,
    durationDays: plan.durationDays,
    term: plan.term,
    memberLimit: plan.memberLimit,
    activeMemberCount: activeCount,
    usageVersion: Math.max(1, Number(subscription.usageVersion) || 1) + 1,
    status: 'active',
    periodStartAt: now,
    periodEndAt: extensionBase + plan.durationDays * DAY_MS,
    version: Math.max(1, Number(subscription.version) || 1) + 1,
    previousPlanCode: currentCode,
    lastPurchaseKind: !currentPaidActive ? 'new' : currentCode === plan.planCode ? 'renew'
      : plan.planCode === 'supreme' ? 'upgrade' : 'change',
    lastOrderId: String(order._id || order.orderId || ''),
    lastPaidAt: now,
    createdAt: Number(subscription.createdAt) || now,
    updatedAt: now,
  };
}

module.exports = {
  PLANS: PLANS,
  planOf: planOf,
  cardOf: cardOf,
  applyMembershipToSubscription: applyMembershipToSubscription,
};
