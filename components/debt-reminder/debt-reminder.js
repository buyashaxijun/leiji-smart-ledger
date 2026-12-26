'use strict';

const { call } = require('../../utils/cloud');
const session = require('../../utils/session-state');
const debtGuard = require('../../utils/debt-guard');

const STORAGE_PREFIX = 'debt-reminder:v1:';

function shanghaiDay() {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function money(cents) {
  const value = Number(cents);
  if (!Number.isSafeInteger(value) || value < 0) return '—';
  return '¥' + (value / 100).toFixed(2).replace(/\.?0+$/, '');
}

Component({
  data: {
    visible: false,
    mode: '',
    title: '',
    subject: '',
    message: '',
    confirmText: '我已知悉',
    cancelText: '',
    hideCancel: true,
    contactText: '',
  },

  lifetimes: {
    detached() { this._detached = true; },
    ready() {
      this.maybeShowDaily().catch(() => null);
    },
  },

  methods: {
    dayKey() {
      const ticket = session.capture();
      return STORAGE_PREFIX + String(ticket && ticket.signature || '') + ':' + shanghaiDay();
    },

    contextToken() {
      const auth = session.authState();
      return auth && auth.contextToken || '';
    },

    async summary() {
      return debtGuard.summary();
    },

    async maybeShowDaily() {
      if (!session.userReady()) return null;
      if (this._dailyFlight) return this._dailyFlight;
      if (this.data.visible) return null;
      const ticket = session.capture(), day = this.dayKey();
      this._dailyFlight = (async () => {
      try {
        if (wx.getStorageSync(this.dayKey())) return null;
      } catch (err) {
        // 本地日期读取失败不伪造“已提醒”，但服务端欠款仍必须读取成功才显示。
      }
      let data;
      try {
        data = await this.summary();
      } catch (err) {
        return null;
      }
      if (this._detached || !session.isCurrent(ticket) || !session.userReady() || day !== this.dayKey()) return null;
      if (this.data.visible || !(Number(data.outstandingCents) > 0)) return data;
      // 同时加载的另一页面可能已在本次读取期间展示。
      try { if (wx.getStorageSync(day)) return null; } catch (_) { /* 存储不可用时仍按服务端结果提醒 */ }
      this._mode = 'daily';
      this._summary = data;
      // “每日一次”从首次展示起生效：用户切页不会把同一个提醒重复弹出。
      try { wx.setStorageSync(day, true); } catch (err) { /* 存不下时下次仍可提醒，不伪造已存储 */ }
      this.setData({
        visible: true,
        mode: 'daily',
        title: '欠款提醒',
        subject: '当前累计欠款 ' + money(data.outstandingCents),
        message: '请联系管理核对并结清；本页不提供在线还款。',
        confirmText: '我已知悉',
        cancelText: '',
        hideCancel: true,
      });
      return data;
      })().finally(() => { this._dailyFlight = null; });
      return this._dailyFlight;
    },

    applyDecision(data) {
      this._summary = data;
      const debt = Number(data.outstandingCents);
      const review = Number(data.reviewLimitCents);
      const hard = Number(data.hardLimitCents);
      if (debt < hard && debt <= review) return { action: 'continue', summary: data };

      return new Promise((resolve) => {
        this._resolveCheck = resolve;
        if (debt >= hard) {
          this._mode = 'blocked';
          this.setData({
            visible: true,
            mode: 'blocked',
            title: '暂不能提交新申报',
            subject: '当前累计欠款 ' + money(debt),
            message: '累计欠款已达到限制，请联系管理结清后再申报。',
            confirmText: '联系管理',
            cancelText: '返回填写',
            hideCancel: false,
          });
          return;
        }
        this._mode = 'review';
        this.setData({
          visible: true,
          mode: 'review',
          title: '欠款提醒',
          subject: '当前累计欠款 ' + money(debt),
          message: '累计欠款已超过提醒线，建议先联系管理核对。',
          confirmText: '联系管理',
          cancelText: '继续申报',
          hideCancel: false,
        });
      });
    },

    async checkForSubmit() {
      const checked = await debtGuard.checkForSubmit();
      if (checked.action === 'continue') {
        this._summary = checked.summary;
        return checked;
      }
      return this.applyDecision(checked.summary);
    },

    async openContact() {
      const ticket = session.capture();
      let text = '';
      try {
        const data = await call('tenantSettings', {
          action: 'get',
          schemaVersion: 2,
          contextToken: this.contextToken(),
        });
        text = data && typeof data.agentContactText === 'string' ? data.agentContactText.trim() : '';
      } catch (err) {
        text = '';
      }
      if (this._detached || !session.isCurrent(ticket) || !session.userReady()) return;
      this._contactText = text;
      this.setData({
        visible: true,
        mode: 'contact',
        title: '联系管理',
        subject: text || '代理未设置公开联系方式',
        message: text ? '可复制后通过电话、微信或线下方式联系。' : '请联系门店老板补充代理公开联系方式。',
        confirmText: text ? '复制联系方式' : '知道了',
        cancelText: '关闭',
        hideCancel: false,
        contactText: text,
      });
    },

    async onConfirm() {
      if (this.data.mode === 'daily') {
        this.setData({ visible: false });
        return;
      }
      if (this.data.mode === 'review' || this.data.mode === 'blocked') {
        const blocked = this.data.mode === 'blocked';
        this.setData({ visible: false });
        const resolve = this._resolveCheck;
        this._resolveCheck = null;
        if (resolve) resolve({ action: blocked ? 'blocked' : 'contact', summary: this._summary });
        await this.openContact();
        return;
      }
      if (this.data.mode === 'contact') {
        if (this._contactText && typeof wx.setClipboardData === 'function') {
          wx.setClipboardData({ data: this._contactText });
        }
        this.setData({ visible: false });
      }
    },

    onCancel() {
      if (this.data.mode === 'review') {
        this.setData({ visible: false });
        const resolve = this._resolveCheck;
        this._resolveCheck = null;
        if (resolve) resolve({ action: 'continue', summary: this._summary });
        return;
      }
      if (this.data.mode === 'blocked') {
        this.setData({ visible: false });
        const resolve = this._resolveCheck;
        this._resolveCheck = null;
        if (resolve) resolve({ action: 'blocked', summary: this._summary });
        return;
      }
      if (this.data.mode === 'contact') this.setData({ visible: false });
    },
  },
});
