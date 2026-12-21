/**
 * 云函数调用封装。
 *
 * 兼容旧 ok 信封和墨玉计划接口的 code 信封，成功仍只返回 data。
 * 封装之后，页面里只需要 try/catch 一次，不用每个页面都写 if (res.result)。
 *
 * 判定口径（X00-F2 冻结）：旧 ok 布尔**优先**（存在布尔 ok 时以它为准），
 * 新信封以 code===0 为成功；错误字符串码不得当成功。失败错误对象带
 * code（字符串码）/requestId/retryable，页面不再解析原始 result。
 */

const CONFIG = require('./config');
const session = require('./session-state');

/**
 * 调用云函数。
 * @param {string} name    云函数名，如 'login'
 * @param {object} data    入参
 * @param {object} options { loading: 是否显示加载中, loadingText: 文案 }
 * @returns {Promise<any>} 成功时 resolve 云函数的 data 字段
 */
async function send(name, data = {}, options = {}) {
  const { loading = false, loadingText = '处理中' } = options;
  const identity = session.capture();
  const revocationOnly = options.revocationOnly === true && name === 'authAccount' && data.action === 'logout';

  if (loading) {
    wx.showLoading({ title: loadingText, mask: true });
  }

  try {
    const res = await wx.cloud.callFunction({ name, data });
    // 身份切换后的旧响应不得交给页面或写入新身份缓存。
    if (!revocationOnly && !session.isCurrent(identity)) {
      const stale = new Error('账号或归属已变化，请重新加载');
      stale.code = 'SESSION_CHANGED';
      stale.requestId = '';
      stale.retryable = false;
      throw stale;
    }
    const result = res && res.result;
    const valid = result && typeof result === 'object' && !Array.isArray(result);
    const legacy = valid && typeof result.ok === 'boolean';
    const success = valid && (legacy ? result.ok === true : result.code === 0);

    if (!success) {
      const err = new Error((valid && result.message) || '操作失败，请稍后重试');
      err.code = (valid && typeof result.code === 'string' && result.code !== '0' && result.code)
        || CONFIG.CODE.INTERNAL;
      // 统一错误结构：requestId/retryable 原样透传（缺失时给安全默认），页面只认这三个字段。
      err.requestId = valid && typeof result.requestId === 'string' ? result.requestId : '';
      err.retryable = !!(valid && result.retryable === true);
      if (valid && typeof result.diagnostic === 'string' && /^[A-Z0-9_]{8,80}$/.test(result.diagnostic)) {
        err.diagnostic = result.diagnostic;
      }
      if (valid && Number.isSafeInteger(result.retryAfterSeconds)) {
        err.retryAfterSeconds = result.retryAfterSeconds;
        if (err.code === 'RATE_LIMITED') err.message += '，请在 ' + result.retryAfterSeconds + ' 秒后重试';
      }
      throw err;
    }

    return result.data;
  } catch (err) {
    // 网络层错误（没有 code）单独归类，方便排查
    if (!err.code) {
      err.code = 'NETWORK_ERROR';
      err.message = err.message || '网络异常，请检查网络后重试';
    }
    throw err;
  } finally {
    if (loading) {
      wx.hideLoading();
    }
  }
}

// R2：认证专用底层不经过经营预检/浏览allowlist，且不能借此调用任意业务函数。
function callAuth(action, fields = {}, options = {}) {
  const allow = { refreshContext: ['sessionToken', 'clientRequestId'], resumeDevice: ['grantId', 'deviceToken', 'clientRequestId'],
    logout: ['sessionToken', 'grantId', 'revokeSecret', 'clientRequestId'] };
  if (!allow[action] || Object.keys(fields).some(k => k !== 'schemaVersion' && !allow[action].includes(k)) ||
      fields.schemaVersion !== undefined && fields.schemaVersion !== 2) {
    const e = new Error('认证请求字段不正确'); e.code = 'INVALID_PARAM'; return Promise.reject(e);
  }
  return send('authAccount', Object.assign({ schemaVersion: 2, action }, fields), options);
}
const RETRY_READS = new Set(['authAccount.getContext', 'userList.employeesV2', 'userList.employeeDetailV2', 'userList.list',
  'oilRequest.list', 'oilRequest.stats', 'oilRequest.detailV2', 'ledgerBook.list', 'agentCode.pendingChanges',
  'statistics.moneyOverview', 'statistics.customerOverview', 'statistics.customerRanking', 'statistics.customerDetail']);
