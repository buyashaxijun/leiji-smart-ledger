# 技术方案（含数据模型与云函数契约）

## 2026-12-21 会员、提醒和账务更新

- `premium` 显示初级会员，`supreme` 显示高级会员。存量订阅按等级代码映射，历史数据不改写。固定时长与两条发货路径见[会员契约](ui-redesign/v2/api-contracts.md#会员商品)。
- `payment_orders` 通过 `term` 区分月卡、季卡和年卡。发货更新 `membershipEndsAt`，订阅保存 `lastOrderId`。会员提醒按当前订单领取，续费后跳过旧订单。配置见[支付清单](migration/r10-payment-checklist.md)。
- `oilRecord.mySummary` 可选布尔字段 `includeOilEstimate`。仅在请求时附带本人同租户余量摘要。估算失败不改变欠款计算。个人用油页和申报页均展示估算，低油订阅暂不开放。
- 结清按欠款修订号区分回款，关联订单和结清主账禁止通用删除。单客汇总限制租户和客户，满 1000 组时分页重算。见[R10 任务书](../tasks/r10-ledger-payment-20261220.md)。

> **AE-X01 本地交接登记（2026-11-03）**：X01本地复验报告（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/report.md`）完成联合候选、48个产品ID谱系、25条命令和双selfcheck；507源内容摘要`05b5ec30…`，产品源码改动0，仅A01键盘测试夹具适配已接收A02页面。X01-R1后命令全绿，`AE-X01-XR01`关闭为本地测试迁移。部署包/配置矩阵和真机路线见交接（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/deployment-config-matrix.json`）/路线（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/device-handoff.md`）。真实云、部署MATCH、真实短信/HMAC/条款、微信W、Android/iPhone和独立C仍未验；用户预览`PENDING_USER`。本条仅登记本地实现与交接，不是生产放行。

> **AE-20261029-v1 账号入口增量（2026-10-29）**：需求方确认[身份记忆、统一注册与账号安全计划](../tasks/account-entry-20261029/implementation-plan.md)，[准确接口](../tasks/account-entry-20261029/api-contracts.md)扩展现有authAccount：普通用户名密码注册、三方式新用户统一必填用户名密码资料、账号级口令和改密换绑。保留onboardingRevision=1，新增注册完成闸门；旧账号不强制重注册，不按昵称授权。替换R4无独立注册入口等明确冲突项，其余权限/资料/可信来源约束保留。本轮仅X00规范与交接，[准确写集](../tasks/account-entry-20261029/file-ownership.json)源码锁关闭；A完整前端/B后端按六包顺序由需求方转交。旧C仍用户停止/未接收，不冒用旧签名或称本轮独审通过。当前状态只看76，未实施/部署/云写。

> **R4候选技术增量（2026-10-23）**：[独立认证与资料契约](ui-redesign/v2.1/r4/auth-contract.md)。新loginOrRegister支持phoneCode/wechat，未知账号仅创建基础账号；entry验证码与旧用途隔离。nextStep由服务端裁定，客户/老板资料分别完成；凭证、共用联系资料、客户服务资料、老板代理显示名分区写入。代理名称仅有效老板可改，财务禁止；既有合法经营身份兼容保留。旧API及R3签名原件不改；新C-S与X接收前不得实现。准确[写集](../tasks/jade-v2-1/r4/file-ownership.json)、[40项验收](ui-redesign/v2.1/r4/numeric-acceptance.md)。本次无生产/云变更，实时状态只76。

> **R3技术增量登记（2026-10-19）**：[认证候选契约](ui-redesign/v2.1/r3/auth-contract.md)将有效上下文与设备保持登录状态分离，并新增用途隔离的短信登录。只有取得服务端有效上下文才能进入；旧“保持登录失败一律停留登录页”在R3范围内失效。新契约须C-R3-S签明新SHA及X接收后实施；10分钟/2小时/滑动12小时、撤销、身份与租户检查不变。先按[云端核验单](ui-redesign/v2.1/r3/cloud-checklist.md)确认当前失败原因；历史缺集合不作为当前事实。腾讯云短信配置/费用、云写及部署各自授权。下方签字只覆盖原版本，不放行R3或撤销容量P1扩线。

> **技术增量登记 · JADE-V2.1-R2-20261015**：[R2认证契约](ui-redesign/v2.1/r2/auth-contract.md)正式作为本技术总纲的候选扩展，尚须新C-S独立核对及X接收才可实施。refreshContext同身份取短上下文，新增明确的sessionExpiresAt/contextExpiresAt（Unix毫秒），普通恢复不调用switchIdentity、不提高authVersion；旧API-A2该恢复路径由此替换。TTL、显式切身份、撤权、业务写不自动重放、浏览限制不变。[页面](ui-redesign/v2.1/r2/patch-spec.md)、[30项验收](ui-redesign/v2.1/r2/numeric-acceptance.md)、[写集](../tasks/jade-v2-1/r2/file-ownership.json)。本轮无生产/云变更；下方历史“待审/未实施/放行”只对应其当时批次，实时阶段见76。

> **安全修订登记 · C01S-R1-20261014**：基础JADE-V2.1-P00-20261013不重开。接收C01-S的S-03阻断，采用独立revokeSecret/revokeSecretHash及仅撤销outbox；补非空可信微信上下文、createdAt+24h未激活失效、securityVersion撤kind=session/context、API-X索引语义及B01三项证据条件。准确协议/字段/边界以[API-A/X](ui-redesign/v2.1/api-contracts.md)为准；修订证据（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/report.md`）。只修规范，待C对新SHA复审及X核对，尚未签发B01；未建集合/索引、未实施或部署。

> **技术版本登记 · JADE-V2.1-P00-20261013**：本技术总入口正式纳入[补丁接口](ui-redesign/v2.1/api-contracts.md)、[页面与美术补丁](ui-redesign/v2.1/patch-spec.md)、[58项数值验收](ui-redesign/v2.1/numeric-acceptance.md)。覆盖续登录/微信注册/绑定、成员同步、个人资料/代理名/公开邮箱、账单更正与不可变导出快照。新增集合account_device_grants、ledger_amendments、ledger_revisions仅为服务端计划登记，尚未创建/部署。C01-S未审不得实施续登录；本P00无生产变更，旧未覆盖契约保持。

> **技术版本登记 · JADE-V2.0（2026-10-09）**：本技术总入口将新增/替代契约正式登记到[DEV](ui-redesign/development-plan.md)、[完整API字段与兼容](ui-redesign/v2/api-contracts.md)、[44页映射](ui-redesign/v2/page-catalog.md)及[数值验收](ui-redesign/v2/numeric-acceptance.md)。它们是本文件V2规范组成部分，不是并列另一技术准绳。财务经营扩权但禁角色/代理；新增sales；身份与凭证分离；消费=实收+原始欠款+券；券不写paid_amount；多账本、私有备忘按V2。下文JADE-1.x及旧角色/路由/字段为历史实现说明，冲突处以V2为准；未覆盖订单/限额/审批保持。此登记不证明新增功能已实现/部署；上线仍需任务与证据。

> **计划契约扩展（JADE-1.0，未实现/未部署）**：墨玉改版 [开发计划](ui-redesign/development-plan.md) DEV-02至08锁定新页面映射、statistics、staffNote/staff_notes、财务旧接口收口与超管预留；已确认消费口径为有效已确认订单 `paid_amount + debt_amount`，回款不重复消费。旧金额接口仍为元，新统计金额为整数分 `*Cents`。后续由X按任务将已实现契约登记进本文，不能把计划当成当前能力；既有订单/确认/限额/代理审批规则不变。新分工A完整前端/B后端/C独立审查，本文规范维护归X。
> **首轮执行补充（JADE-1.1，2026-10-04，仍未实现/未部署）**：[首轮计划](ui-redesign/round-01-plan.md)补`oilRequest.listMine`本人进度分页；当前旧`list`本人分支仍最多20条。旧`ok`信封保持，新statistics/staffNote的`code`信封由前端适配，不能误称现有cloud.js已支持。需求方确认终止权限保持admin+finance，确认入账不扩大；正文既有契约不因计划自动改变。

> 本文是**写代码前必须先定下来的东西**。字段和接口定死了，后面才不会返工。
> 与 `00-plan-overview.md`（总纲）、`20-risk-compliance.md`（风险）配套阅读。

---

## 一、命名与目录规范（全项目统一，不许例外）

### 1.1 命名约定

| 对象 | 规范 | 示例 |
| --- | --- | --- |
| 页面目录 / 组件目录 | `kebab-case` | `pages/user/home/` |
| 页面内文件 | 与目录同名 | `home.js / home.wxml / home.wxss / home.json` |
| 云函数目录 | `camelCase` | `cloudfunctions/userList/` |
| JS 变量、函数 | `camelCase` | `oilRecordList`、`getUserByOpenid` |
| JS 常量 | `UPPER_SNAKE_CASE` | `ROLE`、`COLLECTION` |
| 数据库集合名 | `snake_case` 复数 | `oil_records` |
| 数据库字段 | `snake_case` | `created_at`、`owner_openid` |
| 布尔字段 | `is_` / `has_` 前缀 | `is_active` |
| **图片 / 静态资源** | **全小写 + 连字符**（禁中文/空格/括号/下划线/`@2x`） | `images/nav/home-active.png` |

> **为什么数据库用 snake_case、JS 用 camelCase**：JS 社区习惯前者，数据库字段习惯后者，
> 各守各的规矩，读代码时不用猜。**关键是"选一个并全项目执行"，不要混着来。**

### 1.2 目录结构

```
miniprogram-7/
├─ app.js / app.json / app.wxss
├─ utils/
│  ├─ config.js        全局配置（唯一的"改配置入口"）
│  ├─ cloud.js         云函数调用封装
│  └─ format.js        日期/数字格式化
├─ pages/
│  ├─ index/           入口分流页（按角色跳转）
│  ├─ workbench/       ⚠️ 已废弃（需求方 2026-09-28：不做工作台）；文件保留、不挂入口
│  ├─ register/        用户注册
│  ├─ user/home/       用户首页（用油提示）
│  ├─ user/service/    了解我们（原服务明细，已降级为介绍位）
│  ├─ user/request/    补油申报（客户提交 + 看进度）
│  ├─ finance/summary/ 账面（财务 + 老板共用）
│  ├─ staff/schedule/  工作人员排班
│  ├─ staff/requests/  受理申报单（staff / admin 同一个页面）
│  ├─ staff/record/    完成并记账（加油量 / 收款 / 欠款）
│  └─ admin/users/     后台明细（用户管理）
├─ cloudfunctions/
│  ├─ login/           登录 / 注册（写 users 集合）
│  ├─ oilRecord/       用油记录与提示（用户侧）
│  ├─ oilRequest/      补油申报单（创建 / 查询 / 状态流转）
│  ├─ shiftList/       排班（员工查自己的；管理员查全部 / 新增，含冲突校验）
│  ├─ serviceList/     服务明细（只读，无任何写动作）
│  └─ userList/        后台用户列表与汇总（管理端）
└─ docs/               规范文档
```

### 1.3 三条代码纪律

1. **不在业务代码里硬编码字符串**：集合名、角色值、阈值全部走 `utils/config.js`。
2. **前端不做权限判断**：前端只负责"隐藏按钮"，真正的拦截必须在云函数。
3. **每个云函数返回同一种格式**：`{ ok, data }` 或 `{ ok:false, code, message }`。

---

### 1.4 图片资源命名规范

**为什么单独写一节**：图片是唯一"不进代码、却进仓库"的东西。
命名一乱（中文名、`(1)`、`@2x`、空格），真机上最难排查 —— 报错只说"文件找不到"，不说哪个文件。

**目录**：

```
images/
  ├─ nav/      底部导航图标
  ├─ empty/    空态插图（暂无）
  └─ logo/     品牌标识（暂无）
```

**文件名规则**：

| 规则 | 说明 |
| --- | --- |
| **全小写 + 连字符** | `home-active.png` ✅ ／ `Home Active.png` ❌ |
| **只用 ASCII** | 中文名在工具链/命令行里容易出乱码（见 `docs/90` 坑 1） |
| **禁空格、禁括号** | `home (1).png` 是下载时被自动改名的产物，**不许进仓库** |
| **禁下划线** | 与 JS 常量（`UPPER_SNAKE_CASE`）区分开 |
| **禁 `@2x`** | 微信小程序**不会自动按倍图挑文件**，加了只会让人以为还有第二份 |
| **状态后缀** | `-active`（选中）、`-disabled`（禁用）；**无后缀 = 默认态** |

**正则**（`tools/selfcheck.ps1` 第 12 项用的就是它，违规即 FAIL）：

```
^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|jpeg|gif|svg|webp)$
```

**当前范例**（14 个导航图标，2026-09-28 入库，规格 200×200）：

```
images/nav/home.png      images/nav/home-active.png      # 主页
images/nav/fuel.png      images/nav/fuel-active.png      # 加油
images/nav/about.png     images/nav/about-active.png     # 了解我们
images/nav/order.png     images/nav/order-active.png     # 订单
images/nav/record.png    images/nav/record-active.png    # 记录
images/nav/ledger.png    images/nav/ledger-active.png    # 账面
images/nav/user.png      images/nav/user-active.png      # 用户
```

---

## 二、角色模型

| 角色值 | 中文名 | 谁能拿到 | 数据来源 |
| --- | --- | --- | --- |
| `user` | 用户（餐馆客户） | 自助注册，默认角色 | 注册时写入 |
| `staff` | 技术人员 | 管理员在后台指定 | 管理员修改 |
| `finance` | 财务 | 管理员在后台指定 | 管理员修改 |
| `admin` | 开发者/管理员 | **只能由云开发控制台把 `users.role` 改成 `admin`** | 数据库 `users.role` |

> ⚠️ `admin` **不允许**通过注册或前端传参获得。判定来源**只有一处**：
> `users` 集合里该 openid 的 `role === 'admin'` 且 `is_active !== false`。
> 这也是本项目最重要的一条安全设计。
>
> **为什么不用代码里的 openid 白名单**（2026-09-27 变更，见 `docs/73` 的 B0 契约）：
> 白名单曾在 `login` / `shiftList` / `userList` 三个云函数里**各存一份副本**，
> 改一处漏两处就会造成"谁是管理员"不一致。云函数独立打包上传、无法共享模块，
> 所以把名单放进**管理端集合**——`AGENTS.md` 第 2 条硬规则明确允许"云函数内**或管理端集合**"。
> 自检（`tools/selfcheck.ps1` 第 5 项）会拦住白名单复活。
> 首个管理员的开通步骤见 `docs/60-runbook.md`。

---

## 三、数据库设计

### 3.1 集合 `users`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 主键 |
| `_openid` | string | 自动 | 云开发自动写入的创建者标识 |
| `nick_name` | string | 是 | 用户/门店名称 |
| `phone` | string | 否 | 手机号（**非必要不收**，收则隐私指引必须声明） |
| `role` | string | 是 | `user` / `staff` / `finance` / `admin` |
| `shop_address` | string | 否 | 门店地址 |
| `oil_capacity` | number | 否 | 用油容器容量（升），用于算余量百分比 |
| `unit_price` | number | 是 | **一户一价**（`docs/05` A3-7 确认"是"）。注册时写 0，实际单价由**管理员在控制台**按客户设置 |
| `is_active` | boolean | 是 | 是否启用，默认 `true` |
| `created_at` | date | 是 | 创建时间 |
| `updated_at` | date | 是 | 更新时间 |
| `debt_settled_total` | number | 否 | **已结清金额**（元）：累计欠款 = 流水欠款之和 − 本字段（结果最小 0）。由 `userList.settleDebt` 累加，**不删流水** |
| `debt_unlock_until` | number | 否 | **暂时解开的到期时间戳**（第 4 轮）：未到期 → 超限也放行；到期自动恢复限制。由 `userList.unlockDebt` 写，判定在 `oilRequest`。**结清即清零**（第 6 轮：`settleDebt` 会把本字段一并置 0，"结清就作废"） |
| `tenant_id` | string | 是 | **第 22 轮**：租户（多租户隔离的唯一依据）。现有数据回填 `leicheng`（磊城）；新用户由注册时带的码决定 |
| `store_id` | string | 否 | **第 22 轮**：**门店归属（可改字段）**，指向 `stores._id`；没落店 = `''`。改归属只改这一个字段 + 留痕（`store_change_logs`），**不动任何历史数据** |

**索引**：`_openid`（唯一）、`role`、`created_at`
**权限档位**：**仅管理端可读写**（存手机号与客户名单，前端一律走云函数）

### 3.2 集合 `oil_records`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_openid` | string | 自动 | 创建者 |
| `user_openid` | string | 是 | 归属客户 |
| `amount` | number | 是 | 本次加油量（升） |
| `remain` | number | 否 | 记录后剩余量（升） |
| `recorded_at` | date | 是 | 发生时间 |
| `remark` | string | 否 | 备注 |
| `paid_amount` | number | 是 | **本次收款**（元），默认 0。只有 staff / finance / admin 能写 |
| `debt_amount` | number | 是 | **新增欠款**（元），默认 0。只有 staff / finance / admin 能写 |
| `pay_method` | string | 否 | 收款方式 `cash` / `transfer` / `credit`；**收了钱才必填** |
| `operator_openid` | string | 否 | 经手人（staff / finance / admin 代录时写；客户自记为空） |
| `request_id` | string | 否 | 关联的申报单 `_id`（从申报单记账时写） |
| `confirmed` | boolean | 否 | **是否已确认入账**（第 6 轮）：`true` = 已确认；`false` = 待确认。**缺字段按"已确认"处理**（旧数据兼容，判定一律用 `confirmed !== false`） |
| `confirmed_at` | date | 否 | 确认时间（未确认 = `null`） |
| `confirmed_by_name` | string | 否 | 确认人**名字快照**（**不存 openid**，与全项目口径一致） |
| `category_key` / `category_text` | string | 否 | 第 13 轮订单账用途；旧记录缺字段时按 `fuel` / `加油` 展示 |
| `ledger_change_logs` | array | 否 | 账面只改用途/备注时的留痕；不改油量、收款、欠款和确认状态 |

> **入账口径（第 6 轮 · 需求方"所有的订单在管理处确认才能入真正的账"）**：
> **只有 `confirmed !== false` 的记录才进账** —— 账面（`userList.summary`）、每客户欠款、本月收款、
> 客户端"我的记录 / 余量 / 欠款红字"、以及 `oilRequest` 的**超限判定**，全部只算已确认的。
> 管理端**两类都看得到**（`pendingRecords` 列待确认的）。
> 写入口径：内部人员（staff / finance）代录 → 待确认；**老板（admin）自己录的 → 直接已确认**；
> 客户自己记的那条（没有钱、没有经手人）→ 视为已确认。

**索引**：`user_openid + recorded_at`（复合，用于按时间取最近记录）
**权限档位**：**仅管理端可读写**（小程序端完全不可读写；客户看自己的记录也必须走云函数）

> ⚠️ 早期曾用"仅创建者可读写"。实际部署必须按本文第六节与 `docs/20` 选择
> **小程序端完全不可读写**那一档 ——
> 这个集合已经因为档位太松出过一次安全事故（`docs/70` U-04：小程序端能直接写入并**伪造归属**）。
>
> **累计欠款不在本集合里存**：它是 `sum(debt_amount)` 的派生值，由 `userList.summary` 现算（B4），
> 避免"存的汇总和流水对不上"这种经典问题。

### 3.2.1 集合 `customer_debt_states`（R9，2026-11-29）

客户欠款修订号快照，用于阻止 `settleDebt` 使用聚合完成后的旧欠款继续结清。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 是 | `debtstate_` + `sha256(tenantId + "\0" + userOpenid).slice(0, 40)` |
| `tenantId` | string | 是 | 租户；只接受当前业务租户 |
| `userOpenid` | string | 是 | 客户聚合键；不向客户端返回 |
| `revision` | integer | 是 | 从 1 开始；每次影响客户欠款的业务写在同一事务内 +1 |
| `updatedAt` | number | 是 | Unix 毫秒 |
| `lastAction` | string | 是 | 内部动作名，不写手机号、openid 明文或客户资料 |

- **权限**：仅云函数管理端访问；小程序客户端读写均关闭。生产部署前必须在目标环境创建集合并设置最严权限，R9 代码不能绕过缺失集合。
- **唯一性**：同租户同 openid 只有一条；缺失按 `revision=0` 读取。
- **事务规则**：先读旧值，再在同一事务内写旧值 +1；不得在事务成功后再异步补写。
- **覆盖路径**：`settleDebt`、legacy/V2 确认、`oilRecord.add`（直接确认且有欠款）、`completeV2`、`voidCompletedV2`、`correctRecord` 的欠款/结清金额变化、订单账软删除。
- **不覆盖**：纯用途、纯备注、纯升数、手工收入/支出、待确认账的纯编辑。

### 3.3 集合 `shifts`（排班）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `staff_openid` | string | 是 | 工作人员 |
| `work_date` | string | 是 | 日期 `YYYY-MM-DD`（字符串便于排序与比较） |
| `start_time` | string | 是 | `HH:mm` |
| `end_time` | string | 是 | `HH:mm` |
| `area` | string | 否 | 负责区域/线路 |
| `created_at` | date | 是 | 创建时间 |

**索引**：`staff_openid + work_date`
**权限档位**：**仅管理端可读写**（员工看自己的班次也走云函数）

> **排班冲突校验**：同一人同一天，两段时间**不得重叠**。
> 判断逻辑 `startA < endB && startB < endA` 即为重叠，在云函数里校验后拒绝写入。

### 3.4 集合 `service_items`（介绍位，只读，**本期留空**）

> ⚠️ **定位变更（2026-09-27，`docs/72` B1）**：原「服务明细」**降级为介绍 / 开屏位**，
> **本期内容留空**，`service_items` 集合**先不建**；页面保留入口，云函数返回空列表。
> 代码不删 —— 将来要放内容时，建集合 + 在控制台填几条即可，无需改代码、无需回滚路由。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 主键 |
| `name` | string | 是 | 服务 / 油品名称 |
| `category` | string | 否 | 分类，默认 `''` |
| `spec` | string | 否 | 规格，默认 `''` |
| `unit` | string | 否 | 单位，默认 `''` |
| `remark` | string | 否 | 备注，默认 `''` |
| `sort_order` | number | 否 | 排序，小者在前，默认 `0` |
| `is_active` | boolean | 否 | `false` 表示下架、不下发；**没写视同启用** |
| `created_at` | date | 否 | 创建时间 |

**权限档位**：**仅管理端可读写**（与 `users` / `shifts` 同一档；前端一律走云函数）
**维护方式**：管理员在**云开发控制台**直接维护，本轮不做管理界面（口径同排班）

> ⚠️ **集合不存在是预期状态，不是故障**：微信云在集合未创建时抛
> `-502005 Db or Table not exist`。`serviceList` 把它识别成"空列表"，其它错误照旧 `INTERNAL`。
> **同类坑已踩过一次**：`oil_records` 没建集合时，用户端"记录一次加油"直接报"服务异常"（`docs/70` U-01）。
>
> ⚠️ **刻意不放 `price` 字段**：本项目不做在线交易（`docs/45` 准则 9），
> 且"服务明细要不要展示价格"在 `docs/05` A3-2 里仍是**待确认**。
> 结构里不放，就没人能"填了就被展示"；将来要加，改动点只在本文与 `serviceList` 一处。
>
> ⚠️ **下架用停用，不删文档**（`AGENTS.md` 硬规则 4：删除一律软删除）。

### 3.5 集合 `requests`（补油申报单）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 主键 |
| `_openid` | string | 自动 | 云开发自动写入的创建者标识 |
| `user_openid` | string | 是 | 申报客户（**只取自云函数上下文**，不接受前端传入） |
| `contact_name` | string | 是 | 提交时的门店名**快照**（客户以后改名不影响历史单） |
| `amount` | number | 是 | 申报数量（升），> 0 且 ≤ 10000 |
| `expect_at` | string | 否 | 期望送达时间（自由文本，≤ 20 字） |
| `remark` | string | 否 | 备注，≤ 100 字 |
| `status` | string | 是 | `pending` 待接 / `accepted` 已接 / `done` 已完成 / `cancelled` 已取消（客户撤单）/ `terminated` 终止（管理端强制中止，第 6 轮加） |
| `handler_openid` | string | 否 | 首次受理人（内部字段，**不下发前端**） |
| `handler_name` | string | 否 | 首次受理人姓名快照（下发） |
| `status_logs` | array | 是 | 每次流转留痕 `{ status, at, by, note }`，**`by` 不下发前端** |
| `confirmed` | boolean | 否 | **入账确认状态的镜像**（第 6 轮）：记账完成时从 `oil_records` 镜像过来；管理端据此把"已完成"显示成 待确认 / 已确认。**缺字段 = 已确认** |
| `remarks` | array | 否 | **订单备注**（第 6 轮"所有订单要有备注功能"）：追加式 `{ at, by_name, text }`，**只存名字快照、不存 openid**；**只在内部人员（staff / finance / admin）的响应里下发**，客户看不到 |
| `debt_amount` | number | 否 | 记账时镜像的欠款额（第 6 轮）：订单行"欠相关标红"用；**只在内部视图下发** |
| `created_at` / `updated_at` | date | 是 | 创建 / 更新时间 |

**索引**：`user_openid + created_at`（客户查自己的）、`status`（工作人员按状态筛）
**权限档位**：**仅管理端可读写**（前端一律走云函数）

> **状态机（唯一准绳，写在 `oilRequest` 云函数里）**
>
> | 当前 | 允许去 |
> | --- | --- |
> | `pending` 待接 | `accepted` 已接 · `cancelled` 已取消 · `terminated` 终止 |
> | `accepted` 已接 | `done`（V2 只能走 `oilRecord.completeV2`）· `cancelled` 已取消 · `terminated` 终止 |
> | `done` 已完成 | **旧 `updateStatus` 不可再流转**；作废必须走 `oilRecord.voidCompletedV2` 同步冲账 |
> | `cancelled` / `terminated` | **死状态，谁都不能改** |
>
> **谁能推状态**：`staff` / `admin` 可按上表推进（含取消）；
> **客户本人只有一条**：把**自己的 `pending`** 改成 `cancelled`。
> 跳级（`pending → done`）与回退（`done → accepted`）一律 `INVALID_PARAM`。
>
> **「终止」= 管理端强制中止**（第 6 轮，需求方 2026-09-29 把原来的"停单"改叫"终止"）：
> 与 `cancelled`（**客户自己撤单**）区分；**允许 `admin` 与 `finance`**
> （第 21 轮 B21-2 由"仅 admin"放宽，需求方 2026-10-02"管理和财务"；staff 与普通用户仍 `FORBIDDEN`，
> 页面入口 = 订单行**长按**），且已终止的单不能再记账。
> ⚠️ **第 12 轮（需求方 R12-U-02）的旧“完成单只改状态作废”已被 R8（2026-11-28）替换**：
> `pending` / `accepted` 仍可按旧路径终止；`done` 的终止必须调用 `oilRecord.voidCompletedV2`。
> 完成单作废必须在同一事务中软删除主账单与券附属账、恢复未过期电子券、退出消费/收入/欠款统计并写审计；
> 已有欠款结清累计时先拒绝 `RELATED_DEBT_CONFLICT`，不得自动制造负欠款。旧 `updateStatus` 对 `done → terminated`
> 固定返回 `CORRECTION_REQUIRED`，任何只改订单状态的旁路都不得保留。
>
> ⚠️ 状态口径来自 `docs/05` A3-4（需求方 2026-09-27 定四个）＋ 第 6 轮追加 `terminated`（共五个）。
> 曾有第五个「配送中」，已按口径删除。
> **「预约时间」是字段（`expect_at`）不是状态**，由 `updateExpectAt` 单独修改 —— 这是需求方特别强调的一条。

### 3.6 集合 `ledger_entries`（第 13 轮通用账目）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `direction` | string | 是 | `income` / `expense` |
| `category_key` / `category_text` | string | 是 | 预设 `fuel` / `stove` / `reimbursement` / `other`；欠款回收为服务端专用 `debt_settlement` |
| `amount` | number | 是 | 金额，`> 0` 且 `≤ 1000000` |
| `occurred_at` | date | 是 | 发生时间；月边界统一按亚洲/上海（UTC+8）计算 |
| `store_id` / `store_name_snapshot` | string | 否 | 可选关联门店及名称快照；未关联在排行中归为“未关联门店” |
| `remark` | string | 否 | 备注，最多 200 字 |
| `source_type` | string | 是 | `manual` / `debt_settlement` |
| `confirmed` | boolean | 是 | 未确认账不进统计、日卡和排行 |
| `confirmed_at` / `confirmed_by_name` | date / string | 否 | 确认时间和确认人姓名快照 |
| `deleted` | boolean | 是 | 软删除标记；当前不提供删除入口，字段为后续作废预留 |
| `change_logs` | array | 是 | 白名单字段修改留痕 |
| `settlement_key` | string | 新写是（旧数据可缺） | 内部唯一键，不下发前端：手工账由云函数生成随机 `manual_<唯一段>`；欠款回收使用确定性 `debt_<userId>_<累计分>` 保证幂等。前端传值一律忽略 |
| `created_at` / `updated_at` | date | 是 | 创建 / 更新时间 |
| `created_by_openid` / `created_by_name` / `created_by_role` | string | 是 | 内部创建者身份；不下发 openid |

**索引**：`occurred_at`；`confirmed + occurred_at`（复合）；`direction + occurred_at`（复合）；`settlement_key`（建议唯一）。
**权限档位**：**仅管理端可读写**；前端只能调用 `ledgerList` / `userList`，不得直连。

> 统计口径：已确认订单只把 `paid_amount` 算“加油收入”；订单 `debt_amount` 在发生月不算收入；
> 实际结清时由 `userList.settleDebt` 写一条已确认“欠款回收”收入，计入结清月。
> 已确认手工收入计入收入/结余/收入排行，已确认手工支出计入支出/结余但不进收入排行。

---

### 3.7 集合 `stores`（第 22 轮：门店码登记表）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动/指定 | 门店标识；**沿用"门店 = 客户门店"口径**时可直接用该客户的 `users._id`（不新造 id 空间） |
| `tenant_id` | string | 是 | 所属租户（隔离靠它） |
| `name` | string | 是 | 门店名（前端"归属：磊城 · XX店"显示的就是它） |
| `code` | string | 是 | **码里的 `s`**：同租户内唯一、可停用、可换发；只允许 `[A-Za-z0-9-]`（scene 字符集要求） |
| `active` | boolean | 否 | 默认 `true`；`false` = 停用（扫码校验不通过，等价于"码无效"） |
| `deleted` | boolean | 否 | 软删除（硬规则 4：不物理删） |
| `created_at` | date | 否 | 创建时间 |

**码的格式**：

```
第 23 轮（现行）：**代理码 6 位**（磊城 = `ZZZZZZ` 永不过期；其余代理由后端随机发、默认 30 天）
  小程序码：scene = c=<code>          // ≤32 可见字符；只允许数字/大小写英文/!#$&'()*+,/:;=?@-._~
  普通链接：?c=<code>
  ⚠️ 手续：输入/扫码只自动填码 + `agentCode.resolve`（只读）；**写库必须用户点「确认绑定」**（`agentCode.bind`）。

第 22 轮（**第 23 轮起停用**，仅留档）：小程序码 scene = t_<tenantId>__s_<storeCode>；链接 ?t=&s=
```

- 小程序端从 `query.scene` 取到后**必须 `decodeURIComponent`**（官方口径）；两个入口解析到同一份 `{t, s}`。
- **`s` 为空 = 一租户一码**（注册后进"选店"）；**`s` 非空 = 一店一码**（注册即落店）。两种模式**只差 `users.store_id` 一个字段**，可平滑互换。
- 码校验不过（门店不存在 / 停用 / 租户没有启用门店）→ **不阻断注册**：落默认租户 + 回 `inviteInvalid: true`。

---

## 四、云函数契约

### 4.1 `login`

```
入参：{ action: 'login' | 'register' | 'resolveInvite' | 'listStores' | 'pickStore',
        profile?: { nick_name, phone, shop_address, oil_capacity },
        invite?: { t, s } }      // 第 22 轮：扫码得到的 {tenant_id, storeCode}
出参：{ ok: true, data: { openid, role, isRegistered, profile, attribution, inviteInvalid?, valid?, list?, tenantId?, tenantName? } }
```

| 情况 | 行为 |
| --- | --- |
| `action: 'login'` 且用户不存在 | 返回 `isRegistered: false`，前端跳注册页 |
| `action: 'login'` 且用户存在 | 返回角色、资料与 `attribution`（租户 + 门店名） |
| `action: 'register'` | 已存在则**不重复创建**，直接返回；不存在则写入（含 `tenant_id` / `store_id`） |
| 该 openid 的 `users.role` 是 `admin` | **原样返回** `role: 'admin'`（数据库是唯一来源，云函数不再二次改写角色） |
| `action: 'resolveInvite'` | 只校验 `{t, s}` 并回显 `{ valid, attribution }`，**不落任何数据**（注册页用） |
| `action: 'listStores'` | 已注册者：只回**本租户**的启用门店 `[{id, name, code}]`（选店 / 管理端改归属用）；**正常但本租户没有门店** → `ok({list:[]})`，**查询失败（集合缺失 / 不可读）** → `fail('STORES_UNAVAILABLE', '门店列表暂时读不到，请稍后重试')`；未注册 → `ok({list:[]})`（不查门店表）。两种情况都可与"没有门店"区分（第 23 轮 b2） |
| `action: 'pickStore'` | 已注册者给自己选店：门店必须**同租户**且启用，否则 `NOT_FOUND`；只改 `users.store_id` + 留痕 |

> ⚠️ **第 23 轮起**：门店码被**代理码**取代（`agentCode`，见 §4.9）—— 上面三个门店动作**页面层已无入口**
> （`pages/user/store` 也从 `app.json` 摘掉）；云函数**未删**（未点名的东西不动），保留作历史数据排障用。

**第 22 轮归属口径**：`invite` 的 `{t, s}` **只决定初始归属**；校验不过 → 默认租户 + `inviteInvalid: true`（不阻断注册）。
**前端传的 `tenant_id` / `store_id` 一律不认**。

### 4.2 `oilRecord`

```
入参：{ action: 'add' | 'list' | 'updateLedgerMeta', amount?, remain?, remark?, requestId?, userId?, paidAmount?, debtAmount?, payMethod?, recordId?, categoryKey?, categoryText? }
出参：{ ok: true, data: ... }
```

- `add`：写入一条用油记录。**归属由云函数决定，前端说了不算**：
  - 普通用户：`user_openid` = 上下文 openid（**只写自己的**）；
  - **staff / finance / admin 代客户记录**：传 `requestId`（优先）或 `userId` 指定客户 ——
    **不接受直接传客户 openid**；归属由云函数从 `requests` / `users` 里读出来。
- `add` 的前置条件：调用者必须**已注册且未停用**，否则 `FORBIDDEN`。
  staff / finance / admin 还必须指明 `requestId` 或 `userId`，否则 `INVALID_PARAM`；
  指定的单是 `pending` / `cancelled` 时也拒绝（**先接单才能记账**）。
- **记账即完成**：从一张 `accepted` 的申报单记账，会把该单推到 `done` 并写一条留痕。
- `paidAmount` / `debtAmount` / `payMethod` **只有 staff / finance / admin 能写**；
  普通用户传了会被忽略（同 A-07 口径：伪造字段不该有副作用）。
- `list`：返回最近的记录 + **是否该提醒加油**（余量低于配置阈值则提醒）。
  **走字段白名单**：`_openid` / `user_openid` / `operator_openid` 一个都不下发。
- `updateLedgerMeta`：只允许 `finance` / `admin` 修改订单账的**用途与备注**并写留痕；
  金额、油量、欠款和确认状态不在白名单里，前端伪造字段也不会生效。

> ⚠️ **B3 的已知缺口**：本轮只有"从申报单记账"这条路径**有界面**；
> 传 `userId` 代录的能力云函数已具备，但**还没有客户选择器页面**。
> 临时需要给客户补一笔，走云开发控制台或后续补一个选择器（已登记为待办）。

### 4.3 `userList`（管理端）

```
入参：{ action: 'list' | 'summary' | 'setActive' | 'settleDebt' | 'unlockDebt' | 'pendingRecords' | 'confirmRecord' | 'setStore' | 'setRole' | 'deleteUser' | 'detail', page?, keyword?, userId?, isActive?, recordId?, requestId?, storeId?, role? }
出参：{ ok: true, data: { list?, total?, summary?, cleared?, unlockUntil?, confirmed?, requestUpdated?, storeId?, storeName?, role?, changed?, deleted?, user?, recent? } }
```

- **每个 action 开头都必须校验调用者岗位**，否则直接返回 `{ ok:false, code:'FORBIDDEN' }`：
  `summary`（账面）与 `pendingRecords`（待确认订单，**只读**）允许 `admin` 与 `finance`；
  其余动作（`list` / `setActive` / `settleDebt` / `unlockDebt` / `confirmRecord` / `setStore` / `setRole` / `deleteUser`）
  **只允许 `admin`** —— 财务看得到账面与待确认，但没有确认入账与用户管理的权限（第 24 轮 B24-2.2 放开只读）。
- `list`：分页返回用户列表（手机号做掩码处理）
- `summary`：返回用户总数、启用数、近 7 天用油总量
- `setActive`：启用/停用用户。用 `userId`（用户文档的 `_id`）定位，**不使用 openid**——
  openid 是身份凭证，`list` 接口刻意不返回它。
- `settleDebt`：**标记"已结清"**（解除欠款限制）。事务外先读欠款聚合前后两次 `customer_debt_states.revision`，两次不一致立即返回 `DEBT_SNAPSHOT_STALE`；事务内重新读取目标用户、`debt_settled_total` 和修订号，只有二者均等于事务外快照才允许：
  ① 用确定性 `settlement_key` 写一条已确认“欠款回收”收入；② 累加该用户的 `debt_settled_total`；
  ③ 清零 `debt_unlock_until`；④ 同一事务内把客户欠款修订号 +1。任一步失败则收入、累计额和修订号整体回滚。
  冲突固定返回 `{code:"DEBT_SNAPSHOT_STALE",retryable:true}`，前端只刷新，不自动重放；重复无欠款调用与零欠款都不重复生成收入。
  **不删任何流水**（`AGENTS.md` 硬规则 4）。
- `unlockDebt`（**第 4 轮新增**）：**暂时解开**欠款限制 —— 把 `users.debt_unlock_until`
  写成"现在 + `debt.unlockDays` 天"（默认 **30 天**，只认服务端常量，**不接受前端传天数**）；
  同样**不动任何流水**。已解锁且未到期时是**续期**语义（从原到期时间往后加）。
  到期后由 `oilRequest` 在判定时比时间自然恢复限制 —— **不做定时任务**。
  ⚠️ **结清即作废**（第 6 轮，需求方 2026-09-29）：`settleDebt` 会把 `debt_unlock_until`
  一并清零 —— 否则"结清后又新欠"时，旧窗口还活着，该拦的没拦住。
- `pendingRecords`（**第 6 轮新增；第 24 轮 B24-2.2 改口径**）：列出**待确认**的记账（`confirmed: false`），
  **全量、最新在前**（`recorded_at` 倒序，1000 条上限兜底；不再截 50 条）；`finance` **可只读**。
  带上客户名 / 操作人名字快照 / 油量 / 收款 / 欠款 / 方式 / 备注 / 时间。**不下发 openid**。
- `confirmRecord`（**第 6 轮新增**）：把某条记账标成**已确认入账**（写 `confirmed/confirmed_at/confirmed_by_name`）；
  若该记录关联了申报单，**同时把单据上的 `confirmed` 镜像成 `true`**（订单列表随之从"待确认"变"已确认"）。
  确认之后这笔才进客户侧（我的记录 / 欠款）与账面。
  第 24 轮 B24-2.2 支持两种定位：`recordId` **优先**；只有 `requestId` 时按 `request_id` 在**同租户未删、未确认**的记录里
  取最新一条（找不到 / 跨租户 → `NOT_FOUND`）。仍然**只有 admin** 能确认。
- `deleteUser`（**第 24 轮 B24-2.4 新增**，admin only）：注销用户 = **软删除**（`deleted:true` + `is_active:false`
  + `deleted_at` + `deleted_by_name` 昵称快照，**不写 openid**，**不删任何历史单据**）。守卫：
  目标必须同租户且未删（否则 `NOT_FOUND`）；`platform_admin===true` → `FORBIDDEN`；
  目标是启用中 admin 且本租户启用中 admin 总数 ≤ 1 → `INVALID_PARAM '至少保留一个管理员'`（**先于**自己那道守卫，
  保证唯一管理员不会把本租户注销到没人管）；`userId` 命中自己 → `FORBIDDEN '不能注销自己'`。
  `list` / `summary` 的所有 `users` 查询都带 `deleted: _.neq(true)` —— 注销后不再出现在列表与计数里。
- `detail`（**第 25 轮 B25-11 新增**，admin only）：入参 `{ userId }` —— 目标必须**同租户且未删**（否则 `NOT_FOUND`，
  跨租户一律当不存在）。返回 `{ user:{ nick_name, phone_masked, role, is_active, store_name, created_at, total_debt,
  debt_settled_total, debt_unlock_until, isSelf }, recent:[ 最近 10 条 oil_records：id / amount / paid_amount /
  debt_amount / confirmed / recorded_at / category_text ] }`；**不下发 openid**。用户详情页的数据源。
- **注销后重新注册**（第 24 轮 B24-2.4，`login`）：注销用户的 `login` 回 `isRegistered:false`（前端送注册页）；
  `register` 命中同一条 `deleted:true` 记录时走**恢复** —— `deleted:false` / `is_active:true` / `role:'user'` /
  `tenant_id` 按本次解析的归属 / `store_id:''` / 更新资料与 `updated_at`，返回 `restored:true`
  （同微信号可重新注册，权限降回客户；历史字段保留）。

#### 欠款规则（`docs/05` A3-6 的三条）

| 规则 | 实现 | 在哪 |
| --- | --- | --- |
| ① 主页与加油页**红字警示** | `oilRecord.list` 与 `oilRequest.list` 都返回 `totalDebt`；页面单独一行、红色加粗 | `pages/user/home/`、`pages/user/request/` |
| ② 欠款 ≥ 阈值 → **禁止提交新申报** | 在 `oilRequest` 的 `create` 里拦；看历史、看已接的单**不受影响** | `cloudfunctions/oilRequest/index.js` |
| ③ **管理员**标记结清 → 解除 | `userList` 的 `settleDebt`；用户列表每户显示欠款 + 一个「结清」按钮 | `cloudfunctions/userList/index.js`、`pages/admin/users/` |
| ④ **管理员"暂时解开"一个月** → 到期自动恢复（第 4 轮） | 超限时若 `users.debt_unlock_until` 未到期 → 放行；解除动作 `userList` 的 `unlockDebt`，用户列表给超限用户一个「临时解开 30 天」按钮 | `cloudfunctions/oilRequest/index.js`、`cloudfunctions/userList/index.js`、`pages/admin/users/` |

```
某客户的累计欠款 = 他所有 oil_records 的 debt_amount 之和  −  users.debt_settled_total
（结果最小为 0，不出现负数）
```

> ✅ **阈值**：需求方 2026-09-28 定 **2500 元**，写在 `utils/config.js` 的 `debt.limit`；
> 云函数里那份 `DEBT_LIMIT` 是第二个副本（云函数独立打包读不到 config —— 同 `checkAdmin` 的处境），
> 两处由 `tools/local-test/run-consistency.js` 的 **K-01** 守着；解锁天数同理（`debt.unlockDays` ↔ `DEBT_UNLOCK_DAYS`，**K-12**）。
>
> ⚠️ **"本期收款"按自然月算**（当月 1 日起）—— **未确认口径**，先这么定（`docs/76` Y-3）。
>
> ✅ **性能（B-17，2026-09-28）**：欠款求和已改成**数据库侧聚合** ——
> `oilRequest` / `oilRecord` 按客户 `group($.sum(debt_amount))`，
> `userList` 三段聚合（每客户欠款 / 每客户已结清 / 本月收款）。
> 本地 mock 只实现了这条最小 pipeline（`match → group($.sum)`，别的 stage 直接抛错）。

> **手机号掩码**：后台列表默认返回 `138****8888`。
> 完整号码只在明确需要时单独授权获取，并写操作日志。

- `setStore`（**第 22 轮**）：改**门店归属** —— 只改 `users.store_id` 一个字段 + 追加 `store_change_logs` 留痕；
  门店必须**同租户**且启用（否则 `NOT_FOUND`）；`storeId` 传空串 = 清空归属。**不动任何历史数据**
  （`requests` / `oil_records` / `ledger_entries` 的 `tenant_id`、金额、归属快照一个字不改）。
- `setRole`（**第 22 轮 B2**）：改**经营岗位** —— 入参 `{ userId, role }`；新岗位白名单 = `staff / sales / finance`
  （`user / admin` 及其它值 `INVALID_PARAM`）；同一租户客户可从当前 `role=user` 升级为经营岗位，必须已有唯一 `accountId`、唯一成员记录和同步桥；**只有本租户 admin** 能调（finance / staff / 普通用户 `FORBIDDEN`）；
  **不能改自己**（`FORBIDDEN`，防把自己降权锁死）；目标必须同租户（跨租户 `NOT_FOUND`）；
  客户升级时在同一事务同步 `users.role` 与 `tenant_memberships.role`，保留同一客户、账号和历史账务，占用一个经营成员名额，并撤销目标账号旧会话/设备资格；写入 `role_changed_at` + `role_changed_by`（**昵称快照，不存 openid**）+ `role_change_logs` 只读留痕。成功响应返回员工 `memberId`，客户端直达员工详情。`admin` 只通过老板资格开通，不在本动作授予。

- `setEmployeeRoleV2` 的岗位文案使用“客户 / 技术人员 / 业务员 / 财务”，其中 `staff` 的显示名为“技术人员”。管理员可在员工详情把 `staff/sales/finance` 降回 `user`，同一事务同步 `users.role` 与成员记录、保留账号和历史账务、减少活跃员工名额并撤销旧会话/设备资格；成功返回 `memberId`，客户端转到客户列表。

### 4.4 `ledgerList`（第 13 轮账面）

仅 `finance` / `admin` 且账号未停用可调用；所有权限判断在云函数内。

| action | 入参要点 | 行为 |
| --- | --- | --- |
| `overview` | `month`, `rankBy=category/store` | 返回月收入、月支出、结余、待确认数与收入排行 |
| `annualOverview` | `year`（`YYYY`） | 一次读取上海自然年，返回全年收支结余、固定 12 个月收支结余、已确认收入用途汇总 |
| `list` | `month`, `type`, `confirmState`, `cursor` | 合并 `oil_records` 与 `ledger_entries`，按发生时间倒序分页；数字游标兼容旧版，页尾自动扩展至上海自然日结束，绝不拆日卡 |
| `detail` | `source`, `id` | 返回账目详情及服务器判定的可编辑字段 |
| `stores` | `keyword` | 返回可选门店 `_id` 与名称，不下发 openid |
| `addManual` | 收支、用途、金额、时间、可选门店、备注 | 财务新增为待确认；老板新增直接确认；服务端同时生成不含 openid 的随机 `manual_` 内部唯一键，不接受前端注入 |
| `updateManual` | `id` + 白名单 patch | 财务改已确认手工账后重新待确认；老板修改保持原确认状态；不修改既有内部唯一键，旧缺键手工账仍可读、改、确认 |
| `confirmManual` | `id` | 仅老板确认手工账；`debt_settlement` 不接受手工修改/确认 |
| `remove` | `source`, `id` | **第 20 轮**：财务 / 老板删除一条账（订单账 `oil_record` / 手工账 `ledger_entry` 都行，待确认与已确认都能删）。**软删除**：写 `deleted: true` + `deleted_at` + `deleted_by`（名称快照，不存 openid），**不物理删除**、字段保留；找不到 / 已删 → `NOT_FOUND`；回包 `{ removed, source, id }`。staff、普通用户、停用账号在函数入口即 `FORBIDDEN` |

列表和统计均排除 `deleted:true`（`overview` / `annualOverview` / `list` / `detail` 一体适用，`detail` 对已删与不存在统一回 `NOT_FOUND`）；
“其他”用途必须给自定义文字；`remove` 是**唯一**删除动作，且只做软删除 —— **不提供物理删除**。

`annualOverview` 的出参白名单固定为：

```text
{ year, income, expense, balance,
  months: [{ month, income, expense, balance } x 12],
  categoryBreakdown: [{ label, amount }] }
```

年度与月度口径一致：只统计已确认、未软删除且金额大于 0 的现金流；订单旧数据缺用途时归为“加油”；手工支出只进入支出与结余，不进入收入用途占比。所有金额先换算为分再汇总，年度边界为亚洲/上海 `01-01 00:00:00` 至下一年同刻（左闭右开）。响应不得包含 openid、内部唯一键、创建者等敏感字段。

### 4.5 `shiftList`（排班）

```
入参：{ action: 'mine' | 'all' | 'add', workDate?, staffOpenid?, startTime?, endTime?, area? }
出参：{ ok: true, data: { list?, shiftId? } }
```

| action | 谁能调 | 行为 |
| --- | --- | --- |
| `mine`（默认） | 任何已登录用户 | 只返回 `staff_openid = 自己` 的班次，按 `work_date` 升序，最多 60 条 |
| `all` | 仅 `admin` | 可选 `workDate` 过滤，最多 200 条 |
| `add` | 仅 `admin` | 新增班次，写入前做**时间重叠校验** |

- 岗位范围：**财务不在本函数内**（B7 没给财务排班权限，排班已按 Y-8 废弃）——
  别顺手把 `finance` 加进来。
- `add` 的参数校验：`workDate` 必须 `YYYY-MM-DD`、`startTime` / `endTime` 必须 `HH:mm`，
  且结束时间必须**晚于**开始时间，否则返回 `INVALID_PARAM`。
- 时间重叠时返回 `CONFLICT`，消息里回显冲突班次的时间段。
- `area` 最长 30 字符，超出截断。
- ⚠️ **当前口径（B6）**：`all` 与 `add` **没有任何页面调用** —— 排班数据**由云开发控制台手工维护**，
  本期不做排班页面；页面 `pages/staff/schedule/` 已废弃（Y-8），不挂入口、不删文件。

### 4.6 `serviceList`（介绍位，只读）

```
入参：{ action: 'list', page?, pageSize? }      // action 缺省即 'list'
出参：{ ok: true, data: { list, total, page, pageSize, hasMore } }
```

| 规则 | 值 |
| --- | --- |
| 权限 | 只要能拿到 `OPENID` 就能读（不要求已注册、不要求角色）——只读且无敏感字段 |
| 过滤 | 只下发 `is_active !== false`（用 `neq(false)`，没写该字段的历史文档不会被漏掉） |
| 集合未建 | 返回**空列表**（`total=0`），不是 `INTERNAL` —— 见 3.4 的说明 |
| 排序 | `sort_order` 升序（单字段） |
| 分页 | `page` ≥ 1，默认 1；`pageSize` 默认 20、上限 100（与 `userList` 同口径） |
| 字段白名单 | 只回 `_id / name / category / spec / unit / remark / sort_order` |
| 错误码 | 无 `OPENID` → `UNAUTHORIZED`；未知 action → `INVALID_PARAM`；异常 → `INTERNAL` |
| 写动作 | **一个都没有**（无 add / update / remove）；下架由控制台改 `is_active` |
| 日志 | 只打 action 级信息，**不打 openid**（`AGENTS.md` 硬规则 6） |

### 4.7 `oilRequest`（补油申报单）

```
入参：{ action: 'create' | 'list' | 'updateStatus' | 'updateExpectAt' | 'updateRemark', ... }
出参：{ ok: true, data: { list?, scope?, request? } }
```

| action | 谁能调 | 行为 |
| --- | --- | --- |
| `create` | 任何**已注册且未停用**的账号 | 写入一条 `status='pending'` 的申报单；`user_openid` 取自上下文 |
| `list` | 已注册账号 | 默认只返回自己的（最多 20 条）；`scope='all'` **只有 staff / finance / admin 生效**，普通用户传了也只返回自己的（静默降级，最多 100 条）。**筛选全部在服务端做**：`status`（四种原始状态 + 两个派生视图 `pendingConfirm` / `confirmed`）· `from` / `to`（毫秒时间戳，按 `created_at`）· `order`（`asc` / `desc`）· `alert='1'`（欠款/未完成快捷）· `keyword`（客户名或下单备注模糊匹配） |
| `updateStatus` | 见状态机一节 | `requestId` + `status`（+ 可选 `note`，≤50 字，进 `status_logs`）；越权或非法流转一律拒绝（能推状态的是 **staff / finance / admin**；**`terminated` 只给 admin / finance**）。V2 新增必填 `expectedVersion`，事务内复核版本/状态/幂等键；V2 禁止 `accepted → done`。所有路径的 `done → terminated` 返回 `CORRECTION_REQUIRED`，完成单只能走 `oilRecord.voidCompletedV2` 同步冲账 |
| `updateExpectAt` | **仅 staff / finance / admin** | `requestId` + `expectAt`（≤ 20 字）；**只改预约时间，不动状态**；终态的单拒绝 |
| `updateRemark` | **仅 staff / finance / admin** | `requestId` + `remark`（≤ 100 字）：给订单**追加**一条备注（`remarks[]`），**任何状态都能加**（含终态）；客户侧不下发这些备注 |

- **可见范围（B-12 落地）**：`scope='all'` 时 **staff 只拿到待处理（待接 / 已接）**，
  **finance 与 admin 拿到全部状态（含已完成 / 已取消）** —— 财务口径是"全部订单"。
  ⚠️ staff 的过滤目前在内存里做（mock 替身不支持 `in` 查询），数据量上来要换数据库侧过滤。

> **第 8 轮（订单页第二轮）补两条口径**：
> ① `alertOnly`（"欠款·未完成"）视图的红档是**实时算**的（要实时欠款 map），只能取回后内存筛 ——
>    该视图的查询上限单独放宽到 **1000 条**（普通列表仍是 100 条）；再大要换分页或预计算。
>    负向对照用例：`tools/local-test/run-requests.js` 的 **Q-52**（seed >100 条，修前命中 0、修后命中 1）。
> ② **单条查询（`requestId`）的越权与不存在**：普通用户对"别人的单"与"不存在的单"**统一返回 `NOT_FOUND`**
>    （不让前端拿错误码当存在性探针）；内部岗位缺单仍是正常的 `NOT_FOUND` 语义。
- **为什么要单独一个动作改时间**：需求方口径（`docs/05` A3-4）——业务员没空时会打电话与商户协商，
  **预约时间会变**，所以它是一个独立字段、独立动作，不是状态流转的副产品。
- **接口不下发任何 openid**：`_openid` / `user_openid` / `handler_openid` / 留痕里的 `by` 全部剔除，
  前端要"谁报的"看 `contact_name`、要"谁受理的"看 `handler_name`。
- 错误码：无身份 → `UNAUTHORIZED`；未注册 / 非本人非工作人员 → `FORBIDDEN`；
  参数或流转非法 → `INVALID_PARAM`；单号不存在 → `NOT_FOUND`；异常 → `INTERNAL`。
- ⚠️ **停用的账号不能提交、也不能受理**。这是新代码的行为；
  `oilRecord` / `login` 暂时还没有这一条（见 `docs/80` 5.8-6，待拍板后统一）。

### 4.8 tenant 多租户（第 22 轮，**所有云函数一体适用**）

> 需求方 2026-10-02：**对外一店一码，隔离靠 tenant、落点靠 store**；码里同时带 `tenant_id` 与 `store_id`。

> ⚠️ **第 23 轮起**：对外码改成**代理码**（一个代理一个 6 位码，见 §4.9），门店码与 `?t=&s=` 一律停用；
> 本节继续管"租户隔离本体"（读过滤 / 写继承 / 回填），与码的形式无关。

| 规则 | 口径 |
| --- | --- |
| 租户来源 | **只从 `users.tenant_id` 读**（取到 caller 之后算一次）；前端传的 `tenant_id` 一律不认。缺字段按默认租户 `leicheng` 兜底（回填窗口期也能用） |
| 读过滤 | 每个查询 / 聚合都加 `tenant_id == caller.tenant_id`：`login`（门店校验）/ `oilRecord` / `oilRequest` / `ledgerList` / `userList` / `serviceList` / `shiftList`；**月读取 / 欠款聚合 / 汇总计数 / 收入排行 / 待入账**逐个点名加（最容易漏的就是这几处） |
| 跨租户 | **一律当"不存在" → `NOT_FOUND`**（不用 `FORBIDDEN`：不泄漏"别的租户有这个 id"）；单条读 / 写一致 |
| 写入 | 新建文档的 `tenant_id` **从 caller 继承**；业务集合原有的 `store_id`（= 客户 `users._id`）语义不变 |
| 平台超管 | `PLATFORM_ADMINS` 写在**云函数内**（硬规则 2），**默认留空** = 全部按租户隔离；命中者**可跨租户只读**，写操作仍按本租户。本地用例用 `exports._test.setPlatformAdmins()` 注入 |
| 回填 | `tenantMigrate` 一次性把现有数据补 `tenant_id = 'leicheng'`（**只补字段**、幂等可重跑、逐集合回报条数）。**上线顺序：先部署并跑完回填，再部署其余按租户过滤的函数** |

### 4.9 `agentCode`（第 23 轮：**代理码**）

> 一个代理一个码（6 位）；`resolve` 只读、`bind` 才写库；**扫码/输入只自动填码，写库必须用户点「确认绑定」**。

| action | 页面用在哪 | 口径 |
| --- | --- | --- |
| `resolve` | 注册页（输入或扫到码后） | **只读**：`{valid, reason:'NOT_FOUND'\|'EXPIRED'\|'' , code, tenantId, tenantName, expiresAt}`，**不写任何数据** |
| `bind` | 注册页「确认绑定」（**唯一写入口**） | 写 `users.tenant_id` + `tenant_bound_code` + `tenant_change_logs`；未注册 → `NOT_FOUND`（先注册）；无归属 = 首绑，已在同代理 → `unchanged:true`（幂等）；**已有归属且目标不同 → `FORBIDDEN`（'换代理请先发起申请，由目标代理管理员接受'，一个字不改）** —— 换代理只能走 `requestChange` → 目标 admin `acceptChange`（第 24 轮 B24-1.1 关 R23-C-01） |
| `status` | 用户管理页 / 记录页的码卡 | 本代理当前码 `{code:{code,expiresAt,infinite,expired,daysLeft} \| null}`（`null` = 还没有发码） |
| `image` | 同上（有码才调） | 官方小程序码 `data:image/png;base64,…`；**未发布版本会失败** → 页面显示"小程序发布后可用"，不算系统错误 |
| `requestChange` | 用户主页「申请换代理」（提交时调用；码由服务端复核，不在前端先 resolve） | 写 `users.tenant_change_request`（pending），**接受前不改 `tenant_id`** |
| `pendingChanges` | 用户管理页（目标代理 admin） | 待我接受的申请 `[{id,nick,from,code}]` |
| `acceptChange` / `rejectChange` | 同上 | 只有**目标代理 admin** 能处理；接受才改 `tenant_id`（**历史单据一个字不动**）；跨代理调用 → `FORBIDDEN` |
| `issue`/`renew`/`disable`/`seed` | **不做页面**（后端超管/控制台） | 身份走 `users.platform_admin === true`（B0 契约：云函数里不写管理员 openid 名单）。`issue`/`renew`/`disable` 只认超管；`seed` 是 bootstrap 例外：**只有磊城 admin（调用者自己的 `tenant_id` = 默认租户）能补种 `ZZZZZZ`**，传其它 code → `INVALID_PARAM 'seed 仅用于磊城 ZZZZZZ'`（第 24 轮 B24-1.2 关 R23-S-01；历史码不复用） |

---

## 五、页面路由表

| 路由 | 角色 | 职责 |
| --- | --- | --- |
| `pages/index/index` | 全部 | 入口分流：未注册→注册页；已注册→**用户进「加油」**、**工作人员进「订单」**、**财务 / 老板进「账面」**（需求方 2026-09-28 定，见 `docs/76`） |
| `pages/workbench/workbench` | —— | ⚠️ **已废弃（2026-09-28 需求方：不做工作台）**：不再有任何入口，文件按"不删未点名的东西"保留；别再往这里加功能 |
| `pages/register/register` | 用户 | 填写资料完成注册 |
| `pages/user/home/home` | 用户 | 我的记录：看余量、看提醒、记录一次加油 |
| `pages/user/service/service` | 用户 | **了解我们**（介绍位，本期内容留空；无价格、无下单） |
| `pages/user/request/request` | 用户 | **我要加油**：提交申报、看自己的进度、撤销未接的单 |
| `pages/user/store/store` | —— | ⚠️ **第 23 轮起废弃**（代理码取代门店码）：已从 `app.json` 摘掉、无入口；文件保留（同 workbench） |
| `pages/staff/requests/requests` | 工作人员 / 财务 / 老板 | **紧凑订单列表**：地址表头、状态、用量/应收/已收/实时欠款；只留接单或完成的主操作与详情 |
| `pages/staff/requests/detail` | 工作人员 / 财务 / 老板 | 订单完整信息与次要操作：取消、改预约、追加备注、终止作废，以及既有完成/自定义编辑能力 |
| `pages/staff/record/record` | 工作人员 | **记录（备忘录）**：工作人员自己随手记的事。**跟金额、订单、账面都无关** |
| `pages/staff/schedule/schedule` | —— | ⚠️ **已废弃（2026-09-28）**：排班是最早的骨架设计，入口被「记录」顶替；页面保留不删，但不再挂入口 |
| `pages/finance/summary/summary` | 财务 / 老板 | **账面**：月度收入/支出/结余/待确认、收入排行与按日流水；统计区随流水滚动折叠 |
| `pages/finance/ledger-stats/ledger-stats` | 财务 / 老板 | **年度账面统计**：12 个月收支柱状图 / 全年已确认收入用途圆形图；图表失败时仍显示文字明细 |
| `pages/finance/ledger-detail/ledger-detail` | 财务 / 老板 | 新增手工账、查看/编辑账目；订单账只改用途和备注 |
| `pages/admin/users/users` | 老板 | **用户**：用户列表、汇总、启停 |

### 5.1 角色与入口（`docs/05` Q-5 / `docs/72` B7+B8）

| 角色值 | 中文 | 入口（**底部条**；工作台已于 2026-09-28 废弃，见 §五 路由表） |
| --- | --- | --- |
| `user` | 用户（餐馆客户） | **加油** · 主页 · 了解我们（3）—— ⚠️ 2026-09-28 起**加油是第一格** |
| `staff` | 工作人员 | 订单 · 记录（2） |
| `finance` | 财务 | **账面** · 订单（2）—— ⚠️ 2026-09-28 起**账面是第一格** |
| `admin` | 老板 | **账面** · 订单 · 用户（3）—— ⚠️ 2026-09-28 起**账面是第一格** |

> ✅ **B-12（2026-09-28）：岗位校验已在云函数落地** —— 财务(`finance`) 能看**账面 + 全部订单**，
> 工作人员(`staff`) 只看**待处理订单**，用户管理仍只给老板(`admin`)。
> ⚠️ **前端隐藏按钮从来不算权限**：真正的拦截仍在云函数里（`AGENTS.md` 硬规则 1、2）；
> 账面页在云函数拒绝时会结束 loading、保留空状态并明确提示，**不白屏**（页面用例 `P-34`）。

> **UI 口径（"UI 不写死"：色值 / 位置全在 `utils/config.js`，页面只渲染）**：
> ⚠️ **第 13 轮（需求方给色 + 三条批注）口径 = 底色按状态一刀切，欠款只用一条红**
>（`utils/status.js` 的 `orderCardStyle(stateKey, status, alertDebt)`；落值与核算见 `docs/80` §26.7）：
> · 底色五档：**待接 = 浅蓝 `#EAF2FF`** · **进行中(已接) = 蓝 `#C9DDFF`（比待接深一档）** ·
>   **待确认 = 黄 `#FFF4E5`** · **已确认 = 绿 `#E8F5E9`** · **已取消 / 终止 = 灰 `#F1F2F4`**（这两个合成一档）；
> · 文字：**五档统一深色字，不做白字**（蓝档不做到"必须白字"那么深）；
> · 边条：**同色系深一档、看得见**（`stateGrayBar`/`statePendingBar`/`stateAcceptedBar`/`stateConfirmBar`/
>   `stateDoneBar`，条 vs 自己底色 3.16~5.23:1 —— 不是隐形同色条）；
> · **"和欠款有关的"只有一处红**：该客户**实时欠款 > 0** → 边条 `debtBar`（`#C5221F`，**统一一种红**），
>   盖掉状态色；**底色不动**（所以"进行中 + 有欠 = 蓝底红边"、"已确认 + 有欠 = 绿底红边"）；
> · 实现口径一句话：**底色 / 文字按状态取，`bar = 有欠 ? debtBar : 该状态自己的 *Bar`**；
> · 欠款判据第 12 轮起**只看实时欠款**（没欠款的待接单不再标红）；"未完成"是云函数下发的
>   **`unfinished`** 独立字段（只喂「欠款·未完成」筛选）；卡片档位由 **`stateKey` / `alertDebt`** 逐条下发
>   （两份副本由契约 **K-18** 守着）。
> ⚠️ **已作废（别再照它实现）**：第 6 轮"待确认黄 / 已确认白 / 其余透明底 / 要处理红"、
>   第 12 轮"有欠款 = 红底 / 其余 = 白底 + 状态色边"、以及第 13 轮中途那版"深蓝底 + 白字 + `edge*` 键"。
>   前两套的 `THEME` 键本轮已**删除**（键名会与 `state*Bg` 撞车 —— 同名键后者覆盖前者是静默 bug）；
>   `statusPending` / `statusConfirmed` / `statusPlain` / `statusAlert` / `statusAlertBg` 是第 6 轮那批，
>   仍有 `orderRowStyle()` 在用（订单列表**不再走它**），别删。
> 订单状态文案仍用 `orderStatusText()`（done 按 `confirmed` 显示 待确认 / 已确认）；
> `orderRowStyle()` 第 12 轮起**不再被订单列表使用**（保留不删）；
> 右下角“记一笔”浮球的位置 / 尺寸 / 配色 = `CONFIG.FAB`，**只在账面页**出现并避开底部导航；订单列表不再显示旧加号或手工代录面板。
>
> **第 16 轮账面 / 图表 / 订单圈排口径（B16 落地；键名先定死，样式归线 A）**：
> · **账面日卡与明细金额**：删除"收 / 支"文字，只留两个金额 —— 色值走 `THEME.ledgerIncomeText` /
>   `THEME.ledgerExpenseText` 两个键（页面按 config 拼成数据驱动的 `style="{{…}}"`，WXML 不写色值）；
>   ⚠️ **R3 口径（2026-10-05 真机反馈，X 同步）**：**收入＝正文深色 `#203129`、支出＝金棕 `#896142`、
>   欠款才用红 `#C5221F`**；本行原“收入绿 / 支出红”作废（图表气泡色是 `tipIncome/tipExpense`，不随本条）；
>   金额一律走 `utils/format.js` 的 **`shortMoney()`**（`<1万` 整数元、`≥1万` `x.x万`，整万不带 `.0`）；
>   超长**单行不换行** —— 线 A 的样式钩子类名 = **`ledger-amount`**（占位：`white-space:nowrap` +
>   `overflow:hidden` + `text-overflow:ellipsis`）；页面另有内联兜底，A 补齐后自检那条 class WARN 自会消失。
> · **年度柱状图**：canvas 上**不画任何文字**；点柱子 → 覆盖在画布上的气泡 `view`（类名 **`ledger-tip`**，
>   归线 A16-1：白底 / 圆角 / 轻阴影 + 左右夹紧），内容"收 ¥x / 支 ¥y"（绿 / 红，同两个 THEME 色）。
>   命中区由 `drawBars` 记下（CSS 像素 `x / width / top`），判定见 `utils/ledger.js` 的 **`hitBar()`**：
>   半径 = `max(CONFIG.ledger.chartHitPadPx = 8, 柱宽/2)`，点空白 → `-1`（气泡收起）。
> · **账面滑到底跨月**：`summary.onStreamEnd` 在本月 `hasMore=false` 时调 **`loadPreviousMonth()`** ——
>   取上一月、**append（不 reset）**、`month / monthText` 跟着切、`hasMore` 用新月那次的返回值；
>   下限 = **`CONFIG.ledger.earliestMonth`（第 22 轮 B2 起 = `2026-01`，当年 1 月；跨年后由 X 复核）**，
>   到下限不再发请求；**顶部统计不跟着回退**。
> · **订单第二排 5 个圈（第 16 轮重排）**：**全部 / 待确认 / 进行中 / 待接 / 筛选**；
>   「待接」= 服务端原始状态 `status='pending'`；**「已确认」不再占圈**，改从「筛选」弹层进
>   （弹层里的状态 = 已确认 / 已取消 / 终止）。
>   ⚠️ 第 17 轮**只改空态文案**（见上一段），圈排与参数一字未动。
> · **统计图标**：`images/ui/ledger-chart.png` 第 16 轮换了原件（3489 B / `C6C39B2E…`），
>   `ICON.ledgerChart` 路径不变（契约 **K-21** 守哈希）。
>
> **第 17 轮（B17）收美口径 —— 年度页只留图 / 跨月整页单月切 / 订单空态跟圈**：
> · **年度统计页只留图**：卡片标题与两张文字明细卡**整块删掉**；全年合计三块走 `shortMoney` 并挂
>   **`ledger-amount`**；**12 个透明命中层** = `.ledger-hits`（绝对定位盖住 canvas）里的 **`.ledger-hit`**
>   （`wx:for` 12 个月、只认 `data-index`）—— **页面不再做任何坐标换算**（canvas 上没有点击绑定）；
>   点格 → 该月气泡 `.ledger-tip`（`收 / 支`，`shortMoney` 自带 ¥），**同格再点收起**、
>   **income / expense 都是 0 的格子 = 空白 → 收起**；第 1 格 `left:0`、第 12 格 `right:0;left:auto`（不加 translateX）。
> · **柱状图 = 上下镜像单柱**：每格 1 根居中、柱宽 `CONFIG.ledger.chartBarRpx`（26rpx 按 `windowWidth/750` 换算，
>   **不写死 px**）、中线 = `height/2`、收入向上（`chartIncomeColor`）/ 支出向下（`chartExpenseColor`）、
>   比例 = 12 个月 `max(income, expense)` 的最大值、上下各留 ≥12px、**零数据月一根都不画**；
>   **绘图里不许出现任何画文字的调用**（第 15 轮那行已删）。
> · **账面跨月 = 整页一起切、列表只装当前月**（`summary.switchStreamMonth`）：标题 / 顶部统计 / 列表
>   永远同一个月，`overview` + `list` **两个都成功才切**（失败原样不动 + toastError）；滑到底切上一月、
>   滚回顶切下一月（上界 = `ledger.currentMonth()`，下界 = `CONFIG.ledger.earliestMonth`）；
>   距上下边界 1 屏（`streamHeight`）时**静默预取**（30s 有效，命中就不重复请求）；切完上"边界 88rpx + 800ms"双锁
>   防乒乓；尾部文案 = 「继续下滑看上一月」/「已到最早可查月份」，切月取数中显示「正在加载…」。
>   ⚠️ 第 16 轮那版"跨月 append（`loadPreviousMonth`）"**已作废**（真机上出过"标题 8 月 / 列表 10 月"）。
> · **月 / 年抬头整块可点**：`bindtap` / `aria-label` 在 `.ledger-primary` 上，**内层不再挂同一个 handler**
>   （同一次点击触发两回 = 什么都不切）；可点高度 ≥88rpx 由线 A 的样式保证。
> · **订单页空态文案跟圈走**：待接「没有待接订单」/ 进行中「没有进行中订单」/ 待确认「没有待确认订单」/
>   纯「全部」=「还没有订单」；任何筛选（时间 / 关键词 / 欠款·未完成 / 弹层状态）生效时统一「没有匹配的订单」。
> · **第 17 轮补丁 U-17（气泡定位 + 字号）**：气泡 `top` = **固定锚点 `0`**，锚点容器是 WXML 里
>   只包 canvas + 气泡的 **`ledger-chart-wrap`**（`position:relative`，走数据驱动样式，不依赖 `.wxss`）；
>   ⚠️ **不再量"画布 / 卡片方框"做差值** —— 这版基础库第二次选择器取不回卡片方框（落成 0），
>   会把"画布的页面坐标"当成"卡片内偏移"（U-17 真机表现：气泡贴到画布底边）。气泡两个金额挂
>   **`fs-32`**（32rpx = 16px，过适老下限）。命中层 `.ledger-hits` **不进**这层包装（它相对卡片
>   `top:32rpx` 定位，进包装会整体下移）。
> · **第 17 轮微补丁 U-18（气泡别压右上角图标）**：右侧三格 —— **10 / 11 / 12 月（`index >= 9`）**——
>   的气泡改**贴右锚定** `right:12%; left:auto`（**不加 `translateX`**）：右缘固定在容器 88% 处，
>   离右上角 88rpx 切换图标的竖带（左缘 ≈89.6%）留 ≈1.6% 的缝，且**不随气泡宽度变化**；
>   第 1 格仍 `left:0`、其余中间格仍居中（第 9 格居中 + 半宽 15% 的最坏右缘 85.83% 也够安全）。
>   ⚠️ 别把右侧三格改回居中式 —— 气泡一变宽就会吃进图标（U-18 就是这么来的）。
>
> **第 18 轮（B18）真机四条反馈的定稿 —— 无缝跨月 / 柱子与命中 / 金额省略 / 双图同页**：
> · **账面跨月 = 无缝连续列表**（`summary.appendPreviousMonth`）：滑到底先翻本页下一页，翻完**追加上一月**
>   （append，**不 reset、不跳顶、不切标题**）；月与月之间插 **`[data-part="month-separator"]`** 月份分隔行
>   （左月份、右「总支出 … ・ 总入账 …」，`shortMoney`；该月 overview 没取到就只显示月份）。
>   **表头跟视口**：`wx.createIntersectionObserver(this).relativeTo('.ledger-stream')` 观察这些分隔行，
>   维护 `monthTops` 后取"最后一个越过分隔行"的月份（`onMonthObserver` → `applyHeaderMonth`）——
>   切换时**只 setData `month` / `monthText` / `overview`**，**绝不重置 `days`、绝不动 `streamScrollTop`**；
>   每月的 overview 静默取一次并缓存（`.monthCache`；失败保持旧数字、不弹错）。上滑只是回看已加载月份，
>   不自动加载更新的月份；到 `CONFIG.ledger.earliestMonth` 只显示「已到最早可查月份」。
>   `changeMonth`（箭头 / 选择器）仍是**唯一**的"reset 到某月"入口。
>   ⚠️ 已作废：第 17 轮"滑到底整页替换成上一月 + 回顶双向切换"（真机否掉：卡、乒乓、看一半被踢走）。
> · **年度页双图同页**（`ledger-stats`）：**圆在上、柱在下**，共用年份；**没有"柱/圆切换"**（旧字段与旧方法都删）。
>   饼图**可点**（`onPieTap` 用 `event.detail.x/y` + `pieLayout()` / `hitPie()`，**不取 DOM 方框**）→
>   气泡「用途 … ¥x（x.x%）」，点空白 / 同扇区再点收起；两个气泡都挂在 `ledger-chart-wrap` 里。
> · **柱子几何（`utils/ledger.barLayout`，画图与点击同一套数学）**：柱宽 `CONFIG.ledger.chartBarRpx` = **48rpx**
>   （按 `windowWidth/750` 换算，**不写死 px**）、中线 = 高度一半（浅灰 1px）、收入向上 / 支出向下、
>   零数据月一根都不画；**点过的格子给"这根柱子"描同色系深一档的边**（`activeIndex`；
>   真机反馈要删的"整列灰底"是 `.ledger-hit:active`，归 A 删）；气泡 `top` = 该格较高柱顶 − 气泡高 − 6px
>   （`CONFIG.ledger.chartTipHeightPx`，**纯数学、不量 DOM** —— U-17 的坑）。
> · **金额省略号（六处全上）**：规则 `white-space:nowrap; overflow:hidden; text-overflow:ellipsis;` +
>   容器 `min-width:0`。六处 = ①折叠摘要条（入/出/待，`.ledger-summary > view`）②抬头三小项（`.ledger-metric > view`）
>   ③日卡头顶 + 明细行（`.ledger-amount`）④年度页全年合计（`.ledger-amount`）⑤气泡金额（`.ledger-tip .ledger-amount`）
>   ⑥排行行金额（`.ledger-rank__row` 右侧）。**B 挂的钩子**：叶子加 `ledger-ellipsis`（①②⑥）或沿用
>   `ledger-amount`（③④⑤）+ 数据驱动内联样式兜底；容器加 **`ledger-ellipsis-box`**（`min-width:0` 的钩子，
>   等 A 落样式）；月份分隔行的类名 = **`ledger-month-sep`**。
> · **第 18 轮微补丁 U-19（气泡被画布盖住）**：画布顶部留一条 **"读数带"**（`CONFIG.ledger.chartReadBandPx = 40`
>   CSS 像素），两个气泡**都钉在带里**（`top = CONFIG.ledger.chartTipTopPx = 4`，饼图 `transform:translate(-50%,0)`）——
>   并且**柱子与扇形永远不许画进这条带**：`barLayout` 的柱高上限 = `mid − 读数带`（`usable = mid − 读数带 − 12`），
>   `pieLayout` 的圆心下移 `pieCyOffsetPx = 8`、半径夹到 `cy − (读数带 + 8)`（圆顶离画布顶 ≥48px），
>   `pieRadiusRatio` 0.36 → **0.30**。这样"点了哪根柱子 / 哪个扇区"由 `activeIndex` 的描边高亮表达，
>   读数由顶部气泡表达，**两者不再抢同一块像素**。其余口径（同格再点收起、零数据=空白、不取 DOM 方框）一字未改。
>
> **第 19 轮（B19）真机复看五条 + 参考图对齐的定稿 —— 中线 / 坐标兜底 / 表头量偏移 / 上拉 prepend / 亮色板 / 圆环**：
> · **柱状图中线整体下移**（B19-1）：`mid = height × CONFIG.ledger.barMidRatio`（**0.62**，不再是 `height / 2`）；
>   两侧可用高分开算 —— 收入侧 `incomeUsable = mid − 读数带 − 12`（变大 ⇒ 柱子更高），
>   支出侧 `expenseUsable = height − mid − 12`；零数据格 `top` 落在中线上。读数带 40px 与"零数据月一根都不画"**不变**。
> · **饼图坐标兜底**（B19-2）：`onPieTap` 的坐标按 `detail.x/y` → `touches[0]` → `changedTouches[0]` 取第一个有效值；
>   若落在画布**外**就按**页面坐标**处理 —— 用**单独一次** `boundingClientRect` 量 `#ledgerPieCanvas` 左上角再换算
>   （**不许链式**：U-17 的坑；量不到就按画布内处理）。命中逻辑 / 气泡位置 / `hitPie()` 一字未改。
> · **表头跟视口重做**（B19-3）：**作废**第 18 轮的 `IntersectionObserver`（真机上它在分隔行渲染前建立、
>   又只在越界瞬间回调 ⇒ 表头停在上个月）。改成 `measureMonthOffsets()`：**三条独立 query**
>   （`selectAll('.ledger-month-sep')` + `.ledger-stream` 方框 + `.ledger-stream` 的 `scrollOffset()`；
>   ⚠️ 必须用**类名** —— `docs/80` §40.3 #4 真机实测：页面内 `selectAll('[data-part="month-separator"]')` **取到 0 个**）
>   算出 `absTop[month] = 分隔行 top − 流水区 top + scrollTop`，缓存进 `this.monthOffsets`；
>   滚动时 `headerMonth = 最后一个 absTop ≤ scrollTop + CONFIG.ledger.streamHeaderSlackPx(4) 的月份`，
>   变了才 `applyHeaderMonth()` —— **只 setData `month` / `monthText` / `overview`，绝不碰 `days` / `streamScrollTop`**。
>   量偏移的时机：首次渲染后（`wx.nextTick`）、每次追加 / 上拉后、折叠展开后、`onReady`。
> · **上拉加载更新的月份**（B19-4）：`scroll-view` 加回 `bindscrolltoupper="onStreamTop"`；只有 `streamMoved`
>   （真的滚过 `CONFIG.ledger.streamMovedPx = 8`）且头部月 < 当前真实月才 `prependNextMonth()` ——
>   目标 = 头部月的**下一月**、上界 = `ledger.currentMonth()`，取数后 `mergeEntries` 合并、**prepend 到最上面**，
>   再按"末尾哨兵 `.ledger-stream-safe-end` 底边"的前后差值平移 `streamScrollTop`（`old + Δ`，沿用"先 −1 再 +1"的触发技巧）⇒ **视图不跳**；
>   已是最新月 → 顶部提示 **`.ledger-stream-top`**「已是最新月份」，零请求。下界仍是 `earliestMonth`。
>   ⚠️ **微补丁 U-21（回写 2026-10-02）**：锚定是**程序化**改 `streamScrollTop`，由此来的 scroll 事件**不是用户滚动** ——
>   从列表重建那一刻起开 **`beginAnchorAdjust()` 抑制窗**（`CONFIG.ledger.anchorAdjustMs = 600`），
>   窗内 `onStreamScroll` **跳过折叠/展开分支**（`statsCollapsed` 保持原值），**表头跟随照常**；
>   到点由定时器兜底清（"先 −1 再 +1"会来 1~2 次事件，所以不能只认第一次）。不加这一层，锚定一步跨过
>   `collapseAtPx` 会把展开的统计区折起来（流水区顶 374→216px），屏幕上锚点仍有 ~100px 位移（A 实测，`docs/80` §44.5）。
>   ⚠️ **微补丁 2 / U-23（回写 2026-10-02）**：补偿量改成**屏幕坐标闭环**，**作废**"末尾哨兵
>   `.ledger-stream-safe-end` 底边高度差"那版（差值里混进抬头卡换月的高度变化 +92.3px 与 `loadingMore`
>   占位行的 ~21px，实测仍差 113.5px，`docs/80` §四十五）。新口径：
>   ① prepend 前记"**视口里第一个可见的月份分隔行**"（没有就取第一张日卡）的**屏幕 top** + 类名 + 下标 + 该类元素个数；
>   ② prepend 后量**同一元素**（下标按插入行数平移：`新下标 = 原下标 + 个数差`，**不许用 0 号**），
>   `d = top − anchorTop` 补进 `streamScrollTop`，两轮之间 `wx.nextTick` + **120ms**（`ANCHOR_SETTLE_MS`）；
>   ③ 最多补 **2 次**（`ANCHOR_MAX_ROUNDS`），`|d| ≤ 1px` 收口（`ANCHOR_TOLERANCE_PX`）；
>   两轮后仍 > 4px 就**如实返回** `{ ok:false, delta }`（`ANCHOR_REPORT_PX`，不硬凑）；
>   ④ 量不到锚点/元素被挤没 → `ok:false`，**不动位置**（不猜）。
>   实现都在 `pages/finance/summary/summary.js`：`captureAnchor()` / `anchorLoop()` / `applyStreamTop()` /
>   `measureRects()`（一律**类名**选择器）；`ANCHOR_*` 七个常量放在该文件顶部（本轮任务书只许改这一个文件）。
> · **统计配色提亮**（B19-5，只动图表色，状态色 / 欠款红 / 文字色一个没动）：
>   `chartIncomeColor #43A047`、`chartExpenseColor #F57C00`、`chartIncomeActiveColor #2E7D32`（描边深一档）、
>   `chartExpenseActiveColor #E65100`、`chartPalette ['#43A047','#5B8FF9','#E89300','#9C8FD4','#4DB6AC','#FF8A65']`（顺序 = 用途固定；
>   ⚠️ **微补丁 U-22**：第 3 色琥珀 `#F5A623` → **`#E89300`** —— 前者在画布底 `#FBFCFD` 上只有 1.97 < 2.0，压深后 2.38 过线）；
>   另加图表辅助色 `chartAxisTextColor #8A9099` / `chartGridColor #EEF0F3` / `chartHaloColor #FFFFFF` / `chartGuideColor #B6BCC4`，
>   以及深色提示用的 `THEME.tipSurface #2E3338` / `tipText #FFFFFF` / `tipIncome #A5D6A7` / `tipExpense #FFCC80`。
>   对比度由线 A 复核并给数字。
> · **参考图对齐**（B19-6）：① 饼图改**圆环**（内径 = 半径 × `chartDonutInnerRatio` 0.55、扇区留 `chartDonutGapPx` 1px 白缝，
>   洞里不算扇区）；② **引线标签只标占比前 2 名**（`chartLeaderLabelCount = 2`，「用途 xx.x%」32rpx，从扇区中线画 1px 浅灰引线）——
>   ⚠️ 这条**取代**第 17/18 轮"图上不写字"的旧口径（**只放开这 2 个标签 + 3 档刻度，别再加**）；
>   ③ 圆环下面加回**图例列表**（色点 + 名称 + 比例条 + 金额 + `›`，**整行可点** = 点该扇区）：钩子
>   `.ledger-legend` / `__row` / `__dot` / `__name` / `__bar` / `__bar-in` / `__amount` / `__more`（样式归 A）；
>   ④ 柱状图加 **3 档 Y 轴刻度**（`¥最大 / ¥中值 / ¥0`，32rpx 深灰 + 白底垫块）与对应 **3 条极浅网格线**（`¥0` 就是中线）；
>   ⑤ 提示框换**深色**（深灰底 + 白字，金额浅绿 / 浅橙，下方 8px 三角 tail —— 样式归 A），被选中的柱 / 扇区
>   从**读数带下沿**往下引一条竖直虚线（3px 实 / 3px 空，`chartGuideColor`）：**柱**画到该格柱顶为止（不压在柱身上）、
>   **扇区**画到扇区中线的 0.8r 锚点；两边都**不许进读数带**（U-19 的约束不变）。
>   **不做**：参考图里的每日对比第二张图（我们是月维度）、7 档刻度（画布小 + 字号 ≥32rpx，3 档够）。
>
> **第 8 轮订单页骨架（类名先定死，样式归线 A）**：自定义导航
> `nav / nav__bar / nav__back / nav__title / nav__acts / nav__act / nav__icon`
> （**标题绝对定位真居中**；右侧**只剩刷新图标**，"…"已删，其余状态都进了筛选弹层）；
> 第二排 **5 个圈**（普通 flex，不再横滑；时间 / 排序 / 搜索不再常驻）——
> ⚠️ 顺序已被第 16 轮改成 **全部 / 待确认 / 进行中 / 待接 / 筛选**（见上一段）；
> 「筛选」弹层顺序：状态 → 欠款·未完成 → 时间 → 排序 → 搜索 → **一键重置**；
> **任一筛选非默认 → 「筛选」圈高亮**；列表为空时圆排照常在，并显示"点「筛选」换个条件看看"。
>
> **第 10/13 轮：进页面提速与视图恢复（`utils/cache.js` + `utils/session-state.js`）**
> · 七个底栏页面都按 `openid + route` 保存会话级滚动/筛选/展开状态；不保存 loading、报错或未提交表单。
> · 数据页（含 `user/home`、`user/request`、`user/service`、`staff/requests`、`finance/summary`、`admin/users`）走
>   "**缓存先渲染 + 30 秒新鲜期 + 脏标记**"；缓存键 **`cache:<页名>:<openid>`**
>   （**按 openid 分**，换号绝不串数据）；新鲜期内且不脏 → `onShow` 不发请求；
>   写操作（记账 / 接单 / 结清 / 停启用 / 完成）后 `markDirty('<页名>')` 强制重拉。
> · 首屏请求从 `onShow` 提前到 **`onLoad`**；`finance/summary` / `admin/users` 另加
>   `initialRenderingCache: "static"`（基础库 2.11.1+）。
> · 边界：缓存只在**本机**；别的设备产生的新数据，本机最多滞后一个新鲜期（30 秒）。
> · `oilRequest.updateOrder` 的白名单**新增 `amount`**（加油量，`0 < amount ≤ order.amountMax`，
>   两份副本由 **K-17** 守）；详情页"进行中"填写区用它；「完成并记账」仍走
>   `oilRecord.add` 代录（**同一套完成流程**，不另开路径）。

### 5.3 「订单」「记录」「账面」是三件事（需求方 2026-09-28 定）

| 名字 | 是什么 | 性质 | 谁能看 |
| --- | --- | --- | --- |
| **订单** | 处理申报单：列表只呈现核心信息，次要操作进详情；接单 → **完成时填金额与备注** → 已完成 | 写 | 工作人员 / 财务 / 老板 |
| **记录** | **备忘录** —— 工作人员自己随手记的事 | 写自己的 | 工作人员 |
| **账面** | 月度统计 + 收入排行 + 按日流水；可新增/编辑手工账，订单账只改用途/备注 | 读写（云函数白名单） | 财务 / 老板 |

> **金额与备注从订单页提**（需求方原话），所以完成表单**长在订单页里**，不跳去别的页面。
>
> ⚠️ **「记录」是备忘录，不是台账、不是记账、跟钱无关**（需求方 2026-09-28 明确）。
> 这一页被理解错过两次，都写在 `pages/staff/record/record.js` 的文件头里：
> ① 必须带 `requestId` 的记账表单（错）② 只读的收款流水台账（错）③ 备忘录（对）。
>
> ⚠️ **工作人员有「记录」但没有「账面」**：账面是汇总，按 `docs/05` Q-5 只有财务和老板能看。
>
> ⚠️ 备忘录的**存储属"逻辑后补"**：还没有集合与云函数，所以本期保存只给一句
> "功能开发中"，列表是空态 —— 页面**故意不发请求、也不做本地暂存**
> （本地暂存会在用户手机里留下一批将来要迁移的数据）。见 `docs/76` B-14。

### 5.2 适老化的字写在哪儿（**交接项**）

需求方的硬要求是"正文 ≥ 32rpx、关键数字 ≥ 40rpx 且加粗"。
**字号属于 `.wxss`，而 `.wxss` 归线 A** —— 线 B 不碰。
所以本期线 B 把字号写在 **WXML 的内联 `style`** 里（wxml 属线 B）。

> **给线 A 的交接**：将来把这些内联字号收进 `app.wxss` 或页面级 `.wxss`，
> 线 B 不反对，但**请一次做完并复跑 `tools/selfcheck.ps1`**。

---

## 六、云开发的权限设置（部署时必须逐项核对）

| 集合 | 控制台权限档位 |
| --- | --- |
| `users` | 小程序端权限最小的一档 |
| `shifts` | 小程序端权限最小的一档 |
| `oil_records` | 小程序端权限最小的一档 |
| `service_items` | 小程序端权限最小的一档 |
| `requests` | 小程序端权限最小的一档 |
| `ledger_entries` | 小程序端权限最小的一档 |

> **下拉措辞各版本不同**（「所有用户不可读写」/「仅管理端可读写」等），判断标准：
> **选「所有用户都读不了、也写不了」的那一档**。
>
> 云函数属于**管理端**，拥有全部读写权限，**不受该设置限制**（官方原文），
> 所以前端不需要任何直接读数据库的权限 —— 关到最小即可。
> **前端不直连数据库，是这个架构最重要的安全前提。**

---

## 七、"可复制给其他代理"的关键

新代理接手时，只需要读三样东西就能无缝续接：

1. `docs/00~30`：规范与决策记录
2. `utils/config.js`：所有可配置项（换公司只改这里）
3. 本文第四节：云函数接口契约

**换一家公司做复制时，改动点被刻意收敛为**：
`config.js` 里的公司信息与阈值 → 集合名保持通用 → 页面文案。

---

## 八、R6 客户兼容行、即时账单与用油提醒实现口径（2026-11-24）

- 客户聚合键：`tenant_id + _openid`；兼容投影仍写入现有`users`行，不新增第二套客户主表。
- 参考油价：`referenceOilPriceFenPerLitre`为0..1000000整数分/升；更新时用事务传播同openid兼容行，读取取最近更新时间。
- 当前欠款：`max(0, Σ同openid有效debt_amount - debt_settled_total)`；历史订单欠款字段保持原值，读面仅在实时汇总中抵扣结清。
- 客户最近资料：合并`oil_records`与结清记录，统一倒序、限量返回；客户、门店和代理均按当前上下文与权限收窄。
- 账单用途：订单账可更正业务用途与备注图片，不改变订单、客户、租户、账本和`source_type`。用途集合由`utils/config.js`单源维护。
- 备注图片：`remarkFileIds`最多5项，只接受本环境`cloud://`文件ID；保存后写`ledger_revisions`、源记录修改记录和统计失效。
- 用油估算：最近5个有效完成订单，容量取5单最大升数，日均取第2至第5单加油量/首末单天数，当前余量按时推减；少于5单或跨度不足返回不可估算。
- R11 已关闭旧低油提醒。用油页不调用订阅授权，油量定时器及订阅写入默认关闭。保留旧资料集合 `oil_reminder_profiles` 的仅管理端权限，不清理历史数据。
- 夜间模式：仅`light/dark`单一开关；历史`system`值读取时按`light`处理，不再监听`wx.onThemeChange`；偏好按账号版本CAS保存，不跨账号继承。
- 分享：老板默认路径`/pages/index/index?c=<publicAgentCode>`；公开代理码只作预填，不授予绑定或业务权限。
