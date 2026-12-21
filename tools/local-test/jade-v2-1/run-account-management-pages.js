'use strict';
// Real frontend modules, in-memory transport/storage. Secrets are generated only in RAM.
const assert = require('assert');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '../../..');
const tests = [];
function test(id, title, fn) { tests.push({ id, title, fn }); }
function world() {
  for (const f of ['utils/session-state.js', 'utils/cloud.js', 'utils/nav.js']) delete require.cache[require.resolve(path.join(ROOT, f))];
  const s = { storage: new Map(), calls: [], nav: [], modals: 0, confirm: false, role: 'user', route: 'ready', account: 'synthetic-account', failStorage: null };
  s.device = crypto.randomBytes(32).toString('hex'); s.revoke = crypto.randomBytes(32).toString('hex');
  s.app = { globalData: { openid: '', role: '', profile: null, attribution: null, auth: {} } };
  global.getApp = () => s.app; global.getCurrentPages = () => [];
  global.wx = {
    getStorageSync(k) { if (s.failStorage && s.failStorage('get', k)) throw Error('STORAGE'); return s.storage.get(k) || ''; },
    setStorageSync(k, v) { if (s.failStorage && s.failStorage('set', k)) throw Error('STORAGE'); s.storage.set(k, structuredClone(v)); },
    removeStorageSync(k) { if (s.failStorage && s.failStorage('remove', k)) throw Error('STORAGE'); s.storage.delete(k); },
    getStorageInfoSync: () => ({ keys: [...s.storage.keys()] }),
    showModal: async () => { s.modals++; return { confirm: s.confirm }; }, showToast() {}, showLoading() {}, hideLoading() {}, nextTick: f => f(),
    redirectTo: q => s.nav.push(q.url), navigateTo: q => s.nav.push(q.url), reLaunch: q => s.nav.push(q.url), navigateBack() {},
    setClipboardData: q => { s.clipboard = q.data; if (q.success) q.success(); },
    cloud: { callFunction: async q => { s.calls.push(q); return { result: { code: 0, data: await s.handler(q.name, q.data) } }; } },
  };
  s.source = () => ({ accountId: s.account, sessionToken: crypto.randomBytes(32).toString('base64url'), nextIdentity: s.identity || 'user', routeState: s.route, bindingVersion: 1, expiresAt: Date.now() + 7200000,
    sessionExpiresAt: Date.now() + 7200000, contextExpiresAt: Date.now() + 600000 });
  s.handler = async (name, d) => {
    if (name === 'tenantSettings' && d.action === 'publicInfo') return { contactEmail: 'zzj5635@163.com', contactPhone: null };
    if (d.action === 'enableDeviceResume') return { grantId: 'synthetic-grant', deviceToken: s.device, revokeSecret: s.revoke };
    if (d.action === 'resumeDevice') { assert.strictEqual(d.deviceToken, s.device); return s.source(); }
    if (d.action === 'refreshContext') { const now = Date.now(); const out = Object.assign(s.source(), { serverNowMs: now,
      sessionExpiresAt: now + 7200000, expiresAt: now + 7200000, contextExpiresAt: now + 600000, identity: s.route === 'ready' ? s.identity || 'user' : 'account',
      role: s.route === 'ready' ? s.role : null, contextToken: crypto.randomBytes(32).toString('base64url'),
      tenant: s.route === 'ready' ? { tenantId: 'synthetic-tenant', memberId: s.role === 'admin' ? null : 'synthetic-member' } : null, tenantDisplayName: '测试代理', contextVersion: 2 });
      delete out.sessionToken; return out; }
    if (d.action === 'switchIdentity') return Object.assign(s.source(), { nextIdentity: d.identity, identity: s.route === 'ready' ? d.identity : 'account', role: s.route === 'ready' ? s.role : null,
      contextToken: crypto.randomBytes(32).toString('hex'), tenant: s.route === 'ready' ? { tenantId: 'synthetic-tenant', memberId: 'synthetic-member' } : null, tenantDisplayName: '测试代理', contextVersion: 2,
      identityResume: { state: 'synchronized', grantId: 'synthetic-grant', selectedIdentity: d.identity } });
    if (d.action === 'logout') return { revoked: true };
    if (d.action === 'passwordLogin' || d.action === 'wechatLogin' || d.action === 'wechatRegister' || d.action === 'register') return s.source();
    throw Object.assign(Error('Unexpected action'), { code: 'UNEXPECTED_ACTION' });
  };
  s.session = require(path.join(ROOT, 'utils/session-state.js')); s.session.beginRuntime();
  s.page = p => {
    let def; global.Page = d => { def = d; }; const full = path.join(ROOT, p); delete require.cache[require.resolve(full)]; require(full);
    const inst = Object.assign({}, def, { data: structuredClone(def.data || {}) });
    inst.setData = patch => Object.entries(patch).forEach(([k, v]) => { const parts = k.split('.'); let obj = inst.data; while (parts.length > 1) { const t = parts.shift(); obj = obj[t] || (obj[t] = {}); } obj[parts[0]] = v; });
    return inst;
  };
  return s;
}
const RESUME = 'auth:device-resume:v1', OUTBOX = 'auth:logout-outbox:v1', INTENT = 'auth:logout-intent:v1';
for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) test('V21-N05-' + role, '冷启动合法首页且恢复单飞 ' + role, async () => {
  const s = world(); s.role = role; s.identity = role === 'admin' ? 'owner' : 'user';
  s.storage.set(RESUME, { grantId: 'synthetic-grant', deviceToken: s.device, revokeSecret: s.revoke });
  const [a, b] = await Promise.all([s.session.restoreLogin(), s.session.restoreLogin()]);
  assert.deepStrictEqual(a, b); assert(!a.url.includes('/identity/')); assert.strictEqual(s.calls.filter(c => c.data.action === 'resumeDevice').length, 1);
  assert.strictEqual(s.app.globalData.role, role); assert.strictEqual(s.session.agentName(), '测试代理');
});
test('V21-N08', '两种秘密不进page data/业务cache且首次resume激活', async () => {
  const s = world(); const result = await s.session.authenticate('wechatLogin', {});
  assert.strictEqual(result.deviceResumeEnabled, true);
  assert.deepStrictEqual(Object.keys(s.storage.get(RESUME)).sort(), ['deviceToken', 'grantId', 'revokeSecret']);
  assert(!JSON.stringify(s.app).includes(s.device)); assert(!JSON.stringify(s.app).includes(s.revoke));
  assert.deepStrictEqual(s.calls.map(c => c.data.action), ['wechatLogin', 'enableDeviceResume', 'resumeDevice', 'refreshContext']);
});
test('V21-N10', '在线退出后重启不自动回旧账号', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {}); await s.session.logoutAccount();
  const before = s.calls.length; s.session.beginRuntime(); assert.strictEqual(await s.session.restoreLogin(), null);
  assert.strictEqual(s.calls.length, before); assert(!s.storage.has(RESUME)); assert.strictEqual(s.app.globalData.role, '');
});
test('V21-N11-OFFLINE', '离线outbox仅撤销材料；旧撤销响应不清新登录', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {}); const normal = s.handler;
  s.handler = async (n, d) => { if (d.action === 'logout') throw Object.assign(Error('offline'), { code: 'NETWORK_ERROR' }); return normal(n, d); };
  assert.strictEqual((await s.session.logoutAccount()).pending, true);
  assert.deepStrictEqual(Object.keys(s.storage.get(OUTBOX)[0]).sort(), ['grantId', 'revokeSecret']);
  assert(!JSON.stringify(s.storage.get(OUTBOX)).includes(s.device));
  let finish; s.handler = (n, d) => d.action === 'logout' ? new Promise(r => { finish = r; }) : normal(n, d);
  const retry = s.session.flushLogoutOutbox(); await new Promise(r => setImmediate(r));
  s.account = 'synthetic-new-account'; await s.session.authenticate('wechatLogin', {}); const active = s.app.globalData.auth.sessionToken;
  finish({ revoked: true }); await retry; assert.strictEqual(s.app.globalData.auth.sessionToken, active); assert.strictEqual(s.app.globalData.auth.accountId, s.account);
});
for (const [op, key] of [['set', INTENT], ['set', OUTBOX], ['remove', RESUME]]) test('V21-N11-' + op + '-' + key, '本地持久化失败单独报错且重启不恢复', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {}); let failed = false;
  s.failStorage = (kind, k) => !failed && kind === op && k === key ? (failed = true) : false;
  await assert.rejects(s.session.logoutAccount(), e => e.code === 'LOCAL_STORAGE_ERROR');
  s.failStorage = null; s.session.beginRuntime(); const before = s.calls.length;
  assert.strictEqual(await s.session.restoreLogin(), null); assert.strictEqual(s.calls.length, before); assert.strictEqual(s.app.globalData.role, '');
});
test('V21-N12-LOST', '激活丢响应用原deviceToken重试；不重签grant', async () => {
  const s = world(), normal = s.handler; let lost = false;
  s.handler = (n, d) => { if (d.action === 'resumeDevice' && !lost) { lost = true; throw Object.assign(Error('lost'), { code: 'NETWORK_ERROR' }); } return normal(n, d); };
  assert.strictEqual((await s.session.authenticate('wechatLogin', {})).deviceResumeEnabled, true);
  assert.strictEqual(s.calls.filter(c => c.data.action === 'enableDeviceResume').length, 1); assert.strictEqual(s.calls.filter(c => c.data.action === 'resumeDevice').length, 2);
});
test('V21-N13', '资料切身份；网络失败无半切换', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {}); const old = structuredClone(s.app.globalData.auth);
  s.handler = async () => { throw Object.assign(Error('network'), { code: 'NETWORK_ERROR' }); };
  await assert.rejects(s.session.switchAccountIdentity('owner')); assert.deepStrictEqual(s.app.globalData.auth, old);
});
test('V21-N14', '浏览提示本次一次；onShow/切tab不重置，onLaunch才重置', async () => {
  const s = world(); s.route = 'needsBinding'; await s.session.authenticate('wechatLogin', {}); s.session.browseUnbound();
  for (let i = 0; i < 10; i++) s.session.requireBinding(); await new Promise(r => setImmediate(r)); assert.strictEqual(s.modals, 1);
  assert.strictEqual(s.app.globalData.role, ''); assert.strictEqual(s.session.currentIdentity(), null);
  s.session.beginRuntime(); assert.strictEqual(s.session.isBrowsing(), false); assert.strictEqual(s.app.globalData.bindingPrompted, false);
});
test('V21-N15', '受限浏览手构业务请求也在传输前拒绝；本人资料及公开联系例外', async () => {
  const s = world(); s.route = 'needsBinding'; await s.session.authenticate('wechatLogin', {}); s.session.browseUnbound();
  const cloud = require(path.join(ROOT, 'utils/cloud.js')), before = s.calls.length;
  for (const name of ['oilRequest', 'oilRecord', 'coupon', 'ledgerList', 'userList']) await assert.rejects(cloud.call(name, { action: 'create', tenantId: 'foreign' }), e => e.code === 'BINDING_REQUIRED');
  assert.strictEqual(s.calls.length, before); assert.strictEqual(s.app.globalData.role, ''); assert.strictEqual(s.session.userReady(), false);
  assert.strictEqual((await cloud.call('tenantSettings', { action: 'publicInfo', schemaVersion: 2 })).contactEmail, 'zzj5635@163.com');
});
test('V21-N43', '五岗位普通分享无referral请求且路径无敏感参数', async () => {
  for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) {
    const s = world(); s.role = role; await s.session.authenticate('wechatLogin', {}); s.calls = [];
    const p = s.page('pages/common/recommend/recommend.js'); await p.onLoad();
    assert.strictEqual(p.onShareAppMessage().path, '/pages/index/index'); assert.strictEqual(s.calls.length, 0);
  }
});
test('V21-N48', '公开邮箱精确复制，匿名不读租户设置', async () => {
  const s = world(), p = s.page('pages/common/contact/contact.js'); await p.onLoad(); p.onCopyEmail();
  assert.strictEqual(s.clipboard, 'zzj5635@163.com'); assert.strictEqual(s.calls.length, 1); assert.strictEqual(s.calls[0].data.action, 'publicInfo');
});
test('V21-N49', '代理名称缺失不用tenantId/个人姓名回退', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {}); s.app.globalData.attribution.tenantDisplayName = null; s.app.globalData.attribution.tenantName = '';
  assert.strictEqual(s.session.agentName(), '代理名称未设置');
});

