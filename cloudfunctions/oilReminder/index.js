'use strict';

/**
 * 油量提醒批处理。
 *
 * R8 冻结口径：
 * - 每次发送前先在事务里领取 attemptedOrderId；领取后即使崩溃也不重发；
 * - 模板未配置只写错误，不领取订单；
 * - run-state 单文档租约保证同一时间只有一个实例扫描；
 * - 100 条 _id keyset 分页，每页结束持久化游标；
 * - 15 秒软截止，云端函数超时保持 20 秒。
 */

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const estimateLib = require('./lib/oil-estimate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const COLLECTIONS = {
  profiles: 'oil_reminder_profiles',
  records: 'oil_records',
};
const RUN_STATE_ID = 'oilrem_run_state_v1';
const PAGE_SIZE = 100;
const LEASE_MS = 25 * 1000;
const SOFT_BUDGET_MS = 15 * 1000;
const WARN_PERCENT = 20;

let senderOverride = null;
let clockOverride = null;
let softBudgetOverride = null;
let failpoint = null;

function clock() {
  return typeof clockOverride === 'number' ? clockOverride : Date.now();
}

function digest(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function profileId(tenantId, openid) {
  return 'oilrem_' + digest(String(tenantId) + '|' + String(openid)).slice(0, 40);
}

function safeCode(value) {
  return String(value == null ? '' : value)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'SEND_FAILED';
}

function shanghaiDateKey(ms) {
  return new Date(Number(ms) + 8 * 3600000).toISOString().slice(0, 10);
}

function defaultRunState(today) {
  return {
    _id: RUN_STATE_ID,
    kind: 'run-state',
    enabled: false,
    runDateKey: today,
    leaseUntil: 0,
    leaseOwner: '',
    nextProfileId: null,
    completedDate: null,
    lastScanned: 0,
    lastCompletedAt: 0,
    updatedAt: 0,
  };
}

async function readDoc(collection, id) {
  const got = await db.collection(collection).doc(String(id)).get().catch(function () { return null; });
  return (got && got.data) || null;
}

async function acquireRunLease(runId, nowMs) {
  const today = shanghaiDateKey(nowMs);
  return db.runTransaction(async function (transaction) {
    const got = await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID)
      .get().catch(function () { return null; });
    const state = Object.assign(defaultRunState(today), got && got.data || {});

    // 新一天且没有旧日期未完游标：从当天页首开始。
    if (state.runDateKey !== today && !state.nextProfileId) {
      state.runDateKey = today;
      state.nextProfileId = null;
    }
    if (state.runDateKey === today && !state.nextProfileId && state.completedDate === today) {
      return { acquired: false, alreadyCompleted: true, state: state };
    }
    if (Number(state.leaseUntil) > nowMs && String(state.leaseOwner || '') !== runId) {
      return { acquired: false, leaseBusy: true, state: state };
    }

    state.enabled = false;
    state.kind = 'run-state';
    state.leaseUntil = nowMs + LEASE_MS;
    state.leaseOwner = runId;
    state.updatedAt = nowMs;
    await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID).set({ data: state });
    return { acquired: true, state: state };
  });
}

async function patchRunStateIfOwner(runId, patch) {
  return db.runTransaction(async function (transaction) {
    const got = await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID)
      .get().catch(function () { return null; });
    const state = got && got.data;
    if (!state || String(state.leaseOwner || '') !== runId) return false;
    const next = Object.assign({}, state, patch || {}, { updatedAt: clock() });
    await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID).set({ data: next });
    return true;
  });
}

async function releaseRunLease(runId, completedDate, lastCompletedAt) {
  const patch = {
    leaseUntil: 0,
    leaseOwner: '',
    lastScanned: clock(),
  };
  if (completedDate) {
    patch.completedDate = completedDate;
    patch.lastCompletedAt = lastCompletedAt || clock();
  }
  return patchRunStateIfOwner(runId, patch);
}

