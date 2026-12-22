# 磊记项目 9 · 从空白 test 环境到会员沙箱验收

[进度与授权](76-todo.md) · [R13 联调任务书](../tasks/r13-test-login-20261221.md) · [运行配置](migration/runtime-config.md) · [六种会员卡与支付变量](migration/r10-payment-checklist.md)

2026-12-21 首次检查时 test 为空。需求方授权部署登录与会员状态四函数，已初始化 13 个管理端集合。当前结果见[验证记录](80-verification.md)。支付、发货路由、真实通知和正式环境不在这次授权内。

## 第一步　确认打开的是测试副本

1. 项目 9 根目录默认连接正式业务库 cloud1。联调使用本地 `output/r13-test-20261221/project`，核对项目名 `leicheng-ledger-migration-test` 和 AppID `wx18411c8100c8cf95`。不要直接使用根目录或未改配置的归档包。
2. 控制台选 test，复制完整环境 ID。比对副本 `utils/config.js` 的 cloudEnv、`cloudbaserc.json` 的 envId 和官方 CLI 的目标环境。三者必须相同。R13 副本只含 authAccount、activationService、agentCode、tenantSettings 四个函数。旧 R12 副本仅保留作为前端编译记录，不要用它重新部署。
3. 本地 `output/r13-test-20261221/fixed.json` 记录 R13 基线文件大小及 SHA256。R14 在此基础上同步了 5 个前端文件，更新后的校验值见 `output/r14-owner-20261221/final-sync.json`。副本只用于本轮联调，代码更新后重新生成。禁止复制正式库数据、密钥或本地私有配置。

### 新拉取仓库时如何重建副本

`output/` 不进 Git。若本地没有副本，在项目 9 根目录用 PowerShell 导出以下范围。选一个新的空目录，保留已有证据。以下命令只导出源文件，导出的初始配置仍指向 cloud1。

~~~powershell
$target = 'output/r13-rebuild/project'
if (Test-Path -LiteralPath $target) { throw '目标目录已存在，请换用新的空目录' }
New-Item -ItemType Directory -Path $target -ErrorAction Stop | Out-Null
$archive = 'output/r13-rebuild/source-cloud1-defaults.tar'
git -c core.autocrlf=false archive --format=tar -o $archive 9af00f3 -- app.js app.json app.wxss cloudbaserc.json project.config.json sitemap.json images licenses components pages styles utils cloudfunctions/authAccount cloudfunctions/activationService cloudfunctions/agentCode cloudfunctions/tenantSettings
if ($LASTEXITCODE) { throw '导出失败' }
tar.exe -xf $archive -C $target
if ($LASTEXITCODE) { throw '解包失败' }
~~~

只改副本内三份文件。将 `project.config.json` 的 projectname 设为 `leicheng-ledger-migration-test`。把 `utils/config.js` 的 cloudEnv 和 `cloudbaserc.json` 的 envId 都改为控制台复制的 test 完整 ID。将 functions 列表限定为导出的四个目录，每项只保留 name、timeout（20 秒）、installDependency（true）。保留云函数内正式库保护逻辑，按下一节单独设置登录环境。导入前逐项复核。

## 第二步　先验证登录和会员页

核对独立复核结论、开发者权限和授权范围。[R13](../tasks/r13-test-login-20261221.md) 首批只走老板开通与会员状态。先按实际路径核查下表。创建前重新列出集合，已有同名集合须先检查权限和索引。所有敏感集合均须核实仅管理端读写，权限未确认前不要写入账号或测试资料。

