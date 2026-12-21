/** JADE-01-A02。真实页面JS + 只读共享替身；不是微信/真云/设备证据。 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mock = require('./mock-wx');
const session = require('../../utils/session-state');
const cache = require('../../utils/cache');
const nav = require('../../utils/nav');
const swipe = require('../../utils/swipe');
const scale = require('./scale-map');
const CONFIG = require('../../utils/config');
const SIMULATOR = process.argv.includes('--simulator');
if (!SIMULATOR) mock.install();
const state = mock.state;
const cases = [];
const opened = [];
const base = { openid: 'fixture-user', role: 'user', profile: { nick_name: '测试门店', tenant_id: 'leicheng' },
  attribution: { tenantId: 'leicheng', tenantName: '莆田' } };
const response = data => ({ result: { ok: true, data } });
const failure = (code, message) => ({ result: { ok: false, code, message: message || code } });
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
// R2：只等实际发送抵达，最多32轮事件循环；不改shared mock、不开任意时长sleep。
async function waitForSend(count) {
  for (let turn = 0; turn < 32; turn += 1) {
    if (state.cloudCalls.length >= count) return;
    await tick();
  }
  throw new Error('actual-send barrier not reached: expected=' + count + ' actual=' + state.cloudCalls.length);
}
function identity(change) { return session.updateSession(Object.assign({}, base, change)); }
function page(name) {
  const p = mock.instantiate(mock.loadPage(name === 'index' || name === 'register' ? 'pages/' + name + '/' + name + '.js' : 'pages/user/' + name + '/' + name + '.js'));
  opened.push(p); if (p.refreshIdentity) p.refreshIdentity(); return p;
}
function row(id, status) { return { _id: id, amount: 20, status: status || 'pending', created_at: 1801641600000, confirmed: true, status_logs: [] }; }
function envelope(section, list, nextCursor) { return { schemaVersion: 1, section, list, hasMore: !!nextCursor, nextCursor: nextCursor || null }; }
const event = id => ({ currentTarget: { dataset: { id } } });
const text = p => fs.readFileSync(path.join(mock.ROOT, p), 'utf8');
function test(id, title, run) { cases.push({ id, title, run }); }
function emptyCloud(name, data) {
  if (name === 'login') return response(Object.assign({ isRegistered: true }, base));
  if (data.action === 'listMine') return response(envelope(data.section, []));
  if (name === 'oilRecord') return response({ list: [], remainPercent: null, totalDebt: 0 });
  return response({});
}

// AF-A07 local fixtures: real Page/Component/session modules, no shared harness edits.
const r4Sheets = [];
const r4ok = data => ({ result: { code: 0, data } });
const r4fail = (code, message) => ({ result: { code, message: message || code } });
function r4View(identity = 'user', over = {}) {
  return Object.assign({ contractRevision: '2.1-r4', selectedIdentity: identity, nextIdentity: identity,
    nextStep: identity === null ? 'chooseIdentity' : identity === 'owner' ? 'ownerProfile' : 'customerProfile',
    routeState: identity === null ? null : identity === 'owner' ? 'needsActivation' : 'needsBinding',
    personalProfile: { displayName: '', contactPhone: '' }, personalProfileVersion: 3, onboardingVersion: 7,
    identityProfile: identity === null ? null : identity === 'user' ? { shopName: '', shopAddress: '' } : { tenantDisplayName: '' },
    identities: { user: { profileComplete: false, serviceDraft: {} }, owner: { profileComplete: false, agentDraft: {} } } }, over);
}
function r4Short(identity = 'user', account = 'fixture-r4') {
  const now = Date.now(); return Object.assign(r4View(identity), { accountId: account, sessionToken: 'local-r4-session-' + account,
    serverNowMs: now, expiresAt: now + 7200000, sessionExpiresAt: now + 7200000, contextExpiresAt: null,
    tenant: null, tenantDisplayName: null, persistentEnabled: false });
}
async function r4Foundation(identity = 'user') {
  state.app = { globalData: {} }; session.beginRuntime(state.app);
  state.handler = (name, data) => data.action === 'loginOrRegister' ? r4ok(r4Short(identity)) : r4ok(r4View(identity));
  await session.authenticate('loginOrRegister', { method: 'wechatPhone', phoneToken: 'fixture-phone-token', clientRequestId: session.requestId() });
  state.cloudCalls.length = 0;
  state.handler = (name, data) => data.action === 'getOnboarding' ? r4ok(r4View(identity)) : r4fail('SERVICE_UNAVAILABLE');
}
function r4Page(rel) { const p = mock.instantiate(mock.loadPage(rel)); p.route = rel.replace(/\.js$/, ''); opened.push(p); return p; }
async function r4Onboarding(identity = 'user') {
  await r4Foundation(identity); const p = r4Page('pages/account/onboarding/onboarding.js'); await p.onLoad();
  assert(p.data.loaded, 'real onboarding must load'); return p;
}
function r4Sheet() { const c = mock.instantiateComponent(mock.loadComponent('components/login-sheet/login-sheet.js')); c.attached(); r4Sheets.push(c); return c; }
function r4Context(account = 'fixture-r4') { const now = Date.now(); return {
  contractRevision: '2.1-r4', accountId: account, accountRef: account, sessionToken: 'local-bound-session',
  contextToken: 'local-bound-context', nextIdentity: 'user', identity: 'user', role: 'user', routeState: 'ready',
  tenant: { tenantId: 'leicheng', memberId: 'fixture-member' }, tenantDisplayName: '测试代理',
  bindingVersion: 1, contextVersion: 1, serverNowMs: now, expiresAt: now + 3600000,
  sessionExpiresAt: now + 3600000, contextExpiresAt: now + 300000 };
}
function r4Saved() { return r4View('user', { nextStep: 'bindAgent', personalProfile: { displayName: '已保存称呼', contactPhone: '' },
  identities: { user: { profileComplete: true, serviceDraft: { shopName: '已保存门店', shopAddress: '已保存地址', contactPhone: '' } }, owner: { profileComplete: false } } }); }
function r4UnboundContext() { return { ...r4Context(), identity: 'account', role: null, tenant: null, routeState: 'needsBinding' }; }
function r4BindHandler(name, data) {
  if (data.action === 'refreshContext') { const context=r4UnboundContext(); delete context.sessionToken; return r4ok(context); }
  if (data.action === 'switchIdentity') return r4ok(r4Context());
  if (data.action === 'getOnboarding') return r4ok(r4Saved());
  if (data.action === 'resolve') return r4ok({ code: data.code, valid: true, tenantName: '测试代理' });
  if (data.action === 'bindV2') return r4ok({ requiresContextRefresh: true, bindingVersion: data.expectedBindingVersion + 1 });
  return r4fail('SERVICE_UNAVAILABLE');
}
async function r4Bind(load = true) {
  await r4Foundation('user'); session.applyContext(r4UnboundContext());
  state.handler = r4BindHandler;
  const p = r4Page('pages/account/bind/bind.js'); if (load) await p.onLoad(); return p;
}
const r4Calls = action => state.cloudCalls.filter(c => c.data.action === action);
function r4NoAuthority(data) {
  const keys = data.action === 'completeIdentityProfile'
    ? ['action','schemaVersion','sessionToken','identity','personalProfile','identityProfile','expectedPersonalVersion','expectedOnboardingVersion','clientRequestId']
    : ['action','schemaVersion','contextToken','publicCode','referralToken','expectedBindingVersion','clientRequestId'];
  assert.deepStrictEqual(Object.keys(data).sort(), keys.sort(), 'exact R4 write whitelist; no capacity or authority parameters');
  assert.strictEqual(data.schemaVersion,2);assert(/^[A-Za-z0-9_-]{16,128}$/.test(data.clientRequestId));
}
function r4AssertNamedInputs(wxml) {
  const tags = wxml.match(/<(?:input|textarea)\b[^>]*>/g) || [];
  assert.strictEqual(tags.length, 4, 'AF-A07-P01: enumerate all four current onboarding inputs');
  assert.deepStrictEqual(tags.map(tag => (tag.match(/data-field="([^"]+)"/) || [])[1]).sort(),
    ['displayName','shopName','shopAddress','tenantDisplayName'].sort(), 'four distinct current input fields');
  const missing = [];
  for (const tag of tags) {
    const field = (tag.match(/data-field="([^"]+)"/) || [])[1]; assert(field, 'input field exists');
    assert(/\bdisabled="[^"]+"/.test(tag), field + ' disabled binding');
    const aria = (tag.match(/\baria-label="([^"]+)"/) || [])[1];
    const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
    const label = id && new RegExp('<label\\b[^>]*for="' + id + '"[^>]*>\\s*[^<\\s][^<]*<\\/label>').test(wxml);
    if (!(aria && aria.trim()) && !label) missing.push(field);
  }
  assert.deepStrictEqual(missing, [], 'AF-A07-P01: explicit accessible names missing: ' + missing.join(','));
}
function r4Css(rel, seen = new Set()) { if (seen.has(rel)) return ''; seen.add(rel);
  return text(rel).replace(/@import\s+["']([^"']+)["'];/g, (_, p) => r4Css(path.posix.normalize(path.posix.join(path.posix.dirname(rel),p)), seen)); }
function r4Height(css, node, width) {
  const values = {}, priorities = {};
  const parents = (node.ancestorClasses || []).map(classes => ({ tag: 'view', classes }));
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const selector of rule[1].split(',').map(s => s.trim())) {
      if (!scale.selectorMatches(selector,node.tag,node.classes,parents)) continue;
      const rank = (selector.match(/\./g)||[]).length * 100 + (selector.match(/(?:^|\s)[a-z][\w-]*/g)||[]).length;
      for (const d of rule[2].matchAll(/(?:^|;)\s*(min-height|height)\s*:\s*([\d.]+)(px|rpx)\s*(!important)?/g)) {
        const priority = rank + (d[4] ? 10000 : 0);
        if (priorities[d[1]] === undefined || priority >= priorities[d[1]]) { priorities[d[1]]=priority; values[d[1]]=Number(d[2])*(d[3]==='rpx'?width/750:1); }
      }
    }
  }
  return Math.max(values.height || 0, values['min-height'] || 0);
}
function r4AssertTypography(markup = text('pages/account/onboarding/onboarding.wxml'), css = r4Css('app.wxss') + '\n' + r4Css('pages/account/onboarding/onboarding.wxss')) {
  for (const width of [320,375,390,430]) {
    const nodes = scale.createResolver(css).scanWxml(markup,{width});
    const title = nodes.find(n=>n.classes.includes('r4-profile__title')); assert(title, 'current onboarding title exists');
    assert.strictEqual(title.sizePx,27); assert.strictEqual(title.weight,700);
    const inputs=nodes.filter(n=>n.tag==='input'||n.tag==='textarea'); assert.strictEqual(inputs.length,4,'four current inputs exist');
    for (const n of inputs) { assert.strictEqual(n.sizePx,18); assert(r4Height(css,n,width)>=52,'input touch target >=52'); }
    for (const [cls,height] of [['r4-profile__save',54],['r4-profile__back',48]]) {
      const targets=nodes.filter(n=>n.classes.includes(cls)); assert(targets.length>0,cls+' exists');
      for(const n of targets) assert(r4Height(css,n,width)>=height,cls+' touch target');
    }
  }
}
// Navigation lifecycle driver reacts only to actual page-issued wx commands.
// It does not clear private fields or invent an unload at an arbitrary test step.
function r4Navigation(initial) {
  const stack=[initial], events=[], original={}, priorPages=global.getCurrentPages;
  global.getCurrentPages=()=>stack;
  for(const action of ['reLaunch','redirectTo','navigateBack','navigateTo']) {
    original[action]=wx[action]; wx[action]=options=>{
      original[action](options||{});
      const removed=action==='reLaunch'?stack.splice(0):action==='redirectTo'?stack.splice(-1):action==='navigateBack'?stack.splice(-((options&&options.delta)||1)):[];
      for(const p of removed) if(p.onUnload) p.onUnload();
      events.push({action,url:options&&options.url,unloaded:removed.map(p=>p.route),visible:stack.map(p=>p.route)});
    };
  }
  return {stack,events,mount(p){stack.push(p);},restore(){for(const k of Object.keys(original))wx[k]=original[k];global.getCurrentPages=priorPages;}};
}

test('JU-01', '四用户路由四件套与jade组件同步存在，无统计死入口', () => {
  assert.deepStrictEqual(nav.availableKeys('user'), ['fuel', 'progress', 'about', 'home']);
  for (const key of CONFIG.NAV.byRole.user) {
    const route = CONFIG.NAV.items[key].url.slice(1);
    for (const ext of ['js', 'json', 'wxml', 'wxss']) assert(fs.statSync(path.join(mock.ROOT, route + '.' + ext)).size > 0);
    assert(text(route + '.wxml').includes('jade="{{true}}"'));
  }
  // JADE-03-A05（X 升级）：原断言「admin 不得含 stats」的前提是统计页还没做实。
  // 本轮统计页已实现并接线，意图（**不得有死入口**）改为「有入口就必须有页面」：
  // 仍要求 admin 含 stats，同时四件套必须真实存在。
  assert(CONFIG.NAV.byRole.admin.includes('stats'), 'admin 应含 stats 项');
  {
    const statsRoute = CONFIG.NAV.items.stats.url.slice(1);
    for (const ext of ['js', 'json', 'wxml', 'wxss']) {
      assert(fs.statSync(path.join(mock.ROOT, statsRoute + '.' + ext)).size > 0, '统计页四件套缺失：' + ext);
    }
  }
});
// R2：入口只有重试与“登录 / 注册”，注册按钮在账号页；实际调用模板绑定的处理器。
test('JU-02', 'R4无材料零云写、注册配置只读、按钮单飞、旧跳板不授外参权限', async () => {
  state.cloudCalls.length=0;state.navCalls.length=0;state.app={globalData:{}};session.beginRuntime(state.app);
  const p=page('index'),c=r4Sheet();p.selectComponent=id=>id==='#login-sheet'?c:null;
  let visible=0;c.triggerEvent=(name,data)=>{if(name==='visibility'){if(data.visible)visible++;p.onSheetVisibility({detail:data});}};
  await p.onLoad();assert.strictEqual(state.cloudCalls.length,0,'index load must not call cloud without materials');
  const wxml=text('pages/index/index.wxml');assert(/<button\b[^>]*bindtap="onLogin"[^>]*>登录 \/ 注册<\/button>/.test(wxml));
  assert(wxml.includes('<login-sheet id="login-sheet"'));assert(!wxml.includes('bindtap="onRegister"'));
  state.handler=(name,data)=>data.action==='getRegistrationOptions'?r4ok({contractRevision:'ae-20261108-v1',terms:{available:false,termsVersion:null,termsText:null,privacyVersion:null,privacyText:null},methods:{phoneCode:{available:false,reason:'CONFIG_MISSING'},wechatPhone:{available:false,reason:'CONFIG_MISSING'},wechat:{available:false,reason:'RETIRED'},username:{available:false,reason:'RETIRED'}}}):r4fail('SERVICE_UNAVAILABLE');
  await Promise.all(Array.from({length:10},()=>p.onLogin()));await new Promise(r=>setImmediate(r));assert.strictEqual(visible,1);assert(c.data.visible);assert.deepStrictEqual(state.cloudCalls.map(x=>x.data),[{schemaVersion:2,action:'getRegistrationOptions'}],'opening sheet may only read registration options');c.close();
  const legacyBridge=r4Page('pages/register/register.js'),legacyPrior=state.cloudCalls.length;await legacyBridge.onLoad({role:'admin',tenantId:'forged',owner:true});
  assert.strictEqual(state.cloudCalls.length,legacyPrior,'legacy bridge never authenticates/writes');assert(!session.contextReady());
  assert.strictEqual((session.currentIdentity()||{}).role,undefined);assert(state.navCalls.at(-1).url==='/pages/index/index');
  assert(!/<(?:input|textarea)\b/.test(text('pages/register/register.wxml')),'legacy bridge cannot restore form');
  state.handler=()=>r4fail('SERVICE_UNAVAILABLE');
  const register=r4Page('pages/account/register/register.js'),beforeRegister=state.cloudCalls.length;await register.onLoad({role:'admin',tenantId:'forged',owner:true});
  assert.strictEqual(state.cloudCalls.length,beforeRegister,'account register bridge never reads or writes cloud');
  assert(!session.contextReady());assert.strictEqual((session.currentIdentity()||{}).role,undefined);
  assert(state.navCalls.at(-1).url==='/pages/index/index','account register bridge returns to the phone entry');
  const registerWxml=text('pages/account/register/register.wxml');
  assert(!/<(?:input|textarea)\b/.test(registerWxml),'account register has no retired username/password form');
  assert(registerWxml.includes('手机号是唯一登录凭证')&&registerWxml.includes('不再设置用户名和密码'),'phone-only registration copy');
});

test('JU-03', '完整R2短会话双触发单飞1；失败缓存可见且不重发，仅显式onRetry新发1落地', async () => {
  state.app = { globalData: {} }; session.beginRuntime(state.app);
  const d = deferred(), work = [], entryPages = [];
  try {
    const base0 = state.redirects.length;
    const p0 = page('index'); entryPages.push(p0); await p0.routeByRole();
    assert.strictEqual(state.cloudCalls.length, 0);
    assert.strictEqual(state.redirects.length, base0);
    assert.strictEqual(p0.data.loading, false);
    state.handler = (name, data) => { assert.strictEqual(name + ':' + data.action, 'authAccount:refreshContext'); return d.promise; };
    state.app.globalData.auth = { accountId: 'fixture-user', accountRef: 'fixture-user', nextIdentity: 'user',
      sessionToken: require('crypto').randomBytes(32).toString('base64url'), sessionExpiresAt: Date.now() + 3600000 };
    const p = page('index'); entryPages.push(p);
    const first = p.routeByRole(); const second = p.routeByRole(); work.push(first, second);
    await waitForSend(1);
    assert.strictEqual(state.cloudCalls.length, 1);
    d.resolve(failure('NETWORK_ERROR', '网络异常')); await Promise.all([first, second]);
    assert.strictEqual(p.data.loading, false); assert.strictEqual(p.data.errorMessage, '网络异常'); assert.strictEqual(state.redirects.length, base0);
    const saved = session.contextStatus().error;
    state.handler = (name, data) => { assert.strictEqual(name + ':' + data.action, 'authAccount:refreshContext');
      const now = Date.now(); return response({ contractRevision: '2.1', authRevision: 'R2', serverNowMs: now, accountId: 'fixture-user', nextIdentity: 'user', identity: 'user',
        contextToken: require('crypto').randomBytes(32).toString('base64url'), routeState: 'ready', bindingVersion: 1, contextVersion: 1,
        role: 'user', tenant: { tenantId: 'leicheng', memberId: 'fixture-member' }, tenantDisplayName: '测试代理',
        sessionExpiresAt: now + 3600000, contextExpiresAt: now + 300000, expiresAt: now + 3600000 }); };
    const late = page('index'); entryPages.push(late); await late.routeByRole();
    assert.strictEqual(late.data.errorMessage, '网络异常'); assert.strictEqual(late.data.loading, false);
    assert.strictEqual(session.contextStatus().error, saved); assert.strictEqual(state.cloudCalls.length, 1); assert.strictEqual(state.redirects.length, base0);
    const retry = p.onRetry(); work.push(retry); await retry;
    assert.strictEqual(state.redirects[state.redirects.length - 1], CONFIG.NAV.items.fuel.url);
    assert.deepStrictEqual(state.cloudCalls.map(c => c.name + ':' + c.data.action), ['authAccount:refreshContext', 'authAccount:refreshContext']);
    assert.strictEqual(session.authState().role, 'user');
    console.log('TRACE JU-03 refresh=1 failure-cached implicit=0 explicit-retry=1 switchIdentity=0');
  } finally { d.resolve(failure('INTERNAL', 'test cleanup')); await Promise.allSettled(work); for (const p of entryPages) if (!p._unloaded) p.onUnload(); }
});
test('JU-04', '四页未知或非用户身份深链不展示数据、不发用户请求', async () => {
  for (const change of [{ role: 'staff' }, { role: 'ghost' }, { attribution: null, profile: {} }, { profile: { is_active: false } }]) {
    identity(change);
    for (const name of ['request', 'progress', 'home', 'service']) {
      const p = page(name); await p.onLoad({});
      assert(!p.data.identityReady); assert.strictEqual(p.data.navRole, '');
      assert.strictEqual(state.cloudCalls.length, 0);
    }
  }
});
for (const [id, code] of [['JU-05', 'FORBIDDEN'], ['JU-06', 'NETWORK_ERROR'], ['JU-07', 'INVALID_PARAM'], ['JU-08', 'INTERNAL']]) {
  test(id, '申请失败保输入：' + code, async () => {
    const p = page('request'); p.setData({ form: { amount: '30', expectAt: '明天', remark: '门口' } });
    state.handler = () => failure(code, id === 'JU-05' ? '累计欠款达到2500元，暂不能申请' : '申请未成功'); await p.onSubmit();
    assert.deepStrictEqual(p.data.form, { amount: '30', expectAt: '明天', remark: '门口' });
    assert(!p.data.submitting && p.data.errorMessage); assert.strictEqual(state.redirects.length, 0);
  });
}
// X 迁移（A04）：fuel 改走 createV2（升分支）；以服务端 orderId 编码定位，不读旧列表。
test('JU-09', 'createV2以服务端orderId编码定位，单位升，不读取旧列表', async () => {
  const p = page('request');
  p.setData({ unit: 'litre', unitOn: { yuan: false, litre: true },
    form: { amount: '21.5', expectAt: '下午', remark: '' } });
  state.handler = () => response({ orderId: 'new/id ?' }); await p.onSubmit();
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['createV2']);
  assert.strictEqual(state.cloudCalls[0].data.requestUnit, 'litre');
  assert.strictEqual(state.cloudCalls[0].data.requestedLitres, 21.5);
  assert.strictEqual(state.cloudCalls[0].data.requestedAmountCents, undefined);
  assert.strictEqual(state.redirects[0], '/pages/user/progress/progress?id=new%2Fid%20%3F');
  assert.strictEqual(p.data.form.amount, '');
});
test('JU-10', '新单不在第一页仍按ID直接读详情，两区同时加载', async () => {
  state.handler = (name, data) => data.action === 'list' ? response({ request: row(data.requestId) }) : response(envelope(data.section, [row('older', data.section === 'history' ? 'done' : 'pending')]));
  const p = page('progress'); await p.onLoad({ id: 'new-away-from-first' });
  assert.strictEqual(p.data.detail._id, 'new-away-from-first'); assert(p.data.detailVisible);
  assert(!p.data.current.list.some(r => r._id === p.data.detail._id));
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action).sort(), ['list', 'listMine', 'listMine'].sort());
});
test('JU-11', '申请中防连点与输入改写，已有进行中不新增前端拦截', async () => {
  const d = deferred(); state.handler = () => d.promise;
  const p = page('request'); p.setData({ form: { amount: '8', expectAt: '', remark: '' } });
  const work = p.onSubmit(); let retry;
  try {
    await waitForSend(1); await p.onSubmit(); p.onInput({ currentTarget: { dataset: { field: 'amount' } }, detail: { value: '99' } });
    assert.strictEqual(state.cloudCalls.length, 1); assert.strictEqual(p.data.form.amount, '8');
    assert.deepStrictEqual(state.cloudCalls.map(c => c.name + ':' + c.data.action), ['oilRequest:createV2']);
    const originalKey = state.cloudCalls[0].data.clientRequestId;
    d.resolve(failure('INTERNAL', '申请失败，请重试')); await work;
    assert.strictEqual(state.cloudCalls.length, 1); assert.strictEqual(p.data.submitting, false); assert.strictEqual(p.data.form.amount, '8');
    assert.strictEqual(state.redirects.length, 0); assert.strictEqual(p.data.errorMessage, '申请失败，请重试');
    state.handler = () => response({ orderId: 'r8' }); retry = p.onSubmit(); await retry;
    assert.deepStrictEqual(state.cloudCalls.map(c => c.name + ':' + c.data.action), ['oilRequest:createV2', 'oilRequest:createV2']);
    assert.strictEqual(state.cloudCalls[1].data.clientRequestId, originalKey); assert.strictEqual(state.redirects.length, 1);
    console.log('TRACE JU-11 actions=createV2(failure),createV2(explicit-retry) double-click-extra=0 input=8');
  } finally { d.resolve(failure('INTERNAL', 'test cleanup')); await Promise.allSettled([work, retry]); if (!p._unloaded) p.onUnload(); }
});
test('JU-12', '成功信封缺ID时提示核对，不允许再次提交制造重复单', async () => {
  const p = page('request'); p.data.form.amount = '8'; state.handler = () => response({});
  assert.strictEqual(state.cloudCalls.length, 0, '前例异步工作不得泄漏');
  await p.onSubmit(); assert.deepStrictEqual(state.cloudCalls.map(c => c.name + ':' + c.data.action), ['oilRequest:createV2']);
  await p.onSubmit(); await p.onSubmit(); assert.strictEqual(state.cloudCalls.length, 1);
  assert(p.data.submittedWithoutId && p.data.errorMessage.includes('勿重复提交'));
  console.log('TRACE JU-12 full-actions=createV2 initial=1 after-two-extra-submits=1 submittedWithoutId=true');
});
test('JU-13', '迟到create在换租户后不清新草稿或导航', async () => {
  const p = page('request'); await p.onLoad(); p.data.form.amount = '20';
  const d = deferred(); state.handler = () => d.promise; const work = p.onSubmit();
  identity({ attribution: { tenantId: 'other', tenantName: '新代理' } }); assert.strictEqual(p.data.form.amount, '');
  p.data.form.amount = '50'; d.resolve(response({ request: { _id: 'old' } })); await work;
  assert.strictEqual(p.data.form.amount, '50'); assert.strictEqual(state.redirects.length, 0);
});
test('JU-14', '数量空/零/负/非有限值拒绝，身份未就绪不提交', async () => {
  const p = page('request');
  for (const amount of ['', '0', '-1', 'NaN', 'Infinity']) { p.data.form.amount = amount; await p.onSubmit(); }
  p.setData({ 'form.amount': '1', identityReady: false }); await p.onSubmit(); assert.strictEqual(state.cloudCalls.length, 0);
});
test('JU-15', '两区首次cursor=null、pageSize20、独立游标', async () => {
  state.handler = (name, data) => response(envelope(data.section, [row(data.section, data.section === 'history' ? 'done' : 'pending')], data.section + '-opaque'));
  const p = page('progress'); await p.onLoad({});
  assert.strictEqual(p.data.current.nextCursor, 'current-opaque'); assert.strictEqual(p.data.history.nextCursor, 'history-opaque');
  assert(state.cloudCalls.every(c => c.data.pageSize === 20 && c.data.cursor === null && c.data.action === 'listMine'));
});
test('JU-16', 'current第二页去重并保留第一页，末页停止请求', async () => {
  const p = page('progress'); let calls = 0;
  state.handler = (name, data) => response(envelope('current', calls++ === 0 ? [row('a')] : [row('a'), row('b')], calls === 1 ? 'opaque1' : null));
  await p.loadSection('current', true); await p.loadSection('current', false); await p.loadSection('current', false);
  assert.deepStrictEqual(p.data.current.list.map(r => r._id), ['a', 'b']); assert.strictEqual(state.cloudCalls.length, 2);
  assert.strictEqual(state.cloudCalls[1].data.cursor, 'opaque1'); assert(!p.data.current.hasMore);
});
test('JU-17', 'history超过1000条逐页到末尾不漏、cursor不由前端猜', async () => {
  const fixture = Array.from({ length: 1027 }, (_, i) => row('history-' + i, 'done')); const p = page('progress');
  state.handler = (name, data) => {
    const offset = data.cursor === null ? 0 : Number(data.cursor.split(':')[1]);
    return response(envelope('history', fixture.slice(offset, offset + 20), offset + 20 < fixture.length ? 'opaque:' + (offset + 20) : null));
  };
  await p.loadSection('history', true); while (p.data.history.hasMore) await p.loadSection('history', false);
  assert.strictEqual(p.data.history.list.length, 1027); assert.strictEqual(new Set(p.data.history.list.map(r => r._id)).size, 1027);
  assert.strictEqual(state.cloudCalls.length, 52); assert.strictEqual(p.data.history.nextCursor, null);
  assert(state.cloudCalls.every(c => c.data.action === 'listMine'));
});
test('JU-18', '后页网络失败保前页和旧游标，一条toast，下拉整体刷新从null恢复', async () => {
  const p = page('progress'); state.handler = () => response(envelope('history', [row('first', 'done')], 'opaque-next'));
  await p.loadSection('history', true); state.handler = () => failure('NETWORK_ERROR', '加载失败');
  await p.loadSection('history', false);
  assert.strictEqual(p.data.history.list[0]._id, 'first'); assert.strictEqual(p.data.history.nextCursor, 'opaque-next');
  assert(p.data.history.error); assert.deepStrictEqual(state.toasts, ['网络暂不可用，请稍后重试']);
  state.handler = (name, data) => response(envelope(data.section, data.section === 'history' ? [row('fresh', 'done')] : [row('mine')]));
  await p.onPullDownRefresh();
  assert.deepStrictEqual(state.cloudCalls.slice(-2).map(c => c.data.cursor), [null, null]);
  assert.strictEqual(p.data.history.list[0]._id, 'fresh'); assert(!p.data.history.error);
  assert.strictEqual(p.data.current.loaded, true); assert.strictEqual(state.stopPullDownCalls, 1);
});
test('JU-19', 'INVALID_CURSOR保数据，禁止无声第一页降级，下拉从null恢复', async () => {
  const p = page('progress'); state.handler = () => response(envelope('history', [row('old', 'done')], 'old-cursor'));
  await p.loadSection('history', true); state.handler = () => failure('INVALID_CURSOR');
  await p.loadSection('history', false); const count = state.cloudCalls.length;
  await p.loadSection('history', false); assert.strictEqual(state.cloudCalls.length, count);
  assert(p.data.history.invalidCursor && p.data.history.error && p.data.history.list.length === 1);
  assert.deepStrictEqual(state.toasts, ['分页位置已失效，请下拉刷新']);
  state.handler = (name, data) => response(envelope(data.section, data.section === 'history' ? [row('fresh', 'done')] : [row('mine')]));
  await p.onPullDownRefresh();
  assert.strictEqual(state.cloudCalls.at(-1).data.cursor, null); assert.strictEqual(p.data.history.list[0]._id, 'fresh');
  assert(!p.data.history.invalidCursor && !p.data.history.error);
});
test('JU-20', '刷新失败后重试仍用失败的null游标，不错误追加旧后页', async () => {
  const p = page('progress'); state.handler = () => response(envelope('current', [row('old')], 'old-cursor'));
  await p.loadSection('current', true); state.handler = () => failure('INTERNAL'); await p.loadSection('current', true);
  state.handler = () => response(envelope('current', [row('fresh')]));
  await p.loadSection('current', false); assert.strictEqual(state.cloudCalls.at(-1).data.cursor, null);
  assert.deepStrictEqual(p.data.current.list.map(r => r._id), ['fresh']);
});
for (const [id, bad] of [
  ['JU-21', d => Object.assign(d, { schemaVersion: 2 })], ['JU-22', d => Object.assign(d, { section: 'history' })],
  ['JU-23', d => Object.assign(d, { hasMore: 'false' })], ['JU-24', d => Object.assign(d, { hasMore: true, nextCursor: null })],
  ['JU-25', d => Object.assign(d, { list: [row('wrong', 'done')] })], ['JU-26', d => Object.assign(d, { list: null })],
]) test(id, '畸形listMine拒绝且不宣称完整历史：' + id, async () => {
  const p = page('progress'); state.handler = () => response(bad(envelope('current', [row('a')])));
  await p.loadSection('current', true); assert(p.data.current.error); assert(!p.data.current.loaded);
  assert.strictEqual(p.data.current.list.length, 0); assert.strictEqual(state.cloudCalls.length, 1);
});
test('JU-27', '旧list式信封不降级、不将20条当完整历史', async () => {
  const p = page('progress'); state.handler = () => response({ list: Array.from({ length: 20 }, (_, i) => row(String(i))) });
  await p.loadSection('current', true); assert(p.data.current.error); assert(!p.data.current.loaded);
  assert.strictEqual(state.cloudCalls[0].data.action, 'listMine');
});
test('JU-28', '同身份旧分页响应不能覆盖较新的刷新', async () => {
  const p = page('progress'); const d = deferred(); state.handler = () => d.promise;
  const old = p.loadSection('current', true);
  state.handler = () => response(envelope('current', [row('new')]));
  await p.loadSection('current', true); d.resolve(response(envelope('current', [row('old')]))); await old;
  assert.strictEqual(p.data.current.list[0]._id, 'new');
});
test('JU-29', '失权清空两区和详情、关闭底栏，不显示旧数据', async () => {
  const p = page('progress'); await p.onLoad({}); p.setData({ 'current.list': [row('private')], detail: row('private'), detailVisible: true });
  state.handler = () => failure('FORBIDDEN'); await p.loadSection('history', true);
  assert(!p.data.identityReady && !session.currentIdentity()); assert.strictEqual(p.data.current.list.length, 0);
  assert.strictEqual(p.data.detail, null); assert(!p.data.detailVisible && !p.data.navRole);
});
test('JU-30', '身份切换立即清详情，迟到列表不能恢复内容', async () => {
  const p = page('progress'); await p.onLoad({}); const d = deferred(); state.handler = () => d.promise;
  p.setData({ detailVisible: true, detail: row('private') }); const work = p.loadSection('history', true);
  identity({ role: 'finance' }); assert.strictEqual(p.data.detail, null);
  d.resolve(response(envelope('history', [row('old', 'done')]))); await work; assert.strictEqual(p.data.history.list.length, 0);
});
test('JU-31', '详情较慢A不覆盖B；关闭后迟到详情不重开', async () => {
  const p = page('progress'); const d = deferred(); state.handler = () => d.promise; const a = p.openDetail('A');
  state.handler = () => response({ request: row('B') }); await p.openDetail('B');
  d.resolve(response({ request: row('A') })); await a; assert.strictEqual(p.data.detail._id, 'B');
  const slow = deferred(); state.handler = () => slow.promise; const work = p.openDetail('C'); p.onCloseDetail();
  slow.resolve(response({ request: row('C') })); await work; assert(!p.data.detailVisible && !p.data.detail);
});
test('JU-32', 'NOT_FOUND详情明确不可用、无管理详情跳转', async () => {
  const p = page('progress'); state.handler = () => failure('NOT_FOUND'); await p.openDetail('missing');
  assert(p.data.detailError.includes('不可查看')); assert(!p.data.detail && !p.data.detailLoading);
  assert.strictEqual(state.redirects.length, 0); assert.deepStrictEqual(state.cloudCalls[0].data, { action: 'list', requestId: 'missing' });
});
test('JU-33', '取消仅本人列表pending，accepted/done/伪造ID零写', async () => {
  const p = page('progress'); p.setData({ 'current.list': [row('accepted', 'accepted')], detail: row('done', 'done') });
  for (const id of ['accepted', 'done', 'forged']) await p.onCancel(event(id));
  assert.strictEqual(state.cloudCalls.length, 0); assert.strictEqual(state.modalCount, 0);
});
test('JU-34', '取消二次确认拒绝或弹窗失败，旧状态保留', async () => {
  const p = page('progress'); p.setData({ 'current.list': [row('pending')] });
  for (const confirm of [false, 'throw']) { state.modalConfirm = confirm; await p.onCancel(event('pending')); assert(!p.data.cancelSubmitting); }
  assert.strictEqual(state.cloudCalls.length, 0); assert.strictEqual(p.data.current.list[0].status, 'pending');
});
test('JU-35', '取消成功刷新两区移入历史，不乐观伪造状态', async () => {
  const p = page('progress'); p.setData({ 'current.list': [row('pending')] });
  state.handler = (name, data) => data.action === 'updateStatus' ? response({}) : response(envelope(data.section, data.section === 'current' ? [] : [row('pending', 'cancelled')]));
  await p.onCancel(event('pending'));
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['updateStatus', 'listMine', 'listMine']);
  assert.strictEqual(state.cloudCalls[0].data.status, CONFIG.REQUEST_STATUS.CANCELLED);
  assert.strictEqual(p.data.current.list.length, 0); assert.strictEqual(p.data.history.list[0].status, 'cancelled');
});
test('JU-36', '取消请求失败保旧状态，不能假成功；提交中防连点', async () => {
  const p = page('progress'); p.setData({ 'current.list': [row('pending')] }); const d = deferred(); state.handler = () => d.promise;
  const work = p.onCancel(event('pending')); await tick(); await p.onCancel(event('pending'));
  assert.strictEqual(state.cloudCalls.length, 1); d.resolve(failure('NETWORK_ERROR')); await work;
  assert.strictEqual(p.data.current.list[0].status, 'pending'); assert(!p.data.cancelSubmitting);
});
test('JU-37', '确认取消等待期间换身份，旧申请不写入', async () => {
  const p = page('progress'); const d = deferred(); const saved = wx.showModal; wx.showModal = () => d.promise;
  try { p.setData({ 'current.list': [row('a')] }); const work = p.onCancel(event('a'));
    identity({ openid: 'other-user' }); d.resolve({ confirm: true }); await work; assert.strictEqual(state.cloudCalls.length, 0);
  } finally { wx.showModal = saved; }
});
test('JU-38', '五种状态有文字和边条，缺确认兼容，未知状态不作已确认', async () => {
  const p = page('progress');
  for (const status of ['pending', 'accepted', 'done', 'cancelled', 'terminated', 'unknown']) {
    state.handler = () => response({ request: Object.assign(row(status, status), status === 'done' ? { confirmed: false } : {}) });
    await p.openDetail(status); assert(p.data.detail.statusText); assert(p.data.detail.stateClass);
    if (status === 'unknown') assert.strictEqual(p.data.detail.statusText, '状态待刷新');
    assert.strictEqual(p.data.detail.canCancel, status === 'pending');
  }
});
test('JU-39', 'R6用油提醒先显示五次订单估算，欠款只认mySummary不认旧totalDebt', async () => {
  const p = page('home');
  state.handler = (_name, data) => data.action === 'mySummary'
    ? response({ contractRevision: '2.2', outstandingCents: 1200, reviewLimitCents: 100000, hardLimitCents: 200000 })
    : response({
      list: [{ _id: 'r', amount: 10, remain: null, recorded_at: 1, paid_amount: 0, debt_amount: 0 }],
      oilEstimate: { eligible: true, sampleSize: 5, requiredSampleSize: 5, remainPercent: 20, avgDailyLitres: 3, shouldRemind: true, warnPercent: 20, latestOrderId: 'r5' },
      oilReminder: { promptReached: false, templateConfigured: false, enabled: false },
      shouldRemind: true, warnPercent: 20, totalDebt: 9999,
    });
  await p.onLoad();
  assert.strictEqual(p.data.remainPercent, 20);
  assert.strictEqual(p.data.avgDailyText, '3');
  assert.strictEqual(p.data.list[0].moneyText, '');
  const xml = text('pages/user/home/home.wxml');
  assert(!xml.includes('记录一次加油'));
  assert(!xml.includes('data-field="paid_amount"'));
  await p.refreshDebt();
  assert.strictEqual(p.data.debtText, '12');
});
test('JU-40', '五次订单字段完整映射，旧remain/capacity不再参与百分比', async () => {
  const p = page('home');
  state.handler = () => response({
    list: [], shouldRemind: false, totalDebt: 0,
    oilEstimate: { eligible: true, sampleSize: 5, requiredSampleSize: 5, remainPercent: 50, avgDailyLitres: 12.5, shouldRemind: false, warnPercent: 20, latestOrderId: 'o5' },
    oilReminder: { promptReached: true, promptDue: false, templateConfigured: false, enabled: false },
  });
  await p.loadRecords();
  assert.strictEqual(p.data.remainPercent, 50);
  assert.strictEqual(p.data.avgDailyText, '12.5');
  assert.strictEqual(p.data.oilEstimate.sampleSize, 5);
  assert(!state.cloudCalls.some(c => c.data.action === 'add'));
});
test('JU-41', 'R6移除个人记录表单与写入口，只保留订单估算与提醒状态', () => {
  const js = text('pages/user/home/home.js');
  const xml = text('pages/user/home/home.wxml');
  assert(!js.includes('onSubmitRecord()'));
  assert(!js.includes("action: 'add'"));
  assert(!xml.includes('recordAmount') && !xml.includes('onSubmitRecord'));
  assert(xml.includes('avgDailyText') && xml.includes('oilEstimate.remainingLitres') && xml.includes('暂不开放'));
});
test('JU-42', '用油入口关闭低油提醒', () => {
  assert.strictEqual(typeof page('home').onOilReminderToggle, 'undefined');
  assert(!text('pages/user/home/home.js').includes('requestSubscribeMessage'));
});
test('JU-43', '旧记录请求不覆盖新请求，失败保已显示记录', async () => {
  const p = page('home'); const d = deferred(); state.handler = () => d.promise; const work = p.loadRecords();
  state.handler = () => response({ list: [{ _id: 'new', amount: 1 }] }); await p.loadRecords();
  d.resolve(response({ list: [{ _id: 'old', amount: 1 }] })); await work; assert.strictEqual(p.data.list[0]._id, 'new');
  state.handler = () => failure('NETWORK_ERROR'); await p.loadRecords(); assert.strictEqual(p.data.list[0]._id, 'new'); assert(p.data.recordError);
});
test('JU-44', '归属换租户后旧记录/草稿清掉，新租户重拉', async () => {
  const p = page('home'); await p.onLoad(); p.setData({ 'changeForm.code': 'AAAAAA', list: [{ _id: 'private' }] });
  state.handler = (name, data) => name === 'login' ? response(Object.assign({}, base, { isRegistered: true, attribution: { tenantId: 'new', tenantName: '新代理' } })) : response({ list: [{ _id: 'new-record', amount: 2 }], oilEstimate: { eligible: false, reason: 'NEED_FIVE_ORDERS' }, oilReminder: {} });
  await p.refreshAttribution(); assert.strictEqual(p.data.changeForm.code, ''); assert.strictEqual(p.data.oilEstimate, null);
  assert.strictEqual(p.data.tenantText, '新代理'); assert.strictEqual(p.data.list[0]._id, 'new-record');
});
test('JU-45', '资料展开和滚动可恢复，表单不进入缓存/视图状态', async () => {
  const p = page('home'); await p.onLoad(); p.setData({ profileExpanded: true, 'form.amount': '33' }); p.pageScrollTop = 90; p.onHide();
  assert.deepStrictEqual(session.read('/pages/user/home/home'), { scrollTop: 90, profileExpanded: true, historyExpanded: false });
  const cached=cache.read('home');assert(cached && !Object.prototype.hasOwnProperty.call(cached.data,'form'));
  assert(!Object.values(cached.data).some(v=>v==='33')); const next = page('home'); await next.onLoad(); assert(next.data.profileExpanded);
});
test('JU-46', 'R4双身份Unicode边界/可选手机、非法零写、合法双CAS且无容量/升权字段', async () => {
  for(const identity of ['user','owner']) {
    const p=await r4Onboarding(identity);
    const good={displayName:'称呼',contactPhone:'',shopName:'门店',shopAddress:'',tenantDisplayName:'代理'};
    const invalid=[{displayName:' '},{displayName:'😀'.repeat(51)},{contactPhone:'123'},{contactPhone:'1'.repeat(12)}];
    invalid.push(identity==='user'?{shopName:''}:{tenantDisplayName:''});invalid.push(identity==='user'?{shopName:'😀'.repeat(31)}:{tenantDisplayName:'😀'.repeat(51)});
    if(identity==='user')invalid.push({shopAddress:'😀'.repeat(61)});
    for(const bad of invalid){p.setData(Object.assign({},good,bad));await p.onSave();assert.strictEqual(r4Calls('completeIdentityProfile').length,0);assert(p.data.errorMessage);}
    p.setData(Object.assign({},good,{displayName:'😀'.repeat(50),contactPhone:'',shopName:'😀'.repeat(30),shopAddress:'😀'.repeat(60),tenantDisplayName:'😀'.repeat(50)}));
    state.handler=()=>r4fail('NETWORK_ERROR');await p.onSave();const sent=r4Calls('completeIdentityProfile').at(-1).data;
    assert.strictEqual(sent.identity,identity);assert.strictEqual(sent.expectedPersonalVersion,3);assert.strictEqual(sent.expectedOnboardingVersion,7);
    assert.deepStrictEqual(Object.keys(sent.personalProfile).sort(),['contactPhone','displayName']);assert.strictEqual(sent.personalProfile.contactPhone,'');
    assert.deepStrictEqual(Object.keys(sent.identityProfile).sort(),identity==='user'?['shopAddress','shopName']:['tenantDisplayName']);r4NoAuthority(sent);
    assert(!JSON.stringify(sent).includes('oil_capacity'),'retired input is not silently transmitted');
    assert(!text('pages/account/onboarding/onboarding.wxml').includes('oil_capacity'),'capacity numeric validation retired from this entry, not claimed tested');
    const minimum=await r4Onboarding(identity);minimum.setData({displayName:'称',contactPhone:'13900000011',shopName:'店',shopAddress:'',tenantDisplayName:'代'});
    state.handler=()=>r4fail('NETWORK_ERROR');await minimum.onSave();const lower=r4Calls('completeIdentityProfile').at(-1).data;
    assert.strictEqual(lower.personalProfile.displayName,'称');assert.strictEqual(lower.personalProfile.contactPhone,'13900000011');r4NoAuthority(lower);
  }
});