async function latestEstimate(profile, nowMs) {
  const records = await db.collection(COLLECTIONS.records)
    .where({
      tenant_id: profile.tenantId,
      user_openid: profile.userOpenid,
      confirmed: _.neq(false),
      deleted: _.neq(true),
    })
    .orderBy('recorded_at', 'desc')
    .limit(20)
    .get();
  return estimateLib.estimate(records.data || [], nowMs, WARN_PERCENT);
}

async function updateTemplateError(profile, nowMs) {
  await db.collection(COLLECTIONS.profiles).doc(profile._id).update({
    data: {
      lastAttemptAt: nowMs,
      lastError: 'TEMPLATE_NOT_CONFIGURED',
      updatedAt: nowMs,
    },
  });
}

async function claimProfile(profileIdValue, latestOrderId, nowMs, runId) {
  return db.runTransaction(async function (transaction) {
    const runGot = await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID)
      .get().catch(function () { return null; });
    const run = runGot && runGot.data;
    if (!run || String(run.leaseOwner || '') !== runId || Number(run.leaseUntil) <= clock()) {
      return { claimed: false, reason: 'lease-lost' };
    }
    const got = await transaction.collection(COLLECTIONS.profiles).doc(String(profileIdValue))
      .get().catch(function () { return null; });
    const profile = got && got.data;
    if (!profile || profile.enabled !== true || profile.deleted === true) {
      return { claimed: false, reason: 'not-eligible' };
    }
    const alreadyAttempted = String(profile.attemptedOrderId || '') === String(latestOrderId);
    const alreadyNotified = String(profile.lastNotifiedOrderId || '') === String(latestOrderId);
    if (alreadyAttempted || alreadyNotified) return { claimed: false, reason: 'already-sent' };

    await transaction.collection(COLLECTIONS.profiles).doc(String(profileIdValue)).update({
      data: {
        attemptedOrderId: String(latestOrderId),
        attemptedAt: nowMs,
        attemptOutcome: 'claimed',
        lastAttemptAt: nowMs,
        lastError: '',
        updatedAt: nowMs,
      },
    });
    return { claimed: true };
  });
}

async function finishAttempt(runId, profileIdValue, outcome, nowMs, errorCode) {
  return db.runTransaction(async function (transaction) {
    const runGot = await transaction.collection(COLLECTIONS.profiles).doc(RUN_STATE_ID)
      .get().catch(function () { return null; });
    const run = runGot && runGot.data;
    const finishNow = clock();
    if (!run || String(run.leaseOwner || '') !== runId || Number(run.leaseUntil) <= finishNow) {
      return false;
    }

    const profileGot = await transaction.collection(COLLECTIONS.profiles).doc(String(profileIdValue))
      .get().catch(function () { return null; });
    const profile = profileGot && profileGot.data;
    if (!profile) return false;

    const patch = {
      attemptOutcome: outcome,
      updatedAt: finishNow,
      lastAttemptAt: nowMs,
    };
    if (outcome === 'sent') {
      patch.lastNotifiedOrderId = String(profile.attemptedOrderId || '');
      patch.lastNotifiedAt = finishNow;
      patch.lastError = '';
      patch.authorizationState = 'accepted';
    } else {
      patch.lastError = errorCode;
      if (errorCode === '43101') patch.authorizationState = 'rejected';
    }
    await transaction.collection(COLLECTIONS.profiles).doc(String(profileIdValue)).update({ data: patch });
    return true;
  });
}

function mayInject(stage) {
  if (failpoint === stage) {
    failpoint = null;
    const err = new Error('INJECTED_' + stage);
    err.injected = true;
    throw err;
  }
}

