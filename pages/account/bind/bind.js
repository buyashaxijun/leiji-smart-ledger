/**
 * P-bind · 绑定代理（JADE-V2-A02）。
 *
 * 公开代理码 → 解析（只读）→ 明确确认才绑定；解析不等于绑定。
 * 复用既有 agentCode 云函数 resolve/bind（本包不碰 cloudfunctions）；绑定后重试
 * switchIdentity('user') 取新归属上下文——若服务端归属资料尚未生效，如实提示而不是伪进入。
 * 已有归属的变更走既有申请流程（本页只提示，不新建流程）。
 */
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const invite = require('../../../utils/invite');
const { landingUrl } = require('../../../utils/nav');
const nav = require('../../../utils/nav');

function authBox() {
  const g = getApp().globalData;
  if (!g.auth) {
    g.auth = { sessionToken: '', contextToken: '', contextVersion: 0, accountId: '', accountRef: '', identity: '', identities: [], expiresAt: 0 };
  }
  return g.auth;
}

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('req' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function routeAfterSwitch(sw) {
  const auth = authBox();
  if (!sw) return '';
  if (sw.needsBinding) return '';
  if (sw.needsActivation) {
    if (sw.contextToken) auth.contextToken = sw.contextToken;
    return '/pages/account/activation/activation';
  }
  auth.contextToken = sw.contextToken || '';
  auth.contextVersion = Number(sw.contextVersion) || 0;
  auth.identity = sw.role === 'admin' ? 'owner' : 'user';
  session.updateSession({
    openid: auth.accountRef || '',
    role: sw.role || '',
    profile: { tenant_id: (sw.tenant && sw.tenant.tenantId) || '', is_active: true, deleted: false },
    attribution: sw.tenant ? { tenantId: sw.tenant.tenantId, tenantName: '' } : null,
  });
  return landingUrl(sw.role || '');
}

const emptyResolved = () => ({ checked: false, valid: false, reason: '', code: '', tenantName: '' });
function invalidCodeMessage(resolved) {
  if (resolved && resolved.reason === 'EXPIRED') return '代理码已过期，绑定未完成；请联系代理获取新码后重填';
  if (resolved && resolved.reason === 'NOT_FOUND') return '暂时无法完成绑定，请重新核对代理码或联系代理';
  return '这个码现在不能用，请核对后重填';
}
function safeRequestId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : '';
}
function resolveErrorText(err) {
  const code = err && err.code;
  if (code === 'NETWORK_ERROR' || code === 'RETRYABLE') return '核对失败：网络暂时不可用，代理码尚未完成核对；请手动重新核对';
  if (code === 'EXPIRED' || code === 'CODE_EXPIRED') return '代理码已过期，绑定未完成；请获取新码';
  if (code === 'NOT_FOUND') return '暂时无法完成绑定，请重新核对代理码或联系代理';
  if (code === 'SERVICE_UNAVAILABLE') return '代理服务暂不可用，未完成核对；请稍后手动重试';
  const requestId = safeRequestId(err && err.requestId);
  return '代理码核对失败，绑定未完成；请重新核对' + (requestId ? '（请求编号：' + requestId + '）' : '');
}
function bindErrorText(err) {
  const code = err && err.code;
  const requestId = safeRequestId(err && err.requestId);
  const messages = {
    NETWORK_ERROR: '绑定结果尚未确认；请手动重试原绑定，不要更换代理码',
    RETRYABLE: '绑定结果尚未确认；请手动重试原绑定，不会自动重发',
    EXPIRED: '代理码已过期，绑定未完成；请获取新码',
    CODE_EXPIRED: '代理码已过期，绑定未完成；请获取新码',
    INVALID_PARAM: '代理码或绑定请求无效，绑定未完成；请重新核对',
    NOT_FOUND: '代理码对应的代理资料不可用，绑定未完成；请联系代理核对',
    UNAUTHORIZED: '登录状态已失效，绑定未完成；请重新验证身份',
    CONTEXT_EXPIRED: '当前身份已失效，绑定未完成；请重新验证身份',
    DEVICE_GRANT_REVOKED: '续登录资格已失效，绑定未完成；请重新验证身份',
    SESSION_CHANGED: '账号身份已变化，绑定未完成；请重新验证身份',
    FORBIDDEN: '当前身份或客户资料不满足绑定条件；请重新核对身份和资料',
    ONBOARDING_REQUIRED: '客户资料尚未完成；请先完善资料再绑定',
    BINDING_REQUIRED: '账号已有归属；请重新核实进入，变更代理需走归属申请',
    MEMBERSHIP_SYNC_REQUIRED: '账号归属记录尚未同步；请联系老板核对，不要重复绑定',
    AGENT_MEMBER_LIMIT_REACHED: '该代理的客户与员工共用额度已满，请联系代理负责人处理，暂时无法绑定',
    AGENT_SUBSCRIPTION_REQUIRED: '代理套餐尚未初始化，暂时不能新增成员',
    SELECTION_INVALID: '绑定请求被服务端明确拒绝，绑定未完成；请重新核对代理码和资料',
    SELECTION_STALE: '绑定选择已变化，绑定未完成；请重新核对代理码',
    VERSION_CONFLICT: '绑定资料已在其他设备变化，绑定未完成；请重新核对身份和资料',
    IDEMPOTENCY_CONFLICT: '本次请求与原绑定不一致；请重新核对身份和资料',
    SERVICE_UNAVAILABLE: '代理服务暂不可用，绑定未完成；请稍后重试',
    RATE_LIMITED: '请求过于频繁，绑定未完成；请稍后手动重试',
  };
  return (messages[code] || '绑定结果未确认，请核对后手动重试原绑定')
    + (requestId ? '（请求编号：' + requestId + '）' : '');
}
function bindingError(code, message) { const e = new Error(message); e.code = code; return e; }
function stateErrorAction(err) {
  return ['UNAUTHORIZED', 'CONTEXT_EXPIRED', 'DEVICE_GRANT_REVOKED', 'SESSION_CHANGED'].includes(err && err.code) ? 'login' : 'reload';
}
function validDraft(d) {
  return d && typeof d.shopName === 'string' && !!d.shopName.trim() && Array.from(d.shopName.trim()).length <= 30
    && typeof d.shopAddress === 'string' && Array.from(d.shopAddress).length <= 60
    && typeof d.contactPhone === 'string' && (!d.contactPhone || /^\d{11}$/.test(d.contactPhone));
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    codeInput: '',
    resolved: emptyResolved(),
    resolving: false,
    binding: false,
    bound: false,
    boundTenantName: '',
    errorMessage: '',
    notice: '',
    pending: false,
    lastResolved: emptyResolved(),
    draftLoading: true, draftReady: false, profilePending: false, savedShopName: '', savedAddress: '', savedContactPhone: '',
    stateAction: '', canSwitchOwner: false, limitReached: false,
  },

  onLoad() {
    this._unwatch = session.subscribe(() => {
      this._bindPayload = null; this._bindRequestId = ''; this._validatedContextToken = '';
      this.setData({ savedShopName: '', savedAddress: '', savedContactPhone: '', draftReady: false, profilePending: false, codeInput: '', pending: false,
        resolved: emptyResolved(), lastResolved: emptyResolved(), bound: false, boundTenantName: '',
        errorMessage: '', notice: '', canSwitchOwner: false, stateAction: 'reload', limitReached: false });
    });
    return this.loadBindingState();
  },

  async loadBindingState(retry) {
    if (this._loadingState || this.data.binding || this.data.pending || this.data.bound) return;
    this._loadingState = true; this._draftRequired = true;
    const ticket = session.capture();
    const initial = session.authState(), token = initial.sessionToken, accountId = initial.accountId;
    const current = () => !this._unloaded && session.capture().generation === ticket.generation
      && session.authState().sessionToken === token && session.authState().accountId === accountId;
    this._bindPayload = null; this._bindRequestId = ''; this._validatedContextToken = '';
    this.setData({ draftLoading: true, draftReady: false, stateAction: '', canSwitchOwner: false,
      savedShopName: '', savedAddress: '', savedContactPhone: '', errorMessage: '', notice: '', limitReached: false });
    try {
      // 所有版本均读取本人服务端状态，不能用缓存的版本标记绕过资料检查。
      const v = await session.readIdentityDrafts();
      if (!current()) return;
      if (initial.nextIdentity && v.selectedIdentity && initial.nextIdentity !== v.selectedIdentity) {
        throw bindingError('SESSION_CHANGED', '当前身份与服务端不一致，请重新验证');
      }
      this.setData({ canSwitchOwner: v.selectedIdentity === 'user' && v.identities.owner.profileComplete === true });
      if (['chooseIdentity', 'customerProfile', 'ownerProfile'].includes(v.nextStep)) {
        this.setData({ stateAction: 'profile', errorMessage: v.nextStep === 'chooseIdentity'
          ? '请先选择使用身份，再完善对应资料' : '当前身份资料尚未完成，请先完善资料；现在不能绑定代理' });
        return;
      }
      // nextStep 不是经营凭证；正常恢复只走原协调器，不自动 switchIdentity。
      const out = await session.ensureContext({ force: retry === true, retry: true });
      if (!current()) return;
      const auth = session.authState();
      if (!out || !out.contextReady || !auth.contextToken || auth.nextIdentity !== v.selectedIdentity
        || auth.routeState !== v.routeState) throw bindingError('CONTEXT_EXPIRED', '身份核实未完成，请重新验证');
      if (v.nextStep === 'ready' || v.nextStep === 'activateOwner') {
        if (!out.url || out.url === '/pages/account/bind/bind') throw bindingError('CONTRACT_MISSING', '身份导航未就绪');
        wx.redirectTo({ url: out.url }); return;
      }
      const d = v.identities.user.serviceDraft, deferred = v.profileDeferred && v.identities.user.profileComplete === false;
      if (v.nextStep !== 'bindAgent' || v.selectedIdentity !== 'user' || auth.routeState !== 'needsBinding'
        || !v.identities.user.profileComplete && !deferred || !deferred && !validDraft(d)) {
        throw bindingError('ONBOARDING_REQUIRED', '客户资料尚未保存，请返回完善');
      }
      this._validatedContextToken = auth.contextToken;
      const safeDraft = d || { shopName: '', shopAddress: '', contactPhone: '' };
      this.setData({ draftReady: true, profilePending: deferred, savedShopName: safeDraft.shopName || '', savedAddress: safeDraft.shopAddress || '', savedContactPhone: safeDraft.contactPhone || '' });
      const g = getApp().globalData, saved = (g.sessionDrafts && g.sessionDrafts['account-bind']) || {}, fromInvite = invite.readInvite();
      const code = (fromInvite && fromInvite.code) || String(saved.codeInput || '');
      if (code) { this.setData({ codeInput: code }); this.saveDraft(); if (invite.isAgentCode(code)) await this.resolveCode(code); }
    } catch (e) {
      if (current()) {
        const stateAction = e.code === 'FORBIDDEN' ? 'login' : stateErrorAction(e), requestId = safeRequestId(e.requestId);
        this.setData({ draftReady: false, stateAction, errorMessage: e.code === 'ONBOARDING_REQUIRED' ? e.message
          : '身份和资料核实未完成，不能绑定；请' + (stateAction === 'login' ? '重新验证身份' : '手动重新核对')
            + (requestId ? '（请求编号：' + requestId + '）' : '') });
      }
    } finally {
      this._loadingState = false;
      if (!this._unloaded) this.setData({ draftLoading: false });
    }
  },

  // The short session may rotate its context while the page is open (for
  // example after a foreground resume or a device-resume refresh). Revalidate
  // the same account and identity once before the write, instead of treating a
  // legitimate token rotation as a lost login.
  async revalidateBindingContext(ticket) {
    if (!session.alive(this, ticket)) return null;
    const initial = session.authState(), accountId = initial.accountId, token = initial.sessionToken;
    if (!accountId || !token) throw bindingError('UNAUTHORIZED', '登录状态已失效，请重新验证');
    const draft = await session.readIdentityDrafts();
    if (!session.alive(this, ticket) || session.authState().accountId !== accountId
      || session.authState().sessionToken !== token) throw bindingError('SESSION_CHANGED', '账号身份已变化，请重新验证');
    if (draft.selectedIdentity !== 'user' || draft.nextStep !== 'bindAgent') {
      throw bindingError(draft.nextStep === 'ready' ? 'BINDING_REQUIRED' : 'ONBOARDING_REQUIRED',
        draft.nextStep === 'ready' ? '账号已有归属，请重新核实进入' : '客户资料尚未完成，请先完善资料');
    }
    const userInfo = draft.identities && draft.identities.user;
    const deferred = draft.profileDeferred && userInfo && userInfo.profileComplete === false;
    const serviceDraft = userInfo && userInfo.serviceDraft || {};
    if (!deferred && !validDraft(serviceDraft)) {
      throw bindingError('ONBOARDING_REQUIRED', '客户资料尚未完成，请先完善资料');
    }
    const out = await session.ensureContext({ force: true, retry: true });
    if (!session.alive(this, ticket) || session.authState().accountId !== accountId) return null;
    const auth = session.authState();
    if (!out || !out.contextReady || !auth.contextToken || auth.nextIdentity !== 'user'
      || auth.routeState !== 'needsBinding' || !Number.isSafeInteger(auth.bindingVersion)) {
      throw bindingError('CONTEXT_EXPIRED', '身份核实未完成，请重新验证');
    }
    this._validatedContextToken = auth.contextToken;
    this.setData({
      draftReady: true,
      profilePending: deferred,
      savedShopName: serviceDraft.shopName || '',
      savedAddress: serviceDraft.shopAddress || '',
      savedContactPhone: serviceDraft.contactPhone || '',
      stateAction: '',
    });
    return auth;
  },

  async onRepairState() {
    if (this.busy() || this.data.pending || this.data.bound) return;
    if (this.data.stateAction === 'reload') return this.loadBindingState(true);
    if (this.data.stateAction === 'profile' && session.authState().entryFoundation) {
      this.setData({ draftLoading: true });
      const ticket = session.capture();
      const accountId = session.authState().accountId;
      try {
        await session.getEntryOnboarding();
        if (!session.alive(this, ticket)) return;
        const out = await session.continueEntry();
        if (!this._unloaded && session.capture().generation === ticket.generation
          && session.authState().accountId === accountId && out && out.url) wx.redirectTo({ url: out.url });
      } catch (e) { if (session.alive(this, ticket)) this.setData({ stateAction: stateErrorAction(e), errorMessage: bindErrorText(e) }); }
      finally { if (!this._unloaded) this.setData({ draftLoading: false }); }
      return;
    }
    // 旧短会话不在前端伪造 R4 资料会话；由统一入口重新认证后继续。
    session.cancelAuthentication(session.capture());
    nav.entryBridge(this, { reason: 'expired' });
  },

  async onSwitchOwner() {
    if (this.busy() || this.data.pending || this.data.bound || !this.data.canSwitchOwner) return;
    this.setData({ draftLoading: true, draftReady: false, errorMessage: '' });
    try {
      const url = await session.switchAccountIdentity('owner');
      if (!this._unloaded && url) wx.redirectTo({ url });
    } catch (e) {
      if (!this._unloaded && e.code !== 'SESSION_CHANGED') this.setData({ stateAction: stateErrorAction(e), errorMessage: '老板身份核实未完成。' + bindErrorText(e) });
    } finally { if (!this._unloaded) this.setData({ draftLoading: false }); }
  },

  onUnload() { this._unloaded = true; this._bindPayload = null; if (this._unwatch) this._unwatch(); },

  busy() { return this.data.resolving || this.data.binding || this.data.draftLoading; },
  onSkip() {
    if (this.busy() || this.data.bound || this.data.pending || !this.data.draftReady) return;
    try { wx.redirectTo({ url: session.browseUnbound() }); }
    catch (e) { this.setData({ errorMessage: e.message }); }
  },
  onOpenProfile() { wx.navigateTo({ url: '/pages/common/profile/profile?required=1' }); },

  beforeLeave() {
    if (this.data.bound) return Promise.resolve(true);
    return session.confirmLeave(this, !!this.data.codeInput, this.busy());
  },

  saveDraft() {
    const g = getApp().globalData;
    if (!g.sessionDrafts || typeof g.sessionDrafts !== 'object') g.sessionDrafts = {};
    g.sessionDrafts['account-bind'] = { codeInput: this.data.codeInput };
  },

  onCodeInput(e) {
    if (this.busy() || this.data.bound || this.data.pending || !this.data.draftReady) return;
    this._resolveSeq = (this._resolveSeq || 0) + 1;
    const raw = String(e.detail.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, invite.CODE_MAX);
    if (raw !== this.data.codeInput) { this._bindRequestId = ''; this._bindPayload = null; }
    this.setData({ codeInput: raw, resolved: emptyResolved(), errorMessage: '', notice: '', limitReached: false });
    this.saveDraft();
    if (raw.length === invite.CODE_MAX) this.resolveCode(raw);
  },

  onScanCode() {
    if (this.busy() || this.data.bound || this.data.pending || !this.data.draftReady) return;
    if (typeof wx.scanCode !== 'function') {
      wx.showToast({ title: '当前环境不支持扫码，请手动输入', icon: 'none' });
      return;
    }
    const ticket = session.capture();
    wx.scanCode({
      onlyFromCamera: false,
      scanType: ['qrCode', 'barCode'],
      success: (res) => {
        if (!session.alive(this, ticket)) return;
        const code = invite.parseAgentCode(res && (res.path || res.result) || '');
        if (!code) { wx.showToast({ title: '没认出代理码，请手动输入', icon: 'none' }); return; }
        this.onCodeInput({ detail: { value: code } });
      },
      fail: () => {},
    });
  },

  async resolveCode(code) {
    if (!this.data.draftReady || this.data.bound || this.data.pending) return null;
    const ticket = session.capture();
    const seq = this._resolveSeq = (this._resolveSeq || 0) + 1;
    this.setData({ resolving: true, errorMessage: '' });
    try {
      const data = await call('agentCode', { action: 'resolve', code: code });
      if (!session.alive(this, ticket) || seq !== this._resolveSeq || this.data.codeInput !== code) return null;
      const resolved = { checked: true, valid: !!(data && data.valid), reason: (data && data.reason) || '',
        code: (data && data.code) || code,
        tenantName: session.usableAgentName(data && data.tenantName, data && data.code) || '代理名称未设置' };
      this.setData({ resolved: resolved, lastResolved: resolved.valid ? resolved : this.data.lastResolved,
        errorMessage: resolved.valid ? '' : invalidCodeMessage(resolved) });
      return resolved;
    } catch (err) {
      if (session.alive(this, ticket) && seq === this._resolveSeq) {
        this.setData({ resolved: emptyResolved(), errorMessage: resolveErrorText(err) });
      }
      return null;
    } finally {
      if (session.alive(this, ticket) && seq === this._resolveSeq) this.setData({ resolving: false });
    }
  },

  onRetryResolve() {
    if (this.busy() || this.data.bound || this.data.pending || !this.data.draftReady) return;
    const code = invite.normalizeCode(this.data.codeInput);
    if (!invite.isAgentCode(code)) { this.setData({ errorMessage: '请先填写 6 位代理码；绑定尚未开始' }); return; }
    return this.resolveCode(code);
  },

  async onConfirm() {
    if (this.busy() || this.data.bound || !this.data.draftReady) return;
    const code = invite.normalizeCode(this.data.codeInput);
    if (!invite.isAgentCode(code)) { this.setData({ errorMessage: '请先填写 6 位代理码；绑定尚未开始' }); return; }
    this.setData({ binding: true, errorMessage: '', notice: '', limitReached: false });
    const ticket = session.capture();
    const accountId = session.authState().accountId;
    let writeSent = false, bindingConfirmed = false, confirmedTenantName = '';
    try {
      let resolved = this.data.resolved;
      if (!resolved || !resolved.checked || !resolved.valid || resolved.code !== code) resolved = await this.resolveCode(code);
      if (!session.alive(this, ticket)) return;
      if (!resolved || !resolved.valid) {
        this.setData({ errorMessage: resolved ? invalidCodeMessage(resolved) : (this.data.errorMessage || resolveErrorText(null)) });
        return;
      }
      let auth = session.authState();
      const hasPendingWrite = this.data.pending || !!this._bindPayload;
      if (!hasPendingWrite && (!auth.contextToken || auth.contextToken !== this._validatedContextToken || auth.nextIdentity !== 'user'
        || auth.routeState !== 'needsBinding' || !Number.isSafeInteger(auth.bindingVersion))) {
        auth = await this.revalidateBindingContext(ticket);
        if (!auth) return;
      }
      if (!auth.contextToken || auth.contextToken !== this._validatedContextToken || auth.nextIdentity !== 'user'
        || auth.routeState !== 'needsBinding' || !Number.isSafeInteger(auth.bindingVersion)) {
        throw bindingError('CONTEXT_EXPIRED', '绑定身份已变化，请重新核对');
      }
      this._bindRequestId = this._bindRequestId || newReqId();
      const savedInvite = invite.readInvite() || {};
      const matchingInvite = savedInvite.code === code ? savedInvite : {};
      this._bindPayload = this._bindPayload || { action: 'bindV2', schemaVersion: 2, contextToken: auth.contextToken,
        publicCode: code, referralToken: matchingInvite.referralToken || null, salesRef: matchingInvite.salesRef || null,
        expectedBindingVersion: auth.bindingVersion, clientRequestId: this._bindRequestId };
      writeSent = true;
      const data = await call('agentCode', this._bindPayload);
      if (!session.alive(this, ticket)) return;
      const legacyAck = !this._draftRequired && data && data.bound === true;
      if (!data || !legacyAck && (data.requiresContextRefresh !== true || !Number.isSafeInteger(data.bindingVersion) || data.bindingVersion !== auth.bindingVersion + 1)) throw new Error('绑定结果未确认，请核对后重试');
      invite.clearInvite(); this._bindPayload = null;
      const tenantName = session.usableAgentName(data.tenantDisplayName) ||
        session.usableAgentName(resolved.tenantName) || '代理名称未设置';
      bindingConfirmed = true; confirmedTenantName = tenantName;
      this.setData({ bound: true, pending: false, boundTenantName: tenantName, lastResolved: resolved });
      // 绑定成功后按新契约重新取用户上下文；若服务端归属资料尚未生效，如实提示而不是伪进入。
      if (auth.sessionToken) {
        const target = await session.switchAccountIdentity('user');
        if (!this._unloaded && session.authState().accountId === accountId) {
          this.setData({ bound: true, boundTenantName: tenantName, pending: false, stateAction: '' });
          wx.redirectTo({ url: target }); return;
        }
      }
      this.setData({ notice: '代理绑定成功；身份资料同步中，请稍后重新进入' });
    } catch (err) {
      if (!this._unloaded && err.code !== 'SESSION_CHANGED'
        && (session.alive(this, ticket) || bindingConfirmed && session.authState().accountId === accountId)) {
        if (bindingConfirmed) {
          this.setData({ bound: true, boundTenantName: confirmedTenantName, pending: false, stateAction: '',
            errorMessage: '绑定已确认，身份核实未完成；请稍后重新核实，不要再次绑定' });
          return;
        }
        const definite = ['EXPIRED', 'CODE_EXPIRED', 'INVALID_PARAM', 'NOT_FOUND', 'UNAUTHORIZED', 'CONTEXT_EXPIRED',
          'DEVICE_GRANT_REVOKED', 'FORBIDDEN', 'ONBOARDING_REQUIRED', 'BINDING_REQUIRED', 'MEMBERSHIP_SYNC_REQUIRED',
          'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT', 'SERVICE_UNAVAILABLE', 'RATE_LIMITED',
          'AGENT_SUBSCRIPTION_REQUIRED', 'AGENT_MEMBER_LIMIT_REACHED', 'SELECTION_INVALID', 'SELECTION_STALE'].includes(err.code);
        const pending = this.data.pending || writeSent && !definite;
        const blocked = ['UNAUTHORIZED', 'CONTEXT_EXPIRED', 'DEVICE_GRANT_REVOKED', 'FORBIDDEN', 'ONBOARDING_REQUIRED',
          'BINDING_REQUIRED', 'MEMBERSHIP_SYNC_REQUIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT'].includes(err.code);
        this.setData({ pending, errorMessage: bindErrorText(err), limitReached: err.code === 'AGENT_MEMBER_LIMIT_REACHED',
          ...(blocked ? { draftReady: false, stateAction: pending ? '' : stateErrorAction(err) } : {}) });
      }
    } finally {
      if (!this._unloaded) this.setData({ binding: false });
    }
  },
  async onContinueBound() {
    if (this.busy() || !this.data.bound) return;
    this.setData({ binding: true, errorMessage: '' });
    try { const url = await session.switchAccountIdentity('user'); if (!this._unloaded) wx.redirectTo({ url }); }
    catch (e) {
      if (!this._unloaded && e.code !== 'SESSION_CHANGED') this.setData({ errorMessage: '绑定已确认，身份核实未完成；请稍后重新核实' });
    }
    finally { if (!this._unloaded) this.setData({ binding: false }); }
  },
});
