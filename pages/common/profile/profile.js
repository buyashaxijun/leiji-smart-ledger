'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
function authentication() {
  const a = session.authState();
  return a.contextToken ? { contextToken: a.contextToken } : a.sessionToken ? { sessionToken: a.sessionToken } : null;
}
function emptyPersonal() { return { displayName: '', contactPhone: '' }; }
function emptyService() { return { shopName: '', shopAddress: '', contactPhone: '' }; }
function roleHeader(identity, role) {
  if (identity === 'owner' || role === 'admin') return '老板';
  if (role === 'finance') return '财务';
  if (role === 'staff') return '工作人员';
  if (role === 'sales') return '业务员';
  if (identity === 'client' || role === 'client') return '客户';
  if (identity === 'user') return '用户';
  return '基础账号';
}
function shown(value) { return value === '' || value === null || value === undefined ? '（空）' : String(value); }
function compareText(label, local, remote) {
  return label + ' — 本地：' + shown(local) + '；远端：' + shown(remote);
}
function remoteTextOf(profile, agent, local) {
  const lines = [];
  const service = profile && profile.serviceProfile;
  const localPersonal = local && local.personal || emptyPersonal();
  const localService = local && local.service || emptyService();
  const localAgent = local && local.agent || { tenantDisplayName: '', agentContactText: '' };
  lines.push('个人资料');
  lines.push(compareText('个人称呼', localPersonal.displayName, profile && profile.personalProfile && profile.personalProfile.displayName));
  lines.push(compareText('登录手机号', localPersonal.contactPhone, profile && profile.personalProfile && profile.personalProfile.contactPhone));
  if (service) {
    lines.push('门店服务资料');
    lines.push(compareText('门店名称', localService.shopName, service.shopName));
    lines.push(compareText('门店地址', localService.shopAddress, service.shopAddress));
    lines.push(compareText('服务联系手机', localService.contactPhone, service.contactPhone));
  }
  if (agent) {
    lines.push(compareText('代理名称',
      session.usableAgentName(localAgent.tenantDisplayName),
      session.usableAgentName(agent.tenantDisplayName, agent.publicAgentCode)));
    lines.push(compareText('代理联系方式（公开）', localAgent.agentContactText, agent.agentContactText));
  }
  return lines.join('\n');
}
Page({
  data: { nightClass: '', form: emptyPersonal(), serviceForm: emptyService(), hasService: false, loaded: false, loading: true,
    busy: false, logoutBusy: false, changingPhone: false, errorMessage: '', phoneError: '', savedMessage: '', maskedCredentialPhone: '', tenantText: '',
    hasAgent: false, agentLoaded: false, agentForm: { tenantDisplayName: '', agentContactText: '' }, publicAgentCode: '', agentError: '',
    personalLoaded: false, serviceLoaded: false, agentLoading: false,
    profileSections: { personal: true, business: true, security: false },
    sectionErrors: { personal: '', service: '', agent: '' }, profileReady: false, profileRequired: false, profileDeferred: false,
    identityText: '', ownerDraft: '', needsActivation: false, conflicts: {}, pending: {}, remoteText: '', checking: false },
  onLoad(options) {
    this._required = !!(options && options.required);
    this._unwatch = session.watchPage(this, () => {
      this._personalVersion = null; this._serviceVersion = null; this._pending = {};
      this.setData({ form: emptyPersonal(), serviceForm: emptyService(), hasService: false, loaded: false, changingPhone: false, phoneError: '', savedMessage: '', maskedCredentialPhone: '', tenantText: '',
        hasAgent: false, agentLoaded: false, agentLoading: false, agentForm: { tenantDisplayName: '', agentContactText: '' }, publicAgentCode: '', ownerDraft: '', conflicts: {}, pending: {}, remoteText: '',
        personalLoaded: false, serviceLoaded: false, sectionErrors: { personal: '', service: '', agent: '' } });
      this.loadProfile();
    });
    this._pending = {}; return this.loadProfile();
  },
  onShow() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' }); },
  onToggleProfileSection(e) {
    const section = String(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.section || '');
    if (['personal', 'business', 'security'].indexOf(section) === -1) return;
    const opening = !this.data.profileSections[section];
    this.setData({ ['profileSections.' + section]: opening });
  },
  onSessionReady() { return this.loadProfile(); },
  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },
  async loadProfile() {
    if (this._loading || this.data.busy) return;
    this._loading = true;
    this._remote = null;
    const initialTicket = session.capture();
    try { await session.ensureContext(); }
    catch (e) { this._loading = false; if (session.alive(this, initialTicket)) this.setData({ loaded: false, loading: false, errorMessage: e.message || '恢复登录失败，请重试' }); return; }
    if (this._unloaded || session.capture().generation !== initialTicket.generation) { this._loading = false; return; }
    const auth = authentication();
    if (!auth) { this._loading = false; this.setData({ loaded: false, loading: false, errorMessage: '请先登录' }); return; }
    const ticket = session.capture();
    this.setData({ loading: true, loaded: false, personalLoaded: false, serviceLoaded: false, errorMessage: '', phoneError: '',
      sectionErrors: { personal: '', service: '', agent: '' } });
    try {
      const data = await call('authAccount', Object.assign({ action: 'getProfile', schemaVersion: 2 }, auth));
      if (!session.alive(this, ticket)) return;
      this.validateProfile(data);
      this._personalVersion = data.personalProfileVersion;
      this._serviceVersion = data.serviceProfileVersion;
      this._initialPersonal = Object.assign({}, data.personalProfile);
      this._initialService = data.serviceProfile && Object.assign({}, data.serviceProfile);
      this.setData({ form: Object.assign({}, data.personalProfile), serviceForm: data.serviceProfile || emptyService(),
        hasService: !!data.serviceProfile && session.authState().identity === 'user' && session.authState().role === 'user', loaded: true, loading: false, maskedCredentialPhone: data.maskedCredentialPhone || '未绑定手机号凭证',
        tenantText: session.usableAgentName(data.tenantDisplayName) || session.agentName() || '尚未绑定代理', pending: {}, conflicts: {}, remoteText: '',
        personalLoaded: true, serviceLoaded: true,
        profileReady: typeof data.profileReady === 'boolean' ? data.profileReady : true,
        profileRequired: this._required || data.profileReady === false,
        profileDeferred: data.profileDeferred === true,
        profileSections: {
          personal: true,
          business: true,
          security: false,
        },
        identityText: roleHeader(session.authState().nextIdentity, session.authState().role),
        needsActivation: session.authState().routeState === 'needsActivation' });
      this._pending = {};
      await this.loadAgent(ticket);
    } catch (e) {
      if (session.alive(this, ticket)) this.setData({
        loading: false, loaded: false, personalLoaded: false, serviceLoaded: false,
        errorMessage: e.message || '资料读取失败，请重试',
        sectionErrors: { personal: '个人资料暂时无法加载，请重新读取。', service: '门店服务资料暂时无法加载，请重新读取。', agent: '' },
      });
    }
    finally { this._loading = false; }
  },
  validateProfile(data) {
    const version = v => Number.isSafeInteger(v) && v >= 1;
    const strings = (v, keys) => v && keys.every(k => typeof v[k] === 'string');
    if (!data || !strings(data.personalProfile, ['displayName', 'contactPhone']) || !version(data.personalProfileVersion)
      || data.serviceProfile !== null && (!strings(data.serviceProfile, ['shopName', 'shopAddress', 'contactPhone']) || !version(data.serviceProfileVersion))) throw new Error('资料响应不完整，不能保存空表单');
  },
  async loadAgent(ticket) {
    const a = session.authState(), owner = a.identity === 'owner' && a.role === 'admin' && a.routeState === 'ready';
    this.setData({ hasAgent: owner, agentLoaded: false, agentLoading: false, agentError: '', ownerDraft: '', 'sectionErrors.agent': '' });
    if (!owner) {
      if (a.routeState === 'needsActivation') {
        try { const v = await session.readIdentityDrafts(); if (session.alive(this, ticket)) this.setData({ ownerDraft: v.identities.owner.agentDraft.tenantDisplayName || '未填写' }); }
        catch (e) {
          if (session.alive(this, ticket)) this.setData({ agentError: '代理草稿读取失败，请重新进入', 'sectionErrors.agent': '代理资料暂时无法加载，请重试读取。' });
        }
      }
      return;
    }
    this.setData({ agentLoading: true });
    try {
      const v = await call('tenantSettings', { action: 'get', schemaVersion: 2, contextToken: a.contextToken });
      if (!session.alive(this, ticket)) return;
      if (!v || v.canEditAgentProfile !== true || !Number.isSafeInteger(v.agentProfileVersion) || v.agentProfileVersion < 1 || typeof v.tenantDisplayName !== 'string'
        || !(v.agentContactText === undefined || typeof v.agentContactText === 'string')
        || !(v.publicAgentCode === null || typeof v.publicAgentCode === 'string' && /^[A-Z0-9]{6}$/.test(v.publicAgentCode))) throw new Error('代理资料协议暂不可用，不能保存');
      const safeAgentName = session.usableAgentName(v.tenantDisplayName, v.publicAgentCode);
      const agentForm = { tenantDisplayName: safeAgentName, agentContactText: String(v.agentContactText || '') };
      this._agentVersion = v.agentProfileVersion; this._initialAgent = Object.assign({}, agentForm);
      this.setData({ agentLoaded: true, agentForm: agentForm, publicAgentCode: v.publicAgentCode || '未配置',
        agentError: safeAgentName ? '' : '当前代理名称未设置，请填写真实名称。', 'sectionErrors.agent': '' });
    } catch (e) {
      if (session.alive(this, ticket)) this.setData({ agentLoaded: false, agentError: '代理资料暂时无法加载，请重试读取。',
        'sectionErrors.agent': '代理资料暂时无法加载，保存已禁用。' });
    } finally {
      if (session.alive(this, ticket)) this.setData({ agentLoading: false });
    }
  },
  onInput(e) {
    if (this.data.busy) return;
    const field = e.currentTarget.dataset.field, section = e.currentTarget.dataset.area;
    const area = section === 'agent' ? 'agentForm' : section === 'service' ? 'serviceForm' : 'form';
    if (!this.data.loaded || area === 'agentForm' && !this.data.agentLoaded
      || area === 'serviceForm' && !this.data.serviceLoaded || area === 'form' && !this.data.personalLoaded) return;
    const allowed = area === 'agentForm' ? ['tenantDisplayName', 'agentContactText'] : area === 'form' ? ['displayName'] : ['shopName', 'shopAddress', 'contactPhone'];
    if (allowed.includes(field)) this.setData({ [area + '.' + field]: e.detail.value });
  },
  beforeLeave() {
    const dirty = JSON.stringify(this.data.form) !== JSON.stringify(this._initialPersonal || emptyPersonal())
      || this.data.hasService && JSON.stringify(this.data.serviceForm) !== JSON.stringify(this._initialService || emptyService())
      || this.data.agentLoaded && JSON.stringify(this.data.agentForm) !== JSON.stringify(this._initialAgent);
    return session.confirmLeave(this, dirty, this.data.busy || this.data.logoutBusy);
  },
  async save(section, retry) {
    if (this.data.busy || !this.data.loaded || this.data.conflicts[section]) return;
    const personal = section === 'personal', agent = section === 'agent';
    if (agent ? !this.data.agentLoaded : personal ? !this.data.personalLoaded : !this.data.serviceLoaded || !this.data.hasService) return;
    const input = agent ? this.data.agentForm : personal ? this.data.form : this.data.serviceForm, payload = {};
    const keys = personal ? ['displayName'] : Object.keys(input);
    for (const k of keys) payload[k] = String(input[k] || '').trim();
    const title = agent ? payload.tenantDisplayName : personal ? payload.displayName : payload.shopName;
    if (!title || Array.from(title).length > (personal || agent ? 50 : 30)) { this.setData({ errorMessage: personal || agent ? '名称需1—50字' : '门店名称需1—30字' }); return; }
    if (agent && Array.from(payload.agentContactText || '').length > 100) { this.setData({ errorMessage: '代理联系方式不超过100字' }); return; }
    if (payload.contactPhone && !/^\d{11}$/.test(payload.contactPhone)) { this.setData({ errorMessage: '手机号应为 11 位数字' }); return; }
    if (!personal && !agent && Array.from(payload.shopAddress).length > 60) { this.setData({ errorMessage: '门店地址不超过60字' }); return; }
    const signature = JSON.stringify(payload);
    const previous = this._pending[section];
    if (previous && previous.signature !== signature && !retry) { this.setData({ errorMessage: '上次保存结果尚未核对，请先重试原保存' }); return; }
    const pending = previous || { signature, payload, version: agent ? this._agentVersion : personal ? this._personalVersion : this._serviceVersion, key: session.requestId() };
    this._pending[section] = pending;
    const auth = authentication(); if (!auth) { this.setData({ errorMessage: '请先登录' }); return; }
    const ticket = session.capture(); this.setData({ busy: true, errorMessage: '', savedMessage: '' });
    try {
      const data = agent ? await call('tenantSettings', { action: 'updateAgentProfile', schemaVersion: 2,
        contextToken: session.authState().contextToken, tenantDisplayName: pending.payload.tenantDisplayName,
        agentContactText: pending.payload.agentContactText, expectedVersion: pending.version, clientRequestId: pending.key }) : personal
        ? await call('authAccount', Object.assign({ action: 'updatePersonalProfile', schemaVersion: 2,
          expectedVersion: pending.version, clientRequestId: pending.key }, auth, pending.payload))
        : await call('authAccount', Object.assign({ action: 'updateServiceProfile', schemaVersion: 2,
          expectedVersion: pending.version, clientRequestId: pending.key }, auth, pending.payload));
      if (!session.alive(this, ticket)) return;
      const next = agent ? data.agentProfileVersion : personal ? data.personalProfileVersion : data.serviceProfileVersion;
      if (!Number.isSafeInteger(next) || next !== pending.version + (agent && data.unchanged === true ? 0 : 1)) throw new Error('保存版本未确认，请核对后重试');
      if (agent) { this._agentVersion = next; this._initialAgent = Object.assign({}, pending.payload); }
      else if (personal) { this._personalVersion = next; this._initialPersonal = Object.assign({}, this.data.form, pending.payload); }
      else { this._serviceVersion = next; this._initialService = Object.assign({}, pending.payload); }
      delete this._pending[section];
      this.setData({ savedMessage: signature === pending.signature ? '已保存；登录手机号不变。' : '原保存已确认；新输入尚未保存。' });
      if (agent) {
        this.setData({ tenantText: '名称更新后正在重新核实' });
        try { await session.refreshAgentDisplay(); if (session.alive(this, ticket)) this.setData({ tenantText: session.agentName() }); }
        catch (e) { if (session.alive(this, ticket)) this.setData({ savedMessage: '名称保存已确认，显示刷新未完成，请重新核对', errorMessage: e.message }); }
      }
      this.setData({ ['sectionErrors.' + section]: '', ['conflicts.' + section]: false });
    } catch (e) {
      if (session.alive(this, ticket)) {
        if (e.code && !['NETWORK_ERROR', 'RETRYABLE'].includes(e.code)) delete this._pending[section];
        if (e.code === 'VERSION_CONFLICT') this.setData({
          conflicts: Object.assign({}, this.data.conflicts, { [section]: true }),
          ['sectionErrors.' + section]: '版本冲突，保存已禁用；请核对远端差异后重新读取，本次输入仍保留。',
        });
        this.setData({ errorMessage: e.code === 'VERSION_CONFLICT' ? '资料已有更新，请核对后重新载入；本次输入已保留' : e.message || '保存失败，请重试' });
      }
    } finally { if (session.alive(this, ticket)) this.setData({ busy: false, pending: Object.keys(this._pending).reduce((out, k) => { out[k] = true; return out; }, {}) }); }
  },
  onSave() { return this.save('personal'); },
  onSaveService() { return this.save('service'); },
  onRetryPersonal() { return this.save('personal', true); },
  onRetryService() { return this.save('service', true); },
  onSaveAgent() { return this.save('agent'); },
  onRetryAgent() { return this.save('agent', true); },
  async onRetryAgentRead() {
    if (!this.data.hasAgent || this.data.agentLoading || this.data.busy) return;
    return this.loadAgent(session.capture());
  },
  async onCheckRemote() {
    if (this.data.busy || this.data.checking) return;
    const ticket = session.capture(), auth = authentication(); if (!auth) return;
    this._remote = null; this.setData({ checking: true, errorMessage: '', remoteText: '' });
    try {
      const v = await call('authAccount', Object.assign({ action: 'getProfile', schemaVersion: 2 }, auth)); this.validateProfile(v);
      if (!session.alive(this, ticket)) return;
      let agent = null;
      if (this.data.hasAgent) {
        try {
          agent = await call('tenantSettings', { action: 'get', schemaVersion: 2, contextToken: session.authState().contextToken });
          if (!session.alive(this, ticket)) return;
          if (!Number.isSafeInteger(agent.agentProfileVersion) || agent.agentProfileVersion < 1 || typeof agent.tenantDisplayName !== 'string' ||
            !(agent.agentContactText === undefined || typeof agent.agentContactText === 'string') || agent.canEditAgentProfile !== true
            || !(agent.publicAgentCode === null || typeof agent.publicAgentCode === 'string' && /^[A-Z0-9]{6}$/.test(agent.publicAgentCode))) {
            throw new Error('代理核对失败，读取协议暂不可用');
          }
        } catch (agentError) {
          if (!session.alive(this, ticket)) return;
          agent = null;
          this.setData({ agentError: '代理资料暂时无法加载，请重试读取。', 'sectionErrors.agent': '代理远端版本尚未读取，代理保存保持禁用。' });
        }
      }
      if (this.data.hasAgent && !agent) {
        this._remote = null;
        this.setData({ remoteText: '', errorMessage: '代理远端资料暂时无法读取，请重新读取；本地输入仍保留，保存保持禁用。' });
        return;
      }
      this._remote = { v, agent };
      this.setData({ remoteText: remoteTextOf(v, agent, {
        personal: this.data.form,
        service: this.data.serviceForm,
        agent: this.data.agentForm,
      }) });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ errorMessage: e.message || '核对失败，本地输入保留' }); }
    finally { if (session.alive(this, ticket)) this.setData({ checking: false }); }
  },
  async onAdoptVersions() {
    if (!this._remote || this.data.busy || this.data.checking) return;
    const ticket = session.capture();
    const answer = await wx.showModal({ title: '已核对差异？', content: '保留本地输入，采用刚读取的远端版本；仍需再次明确保存。不会自动覆盖或重提。', confirmText: '保留输入' });
    if (!answer.confirm || !session.alive(this, ticket)) return;
    const { v, agent } = this._remote;
    this._personalVersion = v.personalProfileVersion; this._serviceVersion = v.serviceProfileVersion;
    this._initialPersonal = v.personalProfile; this._initialService = v.serviceProfile;
    if (agent) {
      const nextAgent = { tenantDisplayName: agent.tenantDisplayName, agentContactText: String(agent.agentContactText || '') };
      this._agentVersion = agent.agentProfileVersion;
      this._initialAgent = Object.assign({}, nextAgent);
      this.setData({ agentForm: nextAgent });
    }
    const conflicts = { personal: false, service: false, agent: !!this.data.conflicts.agent && !agent };
    const sectionErrors = Object.assign({}, this.data.sectionErrors, {
      personal: '', service: '', agent: agent ? '' : this.data.sectionErrors.agent,
    });
    this._pending = {}; this._remote = null;
    this.setData({ conflicts, pending: {}, remoteText: '', savedMessage: '', errorMessage: '版本已核对；本地输入尚未保存', sectionErrors });
  },
  async onReload() { if (await this.beforeLeave()) return this.loadProfile(); },
  async onChangePhone(e) {
    if (this.data.busy || this.data.changingPhone || this.data.logoutBusy) return;
    const detail = e && e.detail || {};
    const token = String(detail.code || '');
    if (Number(detail.errno) === 1400001) {
      this.setData({ phoneError: '手机号快捷验证额度已用尽，请稍后再试。' });
      return;
    }
    if (!token) {
      this.setData({ phoneError: '未获得手机号授权，登录手机号未修改。' });
      return;
    }
    const auth = session.authState();
    if (!auth.sessionToken) {
      this.setData({ phoneError: '登录状态已失效，请重新登录后再更换手机号。' });
      return;
    }
    const ticket = session.capture();
    this.setData({ changingPhone: true, phoneError: '', errorMessage: '' });
    try {
      const data = await call('authAccount', { action: 'changeLoginPhone', schemaVersion: 2,
        sessionToken: auth.sessionToken, phoneToken: token, clientRequestId: session.requestId() });
      if (!session.alive(this, ticket)) return;
      if (!data || typeof data.changed !== 'boolean' || typeof data.requiresReauthentication !== 'boolean' ||
          typeof data.maskedCredentialPhone !== 'string' || !Number.isSafeInteger(data.securityVersion)) {
        throw Object.assign(new Error('手机号更换结果不完整，请重新登录后核对'), { code: 'CONTRACT_MISSING' });
      }
      this.setData({ maskedCredentialPhone: data.maskedCredentialPhone });
      if (!data.changed) {
        wx.showToast({ title: '该手机号已是当前登录手机号', icon: 'none' });
        return;
      }
      await wx.showModal({ title: '手机号已更换', content: '请使用新手机号重新登录。旧手机号、旧会话和本机自动登录凭证均已失效。', showCancel: false, confirmText: '重新登录' });
      session.forgetRevokedAuthentication();
      wx.reLaunch({ url: '/pages/account/login/login?reason=phone-changed' });
    } catch (error) {
      if (!session.alive(this, ticket)) return;
      const code = error && error.code;
      this.setData({ phoneError: code === 'PHONE_ALREADY_BOUND' ? '该手机号已属于其他账号，不能合并或覆盖。'
        : code === 'AUTH_FAILED' ? '微信手机号验证未通过，登录手机号未修改。'
          : ['NETWORK_ERROR', 'RETRYABLE'].includes(code) ? '更换结果尚未确认，请重新登录后核对，不会自动重发。'
            : error && error.message || '手机号更换失败，请重试。' });
    } finally {
      if (session.alive(this, ticket)) this.setData({ changingPhone: false });
    }
  },
  onContinueActivation() { wx.navigateTo({ url: '/pages/account/activation/activation' }); },
  async onOpenIdentity() { if (await this.beforeLeave()) wx.navigateTo({ url: '/pages/account/identity/identity' }); },
  async onLogout() {
    if (this.data.logoutBusy) return;
    const answer = await wx.showModal({ title: '退出登录？', content: '本设备将停止自动登录，未保存内容会清除。', confirmText: '退出', cancelText: '取消' });
    if (!answer.confirm || this._unloaded) return;
    this.setData({ logoutBusy: true, errorMessage: '' });
    try {
      const result = await session.logoutAccount();
      if (!this._unloaded) wx.reLaunch({ url: '/pages/account/login/login?reason=' + (result.pending ? 'logout-pending' : 'logout') });
    } catch (e) { if (!this._unloaded) this.setData({ errorMessage: e.message || '退出保存或清理失败，尚未可靠完成，请重试' }); }
    finally { if (!this._unloaded) this.setData({ logoutBusy: false }); }
  },
});