// Actions whose server contract requires a V2 context even if an older page
// snapshot forgot to attach schemaVersion/contextToken. Keep this list narrow:
// it lets the shared transport repair an incomplete V2 envelope without making
// legacy actions look like V2 calls.
const V2_CONTEXT_ACTIONS = Object.freeze({
  coupon: ['listMine', 'detail', 'issue', 'issueStatus'],
  oilRequest: ['createV2', 'detailV2', 'updateStatus'],
  oilRecord: ['completeV2', 'voidCompletedV2'],
  agentCode: ['bindV2', 'referralCode', 'pendingChanges'],
});
function requiresV2Context(name, data) {
  const action = data && typeof data.action === 'string' ? data.action : '';
  return !!(V2_CONTEXT_ACTIONS[name] && V2_CONTEXT_ACTIONS[name].indexOf(action) !== -1);
}
const AUTH_DIRECT = new Set(['sendCode', 'register', 'wechatRegister', 'passwordLogin', 'wechatLogin', 'recoverPassword',
  'enableDeviceResume', 'switchIdentity', 'logout', 'resumeDevice', 'refreshContext',
  'loginOrRegister', 'getOnboarding', 'selectEntryIdentity', 'completeIdentityProfile',
  'getRegistrationOptions', 'registerUsername', 'completeRegistration',
  'getAccountSecurityState', 'verifyAccountControl', 'setAccountPassword',
  'changeAccountPassword', 'replaceLoginPhone']);
