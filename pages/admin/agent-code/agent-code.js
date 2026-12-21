'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const { displayPlan } = require('../../../utils/membership-display');
const { roleOf, landingUrl } = require('../../../utils/nav');

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: { rootEntry: false, role: '', agentName: '', loading: true, agentCode: null, agentCodeImage: '', agentCodeNote: '', plan: null, subscriptionRequired: false,
    referral: null, referralImage: '', referralNote: '', errorText: '' },
  onLoad() {
    const role = roleOf('');
    const rootEntry = typeof getCurrentPages !== 'function' || getCurrentPages().length <= 1;
    this.setData({ role, rootEntry, agentName: session.agentName() });
    this._unwatch = session.watchPage(this, () => { this._referralToken = ''; this.setData({ agentCode: null, agentCodeImage: '', plan: null, subscriptionRequired: false,
      referral: null, referralImage: '', errorText: '身份已变化，请重新进入', loading: false }); });
    if (!['staff', 'sales', 'finance', 'admin'].includes(role)) { this.setData({ loading: false, errorText: '当前身份无权查看代理码' }); return; }
    return role === 'sales' ? this.loadReferral() : this.loadCode(true);
  },
  onSessionReady() {
    const role = roleOf('');
    this.setData({ role, agentName: session.agentName(), loading: true, errorText: '' });
    if (!['staff', 'sales', 'finance', 'admin'].includes(role)) {
      this.setData({ loading: false, errorText: '当前身份无权查看代理码' });
      return Promise.resolve(false);
    }
    return role === 'sales' ? this.loadReferral() : this.loadCode(true);
  },
  onUnload() { this._unloaded = true; this._referralToken = ''; if (this._unwatch) this._unwatch(); },
  onGoHome() {
    if (!this.data.rootEntry || this._unloaded) return;
    const role = roleOf('');
    const ready = role && session.contextReady() && session.authState().routeState === 'ready' &&
      session.resumeNotice().state !== 'identityPending';
    wx.reLaunch({ url: ready ? landingUrl(role) : '/pages/index/index' });
  },
  onPageTap() {},
  async onPullDownRefresh() { try { await this.onRefresh(); } finally { if (wx.stopPullDownRefresh) wx.stopPullDownRefresh(); } },
  async onRefresh() {
    if (this.data.loading) return;
    if (this.data.role === 'sales') return this.loadReferral();
    return this.loadCode(true);
  },
  async loadReferral() {
    if (this.data.role !== 'sales') return;
    const ticket = session.capture(); this.setData({ loading: true, errorText: '' });
    try {
      const data = await call('agentCode', { action: 'referralCode', schemaVersion: 2, contextToken: session.authState().contextToken });
      if (!session.alive(this, ticket)) return;
      this._referralToken = data && data.referralToken || '';
      this.setData({ loading: false, referral: { publicCode: data.publicCode || '', hasToken: !!this._referralToken },
        referralImage: data.qrFileId || '', referralNote: data.qrFileId ? '' : '二维码暂不可用；可主动分享专属推广链接。' });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ loading: false, errorText: e.message || '读取推广码失败', referralNote: '旧图可能过期，请重试' }); }
  },
  async loadCode(withImage) {
    const ticket = session.capture();
    const seq = this._loadSeq = (this._loadSeq || 0) + 1;
    this.setData({ loading: true, errorText: '', agentCodeImage: '', agentCodeNote: '' });
    try {
      const data = this.data.role === 'admin'
        ? await call('agentCode', { action: 'planStatus', schemaVersion: 2, contextToken: session.authState().contextToken })
        : await call('agentCode', { action: 'status' });
      if (!session.alive(this, ticket) || seq !== this._loadSeq) return;
      const view = data && data.code;
      this.setData({ agentCode: { hasCode: !!view, code: view && view.code || '', tenantName: session.agentName(), expired: !!view && view.expired === true,
        expiresText: !view ? '还没有发码' : view.expired ? '已过期，不可作为有效码' : view.infinite ? '无限期' : Number(view.daysLeft || 0) + ' 天后到期' },
        plan: displayPlan(data && data.plan), subscriptionRequired: !!(data && data.subscriptionRequired) });
      if (withImage && view && view.code && !view.expired) await this.loadImage(view.code, seq);
      else if (!view || view.expired) this.setData({ agentCodeNote: '二维码暂不可用，请重试；旧图可能过期' });
    } catch (e) {
      if (session.alive(this, ticket) && seq === this._loadSeq) {
        this.setData({ agentCode: null, agentCodeImage: '', errorText: '代理码状态暂时无法读取，请重试', agentCodeNote: '当前没有可证明有效的二维码' });
      }
    } finally { if (session.alive(this, ticket) && seq === this._loadSeq) this.setData({ loading: false }); }
  },
  async loadImage(code, seq) {
    const ticket = session.capture(), loadSeq = seq || this._loadSeq || 0;
    try {
      const data = await call('agentCode', { action: 'image', code });
      if (!session.alive(this, ticket) || loadSeq !== this._loadSeq
        || !this.data.agentCode || this.data.agentCode.code !== code || this.data.agentCode.expired) return;
      if (!data || !data.image) throw new Error('二维码暂不可用，请重试');
      this.setData({ agentCodeImage: data.image, agentCodeNote: '', errorText: '' });
    } catch (e) {
      if (session.alive(this, ticket) && loadSeq === this._loadSeq) this.setData({ agentCodeImage: '', agentCodeNote: '二维码暂不可用，请重试；旧图不会继续显示' });
    }
  },
  onCopyCode() {
    const code = this.data.agentCode && this.data.agentCode.code;
    if (code) wx.setClipboardData({ data: code, success: () => wx.showToast({ title: '代理码已复制', icon: 'success' }) });
  },
  onOpenPlan() {
    if (this.data.role !== 'admin') return;
    wx.navigateTo({ url: '/pages/admin/agent-plan/agent-plan' });
  },
  onCopyReferral() { if (this.data.role === 'sales' && this.data.referral && this.data.referral.publicCode) wx.setClipboardData({ data: this.data.referral.publicCode }); },
  onShareAppMessage() {
    if (this.data.role !== 'sales' || !this._referralToken || !this.data.referral) return { title: '磊记', path: '/pages/index/index' };
    return { title: '磊记 · 专属推广', path: '/pages/index/index?c=' + encodeURIComponent(this.data.referral.publicCode) + '&referralToken=' + encodeURIComponent(this._referralToken) };
  },
});
