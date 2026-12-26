'use strict';

/**
 * JADE-V2.1-R5 页面/组件回归（L1：mock 小程序运行时）。
 *
 * 覆盖：了解我们三胶囊、1000/2500 欠款阈值、每日一次、订单→客户、
 * 客户行整行/复选框、备注优先、双击备注、草稿隔离与键盘遮罩。
 *
 * LIMIT：不渲染 WXML；微信视觉、真云、系统大字、读屏和真机均未验证。
 */

const assert = require('assert/strict');
const wxMock = require('../mock-wx');

wxMock.install();

const session = require('../../../utils/session-state');
const state = wxMock.state;
const ROOT = wxMock.ROOT;

const DETAIL_ROUTE = '/pages/admin/user-detail/user-detail';
const cloud = require('../../../utils/cloud');
cloud.call = async function (name, data) {
  state.cloudCalls.push({ name: name, data: Object.assign({}, data || {}) });
  if (typeof state.handler !== 'function') throw Object.assign(new Error('NO_MOCK_HANDLER'), { code: 'NETWORK_ERROR' });
  const res = await state.handler(name, data || {});
  const result = res && res.result;
  const legacy = result && typeof result.ok === 'boolean';
  const success = result && (legacy ? result.ok === true : result.code === 0);
  if (!success) {
    const err = new Error(result && result.message || 'mock call failed');
    err.code = result && result.code || 'INTERNAL';
    err.retryable = !!(result && result.retryable);
    throw err;
  }
  return result.data;
};
global.wx.setClipboardData = function (options) {
  state.storage.__clipboard = String(options && options.data || '');
  if (options && typeof options.success === 'function') options.success({});
};

function response(name, data) {
  return { result: { ok: true, data: data } };
}

function fail(code, message) {
  return { result: { ok: false, code: code, message: message || code, retryable: false } };
}

function tick() {
  return new Promise(function (resolve) { setImmediate(resolve); });
}

function setIdentity(options) {
  const opts = options || {};
  const role = opts.role || 'user';
  const sessionRole = opts.viewMode === 'browse-unbound' ? '' : role;
  const openid = opts.openid || ('openid-' + role);
  const tenant = opts.tenant || 'tenant-r5-page';
  state.app = {
    globalData: {
      openid: openid,
      role: sessionRole,
      profile: sessionRole ? { _id: 'u-' + role, nick_name: opts.name || '测试客户', tenant_id: tenant, is_active: true, deleted: false } : null,
      attribution: sessionRole ? { tenantId: tenant, tenantName: opts.tenantName || 'R5代理', tenantDisplayName: opts.tenantName || 'R5代理' } : null,
    },
  };
  session.updateSession({
    openid: openid,
    role: sessionRole,
    profile: state.app.globalData.profile,
    attribution: state.app.globalData.attribution,
  });
  state.app.globalData.auth = {
    contextToken: opts.contextToken || ('ctx-r5-' + role + '-1234567890'),
    sessionToken: 'session-r5',
    identity: role === 'admin' ? 'owner' : 'user',
    role: role,
    routeState: opts.routeState || 'ready',
    nextIdentity: role === 'admin' ? 'owner' : 'user',
  };
  if (opts.viewMode) state.app.globalData.viewMode = opts.viewMode;
  return session.capture();
}

function loadPage(rel) {
  return wxMock.instantiate(wxMock.loadPage(rel));
}

function cloudHandler(fn) {
  state.handler = function (name, data) {
    const value = fn(name, data || {});
    return value === undefined ? response(name, {}) : value;
  };
}

const tests = [];
function test(id, title, fn) {
  tests.push({ id: id, title: title, fn: fn });
}

