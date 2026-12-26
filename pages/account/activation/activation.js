'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const invite = require('../../../utils/invite');
const nav = require('../../../utils/nav');
Page({
  data: { nightClass: '', loading: false, loaded: false, setupMode: false, setupError: '', setupLoginRequired: false, needsActivation: true, purchaseMode: 'disabled', tenantName: '', publicCode: '',
    submitting: false, paySubmitting: false, paymentMessage: '', payOrder: null, errorMessage: '', notice: '', result: null, conflict: false, remoteName: '', pending: false, inputEpochs: [0] },
  onLoad(query) {
    if (query && query.setup === '1') {
      this.setData({ setupMode: true, loading: true, setupError: '' });
      return this.autoSetup();
    }
    this._inputEpoch = 0; this._activationCode = '';
    this._unwatch = session.subscribe(() => {
      if (session.capture().generation === this._ownSwitchGeneration) return;
      this._activationCode = ''; this._pending = null;
      this.setData({ tenantName: '', publicCode: '', result: null, loaded: false, pending: false, inputEpochs: [++this._inputEpoch] });
    });
    return this.refreshStatus();
  },
  enterLedger(url) {
    nav.redirectEntry(this, url, detail => this.setData({
      loading: false, setupError: '账面未打开，请重试（' + detail + '）'
    }));
  },
  async autoSetup() {
    const generation = session.capture().generation;
    const initial = session.authState();
    const initialId = initial.accountId || initial.accountRef;
    const sameEntry = () => !this._unloaded && session.capture().generation === generation &&
      (!initialId || (session.authState().accountId || session.authState().accountRef) === initialId);
    let ticket = null;
    let switchAccountId = null;
    this.setData({ loading: true, setupError: '', setupLoginRequired: false, errorMessage: '' });
    try {
      const outcome = await session.ensureContext({ force: true, retry: true });
      // 首次恢复会更新身份版本。先确认仍属同一次登录，再记录业务请求的身份。
      if (!sameEntry()) return;
      ticket = session.capture();
      if (!outcome || !outcome.contextReady) {
        this.setData({ loading: false, setupLoginRequired: !outcome || !!outcome.identityPending,
          setupError: '老板身份尚未核实，请重新进入' });
        return;
      }
      const a = session.authState();
      if (a.routeState === 'ready' && a.role === 'admin' && a.contextToken) {
        this.enterLedger(nav.landingUrl(a.role));
        return;
      }
      if (a.nextIdentity !== 'owner' || a.routeState !== 'needsActivation' || !a.contextToken) throw new Error('老板身份尚未就绪，请返回重新选择');
      const data = await call('activationService', { schemaVersion: 2, action: 'bootstrapOwner', contextToken: a.contextToken, clientRequestId: session.requestId() });
      if (!session.alive(this, ticket)) return;
      if (!data || data.nextIdentity !== 'owner' || data.entitlement && data.entitlement.state !== 'active') throw new Error('代理初始化响应不完整，请重试');
      // 成功切换会推进会话代数，不能再用切换前的 ticket 判断页面是否可跳转。
      switchAccountId = a.accountId || a.accountRef;
      const url = await session.switchAccountIdentity('owner');
      const current = session.authState();
      if (this._unloaded || session.capture().generation !== ticket.generation + 1 ||
          !switchAccountId || (current.accountId || current.accountRef) !== switchAccountId) return;
      if (current.routeState !== 'ready' || current.role !== 'admin' || !current.contextToken) {
        throw new Error('老板身份尚未就绪，请重试');
      }
      this.enterLedger(url);
    } catch (e) {
      const current = session.authState();
      const sameSwitch = !this._unloaded && switchAccountId &&
        session.capture().generation === ticket.generation + 1 &&
        (current.accountId || current.accountRef) === switchAccountId;
      if (!this._unloaded && !current.sessionToken && !current.contextToken &&
          ['SESSION_CHANGED', 'DEVICE_GRANT_REVOKED', 'UNAUTHORIZED'].includes(e.code)) {
        this.setData({ loading: false, setupLoginRequired: true, setupError: '登录状态已失效，请重新登录' });
      } else if ((ticket ? session.alive(this, ticket) : sameEntry()) || sameSwitch) {
        this.setData({ loading: false, setupError: e.message || '代理初始化失败，请重试' });
      }
    } finally {
      if (!this._unloaded && !this._navigated && this.data.loading) {
        this.setData({ loading: false, setupLoginRequired: true, setupError: '登录状态已变化，请重新进入' });
      }
    }
  },
  onRetrySetup() {
    if (this._unloaded || this.data.loading) return;
    if (this.data.setupLoginRequired) return wx.reLaunch({ url: '/pages/index/index' });
    return this.autoSetup();
  },
  onShow() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' }); },
  onUnload() { this._unloaded = true; nav.cancelEntryRedirect(this); this._activationCode = ''; this._pending = null; if (this._unwatch) this._unwatch(); },
  busy() { return this.data.loading || this.data.submitting || this.data.paySubmitting; },
  paymentError(e) {
    if (e && e.code === 'PAYMENT_NOT_ENABLED') return '微信支付商户尚未配置，本次没有发起扣款';
    if (e && e.code === 'RETRYABLE') return '支付结果暂时无法确认，请稍后主动查单，不会自动重发';
    return (e && e.message) || '支付测试未完成';
  },
  async onPayTest() {
    if (this.busy()) return;
    const a = session.authState();
    if (!a.sessionToken) { this.setData({ errorMessage: '登录已失效，请重新验证' }); return; }
    this.setData({ paySubmitting: true, paymentMessage: '', errorMessage: '', payOrder: null });
    const ticket = session.capture();
    try {
      const order = await call('paymentService', { schemaVersion: 2, action: 'createOwnerTestOrder', sessionToken: a.sessionToken, clientRequestId: session.requestId() });
      if (!session.alive(this, ticket)) return;
      if (!order || order.amountCents !== 10 || !order.payment || typeof wx.requestPayment !== 'function') throw new Error('支付配置未返回可调起参数，本次没有扣款');
      this.setData({ payOrder: order, paymentMessage: '订单已创建：0.1 元。支付成功只验证链路，不会自动开通老板。' });
      await new Promise((resolve, reject) => wx.requestPayment(Object.assign({}, order.payment, { success: resolve, fail: reject })));
    } catch (e) {
      if (!this._unloaded && session.alive(this, ticket)) {
        const canceled = e && /cancel/i.test(String(e.errMsg || ''));
        this.setData({ paymentMessage: canceled ? '已取消支付；老板资格未变化' : this.paymentError(e), errorMessage: canceled ? '' : (e.code ? '' : '支付测试未完成') });
      }
      return;
    } finally {
      if (!this._unloaded && session.alive(this, ticket)) this.setData({ paySubmitting: false });
    }
    if (!this._unloaded && this.data.payOrder) await this.queryPayment(this.data.payOrder.orderId);
  },
  async queryPayment(orderId) {
    if (!orderId || this._unloaded) return;
    const a = session.authState(), ticket = session.capture();
    try {
      const order = await call('paymentService', { schemaVersion: 2, action: 'queryTestOrder', sessionToken: a.sessionToken, orderId });
      if (!session.alive(this, ticket)) return;
      const message = order && order.status === 'paid' ? '支付核验成功：0.1 元链路可用；老板资格仍未开通' : '支付结果尚未核验完成，请稍后再次查单';
      this.setData({ payOrder: order || this.data.payOrder, paymentMessage: message });
    } catch (e) {
      if (session.alive(this, ticket)) this.setData({ paymentMessage: this.paymentError(e) });
    }
  },
  onQueryPayment() { if (!this.data.paySubmitting) return this.queryPayment(this.data.payOrder && this.data.payOrder.orderId); },
  async refreshStatus() {
    if (this.busy()) return;
    const ticket = session.capture(); this.setData({ loading: true, loaded: false, errorMessage: '' });
    try {
      const out = await session.ensureContext();
      if (this._unloaded || session.capture().generation !== ticket.generation) return;
      const a = session.authState();
      if (!a.contextToken) { if (out && out.url) wx.redirectTo({ url: out.url }); else nav.entryBridge(this, {}); return; }
      const current = session.capture();
      const v = await call('activationService', { action: 'status', schemaVersion: 2, contextToken: a.contextToken });
      if (!session.alive(this, current)) return;
      if (!v || typeof v.needsActivation !== 'boolean' || !['disabled', 'simulation'].includes(v.purchaseMode)) throw new Error('开通状态协议暂不可用');
      this._r4 = ['2.1-r4', '2.1-r5'].includes(a.contractRevision);
      let name = '';
      if (this._r4 && v.needsActivation) {
        const p = await session.readIdentityDrafts();
        if (!session.alive(this, current)) return;
        const owner = p.identities.owner;
        if (p.selectedIdentity !== 'owner' || !owner.profileComplete && !owner.profileDeferred) throw new Error('老板身份资料未就绪，请先选择身份');
        name = owner.agentDraft && typeof owner.agentDraft.tenantDisplayName === 'string' ? owner.agentDraft.tenantDisplayName : '';
        this._onboardingVersion = p.onboardingVersion;
      }
      this._initialName = name;
      this.setData({ loaded: true, needsActivation: v.needsActivation, purchaseMode: v.purchaseMode, tenantName: name, conflict: false, remoteName: '' });
    } catch (e) { if (!this._unloaded && session.capture().generation === ticket.generation) this.setData({ errorMessage: e.message || '读取开通资料失败，不能提交' }); }
    finally { if (!this._unloaded && session.capture().generation === ticket.generation) this.setData({ loading: false }); }
  },
  onInput(e) {
    if (this.busy() || this.data.result || this.data.pending) return;
    const k = e.currentTarget.dataset.field, value = String(e.detail.value || '');
    if (k === 'activationCode') this._activationCode = value.trim();
    else if (k === 'tenantName') this.setData({ tenantName: value });
    else if (k === 'publicCode') this.setData({ publicCode: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, invite.CODE_MAX) });
  },
  onRedeem() { return this.redeem(false); },
  onRetryRedeem() { return this.redeem(true); },
  async redeem(retry) {
    if (this.busy() || !this.data.loaded || this.data.result || this.data.conflict) return;
    if (this._pending && !retry) { this.setData({ errorMessage: '上次开通结果未知，请先核对或重试原请求' }); return; }
    const a = session.authState(), name = this.data.tenantName.trim(), publicCode = invite.normalizeCode(this.data.publicCode);
    if (!this._pending) {
      if (!this._activationCode || !name || Array.from(name).length > 50 || !invite.isAgentCode(publicCode)) { this.setData({ errorMessage: '请填开通码、1—50字代理名及6位公开码' }); return; }
      if (this._r4 && (!Number.isSafeInteger(this._onboardingVersion) || this._onboardingVersion < 1)) { this.setData({ errorMessage: '草稿版本未就绪，请重新读取' }); return; }
      this._pending = { action: 'redeemActivation', schemaVersion: 2, contextToken: a.contextToken, activationCode: this._activationCode,
        tenantName: name, publicAgentCode: publicCode, clientRequestId: session.requestId() };
      if (this._r4) this._pending.expectedOnboardingVersion = this._onboardingVersion;
    }
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      const v = await call('activationService', this._pending);
      if (!session.alive(this, ticket)) return;
      if (!v || typeof v.tenantId !== 'string' || !v.tenantId || this._r4 && (!Number.isSafeInteger(v.onboardingVersion) || v.onboardingVersion < this._onboardingVersion)) throw new Error('开通结果未确认，请核对');
      this._pending = null; this._activationCode = '';
      this.setData({ result: { publicCode: v.publicCode || publicCode }, pending: false, inputEpochs: [++this._inputEpoch], notice: '开通已确认，正在重新核实经营身份' });
    } catch (e) {
      if (session.alive(this, ticket)) {
        if (e.code && !['NETWORK_ERROR', 'RETRYABLE'].includes(e.code)) this._pending = null;
        this.setData({ pending: !!this._pending, conflict: e.code === 'VERSION_CONFLICT', errorMessage: e.message || '开通结果未知，不会自动重发' });
      }
    } finally { if (session.alive(this, ticket)) this.setData({ submitting: false }); }
    if (session.alive(this, ticket) && this.data.result) return this.onEnterBusiness();
  },
  async onCheckVersion() {
    if (this.busy()) return;
    const ticket = session.capture(); this.setData({ loading: true });
    try {
      const v = await session.readIdentityDrafts();
      if (!session.alive(this, ticket)) return;
      const d = v.identities.owner.agentDraft;
      if (!d || typeof d.tenantDisplayName !== 'string') throw new Error('草稿响应不完整');
      this._remoteVersion = v.onboardingVersion; this.setData({ remoteName: d.tenantDisplayName || '未填写' });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ errorMessage: e.message }); }
    finally { if (session.alive(this, ticket)) this.setData({ loading: false }); }
  },
  async onAdoptVersion() {
    if (this.busy() || !this._remoteVersion) return;
    const ticket = session.capture(), answer = await wx.showModal({ title: '核对草稿版本', content: '保留本地名称及公开码，采用已读取的远端版本；不会自动开通。', confirmText: '采用版本' });
    if (!answer.confirm || !session.alive(this, ticket)) return;
    this._onboardingVersion = this._remoteVersion; this._pending = null;
    this.setData({ conflict: false, pending: false, remoteName: '', errorMessage: '已采用远端版本，请重新明确提交' });
  },
  async onEnterBusiness() {
    if (this.busy() || this.data.needsActivation && !this.data.result) return;
    const a = session.authState(), accountId = a.accountId || a.accountRef, generation = session.capture().generation;
    this.setData({ submitting: true, errorMessage: '' });
    this._ownSwitchGeneration = generation + 1;
    try {
      const url = await session.switchAccountIdentity('owner');
      if (!this._unloaded && session.capture().generation === generation + 1 && (session.authState().accountId || session.authState().accountRef) === accountId) wx.redirectTo({ url });
    } catch (e) { if (!this._unloaded && session.capture().generation === generation + 1) this.setData({ errorMessage: '开通状态保留；身份核实未完成：' + e.message }); }
    finally { this._ownSwitchGeneration = null; if (!this._unloaded && session.capture().generation === generation + 1) this.setData({ submitting: false }); }
  },
  beforeLeave() { return session.confirmLeave(this, !this.data.result && !!(this._activationCode || this.data.publicCode || this.data.tenantName !== this._initialName), this.busy()); },
});
