/**
 * P-fuel：加油申报（user；主导航「加油」）。
 * JADE-V2-A04：元/升当次切换 + 选一张券 + oilRequest.createV2。
 * 只有服务端提交成功才显示预留（CPN-05）；失败保留全部输入；clientRequestId 会话内固定，
 * 失败/超时重试同 key（幂等）；升申报可选券、完成时服务端按真实金额强校验。
 * 接口缺口（已按 §10 报 X）：用户读链未下发 requestUnit/requestedAmountCents/couponState，
 * 「最近一单」对缺失数量如实不显示（不伪造）。
 */
const { call, toastError } = require('../../../utils/cloud');
const { formatNumber, formatDateTime } = require('../../../utils/format');
const CONFIG = require('../../../utils/config');
const session = require('../../../utils/session-state');
const swipe = require('../../../utils/swipe');
const cache = require('../../../utils/cache');
const nav = require('../../../utils/nav');
const debtGuard = require('../../../utils/debt-guard');
const tenantDisplay = require('../../../utils/tenant-display');
const VIEW_ROUTE = '/pages/user/request/request';
const emptyForm = () => ({ amount: '', expectAt: '', remark: '' });
const CENTS_MAX = 100000000; // 1,000,000 元（与旧 MONEY_MAX 同口径）
const LITRES_MAX = 10000;

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('fq' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function showModal(options) {
  return new Promise(function (resolve) {
    wx.showModal(Object.assign({}, options, {
      success: function (res) { resolve(res || {}); },
      fail: function () { resolve({ confirm: false, cancel: true }); },
    }));
  });
}

/** 元输入（最多两位小数）→ 整数分；非法/超限返回 null。 */
function parseYuanToCents(text) {
  const s = String(text == null ? '' : text).trim();
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(s)) return null;
  const parts = s.split('.');
  const cents = Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
  return Number.isSafeInteger(cents) && cents > 0 && cents <= CENTS_MAX ? cents : null;
}

/** 升输入（最多三位小数）→ number；非法/超限返回 null。 */
function parseLitres(text) {
  const s = String(text == null ? '' : text).trim();
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n <= LITRES_MAX ? n : null;
}

