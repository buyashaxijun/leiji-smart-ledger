/**
 * 第 13 轮账面页：上部月度统计/收入排行，下部按日流水。
 * 数据只走 ledgerList；页面负责展示、双击和视图状态，金额口径与权限由云函数决定。
 *
 * **第 18 轮（B18-1 / B18-3）口径 —— 跨月改成"无缝连续列表 + 表头跟视口"**：
 *   ① **列表连续**：滑到底先翻本页下一页，翻完就**追加上一月**（append，**不 reset、不跳顶、不切标题**）；
 *      月与月之间插一行**月份分隔行**（`[data-part="month-separator"]`：左月份、右「总支出 … ・ 总入账 …」）；
 *   ② **表头跟数据**（第 19 轮 B19-3 重做）：`measureMonthOffsets()` 量出每个分隔行在**内容里的绝对偏移**
 *      （`absTop = 分隔行 top − 流水区 top + scrollTop`），滚动时取"最后一个 `absTop ≤ scrollTop + 4`"的月份
 *      —— **不再用 IntersectionObserver**（真机上它在分隔行渲染前建立、又只在越界瞬间回调，表头会停在上个月）。
 *      切换时**只 setData 文本/数字字段**（`month` / `monthText` / `overview`），**绝不重置 `days`、
 *      绝不动 `streamScrollTop`**；每月的 overview **静默取一次并缓存**（失败保持上一次的数字，不打断滚动）；
 *   ③ **上拉加载更新的月份**（第 19 轮 B19-4）：`onStreamTop` → `prependNextMonth()` ——
 *      目标 = 头部月的下一月（上界 = 当前真实月），**prepend 到列表最上面**；
 *      已是最新月时上拉不再有提示（第 25 轮起刷新改下拉；R5-D1 起为页面级原生下拉）。
 *      ⚠️ **微补丁 2 / U-23**：锚定改**屏幕坐标闭环** —— prepend 前记"视口里第一个可见分隔行"的屏幕 top，
 *      prepend 后量**同一元素**（下标按插入行数平移），差值补进 `streamScrollTop`，最多 2 轮（|Δ|≤1px 收口）。
 *      作废：微补丁 1 的"末尾哨兵高度差"（混进抬头卡 +92.3px 与占位行 ~21px，实测仍差 113.5px）。
 *      ⚠️ **R3 第 3 项**：折叠摘要条与 `statsCollapsed` 已经退场（统计区常驻展开）——
 *      U-21 那套“折叠翻转抑制窗”随折叠一起删掉，锚定只剩屏幕坐标闭环本身。
 *      下界仍是 `CONFIG.ledger.earliestMonth`（到月只显示「已到最早可查月份」）；
 *   ④ `changeMonth`（左右箭头 / 月份选择器）仍是**唯一**的"reset 到某月"入口（重建列表 + 回顶）；
 *   ⑤ 抬头的月 / 年切换整块可点（`bindtap` 在 `.ledger-primary` 上，内层没有第二个）；
 *   ⑥ 金额：日卡 / 明细走 `shortMoney`（收入绿 / 支出红）；**六处金额都挂"不换行 + 省略号"**（B18-3）。
 *   ⚠️ 已作废：第 17 轮那版"滑到底整页替换成上一月 + 回顶切换"（真机否掉：卡、乒乓、看一半被踢走）；
 *      第 16 轮那版"跨月 append 但标题跟着切"（切出了标题与列表不同月）。
 *
 * 第 20 轮（B20-1 / B20-3）：
 *   · 抬头大数字改 **本月 / 本年结余**（`annualBalanceText` = annualOverview.balance 的 `shortMoney`，
 *     `overview.balanceText` 照旧 = 本月结余）；三小项 = 本月收入 / 本月支出 / 待确认；折叠条仍是 入 / 出 / 待；
 *   · 明细行**长按删除**：二次确认（带金额 + 用途）→ `ledgerList.remove`（软删除）→ 重拉当月。
 *
 * 第 21 轮（B21-3）**跨月跳过空月**：`appendPreviousMonth` / `prependNextMonth` / `prefetchStreamTail` 同一条规则 ——
 *   "该月 overview 的 `income / expense / pendingCount` 全 0"= 空月 → **不渲染分隔行、继续往前往后取**，
 *   直到有数据的月份 / 地板 `earliestMonth` / 当前真实月；单次触发最多连取 `CONFIG.ledger.emptyMonthWalkMax`（12）个月。
 *   ⚠️ 空月**按 overview 判**（不按当前筛选后的列表 —— 有账但被筛空的月份不许跳）；取数失败**保持现状**、不跳。
 *   表头跟随（B19-3）与上拉锚定（U-23）口径一个字不动。
 *
 * **R5-D1（2026-10-06）：账面改「整页滚动＋页面级下拉刷新」**（与订单页同款；内嵌 scroll-view
 * 与自绘下拉球/「已刷新」整链路退场）：
 *   · 滚动＝`onPageScroll`，刷新＝`summary.json enablePullDownRefresh` ＋ `onPullDownRefresh`
 *     （finally 里恰一次 `wx.stopPullDownRefresh`，含失败路径）；
 *   · 行为在页面坐标下等价重建：H＝窗口可视高；内容总高/文档偏移＝`.ledger-stream` 方框
 *     （**只在每次渲染后量一次并缓存**，`onPageScroll` 不查 selectorQuery）；距底 1 屏预取；
 *     距底 ≤50px 翻页/追加（闩锁防同屏重复）；滚动 ≤2px → prepend 更新的月份；
 *     表头换算 `absTop = 分隔行 top + 页面滚动 − navH`（＝分隔行触到导航下沿那一刻的滚动量），
 *     `headerMonthFor(S)` 判定不变（最后一条 `absTop ≤ S + 4`）；
 *   · 锚定闭环的“可见带”＝窗口带（navH…windowHeight）；恢复位置＝单次 `wx.pageScrollTo`；
 *     回顶/重置路径必须同时清零 `data.streamScrollTop` 与 `currentStreamTop`。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const { formatNumber } = require('../../../utils/format');
const { roleOf, landingUrl } = require('../../../utils/nav');
const cache = require('../../../utils/cache');
const session = require('../../../utils/session-state');
const ledger = require('../../../utils/ledger');
const statistics = require('../../../utils/statistics');
const navbar = require('../../../utils/navbar');
const CONFIG = require('../../../utils/config');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const VIEW_ROUTE = '/pages/finance/summary/summary';
const VIEW_FIELDS = [
  'month', 'baseMonth', 'typeFilter', 'confirmState', 'rankBy', 'rankExpanded',
  'streamScrollTop', 'incomeScope',
];
const TYPE_FILTERS = [
  { value: 'all', label: '全部' },
  { value: 'income', label: '收入' },
  { value: 'expense', label: '支出' },
];

/** A05：V2 信封的 contextToken（与其它 V2 页面同一取法；取不到返回空串，服务端按未登录拒绝）。 */
function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}

// ===== 第 19 轮微补丁 2（U-23）：上拉 prepend 的**屏幕坐标闭环锚定** =====
// ⚠️ 选择器一律用**类名**（页面内属性选择器取不到 —— `docs/80` §40.3 #4）。
const ANCHOR_SEP_SEL = '.ledger-month-sep';   // 月份分隔行（首选锚点）
const ANCHOR_DAY_SEL = '.ledger-day';         // 日卡（量不到分隔行时的退路）
const ANCHOR_SETTLE_MS = 120;                 // 两轮之间的等待：渲染落地 + 占位行收掉（任务书定的 120ms）
const ANCHOR_TOLERANCE_PX = 1;                // 收口线：|Δ| ≤ 1px 就停
const ANCHOR_MAX_ROUNDS = 2;                  // 最多补 2 次（任务书）
const ANCHOR_REPORT_PX = 4;                   // 两轮后仍 > 4px：如实报差值（不硬凑）

// ===== R5-D1：页面级滚动/刷新的本地阈值（不动 utils/config.js、不新增文件）=====
const PAGE_BOTTOM_THRESHOLD_PX = 50;   // 到底：距底 ≤50px 触发翻页 / 追加（对齐原 bindscrolltolower 默认阈值）
const PAGE_BOTTOM_REARM_PX = 100;      // 离开到底带 >100px 才重新武装，防同一屏内反复触发
const PAGE_TOP_THRESHOLD_PX = 2;       // 到顶：页面滚动 ≤2px 触发 prepend 更新的月份
const FALLBACK_WINDOW_HEIGHT = 667;    // 取不到 windowHeight 时的保守兜底（不去猜内容高度）
// R4-R4 B01：期间行触到导航下沿后接替为固定月统计条；阈值前后各 2px 回差防抖。
const MONTH_BAR_HYSTERESIS_PX = 2;

/**
 * JADE-02-A03-R2b（D2）：账面/账单金额的 T2 口径 —— 千分位、不带 ¥、负号用 −。
 * 选取规则：账面统计卡 / 日卡流水 / 账目详情 hero / 记一笔摘要用本函数；
 * 需要 ¥ 的位点（待确认卡、完成并记账摘要）由调用处显式加 '¥'；
 * 订单页的数量/欠款仍走各自页面口径。不共用 shortMoney（它会缩写成“万”）。
 */
