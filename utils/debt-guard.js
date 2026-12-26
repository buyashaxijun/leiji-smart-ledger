'use strict';

const { call } = require('./cloud');
const session = require('./session-state');

function contextToken() {
  const auth = session.authState();
  return auth && auth.contextToken || '';
}

async function summary() {
  if (!session.userReady()) throw new Error('请先确认用户身份');
  const ticket = session.capture();
  const data = await call('oilRecord', {
    action: 'mySummary',
    schemaVersion: 2,
    contextToken: contextToken(),
  });
  if (!session.isCurrent(ticket) || !session.userReady()) throw new Error('身份已变化，请重新核对欠款');
  if (!data || data.contractRevision !== '2.2' ||
      !Number.isSafeInteger(Number(data.outstandingCents)) || Number(data.outstandingCents) < 0 ||
      !Number.isSafeInteger(Number(data.reviewLimitCents)) || !Number.isSafeInteger(Number(data.hardLimitCents))) {
    throw new Error('欠款状态响应不完整，请重试');
  }
  return data;
}

function decision(data) {
  const debt = Number(data && data.outstandingCents);
  const review = Number(data && data.reviewLimitCents);
  const hard = Number(data && data.hardLimitCents);
  if (!Number.isSafeInteger(debt) || !Number.isSafeInteger(review) || !Number.isSafeInteger(hard)) {
    throw new Error('欠款状态响应不完整，请重试');
  }
  if (debt < hard && debt <= review) return { action: 'continue', summary: data };
  return { action: debt >= hard ? 'blocked' : 'review', summary: data };
}

async function checkForSubmit() {
  return decision(await summary());
}

module.exports = { summary, decision, checkForSubmit };