// ---------- 扩编（27 条计划补齐）：员工分页/详情、注册四路、bindV2、代理码、资料分区、三状态 ----------
const readFile = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
function empRow(i, over) {
  return Object.assign({ employeeRef: { kind: 'member', id: 'm-' + i }, memberId: 'm-' + i, displayName: '员工' + i,
    role: 'staff', isActive: true, syncState: 'ready', version: 1 }, over || {});
}
test('V21-N01', '员工57：20/20/17三页去重、待同步3、停用3仍显示、请求参数合规', async () => {
  const s = world(); s.role = 'admin'; s.identity = 'owner';
  await s.session.authenticate('wechatLogin', {});
  const p1 = [], p2 = [], p3 = [];
  for (let i = 1; i <= 57; i += 1) {
    const over = {};
    if ([5, 25, 45].includes(i)) over.syncState = 'pending';
    if ([7, 27, 47].includes(i)) over.isActive = false;
    (i <= 20 ? p1 : i <= 40 ? p2 : p3).push(empRow(i, over));
  }
  const pagesMap = { '': p1, c2: p2, c3: p3 };
  s.handler = async (n, d) => {
    if (n === 'userList' && d.action === 'employeesV2') {
      const cur = d.cursor || '';
      const next = cur === '' ? 'c2' : cur === 'c2' ? 'c3' : null;
      return { complete: true, scopeVersion: 'sv-1', total: 57, nextCursor: next, items: pagesMap[cur] || [] };
    }
    if (n === 'agentCode' && d.action === 'pendingChanges') return { list: [] };
    throw Object.assign(Error('Unexpected ' + n + ':' + d.action), { code: 'UNEXPECTED_ACTION' });
  };
  const p = s.page('pages/admin/users/users.js'); p.onLoad();
  await new Promise(r => setImmediate(r));
  await p.onMoreEmployees(); await p.onMoreEmployees();
  const reqs = s.calls.filter(c => c.data.action === 'employeesV2').map(c => ({ limit: c.data.limit, cursor: c.data.cursor || '' }));
  const keys = new Set(p.data.employees.map(e => e.rowKey));
  assert.strictEqual(p.data.employees.length, 57, '三页共 57'); assert.strictEqual(keys.size, 57, '去重 57');
  assert.strictEqual(p.data.employeesTotal, 57, 'total 取服务端'); assert.strictEqual(p.data.hasNext, false, '末页无更多');
  assert.strictEqual(p.data.employees.filter(e => e.syncState === 'pending').length, 3, '待同步 3');
  assert.strictEqual(p.data.showSyncWarning, true, '待同步警示');
  assert.strictEqual(p.data.employees.filter(e => e.isActive === false).length, 3, '停用 3 仍显示');
  assert.deepStrictEqual(reqs.map(r => r.cursor), ['', 'c2', 'c3'], '游标按序');
  assert(reqs.every(r => r.limit === 20), 'limit 20');
  assert(p.data.employees.filter(e => e.statusText === '待同步').length === 3, '待同步状态文案');
});
test('V21-N03', 'employeeRef 详情：按ID一次取对人、能力驱动、非法0、缺ID不冒充完成', async () => {
  const s = world(); s.role = 'admin'; s.identity = 'owner';
  await s.session.authenticate('wechatLogin', {});
  const calls = [];
  s.handler = async (n, d) => {
    calls.push(d);
    if (n === 'userList' && d.action === 'employeeDetailV2') {
      return { memberId: 'm-5', displayName: '王五', role: 'staff', isActive: true, syncState: 'ready', version: 7,
        capabilities: { canChangeRole: true, canSetActive: true } };
    }
    if (n === 'userList' && d.action === 'setEmployeeRoleV2') return { changed: true };
    if (n === 'userList' && d.action === 'setEmployeeActiveV2') return { changed: true };
    throw Object.assign(Error('Unexpected ' + n + ':' + d.action), { code: 'UNEXPECTED_ACTION' });
  };
  const ref = { kind: 'member', id: 'm-5' };
  const p = s.page('pages/admin/staff-detail/staff-detail.js'); p.onLoad({ employeeRef: JSON.stringify(ref) });
  await new Promise(r => setImmediate(r));
  const detailsBefore = calls.filter(c => c.action === 'employeeDetailV2');
  assert.strictEqual(detailsBefore.length, 1, '按ID一次取对人');
  assert.deepStrictEqual(detailsBefore[0].employeeRef, ref, '请求即目标引用');
  assert.strictEqual(p.data.canChangeRole, true); assert.strictEqual(p.data.canSetActive, true);
  p.onOpenRoleSheet();
  p.onRolePick({ currentTarget: { dataset: { value: 'sales' } } });
  await p.onRoleSave();
  await new Promise(r => setImmediate(r));
  const role = calls.find(c => c.action === 'setEmployeeRoleV2');
  assert.strictEqual(role.targetMemberId, 'm-5'); assert.strictEqual(role.newRole, 'sales');
  assert.strictEqual(role.expectedVersion, 7, '版本来自详情');
  assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(role.clientRequestId)), '幂等键形状');
  assert.strictEqual(s.app.globalData.employeeScopeDirty, true, '返回列表刷新标记');
  const before = calls.length;
  p.setData({ roleSheetShow: true, roleSheetPick: 'boss' });
  await p.onRoleSave();
  assert.strictEqual(calls.length, before, '非法角色零请求（不能把禁用计完成）');
  const q = s.page('pages/admin/staff-detail/staff-detail.js'); q.onLoad({ employeeRef: 'null' });
  assert.strictEqual(q.data.notFound, true); assert.strictEqual(q.data.loading, false, '缺ID不冒充完成');
  assert.strictEqual(calls.filter(c => c.action === 'employeeDetailV2').length, detailsBefore.length + 1, '缺ID不多取');
});
test('V21-N06', '手机号注册两身份可区分；微信单独入口禁用；owner 无资格只开通', async () => {
  // R4: 真实组件/身份页/首次资料页；服务端响应仅契约替身，不代表云端建号证据。
  const entry = require('./run-r4-entry-pages');
  const ledger = [];
  for (const method of ['phoneCode']) for (const identity of ['user', 'owner']) {
    const s = entry.world(), c = entry.component(s);
    const device = crypto.randomBytes(32).toString('hex'), revoke = crypto.randomBytes(32).toString('hex');
    let created = 0;
    s.handler = d => {
      if (d.action === 'sendCode') return s.ok({ challengeId: 'entry-challenge', retryAfterSeconds: 60 });
      if (d.action === 'loginOrRegister') {
        assert.strictEqual(d.method, method); assert(!d.initialIdentity && !d.identity && !d.role && !d.tenantId);
        created++; return s.ok(s.short());
      }
      if (d.action === 'getOnboarding') return s.ok(s.current);
      if (d.action === 'selectEntryIdentity') {
        assert.strictEqual(d.identity, identity);
        s.current = s.view(identity, undefined, { onboardingVersion: 2 });
        return s.ok(s.current);
      }
      if (d.action === 'completeIdentityProfile') {
        assert.strictEqual(d.identity, identity);
        assert.strictEqual(d.personalProfile.displayName, '测试称呼');
        assert.deepStrictEqual(d.identityProfile, identity === 'user' ? { shopName: '测试门店', shopAddress: '' } : { tenantDisplayName: '测试代理' });
        const identities = structuredClone(s.current.identities);
        identities[identity].profileComplete = true;
        if (identity === 'user') identities.user.serviceDraft = { ...d.identityProfile, contactPhone: '' };
        else identities.owner.agentDraft = d.identityProfile;
        s.current = s.view(identity, identity === 'user' ? 'bindAgent' : 'activateOwner', {
          personalProfile: d.personalProfile, identityProfile: d.identityProfile, identities, personalProfileVersion: 2, onboardingVersion: 3 });
        return s.ok(s.current);
      }
      if (d.action === 'enableDeviceResume') return s.ok({ grantId: 'entry-grant', deviceToken: device, revokeSecret: revoke });
      if (d.action === 'resumeDevice') return s.ok(s.short(identity, s.current.nextStep));
      if (d.action === 'refreshContext') return s.ok(s.context('user', { identity: 'account', role: null, tenant: null,
        nextIdentity: identity, routeState: identity === 'user' ? 'needsBinding' : 'needsActivation' }));
      if (d.action === 'bootstrapOwner') return s.ok({ contractRevision: '2.1-r6', tenantId: 'owner-tenant', entitlement: { state: 'active' },
        publicCode: 'OWN123', planCode: 'free', planName: '免费版', memberLimit: 10, activeMemberCount: 0, nextIdentity: 'owner' });
      if (d.action === 'switchIdentity') return s.ok(Object.assign(s.context('admin', { sessionToken: 'owner-session' }), {
        identityResume: { state: 'synchronized', grantId: 'owner-grant', selectedIdentity: 'owner' } }));
      return s.fail('INVALID_PARAM');
    };
    c.setData({ smsAvailable: true }); c.setMode('sms'); await c.onSendCode(); c.onCodeInput({ detail: { value: '123456' } }); await c.onSubmit();
    assert.strictEqual(created, 1);
    assert.strictEqual(s.nav.at(-1).url, '/pages/account/identity/identity');
    assert(!s.session.authState().contextToken && !s.app.globalData.role, '认证只建基础账号，不授予经营资格');
    const pick = entry.page(s, 'pages/account/identity/identity.js'); await pick.ready;
    s.modal = { confirm: true };
    await pick.pick(identity);
    assert.strictEqual(s.nav.at(-1).url, '/pages/account/onboarding/onboarding');
    assert(!s.session.authState().contextToken && !s.app.globalData.role);
    const profile = entry.page(s, 'pages/account/onboarding/onboarding.js'); await profile.ready;
    profile.setData({ displayName: '测试称呼', contactPhone: '', shopName: '测试门店', shopAddress: '', tenantDisplayName: '测试代理' });
    await profile.onSave();
    const destination = identity === 'user' ? '/pages/account/bind/bind' : '/pages/finance/summary/summary';
    assert.strictEqual(s.nav.at(-1).url, destination, '客户进入绑定；老板自动建立免费代理并进入账面');
    if (identity === 'user') assert(!s.app.globalData.role && !s.session.authState().tenant);
    else assert.strictEqual(s.session.authState().role, 'admin');
    const actions = s.calls.map(x => x.data.action);
    assert.deepStrictEqual(actions, ['sendCode'].concat([
      'loginOrRegister', 'getOnboarding', 'selectEntryIdentity', 'getOnboarding', 'completeIdentityProfile', 'enableDeviceResume', 'resumeDevice', 'refreshContext',
      ...(identity === 'owner' ? ['bootstrapOwner', 'switchIdentity'] : [])]));
    ledger.push({ method, identity, destination, actions }); c.close();
  }
  assert.strictEqual(new Set(ledger.map(x => x.method + ':' + x.identity)).size, 2);
  // 旧微信独立方式不再可切换、无回调入口且零请求。
  const refused = entry.world(), rc = entry.component(refused); let refusedCreates = 0;
  rc.setMode('wechat');
  assert.strictEqual(refused.calls.length, 0); assert.strictEqual(refusedCreates, 0);
  assert.strictEqual(typeof rc.onWechatLogin, 'undefined');
  assert.notStrictEqual(rc.data.mode, 'wechat');
  assert.strictEqual(refused.nav.length, 0); rc.close();
  const sms = entry.world(), sc = entry.component(sms);
  sms.handler = () => sms.fail('SERVICE_UNAVAILABLE', '验证服务未配置');
  await sc.onSendCode(); sc.onCodeInput({ detail: { value: '123456' } }); await sc.onSubmit();
  assert(sc.data.errorMessage && !sc.data.notice && !sms.session.authState().sessionToken);
  assert.deepStrictEqual(sms.calls.map(x => x.data.action), ['sendCode']); sc.close();
  // 旧未知账号语义独立保留：不把新 loginOrRegister 的自动建号套给旧 wechatLogin。
  const unknown = world(); unknown.handler = async () => ({ needsRegistration: true, needsProfile: true });
  assert.strictEqual((await unknown.session.authenticate('wechatLogin', {})).needsRegistration, true);
  assert.deepStrictEqual(unknown.calls.map(x => x.data.action), ['wechatLogin']);
  assert(!unknown.session.authState().sessionToken);
  const existing = world(); const old = await existing.session.authenticate('wechatLogin', {});
  assert.strictEqual(old.url, '/pages/user/request/request'); assert.strictEqual(existing.app.globalData.role, 'user');
  assert.deepStrictEqual(existing.calls.map(x => x.data.action), ['wechatLogin', 'enableDeviceResume', 'resumeDevice', 'refreshContext']);
  console.log('V21-N06 MIGRATION ' + JSON.stringify({ routes: ledger, refusalCreates: refusedCreates, oldUnknown: 'needsRegistration', oldExisting: old.url }));
});
test('V21-N16', 'bindV2：解析只读、未知结果人工同键同载荷、无效解析零写、成功刷新身份', async () => {
  const s = world(); s.identity = 'user'; s.route = 'needsBinding';
  await s.session.authenticate('wechatLogin', {});
  s.storage.set('agent_code', { code: 'AB12CD' });
  const calls = [];
  let failBind = false;
  const onboarding = () => ({ contractRevision: '2.1-r4', selectedIdentity: 'user', nextIdentity: 'user', nextStep: 'bindAgent', routeState: 'needsBinding',
    personalProfile: { displayName: '测试本人', contactPhone: '' }, personalProfileVersion: 2, onboardingVersion: 2,
    identities: { user: { profileComplete: true, serviceDraft: { shopName: '测试门店', shopAddress: '', contactPhone: '' } },
      owner: { profileComplete: false, agentDraft: { tenantDisplayName: '' } } },
    identityProfile: { shopName: '测试门店', shopAddress: '' } });
  s.handler = async (n, d) => {
    calls.push(structuredClone(d));
    if (n === 'authAccount' && d.action === 'getOnboarding') return onboarding();
    if (n === 'agentCode' && d.action === 'resolve') return { valid: true, reason: '', code: d.code, tenantName: '测试代理' };
    if (n === 'agentCode' && d.action === 'bindV2') {
      if (failBind) throw Object.assign(Error('synthetic transport failure'), { code: 'NETWORK_ERROR' });
      return { requiresContextRefresh: true, bindingVersion: 2, tenantDisplayName: '测试代理' };
    }
    if (n === 'authAccount' && d.action === 'switchIdentity') {
      return Object.assign(s.source(), { nextIdentity: 'user', identity: 'user', role: 'user', routeState: 'ready',
        tenant: { tenantId: 't-2', memberId: 'm-1' }, contextToken: 'ctx-new', tenantDisplayName: '测试代理', contextVersion: 3,
        identityResume: { state: 'synchronized', grantId: 'synthetic-grant', selectedIdentity: 'user' } });
    }
    throw Object.assign(Error('Unexpected ' + n + ':' + d.action), { code: 'UNEXPECTED_ACTION' });
  };
  const p = s.page('pages/account/bind/bind.js'); p.onLoad();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(calls.filter(c => c.action === 'resolve').length, 1, '读到码只解析');
  assert.strictEqual(calls.filter(c => c.action === 'bindV2').length, 0, '解析不等于绑定');
  failBind = true;
  await p.onConfirm();
  assert(p.data.errorMessage.includes('绑定结果尚未确认') && p.data.bound === false && p.data.pending === true,
    '未知结果不得伪绑定:' + p.data.errorMessage + '/bound=' + p.data.bound + '/pending=' + p.data.pending);
  assert(!p.data.errorMessage.includes('synthetic transport failure'), '不直接显示底层错误');
  assert.strictEqual(p.data.codeInput, 'AB12CD', '未知结果保留原码');
  assert.strictEqual(s.storage.has('agent_code'), true, '未确认成功不清邀请');
  await new Promise(r => setImmediate(r));
  assert.strictEqual(calls.filter(c => c.action === 'bindV2').length, 1, '未知写不自动重放');
  p.onCodeInput({ detail: { value: 'NEW123' } });
  assert.strictEqual(p.data.codeInput, 'AB12CD', '待确认期间不替换原绑定');
  const first = calls.filter(c => c.action === 'bindV2')[0];
  assert(first.publicCode === 'AB12CD' && first.expectedBindingVersion === 1 && first.clientRequestId, '契约字段');
  await p.onConfirm();
  const binds = calls.filter(c => c.action === 'bindV2');
  assert.strictEqual(binds[1].clientRequestId, binds[0].clientRequestId, '同参重试复用同键');
  assert.deepStrictEqual(binds[1], binds[0], '人工重试整个载荷不变');
  failBind = false;
  await p.onConfirm(); await new Promise(r => setImmediate(r));
  assert.deepStrictEqual(calls.filter(c => c.action === 'bindV2')[2], first, '成功重试仍为原请求');
  assert.strictEqual(p.data.bound, true, '成功绑定'); assert.strictEqual(s.storage.has('agent_code'), false, '成功清邀请');
  assert.strictEqual(p.data.pending, false, '成功解除待确认');
  assert(s.nav[s.nav.length - 1].indexOf('/pages/user/request/request') !== -1, '成功后按新身份落地');
  assert.strictEqual(s.session.authState().tenant.tenantId, 't-2', '成功采用新租户上下文');
  p.onUnload();

  // 保留原SELECTION_INVALID服务端拒绝场景；它是明确失败，不冒充网络结果未知。
  const rejected = world(); rejected.route = 'needsBinding';
  await rejected.session.authenticate('wechatLogin', {});
  rejected.storage.set('agent_code', { code: 'AB12CD' });
  let rejectedWrites = 0;
  rejected.handler = async (name, data) => {
    if (name === 'authAccount' && data.action === 'getOnboarding') return onboarding();
    if (name === 'agentCode' && data.action === 'resolve') return { valid: true, code: data.code, tenantName: '测试代理' };
    if (name === 'agentCode' && data.action === 'bindV2') { rejectedWrites++; throw Object.assign(Error('synthetic server rejection'), { code: 'SELECTION_INVALID' }); }
    throw Error('Unexpected rejection action ' + data.action);
  };
  const denied = rejected.page('pages/account/bind/bind.js'); denied.onLoad();
  await new Promise(r => setImmediate(r)); await denied.onConfirm();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(rejectedWrites, 1, '明确拒绝不自动重放');
  assert.strictEqual(denied.data.bound, false); assert.strictEqual(denied.data.pending, false, '明确拒绝不是结果未知');
  assert.strictEqual(denied.data.codeInput, 'AB12CD'); assert(rejected.storage.has('agent_code'), '拒绝后保留邀请供核对');
  assert(denied.data.errorMessage.includes('绑定未完成') && !denied.data.errorMessage.includes('synthetic server rejection'), '明确拒绝使用安全错误文案');
  denied.onUnload();

  // 当前输入没有有效解析时，即使明确确认也不得写bindV2；旧识别结果不是当前授权。
  for (const reason of ['NOT_FOUND', 'EXPIRED', 'NETWORK_ERROR']) {
    const invalid = world(); invalid.route = 'needsBinding';
    await invalid.session.authenticate('wechatLogin', {});
    invalid.storage.set('agent_code', { code: 'AB12CD' });
    let writes = 0;
    invalid.handler = async (name, data) => {
      if (name === 'authAccount' && data.action === 'getOnboarding') return onboarding();
      if (name === 'agentCode' && data.action === 'resolve') {
        if (reason === 'NETWORK_ERROR') throw Object.assign(Error('synthetic resolve failure'), { code: reason });
        return { valid: false, reason, code: data.code, tenantName: '旧识别名称' };
      }
      if (data.action === 'bindV2') { writes++; return { bound: true }; }
      throw Error('Unexpected invalid-resolution action ' + data.action);
    };
    const page = invalid.page('pages/account/bind/bind.js'); page.onLoad();
    await new Promise(r => setImmediate(r));
    await page.onConfirm();
    assert.strictEqual(writes, 0, reason + ' 无有效解析不得绑定');
    assert.strictEqual(page.data.bound, false, reason + ' 未完成绑定');
    assert.strictEqual(page.data.codeInput, 'AB12CD', reason + ' 保留输入供核对');
    assert(page.data.errorMessage && !page.data.errorMessage.includes('synthetic resolve failure'), '安全中文错误提示');
    page.onUnload();
  }
  const src = readFile('pages/account/bind/bind.js');
  assert(src.indexOf("action: 'bind'") === -1, '无旧单字段 bind 旁路');
});
test('V21-N41/42', '代理码：工具行装饰QR 0；刷新先读权威状态再取新码图；无有效图不渲染', async () => {
  const usersWxml = readFile('pages/admin/users/users.wxml');
  assert(usersWxml.indexOf('agent-code-entry') !== -1 && usersWxml.indexOf('icons.qr') === -1, '工具行无装饰QR');
  const acWxml = readFile('pages/admin/agent-code/agent-code.wxml');
  assert(acWxml.indexOf('wx:if="{{agentCodeImage}}"') !== -1 && acWxml.indexOf('wx:if="{{referralImage}}"') !== -1, '真图才显示');
  const s = world(); s.role = 'admin'; s.identity = 'owner';
  await s.session.authenticate('wechatLogin', {});
  const acts = [], imageCodes = [];
  let serverCode = 'ZZZZZZ', expired = false, failImage = false;
  s.handler = async (n, d) => {
    acts.push(d.action);
    if (d.action === 'planStatus') return { code: serverCode ? { code: serverCode, infinite: true, expired } : null,
      plan: { planCode: 'free', planName: '免费版', memberLimit: 10, activeMemberCount: 0, remaining: 10, periodEndAt: null } };
    if (d.action === 'image') {
      imageCodes.push(d.code);
      if (failImage) throw Object.assign(Error('synthetic image failure'), { code: 'NETWORK_ERROR' });
      return { code: d.code, image: 'data:image/png;base64,' + d.code };
    }
    throw Object.assign(Error('Unexpected ' + d.action), { code: 'UNEXPECTED_ACTION' });
  };
  const p = s.page('pages/admin/agent-code/agent-code.js'); await p.onLoad();
  assert.deepStrictEqual(acts, ['planStatus', 'image']);
  await p.onRefresh();
  assert.deepStrictEqual(acts, ['planStatus', 'image', 'planStatus', 'image'], '每次人工刷新先取权威状态');
  assert.strictEqual(acts.filter(a => a === 'image').length, 2, '明确刷新一次 1 请求');
  assert.strictEqual(p.data.agentCode.code, 'ZZZZZZ', '公开码不轮换');
  serverCode = 'NEW123'; await p.onRefresh();
  assert.strictEqual(imageCodes.at(-1), 'NEW123', '服务端换码后不得请求旧码图');
  assert.strictEqual(p.data.agentCode.code, 'NEW123');
  assert.strictEqual(p.data.agentCodeImage, 'data:image/png;base64,NEW123');
  failImage = true; await p.onRefresh();
  assert.strictEqual(p.data.agentCodeImage, '', '图片失败不沿用旧图');
  assert(p.data.agentCodeNote.includes('暂不可用'));
  const images = imageCodes.length;
  expired = true; await p.onRefresh();
  serverCode = ''; await p.onRefresh();
  assert.strictEqual(imageCodes.length, images, '过期或无有效码不取图');
  assert.strictEqual(p.data.agentCodeImage, '', '无图不渲染假图');
  assert(acts.every(action => action === 'planStatus' || action === 'image'), '刷新不得签发/轮换/写码');
  p.onUnload();
});
test('V21-N44', '专属仅sales（带码+token）；普通分享无敏感参数', () => {
  const ac = readFile('pages/admin/agent-code/agent-code.js');
  assert(ac.indexOf("role !== 'sales'") !== -1, '专属仅 sales');
  assert(ac.indexOf('referralToken=') !== -1, 'sales 专属分享带 token');
  const rec = readFile('pages/common/recommend/recommend.js');
  assert(rec.indexOf("'/pages/index/index'") !== -1 && rec.indexOf('referralToken') === -1 && rec.indexOf('grant') === -1, '普通分享无敏感参数');
});
test('V21-N45/46/47', 'profile：分区独立版本、无服务不渲染门店、读取失败不空覆盖、保存失败保输入', async () => {
  const s = world(); await s.session.authenticate('wechatLogin', {});
  const payloads = [];
  let failGet = false;
  s.handler = async (n, d) => {
    if (d.action === 'getProfile') {
      if (failGet) throw Object.assign(Error('读取失败，请重试'), { code: 'RETRYABLE' });
      return { personalProfile: { displayName: '老李', contactPhone: '' }, personalProfileVersion: 3,
        serviceProfile: null, serviceProfileVersion: 0, maskedCredentialPhone: '138****8000', tenantDisplayName: '测试代理' };
    }
    if (d.action === 'updatePersonalProfile') { payloads.push(d); return { personalProfileVersion: d.expectedVersion + 1 }; }
    if (d.action === 'updateServiceProfile') { payloads.push(d); return { serviceProfileVersion: d.expectedVersion + 1 }; }
    throw Object.assign(Error('Unexpected ' + d.action), { code: 'UNEXPECTED_ACTION' });
  };
  const p = s.page('pages/common/profile/profile.js'); p.onLoad();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(p.data.form.displayName, '老李', '服务端预填');
  assert.strictEqual(p.data.hasService, false, '无服务资料不渲染门店分区（老板/staff 不填门店）');
  p.onInput({ currentTarget: { dataset: { field: 'displayName' } }, detail: { value: '老李头' } });
  await p.onSave(); await new Promise(r => setImmediate(r));
  const upd = payloads.find(x => x.action === 'updatePersonalProfile');
  assert.strictEqual(upd.expectedVersion, 3, '个人版本 CAS');
  assert(!('shopName' in upd) && !('shopAddress' in upd), '个人保存不带门店字段');
  failGet = true;
  await p.loadProfile(); await new Promise(r => setImmediate(r));
  assert.strictEqual(p.data.form.displayName, '老李头', '读取失败不空覆盖');
  assert.strictEqual(p.data.loaded, false, '读取失败禁用保存');
  const countBefore = payloads.length; await p.onSave(); assert.strictEqual(payloads.length, countBefore, '不能空覆盖');
  failGet = false; await p.loadProfile();
  s.handler = async () => { throw Object.assign(Error('网络异常'), { code: 'NETWORK_ERROR' }); };
  p.onInput({ currentTarget: { dataset: { field: 'displayName' } }, detail: { value: '临时值' } });
  await p.onSave();
  assert.strictEqual(p.data.form.displayName, '临时值', '保存失败保留输入');
  const owner = world(); owner.role = 'admin'; owner.identity = 'owner'; await owner.session.authenticate('wechatLogin', {});
  owner.handler = async (n, d) => d.action === 'getProfile' ? { personalProfile: { displayName: '老板本人', contactPhone: '' }, personalProfileVersion: 1, serviceProfile: null, serviceProfileVersion: null, maskedCredentialPhone: null, tenantDisplayName: '本人代理' }
    : n === 'tenantSettings' && d.action === 'get' ? { tenantDisplayName: '本人代理', agentProfileVersion: 1, canEditAgentProfile: true, publicAgentCode: 'OWN001' }
      : (() => { throw Error('Unexpected owner read'); })();
  const ownerPage = owner.page('pages/common/profile/profile.js'); await ownerPage.onLoad();
  assert(ownerPage.data.agentLoaded && !ownerPage.data.hasService, 'owner合法只读代理夹具，不填门店');
  assert.strictEqual(ownerPage.data.publicAgentCode, 'OWN001', '公开码来自权威读取字段');
});
test('V21-N50', '代理名三状态：未绑定/未开通/有名；个人姓名与内部ID不进显示', async () => {
  const s = world(); s.identity = 'user'; s.route = 'needsBinding';
  await s.session.authenticate('wechatLogin', {});
  assert.strictEqual(s.session.agentName(), '尚未绑定代理', '未绑定态');
  s.route = 'ready'; s.role = 'admin'; s.identity = 'owner';
  await s.session.switchAccountIdentity('owner');
  assert.strictEqual(s.session.agentName(), '测试代理', '有名仅显示服务端名');
  s.app.globalData.profile.nick_name = '老李';
  assert(s.session.agentName().indexOf('老李') === -1, '个人姓名不当代理名');
  assert(s.session.agentName().indexOf('synthetic-tenant') === -1, '内部ID不可见');
});
(async () => {
  let pass = 0, fail = 0;
  for (const t of tests) { try { await t.fn(); pass++; console.log('PASS ' + t.id + ' ' + t.title); }
    catch (e) { fail++; console.log('FAIL ' + t.id + ' ' + t.title + ' [' + (e.code || e.name || 'ERROR') + '] ' + ((e && e.message) || '')); } }
  console.log('ACCOUNT-MANAGEMENT-PAGES PASS=' + pass + ' FAIL=' + fail + ' TOTAL=' + tests.length + ' MOCK_ONLY');
  process.exitCode = fail ? 1 : 0;
})();