| 使用场景 | 对照的集合 | 核查重点 |
| --- | --- | --- |
| 账号登录与重试 | accounts、account_credentials、account_sessions、auth_throttle、request_keys | 账号、凭据、会话、限流与请求幂等 |
| 成员与老板身份 | tenant_memberships、owner_entitlements、users | 成员关系、老板资格及旧业务用户映射 |
| 老板开通与会员页 | tenant_settings、ledger_books、agent_codes、tenant_subscriptions | 核对 agent_codes.code 唯一索引，首次开通建立免费版订阅 |
| 按功能核对 | account_device_grants、auth_challenges、activation_codes | 分别用于设备登录资格、验证码挑战、旧激活码兑换。核对会话恢复和撤销路径，普通老板开通不需要兑换旧激活码 |
| 后续支付联调 | payment_orders | 按 [payment_orders 索引](migration/payment-orders-index.json) 核对单号唯一索引与账户时间索引 |

- 管理员给 authAccount 显式配置 `R4_ENTRY_ENV_ID` 为 test 完整 ID。缺省值指向 cloud1，环境不匹配时登录会返回 `AUTH_FAILED`。核对 `R4_ENTRY_APP_ID`，独立生成 32 字节随机值，以 64 位十六进制在云端设置 `AE_REQUEST_HMAC_KEY`。按运行配置核对代理码所需变量。不要在聊天或日志粘贴密钥。
- 每批先列出目标函数，备份已有云端源码和脱敏配置。新函数记录此前不存在。用微信开发者工具官方 CLI 显式指定测试副本和 test 完整 ID，逐个指定函数并在云端安装依赖。部署后重新下载，排除 node_modules，逐文件比对字节与 SHA256，核对状态、超时和环境。任一项不一致就停止。
- 首批只验证 authAccount、activationService、agentCode、tenantSettings。使用独立测试账号登录、创建老板身份、打开代理码及会员页。核对免费版、初级会员、高级会员和已用人数。旧会员重新进入也须显示现名。会员状态由 agentCode.planStatus 提供。支持支付的客户端还会尝试调用 paymentService.listMembershipCards，首批未部署该函数时可能提示“套餐暂时无法读取”。此时只验会员状态，不判为支付菜单通过。记录当前额度和到期时间。未配齐依赖时先定位相应错误。

- R14 先验证页面跳转。账面依赖 ledgerBook、ledgerList，用户列表依赖 userList。R15 已补齐这三个接口。分别记录页面路径和数据错误，不要切到正式库补测。

### R15 账面与用户首屏联调

- 登录和点页面继续用 R13 测试副本。部署本轮三个函数使用 `output/r15-test-20261222/project`。相邻 `check` 只供离线回归，配置指向正式环境。重建部署副本时沿用第一步的独立目录流程，版本改用 `6a62382`，导出函数和 functions 列表均仅选 ledgerBook、ledgerList、userList。
- 微信开发者工具负责函数部署与下载。CloudBase CLI 负责集合权限、运行配置与超时。两者登录状态独立。若报 AUTH_FAILED，使用管理 test 的账号完成官方设备授权，再复查目标环境。不得把登录信息或签名值写进前端、日志和 Git。
- 先核对现有集合。账面月汇总与流水还需 oil_records 和 ledger_entries，仅在 test 缺失时建空集合。设为 ADMINONLY，回读权限并确认前端直读被拒。userList.employeesV2 在空列表时也要求服务端 REFERRAL_TOKEN_SECRET。按[运行配置](migration/runtime-config.md)为 userList 独立配置测试环境签名，不复用正式密钥。三个函数目标超时均为 20 秒。
- 模拟器未带 contextToken 时，验证 ledgerBook.list、ledgerList.overview、ledgerList.list、ledgerList.annualOverview、userList.employeesV2 均拒绝返回数据。本人登录老板后再验证工作账本、月收支、年汇总、流水和员工列表。空列表应能正常展示。agentCode.pendingChanges 另按微信身份校验，单独核对归属申请。本轮不通过新增账目或员工验证。

### R13 真实环境检查

