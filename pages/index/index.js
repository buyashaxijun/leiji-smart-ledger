'use strict';
const session = require('../../utils/session-state');
const { landingUrl } = require('../../utils/nav');
const nav = require('../../utils/nav');
Page({
  data: { loading: true, errorMessage: '', agentName: '', keepLoginNotice: false, sheetOpen: false, theme: '' },
  onLoad() { this._intent = nav.consumeEntryIntent(); return this.routeByRole(); },
  onShow() { const intent = nav.consumeEntryIntent(); if (intent) { this._intent = intent; if (!this._routing) return this.routeByRole(); } },
  onReady() { if (this._openPending && !this.data.loading) this.openLogin(this._openNotice); },
  async routeByRole(retry) {
    if (this._routing) return;
    this._routing = true; this.setData({ loading: true, errorMessage: '', keepLoginNotice: false });
    try {
      const restored = await session.ensureContext({ retry: retry === true });
      if (this._unloaded) return;
      if (restored && restored.contextReady && restored.url === '/pages/account/bind/bind' &&
          session.authState().routeState === 'needsBinding') {
        const url = session.browseUnbound();
        this.redirectEntry(url);
        return;
      }
      // R3-A01：有效 context（即使持久恢复 needsRetry）一律自动进入，不要求“仅本次进入”。
      if (restored && restored.url && !(restored.onboardingRequired && this._intent && this._intent.holdFoundation)) {
        this.redirectEntry(restored.url); return;
      }
      const notice = session.resumeNotice();
      const identityPending = notice.visible && notice.state === 'identityPending';
      const errorMessage = identityPending ? notice.text
        : restored && restored.error ? (restored.error.message || '')
        : (restored && restored.pendingLogin ? '本次已登录，但暂时无法进入，请重试' : '');
      this.setData({ loading: false, agentName: session.agentName(),
        keepLoginNotice: !identityPending && (notice.visible || !!(restored && restored.pendingLogin)), errorMessage: errorMessage, theme: session.themeOf() });
      if (this._intent && this._intent.open) this.openLogin(this._intent.notice);
      this._intent = null;
    } catch (e) {
      if (!this._unloaded && e.code !== 'SESSION_CHANGED') {
        const notice = session.resumeNotice();
        this.setData({ loading: false, errorMessage: e.message || '恢复登录失败，请重试',
          keepLoginNotice: notice.visible });
      }
    } finally {
      this._routing = false;
      if (!this._unloaded && !this.data.loading && this._intent && this._intent.open) { this.openLogin(this._intent.notice); this._intent = null; }
    }
  },
  homeUrlByRole: landingUrl,
  redirectEntry(url) {
    nav.redirectEntry(this, url, () => {
      this.setData({ loading: false, errorMessage: '页面未打开，请点击重试恢复' });
    });
  },
  onRetry() {
    const notice = session.resumeNotice();
    if (notice.state === 'identityPending') {
      this.setData({ errorMessage: '' });
      this.openLogin(notice.text);
      return Promise.resolve(null);
    }
    return this.routeByRole(true);
  },
  async onLogin() {
    if (this.data.loading || this.data.sheetOpen || this._entering) return;
    if (session.authState().entryFoundation) {
      this._entering = true;
      try { const out = await session.continueEntry(); if (!this._unloaded && out && out.url) this.redirectEntry(out.url); }
      catch (e) { if (!this._unloaded) { this.setData({ errorMessage: e.message }); if (e.code === 'UNAUTHORIZED') this.openLogin(); } }
      finally { this._entering = false; }
      return;
    }
    this.openLogin();
  },
  openLogin(notice) {
    const sheet = typeof this.selectComponent === 'function' && this.selectComponent('#login-sheet');
    if (sheet) { this._openPending = false; this._openNotice = ''; sheet.open(notice); }
    else { this._openPending = true; this._openNotice = notice || ''; }
  },
  onSheetVisibility(e) { if (!this._unloaded) this.setData({ sheetOpen: !!e.detail.visible }); },
  beforeLeave() { const sheet = this.selectComponent('#login-sheet'); if (sheet && this.data.sheetOpen) { sheet.close(); return false; } return true; },
  onUnload() { this._unloaded = true; nav.cancelEntryRedirect(this); const sheet = typeof this.selectComponent === 'function' && this.selectComponent('#login-sheet'); if (sheet) sheet.close(); },
});
