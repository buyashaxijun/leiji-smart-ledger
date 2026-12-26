'use strict';
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');
const IDENTITY_RETRY_DELAY_MS = 350;
const IDENTITY_RETRYABLE_CODES = ['NETWORK_ERROR', 'RETRYABLE', 'SERVICE_UNAVAILABLE', 'AUTH_RESULT_UNKNOWN'];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function submitInitialIdentity(identity, expectedVersion, profileMode, active) {
  const clientRequestId = session.requestId();
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await session.selectEntryIdentity(identity, expectedVersion, clientRequestId, profileMode);
    } catch (error) {
      lastError = error;
      if (attempt === 0 && error && IDENTITY_RETRYABLE_CODES.includes(error.code)) {
        await wait(IDENTITY_RETRY_DELAY_MS);
        if (!active()) throw Object.assign(new Error('登录状态已变化，请重新进入'), { code: 'SESSION_CHANGED' });
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
Page({
  data: { selected: '', initial: false, loading: true, switching: false, errorMessage: '', theme: '' },
  onLoad() { return this.loadIdentity(); },
  async loadIdentity() {
    if (!session.authState().sessionToken) { nav.returnToEntry(); return; }
    const ticket = session.capture();
    this.setData({ loading: true, errorMessage: '', theme: session.themeOf(session.authState().accountId) });
    try {
      if (session.authState().entryFoundation) {
        const v = await session.getEntryOnboarding();
        if (!this._unloaded && session.isCurrent(ticket)) {
          if (v.nextStep === 'registerAccount') {
            wx.redirectTo({ url: '/pages/account/register/register' });
            return;
          }
          this.setData({ initial: v.selectedIdentity === null, selected: '', loading: false });
        }
      } else this.setData({ initial: false, selected: '', loading: false });
    } catch (e) { if (!this._unloaded && session.isCurrent(ticket)) this.setData({ loading: false, errorMessage: e.message }); }
  },
  onPickUser() { return this.pick('user'); },
  onPickOwner() { return this.pick('owner'); },
  submitInitialIdentity(identity, expectedVersion, profileMode) {
    const ticket = session.capture(), { accountId, sessionToken } = session.authState();
    return submitInitialIdentity(identity, expectedVersion, profileMode, () => !this._unloaded &&
      session.isCurrent(ticket) && session.authState().accountId === accountId && session.authState().sessionToken === sessionToken);
  },
  enterPage(url) {
    nav.redirectEntry(this, url, detail => {
      this.setData({ switching: false, errorMessage: '页面未打开，请重新核对（' + detail + '）' });
    });
  },
  async finishInitialSelection(identity, profileMode, ticket) {
    if (this._unloaded || !session.isCurrent(ticket)) return;
    if (profileMode !== 'defer') return this.enterPage('/pages/account/onboarding/onboarding');
    const accountId = session.authState().accountId;
    const out = await session.continueEntry(() => !this._unloaded);
    if (this._unloaded || !accountId || session.authState().accountId !== accountId) return;
    // 正常开通会改变身份版本和会话代次。只接受本次开通核实后的票据。
    if (!out || !out.url || out.identityPending ||
        (out.ownerSetup ? !session.isCurrent(out.landingTicket) : session.capture().generation !== ticket.generation)) {
      this.setData({ switching: false, errorMessage: '身份尚未核实，请重新进入' });
      return;
    }
    this.enterPage(out.url);
  },
  async recoverCommittedSelection(identity, profileMode, ticket) {
    try {
      if (this._unloaded || !session.isCurrent(ticket)) return false;
      const current = await session.getEntryOnboarding();
      if (!current || current.selectedIdentity !== identity || this._unloaded || !session.isCurrent(ticket)) return false;
      await this.finishInitialSelection(identity, profileMode, ticket);
      return true;
    } catch (_) {
      return false;
    }
  },
  async pick(identity) {
    if (this._choosing || this._navigated || this.data.loading || this.data.switching) return;
    if (!this.data.initial) { this.setData({ selected: identity, errorMessage: '' }); return; }
    this.setData({ selected: identity, errorMessage: '' });
    const ticket = session.capture(), accountId = session.authState().accountId;
    this._choosing = true;
    let answer;
    try {
      answer = await wx.showModal({ title: '现在填写资料吗？', content: identity === 'user'
        ? '暂不填写也可以先进入代理码页面；提交用油申请前必须补齐个人称呼和门店资料。'
        : '暂不填写也可以开通免费版并进入账面，之后可在用户页查看代理码。',
      confirmText: '现在填写', cancelText: '暂不填写' });
    } catch (e) {
      if (!this._unloaded && session.isCurrent(ticket)) this.setData({ selected: '', errorMessage: '未确认资料填写方式，尚未提交身份' });
      return;
    } finally { this._choosing = false; }
    if (this._unloaded || !session.isCurrent(ticket) || session.authState().accountId !== accountId) return;
    const profileMode = answer && answer.confirm ? 'fill' : 'defer';
    this.setData({ switching: true, errorMessage: '' });
    try {
      const a = session.authState();
      await this.submitInitialIdentity(identity, a.onboardingVersion, profileMode);
      await this.finishInitialSelection(identity, profileMode, ticket);
    } catch (e) {
      if (IDENTITY_RETRYABLE_CODES.includes(e.code) &&
          await this.recoverCommittedSelection(identity, profileMode, ticket)) return;
      if (!this._unloaded && session.authState().accountId === accountId) {
        const requestId = e && typeof e.requestId === 'string' && e.requestId ? '（' + e.requestId + '）' : '';
        const diagnostic = e && typeof e.diagnostic === 'string' && e.diagnostic ? '［' + e.diagnostic + '］' : '';
        this.setData({ switching: false, selected: '', errorMessage: (e.message || '身份提交失败，请重新核对') + requestId + diagnostic });
      }
    } finally {
      if (!this._unloaded && !this._navigated && this.data.switching) {
        this.setData({ switching: false, selected: '', errorMessage: '登录状态已变化，请返回入口重新核对' });
      }
    }
  },
  async onContinue() {
    const identity = this.data.selected;
    if (!identity || this._navigated || this.data.loading || this.data.switching || this.data.errorMessage) return;
    this.setData({ switching: true, errorMessage: '' });
    const ticket = session.capture();
    try {
      let url;
      if (this.data.initial) {
        const a = session.authState();
        await this.submitInitialIdentity(identity, a.onboardingVersion, 'fill');
        if (this._unloaded || !session.isCurrent(ticket)) return;
        url = (await session.continueEntry(() => !this._unloaded)).url;
      } else url = await session.switchAccountIdentity(identity);
      if (!this._unloaded && url) this.enterPage(url);
    } catch (e) {
      if (!this._unloaded && (session.isCurrent(ticket) || e.code !== 'SESSION_CHANGED')) {
        const requestId = e && typeof e.requestId === 'string' && e.requestId ? '（' + e.requestId + '）' : '';
        const diagnostic = e && typeof e.diagnostic === 'string' && e.diagnostic ? '［' + e.diagnostic + '］' : '';
        this.setData({ errorMessage: (e.message || '身份提交失败，请重新核对') + requestId + diagnostic });
      }
    }
    finally { if (!this._unloaded) this.setData({ switching: false }); }
  },
  onReload() { if (!this.data.switching) return this.loadIdentity(); },
  onToLogin() { if (!this.data.switching) nav.returnToEntry(); },
  beforeLeave() { return !this.data.switching; },
  onUnload() { this._unloaded = true; nav.cancelEntryRedirect(this); },
});