test('R5-P01', '了解我们：三胶囊显示代理名、联系方式和总消费/已支付/待缴清', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'openid-service', tenantName: 'R5代理' });
  state.cloudCalls = [];
  cloudHandler(function (name, data) {
    if (name === 'tenantSettings' && data.action === 'get') {
      return response(name, { tenantDisplayName: 'R5代理', agentContactText: '微信 r5-agent' });
    }
    if (name === 'oilRecord' && data.action === 'mySummary') {
      return response(name, {
        contractRevision: '2.2',
        totalConsumptionCents: 100000,
        paidIncludingCouponCents: 55000,
        outstandingCents: 45000,
        reviewLimitCents: 100000,
        hardLimitCents: 250000,
      });
    }
  });
  const page = loadPage('pages/user/service/service.js');
  await page.refreshIdentity();
  assert.equal(page.data.agentName, 'R5代理');
  assert.equal(page.data.agentContactText, '微信 r5-agent');
  assert.equal(page.data.totalConsumptionText, '¥1000');
  assert.equal(page.data.paidIncludingCouponText, '¥550');
  assert.equal(page.data.outstandingText, '¥450');
  assert.equal(page.data.summaryFailed, false);
  const wxml = require('fs').readFileSync(require('path').join(ROOT, 'pages/user/service/service.wxml'), 'utf8');
  assert(wxml.indexOf('about-capsule') !== -1 && wxml.indexOf('当前代理') !== -1 &&
    wxml.indexOf('代理联系方式') !== -1 && wxml.indexOf('已支付（含券）') !== -1 && wxml.indexOf('待缴清') !== -1);
  return '1000/550/450，三卡在位';
});

test('R5-P02', '了解我们：未绑定不发经营请求，只显示安全占位', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', routeState: 'needsBinding', viewMode: 'browse-unbound' });
  const page = loadPage('pages/user/service/service.js');
  page.refreshIdentity();
  assert.equal(page.data.identityReady, false);
  assert.equal(page.data.agentContactText, '绑定后显示');
  assert.equal(page.data.totalConsumptionText, '绑定后查看');
  assert.equal(state.cloudCalls.filter(function (c) {
    return c.name === 'oilRecord' || c.name === 'tenantSettings';
  }).length, 0);
  return '经营请求=0';
});

test('R5-P03', '欠款提醒：0/1000直接通过；1000.01-2499.99可继续或联系；2500阻断', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'debt-user' });
  const cfg = wxMock.loadComponent('components/debt-reminder/debt-reminder.js');

  async function componentFor(cents) {
    state.cloudCalls = [];
    cloudHandler(function (name, data) {
      if (name === 'oilRecord' && data.action === 'mySummary') {
        return response(name, {
          contractRevision: '2.2',
          totalConsumptionCents: Math.max(0, cents),
          paidIncludingCouponCents: 0,
          outstandingCents: cents,
          reviewLimitCents: 100000,
          hardLimitCents: 250000,
        });
      }
      if (name === 'tenantSettings' && data.action === 'get') {
        return response(name, { agentContactText: '电话 13800000000' });
      }
    });
    return wxMock.instantiateComponent(cfg, {});
  }

  const zero = await (await componentFor(0)).checkForSubmit();
  const exactly1000 = await (await componentFor(100000)).checkForSubmit();
  assert.equal(zero.action, 'continue');
  assert.equal(exactly1000.action, 'continue');

  const review = await componentFor(100001);
  const reviewPromise = review.checkForSubmit();
  await tick();
  assert.equal(review.data.mode, 'review');
  assert.equal(review.data.confirmText, '联系管理');
  assert.equal(review.data.cancelText, '继续申报');
  review.onCancel();
  assert.equal((await reviewPromise).action, 'continue');

  const blocked = await componentFor(250000);
  const blockedPromise = blocked.checkForSubmit();
  await tick();
  assert.equal(blocked.data.mode, 'blocked');
  assert.equal(blocked.data.confirmText, '联系管理');
  blocked.onCancel();
  assert.equal((await blockedPromise).action, 'blocked');
  return '0/1000通过；1000.01提示；2500阻断';
});

test('R5-P04', '欠款提醒：同账号租户设备同一上海日只展示一次；切账号/跨日重新判断', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'daily-user', tenant: 'tenant-daily' });
  const cfg = wxMock.loadComponent('components/debt-reminder/debt-reminder.js');
  cloudHandler(function (name, data) {
    if (name === 'oilRecord' && data.action === 'mySummary') {
      return response(name, {
        contractRevision: '2.2', totalConsumptionCents: 100,
        paidIncludingCouponCents: 0, outstandingCents: 100,
        reviewLimitCents: 100000, hardLimitCents: 250000,
      });
    }
  });
  const first = wxMock.instantiateComponent(cfg, {});
  await first.maybeShowDaily();
  assert.equal(first.data.visible, true);
  const callsAfterFirst = state.cloudCalls.length;

  const second = wxMock.instantiateComponent(cfg, {});
  await second.maybeShowDaily();
  assert.equal(second.data.visible, false);
  assert.equal(state.cloudCalls.length, callsAfterFirst, '当天第二次不应读取/展示');

  const originalNow = Date.now;
  Date.now = function () { return originalNow() + 24 * 60 * 60 * 1000; };
  try {
    setIdentity({ role: 'user', openid: 'daily-user', tenant: 'tenant-daily' });
    const nextDay = wxMock.instantiateComponent(cfg, {});
    await nextDay.maybeShowDaily();
    assert.equal(nextDay.data.visible, true);
  } finally {
    Date.now = originalNow;
  }

  setIdentity({ role: 'user', openid: 'other-daily-user', tenant: 'tenant-daily-2' });
  const otherAccount = wxMock.instantiateComponent(cfg, {});
  await otherAccount.maybeShowDaily();
  assert.equal(otherAccount.data.visible, true);
  return '当天一次；跨日/换作用域重新出现';
});