function groupMoney(value) {
  const num = Number(value);
  if (!isFinite(num)) return '0';
  const neg = num < 0;
  const parts = Math.abs(num).toFixed(2).replace(/\.?0+$/, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + parts.join('.');
}

function money(value) {
  return groupMoney(Number(value) || 0);
}

/** 第 18 轮 B18-1：连续流水的预取 key（月份 + 三个筛选维度；分页再带上游标） */
function monthKey(month, type, confirm, rankBy) {
  return JSON.stringify({ month: month, type: type, confirm: confirm, rankBy: rankBy });
}

function overviewView(raw, expanded) {
  const known = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  const amount = value => known(value) ? money(value) : '—';
  const ranking = (raw.ranking || []).map(function (item, index) {
    return { rank: index + 1, label: item.label, amountText: money(item.amount) };
  });
  return {
    kpiLayout: statistics.kpiLayout([amount(raw.income), amount(raw.expense), amount(raw.balance)]),
    incomeText: amount(raw.income),
    expenseText: amount(raw.expense),
    balanceText: amount(raw.balance),
    pendingText: known(raw.pendingCount) ? String(Number(raw.pendingCount)) : '—',
    ranking: ranking,
    visibleRanking: expanded ? ranking : ranking.slice(0, 3),
  };
}

/** 来源中文（T2 07 行副标题：分类 · 来源）。 */
function sourceLabelOf(entry) {
  if (!entry) return '';
  if (entry.source === 'oil_record') return '订单账';
  if (entry.source === 'ledger_entry') return entry.source_type === 'debt_settlement' ? '欠款结清' : '手工账';
  return '';
}

/** T2 07 行：客户名 + 「分类 · 来源」+ 右对齐金额（金额沿用 decorateEntry 的 +/− 短金额）。 */
function rowViewOf(entry) {
  const decorated = ledger.decorateEntry(entry);
  const source = sourceLabelOf(decorated);
  const category = decorated.category_text || '';
  const sub = decorated.source_type === 'debt_settlement'
    ? '欠款结清'
    : (category + (source ? ' · ' + source : ''));
  return Object.assign({}, decorated, {
    rowTitle: decorated.storeText,
    rowSub: sub,
    // T2 07/09：流水 = 符号＋千分位、不带 ¥（覆盖 decorateEntry 的 shortMoney 口径）。
    amountText: (decorated.direction === 'expense' ? '−' : '+') + groupMoney(decorated.amount),
  });
}

/** T2 32/41 待确认行：最新卡的四个事实 + 其余行的名称/来源/日期/金额。 */
function pendingRowOf(entry) {
  const decorated = ledger.decorateEntry(entry);
  const blank = function (value) { return value === null || value === undefined || value === ''; };
  return Object.assign({}, decorated, {
    rowTitle: decorated.storeText,
    sourceLabel: sourceLabelOf(decorated),
    dateText: ledger.dayLabel(decorated.occurred_at),
    oilText: blank(entry.oil_amount) ? '—' : formatNumber(Number(entry.oil_amount)),
    // T2 32/41：待确认卡 = 模板里的 ¥ ＋ 千分位数值（这里不带 ¥，避免重复符号）。
    paidText: blank(entry.amount) ? '—' : groupMoney(entry.amount),
    debtText: blank(entry.debt_amount) ? '—' : groupMoney(entry.debt_amount),
    canOpen: !!entry.request_id,
    canConfirm: entry.source === 'oil_record' && entry.confirmed === false,
  });
}

/**
 * JADE-02-A03-R2b（D4）：session.agentName() 只对 user 角色放行（utils/session-state.js 在白名单外），
 * 管理端账面/账单从同一条登录链的 app.globalData.attribution.tenantName 取代理显示名；
 * 身份/租户有效性仍由 session 负责，页面只做展示回退。
 */
function agentNameOf() {
  const fromSession = session.agentName();
  if (fromSession) return fromSession;
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const attr = app && app.globalData && app.globalData.attribution;
    return session.usableAgentName(attr && attr.tenantName, attr && attr.publicAgentCode);
  } catch (err) {
    return '';
  }
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    loading: true,
    loadingMore: false,
    // 第 18 轮：尾巴文案只在地板处出现（「已到最早可查月份」）；平时空着 —— 追加上一月是自动的
    endText: '',
    month: ledger.currentMonth(),
    baseMonth: ledger.currentMonth(), // 列表的"最近一个月"（reset 用；表头 month 会跟着视口变）
    monthText: ledger.monthLabel(ledger.currentMonth()),
    typeFilters: TYPE_FILTERS,
    typeFilter: 'all',
    // R3 §2.11：卡片选中态的判据常量（WXML 里不写裸字面量，类覆盖检查也不吃 'income'）
    typeIncome: 'income',
    typeExpense: 'expense',
    confirmState: 'confirmed',
    rankBy: 'category',
    rankExpanded: false,
    incomeScope: 'month',
    annualIncomeText: '0',
    // 第 20 轮 B20-1：大数字那格改成"结余" —— 本年结余单独落一个字段（shortMoney，含 ¥）
    annualBalanceText: '0',
    annualYear: '',
    streamScrollTop: 0,
    overview: overviewView({}, false),
    // 第 18 轮：days 里现在混着两种行 —— `type: 'month'`（月份分隔行）/ `type: 'day'`（日卡）
    days: [],
    // JADE-02-A03-R2a（D1/D2）：glass-easel 下页数据数组的 `.length` 点条件不可靠，
    // 加载 / 空态全部改 JS 派生布尔，WXML 只绑布尔。
    showDaysLoading: true,
    showDaysEmpty: false,
    emptyText: '本月还没有流水',
    nextCursor: '',
    hasMore: false,
    // R3 §2.11：类型筛选收进“收入 / 支出”两张卡 —— 选中态 = 白底深字 → action 绿底白字
    statOn: 'background:' + CONFIG.THEME.jade.action + ';border-color:' + CONFIG.THEME.jade.action + ';',
    statOff: 'background:' + CONFIG.THEME.jade.surface + ';border-color:' + CONFIG.THEME.jade.surface + ';',
    // R3 第 10 项：流水 / 待确认 的失败、无权限两态
    loadFailed: false,
    loadForbidden: false,
    // 第 18 轮 B18-3：六处金额的"不换行 + 省略号"兜底（①折叠摘要条 / ②三小项 / ⑥排行行都用它）
    ellipsisStyle: ledger.ellipsisStyle(),
    navRole: 'finance',
    navActive: 'ledger',
    // ===== 墨玉 A03：管理层头部（工作区眉题 / 品牌行 / 账面·账单）=====
    agentName: '',
    workAreaText: '',
    roleLine: '',
    pageTitle: '账面',
    icons: Object.assign({}, CONFIG.ICON, { chevron: '/images/jade/default/chevron-right.png' }),
    // JADE-02-A03-R2：UI-22 待确认独立小页（view=pending）+ UI-07 紧凑筛选面板
    pendingView: false,
    pendingLatest: null,
    pendingRest: [],
    hasPendingRest: false,
    // ===== A05：当前账本（默认工作账本；bookId '' = 服务端按 work 处理）=====
    bookName: '工作账本',
    bookType: 'work',
    // R4-R4 B01：固定月统计条（期间行触顶接替；金额来自同月 overview 原始值，加载未知显示 —）
    monthBarVisible: false,
    monthBarStyle: 'top:0px;',
    monthBarMonthText: '',
    monthBarExpenseText: '—',
    monthBarIncomeText: '—',
    monthBarAmountsReady: false,
    // 第 24 轮 B24-2.2：admin 才能确认入账（按钮仅 admin 渲染；真拦截在云函数）
    isAdmin: false,
    // 第 25 轮 B25-5.3：一列内确认的进行中记录 id
    confirmingId: '',
  },

  /** R5-D1：取一次导航高（表头换算 / 锚定可见带）与窗口可视高（距底一屏）；取不到给保守兜底。 */
  syncViewportMetrics() {
    const metrics = navbar.metrics();
    this.navH = (Number(metrics.statusBar) || 0) + (Number(metrics.bar) || 0);
    this.refreshNavBottomStyle();
    let height = 0;
    try {
      const info = (typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : null) ||
        (typeof wx.getSystemInfoSync === 'function' ? wx.getSystemInfoSync() : null) || {};
      height = Number(info.windowHeight) || 0;
    } catch (err) {
      height = 0;
    }
    this.windowHeight = height > 0 ? height : FALLBACK_WINDOW_HEIGHT;
  },

  /** A05：当前账本的本地上下文（bookId '' = 服务端默认 work）。 */
  applyBook(book) {
    const normalized = book || {};
    this.activeBookId = typeof normalized.bookId === 'string' ? normalized.bookId : '';
    this.activeBookName = String(normalized.name || '').trim() || '工作账本';
    this.activeBookType = normalized.type === 'manual' ? 'manual' : 'work';
    this.bookEpoch = (Number(this.bookEpoch) || 0) + 1;
    this.bookReady = true;
    this.setData({ bookName: this.activeBookName, bookType: this.activeBookType });
  },

  /** A05：账本参数 —— 只有拿到具体 bookId 才下发（空值让服务端落到 work）。 */
  bookField() {
    return this.activeBookId ? { bookId: this.activeBookId } : {};
  },

  /** A05 BOOK-01/BOOK-05：切账本清旧分页、旧列表、旧预取；bookEpoch 让旧响应回写失效。 */
  resetStreamForBook() {
    this.entries = [];
    this.streamMonths = [];
    this.monthCache = {};
    this.monthFetching = {};
    this.monthOffsets = {};
    this.separatorRects = [];
    this.streamPrefetch = null;
    this.streamPrefetchFail = null;
    this.streamPrefetchPending = '';
    this.appendWalkFrom = '';
    this.prependWalkFrom = '';
    this.streamMoved = false;
    this.currentStreamTop = 0;
    this.setData({
      loading: true, loadingMore: false, days: [], nextCursor: '', hasMore: false,
      streamScrollTop: 0, monthBarVisible: false, endText: '',
      overview: overviewView({}, this.data.rankExpanded),
      showDaysLoading: true, showDaysEmpty: false, loadFailed: false, loadForbidden: false,
    });
    if (typeof wx !== 'undefined' && typeof wx.pageScrollTo === 'function') {
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    }
  },

  /** A05 BOOK-01：切账本 → 立即清旧游标/旧在途并重载当前月。 */
  switchBook(book) {
    this.applyBook(book);
    this.resetStreamForBook();
    this.loadAll();
  },

  /** A05：校验本地账本仍存在（清单失败保持现状；已被移除则落回工作账本）。 */
  async verifyActiveBook() {
    const epoch = this.bookEpoch;
    const self = this;
    try {
      const data = await call('ledgerBook', {
        action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
      });
      if (epoch !== this.bookEpoch) return;
      const items = (data && data.items) || [];
      const current = items.filter(function (item) {
        return String(item.bookId) === String(self.activeBookId);
      })[0] || null;
      if (this.activeBookId && !current) {
        const work = items.filter(function (item) { return item.type === 'work'; })[0] || null;
        const fallback = work
          ? { bookId: work.bookId, name: work.name, type: 'work' }
          : { bookId: '', name: '工作账本', type: 'work' };
        ledger.writeActiveBook(fallback);
        this.switchBook(ledger.readActiveBook());
        return;
      }
      if (current && String(current.name || '') !== this.activeBookName) {
        const next = {
          bookId: current.bookId,
          name: current.name,
          type: current.type === 'manual' ? 'manual' : 'work',
        };
        ledger.writeActiveBook(next);
        this.applyBook(next);
      }
    } catch (err) {
      /* A05：清单读取失败保持现状（不切账本、不打断流水） */
    }
  },

  /** A05：账本名入口 → 我的账本（P-books）。 */
  onOpenBooks() {
    wx.navigateTo({ url: '/pages/finance/books/books' });
  },

  onLoad(options) {
    this.syncViewportMetrics();
    this.initStreamState();
    // A05：先落当前账本上下文（本地会话级；账本清单校验在 onShow 首次执行）。
    this.applyBook(ledger.readActiveBook());
    const pendingView = !!(options && options.view === 'pending');
    if (pendingView) {
      // JADE-02-A03-R2：UI-22 独立小页 —— 不恢复账面页的期间/滚动/筛选会话。
      this.baseMonth = ledger.currentMonth();
      this.setData({
        pendingView: true,
        confirmState: 'pending',
        typeFilter: 'all',
        baseMonth: this.baseMonth,
        month: this.baseMonth,
        monthText: ledger.monthLabel(this.baseMonth),
      });
      this.loadAll();
      return;
    }
    const saved = session.read(VIEW_ROUTE) || {};
    const restored = session.pick({ data: saved }, VIEW_FIELDS);
    restored.month = ledger.normalizeMonth(restored.month || this.data.month);
    restored.incomeScope = restored.incomeScope === 'year' ? 'year' : 'month';
    restored.monthText = ledger.monthLabel(restored.month);
    restored.streamScrollTop = Math.max(0, Number(restored.streamScrollTop) || 0);
    this.setData(restored);
    this.baseMonth = ledger.normalizeMonth(restored.baseMonth || restored.month || this.data.month);
    this.setData({ baseMonth: this.baseMonth });
    this.hydrateAndMaybeFetch();
  },

  /** 连续流水公共初始化（默认账面 + 待确认小页共用）。 */
  initStreamState() {
    this.entries = [];
    this.streamMonths = [];   // 已加载月份，新 → 旧
    this.monthCache = {};     // month → raw overview（表头 / 分隔行数字）
    this.monthFetching = {};  // month → true（同月不重复发）
    this.monthOffsets = {};   // month → 分隔行在**内容里**的绝对偏移（B19-3 量出来的）
    this.separatorRects = []; // selectAll 的结果（页面坐标，量完就换算成 monthOffsets）
    this.streamRect = null;   // 流水区的方框（换算要用）
    this.streamMoved = false; // 真的滚动过没有（B19-4 上拉加载的门槛）
    this.streamPrefetch = null;
    this.streamPrefetchPending = '';
    this.appendBusy = false;
    this.currentStreamTop = 0;
    // R5-D1：页面坐标的缓存（applyMonthOffsets 每次渲染后写；onPageScroll 只读）
    this.streamTopDoc = NaN;        // `.ledger-stream` 在文档里的顶偏移
    this.streamContentHeight = 0;   // `.ledger-stream` 的方框高（内容总高）
    // R4-R4 B01：期间行文档坐标 / 固定条显隐与实高（只在这里的渲染后测量写，滚动回调只读）
    this.periodSlotTopDoc = NaN;
    this.monthBarShown = false;
    this.monthBarH = 0;
    this.monthBarTopPx = 0;
    this.bottomArmed = true;        // 到底闩锁：首次到达即可触发，离开到底带后重新武装
    // A05：账本上下文（applyBook 每次递增；切换账本后在途响应按 epoch 丢弃）
    this.bookEpoch = Number(this.bookEpoch) || 0;
    this.computeThresholds();
  },

  onShow() { const tokens = a04Theme.getTokens(a04Session.themeOf()); this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()), statOn: 'background:' + tokens.action + ';border-color:' + tokens.action + ';', statOff: 'background:' + tokens.surface + ';border-color:' + tokens.surface + ';' });
    // 第 24 轮 B24-2.2：admin 在账面页也要能确认入账（按钮仅 admin 渲染；真拦截在云函数）
    const role = roleOf('finance');
    const roleLabel = role === CONFIG.ROLE.ADMIN ? '老板' : '财务';
    const agent = agentNameOf();
    const isAdmin = role === CONFIG.ROLE.ADMIN;
    this.setData({ navRole: role, isAdmin: isAdmin, agentName: agent,
      workAreaText: roleLabel + '工作区', roleLine: agent ? agent + ' · ' + roleLabel : roleLabel,
      pageTitle: this.data.pendingView ? '待确认账目' : (isAdmin ? '账单' : '账面'),
      navActive: 'ledger' });
    // R5-D1：onShow 也重取一次视口尺寸（旋转/分屏/切前后可能变），内容方框由 scheduleMonthOffsets 缓存。
    this.syncViewportMetrics();
    this.scheduleMonthOffsets();
    // A05 BOOK-01：从 books 页选过账本（或越权被重置）→ 清旧游标/旧在途，整页重载。
    const savedBook = ledger.readActiveBook();
    if (this.bookReady && (savedBook.bookId || '') !== (this.activeBookId || '')) {
      this.switchBook(savedBook);
      return;
    }
    if (!this.bookVerified) { this.bookVerified = true; this.verifyActiveBook(); }
    let app = null;
    try { app = getApp(); } catch (err) { app = null; }
    const cacheDirty = cache.isDirty('ledger') || cache.isDirty('summary');
    if ((app && app.globalData && app.globalData.ledgerDirty) || cacheDirty) {
      if (app && app.globalData) app.globalData.ledgerDirty = false;
      cache.clearDirty('ledger');
      cache.clearDirty('summary');
      this.loadAll();
    }
  },

  onReady() {
    this.restoreStreamScroll();
    this.scheduleMonthOffsets();
  },

  /** 下一帧量一次"月份分隔行的内容偏移"（首次渲染后 / 每次追加·上拉后 / 折叠展开后都调） */
  scheduleMonthOffsets() {
    const page = this;
    const run = function () { page.measureMonthOffsets(); page.measurePeriodSlot(); };
    if (typeof wx.nextTick === 'function') wx.nextTick(run);
    else setTimeout(run, 0);
  },

  /**
   * 量每个月的分隔行在**内容里**的绝对偏移（第 19 轮 B19-3）：
   *   `absTop[month] = 分隔行 top − 流水区 top + scrollTop`
   * 之后滚动只要拿 scrollTop 一比就知道"视口顶部在哪个月"，不再依赖 IntersectionObserver。
   * ⚠️ **三条独立 query**（U-17 的教训：同一链上第二次 select 会取不回结果），每条各自判空后重算。
   * ⚠️ 选择器必须用**类名**（`.ledger-month-sep`）：`docs/80` §40.3 #4 真机实测 —— 页面内
   *    `selectAll('[data-part="month-separator"]')` 取到 **0 个**，换类名才有结果。
   */
  measureMonthOffsets() {
    if (typeof wx.createSelectorQuery !== 'function') return;
    const page = this;
    const run = function () { page.applyMonthOffsets(); };
    wx.createSelectorQuery().in(this)
      .selectAll('.ledger-month-sep')
      .boundingClientRect(function (rects) { page.separatorRects = rects || []; run(); })
      .exec();
    wx.createSelectorQuery().in(this)
      .select('.ledger-stream')
      .boundingClientRect(function (rect) { page.streamRect = rect || null; run(); })
      .exec();
    // R5-D1：不再查滚动容器的 scrollOffset —— 页面滚动量用 `this.currentStreamTop`（onPageScroll 实时更新）。
  },

  /**
   * 把量到的屏幕坐标换算成页面坐标下的“表头判定偏移”（X R5 回执口径）：
   *   `absTop = 分隔行 top + 页面滚动量 − navH` —— 等价于“分隔行触到导航下沿”那一刻的页面滚动量；
   *   `headerMonthFor(S)` 的判定不变（最后一条 `absTop ≤ S + 4`）。
   * R5-D1：顺手把 `.ledger-stream` 的“文档顶偏移 + 内容总高”缓存下来（只在这里写），
   * `onPageScroll` 的距底判断只读缓存、不发 selectorQuery（X 复述钉③）。
   */
  applyMonthOffsets() {
    const rects = this.separatorRects || [];
    const stream = this.streamRect;
    if (!stream || !rects.length) return;
    const scrollTop = Math.max(0, Number(this.currentStreamTop) || 0);
    const navH = Number(this.navH) || 0;
    const base = Number(stream.top) || 0;
    const offsets = {};
    rects.forEach(function (rect) {
      const month = (rect && rect.dataset && rect.dataset.month) || '';
      if (!month) return;
      offsets[month] = (Number(rect.top) || 0) + scrollTop - navH;
    });
    this.monthOffsets = offsets;
    if (Number(stream.height) > 0) {
      this.streamTopDoc = base + scrollTop;
      this.streamContentHeight = Number(stream.height);
      // `.ledger-stream` 的文档顶偏移＝顶部导航占位高（实际导航下沿），B01 的固定条 top 与阈值都用它。
      this.refreshNavBottomStyle();
    }
  },

  /**
   * R4-R4 B01：量**期间行**的文档坐标（`.ledger-period-slot`，页面节点，不属于组件影子树）。
   * 只在这里量一次并缓存；`onPageScroll` 只读缓存算阈值（不逐帧 selectorQuery）。
   */
  measurePeriodSlot() {
    if (typeof wx.createSelectorQuery !== 'function') return;
    const page = this;
    wx.createSelectorQuery().in(this)
      .select('.ledger-period-slot')
      .boundingClientRect(function (rect) {
        if (!rect) { page.periodSlotTopDoc = NaN; return; }
        const scrollTop = Math.max(0, Number(page.currentStreamTop) || 0);
        page.periodSlotTopDoc = (Number(rect.top) || 0) + scrollTop;
      })
      .exec();
  },

  /** 固定条 top＝实际导航下沿：优先用 `.ledger-stream` 文档顶偏移（含 top-nav 自带占位），量不到才回 navH。 */
  navBottomPx() {
    const doc = Number(this.streamTopDoc);
    if (Number.isFinite(doc) && doc > 0) return doc;
    return Number(this.navH) || 0;
  },

  refreshNavBottomStyle() {
    const top = this.navBottomPx();
    if (top === this.monthBarTopPx) return;
    this.monthBarTopPx = top;
    this.setData({ monthBarStyle: 'top:' + top + 'px;' });
  },

  /** 期间行触到导航下沿所需的页面滚动量（每次都取最新测量值，避免三条 query 回调次序影响结果）。 */
  monthBarThresholdPx() {
    const doc = Number(this.periodSlotTopDoc);
    if (!Number.isFinite(doc)) return NaN;
    return doc - this.navBottomPx();
  },

  /**
   * R4-R4 B01：页面滚动里的固定条显隐（2px 回差；不到阈值不动、不重建列表、不调 pageScrollTo）。
   * 显示时用同一次 setData 写入当前视口月份与两项精确金额（月/金额同一次更新）。
   */
  updateMonthBar(scrollTop) {
    const threshold = this.monthBarThresholdPx();
    if (!Number.isFinite(threshold)) return;
    const top = Math.max(0, Number(scrollTop) || 0);
    if (!this.monthBarShown && top >= threshold + MONTH_BAR_HYSTERESIS_PX) {
      this.monthBarShown = true;
      this.setData(Object.assign({ monthBarVisible: true }, this.monthBarPatch(this.data.month)));
      this.scheduleMonthBarMeasure();
      return;
    }
    if (this.monthBarShown && top <= threshold - MONTH_BAR_HYSTERESIS_PX) {
      this.monthBarShown = false;
      this.setData({ monthBarVisible: false });
    }
  },

  /** 固定条展示字段：同月 overview 原始元值 → ¥＋千分位＋去整数尾零；未知一律 —（不用旧月/0 充数）。 */
  monthBarPatch(month) {
    const target = ledger.normalizeMonth(month || this.data.month);
    const raw = this.monthCache[target];
    const amountText = function (value) {
      if (!raw) return '—';
      const num = Number(value);
      return Number.isFinite(num) ? '¥' + money(num) : '—';
    };
    return {
      monthBarMonthText: ledger.monthLabel(target),
      monthBarAmountsReady: !!raw,
      monthBarExpenseText: amountText(raw && raw.expense),
      monthBarIncomeText: amountText(raw && raw.income),
    };
  },

  /** 已显示时同步固定条内容（视口换月 / overview 静默补齐后调用；月与金额一次 setData）。 */
  syncMonthBar(month) {
    this.setData(this.monthBarPatch(month));
    if (this.monthBarShown) this.scheduleMonthBarMeasure();
  },

  scheduleMonthBarMeasure() {
    const page = this;
    const run = function () { page.measureMonthBar(); };
    if (typeof wx.nextTick === 'function') wx.nextTick(run);
    else setTimeout(run, 0);
  },

  /** 固定条实高（自然增高时同步遮挡高度与月份判定线）；只在显示/换月/换宽后量，不逐帧。 */
  measureMonthBar() {
    if (!this.monthBarShown || typeof wx.createSelectorQuery !== 'function') return;
    const page = this;
    wx.createSelectorQuery().in(this)
      .select('.ledger-month-bar')
      .boundingClientRect(function (rect) {
        if (rect && Number(rect.height) > 0) page.monthBarH = Number(rect.height);
      })
      .exec();
  },

  /** 视口顶部落在哪个月：最后一个"内容偏移 ≤ scrollTop + 容差"的月份（B19-3） */
  headerMonthFor(scrollTop) {
    const months = this.streamMonths || [];
    const offsets = this.monthOffsets || {};
    // R4-R4 B01：固定条自然增高时，视口顶部实为「导航下沿＋条高」；月份判定线同步加遮挡高度。
    const barH = this.monthBarShown ? (Number(this.monthBarH) || 0) : 0;
    const line = (Number(scrollTop) || 0) + barH + (Number(CONFIG.ledger.streamHeaderSlackPx) || 0);
    let pick = '';
    months.forEach(function (month) {
      const at = offsets[month];
      if (typeof at === 'number' && at <= line) pick = month;
    });
    return pick || months[0] || '';
  },

  /**
   * 量某个**类选择器**下的全部方框（第 19 轮微补丁 2 / U-23 的闭环锚定要用）。
   * ⚠️ 只能吃类名（属性选择器在页面内取不到，见 `measureMonthOffsets` 的说明）；
   *    取不到（没装 query / 选择器不匹配）时回 `[]`，调用方按"量不到"处理。
   */
  measureRects(selector) {
    const page = this;
    return new Promise(function (resolve) {
      if (typeof wx.createSelectorQuery !== 'function') { resolve([]); return; }
      wx.createSelectorQuery().in(page)
        .selectAll(selector)
        .boundingClientRect(function (rects) { resolve(rects || []); })
        .exec();
    });
  },

  /**
   * 记"屏幕锚点"（第 19 轮微补丁 2 / U-23）：**当前视口里第一个可见的月份分隔行**；
   * 一行分隔行都看不到（比如整屏都是日卡）就退而取**第一张日卡**。
   * 记的是 `{ sel（类名）, index, top（屏幕 top）, count（该类元素个数）}` —— 元素个数是给
   * prepend 后算"同一元素的下标平移"用的（新插入的行都在前面，所以 新下标 = 原下标 + 个数差）。
   * @returns {Promise<null|{sel,index,top,count}>} 量不到锚点 → null（调用方如实记失败，不硬凑）
   */
  async captureAnchor() {
    const seps = await this.measureRects(ANCHOR_SEP_SEL);
    const days = await this.measureRects(ANCHOR_DAY_SEL);
    // R5-D1：可见带＝窗口带（导航下沿起、到窗口底）——页面级滚动下 `.ledger-stream` 的方框
    // 覆盖整篇内容，拿它当可见带会恒锚第一条分隔行（X 复述钉④）。
    // ⚠️ 量不到窗口尺寸是**合法情况**（页面还没排稳 / 查询取不到节点），按本函数注释的口径：
    //    应当"量不到锚点 → 返回 null、由调用方如实记失败"，绝不该把上拉整条链打断。
    const viewTop = Math.max(0, Number(this.navH) || 0);
    const windowHeight = Number(this.windowHeight) || 0;
    const viewBottom = windowHeight > viewTop ? windowHeight : viewTop + FALLBACK_WINDOW_HEIGHT;
    const pickVisible = function (list) {
      for (let index = 0; index < list.length; index += 1) {
        const rect = list[index] || {};
        const top = Number(rect.top) || 0;
        const bottom = isFinite(Number(rect.bottom)) ? Number(rect.bottom) : top;
        // 视口里"可见"= 底边已经进到流水区顶以下、且顶边还没滑出流水区底以上
        if (bottom > viewTop + 1 && top < viewBottom + 1) return { index: index, top: top };
      }
      return null;
    };
    const sep = pickVisible(seps);
    if (sep) return { sel: ANCHOR_SEP_SEL, index: sep.index, top: sep.top, count: seps.length };
    const day = pickVisible(days);
    if (day) return { sel: ANCHOR_DAY_SEL, index: day.index, top: day.top, count: days.length };
    return null;
  },

  /** 等一帧渲染 + `ANCHOR_SETTLE_MS`（U-23：等 setData 落地、布局排稳之后再量） */
  waitAnchorFrame() {
    return new Promise(function (resolve) {
      const settle = function () { setTimeout(resolve, ANCHOR_SETTLE_MS); };
      if (typeof wx.nextTick === 'function') wx.nextTick(settle);
      else setTimeout(settle, 0);
    });
  },

  /** R5-D1：程序化改页面滚动位置（锚定闭环用；`typeof` 守卫，量不到不发）。 */
  applyStreamTop(next) {
    const top = Math.max(0, Number(next) || 0);
    this.currentStreamTop = top;
    if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop: top, duration: 0 });
  },

  /**
   * **屏幕坐标闭环校正**（第 19 轮微补丁 2 / U-23）：把 prepend 前记下的那个锚点元素拉回原来的屏幕位置。
   *   · 每轮量 `d = 锚点当前屏幕 top − anchor.top`，再 `streamScrollTop += d`（走 `applyStreamTop`）；
   *   · 两轮之间 `wx.nextTick` + 120ms —— 抬头卡换月后的高度变化、占位行的收放都要跨帧才排稳，
   *     隔 120ms 再量才能拿到"真正落定"的坐标（微补丁 1 那版就是在没排稳时按高度差硬算，残余 113.5px）；
   *   · 收在 `|d| ≤ 1px`；**最多补 2 次**；两轮后仍 > 4px 就**如实**返回 `{ ok:false, delta }`（不硬凑）。
   *   · 锚点下标按"同一元素"算：新插入的行都在前面 ⇒ `新下标 = 原下标 + (该类元素个数差)`（不许用 0 号）。
   * @returns {Promise<{rounds:number, delta:number, ok:boolean, sel:string, index:number}>}
   *          `rounds` = 实际补了几次（≤2）；`delta` = 最后一次量到的差值（收口就是它 ≤1）
   */
  async anchorLoop(anchor) {
    const result = { rounds: 0, delta: 0, ok: true, sel: '', index: -1 };
    if (!anchor) { result.ok = false; return result; } // 锚点没量到：不猜、不硬凑
    const afterCount = (await this.measureRects(anchor.sel)).length;
    const index = anchor.index + Math.max(0, afterCount - anchor.count);
    result.sel = anchor.sel;
    result.index = index;
    for (;;) {
      await this.waitAnchorFrame();
      const rect = (await this.measureRects(anchor.sel))[index] || null;
      if (!rect) { result.ok = false; return result; } // 元素被挤没了：如实记失败
      result.delta = (Number(rect.top) || 0) - anchor.top;
      if (Math.abs(result.delta) <= ANCHOR_TOLERANCE_PX) return result;
      if (result.rounds >= ANCHOR_MAX_ROUNDS) {
        result.ok = Math.abs(result.delta) <= ANCHOR_REPORT_PX;
        return result;
      }
      result.rounds += 1;
      const base = isFinite(Number(this.currentStreamTop))
        ? Number(this.currentStreamTop) : (Number(this.data.streamScrollTop) || 0);
      this.applyStreamTop(base + result.delta);
    }
  },

  computeThresholds() {
    let width = 375;
    try { width = wx.getSystemInfoSync().windowWidth || width; } catch (err) { /* 使用兜底 */ }
    const pxPerRpx = width / 750;
    this.pxPerRpx = pxPerRpx;
  },

  /** rpx → px（第 17 轮的 88rpx 边界都是拿它换算的；量不到宽就按 375 兜底） */
  rpxToPx(rpx) {
    const per = Number(this.pxPerRpx) > 0 ? Number(this.pxPerRpx) : 375 / 750;
    return Number(rpx) * per;
  },

  queryKey() {
    // 第 25 轮 B25-5.2：默认视图（confirmed）在后端要拿 'all'（已确认 + 待确认）；缓存签名也用它
    // ⚠️ 第 18 轮：缓存签名用 **baseMonth**（列表的"最近一个月"），**不是**表头的 month ——
    //    表头会跟着视口变，用它当签名会让"翻两屏再回来"直接判定缓存失效。
    return JSON.stringify({
      month: this.data.baseMonth,
      type: this.data.typeFilter,
      confirm: this.serverConfirmState(),
      rankBy: this.data.rankBy,
      book: this.activeBookId || 'work',
    });
  },

  /**
   * JADE-02-A03-R2（T2 07）：默认账面主列表只出**已确认**流水；待确认走 UI-22 独立小页。
   * （旧 B25-5.2 的 'all' 混排被 T2 覆盖 —— 未确认不再混进日卡。）
   */
  serverConfirmState() {
    return this.data.confirmState === 'pending' ? 'pending' : 'confirmed';
  },

  hydrateAndMaybeFetch() {
    const entry = cache.read('ledger');
    const key = this.queryKey();
    if (entry && entry.data && entry.data.queryKey === key) {
      this.entries = entry.data.entries || [];
      this.streamMonths = entry.data.streamMonths || [];
      this.monthCache = entry.data.monthCache || {};
      if (!this.streamMonths.length && this.data.baseMonth) this.streamMonths = [this.data.baseMonth];
      this.monthCache[this.data.baseMonth] = this.monthCache[this.data.baseMonth] || entry.data.rawOverview || {};
      // 表头（month）可能是之前停在的某个月：优先用它的缓存数字
      const headerRaw = this.monthCache[this.data.month] || entry.data.rawOverview || {};
      const cachedDays = this.buildBlocks();
      this.setData(Object.assign({
        loading: false,
        overview: overviewView(headerRaw, this.data.rankExpanded),
        days: cachedDays,
        nextCursor: entry.data.nextCursor || '',
        hasMore: !!entry.data.hasMore,
        endText: this.endTextOf(),
      }, this.dayFlags(false, cachedDays)));
      this.refreshPendingView();
      this.scheduleMonthOffsets();
      this.restoreStreamScroll();
    }
    const stale = !entry || !entry.data || entry.data.queryKey !== key ||
      cache.shouldFetch('ledger') || cache.isDirty('summary');
    if (stale) this.loadAll();
    else if (this.data.incomeScope === 'year') this.loadAnnualIncome();
  },

  saveCache(rawOverview) {
    const old = cache.read('ledger');
    const overview = rawOverview || this.monthCache[this.data.baseMonth] ||
      (old && old.data && old.data.rawOverview) || {};
    cache.write('ledger', {
      queryKey: this.queryKey(),
      rawOverview: overview,
      entries: this.entries || [],
      nextCursor: this.data.nextCursor,
      hasMore: this.data.hasMore,
      streamMonths: this.streamMonths || [],
      monthCache: this.monthCache || {},
    });
    cache.clearDirty('ledger');
    cache.clearDirty('summary');
  },

  /** 连续流水 → 渲染块（月份分隔行 + 日卡）：`utils/ledger.buildStreamBlocks` */
  buildBlocks() {
    const summaries = {};
    const page = this;
    (this.streamMonths || []).forEach(function (month) {
      const raw = page.monthCache[month];
      if (!raw) return;
      summaries[month] = {
        income: Number(raw.income) || 0,
        expense: Number(raw.expense) || 0,
      };
    });
    const blocks = ledger.buildStreamBlocks(this.entries, summaries);
    // R4-R4 B02：月份分隔行的展示字段从**同月 overview 原始元值**派生精确文案
    // （¥＋千分位＋去整数尾零），不改 ledger.js 的 summaryText / entries / days 业务内容、排序、key、分页。
    // T2 07：日卡行 = 客户名 + 「分类 · 来源」；金额保持 decorateEntry 的 +/− 短金额口径。
    return (blocks || []).map(function (block) {
      if (block.type === 'month') {
        const raw = page.monthCache[block.month];
        const amountText = function (value) {
          if (!raw) return '—';
          const num = Number(value);
          return Number.isFinite(num) ? '¥' + money(num) : '—';
        };
        return Object.assign({}, block, {
          hasSummary: !!raw,
          expenseText: amountText(raw && raw.expense),
          incomeText: amountText(raw && raw.income),
        });
      }
      if (block.type !== 'day') return block;
      return Object.assign({}, block, {
        entries: (block.entries || []).map(rowViewOf),
      });
    });
  },

  /** JADE-02-A03-R2：UI-22 待确认小页 —— 最新一条 + 其余列表（entries 由 ledgerList pending 返回）。 */
  refreshPendingView() {
    if (!this.data.pendingView) return;
    const rows = (this.entries || []).map(pendingRowOf);
    this.setData({
      pendingLatest: rows.length ? rows[0] : null,
      pendingRest: rows.length > 1 ? rows.slice(1) : [],
      // D1：`pendingRest.length` 在 glass-easel 模板里恒假 —— 渲染条件改这个布尔（数组本身仍给 wx:for）。
      hasPendingRest: rows.length > 1,
    });
  },

  /** D1/D2：流水加载 / 空月文案的派生布尔（页数据数组 `.length` 在 glass-easel 模板不可靠）。 */
  dayFlags(loading, days) {
    const list = Array.isArray(days) ? days : (this.data.days || []);
    const busy = loading === undefined ? !!this.data.loading : !!loading;
    return {
      showDaysLoading: busy && list.length === 0,
      showDaysEmpty: !busy && list.length === 0,
    };
  },

  /** 尾巴文案：只剩"到最早可查月份"这一种（第 18 轮）；没到就空着 */
  endTextOf() {
    const tail = (this.streamMonths || [])[this.streamMonths.length - 1] || this.data.baseMonth;
    const earlier = ledger.shiftMonth(tail, -1);
    return ledger.monthOnOrAfter(earlier, CONFIG.ledger.earliestMonth) ? '' : '已到最早可查月份';
  },

  async loadAll() {
    const epoch = this.bookEpoch; // A05：切账本后本批响应作废
    this.setData(Object.assign(
      { loading: true, loadFailed: false, loadForbidden: false },
      this.dayFlags(true, this.data.days)
    ));
    try {
      const month = ledger.normalizeMonth(this.data.month);
      this.baseMonth = month;
      const results = await Promise.all([
        call('ledgerList', Object.assign({
          action: 'overview', schemaVersion: 2, contextToken: contextTokenOf(),
        }, this.bookField(), { month: month })),
        call('ledgerList', Object.assign({
          action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
        }, this.bookField(), {
          month: month,
          type: this.data.typeFilter,
          confirmState: this.serverConfirmState(),
          limit: CONFIG.ledger.pageSize,
        })),
        this.data.incomeScope === 'year'
          ? call('ledgerList', Object.assign({
            action: 'annualOverview', schemaVersion: 2, contextToken: contextTokenOf(),
          }, this.bookField(), { year: month.slice(0, 4) }))
          : Promise.resolve(null),
      ]);
      if (epoch !== this.bookEpoch) return; // A05：旧账本响应不落新账本
      const rawOverview = results[0] || {};
      const listData = results[1] || {};
      const annualData = results[2];
      this.entries = listData.list || [];
      this.streamMonths = [month];
      this.monthCache = {};
      this.monthCache[month] = rawOverview;
      this.monthOffsets = {}; // 第 19 轮 B19-3：列表重建 → 旧的偏移全部作废，渲染后重新量
      // 第 21 轮 B21-3：列表重建 → 空月续扫的两个游标也作废（新的尾巴 / 头部是另一个月了）
      this.appendWalkFrom = '';
      this.prependWalkFrom = '';
      const nextDays = this.buildBlocks();
      this.setData(Object.assign({
        loading: false,
        baseMonth: month,
        month: month,
        monthText: ledger.monthLabel(month),
        overview: overviewView(rawOverview, this.data.rankExpanded),
        days: nextDays,
        nextCursor: listData.nextCursor || '',
        hasMore: !!listData.hasMore,
        annualIncomeText: annualData ? money(annualData.income) : this.data.annualIncomeText,
        // R2b D2：本年结余也走「¥＋千分位」口径（与三卡一致；该值当前无可见入口，仅保留能力）。
        annualBalanceText: annualData ? '¥' + groupMoney(annualData.balance) : this.data.annualBalanceText,
        annualYear: annualData ? String(annualData.year || '') : this.data.annualYear,
        emptyText: this.data.confirmState === 'pending' ? '本月没有待确认账目' : '本月还没有流水',
        endText: this.endTextOf(),
      }, this.dayFlags(false, nextDays)));
      // R4-R4 B01：刷新后若固定条仍在（深滚状态），用新 overview 同步本月文案。
      if (this.monthBarShown) this.syncMonthBar(month);
      this.refreshPendingView();
      this.saveCache(rawOverview);
      this.scheduleMonthOffsets();
      this.restoreStreamScroll();
    } catch (err) {
      if (epoch !== this.bookEpoch) return; // A05：旧账本失败态不覆盖新账本
      // R3 第 10 项：失败 / 无权限态交给状态块，不再弹系统 toast
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED;
      this.setData(Object.assign({
        loading: false,
        loadFailed: !forbidden,
        loadForbidden: forbidden,
        overview: overviewView({}, this.data.rankExpanded),
      }, this.dayFlags(false, this.data.days)));
    }
  },

  async loadOverview() {
    const epoch = this.bookEpoch;
    try {
      const raw = await call('ledgerList', Object.assign({
        action: 'overview', schemaVersion: 2, contextToken: contextTokenOf(),
      }, this.bookField(), { month: this.data.month }));
      if (epoch !== this.bookEpoch) return;
      this.monthCache[this.data.month] = raw || {};
      this.setData({ overview: overviewView(raw || {}, this.data.rankExpanded) });
      const overviewDays = this.buildBlocks();
      // 分隔行的汇总数字跟着刷新
      this.setData(Object.assign({ days: overviewDays }, this.dayFlags(undefined, overviewDays)));
      this.saveCache(this.monthCache[this.data.baseMonth]);
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    }
  },

  /**
   * 第 25 轮 B25-5.3：**待确认一列内直接确认**（仅 admin；真拦截在云函数 confirmRecord）。
   * 入参 `recordId` = 流水行的 id（订单账）；成功后重拉当月（overview + list 一起联动）。
   */
  async onConfirmEntry(e) {
    const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
    const id = String(dataset.id || '');
    if (!id || !this.data.isAdmin || this.data.confirmingId) return;
    const confirmRes = await this.openDialog({
      title: '确认入账',
      message: '确认这笔记账已经到账 / 核对无误吗？',
      confirmText: '确认入账',
    });
    if (!confirmRes.confirm) return;
    this.setData({ confirmingId: id });
    try {
      await this.withJadeLoading('确认中', function () {
        return call('userList', { action: 'confirmRecord', recordId: id });
      });
      this.jadeToast('已确认入账', 'success');
      cache.markDirty('ledger');
      cache.markDirty('summary');
      await this.loadList(true);
      if (!this.data.pendingView) await this.loadOverview();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ confirmingId: '' });
    }
  },

  /** 静默取某月的 overview（表头 / 分隔行数字用）：同月不重复发；失败保持旧数字、不弹错 */
  async fetchMonthOverview(month, silent) {
    if (!month) return null;
    if (this.monthCache[month] || this.monthFetching[month]) return this.monthCache[month] || null;
    this.monthFetching[month] = true;
    const epoch = this.bookEpoch;
    try {
      const raw = await call('ledgerList', Object.assign({
        action: 'overview', schemaVersion: 2, contextToken: contextTokenOf(),
      }, this.bookField(), { month: month }));
      this.monthFetching[month] = false;
      if (epoch !== this.bookEpoch) return null; // A05：旧账本月份数字不写新账本
      this.monthCache[month] = raw || {};
      // 分隔行的汇总 + （如果表头正好在这个月）抬头统计卡一起更新
      const monthDays = this.buildBlocks();
      const patch = Object.assign({ days: monthDays }, this.dayFlags(undefined, monthDays));
      if (month === this.data.month) patch.overview = overviewView(this.monthCache[month], this.data.rankExpanded);
      // R4-R4 B01：固定条正停在这个月且此前显示 — 时，静默补齐后同一批刷新文案。
      if (this.monthBarShown && month === ledger.normalizeMonth(this.data.month)) {
        Object.assign(patch, this.monthBarPatch(month));
      }
      this.setData(patch);
      this.saveCache(this.monthCache[this.data.baseMonth]);
      return this.monthCache[month];
    } catch (err) {
      this.monthFetching[month] = false;
      if (!silent) this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
      return null; // 失败保持上一次的数字，不打断滚动
    }
  },

  async loadAnnualIncome(year) {
    const target = String(year || this.data.month.slice(0, 4));
    const epoch = this.bookEpoch;
    try {
      const data = await call('ledgerList', Object.assign({
        action: 'annualOverview', schemaVersion: 2, contextToken: contextTokenOf(),
      }, this.bookField(), { year: target }));
      if (epoch !== this.bookEpoch) return; // A05：切账本后旧年度结果丢掉
      // 切月 / 切年过程中返回的旧年份结果直接丢掉（表头已经不在那一年了）
      if (target !== this.data.month.slice(0, 4)) return;
      this.setData({
        annualIncomeText: money(data && data.income),
        // R2b D2：本年结余 = ¥＋千分位（能力保留，UI 已撤）
        annualBalanceText: '¥' + groupMoney(data && data.balance),
        annualYear: target,
      });
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    }
  },

  /**
   * 翻列表：
   *   · `reset === true` → **重建**成 `baseMonth` 那一月的第一页（筛选 / 待确认视图切换时用；回顶）；
   *   · `reset === false` → 翻**最旧那一月**（流水尾巴）的下一页（第 18 轮：列表是连续的一条）。
   */
  async loadList(reset) {
    if (this.data.loadingMore) return;
    const epoch = this.bookEpoch; // A05：旧账本分页不追加到新账本
    const month = reset ? this.data.baseMonth : (this.streamMonths[this.streamMonths.length - 1] || this.data.baseMonth);
    const cursor = reset ? '' : this.data.nextCursor;
    if (!reset && !cursor) return;
    this.setData({ loadingMore: true });
    const prefetchKey = reset ? '' : this.streamKey(month, cursor);
    const cachedPage = !reset && this.streamPrefetch && this.streamPrefetch.key === prefetchKey &&
      Date.now() - this.streamPrefetch.at < CONFIG.ledger.streamPrefetchMs ? this.streamPrefetch : null;
    try {
      const data = cachedPage ? cachedPage.listData : await call('ledgerList', Object.assign({
        action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
      }, this.bookField(), {
        month: month,
        type: this.data.typeFilter,
        confirmState: this.serverConfirmState(),
        cursor: cursor,
        limit: CONFIG.ledger.pageSize,
      }));
      if (epoch !== this.bookEpoch) return; // A05：晚到的旧账本页丢弃
      if (cachedPage) this.streamPrefetch = null;
      if (reset) {
        this.baseMonth = month;
        this.streamMonths = [month];
        this.monthOffsets = {}; // 第 19 轮 B19-3：同上（重建后由 scheduleMonthOffsets 重新量）
        this.appendWalkFrom = ''; // 第 21 轮 B21-3：同上（游标跟着重建的列表作废）
        this.prependWalkFrom = '';
      }
      this.entries = reset ? ledger.mergeEntries([], data.list || []) : ledger.mergeEntries(this.entries, data.list || []);
      const listDays = this.buildBlocks();
      this.setData(Object.assign({
        loadingMore: false,
        baseMonth: this.baseMonth,
        month: reset ? month : this.data.month,
        monthText: reset ? ledger.monthLabel(month) : this.data.monthText,
        days: listDays,
        nextCursor: data.nextCursor || '',
        hasMore: !!data.hasMore,
        endText: this.endTextOf(),
        emptyText: this.data.confirmState === 'pending' ? '本月没有待确认账目' : '本月还没有流水',
      }, this.dayFlags(this.data.loading, listDays)));
      this.refreshPendingView();
      if (reset) this.scheduleMonthOffsets();
      this.saveCache();
      if (reset) this.restoreStreamScroll();
    } catch (err) {
      if (epoch !== this.bookEpoch) return;
      this.setData({ loadingMore: false });
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    }
  },

  onRefresh() {
    cache.markDirty('ledger');
    this.loadAll();
  },

  /**
   * R5-D1：**页面级下拉刷新**（`summary.json enablePullDownRefresh`）——口径同订单页：
   * 刷新主体沿用旧 `onPullRefresh` 语义；无论成功/失败都在 finally 里恰一次 `wx.stopPullDownRefresh`。
   */
  async onPullDownRefresh() {
    try {
      await this.onPullRefresh();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  /**
   * 刷新主体（保留方法名：既有用例在调；R5 起由 `onPullDownRefresh` 驱动）。
   *   · 头部月 < 当前月 → `prependNextMonth()`（加载更新的月份，保留位置）；
   *   · 头部月 == 当前月 → 重置为当月标准视图（默认 = 已确认 + 待确认）并**回顶**。
   * ⚠️ 回顶/重置路径必须同时清零 `data.streamScrollTop` 与 `currentStreamTop`
   *    （`restoreStreamScroll` 读的是 data 字段，只清实例字段会把旧位置拉回）。
   */
  async onPullRefresh() {
    const head = (this.streamMonths && this.streamMonths[0]) || this.data.baseMonth;
    const current = ledger.currentMonth();
    if (head && head < current) {
      await this.prependNextMonth();
      return;
    }
    this.setData({ month: current, monthText: ledger.monthLabel(current), streamScrollTop: 0 });
    this.currentStreamTop = 0;
    this.baseMonth = current;
    await this.loadList(true);
  },

  onPreviousMonth() {
    this.changeMonth(ledger.shiftMonth(this.data.month, -1));
  },

  onNextMonth() {
    this.changeMonth(ledger.shiftMonth(this.data.month, 1));
  },

  onPickMonth(e) {
    this.changeMonth(e.detail.value);
  },

  changeMonth(value) {
    const month = ledger.normalizeMonth(value);
    if (month === this.data.month) return;
    // R5-D1：切月＝回顶 —— data 与实例字段同时清零，再显式滚到页顶（单次、无动画）。
    this.setData({ month: month, monthText: ledger.monthLabel(month), streamScrollTop: 0 });
    this.currentStreamTop = 0;
    if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    this.saveViewState();
    this.loadAll();
  },

  /**
   * R3 §2.11：类型筛选收进“收入 / 支出”两张卡 —— 点一张 = 只看该类型（服务端 type 参数）；
   * **再点同一张卡 = 取消回“全部”**；结余卡不可点。
   */
  onPickType(e) {
    const value = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.value) || '';
    if (value !== 'income' && value !== 'expense') return;
    const next = this.data.typeFilter === value ? 'all' : value;
    if (next === this.data.typeFilter) return;
    this.setData({ typeFilter: next });
    this.saveViewState();
    this.loadList(true);
  },

  onToggleRankBy() {
    this.setData({ rankBy: this.data.rankBy === 'category' ? 'store' : 'category' });
    this.saveViewState();
    this.loadOverview();
  },

  onToggleIncomeScope() {
    const incomeScope = this.data.incomeScope === 'year' ? 'month' : 'year';
    this.setData({ incomeScope: incomeScope });
    this.saveViewState();
    if (incomeScope === 'year' && this.data.annualYear !== this.data.month.slice(0, 4)) {
      this.loadAnnualIncome();
    }
  },

  onOpenAnnualStats() {
    wx.navigateTo({ url: '/pages/finance/ledger-stats/ledger-stats?year=' + this.data.month.slice(0, 4) });
  },

  onToggleRanking() {
    const expanded = !this.data.rankExpanded;
    this.setData({
      rankExpanded: expanded,
      'overview.visibleRanking': expanded ? this.data.overview.ranking : this.data.overview.ranking.slice(0, 3),
    });
    this.saveViewState();
  },

  onOpenPending() {
    if (this.data.pendingView) return;
    wx.navigateTo({ url: '/pages/finance/summary/summary?view=pending' });
  },

  onClosePending() {
    if (!this.data.pendingView) return;
    wx.navigateBack({
      delta: 1,
      fail: function () { wx.reLaunch({ url: '/pages/finance/summary/summary' }); },
    });
  },

  /** UI-22：最新卡「看订单」→ 订单详情。 */
  onOpenOrderFromPending(e) {
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!id) return;
    wx.navigateTo({ url: '/pages/staff/requests/detail?id=' + id });
  },

  /** UI-22：其余待确认 —— 有下一页就翻页，否则按连续月份继续往回想（只读）。 */
  onPendingMore() {
    if (this.data.loadingMore) return;
    if (this.data.hasMore) return this.loadList(false);
    return this.appendPreviousMonth();
  },

  /**
   * R5-D1：**页面滚动**（原 `onStreamScroll` 的页面坐标等价重建）：
   *   · 记下页面滚动量（返回恢复 / 存档用）；
   *   · `streamMoved` 门槛（B19-4）不变；
   *   · 距底 1 屏 → `prefetchStreamTail()`（只预取数据、不碰视图；内部按 key 去重）；
   *   · 距底 ≤50px → 翻页 / 追加上一月（闩锁：离开到底带 >100px 才重新武装）；
   *   · 滚动 ≤2px 且确实滚动过 → prepend 更新的月份（`appendBusy`/头部月守卫在方法内）；
   *   · 表头跟数据：喂“内容坐标滚动量”给 `headerMonthFor`（判定不变：最后一条 absTop ≤ 值+4）。
   * ⚠️ 本方法**不发 selectorQuery**：内容文档偏移/总高由 `applyMonthOffsets` 每次渲染后缓存。
   */
  onPageScroll(e) {
    const top = Math.max(0, Number(e && e.scrollTop) || 0);
    this.currentStreamTop = top;
    // 第 19 轮 B19-4：「确实滚动过」才允许上拉加载更新的月份
    if (top > (Number(CONFIG.ledger.streamMovedPx) || 0)) this.streamMoved = true;
    const H = Math.max(0, Number(this.windowHeight) || 0);
    const streamTopDoc = Number(this.streamTopDoc);
    const streamHeight = Number(this.streamContentHeight);
    if (H > 0 && isFinite(streamTopDoc) && isFinite(streamHeight) && streamHeight > 0) {
      const fromBottom = streamTopDoc + streamHeight - top - H;
      // 第 18 轮：距底 1 屏预取下一页 / 上一月
      if (fromBottom <= H) this.prefetchStreamTail();
      // 到底：翻页 / 追加（闩锁防同一屏反复触发；内部 loadingMore / appendBusy 仍是兜底）
      if (fromBottom <= PAGE_BOTTOM_THRESHOLD_PX) {
        if (this.bottomArmed) {
          this.bottomArmed = false;
          this.onStreamEnd();
        }
      } else if (fromBottom > PAGE_BOTTOM_REARM_PX) {
        this.bottomArmed = true;
      }
    }
    if (top <= PAGE_TOP_THRESHOLD_PX && this.streamMoved && !this.appendBusy) this.onStreamTop();
    // 第 19 轮 B19-3：表头跟视口（只 setData 文本/数字，不碰列表与滚动位置）——
    // offsets 已按「分隔行触到导航下沿所需的页面滚动量」换算，这里直接喂页面滚动量（判定不变）。
    const header = this.headerMonthFor(top);
    if (header && header !== this.data.month) this.applyHeaderMonth(header);
    // R4-R4 B01：期间行触到导航下沿 → 原位接替为固定月统计条；反滚恢复（2px 回差，只读写缓存值）。
    this.updateMonthBar(top);
  },

  /**
   * 滑到底（`bindscrolltolower`，第 18 轮 B18-1 #8）只做两件事：
   *   · 本页（最旧那一月）还有下一页 → 翻下一页；
   *   · 翻完了 → **追加上一月**（append，不 reset、不跳顶、不切标题）。
   */
  onStreamEnd() {
    if (this.data.hasMore) return this.loadList(false);
    return this.appendPreviousMonth();
  },

  /** 预取 key：月份 + 三个筛选维度（分页再加游标） */
  streamKey(month, cursor) {
    return monthKey(month, this.data.typeFilter, this.serverConfirmState(), this.data.rankBy) +
      '|book:' + (this.activeBookId || 'work') + '|' + (cursor || '');
  },

  /**
   * 取某个月的"整页数据"（overview + list 第一页）—— 追加/预取共用。
   * `silent` = 预取：失败不弹 toast（后台动作，不该打扰用户）；两个请求都成功才返回。
   */
  async fetchStreamMonth(month, silent) {
    const epoch = this.bookEpoch;
    try {
      const results = await Promise.all([
        call('ledgerList', Object.assign({
          action: 'overview', schemaVersion: 2, contextToken: contextTokenOf(),
        }, this.bookField(), { month: month })),
        call('ledgerList', Object.assign({
          action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
        }, this.bookField(), {
          month: month,
          type: this.data.typeFilter,
          confirmState: this.serverConfirmState(),
          limit: CONFIG.ledger.pageSize,
        })),
      ]);
      if (epoch !== this.bookEpoch) return null; // A05：切账本后旧月整页作废
      return { overviewRaw: results[0] || {}, listData: results[1] || {} };
    } catch (err) {
      if (!silent) this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
      return null;
    }
  },

  /**
   * 第 21 轮 B21-3：一个月是不是**空月** —— 该月 overview 的 `income / expense / pendingCount`
   * **全为 0** 才算（按 overview 判，**不按当前筛选后的列表判** —— 否则"有账但被筛空"的月份会被误跳）。
   * ⚠️ 取不到数据（null）不是空月：调用方遇到 null 会**保持现状**，绝不当成空月往下跳。
   */
  isEmptyMonth(raw) {
    if (!raw) return false;
    return !(Number(raw.income) > 0) && !(Number(raw.expense) > 0) && !(Number(raw.pendingCount) > 0);
  },

  /** 第 21 轮 B21-3：单次触发最多连取几个月（防连点）—— 配置缺失按 12 兜底 */
  emptyMonthWalkMax() {
    const value = Number(CONFIG.ledger.emptyMonthWalkMax);
    return value > 0 ? value : 12;
  },

  /**
   * 第 21 轮 B21-3：**续扫游标** —— 空月连扫撞到 `emptyMonthWalkMax` 时，把"下一次该从哪个月接着扫"
   * 记在页面实例上（`appendWalkFrom` / `prependWalkFrom`），下一次触底 / 上拉**从这里继续**；
   * 否则每次都从尾巴（或头）重走，连续空月超过 12 个就会永远停在原地。
   * 成功 append / prepend、到地板 / 到顶、以及列表 reset（loadAll / loadList(true)）都会清掉游标。
   */
  walkResumeFrom(name, fallback, isValid) {
    const value = String(this[name] || '');
    if (value && isValid(value)) return value;
    if (value) this[name] = '';
    return fallback;
  },

  /** 某个预取 key 是否已有缓存 / 刚失败 / 正在飞（30s 内都不重复发） */
  prefetchBlocked(key) {
    const ttl = CONFIG.ledger.streamPrefetchMs;
    const now = Date.now();
    const cached = this.streamPrefetch;
    const failed = this.streamPrefetchFail;
    return (cached && cached.key === key && now - cached.at < ttl) ||
      (failed && failed.key === key && now - failed.at < ttl) ||
      this.streamPrefetchPending === key;
  },

  /**
   * 第 21 轮 B21-3：取某个月的整页数据（overview + list 首页）—— **先吃 30s 预取缓存**，没有才发请求。
   * 返回 null = 取数失败（调用方保持现状：不 setData 列表、不往下跳）。
   */
  async takeStreamMonth(month) {
    const key = this.streamKey(month, '');
    const cached = this.streamPrefetch;
    if (cached && cached.key === key && Date.now() - cached.at < CONFIG.ledger.streamPrefetchMs) {
      this.streamPrefetch = null;
      return { overviewRaw: cached.overviewRaw, listData: cached.listData };
    }
    return this.fetchStreamMonth(month, false);
  },

  /**
   * 预取尾巴（第 18 轮 B18-1 #8：**只预取数据，绝不碰视图**）：
   *   · 尾巴月还有下一页 → 预取该月下一页（key 带游标）；
   *   · 否则 → 预取**往回第一个有数据的月份**的整页数据（第 21 轮 B21-3：按同一规则**跳过空月**，
   *     预取缓存直接命中 `appendPreviousMonth` 循环的落点月）。
   * 30s 过期；同一个 key 不重复发；失败静默（同一个 key 在有效期内也不再重试）。
   */
  async prefetchStreamTail() {
    const tail = this.streamMonths[this.streamMonths.length - 1] || this.data.baseMonth;
    if (!tail) return;
    const byPage = !!this.data.hasMore && !!this.data.nextCursor;
    if (byPage) {
      const key = this.streamKey(tail, this.data.nextCursor);
      if (this.prefetchBlocked(key)) return;
      const epoch = this.bookEpoch;
      this.streamPrefetchPending = key;
      try {
        const data = await call('ledgerList', Object.assign({
          action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
        }, this.bookField(), {
          month: tail,
          type: this.data.typeFilter,
          confirmState: this.serverConfirmState(),
          cursor: this.data.nextCursor,
          limit: CONFIG.ledger.pageSize,
        }));
        if (epoch !== this.bookEpoch) return;
        this.streamPrefetch = { key: key, at: Date.now(), listData: data || {} };
      } catch (err) {
        if (epoch !== this.bookEpoch) return;
        this.streamPrefetchFail = { key: key, at: Date.now() };
      } finally {
        this.streamPrefetchPending = '';
      }
      return;
    }
    // 第 21 轮 B21-3：整月预取 —— 跳过空月，落到第一个有数据的月份（或地板 / 连取上限）
    let target = ledger.shiftMonth(tail, -1);
    let steps = 0;
    while (ledger.monthOnOrAfter(target, CONFIG.ledger.earliestMonth) && steps < this.emptyMonthWalkMax()) {
      steps += 1;
      const key = this.streamKey(target, '');
      if (this.prefetchBlocked(key)) return; // 该月已有缓存 / 刚失败 / 在飞 → 不再重复发
      this.streamPrefetchPending = key;
      let data = null;
      try {
        data = await this.fetchStreamMonth(target, true);
      } finally {
        this.streamPrefetchPending = '';
      }
      if (!data) {
        this.streamPrefetchFail = { key: key, at: Date.now() };
        return;
      }
      if (!this.isEmptyMonth(data.overviewRaw)) {
        this.streamPrefetch = { key: key, at: Date.now(), overviewRaw: data.overviewRaw, listData: data.listData };
        return;
      }
      target = ledger.shiftMonth(target, -1);
    }
  },

  /**
   * 追加上一月（第 18 轮 B18-1 #1：**append，不 reset、不跳顶、不切标题**；
   * **第 21 轮 B21-3：跳过空月** —— 空月不渲染、继续往回取，直到有数据的月份或地板）。
   *   · 空月判定见 `isEmptyMonth`（按 overview，不按筛选后的列表 —— 有账但被筛空的月份不许跳）；
   *   · 到 `CONFIG.ledger.earliestMonth` 就**不再请求**（尾部显示「已到最早可查月份」）；
   *   · 单次触发最多连取 `emptyMonthWalkMax` 个月（防连点）；
   *   · 命中预取缓存就直接用，否则现取；**失败保持现状**（不 setData 列表、不弹错打断滚动）；
   *   · 追加成功后：`entries` 只增、`days` 重建（分块）、`month/monthText/overview` **一律不动** ——
   *     表头由视口位置（第 19 轮 B19-3 的 `measureMonthOffsets` + `headerMonthFor`）决定，不在这里切。
   */
  async appendPreviousMonth() {
    if (this.appendBusy) return;
    const epoch = this.bookEpoch; // A05：切账本后旧月扫描作废
    const tail = this.streamMonths[this.streamMonths.length - 1] || this.data.baseMonth;
    const floor = CONFIG.ledger.earliestMonth;
    // 续扫游标：上次撞"单次上限"停下的月份（必须 ≥ 地板、且比尾巴旧，否则丢弃重算）
    let target = this.walkResumeFrom('appendWalkFrom', ledger.shiftMonth(tail, -1), function (month) {
      return ledger.monthOnOrAfter(month, floor) && month < tail;
    });
    if (!ledger.monthOnOrAfter(target, floor)) {
      // 到地板：不请求，尾巴文案已经在 endTextOf() 里给好了
      this.appendWalkFrom = '';
      if (this.data.endText !== '已到最早可查月份') this.setData({ endText: '已到最早可查月份' });
      return;
    }
    this.appendBusy = true;
    this.setData({ loadingMore: true });
    let data = null;
    let steps = 0;
    let failed = false;
    try {
      while (
        ledger.monthOnOrAfter(target, floor) &&
        steps < this.emptyMonthWalkMax()
      ) {
        steps += 1;
        data = await this.takeStreamMonth(target);
        if (!data) { failed = true; break; } // 取数失败：保持现状（不 append、不往下跳）
        if (!this.isEmptyMonth(data.overviewRaw)) break;
        data = null; // 空月：不渲染，继续往回
        target = ledger.shiftMonth(target, -1);
      }
    } finally {
      this.appendBusy = false;
      if (epoch === this.bookEpoch) this.setData({ loadingMore: false });
    }
    if (epoch !== this.bookEpoch) return; // A05：旧账本续扫结果丢弃
    if (!data) {
      // 撞"单次上限"：记下游标，下一次触底从这儿继续；到地板才给文案（上限截断不谎报地板）
      if (!failed && ledger.monthOnOrAfter(target, floor)) this.appendWalkFrom = target;
      else this.appendWalkFrom = '';
      if (!ledger.monthOnOrAfter(target, floor) &&
        this.data.endText !== '已到最早可查月份') {
        this.setData({ endText: '已到最早可查月份' });
      }
      return;
    }
    this.appendWalkFrom = ''; // 成功落到有数据的月份：游标用尽

    const listData = data.listData || {};
    this.entries = ledger.mergeEntries(this.entries, listData.list || []);
    this.streamMonths = this.streamMonths.concat([target]);
    this.monthCache[target] = data.overviewRaw || {};
    const appendDays = this.buildBlocks();
    this.setData(Object.assign({
      days: appendDays, // 只增行；scrollTop / month / monthText 都不动
      nextCursor: listData.nextCursor || '',
      hasMore: !!listData.hasMore,
      endText: this.endTextOf(),
    }, this.dayFlags(undefined, appendDays)));
    this.scheduleMonthOffsets(); // 新的分隔行也要重新量偏移
    this.saveCache(this.monthCache[this.data.baseMonth]);
  },

  /**
   * 上拉到底（第 19 轮 B19-4 `bindscrolltoupper`）：加载**更新的月份**（prepend 到最上面）。
   *   · 真没滚动过（刚进页面）不触发 —— 否则一进来就往回跳；
   *   · 已经是最新月 → 什么都不做（第 25 轮 B25-5.6 删掉到顶提示；刷新改下拉球）；
   *   · 否则走 `prependNextMonth()`（取数 + 保位置）。
   */
  onStreamTop() {
    if (this.appendBusy) return;
    if (!this.streamMoved) return;
    const head = this.streamMonths[0] || this.data.baseMonth;
    if (!head || head >= ledger.currentMonth()) return;
    return this.prependNextMonth();
  },

  /**
   * 加载**更新的月份**（第 19 轮 B19-4）：prepend 到列表最上面 + **屏幕坐标闭环**把视图拉回来（视图不跳）。
   *   ① 目标 = 头部月的下一月；**第 21 轮 B21-3：跳过空月**（空月不渲染、继续往上取），
   *      上界 = 当前真实月（到顶若全是空月 → 不再提示），单次最多连取 `emptyMonthWalkMax` 个；
   *   ② 取数沿用 `fetchStreamMonth`（overview + list 首页，两个都成功才算；失败保持现状）；
   *   ③ `mergeEntries` 负责去重 / 倒序，重建 blocks；
   *   ④ **锚定 = 屏幕坐标闭环**（微补丁 2 / U-23）：prepend 前记下"视口里第一个可见的分隔行"的屏幕 top，
   *      prepend 后量**同一个元素**（下标按插入行数平移），把差值补进 `streamScrollTop`，最多补 2 次。
   *      ⚠️ 作废：微补丁 1 那版"按末尾哨兵底边的高度差平移" —— 差值里会混进抬头卡换月的高度变化（+92.3px）
   *      与 `loadingMore` 占位行的出现/消失（~21px），实测仍差 113.5px（`docs/80` §四十五）。
   *   ⚠️ R3 第 3 项：折叠已退场 —— 锚定只剩“屏幕坐标闭环”本身，不再需要抑制窗。
   */
  async prependNextMonth() {
    if (this.appendBusy) return;
    const epoch = this.bookEpoch; // A05：切账本后旧月扫描作废
    const head = this.streamMonths[0] || this.data.baseMonth;
    const nowMonth = ledger.currentMonth();
    // 续扫游标：上次撞"单次上限"停下的月份（必须 ≤ 当前真实月、且比头部新，否则丢弃重算）
    let target = this.walkResumeFrom('prependWalkFrom', ledger.shiftMonth(head, 1), function (month) {
      return month <= nowMonth && month > head;
    });
    if (!head || target > nowMonth) {
      this.prependWalkFrom = '';
      return;
    }
    this.appendBusy = true;
    this.setData({ loadingMore: true });
    const anchor = await this.captureAnchor(); // U-23：prepend 前先把"屏幕锚点"记下来
    let data = null;
    let steps = 0;
    let failed = false;
    try {
      // 第 21 轮 B21-3：跳过空月（空月不渲染、继续往上），上界 = 当前真实月 / 连取上限
      while (target <= nowMonth && steps < this.emptyMonthWalkMax()) {
        steps += 1;
        data = await this.fetchStreamMonth(target, false);
        if (!data) { failed = true; break; } // 失败：列表与位置原样不动
        if (!this.isEmptyMonth(data.overviewRaw)) break;
        data = null;
        target = ledger.shiftMonth(target, 1);
      }
    } finally {
      this.appendBusy = false;
      if (epoch === this.bookEpoch) this.setData({ loadingMore: false });
    }
    if (epoch !== this.bookEpoch) return; // A05：旧账本续扫结果丢弃
    if (!data) {
      // 撞"单次上限"：记下游标，下一次上拉从这儿继续（第 25 轮起不再出到顶提示）
      if (!failed && target <= nowMonth) this.prependWalkFrom = target;
      else this.prependWalkFrom = '';
      return; // 失败 / 全是空月 / 到顶：列表与位置原样不动
    }
    this.prependWalkFrom = ''; // 成功落到有数据的月份：游标用尽
    this.entries = ledger.mergeEntries(this.entries, (data.listData || {}).list || []);
    this.streamMonths = [target].concat(this.streamMonths || []);
    this.monthCache[target] = data.overviewRaw || {};
    const prependDays = this.buildBlocks();
    this.setData(Object.assign({ days: prependDays, endText: this.endTextOf() }, this.dayFlags(undefined, prependDays)));
    this.scheduleMonthOffsets();
    this.saveCache(this.monthCache[this.data.baseMonth]);
    // U-23：闭环校正（内部负责 "先 −1 再 +1"），返回值带 rounds / delta / ok 供汇报
    return this.anchorLoop(anchor);
  },

  /**
   * 把表头切到某月：**只 setData 文本/数字字段**（`month` / `monthText` / `overview`）。
   * 数字优先用缓存；没缓存就静默补一次（失败保持上一次的数字）。
   * 收入口径选的是"年"且跨了年时，顺带把年度收入也静默补上。
   */
  applyHeaderMonth(month) {
    const cached = this.monthCache[month];
    const patch = { month: month, monthText: ledger.monthLabel(month) };
    if (cached) patch.overview = overviewView(cached, this.data.rankExpanded);
    // R4-R4 B01：视口进入相邻月份时，固定条的月份与两项金额同一次 setData 更新。
    if (this.monthBarShown) Object.assign(patch, this.monthBarPatch(month));
    this.setData(patch); // ⚠️ 不含 days / streamScrollTop
    if (!cached) this.fetchMonthOverview(month, true);
    if (this.data.incomeScope === 'year' && month.slice(0, 4) !== this.data.annualYear) {
      this.loadAnnualIncome(month.slice(0, 4));
    }
    this.saveViewState();
  },

  /**
   * R3 第 8 项：**单击**流水行 → 账目详情（tap-feedback 的 activate）。
   * 旧的“同一条 350ms 内第二次才进入”双击口径退场。
   */
  onEntryTap(e) {
    const id = String(e.currentTarget.dataset.id || '');
    const source = String(e.currentTarget.dataset.source || '');
    if (!id || !source) return;
    // A05：详情页按同一账本校验（服务端跨账本 NOT_FOUND）。
    const extra = this.activeBookId ? '&bookId=' + encodeURIComponent(this.activeBookId) : '';
    wx.navigateTo({
      url: '/pages/finance/ledger-detail/ledger-detail?source=' + source + '&id=' + id + extra,
    });
  },

  /** 从当前渲染块里找回一条账（长按删除要用它的用途与金额文案；装饰后的字段才是展示口径） */
  findStreamEntry(id, source) {
    const rows = this.data.days || [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const list = rows[rowIndex].entries || [];
      for (let index = 0; index < list.length; index += 1) {
        const entry = list[index] || {};
        if (String(entry.id) === id && String(entry.source) === source) return entry;
      }
    }
    return null;
  },

  /**
   * 第 20 轮 B20-3：流水明细行**长按删除**（需求方 2026-10-02："长按账单可删除"）。
   *   · 二次确认带**金额 + 用途**；确认键是「删除」（红色走 THEME，页面不写死色值）；
   *   · 取消 / 弹窗失败 → **一个请求都不发**；
   *   · 确认后走 `ledgerList.remove`（软删除；角色 admin / finance 由云函数判，前端删除入口不设防）；
   *   · 成功后**重拉当月**（overview + list → 合计 / 排行 / 日卡一起联动）并 toast「已删除」；
   *     失败 toast 原文、列表保持不动（不硬删本地行）。
   */
  async onEntryLongPress(e) {
    const id = String(e.currentTarget.dataset.id || '');
    const source = String(e.currentTarget.dataset.source || '');
    if (!id || !source || this.removing) return;
    const entry = this.findStreamEntry(id, source);
    if (!entry) return;
    if (source === 'oil_record' && entry.request_id) {
      this.jadeToast('请从原订单办理作废冲账', 'info');
      return;
    }
    if (entry.source_type === 'debt_settlement') {
      this.jadeToast('回款不可直接删除，请更正回款金额', 'info');
      return;
    }
    // A05 BOOK-04：用券附属账不可单独删除（COUPON-VOID 未定；服务端同样 FORBIDDEN 兜底）。
    if (entry.source_type === 'coupon') {
      this.jadeToast('用券附属账目不可单独删除', 'info');
      return;
    }
    // 弹窗不是 T2 可见面：金额用「符号＋¥＋千分位」说清楚，避免只读行内的无 ¥ 口径。
    // R3 第 10 项：删除走 danger 确认层（白卡 + 红警示块 + 先不操作 / 删除）。
    const deleteAmount = (entry && entry.amount !== undefined && entry.amount !== null)
      ? ((entry.direction === 'expense' ? '−' : '+') + '¥' + groupMoney(entry.amount))
      : (entry.amountText || '');
    const res = await this.openDialog({
      danger: true,
      title: '确认删除这笔账？',
      subject: (entry.category_text || '这笔账') + ' ' + deleteAmount,
      message: '删除后不再计入合计，记录会保留可追溯。',
      confirmText: '删除',
      cancelText: '先不操作',
    });
    if (!res || !res.confirm) return; // 取消：不发请求
    this.removing = true;
    try {
      const self = this;
      if (!this._removeIds) this._removeIds = {};
      const removeKey = source + ':' + id;
      if (!this._removeIds[removeKey]) this._removeIds[removeKey] = ledger.newRequestId('ledgerdel');
      await this.withJadeLoading('删除中', function () {
        return call('ledgerList', Object.assign({
          action: 'remove', schemaVersion: 2, contextToken: contextTokenOf(),
        }, self.bookField(), {
          source: source, id: id,
          clientRequestId: self._removeIds[removeKey],
        }));
      });
      delete this._removeIds[removeKey];
      this.jadeToast('已删除', 'success');
      cache.markDirty('ledger');
      this.loadAll(); // 重拉当月：overview + list（表头 / 分隔行 / 日卡 / 排行全部重算）
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.removing = false;
    }
  },

  /** R3 第 10 项：账面流水 / 待确认状态块动作 —— 失败重载 / 无权限回本角色落地页 */
  onStreamStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(this.data.navRole || CONFIG.ROLE.FINANCE) });
      return;
    }
    this.onRefresh();
  },

  onAddEntry() {
    // A05-D4：有当前账本时把 bookId（＋名称）显式带给记一笔；老上下文保持原 URL 兼容。
    let url = '/pages/finance/ledger-detail/ledger-detail?mode=add';
    if (this.activeBookId) {
      url += '&bookId=' + encodeURIComponent(this.activeBookId) +
        '&bookName=' + encodeURIComponent(this.activeBookName || '手工账本');
    }
    wx.navigateTo({ url: url });
  },

  restoreStreamScroll() {
    const top = Math.max(0, Number(this.data.streamScrollTop) || 0);
    if (!top) return;
    const page = this;
    // R4-D5 口径（不许回退）：恢复位置只写一次。R5-D1：改成页面级 —— 单次 `wx.pageScrollTo`
    // （`typeof` 守卫；nextTick 等首帧渲染落地，避免内容还没排开时被截断）。
    const run = function () {
      page.currentStreamTop = top;
      if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop: top, duration: 0 });
    };
    if (typeof wx.nextTick === 'function') wx.nextTick(run);
    else setTimeout(run, 0);
  },

  saveViewState() {
    if (this.data.pendingView) return; // UI-22 独立小页不污染账面页会话
    const top = Math.max(0, Number(this.currentStreamTop === undefined
      ? this.data.streamScrollTop : this.currentStreamTop) || 0);
    session.write(VIEW_ROUTE, Object.assign(
      session.pick(this, VIEW_FIELDS),
      { streamScrollTop: top }
    ));
  },

  onHide() {
    this.saveViewState();
  },

  onUnload() {
    this.saveViewState();
  },
})));