async function sendMessage(profile, templateId, estimate) {
  const payload = {
    touser: profile.userOpenid,
    templateId: templateId,
    page: 'pages/user/home/home',
    data: {
      thing1: { value: '用油余量提醒' },
      number2: { value: String(estimate.remainPercent) },
      thing3: { value: '油量偏低，请及时安排加油' },
    },
  };
  if (typeof senderOverride === 'function') return senderOverride(payload, profile, estimate);
  return cloud.openapi.subscribeMessage.send(payload);
}

async function processProfile(profile, templateId, nowMs, runId) {
  if (!profile || profile.enabled !== true || profile.deleted === true) return { state: 'not-due' };
  const estimate = await latestEstimate(profile, nowMs);
  if (!estimate.eligible || !estimate.shouldRemind) return { state: 'not-due', estimate: estimate };

  const latestOrderId = String(estimate.latestOrderId || '');
  if (!latestOrderId) return { state: 'not-due', estimate: estimate };
  if (String(profile.attemptedOrderId || '') === latestOrderId ||
      String(profile.lastNotifiedOrderId || '') === latestOrderId) {
    return { state: 'already-sent', estimate: estimate };
  }
  if (!templateId) {
    await updateTemplateError(profile, nowMs);
    return { state: 'template-missing', estimate: estimate };
  }

  const claim = await claimProfile(profile._id, latestOrderId, nowMs, runId);
  if (!claim.claimed) {
    return { state: claim.reason === 'already-sent' ? 'already-sent' : 'not-due', estimate: estimate };
  }
  mayInject('after-claim');

  try {
    await sendMessage(profile, templateId, estimate);
  } catch (err) {
    const code = safeCode(err && (err.errCode || err.code || err.message));
    const outcome = /TIMEOUT|TIMEDOUT|UNKNOWN|NETWORK|ECONN/.test(code) ? 'unknown' : 'failed';
    await finishAttempt(runId, profile._id, outcome, nowMs, code).catch(function () {});
    return { state: 'send-failed', error: code, estimate: estimate };
  }

  mayInject('after-send');
  await finishAttempt(runId, profile._id, 'sent', nowMs, '').catch(function () {});
  return { state: 'sent', estimate: estimate };
}

async function readPage(afterId) {
  const where = { enabled: true, deleted: _.neq(true) };
  if (afterId) where._id = _.gt(String(afterId));
  const result = await db.collection(COLLECTIONS.profiles)
    .where(where)
    .orderBy('_id', 'asc')
    .limit(PAGE_SIZE)
    .get();
  return result.data || [];
}

async function completeRunDate(runId, activeDate, today) {
  const nowMs = clock();
  const patch = {
    lastScanned: nowMs,
    lastCompletedAt: nowMs,
    completedDate: activeDate,
  };
  if (activeDate === today) {
    patch.nextProfileId = null;
  } else {
    // 旧日期先扫到页尾，再从今天页首开启新批次。
    patch.runDateKey = today;
    patch.nextProfileId = null;
  }
  return patchRunStateIfOwner(runId, patch);
}

function emptySummary() {
  return {
    scanned: 0,
    sent: 0,
    notDue: 0,
    alreadySent: 0,
    failed: 0,
    templateMissing: 0,
    incomplete: false,
    nextProfileId: null,
    alreadyCompleted: false,
    pages: 0,
  };
}