test('JU-47', 'R4资料失败保非秘密输入/双CAS；认证秘密关闭清零且迟到不导航', async () => {
  const p=await r4Onboarding();p.setData({displayName:'本地称呼',shopName:'本地门店',shopAddress:'本地地址'});state.handler=()=>r4fail('NETWORK_ERROR');
  await p.onSave();assert.strictEqual(p.data.shopName,'本地门店');assert.strictEqual(p.data.shopAddress,'本地地址');assert(!p.data.saving);r4NoAuthority(r4Calls('completeIdentityProfile')[0].data);
  const c=r4Sheet();c.open();c.setData({quickPhoneAvailable:true,termsAvailable:true,consentAccepted:true});
  const d=deferred();state.handler=()=>d.promise;const work=c.onQuickPhone({detail:{code:'fixture-phone-token'}});await tick();c.close();
  assert.strictEqual(c._secrets.code,'');assert.strictEqual(c._quickPhoneToken,'');const navCount=state.navCalls.length;
  d.resolve(r4ok(r4Short(null)));await work;assert.strictEqual(state.navCalls.length,navCount);assert(!c.data.visible);assert.strictEqual(c._secrets.code,'');assert.strictEqual(c._quickPhoneToken,'');
});

test('JU-48', 'R4基础账号不能直入经营；扫码只resolve，用户确认才bindV2', async () => {
  await r4Foundation(null);assert(!session.contextReady());assert.strictEqual(r4Calls('bindV2').length,0);
  const p=await r4Bind();state.cloudCalls.length=0;state.scanResult={result:'AAAAAA'};p.onScanCode();await tick();await tick();
  assert.deepStrictEqual(state.cloudCalls.map(c=>c.data.action),['resolve']);assert(p.data.resolved.valid);assert(!p.data.bound);
  await p.onConfirm();assert.strictEqual(r4Calls('bindV2').length,1);assert.strictEqual(r4Calls('register').length,0);assert.strictEqual(r4Calls('completeIdentityProfile').length,0);
  assert(p.data.bound);r4NoAuthority(r4Calls('bindV2')[0].data);
});

test('JU-49', 'R4绑定旧成功/错误/finally不覆盖新码、短码和过期均不可确认', async () => {
  for(const oldFails of [false,true]) {
    const p=await r4Bind(),d=deferred();let first=true;
    state.handler=(name,data)=>data.action==='resolve'&&first?(first=false,d.promise):data.action==='resolve'?r4ok({valid:false,reason:'EXPIRED',code:data.code}):r4BindHandler(name,data);
    p.onCodeInput({detail:{value:'AAAAAA'}});await tick();
    p.onCodeInput({detail:{value:'BBBBBB'}});assert.strictEqual(p.data.codeInput,'AAAAAA','actual input is locked during read');assert.strictEqual(r4Calls('resolve').length,1);
    // Input handler is intentionally disabled while resolving; to replace a code the current read must end first.
    // Starting a newer explicit resolve exercises the production sequence/input guards without clearing private fields.
    p.setData({codeInput:'BBBBBB'});const newer=p.resolveCode('BBBBBB');await newer;
    assert(p.data.errorMessage.includes('过期'));const current=JSON.stringify(p.data.resolved),error=p.data.errorMessage;
    d.resolve(oldFails?r4fail('NETWORK_ERROR'):r4ok({valid:true,code:'AAAAAA',tenantName:'旧代理'}));await tick();await tick();
    assert.strictEqual(JSON.stringify(p.data.resolved),current);assert.strictEqual(p.data.errorMessage,error);assert(!p.data.resolving);
    p.onCodeInput({detail:{value:'AA'}});assert(!p.data.resolved.valid);assert(!p.data.resolving);
    await p.onConfirm();assert.strictEqual(r4Calls('bindV2').length,0);
  }
  const p=await r4Bind(),old=deferred(),latest=deferred();
  state.handler=(name,data)=>data.action==='resolve'?(data.code==='AAAAAA'?old.promise:latest.promise):r4BindHandler(name,data);
  p.onCodeInput({detail:{value:'AAAAAA'}});await tick();p.setData({codeInput:'BBBBBB'});const newer=p.resolveCode('BBBBBB');await tick();
  old.resolve(r4ok({valid:true,code:'AAAAAA',tenantName:'旧代理'}));await tick();await tick();
  assert(p.data.resolving,'old finally cannot release the newer pending read');assert.strictEqual(p.data.codeInput,'BBBBBB');assert(!p.data.resolved.valid);
  latest.resolve(r4ok({valid:false,reason:'EXPIRED',code:'BBBBBB'}));await newer;assert(!p.data.resolving);assert.strictEqual(p.data.resolved.code,'BBBBBB');
});

test('JU-50', 'R4绑定双点一次；未知结果保草稿且只手动同键同载荷重试绑定', async () => {
  const p=await r4Bind();p.onCodeInput({detail:{value:'AAAAAA'}});await tick();await tick();
  const d=deferred();state.handler=(name,data)=>data.action==='bindV2'?d.promise:r4BindHandler(name,data);
  const work=p.onConfirm();await tick();const duplicate=p.onConfirm();await tick();assert.strictEqual(r4Calls('bindV2').length,1);await duplicate;
  d.resolve(r4fail('NETWORK_ERROR'));await work;assert(p.data.pending);assert.strictEqual(p.data.codeInput,'AAAAAA');assert.strictEqual(p.data.savedShopName,'已保存门店');
  await tick();assert.strictEqual(r4Calls('bindV2').length,1,'unknown does not replay automatically');
  state.handler=r4BindHandler;await p.onConfirm();assert.strictEqual(r4Calls('bindV2').length,2);
  assert.deepStrictEqual(r4Calls('bindV2')[0].data,r4Calls('bindV2')[1].data);assert(p.data.bound);
  assert.strictEqual(r4Calls('completeIdentityProfile').length,0);assert.strictEqual(r4Calls('register').length,0);
});

test('JU-51', '申请换代理扫码只填码（只读核对）；显式提交进入pending而不擅自换tenant', async () => {
  const p = page('home');
  state.handler = (name, data) => name === 'agentCode' && data.action === 'resolve'
    ? response({ valid: true, reason: '', code: data.code, tenantId: 'other', tenantName: '目标代理' })
    : response({ requested: true, toTenantId: 'other', toTenantName: '目标代理' });
  state.scanResult = { result: 'BBBBBB' };
  p.onScanChangeCode(); await tick();
  assert.strictEqual(p.data.changeForm.code, 'BBBBBB');
  assert(state.cloudCalls.every(c => c.data.action === 'resolve'), '扫码只应触发只读核对');
  assert(p.data.changeResolved.valid, '扫码后未拿到核对结果');
  const before = session.currentIdentity().tenant;
  state.cloudCalls.length = 0;
  await p.onSubmitChange();
  assert.strictEqual(p.data.changeState, 'pending'); assert.strictEqual(session.currentIdentity().tenant, before);
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['requestChange']);
});
test('JU-52', 'R4实际返回入口先销毁私有页，再认证新账号；旧读取不能恢复/导航', async () => {
  const p=await r4Onboarding();p.setData({displayName:'旧scope私有称呼',shopName:'旧scope私有门店'});
  const runtime=r4Navigation(p),d=deferred(),originalNow=Date.now;
  try {
    state.handler=()=>d.promise;const read=p.loadProfile(false);await tick();
    await p.onBack();assert(runtime.events.length===1,'actual page must issue navigation');assert.strictEqual(runtime.events[0].action,'reLaunch');assert.strictEqual(runtime.events[0].url,'/pages/index/index');
    assert(p._unloaded,'actual reLaunch lifecycle unloads old page');assert(!runtime.stack.includes(p));
    const entry=r4Page('pages/index/index.js');runtime.mount(entry);const sheet=r4Sheet();entry.selectComponent=()=>sheet;await entry.onLoad();
    // The current entry continues an unexpired foundation; it only reopens authentication after expiry.
    Date.now=()=>originalNow()+3*3600000;
    state.handler=(name,data)=>data.action==='getRegistrationOptions'?r4ok({contractRevision:'ae-20261108-v1',terms:{available:true,termsVersion:'terms-r5',privacyVersion:'privacy-r5',termsText:'条款',privacyText:'隐私'},methods:{wechatPhone:{available:true},phoneCode:{available:false},wechat:{available:false},username:{available:false}}}):data.action==='loginOrRegister'?r4ok(r4Short(null,'new-r4-account')):r4fail('SERVICE_UNAVAILABLE');
    await entry.onLogin();await tick();assert(sheet.data.visible,'expired foundation opens actual authentication sheet');sheet.setData({quickPhoneAvailable:true,termsAvailable:true,consentAccepted:true});await sheet.onQuickPhone({detail:{code:'fixture-quick-phone-token'}});
    assert.strictEqual(session.authState().accountId,'new-r4-account');assert.strictEqual(session.entryDraft(),null);
    const before=state.navCalls.length;d.resolve(r4ok(r4View('user',{personalProfile:{displayName:'迟到私有称呼',contactPhone:''}})));await read;
    assert(!runtime.stack.includes(p));assert.strictEqual(state.navCalls.length,before);assert(!runtime.stack.some(active=>active.data.displayName==='旧scope私有称呼'));
    console.log('TRACE A07 JU-52 '+JSON.stringify({events:runtime.events,oldPageUnloaded:p._unloaded,oldPageDisplayed:runtime.stack.includes(p),lateNavigation:state.navCalls.length-before,layer:'L',native:'NOT_RUN'}));
  } finally {Date.now=originalNow;runtime.restore();}
});

test('JU-53', '原申请/记录及R4资料/绑定草稿守卫：取消/弹窗异常不丢稿，在途禁退', async () => {
  const req=page('request');req.data.form.amount='draft';state.modalConfirm=false;assert.strictEqual(await req.beforeLeave(),false);assert.strictEqual(req.data.form.amount,'draft');state.modalConfirm='throw';assert.strictEqual(await req.beforeLeave(),false);state.modalConfirm=true;assert.strictEqual(await req.beforeLeave(),true);
  const home=page('home');home.setData({'changeForm.code':'AAAAAA'});state.modalConfirm=false;assert.strictEqual(await home.beforeLeave(),false);assert.strictEqual(home.data.changeForm.code,'AAAAAA');state.modalConfirm='throw';assert.strictEqual(await home.beforeLeave(),false);state.modalConfirm=true;assert.strictEqual(await home.beforeLeave(),true);
  const onboarding=await r4Onboarding();onboarding.setData({displayName:'未保存称呼',shopName:'未保存门店'});
  for(const answer of [false,'throw']){state.modalConfirm=answer;const before=state.navCalls.length;assert.strictEqual(await onboarding.beforeLeave(),false);await onboarding.onBack();assert.strictEqual(state.navCalls.length,before);assert.strictEqual(onboarding.data.shopName,'未保存门店');}
  onboarding.setData({saving:true});state.modalConfirm=true;assert.strictEqual(await onboarding.beforeLeave(),false);onboarding.setData({saving:false});assert.strictEqual(await onboarding.beforeLeave(),true);
  const bind=await r4Bind();bind.onCodeInput({detail:{value:'AA'}});state.modalConfirm=false;assert.strictEqual(await bind.beforeLeave(),false);assert.strictEqual(bind.data.codeInput,'AA');state.modalConfirm='throw';assert.strictEqual(await bind.beforeLeave(),false);bind.setData({binding:true});state.modalConfirm=true;assert.strictEqual(await bind.beforeLeave(),false);
});

test('JU-54', '底栏、横滑与顶栏返回均调用真实页面守卫，拒绝时不跳转', async () => {
  const p = page('request'); p.data.form.amount = '20'; state.modalConfirm = false; global.getCurrentPages = () => [p];
  const barCfg = mock.loadComponent('components/bottom-nav/bottom-nav.js');
  const bar = mock.instantiateComponent(barCfg, { role: 'user', active: 'fuel', jade: true }); bar.attached();
  try { await bar.onTap({ currentTarget: { dataset: { key: 'progress' } } }); } finally { barCfg.lifetimes.detached.call(bar); }
  await swipe.navigate(p, { targetKey: 'progress', url: CONFIG.NAV.items.progress.url });
  const top = mock.instantiateComponent(mock.loadComponent('components/top-nav/top-nav.js'), { jade: true, showBack: true }); top.attached(); await top.onBack();
  assert.strictEqual(state.redirects.length, 0); assert.strictEqual(state.back, 0); assert.strictEqual(state.modalCount, 3);
});
test('JU-55', '离开确认并发只弹一次，换身份后确认不跳转', async () => {
  const p = page('request'); p.data.form.amount = '1'; const d = deferred(); const original = wx.showModal; let count = 0;
  wx.showModal = () => { count++; return d.promise; };
  try { const a = p.beforeLeave(), b = p.beforeLeave(); await tick(); identity({ openid: 'other' }); d.resolve({ confirm: true });
    assert.strictEqual(await a, false); assert.strictEqual(await b, false); assert.strictEqual(count, 1);
  } finally { wx.showModal = original; }
});
test('JU-56', '保存中禁止退出，关闭代理归属草稿取消后弹层仍在', async () => {
  const p = page('home'); p.setData({ 'changeForm.show': true, 'changeForm.code': 'AAAAAA', changeSubmitting: true });
  assert.strictEqual(await p.beforeLeave(), false); await p.onToggleChangeForm(); assert(p.data.changeForm.show);
  p.data.changeSubmitting = false; state.modalConfirm = false; await p.onToggleChangeForm(); assert(p.data.changeForm.show && p.data.changeForm.code === 'AAAAAA');
  state.modalConfirm = true; await p.onToggleChangeForm(); assert(!p.data.changeForm.show && !p.data.changeForm.code);
});
test('JU-57', '四格横滑相邻序，不循环、不在弹层内误滑', async () => {
  for (const [name, target] of [['request', 'progress'], ['progress', 'about'], ['service', 'home'], ['home', null]]) {
    const p = page(name); const before = state.redirects.length;
    p.onTouchStart({ touches: [{ clientX: 200, clientY: 20 }], timeStamp: 1000 });
    await p.onTouchEnd({ changedTouches: [{ clientX: 100, clientY: 20 }], timeStamp: 1100 });
    assert.strictEqual(state.redirects.length, before + (target ? 1 : 0));
    if (target) assert.strictEqual(state.redirects.at(-1), CONFIG.NAV.items[target].url);
  }
  const p = page('home'); p.setData({ 'changeForm.show': true }); const before = state.redirects.length;
  p.onTouchStart({ touches: [{ clientX: 200, clientY: 20 }], timeStamp: 1000 });
  await p.onTouchEnd({ changedTouches: [{ clientX: 300, clientY: 20 }], timeStamp: 1100 }); assert.strictEqual(state.redirects.length, before);
});
test('JU-58', '页面卸载后慢记录/分页/解析不再setData', async () => {
  const p = page('progress'); const d = deferred(); state.handler = () => d.promise; const work = p.loadSection('current', true); p.onUnload();
  const snapshot = JSON.stringify(p.data); d.resolve(response(envelope('current', [row('late')]))); await work; assert.strictEqual(JSON.stringify(p.data), snapshot);
});
test('JU-59', '320/375/430正文18、辅助14/15按语义、数量值48px；旧弹层不降门槛', () => {
  const resolver = scale.appResolver();
  for (const width of [320, 375, 430]) {
    for (const name of ['request', 'progress', 'home', 'service']) {
      const nodes = resolver.scanWxml(text('pages/user/' + name + '/' + name + '.wxml'), { width });
      for (const n of nodes.filter(n => n.text || n.tag === 'input' || n.tag === 'textarea')) assert(n.sizePx >= (scale.jadeSemanticFloor(n, 'body') || 16), name + ':' + n.line + '=' + n.sizePx);
      for (const n of nodes.filter(n => n.tag === 'button')) assert(n.sizePx >= (scale.jadeSemanticFloor(n, 'button') || 18));
      if (name === 'request') {
        const quantity = nodes.find(n => n.attrs.includes('id="requestAmount"'));
        assert.strictEqual(quantity.sizePx, 48); assert.strictEqual(quantity.weight, 500);
      }
    }
  }
});
test('JU-60', '新jade字体篡改负例仍会掉字号，不仅检查类名', () => {
  const source = text('app.wxss').replace('@import "styles/jade.wxss";', text('styles/jade.wxss').replace('font-size: 40px;', 'font-size: 10px;'));
  const nodes = scale.createResolver(source).scanWxml('<view class="jade jade--user"><text class="jade-value">100</text></view>');
  assert.strictEqual(nodes[1].sizePx, 10);
  const poisoned = text('app.wxss').replace('@import "styles/jade.wxss";', text('styles/jade.wxss').replace('font-size: 48px;', 'font-size: 10px;'));
  const input = scale.createResolver(poisoned).scanWxml(text('pages/user/request/request.wxml')).find(n => n.attrs.includes('id="requestAmount"'));
  assert.strictEqual(input.sizePx, 10); assert(input.sizePx < scale.jadeSemanticFloor(input, 'body'));
});
test('JU-61', '现行四输入显式辅助名称/disabled，原安全区与键盘接线保留', () => {
  for(const rel of ['pages/user/request/request.wxml','pages/user/home/home.wxml']){const inputs=text(rel).match(/<(?:input|textarea)\b[^>]*>/g)||[];assert(inputs.length>0);assert(inputs.every(tag=>tag.includes('aria-label=')&&tag.includes('disabled=')));}
  assert(text('styles/jade.wxss').includes('env(safe-area-inset-bottom)'));const p=page('home');p.onKeyboardHeight({detail:{height:280}});assert.strictEqual(p.data.keyboardHeight,280);assert(text('pages/user/home/home.wxml').includes('bindkeyboardheightchange="onKeyboardHeight"'));
  r4AssertNamedInputs(text('pages/account/onboarding/onboarding.wxml'));
});

test('JU-62', '介绍页身份变动清旧列表态但不制造目录失败（V2.1：代理名租户级、不随角色清空）', async () => {
  const p = page('service'); p.onLoad(); assert.strictEqual(p.data.agentName, '莆田'); identity({ role: 'staff' });
  assert.strictEqual(p.data.agentName, '莆田'); assert.strictEqual(p.data.list.length, 0); assert.strictEqual(state.cloudCalls.length, 0);
});

test('JU-63', '最近一单仅两区pageSize1首项，按created_at选较新历史，不读取旧list', async () => {
  const p = page('request'); state.handler = (name, data) => response(envelope(data.section,
    [Object.assign(row(data.section, data.section === 'history' ? 'done' : 'pending'), { created_at: data.section === 'history' ? 200 : 100 })]));
  await p.loadLatest(); assert.strictEqual(p.data.latest._id, 'history'); assert.strictEqual(p.data.latestState, 'ready');
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data).sort((a,b) => a.section.localeCompare(b.section)),
    [{ action: 'listMine', section: 'current', pageSize: 1, cursor: null }, { action: 'listMine', section: 'history', pageSize: 1, cursor: null }]);
});
test('JU-64', '同时间最近单按_id降序，首项有更多页不宣称完整历史', async () => {
  const p = page('request'); state.handler = (name, d) => response(envelope(d.section, [row(d.section === 'current' ? 'z' : 'a', d.section === 'current' ? 'accepted' : 'done')], 'opaque'));
  await p.loadLatest(); assert.strictEqual(p.data.latest._id, 'z'); assert.strictEqual(p.data.latestState, 'ready');
});
test('JU-65', '两区均空才显示最近单空态；一段失败不能冒充无历史', async () => {
  const p = page('request'); await p.loadLatest(); assert.strictEqual(p.data.latestState, 'empty');
  state.handler = (name,d) => d.section === 'history' ? failure('NETWORK_ERROR') : response(envelope(d.section, []));
  await p.loadLatest(); assert.strictEqual(p.data.latestState, 'error'); assert(p.data.latestError);
});
test('JU-66', '最近单失败保旧值、畸形信封/状态/ID/日期不宣称加载成功', async () => {
  const p = page('request'); p.data.latest = { _id: 'retained' };
  for (const bad of [{}, envelope('current', [row('bad','done')]), envelope('current', [Object.assign(row(''), {created_at:'bad'})]),
    envelope('current', [Object.assign(row('r'), {created_at:null})]), envelope('current',[row('a'),row('b')])]) {
    state.handler = () => response(bad); await p.loadLatest(); assert.strictEqual(p.data.latestState, 'error'); assert.strictEqual(p.data.latest._id, 'retained');
  }
});
test('JU-67', '换身份清最近单，迟到旧两区响应/卸载后不能恢复旧数据', async () => {
  const p = page('request'); await p.onLoad(); const d = deferred(); state.handler = () => d.promise;
  const work = p.loadLatest(); identity({ openid: 'other' }); assert.strictEqual(p.data.latest, null);
  d.resolve(response(envelope('current',[row('late')]))); await work; assert.strictEqual(p.data.latest, null); assert.strictEqual(p.data.latestState, 'unavailable');
  const q = page('request'), pending = deferred(); state.handler = () => pending.promise; const late = q.loadLatest(); q.onUnload();
  const old = JSON.stringify(q.data); pending.resolve(response(envelope('current',[row('unloaded')]))); await late; assert.strictEqual(JSON.stringify(q.data), old);
});
test('JU-68', '较慢最近单刷新不能覆盖新响应；读取失权清身份而不是旧单空态', async () => {
  const p = page('request'); await p.onLoad(); const d = deferred(); state.handler = () => d.promise; const old = p.loadLatest();
  state.handler = (n,e) => response(envelope(e.section,[row('new',e.section==='current'?'pending':'done')])); await p.loadLatest();
  d.resolve(response(envelope('current',[row('old')]))); await old; assert.strictEqual(p.data.latest._id, 'new');
  state.handler = () => failure('FORBIDDEN'); await p.loadLatest(); assert(!p.data.identityReady); assert.strictEqual(p.data.latest, null);
});
test('JU-69', '记录空/有/加载/失败为显式状态，失败保前数据不切空态', async () => {
  const p = page('home'); await p.loadRecords(); assert.strictEqual(p.data.recordState, 'empty');
  state.handler = () => response({list:[{_id:'r',amount:2}]}); await p.loadRecords(); assert.strictEqual(p.data.recordState, 'ready');
  const d = deferred(); state.handler = () => d.promise; const work = p.loadRecords(); assert.strictEqual(p.data.recordState, 'loading');
  d.resolve(failure('NETWORK_ERROR')); await work; assert.strictEqual(p.data.recordState, 'error'); assert.strictEqual(p.data.list.length, 1);
  const xml = text('pages/user/home/home.wxml'); assert(xml.includes('wx:if="{{recordState === \'empty\'}}"'));
  assert(/jade-history-empty[^\n]+\n\s*<block wx:else>/.test(xml)); assert(!xml.includes('!list.length'));
});
test('JU-70', '历史/资料默认折叠，返回保展开，身份切换立即收起', async () => {
  const p = page('home'); await p.onLoad(); assert(!p.data.historyExpanded && !p.data.profileExpanded);
  p.onToggleHistory(); p.onToggleProfile(); p.onHide(); const q=page('home'); await q.onLoad(); assert(q.data.historyExpanded && q.data.profileExpanded);
  identity({openid:'newer'}); assert(!q.data.historyExpanded && !q.data.profileExpanded && q.data.recordState === 'unavailable');
});

