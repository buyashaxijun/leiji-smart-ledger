/**
 * 会话级页面视图状态。
 *
 * `redirectTo` 会销毁页面实例，但不会销毁 App；因此把滚动位置、筛选等纯视图状态
 * 放在 `app.globalData`。v2 键含账号 + role + tenant + route，旧键不读取。
 * 视图状态只在内存；身份变化同时使本地页面缓存失效。
 */

'use strict';

const CONFIG = require('./config');

// V2 五岗位：config 基线尚未含 sales（A01 前端识别；云端授权随 B 包）。
// 未知值仍无效 —— 不因新增岗位扩大默认权限。
const ROLE_VALUES = Object.values(CONFIG.ROLE).concat(['sales']);

// 订阅只用于本会话前端清理，不是服务端授权。
const listeners = new Set();

// A01-R1（R-V21-X01-01）：beginRuntime(app) 注入的 App 实例引用 —— 只作 getApp() 暂不可用
// （真机 onLaunch 早期时序差异）时的兜底；getApp() 正常时一律以它为准，不复用陈引。
let runtimeApp = null;

function appInstance() {
  try {
    let app = typeof getApp === 'function' ? getApp() : null;
    if ((!app || !app.globalData) && runtimeApp && runtimeApp.globalData) app = runtimeApp;
    return app && app.globalData ? app : null;
  } catch (err) {
    return runtimeApp && runtimeApp.globalData ? runtimeApp : null;
  }
}
function appData() { const app = appInstance(); return app ? app.globalData : null; }

function entryMobilePhone(value) {
  const text = String(value || '').trim();
  const match = /^(?:\+86)?(1\d{10})$/.exec(text);
  return match ? match[1] : '';
}

function describe(data) {
  const g = data || {};
  const profile = g.profile || {};
  const openid = typeof g.openid === 'string' ? g.openid : '';
  const role = typeof g.role === 'string' ? g.role : '';
  const tenantValue = (g.attribution && g.attribution.tenantId) || profile.tenant_id || '';
  const tenant = typeof tenantValue === 'string' ? tenantValue.trim() : '';
  const valid = !!openid && ROLE_VALUES.indexOf(role) !== -1 && !!tenant
    && profile.is_active !== false && profile.deleted !== true;
  // 同时编码失权状态，停用后再启用也不能复用停用前的请求票据。
  return { openid: openid, role: role, tenant: tenant, valid: valid,
    signature: JSON.stringify([openid, role, tenant, valid]) };
}

function removeStored(keys) {
  if (typeof wx === 'undefined' || typeof wx.removeStorageSync !== 'function') return;
  (keys || []).forEach(function (key) {
    try { wx.removeStorageSync(key); } catch (err) { /* 清理失败也不会读取旧作用域 */ }
  });
}

function clearLocalState(data, oldIdentity) {
  const keys = Object.keys(data.jadeCacheKeys || {});
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageInfoSync === 'function') {
      (wx.getStorageInfoSync().keys || []).forEach(function (key) {
        if (key.indexOf('cache:') === 0) keys.push(key);
      });
    }
  } catch (err) { /* 配额/平台异常按无缓存处理 */ }
  if (oldIdentity && oldIdentity.openid) {
    ['home', 'requests', 'summary', 'users'].forEach(function (name) {
      keys.push('cache:' + name + ':' + oldIdentity.openid);
    });
  }
  removeStored(keys);
  data.sessionViewState = {};
  data.cacheDirty = {};
  data.jadeCacheKeys = {};
  // 仅清理前端暂存，扫码解析与绑定协议不变。
  data.sessionDrafts = {};
  data.agentCodeInfo = null;
  data.inviteReferral = null;
  // 账号临时的本地文件登记（如照片/导出缓存路径）；没有消费方时清空是安全默认。
  data.jadeTempFiles = {};
}

/**
 * 夜间偏好按账号存储（DEV-08 / AUTH-03：theme 按账号，不跨账号继承）。
 * 只读写本地偏好，不碰布局与字号；切换账号各自保留自己的偏好，互不可见。
 */
const THEME_KEY_PREFIX = 'theme:v2:';
const themeListeners = new Set();

function themeOwner(openid) {
  if (typeof openid === 'string' && openid) return openid;
  const data = appData();
  return data && typeof data.openid === 'string' ? data.openid : '';
}

function normalizeThemePreference(mode) {
  const value = String(mode || '').toLowerCase();
  if (value === 'night' || value === 'dark') return 'dark';
  return 'light';
}

function themePreferenceOf(openid) {
  const owner = themeOwner(openid);
  if (!owner) return 'light';
  try {
    if (typeof wx === 'undefined' || typeof wx.getStorageSync !== 'function') return 'light';
    const value = wx.getStorageSync(THEME_KEY_PREFIX + owner);
    return normalizeThemePreference(value);
  } catch (err) {
    return 'light';
  }
}

function themeOf(openid) {
  const preference = themePreferenceOf(openid);
  return preference === 'dark' ? 'night' : '';
}

function setTheme(mode, openid) {
  const owner = themeOwner(openid);
  if (!owner) return;
  const preference = normalizeThemePreference(mode);
  try {
    if (typeof wx === 'undefined' || typeof wx.setStorageSync !== 'function') return;
    wx.setStorageSync(THEME_KEY_PREFIX + owner, preference);
    const resolved = themeOf(owner);
    themeListeners.forEach(function (fn) {
      try { fn(resolved); } catch (err) { /* theme refresh is cosmetic */ }
    });
  } catch (err) { /* 存不下就保持默认日间，不阻断页面 */ }
}

function subscribeTheme(fn) {
  themeListeners.add(fn);
  return function () { themeListeners.delete(fn); };
}

function currentIdentity() {
  const data = appData();
  if (!data) return null;
  const next = describe(data);
  const previous = data.jadeIdentity;
  if (!previous || previous.signature !== next.signature) {
    clearLocalState(data, previous || next);
    if (previous && previous.openid && previous.signature !== next.signature) {
      data.agentCode = '';
      removeStored(['agent_code']);
    }
    data.jadeIdentity = next;
    data.jadeIdentityRevision = (Number(data.jadeIdentityRevision) || 0) + 1;
    listeners.forEach(function (fn) { try { fn(next.valid ? next : null); } catch (err) { /* 不阻断身份刷新 */ } });
  }
  return next.valid ? next : null;
}

function capture() {
  currentIdentity();
  const data = appData();
  return { signature: data && data.jadeIdentity ? data.jadeIdentity.signature : '',
    revision: data ? Number(data.jadeIdentityRevision) || 0 : 0,
    generation: data ? Number(data.authGeneration) || 0 : 0 };
}

function isCurrent(ticket) {
  const now = capture();
  return !!ticket && ticket.signature === now.signature && ticket.revision === now.revision
    && ticket.generation === now.generation;
}

function subscribe(fn) {
  listeners.add(fn);
  return function () { listeners.delete(fn); };
}

// R3-A01：登录/持久恢复的状态通知（只通知状态摘要，不触发页面数据重置）。
const stateListeners = new Set();
function subscribeState(fn) {
  stateListeners.add(fn);
  return function () { stateListeners.delete(fn); };
}
function emitStateChange() {
  const snapshot = resumeNotice();
  stateListeners.forEach(function (fn) { try { fn(snapshot); } catch (err) { /* 通知失败不影响状态 */ } });
}
function safePersistenceError(err) {
  if (!err) return null;
  const out = { code: typeof err.code === 'string' ? err.code : 'UNKNOWN', message: err.message || '保持登录遇到问题，请重试', requestId: typeof err.requestId === 'string' ? err.requestId : '' };
  if (Number.isSafeInteger(err.retryAfterSeconds)) out.retryAfterSeconds = err.retryAfterSeconds;
  return out;
}
function contextReady() {
  const g = appData(), a = authState();
  return !!g && Number(g.contextAppliedGeneration) === Number(g.authGeneration) &&
    !!a.contextToken && ['ready', 'needsBinding', 'needsActivation'].indexOf(a.routeState) !== -1;
}
function persistenceStatus() {
  const g = appData();
  if (!g) return { state: 'unavailable', error: null };
  if (g.activationFlight) return { state: 'enabling', error: null };
  if (g.pendingLogin) {
    return g.pendingLogin.error
      ? { state: 'needsRetry', error: safePersistenceError(g.pendingLogin.error) }
      : { state: 'enabling', error: null };
  }
  if (g.deviceResumeEnabled === true) return { state: 'active', error: null };
  return { state: 'unavailable', error: null };
}
function resumeNotice() {
  const identity = identityIntentStatus();
  if (identity.present) {
    const g = appData() || {};
    const error = identity.error || g.identityResumeError || null;
    return {
      visible: true,
      state: 'identityPending',
      text: '身份切换尚未确认。请重新验证；不会自动使用旧登录材料。',
      errorText: error ? String(error.message || '身份切换状态需要重新核实') : '',
      retryAllowed: false,
      error,
    };
  }
  const ready = contextReady(), p = persistenceStatus();
  const visible = ready && (p.state === 'needsRetry' || p.state === 'enabling');
  return {
    visible: visible,
    state: p.state,
    text: visible ? '本次已登录，下次自动登录尚未启用' : '',
    errorText: p.state === 'needsRetry' && p.error ? String(p.error.message || '') : '',
    retryAllowed: visible && p.state === 'needsRetry',
    error: p.error,
  };
}

function updateSession(payload) {
  const data = appData();
  if (!data) return null;
  const next = payload || {};
  const rawAttribution = next.attribution && typeof next.attribution === 'object'
    ? Object.assign({}, next.attribution) : null;
  if (rawAttribution) {
    const display = usableAgentName(rawAttribution.tenantDisplayName, rawAttribution.publicAgentCode, rawAttribution.tenantId) ||
      usableAgentName(rawAttribution.tenantName, rawAttribution.publicAgentCode, rawAttribution.tenantId);
    rawAttribution.tenantDisplayName = display;
    rawAttribution.tenantName = display;
  }
  data.openid = typeof next.openid === 'string' ? next.openid : '';
  data.role = typeof next.role === 'string' ? next.role : '';
  data.profile = next.profile || null;
  data.attribution = rawAttribution;
  return currentIdentity();
}

function keyOf(route) {
  const identity = currentIdentity();
  return identity ? 'view:v2:' + JSON.stringify([identity.openid, identity.role, identity.tenant, String(route || '')]) : '';
}

function store() {
  const data = appData();
  if (!data) return null;
  if (!data.sessionViewState || typeof data.sessionViewState !== 'object') {
    data.sessionViewState = {};
  }
  return data.sessionViewState;
}

function clone(value) {
  if (value === undefined) return undefined;
  if (value === null || typeof value !== 'object') return value;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch (err) {
    return Array.isArray(value) ? [] : {};
  }
}

function read(route) {
  const key = keyOf(route);
  if (!key) return null;
  const map = store();
  if (!map) return null;
  const value = map[key];
  return value && typeof value === 'object' ? clone(value) : null;
}

function write(route, value) {
  const key = keyOf(route);
  if (!key) return;
  const map = store();
  if (!map) return;
  map[key] = clone(value);
}

function patch(route, value) {
  write(route, Object.assign({}, read(route) || {}, clone(value)));
}

function clear(route) {
  const map = store();
  if (map) delete map[keyOf(route)];
}