test('R17-DEBT','并发跨页面只弹一次，换号后丢弃旧欠款',async()=>{
 wxMock.reset();setIdentity({role:'user',openid:'client-a',tenant:'shop-a'});
 const cfg=wxMock.loadComponent('components/debt-reminder/debt-reminder.js');
 const make=()=>wxMock.instantiateComponent(cfg,{});
 const a=make(),b=make();const amounts=async()=>({outstandingCents:200});
 a.summary=b.summary=amounts;
 await Promise.all([a.maybeShowDaily(),b.maybeShowDaily()]);
 assert.equal([a,b].filter(p=>p.data.visible).length,1);
 setIdentity({role:'user',openid:'client-b',tenant:'shop-b'});
 const stale=make();stale.summary=amounts;const pending=stale.maybeShowDaily();
 setIdentity({role:'user',openid:'client-c',tenant:'shop-c'});
 await pending;assert(!stale.data.visible);
 const current=make();current.summary=amounts;await current.maybeShowDaily();assert(current.data.visible);
 return '并发展示一次，跨账号延迟结果无效';
});
test('R5-P05', '欠款提醒：读取失败抛出给提交页，联系管理展示并复制自由文本', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'contact-user' });
  const cfg = wxMock.loadComponent('components/debt-reminder/debt-reminder.js');
  state.handler = function (name, data) {
    if (name === 'oilRecord') return fail('RETRYABLE', '欠款读取失败');
    if (name === 'tenantSettings') return response(name, { agentContactText: '微信 r5-help' });
    return response(name, {});
  };
  const failed = wxMock.instantiateComponent(cfg, {});
  await assert.rejects(function () { return failed.checkForSubmit(); }, /欠款读取失败/);

  cloudHandler(function (name, data) {
    if (name === 'oilRecord') {
      return response(name, {
        contractRevision: '2.2', totalConsumptionCents: 0,
        paidIncludingCouponCents: 0, outstandingCents: 120000,
        reviewLimitCents: 100000, hardLimitCents: 250000,
      });
    }
    if (name === 'tenantSettings') return response(name, { agentContactText: '微信 r5-help' });
  });
  const contact = wxMock.instantiateComponent(cfg, {});
  const pending = contact.checkForSubmit();
  await tick();
  const opening = contact.onConfirm();
  const result = await pending;
  await opening;
  assert.equal(result.action, 'contact');
  assert.equal(contact.data.mode, 'contact');
  assert.equal(contact.data.subject, '微信 r5-help');
  const beforeClipboard = state.storage.__clipboard || '';
  contact.onConfirm();
  assert.equal(state.storage.__clipboard || beforeClipboard, '微信 r5-help');
  return '失败拒绝提交；联系文本可见并复制';
});