test('JU-71', '失败后的缓存回显仍保持error状态，不把未重试成功伪装成空', async () => {
  const p=page('home'); await p.onLoad(); assert.strictEqual(p.data.recordState,'empty');
  state.handler=()=>failure('NETWORK_ERROR'); await p.loadRecords(); assert.strictEqual(p.data.recordState,'error');
  await p.hydrateAndMaybeFetch(); assert.strictEqual(p.data.recordState,'error'); assert(p.data.recordError);
  state.handler=emptyCloud; await p.loadRecords(); assert.strictEqual(p.data.recordState,'empty'); assert.strictEqual(p.data.recordError,'');
});

test('JU-72', 'R1日期14px只继承最近单辅助语义，主正文不放宽', () => {
  const nodes=scale.appResolver().scanWxml(text('pages/user/request/request.wxml'));
  const date=nodes.find(n=>n.classes.includes('jade-latest-date'));assert.strictEqual(date.sizePx,14);assert.strictEqual(scale.jadeSemanticFloor(date,'body'),14);
  const negative=scale.appResolver().scanWxml('<view class="jade jade--layer"><view class="jade-main-work"><text class="jade-latest-date">正文</text></view></view>')[2];
  assert.strictEqual(scale.jadeSemanticFloor(negative,'body'),18);
});
test('JU-73', 'R1实时48项包括bottom-nav.wxss与runner自身实际字节/hash', () => {
  const manifest=runtimeManifest(),runner=manifest.find(f=>f.path==='tools/local-test/run-jade-user.js');
  assert.strictEqual(manifest.length,48);assert(manifest.some(f=>f.path==='components/bottom-nav/bottom-nav.wxss'));
  assert.strictEqual(runner.bytes,fs.statSync(__filename).size);
  assert.strictEqual(runner.sha256,require('crypto').createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'));
});
async function restorationUnit(corrupt, check) {
  const app=getApp(),originalPages=global.getCurrentPages;
  const previousStorageInfo=wx.getStorageInfoSync,previousUpdate=app.updateSession;
  wx.getStorageInfoSync=()=>({keys:Object.keys(state.storage)});app.updateSession=session.updateSession;
  global.getCurrentPages=()=>[{route:'pages/index/index',data:{loading:false}}];
  const mini={evaluate:async(fn,...args)=>fn(...args),currentPage:async()=>({path:'pages/index/index'}),reLaunch:async()=>({path:'pages/index/index'}),restoreWxMethod:async()=>{
    wx.cloud.callFunction=app._jadeSavedCloudCall;if(corrupt)app.globalData.role='corrupted';}};
  const result={},ctx={mini,result,flush(){},beginCleanup(){}};
  try {
    await saveRuntimeSession(mini);const before=app._jadeR1Backup.data.profile.nick_name;
    app.globalData.profile.nick_name='changed-local-reference';assert.strictEqual(app._jadeR1Backup.data.profile.nick_name,before);
    if(corrupt==='unknown') {
      app._jadeR1Backup.ownedIdentity=true;app.globalData.openid='unknown-identity-local-unit';
      await assert.rejects(()=>cleanupRuntime(ctx,true,true));assert.strictEqual(app.globalData.openid,'unknown-identity-local-unit');assert(app._jadeR1Backup);
    }
    else if(corrupt){await assert.rejects(()=>cleanupRuntime(ctx,true,true));assert(result.cleanup.backupRetained);assert(!result.cleanup.sessionRestored);assert(app._jadeSavedSession&&app._jadeR1Backup&&app._jadeFixture);}
    else {await cleanupRuntime(ctx,true,true);assert(result.cleanup.sessionRestored&&result.cleanup.cloudRestored&&result.cleanup.fixtureRemoved&&result.cleanup.savedRemoved);}
  } finally {
    if(app._jadeR1Backup) {app.globalData=app._jadeR1Backup.data;wx.cloud.callFunction=app._jadeSavedCloudCall;}
    delete app._jadeR1Backup;delete app._jadeSavedSession;delete app._jadeSavedCloudCall;delete app._jadeFixture;global.getCurrentPages=originalPages;
    if(previousStorageInfo)wx.getStorageInfoSync=previousStorageInfo;else delete wx.getStorageInfoSync;
    if(previousUpdate)app.updateSession=previousUpdate;else delete app.updateSession;
  }
  if(check) await check(result);
}
test('JU-74', 'R1恢复快照深拷贝，逐字段和存储核验成功后删除备份', ()=>restorationUnit(false));
test('JU-75', 'R1恢复核验失败保留备份和夹具，不假报四项清理通过', ()=>restorationUnit(true));
test('JU-76', 'R1逐公开API限时落盘，超时路径先finally清理后断开', () => {
  const source=text('tools/local-test/run-jade-user.js');
  assert(!/setTimeout\(\(\) => \{ console\.log\('(?:SIMULATOR_TIMEOUT|P3_VISUAL_TIMEOUT)'/.test(source));
  assert(source.includes("item.status = 'failed'; item.error"));
  assert(source.includes('await cleanupRuntime(ctx,saved,mockInstalled)'));assert(source.includes('await cleanupRuntime(ctx,saved,installed)'));
});
test('JU-77', 'R1未知身份不由恢复程序覆盖，备份保留交X', ()=>restorationUnit('unknown'));

test('JU-78', 'R2日期断言改为分项证据判定：旧whiteSpace严格断言不保留，能力探测/公开查询/源码规则分项留证', () => {
  const source=runnerImplementationSource();
  assert(!/assert\.strictEqual\(result\.latestDate\.whiteSpace/.test(source),'旧whiteSpace严格断言仍在');
  assert(source.includes('result.latestDateEvidence=evaluateDateEvidence('),'视觉模式未接入分项证据判定');
  assert(source.includes('styleProbe'),'缺少单节点能力探测记录');
  assert(source.includes('publicQuery'),'缺少第二条公开测量层记录');
  assert(source.includes('readSourceRule'),'缺少源码规则静态证据');
  assert(source.includes('containingNote'),'缺少日期所属容器几何对照');
});
test('JU-79', 'R2日期分项证据评估：缺节点/截断/拆行/字号与容器未取得/源码非nowrap均FAIL，正例才PASS', () => {
  const ok={text:'2026-09-28',expectedText:'2026-09-28',font:'14px',width:71.57,height:21.7,containerWidth:300,sourceRule:{whiteSpace:'nowrap'}};
  assert.strictEqual(evaluateDateEvidence(ok).verdict,'PASS',JSON.stringify(evaluateDateEvidence(ok).problems));
  const negatives={缺乏文本:{...ok,text:''},截断文本:{...ok,text:'2026-09-2'},带空格:{...ok,text:'2026-09-2 8'},
    宽未取得:{...ok,width:0},高未取得:{...ok,height:0},字号未取得:{...ok,font:null},
    拆行:{...ok,height:43.4},容器未取得:{...ok,containerWidth:null},宽度超容器:{...ok,width:320},
    源码非nowrap:{...ok,sourceRule:{whiteSpace:'normal'}},源码未读取:{...ok,sourceRule:null}};
  for(const [name,bad] of Object.entries(negatives)) assert.strictEqual(evaluateDateEvidence(bad).verdict,'FAIL',name+'未被判FAIL');
});
test('JU-80', 'R2清理三事实分离：备份存在/恢复成功/后查无残留分别记录，不再默认backupRetained:true', () => {
  const source=runnerImplementationSource();
  assert(source.includes('result.cleanupFacts'),'缺少三事实记录');
  assert(source.includes('result.cleanupObservation'),'缺少清理前只读观测');
  assert(source.includes('result.cleanupPostCheck'),'缺少清理后独立复看');
  assert(source.includes('result.sdkMethodRestore'),'缺少SDK替身恢复单独记录');
  assert(!source.includes("result.cleanup||{backupRetained:true}"),'仍用默认值冒充备份存在');
  assert(source.includes("console.log('R2_RESULT_SUMMARY='"),'缺少console与JSON一致的摘要');
});
test('JU-81', 'R2主失败与清理失败分离：result.error取主失败文本，失败后仅一次有界最小探针', () => {
  const source=runnerImplementationSource();
  assert(source.includes('result.error = (result.primaryFailedStage && result.primaryFailedStage.error) || errorText(error)'),'主失败未落到result.error');
  assert(source.includes('failureProbe'),'缺少失败后最小探针');
  assert(source.includes('失败后仅执行这一次有界最小探针'),'探针未声明有界且不重跑');
  assert(source.includes("console.log('R1_CLEANUP_ERROR='"),'清理错误未单独打印');
});
test('JU-82', 'R2结果自带当前48项manifest文件与项目记录，便于对应当前hash', () => {
  const source=runnerImplementationSource();
  assert(source.includes("'source-manifest.json'"),'缺少manifest落盘');
  assert(source.includes('result.project'),'缺少项目记录');
  assert.strictEqual(runtimeManifest().length,48);
});
test('JU-83', 'R2三事实行为核验：成功路径同时给出备份存在、恢复成功、后查无残留', async () => {
  await restorationUnit(false, result => {
    assert(result.cleanupObservation&&result.cleanupObservation.observed===true&&result.cleanupObservation.backupPresent===true,'备份存在的事实缺失');
    assert(result.cleanupFacts&&result.cleanupFacts.backupObserved&&result.cleanupFacts.backupObserved.present===true,'三事实之一缺失');
    assert(result.cleanupFacts.restoreVerified&&result.cleanupFacts.restoreVerified.overall===true,'三事实之二缺失');
    assert(result.cleanupFacts.postCleanupResidue&&result.cleanupFacts.postCleanupResidue.observed===true,'三事实之三缺失');
    assert(result.cleanupPostCheck.backupPresent===false&&result.cleanupPostCheck.savedSessionPresent===false&&result.cleanupPostCheck.fixturePresent===false,'后查仍有残留');
    assert(result.sdkMethodRestore&&result.sdkMethodRestore.attempted===true,'SDK替身恢复未单独记录');
  });
});
test('JU-84', 'R2恢复失败只报已核事实：备份保留、恢复未通过、后查仍有残留，不冒充成功', async () => {
  await restorationUnit(true, result => {
    assert(result.cleanup&&result.cleanup.backupRetained===true,'恢复失败未保留备份');
    assert(result.cleanupFacts.backupObserved.present===true,'备份存在事实缺失');
    assert(result.cleanupFacts.restoreVerified.overall===false,'恢复未通过却报成功');
    assert(result.cleanupFacts.postCleanupResidue.observed===true&&result.cleanupFacts.postCleanupResidue.backupPresent===true,'后查残留未记录');
    assert(/恢复核验/.test(String(result.cleanupError)),'清理错误未落盘');
  });
});

/** R3：用合成敏感标记执行真实清理函数，分别捕获结果对象、console 与 flush 落盘。 */
async function privacyUnit(branch) {
  const marker='SENSITIVE-OPENID-MARKER-7f3a9c41';
  const app=getApp(),originalPages=global.getCurrentPages,originalLog=console.log;
  const previousStorageInfo=wx.getStorageInfoSync,previousUpdate=app.updateSession;
  wx.getStorageInfoSync=()=>({keys:Object.keys(state.storage)});app.updateSession=session.updateSession;
  global.getCurrentPages=()=>[{route:'pages/index/index',data:{loading:false}}];
  const mini={evaluate:async(fn,...args)=>fn(...args),currentPage:async()=>({path:'pages/index/index'}),
    reLaunch:async()=>({path:'pages/index/index'}),restoreWxMethod:async()=>{wx.cloud.callFunction=app._jadeSavedCloudCall;}};
  const result={},flushed=[],logs=[];let thrown=null,backupRetained=null,identityUntouched=null,cleanup=null;
  const ctx={mini,result,flush(){flushed.push(JSON.stringify(result));},beginCleanup(){}};
  try {
    if(branch!=='no-fixture') await saveRuntimeSession(mini);
    if(branch==='normal') {app._jadeR1Backup.ownedIdentity=false;app._jadeR1Backup.data.openid=marker;app.globalData.openid=marker;}
    else if(branch==='unknown') {app._jadeR1Backup.ownedIdentity=true;app.globalData.openid=marker;}
    else {app.globalData.openid=marker;}
    console.log=(...parts)=>logs.push(parts.map(part=>typeof part==='string'?part:JSON.stringify(part)).join(' '));
    try { await cleanupRuntime(ctx,branch!=='no-fixture',branch!=='no-fixture'); }
    catch(error) { thrown=String(error.message); }
    backupRetained=!!getApp()._jadeR1Backup;identityUntouched=getApp().globalData.openid===marker;
    cleanup=result.cleanup||null;
  } finally {
    console.log=originalLog;
    if(app._jadeR1Backup){app.globalData=app._jadeR1Backup.data;wx.cloud.callFunction=app._jadeSavedCloudCall;}
    delete app._jadeR1Backup;delete app._jadeSavedSession;delete app._jadeSavedCloudCall;delete app._jadeFixture;
    global.getCurrentPages=originalPages;
    if(previousStorageInfo)wx.getStorageInfoSync=previousStorageInfo;else delete wx.getStorageInfoSync;
    if(previousUpdate)app.updateSession=previousUpdate;else delete app.updateSession;
  }
  return {branch,marker,result,cleanup,flushed,logs,thrown,backupRetained,identityUntouched};
}
test('JU-85', 'R3清理三分支只输出布尔/有限枚举：合成敏感标记不进入结果、console或flush', async () => {
  const outcomes={};
  for(const branch of ['normal','unknown','no-fixture']) {
    const run=await privacyUnit(branch);outcomes[branch]=run;
    const surfaces={result:JSON.stringify(run.result),console:run.logs.join('\n'),flush:run.flushed.join('\n')};
    for(const [surface,text] of Object.entries(surfaces))
      assert(!text.includes(run.marker),branch+' 分支的 '+surface+' 出现原始标识');
    const obs=run.result.cleanupObservation;
    assert(obs&&obs.observed===true,branch+' 缺少清理前观测');
    assert.strictEqual(typeof obs.identityPresent,'boolean',branch+' identityPresent 非布尔');
    assert.strictEqual(typeof obs.knownFixtureIdentity,'boolean',branch+' knownFixtureIdentity 非布尔');
    assert.strictEqual(typeof obs.identityMatchesBackup,'boolean',branch+' identityMatchesBackup 非布尔');
    assert(['known-fixture','unknown','unobserved'].includes(obs.identityState),branch+' identityState 不是有限枚举：'+obs.identityState);
  }
  const normal=outcomes.normal;
  assert.strictEqual(normal.result.cleanupObservation.identityPresent,true,'正常分支未记录身份存在');
  assert.strictEqual(normal.result.cleanupObservation.identityMatchesBackup,true,'正常分支未记录归属匹配');
  assert(normal.cleanup&&normal.cleanup.backupRetained===false,'正常分支未完成恢复');
  assert(normal.result.cleanupFacts.restoreVerified.overall===true,'正常分支恢复判定退化');
  const unknown=outcomes.unknown;
  assert(unknown.thrown&&/不覆盖未知状态/.test(unknown.thrown),'未知身份未被拒绝');
  assert.strictEqual(unknown.identityUntouched,true,'未知身份被改写');
  assert.strictEqual(unknown.backupRetained,true,'未知身份未保留备份');
  assert.strictEqual(unknown.result.cleanupObservation.identityState,'unknown','未知身份枚举不符');
  const noFixture=outcomes['no-fixture'];
  assert.strictEqual(noFixture.thrown,null,'未安装夹具分支不应抛错');
  assert(noFixture.cleanup&&noFixture.cleanup.state==='fixture-never-installed','未安装夹具分支状态不符');
  assert.strictEqual(noFixture.result.cleanupObservation.identityPresent,true,'已有原会话时应只记录身份存在');
  assert.strictEqual(noFixture.identityUntouched,true,'未安装夹具分支改动了原会话');
});
test('JU-86', 'R3场景/身份追踪改写为固定夹具标签与有限枚举，不再携带原始标识', () => {
  const source=runnerImplementationSource();
  assert(!source.includes('openid:typeof g.openid'),'清理观测仍直接输出原始标识');
  // 只针对真正的泄漏构造；受控内存备份与夹具登录载荷按§6必须保留，不做笼统禁令。
  assert(!/fixtureMode:value,longName:!!longName,identityChanged[^}]*openid:/.test(source),'场景身份追踪仍直接输出原始标识');
  assert(!source.includes('identity:last?last.openid'),'scenarios 仍携带原始标识');
  assert(source.includes('identityLabel'),'缺少固定夹具标签');
  assert(source.includes('identityState'),'缺少有限枚举 identityState');
  assert(source.includes('FIXTURE_IDENTITIES'),'缺少夹具身份单一定义');
  assert(source.includes('_jadeSavedSession=clone({openid:a.globalData.openid'),'受控内存备份被误删或改写');
});
test('JU-87', '进度页静态：无“刷新/重试本区/行内错误”，保留加载更多与空态，列表行改rowStateClass', () => {
  const xml = text('pages/user/progress/progress.wxml');
  assert(!xml.includes('bindtap="onRefresh"'), '仍保留点击刷新入口');
  assert(!xml.includes('>刷新<'), '仍保留“刷新”按钮文案');
  assert(!xml.includes('重试本区'), '仍保留“重试本区”按钮');
  assert(!xml.includes('{{area.error}}'), '仍渲染行内错误文案');
  assert(xml.includes('{{area.hasMore && !area.error}}'), '“加载更多”条件被改动');
  // A04 补充 01 迁移（X）：空态条件改 area.empty 派生布尔（原 area.list.length 串被裁定替换）
  assert(xml.includes('{{area.loaded && !area.loading && !area.error && area.empty}}'), '空态条件被改动');
  assert(!xml.includes('area.list.length'), '空态仍用数组 .length（A04 补充 01 已归零）');
  assert(xml.includes('bindtap="onLoadMore"'), '“加载更多”入口缺失');
  assert(xml.includes('jade-progress-state {{item.rowStateClass}}'), '历史行未改用rowStateClass');
  assert(xml.includes('jade-progress-state {{detail.stateClass}}'), '详情弹层状态类被改动');
});
test('JU-88', '失败toast按原因分文案；FORBIDDEN不进toast且沿用整页清身份', async () => {
  const p = page('progress');
  state.handler = () => failure('INVALID_CURSOR');
  await p.loadSection('history', true);
  assert.deepStrictEqual(state.toasts, ['分页位置已失效，请下拉刷新']);
  assert(p.data.history.invalidCursor && p.data.history.error === '分页位置已失效，请下拉刷新');
  state.toasts.length = 0; state.handler = () => failure('NETWORK_ERROR', '加载失败');
  await p.loadSection('history', true);
  assert.deepStrictEqual(state.toasts, ['网络暂不可用，请稍后重试']);
  state.toasts.length = 0; state.handler = () => failure('INTERNAL', '服务开小差');
  await p.loadSection('history', true);
  assert.deepStrictEqual(state.toasts, ['服务开小差']);
  assert.strictEqual(p.failText({ code: 'INTERNAL', message: '' }), '加载失败，请下拉重试');
  state.toasts.length = 0; state.handler = () => failure('FORBIDDEN', '当前账号无法访问');
  await p.loadSection('history', true);
  assert.deepStrictEqual(state.toasts, []);
  assert.strictEqual(p.data.identityReady, false); assert(p.data.errorMessage.includes('没有查看权限'));
});
test('JU-89', '同因3秒去重：同动作两区同因一条，窗口内不重复，过期可再弹，异因各自弹', async () => {
  const realNow = Date.now; let clock = 1700000000000; Date.now = () => clock;
  try {
    const p = page('progress');
    state.handler = () => failure('NETWORK_ERROR', '加载失败');
    await p.onLoad({});
    assert.deepStrictEqual(state.toasts, ['网络暂不可用，请稍后重试'], '同一次动作两个分区同因应只弹一条');
    await p.loadSection('history', false);
    assert.strictEqual(state.toasts.length, 1, '3秒窗口内同因不应重复');
    clock += 3001;
    await p.loadSection('history', true);
    assert.strictEqual(state.toasts.length, 2, '窗口过期后同因可再弹');
    state.toasts.length = 0; clock += 3001;
    state.handler = (name, data) => data.section === 'current' ? failure('NETWORK_ERROR') : failure('INTERNAL', '服务开小差');
    await p.onLoad({});
    assert.deepStrictEqual(state.toasts.slice().sort(), ['服务开小差', '网络暂不可用，请稍后重试'].sort(), '不同原因应各自可弹');
  } finally { Date.now = realNow; }
});
test('JU-90', '历史终态：完成/取消黑色纯文本，待确认/终止保留标签，详情沿用状态框只随文案', async () => {
  const p = page('progress');
  state.handler = () => response(envelope('history', [row('done-ok', 'done'),
    Object.assign(row('done-pending', 'done'), { confirmed: false }), row('cancelled', 'cancelled'), row('terminated', 'terminated')]));
  await p.loadSection('history', true);
  const byId = id => p.data.history.list.find(r => r._id === id);
  assert.strictEqual(byId('done-ok').statusText, '完成'); assert.strictEqual(byId('done-ok').rowStateClass, 'jade-state-plain');
  assert.strictEqual(byId('cancelled').statusText, '取消'); assert.strictEqual(byId('cancelled').rowStateClass, 'jade-state-plain');
  assert.strictEqual(byId('done-pending').statusText, '待确认'); assert.strictEqual(byId('done-pending').rowStateClass, 'jade-pending');
  assert.strictEqual(byId('terminated').statusText, '终止'); assert.strictEqual(byId('terminated').rowStateClass, 'jade-closed');
  state.handler = () => response({ request: row('done-ok', 'done') });
  await p.openDetail('done-ok');
  assert.strictEqual(p.data.detail.statusText, '完成'); assert.strictEqual(p.data.detail.stateClass, 'jade-confirmed');
  const rule = (text('styles/jade.wxss').match(/\.jade \.jade-progress-state\.jade-state-plain \{[^}]*\}/) || [''])[0];
  assert(rule.includes('#203129') && rule.includes('18px') && rule.includes('background: transparent') && rule.includes('border-left: 0'), '终态纯文本变体缺色/字号/去底边');
});
test('JU-91', '“我的”历史时间改具体日期YYYY-MM-DD，不再输出相对时间', async () => {
  const p = page('home');
  const recorded = new Date('2026-09-26T12:00:00+08:00').getTime();
  state.handler = () => response({ list: [{ _id: 'r1', amount: 20, remain: 12, recorded_at: recorded }], remainPercent: 40,
    shouldRemind: false, totalDebt: 0, latest: { recorded_at: recorded } });
  await p.loadRecords();
  assert.strictEqual(p.data.latestText, '2026-09-26'); assert.strictEqual(p.data.list[0].timeText, '2026-09-26');
  assert(!p.data.latestText.includes('天前') && !p.data.list[0].timeText.includes('天前'));
  assert(/^\d{4}-\d{2}-\d{2}$/.test(p.data.latestText) && /^\d{4}-\d{2}-\d{2}$/.test(p.data.list[0].timeText));
  const src = text('pages/user/home/home.js');
  assert(!src.includes('fromNow(') && !src.includes('天前'), '仍保留相对时间调用/文案');
});
test('JU-92', '数量超长≥10字符显示“内容较长”，缩短即消失，48px/500不变', () => {
  const p = page('request');
  const input = value => p.onInput({ currentTarget: { dataset: { field: 'amount' } }, detail: { value } });
  input('1234567890.5');
  assert.strictEqual(p.data.form.amount, '1234567890.5'); assert.strictEqual(p.data.quantityLong, true);
  input('123456789'); assert.strictEqual(p.data.quantityLong, false, '9字符不应提示');
  input('1234567890'); assert.strictEqual(p.data.quantityLong, true, '10字符应提示');
  input(''); assert.strictEqual(p.data.quantityLong, false, '清空应立即消失');
  const xml = text('pages/user/request/request.wxml');
  assert(xml.includes('id="quantityLongHint"') && xml.includes('wx:if="{{quantityLong}}"') && xml.includes('>内容较长<'), '缺超长提示节点');
  assert(/\.jade \.jade-main-quantity-input \{[^}]*font-size: 48px[^}]*font-weight: 500/.test(text('styles/jade.wxss')), '48px/500被改动');
});
test('JU-93', 'P4视觉场景静态守卫：invalidCursor支持、toast包装透传并恢复、原12图与新增3图齐全', () => {
  const src = runnerImplementationSource();
  assert(src.includes("f.mode==='invalidCursor'"), '视觉夹具缺invalidCursor');
  assert(src.includes('origShowToast') && /origShowToast\.apply\(wx,arguments\)/.test(src), 'toast包装未保留并透传原生调用');
  assert(src.includes('wx.showToast=f.origShowToast'), '场景结束未恢复原wx.showToast');
  assert(src.includes('f.toastLog'), 'toast计数日志未放进_jadeFixture');
  for (const name of ['01-request-top', '02-request-bottom', '03-progress', '04-home-folded', '05-home-history', '06-home-profile',
    '07-home-error', '08-home-empty', '09-request-empty', '10-request-error', '11-request-long-big', '12-request-long-bottom'])
    assert(src.includes("capture('" + name + "'"), '原图缺失：' + name);
  assert(src.includes("capture('03a-progress-fail-toast'") && src.includes("capture('03b-progress-fail-state'")
    && src.includes("capture('03c-progress-recovered'"), '缺P4失败/恢复三图');
});
test('JU-94', '现行R4入口/资料与桥；原介绍/详情/记录六面文案保持', () => {
  const index=text('pages/index/index.wxml');assert(index.includes('title="进入"')&&!index.includes('show-brand'));assert(index.includes('登录或注册，进入自己的服务。')&&index.includes('正在恢复登录…')&&index.includes('重试恢复'));
  assert(!index.includes('微信身份进入')&&!index.includes('这里不让用户自行选择管理身份。'));assert(index.includes('brand-mark')&&index.includes('<login-sheet'));
  const onboarding=text('pages/account/onboarding/onboarding.wxml');for(const s of ['首次资料','完善老板资料','完善客户资料','个人称呼','登录手机号已在注册时验证，不在此处填写。','登录手机号：','如需更换，请在个人资料页重新验证。','门店 / 姓名','门店地址','代理名称','保存并继续'])assert(onboarding.includes(s),'current profile missing '+s);
  assert(!onboarding.includes('data-field="contactPhone"'),'onboarding must not expose an unverified phone input');
  assert(!onboarding.includes('联系手机不改变登录凭证'),'retired optional contact-phone copy must not remain');
  const legacyRegister=text('pages/register/register.wxml');assert(!/<(?:input|textarea)\b/.test(legacyRegister)&&!legacyRegister.includes('确认注册并绑定'));
  const accountRegister=text('pages/account/register/register.wxml');
  assert(!/<(?:input|textarea)\b/.test(accountRegister),'account register is now a phone-only bridge');
  assert(accountRegister.includes('账号由手机号验证后创建')&&accountRegister.includes('手机号是唯一登录凭证'),'phone-only registration copy');
  const service=text('pages/user/service/service.wxml');assert(service.includes('aria-label="了解我们内容暂留空"')&&!service.includes('>内容暂留空<'));assert(service.includes('用油服务')&&service.includes('jade-main-title'));
  const progress=text('pages/user/progress/progress.wxml');assert(progress.includes('jade-sheet-kicker')&&progress.includes('当前申报{{profileName'));for(const label of ['申请油量','预约时间','备注','服务代理','处理进度'])assert(progress.includes(label));
  const home=text('pages/user/home/home.wxml');for(const label of ['记录一次加油','用于自己的用油提醒','本次加油量','剩余量与备注','当前剩余','保存用油记录','服务归属','核对代理后再确认','6 位代理码','核对结果','变更代理须目标管理员接受，历史数据不迁移。'])assert(home.includes(label));assert(home.includes('jade-sheet-title-27')&&home.includes('jade-main-quantity-input'));
});

test('JU-95', '原字号/数量48与热区保留；现行onboarding真实级联和节点非空', () => {
  const resolver=scale.appResolver();for(const f of ['pages/index/index.wxml','pages/register/register.wxml','pages/user/service/service.wxml']){const n=resolver.scanWxml(text(f)).find(n=>n.classes.includes('jade-main-title'));assert(n,f+' title exists');assert.strictEqual(n.sizePx,27);assert.strictEqual(n.weight,700);}
  const pTitle=resolver.scanWxml(text('pages/user/progress/progress.wxml')).find(n=>n.classes.includes('jade-main-title'));assert(pTitle);assert.strictEqual(pTitle.sizePx,23);
  const home=resolver.scanWxml(text('pages/user/home/home.wxml'));assert(home.some(n=>n.classes.includes('jade-main-title')&&n.sizePx===24));assert(home.some(n=>n.classes.includes('jade-sheet-title-27')&&n.sizePx===27));
  const q=home.find(n=>n.attrs.includes('id="recordAmount"'));assert(q);assert.strictEqual(q.sizePx,48);assert.strictEqual(q.weight,500);
  const css=text('styles/jade.wxss');assert(/\.jade \.jade-main-input \{ height: 52px/.test(css));assert(/\.jade \.jade-button \{ box-sizing: border-box; min-height: 54px/.test(css));assert(/\.jade \.jade-sheet-back \{ width: 48px; min-width: 48px; min-height: 48px/.test(css));assert(/\.jade \.jade-tap \{ min-width: 48px; min-height: 48px/.test(css));
  r4AssertTypography();
});

test('JU-96', 'R4独立绑定页与暂存码仅只读核对，明确确认前零bindV2', async () => {
  const invite=require('../../utils/invite'),p=await r4Bind(false);invite.saveInvite({code:'ZZZZZZ'});await p.onLoad();await tick();await tick();
  assert.strictEqual(p.data.codeInput,'ZZZZZZ');assert(p.data.resolved.valid);assert.strictEqual(r4Calls('bindV2').length,0);assert.strictEqual(r4Calls('register').length,0);assert.strictEqual(r4Calls('completeIdentityProfile').length,0);
  assert.deepStrictEqual(state.cloudCalls.map(c=>c.data.action),['getOnboarding','refreshContext','resolve']);
  await p.onConfirm();assert.strictEqual(r4Calls('bindV2').length,1);assert(p.data.bound);
});

test('JU-97', 'P5换代理核对：满6位才核对，未核对不发requestChange，核对后一次提交', async () => {
  const p = page('home');
  state.handler = (name, data) => {
    if (name === 'agentCode' && data.action === 'resolve')
      return response(data.code === 'BBBBBB'
        ? { valid: true, reason: '', code: data.code, tenantId: 'other', tenantName: '目标代理' }
        : { valid: false, reason: 'EXPIRED', code: data.code, tenantId: '', tenantName: '' });
    return response({ requested: true, toTenantId: 'other', toTenantName: '目标代理' });
  };
  p.onChangeCodeInput({ detail: { value: 'BBBB' } }); await tick();
  assert.strictEqual(state.cloudCalls.length, 0, '不满6位不应核对');
  p.onChangeCodeInput({ detail: { value: 'BBBBBB' } }); await tick();
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['resolve']);
  assert(p.data.changeResolved.valid && p.data.changeResolved.tenantName === '目标代理');
  state.cloudCalls.length = 0;
  p.onChangeCodeInput({ detail: { value: 'CCCCCC' } }); await tick();
  assert(p.data.changeErrorText.includes('过期'));
  await p.onSubmitChange();
  assert(!state.cloudCalls.some(c => c.data.action === 'requestChange'), '未核对不应提交');
  state.cloudCalls.length = 0;
  p.onChangeCodeInput({ detail: { value: 'BBBBBB' } }); await tick();
  await p.onSubmitChange();
  assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['resolve', 'requestChange']);
  assert.strictEqual(p.data.changeState, 'pending');
});
test('JU-98', '即便旧数据允许提示也不触发订阅和写入', async () => {
  const p = page('home');
  state.handler = () => response({ list: [], oilReminder: { enabled: true, promptDue: true, templateConfigured: true, templateId: 'tmpl-r6' } });
  await p.loadRecords();
  assert(!state.cloudCalls.some(c => ['add', 'updateOilReminder'].includes(c.data.action)));
  assert(!text('pages/common/profile/profile.js').includes('requestSubscribeMessage'));
  assert(text('pages/common/profile/profile.wxml').includes('暂不开放'));
});
test('JU-99', 'P5申报详情数据：门店副题与状态框，取消仅pending可用', async () => {
  getApp().globalData.profile = { nick_name: '测试门店', tenant_id: 'leicheng' };
  const p = page('progress');
  assert.strictEqual(p.data.profileName, '测试门店');
  state.handler = (name, data) => response({ request: { _id: data.requestId, amount: 20, status: data.requestId === 'pend' ? 'pending' : 'accepted',
    confirmed: true, expect_at: '明天上午', remark: '门口', status_logs: [] } });
  await p.openDetail('pend');
  assert.strictEqual(p.data.detail.statusText, '待接'); assert.strictEqual(p.data.detail.canCancel, true);
  assert.strictEqual(p.data.detail.stateClass, 'jade-pending');
  await p.openDetail('acc');
  assert.strictEqual(p.data.detail.canCancel, false);
});
test('JU-100', 'P5模拟器守卫：原8图与P4视觉15图不回退，新增六面补图与agentCode.resolve夹具', () => {
  const src = runnerImplementationSource();
  for (const name of ['01-enter', '02-request', '03-progress', '04-detail', '05-home', '06-record-sheet', '07-about', '08-register'])
    assert(src.includes("capture('" + name + "'"), '普通模式原图缺失：' + name);
  assert(src.includes("capture('09-register-bind'") && src.includes("capture('10-home-change'"), '缺P5六面补图');
  assert(src.includes("d.action === 'resolve'"), '模拟器夹具缺agentCode.resolve');
  assert(src.includes("capture('03a-progress-fail-toast'") && src.includes("capture('12-request-long-bottom'"), 'P4视觉图被回退');
});
test('JU-101', 'A03-R2模拟器守卫：九张订单/账面新图与只读写拒绝在位，原10图/P4/P5不回退', () => {
  const src = runnerImplementationSource();
  for (const name of ['11-orders-staff', '12-order-detail-staff', '13-complete-staff', '14-ledger-finance',
    '15-ledger-admin', '16-ledger-add-finance', '17-pending-finance', '18-pending-admin', '19-ledger-detail-finance'])
    assert(src.includes("capture('" + name + "'"), '缺A03-R2图：' + name);
  for (const name of ['01-enter', '02-request', '03-progress', '04-detail', '05-home', '06-record-sheet', '07-about',
    '08-register', '09-register-bind', '10-home-change', '03a-progress-fail-toast', '03b-progress-fail-state', '03c-progress-recovered'])
    assert(src.includes("capture('" + name + "'"), '既有图被回退：' + name);
  assert(src.includes('writeAttempts') && src.includes('FIXTURE_READONLY'), '缺只读写拒绝记录');
  assert(src.includes('A03_R2_MAPPING') && src.includes('a03-ui22-pending-admin'), '缺映射/测量登记');
});
test('JU-102', 'A03-R2a D1-D3静态守卫：页数据.length全清/派生布尔在位/老板双按钮并排', () => {
  const summaryW = text('pages/finance/summary/summary.wxml');
  const requestsW = text('pages/staff/requests/requests.wxml');
  const detailW = text('pages/staff/requests/detail.wxml');
  const ledgerW = text('pages/finance/ledger-detail/ledger-detail.wxml');
  const summaryJ = text('pages/finance/summary/summary.js');
  const requestsJ = text('pages/staff/requests/requests.js');
  const detailJ = text('pages/staff/requests/detail.js');
  const ledgerJ = text('pages/finance/ledger-detail/ledger-detail.js');
  const allW = summaryW + requestsW + detailW + ledgerW;
  assert(!/pendingRest\.length|days\.length|list\.length|req\.(remarks|items)\.length|entry\.logs\.length/.test(allW),
    '仍有页数据 .length 条件');
  assert(summaryW.includes('hasPendingRest') && summaryW.includes('showDaysLoading') && summaryW.includes('showDaysEmpty'),
    'summary 派生布尔缺失');
  assert(requestsW.includes('showListLoading') && requestsW.includes('showListEmpty'), 'requests 派生布尔缺失');
  assert(detailW.includes('req.hasNotes') && ledgerW.includes('entry.hasLogs'), 'detail/ledger 派生布尔缺失');
  assert(summaryJ.includes('hasPendingRest') && summaryJ.includes('dayFlags'), 'summary.js 派生逻辑缺失');
  assert(requestsJ.includes('listFlags') && detailJ.includes('hasNotes') && ledgerJ.includes('hasLogs'),
    '页面 JS 派生逻辑缺失');
  assert(summaryW.includes('jade-pending-actions') && summaryW.includes('wx:elif="{{pendingLatest.canOpen}}"'),
    'D3 双按钮并排结构缺失');
  // A04 补充 01 迁移（X）：组件 chips 条件改 hasPayOptions 派生布尔（.length 清零）
  const sheetW = text('components/complete-sheet/complete-sheet.wxml');
  assert(sheetW.includes('hasPayOptions') && !sheetW.includes('payOptions.length'), '组件属性条件被误删');
});

test('JU-103', 'R3静态守卫①：订单 chips 行退场、筛选收进三统计卡；折叠条与 statsCollapsed 退场', () => {
  const requestsW = text('pages/staff/requests/requests.wxml');
  const requestsJ = text('pages/staff/requests/requests.js');
  const summaryW = text('pages/finance/summary/summary.wxml');
  const summaryJ = text('pages/finance/summary/summary.js');
  assert(!requestsW.includes('jade-chips') && !requestsW.includes('class="jade-chip"'), '订单页 chips 行未退场');
  assert(requestsW.includes('bindtap="onPickCircle"') && requestsW.includes('data-key="{{item.key}}"'),
    '订单统计卡未绑定筛选');
  assert(requestsW.includes('jade-kpi--selected'), '订单统计卡选中态类缺失');
  assert(!summaryW.includes('jade-chips') && !summaryW.includes('jade-filter-link'), '账面筛选链未退场');
  assert(!summaryW.includes('jade-ledger-summary') && !summaryW.includes('本月结余'), '折叠摘要条未退场');
  assert(summaryW.includes("typeFilter === typeIncome") && summaryW.includes("typeFilter === typeExpense"),
    '账面收入/支出卡未绑定类型筛选');
  const code = summaryJ.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert(!code.includes('statsCollapsed') && !code.includes('collapseAtPx') && !code.includes('anchorLocked'),
    'statsCollapsed / 折叠抑制代码残留');
  assert(!requestsJ.includes('toastError') && !summaryJ.includes('toastError'), '仍引用 toastError');
});

test('JU-104', 'R3静态守卫②：三新组件四件套＋mixin 在位；五态文案与两张新图标同源入库；八面无系统弹层', () => {
  const crypto = require('crypto');
  ['jade-state', 'jade-dialog', 'jade-feedback'].forEach(name => {
    ['js', 'json', 'wxml', 'wxss'].forEach(ext => {
      const rel = 'components/' + name + '/' + name + '.' + ext;
      assert(fs.existsSync(path.join(mock.ROOT, rel)), '缺文件：' + rel);
    });
  });
  assert(fs.existsSync(path.join(mock.ROOT, 'components/jade-feedback/feedback-mixin.js')), '缺 feedback-mixin.js');
  assert(fs.existsSync(path.join(mock.ROOT, 'components/jade-feedback/dialog-mixin.js')), '缺 dialog-mixin.js');
  const feedbackMixin = text('components/jade-feedback/feedback-mixin.js');
  ['jadeToast', 'jadeLoading', 'jadeLoadingHide', 'withJadeLoading'].forEach(fn => {
    assert(feedbackMixin.includes(fn), 'feedback-mixin 缺方法：' + fn);
  });
  const dialogMixin = text('components/jade-feedback/dialog-mixin.js');
  ['openDialog', 'dangerPreset', '确认终止订单？', '先不操作',
    '停止后续流程，不重写已经发生的账务。', '账号将不能继续正常使用；历史记录保留。',
    '软删除当前用户记录；该微信号之后可重新注册。'].forEach(bit => {
    assert(dialogMixin.includes(bit), 'dialog-mixin 缺：' + bit);
  });
  const stateJs = text('components/jade-state/jade-state.js');
  ['还没有订单', '有新的补油申报时，会显示在这里。', '正在读取订单…', '暂时没能加载',
    '已填写的内容仍保留，请检查网络后重试。', '当前身份无法查看', '请联系管理员核实权限。',
    '暂不能提交新申报', '当前欠款已触发申报限制。请联系管理员核实；本页不提供在线还款。',
    '已填写的内容仍保留'].forEach(bit => {
    assert(stateJs.includes(bit), 'jade-state 缺目标稿原句：' + bit);
  });
  [['images/jade/active/state-wifi-off.png', 1911, 'cc5c60aaf53085e50b33ac40551b0e66f5602aedda39c14ea9c8f50ec48e21cc'],
    ['images/jade/active/state-shield-check.png', 2069, 'a162258eb555ba13e163544cdbcb6f880aca89ba2a11b4ff96010ab26ed7e7eb']]
    .forEach(row => {
      const bytes = fs.readFileSync(path.join(mock.ROOT, row[0]));
      assert.strictEqual(bytes.length, row[1], row[0] + ' 字节数不符');
      assert.strictEqual(crypto.createHash('sha256').update(bytes).digest('hex'), row[2], row[0] + ' SHA256 不符');
    });
  ['pages/staff/requests/requests.js', 'pages/staff/requests/detail.js',
    'pages/finance/summary/summary.js', 'pages/finance/ledger-detail/ledger-detail.js'].forEach(rel => {
    assert(!/wx\.(showToast|showModal|showLoading|hideLoading)/.test(text(rel)), rel + ' 仍有系统弹层');
  });
  assert(text('components/bottom-nav/bottom-nav.wxml').includes('jade-feedback'), '底栏缺 jade toast 节点');
});

test('JU-105', 'R3静态守卫③：tap-feedback 单击 activate＋dbltap 别名、无涟漪/抖动、长按只一次；宿主接线正确', () => {
  const js = text('components/tap-feedback/tap-feedback.js');
  const css = text('components/tap-feedback/tap-feedback.wxss');
  assert(js.includes("triggerEvent('activate'") && js.includes("triggerEvent('dbltap'"), 'activate/dbltap 未同刻回抛');
  assert(js.includes('longFired') && js.includes("triggerEvent('longpress'"), '长按单次口径缺失');
  assert(!js.includes('ripple') && !js.includes('shaking'), '涟漪/抖动逻辑未清');
  assert(!/animation\s*:/.test(css) && css.includes('.tap-feedback--active'), '灰态样式口径不符');
  assert(text('pages/staff/requests/requests.wxml').includes('bind:activate="onOrderTap"'), '订单行未接 activate');
  assert(text('pages/finance/summary/summary.wxml').includes('bind:activate="onEntryTap"'), '流水行未接 activate');
  // X 迁移（A03-D4）：记录页接真 staffNote，行点击口径由 onRecordDblTap（账目）改为 onOpenNote（备忘详情）。
  assert(text('pages/staff/record/record.wxml').includes('bind:dbltap="onOpenNote"'), '记录页备忘行未接 onOpenNote');
  assert(text('pages/admin/users/users.wxml').includes('bind:dbltap="onUserDblTap"'), '用户页不应改文件（靠别名）');
});

test('JU-106', 'R3静态守卫④：重叠 -17.5px / 订单硬角 0 / chips 44-15-13-10 / 金额 nowrap＋令牌色 / 选中反色', () => {
  const css = text('styles/jade.wxss');
  assert(/\.jade\.jade--manage \.jade-r4-work \{[^}]*margin-top: -18px/.test(css), '统计卡重叠量缺失');
  assert(/\.jade \.jade-order-row \{[^}]*border-radius: 0/.test(css), '订单条目不是硬角');
  assert(/\.jade \.jade-chip \{[^}]*min-height: 44px[^}]*padding: 0 13px[^}]*border-radius: 10px[^}]*font-size: 15px/.test(css),
    'chips 量值不符（44/13/10/15）');
  assert(/\.jade \.jade-ledger-row__amount \{[^}]*white-space: nowrap/.test(css), '明细金额未 nowrap');
  assert(/\.jade \.jade-ledger-card__value \{[^}]*white-space: nowrap/.test(css), '统计卡值未 nowrap');
  assert(/\.jade \.jade-stat--selected \.jade-stat__value \{ color: #FFFFFF; \}/.test(css), '统计卡选中反色缺失');
  assert(/\.jade \.jade-ledger-card--selected \.jade-ledger-card__value \{ color: #FFFFFF; \}/.test(css), '账面卡选中反色缺失');
  const t = CONFIG.THEME;
  assert.strictEqual(t.jade.action, '#2D6A55');
  assert.strictEqual(t.ledgerIncomeText, '#203129');
  assert.strictEqual(t.ledgerExpenseText, '#426B80');
  assert.strictEqual(t.jade.debt, '#C5221F');
});

test('JU-107', 'R4/R5静态守卫：全站标题700 / 三卡压入17.5 / 账面整页滚动＋页面级下拉（无内嵌球）/ 点卡200ms / 去静态缓存＋单次恢复 / 小字13-400 / 查看进度右对齐', () => {
  const css = text('styles/jade.wxss');
  assert(/\.jade \.jade-main-title \{ font-weight: 700;/.test(css), 'D1：大标题未全站 700');
  assert(/\.jade\.jade--manage \.jade-main-eyebrow \{ font-size: 13px; font-weight: 400; \}/.test(css) &&
    /\.jade\.jade--manage \.jade-main-sub \{ font-size: 13px; font-weight: 400; \}/.test(css), 'D6：hero 小字非 13/400');
  assert(/\.jade \.jade-latest-actions \.jade-main-link \{ text-align: right; \}/.test(css), 'D7：查看进度未右对齐');
  const summaryCss = text('pages/finance/summary/summary.wxss');
  assert(/\.ledger-stats \{[^}]*margin-top: -18px/.test(summaryCss), 'D2：三卡未压入 hero');
  assert(/page \{\s*background: #F1F5F2;/.test(summaryCss) && /\.ledger-page \{[\s\S]*?min-height: 100vh/.test(summaryCss),
    'R5-D1：页面/容器未按整页滚动重做');
  assert(/\.ledger-stream \{[\s\S]*?padding: 0 0 20rpx/.test(summaryCss) &&
    /\.ledger-stream-body \{ padding: 0 18px; \}/.test(summaryCss) &&
    !/\.ledger-page > \.jade-main-hero \{/.test(summaryCss), 'D3：滚动区结构未按裁定');
  const summaryW = text('pages/finance/summary/summary.wxml');
  const summaryBody = summaryW.replace(/<!--[\s\S]*?-->/g, '');
  const scrollAt = summaryBody.lastIndexOf('<view class="ledger-stream"');
  assert(scrollAt !== -1 && summaryW.indexOf('class="jade-main-hero jade-header"', scrollAt) !== -1 &&
    summaryW.indexOf('class="ledger-stats"', scrollAt) !== -1 &&
    summaryW.indexOf('class="ledger-stream-body"') !== -1, 'D3：hero/三卡未在滚动区内');
  assert(summaryBody.indexOf('<scroll-view') === -1 && summaryBody.indexOf('refresher-') === -1 &&
    summaryBody.indexOf('<pull-ball') === -1 && summaryBody.indexOf('已刷新') === -1,
    'R5-D1：内嵌滚动/下拉球链路未清干净');
  const summaryJson = JSON.parse(text('pages/finance/summary/summary.json'));
  assert(summaryJson.enablePullDownRefresh === true &&
    !(summaryJson.usingComponents && summaryJson.usingComponents['pull-ball']),
    'R5-D1：页面级下拉未开或仍注册 pull-ball');
  assert(!text('pages/finance/summary/summary.json').includes('initialRenderingCache'), 'D5：静态缓存未去');
  const summaryJ = text('pages/finance/summary/summary.js');
  const restoreBlock = (summaryJ.match(/restoreStreamScroll\(\) \{[\s\S]*?\n  \},/) || [''])[0];
  assert((restoreBlock.match(/wx\.pageScrollTo\(/g) || []).length === 1 && !restoreBlock.includes('top - 1'),
    'R5-D1：恢复位置非单次 pageScrollTo');
  assert(/onPageScroll\(e\) \{/.test(summaryJ) && summaryJ.includes('async onPullDownRefresh()') &&
    summaryJ.includes('wx.stopPullDownRefresh()') && summaryJ.includes('bottomArmed'),
    'R5-D1：onPageScroll / onPullDownRefresh 未接线');
  const requestsJ = text('pages/staff/requests/requests.js');
  assert(requestsJ.includes('this.cardScrollPending = true;') && requestsJ.includes('await this.loadList();') &&
    requestsJ.includes('if (!this.cardScrollPending) session.restorePageScroll(this.pageScrollTop);') &&
    requestsJ.includes('wx.pageScrollTo({ scrollTop: top, duration: 200 })'), 'D4：点卡滚动链路未按裁定');
  // R6：预约卡接线＋三卡切服务端 stats（本地计数/statsReliable 退役；缓存带版本位）
  const requestsCode = text('pages/staff/requests/requests.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert(requestsCode.indexOf('statsReliable') === -1 && requestsCode.indexOf('statsOf(') === -1,
    'R6：本地计数或 statsReliable 残留');
  assert(requestsCode.indexOf('function statCardsOf(') !== -1 && requestsCode.indexOf('loadStats()') !== -1 &&
    requestsCode.indexOf('statsV: 2') !== -1 && requestsCode.indexOf('entry.data.statsV === 2') !== -1,
    'R6：statCardsOf/loadStats/缓存版本位缺失');
  assert(requestsCode.indexOf("const BOOKED_VIEW = 'booked';") !== -1 &&
    requestsCode.indexOf("if (key === 'booked') return BOOKED_VIEW;") !== -1 &&
    requestsCode.indexOf("if (key === 'booked') return;") === -1,
    'R6：预约卡未接线（或仍静态）');
  assert(!text('utils/config.js').includes("booked"), 'R6：不应把 booked 写进 config');
  assert(text('tools/local-test/run-jade-foundation.js').includes('assert.strictEqual(title.weight, 700)'),
    'D1：foundation JF-50 未同步 700');
});

function offlineR4Fixture() {
  const fixture={calls:[],rejected:[],pending:0};
  let src;
  if(typeof r4ReadonlyFixture==='function') src=r4ReadonlyFixture.toString();
  else {
    const runner=runR4Runtime.toString(),start=runner.indexOf('function(options) {'),end=runner.indexOf('\n    });',start);
    src=runner.slice(start,end)+'\n}';
  }
  let realCalls=0;
  const fn=require('vm').runInNewContext('('+src+')',{getApp:()=>({_jadeFixture:fixture}),
    wx:{cloud:{callFunction:()=>{realCalls++;throw Error('禁止真实云回退');}}}});
  return {fixture,fn,realCalls:()=>realCalls};
}
test('JU-108','R4-X04 无period合法userList.detail按旧user/recent信封成功，不碰期间/真实会话',async()=>{
  const t=offlineR4Fixture();const r=await t.fn({name:'userList',data:{action:'detail',userId:'fixture-client-one'}});
  assert(r.result.ok===true&&r.result.data.user._id==='fixture-client-one');
  assert(Array.isArray(r.result.data.recent)&&t.fixture.pending===0&&t.realCalls()===0);
});
test('JU-109','R4-X04 未知/写action无period先记录只读拒绝，不抛TypeError或回落真实云',async()=>{
  const t=offlineR4Fixture();const actions=[['statistics','unknown'],['userList','deleteUser'],['oilRecord','add'],['other','detail']];
  for(const [name,action]of actions){const r=await t.fn({name,data:{action}});assert.strictEqual(r.result.code,'FIXTURE_READONLY');}
  assert.deepStrictEqual(Array.from(t.fixture.rejected),actions.map(x=>x.join('.')));assert(t.fixture.pending===0&&t.realCalls()===0);
});
test('JU-110','R4-X04 四统计action合法年/月可构造桶；缺失/非法期间只读失败，安装使用同一被测函数',async()=>{
  const t=offlineR4Fixture();
  for(const action of ['moneyOverview','customerOverview','customerRanking','customerDetail']) for(const periodType of ['month','year']) {
    const period=periodType==='month'?'2026-10':'2026';const r=await t.fn({name:'statistics',data:{action,periodType,period,userId:'fixture-client-one'}});
    assert(r.result.code===0&&Array.isArray(r.result.data.series)&&r.result.data.series.length===(periodType==='month'?31:12));
  }
  for(const data of [{action:'moneyOverview'},{action:'customerOverview',periodType:'month',period:'2026-13'},
    {action:'customerDetail',periodType:'unknown',period:'2026'}]) {
    const r=await t.fn({name:'statistics',data});assert.strictEqual(r.result.code,'FIXTURE_INVALID_ARGUMENT');
  }
  assert(runR4Runtime.toString().includes("mini.mockWxMethod('cloud.callFunction', r4ReadonlyFixture)"));
  assert(t.fixture.pending===0&&t.realCalls()===0);
});

test('JU-111', 'R4-R2/R3 取证runner：输出项目外守卫、逐步留痕、data-mode 目标与同SHA失效判定在位', () => {
  const src = runnerImplementationSource();
  assert(src.includes("fs.mkdtempSync(path.join(require('os').tmpdir(), prefix))"), '输出根未改到系统临时目录');
  assert(src.includes('运行输出目录落在项目内，拒绝启动'), '缺项目内路径拒绝守卫');
  assert(src.includes("'jade-a05-r4-r3-'"), '缺 R4-R3 运行前缀');
  assert(src.includes('R4R2_STEP='), '缺逐步留痕（API+选择器+route+模式）');
  assert(src.includes('pickByDataMode'), '缺 data-mode 准确目标选择');
  assert(src.includes('模式不同却同SHA'), '缺同 SHA 失效判定');
  assert(src.includes('await placeChartAtNav'), '缺底栏带滚动取证');
});

test('JU-112', 'R4-R4 三态取证：真值表步骤＋最后一项保护＋双开滚进底栏带＋只读底栏几何探针；X 热修保留', () => {
  const src = runnerImplementationSource();
  assert(src.includes("'03-customer-both'"), '缺双开取证步骤');
  assert(src.includes("'04-customer-consumption'"), '缺消费取证步骤');
  assert(src.includes("'04b-protect-last'"), '缺最后一项保护取证');
  assert(src.includes("'13-both-nav'"), '缺双开滚进底栏带取证');
  assert(src.includes("'14-consumption-nav'"), '缺消费滚进底栏带取证');
  assert(src.includes('15b-nav-geometry'), '缺底栏几何只读探针步骤');
  assert(src.includes('barTopDerived'), '缺 barTop＝窗口高−spacer 实高推导');
  assert(src.includes('beforeSize'), '缺 X 的 offset/size 热修（宽高走 size()）');
  assert(src.includes('x:px-Number(rect.left)'), '缺 X 的 CanvasTouch x/y 热修');
});

/** R1所有运行模式共用：当前48项、每个公开API即时留证、有界超时后先清理。 */
/** R2：源码守卫只扫实现段，避免测试断言文本自匹配。 */
function runnerImplementationSource() {
  const source = text('tools/local-test/run-jade-user.js');
  const at = source.indexOf('所有运行模式共用');
  assert(at > 0, '未找到实现段起点，源码守卫失效');
  return source.slice(at);
}
function runtimeManifest() {
  const crypto = require('crypto');
  const files = JSON.parse(text('tasks/jade-01-p3a-x-snapshot.json')).sourceFiles;
  assert.strictEqual(files.length, 48); assert(files.some(f => f.path === 'components/bottom-nav/bottom-nav.wxss'));
  return files.map(file => { const b = fs.readFileSync(path.join(mock.ROOT, file.path));
    return {path:file.path,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}; });
}
/** R2：统一错误文本，空消息不落成空串，便于主失败与清理失败分项记录。 */
function errorText(error) {
  const message = error && error.message;
  return (message === undefined || message === null || String(message) === '') ? 'empty protocol error' : String(message);
}
/** R3：夹具身份白名单单一定义；只用于小程序侧归属判断与有限枚举输出，不写进日志。 */
// X(02A-R1)：A03-R2 角色夹具身份一并纳入白名单，避免新场景换角色后收尾守卫拒绝恢复。
const FIXTURE_IDENTITIES = ['fixture-simulator-user','fixture-simulator-staff','fixture-simulator-finance','fixture-simulator-admin',
  'p3-fixture-normal','p3-fixture-normal-long'];
/** R2：从实际源码读取声明，作为独立于运行时实测的静态证据（文件＋行号＋原文）。 */
function readSourceRule(file, selector) {
  const lines = text(file).split(/\r?\n/);
  const hit = lines.findIndex(line => {
    const trimmed = line.trim();
    return trimmed.startsWith(selector + ' ') || trimmed.startsWith(selector + ' {') || trimmed.startsWith(selector + '{');
  });
  if (hit < 0) return { file, selector, declared: false, line: null, text: null, declarations: {}, whiteSpace: null, display: null };
  const raw = lines[hit].trim();
  const open = raw.indexOf('{'), close = raw.lastIndexOf('}');
  const declarations = {};
  if (open >= 0 && close > open) raw.slice(open + 1, close).split(';').forEach(pair => {
    const split = pair.indexOf(':'); if (split > 0) declarations[pair.slice(0, split).trim()] = pair.slice(split + 1).trim();
  });
  return { file, selector, declared: true, line: hit + 1, text: raw, declarations,
    whiteSpace: declarations['white-space'] === undefined ? null : declarations['white-space'],
    display: declarations['display'] === undefined ? null : declarations['display'] };
}
/** R2：日期分项证据评估。缺节点/文本截断/拆行/字号未取得都判 FAIL，不因“接口有返回值”就 PASS。 */
function evaluateDateEvidence(input) {
  const problems = [];
  const expected = input.expectedText || '', value = input.text || '';
  const fontPx = Number.parseFloat(input.font), width = Number(input.width), height = Number(input.height);
  const singleLineMax = Number.isFinite(fontPx) && fontPx > 0 ? fontPx * 1.9 : null;
  if (!value) problems.push('缺节点或文本为空');
  else if (expected && value !== expected) problems.push('文本与数据不一致：' + value + ' !== ' + expected);
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) problems.push('文本不是完整日期：' + value);
  if (!Number.isFinite(width) || width <= 0) problems.push('宽度未取得');
  if (!Number.isFinite(height) || height <= 0) problems.push('高度未取得');
  if (!Number.isFinite(fontPx) || fontPx <= 0) problems.push('字号未取得');
  if (Number.isFinite(height) && singleLineMax && height > singleLineMax) problems.push('高度' + height + 'px超过单行上限' + singleLineMax.toFixed(2) + 'px，疑似拆行');
  if (!Number.isFinite(Number(input.containerWidth)) || Number(input.containerWidth) <= 0) problems.push('日期所属容器几何未取得，缺失的测量层级不得静默通过');
  if (Number.isFinite(width) && Number.isFinite(input.containerWidth) && input.containerWidth > 0 && width > input.containerWidth + 0.5) problems.push('宽度超过所属容器，疑似溢出容器');
  if (!input.sourceRule || input.sourceRule.whiteSpace !== 'nowrap') problems.push('源码规则未声明nowrap：' + (input.sourceRule ? String(input.sourceRule.whiteSpace) : '未读取'));
  return { verdict: problems.length ? 'FAIL' : 'PASS', problems, singleLineMax,
    basis: '实测完整文本＋实测字号＋实测单行几何＋实际源码规则；white-space运行时字段单独记入latestDate.styleProbe，未取得时保留null，不参与判定也不伪填' };
}
/** R2：结果摘要与未验证字段，保证控制台输出与结果JSON一致。 */
function reportRuntimeSummary(result) {
  const stages = result.stages || [], probes = stages.filter(s => s.optional), run = stages.filter(s => !s.optional);
  result.stagesDigest = { total: stages.length, run: run.length, probes: probes.length,
    runFailed: run.filter(s => s.status === 'failed').map(s => ({ api: s.api, hint: s.hint, error: s.error })),
    probesFailed: probes.filter(s => s.status === 'failed').map(s => ({ api: s.api, hint: s.hint, error: s.error })) };
  if (!result.unverified) result.unverified = [];
  console.log('R2_RESULT_SUMMARY=' + JSON.stringify({ kind: result.kind, passed: !!result.passed,
    primaryFailedStage: result.primaryFailedStage || null, failedStage: result.failedStage || null,
    cleanup: result.cleanup || null, cleanupError: result.cleanupError || null,
    cleanupFacts: result.cleanupFacts || null, cleanupPostCheck: result.cleanupPostCheck || null,
    screenshots: (result.screenshots || []).length, stages: result.stagesDigest,
    unverified: result.unverified.map(u => u.field) }));
}
async function runtimeContext(kind, prefix) {
  const automator = require(process.env.JADE_AUTOMATOR_MODULE || 'C:/Users/180423/AppData/Local/Temp/mp-automator/node_modules/miniprogram-automator');
  // R4-R2 §4：运行期日志/截图必须先写项目外的系统临时目录；项目内路径直接拒绝启动。
  const output = fs.mkdtempSync(path.join(require('os').tmpdir(), prefix));
  const relToProject = path.relative(mock.ROOT, output);
  if (relToProject === '' || (!relToProject.startsWith('..' + path.sep) && !path.isAbsolute(relToProject))) {
    throw new Error('R4-R2：运行输出目录落在项目内，拒绝启动（' + output + '）');
  }
  const sourceFiles = runtimeManifest(), runner = sourceFiles.find(f => f.path === 'tools/local-test/run-jade-user.js');
  const result = {round:'JADE-01-P3-R2',kind,fixtureOnly:true,sourceFiles,runner,stages:[],screenshots:[],measurements:[],exceptions:[],
    scenarios:[],identityTrail:[],optionalFailures:[],cleanupUnknown:[],unverified:[],passed:false,
    project:{configAppId:JSON.parse(text('project.config.json')).appid,observedAppId:null,match:null,
      wsEndpoint:'ws://127.0.0.1:9420',projectPath:mock.ROOT}};
  let raw, route = '未采集', cleaning = false; const deadline = Date.now() + 180000;
  const flush = () => fs.writeFileSync(path.join(output,'runtime-result.json'), JSON.stringify(result,null,2)+'\n');
  fs.writeFileSync(path.join(output,'source-manifest.json'), JSON.stringify({round:'JADE-01-P3-R2',kind,generatedAt:new Date().toISOString(),
    count:sourceFiles.length,runner,files:sourceFiles},null,2)+'\n');
  async function api(name, fn, hint) {
    const item = {api:name,hint:hint || '',route,phase:cleaning?'cleanup':'run',optional:false,startedAt:new Date().toISOString(),status:'running'};
    result.stages.push(item); flush(); let timer;
    try {
      if (!cleaning && Date.now() > deadline) throw new Error('R1整体180000ms期限已到，先进入清理');
      const value = await Promise.race([Promise.resolve().then(fn),new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error(name+' timeout '+(cleaning?10000:15000)+'ms')),cleaning?10000:15000);
      })]);
      if (value && value.path && name.startsWith('MiniProgram.')) route = value.path;
      item.routeAfter = route; item.status = 'passed'; return value;
    } catch (error) {
      item.status = 'failed'; item.error = errorText(error);
      result.failedStage = {api:name,hint:hint || '',route,error:item.error};
      if(!cleaning && !result.primaryFailedStage)result.primaryFailedStage=result.failedStage;
      throw error;
    } finally {clearTimeout(timer);item.finishedAt=new Date().toISOString();flush();}
  }
  const wrapped = new WeakMap();
  function wrap(target, scope) {
    if (!target || typeof target !== 'object') return target;
    if (wrapped.has(target)) return wrapped.get(target);
    const proxy = new Proxy(target,{get(obj,key) {
      const value = obj[key]; if (typeof value !== 'function') return value;
      if (['on','disconnect'].includes(key)) return value.bind(obj);
      return async (...args) => {
        const hint = ['reLaunch','data','$','$$','style','attribute','callMethod','mockWxMethod','restoreWxMethod'].includes(key) && typeof args[0] === 'string' ? args[0] : '';
        const out = await api(scope+'.'+String(key), () => value.apply(obj,args), hint);
        if (['reLaunch','currentPage'].includes(key)) return wrap(out,'Page');
        if (key === '$') return wrap(out,'Element');
        if (key === '$$') return out.map(e => wrap(e,'Element'));
        return out;
      };
    }}); Object.defineProperty(proxy,'__jadeRaw',{value:target});wrapped.set(target,proxy);return proxy;
  }
  console.log('R1_OUTPUT='+output); flush();
  try {raw=await api('automator.connect',()=>automator.connect({wsEndpoint:'ws://127.0.0.1:9420'}));}
  catch(error){result.error=errorText(error);flush();throw error;}
  const mini=wrap(raw,'MiniProgram');
  /** R2：探针专用，失败只记入optionalFailures，不污染主失败阶段。 */
  async function soft(label, hint, fn) {
    const item = {api:label,hint:hint || '',route,phase:cleaning?'cleanup':'probe',optional:true,startedAt:new Date().toISOString(),status:'running'};
    result.stages.push(item); flush(); let timer;
    try {
      const value = await Promise.race([Promise.resolve().then(fn),new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error(label+' 探针超时 '+(cleaning?10000:15000)+'ms')),cleaning?10000:15000);
      })]);
      item.status = 'passed'; return {ok:true,value};
    } catch(error) {
      item.status = 'failed'; item.error = errorText(error);
      result.optionalFailures.push({api:label,hint:item.hint,error:item.error});
      return {ok:false,error:item.error};
    } finally {clearTimeout(timer);item.finishedAt=new Date().toISOString();flush();}
  }
  /** R2：失败后只执行这一次有界最小探针，只观察不重跑夹具。 */
  async function failureProbe() {
    const startedAt = new Date().toISOString();
    const probed = await soft('MiniProgram.evaluate','失败后一次有界最小探针', () => raw.evaluate(function () {
      const a = getApp(), pages = getCurrentPages();
      return {pageCount:pages.length,route:pages.length?pages[pages.length-1].route:null,
        fixturePresent:!!a._jadeFixture,fixturePending:a._jadeFixture?a._jadeFixture.pending:null,
        backupPresent:!!a._jadeR1Backup,cloudMethodMocked:!!(a._jadeFixture&&a._jadeSavedCloudCall)};
    }));
    return {startedAt,api:'MiniProgram.evaluate',observed:probed.ok,value:probed.ok?probed.value:null,
      error:probed.ok?null:probed.error,note:'失败后仅执行这一次有界最小探针，不重跑夹具、不重编译'};
  }
  raw.on('exception',e=>{result.exceptions.push(String(e.message||'runtime exception'));flush();});
  try {await mini.currentPage();} catch(error){result.error=errorText(error);flush();raw.disconnect();throw error;}
  return {mini,raw,result,output,flush,api,soft,failureProbe,beginCleanup(){cleaning=true;},disconnect(){raw.disconnect();}};
}
async function saveRuntimeSession(mini) {
  return mini.evaluate(() => {
    const a=getApp(); if(a._jadeFixture || a._jadeSavedSession || a._jadeR1Backup) throw new Error('已有未知恢复备份，停止注入');
    const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
    const fields=Object.keys(a.globalData), data={}; fields.forEach(k=>{data[k]=clone(a.globalData[k]);});
    const storageKeys=(wx.getStorageInfoSync().keys||[]).filter(k=>k.indexOf('cache:')===0 || k==='agent_code');
    const storage=storageKeys.map(k=>({key:k,value:clone(wx.getStorageSync(k))}));
    a._jadeR1Backup={round:'JADE-01-P3-R1',fields,data,storage,ownedIdentity:false};
    a._jadeSavedSession=clone({openid:a.globalData.openid,role:a.globalData.role,profile:a.globalData.profile,attribution:a.globalData.attribution});
    a._jadeSavedCloudCall=wx.cloud.callFunction;
    a._jadeFixture={mode:'normal',calls:[],rejected:[],pending:0,writeAttempts:[]};
    return {backupCreated:true,round:a._jadeR1Backup.round,fieldCount:fields.length,storageKeyCount:storage.length,
      restoredFieldNames:fields.slice(),savedSessionFieldNames:Object.keys(a._jadeSavedSession)};
  });
}
async function cleanupRuntime(ctx, saved, installed) {
  ctx.beginCleanup(); const {mini,result}=ctx;
  // 三事实分开记录：备份是否存在、恢复是否成功、后查是否无残留，互不替代。
  if(!result.cleanupUnknown)result.cleanupUnknown=[];
  if(!result.unverified)result.unverified=[];
  result.cleanupFacts={backupObserved:null,restoreVerified:null,postCleanupResidue:'unknown'};
  let observation={observed:false,error:'未观测'};
  try {
    observation=await mini.evaluate((known)=>{const a=getApp(),b=a._jadeR1Backup,g=a.globalData;
      const tenant=v=>(v.attribution&&v.attribution.tenantId)||(v.profile&&v.profile.tenant_id)||'';
      const present=typeof g.openid==='string'&&g.openid.length>0;
      const knownFixture=present&&known.indexOf(g.openid)>=0;
      // 归属比较在小程序侧完成：原始标识只参与判断，绝不进入返回值。
      const matches=!!b&&present&&(b.ownedIdentity?knownFixture:g.openid===b.data.openid&&g.role===b.data.role&&tenant(g)===tenant(b.data));
      return {observed:true,backupPresent:!!b,backupRound:b?b.round:null,savedSessionPresent:!!a._jadeSavedSession,
        savedCloudCallPresent:typeof a._jadeSavedCloudCall==='function',fixturePresent:!!a._jadeFixture,
        fixturePending:a._jadeFixture?a._jadeFixture.pending:null,role:typeof g.role==='string'?g.role:null,
        identityPresent:present,knownFixtureIdentity:knownFixture,
        identityState:present?(knownFixture?'known-fixture':'unknown'):'unobserved',
        identityMatchesBackup:matches,
        cloudMethodIsSavedCall:typeof a._jadeSavedCloudCall==='function'&&wx.cloud.callFunction===a._jadeSavedCloudCall};},FIXTURE_IDENTITIES);
  } catch(error) { observation={observed:false,error:errorText(error)}; }
  result.cleanupObservation=observation;
  try {
    if(!saved){
      result.cleanup={state:'fixture-never-installed',backupObserved:observation.observed?observation.backupPresent:null};
      result.cleanupUnknown.push({field:'backup/restore/postCheck',reason:'本轮未安装夹具替身，没有备份可恢复；不改动未知状态'});
      return;
    }
    if(observation.observed && !observation.backupPresent){
      result.cleanup={state:'no-backup-observed'};
      result.cleanupUnknown.push({field:'restore',reason:'清理前未观测到本轮备份，无恢复可执行；保留现状，不覆盖未知身份',failedStage:result.failedStage||null});
      if(result.primaryFailedStage||result.failedStage) throw new Error('本轮安装过夹具但清理前未观测到备份；不覆盖未知状态，交X裁定');
      return;
    }
    const owned=await mini.evaluate((known)=>{const a=getApp(),b=a._jadeR1Backup,g=a.globalData;
      const tenant=v=>(v.attribution&&v.attribution.tenantId)||(v.profile&&v.profile.tenant_id)||'';
      return !!b && b.round==='JADE-01-P3-R1' && (b.ownedIdentity
        ? known.indexOf(g.openid)>=0
        : g.openid===b.data.openid && g.role===b.data.role && tenant(g)===tenant(b.data));},FIXTURE_IDENTITIES);
    assert(owned,'缺少可识别的本轮备份或身份不匹配；不覆盖未知状态');
    // 所有业务页面先卸载，保持全云拦截；入口不自动登录。旧页票据与监听先失效。
    if(installed && (await mini.currentPage()).path!=='pages/index/index') await mini.reLaunch('/pages/index/index');
    const prepared=await mini.evaluate(()=>{
      const a=getApp(),b=a._jadeR1Backup,pages=getCurrentPages();
      const pendingClear=!!a._jadeFixture && a._jadeFixture.pending===0;
      const pageIdle=pages.length===1 && pages[0].route==='pages/index/index' && !pages[0]._routing && !pages[0].data.loading;
      if(!pendingClear || !pageIdle) return {pendingClear,pageIdle,sessionPrepared:false};
      a.updateSession(a._jadeSavedSession);
      Object.keys(a.globalData).forEach(k=>{if(!b.fields.includes(k))delete a.globalData[k];});
      b.fields.forEach(k=>{a.globalData[k]=b.data[k]===undefined?undefined:JSON.parse(JSON.stringify(b.data[k]));});
      const fixtureKeys=(wx.getStorageInfoSync().keys||[]).filter(k=>k.indexOf('cache:')===0 || k==='agent_code');
      fixtureKeys.forEach(k=>wx.removeStorageSync(k)); b.storage.forEach(x=>wx.setStorageSync(x.key,x.value));
      return {pendingClear,pageIdle,sessionPrepared:true};
    });
    result.cleanupPrepared=prepared;ctx.flush();assert(prepared.sessionPrepared,'页面或异步请求未收敛，保留恢复备份：'+JSON.stringify(prepared));
    if(installed) await mini.restoreWxMethod('cloud.callFunction');
    // SDK替身恢复（本轮mock）与原会话恢复（globalData/存储）分开记，不合成一个“恢复成功”。
    result.sdkMethodRestore=installed?{attempted:true,api:'MiniProgram.restoreWxMethod(cloud.callFunction)',separateFrom:'原会话/存储恢复'}
      :{attempted:false,reason:'本轮未安装SDK替身，无SDK方法需要恢复'};
    result.cleanup=await mini.evaluate(()=>{
      const a=getApp(),b=a._jadeR1Backup;
      function same(x,y){if(x===y)return true;if(!x||!y||typeof x!=='object'||typeof y!=='object')return false;
        const keys=Object.keys(x).sort(),other=Object.keys(y).sort();return keys.length===other.length && keys.every((k,i)=>k===other[i]&&same(x[k],y[k]));}
      const fields={};b.fields.forEach(k=>{fields[k]=same(a.globalData[k],b.data[k]);});
      const storageRestored=b.storage.every(x=>same(wx.getStorageSync(x.key),x.value));
      const currentKeys=(wx.getStorageInfoSync().keys||[]).filter(k=>k.indexOf('cache:')===0 || k==='agent_code');
      const storageKeysRestored=currentKeys.length===b.storage.length && currentKeys.every(k=>b.storage.some(x=>x.key===k));
      const cloudRestored=wx.cloud.callFunction===a._jadeSavedCloudCall;
      const sessionRestored=Object.keys(a.globalData).length===b.fields.length && Object.values(fields).every(Boolean) && storageRestored && storageKeysRestored;
      const pendingClear=a._jadeFixture.pending===0;
      if(cloudRestored && sessionRestored && pendingClear){delete a._jadeSavedSession;delete a._jadeSavedCloudCall;delete a._jadeFixture;delete a._jadeR1Backup;delete a._jadeMeasureJSON;}
      return {cloudRestored,sessionRestored,fixtureRemoved:!a._jadeFixture,savedRemoved:!a._jadeSavedSession&&!a._jadeSavedCloudCall&&!a._jadeR1Backup,
        pendingClear,storageRestored,storageKeysRestored,fields,backupRetained:!!a._jadeR1Backup};
    });
    result.cleanupFacts={
      backupObserved:{present:true,round:observation.backupRound,identityMatches:true,source:'清理前一次只读观测',
        note:'备份存在只是事实之一，不代表恢复成功'},
      restoreVerified:{sessionFields:result.cleanup.fields,storageRestored:result.cleanup.storageRestored,
        storageKeysRestored:result.cleanup.storageKeysRestored,pendingClear:result.cleanup.pendingClear,
        originalSessionRestored:result.cleanup.sessionRestored,sdkMethodRestored:result.cleanup.cloudRestored,
        fixtureRemoved:result.cleanup.fixtureRemoved,savedMarkersRemoved:result.cleanup.savedRemoved,
        overall:!!(result.cleanup.cloudRestored&&result.cleanup.sessionRestored&&result.cleanup.fixtureRemoved&&result.cleanup.savedRemoved&&result.cleanup.pendingClear)},
      postCleanupResidue:'未复看'};
    // 后查是独立一次观测：只证明当时无残留，不追溯证明恢复过程逐字段成功。
    try {
      result.cleanupPostCheck=await mini.evaluate(()=>({observed:true,backupPresent:!!getApp()._jadeR1Backup,
        savedSessionPresent:!!getApp()._jadeSavedSession,savedCloudCallPresent:!!getApp()._jadeSavedCloudCall,
        fixturePresent:!!getApp()._jadeFixture,cloudMethodIsSavedCall:wx.cloud.callFunction===getApp()._jadeSavedCloudCall}));
    } catch(error) { result.cleanupPostCheck={observed:false,error:errorText(error)}; }
    result.cleanupFacts.postCleanupResidue=result.cleanupPostCheck;
    result.cleanupUnknown.push(...(result.cleanupPostCheck.observed?[]:[{field:'postCleanupResidue',reason:'后查未取得观测值',error:result.cleanupPostCheck.error}]));
    assert(result.cleanup.cloudRestored && result.cleanup.sessionRestored && result.cleanup.fixtureRemoved && result.cleanup.savedRemoved,'恢复核验未全部通过，备份保留');
  } catch(error) {result.passed=false;result.cleanupError=errorText(error);ctx.flush();throw error;}
  finally{
    // 不用默认值代替观测：没有观测值就明确写“未取得”。
    console.log('R1_CLEANUP='+JSON.stringify(result.cleanup||{observed:false,reason:'清理未产生观测值，不用默认值代替'}));
    console.log('R1_CLEANUP_OBSERVATION='+JSON.stringify(result.cleanupObservation||null));
    console.log('R1_CLEANUP_ERROR='+JSON.stringify(result.cleanupError||null));
    console.log('R1_CLEANUP_POST_CHECK='+JSON.stringify(result.cleanupPostCheck||null));
    ctx.flush();
  }
}

/** 可重跑的微信夹具检查。端口连接权限由宿主决定，不部署或调用真实写动作。 */
async function runSimulator() {
  const ctx=await runtimeContext('A-P3-R1-six-page-fixture','jade-01-p3-r1-simulator-');
  const {mini,output,result}=ctx, exceptions=result.exceptions;
  let mockInstalled=false,saved=false;
  Object.assign(result,{modules:[],pages:[],renderFindings:[]});
  result.unverified.push({field:'viewports[320,375,430]',reason:'公开SDK无已验证的模拟器视口切换接口；不mock windowWidth冒充布局',layer:'多宽度布局'});
  result.unverified.push({field:'真云/真机',reason:'只读云响应夹具，未接真实云环境与物理设备',layer:'环境'});
  try {
    console.log('SIMULATOR_OUTPUT=' + output);
    console.log('SENTINEL=' + await mini.evaluate(() => 3));
    const sys = await mini.systemInfo();
    result.system={model:sys.model,platform:sys.platform,width:sys.windowWidth,height:sys.windowHeight,pixelRatio:sys.pixelRatio,
      safeArea:sys.safeArea,SDKVersion:sys.SDKVersion,version:sys.version,fontSizeSetting:sys.fontSizeSetting===undefined?'未采集':sys.fontSizeSetting};
    console.log('SIMULATOR_INFO=' + JSON.stringify({ model: sys.model, platform: sys.platform, width: sys.windowWidth, height: sys.windowHeight,
      pixelRatio: sys.pixelRatio, safeArea: sys.safeArea, SDKVersion: sys.SDKVersion, version: sys.version }));
    for (const target of ['utils/config.js', 'utils/nav.js']) {
      const moduleState = await mini.evaluate(function (target) {
        try {
          const value = require(target);
          return { target: target, loaded: true, exports: Object.keys(value),
            routes: target === 'utils/config.js' ? value.NAV.registeredPages : undefined,
            userKeys: target === 'utils/nav.js' ? value.availableKeys('user') : undefined };
        } catch (error) { return { target: target, loaded: false, error: String(error.message) }; }
      }, target);
      result.modules.push(moduleState);
      console.log('MODULE_GATE=' + JSON.stringify(moduleState));
    }
    assert(result.modules.every(m => m.loaded), '微信模块加载失败，停止后续页面检查');
    assert.deepStrictEqual(result.modules[0].routes, CONFIG.NAV.registeredPages, '运行时不是修后的17页配置');
    assert.deepStrictEqual(result.modules[1].userKeys, ['fuel', 'progress', 'about', 'home']);
    const appId = await mini.evaluate(() => wx.getAccountInfoSync().miniProgram.appId);
    result.projectAppIdMatch = appId === JSON.parse(text('project.config.json')).appid;
    result.project.observedAppId = appId; result.project.match = result.projectAppIdMatch;
    assert(result.projectAppIdMatch, '模拟器不是本项目');
    console.log('MODULE_GATE_PASSED=true');
    result.sessionBackup = await saveRuntimeSession(mini);
    saved = true;
    await mini.mockWxMethod('cloud.callFunction', function (options) {
      const d = options.data || {};
      const fixture = getApp()._jadeFixture;
      fixture.calls.push(options.name + '.' + d.action);
      function respond(value) {fixture.pending++;return Promise.resolve(value).then(v=>{fixture.pending--;return v;});}
      function row(id, status) { return { _id: id, amount: 120, status: status, confirmed: status !== 'done', expect_at: '明天上午',
        remark: '到店前联系', created_at: 1801641600000, updated_at: 1801645200000, status_logs: [{ status: status, at: 1801641600000, note: '' }] }; }
      function orderRow(id, status, extra) { return Object.assign(row(id, status), {
        shop_address: '老李饭店', contact_name: '老李饭店', expect_at: '今天上午', remark: '请从后门进入',
        paid_amount: status === 'pending' ? null : 3000, debt_amount: status === 'pending' ? null : 0, owner_debt: 0,
      }, extra || {}, id === 'fs-accepted' ? {
        remarks: [{ by_name: '小王', at: 1801641600000, text: '到店前先联系。' }],
        items: [{ label: '补充联系人', value: '店内经理' }],
      } : {}); }
      function ledgerEntry(id, direction, amount, at, extra) { return Object.assign({
        id: id, source: 'ledger_entry', source_type: 'manual', direction: direction, amount: amount,
        occurred_at: new Date(at).getTime(), confirmed: true,
        category_key: direction === 'expense' ? 'maintain' : 'fuel', category_text: direction === 'expense' ? '车辆维护' : '加油',
        store_name_snapshot: '老李饭店', remark: '',
      }, extra || {}); }
      function pendingEntry(id) { return ledgerEntry(id, 'income', 960, '2026-09-28T11:20:00+08:00', {
        source: 'oil_record', confirmed: false, store_name_snapshot: '阿陈面馆',
        oil_amount: 200, debt_amount: 240, request_id: 'fs-done' }); }
      function ledgerDetailEntry() { return Object.assign(ledgerEntry('le-1', 'income', 3000, '2026-09-28T09:40:00+08:00', {
        source: 'oil_record', source_type: 'order', request_id: 'fs-done', remark: '示例账目',
        change_logs: [{ field: 'remark', at: 1801641600000, by_name: '小王', from: '旧备注', to: '新备注' }] }), {}); }
      // A03-R2：写动作一律拒绝并单独记 writeAttempts（不污染既有 rejected 计数，断言其为空）
      const WRITE_ACTIONS = ['oilRequest.create', 'oilRequest.updateStatus', 'oilRequest.updateOrder', 'oilRequest.updateExpectAt',
        'oilRequest.updateRemark', 'oilRecord.add', 'oilRecord.updateOrder', 'ledgerList.addManual', 'ledgerList.updateManual',
        'ledgerList.remove', 'userList.confirmRecord', 'login.register', 'agentCode.bind', 'agentCode.requestChange'];
      if (WRITE_ACTIONS.includes(options.name + '.' + d.action)) {
        fixture.writeAttempts.push(options.name + '.' + d.action);
        return respond({ result: { ok: false, code: 'FIXTURE_READONLY', message: '夹具只读：禁止写' } });
      }
      let payload;
      if (options.name === 'login' && d.action === 'login') payload = { openid: 'fixture-simulator-user', isRegistered: true, role: 'user',
        profile: { nick_name: '模拟测试门店', tenant_id: 'leicheng', oil_capacity: 100 }, attribution: { tenantId: 'leicheng', tenantName: '莆田' } };
      else if (options.name === 'oilRecord' && d.action === 'list') payload = { list: [{ _id: 'personal-fixture', amount: 20, remain: 18, recorded_at: 1801641600000 }],
        remainPercent: 18, warnPercent: 30, shouldRemind: true, totalDebt: 0, latest: { recorded_at: 1801641600000 } };
      else if (options.name === 'oilRequest' && d.action === 'listMine') {
        if (fixture.mode === 'invalidCursor' && d.cursor) return respond({ result: { ok: false, code: 'INVALID_CURSOR', message: '夹具：分页位置失效' } });
        payload = { schemaVersion: 1, section: d.section, list: (d.section === 'current' ? [row('pending-fixture', 'pending'), row('accepted-fixture', 'accepted')]
          : d.cursor ? [row('history-last', 'cancelled')] : [row('history-first', 'done')]).slice(0, d.pageSize), hasMore: d.section === 'history' && !d.cursor,
          nextCursor: d.section === 'history' && !d.cursor ? 'opaque-fixture-next' : null };
      } else if (options.name === 'oilRequest' && d.action === 'list' && d.requestId) {
        const st = String(d.requestId).indexOf('accepted') >= 0 ? 'accepted' : String(d.requestId).indexOf('done') >= 0 ? 'done' : 'pending';
        payload = { request: orderRow(d.requestId, st) };
      } else if (options.name === 'oilRequest' && d.action === 'stats') {
        // R6-D2：三卡数字＝服务端全量（B2 四键）——夹具给固定数字，供"数字=夹具"断言
        fixture.statsCalls = (fixture.statsCalls || 0) + 1;
        payload = { pending: 4, accepted: 2, booked: 3, pendingConfirm: 1 };
      } else if (options.name === 'oilRequest' && d.action === 'list') {
        // R6-D1：记录最近一次列表请求的 status（预约卡探针要核 status:'booked'）
        fixture.lastListStatus = String(d.status || '');
        // X 补充（2026-10-05，R3 复验）：失败 / 无权限两态需要可复现夹具（目标稿 states ③/④ 实图）。
        if (fixture.mode === 'listError') return respond({ result: { ok: false, code: 'NETWORK_ERROR', message: '夹具：网络暂不可用，请重试' } });
        if (fixture.mode === 'listForbidden') return respond({ result: { ok: false, code: 'FORBIDDEN', message: '夹具：当前身份无权限' } });
        payload = fixture.mode === 'emptyList'
          ? { scope: 'all', list: [], nextCursor: '', hasMore: false }
          : { scope: 'all',
            list: [orderRow('fs-pending', 'pending'), orderRow('fs-accepted', 'accepted'),
              orderRow('fs-done', 'done', { confirmed: false, paid_amount: 960, debt_amount: 240, owner_debt: 240, alertDebt: true })],
            nextCursor: '', hasMore: false };
      }
      else if (options.name === 'ledgerList' && d.action === 'overview') payload = fixture.mode === 'emptyLedger'
        ? { month: d.month, income: 0, expense: 0, balance: 0, pendingCount: 0, ranking: [] }
        : { month: d.month, income: 128600, expense: 42180, balance: 86420, pendingCount: 3 };
      else if (options.name === 'ledgerList' && d.action === 'annualOverview') payload = { year: d.year, income: 1286000, expense: 421800, balance: 864200 };
      else if (options.name === 'ledgerList' && d.action === 'list') payload = fixture.mode === 'emptyLedger'
        ? { list: [], nextCursor: '', hasMore: false }
        : { list: d.confirmState === 'pending'
          ? (fixture.mode === 'singlePending' ? [pendingEntry('le-pending-1')] : [pendingEntry('le-pending-1'), pendingEntry('le-pending-2')])
          : [ledgerEntry('le-1', 'income', 3000, '2026-09-28T09:40:00+08:00'), ledgerEntry('le-2', 'expense', 280, '2026-09-28T14:10:00+08:00'),
            ledgerEntry('le-3', 'income', 1200, '2026-09-27T10:00:00+08:00')], nextCursor: '', hasMore: false };
      else if (options.name === 'ledgerList' && d.action === 'detail') payload = { entry: d.id === 'le-nolog'
        ? Object.assign(ledgerDetailEntry(), { id: 'le-nolog', change_logs: [] })
        : ledgerDetailEntry(), allowed: { edit: true, fields: ['category', 'remark'], confirm: false } };
      else if (options.name === 'ledgerList' && d.action === 'pendingItems') payload = { list: [pendingEntry('le-pending-1')] };
      else if (options.name === 'agentCode' && d.action === 'resolve') payload = { valid: true, reason: '', code: d.code, tenantId: 'leicheng', tenantName: '莆田' };
      else {
        fixture.rejected.push(options.name + '.' + d.action);
        return respond({ result: { ok: false, code: 'FIXTURE_ONLY', message: '本检查禁止真实写入' } });
      }
      return respond({ result: { ok: true, data: payload } });
    });
    mockInstalled = true;
    // 完整拦截已安装后才引入测试会话和触发生命周期。
    await mini.evaluate(function () {
      getApp().updateSession({ openid: 'fixture-simulator-user', role: 'user', profile: { nick_name: '模拟测试门店', tenant_id: 'leicheng', oil_capacity: 100 },
        attribution: { tenantId: 'leicheng', tenantName: '莆田' } });
      getApp()._jadeR1Backup.ownedIdentity=true; return true;
    });
    async function pageState(route) {
      const state = await mini.evaluate(function (route) {
        const pages = getCurrentPages(), p = pages[pages.length - 1];
        return { route: p && p.route, routeMatch: !!p && p.route === route,
          ownLoading: !!p && Object.prototype.hasOwnProperty.call(p.data, 'loading'),
          ownErrorMessage: !!p && Object.prototype.hasOwnProperty.call(p.data, 'errorMessage'),
          hasRetry: !!p && typeof p.onRetry === 'function', dataKeys: p ? Object.keys(p.data) : [] };
      }, route);
      result.pages.push(state); console.log('PAGE_GATE=' + JSON.stringify(state)); return state;
    }
    function componentSelector(name) {
      // SDK outerWxml中的实际标签是注册路径；CSS类型选择器需转义路径斜杠。
      return ['components', name, name].join('\\/');
    }
    async function userComponents(page, active) {
      const top = await page.$(componentSelector('top-nav')), bar = await page.$(componentSelector('bottom-nav'));
      assert(top && bar, active + '缺少实际顶栏/底栏');
      const items = await bar.data('items');
      assert.deepStrictEqual(items.map(i => i.key), ['fuel', 'progress', 'about', 'home']);
      assert.strictEqual(items.find(i => i.selected).key, active);
      const rendered = await bar.$$('image'); assert.strictEqual(rendered.length, 4);
      const images = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i], expected = '/images/jade/' + (item.selected ? 'active/' : 'inactive/') + CONFIG.NAV.jade.icons[item.key] + '.png';
        assert.strictEqual(item.selected ? item.iconActive : item.icon, expected);
        const actual = await rendered[i].attribute('src'); assert.strictEqual(actual, expected); images.push(actual);
      }
      console.log('COMPONENT_GATE=' + JSON.stringify({ active, topBrand: await top.data('showBrand'), keys: items.map(i => i.key), images }));
    }
    async function capture(name) {
      const target = path.join(output, name + '.png'); await mini.screenshot({ path: target });
      const bytes=fs.readFileSync(target),crypto=require('crypto');
      const screenshot = {path:target,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
        logicalWidth:sys.windowWidth,logicalHeight:sys.windowHeight,fontSizeSetting:result.system.fontSizeSetting,role:'user',
        pngWidth:bytes.readUInt32BE(16),pngHeight:bytes.readUInt32BE(20),codeManifest:'runtime-result.json/sourceFiles',runner:result.runner};
      screenshot.scaled=screenshot.pngWidth<sys.windowWidth;
      result.screenshots.push(screenshot); console.log('SCREENSHOT=' + target + ' bytes=' + screenshot.bytes);
    }
    async function measure(label, selectors) {
      const page = await mini.currentPage(), nodes = [];
      for (const selector of selectors) {
        const el = await page.$(selector);
        if (!el) { nodes.push({ selector: selector, found: false }); continue; }
        const size = await el.size();
        nodes.push({ selector: selector, found: true, width: Number(size.width), height: Number(size.height),
          fontSize: await el.style('font-size'), fontWeight: await el.style('font-weight'),
          background: await el.style('background-color'), color: await el.style('color'),
          borderRadius: await el.style('border-radius') });
      }
      result.measurements.push({ label: label, nodes: nodes }); console.log('P5_MEASURE=' + JSON.stringify({ label: label, nodes: nodes }));
      return nodes;
    }
    /**
     * R4-D1/D6：每个面的 hero —— 大标题 700、hero 小字 13px/400（八面统一）。
     * 断言直接用运行时计算样式，防止“只有某几页改了、其它页漏改”。
     */
    async function assertHeroFaces(label) {
      const page = await mini.currentPage();
      const title = await page.$('.jade-main-title');
      assert(title, label + '：缺 .jade-main-title');
      assert.strictEqual(await title.style('font-weight'), '700', label + '：大标题字重≠700');
      for (const cls of ['.jade-main-eyebrow', '.jade-main-sub']) {
        const node = await page.$(cls);
        assert(node, label + '：缺 ' + cls);
        assert.strictEqual(await node.style('font-size'), '13px', label + '：' + cls + ' 字号≠13px');
        assert.strictEqual(await node.style('font-weight'), '400', label + '：' + cls + ' 字重≠400');
      }
      return true;
    }
    /**
     * X 热修（2026-10-05，R3 复验；工具层问题、非生产缺陷，同类 JH-10/JH-04）：
     * 本环境 automator `Element.style('border-radius')` 返回 null（首次跑以此假失败：
     * `null !== '0px'`，日志 tmp/jade-02a-r3-x-verify/simulator.log）；selectorQuery
     * `computedStyle` 通道存在 `An object could not be cloned` 限制（探针 probe-radius.cjs）。
     * 口径：**不伪填** —— 有读数就必须等于期望值（读到 '12px' 之类仍 FAIL）；
     * 读数为 null 时记录通道限制，由静态守卫（JU-106 精确 CSS 规则）＋出图目视补证。
     */
    function radiusEvidence(node, expected, cssRule) {
      const raw = node ? node.borderRadius : undefined;
      const hasValue = raw !== null && raw !== undefined && raw !== '';
      return {
        expected: expected,
        raw: raw === undefined ? 'undefined' : String(raw),
        ok: hasValue ? String(raw) === expected : null,
        channel: 'Element.style(border-radius)',
        cssRule: cssRule,
        note: hasValue ? '运行时读数' : '运行时读数通道返回空；以静态规则＋截图目视补证（不伪填）',
      };
    }
    const enter = await mini.reLaunch('/pages/index/index');
    const enterState = await pageState('pages/index/index');
    assert(enterState.routeMatch && enterState.ownLoading && enterState.ownErrorMessage && enterState.hasRetry,
      '入口未注册自身数据/onRetry；模块输出见MODULE_GATE，不接受占位截图');
    assert(await enter.$('.jade'), '入口缺少实际渲染的jade根节点');
    assert.strictEqual(await enter.data('loading'), false);
    await capture('01-enter');
    await measure('ui10-enter', ['.jade-main-title', '.jade-main-primary']);
    const request = await mini.reLaunch('/pages/user/request/request');
    assert((await pageState('pages/user/request/request')).routeMatch);
    // X 热修（2026-10-05，R3 复验）：identityReady 由异步身份刷新置位；第三次跑在上轮清理后的
    // 冷启动时序下命中 `false !== true` 假失败。按本文件既有模式改为有界等待后再断言。
    await request.waitFor(async () => (await request.data('identityReady')) === true);
    assert.strictEqual(await request.data('identityReady'), true);
    const input = await request.$('#requestAmount');
    console.log('REQUEST_QUANTITY_FONT=' + await input.style('font-size'));
    await userComponents(request, 'fuel');
    await capture('02-request');
    // ===== R4-D7：用户「加油」页「查看进度 ›」右缘与卡片右内距对齐（≤2px）=====
    const fuelLinkEl = await request.$('.jade-latest-actions .jade-main-link');
    const fuelCardEl = await request.$('.jade-main-latest');
    assert(fuelLinkEl && fuelCardEl, 'R4-D7：缺「查看进度」按钮或最近一单卡片');
    const fuelLinkSize = await fuelLinkEl.size(), fuelLinkOff = await fuelLinkEl.offset();
    const fuelCardSize = await fuelCardEl.size(), fuelCardOff = await fuelCardEl.offset();
    const fuelLinkRight = fuelLinkOff.left + fuelLinkSize.width;
    const fuelCardRight = fuelCardOff.left + fuelCardSize.width - 18; // .jade-main-panel 右内距 18px
    const fuelDelta = fuelCardRight - fuelLinkRight;
    assert(Math.abs(fuelDelta) <= 2, 'R4-D7：「查看进度」右缘未与卡片右内距对齐：Δ=' + fuelDelta);
    await capture('31-user-fuel-link');
    console.log('R4_D7_ALIGN=' + JSON.stringify({ linkRight: fuelLinkRight, cardRight: fuelCardRight, delta: fuelDelta }));
    const progress = await mini.reLaunch('/pages/user/progress/progress');
    assert((await pageState('pages/user/progress/progress')).routeMatch);
    await userComponents(progress, 'progress');
    assert.strictEqual((await progress.data('current')).list.length, 2);
    assert.strictEqual((await progress.data('history')).list.length, 1);
    const orderNodes = await progress.$$('.jade-progress-row'); assert.strictEqual(orderNodes.length, 3);
    console.log('PROGRESS_RENDERED_ORDERS=' + orderNodes.length);
    await capture('03-progress');
    await progress.callMethod('loadSection', 'history', false);
    assert.strictEqual((await progress.data('history')).list.length, 2);
    assert.strictEqual((await progress.data('history')).hasMore, false);
    await progress.callMethod('openDetail', 'new-not-in-first');
    assert.strictEqual((await progress.data('detail'))._id, 'new-not-in-first');
    await capture('04-detail');
    await measure('ui12-detail-sheet', ['#detailSheetTitle', '.jade-sheet-back', '.jade-detail-row']);
    await progress.callMethod('onCloseDetail');
    await progress.callMethod('loadSection', 'history', true);
    await mini.evaluate(() => { getApp()._jadeFixture.mode = 'invalidCursor'; return true; });
    await progress.callMethod('loadSection', 'history', false);
    assert.strictEqual((await progress.data('history')).invalidCursor, true);
    assert.strictEqual((await progress.data('history')).list.length, 1);
    console.log('PAGING_SECOND_AND_INVALID_CURSOR=PASS');
    await mini.evaluate(() => { getApp()._jadeFixture.mode = ''; return true; });
    const home = await mini.reLaunch('/pages/user/home/home');
    assert((await pageState('pages/user/home/home')).routeMatch);
    await userComponents(home, 'home');
    assert.strictEqual(await home.data('remainPercent'), 18);
    assert.strictEqual((await home.data('list')).length, 1);
    await home.callMethod('onToggleHistory');
    const homeRows = await home.$$('.jade-focus-record'), homeNotes = await home.$$('.jade-history-empty');
    let emptyRecordLabels = 0;
    for (const note of homeNotes) if ((await note.text()).trim() === '还没有个人记录') emptyRecordLabels++;
    result.homeRender = { loading: await home.data('loading'), recordError: await home.data('recordError'),
      dataRecords: (await home.data('list')).length, renderedRecords: homeRows.length, emptyRecordLabels };
    console.log('HOME_RENDER=' + JSON.stringify(result.homeRender));
    fs.writeFileSync(path.join(output, 'home-render.wxml'), await (await home.$('.jade')).outerWxml());
    if (result.homeRender.dataRecords && emptyRecordLabels) result.renderFindings.push({ id: 'JADE-A02-G3-02',
      file: 'pages/user/home/home.wxml', reason: '有个人记录仍同时渲染空态文案；P3必须交回实际互斥证据' });
    await capture('05-home');
    await home.callMethod('onToggleForm'); const amount = await home.$('#recordAmount'); assert(amount);
    await capture('06-record-sheet');
    await measure('ui13-record-sheet', ['#recordSheetTitle', '#recordAmount', '.jade-sheet-summary', '.jade-sheet-back']);
    const about = await mini.reLaunch('/pages/user/service/service'); assert.strictEqual((await about.data('list')).length, 0);
    assert((await pageState('pages/user/service/service')).routeMatch);
    await userComponents(about, 'about');
    await capture('07-about');
    await measure('ui03-about', ['.jade-main-title', '.jade-blank']);
    const register = await mini.reLaunch('/pages/register/register'); assert.strictEqual((await register.data('form')).nick_name, '');
    assert((await pageState('pages/register/register')).routeMatch);
    assert(await register.$(componentSelector('top-nav'))); assert(await register.$('#name'));
    await capture('08-register');
    await measure('ui11-register', ['.jade-main-title', '#name', '.jade-main-primary']);
    await register.callMethod('onToggleBindPanel');
    assert.strictEqual(await register.data('bindPanelOpen'), true);
    await register.callMethod('onCodeInput', { detail: { value: 'ZZZZZZ' } });
    await register.waitFor(async () => (await register.data('codeResolved')).valid);
    assert(await register.$('#agentCode'), '归属面板缺代理码输入');
    await measure('ui14-register-bind', ['#agentCode', '.jade-agent-result']);
    await capture('09-register-bind');
    const changeHome = await mini.reLaunch('/pages/user/home/home');
    await changeHome.callMethod('onToggleProfile');
    await changeHome.callMethod('onToggleChangeForm');
    await changeHome.callMethod('onChangeCodeInput', { detail: { value: 'ZZZZZZ' } });
    await changeHome.waitFor(async () => (await changeHome.data('changeResolved')).valid);
    await measure('ui14-home-change', ['#changeSheetTitle', '#changeCode', '.jade-sheet-back']);
    await capture('10-home-change');
    // ===== A03-R2：订单/账面八面截图与测量（只读夹具；不改既有10图/P4/P5场景与断言）=====
    async function setRole(role) {
      return mini.evaluate(function (r) {
        getApp().updateSession({ openid: 'fixture-simulator-' + r, role: r,
          profile: { nick_name: '模拟测试门店', tenant_id: 'leicheng', oil_capacity: 100 },
          attribution: { tenantId: 'leicheng', tenantName: '磊城' } });
        return true;
      }, role);
    }
    await setRole('staff');
    const d2 = {}; // A03-R2a D2：正/负两态运行时探针（X 重冻后出图/输出作证）
    const orders = await mini.reLaunch('/pages/staff/requests/requests');
    await orders.waitFor(async () => (await orders.data('list')).length >= 2);
    assert.strictEqual(await orders.data('navRole'), 'staff', '订单页角色不是 staff');
    assert.strictEqual((await orders.data('stats')).length, 3, 'staff 三统计卡缺失');
    // R6-D2：三卡数字＝服务端 stats 夹具（pending 4 / accepted 2 / booked 3），不是本地列表计数
    const staffStatsText = (await orders.data('stats')).map(function (c) { return c.key + ':' + c.value; }).join(',');
    assert.strictEqual(staffStatsText, 'pending:4,accepted:2,booked:3', 'R6：三卡数字未取服务端 stats：' + staffStatsText);
    // R3 第 11 项：chips 行退场 —— 筛选只在三统计卡
    assert.strictEqual((await orders.$$('.jade-chip')).length, 0, 'R3：订单页 chips 行应退场');
    assert.strictEqual((await orders.$$('.jade-kpi-row .jade-kpi')).length, 3, 'staff 统计卡不是 3 张');
    const orderRows = await measure('a03-ui05-orders', ['.jade-main-title', '.jade-kpi-row', '.jade-kpi', '.jade-kpi__value',
      '.jade-orders-search-label', '.jade-orders-search-button', '.jade-order-row', '.jade-order-primary']);
    const orderTitle = orderRows.find(function (n) { return n.selector === '.jade-main-title'; });
    assert.strictEqual(orderTitle.fontSize, '27px'); assert.strictEqual(orderTitle.fontWeight, '700');
    const orderNode = orderRows.find(function (n) { return n.selector === '.jade-kpi'; }) || {};
    const statValueNode = orderRows.find(function (n) { return n.selector === '.jade-kpi__value'; }) || {};
    const searchBtnNode = orderRows.find(function (n) { return n.selector === '.jade-orders-search-button'; }) || {};
    const rowBtnNode = orderRows.find(function (n) { return n.selector === '.jade-order-primary'; }) || {};
    const searchLabelEl = await orders.$('.jade-orders-search-label');
    d2.d5Orders = {
      statHeight: orderNode.height, statValueFont: statValueNode.fontSize,
      searchButton: searchBtnNode.width + 'x' + searchBtnNode.height,
      chip: 'moved-to-ledger-detail',
      rowButtonHeight: rowBtnNode.height,
      searchLabel: searchLabelEl ? (await searchLabelEl.text()).trim() : '',
    };
    assert(Math.abs(orderNode.height - 82) <= 2, 'D5 订单统计卡高≠82pt：' + orderNode.height);
    assert.strictEqual(statValueNode.fontSize, '19px', 'D5 统计卡数字≠19px');
    assert(Math.abs(searchBtnNode.width - 52) <= 1.5 && Math.abs(searchBtnNode.height - 46) <= 1.5,
      'D5 搜索按钮≠52x46：' + searchBtnNode.width + 'x' + searchBtnNode.height);
    assert(Math.abs(rowBtnNode.height - 46) <= 1.5, 'D5 行主按钮高≠46pt：' + rowBtnNode.height);
    assert(d2.d5Orders.searchLabel === '搜索门店或备注', 'D5 搜索标签缺失');
    assert.strictEqual((await orders.$$('.jade-order-row')).length, 3, 'staff 条目数不是 3');
    assert.strictEqual((await orders.$$('.jade-order-row__bar')).length, 3, '条目缺 4px 左条');
    d2.ordersPositive = { showListEmpty: !!(await orders.data('showListEmpty')), rows: (await orders.$$('.jade-order-row')).length };
    const agentSession = await mini.evaluate(function () {
      return {
        sessionAgentName: require('utils/session-state.js').agentName(),
        attributionTenantName: getApp().globalData.attribution ? getApp().globalData.attribution.tenantName : '',
      };
    });
    const orderAgentName = await orders.data('agentName');
    const orderRoleLine = await orders.data('roleLine');
    d2.agentName = {
      sessionBefore: agentSession.sessionAgentName,
      fixture: agentSession.attributionTenantName,
      pageAfter: orderAgentName,
      roleLine: orderRoleLine,
    };
    console.log('AGENT_NAME_PROBE=' + JSON.stringify(d2.agentName));
    assert.strictEqual(orderAgentName, '磊城', 'D4：订单页未取到代理名');
    assert(orderRoleLine.indexOf('磊城') === 0, 'D4：订单页角色副题缺代理名');
    // ===== R3 第 1/2/6 项：统计卡压入墨绿 18px、订单条目硬角 =====
    const orderWork = await orders.$('.jade-main-work');
    const orderWorkMargin = await orderWork.style('margin-top');
    const orderRowNode = orderRows.find(function (n) { return n.selector === '.jade-order-row'; }) || {};
    assert(Math.abs(parseFloat(orderWorkMargin) + 18) <= 0.6, 'R3：统计卡未压入头部 18px：' + orderWorkMargin);
    const rowRadius = radiusEvidence(orderRowNode, '0px', 'styles/jade.wxss .jade .jade-order-row { border-radius: 0 }');
    assert(rowRadius.ok !== false, 'R3：订单条目不是硬角：' + JSON.stringify(rowRadius));
    d2.r3Orders = { workMargin: orderWorkMargin, rowRadius: rowRadius };
    await assertHeroFaces('R4 订单页');
    await capture('11-orders-staff');
    // R3 第 5 项：点统计卡 = 服务端筛选＋自动滚到列表全屏位＋选中态（再点同卡取消且不滚动）
    await mini.pageScrollTo(0);
    await orders.callMethod('onPickCircle', { currentTarget: { dataset: { key: 'pending' } } });
    await orders.waitFor(async () => (await orders.data('statusFilter')) === 'pending');
    assert.strictEqual(await orders.data('circleKey'), 'pending', 'R3：统计卡未进入选中态');
    assert.strictEqual((await orders.$$('.jade-kpi--selected')).length, 1, 'R3：统计卡选中态未渲染');
    const statSelectedEl = await orders.$('.jade-kpi--selected');
    assert.strictEqual(await statSelectedEl.style('background-color'), 'rgb(45, 106, 85)',
      'R3：选中卡底色不是 #2D6A55');
    // X 补充（2026-10-05，R3 复验）：自动滚动量断言 + 全屏位实图；选中态实图回到顶部再拍
    await new Promise(resolve => setTimeout(resolve, 600));
    const scrollAfterPick = Number(await orders.scrollTop()) || 0;
    assert(scrollAfterPick > 200, 'R3：点卡后未滚到列表全屏位：' + scrollAfterPick);
    // R4-D4：1.2s 后仍在列表全屏位（不回弹）
    await new Promise(resolve => setTimeout(resolve, 600));
    const scrollAfter1200 = Number(await orders.scrollTop()) || 0;
    assert(scrollAfter1200 > 200 && Math.abs(scrollAfter1200 - scrollAfterPick) <= 40,
      'R4-D4：点卡滚动 1.2s 内回弹：600ms=' + scrollAfterPick + ' 1200ms=' + scrollAfter1200);
    await capture('23b-orders-list-fullscreen');
    await mini.pageScrollTo(0);
    await new Promise(resolve => setTimeout(resolve, 300));
    await capture('23-orders-stat-selected');
    // 取消筛选不滚动（在非顶部位置核对）
    await mini.pageScrollTo(300);
    await new Promise(resolve => setTimeout(resolve, 300));
    const cancelBefore = Number(await orders.scrollTop()) || 0;
    await orders.callMethod('onPickCircle', { currentTarget: { dataset: { key: 'pending' } } });
    await orders.waitFor(async () => (await orders.data('statusFilter')) === '');
    assert.strictEqual(await orders.data('circleKey'), 'all', 'R3：再点同一张卡未取消回全部');
    await new Promise(resolve => setTimeout(resolve, 300));
    const cancelAfter = Number(await orders.scrollTop()) || 0;
    assert(Math.abs(cancelAfter - cancelBefore) <= 40,
      'R3：取消筛选不应滚动：before=' + cancelBefore + ' after=' + cancelAfter);
    d2.r3Orders.scroll = { afterPick: scrollAfterPick, after1200: scrollAfter1200, cancelBefore: cancelBefore, cancelAfter: cancelAfter };
    // ===== R6-D1：staff「预约」卡 —— 点击 → status:'booked'＋选中＋滚；再点 → 取消回全部且不滚动 =====
    await mini.pageScrollTo(0);
    await new Promise(resolve => setTimeout(resolve, 300));
    await orders.callMethod('onPickCircle', { currentTarget: { dataset: { key: 'booked' } } });
    await orders.waitFor(async () => (await orders.data('statusFilter')) === 'booked');
    await new Promise(resolve => setTimeout(resolve, 700));
    const bookedScroll = Number(await orders.scrollTop()) || 0;
    const bookedFixture = await mini.evaluate(function () {
      const f = getApp()._jadeFixture || {};
      return { lastListStatus: f.lastListStatus || '', statsCalls: f.statsCalls || 0 };
    });
    assert.strictEqual(await orders.data('circleKey'), 'booked', 'R6：预约卡未进入选中态');
    assert.strictEqual((await orders.$$('.jade-kpi--selected')).length, 1, 'R6：预约卡选中态未渲染');
    assert.strictEqual(bookedFixture.lastListStatus, 'booked', 'R6：预约筛选未发 status:booked');
    assert(bookedScroll > 200, 'R6：预约卡点击后未滚到列表全屏位：' + bookedScroll);
    const bookedSelectedEl = await orders.$('.jade-kpi--selected');
    assert.strictEqual(await bookedSelectedEl.style('background-color'), 'rgb(45, 106, 85)',
      'R6：预约卡选中底色不是 #2D6A55');
    // X 补图（2026-10-07）：给需求方留一张「staff 预约卡选中＋列表全屏位」实图
    await capture('23c-orders-booked-selected');
    // X 补图（2026-10-07）：回顶再拍「预约卡选中态」特写，随后复位滚动以保持"取消不滚"断言口径
    await mini.pageScrollTo(0);
    await new Promise(resolve => setTimeout(resolve, 300));
    await capture('23d-orders-booked-card');
    await mini.pageScrollTo(bookedScroll);
    await new Promise(resolve => setTimeout(resolve, 300));
    await orders.callMethod('onPickCircle', { currentTarget: { dataset: { key: 'booked' } } });
    await orders.waitFor(async () => (await orders.data('statusFilter')) === '');
    await new Promise(resolve => setTimeout(resolve, 400));
    const bookedCancelScroll = Number(await orders.scrollTop()) || 0;
    assert.strictEqual(await orders.data('circleKey'), 'all', 'R6：再点预约卡未取消回全部');
    assert(Math.abs(bookedCancelScroll - bookedScroll) <= 40, 'R6：取消预约筛选不应滚动');
    d2.r6Booked = {
      scroll: bookedScroll, cancelScroll: bookedCancelScroll,
      lastListStatus: bookedFixture.lastListStatus, statsCalls: bookedFixture.statsCalls,
    };
    // R3 第 8 项：单击进详情（activate 宿主接线在 JU-105 静态守）
    await orders.callMethod('onOrderTap', { currentTarget: { dataset: { id: 'fs-accepted' } } });
    await new Promise(resolve => setTimeout(resolve, 400));
    const afterTap = await mini.currentPage();
    assert.strictEqual(afterTap.path, 'pages/staff/requests/detail', 'R3：单击未进入详情：' + afterTap.path);
    d2.r3Orders.singleTap = afterTap.path;
    const detailPage = await mini.reLaunch('/pages/staff/requests/detail?id=fs-accepted');
    await detailPage.waitFor(async () => !(await detailPage.data('loading')));
    assert.strictEqual(await detailPage.data('mode'), 'view', '详情默认不是查看态');
    assert.strictEqual(await detailPage.data('canFill'), true, 'accepted 单未进入可完成态');
    assert.strictEqual(await detailPage.data('canTerminate'), false, 'staff 详情不应出现终止');
    await assertHeroFaces('R4 详情页');
    const detailRows = await measure('a03-ui15-detail', ['.jade-main-title', '.jade-status-pill', '.jade-detail-row', '.jade-ghost-btn', '.jade-primary-btn']);
    const ghostBtnNode = detailRows.find(function (n) { return n.selector === '.jade-ghost-btn'; }) || {};
    const primaryBtnNode = detailRows.find(function (n) { return n.selector === '.jade-primary-btn'; }) || {};
    d2.d5Detail = {
      ghost: ghostBtnNode.width + 'x' + ghostBtnNode.height,
      primary: primaryBtnNode.width + 'x' + primaryBtnNode.height,
      primaryRadius: primaryBtnNode.borderRadius,
    };
    assert(Math.abs(Number(ghostBtnNode.width) - Number(primaryBtnNode.width)) <= 2, 'D5 操作卡两按钮不等宽');
    assert(Math.abs(Number(primaryBtnNode.height) - 46) <= 1.5, 'D5 操作按钮高≠46pt');
    d2.detailPositive = { hasNotes: !!(await detailPage.data('req')).hasNotes, noteLines: (await detailPage.$$('.jade-note-line')).length };
    await capture('12-order-detail-staff');

    const editPage = await mini.reLaunch('/pages/staff/requests/detail?id=fs-accepted&mode=edit');
    await editPage.waitFor(async () => !(await editPage.data('loading')));
    assert.strictEqual(await editPage.data('mode'), 'edit', '编辑小页未进入 edit');
    await assertHeroFaces('R4 编辑小页');
    await measure('a03-ui16-edit', ['.jade-main-title', '.jade-input', '.jade-primary-btn']);
    await capture('21-order-edit-staff');

    const completePage = await mini.reLaunch('/pages/staff/requests/detail?id=fs-accepted&mode=complete');
    await completePage.waitFor(async () => !(await completePage.data('loading')));
    assert.strictEqual(await completePage.data('mode'), 'complete', '完成页未进入 complete');
    await assertHeroFaces('R4 完成页');
    const completeFields = await completePage.data('sheetFields');
    assert.strictEqual(completeFields.length, 3, '完成页应为实际发生三输入');
    assert.strictEqual(completeFields[0].label, '实际油量');
    d2.completePayOptions = (await completePage.data('payOptions')).length;
    await measure('a03-ui17-complete', ['.complete-sheet__card', '.jade-primary-btn']);
    await capture('13-complete-staff');
    await setRole('finance');
    const ledger = await mini.reLaunch('/pages/finance/summary/summary');
    await ledger.waitFor(async () => (await ledger.data('days')).length > 0);
    assert.strictEqual(await ledger.data('pageTitle'), '账面');
    // R6-D2（X 热修 2026-10-07）：财务三卡断言原误放在**账面页**（本页无 `stats` 字段 → `.map` 抛错）。
    //   财务/管理三卡在同为订单页的 `bossOrders` 段已断言（角色映射同一实现）；财务映射另由离线 P-71/P-179 覆盖。
    assert.strictEqual((await ledger.$$('.jade-fab')).length, 1, 'FAB 不唯一');
    assert.strictEqual((await ledger.$$('.jade-kpi')).length, 3, '账面三卡不是 3 张');
    assert.strictEqual((await ledger.$$('.jade-pending-entry')).length, 1, '缺待确认入口卡');
    assert((await ledger.$$('.jade-ledger-row__name')).length >= 1, '日卡缺客户名');
    d2.ledgerPositive = { showDaysEmpty: !!(await ledger.data('showDaysEmpty')), rows: (await ledger.$$('.jade-ledger-row')).length };
    d2.agentNameLedger = { agentName: await ledger.data('agentName'), monthText: await ledger.data('monthText') };
    console.log('AGENT_NAME_PROBE_LEDGER=' + JSON.stringify(d2.agentNameLedger));
    assert.strictEqual(d2.agentNameLedger.agentName, '磊城', 'D4：账面未取到代理名');
    // ===== R4-D1/D2/D3/D6：大标题 700＋三卡压入 18px＋hero 随滚动上移＋hero 小字 13px/400 =====
    await assertHeroFaces('R4 账单页');
    const ledgerStatsEl = await ledger.$('.ledger-stats');
    const ledgerStatsMargin = await ledgerStatsEl.style('margin-top');
    assert(Math.abs(parseFloat(ledgerStatsMargin) + 18) <= 0.6,
      'R4-D2：账单三卡未压入 hero 18px：' + ledgerStatsMargin);
    const heroOffBefore = await (await ledger.$('.jade-main-hero')).offset();
    await ledger.callMethod('applyStreamTop', 260);
    await new Promise(resolve => setTimeout(resolve, 400));
    const heroOffAfter = await (await ledger.$('.jade-main-hero')).offset();
    assert(heroOffBefore.top - heroOffAfter.top >= 200,
      'R4-D3：账单头部未随滚动上移：before=' + heroOffBefore.top + ' after=' + heroOffAfter.top);
    await capture('30-ledger-scrolled');
    await ledger.callMethod('applyStreamTop', 0);
    await new Promise(resolve => setTimeout(resolve, 400));
    d2.r4Ledger = { statsMargin: ledgerStatsMargin, heroTop: [heroOffBefore.top, heroOffAfter.top] };
    const ledgerRows = await measure('a03-ui07-ledger', ['.jade-main-title', '.jade-kpi', '.jade-kpi__value',
      '.jade-pending-entry', '.jade-day-card', '.jade-ledger-row__amount', '.jade-fab', '.ledger-stream-safe-end']);
    const ledgerTitle = ledgerRows.find(function (n) { return n.selector === '.jade-main-title'; });
    assert.strictEqual(ledgerTitle.fontSize, '27px'); assert.strictEqual(ledgerTitle.fontWeight, '700');
    const ledgerCardNode = ledgerRows.find(function (n) { return n.selector === '.jade-kpi'; }) || {};
    const ledgerCardValue = ledgerRows.find(function (n) { return n.selector === '.jade-kpi__value'; }) || {};
    const dayCardNode = ledgerRows.find(function (n) { return n.selector === '.jade-day-card'; }) || {};
    const dayAmountNode = ledgerRows.find(function (n) { return n.selector === '.jade-ledger-row__amount'; }) || {};
    d2.d5Ledger = {
      cardHeight: ledgerCardNode.height, cardValueFont: ledgerCardValue.fontSize,
      dayRadius: dayCardNode.borderRadius, dayAmount: dayAmountNode.fontSize + '/' + dayAmountNode.color,
    };
    assert(Math.abs(Number(ledgerCardNode.height) - 82) <= 1.5, 'D5 账面三卡高≠82pt：' + ledgerCardNode.height);
    assert.strictEqual(ledgerCardValue.fontSize, '19px', 'D5 账面卡数字≠19px');
    // ===== R3 第 6 项：收入=正文深色 #203129、支出=金棕 #896142（旧绿/红必须清零）=====
    // X 热修（2026-10-05）：原来按 `rowEl.$('.jade-ledger-row__amount')` 做行内作用域查询，
    // 在本环境对 tap-feedback 宿主内的 slot 内容恒返回 null（amountColors 空 → 假失败）。
    // 改用与 measure() 同一条页面级查询通道（首跑已实证可读到 rgb(32,49,41)）。
    const amountColors = [];
    for (const amountEl of await ledger.$$('.jade-ledger-row__amount')) {
      amountColors.push(await amountEl.style('color'));
    }
    const colorText = amountColors.join('|');
    assert(colorText.indexOf('rgb(32, 49, 41)') !== -1, 'R3：收入金额未用 #203129：' + colorText);
    assert(colorText.indexOf('rgb(137, 97, 66)') !== -1, 'R3：支出金额未用 #896142：' + colorText);
    assert(colorText.indexOf('rgb(46, 125, 50)') === -1 && colorText.indexOf('rgb(197, 34, 31)') === -1,
      'R3：账面金额仍出现旧绿/红：' + colorText);
    d2.r3LedgerColors = amountColors;
    // ===== R3 §2.11：收入卡点击=只看收入（选中态 action 绿底）→ 再点取消 =====
    await ledger.callMethod('onPickType', { currentTarget: { dataset: { value: 'income' } } });
    await ledger.waitFor(async () => (await ledger.data('typeFilter')) === 'income');
    assert.strictEqual((await ledger.$$('.jade-kpi--selected')).length, 1, 'R3：账面选中卡缺失');
    const ledgerSelectedEl = await ledger.$('.jade-kpi--selected');
    assert.strictEqual(await ledgerSelectedEl.style('background-color'), 'rgb(45, 106, 85)',
      'R3：账面选中卡底色不是 #2D6A55');
    await capture('24-ledger-filter-income');
    await ledger.callMethod('onPickType', { currentTarget: { dataset: { value: 'income' } } });
    await ledger.waitFor(async () => (await ledger.data('typeFilter')) === 'all');
    assert.strictEqual(await ledger.data('typeFilter'), 'all', 'R3：再点同一张卡未取消回全部');
    const navBar = await ledger.$(componentSelector('bottom-nav'));
    const navLabelEl = await navBar.$('.jade-nav-label');
    const navMarkerEl = await navBar.$('.jade-nav-marker');
    const navIconEls = await navBar.$$('image');
    const navLabelSize = await navLabelEl.size();
    const navMarkerSize = await navMarkerEl.size();
    const navIconSize = await navIconEls[0].size();
    d2.d5Nav = {
      label: navLabelSize.height + '/' + await navLabelEl.style('font-size'),
      marker: navMarkerSize.width + 'x' + navMarkerSize.height,
      icon: navIconSize.width + 'x' + navIconSize.height,
    };
    assert.strictEqual(await navLabelEl.style('font-size'), '14px', 'D5 底栏 label≠14px');
    assert(Math.abs(Number(navMarkerSize.width) - 14) <= 1 && Math.abs(Number(navMarkerSize.height) - 3) <= 1,
      'D5 marker≠14x3：' + navMarkerSize.width + 'x' + navMarkerSize.height);
    assert(Math.abs(Number(navIconSize.width) - 24) <= 1 && Math.abs(Number(navIconSize.height) - 24) <= 1,
      'D5 底栏图标≠24x24：' + navIconSize.width + 'x' + navIconSize.height);
    const fabNode = ledgerRows.find(function (n) { return n.selector === '.jade-fab'; });
    result.a03r2 = { fab: { height: fabNode.height, expected: 52 } };
    assert(Math.abs(fabNode.height - 52) <= 1.5, 'FAB 非 52px 档：' + fabNode.height);
    const safeNode = ledgerRows.find(function (n) { return n.selector === '.ledger-stream-safe-end'; });
    assert(safeNode.height >= 84, '流水尾部预留不足84px');
    await capture('14-ledger-finance');

    // ===== R4-D5：从别的页面切回账单页不抽动 —— 首帧与 +300ms 的 hero/三卡屏幕位置一致（Δ≤1px）=====
    await ledger.callMethod('applyStreamTop', 300);
    await new Promise(resolve => setTimeout(resolve, 400));
    const backLedger = await mini.reLaunch('/pages/finance/summary/summary');
    const heroFirst = await (await backLedger.$('.jade-main-hero')).offset();
    const statsFirst = await (await backLedger.$('.ledger-stats')).offset();
    await new Promise(resolve => setTimeout(resolve, 300));
    const heroStable = await (await backLedger.$('.jade-main-hero')).offset();
    const statsStable = await (await backLedger.$('.ledger-stats')).offset();
    assert(Math.abs(heroStable.top - heroFirst.top) <= 1,
      'R4-D5：切回账单页首帧 hero 位移>1px：' + heroFirst.top + '→' + heroStable.top);
    assert(Math.abs(statsStable.top - statsFirst.top) <= 1,
      'R4-D5：切回账单页首帧三卡位移>1px：' + statsFirst.top + '→' + statsStable.top);
    d2.r4Return = { hero: [heroFirst.top, heroStable.top], stats: [statsFirst.top, statsStable.top] };

    await setRole('admin');
    const bill = await mini.reLaunch('/pages/finance/summary/summary');
    await bill.waitFor(async () => (await bill.data('days')).length > 0);
    assert.strictEqual(await bill.data('pageTitle'), '账单');
    await assertHeroFaces('R4 老板账单页');
    const billBar = await bill.$(componentSelector('bottom-nav'));
    const billItems = await billBar.data('items');
    assert.deepStrictEqual(billItems.map(i => i.key), ['ledger', 'order', 'user'], 'admin 底栏格位不是 账单/订单/客户');
    assert.deepStrictEqual(billItems.map(i => i.label), ['账单', '订单', '客户']);
    assert.strictEqual(billItems.find(i => i.selected).key, 'ledger');
    await measure('a03-ui07-bill', ['.jade-main-title', '.jade-kpi']);
    await capture('15-ledger-admin');

    const bossOrders = await mini.reLaunch('/pages/staff/requests/requests');
    await bossOrders.waitFor(async () => (await bossOrders.data('list')).length > 0);
    assert.strictEqual((await bossOrders.data('stats')).length, 3, 'admin 三统计卡缺失');
    const bossStatsText = (await bossOrders.data('stats')).map(function (c) { return c.key + ':' + c.value; }).join(',');
    assert.strictEqual(bossStatsText, 'pending:4,accepted:2,pendingConfirm:1', 'R6：老板三卡数字≠服务端 stats：' + bossStatsText);
    assert.strictEqual((await bossOrders.$$('.jade-chip')).length, 0, 'R3：订单页 chips 行应退场');
    const bossActions = [];
    for (const el of await bossOrders.$$('.jade-order-primary')) bossActions.push((await el.text()).trim());
    assert(bossActions.indexOf('核对') !== -1, '老板订单页缺 admin 核对入口');
    await measure('a03-ui05-boss-orders', ['.jade-kpi-row', '.jade-kpi', '.jade-order-row']);
    await capture('22-boss-orders');

    // X 补充（2026-10-05，R3 复验）：danger 确认层实图（目标稿 danger 页；对象行＝客户名 · 当前状态）
    const terminateCall = bossOrders.callMethod('onOrderLongPress', { currentTarget: { dataset: { id: 'fs-accepted', name: '老李饭店', status: '进行中' } } });
    await bossOrders.waitFor(async () => {
      const dialog = await bossOrders.data('jadeDialog');
      return !!(dialog && dialog.visible === true);
    });
    await capture('29-danger-terminate');
    await bossOrders.callMethod('onJadeDialogCancel');
    await terminateCall;

    await setRole('finance');
    const addPage = await mini.reLaunch('/pages/finance/ledger-detail/ledger-detail?mode=add');
    await addPage.waitFor(async () => !(await addPage.data('loading')));
    assert.strictEqual(await addPage.data('mode'), 'add');
    await assertHeroFaces('R4 记一笔');
    const addRows = await measure('a03-ui21-add', ['.jade-main-title', '.jade-chip', '.jade-input', '.jade-primary-btn']);
    // R3 第 4 项：保留的收支胶囊按 T2 量取 —— 44 高 / 15px / 内距 13 / 圆角 10
    const addChipNode = addRows.find(function (n) { return n.selector === '.jade-chip'; }) || {};
    assert(Math.abs(Number(addChipNode.height) - 44) <= 1.5, 'R3：记一笔胶囊高≠44pt：' + addChipNode.height);
    assert.strictEqual(addChipNode.fontSize, '15px', 'R3：胶囊字号≠15px：' + addChipNode.fontSize);
    const chipRadius = radiusEvidence(addChipNode, '10px', 'styles/jade.wxss .jade .jade-chip { border-radius: 10px }');
    assert(chipRadius.ok !== false, 'R3：胶囊圆角≠10px：' + JSON.stringify(chipRadius));
    d2.r3Chips = { height: addChipNode.height, font: addChipNode.fontSize, radius: chipRadius };
    await capture('16-ledger-add-finance');

    const pendF = await mini.reLaunch('/pages/finance/summary/summary?view=pending');
    await pendF.waitFor(async () => !!(await pendF.data('pendingLatest')));
    assert.strictEqual((await pendF.$$('.jade-fab')).length, 0, '待确认小页不应有 FAB');
    assert.strictEqual((await pendF.$$('bottom-nav')).length, 0, '待确认小页不应有底栏');
    assert.strictEqual((await pendF.data('pendingLatest')).canConfirm, true, '财务待确认卡应可读但无确认权');
    await assertHeroFaces('R4 待确认（财务）');
    const pendFRows = await measure('a03-ui22-pending-finance', ['.jade-pending-card', '.jade-status-pill', '.jade-primary-btn', '.jade-section-title']);
    const pendTitleNode = pendFRows.find(function (n) { return n.selector === '.jade-section-title'; }) || {};
    d2.d5Pending = { title: pendTitleNode.fontSize + '/' + pendTitleNode.fontWeight + '/' + pendTitleNode.color };
    assert.strictEqual(pendTitleNode.fontSize, '17px', 'D5 最新待确认标题字号≠17px');
    assert.strictEqual(pendTitleNode.fontWeight, '600', 'D5 最新待确认标题字重≠600');
    assert(String(pendTitleNode.color).indexOf('32, 49, 41') !== -1, 'D5 最新待确认标题颜色≠#203129');
    d2.pendingFinance = {
      hasPendingRest: !!(await pendF.data('hasPendingRest')),
      cards: (await pendF.$$('.jade-pending-card')).length,
      restItems: (await pendF.$$('.jade-pending-item')).length,
    };
    assert.strictEqual(d2.pendingFinance.hasPendingRest, true, 'D1：hasPendingRest 未置真');
    assert.strictEqual(d2.pendingFinance.cards, 2, 'D1：其余待确认卡未渲染');
    assert(d2.pendingFinance.restItems >= 1, 'D1：其余待确认条目未渲染');
    await capture('17-pending-finance');

    await setRole('admin');
    const pendA = await mini.reLaunch('/pages/finance/summary/summary?view=pending');
    await pendA.waitFor(async () => !!(await pendA.data('pendingLatest')));
    assert.strictEqual(await pendA.data('isAdmin'), true);
    await assertHeroFaces('R4 待确认（老板）');
    const pendAActions = [];
    for (const el of await pendA.$$('.jade-primary-btn')) pendAActions.push((await el.text()).trim());
    assert(pendAActions.indexOf('确认入账') !== -1, 'admin 待确认页缺确认入账');
    await measure('a03-ui22-pending-admin', ['.jade-pending-card', '.jade-primary-btn']);
    d2.pendingAdmin = {
      hasPendingRest: !!(await pendA.data('hasPendingRest')),
      cards: (await pendA.$$('.jade-pending-card')).length,
      actions: (await pendA.$$('.jade-pending-actions')).length,
    };
    if (d2.pendingAdmin.actions) {
      const box = await pendA.$('.jade-pending-actions');
      d2.pendingAdmin.buttons = box ? (await box.$$('view')).length : 0;
    }
    assert.strictEqual(d2.pendingAdmin.actions, 1, 'D3：老板待确认双按钮容器缺失');
    assert.strictEqual(d2.pendingAdmin.buttons, 2, 'D3：看订单/确认入账未并排');
    await capture('18-pending-admin');

    await setRole('finance');
    const ledgerDetail = await mini.reLaunch('/pages/finance/ledger-detail/ledger-detail?mode=detail&source=ledger_entry&id=le-1');
    await ledgerDetail.waitFor(async () => !(await ledgerDetail.data('loading')));
    assert(await ledgerDetail.data('entry'), '账目详情未加载');
    await assertHeroFaces('R4 账目详情');
    await measure('a03-ui20-ledger-detail', ['.jade-main-title', '.jade-ledger-amount', '.jade-detail-row', '.jade-primary-btn']);
    d2.logsPositive = { hasLogs: !!(await ledgerDetail.data('entry')).hasLogs, folds: (await ledgerDetail.$$('.jade-fold')).length };
    await capture('19-ledger-detail-finance');

    const finDetail = await mini.reLaunch('/pages/staff/requests/detail?id=fs-accepted');
    await finDetail.waitFor(async () => !(await finDetail.data('loading')));
    assert.strictEqual(await finDetail.data('canTerminate'), true, 'finance 详情应可见终止（作废）');
    await measure('a03-ui15-detail-finance', ['.jade-main-title', '.jade-danger-btn']);
    await capture('20-order-detail-finance');

    // ===== A03-R2a D2：页数据数组 `.length` 条件的正/负两态运行时探针 =====
    // ===== R3-R1：三态图标守卫 —— 防“命名 slot 兜底不渲染 → 图标块空白”回归（只断 empty/error/forbidden 三态）=====
    async function assertStateIcon(page, label, expected) {
      // X 热修（2026-10-06，R3-R1 复验）：页面级查询进不了自定义组件内部（同 JH-15 家族）——
      // 先取 components/jade-state/jade-state 组件实例，再在组件内查 .jade-state__icon-img。
      const comp = await page.$(componentSelector('jade-state'));
      assert(comp, label + '：缺 jade-state 组件实例');
      const iconEl = await comp.$('.jade-state__icon-img');
      assert(iconEl, label + '：缺 .jade-state__icon-img（图标未渲染）');
      const iconSize = await iconEl.size();
      assert(Math.abs(Number(iconSize.width) - 30) <= 0.5 && Math.abs(Number(iconSize.height) - 30) <= 0.5,
        label + '：图标非 30×30：' + iconSize.width + 'x' + iconSize.height);
      const iconSrc = await iconEl.attribute('src');
      assert.strictEqual(iconSrc, expected, label + '：图标路径不符：' + iconSrc + '（期望 ' + expected + '）');
      return { src: iconSrc, width: Number(iconSize.width), height: Number(iconSize.height) };
    }
    await mini.evaluate(() => {
      getApp()._jadeFixture.mode = 'emptyList';
      require('utils/cache.js').markDirty('orders');
      return true;
    });
    const emptyOrders = await mini.reLaunch('/pages/staff/requests/requests');
    await emptyOrders.waitFor(async () => (await emptyOrders.data('showListEmpty')) === true);
    await capture('25-orders-empty');
    d2.ordersEmpty = {
      showListEmpty: !!(await emptyOrders.data('showListEmpty')),
      notes: (await emptyOrders.$$('.jade-orders-note')).length,
      icon: await assertStateIcon(emptyOrders, '25-orders-empty', '/images/jade/active/clipboard-list.png'),
    };
    await mini.evaluate(() => {
      getApp()._jadeFixture.mode = 'emptyLedger';
      require('utils/cache.js').markDirty('ledger');
      require('utils/cache.js').markDirty('summary');
      return true;
    });
    const emptyLedger = await mini.reLaunch('/pages/finance/summary/summary');
    await emptyLedger.waitFor(async () => (await emptyLedger.data('showDaysEmpty')) === true);
    await capture('26-ledger-empty');
    d2.ledgerEmpty = {
      showDaysEmpty: !!(await emptyLedger.data('showDaysEmpty')),
      emptyNodes: (await emptyLedger.$$('.ledger-empty')).length,
    };
    await mini.evaluate(() => { getApp()._jadeFixture.mode = ''; return true; });
    // X 补充（2026-10-05，R3 复验）：订单失败 / 无权限两态实图（目标稿 states ③/④）
    await mini.evaluate(() => { getApp()._jadeFixture.mode = 'listError'; require('utils/cache.js').markDirty('orders'); return true; });
    const errorOrders = await mini.reLaunch('/pages/staff/requests/requests');
    await errorOrders.waitFor(async () => (await errorOrders.data('listFailed')) === true);
    await capture('27-orders-error');
    const errorIcon = await assertStateIcon(errorOrders, '27-orders-error', '/images/jade/active/state-wifi-off.png');
    await mini.evaluate(() => { getApp()._jadeFixture.mode = 'listForbidden'; require('utils/cache.js').markDirty('orders'); return true; });
    const forbiddenOrders = await mini.reLaunch('/pages/staff/requests/requests');
    await forbiddenOrders.waitFor(async () => (await forbiddenOrders.data('listForbidden')) === true);
    await capture('28-orders-forbidden');
    const forbiddenIcon = await assertStateIcon(forbiddenOrders, '28-orders-forbidden', '/images/jade/active/state-shield-check.png');
    await mini.evaluate(() => { getApp()._jadeFixture.mode = ''; require('utils/cache.js').markDirty('orders'); return true; });
    d2.r3States = {
      empty: '25-orders-empty', ledgerEmpty: '26-ledger-empty', error: '27-orders-error',
      forbidden: '28-orders-forbidden', danger: '29-danger-terminate',
      loading: '瞬态未截；见 jade-state DEFAULTS＋P-164/168 断言',
      // R3-R1：三态图标渲染原始值（src + 30×30）
      icons: { empty: d2.ordersEmpty.icon, error: errorIcon, forbidden: forbiddenIcon },
    };
    const noNotes = await mini.reLaunch('/pages/staff/requests/detail?id=fs-pending');
    await noNotes.waitFor(async () => !(await noNotes.data('loading')));
    const noNotesReq = await noNotes.data('req');
    d2.detailNegative = { hasNotes: !!noNotesReq.hasNotes, emptyLines: (await noNotes.$$('.jade-muted-line')).length };
    const noLogs = await mini.reLaunch('/pages/finance/ledger-detail/ledger-detail?mode=detail&source=ledger_entry&id=le-nolog');
    await noLogs.waitFor(async () => !(await noLogs.data('loading')));
    d2.logsNegative = { hasLogs: !!(await noLogs.data('entry')).hasLogs, folds: (await noLogs.$$('.jade-fold')).length };
    await mini.evaluate(() => { getApp()._jadeFixture.mode = 'singlePending'; return true; });
    const singlePending = await mini.reLaunch('/pages/finance/summary/summary?view=pending');
    await singlePending.waitFor(async () => (await singlePending.data('pendingLatest')) &&
      (await singlePending.data('hasPendingRest')) === false);
    d2.pendingSingle = {
      hasPendingRest: !!(await singlePending.data('hasPendingRest')),
      cards: (await singlePending.$$('.jade-pending-card')).length,
    };
    await mini.evaluate(() => { getApp()._jadeFixture.mode = ''; return true; });
    assert.strictEqual(d2.ordersEmpty.showListEmpty, true, 'D2：订单空态未触发');
    assert.strictEqual(d2.ledgerEmpty.showDaysEmpty, true, 'D2：流水空月未触发');
    assert.strictEqual(d2.detailNegative.hasNotes, false, 'D2：无备注态未置假');
    assert.strictEqual(d2.logsNegative.hasLogs, false, 'D2：无修改记录态未置假');
    assert.strictEqual(d2.pendingSingle.hasPendingRest, false, 'D2：单条待确认时 hasPendingRest 未置假');
    assert.strictEqual(d2.pendingSingle.cards, 1, 'D2：单条待确认仍渲染了其余卡');
    console.log('D2_PROBE=' + JSON.stringify(d2));
    result.a03r2 = Object.assign(result.a03r2, {
      mapping: [
        { file: '11-orders-staff.png', ui: 'UI-05', pdf: '05-staff-orders', role: 'staff' },
        { file: '12-order-detail-staff.png', ui: 'UI-15', pdf: '20-staff-order-detail', role: 'staff' },
        { file: '21-order-edit-staff.png', ui: 'UI-16', pdf: '21-staff-order-edit', role: 'staff' },
        { file: '13-complete-staff.png', ui: 'UI-17', pdf: '22-staff-complete', role: 'staff' },
        { file: '14-ledger-finance.png', ui: 'UI-07', pdf: '07-finance-ledger', role: 'finance' },
        { file: '15-ledger-admin.png', ui: 'UI-07', pdf: '09-boss-ledger', role: 'admin' },
        { file: '22-boss-orders.png', ui: 'UI-05', pdf: '10-boss-orders', role: 'admin' },
        { file: '16-ledger-add-finance.png', ui: 'UI-21', pdf: '31-finance-ledger-add', role: 'finance' },
        { file: '17-pending-finance.png', ui: 'UI-22', pdf: '32-finance-pending', role: 'finance' },
        { file: '18-pending-admin.png', ui: 'UI-22', pdf: '41-boss-pending', role: 'admin' },
        { file: '19-ledger-detail-finance.png', ui: 'UI-20', pdf: '30-finance-ledger-detail', role: 'finance' },
        { file: '20-order-detail-finance.png', ui: 'UI-15', pdf: '27-finance-order-detail', role: 'finance' },
      ],
      pendingNoFab: true,
      bossOrdersConfirm: true,
      adminNav: ['ledger', 'order', 'user'],
      d2: d2,
      notes: [
        'T2 唯一基准：完成并记账=全页(13)、编辑=独立小页(21)、待确认=独立小页(17/18，无底栏/FAB)',
        '底栏：财务=账面/订单；admin=账单/订单/客户（统计第3轮）；FAB=52px 唯一/尾部≥84px 实测',
        '老板订单页(22) 恢复 admin-only 核对入口（T2 10）；清单对照 tmp/pdfs/jade-acceptance-t2-model/',
      ],
    });
    console.log('A03_R2_MAPPING=' + JSON.stringify(result.a03r2.mapping));
    await mini.reLaunch('/pages/index/index');
    result.cloudFixture = await mini.evaluate(() => ({ calls: getApp()._jadeFixture.calls, rejected: getApp()._jadeFixture.rejected, writeAttempts: getApp()._jadeFixture.writeAttempts }));
    assert.strictEqual(result.cloudFixture.rejected.length, 0, '六页产生未授权夹具请求');
    assert.strictEqual(result.cloudFixture.writeAttempts.length, 0, 'A03-R2新场景触发写动作');
    result.a03r2.writeAttempts = result.cloudFixture.writeAttempts;
    result.completedSixPages = result.pages.length === 6;
    console.log('SIMULATOR_SMOKE_ASSERTIONS=PASS FIXTURE_ONLY exceptions=' + exceptions.length);
    assert.strictEqual(exceptions.length, 0);
    console.log('SIMULATOR_RENDER_FINDINGS=' + JSON.stringify(result.renderFindings));
    assert.strictEqual(result.renderFindings.length, 0, '新增渲染冲突，不能称最终视觉通过');
    result.passed = true;
  } catch (error) {
    result.error = (result.primaryFailedStage && result.primaryFailedStage.error) || errorText(error);
    result.failureProbe = await ctx.failureProbe();
    throw error;
  } finally {
    try {await cleanupRuntime(ctx,saved,mockInstalled);}
    finally {result.exceptions=exceptions;try{reportRuntimeSummary(result);}finally{ctx.flush();ctx.disconnect();}}
  }
}

/** P3三页实机引擎校样；SDK截图与wx实际渲染节点，绝不生成HTML替身。 */
async function runVisualP3() {
  const crypto=require('crypto'),ctx=await runtimeContext('A-P3-R2-WeChat-three-main-pages-fixture','jade-01-p3-r2-visual-');
  const {mini,raw,output,result}=ctx;
  result.unverified.push({field:'viewports[320,375,430]',reason:'公开SDK无已验证的模拟器视口切换接口；不mock windowWidth冒充布局',layer:'多宽度布局'});
  result.unverified.push({field:'placeholder伪节点尺寸',reason:'原生placeholder不由公开wx selectorQuery导出；32px为实际接线CSS解析＋截图目视',layer:'运行时尺寸'});
  result.unverified.push({field:'真云/真机',reason:'只读云响应夹具，未接真实云环境与物理设备',layer:'环境'});
  result.boundary={runtimeWidths:[],unverifiedWidths:[320,375,430],note:'公开SDK无已验证的模拟器视口修改接口；不mock宽度冒充实际渲染'};
  let saved=false,installed=false;
  console.log('P3_VISUAL_OUTPUT='+output);
  try {
    assert.strictEqual(await mini.evaluate(() => 3), 3);
    result.system = await mini.systemInfo();
    // 只保留非身份设备信息；不存在的系统字号明确未采集，不猜16。
    const s = result.system;
    result.system = { model:s.model, platform:s.platform, width:s.windowWidth, height:s.windowHeight,
      pixelRatio:s.pixelRatio, safeArea:s.safeArea, SDKVersion:s.SDKVersion, version:s.version,
      fontSizeSetting:s.fontSizeSetting === undefined ? '未采集' : s.fontSizeSetting };
    result.boundary.runtimeWidths.push(s.windowWidth);
    result.moduleGate = await mini.evaluate(() => ({ routes:require('utils/config.js').NAV.registeredPages,
      labelSize:require('utils/config.js').NAV.jade.labelSize, userKeys:require('utils/nav.js').availableKeys('user') }));
    assert.deepStrictEqual(result.moduleGate.routes, CONFIG.NAV.registeredPages);
    assert.strictEqual(result.moduleGate.labelSize, '14px');
    assert.deepStrictEqual(result.moduleGate.userKeys, ['fuel','progress','about','home']);
    const observedAppId = await mini.evaluate(() => wx.getAccountInfoSync().miniProgram.appId);
    result.project.observedAppId = observedAppId;
    result.projectMatch = observedAppId === JSON.parse(text('project.config.json')).appid;
    result.project.match = result.projectMatch;
    assert(result.projectMatch); console.log('P3_MODULE_GATE=PASS');
    result.sessionBackup = await saveRuntimeSession(mini);
    saved = true;
    await mini.mockWxMethod('cloud.callFunction', function(options) {
      const a=getApp(), f=a._jadeFixture, d=options.data||{}; f.calls.push(options.name+'.'+d.action);
      function row(id,status,amount,date) {return {_id:id,status:status,amount:amount,confirmed:true,expect_at:'今天上午',remark:'请从后门进入',
        created_at:new Date(date).getTime(),updated_at:new Date(date).getTime(),status_logs:[{status:status,at:new Date(date).getTime(),note:''}]};}
      function respond(value){f.pending++;return Promise.resolve(value).then(v=>{f.pending--;return v;});}
      function ok(data){return respond({result:{ok:true,data:data}});}
      if(options.name==='login'&&d.action==='login') return ok({openid:a.globalData.openid,role:'user',isRegistered:true,
        profile:a.globalData.profile,attribution:a.globalData.attribution});
      if((options.name==='oilRecord'&&d.action==='list')||(options.name==='oilRequest'&&d.action==='listMine')) {
        if(f.mode==='error') return respond({result:{ok:false,code:'NETWORK_ERROR',message:'夹具：网络暂不可用，请重试'}});
        if(f.mode==='invalidCursor') return respond({result:{ok:false,code:'INVALID_CURSOR',message:'夹具：分页位置已失效'}});
        if(options.name==='oilRecord') {const list=f.mode==='empty'?[]:[{_id:'record-1',amount:50,remain:32,recorded_at:new Date('2026-09-28T09:40:00+08:00').getTime()},
          {_id:'record-2',amount:60,remain:20,recorded_at:new Date('2026-09-21T09:40:00+08:00').getTime()}];
          return ok({list:list,remainPercent:list.length?32:null,warnPercent:30,shouldRemind:false,totalDebt:0,latest:list[0]||null});}
        const list=f.mode==='empty'?[]:d.section==='current'?[row('current-1','accepted',500,'2026-09-28T09:40:00+08:00')]
          :[row('history-1','done',400,'2026-09-27T09:40:00+08:00'),row('history-2','cancelled',300,'2026-09-24T09:40:00+08:00')];
        const count=d.pageSize||20; return ok({schemaVersion:1,section:d.section,list:list.slice(0,count),hasMore:list.length>count,nextCursor:list.length>count?'opaque-fixture-more':null});
      }
      f.rejected.push(options.name+'.'+d.action);
      return respond({result:{ok:false,code:'FIXTURE_ONLY',message:'本检查禁止真实写入'}});
    });
    installed = true;
    async function mode(value,longName,scenario) {
      const info=await mini.evaluate((value,longName,known)=>{
        const a=getApp();a._jadeFixture.mode=value;
        const identityChanged=!a._jadeR1Backup.ownedIdentity || !!longName;
        if(identityChanged) {
          a.updateSession({openid:longName?'p3-fixture-normal-long':'p3-fixture-normal',role:'user',
            profile:{nick_name:longName?'海边新街大型餐饮服务门店长名称校验专用测试店':'老李饭店',tenant_id:'leicheng',oil_capacity:100},
            attribution:{tenantId:'leicheng',tenantName:longName?'区域代理名称较长时保持完整原字和胶囊避让':'磊城'}});
          a._jadeR1Backup.ownedIdentity=true;
        }
        const current=a.globalData.openid,isKnown=typeof current==='string'&&known.indexOf(current)>=0;
        return {fixtureMode:value,longName:!!longName,identityChanged,knownFixtureIdentity:isKnown,
          identityLabel:isKnown?(current==='p3-fixture-normal-long'?'long-name':'normal'):(current?'unknown':'unobserved')};
      },value,!!longName,FIXTURE_IDENTITIES);
      result.identityTrail.push(Object.assign({scenario:scenario||String(value),at:new Date().toISOString()},info));
      return info;
    }
    /** R2：场景登记，标明该场景用的是哪一次有效测试身份，空/错不靠换身份伪造。 */
    function noteScenario(name,fields) {
      const last=result.identityTrail[result.identityTrail.length-1];
      result.scenarios.push(Object.assign({name,at:new Date().toISOString(),identityLabel:last?last.identityLabel:'unobserved',
        identityChanged:last?last.identityChanged:null},fields));
    }
    async function measure(label,selectors) {
      const page=await mini.currentPage(),nodes=[];
      for(const selector of selectors) {
        const elements=await page.$$(selector),rows=[];
        for(const element of elements) {
          const [size,offset]=await Promise.all([element.size(),element.offset()]);
          const row={width:Number(size.width),height:Number(size.height),left:Number(offset.left),top:Number(offset.top)};
          row.right=row.left+row.width;row.bottom=row.top+row.height;
          const props=['font-size','font-weight','background-color','color','margin-top','padding-left','padding-right','border-bottom-width','opacity'];
          const values=await Promise.all(props.map(p=>element.style(p)));props.forEach((p,i)=>{row[p]=values[i];});rows.push(row);
        }
        nodes.push(rows);
        result.measurements.push({label,selector,rows,source:'public Element.size/offset/style',route:page.path});ctx.flush();
      }
      console.log('P3_MEASURE='+label);return nodes;
    }
    /** R2：用实测几何找到真正包含日期节点的容器，作为单行证据的容器对照。 */
    async function containingNote(page,box,offset) {
      const nodes=await page.$$('.jade-main-note'),hits=[];
      for(const node of nodes) {
        const size=await node.size(),off=await node.offset();
        if(off.left<=offset.left+0.5&&off.top<=offset.top+0.5&&off.left+size.width>=offset.left+box.width-0.5&&off.top+size.height>=offset.top+box.height-0.5)
          hits.push({size,offset:off});
      }
      return hits.length?hits[hits.length-1]:null;
    }
    async function capture(name, ui, pdf, state) {
      const file=path.join(output,name+'.png'); await mini.screenshot({path:file});
      const bytes=fs.readFileSync(file); const item={path:file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
        ui,pdf,role:'user',state,logicalWidth:s.windowWidth,logicalHeight:s.windowHeight,fontSizeSetting:result.system.fontSizeSetting,
        pngWidth:bytes.readUInt32BE(16),pngHeight:bytes.readUInt32BE(20),codeManifest:'runtime-result.json/sourceFiles',runner:result.runner};
      item.scaled=item.pngWidth<s.windowWidth; result.screenshots.push(item); console.log('P3_SCREENSHOT='+JSON.stringify(item));
    }
    async function navigation(page, active) {
      const component=await page.$(['components','bottom-nav','bottom-nav'].join('\\/'));
      const items=await component.data('items'); assert.deepStrictEqual(items.map(i=>i.key),['fuel','progress','about','home']);
      assert.strictEqual(items.find(i=>i.selected).key,active);
      const marker=await component.$('.jade-nav-marker'); assert(marker);
      const size=await marker.size(), label=await component.$('.jade-nav-label'), bar=await component.$('.jade-nav-bar');
      const nav={active,marker:size,labelFont:await label.style('font-size'),barSize:await bar.size(),safeArea:s.safeArea,
        selectedStyle:items.find(i=>i.selected).style,spacerStyle:await component.data('spacerStyle')};
      assert.strictEqual(Number(size.width),14); assert.strictEqual(Number(size.height),3); assert.strictEqual(nav.labelFont,'14px');
      result.measurements.push({navigation:nav}); console.log('P3_NAV='+JSON.stringify(nav));
    }
    async function homeRender(page,label) {
      const rows=await page.$$('.jade-focus-record'), empty=await page.$$('.jade-history-empty');
      const data=await page.data(); const value={label,recordState:data.recordState,dataRecords:data.list.length,renderedRecords:rows.length,emptyLabels:empty.length,
        historyExpanded:data.historyExpanded,profileExpanded:data.profileExpanded};
      result.measurements.push({homeRender:value}); console.log('P3_HOME_RENDER='+JSON.stringify(value));
      noteScenario('home-'+label,{recordState:value.recordState,dataRecords:value.dataRecords,renderedRecords:value.renderedRecords,
        emptyLabels:value.emptyLabels,historyExpanded:value.historyExpanded});
      assert(!(rows.length&&empty.length));
      if(data.historyExpanded&&data.recordState==='ready') {assert.strictEqual(rows.length,data.list.length);assert.strictEqual(empty.length,0);}
      if(data.historyExpanded&&data.recordState==='empty') {assert.strictEqual(rows.length,0);assert.strictEqual(empty.length,1);}
    if(data.recordState==='error') {assert.strictEqual(empty.length,0);assert.strictEqual(rows.length,2);}
      return value;
    }
    console.log('P3_STAGE=fixture-installed');
    await mode('normal',false,'visual-start');
    console.log('P3_STAGE=fixture-session-ready');
    const request=await mini.reLaunch('/pages/user/request/request');
    console.log('P3_STAGE=request-open');
    await request.waitFor(async()=>await request.data('latestState')==='ready');
    console.log('P3_STAGE=request-ready');
    assert.strictEqual((await request.data('form')).amount,''); assert.strictEqual((await request.data('latest'))._id,'current-1');
    const qr=await measure('request-empty-form-latest',['.jade-main-hero','.jade-main-work','.jade-request-form','.jade-main-primary','#requestAmount','.jade-main-quantity','.jade-main-unit','#expectAt','.jade-main-latest']);
    const hero=qr[0][0],work=qr[1][0],panel=qr[2][0],button=qr[3][0];
    const overlap=panel.top-hero.bottom, inner=panel.width-Number.parseFloat(panel['padding-left'])-Number.parseFloat(panel['padding-right']);
    result.requestGeometry={overlap,primaryInnerWidthRatio:button.width/inner};
    assert.strictEqual(Math.round(overlap),-18); assert(Math.abs(button.width/inner-1)<0.01);
    assert.strictEqual(qr[4][0]['font-size'],'48px'); assert.strictEqual(qr[4][0]['font-weight'],'500');
    result.placeholder={class:await (await request.$('#requestAmount')).attribute('placeholder-class'),
      cssSizePx:scale.appResolver().scanWxml('<view class="jade"><text class="jade-main-quantity-placeholder">填写油量</text></view>')[1].sizePx,
      evidence:'原生placeholder伪节点不由公开wx selectorQuery导出；32px为实际接线的CSS解析，截图另核，不冒称直接测量'};
    assert.strictEqual(result.placeholder.class,'jade-main-quantity-placeholder'); assert.strictEqual(result.placeholder.cssSizePx,32);
    await navigation(request,'fuel'); await capture('01-request-top','UI-01',[8,9],'空表单＋最近一单');
    await mini.pageScrollTo(420); await capture('02-request-bottom','UI-01',[8,9],'滚动覆盖提交/最近一单');
    const date=await request.$('.jade-latest-date');
    assert(date,'最近单日期节点缺失，无法采集分项证据');
    const dateBox=await date.size(), dateOffset=await date.offset(), dateFont=await date.style('font-size');
    // 第一步：单节点能力探测。先证明句柄本身可测，再区分“字段不支持”与“节点取不到”。
    const dateRaw=date.__jadeRaw||null;
    const styleProbe={layer:'automator Element.getStyles（单节点 .jade-latest-date）',raw:{},supported:[],unsupported:[]};
    for(const prop of ['white-space','display','line-height','font-size','font-weight','word-break','overflow-wrap']) {
      const probed=dateRaw?await ctx.soft('Element.style',prop,()=>dateRaw.style(prop)):{ok:false,error:'节点句柄不可用'};
      styleProbe.raw[prop]=probed.ok?probed.value:null;
      if(probed.ok&&probed.value!==null&&probed.value!==undefined)styleProbe.supported.push(prop);else styleProbe.unsupported.push(prop);
    }
    // 第二步：第二条公开测量路径，与automator层分开记，不把两条路径混成一个结论。
    const publicQueryProbe=await ctx.soft('MiniProgram.evaluate','wx.createSelectorQuery computedStyle',()=>raw.evaluate(function(){
      return new Promise(function(resolve){
        try {
          wx.createSelectorQuery().select('.jade-latest-date')
            .fields({computedStyle:['white-space','display','font-size','line-height']},function(res){resolve({ok:true,fields:res||null});}).exec();
        } catch(error) { resolve({ok:false,error:String(error&&error.message||error)}); }
      });
    }));
    const publicQuery=publicQueryProbe.ok?publicQueryProbe.value:{ok:false,error:publicQueryProbe.error};
    const sourceRule=readSourceRule('styles/jade.wxss','.jade .jade-latest-date');
    const noteRule=readSourceRule('styles/jade.wxss','.jade .jade-main-note');
    const container=await containingNote(request,dateBox,dateOffset);
    const latestData=await request.data('latest'), expectedDate=latestData.dateText;
    const dateInput={text:await date.text(),expectedText:expectedDate,font:dateFont,width:dateBox.width,height:dateBox.height,
      containerWidth:container?container.size.width:null,sourceRule};
    result.latestDate={text:dateInput.text,expectedText:expectedDate,size:dateBox,offset:dateOffset,font:dateFont,
      heightPerFontPx:Number.isFinite(Number.parseFloat(dateFont))&&Number(dateBox.height)>0?Number((Number(dateBox.height)/Number.parseFloat(dateFont)).toFixed(3)):null,
      container:container?{selector:'.jade-main-note（按实测几何包含日期节点）',size:container.size,offset:container.offset}:null,
      styleProbe,publicQuery,sourceRules:{date:sourceRule,note:noteRule},
      originalImage:result.screenshots.find(s=>s.path.endsWith('02-request-bottom.png'))||null,
      note:'文本/字号/单行几何/容器/源码规则分别留证；white-space在automator层返回null时保留原始null，不伪填nowrap'};
    if(!styleProbe.supported.includes('white-space'))result.unverified.push({field:'latestDate.white-space（运行时字段）',
      reason:'automator单节点Element.getStyles对white-space返回null；第二条公开查询结果见latestDate.publicQuery',layer:'运行时样式'});
    result.latestDateEvidence=evaluateDateEvidence(dateInput);
    console.log('P3_LATEST_DATE='+JSON.stringify({text:dateInput.text,font:dateFont,size:dateBox,heightPerFontPx:result.latestDate.heightPerFontPx,
      whiteSpaceRaw:styleProbe.raw['white-space'],publicQuery,sourceRule:{file:sourceRule.file,line:sourceRule.line,whiteSpace:sourceRule.whiteSpace},
      container:result.latestDate.container,verdict:result.latestDateEvidence.verdict,problems:result.latestDateEvidence.problems}));
    noteScenario('request-latest-ready',{latestState:'ready',latestId:latestData._id,latestDate:dateInput.text,
      dateVerdict:result.latestDateEvidence.verdict,evidence:'P3_MEASURE=request-empty-form-latest；原图02-request-bottom.png'});
    ctx.flush();
    assert.strictEqual(result.latestDateEvidence.verdict,'PASS','最近单日期分项证据不通过：'+result.latestDateEvidence.problems.join('；'));
    const progress=await mini.reLaunch('/pages/user/progress/progress');
    await progress.waitFor(async()=>(await progress.data('history')).loaded);
    assert.strictEqual((await progress.data('current')).list.length,1); assert.strictEqual((await progress.data('history')).list.length,2);
    assert.strictEqual((await progress.$$('.jade-progress-row')).length,3);
    await measure('progress-current1-history2',['.jade-order-main','.jade-order-hero','.jade-main-title','.jade-progress-row','.jade-progress-state']);
    await navigation(progress,'progress'); await capture('03-progress','UI-02',[10,11],'当前1条/历史2条');
    // P4：失败→提示→去重→失败态→下拉恢复；计数只进_jadeFixture，截图仍走原生toast。
    await mini.evaluate(()=>{const f=getApp()._jadeFixture;f.toastLog=[];f.origShowToast=wx.showToast;
      wx.showToast=function(o){f.toastLog.push((o&&o.title)||'');return f.origShowToast.apply(wx,arguments);};return true;});
    await mini.evaluate(()=>{getApp()._jadeFixture.mode='invalidCursor';return true;});
    const failT0=Date.now();
    await progress.callMethod('onPullDownRefresh'); await progress.callMethod('onPullDownRefresh');
    const failElapsedMs=Date.now()-failT0;
    const failProbe=await mini.evaluate(()=>({log:getApp()._jadeFixture.toastLog.slice()}));
    assert.deepStrictEqual(failProbe.log,['分页位置已失效，请下拉刷新'],'同因'+failElapsedMs+'ms内两次只应留一条toast');
    assert.strictEqual((await progress.data('current')).list.length,1,'失败清空了当前列表');
    assert.strictEqual((await progress.data('history')).list.length,2,'失败清空了历史列表');
    assert.strictEqual((await progress.$$('.jade-error')).length,0,'失败态仍渲染行内错误');
    await capture('03a-progress-fail-toast','UI-02',[10,11],'失败提示：原生toast（包装透传）＋列表保留');
    await new Promise(resolve=>setTimeout(resolve,1700));
    const toolsAfterFail=await progress.$$('.jade-order-tool'), toolTexts=[];
    for(const node of toolsAfterFail) toolTexts.push((await node.text()).trim());
    assert(!toolTexts.some(t=>t.includes('刷新')||t.includes('重试本区')),'失败态仍有刷新/重试入口：'+toolTexts.join(','));
    await capture('03b-progress-fail-state','UI-02',[10,11],'失败态：无行内错误文字与按钮、列表保留');
    await mini.evaluate(()=>{getApp()._jadeFixture.mode='normal';return true;});
    await progress.callMethod('onPullDownRefresh');
    assert.strictEqual((await progress.data('history')).list.length,2); assert.strictEqual((await progress.data('history')).invalidCursor,false);
    await capture('03c-progress-recovered','UI-02',[10,11],'下拉刷新从null游标恢复');
    const restoredOriginalToast=await mini.evaluate(()=>{const f=getApp()._jadeFixture,original=f.origShowToast,
      wrapped=typeof f.origShowToast==='function'&&wx.showToast!==f.origShowToast;
      if(f.origShowToast){wx.showToast=f.origShowToast;delete f.origShowToast;}
      return wrapped&&wx.showToast===original;});
    assert(restoredOriginalToast,'场景结束未恢复原wx.showToast');
    result.p4Scene={toastLog:failProbe.log,failElapsedMs,toolsAfterFail:toolTexts,restoredOriginalToast};
    const home=await mini.reLaunch('/pages/user/home/home');
    await home.waitFor(async()=>await home.data('recordState')==='ready');
    assert.strictEqual(await home.data('remainPercent'),32); assert.strictEqual((await home.data('list')).length,2);
    assert.strictEqual(await home.data('historyExpanded'),false); assert.strictEqual(await home.data('profileExpanded'),false);
    const hr=await measure('home-focus-folded',['.jade-focus-hero','.jade-main-title','.jade-focus-card','.jade-focus-record-button','.jade-main-primary','.jade-focus-summary']);
    assert.strictEqual(hr[2][0]['background-color'],'rgb(23, 62, 50)'); assert.strictEqual(hr[3][0]['background-color'],'rgb(255, 255, 255)');
    const card=hr[2][0], action=hr[3][0]; result.homeGeometry={primaryInnerWidthRatio:action.width/(card.width-Number.parseFloat(card['padding-left'])-Number.parseFloat(card['padding-right']))};
    assert(Math.abs(result.homeGeometry.primaryInnerWidthRatio-1)<0.01);
    assert.strictEqual(hr[5].length,2);
    for(const fold of hr[5]) {assert.strictEqual(fold['font-size'],'15px');assert.strictEqual(fold['font-weight'],'500');assert(fold.height>=52);}
    result.homeFoldTitles={measured:hr[5].map(f=>({height:f.height,'font-size':f['font-size'],'font-weight':f['font-weight'],left:f.left,right:f.right})),
      sourceRule:readSourceRule('styles/jade.wxss','.jade .jade-focus-summary'),source:'public Element.size/style'};
    console.log('P3_HOME_FOLD='+JSON.stringify(result.homeFoldTitles));
    await homeRender(home,'folded'); await navigation(home,'home'); await capture('04-home-folded','UI-04',[14,15],'余量32%/2条历史/默认折叠，全部夹具');
    await home.callMethod('onToggleHistory'); await homeRender(home,'expanded-two-records'); await mini.pageScrollTo(360);
    fs.writeFileSync(path.join(output,'home-ready-render.wxml'),await(await home.$('.jade')).outerWxml());
    await capture('05-home-history','UI-04',[14,15],'历史展开：2行/空态0');
    await home.callMethod('onToggleProfile'); await mini.pageScrollTo(760); await capture('06-home-profile','UI-04',[14,15],'资料展开/完整归属入口');
    await mini.evaluate(()=>{getApp()._jadeFixture.mode='error';return true;}); await home.callMethod('loadRecords'); await homeRender(home,'error-retains-two-records');
    await mini.pageScrollTo(0); await capture('07-home-error','UI-04',[14,15],'记录失败保2行/不显示空态');
    // 空/错只切换只读响应，保留同一有效会话；不以换身份模拟业务空数据。
    await mode('empty',false,'home-empty-same-identity'); const emptyHome=home; await emptyHome.callMethod('loadRecords');
    await emptyHome.waitFor(async()=>await emptyHome.data('recordState')==='empty');
    if(!await emptyHome.data('historyExpanded'))await emptyHome.callMethod('onToggleHistory'); await homeRender(emptyHome,'empty-expanded');
    fs.writeFileSync(path.join(output,'home-empty-render.wxml'),await(await emptyHome.$('.jade')).outerWxml());
    await capture('08-home-empty','UI-04',[14,15],'无记录/无余量，展开空态1、数据行0');
    const emptyRequest=await mini.reLaunch('/pages/user/request/request'); await emptyRequest.waitFor(async()=>await emptyRequest.data('latestState')==='empty');
    await mini.pageScrollTo(420); await capture('09-request-empty','UI-01',[8,9],'最近一单真实空态');
    noteScenario('request-latest-empty',{latestState:await emptyRequest.data('latestState'),fixtureMode:'empty（只换只读响应，不换身份）'});
    await mini.evaluate(()=>{getApp()._jadeFixture.mode='error';return true;}); await emptyRequest.callMethod('loadLatest');
    assert.strictEqual(await emptyRequest.data('latestState'),'error'); await capture('10-request-error','UI-01',[8,9],'最近一单失败不冒充空');
    noteScenario('request-latest-error',{latestState:await emptyRequest.data('latestState'),fixtureMode:'error（只换只读响应，不换身份）'});
    await mode('normal',true,'request-long-name-agent'); const longRequest=await mini.reLaunch('/pages/user/request/request');
    await longRequest.waitFor(async()=>await longRequest.data('latestState')==='ready');
    await longRequest.callMethod('onInput',{currentTarget:{dataset:{field:'amount'}},detail:{value:'1234567890.5'}});
    await measure('long-name-big-quantity',['.jade-main-title','.jade-main-hero','#requestAmount','.jade-main-work','.jade-main-primary']);
    assert.strictEqual((await longRequest.data('form')).amount,'1234567890.5');
    noteScenario('request-long-name-agent-big-quantity',{latestState:await longRequest.data('latestState'),amount:(await longRequest.data('form')).amount,
      evidence:'长代理名＋大数实图11/12，未提交写操作'});
    await capture('11-request-long-big','UI-01',[8,9],'长真实字段夹具名/大数，未提交'); await mini.pageScrollTo(500);
    await capture('12-request-long-bottom','UI-01',[8,9],'长名下滚全部工作面');
    await longRequest.callMethod('onInput',{currentTarget:{dataset:{field:'amount'}},detail:{value:''}});
    await mini.reLaunch('/pages/index/index');
    result.cloudFixture=await mini.evaluate(()=>({calls:getApp()._jadeFixture.calls,rejected:getApp()._jadeFixture.rejected}));
    assert.strictEqual(result.cloudFixture.rejected.length,0); assert.strictEqual(result.exceptions.length,0);
    result.passed=true; console.log('P3_VISUAL_ASSERTIONS=PASS');
  } catch(error) {
    result.error=(result.primaryFailedStage&&result.primaryFailedStage.error)||errorText(error);
    result.failureProbe=await ctx.failureProbe();
    // X 诊断补强（2026-10-06，R3-R1 复验）：主错误在 cleanup 守卫失败时会被掩盖，单独打印出来
    console.log('R2_PRIMARY_ERROR=' + JSON.stringify(result.error));
    throw error;
  } finally {
    try {await cleanupRuntime(ctx,saved,installed);}
    finally {try{reportRuntimeSummary(result);}finally{ctx.flush();ctx.disconnect();}}
  }
}


// R4 微信真实点击专线：沿用原快照、只读替身、有界API和finally恢复，不代替旧截图覆盖。
/** 自包含只读夹具；按action分派后才解析统计期间，可在隔离VM测而不碰真实session。 */
function r4ReadonlyFixture(options) {
  const f=getApp()._jadeFixture,d=options.data||{},action=options.name+'.'+d.action;f.calls.push(action);
  function reply(payload){f.pending++;return Promise.resolve(payload).then(v=>{f.pending--;return v;});}
  if(action==='userList.detail') {
    return reply({result:{ok:true,data:{user:{_id:d.userId,nick_name:'同源夹具客户',role:'user',is_active:true,
      total_debt:200,phone_masked:'未采集',created_at:1},recent:[]}}});
  }
  if(['statistics.moneyOverview','statistics.customerOverview','statistics.customerRanking','statistics.customerDetail'].indexOf(action)===-1) {
    f.rejected.push(action);return reply({result:{code:'FIXTURE_READONLY',message:'R4只读夹具拒绝非白名单动作'}});
  }
  const periodValid=typeof d.period==='string'&&
    (d.periodType==='year'?/^\d{4}$/.test(d.period):d.periodType==='month'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(d.period));
  if(!periodValid) return reply({result:{code:'FIXTURE_INVALID_ARGUMENT',message:'只读夹具期间无效'}});
  const year=Number(d.period.slice(0,4));
  const month=d.periodType==='month'?Number(d.period.slice(5)):0;
  const count=d.periodType==='year'?12:new Date(Date.UTC(year,month,0)).getUTCDate();
  const startMs=d.periodType==='year'?Date.UTC(year,0,1)-8*3600e3:Date.UTC(year,month-1,1)-8*3600e3;
  const endMs=d.periodType==='year'?Date.UTC(year+1,0,1)-8*3600e3:Date.UTC(year,month,1)-8*3600e3;
  const series=Array.from({length:count},function(_,i){
    const bucket=d.period+'-'+String(i+1).padStart(2,'0'),occurred=i<5;
    return {bucket,occurred,partial:i===4,incomeCents:occurred?(i===1?1100200:2500):null,
      expenseCents:occurred?(i===1?40000:5000):null,balanceCents:occurred?(i===1?1060200:-2500):null,
      consumingCustomerCount:occurred?(i===1?3:1):null,newRegisteredCustomerCount:occurred?(i===2?2:0):null,
      consumptionCents:occurred?(i===1?1102700:0):null};
  });
  const base={schemaVersion:2,currency:'CNY',timezone:'Asia/Shanghai',complete:true,periodType:d.periodType,period:d.period,
    start:new Date(startMs).toISOString(),endExclusive:new Date(endMs).toISOString(),asOf:new Date().toISOString(),
    aggregationVersion:1,series};
  let data;
  if(action==='statistics.moneyOverview')data=Object.assign(base,{incomeCents:1110200,expenseCents:60000,balanceCents:1050200,pendingCount:3,
    actualReceiptsCents:1110200,couponIncomeCents:0,couponExpenseCents:0,
    composition:[{key:'orderReceipt',label:'订单实收',direction:'income',amountCents:1110200},
      {key:'fuel',label:'加油',direction:'expense',amountCents:60000}]});
  else if(action==='statistics.customerOverview')data=Object.assign(base,{registeredCustomerCount:48,newRegisteredCustomerCount:2,
    consumingCustomerCount:7,consumptionCents:1102700,orderCount:4,orderVolumeLitres:120});
  else if(action==='statistics.customerRanking')data=Object.assign(base,{items:[{rank:1,customerId:'fixture-client-one',
    displayName:'同源夹具客户',detailAvailable:true,consumptionCents:1102700,orderCount:4,orderVolumeLitres:120}],
    totalCustomers:1,hasMore:false,nextCursor:null,snapshotVersion:'r4-fixture-v1'});
  else data=Object.assign(base,{userId:d.userId,displayName:'同源夹具客户',
    consumptionCents:1102700,orderCount:4,orderVolumeLitres:120,currentDebtCents:20000,debtAsOf:Date.now()});
  return reply({result:{code:0,data,message:''}});
}

async function runR4Runtime() {
  const ctx=await runtimeContext('JADE-03-A05-R4-R3-stats-quant','jade-a05-r4-r3-');
  const {mini,result,output}=ctx;let saved=false,installed=false;
  result.round='JADE-03-A05-R4-R4';
  result.unverified.push({field:'320/375/390/430及大字/真机',reason:'只记录实际模拟器视口，不mock尺寸冒充实布局'});
  result.unverified.push({field:'T08 图表压底栏',reason:'devtools 合成触摸/截图仍非真机；底栏几何探针只给 spacer 实高与 barTop 推导，需 X 真机判定层叠'});
  result.steps=[];
  let lastRoute='';
  function step(label,info){const row=Object.assign({step:label,route:lastRoute},info||{});
    result.steps.push(row);console.log('R4R2_STEP='+JSON.stringify(row));ctx.flush();return row;}
  async function pause(){await new Promise(resolve=>setTimeout(resolve,180));}
  async function waitForState(check,what,tries){
    const max=tries||16;
    let lastError=null;
    for(let i=0;i<max;i+=1){
      try{if(await check())return true;}catch(error){lastError=error;}
      await pause();
    }
    throw new Error('R4-R2 等待状态超时：'+what+(lastError?'；最后错误：'+errorText(lastError):''));
  }
  /** R4-R2：金额/客户与人数/消费一律按准确的 data-mode 目标取元素，不用未经核对的 nth-child。 */
  async function pickByDataMode(elements,wanted,what){
    const seen=[];
    for(const el of elements){const mode=String(await el.attribute('data-mode'));seen.push(mode);if(mode===wanted)return el;}
    throw new Error('R4-R2 缺 data-mode='+wanted+'（'+what+'）：['+seen.join(',')+']');
  }
  async function componentOf(page){
    const component=await page.$('components\\/customer-trend\\/customer-trend');
    assert(component,'缺 customer-trend 组件实例');return component;
  }
  async function snapshot(label,page,expect){
    const component=await page.$('components\\/customer-trend\\/customer-trend');
    const p=await page.data();
    const c=component?await component.data():null;
    const state={label,period:p.period,periodType:p.periodType,parent:p.customerMetric,selectedBucket:p.selectedBucket,
      child:c?{mode:c.mode,innerMode:c.innerMode,unit:c.unitText,legend:c.legend,textRows:c.textRows,
        readoutText:c.readoutText,noteText:c.noteText}:null};
    result.scenarios.push(state);
    const target=path.join(output,label+'.png');await mini.screenshot({path:target});
    const b=fs.readFileSync(target);
    const sha256=require('crypto').createHash('sha256').update(b).digest('hex');
    const prev=result.screenshots.length?result.screenshots[result.screenshots.length-1]:null;
    const mode=(expect&&expect.mode)||null;
    // R4-R2：模式不同却与上一张同 SHA = 点击未闭环，判无效、不记“场景已覆盖”。
    if(prev&&prev.sha256===sha256&&prev.mode&&mode&&prev.mode!==mode){
      throw new Error('R4-R2：模式不同却同SHA（'+prev.state+'='+prev.mode+' vs '+label+'='+mode+'），不记“场景已覆盖”');
    }
    const item={path:target,bytes:b.length,sha256,state:label,mode,role:'admin',
      logicalWidth:result.system.width,logicalHeight:result.system.height,pngWidth:b.readUInt32BE(16),pngHeight:b.readUInt32BE(20)};
    result.screenshots.push(item);
    step(label,{api:'MiniProgram.screenshot',selector:'#screen',action:'capture',mode:mode||'',sha256:sha256.slice(0,12)});
    ctx.flush();return {page,component,state};
  }
  async function navTopOf(page){
    const navEl=await page.$('.jade-nav-bar');
    if(navEl){const r=await navEl.offset().catch(()=>null);if(r&&Number(r.top)>0)return Number(r.top);}
    const safeBottom=result.system.safeArea?Math.max(0,Number(result.system.height)-Number(result.system.safeArea.bottom)):0;
    return Number(result.system.height)-72-safeBottom;
  }
  /** R4-R2 核心取证：把图表滚进固定底栏带（canvas.bottom 越过 nav.top ≥12px），几何先证“场景已覆盖”。 */
  async function placeChartAtNav(page,el,label){
    assert(el,'R4-R2 缺图表节点 '+label);
    // X 热修（R4-R3）：automator 的 offset() 只返回 {left,top}，宽高必须取 size()
    const before=await el.offset(), beforeSize=await el.size();
    const navTop=await navTopOf(page);
    const overlapNow=Number(before.top)+Number(beforeSize.height)-navTop;
    let scrollTop=Number(await page.scrollTop())||0;
    if(overlapNow<24){scrollTop=Math.max(0,scrollTop-(24-overlapNow));await mini.pageScrollTo(scrollTop);await pause();}
    const after=await el.offset(), afterSize=await el.size();
    const geom={selector:label,api:'MiniProgram.pageScrollTo',action:'scroll+measure',
      scrollTop:Number(await page.scrollTop())||0,canvasTop:Number(after.top),
      canvasBottom:Number(after.top)+Number(afterSize.height),navTop,overlap:Number(after.top)+Number(afterSize.height)-navTop};
    assert(geom.overlap>=12,'R4-R2：图表未进入底栏带（overlap='+geom.overlap+'），场景未覆盖');
    step(label+'-geometry',geom);return geom;
  }
  try {
    const info=await mini.systemInfo();
    result.system={width:info.windowWidth,height:info.windowHeight,pixelRatio:info.pixelRatio,platform:info.platform,
      SDKVersion:info.SDKVersion,safeArea:info.safeArea||null,
      fontSizeSetting:info.fontSizeSetting===undefined?'未采集':info.fontSizeSetting};
    result.project.observedAppId=await mini.evaluate(()=>wx.getAccountInfoSync().miniProgram.appId);
    assert.strictEqual(result.project.observedAppId,result.project.configAppId,'项目不匹配');
    result.project.match=true;
    result.sessionBackup=await saveRuntimeSession(mini);saved=true;
    await mini.mockWxMethod('cloud.callFunction', r4ReadonlyFixture);
    installed=true;
    await mini.evaluate(()=>{const a=getApp();a.updateSession({openid:'fixture-simulator-admin',role:'admin',
      profile:{tenant_id:'leicheng'},attribution:{tenantId:'leicheng',tenantName:'磊城'}});
      a._jadeR1Backup.ownedIdentity=true;return true;});
    let page=await mini.reLaunch('/pages/finance/ledger-stats/ledger-stats?periodType=month&period=2026-10');await pause();
    lastRoute=(await mini.currentPage()).path;
    const modeButtons=await page.$$('.jade-stats-seg__item');assert.strictEqual(modeButtons.length,2);
    // 金额首帧布局/画布读数保存，不以截图自动判通过。
    const geometry=[];
    for(const selector of ['.jade-main-hero','.jade-main-title','.jade-kpi-row','.jade-kpi','.jade-kpi__value','.jade-stats-switchcard',
      '#moneyBarCanvas','#moneyPieCanvas','.jade-stats-note-toggle','.jade-nav-bar','.top-nav__spacer']) {
      const el=await page.$(selector);if(!el){geometry.push({selector,found:false});continue;}
      const row={selector,found:true,size:await el.size(),offset:await el.offset()};
      try{row.fontSize=await el.style('font-size');}catch(err){row.fontSize='无法读取';}
      try{row.fontWeight=await el.style('font-weight');}catch(err){row.fontWeight='无法读取';}
      try{row.radius=await el.style('border-radius');}catch(err){row.radius='无法读取';}
      geometry.push(row);
    }
    result.measurements.push({label:'money-first',geometry});
    step('01-money-first',{api:'Page.$/offset',selector:'九节点几何',action:'measure',mode:'money'});
    await snapshot('01-money-first',page,{mode:'money'});
    // 金额↔客户：按准确 data-mode 目标点击。
    await (await pickByDataMode(modeButtons,'customer','页面金额/客户分段')).tap();await pause();
    await waitForState(async()=>String(await page.data('mode'))==='customer','切到客户统计');
    await waitForState(async()=>{const state=await page.data('customers');return !!(state&&state.data);},'客户统计 V2 数据');
    await waitForState(async()=>!!(await page.$('components\\/customer-trend\\/customer-trend')),'客户趋势组件');
    step('02-customer-people',{api:'Element.tap',selector:'.jade-stats-seg__item[data-mode=customer]',action:'tap',mode:'people'});
    let s=await snapshot('02-customer-people',page,{mode:'people'});
    // R4-R4 C01：组件内小切换同样按 data-mode 目标；父页 customerMetric 单源、子 mode 受控。
    // 真值表：people＋消费→both；both＋人数→consumption；consumption 点自己→保持；consumption＋人数→both；both＋消费→people。
    const metricButtons=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(metricButtons,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='both'&&c.innerMode==='both');},'人数→双开');
    step('03-customer-both',{api:'Element.tap',selector:'.customer-trend__switch-item[data-mode=consumption]',action:'tap',mode:'both'});
    s=await snapshot('03-customer-both',page,{mode:'both'});
    assert(s.state.parent==='both'&&s.state.child.mode==='both'&&s.state.child.innerMode==='both'
      &&String(s.state.child.unit||'').indexOf('左轴')!==-1&&(s.state.child.legend||[]).length===3
      &&String((s.state.child.textRows||[]).map(function(r){return r.text;}).join(' ')).indexOf('元')!==-1,'双开三线/双轴未闭环');
    const bothToConsumption=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(bothToConsumption,'people','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='consumption');},'双开→消费金额');
    step('04-customer-consumption',{api:'Element.tap',selector:'.customer-trend__switch-item[data-mode=people]',action:'tap',mode:'consumption'});
    s=await snapshot('04-customer-consumption',page,{mode:'consumption'});
    assert(s.state.parent==='consumption'&&s.state.child.mode==='consumption'&&s.state.child.innerMode==='consumption'
      &&s.state.child.unit==='元'&&s.state.child.legend.length===1,'消费点击未闭环');
    // 唯一开启项：点它不清图，轻提示「至少保留一项」。
    const lastMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(lastMetric,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='consumption');},'最后一项保护');
    const protectedComp=await (await componentOf(page)).data();
    assert(String(protectedComp.hintText||'')==='至少保留一项','最后一项保护未提示');
    step('04b-protect-last',{api:'Element.tap',selector:'.customer-trend__switch-item[data-mode=consumption]',action:'tap+protect',mode:'consumption'});
    // 微信页面刷新 API 触发实际页面下拉生命周期；不是只调 onPullDownRefresh。
    await mini.evaluate(()=>wx.startPullDownRefresh());await pause();
    await waitForState(async()=>String(await page.data('customerMetric'))==='consumption','刷新后仍为消费');
    s=await snapshot('05-consumption-after-refresh',page,{mode:'consumption'});
    assert(s.state.parent==='consumption'&&s.state.child.unit==='元','刷新丢失指标');
    // consumption→both→people 回到人数两线（真值表后两跳）。
    const backBothMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(backBothMetric,'people','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='both');},'消费→双开');
    const backPeopleMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(backPeopleMetric,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='people');},'双开→人数');
    s=await snapshot('06-back-people',page,{mode:'people'});
    assert(s.state.child.legend.length===2&&s.state.child.unit==='人','人数切回失败');
    const canvas=await s.component.$('.customer-trend__canvas');assert(canvas);await canvas.tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();
      return !!(c&&c.readoutText&&String(c.readoutText).indexOf('：')!==-1);},'图上点选出平铺读数');
    s=await snapshot('06b-people-point',page,{mode:'people'});
    assert(String(s.state.child.readoutText||'').indexOf('：')!==-1,'图上实际点击未出读数');
    // R4-R3：合成触摸拖动仅作留证（真实拖动由 X 人工复验；不把合成触摸冒充真点击）
    const trendDrag=await ctx.soft('R4-R3 折线拖动留证','Element.touchstart/touchmove',async()=>{
      const comp=await componentOf(page);
      const before=String((await comp.data()).readoutText||'');
      const rect=await canvas.offset(), rectSize=await canvas.size();
      const y=Number(rect.top)+Number(rectSize.height)/2;
      const from=Number(rect.left)+16; const to=Number(rect.left)+Number(rectSize.width)-16;
      // X 热修（R4-R3）：canvas 的 CanvasTouch 用画布内 x/y；合成触摸同时给 x/y 才能驱动组件
      const tp=(px)=>({identifier:1,x:px-Number(rect.left),y:y-Number(rect.top),pageX:px,pageY:y,clientX:px,clientY:y});
      await canvas.touchstart({touches:[tp(from)]});await pause();
      await canvas.touchmove({touches:[tp(to)]});await pause();
      await canvas.touchend({});
      const after=String((await comp.data()).readoutText||'');
      return {before,after,changed:before!==after};
    });
    result.trendDragProbe=trendDrag.ok?trendDrag.value:{softFailed:trendDrag.error};
    step('06c-people-drag',{api:'Element.touchstart/touchmove/touchend',selector:'.customer-trend__canvas',
      action:'合成拖动留证（真实拖动待 X 人工复验）',mode:'people'});
    const grains=await page.$$('.jade-stats-period__text');assert.strictEqual(grains.length,2);
    await grains[1].tap();await pause();
    await waitForState(async()=>String(await page.data('periodType'))==='year','切到按年');
    const yearBothMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(yearBothMetric,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='both');},'按年切双开');
    s=await snapshot('07-year-both',page,{mode:'both'});assert.strictEqual(s.state.periodType,'year');
    const yearMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(yearMetric,'people','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='consumption');},'按年双开→消费');
    s=await snapshot('08-year-consumption',page,{mode:'consumption'});
    const yearGrains=await page.$$('.jade-stats-period__text');await yearGrains[1].tap();await pause();
    await waitForState(async()=>String(await page.data('periodType'))==='month','切回按月');
    s=await snapshot('09-month-consumption',page,{mode:'consumption'});
    assert(s.state.periodType==='month'&&s.state.parent==='consumption');
    const ranks=await page.$$('.jade-stats-rank');assert(ranks.length>0);
    result.rankProbe={
      customerId:await ranks[0].attribute('data-customer-id'),
      canOpen:await ranks[0].attribute('data-can-open'),
      first:((await page.data('rankVisible'))||[])[0]||null,
    };
    await ranks[0].tap();await pause();
    await waitForState(async()=>String((await mini.currentPage()).path)==='pages/admin/user-detail/user-detail','排行进详情');
    assert.strictEqual((await mini.currentPage()).path,'pages/admin/user-detail/user-detail');
    lastRoute='pages/admin/user-detail/user-detail';
    await mini.evaluate(()=>wx.navigateBack({delta:1}));await pause();
    await waitForState(async()=>String((await mini.currentPage()).path)==='pages/finance/ledger-stats/ledger-stats','返回统计页');
    page=await mini.currentPage();lastRoute=page.path;
    await waitForState(async()=>String(await page.data('customerMetric'))==='consumption','返回保持消费');
    s=await snapshot('10-return-consumption',page,{mode:'consumption'});
    assert(s.state.parent==='consumption'&&s.state.child.unit==='元','返回丢失指标');
    // ===== R4-R2 核心：三态图表滚进固定底栏带，留“完整底栏 + 图在栏后”对照原图 =====
    const modeButtons2=await page.$$('.jade-stats-seg__item');
    await (await pickByDataMode(modeButtons2,'money','页面金额/客户分段')).tap();await pause();
    await waitForState(async()=>String(await page.data('mode'))==='money','切回金额统计');
    page=await mini.currentPage();
    await placeChartAtNav(page,await page.$('#moneyBarCanvas'),'11-money-nav');
    s=await snapshot('11-money-nav',page,{mode:'money'});
    const barDrag=await ctx.soft('R4-R3 柱图拖动留证','Element.touchstart/touchmove on .jade-stats-hits',async()=>{
      const hits=await page.$('.jade-stats-hits');
      if(!hits) return {found:false};
      const rect=await hits.offset(), rectSize=await hits.size();
      const y=Number(rect.top)+Number(rectSize.height)/2;
      const from=Number(rect.left)+40; const to=Number(rect.left)+Math.max(80,Number(rectSize.width)-40);
      const before=Number(await page.data('activeIndex'));
      await hits.touchstart({touches:[{identifier:1,pageX:from,pageY:y,clientX:from,clientY:y}]});await pause();
      await hits.touchmove({touches:[{identifier:1,pageX:to,pageY:y,clientX:to,clientY:y}]});await pause();
      await hits.touchend({});
      const after=Number(await page.data('activeIndex'));
      return {before,after,changed:before!==after};
    });
    result.barDragProbe=barDrag.ok?barDrag.value:{softFailed:barDrag.error};
    step('11b-money-drag',{api:'Element.touchstart/touchmove/touchend',selector:'.jade-stats-hits',
      action:'合成拖动留证（真实拖动待 X 人工复验）',mode:'money'});
    const modeButtons3=await page.$$('.jade-stats-seg__item');
    await (await pickByDataMode(modeButtons3,'customer','页面金额/客户分段')).tap();await pause();
    await waitForState(async()=>String(await page.data('mode'))==='customer','再切客户统计');
    // 返回后仍是 consumption：consumption→both→people（真值表两跳）再取证。
    const preBothMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(preBothMetric,'people','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='both');},'底栏取证前回双开');
    const peopleMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(peopleMetric,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='people');},'底栏取证回人数');
    await placeChartAtNav(page,await (await componentOf(page)).$('.customer-trend__canvas'),'12-people-nav');
    s=await snapshot('12-people-nav',page,{mode:'people'});
    // R4-R4/T08 核心：双开三线（左人右元）滚进固定底栏带，留「完整底栏 + 图在栏后」对照原图。
    const spendMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(spendMetric,'consumption','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='both');},'底栏取证切双开');
    await placeChartAtNav(page,await (await componentOf(page)).$('.customer-trend__canvas'),'13-both-nav');
    s=await snapshot('13-both-nav',page,{mode:'both'});
    assert(s.state.parent==='both'&&(s.state.child.legend||[]).length===3&&String(s.state.child.unit||'').indexOf('左轴')!==-1,'底栏取证态不是双开三线双轴');
    const consumptionMetric=await (await componentOf(page)).$$('.customer-trend__switch-item');
    await (await pickByDataMode(consumptionMetric,'people','组件人数/消费小切换')).tap();await pause();
    await waitForState(async()=>{const c=await (await componentOf(page)).data();return !!(c&&c.mode==='consumption');},'底栏取证切消费');
    await placeChartAtNav(page,await (await componentOf(page)).$('.customer-trend__canvas'),'14-consumption-nav');
    s=await snapshot('14-consumption-nav',page,{mode:'consumption'});
    assert(s.state.parent==='consumption'&&s.state.child.unit==='元','底栏取证态不是消费金额');
    // 覆盖层节点证据：统计页底栏实际渲染节点 + 同页 canvas，作为层级对照（原生组件探针允许降级）。
    const layer=await ctx.soft('R4-R2 覆盖层节点证据','.jade-nav-bar outerWxml/offset',async()=>{
      const nav=await page.$('.jade-nav-bar');
      if(!nav)return {found:false};
      return {found:true,tagName:nav.tagName,offset:await nav.offset(),size:await nav.size(),
        outerWxml:String(await nav.outerWxml()).slice(0,320)};
    });
    result.navLayerProbe=layer.ok?layer.value:{softFailed:layer.error};
    step('15-nav-layer-probe',{api:'Element.outerWxml/offset',selector:'.jade-nav-bar',action:'probe',mode:'consumption'});
    // R4-R4 T08：只读几何探针 —— 底栏组件根高＝spacer 实高（fixed 条不占流），barTop＝窗口高−spacer 高。
    // 用来区分「env(safe-area) 未生效」与「层叠/裁切」：两条都要与同状态截图墨迹带一起判，不写预估。
    const bottomNav=await ctx.soft('R4-R4 底栏几何只读探针','components/bottom-nav/bottom-nav size/offset',async()=>{
      const nav=await page.$('components\\/bottom-nav\\/bottom-nav');
      if(!nav)return {found:false};
      const size=await nav.size(),offset=await nav.offset();
      const screenHeight=Number(result.system.height)||0;
      const spacerHeight=Number(size&&size.height)||0;
      return {found:true,size:size,offset:offset,windowWidth:result.system.width,windowHeight:screenHeight,
        pixelRatio:result.system.pixelRatio,safeArea:result.system.safeArea||null,
        spacerHeight:spacerHeight,barTopDerived:screenHeight-spacerHeight,
        navElementFound:!!(await page.$('.jade-nav-bar'))};
    });
    result.bottomNavGeometry=bottomNav.ok?bottomNav.value:{softFailed:bottomNav.error};
    step('15b-nav-geometry',{api:'components/bottom-nav size/offset',selector:'components/bottom-nav/bottom-nav',
      action:'只读几何（barTop＝窗口高−spacer 实高）',mode:'consumption'});
    result.cloudFixture=await mini.evaluate(()=>({calls:getApp()._jadeFixture.calls,rejected:getApp()._jadeFixture.rejected,
      writeAttempts:getApp()._jadeFixture.writeAttempts}));
    assert(result.cloudFixture.rejected.length===0&&result.cloudFixture.writeAttempts.length===0);
    assert.strictEqual(result.exceptions.length,0);
    result.passed=true;
  } catch(error) {result.error=(result.primaryFailedStage&&result.primaryFailedStage.error)||errorText(error);
    result.failureProbe=await ctx.failureProbe();throw error;
  } finally {try{await cleanupRuntime(ctx,saved,installed);}finally{try{reportRuntimeSummary(result);}finally{ctx.flush();ctx.disconnect();}}}
}

