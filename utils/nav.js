/**
 * 底部导航的角色判定与五岗位能力导航（JADE-V2-A01）。
 *
 * 三层口径，别混：
 *   1) 能力目标 TARGET_BY_ROLE —— V2 规格 ART-05/DEV-01 的五岗位导航数：
 *      user 4（加油/进度/了解我们/我的）、staff 2（订单/记录）、sales 2（客户/记录）、
 *      finance 4（账面/订单/统计/客户）、admin 4（账单/订单/统计/客户）；不存在 boss 角色。
 *   2) 实际显示 availableKeys —— 目标 ∩ items 定义 ∩ 已注册路由：
 *      未随包创建的页面既不注册也不显示（IMPL-03；sales 的客户页由 A03 创建后自动出现），
 *      注册表缺失或传空列表时整条安全返回空，不推测权限。
 *   3) 落地页 landingUrl —— 该角色第一格**实际可达**的 URL（与底栏高亮兜底同一口径）；
 *      未开通 owner（finance/admin 但没有有效会话上下文）不得进经营页，回安全入口；
 *      开通页由 A02 落地后经 X 更新指向。
 *
 * 这么小的事单独放一个文件，是为了让所有页面共用同一份口径：
 * 缺少账号/角色/租户时返回安全空态，不能根据页面位置推断管理资格。
 * 保留旧函数签名；fallback 不再授予身份。云端仍负责最终权限判断。
 */

const CONFIG = require('./config');
const session = require('./session-state');

/** V2 新增岗位（当前 config 基线尚无此键；前端只做导航分流，云端授权随 B 包）。 */
const SALES = 'sales';

/**
 * 五岗位能力目标（4/2/2/4/4）。
 * sales 的 clients 目标路由来自 page-catalog.md P-clients（A03 创建；
 * 注册前 availableKeys 会过滤，不渲染死入口）。
 */
const TARGET_BY_ROLE = {
  user: ['fuel', 'progress', 'about', 'home'],
  staff: ['order', 'record'],
  sales: ['clients', 'record'],
  finance: ['ledger', 'order', 'stats', 'user'],
  admin: ['ledger', 'order', 'stats', 'user'],
};

/** config.NAV.items 里还没有、但能力目标已点名的条目定义。 */
const ITEM_EXT = {
  clients: { label: '客户', icon: 'user', url: '/pages/sales/customers/customers' },
};

/** jade 图标名补充表（config.NAV.jade.icons 缺键时用；clients 复用客户图标）。 */
const JADE_ICON_EXT = { clients: 'users-round' };

/**
 * V2 扩展键（经 X00 回执 §3.4 授权）：只在 config.NAV.byRole 该角色的
 * 基线表未被整体清掉时补充；基线表一个有效键都没有时整条安全空栏，
 * 不让扩展键"猜"出旧客户端不该有的入口（C-06 守卫语义保持）。
 */
const V2_EXT_KEYS = { finance: ['stats', 'user'] };

/** 取条目定义：config 优先，其后是本文件的扩展表；未知 key 返回 null。 */
function itemOf(key) {
  const items = CONFIG.NAV && CONFIG.NAV.items;
  if (items && Object.prototype.hasOwnProperty.call(items, key)) return items[key];
  return ITEM_EXT[key] || null;
}

/** 取 jade 图标名：config 优先，其后是扩展表；未知 key 返回空串。 */
function jadeIconOf(key) {
  const icons = CONFIG.NAV && CONFIG.NAV.jade && CONFIG.NAV.jade.icons;
  if (icons && Object.prototype.hasOwnProperty.call(icons, key)) return icons[key];
  return JADE_ICON_EXT[key] || '';
}

/** 该角色的能力目标键（副本；未定义角色返回空数组）。 */
function targetKeysOf(role) {
  const keys = TARGET_BY_ROLE[role];
  return Array.isArray(keys) ? keys.slice() : [];
}

/**
 * @param {string} fallback 历史兼容参数，不参与身份判定
 * @returns {string} 已识别的会话角色或空字符串
 */
function roleOf(fallback) {
  // fallback 是页面位置，不能把位置当会话身份或管理资格。
  const identity = session.currentIdentity();
  // Navigation display only; browse mode never enters session.role or cloud authorization.
  return identity ? identity.role : (session.isBrowsing() ? 'user' : '');
}

