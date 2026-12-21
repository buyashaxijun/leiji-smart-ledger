# 项目历史

> 按日期追加。这里记录重大变更与证据方向，不替代 [docs/76-todo.md](docs/76-todo.md)、[docs/80-verification.md](docs/80-verification.md) 或缺陷档案。
>
> **当前唯一目标项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。** `miniprogram-7` 只保留为历史与迁移来源。

## 维护规则

- 大任务索引：[docs/history/README.md](docs/history/README.md)；补丁索引：[patches/README.md](patches/README.md)。
- 每次大任务完成，必须在本文件追加一条时间线，并在历史索引登记任务书、补丁/候选、Git 提交和验证入口。
- Git 提交是最终合并补丁的准绳；需要独立审阅的超大补丁，另存为 `patches/*.patch` 并在索引登记。
- `output/` 中的运行产物默认不进入 Git；可复现命令、结论和不受忽略规则影响的说明必须写入 `docs/` 或 `tasks/`。
- “已实现 / 已本地验证 / 已提交 / 已上传 / 已部署 / 真机通过”必须分别记录，不能互相替代。

## 2026-12-21 · R10 至 R12 账务修复与会员沙箱准备

- `52f07a9` 已推送。[R10](tasks/r10-ledger-payment-20261220.md) 修复回款、更正及删除保护，补强会员支付查单与发货。[R11](tasks/r11-membership-reminders-20261221.md) 增加两档六卡、到期提醒及用油估算。
- `a6ced7e` [R12](tasks/r12-test-readiness-20261221.md) 统一历史记录在开通服务、会员页和代理码页的展示名称。初级会员和高级会员沿用原等级代码。独立副本仅供 test 联调。
- [本地验证](docs/80-verification.md)与[云端操作顺序](docs/60-runbook.md)分别记录。这三轮没有新的部署回读、独立 C 或真机结论。

## 2026-11-29 · R9 欠款结清并发快照修复

- 任务书：[tasks/r9-debt-settle-race-20261129.md](tasks/r9-debt-settle-race-20261129.md)；验证：[docs/80-verification.md](docs/80-verification.md)。
- 新增`customer_debt_states`客户欠款修订号及三份云函数独立`lib/debt-state.js`。`settleDebt`改为欠款聚合前后修订检查、事务内用户结清累计+revision双CAS，冲突固定`DEBT_SNAPSHOT_STALE/retryable:true`。
- `completeV2`、`voidCompletedV2`、`correctRecord`、legacy/V2确认、legacy direct add、订单账软删除均在原事务递增；纯分类/备注/升数不递增。
- 页面收到冲突只提示“欠款刚刚发生变化，请刷新后重试”，不自动重放写；成功后刷新详情并恢复按钮。
- 本地结果：结清竞争`48/0`（含原缺陷42/42）、写路径矩阵`12/0`、页面`4/0`；R7`12/0`、R8`37/0`、正常流`180/180`、42轮总仿真`840/0`；欠款相关旧套件与页面/功能回归无新增FAIL。
- 双PowerShell selfcheck均因300秒硬上限`NOT_COMPLETED`；274份Git JS逐文件语法检查0失败。过程上，42轮复跑覆盖了原机器JSON/日志，但原文字基线报告保留，当前0 BUG结果已单列。
- 真实云已创建`customer_debt_states`并通过`ModifyDatabaseACL`设为`ADMINONLY`（请求`d784a191-7fc2-4ca7-8bd9-42ada2af3703`），客户端直连返回`DATABASE_PERMISSION_DENIED`。
- 三函数按`userList → oilRecord → ledgerList`部署；`userList`首次因云端`Updating`失败，随后重试成功。最终`userList 11/11 MATCH`、`oilRecord 7/7 MATCH`、`ledgerList 6/6 MATCH`，均`Active/Nodejs16.13`。
- Git提交`d5450c2e9cb8a8ec7de96669d19f2d3f0cdeda20`已推送到`main`；推送后本地与远端HEAD一致。
- 未执行：真实CloudBase租户隔离MVCC并发业务写、微信/Android/iPhone真机、独立C、正式发布均`NOT_RUN`。部署回读不替代这些验收。