/**
 * 页面滚动恢复。`redirectTo` 会销毁页面；下一页返回时在渲染完成后把原位置放回去。
 * 真机偶尔会在首轮 setData 前拒绝 pageScrollTo，因此在 nextTick 后再做一次即可，
 * 不使用动画，避免适老场景里页面自己滑动造成眩晕。
 */
function restorePageScroll(scrollTop) {
  const top = Math.max(0, Number(scrollTop) || 0);
  if (!top || typeof wx === 'undefined' || typeof wx.pageScrollTo !== 'function') return;
  const run = function () {
    wx.pageScrollTo({ scrollTop: top, duration: 0 });
  };
  if (typeof wx.nextTick === 'function') wx.nextTick(run);
  else setTimeout(run, 0);
}

/** 只从页面 data 中摘取点名字段，避免把 loading/error/表单顺手存进去。 */
function pick(page, fields) {
  const out = {};
  const data = (page && page.data) || {};
  (fields || []).forEach(function (field) {
    if (Object.prototype.hasOwnProperty.call(data, field)) out[field] = clone(data[field]);
  });
  return out;
}

/**
 * 页面订阅立即抹去旧身份内容，不代替云端授权。
 * 自动续登录完成时先清旧内容，再在下一轮事件循环通知页面自行回载；
 * 这样设备恢复不会把“空 -> 有效身份”误报成“请重新进入”。
 */
function watchPage(page, reset) {
  let lastValid = !!currentIdentity();
  page._unloaded = false;
  const offIdentity = subscribe(function (identity) {
    if (page._unloaded) return;
    page.pageScrollTop = 0;
    reset();
    const valid = !!identity;
    // Only a cold-start/device-resume transition (empty -> valid) auto-loads.
    // A valid scope change stays fail-closed: the page is reset and must route
    // through the normal identity/entry flow instead of reading the new scope blindly.
    if (!valid) { lastValid = false; return; }
    if (lastValid) return;
    lastValid = true;
    // applyContext/applyRefreshedContext is still unwinding synchronously.
    // Defer page reads until auth + context timing anchors are fully installed.
    setTimeout(function () {
      if (page._unloaded) return;
      const handler = typeof page.onSessionReady === 'function' ? page.onSessionReady
        : typeof page.refreshIdentity === 'function' ? page.refreshIdentity : null;
      if (handler) Promise.resolve(handler.call(page, identity)).catch(function () { /* page owns its error UI */ });
    }, 0);
  });
  const offTheme = subscribeTheme(function () {
    if (page._unloaded) return;
    const nightClass = themeOf() ? 'jade--night' : '';
    const patch = {};
    if (Object.prototype.hasOwnProperty.call(page.data || {}, 'nightClass')) patch.nightClass = nightClass;
    if (Object.prototype.hasOwnProperty.call(page.data || {}, 'theme')) patch.theme = themeOf();
    if (Object.keys(patch).length) page.setData(patch);
    if (typeof page.refreshTheme === 'function') page.refreshTheme();
    if (typeof page.selectAllComponents === 'function') {
      ['top-nav','bottom-nav','brand-mark','jade-state','jade-dialog','jade-feedback','tap-feedback',
        'complete-sheet','customer-trend','login-sheet','resume-notice','pull-ball'].forEach(function (name) {
        for (const component of page.selectAllComponents(name)) {
          if (component && typeof component.refreshTheme === 'function') component.refreshTheme();
        }
      });
    }
  });
  return function () {
    offIdentity();
    offTheme();
  };
}
function userReady() {
  const identity = currentIdentity();
  return !!identity && identity.role === CONFIG.ROLE.USER;
}
function looksLikeAgentCode(value, publicAgentCode, tenantId) {
  const text = String(value || '').trim().toUpperCase();
  if (!text) return false;
  if (tenantId && text === String(tenantId || '').trim().toUpperCase()) return true;
  if (publicAgentCode && text === String(publicAgentCode || '').trim().toUpperCase()) return true;
  return /^[A-Z0-9]{6}$/.test(text) ||
    /^[A-Z0-9]{6}-[A-Z0-9]{6}$/.test(text) ||
    /^(?:T|S)_[A-Z0-9_-]+$/.test(text);
}
function usableAgentName(value, publicAgentCode, tenantId) {
  const text = String(value || '').trim();
  if (!text || text === '代理名称未设置' || text === '尚未绑定代理' || text === '尚未开通代理') return '';
  return looksLikeAgentCode(text, publicAgentCode, tenantId) ? '' : text;
}
function agentName() {
  const data = appData();
  if (!data) return '';
  const auth = data.auth || {};
  if (auth.routeState === 'needsActivation') return '尚未开通代理';
  if (isBrowsing() || auth.routeState === 'needsBinding') return '尚未绑定代理';
  const attr = data.attribution;
  if (!attr || !attr.tenantId) return '';
  return usableAgentName(attr.tenantDisplayName, attr.publicAgentCode, attr.tenantId) ||
    usableAgentName(attr.tenantName, attr.publicAgentCode, attr.tenantId) || '代理名称未设置';
}
function setAgentDisplayName(value, publicAgentCode) {
  const data = appData();
  const tenantId = data && data.attribution && data.attribution.tenantId;
  const name = usableAgentName(value, publicAgentCode, tenantId);
  if (!name || !data || !data.attribution || !data.attribution.tenantId) return '';
  data.attribution.tenantDisplayName = name;
  data.attribution.tenantName = name;
  if (publicAgentCode) data.attribution.publicAgentCode = String(publicAgentCode);
  emitStateChange();
  return name;
}
function alive(page, ticket) { return !page._unloaded && isCurrent(ticket); }
/** 三个离开入口共用同一弹窗；提交中和身份变化不能继续旧导航。 */
function confirmLeave(page, dirty, busy) {
  if (busy) return Promise.resolve(false);
  if (!dirty) return Promise.resolve(true);
  if (page._leavePromise) return page._leavePromise;
  const ticket = capture();
  page._leavePromise = Promise.resolve().then(function () {
    return wx.showModal({ title: '内容尚未保存', content: '离开后，本次填写的内容不会保留。',
      confirmText: '放弃离开', cancelText: '继续填写' });
  }).then(function (result) { return !!result.confirm && alive(page, ticket); }, function () { return false; })
    .finally(function () { page._leavePromise = null; });
  return page._leavePromise;
}