- 四个函数的 `package.json` 均将 sax 固定为 1.8.1。Node 16.13 下重新安装依赖若拉到 sax 2.0.0，可能在载入微信 SDK 时抛出 `WritableStream is not defined`。参见[腾讯云故障公告](https://docs.cloudbase.net/changelog/announcement/sax-2-nodejs16-function-deploy-issue)。后续新增支付或其他函数要先核对其自身的依赖与运行时。
- 新函数首次创建时，CLI 可能在 Creating 阶段就尝试更新代码。即便退出码为 0，也要检查失败信息。出现该错误时先下载已有版本，确认是本次创建的空模板，再等到 Active 后重试一次。回读时核对代码和实际安装的 sax 版本，再通过模拟器调用只读接口。不能仅靠状态判断可用。
- 核对 [ADMINONLY 设置](https://cloud.tencent.com/document/product/876/34819)及[回读结果](https://cloud.tencent.com/document/product/876/34821)。客户端只用不存在的固定 ID 检查拒绝读取，不写探针数据。代理码集合需有 `agent_codes_code_unique`，字段 code，方向升序，唯一。
- 手机验收时由测试人员本人确认登录和手机号授权，选择老板，补齐测试资料后应直接进入「账面」。点「用户 → 代理码」，验证返回键回到「用户」。再次登录仍应进入「账面」。若单独打开代理码页，可点「进入账面」。再检查会员页，首次应为免费版 10 人，页内两档为初级会员和高级会员。测试时不要分享二维码，代理码图片使用体验版路径。短信和旧激活码兑换不在本轮范围。

## 第三步　验证沙箱发货

以下为后续阶段。仅在另行授权后，基于已审查的版本单独准备 paymentCallback 和 paymentService 及支付集合。R13 四函数副本不含支付后台。

1. 按[支付清单](migration/r10-payment-checklist.md)先准备 paymentCallback，再准备 paymentService。两端显式配置 `VIRTUAL_PAY_ENV=1` 和同一套沙箱密钥。选择 test 不会自动切换支付环境。核实 `xpay_goods_deliver_notify` 能独立送达测试回调，不能覆盖现网路由。路由无法隔离时停止。
2. 初始保持 `MEMBERSHIP_PAYMENT_ENABLED`、`MEMBERSHIP_LONG_CARDS_ENABLED`、`PAYMENT_ENABLED`、`MEMBERSHIP_REMINDER_ENABLED` 为 0，`VIRTUAL_PAY_QUERY_ENABLED=1`。先验证无法新建付费单。明确测试对象和权限后，仅在 test 按授权开启会员新单。
3. 首笔沙箱选初级会员月卡，核对 5000 分、30 天、100 人。查订单、回调、到账和重进页面，重复通知与查单只能发放一次。取消或未确认时不能加权益。若出现真实扣款提示，立即停止。两档季卡的 ID 后缀 `_120` 不参与计算，均发 90 天。年卡均发 365 天。
4. 另行验证到期提醒。每次支付成功时申请一次授权，拒绝不影响到账。到期日前第 3 天按北京时间处理。核齐模板 ID、权限、索引和定时器后再单独部署 membershipReminder。用油仅展示估算，`OIL_REMINDER_ENABLED` 保持 0。测试完成后关闭新单，未决订单继续保留查单和回调。

## 历史手册

以下保留早期项目、环境和命令以便追溯。不要直接执行旧部署、初始化、清库或支付步骤。

## 0. 你手上有什么（先看一眼，心里有底）

```
页面、7 个云函数、项目文档、自检脚本与 10 套离线用例（精确数量以当次 selfcheck 输出为准）
第 12 轮已完成预览与真机；第 13 轮新增账面功能必须重新跑自检、预览、云端哈希与真机，不沿用旧证据
```

---

## 1. 先确认三件事（只有你能做，约 30 分钟）

| # | 要确认什么 | 去哪看 | 为什么它重要 |
| --- | --- | --- | --- |
| 1 | **油是哪一类** | 营业执照的「经营范围」那一行字 | 决定服务类目；若是危险化学品，**不能在线卖**，小程序只能做台账 |
| 2 | **主体是不是企业** | 微信公众平台 → 设置 → 主体信息 | 个人主体做不了这个项目（开不了微信支付、类目窄） |
| 3 | **appid 是谁的** | `project.config.json` 里的 `wx0844ba8848cfeec9` | 不是公司的号，上线前必须换，否则类目和成员名额全对不上 |

> 这三条不确认就往下走，后面大概率白干。AI 不替你猜。

---

## 2. 建第一个回滚点（2 分钟）

`.git` 目录对 AI 是只读的（实测 `Permission denied`），**这一步只能你执行**：

```
cd C:\Users\180423\WeChatProjects\miniprogram-7
git add -A
git commit -m "初始化：文档、骨架与测试用例（业务代码未验证）"
```

**完成标志**：`git log --oneline` 能看到 1 条提交；`git status` 干净。
（`project.private.config.json` 已被 `.gitignore` 排除，不会提交你的本地私有配置。）

---

## 3. 打开项目，看能不能编译（5 分钟）

1. 打开**微信开发者工具** → 导入项目 → 目录选 `C:\Users\180423\WeChatProjects\miniprogram-7`
2. appid 先用你自己的测试号也能跑；有公司号就用公司号
3. **顺手把服务端口打开**：工具 → 设置 → 安全设置 → 服务端口 → 打开
   → 开了之后，AI 就能用命令行代你跑编译，不用你每次手点

**完成标志**：模拟器里出现首页；调试器「Console」没有红色报错。

---

## 4. 开通云开发环境（5 分钟）

1. 开发者工具顶部点 **「云开发」** → 按引导开通（选按量付费或免费额度）
2. 记下**环境 ID**
3. 打开 `utils/config.js`：
   - 只有**一个**环境 → `cloudEnv: ''` 留空即可（走默认环境，不用改）
   - 有**多个**环境 → 把环境 ID 填进 `cloudEnv`

**完成标志**：云开发控制台能打开，左侧能看到「数据库 / 云函数 / 存储」。

---

## 5. 建 5 个集合 + 设权限（10 分钟，**全流程最关键的一步**）

云开发控制台 → 数据库 → 集合管理 → 添加集合，逐个建：

| 集合名 | 权限档位 | 为什么必须是这一档 |
| --- | --- | --- |
| `users` | **小程序端权限最小的一档** | 存手机号与客户名单，泄漏等于把客户资料公开 |
| `shifts` | **小程序端权限最小的一档** | 员工看自己的班次也走云函数，前端不需要直连 |
| `oil_records` | **小程序端权限最小的一档** | 用户只看自己的记录，同样走云函数 |
| `requests` | **小程序端权限最小的一档** | 订单含客户、金额和状态，全部读写走云函数 |
| `ledger_entries` | **小程序端权限最小的一档** | 手工收支与欠款回收属于敏感账目，只允许管理端云函数读写 |

> ⚠️ **各版本下拉措辞不一样**，别去背名字。判断标准只有一条：
> **选「所有用户都读不了、也写不了」的那一档**（有的版本叫「所有用户不可读写」，有的叫「仅管理端可读写」）。
>
> **为什么这样选不会影响功能**：官方文档原文 ——「**管理端运行在云函数上，拥有所有读写数据库的权限**」，
> 云函数**不受这个下拉框限制**。而本项目的**前端一次都不直连数据库**（全部走云函数），
> 所以把小程序端关到最小，功能照样正常，安全性最高。

再建索引（集合 → 索引管理 → 添加）：

| 集合 | 索引字段 |
| --- | --- |
| `users` | `_openid`（唯一）、`role`、`created_at` |
| `oil_records` | `user_openid` + `recorded_at`（复合） |
| `shifts` | `staff_openid` + `work_date`（复合） |
| `requests` | `user_openid` + `created_at`（复合）、`status` |
| `ledger_entries` | `occurred_at`、`confirmed` + `occurred_at`（复合）、`direction` + `occurred_at`（复合）、`settlement_key`（建议唯一） |

**完成标志**：五个集合都在，且权限你一档一档核对过——**这一步配错，越权测试必然失败**。

---

## 6. 部署 7 个云函数（10 分钟）

**办法 A：命令行（推荐，一条命令搞定）**

```
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names login oilRecord oilRequest serviceList shiftList userList ledgerList --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
```

> ⚠️ **`--remote-npm-install` 绝对不能省。** 省掉后函数照样能部署上去，
> 但**运行时立刻报** `Cannot find module 'wx-server-sdk'`。（2026-09-27 真实踩过）
>
> ⚠️ **第一次部署大概率失败**，报 `当前函数处于 Creating/Updating 状态，无法进行此操作`。
> 这是**时序问题，不是失败** —— 等 45~60 秒重跑同一条命令即可。
> 若只剩个别函数失败，用 `--names <函数名>` 单独补那一个。

**办法 B：图形界面**

在开发者工具左侧文件树里，对**每一个**云函数目录右键：

```
cloudfunctions/login      → 右键 → 上传并部署：云端安装依赖（不上传 node_modules）
cloudfunctions/oilRecord  → 同上
cloudfunctions/oilRequest → 同上
cloudfunctions/serviceList → 同上
cloudfunctions/shiftList  → 同上
cloudfunctions/userList   → 同上
cloudfunctions/ledgerList → 同上
```

**完成标志**：云开发控制台 → 云函数 → 能看到这 7 个。

**核对（可选；改完云函数后建议做一次）：把云端的函数拉回来比 SHA256**

```
# ① 先把目标目录建出来 —— 这一步不能省（见下面那条坑）
New-Item -ItemType Directory -Force -Path %TEMP%\cfcheck\oilRequest

# ② 下载云端那份（路径故意放在仓库外，避免和本地混淆）
cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRequest --path %TEMP%\cfcheck\oilRequest --project C:\Users\180423\WeChatProjects\miniprogram-7

# ③ 两边逐文件比：大小 + SHA256（有一个字符不同，说明云端不是这一版）
Get-Item %TEMP%\cfcheck\oilRequest\index.js, cloudfunctions\oilRequest\index.js | Select-Object Length, FullName
Get-FileHash -Algorithm SHA256 %TEMP%\cfcheck\oilRequest\index.js, cloudfunctions\oilRequest\index.js
```

> ⚠️ `cli.bat cloud functions download` 的 `--path` **目标目录必须先存在**；
> 否则会报 `Error: 二维码输出路径无效或不存在 (code 17)` —— **看着像扫码 / 登录问题，其实是路径**。
> 先 `New-Item` 把目录建出来，同一条命令立刻就能成功。
> （出处：`docs/70` **U-16** / `docs/80` §20.2，线 A 第 8 轮实测；第 9 轮线 A 又独立复验过一次）
>
> **哈希一致 = 云端跑的就是本地这一版。** 不一致时先别怀疑业务逻辑 —— 重新部署一次再比。
> （第 7 轮真出过"云端 `oilRecord` 只有 4446 B、B3 字段 0 命中"的旧版本事故，这条核对就是那次逼出来的。）

---

## 7. 把第一个管理员设出来（5 分钟）

管理员**不允许**通过注册获得，只能用下面两种办法之一：

**办法 A（推荐，不用改代码、不用重新部署）**

1. 先在模拟器里正常走一次注册
2. 云开发控制台 → 数据库 → `users` → 找到自己的那条记录
3. 把 `role` 从 `user` 改成 `admin`

**办法 B —— 已废弃（2026-09-28 更新）**

> ⚠️ 早期设计的"云函数里填 `ADMIN_OPENIDS` 白名单"**已经删掉了**，别再照着做：
> B0 改造把三份副本（`login` / `shiftList` / `userList`）全部删除，
> 实测 `rg -n "ADMIN_OPENIDS" cloudfunctions` → **0 命中**。
> 现在**唯一**的管理员判定来源是数据库：
> `users` 里存在 `_openid === 调用者` 且 `role === 'admin'` 且 `is_active !== false` 的记录。
>
> 所以开通管理员**只有办法 A 一条路**（控制台改 `role`）。
> `tools/selfcheck.ps1` 已把"云函数里再出现白名单常量"设为 **FAIL**，防止有人改回去。

**完成标志**：重新进入小程序，能进「后台明细」页并看到用户列表。

---

## 8. 跑第一批越权用例（20 分钟）

打开 `docs/50-test-cases.md`，按它的第 5 节顺序，先跑这 5 组：

```
A-01 / A-04   普通用户调管理动作 → 必须返回 FORBIDDEN
C-01 / C-06   集合权限档位 + 前端直连数据库必须失败
A-07          伪造 openid 写入 → 记录必须仍归属调用者自己
A-10          停用的用户还能不能继续读写（已静态怀疑"停用是假开关"）
B-10          空数据不白屏
```

> ⚠️ **避免白折腾的一句话**：如果在云开发控制台用「云端测试」时返回 `UNAUTHORIZED`，
> 多半是**控制台测试没有携带 openid**，不是函数写错了。
> 需要"以某个具体用户身份调用"的用例，请在**开发者工具里的模拟器**中通过 `wx.cloud.callFunction` 调用，
> 或使用云函数的**本地调试**（会带上你自己的 openid）。

**完成标志**：每条都有"实际返回"，写进 `docs/80-verification.md`（只认命令 + 输出）。

---

## 9. 真机预览（5 分钟）

开发者工具右上角 → **预览** → 手机扫码打开。

**完成标志**：手机上能打开小程序，首页正常、不白屏；用你的管理员账号能进后台。

---

## 10. 常见报错对照表

| 现象 | 最可能的原因 | 回到哪一步 |
| --- | --- | --- |
| 云函数调用失败、错误码 `-501000` 之类 | 没部署，或环境 ID 不对 | 第 4、6 步 |
| 数据库读不到 / 权限不足 | 集合权限档位选错 | 第 5 步 |
| 编译报"找不到 xxx.js" | 路由声明的页面文件缺失 | 先跑自检脚本（第 11 节） |
| 提示基础库过低 | `libVersion` 是 `trial` | 工具设置里改成稳定版基础库 |
| 上传了云函数还是报错 | 上传时没选"云端安装依赖" | 第 6 步重做一次 |
| 进不去后台明细 | 你的 `role` 不是 `admin` | 第 7 步 |
| 命令行调 IDE 报"服务端口已关闭" | 没开服务端口 | 第 3 步 |

---

## 11. 随时自己验一遍（10 秒）

```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
```

它会检查：JS 语法、JSON 合法性、路由文件、文档引用、云函数结构、密钥扫描、样式覆盖、`cloudfunctionRoot`。
全绿会打印 `RESULT: offline checks passed`（退出码 0）。

> **它不能替你做**：编译、云开发部署、真机测试、`docs/50` 的用例执行。
> 这四件事只能人工做，脚本里也会明确打印这一行提醒。

---

## 12. 完成标志速查

| 步骤 | 完成标志 |
| --- | --- |
| 1 三件事确认 | 你能用一句话说出：油是哪一类、主体是不是企业、appid 是谁的 |
| 2 回滚点 | `git log --oneline` 有 1 条提交 |
| 3 编译 | 模拟器出现首页，Console 无红色报错 |
| 4 云开发 | 控制台能打开，看到数据库/云函数菜单 |
| 5 集合与权限 | 5 个集合存在，权限逐项核对过 |
| 6 部署 | 控制台云函数列表里有 7 个 |
| 7 管理员 | 能进后台明细页并看到用户列表 |
| 8 用例 | `docs/80` 里多了 5 条"命令 + 输出"记录 |
| 9 真机 | 手机上能打开、不白屏 |

---

## 变更记录

- 2026-09-27 建立。配套 `tools/selfcheck.ps1` 与 `docs/50-test-cases.md`。