## 2026-11-29 · 公开展示仓库与历史归档体系

- 整理前安全快照标签：`pre-public-cleanup-20261129` → `93b07ab4c86fde5e96ef2cdc9fd77af2a31d0405`，可完整恢复整理前状态。
- GitHub 仓库更名为`leiji-smart-ledger`，简介定为“磊记｜五岗位经营台账微信小程序：订单、账单、客户、券、油量提醒与权限隔离。”。
- 默认分支切回`main`；补充“源码展示、保留权利”许可，并保留旧`codex/migration-appid-20261108`分支。
- README 重写为约十页的公开项目展示页，补充项目定位、五岗位、核心能力、R8/R7状态、技术栈、本地开发、验证命令和交付边界。
- 新增[文档深度目录](docs/README.md)，将约60,000行历史文档按目标和角色组织；历史正文不删除。
- 精选R7[公开证据包](output/public-showcase/r7-membership-payment-20261128/README.md)：部署回读`19/19 MATCH`、13套`410 PASS / 0 FAIL`、预览二维码和SHA256清单。
- `output/`继续默认忽略，只白名单公开`output/public-showcase/`；原始本地证据不搬移、不删除。
- 新增Markdown公开树链接审计与归一化工具。修复前364份Markdown、2,809个相对链接中有1,725个断链（61.4%）；当次验收为366份、1,182个相对链接、断链0（0.0%），输出`MARKDOWN_LINKS_OK`。未公开证据保留为代码路径文本，不再产生GitHub 404。
- 本地核验：两份Node工具语法通过，R7公开JSON可解析，`git diff --check`退出0，公开证据敏感值扫描通过；PowerShell 5.1与7均`FAIL=0/WARN=2`。
- Git：实现与公开证据提交`913325ff09b613f4f4dc00a6747cc7725a363a16`已推送到`main`，推送后本地与远端HEAD一致。
- 本轮不改业务源码、不部署云函数、不声称真机/支付/发布通过；GitHub上传与部署、回读、真机状态分别记录。
- 建立统一的[大任务完成索引](docs/history/README.md)、[历史条目模板](docs/history/template.md)和[补丁索引](patches/README.md)。
- 交付约定固定为：每次用户请求的改动完成并通过相应门槛后，默认提交并推送到`origin`；推送后核验本地 HEAD 与远端分支一致。

## 2026-11-28 · R8 订单账务完整性与提醒批处理

- 任务书：[tasks/r8-order-ledger-reminder-integrity-20261128.md](tasks/r8-order-ledger-reminder-integrity-20261128.md)；完成索引：[docs/history/README.md](docs/history/README.md)；验证：[docs/80-verification.md](docs/80-verification.md)。
- 大补丁提交：`f70f6cb`（R8 与任务前全量脏工作树快照）；仓库展示提交：`55b916c`。
- `oilRequest`：V2 必须携带`expectedVersion`；禁止`accepted→done`；所有`done→terminated`返回`CORRECTION_REQUIRED`；状态事务内复核订单版本、状态与`request_keys`。
- `oilRecord`：`completeV2`先复核幂等键并阻止预留电子券悬挂；新增`voidCompletedV2`，在同一事务内软删主账和券附属账、恢复电子券、写券事件/审计版本/统计失效与幂等结果。
- `oilReminder`：改为每人先领取后发送的 at-most-once；25秒租约、100条keyset分页、15秒软截止，09:00—09:50每10分钟续跑；`oilReminder/config.json`与`cloudbaserc.json`同步定时配置。
- A01：详情和列表对完成单调用`detailV2`读取订单/账目双版本后走`voidCompletedV2`；取消、接单、终止和客户撤销均带读面版本与稳定`clientRequestId`，双击只产生一次业务写。
- 本地结果：R8四套专项`37/0`；12×12正常流`180/180`；R7`12/0`；旧请求`67/0`、旧记录`41/0`、页面`203/0`；双PowerShell均`FAIL=0/WARN=2`。
- 未验证：真实CloudBase MVCC/事务重试、云部署与回读MATCH、真实定时器重叠、订阅消息实发、微信编译、Android/iPhone、独立C。