// JADE-V2.1 API-A: secrets stay inside this module and the four private storage keys.
const PRIVATE = {
  resume: 'auth:device-resume:v1',
  outbox: 'auth:logout-outbox:v1',
  intent: 'auth:logout-intent:v1',
  identityResume: 'auth:identity-resume-intent:v1',
};
// CLOCK: scheduling only. Never persist/expose these hints or use them as server authorization.
let contextTimingGeneration = 0, contextTimingHidden = false, contextTimingAnchor = null, contextRefreshTransport = null;
function discardContextTiming() { contextTimingAnchor = null; contextTimingGeneration++; }
function timingError(changed) {
  const e = authError(changed ? 'CONTEXT_TIMING_CHANGED' : 'CONTEXT_TIMING_INVALID', '登录计时已失效，请重试');
  e.retryable = true; return e;
}
function localClockValid(value) { return Number.isSafeInteger(value) && value > 0; }
function reusableContext(g, epoch) {
  const anchor = contextTimingAnchor;
  if (!anchor) return false;
  const a = authState(), now = Date.now();
  if (anchor.app !== appInstance() || anchor.data !== g || anchor.authGeneration !== epoch || anchor.timingGeneration !== contextTimingGeneration ||
      anchor.sessionToken !== a.sessionToken || anchor.contextToken !== a.contextToken || anchor.scope !== scopeSignature() ||
      !localClockValid(now) || now < anchor.lastObservedLocalMs) {
    contextTimingAnchor = null; throw timingError(false);
  }
  anchor.lastObservedLocalMs = now;
  return anchor.contextLocalDeadlineMs - now > 30000;
}
function contextTimingOnHide() {
  contextTimingHidden = true; discardContextTiming();
}
function contextTimingOnShow() {
  contextTimingHidden = false; return ensureContext();
}
function requestId() { return ('req_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).padEnd(24, 'x'); }
function authError(code, message) { const e = new Error(message); e.code = code; return e; }
function privateRead(key) {
  try { return wx.getStorageSync(key); } catch (e) { throw authError('LOCAL_STORAGE_ERROR', '本地登录存储读取失败，请重试'); }
}
function privateWrite(key, value) {
  try {
    wx.setStorageSync(key, value);
    if (JSON.stringify(wx.getStorageSync(key)) !== JSON.stringify(value)) throw new Error('VERIFY');
  } catch (e) { throw authError('LOCAL_STORAGE_ERROR', '退出或登录状态保存失败，请重试；尚未可靠完成'); }
}
function privateRemove(key) {
  try { wx.removeStorageSync(key); if (wx.getStorageSync(key)) throw new Error('VERIFY'); }
  catch (e) { throw authError('LOCAL_STORAGE_ERROR', '本地登录材料清理失败，请重试；尚未可靠退出'); }
}
const IDENTITY_INTENT_KEYS = ['schemaVersion', 'accountId', 'targetIdentity', 'previousIdentity', 'priorGrantId', 'phase', 'createdAt'];
function validIdentityIntent(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort(), expected = IDENTITY_INTENT_KEYS.slice().sort();
  if (keys.length !== expected.length || keys.some((key, index) => key !== expected[index])) return false;
  return value.schemaVersion === 1
    && typeof value.accountId === 'string' && value.accountId.length > 0
    && ['user', 'owner'].includes(value.targetIdentity)
    && (value.previousIdentity === null || ['user', 'owner'].includes(value.previousIdentity))
    && (value.priorGrantId === null || typeof value.priorGrantId === 'string' && value.priorGrantId.length > 0)
    && value.phase === 'pending'
    && Number.isSafeInteger(value.createdAt) && value.createdAt > 0;
}
function identityIntentStatus() {
  try {
    const value = privateRead(PRIVATE.identityResume);
    if (!value) return { present: false, intent: null, error: null };
    if (!validIdentityIntent(value)) {
      return { present: true, intent: null, error: authError('LOCAL_STORAGE_ERROR', '身份切换标记不完整，请重新验证') };
    }
    return { present: true, intent: clone(value), error: null };
  } catch (error) {
    return { present: true, intent: null, error };
  }
}
function writeIdentityIntent(value) {
  if (!validIdentityIntent(value)) throw authError('LOCAL_STORAGE_ERROR', '身份切换标记不正确');
  privateWrite(PRIVATE.identityResume, value);
  if (JSON.stringify(privateRead(PRIVATE.identityResume)) !== JSON.stringify(value)) {
    throw authError('LOCAL_STORAGE_ERROR', '身份切换标记回读失败，请重试');
  }
}
function clearIdentityIntent() {
  privateRemove(PRIVATE.identityResume);
  const g = appData();
  if (g) g.identityResumeError = null;
}
function validResumeMaterial(material) {
  return !!material && typeof material === 'object'
    && typeof material.grantId === 'string' && material.grantId.length > 0
    && typeof material.deviceToken === 'string' && /^[a-f0-9]{64}$/.test(material.deviceToken)
    && typeof material.revokeSecret === 'string' && /^[a-f0-9]{64}$/.test(material.revokeSecret);
}
function beginIdentitySwitch(generation) {
  const g = appData();
  if (!g) throw authError('SESSION_CHANGED', '会话状态不可用，请重新进入');
  const snapshot = {
    generation: Number(g.authGeneration) || 0,
    auth: clone(g.auth || {}),
    contextAppliedGeneration: g.contextAppliedGeneration,
    contextAnchor: contextTimingAnchor ? Object.assign({}, contextTimingAnchor) : null,
    pendingLogin: g.pendingLogin ? Object.assign({}, g.pendingLogin, { error: g.pendingLogin.error || null }) : null,
    deviceResumeEnabled: g.deviceResumeEnabled,
    entryReturnIdentity: g.entryReturnIdentity || null,
  };
  discardContextTiming();
  g.authGeneration = generation === undefined ? (Number(g.authGeneration) || 0) + 1 : generation;
  g.contextCoordinator = null;
  g.activationFlight = null;
  g.pendingLogin = null;
  g.deviceResumeEnabled = false;
  delete g.contextAppliedGeneration;
  snapshot.epoch = g.authGeneration;
  emitStateChange();
  return snapshot;
}
function restoreIdentitySwitch(snapshot) {
  const g = appData();
  if (!g || !snapshot || (Number(g.authGeneration) || 0) !== snapshot.epoch) return false;
  g.auth = clone(snapshot.auth || {});
  g.pendingLogin = snapshot.pendingLogin;
  g.deviceResumeEnabled = !!snapshot.deviceResumeEnabled;
  g.entryReturnIdentity = snapshot.entryReturnIdentity;
  if (snapshot.contextAppliedGeneration !== undefined) g.contextAppliedGeneration = snapshot.epoch;
  const anchor = snapshot.contextAnchor, now = Date.now();
  if (anchor && localClockValid(now) && now < anchor.contextLocalDeadlineMs && now < anchor.sessionLocalDeadlineMs) {
    contextTimingAnchor = Object.assign({}, anchor, {
      authGeneration: snapshot.epoch,
      timingGeneration: contextTimingGeneration,
      lastObservedLocalMs: now,
    });
  } else {
    contextTimingAnchor = null;
  }
  emitStateChange();
  return true;
}
function identityPendingOutcome(error) {
  return {
    identityPending: true,
    pendingLogin: false,
    contextReady: false,
    routeState: null,
    url: '',
    deviceResumeEnabled: false,
    persistenceState: 'identityPending',
    persistenceError: safePersistenceError(error),
    error: null,
  };
}
function isBrowsing() { const g = appData(); return !!g && g.viewMode === 'browse-unbound'; }
function authState() { const g = appData(); if (!g) return {}; if (!g.auth) g.auth = {}; return g.auth; }
function invalidate() {
  discardContextTiming();
  entryTiming = null;
  const g = appData();
  // A01-R1：启动最早期实例不可得时无状态可失效 —— 安全返回 0，不抛错中断 onLaunch。
  if (!g) return 0;
  g.authGeneration = (Number(g.authGeneration) || 0) + 1;
  g.entryReturnIdentity = null;
  g.contextCoordinator = null; g.pendingLogin = null; g.activationFlight = null; g.deviceResumeEnabled = false;
  delete g.contextAppliedGeneration;
  clearLocalState(g, g.jadeIdentity);
  emitStateChange();
  return g.authGeneration;
}
function checkGeneration(generation) {
  const g = appData();
  if (!g || (Number(g.authGeneration) || 0) !== generation) throw authError('SESSION_CHANGED', '账号操作已变化，请重新进入');
}
function authCall(action, fields, options) {
  if (['refreshContext', 'resumeDevice', 'logout'].includes(action)) return require('./cloud').callAuth(action, fields, options);
  return require('./cloud').call('authAccount', Object.assign({ schemaVersion: 2, action }, fields), options);
}
function scopeSignature() {
  const g = appData() || {}, a = authState(), tenant = a.tenant || g.attribution || {};
  return JSON.stringify([a.accountId || a.accountRef || g.openid || '', a.identity || '', a.nextIdentity || '',
    a.role || g.role || '', tenant.tenantId || '', tenant.memberId || '', a.bindingVersion || 0, a.contextVersion || 0]);
}
function contextUrl(a) {
  if (isBrowsing()) return '/pages/user/request/request';
  if (a.routeState === 'needsBinding') return '/pages/account/bind/bind';
  if (a.routeState === 'needsActivation') return '/pages/account/activation/activation?setup=1';
  return require('./nav').landingUrl(a.role || (appData() || {}).role);
}
function assertReadyRole(data) {
  if (data && data.routeState === 'ready' && !ROLE_VALUES.includes(data.role)) {
    throw authError('CONTRACT_MISSING', '经营身份未就绪');
  }
}
function applyContext(data, options) {
  assertReadyRole(data);
  if (!data || !data.sessionToken || !data.contextToken || !['ready', 'needsBinding', 'needsActivation'].includes(data.routeState)) {
    throw authError('CONTRACT_MISSING', '身份响应不完整，请重新登录');
  }
  if (data.routeState === 'ready' && (!data.role || !data.tenant || !data.tenant.tenantId)) throw authError('CONTRACT_MISSING', '经营身份未就绪');
  const g = appData(), auth = authState();
  if (!g) throw authError('SESSION_CHANGED', '会话状态不可用，请重新进入');
  contextTimingAnchor = null; // Direct adoption has no timing sample; refresh installs its own anchor afterwards.
  Object.assign(auth, { sessionToken: data.sessionToken, contextToken: data.contextToken, contextVersion: data.contextVersion,
    entryFoundation: false,
    expiresAt: data.expiresAt, accountId: data.accountId || auth.accountId, accountRef: data.accountId || auth.accountRef,
    identity: data.identity, role: data.role, tenant: data.tenant, routeState: data.routeState, nextIdentity: data.nextIdentity, bindingVersion: data.bindingVersion,
    sessionExpiresAt: Number.isSafeInteger(data.sessionExpiresAt) ? data.sessionExpiresAt : Number.isSafeInteger(data.expiresAt) ? data.expiresAt : 0,
    contextExpiresAt: Number.isSafeInteger(data.contextExpiresAt) ? data.contextExpiresAt : 0 });
  // R3-A01：上下文就绪按“当前 auth 世代已应用”计，世代失效/重启后不得沿用旧内存上下文。
  g.contextAppliedGeneration = Number(g.authGeneration) || 0;
  if (!options || !options.preserveBrowsing) g.viewMode = '';
  const tenant = data.tenant;
  updateSession({ openid: auth.accountRef || '', role: data.routeState === 'ready' ? data.role : '',
    profile: tenant ? Object.assign({}, options && options.preserveState ? g.profile : null, { tenant_id: tenant.tenantId, is_active: true, deleted: false }) : null,
    attribution: tenant ? Object.assign({}, options && options.preserveState ? g.attribution : null, { tenantId: tenant.tenantId, tenantDisplayName: data.tenantDisplayName, tenantName: data.tenantDisplayName || '代理名称未设置' }) : null });
  return contextUrl(auth);
}
function applyRefreshedContext(data, epoch, timing) {
  checkGeneration(epoch);
  const a = authState(), g = appData();
  if (timing.app !== appInstance() || timing.data !== g || timing.generation !== contextTimingGeneration || contextTimingHidden || timing.sessionToken !== a.sessionToken) {
    contextTimingAnchor = null; throw timingError(true);
  }
  if (data && !Object.prototype.hasOwnProperty.call(data, 'serverNowMs')) throw authError('CONTRACT_MISSING', '认证服务版本不匹配，请稍后重试');
  if (!data || Object.prototype.hasOwnProperty.call(data, 'sessionToken') ||
      !['serverNowMs', 'sessionExpiresAt', 'contextExpiresAt', 'expiresAt'].every(k => Number.isSafeInteger(data[k]) && data[k] > 0) ||
      data.expiresAt !== data.sessionExpiresAt) throw authError('CONTRACT_MISSING', '续期响应期限不正确');
  const contextLifetimeMs = data.contextExpiresAt - data.serverNowMs, sessionLifetimeMs = data.sessionExpiresAt - data.serverNowMs;
  if (!Number.isSafeInteger(contextLifetimeMs) || contextLifetimeMs <= 0 || contextLifetimeMs > 600000 ||
      !Number.isSafeInteger(sessionLifetimeMs) || sessionLifetimeMs <= 0 || sessionLifetimeMs > 7200000 ||
      contextLifetimeMs > sessionLifetimeMs) throw authError('CONTRACT_MISSING', '续期响应期限不正确');
  // 畸形岗位不是合法换身份：先拒绝，不让后续范围差异分支清掉原身份/草稿。
  assertReadyRole(data);
  if (a.accountId && a.accountId !== data.accountId || a.nextIdentity && a.nextIdentity !== data.nextIdentity) throw authError('SESSION_CHANGED', '账号身份范围已变化');
  if (a.contextToken && a.identity) {
    const old = [a.identity, a.role || null, a.tenant && a.tenant.tenantId || null, a.tenant && a.tenant.memberId || null, a.bindingVersion, a.contextVersion];
    const next = [data.identity, data.role || null, data.tenant && data.tenant.tenantId || null, data.tenant && data.tenant.memberId || null, data.bindingVersion, data.contextVersion];
    if (JSON.stringify(old) !== JSON.stringify(next)) throw authError('SESSION_CHANGED', '账号或成员资格已变化，请重新核对');
  }
  const browsing = isBrowsing();
  if (browsing && (data.identity !== 'account' || data.routeState !== 'needsBinding' || data.role || data.tenant)) throw authError('SESSION_CHANGED', '浏览范围不能升级经营权限');
  const roundTripMs = timing.receivedLocalMs - timing.sentLocalMs;
  const contextLocalDeadlineMs = timing.sentLocalMs + contextLifetimeMs;
  const sessionLocalDeadlineMs = timing.sentLocalMs + sessionLifetimeMs;
  if (!localClockValid(timing.sentLocalMs) || !localClockValid(timing.receivedLocalMs) || !Number.isSafeInteger(roundTripMs) || roundTripMs < 0 ||
      !localClockValid(contextLocalDeadlineMs) || !localClockValid(sessionLocalDeadlineMs) || timing.receivedLocalMs >= contextLocalDeadlineMs) {
    contextTimingAnchor = null; throw timingError(false);
  }
  const url = applyContext(Object.assign({}, data, { sessionToken: a.sessionToken }), { preserveBrowsing: browsing, preserveState: !!a.contextToken });
  contextTimingAnchor = { app: appInstance(), data: g, authGeneration: epoch, timingGeneration: timing.generation, sessionToken: a.sessionToken,
    contextToken: a.contextToken, scope: scopeSignature(), contextLocalDeadlineMs, sessionLocalDeadlineMs, lastObservedLocalMs: timing.receivedLocalMs };
  return url;
}
function contextStatus() {
  const g = appData(), c = g && g.contextCoordinator;
  const a = authState(), p = persistenceStatus(), ready = contextReady();
  const base = c ? { state: c.state, result: c.result, error: c.error } : { state: 'idle', result: null, error: null };
  return Object.assign(base, { contextReady: ready, routeState: a.routeState || null,
    url: ready ? contextUrl(a) : '', persistenceState: p.state, persistenceError: p.error });
}
async function ensureContext(options) {
  const opts = options || {}, g = appData();
  if (!g) return Promise.resolve(null); // 保留启动时getApp不可用的安全兜底。
  g.restoreAttempted = true; // 仅保留旧诊断字段，协调依据始终是世代状态机。
  const epoch = Number(g.authGeneration) || 0;
  // R4 短基础会话不调用经营刷新/设备恢复；严格 null scope 仅由新认证响应建立。
  if (entryProfilePending(authState())) {
    try { assertEntryTiming(); } catch (e) { return Promise.reject(e); }
    return Promise.resolve(entryOutcome());
  }
  if (g.entryAttempt && !authState().sessionToken) return Promise.resolve(null);
  let c = g.contextCoordinator;
  if (!c || c.generation !== epoch) c = g.contextCoordinator = { generation: epoch, state: 'idle', flight: null, result: null, error: null };
  try {
    if (g.localLogoutIntent || privateRead(PRIVATE.intent)) { c.state = 'signedOut'; c.result = null; return Promise.resolve(null); }
  } catch (e) { c.state = 'failedRetryable'; c.error = e; return Promise.reject(e); }
  const identity = identityIntentStatus();
  const current = authState();
  if (identity.present && (!identity.intent ||
      current.accountId && current.accountId !== identity.intent.accountId)) {
    const outcome = identityPendingOutcome(identity.error);
    c.state = 'reauthRequired';
    c.result = outcome;
    c.error = null;
    emitStateChange();
    return Promise.resolve(outcome);
  }
  if (identity.present && identity.intent) {
    try {
      const outcome = await recoverPendingIdentity(epoch, identity.intent, { retrySwitch: true });
      checkGeneration(epoch);
      c.state = outcome && outcome.contextReady === false ? 'profilePending' : 'ready';
      c.result = outcome || null;
      c.error = null;
      emitStateChange();
      return outcome;
    } catch (error) {
      const outcome = identityPendingOutcome(error);
      c.state = 'reauthRequired';
      c.result = outcome;
      c.error = null;
      emitStateChange();
      return outcome;
    }
  }
  if (contextTimingHidden) return Promise.reject(timingError(true));
  if (c.flight) {
    if (c.attemptTiming === contextTimingGeneration) return c.flight;
    // Separate foreground waiter from the old transport. The transport never awaits this waiter.
    const timingEpoch = contextTimingGeneration;
    if (c.recheck && c.recheck.generation === timingEpoch) return c.recheck.promise;
    const promise = c.flight.catch(() => null).then(() => {
      checkGeneration(epoch);
      if (contextTimingHidden || timingEpoch !== contextTimingGeneration) throw timingError(true);
      return ensureContext(opts);
    });
    c.recheck = { generation: timingEpoch, promise }; return promise;
  }
  // R3-A01：旧 pendingLogin 只表示“持久恢复尚未完成”，不得阻止已有有效 context 的业务；
  // 仅当既无短会话也无上下文时，才作为“尚未完成进入所需认证”的兼容信号返回。
  const early = authState();
  if (g.pendingLogin && !early.sessionToken && !early.contextToken) {
    const p = persistenceStatus();
    return Promise.resolve({ pendingLogin: true, contextReady: false, routeState: null, url: '',
      deviceResumeEnabled: false, persistenceState: p.state, persistenceError: p.error, error: g.pendingLogin.error });
  }
  if (c.error && c.error.code === 'RATE_LIMITED' && Date.now() < c.retryAt) return Promise.reject(c.error);
  if (c.attemptTiming !== contextTimingGeneration) { c.error = null; c.result = null; }
  if (c.error && !opts.retry) return Promise.reject(c.error);
  if (opts.retry) { c.error = null; c.result = null; }
  const a = authState();
  let reusable = false;
  // force explicitly replaces the coordinator sample. Do not evaluate the
  // old cache first: a rotated context token or a discarded timing anchor is
  // expected here and must lead to one fresh refresh, not CONTEXT_TIMING_INVALID.
  if (!opts.force) {
    try { reusable = reusableContext(g, epoch); }
    catch (e) {
      if (!opts.retry) { c.state = 'failedRetryable'; c.error = e; c.result = null; return Promise.reject(e); }
      reusable = false;
    }
  }
  if (!opts.force && a.contextToken && reusable) {
    c.state = 'ready';
    const p = persistenceStatus();
    c.result = { url: contextUrl(a), contextReady: true, routeState: a.routeState || null,
      deviceResumeEnabled: !!g.deviceResumeEnabled, persistenceState: p.state, persistenceError: p.error };
    return Promise.resolve(c.result);
  }
  c.state = 'pending';
  c.attemptTiming = contextTimingGeneration;
  const timingEpoch = contextTimingGeneration;
  c.flight = Promise.resolve().then(async () => {
    checkGeneration(epoch);
    const material = identity.intent ? null : privateRead(PRIVATE.resume);
    async function resume() {
      if (!material) return false;
      if (!material.grantId || !/^[a-f0-9]{64}$/.test(material.deviceToken)) throw authError('LOCAL_STORAGE_ERROR', '本地续登录材料不可用');
      const r = await authCall('resumeDevice', { grantId: material.grantId, deviceToken: material.deviceToken, clientRequestId: requestId() });
      checkGeneration(epoch);
      if (!r || !r.sessionToken || !r.accountId) throw authError('CONTRACT_MISSING', '恢复登录响应不完整');
      if (a.accountId && a.accountId !== r.accountId || a.nextIdentity && a.nextIdentity !== r.nextIdentity) throw authError('SESSION_CHANGED', '恢复身份范围已变化');
      contextTimingAnchor = null;
      Object.assign(a, { sessionToken: r.sessionToken, sessionExpiresAt: r.sessionExpiresAt, accountId: r.accountId,
        accountRef: r.accountId, nextIdentity: r.nextIdentity }); g.deviceResumeEnabled = true; return true;
    }
    let resumed = false;
    if (!a.sessionToken) {
      resumed = await resume();
      if (!resumed) { c.state = 'signedOut'; c.result = null; return null; }
    }
    async function refresh() {
      // Auth replacement may detach the old coordinator, but not its actual transport.
      while (contextRefreshTransport) await contextRefreshTransport.catch(() => null);
      checkGeneration(epoch);
      if (timingEpoch !== contextTimingGeneration || contextTimingHidden) throw timingError(true);
      const clientRequestId = requestId(), sentLocalMs = Date.now(), sessionToken = a.sessionToken;
      if (!localClockValid(sentLocalMs)) throw timingError(false);
      const app = appInstance(); contextTimingAnchor = null;
      const transport = authCall('refreshContext', { sessionToken, clientRequestId });
      contextRefreshTransport = transport;
      try {
        const data = await transport, receivedLocalMs = Date.now();
        return { data, timing: { app, data: g, generation: timingEpoch, sessionToken, sentLocalMs, receivedLocalMs } };
      } finally { if (contextRefreshTransport === transport) contextRefreshTransport = null; }
    }
    let data;
    try { data = await refresh(); }
    catch (e) {
      if (!identity.intent && !resumed && material && ['UNAUTHORIZED', 'CONTEXT_SCOPE_MISSING', 'CONTEXT_EXPIRED'].includes(e.code)) { await resume(); data = await refresh(); }
      else throw e;
    }
    checkGeneration(epoch);
    const url = applyRefreshedContext(data.data, epoch, data.timing);
    c.state = 'ready'; c.error = null;
    const p = persistenceStatus();
    c.result = { url, contextReady: true, routeState: authState().routeState || null,
      deviceResumeEnabled: !!g.deviceResumeEnabled, persistenceState: p.state, persistenceError: p.error };
    emitStateChange();
    return c.result;
  }).catch(e => {
    if (e.code === 'SESSION_CHANGED' && (Number(g.authGeneration) || 0) === epoch) {
      invalidate(); g.auth = {}; g.viewMode = ''; updateSession({});
      g.contextCoordinator = { generation: g.authGeneration, attemptTiming: contextTimingGeneration, state: 'failedRetryable', flight: null, result: null, error: e };
    }
    if (e.code === 'DEVICE_GRANT_REVOKED') {
      try { privateRemove(PRIVATE.resume); } catch (storageError) { e = storageError; }
      if (g.authGeneration === epoch) { invalidate(); g.auth = {}; updateSession({});
        g.contextCoordinator = { generation: g.authGeneration, attemptTiming: contextTimingGeneration, state: 'failedRetryable', flight: null, result: null, error: e }; }
    }
    // 认证/成员/来源明确失效：旧上下文不得继续供业务使用（恢复材料按各流程单独处理，不在此半清）。
    if (['UNAUTHORIZED', 'MEMBER_DISABLED', 'ACCOUNT_DISABLED', 'FORBIDDEN',
      'CONTEXT_SCOPE_MISSING', 'CONTEXT_EXPIRED'].includes(e.code)) {
      const a = authState();
      a.contextToken = ''; a.routeState = ''; a.contextExpiresAt = 0;
      delete g.contextAppliedGeneration;
    }
    c.state = 'failedRetryable'; c.error = e; c.result = null;
    if (e.code === 'RATE_LIMITED' && Number.isSafeInteger(e.retryAfterSeconds)) c.retryAt = Date.now() + e.retryAfterSeconds * 1000;
    emitStateChange();
    throw e;
  }).finally(() => { c.flight = null; });
  return c.flight;
}
const IDENTITY_RESUME_FIELDS = ['grantId', 'selectedIdentity', 'state'];
const DEFINITE_SWITCH_REJECTIONS = new Set([
  'UNAUTHORIZED', 'DEVICE_GRANT_REVOKED', 'ACCOUNT_DISABLED', 'MEMBER_DISABLED',
  'FORBIDDEN', 'INVALID_PARAM', 'ONBOARDING_REQUIRED', 'BINDING_REQUIRED',
  'ACTIVATION_REQUIRED', 'VERSION_CONFLICT', 'RATE_LIMITED', 'RETRYABLE',
]);
function switchContractError(message) {
  return authError('CONTRACT_MISSING', message || '身份切换响应不完整，请重新验证');
}
function validateIdentityResume(sw, identity, accountId) {
  if (!sw || sw.accountId !== accountId || sw.nextIdentity !== identity) {
    throw switchContractError('身份切换账号或目标身份不一致');
  }
  const resume = sw.identityResume;
  if (!resume || typeof resume !== 'object' || Array.isArray(resume)) {
    throw switchContractError('身份切换缺少续登录状态');
  }
  const keys = Object.keys(resume).sort();
  if (keys.length !== IDENTITY_RESUME_FIELDS.length || keys.some((key, index) => key !== IDENTITY_RESUME_FIELDS[index])) {
    throw switchContractError('身份切换续登录字段不正确');
  }
  if (!['synchronized', 'reissueRequired', 'profilePending'].includes(resume.state) ||
      resume.selectedIdentity !== identity) {
    throw switchContractError('身份切换状态与目标身份矛盾');
  }
  if (resume.state === 'synchronized') {
    if (typeof resume.grantId !== 'string' || !resume.grantId) throw switchContractError('同步状态缺少 grantId');
  } else if (resume.state === 'profilePending') {
    if (!(resume.grantId === null || typeof resume.grantId === 'string' && resume.grantId)) {
      throw switchContractError('待补资料身份携带了无效 grantId');
    }
  } else if (resume.grantId !== null) {
    throw switchContractError('待重新签发状态不能携带 grantId');
  }
  if (resume.state === 'profilePending') {
    if (!['2.1-r4', '2.1-r5'].includes(sw.contractRevision) || sw.contextToken || sw.contextExpiresAt !== null) {
      throw switchContractError('待补资料响应不能产生业务上下文');
    }
  } else if (!sw.contextToken || !['ready', 'needsBinding', 'needsActivation'].includes(sw.routeState)) {
    throw switchContractError('身份切换响应缺少经营上下文');
  }
  return resume;
}
function applySwitchResult(sw, identity, previousIdentity, epoch, sentLocalMs) {
  const data = Object.assign({}, sw);
  delete data.identityResume;
  if (['2.1-r4', '2.1-r5'].includes(data.contractRevision) && !data.contextToken) {
    adoptEntrySession(data, epoch, sentLocalMs);
    appData().entryReturnIdentity = previousIdentity && previousIdentity !== identity ? previousIdentity : null;
    return entryOutcome().url;
  }
  return applyContext(data);
}
function adoptResumedEntry(source, epoch, sentLocalMs) {
  const data = Object.assign({}, source, {
    selectedIdentity: source.selectedIdentity || source.nextIdentity,
    expiresAt: source.sessionExpiresAt,
    contextToken: null,
    contextExpiresAt: null,
    tenant: null,
    persistentEnabled: false,
  });
  adoptEntrySession(data, epoch, sentLocalMs);
  const g = appData();
  if (g) {
    g.deviceResumeEnabled = true;
    g.pendingLogin = null;
  }
  emitStateChange();
  return Object.assign(entryOutcome(), { deviceResumeEnabled: true, resumedFromGrant: true });
}
async function resumeForPendingIdentity(epoch, intent) {
  let material;
  try { material = privateRead(PRIVATE.resume); } catch (error) { throw error; }
  if (!validResumeMaterial(material) ||
      intent.priorGrantId && material.grantId !== intent.priorGrantId) {
    throw authError('REAUTH_REQUIRED', '身份切换凭证不可用，请重新验证');
  }
  const sent = { value: 0 };
  const resume = function () {
    sent.value = Date.now();
    return authCall('resumeDevice', {
      grantId: material.grantId,
      deviceToken: material.deviceToken,
      clientRequestId: requestId(),
    });
  };
  let source;
  try { source = await resume(); }
  catch (error) {
    if (error.code !== 'NETWORK_ERROR') throw error;
    source = await resume();
  }
  checkGeneration(epoch);
  if (!source || source.accountId !== intent.accountId || !source.sessionToken ||
      !['user', 'owner'].includes(source.nextIdentity) ||
      !Number.isSafeInteger(source.sessionExpiresAt) || source.sessionExpiresAt <= 0) {
    throw authError('CONTRACT_MISSING', '身份恢复响应不完整，请重新验证');
  }
  return { source: source, sentLocalMs: sent.value };
}
async function recoverPendingIdentity(epoch, intent, options) {
  const opts = options || {};
  checkGeneration(epoch);
  let resumed;
  try { resumed = await resumeForPendingIdentity(epoch, intent); }
  catch (error) {
    if (['DEVICE_GRANT_REVOKED', 'REAUTH_REQUIRED', 'UNAUTHORIZED', 'CONTRACT_MISSING'].includes(error.code)) {
      try { clearIdentityIntent(); } catch (ignored) { /* Reauthentication still starts from a clean intent. */ }
      throw authError('REAUTH_REQUIRED', '身份切换未能确认，请重新验证后继续');
    }
    throw error;
  }
  const source = resumed.source, current = authState(), g = appData();
  if (source.r4ProfileRequired === true) {
    if (source.nextIdentity !== intent.targetIdentity) {
      throw authError('REAUTH_REQUIRED', '身份仍在资料阶段，请重新验证后继续');
    }
    clearIdentityIntent();
    return adoptResumedEntry(source, epoch, resumed.sentLocalMs);
  }
  Object.assign(current, {
    sessionToken: source.sessionToken,
    sessionExpiresAt: source.sessionExpiresAt,
    expiresAt: source.sessionExpiresAt,
    accountId: source.accountId,
    accountRef: source.accountId,
    nextIdentity: source.nextIdentity,
    routeState: source.routeState || '',
    contextToken: '',
    contextExpiresAt: 0,
  });
  if (g) {
    g.deviceResumeEnabled = true;
    g.pendingLogin = null;
    g.localLogoutIntent = false;
  }
  if (source.nextIdentity === intent.targetIdentity) {
    clearIdentityIntent();
    return ensureContext({ force: true, retry: true });
  }
  if (opts.retrySwitch === false) {
    throw authError('REAUTH_REQUIRED', '身份切换状态需要重新核对');
  }
  const url = await switchAccountIdentity(intent.targetIdentity, current, epoch, false);
  return { url: url, contextReady: contextReady(), recoveredIdentityRetry: true };
}
async function activateIdentityResume(epoch, accountId, identity, fallbackUrl) {
  const g = appData();
  g.pendingLogin = { enableKey: requestId(), grantSaved: false, error: null };
  g.identityResumeError = null;
  const outcome = await activatePersistentLogin(epoch, { identityResume: true, fallbackUrl });
  checkGeneration(epoch);
  const a = authState();
  if (outcome && outcome.deviceResumeEnabled === true && contextReady() &&
      a.accountId === accountId && a.nextIdentity === identity) {
    try { clearIdentityIntent(); } catch (error) { g.identityResumeError = error; }
  } else {
    g.identityResumeError = outcome && outcome.error || authError('REAUTH_REQUIRED', '身份切换尚未确认，请重新验证');
  }
  if (outcome && !outcome.url && fallbackUrl) outcome.url = fallbackUrl;
  emitStateChange();
  return outcome;
}
async function switchAccountIdentity(identity, source, generation, allowRecovery = true) {
  if (!['user', 'owner'].includes(identity)) throw authError('INVALID_PARAM', '请核对切换身份');
  const a = source || authState();
  if (!a.sessionToken || !a.accountId) throw authError('UNAUTHORIZED', '登录状态已失效，请重新验证');
  const previousIdentity = ['user', 'owner'].includes(a.nextIdentity) ? a.nextIdentity : null;
  let material;
  try { material = privateRead(PRIVATE.resume) || null; } catch (error) { throw error; }
  const intent = {
    schemaVersion: 1,
    accountId: a.accountId,
    targetIdentity: identity,
    previousIdentity,
    priorGrantId: material && typeof material.grantId === 'string' ? material.grantId : null,
    phase: 'pending',
    createdAt: Date.now(),
  };
  // Storage must prove intent before any switch request can reach the server.
  writeIdentityIntent(intent);
  const priorTiming = entryProfilePending(a) && entryTiming, priorReturn = (appData() || {}).entryReturnIdentity;
  const snapshot = beginIdentitySwitch(generation);
  // 基础资料阶段失败可继续同一短会话，但不恢复任何旧业务context、不延长期限。
  if (priorTiming && priorTiming.token === a.sessionToken) {
    entryTiming = Object.assign({}, priorTiming, { epoch: snapshot.epoch });
    appData().entryReturnIdentity = priorReturn || null;
  }
  const sentLocalMs = Date.now();
  let sw;
  try {
    sw = await authCall('switchIdentity', { sessionToken: a.sessionToken, identity, clientRequestId: requestId() });
  } catch (error) {
    restoreIdentitySwitch(snapshot);
    let failure = error;
    if (allowRecovery && ['NETWORK_ERROR', 'AUTH_RESULT_UNKNOWN', 'SERVICE_UNAVAILABLE'].includes(error && error.code)) {
      try {
        const recovered = await recoverPendingIdentity(snapshot.epoch, intent, { retrySwitch: true });
        if (recovered && recovered.url) return recovered.url;
      } catch (recoveryError) {
        failure = recoveryError;
      }
    }
    appData().identityResumeError = failure;
    if (DEFINITE_SWITCH_REJECTIONS.has(failure && failure.code)) {
      try { clearIdentityIntent(); } catch (ignored) { /* Keep the marker pending when removal cannot be verified. */ }
    }
    throw failure;
  }
  checkGeneration(snapshot.epoch);
  let resume;
  try {
    resume = validateIdentityResume(sw, identity, intent.accountId);
  } catch (error) {
    appData().identityResumeError = error;
    throw error;
  }
  if (resume.state === 'synchronized') {
    const materialMatches = validResumeMaterial(material) && material.grantId === resume.grantId;
    let clearError = null;
    if (!materialMatches) {
      try { privateRemove(PRIVATE.resume); } catch (error) { clearError = error; }
    }
    const url = applySwitchResult(sw, identity, previousIdentity, snapshot.epoch, sentLocalMs);
    appData().deviceResumeEnabled = materialMatches;
    if (clearError) appData().identityResumeError = clearError;
    else {
      try { clearIdentityIntent(); } catch (error) { appData().identityResumeError = error; }
    }
    return url;
  }
  if (resume.state === 'profilePending') {
    const materialMatches = validResumeMaterial(material) &&
      typeof resume.grantId === 'string' && material.grantId === resume.grantId;
    let clearError = null;
    if (!materialMatches) {
      try { privateRemove(PRIVATE.resume); } catch (error) { clearError = error; }
    }
    const url = applySwitchResult(sw, identity, previousIdentity, snapshot.epoch, sentLocalMs);
    appData().deviceResumeEnabled = materialMatches;
    if (clearError) appData().identityResumeError = clearError;
    else {
      try { clearIdentityIntent(); } catch (error) { appData().identityResumeError = error; }
    }
    return url;
  }
  if (resume.state === 'reissueRequired') {
    let clearError = null;
    try { privateRemove(PRIVATE.resume); } catch (error) { clearError = error; }
    const fallbackUrl = applySwitchResult(sw, identity, previousIdentity, snapshot.epoch, sentLocalMs);
    if (clearError) {
      appData().identityResumeError = clearError;
      return fallbackUrl;
    }
    const outcome = await activateIdentityResume(snapshot.epoch, intent.accountId, identity, fallbackUrl);
    return outcome && outcome.url || fallbackUrl;
  }
  let clearError = null;
  try { privateRemove(PRIVATE.resume); } catch (error) { clearError = error; }
  const url = applySwitchResult(sw, identity, previousIdentity, snapshot.epoch, sentLocalMs);
  appData().identityResumeError = clearError;
  return url;
}
async function activatePersistentLogin(epoch, options) {
  const g = appData(), pending = g.pendingLogin;
  if (!pending) throw authError('UNAUTHORIZED', '没有待启用的登录，请重新登录');
  checkGeneration(epoch);
  try {
    let grant = pending.grantSaved ? privateRead(PRIVATE.resume) : null;
    if (!grant) {
      let issued;
      try { issued = await authCall('enableDeviceResume', { sessionToken: authState().sessionToken, clientRequestId: pending.enableKey }); }
      catch (e) {
        if (e.code !== 'DEVICE_TOKEN_DELIVERY_LOST') throw e;
        pending.enableKey = requestId();
        issued = await authCall('enableDeviceResume', { sessionToken: authState().sessionToken, clientRequestId: pending.enableKey });
      }
      checkGeneration(epoch);
      if (!issued || !issued.grantId || !/^[a-f0-9]{64}$/.test(issued.deviceToken) || !/^[a-f0-9]{64}$/.test(issued.revokeSecret) || issued.deviceToken === issued.revokeSecret) throw authError('CONTRACT_MISSING', '设备续登录材料不完整');
      grant = { grantId: issued.grantId, deviceToken: issued.deviceToken, revokeSecret: issued.revokeSecret };
      try { privateWrite(PRIVATE.resume, grant); pending.grantSaved = true; }
      catch (e) { try { privateRemove(PRIVATE.resume); } catch (ignored) {} throw e; }
    }
    let resumeSentLocalMs = 0;
    const resume = () => {
      resumeSentLocalMs = Date.now();
      return authCall('resumeDevice', { grantId: grant.grantId, deviceToken: grant.deviceToken, clientRequestId: requestId() });
    };
    let source;
    try { source = await resume(); }
    catch (e) { if (e.code !== 'NETWORK_ERROR') throw e; source = await resume(); } // 激活丢响应仅原材料再试一次。
    checkGeneration(epoch);
    if (!source || !source.sessionToken || source.accountId !== authState().accountId || source.nextIdentity !== authState().nextIdentity) throw authError('CONTRACT_MISSING', '激活响应范围不完整');
    contextTimingAnchor = null;
    if (source.r4ProfileRequired === true) {
      const outcome = adoptResumedEntry(source, epoch, resumeSentLocalMs);
      const identity = identityIntentStatus(), current = authState();
      if (identity.intent && current.accountId === identity.intent.accountId && current.nextIdentity === identity.intent.targetIdentity) {
        try { clearIdentityIntent(); } catch (error) { g.identityResumeError = error; }
      }
      g.pendingLogin = null;
      g.deviceResumeEnabled = true;
      g.localLogoutIntent = false;
      privateRemove(PRIVATE.intent);
      return outcome;
    }
    Object.assign(authState(), { sessionToken: source.sessionToken, sessionExpiresAt: source.sessionExpiresAt });
    g.pendingLogin = null; g.deviceResumeEnabled = true; g.localLogoutIntent = false; privateRemove(PRIVATE.intent);
    const outcome = await ensureContext({ retry: true, force: true });
    const identity = identityIntentStatus(), current = authState();
    if (identity.intent && current.accountId === identity.intent.accountId && current.nextIdentity === identity.intent.targetIdentity) {
      try { clearIdentityIntent(); } catch (error) { g.identityResumeError = error; }
    }
    emitStateChange();
    return Object.assign({}, outcome, { deviceResumeEnabled: true });
  } catch (e) {
    checkGeneration(epoch);
    g.pendingLogin = pending; pending.error = e; g.deviceResumeEnabled = false;
    if (e.code === 'RATE_LIMITED' && Number.isSafeInteger(e.retryAfterSeconds)) pending.retryAt = Date.now() + e.retryAfterSeconds * 1000;
    if (options && options.identityResume === true) {
      const failure = safePersistenceError(e);
      emitStateChange();
      return {
        url: options.fallbackUrl || '', deviceResumeEnabled: false, pendingLogin: true, error: e,
        contextReady: contextReady(), routeState: authState().routeState || null,
        persistenceState: 'needsRetry', persistenceError: failure,
      };
    }
    // AUTH-02:4：保持登录启用失败，但当前同账号同身份短会话仍可用时，独立尝试一次 refresh；
    // 只有服务端成功核验（contextReady）才自动进入，失败仍停留在入口。
    let contextOutcome = null;
    if (authState().sessionToken) {
      try { contextOutcome = await ensureContext({ retry: true, force: true }); } catch (ignored) { contextOutcome = null; }
    }
    const failure = safePersistenceError(e);
    emitStateChange();
    if (contextOutcome && contextOutcome.url) {
      return Object.assign({}, contextOutcome, { deviceResumeEnabled: false, pendingLogin: true,
        persistenceState: 'needsRetry', persistenceError: failure, error: e });
    }
    return { url: '', deviceResumeEnabled: false, pendingLogin: true, error: e,
      contextReady: false, routeState: null, persistenceState: 'needsRetry', persistenceError: failure };
  }
}
async function completeLogin(result, generation, sentLocalMs) {
  const epoch = generation === undefined ? invalidate() : generation;
  // A fresh authentication never inherits a previous account's device grant or
  // an unresolved identity-switch marker. Remove both before adopting the new session.
  privateRemove(PRIVATE.resume);
  privateRemove(PRIVATE.identityResume);
  if (appData()) appData().identityResumeError = null;
  if (result && ['2.1-r4', '2.1-r5'].includes(result.contractRevision) && !result.contextToken) {
    adoptEntrySession(result, epoch, sentLocalMs);
    return continueEntry();
  }
  if (!result || !result.sessionToken || !result.accountId || !['user', 'owner'].includes(result.nextIdentity)) throw authError('CONTRACT_MISSING', '登录响应不完整，请重试');
  checkGeneration(epoch);
  const g = appData();
  g.auth = Object.assign({}, result, { accountRef: result.accountId, identities: result.identities || ['user', 'owner'],
    sessionExpiresAt: Number.isSafeInteger(result.sessionExpiresAt) ? result.sessionExpiresAt : result.expiresAt });
  g.localLogoutIntent = false;
  g.pendingLogin = { enableKey: requestId(), grantSaved: false, error: null };
  return activatePersistentLogin(epoch);
}
function pendingLoginStatus() {
  const p = (appData() || {}).pendingLogin, a = authState();
  return { pending: !!p, error: p && p.error || null, canEnterOnce: !!p && !!a.sessionToken };
}
function retryPersistentLogin() {
  const g = appData();
  if (g.pendingLogin && Date.now() < g.pendingLogin.retryAt) {
    const p = persistenceStatus();
    return Promise.resolve({ url: '', deviceResumeEnabled: false, pendingLogin: true, error: g.pendingLogin.error,
      contextReady: contextReady(), routeState: authState().routeState || null,
      persistenceState: p.state, persistenceError: p.error });
  }
  if (g.activationFlight) return g.activationFlight;
  g.activationFlight = activatePersistentLogin(g.authGeneration).finally(() => { g.activationFlight = null; emitStateChange(); });
  emitStateChange();
  return g.activationFlight;
}
async function enterShortSession() {
  const g = appData(), pending = g.pendingLogin, status = pendingLoginStatus();
  if (!status.canEnterOnce) throw authError('UNAUTHORIZED', '本次登录已过期，请重新登录');
  try { privateRemove(PRIVATE.intent); g.pendingLogin = null; g.localLogoutIntent = false; return await ensureContext({ retry: true, force: true }); }
  catch (e) { g.pendingLogin = pending; throw e; }
}
async function authenticate(action, fields, options) {
  const epoch = invalidate();
  appData().auth = {}; appData().viewMode = ''; appData().entryAttempt = true;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
  const sentLocalMs = Date.now();
  const result = await authCall(action, fields || {}); checkGeneration(epoch);
  if (options && options.isActive && !options.isActive()) throw authError('SESSION_CHANGED', '入口已关闭');
  if (action === 'loginOrRegister' && (!result || !['2.1-r4', '2.1-r5'].includes(result.contractRevision) || result.contextToken)) {
    throw authError('CONTRACT_MISSING', '当前认证服务暂不支持新入口，请稍后重试');
  }
  if (result && (result.needsRegistration || result.needsProfile)) return { needsRegistration: true };
  const outcome = await completeLogin(result, epoch, sentLocalMs);
  if (action === 'loginOrRegister' && authState().nextStep === 'registerAccount' && appData() && appData().auth) {
    if (fields && fields.registrationConsent) {
      appData().auth.registrationConsent = {
        termsVersion: fields.registrationConsent.termsVersion,
        privacyVersion: fields.registrationConsent.privacyVersion,
      };
    }
    const phone = entryMobilePhone(fields && fields.phoneE164) ||
      entryMobilePhone(options && options.entryPhoneE164);
    if (phone) appData().auth.entryPhone = phone;
  }
  return outcome;
}

// R4 仅内存短会话；不把 nextStep/前端选择当作业务权限，也不扩大旧丢失 scope 的兼容范围。
let entryTiming = null;
const ENTRY_STEPS = ['registerAccount', 'chooseIdentity', 'customerProfile', 'ownerProfile', 'bindAgent', 'activateOwner', 'ready'];
function entryProfilePending(a) {
  return a && a.entryFoundation === true && ['2.1-r4', '2.1-r5'].includes(a.contractRevision)
    && ['registerAccount', 'chooseIdentity', 'customerProfile', 'ownerProfile'].includes(a.nextStep);
}

async function bootstrapEntryOwner(current, isActive) {
  if (!current || current.nextIdentity !== 'owner' || !current.contextToken) throw authError('ONBOARDING_REQUIRED', '老板身份尚未就绪');
  const ticket = capture(), ownerAccount = current.accountId;
  const data = await require('./cloud').call('activationService', {
    schemaVersion: 2,
    action: 'bootstrapOwner',
    contextToken: current.contextToken,
    clientRequestId: requestId(),
  });
  if (!data || !data.tenantId || data.nextIdentity !== 'owner' || !data.entitlement || data.entitlement.state !== 'active' ||
      !['free', 'premium', 'supreme'].includes(data.planCode) || !Number.isSafeInteger(data.memberLimit) || data.memberLimit < 1 ||
      !(data.publicCode === null || typeof data.publicCode === 'string' && /^[A-Z0-9]{6}$/.test(data.publicCode))) {
    throw authError('CONTRACT_MISSING', '代理初始化响应不完整');
  }
  if (!isActive() || !isCurrent(ticket) || !ownerAccount || authState().accountId !== ownerAccount) {
    throw authError('SESSION_CHANGED', '开通期间账号已变化');
  }
  await switchAccountIdentity('owner');
  const after = authState();
  if (after.accountId !== ownerAccount || after.routeState !== 'ready' || after.role !== 'admin' || !after.contextToken) {
    throw authError('CONTRACT_MISSING', '代理初始化后经营身份未就绪');
  }
  return contextUrl(after);
}
function validateEntryView(v, full) {
  if (!v || !['2.1-r4', '2.1-r5'].includes(v.contractRevision) || !ENTRY_STEPS.includes(v.nextStep)
      || !Number.isSafeInteger(v.onboardingVersion) || v.onboardingVersion < 1) throw authError('CONTRACT_MISSING', '首次资料服务响应不完整');
  if (v.contractRevision === '2.1-r5' && (typeof v.profileReady !== 'boolean' || typeof v.profileDeferred !== 'boolean' || !Array.isArray(v.missingFields) ||
      v.missingFields.some(field => !['displayName', 'shopName', 'tenantDisplayName'].includes(field)))) throw authError('CONTRACT_MISSING', '资料完成状态不完整');
  if (v.contractRevision === '2.1-r4') {
    if (typeof v.profileReady !== 'boolean') v.profileReady = !!(v.identities && v.selectedIdentity && v.identities[v.selectedIdentity] && v.identities[v.selectedIdentity].profileComplete);
    if (typeof v.profileDeferred !== 'boolean') v.profileDeferred = false;
    if (!Array.isArray(v.missingFields)) v.missingFields = [];
  }
  const chosen = v.selectedIdentity;
  if (v.nextStep === 'registerAccount') {
    if (chosen !== null || v.nextIdentity !== null || v.routeState !== null || v.identityProfile !== null) {
      throw authError('CONTRACT_MISSING', '待注册账号范围不正确');
    }
  } else if (v.nextStep === 'chooseIdentity') {
    if (chosen !== null || v.nextIdentity !== null || v.routeState !== null) throw authError('CONTRACT_MISSING', '基础账号范围不正确');
  } else if (!['user', 'owner'].includes(chosen) || v.nextIdentity !== chosen
      || chosen === 'user' && ['ownerProfile', 'activateOwner'].includes(v.nextStep)
      || chosen === 'owner' && ['customerProfile', 'bindAgent'].includes(v.nextStep)) throw authError('CONTRACT_MISSING', '首次资料身份不一致');
  if (full && (!Number.isSafeInteger(v.personalProfileVersion) || v.personalProfileVersion < 1
      || !v.personalProfile || typeof v.personalProfile.displayName !== 'string' || typeof v.personalProfile.contactPhone !== 'string'
      || !v.identities || !v.identities.user || !v.identities.owner)) throw authError('CONTRACT_MISSING', '首次资料版本不完整');
}
function adoptEntrySession(result, epoch, sentLocalMs) {
  checkGeneration(epoch); validateEntryView(result, false);
  const lifetime = result.sessionExpiresAt - result.serverNowMs;
  if (!result.sessionToken || !result.accountId || result.contextToken || result.contextExpiresAt !== null
      || result.tenant !== null || result.persistentEnabled !== false
      || !Number.isSafeInteger(result.serverNowMs) || result.serverNowMs <= 0 || !Number.isSafeInteger(result.sessionExpiresAt) || result.sessionExpiresAt <= 0
      || result.expiresAt !== result.sessionExpiresAt || lifetime <= 0 || lifetime > 7200000) throw authError('CONTRACT_MISSING', '基础短会话响应不完整');
  const now = Date.now(), start = sentLocalMs === undefined ? now : sentLocalMs;
  if (!localClockValid(start) || now < start || now >= start + lifetime) throw timingError(false);
  const g = appData();
  g.auth = Object.assign({}, result, { accountRef: result.accountId, entryFoundation: true });
  g.pendingLogin = null; g.deviceResumeEnabled = false; g.localLogoutIntent = false; g.contextCoordinator = null;
  delete g.contextAppliedGeneration;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
  entryTiming = { app: appInstance(), data: g, epoch, token: result.sessionToken, deadline: start + lifetime, observed: now };
}
function assertEntryTiming() {
  const a = authState(), t = entryTiming, now = Date.now(), g = appData();
  if (!t || t.app !== appInstance() || t.data !== g || t.epoch !== g.authGeneration || t.token !== a.sessionToken
      || !localClockValid(now) || now < t.observed || now >= t.deadline) throw authError('UNAUTHORIZED', '本次基础登录已过期，请重新验证');
  t.observed = now;
}
function entryOutcome() {
  const a = authState();
  const url = a.nextStep === 'registerAccount' ? '/pages/account/register/register'
    : a.nextStep === 'chooseIdentity' ? '/pages/account/identity/identity' : '/pages/account/onboarding/onboarding';
  return { url,
    onboardingRequired: true, contextReady: false, deviceResumeEnabled: false, nextStep: a.nextStep };
}
async function continueEntry(isActive = () => true) {
  const a = authState(), g = appData();
  if (!a.entryFoundation) return ensureContext({ retry: true });
  const wasOwnerEntry = a.selectedIdentity === 'owner';
  assertEntryTiming();
  if (entryProfilePending(a)) return entryOutcome();
  g.pendingLogin = g.pendingLogin || { enableKey: requestId(), grantSaved: false, error: null };
  // 资料完成也必须由原 CLOCK 刷新核实，nextStep=ready 不会直接落地。
  const epoch = g.authGeneration;
  const outcome = await activatePersistentLogin(epoch);
  checkGeneration(epoch);
  if (!isActive()) throw authError('SESSION_CHANGED', '已离开身份选择页');
  const current = authState();
  if (wasOwnerEntry && outcome.contextReady && current.nextIdentity === 'owner' && current.routeState === 'needsActivation' && current.contextToken) {
    const url = await bootstrapEntryOwner(current, isActive);
    return Object.assign({}, outcome, { url, ownerSetup: true, landingTicket: capture() });
  }
  if (current.profileDeferred && current.contextToken && ['needsBinding', 'needsActivation'].includes(current.routeState)) {
    return Object.assign({}, outcome, { url: browseUnbound(), restrictedBrowse: true });
  }
  return outcome;
}
async function entryRequest(action, fields) {
  const a = authState(), epoch = appData().authGeneration, token = a.sessionToken;
  if (!a.entryFoundation) throw authError('UNAUTHORIZED', '请重新验证后完善首次资料');
  assertEntryTiming();
  const result = await authCall(action, Object.assign({ sessionToken: token }, fields || {}));
  checkGeneration(epoch);
  if (authState().sessionToken !== token) throw authError('SESSION_CHANGED', '账号操作已变化');
  validateEntryView(result, true);
  if (result.onboardingVersion < a.onboardingVersion) throw authError('SESSION_CHANGED', '旧资料响应已失效');
  for (const key of ['contractRevision', 'selectedIdentity', 'nextIdentity', 'nextStep', 'routeState', 'personalProfile',
    'personalProfileVersion', 'onboardingVersion', 'identities', 'identityProfile', 'profileReady', 'profileDeferred', 'missingFields']) a[key] = result[key];
  appData().contextCoordinator = null;
  return result;
}
function registrationNextIdentity(nextStep) {
  if (nextStep === 'bindAgent') return 'user';
  if (nextStep === 'activateOwner') return 'owner';
  return null;
}
function registrationOutcome() {
  const a = authState(), url = a.nextStep === 'bindAgent'
    ? '/pages/account/bind/bind'
    : a.nextStep === 'activateOwner' ? '/pages/account/activation/activation' : '';
  if (!url) throw authError('CONTRACT_MISSING', '注册后的下一步不完整');
  return {
    url,
    onboardingRequired: true,
    contextReady: false,
    deviceResumeEnabled: false,
    nextStep: a.nextStep,
  };
}
async function enableRegisteredPersistence() {
  const a = authState(), g = appData();
  if (!g || !a.entryFoundation || !a.sessionToken || !a.accountId) {
    return { enabled: false, error: authError('UNAUTHORIZED', '注册会话不可用于保持登录') };
  }
  const pending = { enableKey: requestId(), grantSaved: false, error: null };
  g.pendingLogin = pending;
  try {
    const issued = await authCall('enableDeviceResume', {
      sessionToken: a.sessionToken,
      clientRequestId: pending.enableKey,
    });
    if (!issued || !issued.grantId || !/^[a-f0-9]{64}$/.test(issued.deviceToken) ||
        !/^[a-f0-9]{64}$/.test(issued.revokeSecret) || issued.deviceToken === issued.revokeSecret) {
      throw authError('CONTRACT_MISSING', '保持登录响应不完整');
    }
    const material = {
      grantId: issued.grantId,
      deviceToken: issued.deviceToken,
      revokeSecret: issued.revokeSecret,
    };
    privateWrite(PRIVATE.resume, material);
    if (JSON.stringify(privateRead(PRIVATE.resume)) !== JSON.stringify(material)) {
      throw authError('LOCAL_STORAGE_ERROR', '保持登录材料保存失败');
    }
    pending.grantSaved = true;
    g.pendingLogin = null;
    g.deviceResumeEnabled = true;
    g.localLogoutIntent = false;
    a.persistentEnabled = true;
    emitStateChange();
    return { enabled: true, error: null };
  } catch (error) {
    try { privateRemove(PRIVATE.resume); } catch (ignored) { /* Fail closed for persistence. */ }
    pending.error = error;
    if (error && error.code === 'RATE_LIMITED' && Number.isSafeInteger(error.retryAfterSeconds)) {
      pending.retryAt = Date.now() + error.retryAfterSeconds * 1000;
    }
    g.pendingLogin = pending;
    g.deviceResumeEnabled = false;
    a.persistentEnabled = false;
    emitStateChange();
    return { enabled: false, error };
  }
}
async function registeredOutcome(persistence) {
  const outcome = registrationOutcome();
  if (outcome.nextStep !== 'bindAgent' || !persistence || !persistence.enabled) return outcome;
  try {
    const restored = await ensureContext({ force: true, retry: true });
    const a = authState();
    if (restored && restored.contextReady && a.routeState === 'needsBinding' && a.contextToken) {
      outcome.url = browseUnbound();
      outcome.restrictedBrowse = true;
    }
  } catch (error) {
    // Registration is complete; binding remains available as the safe fallback.
    outcome.browseError = error;
  }
  return outcome;
}
async function adoptRegisteredAccount(result, sentLocalMs) {
  if (!result || result.contractRevision !== 'ae-20261029-v1' || result.completed !== true ||
      !result.sessionToken || !result.accountId || result.contextToken ||
      result.contextExpiresAt !== null || result.tenant !== null ||
      !['bindAgent', 'activateOwner'].includes(result.nextStep) ||
      result.selectedIdentity !== registrationNextIdentity(result.nextStep) ||
      result.routeState !== (result.selectedIdentity === 'user' ? 'needsBinding' : 'needsActivation') ||
      !Number.isSafeInteger(result.onboardingVersion) || result.onboardingVersion < 1 ||
      !Number.isSafeInteger(result.personalProfileVersion) || result.personalProfileVersion < 1 ||
      !Number.isSafeInteger(result.sessionExpiresAt) || result.sessionExpiresAt <= 0 ||
      result.expiresAt !== result.sessionExpiresAt) {
    throw authError('CONTRACT_MISSING', '注册会话响应不完整');
  }
  const epoch = invalidate(), g = appData();
  privateRemove(PRIVATE.resume);
  privateRemove(PRIVATE.identityResume);
  if (!g) throw authError('SESSION_CHANGED', '会话状态不可用');
  g.auth = Object.assign({}, result, {
    accountId: result.accountId,
    accountRef: result.accountId,
    nextIdentity: result.selectedIdentity,
    identity: 'account',
    role: null,
    entryFoundation: true,
  });
  g.pendingLogin = null; g.deviceResumeEnabled = false; g.localLogoutIntent = false; g.contextCoordinator = null;
  delete g.contextAppliedGeneration;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
  const now = Date.now(), start = sentLocalMs === undefined ? now : sentLocalMs;
  // registerUsername does not return serverNowMs. Keep the server's absolute
  // expiry and cap it by the local send time so clock skew can only shorten,
  // never extend, this short session.
  const deadline = Math.min(result.sessionExpiresAt, start + 7200000);
  if (!localClockValid(start) || now < start || !Number.isSafeInteger(deadline) || deadline <= now) throw timingError(false);
  entryTiming = { app: appInstance(), data: g, epoch, token: result.sessionToken, deadline, observed: now };
  emitStateChange();
  const persistence = await enableRegisteredPersistence();
  const outcome = await registeredOutcome(persistence);
  outcome.deviceResumeEnabled = persistence.enabled;
  if (!persistence.enabled) outcome.persistenceError = persistence.error;
  return outcome;
}
async function applyCompletedRegistration(result, generation) {
  const a = authState(), g = appData();
  const epoch = generation === undefined ? Number(g && g.authGeneration) || 0 : generation;
  checkGeneration(epoch);
  const nextIdentity = registrationNextIdentity(result && result.nextStep);
  if (!result || result.contractRevision !== 'ae-20261029-v1' || result.completed !== true ||
      result.requiresContextRefresh !== true || !nextIdentity ||
      result.nextStep !== (nextIdentity === 'user' ? 'bindAgent' : 'activateOwner') ||
      !Number.isSafeInteger(result.onboardingVersion) || result.onboardingVersion < 1 ||
      !Number.isSafeInteger(result.personalProfileVersion) || result.personalProfileVersion < 1) {
    throw authError('CONTRACT_MISSING', '注册完成响应不完整');
  }
  Object.assign(a, {
    contractRevision: result.contractRevision,
    selectedIdentity: nextIdentity,
    nextIdentity,
    nextStep: result.nextStep,
    routeState: nextIdentity === 'user' ? 'needsBinding' : 'needsActivation',
    onboardingVersion: result.onboardingVersion,
    personalProfileVersion: result.personalProfileVersion,
    registrationCompleted: true,
  });
  delete a.entryPhone;
  g.contextCoordinator = null;
  emitStateChange();
  const persistence = await enableRegisteredPersistence();
  const outcome = await registeredOutcome(persistence);
  outcome.deviceResumeEnabled = persistence.enabled;
  if (!persistence.enabled) outcome.persistenceError = persistence.error;
  return outcome;
}
function getEntryOnboarding() { return entryRequest('getOnboarding'); }
function selectEntryIdentity(identity, expectedVersion, clientRequestId, profileMode) {
  if (!['user', 'owner'].includes(identity) || authState().selectedIdentity !== null) return Promise.reject(authError('INVALID_PARAM', '请核对首次身份'));
  if (profileMode !== undefined && !['fill', 'defer'].includes(profileMode)) return Promise.reject(authError('INVALID_PARAM', '请核对资料填写方式'));
  return entryRequest('selectEntryIdentity', { identity, profileMode: profileMode || 'fill', expectedOnboardingVersion: expectedVersion, clientRequestId });
}
function saveEntryProfile(fields) { return entryRequest('completeIdentityProfile', fields); }
function entryPhone() {
  const a = authState();
  if (!a.entryFoundation) return '';
  return entryMobilePhone(a.entryPhone);
}
function entryDraft(value) {
  const g = appData(), a = authState(), key = 'r4:' + a.accountId + ':' + a.selectedIdentity;
  if (!g || !a.entryFoundation || !a.accountId || !a.selectedIdentity) return null;
  g.sessionDrafts = g.sessionDrafts || {};
  if (value !== undefined) g.sessionDrafts[key] = clone(value);
  return clone(g.sessionDrafts[key] || null);
}
function entryReturnIdentity() { return (appData() || {}).entryReturnIdentity || null; }
// R4-A02：基础/已绑定范围都只读本人已保存草稿，不改当前经营scope。
async function readIdentityDrafts() {
  const a = authState(), epoch = (appData() || {}).authGeneration, token = a.sessionToken;
  if (!token) throw authError('UNAUTHORIZED', '请重新认证');
  if (a.entryFoundation) assertEntryTiming();
  const result = await authCall('getOnboarding', { sessionToken: token });
  checkGeneration(epoch);
  if (authState().sessionToken !== token) throw authError('SESSION_CHANGED', '账号已变化');
  validateEntryView(result, true);
  return result;
}
function assertSecuritySession(token) {
  const a = authState();
  if (typeof token !== 'string' || !token || token !== a.sessionToken) throw authError('UNAUTHORIZED', '请重新认证');
  if (a.entryFoundation) {
    assertEntryTiming();
    if (!['user', 'owner'].includes(a.selectedIdentity)) throw authError('ONBOARDING_REQUIRED', '请先选择使用身份');
  }
}
// 服务端已撤销成功后仅清本地，不重发已失效的认证写，也不清既存outbox。
function forgetRevokedAuthentication() {
  const g = appData();
  invalidate(); g.auth = {}; g.viewMode = ''; g.localLogoutIntent = true; g.restoreAttempted = true;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
  let error;
  try { privateWrite(PRIVATE.intent, { exited: true, generation: g.authGeneration }); } catch (e) { error = e; }
  try { privateRemove(PRIVATE.resume); } catch (e) { error = e; }
  try { privateRemove(PRIVATE.identityResume); } catch (e) { error = e; }
  if (error) throw error;
}
async function refreshAgentDisplay() {
  const g = appData(), ticket = capture(), a = authState();
  // 名称缓存失效不清来源列表的筛选/滚动/草稿。
  const cacheKeys = Object.keys(g.jadeCacheKeys || {});
  try { (wx.getStorageInfoSync().keys || []).forEach(k => { if (k.indexOf('cache:') === 0) cacheKeys.push(k); }); } catch (e) { /* 只清已知登记，不伪造刷新成功 */ }
  removeStored(cacheKeys);
  g.jadeCacheKeys = {}; g.cacheDirty = {}; g.agentCodeInfo = null;
  if (g.attribution) { g.attribution.tenantName = ''; g.attribution.tenantDisplayName = ''; }
  delete a.tenantDisplayName;
  await ensureContext({ force: true, retry: true });
  if (!isCurrent(ticket)) throw authError('SESSION_CHANGED', '账号已变化');
}
function cancelAuthentication(ticket) {
  if (!ticket || ticket.generation !== capture().generation) return;
  invalidate(); const g = appData(); g.auth = {}; g.entryAttempt = true;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
}
function beginRuntime(app) {
  // A01-R1：onLaunch 以 `this`（App 实例）注入兜底引用；getApp() 可用时行为不变。
  if (app && app.globalData) runtimeApp = app;
  contextTimingHidden = false;
  const g = appData();
  invalidate();
  if (!g) return; // 实例与兜底都不可得：启动继续，运行态留给可用时初始化
  g.entryAttempt = false; g.entryReturnIdentity = null; entryTiming = null;
  g.viewMode = ''; g.bindingPrompted = false; g.restoreFlight = null; g.restoreAttempted = false;
}
function restoreLogin(retry) { return ensureContext({ retry: retry === true }); }
function browseUnbound(preserveGeneration) {
  const a = authState();
  if (!['needsBinding', 'needsActivation'].includes(a.routeState) || !a.contextToken) throw authError('BINDING_REQUIRED', '请先登录未绑定账号');
  if (!preserveGeneration) invalidate();
  appData().viewMode = 'browse-unbound'; appData().bindingPrompted = false;
  updateSession({ openid: a.accountRef || '', role: '', profile: null, attribution: null });
  return '/pages/user/request/request';
}
function requireBinding() {
  if (!isBrowsing()) return false;
  const g = appData();
  if (!g.bindingPrompted) {
    g.bindingPrompted = true;
    Promise.resolve(wx.showModal({ title: '请先绑定代理', content: '绑定后才能申报、查看业务记录和代金券。', confirmText: '去绑定', cancelText: '继续浏览' }))
      .then(r => { if (r.confirm && isBrowsing()) wx.navigateTo({ url: '/pages/account/bind/bind' }); });
  } else wx.showToast({ title: '请先绑定代理后使用此功能', icon: 'none' });
  return true;
}
async function flushLogoutOutbox() {
  const g = appData();
  if (!g) return { pending: true }; // A01-R1：实例不可得时不声称已冲掉退出队列；下次 onShow 再试
  if (g.revokeFlight) return g.revokeFlight;
  g.revokeFlight = (async () => {
    let pending = privateRead(PRIVATE.outbox) || [];
    if (!Array.isArray(pending)) throw authError('LOCAL_STORAGE_ERROR', '退出队列读取失败');
    let remoteFailed = false;
    for (const item of pending) {
      try {
        await authCall('logout', { grantId: item.grantId, revokeSecret: item.revokeSecret, clientRequestId: requestId() }, { revocationOnly: true });
      } catch (e) { remoteFailed = true; continue; }
      const latest = privateRead(PRIVATE.outbox) || [];
      privateWrite(PRIVATE.outbox, latest.filter(x => x.grantId !== item.grantId || x.revokeSecret !== item.revokeSecret));
    }
    return { pending: remoteFailed || (privateRead(PRIVATE.outbox) || []).length > 0 };
  })().finally(() => { g.revokeFlight = null; });
  return g.revokeFlight;
}
async function logoutAccount() {
  const g = appData(), old = Object.assign({}, authState());
  invalidate(); g.restoreAttempted = true; g.viewMode = ''; g.auth = {};
  g.localLogoutIntent = true;
  updateSession({ openid: '', role: '', profile: null, attribution: null });
  let localError = null, material;
  try { material = privateRead(PRIVATE.resume); } catch (e) { localError = e; }
  try { privateWrite(PRIVATE.intent, { exited: true, generation: g.authGeneration }); } catch (e) { localError = e; }
  try {
    if (material && material.grantId && material.revokeSecret) {
      const queue = privateRead(PRIVATE.outbox) || [];
      privateWrite(PRIVATE.outbox, queue.filter(x => x.grantId !== material.grantId).concat([{ grantId: material.grantId, revokeSecret: material.revokeSecret }]));
    }
  } catch (e) { localError = e; }
  try { privateRemove(PRIVATE.resume); } catch (e) {
    localError = e; try { privateRemove(PRIVATE.resume); } catch (ignored) { /* Fail closed this runtime. */ }
  }
  try { privateRemove(PRIVATE.identityResume); } catch (e) { localError = e; }
  if (localError) throw localError;
  if (material || (privateRead(PRIVATE.outbox) || []).length) return flushLogoutOutbox();
  try {
    if (old.sessionToken) await authCall('logout', { sessionToken: old.sessionToken, clientRequestId: requestId() }, { revocationOnly: true });
    return { pending: false };
  } catch (e) { return { pending: true }; }
}

module.exports = {
  currentIdentity: currentIdentity,
  capture: capture,
  isCurrent: isCurrent,
  subscribe: subscribe,
  updateSession: updateSession,
  keyOf: keyOf,
  read: read,
  write: write,
  patch: patch,
  clear: clear,
  pick: pick,
  restorePageScroll: restorePageScroll,
  watchPage: watchPage,
  userReady: userReady,
  agentName: agentName,
  looksLikeAgentCode: looksLikeAgentCode,
  usableAgentName: usableAgentName,
  setAgentDisplayName: setAgentDisplayName,
  themePreferenceOf: themePreferenceOf,
  themeOf: themeOf,
  subscribeTheme: subscribeTheme,
  setTheme: setTheme,
  alive: alive,
  confirmLeave: confirmLeave,
  requestId, authState, authenticate, completeLogin, applyContext, switchAccountIdentity,
  beginRuntime, restoreLogin, browseUnbound, isBrowsing, requireBinding, logoutAccount, flushLogoutOutbox,
  ensureContext, contextStatus, scopeSignature, pendingLoginStatus, retryPersistentLogin, enterShortSession,
  contextTimingOnHide, contextTimingOnShow,
  subscribeState, contextReady, persistenceStatus, resumeNotice,
  getEntryOnboarding, selectEntryIdentity, saveEntryProfile, continueEntry, cancelAuthentication,
  entryPhone, entryDraft, entryReturnIdentity,
  adoptRegisteredAccount, applyCompletedRegistration,
  readIdentityDrafts, assertSecuritySession, forgetRevokedAuthentication, refreshAgentDisplay,
};
