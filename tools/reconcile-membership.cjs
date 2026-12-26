'use strict';

// 两份同一结算范围的脱敏快照。只报告行号，不写云库或输出交易标识。
const fs = require('node:fs');
const { cardOf } = require('../cloudfunctions/paymentService/lib/membership');

function reconcile(local, platform) {
  if (![local, platform].every(Array.isArray)) throw new Error('EXPECTED_ARRAYS');
  const issues = [], matches = [], input = [local, platform];
  function issue(reason, left, right) {
    issues.push({ reason, localLine: left, platformLine: right });
  }
  const groups = new Map(), receipts = new Map(), ambiguous = new Set();
  input.forEach((rows, side) => rows.forEach((row, i) => {
    const id = row && row.outTradeNo;
    if (typeof id !== 'string' || !/^VP[a-f0-9]{30}$/.test(id)) {
      issue('INVALID_ID', side ? null : i + 1, side ? i + 1 : null);
      return;
    }
    if (!groups.has(id)) groups.set(id, [[], []]);
    groups.get(id)[side].push(i + 1);
    if (!row.wxOrderId) return;
    const previous = receipts.get(row.wxOrderId);
    if (previous && previous !== id) {
      ambiguous.add(previous);
      ambiguous.add(id);
    }
    receipts.set(row.wxOrderId, id);
  }));
  for (const [id, [left, right]] of groups) {
    if (left.length > 1 || right.length > 1) {
      issue('DUPLICATE_TRADE', left, right);
      continue;
    }
    const l = left[0] || null, r = right[0] || null;
    const a = local[l - 1], b = platform[r - 1];
    if (!l || !r) { issue(l ? 'NO_PLATFORM_ROW' : 'NO_LOCAL_ROW', l, r); continue; }
    const card = cardOf(a.planCode, a.term);
    if (ambiguous.has(id)) issue('DUPLICATE_RECEIPT', l, r);
    else if (![0, 1].includes(a.env) || a.env !== b.env) issue('ENVIRONMENT', l, r);
    else if (!card || a.amountCents !== card.priceCents || a.amountCents !== b.paidCents ||
        a.currency !== 'CNY' || b.currency !== 'CNY') issue('AMOUNT', l, r);
    else if (typeof a.productId !== 'string' || !a.productId || a.productId !== b.productId) issue('PRODUCT', l, r);
    else if (!Number.isSafeInteger(b.refundedCents) || b.refundedCents < 0 ||
        b.refundedCents > b.paidCents) issue('INVALID_REFUND', l, r);
    else if (b.refundedCents > 0 || b.refundPending !== false) issue('REFUND_REVIEW', l, r);
    else if (a.status !== 'applied' || !Number.isSafeInteger(a.appliedAt) || a.appliedAt <= 0 ||
        !Number.isSafeInteger(a.membershipEndsAt) || a.membershipEndsAt <= a.appliedAt || a.deleted) {
      issue('DELIVERY_REVIEW', l, r);
    } else if (typeof b.wxOrderId !== 'string' || !b.wxOrderId.trim() || a.wxOrderId !== b.wxOrderId) {
      issue('RECEIPT', l, r);
    } else matches.push(a.amountCents);
  }
  if (!groups.size) issue('EMPTY', null, null);
  return { matched: matches.length, matchedCents: matches.reduce((s, v) => s + v, 0), issues };
}

if (require.main === module) {
  try {
    const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const result = reconcile(read(process.argv[2]), read(process.argv[3]));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.issues.length ? 1 : 0;
  } catch (_) {
    console.error('请指定本地订单与平台已付订单两个 UTF-8 JSON 数组文件。');
    process.exitCode = 2;
  }
}
module.exports = reconcile;
