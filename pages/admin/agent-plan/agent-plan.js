'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const theme = require('../../../utils/jade-theme');

const { names, displayPlan } = require('../../../utils/membership-display');

const PAID_PLANS = Object.freeze([
  { planCode: 'premium', planName: names.premium, priceText: '月卡 · 50 元 / 30 天', memberLimit: 100, blurb: '适合稳定增长的代理团队' },
  { planCode: 'supreme', planName: names.supreme, priceText: '月卡 · 100 元 / 30 天', memberLimit: 1000, blurb: '适合大团队与多员工协作' },
]);

const termNames = { month: '月卡', quarter: '季卡', year: '年卡' };

function cardViews(cards, plan) {
  return PAID_PLANS.map(tier => {
    const renewing = !!plan && plan.planCode === tier.planCode;
    const options = cards.filter(c => c.planCode === tier.planCode && termNames[c.term] &&
      Number.isSafeInteger(c.priceCents) && c.priceCents > 0 && Number.isSafeInteger(c.durationDays) && c.durationDays > 0)
      .map(c => ({
        term: c.term, key: tier.planCode + '_' + c.term, durationDays: c.durationDays, priceCents: c.priceCents,
        label: termNames[c.term] + ' · ' + c.priceCents / 100 + ' 元 / ' + c.durationDays + ' 天',
      }));
    return { ...tier, options, renewing };
  });
}

function compareVersion(left, right) {
  const a = String(left || '').split('.');
  const b = String(right || '').split('.');
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const av = parseInt(a[i] || '0', 10);
    const bv = parseInt(b[i] || '0', 10);
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
}

function systemInfo() {
  try { return wx.getSystemInfoSync(); } catch (_) { return {}; }
}

function paymentSupported() {
  const sys = systemInfo();
  const apiSupported = compareVersion(sys.SDKVersion, '2.19.2') >= 0 ||
    typeof wx.canIUse === 'function' && wx.canIUse('requestVirtualPayment');
  const iosReady = String(sys.platform || '').toLowerCase() !== 'ios' ||
    compareVersion(sys.version, '8.0.68') >= 0;
  const available = apiSupported && typeof wx.requestVirtualPayment === 'function';
  return { ok: available && iosReady, reason: !available ? '当前微信版本不支持虚拟支付，请升级后再试' : (!iosReady ? 'iOS 需微信 8.0.68 及以上版本' : '') };
}

function loginCode() {
  return new Promise(function (resolve, reject) {
    wx.login({
      timeout: 8000,
      success(res) {
        if (res && res.code) resolve(String(res.code));
        else reject(Object.assign(new Error('微信登录凭证获取失败'), { code: 'LOGIN_CODE_FAILED' }));
      },
      fail() { reject(Object.assign(new Error('微信登录凭证获取失败'), { code: 'LOGIN_CODE_FAILED' })); },
    });
  });
}

function requestReminder(templateId) {
  return new Promise(function (resolve) {
    if (typeof wx.requestSubscribeMessage !== 'function') return resolve('failed');
    try {
      wx.requestSubscribeMessage({
        tmplIds: [templateId],
        success(result) { resolve(result && result[templateId] === 'accept' ? 'accepted' : 'declined'); },
        fail() { resolve('failed'); },
      });
    } catch (_) { resolve('failed'); }
  });
}

function requestVirtualPayment(payData, onPaid) {
  return new Promise(function (resolve, reject) {
    wx.requestVirtualPayment(Object.assign({}, payData, {
      success() {
        // 在支付回调内发起授权，查单不等待订阅结果。
        try { onPaid(); } finally { resolve(); }
      },
      fail(err) {
        const error = Object.assign(new Error('支付未完成'), {
          code: err && Number(err.errCode) === -2 ? 'PAYMENT_CANCELLED' : 'PAYMENT_FAILED',
          upstreamCode: err && Number(err.errCode) || 0,
        });
        reject(error);
      },
    }));
  });
}

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function friendlyPaymentError(err) {
  if (!err) return '支付暂时不可用';
  if (err.code === 'PAYMENT_NOT_ENABLED') return '会员支付尚未完成平台配置';
  if (err.code === 'PAYMENT_MISMATCH') return '支付金额或商品校验失败，会员未变更';
  if (err.code === 'PLAN_CAPACITY_TOO_LOW') return '当前成员数超过目标额度，不能降级';
  if (err.code === 'SERVICE_UNAVAILABLE' || err.code === 'RETRYABLE') return '支付状态暂时无法确认，请稍后刷新';
  return err.message || '支付暂时不可用';
}