test('R5-P06', '订单详情：只有 capability+合法引用时客户大字才导航，样式类不变', async function () {
  wxMock.reset();
  setIdentity({ role: 'admin', openid: 'order-admin' });
  const detail = loadPage('pages/staff/requests/detail.js');
  detail.setData({ canOpenCustomer: true });
  detail._customerRef = { source: 'customer', id: 'u target' };
  detail.onOpenCustomer();
  assert.equal(state.navCalls.at(-1).type, 'navigateTo');
  assert.equal(state.navCalls.at(-1).url, '/pages/admin/user-detail/user-detail?id=u%20target');
  const before = state.navCalls.length;
  detail.setData({ canOpenCustomer: false });
  detail.onOpenCustomer();
  assert.equal(state.navCalls.length, before);
  const wxml = require('fs').readFileSync(require('path').join(ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
  assert(wxml.indexOf('wx:if="{{mode === \'view\' && canOpenCustomer}}"') !== -1);
  assert(wxml.indexOf('class="jade-main-title"') !== -1 && wxml.indexOf('role="link"') !== -1);
  return 'admin一层导航；staff能力0；视觉类不变';
});

test('R5-P07', '客户列表：备注优先、整行点击、30px框右贴边、注册时间早晚切换', async function () {
  wxMock.reset();
  setIdentity({ role: 'admin', openid: 'customer-admin' });
  cloudHandler(function (name, data) {
    if (name === 'userList' && data.action === 'customersV2') {
      return response(name, {
        items: [{
          customerId: 'c-1', displayName: '老李饭店', remark: 'VIP老李',
          registeredAt: '2026-11-01T00:00:00.000Z', currentDebtCents: 4500,
        }],
        total: 1,
        nextCursor: null,
      });
    }
  });
  const page = loadPage('pages/admin/customer-list/customer-list.js');
  await page.loadPage(null, true);
  assert.equal(page.data.items[0].displayTitle, 'VIP老李');
  assert(page.data.items[0].secondaryText.indexOf('老李饭店') === 0);
  page.loadFirst = function () { return Promise.resolve(); };
  const seq = [];
  ['registeredAsc', 'registeredAsc', 'nameAsc'].forEach(function (sort) {
    page.onSortTap({ currentTarget: { dataset: { sort: sort } } });
    seq.push(page.data.sort);
  });
  assert.deepEqual(seq, ['registeredAsc', 'registeredDesc', 'nameAsc']);
  page.setData({ selectMode: true });
  page.onToggleSelect({ currentTarget: { dataset: { id: 'c-1' } } });
  assert.equal(page.data.selectedCount, 1);
  let bulk = null;
  page.openDialog = function () { return Promise.resolve({ confirm: true, content: '7.85' }); };
  page.submitBulkAction = function (operation, fen) { bulk = { operation: operation, fen: fen }; return Promise.resolve(true); };
  await page.onBulkReferencePrice();
  assert.deepEqual(bulk, { operation: 'referenceOilPrice', fen: 785 }, '7.85 元/升必须提交为 785 分');
  const beforeNav = state.navCalls.length;
  page.onOpenDetail({ currentTarget: { dataset: { id: 'c-1' } } });
  assert.equal(state.navCalls.length, beforeNav, '选择态点整行只切换，不进详情');
  page.setData({ selectMode: false });
  page.onOpenDetail({ currentTarget: { dataset: { id: 'c-1' } } });
  assert.equal(state.navCalls.at(-1).url, '/pages/admin/user-detail/user-detail?id=c-1');
  const css = require('fs').readFileSync(require('path').join(ROOT, 'pages/admin/customer-list/customer-list.wxss'), 'utf8');
  const rowWxml = require('fs').readFileSync(require('path').join(ROOT, 'pages/admin/customer-list/customer-list.wxml'), 'utf8');
  assert(css.indexOf('width: 30px; height: 30px') !== -1 && css.indexOf('.jcl-check-hit { width: 72px; min-height: 80px') !== -1);
  assert(css.indexOf('width: 100%; min-height: 80px') !== -1);
  assert(css.indexOf('.jcl-row-shell { display: block; width: 100%; }') !== -1,
    '自定义组件宿主必须占满列表卡宽度');
  assert(rowWxml.indexOf('row-class="jcl-row {{index === 0 ?') !== -1,
    '整行样式必须传入 tap-feedback 内层容器');
  assert(rowWxml.indexOf('row-class="jcl-row {{index === 0 ?') !== -1 &&
    rowWxml.indexOf("'jcl-row--first' : ''") !== -1 && css.indexOf('.jcl-row--first { margin-top: 0; }') !== -1,
    '首行必须消除额外上间距');
  assert(css.indexOf('padding: 0 0 0 18px') !== -1 && css.indexOf('.jcl-check-hit { width: 72px; min-height: 80px; display: flex; align-items: center; justify-content: flex-end') !== -1 &&
    css.indexOf('.jcl-check { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; margin-right: 0; border: 1px solid #84988C; border-radius: 8px;') !== -1,
    '30px复选框右缘直接贴齐行内缘');
  assert(rowWxml.indexOf('jcl-check fs-40') === -1, '小框不得保留放大后的 fs-40');
  assert(rowWxml.indexOf('row-layout="{{true}}"') !== -1);
  assert(rowWxml.indexOf('class="jcl-check-hit"') !== -1 && rowWxml.indexOf('disabled="{{selectMode}}"') !== -1 &&
    rowWxml.indexOf('bind:press="onRowPress"') !== -1, '选择态由整行press唯一接管');
  return 'VIP老李优先；注册↑↓；逐个勾选只切换一次；7.85→785；整行灰框占满卡宽，30px框贴右';
});

test('R5-P08', '客户详情：双击客户名打开备注，单击不动；无更新能力不扩权', async function () {
  wxMock.reset();
  setIdentity({ role: 'finance', openid: 'finance-note' });
  const page = loadPage('pages/admin/user-detail/user-detail.js');
  page.setData({
    id: 'c-note',
    user: { nick_name: '老李', internalCode: '旧备注', canUpdate: true, customerVersion: 3 },
  });
  page.onCustomerNameTap();
  assert.equal(page.data.noteSheetShow, false, '单击不打开');
  page.onCustomerNameTap();
  assert.equal(page.data.noteSheetShow, true, '双击打开');
  assert.equal(page.data.noteInput, '旧备注');
  page.onQuickNoteClose();
  page.setData({ 'user.canUpdate': false });
  page.onCustomerNameTap();
  page.onCustomerNameTap();
  assert.equal(page.data.noteSheetShow, false, '业务员/无权限不开');
  return '双击一次；单击0；no-update 0';
});

test('R5-P09', '客户详情：草稿按账号/租户/客户隔离，切身份即清；键盘遮罩不悬空', async function () {
  wxMock.reset();
  setIdentity({ role: 'admin', openid: 'draft-admin', tenant: 'tenant-draft-a' });
  const page = loadPage('pages/admin/user-detail/user-detail.js');
  page.setData({ id: 'c-draft', user: { nick_name: '老李', internalCode: '', canUpdate: true, customerVersion: 1 } });
  page._drafts = {};
  page.onCodeInput({ currentTarget: { dataset: { field: 'codeInput' } }, detail: { value: '半截备注' } });
  page.onCodeInput({ currentTarget: { dataset: { field: 'contactAddress' } }, detail: { value: '半截地址' } });
  const saved = session.read(DETAIL_ROUTE);
  assert.equal(saved.drafts['c-draft'].code.codeInput, '半截备注');
  assert.equal(saved.drafts['c-draft'].code.contactAddress, '半截地址');

  const restored = loadPage('pages/admin/user-detail/user-detail.js');
  restored.setData({ id: 'c-draft', user: { nick_name: '老李', internalCode: '', canUpdate: true, customerVersion: 1 } });
  restored._editableAddressOriginal = '';
  restored._drafts = session.read(DETAIL_ROUTE).drafts['c-draft'];
  restored.onOpenCodeSheet();
  assert.equal(restored.data.codeInput, '半截备注');
  assert.equal(restored.data.contactAddress, '半截地址');

  const keyboard = loadPage('pages/admin/user-detail/user-detail.js');
  keyboard.onLoad({});
  keyboard._keyboardHandler({ height: 280 });
  assert.equal(keyboard.data.keyboardHeight, 280);
  assert.equal(keyboard.data.sheetMaskStyle, 'padding-bottom:280px;');
  keyboard.onQuickNoteClose();
  assert.equal(keyboard.data.keyboardHeight, 0);
  assert.equal(keyboard.data.sheetMaskStyle, '');

  setIdentity({ role: 'admin', openid: 'draft-admin-b', tenant: 'tenant-draft-b' });
  assert.equal(session.read(DETAIL_ROUTE), null, '切身份清空运行期草稿');
  return '草稿恢复；身份切换清0；键盘/遮罩复位';
});

test('R5-P10', '静态契约：排序区紧凑、备注搜索、门店老板/名称/地址、更正原因退场', async function () {
  wxMock.reset();
  const fs = require('fs');
  const p = require('path');
  const read = function (rel) { return fs.readFileSync(p.join(ROOT, rel), 'utf8'); };
  const admin = read('pages/admin/customer-list/customer-list.wxml');
  const sales = read('pages/sales/customers/customers.wxml');
  assert(admin.indexOf('搜索备注或客户名称') !== -1 && sales.indexOf('搜索备注或客户名称') !== -1);
  assert(admin.indexOf('姓名 <text class="jcl-sort__arrow"') !== -1 && admin.indexOf('注册时间 <text') !== -1);
  assert(admin.indexOf('row-layout="{{true}}"') !== -1 && sales.indexOf('row-layout="{{true}}"') !== -1);
  const detail = read('pages/admin/user-detail/user-detail.wxml');
  assert(detail.indexOf('门店老板') !== -1 && detail.indexOf('门店名称') !== -1 && detail.indexOf('门店地址') !== -1);
  assert(detail.indexOf('phoneSourceText') !== -1 && detail.indexOf('bindtap="onCustomerNameTap"') !== -1);
  const ledger = read('pages/finance/ledger-detail/ledger-detail.wxml');
  const ledgerJs = read('pages/finance/ledger-detail/ledger-detail.js');
  assert(ledger.indexOf('更正原因</') === -1 && ledgerJs.indexOf("action: 'correctRecord'") !== -1 &&
    ledgerJs.indexOf('createAmendment') === -1 && ledgerJs.indexOf('confirmAmendment') === -1);
  const profile = read('pages/common/profile/profile.wxml');
  assert(profile.indexOf('代理联系方式（客户可见，选填）') !== -1 && profile.indexOf('data-field="agentContactText"') !== -1 && profile.indexOf('maxlength="100"') !== -1);
  return '两列表同款排序/搜索；详情字段齐；原因固定';
});

test('R5-P11', '账单页显示时消费脏标记并重载，完成后的新账可及时出现', async function () {
  wxMock.reset();
  setIdentity({ role: 'admin', openid: 'ledger-dirty-admin' });
  const cache = require('../../../utils/cache');
  cache.markDirty('ledger');
  const page = loadPage('pages/finance/summary/summary.js');
  page.syncViewportMetrics = function () {};
  page.scheduleMonthOffsets = function () {};
  page.bookVerified = true;
  let loads = 0;
  page.loadAll = function () { loads += 1; };
  page.onShow();
  assert.equal(loads, 1);
  assert.equal(cache.isDirty('ledger'), false);
  const fs = require('fs');
  const path = require('path');
  const root = path.resolve(__dirname, '..', '..', '..');
  const statsJs = fs.readFileSync(path.join(root, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
  const homeJs = fs.readFileSync(path.join(root, 'pages/user/home/home.js'), 'utf8');
  assert(statsJs.indexOf("cache.isDirty('stats')") !== -1 && statsJs.indexOf('this.loadAll()') !== -1);
  assert(homeJs.indexOf('this.loadRecords(), this.loadCoupons()') !== -1);
  return 'ledger dirty -> onShow 重载并清标记；统计 dirty 重载；客户首页下次进入重读';
});

test('R5-P12', '组件实例缺失时，欠款500仍以共享欠款守卫继续申报，不再误报无法核对', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'debt-submit-without-component' });
  state.cloudCalls = [];
  cloudHandler(function (name, data) {
    if (name === 'oilRecord' && data.action === 'mySummary') {
      return response(name, {
        contractRevision: '2.2',
        totalConsumptionCents: 100000,
        paidIncludingCouponCents: 50000,
        outstandingCents: 50000,
        reviewLimitCents: 100000,
        hardLimitCents: 250000,
      });
    }
    if (name === 'oilRequest' && data.action === 'createV2') {
      return response(name, { orderId: 'r-debt-fallback', status: 'pending', couponState: null });
    }
  });
  const page = loadPage('pages/user/request/request.js');
  page.selectComponent = function () { return null; };
  page.setData({
    identityReady: true,
    unit: 'litre',
    form: { amount: '500', expectAt: '明天上午', remark: '' },
  });
  await page.onSubmit();
  const createCalls = state.cloudCalls.filter(function (call) {
    return call.name === 'oilRequest' && call.data.action === 'createV2';
  });
  assert.equal(createCalls.length, 1, '欠款500应继续申报');
  assert.equal(state.toasts.indexOf('暂时无法核对欠款，请稍后重试'), -1, '不得再出现组件缺失误报');
  assert.equal(state.redirects[0], '/pages/user/progress/progress?id=r-debt-fallback');
  return 'selectComponent=null；欠款500；createV2=1；误报=0';
});

test('R5-P13', '代理码不冒充代理名；服务端名称回填；单确认按钮占满整行', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'agent-name-user' });
  state.app.globalData.attribution = { tenantId: 'tenant-r5-page', tenantDisplayName: 'ABC123', tenantName: 'ABC123' };
  session.updateSession({ openid: 'agent-name-user', role: 'user', profile: state.app.globalData.profile,
    attribution: state.app.globalData.attribution });
  assert.equal(state.app.globalData.attribution.tenantDisplayName, '', '六位代理码不得进入会话显示名称');
  assert.equal(state.app.globalData.attribution.tenantName, '', '备用名称字段也过滤代理码');
  cloudHandler(function (name, data) {
    if (name === 'login' && data.action === 'login') {
      return response(name, {
        _id: 'u-user', openid: 'agent-name-user', role: 'user', isRegistered: true,
        profile: state.app.globalData.profile,
        attribution: { tenantId: 'tenant-r5-page', tenantName: 'ABC123' },
      });
    }
    if (name === 'tenantSettings' && data.action === 'get') {
      return response(name, { tenantDisplayName: '磊记测试', agentContactText: '' });
    }
  });
  const tenantDisplay = require('../../../utils/tenant-display');
  const resolved = await tenantDisplay.resolve(session.agentName());
  assert.equal(resolved, '磊记测试');
  assert.equal(session.agentName(), '磊记测试');
  const home = loadPage('pages/user/home/home.js');
  await home.refreshAttribution();
  assert.equal(home.data.agentName, '磊记测试');
  const dialog = require('fs').readFileSync(require('path').join(ROOT, 'components/jade-dialog/jade-dialog.wxml'), 'utf8');
  const dialogCss = require('fs').readFileSync(require('path').join(ROOT, 'components/jade-dialog/jade-dialog.wxss'), 'utf8');
  assert(dialog.indexOf('wx:if="{{!hideCancel}}"') !== -1, '单按钮时取消项不渲染');
  assert(dialog.indexOf("jade-dialog__actions--single") !== -1 && /jade-dialog__actions--single \.jade-dialog__btn \{[^}]*width: 100%/.test(dialogCss),
    '单按钮确认键独占整行');
  const brand = wxMock.instantiateComponent(wxMock.loadComponent('components/brand-mark/brand-mark.js'), { agentName: 'ABC123' });
  brand.attached();
  assert.equal(brand.data.name, '磊记', '品牌必须拦截残留代理码');
  assert.equal(brand.data.readingName, '磊记', '读屏名称也不得读出代理码');
  brand.setData({ agentName: 'vxggq5-c72973' });
  assert.equal(brand.data.name, '磊记', '品牌必须拦截内部tenantId');
  assert.equal(brand.data.readingName, '磊记', '读屏也不得读出内部tenantId');
  return '公开码/内部tenantId → 磊记测试；品牌二次拦截；hideCancel 单按钮 width:100%';
});