exports.main = async function main() {
  if (process.env.OIL_REMINDER_ENABLED !== '1') return { disabled: true, sent: 0 };
  const nowMs = clock();
  const today = shanghaiDateKey(nowMs);
  const templateId = String(process.env.OIL_REMINDER_TEMPLATE_ID || '').trim();
  const budget = typeof softBudgetOverride === 'number' ? softBudgetOverride : SOFT_BUDGET_MS;
  const runId = crypto.randomBytes(16).toString('hex');
  const summary = emptySummary();
  const lease = await acquireRunLease(runId, nowMs);
  if (!lease.acquired) {
    summary.alreadyCompleted = lease.alreadyCompleted === true;
    summary.leaseBusy = lease.leaseBusy === true;
    summary.nextProfileId = lease.state && lease.state.nextProfileId || null;
    return summary;
  }

  let state = lease.state;
  let completedDate = '';
  let lastCompletedAt = 0;
  const startedAt = nowMs;
  try {
    while (clock() - startedAt < budget) {
      const page = await readPage(state.nextProfileId);
      summary.pages += 1;
      if (!page.length) {
        completedDate = state.runDateKey;
        lastCompletedAt = clock();
        const saved = await completeRunDate(runId, state.runDateKey, today);
        if (!saved) break;
        if (state.runDateKey !== today) {
          state = Object.assign({}, state, {
            runDateKey: today,
            nextProfileId: null,
            completedDate: state.runDateKey,
          });
          continue;
        }
        state = Object.assign({}, state, { nextProfileId: null, completedDate: today });
        break;
      }

      let lastProcessedId = state.nextProfileId || null;
      let finishedPage = true;
      for (let i = 0; i < page.length; i += 1) {
        const profile = page[i];
        summary.scanned += 1;
        try {
          const outcome = await processProfile(profile, templateId, clock(), runId);
          if (outcome.state === 'sent') summary.sent += 1;
          else if (outcome.state === 'already-sent') summary.alreadySent += 1;
          else if (outcome.state === 'template-missing') summary.templateMissing += 1;
          else if (outcome.state === 'send-failed') summary.failed += 1;
          else summary.notDue += 1;
        } catch (err) {
          summary.failed += 1;
          const code = safeCode(err && (err.code || err.errCode || err.message));
          await finishAttempt(runId, profile._id, 'unknown', clock(), code).catch(function () {});
        }
        lastProcessedId = String(profile._id);
        if (clock() - startedAt >= budget) {
          finishedPage = false;
          break;
        }
      }

      if (!finishedPage) {
        const saved = await patchRunStateIfOwner(runId, {
          runDateKey: state.runDateKey,
          nextProfileId: lastProcessedId,
          lastScanned: clock(),
        });
        if (!saved) break;
        state = Object.assign({}, state, { nextProfileId: lastProcessedId });
        break;
      }

      if (page.length < PAGE_SIZE) {
        completedDate = state.runDateKey;
        lastCompletedAt = clock();
        const saved = await completeRunDate(runId, state.runDateKey, today);
        if (!saved) break;
        if (state.runDateKey !== today) {
          state = Object.assign({}, state, {
            runDateKey: today,
            nextProfileId: null,
            completedDate: state.runDateKey,
          });
          continue;
        }
        state = Object.assign({}, state, { nextProfileId: null, completedDate: today });
        break;
      }

      const saved = await patchRunStateIfOwner(runId, {
        runDateKey: state.runDateKey,
        nextProfileId: lastProcessedId,
        lastScanned: clock(),
      });
      if (!saved) break;
      state = Object.assign({}, state, { nextProfileId: lastProcessedId });
    }
  } finally {
    summary.nextProfileId = state.nextProfileId || null;
    summary.incomplete = !!summary.nextProfileId;
    await releaseRunLease(runId, completedDate, lastCompletedAt).catch(function () {});
  }

  console.log('[oilReminder] run', summary);
  return summary;
};

exports._test = {
  profileId: profileId,
  processProfile: processProfile,
  runStateId: RUN_STATE_ID,
  pageSize: PAGE_SIZE,
  leaseMs: LEASE_MS,
  softBudgetMs: SOFT_BUDGET_MS,
  setSender: function (fn) {
    senderOverride = typeof fn === 'function' ? fn : null;
  },
  setClock: function (ms) {
    clockOverride = Number.isFinite(Number(ms)) ? Number(ms) : null;
  },
  setSoftBudgetMs: function (ms) {
    softBudgetOverride = Number.isFinite(Number(ms)) && Number(ms) > 0 ? Number(ms) : null;
  },
  setFailpoint: function (stage) {
    failpoint = stage ? String(stage) : null;
  },
};