function entryTarget(auth) {
  const a = auth || {};
  if (a.entryFoundation) {
    if (a.nextStep === 'registerAccount') return '/pages/account/register/register';
    if (a.nextStep === 'chooseIdentity') return '/pages/account/identity/identity';
    if (a.nextStep === 'customerProfile' || a.nextStep === 'ownerProfile') return '/pages/account/onboarding/onboarding';
    if (a.nextStep === 'bindAgent') return '/pages/account/bind/bind';
    if (a.nextStep === 'activateOwner') return '/pages/account/activation/activation';
  }
  if (a.routeState === 'needsBinding') return '/pages/account/bind/bind';
  if (a.routeState === 'needsActivation') return '/pages/account/activation/activation';
  return '';
}

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: { loading: true, identityReady: false, errorMessage: '', form: emptyForm(), unit: 'yuan', unitOn: { yuan: true, litre: false }, coupon: null, submitting: false,
    submittedWithoutId: false, oilEstimate: null, debtText: '', agentName: '', attributionText: '', profileName: '', navRole: '', navActive: 'fuel',
    latestState: 'loading', latest: null, latestError: '', quantityLong: false, reentryText: '重新进入', sheetOpen: false, ownerBrowse: false },
  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Number(saved.scrollTop) || 0;
    this._unwatch = session.watchPage(this, () => {
      this._debtSeq = (this._debtSeq || 0) + 1;
      this._latestSeq = (this._latestSeq || 0) + 1;
      this.setData({ loading: false, identityReady: false, navRole: '', agentName: '', attributionText: '',
        oilEstimate: null, debtText: '', profileName: '', latest: null, latestState: 'unavailable', latestError: '', form: emptyForm(), coupon: null, submitting: false, submittedWithoutId: false,
        quantityLong: false, errorMessage: '身份或归属已变化，请重新进入', reentryText: '重新进入' });
      this._reqId = '';
    });
    return this.restoreIdentity();
  },
  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, browseMode: session.isBrowsing(), navRole: ready || session.isBrowsing() ? 'user' : '', agentName: session.agentName(),
      attributionText: session.agentName(), profileName: ready && getApp().globalData.profile ? getApp().globalData.profile.nick_name || '' : '', loading: false,
      ownerBrowse: session.isBrowsing() && session.authState().nextIdentity === 'owner',
      errorMessage: ready ? '' : session.isBrowsing() ? '绑定后才能申报' : '请先确认用户身份后再申请',
      reentryText: session.isBrowsing() ? '去绑定代理' : '重新进入' });
    return ready;
  },
  onSessionReady() { return this.restoreIdentity(); },
  onOpenActivation() { wx.navigateTo({ url: '/pages/account/activation/activation' }); },
  async restoreIdentity() {
    if (this._restoreFlight) return this._restoreFlight;
    const ticket = session.capture();
    const current = () => !this._unloaded && session.capture().generation === ticket.generation;
    this.setData({ loading: true, errorMessage: '' });
    this._restoreFlight = (async () => {
      try {
        if (session.userReady() || session.isBrowsing()) {
          const ready = this.refreshIdentity();
          if (ready) await Promise.all([this.loadSettings(), this.loadDebt(), this.loadLatest()]);
          return ready;
        }
        const direct = entryTarget(session.authState());
        if (direct && direct !== VIEW_ROUTE) {
          if (current()) { this._leaving = true; wx.redirectTo({ url: direct }); }
          return false;
        }
        const out = await session.ensureContext({ retry: true });
        if (!current()) return false;
        const target = out && out.url || entryTarget(session.authState());
        if (target === '/pages/account/bind/bind' && out && out.contextReady && session.authState().routeState === 'needsBinding') {
          session.browseUnbound();
          this.refreshIdentity();
          return false;
        }
        if (target && target !== VIEW_ROUTE && !session.isBrowsing()) {
          this._leaving = true;
          wx.redirectTo({ url: target });
          return false;
        }
        const ready = this.refreshIdentity();
        if (ready) await Promise.all([this.loadSettings(), this.loadDebt(), this.loadLatest()]);
        else if (!this._leaving) this.setData({ loading: false, errorMessage: '登录状态已失效，请登录后继续', reentryText: '登录' });
        return ready;
      } catch (error) {
        if (current() && !this._leaving) {
          this.setData({ loading: false, identityReady: false, errorMessage: error && error.message || '登录状态暂时无法恢复，请重试', reentryText: '重新进入' });
        }
        return false;
      } finally {
        this._restoreFlight = null;
      }
    })();
    return this._restoreFlight;
  },
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this.refreshIdentity();
    this.refreshAgentDisplay();
    const debtReminder = typeof this.selectComponent === 'function' ? this.selectComponent('#debt-reminder') : null;
    if (debtReminder && session.userReady()) Promise.resolve(debtReminder.maybeShowDaily()).catch(() => null);
    if (this.firstShow === undefined) { this.firstShow = false; return; }
    if (this.data.identityReady) return Promise.all([this.loadDebt(), this.loadLatest()]);
    return this.restoreIdentity();
  },
  async refreshAgentDisplay() {
    const ticket = session.capture();
    const name = await tenantDisplay.resolve(session.agentName()).catch(function () { return session.agentName(); });
    if (!session.alive(this, ticket)) return;
    this.setData({ agentName: name || session.agentName(), attributionText: name || session.agentName() });
  },
  onReady() { session.restorePageScroll(this.pageScrollTop); },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  saveViewState() { session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) }); },
  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._unloaded = true; if (this._unwatch) this._unwatch(); },
  beforeLeave() {
    const sheet = typeof this.selectComponent === 'function' && this.selectComponent('#login-sheet');
    if (sheet && this.data.sheetOpen) { sheet.close(); return false; }
    const dirty = Object.values(this.data.form).some(v => String(v).trim()) || !!this.data.coupon;
    return session.confirmLeave(this, dirty, this.data.submitting);
  },
  onTouchStart(e) { this.swipeTracker = swipe.createTracker(); swipe.touchStart(this.swipeTracker, e); },
  onTouchEnd(e) { return swipe.navigate(this, swipe.touchEnd(this.swipeTracker, e, this.data.navActive)); },
  async onEnter() {
    if (this._entering || this.data.submitting) return;
    this._entering = true;
    try {
      if (session.userReady()) { await this.restoreIdentity(); return; }
      if (session.isBrowsing()) {
        this._leaving = true;
        const target = session.authState().nextIdentity === 'owner' ? '/pages/account/activation/activation' : '/pages/account/bind/bind';
        wx.redirectTo({ url: target });
        return;
      }
      const direct = entryTarget(session.authState());
      if (direct && direct !== VIEW_ROUTE) { this._leaving = true; wx.redirectTo({ url: direct }); return; }
      const restored = await this.restoreIdentity();
      if (restored || this._leaving || this._unloaded) return;
      this.openLogin();
    } finally {
      this._entering = false;
    }
  },
  openLogin(notice) {
    const sheet = typeof this.selectComponent === 'function' && this.selectComponent('#login-sheet');
    if (sheet) { sheet.open(notice); return; }
    nav.entryBridge(this, { reason: 'expired' });
  },
  onSheetVisibility(event) {
    if (this._unloaded) return;
    const visible = !!(event && event.detail && event.detail.visible);
    this.setData({ sheetOpen: visible });
    if (!visible && session.userReady()) return this.restoreIdentity();
  },
  onViewProgress() { return swipe.navigate(this, { targetKey: 'progress', url: '/pages/user/progress/progress' }); },

  /** 租户默认单位（UNT-01）：读取失败保持「元」默认；只影响本页当次初始值。 */
  async loadSettings() {
    if (!session.userReady()) return;
    try {
      const auth = session.authState() || {};
      const data = await call('tenantSettings', { action: 'get', schemaVersion: 2, contextToken: auth.contextToken });
      if (data && data.defaultRequestUnit === 'litre' && this.data.unit === 'yuan'
        && !Object.values(this.data.form).some(v => String(v).trim())) {
        this.setData({ unit: 'litre', unitOn: { yuan: false, litre: true } });
      }
    } catch (err) { /* 读取失败保持默认「元」 */ }
  },

  /** 当次单位切换（只改当次；切换即清空未提交数量，避免量纲误读）。 */
  onUnitTap(e) {
    const unit = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.unit) || '');
    if (['yuan', 'litre'].indexOf(unit) === -1 || unit === this.data.unit || this.data.submitting) return;
    this.setData({
      unit: unit,
      unitOn: { yuan: unit === 'yuan', litre: unit === 'litre' },
      'form.amount': '',
      quantityLong: false,
    });
    wx.showToast({ title: unit === 'yuan' ? '本次按金额（元）申报' : '本次按升申报', icon: 'none' });
  },
  async loadLatest() {
    if (!session.userReady()) return;
    const ticket = session.capture();
    const seq = this._latestSeq = (this._latestSeq || 0) + 1;
    this.setData({ latestState: 'loading', latestError: '' });
    try {
      const pages = await Promise.all(['current', 'history'].map(section =>
        call('oilRequest', { action: 'listMine', section, pageSize: 1, cursor: null }).then(data => {
          const allowed = section === 'current' ? [CONFIG.REQUEST_STATUS.PENDING, CONFIG.REQUEST_STATUS.ACCEPTED]
            : [CONFIG.REQUEST_STATUS.DONE, CONFIG.REQUEST_STATUS.CANCELLED, CONFIG.REQUEST_STATUS.TERMINATED];
          if (!data || data.schemaVersion !== 1 || data.section !== section || !Array.isArray(data.list) || data.list.length > 1
            || typeof data.hasMore !== 'boolean' || (data.hasMore ? !data.list.length || typeof data.nextCursor !== 'string' || !data.nextCursor : data.nextCursor !== null)
            || data.list.some(item => !item || typeof item._id !== 'string' || !item._id || !allowed.includes(item.status)
              || (item.amount !== undefined && item.amount !== null
                && (!Number.isFinite(Number(item.amount)) || !(Number(item.amount) > 0)))
              || item.created_at === null || item.created_at === undefined
              || !['number', 'string'].includes(typeof item.created_at) && !(item.created_at instanceof Date)
              || !Number.isFinite(new Date(item.created_at).getTime()))) throw new Error('最近一单格式异常，请重试');
          return data.list[0] || null;
        })));
      if (!session.alive(this, ticket) || seq !== this._latestSeq) return;
      // 仅比较两区首项，按云端created_at/_id降序；不把旧list20条当完整历史。
      const latest = pages.filter(Boolean).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        || (a._id < b._id ? 1 : a._id > b._id ? -1 : 0))[0];
      this.setData({ latestState: latest ? 'ready' : 'empty', latestError: '', latest: latest
        ? {
          _id: latest._id,
          amountText: latest.amount !== undefined && latest.amount !== null ? formatNumber(latest.amount) : '',
          dateText: formatDateTime(latest.created_at).slice(0, 10),
        } : null });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._latestSeq) return;
      if (err.code === 'FORBIDDEN') { session.updateSession({}); return; }
      this.setData({ latestState: 'error', latestError: err.message || '最近一单未能加载，请重试' });
    }
  },
  async loadDebt() {
    if (!session.userReady()) return;
    const ticket = session.capture();
    const seq = this._debtSeq = (this._debtSeq || 0) + 1;
    try {
      // 随欠款摘要读取本人估算，不向前端返回订单历史。
      const auth = (typeof getApp === 'function' && getApp().globalData && getApp().globalData.auth) || {};
      const data = await call('oilRecord', {
        action: 'mySummary', includeOilEstimate: true,
        schemaVersion: 2,
        contextToken: auth.contextToken,
      });
      const cents = data && Number(data.outstandingCents);
      if (session.alive(this, ticket) && seq === this._debtSeq) {
        if (!data || data.contractRevision !== '2.2' || !Number.isSafeInteger(cents) || cents < 0) {
          this.setData({ debtText: '', oilEstimate: null });
        } else {
          this.setData({ oilEstimate: data.oilEstimate || null, debtText: cents > 0 ? formatNumber(cents / 100) : '' });
        }
      }
    } catch (err) {
      if (session.alive(this, ticket) && seq === this._debtSeq) this.setData({ debtText: '', oilEstimate: null });
    }
  },
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (this.data.submitting || !['amount', 'expectAt', 'remark'].includes(field)) return;
    const value = e.detail.value;
    const patch = { ['form.' + field]: value };
    if (field === 'amount') patch.quantityLong = String(value == null ? '' : value).trim().length >= 10;
    this.setData(patch);
  },

  /** 选券入口：yuan 且已有金额时带当次分；升申报也可选（完成时服务端强校验）。 */
  onOpenCoupons() {
    if (session.requireBinding()) return;
    if (this.data.submitting) return;
    let amountCents = 0;
    if (this.data.unit === 'yuan') amountCents = parseYuanToCents(this.data.form.amount) || 0;
    wx.navigateTo({ url: '/pages/user/coupons/coupons?mode=choose&amountCents=' + encodeURIComponent(amountCents) });
  },

  /** 选券页返回时回填（本页实例在栈内，返回保留草稿）。 */
  setCouponSelection(payload) {
    if (!payload) {
      this.setData({ coupon: null });
      wx.showToast({ title: '已取消选券', icon: 'none' });
      return;
    }
    if (typeof payload.couponId !== 'string' || !payload.couponId) return;
    this.setData({ coupon: { couponId: payload.couponId, faceText: payload.faceText || '' } });
    wx.showToast({ title: '已选择代金券 ' + (payload.faceText || ''), icon: 'none' });
  },

  onClearCoupon() {
    if (this.data.submitting) return;
    this.setData({ coupon: null });
  },
  async onSubmit() {
    if (session.requireBinding()) return;
    if (this.data.submitting || this.data.submittedWithoutId) return;
    const form = Object.assign({}, this.data.form);
    const isYuan = this.data.unit === 'yuan';
    const cents = isYuan ? parseYuanToCents(form.amount) : null;
    const litres = isYuan ? null : parseLitres(form.amount);
    if (isYuan && cents === null) { wx.showToast({ title: '请填写申报数量', icon: 'none' }); return; }
    if (!isYuan && litres === null) { wx.showToast({ title: '请填写申报数量', icon: 'none' }); return; }
    if (!this.data.identityReady || !session.userReady()) { wx.showToast({ title: '请先确认用户身份', icon: 'none' }); return; }
    if (typeof this.selectComponent === 'function') {
      let debtCheck;
      try {
        debtCheck = await debtGuard.checkForSubmit();
        if (!debtCheck || !debtCheck.summary) throw new Error('欠款状态响应不完整，请重试');
        if (debtCheck.action !== 'continue') {
          const debtReminder = this.selectComponent('#debt-reminder');
          if (debtReminder && typeof debtReminder.applyDecision === 'function') {
            debtCheck = await debtReminder.applyDecision(debtCheck.summary);
          } else {
            const debt = Number(debtCheck.summary.outstandingCents);
            const amount = '¥' + (debt / 100).toFixed(2).replace(/\.?0+$/, '');
            if (debtCheck.action === 'blocked') {
              await showModal({
                title: '暂不能提交新申报',
                content: '当前累计欠款 ' + amount + ' 已达到限制，请联系管理结清后再申报。',
                showCancel: false,
                confirmText: '知道了',
              });
            } else {
              const answer = await showModal({
                title: '欠款提醒',
                content: '当前累计欠款 ' + amount + ' 已超过提醒线，建议先联系管理核对。',
                cancelText: '返回填写',
                confirmText: '继续申报',
              });
              debtCheck = { action: answer.confirm ? 'continue' : 'review', summary: debtCheck.summary };
            }
          }
        }
        if (!debtCheck || debtCheck.action !== 'continue') return;
      } catch (err) {
        wx.showToast({ title: (err && err.message) || '欠款状态读取失败，请重试', icon: 'none' });
        return;
      }
    }
    if (!this._reqId) this._reqId = newReqId();
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '' });
    try {
      const auth = session.authState() || {};
      const couponId = this.data.coupon ? this.data.coupon.couponId : '';
      const data = isYuan
        ? await call('oilRequest', {
          action: 'createV2', schemaVersion: 2, contextToken: auth.contextToken,
          requestUnit: 'yuan', requestedAmountCents: cents,
          expectAt: form.expectAt, remark: form.remark, couponId: couponId,
          clientRequestId: this._reqId,
        })
        : await call('oilRequest', {
          action: 'createV2', schemaVersion: 2, contextToken: auth.contextToken,
          requestUnit: 'litre', requestedLitres: litres,
          expectAt: form.expectAt, remark: form.remark, couponId: couponId,
          clientRequestId: this._reqId,
        });
      if (!session.alive(this, ticket)) return;
      ['request', 'progress', 'summary', 'ledger'].forEach(cache.markDirty);
      const id = data && typeof data.orderId === 'string' ? data.orderId : '';
      if (!id) {
        this.setData({ submittedWithoutId: true, errorMessage: '已提交，但未收到订单标识。请到进展页核对，勿重复提交。' }); return;
      }
      // 只有服务端确认的预留才显示预留（CPN-05）。
      const reserved = data.couponState === 'reserved';
      wx.showToast({ title: reserved ? '已提交，代金券已预留' : '已提交', icon: 'success' });
      this._reqId = '';
      this.setData({ form: emptyForm(), coupon: null, quantityLong: false });
      wx.redirectTo({ url: '/pages/user/progress/progress?id=' + encodeURIComponent(id),
        fail: () => { if (session.alive(this, ticket)) this.setData({ submittedWithoutId: true, errorMessage: '已提交，请从进展页查看，勿重复提交。' }); } });
    } catch (err) {
      if (session.alive(this, ticket)) {
        if (err && err.code === 'PROFILE_REQUIRED') {
          wx.showModal({ title: '请先完善资料', content: '提交用油申请前需要补齐个人称呼和门店资料。', confirmText: '去补资料', success: r => { if (r.confirm) wx.navigateTo({ url: '/pages/common/profile/profile?required=1' }); } });
          return;
        }
        this.setData({ errorMessage: err.message || '提交失败，请重试' });
        wx.showToast({ title: err.message || '提交失败，请重试', icon: 'none' });
      }
    } finally { if (session.alive(this, ticket)) this.setData({ submitting: false }); }
  },
});