## 2026-11-28 · R7 历史功能退役、12组回归与会员虚拟支付

- 历史功能采用可回滚软退役：`workbench`、`staff/schedule`移出活动路由但保留源码；`serviceList`、`shiftList`固定返回`FEATURE_RETIRED`；旧更正草稿五动作退役且零写入，`updatePendingV2`与已确认账`correctRecord`继续服务。
- 会员购买从普通支付测试切到微信虚拟支付正式链路：服务端固定50元/100元套餐，`wx.login→code2Session`校验openid，生成`paySig`和用户`signature`；前端仅在`wx.requestVirtualPayment`成功后查单，不把前端success当发货。
- `paymentCallback`接收`xpay_goods_deliver_notify`后必须再次查单，校验订单号、金额、商品与数量；重复/乱序通知幂等，只发一次权益。ACCESS_TOKEN失效会清缓存重取，旧10分钱回调缺成功码或商户号时失败关闭。
- 续费从当前有效期顺延30天；升级保留剩余天数并加30天；成员数高于目标额度时禁止降级；到期按免费版额度处理，已有超额成员保留但禁止新增。
- 新增12组跨功能回归：订单/账单并改、完成记账金额冲突、身份/岗位竞争、订单状态竞争、客户欠款、欠款提醒、油量提醒、代理码注册、会员额度、下单签名、回调/查单、续费升级降额，结果`12/0`。
- 关键回归：页面`203/0`、权限`44/0`、功能`25/0`、服务退役`11/0`、账本更正`17/0`、R5合同`17/0`、R5页面`15/0`、会员计划后端`8/0`、支付后端`14/0`、支付页面`5/0`、设置与39路由`12/0`、一致性`27/0`；双PowerShell均`FAIL=0/WARN=2`。
- 已部署`paymentService`、`paymentCallback`、`serviceList`、`shiftList`、`ledgerList`到`cloud1-d0g54l5o1508c879f`；部署后回下载排除`node_modules`为`19/19 MATCH`，云端均`Active/Nodejs16.13/timeout=3`。
- 官方预览包`1,213,625B`；二维码`47857B/470×470/SHA256 043442102E3377CF256D3F4EC087B3701679C8AF057DAB9CFEF87569D4E299CB`。[公开证据包](output/public-showcase/r7-membership-payment-20261128/README.md)｜[部署回读](output/public-showcase/r7-membership-payment-20261128/readback-comparison.json)｜[测试汇总](output/public-showcase/r7-membership-payment-20261128/test-results.json)。
- 真实扣款、iOS IAP、发货推送、Android/iPhone真机、独立C和Git提交仍`NOT_RUN`。代码已接正式接口，但未配置商户参数时固定`PAYMENT_NOT_ENABLED`，不能宣称会员购买已经上线。

## 2026-11-28 · 财务Excel部署、初始任务书复核与废案盘点