test('R5-P14', '切换身份后的原始响应即使带代理码，绑定/换代理展示与品牌仍显示名称占位', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'switch-agent-name-user' });
  cloudHandler(function (name, data) {
    if (name === 'agentCode' && data.action === 'resolve') {
      return response(name, { valid: true, reason: '', code: 'ABC123', tenantName: 'ABC123' });
    }
    return response(name, {});
  });
  const bind = loadPage('pages/account/bind/bind.js');
  bind.setData({ draftReady: true, codeInput: 'ABC123' });
  const bindResolved = await bind.resolveCode('ABC123');
  assert.equal(bindResolved.tenantName, '代理名称未设置', '绑定页原始解析结果不得回显代理码');
  const home = loadPage('pages/user/home/home.js');
  home.setData({ 'changeForm.code': 'ABC123' });
  const changeResolved = await home.resolveChangeCode('ABC123');
  assert.equal(changeResolved.tenantName, '代理名称未设置', '换代理确认区不得把代理码当名称');
  const unitSource = require('fs').readFileSync(require('path').join(ROOT, 'pages/common/unit-settings/unit-settings.js'), 'utf8');
  const profileSource = require('fs').readFileSync(require('path').join(ROOT, 'pages/common/profile/profile.js'), 'utf8');
  assert(unitSource.includes('session.usableAgentName(data && data.tenantDisplayName'), '经营单位页缺显示过滤');
  assert(profileSource.includes('session.usableAgentName(v.tenantDisplayName, v.publicAgentCode)'), '代理资料页缺显示过滤');
  for (const rel of ['pages/admin/users/users.js', 'pages/finance/summary/summary.js',
    'pages/staff/requests/requests.js', 'pages/finance/ledger-stats/ledger-stats.js']) {
    const source = require('fs').readFileSync(require('path').join(ROOT, rel), 'utf8');
    assert(source.includes('session.usableAgentName(attr && attr.tenantName, attr && attr.publicAgentCode)'),
      rel + ' 缺原始归属名称过滤');
  }
  return '切换身份原始码 → 名称占位；绑定/换代理/经营单位/资料页全拦截';
});

