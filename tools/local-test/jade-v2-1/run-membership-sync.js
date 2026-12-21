'use strict';
const path = require('path'), Module = require('module'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../../..');
const mockPath = path.join(ROOT, 'tools/local-test/mock-cloud.js');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return name === 'wx-server-sdk' ? mockPath : resolve.call(this, name, ...args); };
const cloud = require(mockPath), mock = cloud.__mock, db = cloud.database();
const rules = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/context-v2'));
const session = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/session'));
const legacyBridge = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/legacy-bridge'));
const nativeTx = db.runTransaction.bind(db);
let queue = Promise.resolve(), failCollection = null, beforeTx = null;
// Test-local restriction, never modifies shared mock-cloud: real transactions
// accept document ops only. Serialize to model commit ordering, not real SDK MVCC.
db.runTransaction = (callback) => {
  const task = queue.then(async () => {
    if (beforeTx) { const f = beforeTx; beforeTx = null; await f(); }
    return nativeTx(async (tx) => callback({ collection(name) { return { doc(id) {
      const doc = tx.collection(name).doc(id);
      return Object.fromEntries(['get', 'set', 'update'].map((method) => [method, async (...args) => {
        if (method !== 'get' && name === failCollection) { failCollection = null; throw new Error('INJECTED_TRANSACTION_FAILURE'); }
        return doc[method](...args);
      }]));
    } }; } }));
  });
  queue = task.catch(() => {}); return task;
};
function check(condition, label) { if (!condition) throw new Error(label || 'ASSERTION_FAILED'); }
function snapshot(names = ['users', 'accounts', 'tenant_memberships', 'owner_entitlements', 'account_sessions', 'account_device_grants', 'tenant_settings', 'tenant_subscriptions', 'request_keys']) { return JSON.stringify(names.map((n) => mock.snapshot(n))); }
let now = Date.parse('2026-10-13T12:00:00+08:00');
Date.now = () => now;
let wx = { OPENID: '', APPID: 'v21test:app', ENV: 'offline-only' };
cloud.getWXContext = () => ({ ...wx });
function setWX(next) { wx = { ...next }; }
function setTime(value) { now = value; }
function account(id, extra = {}) { return { _id: id, accountId: id, status: 'active', authVersion: 1, securityVersion: 1, bindingVersion: 1, ...extra }; }
function context(seed, id, identity, member, entitlement) {
  const a = seed.accounts.find((a) => a._id === id);
  const tenantId = member ? member.tenantId : entitlement ? entitlement.tenantId : null;
  const built = rules.buildContextRecord({ accountId: id, identity, authVersion: a.authVersion, securityVersion: a.securityVersion, now,
    memberId: member && member.memberId, role: member ? member.role : identity === 'owner' ? 'admin' : null, tenantId });
  seed.account_sessions = seed.account_sessions || [];
  seed.account_sessions.push({ _id: 'context-' + crypto.randomBytes(8).toString('hex'), ...built.record });
  return built.token;
}
function seedEmployees(large = false) {
  const s = { accounts: [], users: [], tenant_memberships: [], owner_entitlements: [], tenant_settings: [{ _id: 'v21test:tenant:isolated', tenantDisplayName: '隔离测试代理', employeeScopeVersion: 1 }] };
  const counts = large ? { staff: 500, sales: 500, finance: 1 } : { staff: 24, sales: 20, finance: 10 };
  for (const [role, n] of Object.entries(counts)) for (let i = 0; i < n; i++) {
    const alias = role + '-' + String(i).padStart(4, '0'), a = 'v21test:a:' + alias, m = 'v21test:m:' + alias;
    s.accounts.push(account(a, { personalProfile: { displayName: '姓名-' + alias, contactPhone: '' } }));
    s.users.push({
      _id: legacyBridge.bridgeId(a), legacyBridge: true, bridgeVersion: 1, accountId: a, activeIdentity: 'user',
      tenant_id: s.tenant_settings[0]._id, role, active: large || i !== 0, is_active: large || i !== 0,
      deleted: false, nick_name: '旧名-' + alias, phone: '', shop_address: '', profile_status: 'active',
      profile_version: 1, version: 1, created_at: 1, updated_at: 1, source: 'v21test',
    });
    s.tenant_memberships.push({ _id: m, memberId: m, accountId: a, tenantId: s.tenant_settings[0]._id, role, isActive: large || i !== 0, version: 1 });
  }
  if (!large) {
    for (let i = 0; i < 3; i++) s.users.push({ _id: 'v21test:legacy:' + i, tenant_id: s.tenant_settings[0]._id, role: 'staff', nick_name: '同名', is_active: true });
    for (let i = 0; i < 4; i++) { s.accounts.push(account('v21test:user:' + i)); s.tenant_memberships.push({ _id: 'v21test:user-m:' + i, accountId: 'v21test:user:' + i, tenantId: s.tenant_settings[0]._id, role: 'user', version: 1 }); }
    for (let i = 0; i < 2; i++) { s.accounts.push(account('v21test:owner:' + i)); s.owner_entitlements.push({ _id: 'v21test:ent:' + i, accountId: 'v21test:owner:' + i, tenantId: s.tenant_settings[0]._id, state: 'active', version: 1 }); }
    s.tenant_memberships.push({ _id: 'v21test:foreign', accountId: 'v21test:foreign', tenantId: 'v21test:foreign-tenant', role: 'staff' });
  }
  s.accounts.push(account('v21test:operator'));
  s.owner_entitlements.push({ _id: 'v21test:operator-ent', accountId: 'v21test:operator', tenantId: s.tenant_settings[0]._id, state: 'active', version: 1 });
  s.tenant_subscriptions = [{
    _id: s.tenant_settings[0]._id,
    tenantId: s.tenant_settings[0]._id,
    planCode: 'supreme',
    planName: '高级会员',
    memberLimit: 1000,
    activeMemberCount: s.tenant_memberships.filter((m) => m.tenantId === s.tenant_settings[0]._id && m.isActive !== false).length,
    usageVersion: 1,
    status: 'active',
    periodStartAt: now,
    periodEndAt: now + 30 * 86400000,
    version: 1,
    createdAt: now,
    updatedAt: now,
  }];
  const token = context(s, 'v21test:operator', 'owner', null, s.owner_entitlements[s.owner_entitlements.length - 1]);
  return { seed: s, token };
}
function key(label) { return 'v21test-request-' + label; }