- 财务版`ledgerExport`已在企业环境`cloud1-d0g54l5o1508c879f`部署，云端`Active/Nodejs16.13/timeout=20`；部署后回下载排除`node_modules`为`7/7 MATCH`，`lib/xlsx-export.js`为`50,320B`。
- 新工作簿首表为“全部账单明细”，含财务摘要、月度/客户/业务员/用途汇总、统计图、图片附件、审计底稿和数据说明；真实 XLSX 由 Microsoft Excel COM 验证筛选、冻结、打印、原生图表和图片均可用。
- 官方预览包`1,215,195B`；二维码`46,698B/470×470/SHA256 607A73F7D45F4CFD6451AA2DAADE7F56146C792C62E6572F5C98F33AB4F60AA5`。
- 完成初始任务书与当前功能核对：初始三岗位/工作台/排班模型已被现行五岗位经营系统替代；客户下单、订单处理、账本、统计、导出为主体功能。
- 明确废案：`pages/workbench`、`pages/staff/schedule`、`serviceList`、旧更正草稿链已按同日R7包软退役；旧登录动作和迁移兼容桩继续按调用证据逐项判断，未物理删除任何用户产出。
- 当前不能开放的外部阻塞：在线售油/燃料支付、真实会员购买、真实短信、订阅提醒、旧账号迁移和正式发布，分别受合规、商户/短信/模板配置、账号策略和审核证据限制。
- 五项未注册页面与两项已注册但无入口页面已登记；`cloudbaserc.json`只有5个选择性部署项，不是23个云函数的总表。
- 审计报告：初始任务书与当前功能核对（本地未公开证据：`output/scope-audit-20261128/initial-taskbook-vs-current.md`）；部署证据：财务版部署报告（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/report.md`）。
- 正式发布、Android/iPhone扫码业务复测、真实老板/财务云导出、独立C和Git提交仍`NOT_RUN`。

## 2026-11-27 · 账本导出日期区间、备注图片与统计图

- 当前项目明确为 `C:\Users\180423\WeChatProjects\miniprogram-9`，项目 7 仅作历史与迁移来源；该口径同步写入 Markdown 入口和两个项目 Skill。
- 导出页改为双日历起止日期，默认本月至今，提供本月/近7天/近30天/近90天快捷范围；结束日含当天，最长366天。
- Excel新增汇总、统计明细与原生柱状图、面向电脑阅读的账单明细、图片附件；已确认与待确认原单保留审计底稿，待确认不进入金额汇总和图表。
- 订单账和手工账每笔进入账单明细，直接显示发生时间、客户、门店名称/地址、业务员/经办人、岗位、用途、来源、确认人、本单应收、实收、券和欠款。
- 备注图片从`remarkFileIds`和纸券`paperEvidence.fileIds`读取；缺失图片显式标记，超100张或8MiB整体拒绝，不静默截断。
- 电脑端输出标准xlsx，账单明细启用筛选并冻结表头/前3列；小程序电脑端打开失败时保存本地并提示用Microsoft Excel/WPS打开。
- 本地专项、旧导出套件、页面和相邻回归全绿；双PowerShell `FAIL=0/WARN=2`。
- 尚未部署`ledgerExport`，线上仍是旧单月导出；微信预览、真机、独立C、Git和正式发布均`NOT_RUN`。

## 2026-11-24 · R6 客户、账单、主题与用油提醒闭环

- 客户读取改为同 `tenant_id + _openid` 归并，参考油价向兼容行传播，当前欠款统一按欠款合计减结清合计。
- 客户最近记录合并用油与欠款结清；门店老板取真实经营者资料。
- 客户列表增加整行选择、右侧 A-Z/# 索引、批量参考油价和老板批量停用。
- 账单增加 10 个用途快选项和最多 5 张备注图片；订单账可改业务用途。
- “我已知悉”确认层补齐 `hideCancel`；代理名过滤公开代理码。
- 夜间模式维持单一开关；曾试的“浅色 / 深色 / 跟随系统”三态已撤回，历史`system`值按浅色处理。
- 用户首页删除旧“记录加油”表单，改用最近 5 单估算百分比和日均消耗；新增第 14 天微信提醒询问及定时提醒函数。
- 新增 `START.md`、`HISTORY.md`，后续每轮更新。
- 本地回归与双 PowerShell 自检通过；七函数部署、源文件回读 `53/53 MATCH`。
- `oil_reminder_profiles` 已建立并设为 `ADMINONLY`；`oilReminder` 每日 09:00 timer 已绑定。
- 最新预览包 `1,196,062B`，23:00 重新生成二维码 `47,132B / 470×470 / SHA256 F5DAB74EBB0ED7A55E093598D19138E53715192C40571207EF6D165E8796FCFE`；上一张保留。
- 夜间模式三态回撤后的新预览包 `1,194,799B`，23:38 生成二维码 `47,209B / 470×470 / SHA256 B1C7C444E81A84F711FD5DCB9A3458B37D8755A7A9447CFE364E6A2691A59043`；旧码继续保留。
- 修复切换使用身份后仍显示代理码：顶部品牌增加最终拦截，绑定/换代理/经营单位/代理资料与经营页原始名称统一过滤；新预览包 `1,195,229B`，23:57 二维码 `46,195B / 470×470 / SHA256 E02F783411AEE88393782C50456F3430E8D6F2259D1CFCB9EB06D0DEE7F8899A`。
- 品牌旧名统一更名“磊记”：75 个源码/配置/法律/测试/规范/任务文件共替换 289 处；新预览包 `1,195,229B`，00:03 二维码 `46,732B / 470×470 / SHA256 AAEB5A457E64B410500D13D7D4C3BA6D4367D7D4F62C9256131C2E3D70420D21`。历史 `output/` 证据保留原文。
- 客户列表灰框放大为 `60×60px`、热区 `72×80px`，右边零内距贴齐；新预览包 `1,195,235B`，15:10 二维码 `47,212B / 470×470 / SHA256 B8AF35033323C9E9BE0DB1C5E4CC9C3738790A5C73DC8E2E3CB85E3068B69F32`。
- 客户行灰框长度向右补满 `18px` 直达屏幕边缘；新预览包 `1,195,285B`，15:14 二维码 `46,623B / 470×470 / SHA256 CD9E843A5B32D1C104BA0C21D91AB78E20C626F9605DE1C75A29A4265E8EB8AC`。
- 内部 `tenantId`（`公开码-6位随机hex`）与公开代理码不再进入代理名称；首页代金券说明小字删除；新预览包 `1,195,377B`，15:18 二维码 `46,870B / 470×470 / SHA256 672EEF5B28289C14D87A1FB1915AE32B8DC8F5593CE42B931866E7593164010D`。
- 最终客户行灰框改为右伸12px、保留6px；最新预览包 `1,195,377B`，15:24 二维码 `46,359B / 470×470 / SHA256 9364D4B190950587B4FE9E943BBCC78B1950100AFB04630657E449A2580A37E7`。
- 客户行宽度改为组件宿主内联样式，确保微信自定义组件实际生效；最终预览包 `1,195,410B`，15:27 二维码 `47,416B / 470×470 / SHA256 FA073A4937D4F6078944712F4DAA2DB26C8B7FA2CDD5046C7ABD01E70C5EAC19`。
- `OIL_REMINDER_TEMPLATE_ID` 未配置，真实订阅消息失败关闭；模拟器为部分通过，真机、独立 C、Git 与正式发布仍待后续。
- 证据状态：以当轮 `docs/80-verification.md` 和任务报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/report.md`）为准。

## 2026-11-23

- 订单接单、完成记账、参考价、客户逐个勾选、结清汇总、代理名和单按钮确认层完成本地验证、云部署回读和预览。
- 账单即时更正改为保存即生效单轨，取消草稿/核对/确认生效链。

## 2026-11-22

- 项目 7 的 R5 业务增量迁入企业项目 9，保留企业版登录、支付、迁移闸门、参考油价和图片预览。
- 完成记账的服务端事务、订单镜像、账本、幂等与统计失效链路完成修复和部署回读。

## 2026-11-08

- 项目迁移到企业主体 AppID `wx18411c8100c8cf95` 和云环境 `cloud1-d0g54l5o1508c879f`。
