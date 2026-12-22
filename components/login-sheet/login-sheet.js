'use strict';
const session = require('../../utils/session-state');
const nav = require('../../utils/nav');
const cloud = require('../../utils/cloud');
const accountEntry = require('../../utils/account-entry');
// 内存频控跨关层/切方式保留，挑战不放入页面 data/草稿/存储。
const codeWindows = new Map();
const phoneOf = value => /^1\d{10}$/.test(String(value || '').trim()) ? '+86' + String(value).trim() : '';
const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
const REGISTRATION_TIMEOUT_MS = 8000;
const REGISTRATION_RETRY_DELAY_MS = 300;
function registrationTimeout(promise, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      const error = new Error('注册配置读取超时');
      error.code = 'RETRYABLE';
      reject(error);
    }, timeoutMs);
    Promise.resolve(promise).then(value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    }, error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    });
  });
}
Component({
  pageLifetimes: {
    show() {
      this.refreshTheme();
      if (this.data.visible && !this._dead) {
        this.bindLayoutListeners();
        this.applyKeyboardLayout();
      }
    },
    hide() {
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowWasShrunk = false;
      if (!this._dead) this.setData({ keyboardHeight: 0 });
    },
  },
  options: { addGlobalClass: true },
  data: { visible: false, mode: 'wechatPhone', phone: '', errorMessage: '', notice: '',
    navigating: false, navigationRetry: false,
    submitting: false, sending: false, retrySeconds: 0, scrollHeight: 560, keyboardHeight: 0,
    termsAvailable: false, consentAccepted: false, secretEpochs: [0], theme: '',
    quickPhoneAvailable: true, smsAvailable: false, quickPhoneBusy: false,
    registrationLoading: false, registrationLoaded: false, registrationFailed: false },
  lifetimes: {
    attached() {
      this._serial = 0;
      this._dead = false;
      this._keyboardRaw = 0;
      this._secrets = { code: '' };
      this._secretEpoch = 0;
      this._windowBaseline = 0;
      this._windowWasShrunk = false;
      this._focusFields = new Set();
      this._keyboardBound = false;
      this._windowResizeBound = false;
      this._layoutAuditTimer = null;
      this._onKeyboardChange = event => this.onKeyboard(event);
      this._onWindowResize = () => this.onWindowResize();
      this.refreshTheme();
    },
    detached() {
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this.close();
      this._dead = true;
    },
  },
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    open(notice) {
      if (this._dead || this.data.visible) return;
      this._serial = (this._serial || 0) + 1; this._navigated = false;
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowBaseline = this.currentWindowHeight() || 700;
      this._windowWasShrunk = false;
      this.clearSecrets();
      this._quickPhoneToken = '';
      this._preservedNotice = String(notice || '');
      this.setData({ visible: true, mode: 'wechatPhone', errorMessage: '', notice: notice || '',
        submitting: !!this._authTransport, quickPhoneBusy: false, consentAccepted: false, termsAvailable: false,
        registrationLoading: true, registrationLoaded: false, registrationFailed: false,
        theme: session.themeOf(session.authState().accountId) });
      this.bindLayoutListeners();
      this.applyKeyboardLayout();
      this.updateCooldown();
      this.loadRegistrationOptions();
      this._timer = setInterval(() => this.updateCooldown(), 1000);
      this.triggerEvent('visibility', { visible: true });
    },
    close() {
      nav.cancelEntryRedirect(this);
      this._navigationTicket = null;
      this._serial = (this._serial || 0) + 1;
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowWasShrunk = false;
      this.clearSecrets();
      this._quickPhoneToken = '';
      this._preservedNotice = '';
      session.cancelAuthentication(this._authTicket); this._authTicket = null;
      clearInterval(this._timer); this._timer = null;
      if (!this._dead) this.setData({ visible: false, navigating: false, navigationRetry: false, errorMessage: '', submitting: false, quickPhoneBusy: false, consentAccepted: false, keyboardHeight: 0 });
      this.triggerEvent('visibility', { visible: false });
    },
    onContainerLeave() { if (this.data.visible) this.close(); },
    stopTouch() {},
    currentWindowHeight() {
      try {
        const info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
        return Math.max(0, Number(info && info.windowHeight) || 0);
      } catch (error) {
        return 0;
      }
    },
    bindLayoutListeners() {
      if (this._dead || typeof wx === 'undefined') return;
      if (!this._keyboardBound && typeof wx.onKeyboardHeightChange === 'function' && typeof wx.offKeyboardHeightChange === 'function') {
        wx.onKeyboardHeightChange(this._onKeyboardChange);
        this._keyboardBound = true;
      }
      if (!this._windowResizeBound && typeof wx.onWindowResize === 'function' && typeof wx.offWindowResize === 'function') {
        wx.onWindowResize(this._onWindowResize);
        this._windowResizeBound = true;
      }
    },
    unbindLayoutListeners() {
      if (typeof wx === 'undefined') return;
      if (this._keyboardBound && typeof wx.offKeyboardHeightChange === 'function') {
        wx.offKeyboardHeightChange(this._onKeyboardChange);
      }
      this._keyboardBound = false;
      if (this._windowResizeBound && typeof wx.offWindowResize === 'function') {
        wx.offWindowResize(this._onWindowResize);
      }
      this._windowResizeBound = false;
    },
    applyKeyboardLayout() {
      if (this._dead) return;
      const current = this.currentWindowHeight();
      if (current > 0 && (!this._windowBaseline || this._keyboardRaw === 0 && current >= this._windowBaseline && this._focusFields.size === 0)) {
        this._windowBaseline = current;
      }
      const baseline = Math.max(100, Number(this._windowBaseline) || current || 700);
      const windowLoss = current > 0 ? Math.max(0, baseline - current) : 0;
      if (windowLoss > 0) this._windowWasShrunk = true;
      const keyboardHeight = Math.max(0, Number(this._keyboardRaw) || 0, windowLoss);
      const viewportHeight = Math.max(100, baseline - keyboardHeight);
      this.setData({
        keyboardHeight,
        scrollHeight: Math.max(100, Math.floor(viewportHeight * 0.85) - 72),
      });
    },
    clearLayoutAudit() {
      if (this._layoutAuditTimer) clearTimeout(this._layoutAuditTimer);
      this._layoutAuditTimer = null;
    },
    onWindowResize() {
      if (this._dead) return;
      const current = this.currentWindowHeight();
      if (this._windowWasShrunk && current > 0 && current >= this._windowBaseline) {
        this._keyboardRaw = 0;
        this._windowWasShrunk = false;
      }
      this.applyKeyboardLayout();
    },
    scheduleLayoutAudit(delay) {
      this.clearLayoutAudit();
      this._layoutAuditTimer = setTimeout(() => {
        this._layoutAuditTimer = null;
        if (this._dead || !this.data.visible) return;
        this.applyKeyboardLayout();
      }, Math.max(0, Number(delay) || 100));
    },
    onInputFocus(event) {
      if (!this._focusFields) this._focusFields = new Set();
      const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field || 'input';
      this._focusFields.add(field);
      this.clearLayoutAudit();
    },
    onInputBlur(event) {
      const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field || 'input';
      if (this._focusFields) this._focusFields.delete(field);
      // blur is only a delayed audit trigger; the global keyboard/window sources remain authoritative.
      this.scheduleLayoutAudit(120);
    },
    measure(keyboard) {
      this._keyboardRaw = Math.max(0, Number(keyboard) || 0);
      this.applyKeyboardLayout();
    },
    onKeyboard(e) {
      if (this._dead || !this.data.visible) return;
      this._keyboardRaw = Math.max(0, Number(e && e.detail && e.detail.height) || 0);
      if (this._keyboardRaw > 0) this.clearLayoutAudit();
      this.applyKeyboardLayout();
    },
    updateCooldown() {
      if (this._dead) return;
      const w = codeWindows.get(phoneOf(this.data.phone));
      this.setData({ retrySeconds: w ? Math.max(0, Math.ceil((w.retryAt - Date.now()) / 1000)) : 0 });
    },
    clearSecrets() {
      this._secrets = { code: '' };
      this._secretEpoch = (this._secretEpoch || 0) + 1;
      if (!this._dead) this.setData({ secretEpochs: [this._secretEpoch] });
    },
    async loadRegistrationOptions(attempt) {
      const serial = this._serial;
      const retryAttempt = Number.isInteger(attempt) ? attempt : 0;
      if (!this.active(serial)) return false;
      this.setData({ registrationLoading: true, registrationLoaded: false, registrationFailed: false,
        notice: this._preservedNotice || '' });
      try {
        const options = await registrationTimeout(accountEntry.getRegistrationOptions(), REGISTRATION_TIMEOUT_MS);
        if (!this.active(serial)) return;
        this._registrationOptions = options;
        const available = options.terms && options.terms.available === true;
        const smsAvailable = !!(options.methods && options.methods.phoneCode && options.methods.phoneCode.available);
        const quickAvailable = !!(options.methods && options.methods.wechatPhone && options.methods.wechatPhone.available);
        this.setData({ termsAvailable: available,
          quickPhoneAvailable: quickAvailable, smsAvailable,
          mode: quickAvailable ? 'wechatPhone' : smsAvailable ? 'sms' : 'wechatPhone',
          registrationLoading: false, registrationLoaded: true, registrationFailed: false,
          notice: available ? (this._preservedNotice || '') : '正式服务条款暂不可用；已有账号仍可登录' });
        return true;
      } catch (error) {
        if (!this.active(serial)) return;
        const retryable = !!error && ['NETWORK_ERROR', 'RETRYABLE', 'SERVICE_UNAVAILABLE'].includes(error.code);
        if (retryAttempt < 1 && retryable) {
          await new Promise(resolve => setTimeout(resolve, REGISTRATION_RETRY_DELAY_MS));
          if (this.active(serial)) return this.loadRegistrationOptions(retryAttempt + 1);
          return false;
        }
        this._registrationOptions = null;
        const requestId = error && typeof error.requestId === 'string' && error.requestId ? error.requestId : '';
        this.setData({ termsAvailable: false,
          registrationLoading: false, registrationLoaded: false, registrationFailed: true,
          notice: requestId ? '注册配置读取失败（' + requestId + '），请点击重试'
            : error && error.code === 'CONTRACT_MISSING' ? '注册配置暂不可用，请点击重试；已有账号仍可登录'
              : '注册配置读取失败，请点击重试；已有账号仍可登录' });
        return false;
      }
    },
    retryRegistrationOptions() { return this.loadRegistrationOptions(0); },
    onPhoneInput(e) { if (this.data.submitting || this.data.sending) return; this.setData({ phone: e.detail.value, errorMessage: '', notice: '' }); this.updateCooldown(); },
    onCodeInput(e) { if (!this.data.submitting) this._secrets.code = String(e.detail.value || ''); },
    onConsent(e) {
      const values = e && e.detail && e.detail.value;
      this.setData({ consentAccepted: Array.isArray(values) && values.includes('accepted') });
    },
    setMode(mode) {
      if (!['wechatPhone', 'sms'].includes(mode) || mode === this.data.mode) return;
      if (mode === 'wechatPhone' && !this.data.quickPhoneAvailable) {
        this.setData({ errorMessage: '手机号快捷验证暂不可用，请切换短信验证' });
        return;
      }
      if (mode === 'sms' && !this.data.smsAvailable) {
        this.setData({ errorMessage: '手机号验证码服务尚未开放' });
        return;
      }
      this._serial = (this._serial || 0) + 1;
      session.cancelAuthentication(this._authTicket); this._authTicket = null;
      this._focusFields = new Set();
      this.clearSecrets();
      this.setData({ mode, errorMessage: '', submitting: !!this._authTransport });
      this.scheduleLayoutAudit(100);
      this.updateCooldown();
    },
    onMode(e) { this.setMode(e.currentTarget.dataset.mode); },
    async onQuickPhone(e) {
      if (this.data.navigating || this.data.navigationRetry) return;
      if (!this.data.visible || this.data.submitting || this.data.sending || this._authTransport) return;
      if (!this.data.quickPhoneAvailable) {
        this.setData({ errorMessage: '微信手机号授权暂不可用，请切换短信验证' });
        return;
      }
      if (!this.data.termsAvailable || !this.data.consentAccepted) {
        this.setData({ errorMessage: '请先勾选并同意服务条款与隐私政策，再授权手机号' });
        return;
      }
      const detail = e && e.detail || {};
      if (Number(detail.errno) === 1400001) {
        this.setData({ errorMessage: '手机号快捷验证额度已用尽，请切换验证码登录' });
        return;
      }
      const token = String(detail.code || '');
      if (!token) {
        this.setData({ errorMessage: '未获得手机号授权，可切换验证码登录' });
        return;
      }
      this._quickPhoneToken = token;
      this.setData({ quickPhoneBusy: true });
      await this.onSubmit('wechatPhone');
    },
    async onSendCode() {
      if (!this.data.visible || this.data.sending || this.data.submitting) return;
      const phoneE164 = phoneOf(this.data.phone), serial = this._serial;
      this.updateCooldown();
      if (!phoneE164) { this.setData({ errorMessage: '请输入 11 位手机号' }); return; }
      if (this.data.retrySeconds) return;
      this.setData({ sending: true, errorMessage: '', notice: '' });
      try {
        const r = await cloud.call('authAccount', { schemaVersion: 2, action: 'sendCode', phoneE164, purpose: 'entry', clientRequestId: session.requestId() });
        if (!r || typeof r.challengeId !== 'string' || !r.challengeId || !Number.isSafeInteger(r.retryAfterSeconds) || r.retryAfterSeconds < 1) throw Object.assign(new Error('短信服务响应不完整，暂不可用'), { code: 'CONTRACT_MISSING' });
        // 实际发送已发生，关闭不能撤销供应商请求；只保留内存倒计时。
        codeWindows.set(phoneE164, { challengeId: r.challengeId, retryAt: Date.now() + r.retryAfterSeconds * 1000 });
        if (this.active(serial)) this.setData({ notice: '验证码已发送，请查收' });
      } catch (e) {
        if (Number.isSafeInteger(e.retryAfterSeconds) && e.retryAfterSeconds > 0) codeWindows.set(phoneE164, { retryAt: Date.now() + e.retryAfterSeconds * 1000 });
        if (this.active(serial)) this.setData({ errorMessage: this.errorText(e, '验证码未发送，请稍后重试') });
      } finally {
        if (!this._dead) { this.setData({ sending: false }); this.updateCooldown(); }
      }
    },
    async onSubmit(forcedMode) {
      if (this.data.navigating || this.data.navigationRetry) return;
      if (!this.data.visible || this.data.submitting || this.data.sending || this._authTransport) return;
      const mode = typeof forcedMode === 'string' ? forcedMode : this.data.mode, phoneE164 = phoneOf(this.data.phone), code = this._secrets.code || '';
      if (!['wechatPhone', 'sms'].includes(mode)) { this.setData({ errorMessage: '请选择手机号登录方式' }); return; }
      const registrationConsent = this.data.consentAccepted && this._registrationOptions && this._registrationOptions.terms &&
        this._registrationOptions.terms.available === true
        ? { termsVersion: this._registrationOptions.terms.termsVersion, privacyVersion: this._registrationOptions.terms.privacyVersion }
        : undefined;
      let action = 'loginOrRegister';
      let fields = {
        method: mode === 'sms' ? 'phoneCode' : mode,
        entryRevision: accountEntry.REVISION,
        clientRequestId: session.requestId(),
      };
      if (registrationConsent) fields.registrationConsent = registrationConsent;
      if (mode === 'wechatPhone') {
        if (!this._quickPhoneToken) { this.setData({ errorMessage: '请先授权微信手机号' }); return; }
        fields.phoneToken = this._quickPhoneToken;
      } else if (mode === 'sms') {
        if (!phoneE164) { this.clearSecrets(); this.setData({ errorMessage: '请输入 11 位手机号' }); return; }
        const w = codeWindows.get(phoneE164);
        if (!w || !w.challengeId || !/^\d{6}$/.test(code)) { this.clearSecrets(); this.setData({ errorMessage: '请先获取验证码并输入 6 位验证码' }); return; }
        Object.assign(fields, { phoneE164, challengeId: w.challengeId, code });
      }
      const serial = this._serial;
      this._authTransport = true;
      this.clearSecrets();
      this.setData({ submitting: true, errorMessage: '' });
      try {
        const pending = session.authenticate(action, fields, {
          isActive: () => this.active(serial),
          entryPhoneE164: mode === 'sms' ? phoneE164 : '',
        });
        this._authTicket = session.capture();
        const epoch = this._authTicket.generation;
        const outcome = await pending;
        if (!this.active(serial) || session.capture().generation !== epoch) return;
        this._authTicket = null;
        if (outcome.needsRegistration) { this.setData({ errorMessage: '当前服务暂不支持此入口，请稍后重试' }); return; }
        this.showOutcome(outcome);
      } catch (e) {
        if (this.active(serial) && e.code !== 'SESSION_CHANGED') {
          this.setData({ errorMessage: mode === 'wechatPhone' && e.code === 'SERVICE_UNAVAILABLE'
            ? '微信手机号授权服务暂未就绪，请切换短信验证'
            : this.errorText(e, '验证失败，请重试') });
        }
      } finally {
        this._authTransport = false;
        this._quickPhoneToken = '';
        if (this.active(serial)) this.setData({ submitting: false, quickPhoneBusy: false });
        else if (!this._dead && this.data.visible) this.setData({ submitting: false, quickPhoneBusy: false });
      }
    },
    active(serial) { return !this._dead && this.data.visible && this._serial === serial; },
    errorText(e, fallback) {
      if (['INVALID_PARAM', 'CONTRACT_MISSING', 'SERVICE_UNAVAILABLE'].includes(e.code)) return '当前服务暂不可用，请稍后重试；不会自动创建或切换账号';
      if (['REGISTRATION_UNAVAILABLE', 'CONSENT_REQUIRED'].includes(e.code)) return '新账号暂不可用：正式服务条款及隐私政策未配置或未同意；已有账号仍可验证登录';
      if (e.code === 'UPGRADE_REQUIRED') return '当前入口已升级，请关闭后重新打开';
      if (e.code === 'LOGIN_FAILED' || e.code === 'AUTH_FAILED') return '身份验证未通过，请重新授权或获取验证码';
      if (e.code === 'AUTH_RESULT_UNKNOWN') return '认证结果尚未确认，请重新验证；本次不会自动重发';
      return accountEntry.errorText(e, fallback);
    },
    showOutcome(outcome) {
      this.clearSecrets();
      this.setData({ notice: outcome && outcome.pendingLogin ? '本次已登录，下次自动登录尚未启用' : '',
        errorMessage: outcome && outcome.error ? outcome.error.message : '' });
      if (outcome && outcome.url && !this._navigated) {
        let currentUrl = '';
        try {
          const pages = getCurrentPages();
          const current = pages && pages[pages.length - 1];
          currentUrl = current && current.route ? '/' + current.route : '';
        } catch (error) { /* Unknown page stack falls through to normal routing. */ }
        if (currentUrl === outcome.url) { this.close(); return; }
        this._navigationTicket = session.capture();
        this.setData({ navigating: true, navigationRetry: false });
        nav.redirectEntry(this, outcome.url, () => {
          this.setData({ navigating: false, navigationRetry: true });
        });
      }
    },
    async onRetryNavigation() {
      const serial = this._serial;
      if (!this.active(serial) || !this.data.navigationRetry || this.data.navigating) return;
      const ticket = this._navigationTicket;
      this.setData({ navigating: true, navigationRetry: false });
      try {
        if (session.isCurrent(ticket) && session.authState().sessionToken) {
          const result = await session.ensureContext({ retry: true });
          if (!this.active(serial)) return;
          if (session.isCurrent(ticket) && result && result.url) {
            this.showOutcome(result);
            return;
          }
        }
      } catch (_) { /* 旧会话不可用时，不重放手机号凭据。 */ }
      if (this.active(serial)) {
        this._navigationTicket = null;
        this.setData({ navigating: false, errorMessage: '无法继续当前登录，请重新验证' });
      }
    },
    onTerms() { this.setData({ errorMessage: '正式服务条款及隐私政策未配置，新账号暂不可用；未记录任何同意' }); },
  },
});
