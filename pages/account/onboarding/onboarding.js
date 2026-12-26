'use strict';
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');
const FIELDS = ['displayName', 'shopName', 'shopAddress', 'tenantDisplayName'];
const lengthOf = s => Array.from(String(s).trim()).length;
const sameAccount = (ticket, accountId) => session.capture().generation === ticket.generation && session.authState().accountId === accountId;
const accountStillCurrent = accountId => session.authState().accountId === accountId;
Page({
  data: { loading: true, loaded: false, saving: false, continuing: false, continuationReady: false,
    identity: '', displayName: '', contactPhone: '', shopName: '', shopAddress: '',
    tenantDisplayName: '', errorMessage: '', statusMessage: '', conflict: false, returnIdentity: '', theme: '' },
  onLoad() { return this.loadProfile(false); },
  async loadProfile(discard) {
    if (this._loading || this.data.saving || this.data.continuing) return;
    this._loading = true;
    const ticket = session.capture();
    const accountId = session.authState().accountId;
    this.setData({ loading: true, loaded: false, errorMessage: '' });
    try {
      const v = await session.getEntryOnboarding();
      if (this._unloaded || !session.isCurrent(ticket)) return;
      if (v.nextStep === 'chooseIdentity') { wx.redirectTo({ url: '/pages/account/identity/identity' }); return; }
      if (!['customerProfile', 'ownerProfile'].includes(v.nextStep)) {
        const out = await session.continueEntry(() => !this._unloaded);
        if (!this._unloaded && accountStillCurrent(accountId) && out && out.url &&
            (out.ownerSetup ? session.isCurrent(out.landingTicket) : sameAccount(ticket, accountId))) {
          nav.redirectEntry(this, out.url, detail => this.setData({ loading: false, errorMessage: '页面未打开，请重新核对（' + detail + '）' }));
        }
        return;
      }
      const a = session.authState(), identity = v.selectedIdentity, profile = v.identityProfile || {};
      this._personalVersion = v.personalProfileVersion; this._onboardingVersion = v.onboardingVersion;
      const initial = Object.assign({ displayName: v.personalProfile.displayName, contactPhone: v.personalProfile.contactPhone,
        shopName: '', shopAddress: '', tenantDisplayName: '' }, profile);
      if (discard) session.entryDraft(null);
      const draft = session.entryDraft();
      this._initial = JSON.stringify(FIELDS.map(k => initial[k] || ''));
      this.setData(Object.assign({}, initial, draft || {}, { identity, loading: false, loaded: true, conflict: false,
        continuationReady: false, continuing: false, statusMessage: '',
        returnIdentity: session.entryReturnIdentity() || '', theme: session.themeOf(a.accountId) }));
      this._saveRequest = null;
    } catch (e) { if (!this._unloaded && session.isCurrent(ticket)) this.setData({ loading: false, loaded: false, errorMessage: e.message || '资料读取失败，不能保存空表单' }); }
    finally { this._loading = false; }
  },
  onInput(e) {
    const key = e.currentTarget.dataset.field;
    if (!this.data.loaded || this.data.saving || this.data.continuing || this.data.continuationReady || !FIELDS.includes(key)) return;
    this.setData({ [key]: e.detail.value });
    session.entryDraft(session.pick(this, FIELDS));
  },
  dirty() { return !this.data.continuationReady && this.data.loaded && this._initial !== JSON.stringify(FIELDS.map(k => this.data[k] || '')); },
  async onReload() {
    if (this.data.saving || this.data.continuing) return;
    if (this.dirty() && !await session.confirmLeave(this, true, false)) return;
    return this.loadProfile(true);
  },
  async onSave() {
    if (!this.data.loaded || this.data.saving || this.data.continuing || this.data.continuationReady || this.data.conflict) return;
    const d = this.data, personalProfile = { displayName: d.displayName.trim(), contactPhone: d.contactPhone.trim() };
    let error = '';
    if (lengthOf(personalProfile.displayName) < 1 || lengthOf(personalProfile.displayName) > 50) error = '个人称呼需为 1—50 个字';
    else if (personalProfile.contactPhone && !/^\d{11}$/.test(personalProfile.contactPhone)) error = '联系手机请留空或填写 11 位数字';
    const identityProfile = d.identity === 'user' ? { shopName: d.shopName.trim(), shopAddress: d.shopAddress.trim() } : { tenantDisplayName: d.tenantDisplayName.trim() };
    if (!error && d.identity === 'user' && (lengthOf(identityProfile.shopName) < 1 || lengthOf(identityProfile.shopName) > 30 || lengthOf(identityProfile.shopAddress) > 60)) error = '门店/姓名需 1—30 个字，地址不超过 60 个字';
    if (!error && d.identity === 'owner' && (lengthOf(identityProfile.tenantDisplayName) < 1 || lengthOf(identityProfile.tenantDisplayName) > 50)) error = '代理名称需为 1—50 个字';
    if (error) { this.setData({ errorMessage: error }); return; }
    const fields = { identity: d.identity, personalProfile, identityProfile, expectedPersonalVersion: this._personalVersion, expectedOnboardingVersion: this._onboardingVersion };
    const signature = JSON.stringify(fields);
    if (!this._saveRequest || this._saveRequest.signature !== signature) this._saveRequest = { signature, key: session.requestId() };
    fields.clientRequestId = this._saveRequest.key;
    const ticket = session.capture();
    const accountId = session.authState().accountId;
    session.entryDraft(session.pick(this, FIELDS));
    let saved = false;
    this.setData({ saving: true, errorMessage: '', statusMessage: '', continuationReady: false });
    try {
      await session.saveEntryProfile(fields);
      saved = true;
      if (this._unloaded || !session.isCurrent(ticket)) return;
      session.entryDraft(null);
      this._savedAccount = accountId;
      this.setData({ saving: false, continuationReady: true, statusMessage: '资料已保存，正在建立经营身份…' });
    } catch (e) {
      if (!this._unloaded && session.isCurrent(ticket)) this.setData({ conflict: e.code === 'VERSION_CONFLICT', errorMessage: e.code === 'VERSION_CONFLICT' ? '资料版本已变化。本次输入保留，请明确重新读取后再保存' : (e.message || '保存结果未确认，请核对；不会自动重发') });
    } finally { if (!this._unloaded && sameAccount(ticket, accountId)) this.setData({ saving: false }); }
    if (saved && !this._unloaded && sameAccount(ticket, accountId)) {
      return this.continueSavedProfile(ticket, accountId);
    }
  },
  async continueSavedProfile(ticket, accountId) {
    if (this._unloaded || this._navigated || !this.data.continuationReady || this.data.continuing) return;
    if (!accountId || this._savedAccount !== accountId || !session.isCurrent(ticket)) {
      this.setData({ errorMessage: '账号已变化，请返回入口重新核对' });
      return;
    }
    this.setData({ continuing: true, errorMessage: '', statusMessage: '资料已保存，正在建立经营身份…' });
    try {
      const out = await session.continueEntry(() => !this._unloaded);
      if (this._unloaded || !accountStillCurrent(accountId)) return;
      if (out && (out.error || out.pendingLogin === true && out.deviceResumeEnabled !== true)) {
        this.setData({ errorMessage: ((out.error && out.error.message) || '进入核实未完成') + '；资料已保存，不会重复保存。' });
      } else if (out && out.url && (out.ownerSetup ? session.isCurrent(out.landingTicket) : sameAccount(ticket, accountId))) {
        nav.redirectEntry(this, out.url, detail => this.setData({
          errorMessage: '资料已保存，页面未打开（' + detail + '），请继续建立身份'
        }));
      }
      else this.setData({ statusMessage: '资料已保存，经营身份尚未就绪。请点击“继续建立身份”。' });
    } catch (e) {
      if (!this._unloaded && accountStillCurrent(accountId)) {
        this.setData({ errorMessage: (e.message || '进入核实未完成') + '；资料已保存，不会重复保存。' });
      }
    } finally {
      if (!this._unloaded) this.setData({ continuing: false });
    }
  },
  onContinueSaved() {
    if (!this.data.continuationReady || this.data.saving || this.data.continuing) return;
    return this.continueSavedProfile(session.capture(), session.authState().accountId);
  },
  beforeLeave() { return session.confirmLeave(this, this.dirty(), this.data.saving || this.data.continuing); },
  async onBack() {
    if (!await this.beforeLeave()) return;
    if (this.data.returnIdentity) {
      this.setData({ saving: true });
      try { const url = await session.switchAccountIdentity(this.data.returnIdentity); if (!this._unloaded && url) wx.redirectTo({ url }); }
      catch (e) { if (!this._unloaded) this.setData({ errorMessage: e.message }); }
      finally { if (!this._unloaded) this.setData({ saving: false }); }
    } else nav.returnToEntry();
  },
  onUnload() { this._unloaded = true; nav.cancelEntryRedirect(this); },
});