function availableKeys(role, pages) {
  const target = TARGET_BY_ROLE[role];
  if (!Array.isArray(target)) return [];
  const config = CONFIG.NAV;
  if (!config || !config.items) return [];
  const routes = pages === undefined ? config.registeredPages : pages;
  if (!Array.isArray(routes)) return [];
  const reachable = function (key) {
    const item = itemOf(key);
    return !!item && typeof item.url === 'string' && routes.indexOf(item.url.replace(/^\//, '')) !== -1;
  };
  // config.NAV.byRole 是 X 维护的基线授权表：
  //   · 该角色在基线上有表 → 目标 ∩（基线 ∪ 本包扩展键）；
  //   · 基线表存在但没有任何"可达且有效"的键（被删坏/整条失效）→ 空栏，不猜；
  //   · 基线表没有该角色（如新增 sales）→ 用目标全集。
  const base = config.byRole && Object.prototype.hasOwnProperty.call(config.byRole, role) ? config.byRole[role] : null;
  if (Array.isArray(base)) {
    const baseReachable = target.filter(function (key) { return base.indexOf(key) !== -1 && reachable(key); });
    if (baseReachable.length === 0) return [];
    const ext = V2_EXT_KEYS[role] || [];
    return target.filter(function (key) { return base.indexOf(key) !== -1 || ext.indexOf(key) !== -1; })
      .filter(reachable);
  }
  return target.filter(reachable);
}

/**
 * 角色 → 落地页（唯一一份口径）。
 * 顶部导航组件"没有上一页就回落地页"与各管理页归位都用它，避免两处各写一套分流。
 * finance/admin 额外核会话：无有效上下文（未登录或未开通 owner）回安全入口，不进经营页。
 */
function landingUrl(role) {
  const isManager = role === CONFIG.ROLE.FINANCE || role === CONFIG.ROLE.ADMIN;
  if (isManager) {
    const identity = session.currentIdentity();
    if (!identity || identity.role !== role) return '/pages/index/index';
  }
  const keys = availableKeys(role);
  for (let i = 0; i < keys.length; i += 1) {
    const item = itemOf(keys[i]);
    if (item && typeof item.url === 'string' && item.url) return item.url;
  }
  return '/pages/index/index';
}

// 旧入口只消费一次内存意图，不接受 returnUrl/role/tenant 指定落地。
let entryIntent = null;
function consumeEntryIntent() { const value = entryIntent; entryIntent = null; return value; }
function pendingRegistration() {
  const auth = session.authState();
  return !!(auth.sessionToken && auth.entryFoundation && auth.nextStep === 'registerAccount');
}
function entryBridge(page, query) {
  if (page._bridged) return;
  page._bridged = true;
  if (pendingRegistration()) {
    entryIntent = null;
    wx.redirectTo({ url: '/pages/account/register/register' });
    return;
  }
  const reasons = { expired: '登录状态已失效，请重新验证', logout: '已退出登录', 'logout-pending': '本机已退出，远端撤销待联网完成' };
  const reason = query && typeof query.reason === 'string' && Object.prototype.hasOwnProperty.call(reasons, query.reason) ? reasons[query.reason] : '';
  entryIntent = { open: true, notice: reason };
  let pages = [];
  try { pages = getCurrentPages(); } catch (e) { /* 未知栈安全归入口 */ }
  if (pages.length > 1 && pages[pages.length - 2].route === 'pages/index/index') wx.navigateBack({ delta: 1 });
  else wx.reLaunch({ url: '/pages/index/index' });
}
function returnToEntry() {
  if (pendingRegistration()) {
    entryIntent = null;
    wx.redirectTo({ url: '/pages/account/register/register' });
    return;
  }
  entryIntent = { open: false, holdFoundation: true };
  wx.reLaunch({ url: '/pages/index/index' });
}
function cancelEntryRedirect(host) {
  if (host._entryRedirect) clearTimeout(host._entryRedirect.timer);
  host._entryRedirect = null;
  host._navigated = false;
}

// 开发者工具可能已接受跳转，但目标页编译失败，原页仍未卸载。
// 只恢复入口，不自动重复导航或认证。卸载和关闭会撤销当前尝试。
function redirectEntry(host, url, onBlocked) {
  if (host._navigated || host._unloaded || host._dead) return;
  const attempt = {};
  host._navigated = true;
  host._entryRedirect = attempt;
  function blocked(reason, error) {
    if (host._entryRedirect !== attempt) return;
    cancelEntryRedirect(host);
    // 只保留页面路径与错误分类，不记录 URL 参数、会话或原始响应。
    const msg = String(error && (error.errMsg || error.message) || '');
    const detail = /getRootFactory|compile|编译/i.test(msg) ? 'COMPILE' :
      /not found|not exist/i.test(msg) ? 'PAGE_NOT_FOUND' : reason;
    const path = String(url).split(/[?#]/)[0];
    console.error('[entry.redirect]', { reason, detail,
      page: /^\/pages\/[a-zA-Z0-9_/-]+$/.test(path) ? path : 'unknown',
      errCode: Number.isSafeInteger(error && error.errCode) ? error.errCode : null });
    if (!host._unloaded && !host._dead) onBlocked(detail);
  }
  attempt.timer = setTimeout(() => blocked('TIMEOUT'), 5000);
  try { wx.redirectTo({ url, fail: error => blocked('FAIL', error) }); }
  catch (error) { blocked('THROW', error); }
}

module.exports = {
  redirectEntry, cancelEntryRedirect,
  consumeEntryIntent, entryBridge, returnToEntry,
  SALES: SALES,
  ROLE: {
    USER: CONFIG.ROLE.USER,
    STAFF: CONFIG.ROLE.STAFF,
    SALES: SALES,
    FINANCE: CONFIG.ROLE.FINANCE,
    ADMIN: CONFIG.ROLE.ADMIN,
  },
  targetKeysOf: targetKeysOf,
  roleOf: roleOf,
  landingUrl: landingUrl,
  availableKeys: availableKeys,
  itemOf: itemOf,
  jadeIconOf: jadeIconOf,
};