// R03 fixtures/probes are file-local. No shared mock/harness or A-15 changes.
const MIGRATION_COLLECTIONS = ['users', 'requests', 'oil_records', 'ledger_entries', 'shifts', 'service_items', 'stores'];
const MIGRATION_SNAPSHOT_COLLECTIONS = MIGRATION_COLLECTIONS.concat(['accounts', 'tenant_memberships', 'owner_entitlements', 'account_sessions', 'account_device_grants', 'tenant_settings', 'request_keys']);
function migrationSeed(options = {}) {
  const adminOpenid = crypto.randomBytes(32).toString('hex');
  const seed = Object.fromEntries(MIGRATION_SNAPSHOT_COLLECTIONS.map((name) => [name, []]));
  seed.users.push({ _id: 'v21test:migration-operator', _openid: adminOpenid, tenant_id: 'leicheng', role: 'admin', is_active: true });
  const target = { _id: 'v21test:migration-target', role: 'staff', is_active: true, version: 7, role_change_logs: [], note: 'preserve' };
  if (Object.prototype.hasOwnProperty.call(options, 'accountId')) target.accountId = options.accountId;
  if (Object.prototype.hasOwnProperty.call(options, 'tenantId')) target.tenant_id = options.tenantId;
  seed.users.push(target);
  seed.accounts.push(account('v21test:linked-account', { authVersion: 7, bindingVersion: 3 }));
  seed.tenant_memberships.push({ _id: 'v21test:linked-member', memberId: 'v21test:linked-member', accountId: 'v21test:linked-account', tenantId: 'v21test:other-isolated-tenant', role: 'staff', isActive: true, version: 7 });
  seed.owner_entitlements.push({ _id: 'v21test:independent-owner', accountId: 'v21test:linked-account', tenantId: 'v21test:owner-tenant', state: 'active', version: 2 });
  seed.account_sessions.push({ _id: 'v21test:associated-session', kind: 'session', accountId: 'v21test:linked-account', authVersion: 7, expiresAt: now + 7200000, revokedAt: null });
  seed.account_device_grants.push({ _id: 'v21test:associated-grant', accountId: 'v21test:linked-account', status: 'active', securityVersion: 1, firstUsedAt: now, revokedAt: null });
  seed.tenant_settings.push({ _id: 'v21test:other-isolated-tenant', employeeScopeVersion: 7 });
  for (const name of MIGRATION_COLLECTIONS.filter((n) => n !== 'users')) seed[name].push({ _id: 'v21test:' + name, amount: 19, marker: 'preserve' });
  return { seed, adminOpenid };
}
async function migrationProbe(migrate, fixture, options = {}) {
  mock.reset(fixture.seed);
  setWX({ OPENID: options.console ? '' : options.openid === undefined ? fixture.adminOpenid : options.openid, APPID: 'v21test:app', ENV: 'offline-only' });
  const before = snapshot(MIGRATION_SNAPSHOT_COLLECTIONS);
  let attempts = 0, committed = 0, externalWrites = 0, transactions = 0, injected = false;
  let external = false, afterExternal = before;
  const getCollection = db.collection.bind(db), transaction = db.runTransaction;
  const inject = async () => {
    if (!options.beforeCommit || injected) return;
    injected = true; external = true;
    try { await options.beforeCommit(db); } finally { external = false; }
    afterExternal = snapshot(MIGRATION_SNAPSHOT_COLLECTIONS);
  };
  const wrapDoc = (doc, journal) => Object.fromEntries(['get', 'update', 'set'].map((method) => [method, async (...args) => {
    if (method === 'get') return doc.get(...args);
    if (!journal && !external) await inject(); // also exercises old bare-update implementation fairly
    if (external) { const result = await doc[method](...args); externalWrites++; return result; }
    attempts++;
    if (options.failAtWrite === attempts) throw new Error('INJECTED_MIGRATION_COMMIT_FAILURE');
    const result = await doc[method](...args);
    if (journal) journal.count++; else committed++;
    return result;
  }]));
  db.collection = (name) => {
    const collection = getCollection(name);
    return new Proxy(collection, { get(target, property) {
      if (property === 'doc') return (id) => wrapDoc(target.doc(id), null);
      const value = target[property]; return typeof value === 'function' ? value.bind(target) : value;
    } });
  };
  db.runTransaction = async (callback) => {
    transactions++;
    if (options.capacityFailure) throw new Error('INJECTED_SDK_CAPACITY_REJECTION');
    await inject(); // competing commit is outside the migration transaction snapshot
    const journal = { count: 0 };
    const result = await transaction(async (tx) => callback({ collection(name) { return { doc(id) { return wrapDoc(tx.collection(name).doc(id), journal); } }; } }));
    committed += journal.count;
    return result;
  };
  let result;
  const logger = console.log, errorLogger = console.error;
  console.log = () => {}; console.error = () => {};
  try {
    if (options.missingCollection) mock.breakCollection(options.missingCollection);
    result = await migrate.main({ dryRun: !!options.dryRun });
  } finally {
    db.collection = getCollection; db.runTransaction = transaction;
    console.log = logger; console.error = errorLogger;
    beforeTx = null; failCollection = null;
  }
  const after = snapshot(MIGRATION_SNAPSHOT_COLLECTIONS);
  const facts = { id: options.id, entry: options.console ? 'console' : 'legacy-admin', dryRun: !!options.dryRun,
    code: result && result.ok ? 'OK' : result && result.code, attempts, committed, externalWrites, transactions, injected,
    unchanged: before === after, competingCommitPreserved: afterExternal === after,
    beforeSha256: rules.hashToken(before), afterSha256: rules.hashToken(after) };
  console.log('R03_OBSERVATION ' + JSON.stringify(facts));
  return { result, facts, before, after, afterExternal };
}