test('R6-P14', '已结清后首页欠款只认 mySummary，旧 oilRecord.list.totalDebt 不能回写', async function () {
  wxMock.reset();
  setIdentity({ role: 'user', openid: 'debt-race-user' });
  let releaseList;
  state.handler = function (name, data) {
    if (name === 'oilRecord' && data.action === 'list') {
      return new Promise(function (resolve) {
        releaseList = function () {
          resolve(response(name, {
            list: [], shouldRemind: false, warnPercent: 20, totalDebt: 450,
            oilEstimate: { eligible: false, sampleSize: 0, requiredSampleSize: 5 },
            oilReminder: { promptReached: false, enabled: false, templateConfigured: false },
          }));
        };
      });
    }
    if (name === 'oilRecord' && data.action === 'mySummary') {
      return response(name, {
        contractRevision: '2.2', totalConsumptionCents: 100000,
        paidIncludingCouponCents: 100000, outstandingCents: 0,
        reviewLimitCents: 100000, hardLimitCents: 250000,
      });
    }
    return response(name, {});
  };
  const page = loadPage('pages/user/home/home.js');
  page.refreshIdentity();
  const loading = page.loadRecords();
  await tick();
  await page.refreshDebt();
  assert.equal(page.data.debtText, '', 'mySummary 已归零');
  releaseList();
  await loading;
  await tick();
  assert.equal(page.data.debtText, '', '迟到的旧 totalDebt 不得把已结清重新显示为欠款');
  page.refreshAttribution = function () { return Promise.resolve(); };
  page.loadCoupons = function () { return Promise.resolve(); };
  state.cloudCalls = [];
  state.handler = function (name, data) {
    if (name === 'oilRecord' && data.action === 'list') return response(name, { list: [], totalDebt: 450 });
    if (name === 'oilRecord' && data.action === 'mySummary') return response(name, {
      contractRevision: '2.2', totalConsumptionCents: 100000, paidIncludingCouponCents: 100000,
      outstandingCents: 0, reviewLimitCents: 100000, hardLimitCents: 250000,
    });
    return response(name, {});
  };
  await page.onPullDownRefresh();
  assert(state.cloudCalls.some(function (call) {
    return call.name === 'oilRecord' && call.data.action === 'mySummary';
  }), '下拉刷新必须重新读取当前欠款');
  assert.equal(page.data.debtText, '', '下拉后仍显示已结清');
  return '旧 totalDebt 450 不回写；mySummary 0；下拉同步重读';
});