function ownSecurityRequest(name, data) {
  if (name !== 'authAccount') return false;
  const securityFields = {
    getSecurityState: ['sessionToken'],
    bindPhoneCredential: ['sessionToken', 'phoneE164', 'challengeId', 'code', 'clientRequestId'],
    getAccountSecurityState: ['sessionToken'],
    verifyAccountControl: ['sessionToken', 'purpose', 'method', 'currentPassword', 'challengeId', 'code', 'newPhoneE164', 'clientRequestId'],
    setAccountPassword: ['sessionToken', 'newPassword', 'proofId', 'proofToken', 'clientRequestId', 'username'],
    changeAccountPassword: ['sessionToken', 'currentPassword', 'newPassword', 'clientRequestId'],
    replaceLoginPhone: ['sessionToken', 'newPhoneE164', 'proofId', 'proofToken', 'challengeId', 'code', 'clientRequestId'],
    changeLoginPhone: ['sessionToken', 'phoneToken', 'clientRequestId'],
  };
  const codeFields = data.action === 'sendCode' && data.purpose === 'bindPhone'
    ? ['sessionToken', 'phoneE164', 'purpose', 'clientRequestId']
    : data.action === 'sendCode' && data.purpose === 'securityReauth'
    ? ['sessionToken', 'purpose', 'clientRequestId']
    : data.action === 'sendCode' && data.purpose === 'changePhone'
      ? ['sessionToken', 'purpose', 'newPhoneE164', 'proofId', 'proofToken', 'clientRequestId']
      : null;
  const fields = securityFields[data.action] || codeFields;
  if (!fields) return false;
  if (data.schemaVersion !== 2 || Object.keys(data).some(k => !['action', 'schemaVersion'].concat(fields).includes(k))) {
    const e = new Error('本人安全请求字段不正确'); e.code = 'INVALID_PARAM'; throw e;
  }
  session.assertSecuritySession(data.sessionToken);
  return true;
}
function retryRead(name, original) {
  if (typeof original.action !== 'string') return false; // 不推断服务端默认action。
  if (name === 'authAccount' && original.action === 'getProfile') return !Object.prototype.hasOwnProperty.call(original, 'sessionToken') &&
    typeof original.contextToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(original.contextToken);
  return RETRY_READS.has(name + '.' + original.action);
}
async function call(name, data = {}, options = {}) {
  if (name === 'authAccount' && (data.action === 'recoverPassword' || data.action === 'sendCode' && data.purpose === 'recover')) {
    const keys = data.action === 'recoverPassword' ? ['phoneE164', 'challengeId', 'code', 'newPassword', 'clientRequestId'] : ['phoneE164', 'purpose', 'clientRequestId'];
    if (data.schemaVersion !== 2 || Object.keys(data).some(k => !['action', 'schemaVersion'].concat(keys).includes(k))) {
      const e = new Error('找回请求字段不正确'); e.code = 'INVALID_PARAM'; throw e;
    }
  }
  if (name === 'authAccount' && ['refreshContext', 'resumeDevice', 'logout'].includes(data.action)) {
    const fields = Object.assign({}, data); delete fields.action; return callAuth(data.action, fields, options);
  }
  const ownSecurity = ownSecurityRequest(name, data);
  if (session.isBrowsing()) {
    const allowed = name === 'authAccount' && ['getProfile', 'updatePersonalProfile', 'switchIdentity', 'logout',
      'getOnboarding', 'selectEntryIdentity', 'completeIdentityProfile'].includes(data.action)
      || name === 'tenantSettings' && data.action === 'publicInfo'
      || name === 'agentCode' && ['resolve', 'bindV2'].includes(data.action)
      || ownSecurity || name === 'authAccount' && (data.action === 'recoverPassword' || data.action === 'sendCode' && data.purpose === 'recover');
    if (!allowed) { const e = new Error('绑定代理后才能使用业务功能'); e.code = 'BINDING_REQUIRED'; throw e; }
  }
  const direct = name === 'authAccount' && AUTH_DIRECT.has(data.action) || name === 'tenantSettings' && data.action === 'publicInfo'
    || name === 'agentCode' && data.action === 'resolve'
    || name === 'paymentService' && ['createOwnerTestOrder', 'queryTestOrder', 'listMembershipCards', 'createMembershipOrder', 'queryMembershipOrder', 'subscribeRenewalReminder'].includes(data.action);
  if (ownSecurity) {
    const token = data.sessionToken, result = await send(name, data, options);
    if (session.authState().sessionToken !== token) { const e = new Error('本人短会话已变化，请重新核对'); e.code = 'SESSION_CHANGED'; throw e; }
    return result;
  }
  if (direct) return send(name, data, options);
  const identity = session.capture(), scope = session.scopeSignature(), original = Object.assign({}, data);
  const contextRequired = requiresV2Context(name, original);
  if (contextRequired) original.schemaVersion = 2;
  const hasShortSession = function () {
    const token = session.authState().sessionToken;
    return typeof token === 'string' && token.length > 0;
  };
  const current = () => { if (!session.isCurrent(identity) || scope !== session.scopeSignature()) {
    const e = new Error('账号或归属已变化，请重新加载'); e.code = 'SESSION_CHANGED'; throw e;
  } };
  let context = await session.ensureContext(); current();
  if (contextRequired && hasShortSession() && (!context || context.contextReady === false || !session.authState().contextToken)) {
    context = await session.ensureContext({ force: true, retry: true }); current();
  }
  if (session.authState().entryFoundation && !session.contextReady()) {
    const e = new Error('请先完成首次身份资料'); e.code = 'ONBOARDING_REQUIRED'; throw e;
  }
  if (contextRequired && hasShortSession() && !session.contextReady()) {
    const e = new Error('登录状态已失效，请重新进入');
    e.code = 'UNAUTHORIZED';
    e.retryable = false;
    throw e;
  }
  const payload = () => {
    const next = Object.assign({}, original);
    if (contextRequired || Object.prototype.hasOwnProperty.call(original, 'contextToken')) {
      const latest = session.authState().contextToken;
      if (typeof latest !== 'string' || latest === '') {
        if (!hasShortSession()) return next;
        const e = new Error('登录状态已失效，请重新进入');
        e.code = 'UNAUTHORIZED';
        e.retryable = false;
        throw e;
      }
      // The page may have captured an empty/stale token before a legal refresh.
      // A V2 business request must carry the current session credential.
      next.contextToken = latest;
    }
    return next;
  };
  try { return await send(name, payload(), options); }
  catch (e) {
    if (!retryRead(name, original) || !['CONTEXT_EXPIRED', 'UNAUTHORIZED'].includes(e.code)) throw e;
    current(); await session.ensureContext({ force: true }); current();
    return send(name, payload(), options); // 唯一重发点；再次失败直接交页面，统计/写/未知均不可达。
  }
}

/** 统一的错误提示：页面 catch 到错误后调用，避免每处都写 showToast */
function toastError(err) {
  const message = (err && err.message) || '操作失败';
  wx.showToast({ title: message, icon: 'none', duration: 2500 });
}

module.exports = { call, callAuth, toastError };