async function main() {
  const ul = require(path.join(ROOT, 'cloudfunctions/userList'));
  ul._test.setReferralSecret(crypto.randomBytes(32).toString('hex'));
  let pass = 0, fail = 0;
  async function test(id, fn) { try { await fn(); pass++; console.log(id + ' PASS'); } catch (e) { fail++; console.log(id + ' FAIL ' + e.message); } }
  const call = (token, action, fields = {}) => ul.main({ schemaVersion: 2, contextToken: token, action, ...fields });
  await test('N01-N03-57', async () => {
    const { seed, token } = seedEmployees(); mock.reset(seed); const before = snapshot();
    let cursor = null; const sizes = [], rows = [];
    do { const r = await call(token, 'employeesV2', { limit: 20, cursor }); check(r.code === 0, 'PAGE_FAILED'); sizes.push(r.data.items.length); rows.push(...r.data.items); check(r.data.total === 57 && r.data.complete, 'TOTAL'); cursor = r.data.nextCursor; } while (cursor);
    check(sizes.join() === '20,20,17' && rows.filter((r) => r.syncState === 'legacy-unmapped').length === 3 && rows.filter((r) => !r.isActive).length === 3, '57_COMPOSITION');
    check(new Set(rows.map((r) => JSON.stringify(r.employeeRef))).size === 57 && before === snapshot(), 'READ_MIGRATED_OR_DUPLICATED');
    check(rows[0].displayName.startsWith('姓名-'), 'PERSONAL_NAME_PRIORITY');
    const d = await call(token, 'employeeDetailV2', { employeeRef: rows[56].employeeRef }); check(d.code === 0 && d.data.memberId === null && !d.data.capabilities.canSetActive, 'LEGACY_DETAIL');
    check((await call(token, 'employeeDetailV2', { employeeRef: { kind: 'member', id: 'v21test:foreign' } })).code === 'NOT_FOUND', 'DETAIL_SCOPE');
  });
  await test('N02-1001', async () => {
    const { seed, token } = seedEmployees(true); mock.reset(seed); let cursor = null, count = 0, pages = 0, last = 0;
    do { const r = await call(token, 'employeesV2', { limit: 50, cursor }); check(r.code === 0 && r.data.total === 1001, 'LARGE_PAGE'); count += r.data.items.length; last = r.data.items.length; pages++; cursor = r.data.nextCursor; } while (cursor);
    check(count === 1001 && pages === 21 && last === 1, 'TRUNCATION');
  });
  await test('N03-SIGNED-SCOPE', async () => {
    const { seed, token } = seedEmployees(); mock.reset(seed); const a = await call(token, 'employeesV2');
    check((await call(token, 'employeesV2', { cursor: a.data.nextCursor + 'x' })).code === 'INVALID_PARAM', 'TAMPER');
    await db.collection('accounts').doc(seed.accounts[0]._id).update({ data: { personalProfile: { displayName: '已更新', contactPhone: '' } } });
    check((await call(token, 'employeesV2', { cursor: a.data.nextCursor })).code === 'SCOPE_CHANGED', 'STALE_SCOPE');
    for (const extra of [{ role: 'admin' }, { surprise: true }, { memberId: 'x' }]) check((await call(token, 'employeesV2', extra)).code === 'INVALID_PARAM', 'FIELDS');
  });
  await test('N04-N06-SYNC-CAS-IDEMPOTENCY', async () => {
    const { seed, token } = seedEmployees(); mock.reset(seed); const m = seed.tenant_memberships[1]; const owners = snapshot(['owner_entitlements']);
    const fields = { targetMemberId: m.memberId, newRole: 'sales', expectedVersion: 1, clientRequestId: key('role') };
    const a = await call(token, 'setEmployeeRoleV2', fields); check(a.code === 0 && a.data.version === 2, 'WRITE');
    check((await call(token, 'setEmployeeRoleV2', fields)).code === 0, 'REPLAY');
    check((await call(token, 'setEmployeeRoleV2', { ...fields, newRole: 'finance' })).code === 'IDEMPOTENCY_CONFLICT', 'PAYLOAD_CONFLICT');
    check((await call(token, 'setEmployeeRoleV2', { ...fields, clientRequestId: key('cas') })).code === 'VERSION_CONFLICT', 'CAS');
    check(mock.snapshot('users').find((u) => u.accountId === m.accountId).role === 'sales' && owners === snapshot(['owner_entitlements']), 'TWO_TABLES_OWNER');
    const before = snapshot(); failCollection = 'tenant_settings';
    const r = await call(token, 'setEmployeeActiveV2', { targetMemberId: m.memberId, isActive: false, expectedVersion: 2, clientRequestId: key('rollback') });
    check(r.code === 'RETRYABLE' && before === snapshot(), 'ROLLBACK');
    const ok = await call(token, 'setEmployeeActiveV2', { targetMemberId: m.memberId, isActive: false, expectedVersion: 2, clientRequestId: key('disable') }); check(ok.code === 0 && ok.data.version === 3, 'DISABLE');
  });
  await test('N04-N07-BRIDGE-AND-PERMISSIONS', async () => {
    const { seed, token } = seedEmployees(); const m = seed.tenant_memberships[1];
    for (const variant of ['missing', 'ambiguous']) {
      const copy = JSON.parse(JSON.stringify(seed));
      copy.users = copy.users.filter((u) => u.accountId !== m.accountId);
      if (variant === 'ambiguous') copy.users.push(...[1, 2].map((i) => ({ _id: 'v21test:dup:' + i, accountId: m.accountId, tenant_id: m.tenantId, role: m.role, is_active: true })));
      mock.reset(copy); const before = snapshot();
      check((await call(token, 'setEmployeeRoleV2', { targetMemberId: m.memberId, newRole: 'sales', expectedVersion: 1, clientRequestId: key(variant) })).code === 'MEMBERSHIP_SYNC_REQUIRED' && before === snapshot(), 'BRIDGE_ZERO_WRITE');
    }
    const fin = seed.tenant_memberships.find((m) => m.role === 'finance' && m.isActive); const finToken = context(seed, fin.accountId, 'user', fin);
    mock.reset(seed);
    check((await call(finToken, 'setEmployeeRoleV2', { targetMemberId: m.memberId, newRole: 'sales', expectedVersion: 1, clientRequestId: key('finance') })).code === 'FORBIDDEN', 'FINANCE_ROLE');
    check((await call(finToken, 'setEmployeeActiveV2', { targetMemberId: fin.memberId, isActive: false, expectedVersion: 1, clientRequestId: key('self') })).code === 'FORBIDDEN', 'FINANCE_SELF');
    check((await call(token, 'setEmployeeRoleV2', { targetMemberId: 'v21test:foreign', newRole: 'staff', expectedVersion: 1, clientRequestId: key('foreign') })).code === 'NOT_FOUND', 'CROSS_TENANT');
  });
  await test('N04-DOWNGRADE-CUSTOMER', async () => {
    const { seed, token } = seedEmployees(); mock.reset(seed);
    const m = seed.tenant_memberships[1];
    const beforeCount = seed.tenant_subscriptions[0].activeMemberCount;
    const r = await call(token, 'setEmployeeRoleV2', {
      targetMemberId: m.memberId, newRole: 'user', expectedVersion: 1, clientRequestId: key('downgrade'),
    });
    const member = mock.snapshot('tenant_memberships').find((row) => row._id === m.memberId);
    const user = mock.snapshot('users').find((row) => row.accountId === m.accountId);
    const subscription = mock.snapshot('tenant_subscriptions').find((row) => row._id === m.tenantId);
    check(r.code === 0 && r.data.memberId === m.memberId && r.data.role === 'user', 'WRITE');
    check(member.role === 'user' && user.role === 'user', 'TWO_TABLES');
    check(subscription.activeMemberCount === beforeCount - 1, 'MEMBER_COUNT');
    check((await call(token, 'employeeDetailV2', { employeeRef: { kind: 'member', id: m.memberId } })).code === 'NOT_FOUND', 'LEAVES_EMPLOYEE_LIST');
  });
  await test('N04-GRANT-CONTEXT-REVOKE-OWNER-INDEPENDENT', async () => {
    const auth = require(path.join(ROOT, 'cloudfunctions/authAccount'));
    const { seed, token } = seedEmployees();
    const m = seed.tenant_memberships.find((r) => r.role === 'staff' && r.isActive), a = seed.accounts.find((r) => r._id === m.accountId);
    seed.owner_entitlements.push({ _id: 'v21test:dual-owner', accountId: a._id, tenantId: 'v21test:owner-tenant', state: 'active', version: 1 });
    const trusted = { OPENID: crypto.randomBytes(32).toString('hex'), APPID: 'v21test:app', ENV: 'offline-only' }; setWX(trusted);
    const built = session.buildSessionRecord({ accountId: a._id, authVersion: 1, transportOpenId: trusted.OPENID, now: Date.now() });
    seed.account_sessions.push({ _id: 'v21test:dual-session', ...built.record }); mock.reset(seed);
    const authCall = (action, fields) => auth.main({ schemaVersion: 2, action, ...fields });
    const g = await authCall('enableDeviceResume', { sessionToken: built.token, clientRequestId: key('dual-grant') }); check(g.code === 0, 'DUAL_GRANT');
    const sw = await authCall('switchIdentity', { sessionToken: built.token, identity: 'user', clientRequestId: key('dual-user') }); check(sw.code === 0, 'DUAL_CONTEXT');
    const current = mock.snapshot('accounts').find((r) => r._id === a._id);
    const ownerSession = session.buildSessionRecord({ accountId: a._id, authVersion: current.authVersion, transportOpenId: trusted.OPENID, now: Date.now() });
    await db.collection('account_sessions').doc('v21test:owner-session').set({ data: ownerSession.record });
    await db.collection('accounts').doc(a._id).update({ data: { lastIdentity: 'owner' } });
    const og = await authCall('enableDeviceResume', { sessionToken: ownerSession.token, clientRequestId: key('independent-owner') }); check(og.code === 0, 'OWNER_GRANT');
    const ownerBefore = snapshot(['owner_entitlements']);
    const r = await call(token, 'setEmployeeRoleV2', { targetMemberId: m.memberId, newRole: 'sales', expectedVersion: 1, clientRequestId: key('member-change') });
    check(r.code === 0 && (await authCall('getContext', { contextToken: sw.data.contextToken })).code === 'CONTEXT_EXPIRED', 'CONTEXT_NOT_IMMEDIATE');
    check((await authCall('resumeDevice', { grantId: g.data.grantId, deviceToken: g.data.deviceToken, clientRequestId: key('old-member-grant') })).code === 'DEVICE_GRANT_REVOKED', 'MEMBER_GRANT_NOT_REVOKED');
    check((await authCall('resumeDevice', { grantId: og.data.grantId, deviceToken: og.data.deviceToken, clientRequestId: key('owner-still-valid') })).code === 0 && ownerBefore === snapshot(['owner_entitlements']), 'OWNER_DELETED_OR_REVOKED');
  });
  await test('N55-DRY-RUN-REPLAY-CONFLICT-CLEANUP', async () => {
    const data = require('../../jade-v2-1/test-data.cjs'); const a = data.plan(); const b = data.plan(data.base, a.objects);
    check(a.plan.cloudWrites === 0 && b.plan.plannedCreateCount === 0 && b.conflicts.length === 0, 'SEED_REPLAY');
    const altered = JSON.parse(JSON.stringify(a.objects)); altered[0].data.personalProfile.displayName = 'changed';
    check(data.plan(data.base, altered).conflicts.length === 1, 'SEED_CONFLICT');
    check(data.cleanup(data.base, a.objects, a.objects).every((r) => ['archive', 'soft-delete'].includes(r.action)), 'SOFT_ONLY');
    check(data.cleanup(data.base, a.objects, a.objects.map((r) => ({ ...r, data: { ...r.data, archived: true } }))).every((r) => r.action === 'already-archived'), 'CLEANUP_REPLAY');
    let denied = 0;
    for (const f of [() => data.plan({ ...data.base, tenantId: 'real' }), () => data.cleanup(data.base, [{ ...a.objects[0], id: 'real-record' }], a.objects)]) try { f(); } catch (_) { denied++; }
    check(denied === 2, 'ISOLATION_DENIAL');
  });
  const migrate = require(path.join(ROOT, 'cloudfunctions/tenantMigrate'));
  for (const entry of ['ADMIN', 'CONSOLE']) for (const mode of ['EXECUTE', 'DRYRUN']) {
    const id = 'R03-' + entry + '-' + mode + '-MAPPED-ZERO';
    await test(id, async () => {
      const p = await migrationProbe(migrate, migrationSeed({ accountId: 'v21test:linked-account' }), { id, console: entry === 'CONSOLE', dryRun: mode === 'DRYRUN' });
      check(p.facts.code === 'MEMBERSHIP_SYNC_REQUIRED' && p.facts.committed === 0 && p.facts.attempts === 0 && p.facts.unchanged, 'MAPPED_MUST_REJECT_WITH_ALL_COLLECTIONS_ZERO_WRITES');
    });
  }
  await test('R03-ACCOUNT-ID-BOUNDARIES-AND-INVALID-BRIDGE', async () => {
    for (const [kind, value] of [['missing'], ['null', null], ['empty', '']]) {
      const fixture = migrationSeed(kind === 'missing' ? {} : { accountId: value });
      const p = await migrationProbe(migrate, fixture, { id: 'R03-EMPTY-' + kind });
      check(p.facts.code === 'OK' && p.facts.committed === 7 && p.result.data.totalPatched === 7, 'EMPTY_ACCOUNT_ID_LEGACY_SUCCESS');
      const user = mock.snapshot('users').find((r) => r._id === 'v21test:migration-target');
      check(user.tenant_id === 'leicheng' && user.version === 7 && user.note === 'preserve' && Object.prototype.hasOwnProperty.call(user, 'accountId') === (kind !== 'missing') && (kind === 'missing' || user.accountId === value), 'LEGACY_OTHER_FIELDS_CHANGED');
    }
    for (const [kind, value] of [['stale', 'v21test:no-account'], ['zero', 0], ['false', false], ['array', []], ['object', {}], ['whitespace', ' '], ['number', 9]]) for (const dryRun of [false, true]) {
      const p = await migrationProbe(migrate, migrationSeed({ accountId: value }), { id: 'R03-INVALID-' + kind + '-' + dryRun, dryRun });
      check(p.facts.code === 'MEMBERSHIP_SYNC_REQUIRED' && p.facts.attempts === 0 && p.facts.committed === 0 && p.facts.unchanged, 'NONDEFAULT_ACCOUNT_ID_MUST_NOT_BE_REPAIRED');
    }
  });
  await test('R03-EXISTING-MAPPED-TENANT-UNCHANGED', async () => {
    for (const dryRun of [false, true]) {
      const fixture = migrationSeed({ accountId: 'v21test:linked-account', tenantId: 'v21test:other-isolated-tenant' });
      const targetBefore = JSON.stringify(fixture.seed.users[1]);
      const p = await migrationProbe(migrate, fixture, { id: 'R03-EXISTING-TENANT-' + dryRun, dryRun });
      check(p.facts.code === 'OK' && JSON.stringify(mock.snapshot('users').find((r) => r._id === fixture.seed.users[1]._id)) === targetBefore && p.result.data.report.users.patched === 0, 'EXISTING_MAPPING_MUST_NOT_ENTER_PLAN');
      check(dryRun ? p.facts.unchanged && p.facts.committed === 0 : p.facts.committed === 6, 'EXISTING_MAPPING_OTHER_COLLECTIONS');
    }
  });
  await test('R03-PAGE101-CONFLICT-WHOLE-PLAN-ZERO', async () => {
    for (const dryRun of [false, true]) {
      const fixture = migrationSeed();
      fixture.seed.users = [fixture.seed.users[0]].concat(Array.from({ length: 101 }, (_, i) => ({ _id: 'v21test:page:' + String(i).padStart(3, '0'), role: 'staff', version: 4, ...(i === 100 ? { accountId: 'v21test:linked-account' } : {}) })));
      const p = await migrationProbe(migrate, fixture, { id: 'R03-PAGE101-' + dryRun, dryRun });
      check(p.facts.code === 'MEMBERSHIP_SYNC_REQUIRED' && p.facts.attempts === 0 && p.facts.committed === 0 && p.facts.unchanged, 'LATE_PAGE_CONFLICT_MUST_NOT_COMMIT_EARLIER_ROWS_OR_OTHER_COLLECTIONS');
    }
  });
  await test('R03-SCAN-TO-COMMIT-BINDING-COMPETITION', async () => {
    for (const withTenant of [false, true]) {
      const fixture = migrationSeed();
      const p = await migrationProbe(migrate, fixture, { id: 'R03-COMPETING-BIND-' + withTenant, beforeCommit: async (database) => {
        await database.collection('users').doc('v21test:migration-target').update({ data: { accountId: 'v21test:linked-account', ...(withTenant ? { tenant_id: 'v21test:other-isolated-tenant' } : {}) } });
      } });
      check(p.facts.injected && p.facts.externalWrites === 1 && p.facts.code === 'MEMBERSHIP_SYNC_REQUIRED' && p.facts.attempts === 0 && p.facts.committed === 0 && p.facts.competingCommitPreserved, 'PLANNED_ID_MUST_RECHECK_BINDING_AND_PRESERVE_COMPETING_COMMIT');
    }
    const p = await migrationProbe(migrate, migrationSeed(), { id: 'R03-COMPETING-TENANT', beforeCommit: async (database) => {
      await database.collection('users').doc('v21test:migration-target').update({ data: { tenant_id: 'v21test:new-explicit-tenant' } });
    } });
    check(p.facts.code === 'OK' && p.facts.externalWrites === 1 && mock.snapshot('users').find((r) => r._id === 'v21test:migration-target').tenant_id === 'v21test:new-explicit-tenant' && p.result.data.report.users.patched === 0, 'FRESH_TENANT_MUST_NOT_BE_OVERWRITTEN');
  });
  await test('R03-COMMIT-FAILURE-AND-CAPACITY-NO-PARTIAL', async () => {
    for (const options of [{ failAtWrite: 2 }, { capacityFailure: true }]) {
      const p = await migrationProbe(migrate, migrationSeed(), { id: 'R03-ATOMIC-FAILURE-' + (options.failAtWrite ? 'mid-write' : 'capacity'), ...options });
      check(p.facts.code === 'INTERNAL' && p.facts.committed === 0 && p.facts.unchanged && p.facts.transactions === 1, 'SDK_FAILURE_MUST_ROLLBACK_WHOLE_PLAN_WITH_NO_BARE_FALLBACK');
      if (options.failAtWrite) check(p.facts.attempts === 2, 'FAILURE_INJECTION_NOT_REACHED');
    }
  });
  await test('R03-LEGACY-SUCCESS-REPLAY-DRYRUN-MISSING', async () => {
    for (const consoleEntry of [false, true]) {
      const fixture = migrationSeed(); const expected = JSON.parse(JSON.stringify(fixture.seed));
      for (const name of MIGRATION_COLLECTIONS) expected[name].forEach((row) => { if (!row.tenant_id) row.tenant_id = 'leicheng'; });
      const dry = await migrationProbe(migrate, fixture, { id: 'R03-LEGACY-DRY-' + consoleEntry, console: consoleEntry, dryRun: true });
      check(dry.facts.code === 'OK' && dry.facts.committed === 0 && dry.facts.attempts === 0 && dry.facts.unchanged && dry.result.data.totalPatched === 7, 'DRYRUN_ZERO');
      const p = await migrationProbe(migrate, fixture, { id: 'R03-LEGACY-EXECUTE-' + consoleEntry, console: consoleEntry });
      check(p.facts.code === 'OK' && p.facts.committed === 7 && p.facts.transactions === 1 && p.after === JSON.stringify(MIGRATION_SNAPSHOT_COLLECTIONS.map((n) => expected[n])), 'ATOMIC_LEGACY_FILL_ONLY_TENANT');
      const replaySeed = Object.fromEntries(MIGRATION_SNAPSHOT_COLLECTIONS.map((name) => [name, mock.snapshot(name)]));
      const repeat = await migrationProbe(migrate, { seed: replaySeed, adminOpenid: fixture.adminOpenid }, { id: 'R03-LEGACY-REPLAY-' + consoleEntry, console: consoleEntry });
      check(repeat.facts.code === 'OK' && repeat.result.data.totalPatched === 0 && repeat.facts.committed === 0 && repeat.facts.unchanged, 'REPLAY_ZERO');
    }
    const missing = migrationSeed(); missing.seed.requests = [];
    const p = await migrationProbe(migrate, missing, { id: 'R03-MISSING-COLLECTION', missingCollection: 'requests' });
    check(p.facts.code === 'OK' && p.result.data.report.requests.skipped === true && p.result.data.totalPatched === 6 && p.facts.committed === 6, 'MISSING_COLLECTION_NOT_SKIPPED');
  });
  await test('R03-AUTHORIZATION-NOT-WIDENED', async () => {
    for (const role of ['user', 'staff', 'sales', 'finance']) {
      const fixture = migrationSeed(); fixture.seed.users[0].role = role;
      const p = await migrationProbe(migrate, fixture, { id: 'R03-AUTH-' + role });
      check(p.facts.code === 'FORBIDDEN' && p.facts.attempts === 0 && p.facts.committed === 0 && p.facts.unchanged, 'UNAUTHORIZED_MUST_NOT_WRITE');
    }
    const fixture = migrationSeed();
    const unknown = await migrationProbe(migrate, fixture, { id: 'R03-AUTH-UNKNOWN', openid: crypto.randomBytes(32).toString('hex') });
    check(unknown.facts.code === 'UNAUTHORIZED' && unknown.facts.committed === 0 && unknown.facts.unchanged, 'UNKNOWN_CALLER');
    const stopped = migrationSeed(); stopped.seed.users[0].is_active = false;
    const denied = await migrationProbe(migrate, stopped, { id: 'R03-AUTH-DISABLED' });
    check(denied.facts.code === 'FORBIDDEN' && denied.facts.committed === 0 && denied.facts.unchanged, 'DISABLED_CALLER');
    const changed = await migrationProbe(migrate, migrationSeed(), { id: 'R03-AUTH-CHANGED-AFTER-SCAN', beforeCommit: async (database) => {
      await database.collection('users').doc('v21test:migration-operator').update({ data: { role: 'finance' } });
    } });
    check(changed.facts.code === 'FORBIDDEN' && changed.facts.externalWrites === 1 && changed.facts.attempts === 0 && changed.facts.committed === 0 && changed.facts.competingCommitPreserved, 'CALLER_MUST_BE_RECHECKED_AT_COMMIT');
  });
  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; real SDK/index/device/C-review NOT VERIFIED'); process.exitCode = fail ? 1 : 0;
}
module.exports = { ROOT, cloud, mock, db, rules, session, check, snapshot, account, context, key, setWX, setTime, seedEmployees,
  failNext: (collection) => { failCollection = collection; }, beforeNextTransaction: (f) => { beforeTx = f; }, run: main };
if (require.main === module) main().catch(() => { console.error('RUNNER_FAILURE'); process.exitCode = 1; });
