'use strict';
const assert = require('node:assert/strict');
const reconcile = require('./reconcile-membership.cjs');
const key = { outTradeNo: 'VP' + 'a'.repeat(30), wxOrderId: 'mock-receipt', productId: 'mock-card', currency: 'CNY', env: 1 };
const local = { ...key, status: 'applied', appliedAt: 10, membershipEndsAt: 20, planCode: 'premium', term: 'quarter', amountCents: 13500 };
const remote = { ...key, paidCents: 13500, refundPending: false, refundedCents: 0 };
assert.deepEqual(reconcile([local], [remote]), { matched: 1, matchedCents: 13500, issues: [] });
let checks = 1;
function check(left, right, reason) {
  const result = reconcile(left, right);
  assert.equal(result.matched, 0);
  assert.equal(result.issues[0].reason, reason);
  assert(!JSON.stringify(result).includes(key.wxOrderId));
  checks++;
}
check([], [], 'EMPTY');
check([local], [], 'NO_PLATFORM_ROW');
check([], [remote], 'NO_LOCAL_ROW');
check([local,local], [remote], 'DUPLICATE_TRADE');
check([local], [remote,remote], 'DUPLICATE_TRADE');
const outTradeNo = 'VP' + 'b'.repeat(30);
check([local,{...local,outTradeNo}], [remote,{...remote,outTradeNo}], 'DUPLICATE_RECEIPT');
check([{...local,status:'pending'}], [remote], 'DELIVERY_REVIEW');
for (const [fields, code] of [
  [{ paidCents: 1 }, 'AMOUNT'], [{ currency: 'USD' }, 'AMOUNT'],
  [{ env: 0 }, 'ENVIRONMENT'], [{ productId: 'wrong' }, 'PRODUCT'],
  [{ wxOrderId: 'wrong' }, 'RECEIPT'], [{ refundedCents: 13501 }, 'INVALID_REFUND'],
  [{ refundedCents: 1 }, 'REFUND_REVIEW'], [{ refundedCents: 13500 }, 'REFUND_REVIEW'],
  [{ refundPending: true }, 'REFUND_REVIEW'],
]) check([local], [{...remote,...fields}], code);
console.log('RECONCILIATION PASS=' + checks + ' SYNTHETIC_ONLY');