// 只保存本账号、当前代理的待确认订单号，不保存登录凭证和调起参数。
function pendingKey() {
  const auth = session.authState();
  const tenant = auth.tenant || {};
  return auth.accountId ? 'membership.pending.' + auth.accountId + '.' + (tenant.tenantId || '') : '';
}

Page({
  data: {
    nightClass: '',
    loading: true,
    errorText: '',
    plan: null,
    plans: cardViews([], null),
    notice: '',
    paying: false,
    payingPlan: '',
    paySupported: true,
    pendingOrder: false,
    reminderNotice: '',
  },

  onShow() {
    this.setData({ nightClass: theme.pageClass(session.themeOf()) });
    if (this.data.plan && !this.data.paying && !this.data.loading && this._key === pendingKey()) return this.loadPlan();
  },

  async onLoad() {
    const ticket = session.capture();
    this._key = pendingKey();
    try { this._orderId = this._key && wx.getStorageSync(this._key); } catch (_) {}
    if (typeof this._orderId !== 'string' || !/^vpm_[a-zA-Z0-9_-]+$/.test(this._orderId)) this._orderId = '';
    this.setData({pendingOrder: !!this._orderId});
    const support = paymentSupported();
    this.setData({ paySupported: support.ok, notice: support.reason || '' });
    if (support.ok) {
      try {
        const menu = await call('paymentService', {
          schemaVersion: 2, action: 'listMembershipCards', sessionToken: session.authState().sessionToken,
        });
        if (!session.alive(this, ticket) || this._unloaded) return;
        this._cards = menu && Array.isArray(menu.cards) ? menu.cards : [];
      } catch (_) {
        if (!session.alive(this, ticket) || this._unloaded) return;
        this._cards = [];
        this.setData({ notice: '套餐暂时无法读取，请重新进入会员页' });
      }
    }
    await this.loadPlan();
    if (this._orderId && session.alive(this, ticket)) await this.onQuery();
  },

  rememberOrder(id) {
    this._orderId = id;
    if (!this._unloaded) this.setData({pendingOrder: !!id});
    if (!this._key) return;
    try {
      if (id) wx.setStorageSync(this._key, id);
      else wx.removeStorageSync(this._key);
    } catch (_) {
      if (id) {
        this._orderId = '';
        this.setData({pendingOrder:false});
        throw new Error('无法保存订单号，请清理存储空间后重试');
      }
    }
  },

  async checkOrder(ticket, attempts) {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (!session.alive(this, ticket) || this._unloaded || !this._orderId) return;
      let latest;
      try {
        latest = await call('paymentService', {
          schemaVersion: 2, action: 'queryMembershipOrder',
          sessionToken: session.authState().sessionToken, orderId: this._orderId,
        });
      } catch (err) {
        if (attempt + 1 === attempts) throw err;
      }
      if (!session.alive(this, ticket) || this._unloaded) return;
      if (latest && latest.status === 'applied') {
        this.rememberOrder('');
        this.setData({notice:'会员已生效，成员额度已更新'});
        return this.loadPlan();
      }
      if (latest && ['closed','refunded'].includes(latest.status)) {
        this.rememberOrder('');
        this.setData({notice:latest.status === 'refunded' ? '原订单已退款，请核对当前会员权益' : '原订单已关闭，请核对记录后再购买'});
        return this.loadPlan();
      }
      if (latest && [0, 6].includes(latest.platformStatus)) {
        this.rememberOrder('');
        this.setData({notice:'微信订单未创建或已关闭，请核对支付记录后再购买'});
        return;
      }
      if (attempt + 1 < attempts) await sleep(800);
    }
    this.setData({notice:'会员到账确认中，请查询原订单，不要重复支付'});
  },

  async onQuery() {
    if (!this._orderId || this.data.paying || this._key !== pendingKey()) return;
    const ticket = session.capture();
    this.setData({paying:true,notice:'正在核对微信支付结果…'});
    try {
      await this.checkOrder(ticket, 1);
    } catch (err) {
      if (session.alive(this,ticket)) this.setData({notice:'暂时无法核对原订单，请稍后再查，勿重复付款'});
    } finally {
      if (!this._unloaded) this.setData({paying:false});
    }
  },

  onUnload() { this._unloaded = true; },

  async loadPlan() {
    const ticket = session.capture();
    this.setData({ loading: true, errorText: '' });
    try {
      const data = await call('agentCode', {
        action: 'planStatus',
        schemaVersion: 2,
        contextToken: session.authState().contextToken,
      });
      if (!session.alive(this, ticket)) return;
      const plan = displayPlan(data && data.plan);
      this.setData({ plan, plans: cardViews(this._cards || [], plan), loading: false });
    } catch (e) {
      if (session.alive(this, ticket)) this.setData({ loading: false, errorText: e.message || '会员状态暂时无法读取' });
    }
  },

  onRetry() { return this.loadPlan(); },

  async offerReminder(order, ticket) {
    const templateId = order.renewalTemplateId;
    const current = () => !this._unloaded && session.alive(this, ticket) &&
      this._key === pendingKey() && this._reminderOrder === order.orderId;
    if (!templateId || !current()) return;
    let message = '未能开启到期提醒，请留意会员到期日';
    try {
      const outcome = await requestReminder(templateId);
      if (!current()) return;
      if (outcome === 'accepted') {
        const result = await call('paymentService', {
          schemaVersion: 2, action: 'subscribeRenewalReminder', sessionToken: session.authState().sessionToken,
          orderId: order.orderId, templateId,
        });
        if (result && result.registered) message = '已登记一次提醒，会员生效后将在到期前 3 天提醒你';
      } else if (outcome === 'declined') {
        message = '本次未订阅到期提醒';
      }
    } catch (_) { /* 提醒失败不影响支付 */ }
    if (current()) this.setData({ reminderNotice: message });
  },

  async onBuy(e) {
    if (this.data.paying || this._key !== pendingKey()) return;
    if (this._orderId) return this.onQuery();
    const ticket = session.capture();
    const planCode = String(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.planCode || '');
    const plan = this.data.plans.find(row => row.planCode === planCode);
    const term = String(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.term || 'month');
    if (!plan) return this.setData({ notice: '会员方案不可用' });
    const support = paymentSupported();
    this.setData({ paySupported: support.ok, notice: support.reason || '' });
    if (!support.ok) return;
    const card = plan.options.find(option => option.term === term);
    if (!card || !this.data.plan) return this.setData({ notice: '会员方案暂未开放' });
    this._reminderOrder = '';
    this.setData({ paying: true, reminderNotice: '', payingPlan: card.key, notice: '正在创建支付订单…' });
    try {
      const code = await loginCode();
      if (!session.alive(this,ticket)) return;
      const order = await call('paymentService', {
        schemaVersion: 2,
        action: 'createMembershipOrder',
        sessionToken: session.authState().sessionToken,
        planCode: planCode, term,
        loginCode: code,
        clientRequestId: session.requestId(),
      });
      if (!session.alive(this,ticket)) return;
      if (!order || !order.orderId || (!order.payData && !['paid','applied'].includes(order.status))) {
        throw new Error('支付参数不完整');
      }
      if (order.payData && (order.amountCents !== card.priceCents || order.term !== term || order.planCode !== planCode)) {
        throw new Error('套餐已变化，请重新进入会员页核对');
      }
      this.rememberOrder(order.orderId);
      if (order.payData) {
        this.setData({ notice: '支付完成后需等待服务端确认会员权益…' });
        this._reminderOrder = order.orderId;
        let reminder;
        await requestVirtualPayment(order.payData, () => { reminder = this.offerReminder(order, ticket); });
        await Promise.all([this.checkOrder(ticket, 3), reminder]);
        return;
      }
      await this.checkOrder(ticket, 3);
    } catch (err) {
      // 收银台退出与订单终态不同步。保留待查单号，避免中断时再次付款。
      if (err && ['PAYMENT_CANCELLED', 'PAYMENT_FAILED'].includes(err.code) && this._orderId &&
          !this._unloaded && session.alive(this, ticket) && this._key === pendingKey()) {
        try { await this.checkOrder(ticket, 1); return; }
        catch (_) { /* 未获权威结果，保留原单供稍后重查 */ }
      }
      if (session.alive(this,ticket)) this.setData({
        notice: this._orderId ? '支付结果暂未确认，请查询原订单，勿重复付款' : friendlyPaymentError(err),
      });
    } finally {
      if (!this._unloaded) this.setData({ paying: false, payingPlan: '' });
    }
  },
});