test('R11-FUEL', '用油页同步展示估算且不触发订阅，异常后清空', async function () {
  wxMock.reset();
  setIdentity({role:'user',openid:'mock-fuel'});
  const page = wxMock.instantiate(wxMock.loadPage('pages/user/request/request.js'));
  let bad = false;
  cloudHandler(function (name,data) {
    if (name === 'oilRecord' && data.action === 'mySummary' && data.includeOilEstimate) {
      return response(name,bad ? {} : { contractRevision:'2.2', outstandingCents:500,
        oilEstimate:{eligible:true,remainingLitres:0,remainPercent:0} });
    }
  });
  await page.loadDebt();
  assert.equal(page.data.debtText,'5');
  assert.equal(page.data.oilEstimate.remainingLitres,0);
  bad=true;
  await page.loadDebt();
  assert.equal(page.data.oilEstimate,null);
  assert(!state.cloudCalls.some(c=>c.data.action==='updateOilReminder'));
});

(async function main() {
  let pass = 0;
  let fail = 0;
  for (const item of tests) {
    try {
      const note = await item.fn();
      pass += 1;
      console.log('[PASS] ' + item.id + ' ' + item.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      console.log('[FAIL] ' + item.id + ' ' + item.title + ' -- ' + ((err && err.message) || err));
      if (process.env.R5_DEBUG) console.error(err && err.stack || err);
    }
  }
  console.log('R5-PAGES PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; WECHAT/VISUAL/DEVICE/C NOT VERIFIED');
  process.exit(fail ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