if (SIMULATOR) {
  const work=process.argv.includes('--cleanup-r1') ? (async()=>{
    const ctx=await runtimeContext('A-P3-R1-known-backup-recovery','jade-01-p3-r1-recovery-');
    try {assert(await ctx.mini.evaluate(()=>wx.getAccountInfoSync().miniProgram.appId)===JSON.parse(text('project.config.json')).appid);
      await cleanupRuntime(ctx,true,true);ctx.result.passed=true;}
    finally {ctx.flush();ctx.disconnect();}
  })() : process.argv.includes('--r4') ? runR4Runtime() : process.argv.includes('--visual-p3') ? runVisualP3() : runSimulator();
  work.catch(err => { console.log('SIMULATOR_ERROR=' + err.message); process.exitCode = 1; });
} else if (require.main === module) runLocal();
function cleanupLocal() { for (const c of r4Sheets.splice(0)) c.close(); for (const p of opened.splice(0)) { if (!p._unloaded && p.onUnload) p.onUnload(); } }
async function runLocal() {
  let pass = 0, fail = 0;
  for (const c of cases) {
    mock.reset(); mock.install(); identity(); state.handler = emptyCloud;
    try { await c.run(); pass++; console.log(c.id + ' PASS ' + c.title); }
    catch (err) { fail++; console.log(c.id + ' FAIL ' + c.title + ' -> ' + err.message); }
    finally { cleanupLocal(); }
  }
  console.log('JADE USER PASS=' + pass + ' FAIL=' + fail + ' (total ' + cases.length + ')');
  console.log('LIMIT: 本地替身、静态字号；没有证明微信视觉、真云、系统大字、读屏或真机。');
  process.exitCode = fail ? 1 : 0;
}
module.exports={cases,runLocal,r4AssertNamedInputs,r4AssertTypography,r4Height,state,cleanupLocal};
