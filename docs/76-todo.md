# 唯一待办清单

## 2026-12-26 R17 登录、会员与 test 验收

[任务书](../tasks/r17-test-acceptance-20261226.md) · [验收记录](80-verification.md#2026-12-26-r17-登录会员与-test-验收) · [配置与对账](migration/r10-payment-checklist.md)

- [x] 修复老板选择暂不填写后停留、重试跨账号、资料已保存却无入口继续、开通后跳转失败持续加载。会员到期时额度统一，补齐临期、到期和满额提示，欠款同日并发不重复弹出。已覆盖本地替身和独立复核。
- [x] test 关闭态已配置六款道具与 OfferID。实际验证微信附加字段曾让会员菜单一律返回 INVALID_PARAM，修复后未登录返回 UNAUTHORIZED，伪造角色仍拒绝。测试版在 `output/r17-test-20261226/project`。仅使用这个副本联调。
- [ ] 本人完成手机号登录，首次老板选择暂不填写进入账面，从用户打开代理码再返回，退出后再次登录进账面。若重现编译器红字，保留时间、版本、路由、首次及热编译日志。当前只能确认出错阶段，触发原因尚未确定。
- [ ] 两次完整 test 集合清单各为 15 项，缺 payment_orders。上次创建请求仅返回受理，未确认落库。未另获授权前不重建。授权后先复查，再建空集合、设置 ADMINONLY、验证唯一 outTradeNo 及 accountId 升序和 createdAt 降序联合索引。两条索引已获准，均未回读成功。发送提醒的第三条索引另核。
- [ ] 管理员核对协议有效状态、6 个 ID 及审核、沙箱 AppKey 和 AppSecret，仅在云端配置。隔离路由确认前不得抢占发货或退款事件。用微信实测来源、回包和平台验真。补验取消、补查、重复通知、退款核实、权益回收和真实对账。无充值余额、自动续费或油品订单在线收款。确认跨档折算和部分退款规则前不开放长卡。
- [ ] 会员提醒缺模板 ID、权限、触发器及实际投递。油量只做估算。test 还缺 oilRecord 等函数与 customer_debt_states 集合，账务、欠款、满额并发等须另核写入范围并真云验收。不得在真实库造数。
- [ ] 上线前在隔离环境演练备份恢复、回滚及跨租户核账。管理员核对类目、油品性质、主体资质、备案、隐私授权与申诉退款流程。Android、iOS IAP、真实支付与发布另行确认。拟首笔初级会员月卡 50 元，尚未申请扣款。

## 2026-12-22 R16 登录后页面未打开

[R16 任务书](../tasks/r16-login-redirect-20261222.md) · [验证记录](80-verification.md#2026-12-22-r16-登录后页面未打开)

- [x] 原 test 窗口登录后已取得基础会话，首次跳转卡在登录页。沿用当前会话重试后进入「选择身份」，未代选身份。
- [x] 登录成功后跳转失败或 5 秒仍未离开原页，可点「继续进入」。首页恢复失败可点「重试恢复」。已验证重复点击不会再次请求手机号。修复版放在独立测试副本 `output/r16-login-20261222/project`，原 R13 窗口未热更新。新副本用于前端验收，R15 云函数继续使用原部署与回读记录。
- [ ] 历史 R16 入口已由 R17 替代。本人使用 R17 测试副本验证「登录 → 选择老板 → 账面 → 用户 → 代理码 → 返回」，再次登录应进账面。R13 原窗口的基础会话复查时已过期，请在 R17 首页重新登录。微信工具内部编译服务错误的触发条件尚未确定。

## 2026-12-22 R15 账面与用户首屏联调

[R15 任务书](../tasks/r15-test-ledger-20261222.md) · [操作手册](60-runbook.md#r15-账面与用户首屏联调) · [验证记录](80-verification.md#2026-12-22-r15-账面与用户首屏联调)

- [x] `6a62382` 固定三个函数的 sax 版本。独立复核通过。模拟老板开通后六项读取通过。
- [x] test 已新增 ledgerBook、ledgerList 和 userList，源码回读 21/21 一致，均为 Active、Nodejs16.13、20 秒。两个空集合 oil_records、ledger_entries 均为 ADMINONLY。已核对 userList 的测试签名配置。模拟器未带会话令牌访问五个 V2 接口，均被拒绝。
- [ ] 由本人在 test 完成 R14 的登录与返回验收，同时检查账本、月汇总、流水、员工列表和归属申请的读取结果。未验真机或正式环境。

## 2026-12-21 R14 老板登录进入账面

[R14 任务书](../tasks/r14-owner-landing-20261221.md) · [验证记录](80-verification.md#2026-12-21-r14-老板登录进入账面)

- [x] 12 月 22 日复验通过。老板首次开通、重新登录和恢复后均进「账面」。从「用户」打开「代理码」可返回，单独打开可点「进入账面」。登录过期可返回登录，身份未核实时不重复开通。
- [x] 修复提交 `9af00f3`。独立子代理复核通过，9 组本地替身用例 369 项通过。R13 测试副本已同步 5 个前端文件并核对 SHA256，微信开发者工具模板和样式编译 8/8 通过。
- [ ] 按[操作手册](60-runbook.md)在 test 用本人测试账号验证首次开通和再次登录，再走「账面 → 用户 → 代理码 → 返回」。本轮未变更云函数，R15 已补齐账面与用户列表函数，数据加载仍需本人验收。

## 2026-12-21 R13 测试环境与登录验收

[R13 联调任务书](../tasks/r13-test-login-20261221.md) · [R12 任务书](../tasks/r12-test-readiness-20261221.md) · [操作手册](60-runbook.md) · [六种卡配置](migration/r10-payment-checklist.md) · [验证记录](80-verification.md)

- [x] R10、R11 已推送 `52f07a9`。R12 `a6ced7e` 修复开通服务、会员页、代理码页沿用历史名称的问题。免费版、初级会员、高级会员按代码显示，未修改老订单和数据库。独立测试副本已在本地核对。
- [x] R12 已推送 `a9dbe06`。19:45 微信官方工具只读复查 test 为 0 个函数、0 个集合。测试副本 404 个文件核对通过，9 个页面或组件的模板和样式 18/18 通过，模拟器已启动到首页。
- [x] 经需求方指定，由独立子代理复核测试范围与修复候选。test 已建立 13 个空集合，管理端权限回读和模拟器直读拒绝均为 13/13。agent_codes.code 唯一索引已核实。
- [x] test 四函数修复版本 `cb10ffa` 已部署，最终 34/34 文件回读匹配，4 个函数均 Active、超时 20 秒。修复云端 sax 2.0.0 与 Node 16 启动冲突。模拟器读取登录选项成功，手机号快捷登录入口可用，短信关闭。未带会话的三个读取请求均被拒绝。仅此四函数已验证，正式库未动。
- [ ] **登录验收**　由本人在 test 执行微信手机号授权，选择老板、补齐测试资料，检查免费版 10 人、代理码和初级会员、高级会员。核对体验版目标前不要分享代理码。未实测手机号授权、独立设备或实际会员账号。
- [x] R17 已统一免费额度，覆盖到期前、整点和到期后。test 已更新 activationService，旧会员真实数据仍需单独验收。
- [ ] **第二步**　已签虚拟支付协议。核对六个开发版道具最终 ID、审核状态、沙箱密钥、OfferID、隔离发货路由和超时。test 已完成关闭态部署，仍需复核启用条件。获准后用初级会员月卡测 30 天、100 人、重复通知、查单和中断重进。换档剩余时长规则确认前不开长卡。
- [ ] **第三步**　模板字段已知，核对实际模板 ID、权限、索引与定时器。另验 membershipReminder 到期前三天只发一次。用油仅估算，核对 oilRecord、oilReminder 版本与云上旧任务。暂不接邮件。
- [ ] **正式环境另验**　核实类目、资质、备案、隐私、短信、平台路径、苹果 IAP、退款和未到账处理。按授权备份、部署与逐文件回读。Android、iPhone、真实扣款、真实通知和发布均未验收。
- [ ] **账务另验**　核实 userList、ledgerList、oilRecord、R8 oilRequest 与 oilReminder 云端版本，获准后备份、部署、回读及真云并发测试。另获只读核账授权后查历史回款、累计与主账差异。

## 2026-12-21 R11 会员续费与用油估算

[任务书](../tasks/r11-membership-reminders-20261221.md) · [六种卡和提醒配置](migration/r10-payment-checklist.md) · [验证记录](80-verification.md)

- [x] 本地用油申报与个人用油页展示近 5 次有效订单估算。微信低油提醒暂不开放。旧油量授权写入和推送默认关闭。
- [x] 会员改为初级会员和高级会员，到期前同档不限时续费，到期瞬间起按新购。每次支付成功后可申请一次提醒，目标日期为到期日前第 3 天。R17 已部署 test 关闭态，未发送。
- [x] 开发版本截图六个道具 ID 和价格已核对，均未发布。需求方确认两档季卡为 90 天，原价格不变。云端配置未核实。
- [x] 需求方确认季卡图片已修改。基础配置截图的 AppID 与项目匹配，OfferID 已记入本地核对单 `output/r11-20261221/sandbox-settings.txt`。未读取密钥。
- [x] 2026-12-21 官方 CLI 只读核对正式环境 cloud1。paymentService、paymentCallback 在列，未见 membershipReminder。未核对线上版本或部署权限。
- [x] 新建的 test 和 cloud1 已在官方 CLI 分别列出。test 的函数列表为空。当前前端默认环境和部署默认环境仍是 cloud1。

## 2026-12-20 R10 账务与会员支付

[任务书](../tasks/r10-ledger-payment-20261220.md) · [签约后配置和验收清单](migration/r10-payment-checklist.md) · [验证记录](80-verification.md)

- [x] 本地 AUD-01 回款按欠款修订号独立记账，AUD-02 两种删除入口保护订单与回款，AUD-03 单客结清限定租户和客户，满 1000 组时分页重算。三项均有专项回归。
- [x] 本地会员虚拟支付补强，R5 旧测试改为行为验证。24 套离线测试通过。未部署、未发布。本次修改后不得沿用 11 月 29 日 R9 的 24 份回读结果。

> **当前项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。** 后续源码、测试、预览、云函数部署和验收都以项目 9 为准；`miniprogram-7` 仅保留为历史与迁移来源。

**2026-11-29 R9欠款结清并发快照修复已完成部署与回读。** 原42轮缺陷为`settleDebt`使用聚合后的旧欠款，事务内只CAS`debt_settled_total`，导致并发更正后仍按旧额结清并抵消未来欠款。现新增`customer_debt_states`修订号：结清在欠款聚合前后各读一次修订号，并在事务内双CAS用户累计与修订号；冲突固定`DEBT_SNAPSHOT_STALE/retryable:true`，前端只提示刷新且不自动重放。`completeV2`、`voidCompletedV2`、`correctRecord`、legacy/V2确认、legacy direct add和订单账软删除均在原事务内递增，纯分类/备注/升数不递增。专项：结清竞争`48 PASS / 0 FAIL`（含42轮）、写路径矩阵`12/0`、页面`4/0`；R7`12/0`、R8`37/0`、正常流`180/180`、42轮总仿真`840/0`、`run-ledger 46/0`、`run-records 41/0`、`run-requests 67/0`、`run-features 25/0`、`run-pages 203/0`。真实云已创建`customer_debt_states`并设`ADMINONLY`，客户端直连返回`DATABASE_PERMISSION_DENIED`；三函数按顺序部署，`userList`首次因云端`Updating`失败后重试成功，最终`userList 11/11`、`oilRecord 7/7`、`ledgerList 6/6 MATCH`，均`Active/Nodejs16.13`。真实CloudBase租户隔离MVCC并发、微信/Android/iPhone真机、独立C、正式发布仍`NOT_RUN`。PS5.1与PowerShell 7 selfcheck均在300秒硬上限未完成，分别停在第1项和第4项，均记`SELFCHECK=NOT_COMPLETED`；另对274份Git JS逐文件`node --check`为`0`失败。

**R9部署状态**：`R9-DEBT-SETTLE-RACE-20261129=DEPLOYED_READBACK_MATCH_REAL_CLOUD_MVCC_NOT_RUN_DEVICE_NOT_RUN_C_NOT_RUN`。实现提交`d5450c2e9cb8a8ec7de96669d19f2d3f0cdeda20`已推送到`origin/main`；部署与回读证据及本次收口文档随后继续提交并推送。Git上传、部署和云端源码MATCH均不改变真云并发、真机与独立C的`NOT_RUN`状态。

**2026-11-28 R8订单账务完整性与油量提醒批处理已完成本地实现和本地验收，未部署。** B01禁止V2 `accepted→done`、拒绝所有旧`done→terminated`并在状态事务内复核版本与幂等键；B02实现`completeV2`券防悬挂和`voidCompletedV2`原子软删冲账；B03实现提醒at-most-once领取、25秒租约、100条游标分页和09:00—09:50每10分钟续跑；A01完成双版本冲账路由和稳定请求键。R8四套专项`37/0`，正常流`180/180`，R7`12/0`，`run-requests 67/0`、`run-records 41/0`、R5`17/0`、R6`11/0`、ledger`17/0`、页面`203/0`；双PowerShell均`FAIL=0/WARN=2`。[任务书](../tasks/r8-order-ledger-reminder-integrity-20261128.md)｜[验证记录](80-verification.md)。真实CloudBase MVCC、部署回读、定时器重叠、订阅消息、微信编译/模拟器/真机、独立C均`NOT_RUN`；用户已授权按任务前脏工作树全量完成本地Git提交，未推送、未部署。

**2026-11-28 R7 历史功能退役与会员虚拟支付已部署、回读并生成预览。** `workbench`、`staff/schedule`已移出活动路由，页面源码保留；39条活动路由一致。`serviceList`、`shiftList`固定返回`FEATURE_RETIRED`且零写；旧更正草稿五动作退役，`correctRecord`即时更正保留。会员购买改为`wx.requestVirtualPayment`：服务端固定50元/100元、`code2Session`、双签名、下单/查单、发货推送二次查单、金额/商品/数量校验、幂等发货、同等级续费、升级保留剩余天数、超额降级拦截。12组跨功能回归`12/0`；页面`203/0`、权限`44/0`、功能`25/0`、服务退役`11/0`、账本更正`17/0`、R5合同`17/0`、R5页面`15/0`、会员计划`8/0`、支付后端`14/0`、支付页面`5/0`、设置与39路由`12/0`、一致性`27/0`；双PowerShell均`FAIL=0/WARN=2`。`paymentService`、`paymentCallback`、`serviceList`、`shiftList`、`ledgerList`部署后回读`19/19 MATCH`，云端均`Active/Nodejs16.13/timeout=3`。官方预览包`1,213,625B`，二维码`47857B/470×470/SHA256 043442102E3377CF256D3F4EC087B3701679C8AF057DAB9CFEF87569D4E299CB`。[公开证据包](../output/public-showcase/r7-membership-payment-20261128/README.md)｜[部署回读](../output/public-showcase/r7-membership-payment-20261128/readback-comparison.json)｜[测试汇总](../output/public-showcase/r7-membership-payment-20261128/test-results.json)｜[任务书](../tasks/r7-history-retirement-membership-payment-20261128.md)。当前外部阻塞：虚拟支付OfferID/AppKey/AppSecret/两个已发布商品ID、iOS IAP、发货推送与真实小额测试单；未配置时固定`PAYMENT_NOT_ENABLED`。真实扣款、Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-28 R6 财务级账本导出已完成部署、云端源回读和官方预览。** 需求方反馈“Excel里没看到每一次”，本轮先按 `feature-reference-research` 核对 CatatZ、FIQTOR、finledger、small-enterprise accounting 四个 GitHub 实现及 ExcelJS 4.4.0 官方文档，确认旧结构把逐笔藏在审计表中。新版工作簿固定12表，顺序为`全部账单明细→财务摘要→月度汇总→客户往来→业务员业绩→用途分类汇总→统计图→图片附件→已确认→待确认原单→待确认更正→数据说明`；首表打开即显示每一笔，21列含发生/确认时间、状态、类型、收入/支出、客户、门店名称/地址、业务员/经办人、岗位、来源、用途、应收、实收、券、欠款、备注和图片数，冻结4行/3列，筛选与A4横向打印区域启用。财务摘要和全部维度汇总只聚合已确认账单：入账收入＝账面金额＋券抵扣；订单账实收取`paid_amount`；手工账无独立实收拆分时按账面收入计；待确认只计笔数、不进入金额。样例`入账收入145.01/支出200.02/应收155.01/实收140.01/券5.00/欠款10.00`与逐笔明细勾稽，`=1+1`保持字符串。专项`run-export-range 5/0`、旧10008行导出`8/0`、账本页面`23/0`、账本`9/0`、更正`17/0`、标准页`203/0`、功能`25/0`、权限`44/0`；双PowerShell均`FAIL=0/WARN=2`，`git diff --check`退出0。Excel COM只读打开确认12表、活动页首表、21列、筛选、冻结、打印标题、原生图表1个、嵌入图片2张、缺图1项；样例财务报表样例（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/财务报表样例-20261128.xlsx`）为`30,574B/SHA256 15377AD98CA439472F36001D93E878F57A7A0E24DB28A2792F8D3E931BC7BE92`。参考简报（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/research/reference-brief.md`）｜验证报告（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/report.md`）｜部署回读（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/report.md`）｜官方预览（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/preview-finance-20261128/report.md`）｜[任务书](../tasks/r6-export-range-chart-20261127.md)。`ledgerExport`云端`Active/Nodejs16.13/timeout=20`，排除`node_modules`后`7/7 MATCH`；官方预览包`1,215,195B`，二维码`46,698B/470×470/SHA256 607A73F7D45F4CFD6451AA2DAADE7F56146C792C62E6572F5C98F33AB4F60AA5`。当前未用真实老板/财务账号发起云端XLSX导出，未微信电脑端/Android/iPhone真机验收、未独立C、未提交Git；正式发布仍`NOT_RUN`。

**2026-11-26 09:45 员工详情保存岗位加入墨玉加载圈并生成新预览。** 原先员工详情保存只设置`operating`，等待云端生效时缺少反馈；现保存岗位立即显示“保存中”，启停显示“处理中”，加载态持续到云端返回、后续读取或页面跳转结束，异常也在`finally`收起。标准页`201/0`、R5`15/0`、R6`11/0`，双PowerShell均`FAIL=0/WARN=2`。前端改动无需重部署云函数。新预览（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-staff-save-spinner-20261126-094557/preview.jpg`），包`1,196,301B`，码`47,235B/470×470/SHA256 1B63740766624CABB57461BDB7C12C3BEC028BC3F51ED6AB6098D486671CEE9F`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-staff-save-spinner-20261126-094557/report.md`）。真机、独立C和Git提交仍`NOT_RUN`。

**2026-11-26 09:36 员工职位改名与“改回客户”已部署、回读并生成新预览。** 员工实体/页面仍为“员工/员工详情”，仅职位`staff`显示为“技术人员”；员工详情岗位为客户/技术人员/业务员/财务。管理员改回客户时，同一事务同步同一`users`行和唯一成员、保留账号与历史账务、减少活跃员工名额、撤销旧会话/设备，成功后转客户列表。`userList`增量部署后完整回下载`10/10 MATCH`，`Active/Nodejs16.13/20s`。验证：权限/边界`44/0`、标准页`201/0`、成员同步`19/0`、R5`15/0`、R6`11/0`，双PowerShell均`FAIL=0/WARN=2`。部署报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-technician-downgrade-20261126-093431/report.md`）｜部署结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-technician-downgrade-20261126-093431/result.json`）｜新预览（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-technician-downgrade-20261126-093636/preview.jpg`），包`1,196,210B`，码`46,465B/470×470/SHA256 D124805AA21E48D4446F39FEE54BCFFFD344BF0A920A8CA4F2E0946B72552922`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-technician-downgrade-20261126-093636/report.md`）。未对任何真实客户/员工执行岗位写入；真机、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-26 09:22 员工实体保持“员工详情”，其职位`staff`的显示名改为“技术人员”；员工详情支持改回客户。** 内部角色值仍为`staff`；员工详情岗位选项为`客户/技术人员/业务员/财务`。管理员把经营岗位降回`user`时，同一事务同步同一`users`行与唯一成员、保留账号和历史账务、减少活跃员工名额、撤销旧会话/设备资格，成功后转到客户列表。验证：权限/边界`44/0`、标准页`201/0`、成员同步`19/0`（含新增降级用例）、R5`15/0`、R6`11/0`。改动尚未部署，无真实客户写入，真机与独立C未执行。

**2026-11-26 09:13 客户转经营岗位已部署、回读并生成新预览。** `userList` 在环境`cloud1-d0g54l5o1508c879f`完成增量部署，部署后完整回下载排除`node_modules`为`10/10 MATCH`，函数`Active/Nodejs16.13/20s`。客户详情现在只列员工/业务员/财务；服务端将同一`users`行与唯一成员从`user`升级为目标岗位，保留账号和历史账务、计活跃成员名额、撤销旧会话/设备资格并返回`memberId`，客户端直达员工详情。本轮未对任何真实客户执行角色写入。验证：权限/边界`44/0`、标准页`201/0`、R5`15/0`、R6`11/0`，双PowerShell均`FAIL=0/WARN=2`。部署报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-customer-role-20261126/report.md`）｜部署结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-customer-role-20261126/result.json`）｜新预览（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-customer-to-employee-20261126-091300/preview.jpg`），包`1,195,793B`，码`47,618B/470×470/SHA256 7A9185CE0E40FD2D8D36FAB210C435DA967051FCE95AB13F49C2680AD9C53132`。真机验收（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-customer-to-employee-20261126-091300/report.md`）待用户扫码；独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-25 23:35 客户转经营岗位本地实现完成，待部署与真机验证。** 按需求方口径“员工是代理下的特殊客户”：客户详情改岗位只提供员工/业务员/财务；管理员保存后，服务端在同一事务把同一`users`行与唯一`tenant_memberships`从`user`升级为目标岗位，保留同一账号和历史账务，占用活跃员工名额，撤销目标旧会话/设备资格并返回`memberId`，客户端直达员工详情。`admin`仍只能由老板资格开通，未映射/多义客户继续拒绝，不伪造角色。验证：权限/边界`44/0`、标准页`201/0`、R5`15/0`、R6`11/0`。当前仅本地；`userList`尚未部署，真实云写入、微信/真机及独立C未执行。

**2026-11-25 23:19 客户勾选框恢复原有小尺寸并生成新预览。** 可见框由60×60px恢复为30×30px，边框2px→1px、圆角14px→8px，并移除放大用`fs-40`；72×80px热区和“整行灰框占满列表卡宽度”保留。`R5 15/0`、`R6 11/0`、标准页`201/0`，双PowerShell均`FAIL=0/WARN=2`。二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-small-check-20261125-231919/preview.jpg`）包`1,195,398B`，码`45,928B/470×470/SHA256 11C5BFA42E6E47C14FD0422746EDBB5FBEC94E9F3D6F0ED3EE9F2D4603563659`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-small-check-20261125-231919/report.md`）。未部署云函数、未提交Git；真机验收待用户扫码复看。

**2026-11-25 23:11 Min 9 客户灰框新预览码已生成。** 本次仅从当前源码重编译出码，不改源码、不部署、不提交；AppID`wx18411c8100c8cf95`，包`1,195,405B`。二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-card-full-20261125-231114/preview.jpg`）为`45,536B/470×470/SHA256 93660C2B76F19B4E4ACE3D2AD701BD951956BB2532FD87C4165918A8BEC7883B`。出码记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-card-full-20261125-231114/report.md`）。

**2026-11-25 21:26 客户行灰框根因已修并生成新预览。** 根因是 `tap-feedback` 内层容器未收到 `.jcl-row`，此前只把类挂在组件节点，导致灰框按内部内容宽度收窄。现组件宿主`.jcl-row-shell`占满列表卡宽度，整行布局通过`row-class="jcl-row ..."`传入内层；首行用`.jcl-row--first`去除额外间距，60×60px框与72×80px热区保持不变。`R5 15/0`、`R6 11/0`、标准页`201/0`，双PowerShell均`FAIL=0/WARN=2`。二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-card-full-20261125-212654/preview.jpg`）包`1,195,405B`，码`46,437B/470×470/SHA256 C9A3D40DB68A22655123E21B85284C0C331D75782359018FA695F85B3C813734`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-card-full-20261125-212654/report.md`）。未部署云函数、未提交Git；真机验收待用户扫码复看。

**2026-11-25 21:12 Min 9 客户灰框最新预览已生成。** 官方预览成功，AppID`wx18411c8100c8cf95`，包`1,195,410B`；二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-min9-customer-gray-20261125-211214/preview.jpg`）为`46,136B/470×470/SHA256 52A7023ABD0C768DCC7E15291F5EB57B276E0E5921C3E4E3B6F1300CD0ED5ABF`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-min9-customer-gray-20261125-211214/report.md`）。复跑R5页面`15/0`、R6专项`11/0`、标准页`201/0`。源码状态：行高80px、行宽右伸12px、视觉框60×60px、热区72×80px。未部署云函数、未提交Git；真机Android/iPhone及独立C仍`NOT_RUN`。

**2026-11-25 16:00 项目9的16个云函数已完成部署与逐文件回读。** 环境`cloud1-d0g54l5o1508c879f`、AppID`wx18411c8100c8cf95`；16/16部署成功且均为`Active/Nodejs16.13`，回下载非`node_modules`源文件`98/98 MATCH`，missing/mismatch均为0。原有超时`migrationAdmin=300s`、`oilRecord/oilRequest/userList=20s`、其余3s全部保持；15份`context-v2.js`唯一SHA256为1份；`authAccount/lib/request-proof-key.js`部署前后字节和SHA256未变。回归：标准页`201/0`、权限`42/0`、功能`25/0`、R5页面`15/0`、R6专项`11/0`、Foundation`54/0`；`run-jade-user 107/5`保持历史既有失败；双PowerShell均`FAIL=0/WARN=2`，`git diff --check`通过。部署报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/report.md`）｜回读结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/readback-result.json`）。`R6-DEPLOY-16-20261125=DEPLOYED_ACTIVE_READBACK_MATCH`；最终码仍使用下方15:27内联宽度版，真机Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

**历史记录（已被16:00部署记录取代）：2026-11-25 15:27 最终内联宽度版已生成。** 客户行组件直接写`style="width:calc(100% + 12px)"`，绕过自定义组件宿主选择器不稳定问题；右侧保留约6px。最终预览同时包含内部tenantId拦截和首页代金券说明删除。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-final-inline-20261125-152728/preview.jpg`）包`1,195,410B`，码`47,416B/470×470/SHA256 FA073A4937D4F6078944712F4DAA2DB26C8B7FA2CDD5046C7ABD01E70C5EAC19`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-final-inline-20261125-152728/report.md`）。15个云端函数未部署；真机、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-25 15:24 最终修正码已生成：内部tenantId拦截、代金券说明删除、客户行宽度收为12px。** 客户端拒绝6位公开码、`XXXXXX-XXXXXX`内部ID及`t_/s_`标识；首页代金券说明小字已删除；客户行灰框右伸12px并保留右侧约6px，视觉框60×60px、热区72×80px。`run-cases 42/0`、`run-pages 201/0`、`R5 15/0`、`R6 11/0`、`Foundation 54/0`。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-final-guards-20261125-152410/preview.jpg`）包`1,195,377B`，码`46,359B/470×470/SHA256 9364D4B190950587B4FE9E943BBCC78B1950100AFB04630657E449A2580A37E7`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-final-guards-20261125-152410/report.md`）。15个云端函数未部署，真机、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-25 15:18 内部代理标识前端泄漏和代金券小字已修复并生成新预览。** `vxggq5-c72973`是`publicCode + '-' + 6位随机hex`的内部`tenantId`，不是公开代理码。客户端`looksLikeAgentCode`现拒绝6位公开码、`XXXXXX-XXXXXX`内部ID及`t_/s_`标识；15份云端`context-v2`也按实际tenantId精确过滤，旧`login/agentCode`不再回退tenantId作为名称。首页“我的代金券”说明小字已删除；客户行灰框仍直达最右。`R6 11/0`、`R5 15/0`、Foundation`54/0`、标准页`201/0`通过。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-no-leak-no-coupon-note-20261125-151807/preview.jpg`）包`1,195,377B`，码`46,870B/470×470/SHA256 672EEF5B28289C14D87A1FB1915AE32B8DC8F5593CE42B931866E7593164010D`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-no-leak-no-coupon-note-20261125-151807/report.md`）。`AGENT-ID-GUARD-20261125=CLIENT_READY_SERVER_LOCAL_DEPLOY_PENDING`；15个云端函数未部署，真机Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-25 15:14 客户行灰框长度已延伸到屏幕最右并生成新预览。** 左侧保留18px内距，客户行宽改为`calc(100% + 18px)`向右补满；批量选择视觉框60×60px、热区72×80px、行高80px保留。`R5-P07 15/0`、`R6-L06 11/0`、标准页`201/0`通过。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-full-20261125-151453/preview.jpg`）包`1,195,285B`，码`46,623B/470×470/SHA256 CD9E843A5B32D1C104BA0C21D91AB78E20C626F9605DE1C75A29A4265E8EB8AC`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-row-full-20261125-151453/report.md`）。`CUSTOMER-GRAY-ROW-FULL-RIGHT-20261125=PREVIEW_READY_PENDING_DEVICE`；真机Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-25 15:10 客户列表灰框再次放大并生成新预览。** 视觉框由`44×44px`扩大为`60×60px`，整行/热区高度`80px`，热区宽`72px`；框体右边零内距继续直接贴齐整行右内缘，边框`2px`、圆角`14px`。`R5-P07 15/0`、`R6-L06 11/0`、标准页`201/0`通过。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-60-20261125-151018/preview.jpg`）包`1,195,235B`，码`47,212B/470×470/SHA256 B8AF35033323C9E9BE0DB1C5E4CC9C3738790A5C73DC8E2E3CB85E3068B69F32`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-gray-60-20261125-151018/report.md`）。`CUSTOMER-GRAY-BOX-60-20261125=PREVIEW_READY_PENDING_DEVICE`；真机Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-25 15:08 磊记最新预览码已生成。** 官方预览`EXIT=0/√ preview`，AppID`wx18411c8100c8cf95`，包`1,195,229B`；最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-generated-20261125-150819/preview.jpg`）为`46,013B/470×470/SHA256 039CCE7BBB4C8AA04A9C9954BF39CAF8F926887E21060B63881955D30B94D9E5`。出码记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-generated-20261125-150819/report.md`）。本轮只重编译出码，不改源码、云函数或数据库；旧码保留。真机Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-25 00:03 品牌旧名已统一改为“磊记”并生成新预览。** 75个可发布源码、配置、法律文本、测试、规范与任务文档共替换289处，源码/现行文档旧名剩余0；区域代理“磊城”保持不变。运行时导航、品牌组件、首页、服务页、分享和推广标题均更新；“authAccount/legal-docs、ledgerExport/xlsx-export、paymentService”已改但云函数未部署，线上这三处仍可能显示旧名。`R6-L11`防回退通过；R6专项`11/0`、R5页面`15/0`、Foundation`54/0`、标准页`201/0`、权限`42/0`、功能`25/0`、资料页`66/0`、统计量值`47/0`；`run-jade-user 107/5`保持历史失败，双PowerShell均`FAIL=0/WARN=2`，`git diff --check`通过。最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-brand-leiji-20261125-000305/preview.jpg`）包`1,195,229B`，码`46,732B/470×470/SHA256 AAEB5A457E64B410500D13D7D4C3BA6D4367D7D4F62C9256131C2E3D70420D21`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-brand-leiji-20261125-000305/report.md`）。`BRAND-RENAME-LEIJI-20261125=PREVIEW_READY_CLOUD_DEPLOY_PENDING_DEVICE`；云部署、Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-24 23:57 切换使用身份后仍显示代理码的问题已修复并生成新预览。** 先复现顶部品牌收到`ABC123`会渲染“磊记 · ABC123”，再在品牌最终渲染层拦截六位代理码；绑定、换代理、经营单位、代理资料及老板/财务/员工/统计页的原始`tenantName`也统一经过`session.usableAgentName`。`R6-L10`用带代理码的切换上下文验证会话字段清空；`R5-P14`验证页面显示安全占位。回归：R5页面`15/0`、R6专项`10/0`、Foundation`54/0`、标准页`201/0`、设置页`12/0`、资料页`66/0`、统计量值`47/0`、一致性`27/0`，`run-jade-user 107/5`保持历史既有失败。前两次预览上传`ECONNRESET`均未出码并保留记录；冷启动后成功，包`1,195,229B`，最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-agent-name-switch-fresh-20261124-235723/preview.jpg`）为`46,195B/470×470/SHA256 E02F783411AEE88393782C50456F3430E8D6F2259D1CFCB9EB06D0DEE7F8899A`。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-agent-name-switch-fresh-20261124-235723/report.md`）。`AGENT-NAME-SWITCH-20261124=PREVIEW_READY_DEPLOY_UNCHANGED_PENDING_DEVICE`；云函数未改，Android/iPhone真机、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-24 23:38 R6 夜间模式三态已回撤并生成新预览。** 需求方否决“浅色 / 深色 / 跟随系统”，“我的”页恢复单一夜间开关：关闭=`light`、打开=`dark`；历史本地`system`回落浅色，`wx.onThemeChange`监听、`systemTheme`导出、`app.json.darkmode/themeLocation`与根`theme.json`均已移除。回归：设置页`12/0`、R6专项`9/0`、标准页`201/0`、权限`42/0`、功能`25/0`、一致性`27/0`、R5合同`17/0`、R5页面`14/0`、资料页`66/0`、统计量值`47/0`；`run-jade-user 107/5`保持历史既有失败；双PowerShell均`FAIL=0/WARN=2`。本轮不改云函数，沿用15函数`Active/Nodejs16.13`回读，工作区源文件`94/94 MATCH`；持久回读（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-20261124-name-debt/readback-result.json`）。官方预览`EXIT=0/√ preview`，包`1,194,799B`；最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-theme-rollback-20261124-233845/preview.jpg`）为`47,209B/470×470/SHA256 B1C7C444E81A84F711FD5DCB9A3458B37D8755A7A9447CFE364E6A2691A59043`，旧码保留。预览记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-theme-rollback-20261124-233845/report.md`）。`THEME-ROLLBACK-20261124=PREVIEW_READY_DEPLOY_UNCHANGED_PENDING_DEVICE`；Android/iPhone真机、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-24 23:00 R6 新预览码已重新生成。** 官方预览`EXIT=0/√ preview`，AppID`wx18411c8100c8cf95`，包`1,196,062B`；最新二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-regenerated-20261124-230037/preview.jpg`）为`47,132B/470×470/SHA256 F5DAB74EBB0ED7A55E093598D19138E53715192C40571207EF6D165E8796FCFE`。上一张保留在`preview-final-20261124/`；本轮只重编译出码，不改源码、云函数或数据库。

**2026-11-24 R6 客户、账单、主题与用油提醒闭环已实现、部署、回读并生成最终预览。** 客户按 `tenant_id + _openid` 归并，参考油价传播到兼容行，当前欠款按欠款合计减结清合计；客户列表支持整行选择、右侧贴边 30px 框/56×72px 热区、A-Z/# 索引、批量参考价和老板批量停用；客户最近资料合并用油与结清记录。账单支持 10 个快捷用途、自定义用途和最多 5 张备注图片，订单账保存即更正并留修改记录；统计环心改为17px、支出色改为`#426B80`，客户排行详情兼容 dataset 布尔字符串。“了解我们”改为代理/联系方式/累计账务三胶囊；夜间模式最终维持单一开关（跟随系统已撤回）；老板分享默认带公开代理码；个人资料改为摘要＋三段折叠。首页删除旧个人加油表单，改用最近5单估算余量和日均消耗，第14天询问微信订阅提醒。回归：权限`42/0`、功能`25/0`、标准页`201/0`、记录`41/0`、账本`46/0`、一致性`27/0`、R5合同`17/0`、R6专项`9/0`、R5页面`14/0`、资料页`66/0`、设置页`12/0`、统计页`14/0`、统计量值`47/0`、账本更正`17/0`、参考价`7/0`、账户管理`26/0`、R5入口`11/0`；`run-jade-user 107/5`保持历史既有失败。双PowerShell均`FAIL=0/WARN=2`。七函数部署后均`Active/Nodejs16.13`，回下载源文件`53/53 MATCH`；`oilReminder`为`20s`并绑定每日09:00 timer，`oil_reminder_profiles`存在且`ADMINONLY`。最终预览包`1,196,062B`，二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-final-20261124/preview.jpg`）为`46,715B/470×470/SHA256 6929A3FF75048AF41EB077ED5CD5FDBEE49B0BB5CF781F56241F145B0C7ADEC2`。[任务说明](../tasks/r6-client-ledger-reminder-20261124.md)｜报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/report.md`）｜部署回读（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-20261124/readback-result.json`）。`R6-CLIENT-LEDGER-REMINDER-20261124=DEPLOYED_READBACK_MATCH_PREVIEW_READY_SIMULATOR_PARTIAL_PENDING_DEVICE`；`OIL_REMINDER_TEMPLATE_ID`尚未配置，真实订阅消息保持失败关闭；真机Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-23 订单接单、自动账、客户选择、结清与代理名显示修复已实现、部署并生成预览。** 行内按钮统一识别 `tap-stop`/`tapStop`，接单确认不再同时进入详情；逐个勾选只切换一次，复选框右对齐并保留44px热区。完成记账显示客户参考价并自动计算应收；账目页兼容 `allowedFields`，自动订单账应收0按实收+券+欠款回退。客户同openid兼容行的 `debt_settled_total` 合并计算，结清后`mySummary`与首页legacy list实时欠款归零。单按钮确认层独占整行；代理码不再冒充代理名。专项：账本页`20/0`、R5合同`11/0`、R5页面`13/0`、参考油价`7/0`、标准页`201/0`、账本`46/0`、权限`42/0`、功能`25/0`、交互`9/0`、R2`35/0`、R4入口`10/0`、R5入口`11/0`、Foundation`54/0`、一致性`27/0`、统计`47/0`、财务`11/0`；双PowerShell均`FAIL=0/WARN=2`。`oilRecord 5/5`、`oilRequest 4/4 MATCH`，均`Active/Nodejs16.13/timeout=20`。新预览包`1,166,716B`，二维码原图（本地未公开证据：`output/jade-v2-1/r5-orders-debt-ui-20261123/preview-final/preview.jpg`）为`47558B/470×470/SHA256 EADEC4EB3F708B70AF97740169074D319A9882B16B612346FE1C1558D1813AF4`。[任务说明](../tasks/r5-orders-debt-ui-20261123.md)｜报告（本地未公开证据：`output/jade-v2-1/r5-orders-debt-ui-20261123/report.md`）。`R5-ORDERS-DEBT-UI-20261123=DEPLOYED_READBACK_MATCH_PREVIEW_READY_PENDING_DEVICE`；真机复测、独立C、Git与正式发布仍`NOT_RUN`。

**2026-11-23 账单即时更正单轨化已实现、部署、回读并生成预览。** 取消用户可见的“草稿→核对→确认生效→撤回”链路，已确认账保存即更正，待确认账保存后仍待确认；同一事务同步原账、订单镜像、纸券附属账、客户结清累计、不可变版本、修改记录和统计失效。修改记录展示操作人/角色/时间/字段/旧值/新值；统计页下次显示重载，客户首页下次进入重读，不改登录或安全版本。真机截图“暂时无法核对欠款”已定位为组件实例缺失误判，新增共享欠款守卫后欠款500元仍可继续申报。专项`17/0`、账本页`19/0`、R5合同`10/0`、R5页面`12/0`、标准页`201/0`、权限`42/0`、功能`25/0`、交互`9/0`、账本`46/0`、财务`11/0`、一致性`27/0`、统计`47/0`；双PowerShell均`FAIL=0/WARN=2`。四函数部署后回读`5/5`、`6/6`、`4/4`、`10/10 MATCH`，均`Active/Nodejs16.13`。最新预览包`1,162,041B`，二维码原图（本地未公开证据：`output/jade-v2-1/r5-instant-correction-20261123/preview-debt-fix/preview.jpg`）为`47120B/470×470/SHA256 929D0CA747A0D6D4C7368E8C6E3F12F389643E51FC7317E3AEAE60DEA827A724`。[任务说明](../tasks/r5-instant-ledger-correction-20261123.md)｜报告（本地未公开证据：`output/jade-v2-1/r5-instant-correction-20261123/report.md`）。`R5-INSTANT-LEDGER-CORRECTION-20261123=DEPLOYED_READBACK_MATCH_PREVIEW_READY_PENDING_DEVICE`；欠款守卫修复后的同一真机复测、其他Android/iPhone、真实业务更正写、独立C、Git与正式发布仍`NOT_RUN`。

**2026-11-23 客户列表位置、完成态与账单刷新修复已实现、部署并生成预览。** 客户列表的箭头/复选框通过 `row-layout` 恢复右侧垂直居中；订单完成成功后改为进入普通已完成详情，不再返回旧订单列表；完成时设置订单与账单脏标记，已打开的账单页下次显示会重载。按需求方最新口径，实收与券合计为 0 的纯欠款订单**不进入账单**。回归：R5合同`10/0`、R5页面`11/0`、标准页`201/0`、权限`42/0`、账本`46/0`、财务`11/0`；双PowerShell均`FAIL=0/WARN=2`。`ledgerList`部署后回下载`5/5 MATCH`；最新预览包`1,164,978B`，二维码原图（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261123/preview-ledger-fixes/preview.jpg`）为`46,759B/470×470/SHA256 3EF28C0853AD249A66C3EF12D55E0742BB67B86C27B014FD343A1FA13A181030`。[任务说明](../tasks/r5-ledger-fixes-20261123.md)｜部署报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261123/fixes/report.md`）｜预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261123/preview-ledger-fixes/report.md`）。`R5-LEDGER-FIXES-20261123=DEPLOYED_PREVIEW_READY_PENDING_DEVICE`；真实业务写、扫码/真机、Android/iPhone、独立C、Git与正式发布仍`NOT_RUN`。

**2026-11-22 R5 业务增量已迁入企业项目、完成五函数部署并生成最新预览。** 需求方确认唯一目标为 `C:\Users\180423\WeChatProjects\miniprogram-9`（`leicheng-ledger-migration`，AppID `wx18411c8100c8cf95`，环境 `cloud1-d0g54l5o1508c879f`）。项目 7 的 R5 业务增量已三方合入，保留企业版登录/支付/迁移闸门/参考油价/图片预览。R5 合同`10/0`、R5页面`10/0`、参考油价`7/0`、标准页`201/0`；五函数均部署成功，回下载`28/28 MATCH`，云端均`Active/Nodejs16.13`。最新官方预览包`1,159,275B`，二维码原图（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/preview-20261122-r5-enterprise/preview.jpg`）为`46,486B/470×470/SHA256 799D644A6C07726BDD34686296919EF3AAE86FF40032E2D47C3A141B76114519`。[迁移记录](migration/r5-business-port-20261122.md)｜[任务与计划](../tasks/r5-enterprise-business-20261122.md)｜部署报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/deploy-20261122/report.md`）｜预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/preview-20261122-r5-enterprise/report.md`）。`R5-ENTERPRISE-20261122=PORTED_DEPLOYED_READBACK_MATCH_PREVIEW_READY_PENDING_DEVICE`；真实客户业务写、短信、支付、微信扫码/Android/iPhone、独立C、Git提交与正式发布仍`NOT_RUN`。

**2026-11-22 16:09 完成记账修复版最新预览码已重新生成。** 官方`cli.bat preview`返回`EXIT=0`且`√ preview`，AppID`wx18411c8100c8cf95`，包`1,139,077B`；同时读回`oilRecord`为`Active/Nodejs16.13/timeout=20/installDependency=true`。最新二维码原图（本地未公开证据：`output/reference-oil-price-20261122/preview-20261122-complete-fix-r2/preview.jpg`）为`46,435B/470×470/SHA256 7897D1879935C37EC7A83D849368D5FE51A955BC5ED9AA920F9033716EA2293F`。本轮只更新L2预览码，不新增代码、云函数或业务数据变更。

**2026-11-22 完成并记账“服务暂时不可用”真正根因已修复、部署并完成隔离真云写读。** 线上预演先稳定复现外层`READ_FAILED / TX_UNCLASSIFIED`，阶段诊断定位为`OPERATOR_NAME`：`completeV2`仅为保存经手人称呼而查询`users.accountId`，该集合查询在真云报错，导致整个操作在账本事务前中止。现改按唯一兼容投影主键`bridge_<accountId>`直取称呼，缺失/停用才回落角色文案；不再执行该集合查询。专项增至`7/0`，标准页`201/0`、权限`42/0`、功能`25/0`、用户页`112/0`，双PowerShell均`FAIL=0/WARN=2`。修复版`oilRecord`已部署为`Active/Nodejs16.13/timeout=20/installDependency=true`，回下载`5/5 MATCH`；隔离真云事务返回`code=0`、`confirmed=true`、应收/实收/消费均`1000`分，证明订单完成、账本和幂等事务均可提交。四组测试上下文已撤销、四张测试订单及测试账目已软删，未改现有业务单据。最新预览包`1,139,077B`，二维码原图（本地未公开证据：`output/reference-oil-price-20261122/preview-20261122-complete-fix/preview.jpg`） `47,295B/470×470/SHA256 C95E61D05097FEE1F0E88A207A9E47555BC1A60087238605C32DFB368FA3F709`。机器结果（本地未公开证据：`output/reference-oil-price-20261122/operator-name-fix-result.json`）。`COMPLETE-V2-OPERATOR-NAME-20261122=DEPLOYED_REAL_CLOUD_WRITE_PASS_PREVIEW_READY_PENDING_DEVICE`；现有账号真实订单复测、Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-22 超时调整为 20s 后的复测预览已重新生成。** 官方 `cli.bat preview` 返回 `EXIT=0` 且 `√ preview`，AppID 为 `wx18411c8100c8cf95`，包体 `1,139,077B`。最新预览码位于 preview.jpg（本地未公开证据：`output/reference-oil-price-20261122/preview-20261122-timeout20/preview.jpg`），`47,203B/470×470/SHA256 0F166F2703EF8D687124B2BD5BEA991A2011B91496261FE141DA0E79CB888759`；命令日志与包信息位于同目录。本轮只证明 L2 预览编译与出码成功，不包含扫码、真机或正式发布验收。

**2026-11-22 完成并记账误报、纸券图片预览、应收金额与客户参考油价已实现、部署、超时调整并通过云回读，等待真机业务复测。** “服务暂时不可用”的根因已锁定为 `oilRecord` 的 LEDGER21 适配器在请求开始时缓存 `ledgerScopeVersion`，进入事务后拿旧值比较；请求准备期间任何另一笔已提交账务写入都会触发多余 `SCOPE_CHANGED` 并最终包装为 `RETRYABLE`。现改为事务内直接读取并原子递增当前版本，保留事务本身的并发保护，并新增只含固定分类的安全诊断。完成页按“实际油量→应收金额→实际收款→本次欠款”输入；应收按实际升数×客户参考油价自动计算、可手改，服务端以整数分写入账目和订单镜像。客户参考油价按 `referenceOilPriceFenPerLitre` 保存，只向老板、财务、当前归属业务员返回和开放编辑，客户身份及订单中的客户读面不返回。上传照片、订单详情和财务核对页的纸券图片均可点击看大图，云文件优先换临时 URL，预览显式开启长按菜单。专项`6/0`；所选回归：标准页`201/0`、券页`20/0`、交互`9/0`、R2`35/0`、用户`112/0`、统计`47/0`、权限`42/0`、功能`25/0`、成员同步`18/0`、传输白名单`5/0`、客户编辑旧包`11/0`，合计`531/0`；双PowerShell均`FAIL=0/WARN=2`。开发者工具整包刷新无`error/exception`，4个变更WXML编译成功。需求方授权后已部署`oilRecord`、`oilRequest`、`userList`，三个函数均`Active/Nodejs16.13`，回下载`19/19 MATCH`；随后通过CloudBase CLI `config update fn`将三个函数超时统一改为`20s`，读回均为`status=Active/timeout=20`，`MIGRATION_READ_ONLY`与`REFERRAL_TOKEN_SECRET`环境变量仍在位。真实云探针中`completeV2`、`detailV2`、`updateReferenceOilPriceV2`均以不存在context返回`CONTEXT_EXPIRED`，探针业务写0。部署摘要（本地未公开证据：`output/reference-oil-price-20261122/deploy-20261122/deploy-summary.json`）｜回读（本地未公开证据：`output/reference-oil-price-20261122/readback-20261122/readback-result.json`）｜超时读回（本地未公开证据：`output/reference-oil-price-20261122/deploy-20261122/timeout-result.json`）。新预览包`1,139,077B`，二维码原图（本地未公开证据：`output/reference-oil-price-20261122/preview/preview.jpg`） `48,155B/470×470/SHA256 E793FFDDE113DAB2B4B986032521BF8213698CDDF53005D2DEF091FB2ADA093D`。报告（本地未公开证据：`output/reference-oil-price-20261122/report.md`）｜机器结果（本地未公开证据：`output/reference-oil-price-20261122/test-results.json`）。`ORDERS-REFERENCE-OIL-20261122=DEPLOYED_TIMEOUT20_READBACK_MATCH_REAL_PROBE_PASS_PENDING_DEVICE`；`run-confirmation`与`run-customers`因缺X00 baseline JSON记`BLOCKED`；`run-customer-note-pages`既有F1 trace 4/5请求计数不一致，未写成PASS。真实云写读、Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-22 订单“详情/接单/完成/核对”完成零 UI 改动的事件层修复，开发者工具四操作首击通过，等待 Android/iPhone 真机复测。** 需求方明确要求不准改 UI，先前把操作区移出 `tap-feedback` 的结构方案已撤回；`styles/jade.wxss` 无差异，订单卡嵌套、间距、字号、颜色、详情链接和主按钮外观均保持原样。同数据截图的`y=110..bottom`区域逐像素哈希完全一致：`215D79AB2D2EA7FFB1DD99033599218C6FEA91AF6C38873A52EE02F9BD87DCF4`。最终只改事件层：详情/接单/完成/核对仍使用原 `view`，移除会吞事件的 `catchtouchstart/catchtouchend/catchtouchcancel/bindtouchmove`，保留 `catchtap + data-tap-stop + mark:tap-stop`；`tap-feedback` 识别跨组件 mark，并在每次触摸开始/结束清理旧手势。`run-interaction-events 9/0`、`run-r2-pages 35/0`、标准页`201/0`、用户页`112/0`、时钟/续登录`107/0`、老板绑定`41/0`、权限`42/0`、功能`25/0`、入口`10/0`、会话`8/0`、一致性`27/0`，合计`617/0`；双PowerShell均`FAIL=0/WARN=2`。开发者工具真实渲染后逐一点击，`onDetail/onAdvance/onComplete/onConfirmRecord` 各命中1次，未误触`onOrderTap`；详情URL=`/pages/staff/requests/detail?id=W-UI-KEEP`，完成URL带`mode=complete`，接单立即出现“确认推进这条申报单吗？”。原UI截图（本地未公开证据：`output/order-controls-ui-restored-20261122/ui-restored-four-controls.png`）｜接单确认层（本地未公开证据：`output/order-controls-ui-restored-20261122/ui-restored-accept-confirm.png`）｜机器结果（本地未公开证据：`output/order-controls-ui-restored-20261122/result.json`）。新预览包`1,131,064B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-order-events-no-ui/preview.jpg`） `46,038B/470×470/SHA256 70F7BC27FD276CF4832AAC786F43CDDA81CCB1872E478CB2F8A022A09657DEF4`。`ORDER-ACTIONS-NO-UI-20261122=W_PASS_PREVIEW_READY_PENDING_DEVICE`；结构性方案`ORDER-ACTIONS-STRUCTURAL-20261122`已撤回。本轮只改前端事件层，不重部署云函数；Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-22 隔一段时间再次要求进入的问题已定位为冷启动页面时序并修复，等待真机长间隔复测。** 真云记录显示账号 `acct_1b8…` 的 device grant 仍为 `active`；今天 `10:38:20` 成功自动恢复短 session，`10:38:21` 成功刷新 user context，期间没有新的 `loginOrRegister`。底层续登录没有失效，真正问题是已打开页面把“空身份→恢复后有效身份”误当成破坏性身份变化，清空后停留并提示“请重新进入”。现 `watchPage` 只对冷启动 `empty→valid` 自动清理并在下一事件循环通知页面回载；真正的`valid→valid`范围变化仍失败关闭。首页、进展、加油、券、申报详情、个人资料、设置及角色/管理页均已接入恢复回载。回归：绑定`41/0`、券页`20/0`、冷启动时钟`107/0`、标准页`201/0`、用户页`112/0`、资料页`66/0`、onboarding`10/0`、账号生命周期`17/0`，合计`574/0`；设置页另`12/0`。最新预览包`1,131,099B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-auto-resume/preview.jpg`） `47,739B/470×470/SHA256 6720AE705327CEF5C7E0DC9A35C96255DDB8B604F91D33F273DCBD4DD9A50707`。机器结果（本地未公开证据：`output/account-phone-only-20261117/auto-resume-20261122-results.json`）。`AUTO-RESUME-UX-20261122=FIXED_LOCAL_PREVIEW_READY_PENDING_DEVICE`；本轮只改前端，不重部署云函数；Android/iPhone 长空闲后自动恢复、独立C、Git和正式发布仍`NOT_RUN`。

**2026-11-22 微信传输字段修复已部署、回读并完成真实云只读探针，等待真机业务复测。** 已获需求方授权部署 `coupon/oilRequest/oilRecord/staffNote/ledgerExport`；五个函数均 `success=true`、`Active/Nodejs16.13/3s`，部署后下载源文件 `26/26 MATCH`。真云调用从开发者工具发起，微信自动注入 `userInfo/tcbContext`：`coupon.listMine` 返回 `CONTEXT_EXPIRED`（`cp-b21403ecdbeddc5f`）、`oilRequest.createV2` 返回 `CONTEXT_EXPIRED`（`or-362cae2703d40b9e`），证明请求已越过旧白名单且因故意使用不存在 token 在业务事务前停止；负向伪造 `role=admin` 仍返回 `INVALID_PARAM`（`cp-2241cc42ff644ace`），权限未放宽。部署后新预览包`1,128,170B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-transport-deploy/preview.jpg`） `46,850B/470×470/SHA256 3CBB2CB4FC83B3EC5B8E567A32D1A63634A54A351FDDC9D9A5FC639E7CA566BF`。部署结果（本地未公开证据：`output/account-phone-only-20261117/deploy-20261122-transport/deploy-summary.json`）｜回读（本地未公开证据：`output/account-phone-only-20261117/deploy-20261122-transport/readback-result.json`）。`CLOUD-TRANSPORT-20261122=DEPLOYED_ACTIVE_READBACK_MATCH_REAL_PROBE_PASS_PENDING_DEVICE`；真实客户 100 元上报、无券显示、进展页、老板客户/订单反馈、Android/iPhone、独立C、Git与正式发布仍`NOT_RUN`。

**2026-11-22 真机“请求参数不正确”真正根因已定位：云端未忽略微信注入的 `userInfo/tcbContext`，修复已落到本地，等待部署授权。** 最新真云记录显示账号在 `01:12–01:13` 继续成功续登录和刷新 context，但 `request_keys` 仍没有 `oilRequest.createV2`；这表明请求在进入业务事务前被拒。对比线上/本地源码后确认：`coupon`、`oilRequest`、`oilRecord`、`staffNote`、`ledgerExport` 的字段白名单只排除了业务保留字段，没有排除微信运行时自动注入的 `userInfo/tcbContext`，真机会因此返回 `INVALID_PARAM`，本地 mock 不会注入这两个字段，所以此前一直误通过。现五个云函数均只忽略这两个可信传输对象，客户端伪造的 `role/accountId/tenantId` 和未知字段仍拒绝；新增 `run-transport-allowlist` `5/0`，核心用例 `42/0`、功能用例 `25/0`。`CLOUD-TRANSPORT-20261122=FIXED_LOCAL_DEPLOY_AUTH_REQUIRED`；必须部署 `coupon`、`oilRequest`、`oilRecord`、`staffNote`、`ledgerExport` 后回下载逐文件 MATCH，再做真机复测。前端最终预览仍为 `1,128,170B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-v2-envelope-final/preview.jpg`） SHA256 `9B38F2106241E87BE17021EDF5BEC7F7AA4CA907F4231F0A8DFF614FC06002E0`。未获部署授权前不得把本轮写成已解决。

**2026-11-22 第二轮修复“请求参数不正确”：已改统一传输层并重出最终预览，等待真机复测。** 线上 `coupon` 5/5、`oilRequest` 4/4 源文件与本地 MATCH；真云账号已有有效客户兼容行、会员关系和多枚合法 user context，但 `request_keys` 中没有任何 `oilRequest.createV2`，说明请求在业务事务前即被拒。两个云函数对空 `contextToken` 的首个错误都是 `INVALID_PARAM`，与页面提示一致。现 `utils/cloud.js` 对 `coupon.listMine`、`oilRequest.createV2` 等点名的 V2 业务动作自动补 `schemaVersion:2`，有短会话时强制取得当前非空 token，并禁止空 token 发往云端；无券文案改为首页“无”、选券页“可用券：无”。回归：绑定`41/0`、券页`20/0`、上下文`106/0`、标准页`201/0`、用户页`112/0`、资料页`66/0`、onboarding`10/0`、账号生命周期`17/0`，合计`573/0`；双PowerShell `FAIL=0/WARN=2`。最终预览包`1,128,170B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-v2-envelope-final/preview.jpg`） `47,261B/470×470/SHA256 9B38F2106241E87BE17021EDF5BEC7F7AA4CA907F4231F0A8DFF614FC06002E0`。机器结果（本地未公开证据：`output/account-phone-only-20261117/context-fix-20261122-results.json`）。`V2-ENVELOPE-TRANSPORT-20261122=FINAL_PREVIEW_READY_PENDING_DEVICE`；本轮只改前端，不重部署云函数；真机 100 元上报、无券显示、进展页、老板客户/订单反馈、Android/iPhone、独立C、Git与正式发布仍`NOT_RUN`。

**2026-11-22 绑定后加油与选券“请求参数不正确”已修复并生成最新预览，等待真机复测。** 绑定本身已成功，首页已显示客户称呼和租户；后续加油申报与券页仍使用页面或全局旧快照中的空/旧`contextToken`，而V2云函数对空token返回`INVALID_PARAM`，所以界面只显示“请求参数不正确”。现统一从当前会话取token；`utils/cloud.js`在发送声明了`contextToken`的请求前替换为当前合法token；首页券数量、券列表和`oilRequest.createV2`均补齐`schemaVersion:2＋contextToken`；加油页不再读取页面缓存的`auth`。只读请求仍仅在明确鉴权失效后强制恢复并重发一次，写请求和结果未知请求不自动重放。本轮先按官方微信/CloudBase文档及MIT许可开源实现核对“单飞刷新、最多一次重试、循环保护、写请求幂等”模式，参考简报（本地未公开证据：`output/account-phone-only-20261117/research/reference-brief.md`）。复跑：绑定`41/0`、券页`20/0`、时钟上下文`106/0`、标准页`201/0`、用户页`112/0`、资料页`66/0`、onboarding`10/0`、账号生命周期`17/0`，合计`573/0`；双PowerShell均`FAIL=0/WARN=2`；`git diff --check`通过。最新官方预览包`1,127,422B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-context-fix/preview.jpg`） `46,595B/470×470/SHA256 EE29E931AC96D84716CD34420C864737C6CDDADC33901777CA8DF48AC1480B78`。机器结果（本地未公开证据：`output/account-phone-only-20261117/context-fix-20261122-results.json`）。`CONTEXT-REQUEST-ENVELOPE-20261122=PREVIEW_READY_PENDING_DEVICE`；本轮只改前端，未重新部署云函数；真机绑后客户数据、9999元申报、选券、进展页、老板客户/订单反馈、Android/iPhone、独立C、Git提交与正式发布仍`NOT_RUN`。

**2026-11-22 实机绑定代理“当前身份已失效”已定位并修复，等待新预览扫码复测。** 真机页面在进入绑定页后拿到的旧`contextToken`被会话刷新/设备续期轮换，提交时页面把“同账号合法轮换”误判为身份失效；同时`ensureContext({force:true})`仍先读取旧计时锚点，抛出`CONTEXT_TIMING_INVALID`，导致恢复路径无法发新刷新。现改为此类绑定提交先核对同账号客户资料，再跳过旧缓存强制刷新并只重试一次；已有绑定结果仍保留原键原载荷，不自动重放。回归：`run-owner-binding 41/0`、`run-r3-clock-pages 105/0`、`run-r4-entry-pages 10/0`、`run-jade-user 112/0`、`run-r4-profile-pages 66/0`、`run-r4-onboarding 10/0`、标准页`201/0`；双 PowerShell 均`FAIL=0/WARN=2`。新预览包`1,127,446B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261121-bindfix-final/preview.jpg`） `46,705B/470×470/SHA256 1629EDF826E9ED6608AC4F543CC6BDF5133394721F9B5509968AA3BCD2BF68A8`。`BIND-CONTEXT-ROTATION-20261122=FIXED_LOCAL_PREVIEW_READY`；本次只修前端会话恢复与绑定页，不改变`agentCode`云函数，真机绑定成功、绑后客户数据/老板回读、Android/iPhone 和独立C仍`NOT_RUN`。

**2026-11-21 重新生成手机号唯一凭证版本预览码。** 官方 `cli.bat preview` 编译成功，AppID `wx18411c8100c8cf95`，包体 `1,125,552 B`；二维码原图为 470×470、`47,082 B`，SHA256 `61469E6D12A55F2F93BE2CDF9CE857F90908FB1FAA60F8D4FCD00B48E8101418`。二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261121/preview.jpg`）。本轮只证明 L2 预览编译与出码，扫码、Android/iPhone、真机换号、云端虚拟客户落库和正式发布仍按原状态记录。

**2026-11-17 手机号唯一凭证、验证换号、入口清理与虚拟客户已实现、部署并出新预览，等待手机复验与老板登录后落测试数据。** 登录不再提供密码或微信独立入口；账号由手机号快捷验证创建，登录手机号为唯一凭证。个人资料页称呼可改，手机号只读且只能通过官方 `getPhoneNumber` 验证换号；换号事务会撤销旧手机凭证、旧会话和设备恢复授权。首次资料页移除自由手机号输入，账号安全/找回/迁移映射不再注册路由，“我的”不再显示安全与迁移入口。`userList.seedVirtualCustomers` 新增固定 10 客户批次，仅老板调用、重复零新增，只写 `users` 且不创建账号/凭证/订单/流水/券/会员。回归：手机入口与虚拟客户`3/0`、R5入口`11/0`、R4入口页`10/0`、资料页`66/0`、资料后端`22/0`、账户管理`26/0`、onboarding`10/0`、迁移页`4/0`、用户页`112/0`、设置页`12/0`、券页面`20/0`、客户/备注`17/0`、财务`11/0`；双 PowerShell 均`FAIL=0/WARN=2`。`authAccount 20文件/83.9KB`、`userList 10文件/49.0KB`部署成功，回下载`30/30 MATCH`，均`Active/Nodejs16.13/3s`。新预览包`1,125,552B`，二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261117/preview.jpg`） `46,793B/470×470/SHA256 BDC8E5AB8F3AEB253F4013FF413F965D042138B741ECD5C77050D17880D101EB`。报告（本地未公开证据：`output/account-phone-only-20261117/report.md`）｜测试（本地未公开证据：`output/account-phone-only-20261117/test-results.json`）｜云状态（本地未公开证据：`output/account-phone-only-20261117/cloud-state-summary.json`）｜回读（本地未公开证据：`output/account-phone-only-20261117/deploy-20261117/readback-result.json`）。`PHONE-ONLY-20261117=DEPLOYED_DOWNLOAD_MATCH_PREVIEW_READY_SEED_AUTH_REQUIRED`；当前模拟器无会话/contextToken，云端虚拟客户仍0行，需老板手机号重新登录后执行`tools/seed-virtual-customers-20261117.ps1 -Execute`；Android/iPhone、真实换号、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-17 “记一笔”默认工作账本被误判参数必填，已修复并部署。** 根因是页面在虚拟工作账本下按设计不传`bookId`，但`ledgerList.addManual`把缺省`bookId`按必填处理，提前返回`INVALID_PARAM`。现缺省稳定落到`work:<tenantId>`，显式不存在/跨租户账本仍`NOT_FOUND`。`run-ledger 46/0`、标准页`201/0`、R6`8/0`，双PowerShell均`FAIL=0/WARN=2`。`ledgerList`部署5文件/29.5KB，回下载`5/5 MATCH`，云端`Active/Nodejs16.13/3s`。本次仅云函数修复，前端包未变，旧预览码继续有效。报告（本地未公开证据：`output/ledger-default-work-20261117/report.md`）｜回读（本地未公开证据：`output/ledger-default-work-20261117/readback-result.json`）。`LEDGER-DEFAULT-WORK-20261117=DEPLOYED_DOWNLOAD_MATCH_PENDING_USER_RETRY`；手机真实写入待复验。

**2026-11-17 登录、双身份与经营读取修复已实现、部署并生成新预览，等待手机复验。** 首次资料保存成功即解除等待态，续建失败可继续且不重复写资料；`profilePending` 保留设备恢复凭证并补齐 R5 短会话字段，身份切换丢响应会先核对服务端再单次重试。旧订单通过唯一 `users` 投影兼容行读取，老板映射 `admin`、客户映射成员角色，冲突映射失败关闭。统计与账本读在上下文失效时刷新后仅重发一次，原始错误不再伪装成账本未就绪。回归：账户生命周期`17/0`、onboarding`10/0`、入口页`10/0`、账户管理`26/0`、成员同步`18/0`、上下文`25/0`、资料页`66/0`、资料后端`22/0`、R5`11/0`、R6`8/0`、标准页`201/0`、权限`42/0`、功能`25/0`、统计`47/0`；双PowerShell均`FAIL=0/WARN=2`。`authAccount/activationService/agentCode`部署后`Active/Nodejs16.13/3s`，执行源回下载`31/31 MATCH`。真实云只读：活跃账号尾号`2ebc3943`，老板资格/工作账本/代理码/套餐各1，有效订单/用油记录/账本流水均0；待手机重新认证后建立兼容桥。新预览包`1,172,134B`，二维码原图（本地未公开证据：`output/auth-recovery-20261117/preview/preview.jpg`） `47,723B/SHA256 759BA52FDC9202DDE96F749CFFBF39549128DE4455CA02113F108367F6A36ED2`。报告（本地未公开证据：`output/auth-recovery-20261117/report.md`）｜回读（本地未公开证据：`output/auth-recovery-20261117/readback-result.json`）｜云状态（本地未公开证据：`output/auth-recovery-20261117/cloud-state-summary.json`）。`AUTH-RECOVERY-20261117=DEPLOYED_DOWNLOAD_MATCH_PREVIEW_PENDING_USER`；现有手机账号真实复登、切老板、空订单/零统计、Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

**2026-11-17 账号全量重置完成，旧迁移路线终止，新预览等待重新注册。** 需求方明确“旧数据只备份，不考虑迁入”，本轮因此覆盖此前旧客户逐个映射路线。备份覆盖目标环境 33 个集合、144 行，已生成本地压缩包 `25,348B`/SHA256 `231896e6580ced6187a4be3918cdf77a4eb59948e5f893ec73ec06db5048c89d`；随后 18 个非空集合的 144 行全部软删除，回读 `activeRows=0`，集合结构保留。6 个登录凭证均标记 `resetReusable=true`，同一微信/手机号重新认证会创建新 `accountId`，不复用旧资格或业务归属。旧迁移只读行为已从 15 个暴露函数移除，`migrationAdmin` 固定失败关闭；14 个认证/业务函数为 `Active/Nodejs16.13/3s`，`migrationAdmin` 为 `Active/Nodejs16.13/300s` 但入口立即返回禁用，15 个函数回下载 `89/89 MATCH`。真实云探针调用 `activationService.bootstrapOwner` 返回 `CONTEXT_EXPIRED` 而非 `MIGRATION_READ_ONLY`；`migrationAdmin.status` 返回 `MIGRATION_DISABLED`。备份清单（本地未公开证据：`output/account-reset-20261116/manifest.json`）｜重置结果（本地未公开证据：`output/account-reset-20261116/reset-result.json`）｜数据回读（本地未公开证据：`output/account-reset-20261116/verify-result.json`）｜函数回读（本地未公开证据：`output/account-reset-20261116/readback-result.json`）｜闸门探针（本地未公开证据：`output/account-reset-20261116/gate-probe-result.json`）｜迁移入口探针（本地未公开证据：`output/account-reset-20261116/migration-admin-probe-result.json`）。本地：重置复用`13/0`、迁移闸门`2/0`、R6`6/0`、R5`11/0`、R4 onboarding`10/0`、资料后端`22/0`、页面`201/0`、权限`42/0`、功能`25/0`；双 PowerShell 均`FAIL=0/WARN=2`。最新预览包`1,166,046B`，二维码原图（本地未公开证据：`output/account-reset-20261116/preview-20261117-r2/preview.jpg`） `47,444B/470×470/SHA256 6FF204DF522D7FB6F30F54B2A1FF23DA4F4DFB97437656413E5E30FEC187EF2B`。`ACCOUNT-RESET-20261117=RESET_DEPLOYED_DOWNLOAD_MATCH_PREVIEW_PENDING_USER`；真实重新注册、身份选择、老板新代理、Android/iPhone 与独立 C 仍`NOT_RUN`，未提交 Git、未发布正式版。

**2026-11-16 首任老板绑定完成。** 当前账号 `acct_f8e1ad154c40ea0b7f68bd14a5f34819` 已绑定旧老板行 `6d00d0e56ab91fea0165a512319a8a9e` 和既有 `leicheng` 租户；`owner_entitlements` 为 `active`，一次性激活码为 `used`，`migration_audit/mig_740cbf1a8b37d8fa6c1978968dbae47a1d284d96` 记录 `bindFirstOwner`，业务字段变化 0，旧 OpenID 保留。临时 `migrationOwnerGrant` 已恢复为禁用 stub，调用返回 `AUTHORIZATION_DISABLED`，云端回读 `2/2 MATCH`。下方 R6 段落中“真实老板首次 bootstrap NOT_RUN”由本段取代；新代理自助 bootstrap 的真实设备写入仍未执行。老板绑定（本地未公开证据：`output/account-entry-20261029/R6-20261116/owner-binding.json`）｜preview-3（本地未公开证据：`output/account-entry-20261029/R6-20261116/preview-3/preview.jpg`）

**2026-11-16 R6 代理码套餐、自动发码与成员额度已实现并完成云端回读，preview-2 等待真机。** 老板首次继续身份后由 `activationService.bootstrapOwner` 单事务建立免费代理、工作账本与 10 人套餐，并直接进入代理码页；代理码为服务端随机 6 位稳定码，`agent_codes.code` 唯一索引已回读 `Unique=true`。`agentCode.planStatus` 展示等级与 `已用/10`，`bindV2` 超限返回 `AGENT_MEMBER_LIMIT_REACHED` 且零额外写；成员停用/删除释放额度，恢复重新占额，仅改角色不重复增减。新页面 `/pages/admin/agent-plan/agent-plan` 展示尊贵 50 元/30 天/100 人与至尊 100 元/30 天/1000 人，真实购买保持关闭。`tenant_subscriptions` 已通过真实 `ModifyDatabaseACL` 收紧，客户端探针六集合 `6/6 Permission denied`。三个云函数均 `Active/Nodejs16.13/3s`，源文件回读 `19/19 MATCH`。回归：R6 `6/0`、R5入口 `11/0`、R4入口页 `7/0`、R4 onboarding `10/0`、membership `18/0`、资料页 `66/0`、资料后端 `22/0`、owner binding `40/0`、pages `201/0`、cases `42/0`、features `25/0`、settings `12/0`、probe `7/0`；双 PowerShell 自检均 `FAIL=0/WARN=2`。preview-2 包 `1,166,046 B`，二维码 `46,973 B/470×470/SHA256 2500CE18283754B2C424E1421325AA29E6FDA331692654AC0E85BF31906F04C3`。历史四套件的旧断言仍分别 `25/1`、`14/3`、`12/6`、`109/3`，`run-a04` 因缺 coverage 文件为 `BLOCKED`，均未冒充本轮回归。真实老板首次 bootstrap、第 11 人云端拒绝、会员支付、双端真机与独立 C 审仍为 `NOT_RUN`。报告（本地未公开证据：`output/account-entry-20261029/R6-20261116/implementation-report.md`）｜云回读（本地未公开证据：`output/account-entry-20261029/R6-20261116/cloud-readback.json`）｜preview-2（本地未公开证据：`output/account-entry-20261029/R6-20261116/preview-2/preview.jpg`）

**2026-11-14 身份选择会话写入已改为事务 `set()` 并部署，preview-6 等待真机复测。** 最新真机阶段码锁定为 `ONBOARDING_TX_SESSION_WRITE_FAILED`，认证和账号读取均正常，失败仅位于 `account_sessions.identityScope` 的事务 `update()`。现改为事务内以当前完整会话记录执行 `set()`，仅剥离 `_id/_openid`，保留 TTL、来源、授权和版本；阶段码继续保留并追加脱敏 SDK 错误类型。新增强制 `update()` 失败仍由 `set()` 成功的本地用例。`run-r4-onboarding 10/0`、认证`12/0`、R5入口`9/0`、资料后端`22/0`、资料页面`66/0`、入口页面`6/0`、标准页面`201/0`；双 PowerShell 自检均`FAIL=0/WARN=2`。`authAccount`增量部署后回下载`19/19 MATCH`，云端`Active/Nodejs16.13/3s`；`onboarding.js` 15,564B/SHA256`349FA1435E80012CB9542689F60C5F26888BE394FED563A5A149392FA25C55DD`。preview-6 包`1,155,835B`，二维码47,682B/SHA256`1E4612316DAB4D1B4F487C13BB214EDCB256491005DF873F39DE9AF3100E0314`。真实身份选择、后续资料/代理/开通、Android/iPhone双端与独立C仍待复测。报告（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/implementation-report.md`）｜云回读（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/cloud-readback.json`）｜preview-6（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/preview-6/preview.jpg`）

**2026-11-14 微信手机号快捷授权已接通并部署。** `authAccount` 新增 `config.json` 声明 `phonenumber.getPhoneNumber` 云调用权限，换号请求绑定当前 `openid`，继续校验区号、手机号和水印 AppID；登录默认固定为手机号快捷授权，短信未配置时不再显示验证码入口，未勾选正式条款时按钮禁用，避免先扣 0.03 元再被拒绝。`authAccount` 部署后回读 19/19 逐字节 MATCH；真实云无效令牌探针返回 `AUTH_FAILED`（`requestId=ctx-4cdf842791a88176`），证明权限已生效且无效 code 在账号事务前被拒绝。真机已通过手机号授权进入身份选择，但身份提交连续返回 `RETRYABLE`；已将首次 R5 身份选择改为轻量事务，跳过重复账号读取和资格发现，加入同键安全重试、提交后回读恢复以及 `ONBOARDING_TX_*` 阶段诊断码，避免继续只显示无信息通用错误。`run-r4-onboarding 9/0`、R4入口认证`12/0`、R4资料`66/0`、R5入口`9/0`、身份页面`6/0`、标准页面`201/0`，自检`FAIL=0/WARN=2`；`authAccount`再次回读19/19 MATCH。最新预览包`1,155,835B`，二维码`46,275B`/SHA256`07748FE1C83533963F5650972A0F1FB233224FE5D2F344C4C55E47159AC6809E`。真实身份选择成功、Android/iPhone 完整流程与独立 C 审仍待复测。报告（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/implementation-report.md`）｜调研（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/reference-brief.md`）｜云探针（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/cloud-probe.json`）

**2026-11-09 JADE-V2.1-R5 登录、注册与老板开通主流程已本地实现并部署认证相关云函数。** 登录默认手机号快捷验证，保留微信一键与短信验证码，前端移除密码入口；认证成功后统一选择客户/老板，支持暂不填写后直接进入受限首页，客户显示代理码入口，老板显示继续开通入口；资料待完善客户提交业务前由服务端返回 `PROFILE_REQUIRED`；新增固定 10 分钱支付链路测试，不授予老板资格。R5本地契约`run-r5-entry 7/0`、R4兼容入口认证`12/0`、资料`9/0`、入口页面`4/0`、资料页面`66/0`、标准页面`201/0`，最终自检`FAIL=0/WARN=2`；9个改动云函数回读MATCH，最终预览包`1,151,754B`，二维码`46,781B`/SHA256`09ca11b226f0bcb69003a604e5b9b1173f7c85dcbef253b537d61fae160466f6`。真实手机号 SDK、腾讯云短信、微信支付商户下单/回调、`payment_orders` ACL/索引、真机和独立C仍未验证。短信与支付环境缺失时保持失败关闭，详见[R5说明](../docs/ui-redesign/v2.1/r5/README.md)。

**2026-11-05 注册后直接进入客户页、冷启动保持登录并消除回入口白闪，新预览等待扫码。** 根因是注册成功后的短会话仅存内存、申报页“重新进入”跳入口、同页登录又重定向同路径。现新客户注册成功立即启用设备续登录并进入客户页受限浏览态；入口和客户页冷启动也未绑定时留在客户页并提示填写代理码，绑定前经营读写仍为0。已就绪加载本人申报；无会话时当前页开登录浮层，同路径登录零二次跳转。注册页`28/0`、注册后端`17/0`、R4入口`42/0`、R3会话`8/0`、时钟`105/0`、页面层`201/0`、生命周期`17/0`；双PowerShell均`EXIT0`，`git diff --check`为0。二维码原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-register-customer-loop-20261105/preview.jpg`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-register-customer-loop-20261105/result.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-register-customer-loop-20261105/report.md`）。官方CLI预览成功，AppID`wx0844ba8848cfeec9`，包`1,151,181B`；二维码原图47,615B/SHA256`8356a359e22601c38086b5c4fbfd6e3784f8e2cf8dfe86d8d3d36169f920ea55`。`AE-REGISTER-CUSTOMER-LOOP-20261105=LOCAL_READY_PREVIEW_GENERATED_PENDING_USER`；仅前端，未部署云函数、未发布、未真机验收、未提交Git。

**2026-11-04 注册成功提示、成功后才离开与手机号预填已本地完成并生成新预览，等待扫码。** 成功响应对过会话契约后先弹“注册成功”，确认后自动进入绑定或开通页；失败零成功弹窗、零跳转。当前短会话继续保留，之后服务端按已有账号识别，不再走新注册。手机验证把已验证11位号码带入注册页；微信区新增选填联系手机并只在用户填写时带入，不伪造手机认证或登录凭证。注册页`27/0`、注册后端`17/0`、R4入口`40/0`、生命周期`17/0`；双PowerShell均`EXIT0/FAIL0/WARN2`，`git diff --check`为0。二维码原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-success-gate-phone-prefill-20261104/preview.jpg`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-success-gate-phone-prefill-20261104/result.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-success-gate-phone-prefill-20261104/report.md`）。官方CLI预览成功，AppID`wx0844ba8848cfeec9`，包`1,144,854B`；二维码原图47,010B/SHA256`36db6a404c1bfaf7a7cf0a236e7591c9eb6f5896f7507360f97c68dae7544930`。`AE-REG-SUCCESS-GATE-PHONE-PREFILL-20261104=LOCAL_READY_PREVIEW_GENERATED_PENDING_USER`；仅前端，未部署云函数、未发布、未真机验收、未提交Git。

**2026-11-04 注册成功响应修复已部署；用户名366测试账号已软删除并验证，356不存在。** 根因是`registerUsername`已提交账号、用户名/密码和短会话，却漏返回`tenant:null`；前端把成功判为`CONTRACT_MISSING`。后端已补字段，并修复“已软删用户名可重新注册”；两次`authAccount`部署均回下载`18/18 MATCH`。云数据库按用户确认精确处理：`356`无记录；`366`对应`acct_3bf64af1e96c741016145b99b4fd94f8`，2个用户名/密码凭据均`deleted:true/revoked`，1个会话`deleted:true/revoked`，账号`deleted:true/disabled`且两个安全版本1→2；无设备授权/成员/老板资格/旧users行。注册页`25/0`、注册后端`17/0`、R4入口认证`12/0`、生命周期`17/0`；双PowerShell均`EXIT0/FAIL0/WARN2`。注册修复报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-registration-response-20261104/report.md`）、用户名复用部署（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-reuse-soft-delete-20261104/report.md`）、删除报告（本地未公开证据：`output/account-entry-20261029/X/X01/account-delete-356-366-20261104/report.md`）。`AE-USERNAME-REUSE-SOFT-DELETE-20261104=USERNAME_REUSE_DEPLOYED_DOWNLOAD_MATCH`，`AE-ACCOUNT-DELETE-356-366-20261104=ACCOUNT_SOFT_DELETED_AND_VERIFIED`；采用软删除，物理删除`NO`；未生成新预览、未真机验收、未提交Git。

**2026-11-04 注册明确失败误清密码已在本地修复，等待新预览。** 提交时不再在请求前清秘密；服务端明确拒绝且未创建账号（如用户名占用、参数错误）时保留密码与确认密码，用户可原值修改后重试；成功、网络未知、重试结果未知或响应契约不完整时仍立即清除秘密并禁止自动重发。注册页`25/0`（新增`AE-REG-17`），双PowerShell均`EXIT0/FAIL0/WARN2`，diff-check0。`AE-PRESERVE-PASSWORD-DETERMINATE-FAIL-20261104=LOCAL_READY_PREVIEW_PENDING`；该修复仅前端，未部署云函数、未生成新预览、未真机验收、未提交Git。

**2026-11-04 密码6—64位规则的新微信预览码已生成，等待扫码确认。** 官方CLI上传成功，AppID`wx0844ba8848cfeec9`，包`1,142,085B`；二维码原图46,931B/SHA256`918b43700ed1d56146808ad49cd06b49c6959bee31af82a61fabe06bec49fb65`。二维码原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-password-min6-20261104/preview.jpg`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-password-min6-20261104/result.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-password-min6-20261104/report.md`）。静态断言注册、登录、设密、改密、找回均为6—64位；候选云端`authAccount`已`18/18 MATCH`且真实云返回`password.min=6/max=64`。`AE-PREVIEW-PASSWORD-MIN6-20261104=PREVIEW_GENERATED_PENDING_USER`；未发布、未真机验收、未提交Git。

**2026-11-04 密码最短6位规则已部署并通过回下载 MATCH 与真实云验证。** 注册、登录、首次设密、修改密码、找回密码同口径为`6—64`个Unicode码点，允许任意字符、空格、粘贴和密码管理器；未新增字母/数字/符号组合限制。旧密码不受影响。`authAccount`备份18源、云端独有0，仅`lib/credentials.js`变化；部署后回下载`18/18 MATCH`，元数据`Active/Nodejs16.13/3s`，真实云`getRegistrationOptions`返回`code=0`、`password.min=6/max=64`、用户名/微信注册可用。注册页`24/0`、注册后端`16/0`、安全套件`28/0`、认证`34/0`、页面层`201/0`、用户页`112/0`、生命周期`17/0`；双PowerShell均`EXIT0/FAIL0/WARN2`。报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-password-min6-20261104/report.md`）、终态（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-password-min6-20261104/final-result.json`）。`AE-PASSWORD-MIN6-DEPLOY-20261104=PASSWORD_MIN6_DEPLOYED_DOWNLOAD_MATCH_RUNTIME_PASS`；未写真实账号、未发短信、未生成新预览、未真机验收、未发布、未提交Git。现有旧预览仍显示12位提示，需重新生成预览。

**2026-11-04 用户名 UX 修复的新微信预览码已生成，等待扫码确认。** 官方CLI上传当前源码成功，AppID`wx0844ba8848cfeec9`，包`1,142,101B`；二维码原图47,562B/SHA256`9f90f4832721698cf6002a8a2c902faf4934aeaa38d76b4e777bf0505399e5a5`。二维码原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-username-ux-20261104/preview.jpg`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-username-ux-20261104/result.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-username-ux-20261104/report.md`）。静态断言：失败红字位于创建按钮之后；用户名规则为2—24位中文/字母/数字/下划线。候选云端`authAccount`已`18/18 MATCH`且真实云规则生效。`AE-PREVIEW-USERNAME-UX-20261104=PREVIEW_GENERATED_PENDING_USER`；只证明预览生成，不证明已扫码、微信W、Android/iPhone或真实账号注册通过；未发布、未提交Git。

**2026-11-04 注册用户名校验已部署并完成回下载 MATCH 与真实云只读验证。** “创建基础账号”失败红字已移到按钮正下方；用户名规则放宽为“2—24位、可中文/英文字母/数字/下划线”，不再要求英文字母开头，仍由前后端共同拒绝空格、标点、控制字符及类注入输入。`authAccount`仅部署本次变更，云端备份18源、云端独有0；部署后回下载`18/18 MATCH`，元数据`Active/Nodejs16.13/3s`；真实云`getRegistrationOptions`返回`code=0`、`min=2/max=24`、新pattern、`username/wechat=true`，手机号验证码仍`PROVIDER_UNAVAILABLE`。注册页`24/0`、注册后端`16/0`、安全套件`28/0`、生命周期`17/0`、R4认证链`52/0`；双PowerShell均`EXIT0/FAIL0/WARN2`。报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-username-ux-20261104/report.md`）、终态（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-username-ux-20261104/final-result.json`）。`AE-USERNAME-UX-DEPLOY-20261104=USERNAME_UX_DEPLOYED_DOWNLOAD_MATCH_RUNTIME_PASS`；未写真实账号、未发短信、未生成新预览、未真机验收、未发布、未提交Git。现有旧预览仍显示旧前端文案，手机查看两项UI需重新生成预览。

**2026-11-04 正式《服务条款》与《隐私政策》已接入微信自带云开发并真实生效。** 两份正文打包进`authAccount`，版本分别为`terms-20261104-v1`（9,687B）和`privacy-20261104-v1`（14,866B）；`authAccount`部署18文件/75.8KB，回下载18/18 MATCH，云端`Active`。真实云`getRegistrationOptions`返回`code=0`、`terms.available=true`、版本匹配、`username.available=true`、`wechat.available=true`；手机号验证码仍为`PROVIDER_UNAVAILABLE`。R4认证12/0、入口页40/0、生命周期17/0；双PS`FAIL0/WARN2`，diff-check0。报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-legal-r1-20261104/report.md`）、部署结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-legal-r1-20261104/deployment-result.json`）、真实云结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-legal-r1-20261104/runtime-result.json`）。`AE-LEGAL-R1-DEPLOY-20261104=LEGAL_R1_DEPLOYED_DOWNLOAD_MATCH`；未用独立腾讯云控制台，未发短信、未写真实账号、未发布、未提交Git。

**2026-11-04 新微信预览码已生成，等待用户扫码确认。** 官方CLI上传当前源码成功，AppID`wx0844ba8848cfeec9`，包`1,141,966B`；二维码原图47289B/SHA256`403efe882aa632eafe8df97587ef29043de5ed98dcd89623d0f51d1f61dbc11e`。原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261104/preview.jpg`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261104/result.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261104/report.md`）。`AE-PREVIEW-20261104=PREVIEW_GENERATED_PENDING_USER`；只证明预览生成，不证明用户已扫码、微信W、Android/iPhone、系统键盘或真实注册/安全流程通过。该预览码生成时`authAccount`为16/16；随后正式条款/隐私政策配置已把`authAccount`更新为18/18 MATCH，真实云返回用户名和微信注册可用，手机号验证码仍`PROVIDER_UNAVAILABLE`。预览客户端无需重新上传即可调用新云端配置。未发布正式版、未创建真实账号、未发短信、未提交Git。

**2026-11-04 用户再次指令“部署”，`authAccount`与`login`已重新部署并回下载MATCH。** 部署前分别备份当前云端两包，执行源`authAccount 16/16`、`login 3/3`与本地一致，云端独有执行源0；首次上传在CLI云环境发现阶段`ECONNRESET`、未进入上传，第二次上传成功（authAccount 16文件/65.6KB，login 3文件/11.0KB）。回下载`19/19`字节/SHA一致，直接依赖均`wx-server-sdk ~2.6.3`；只读元数据两函数均`Active`、Nodejs16.13、超时3秒。双PowerShell selfcheck均`EXIT0/FAIL0/WARN2`，`git diff --check` EXIT0。部署报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/report.md`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/deployment-result.json`）、比对（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/comparison.json`）、部署后元数据（本地未公开证据：`output/account-entry-20261029/X/X01/post-deploy-20261104/result.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/manifest.json`）。`AE-DEPLOY-20261104=DEPLOYED_DOWNLOAD_MATCH`，`activeDeployments=[]`。2026-11-04新增隐私政策是本地Markdown文档，未写入云端条款/隐私运行配置；未改集合/索引/环境变量，未发短信、未写真实账号、未上传预览、未提交Git。真实认证、真实云业务、微信W、Android/iPhone和独立C仍`NOT_RUN`；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。

**2026-11-03 当前候选微信预览码已生成，等待用户扫码确认。** 官方CLI上传当前源码成功，AppID`wx0844ba8848cfeec9`，包`1,141,966B`；二维码原图47620B/SHA256`ca015721…`。原图（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/preview.jpg`）、生成报告（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/report.md`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/result.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/manifest.json`）。`AE-PREVIEW-20261103=PREVIEW_GENERATED_PENDING_USER`；只证明预览生成，不证明扫码、微信W、Android/iPhone、系统键盘或真实注册/安全流程通过。已部署源码仍为authAccount16/16、login3/3 MATCH；条款/HMAC/可信来源真实配置和SMS仍`UNKNOWN/UNIMPLEMENTED`，可能出现服务不可用。未发布正式版、未改配置/账号、未发短信、未提交Git。下一步请用户扫码并回复实际结果。

**2026-11-03 账号入口双云函数已部署、回下载MATCH，云端元数据均为Active。** 用户授权“部署”、一次“重试”并允许重启开发者工具。先前三次备份因陈旧代理`127.0.0.1:7890`无监听在CLI云环境发现阶段失败；用户许可后优雅退出IDE、确认38664监听停止，重启后第4次备份成功。部署范围精确为`authAccount`与`login`：`authAccount success=true/16文件/65.6KB`，`login success=true/3文件/11.0KB`；随后分别回下载，19/19源文件逐字节/SHA匹配，直接依赖均为`wx-server-sdk ~2.6.3`；只读`functions list/info`确认两函数存在、状态均`Active`、运行时`Nodejs16.13`、超时3秒。部署报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/report.md`）、结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/deployment-result.json`）、比对（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/comparison.json`）、部署后元数据（本地未公开证据：`output/account-entry-20261029/X/X01/post-deploy-20261103/result.json`）、元数据清单（本地未公开证据：`output/account-entry-20261029/X/X01/post-deploy-20261103/manifest.json`）。`AE-DEPLOY-20261103=DEPLOYED_DOWNLOAD_MATCH`，`activeDeployments=[]`；云端旧包已完整备份。部署MATCH和Active不等于运行配置或业务通过：条款/AppID/ENV/HMAC真实配置未读取，SMS适配仍不可用，真实认证/账号写、业务读走查、微信W、Android/iPhone、预览上传和独立C均`NOT_RUN`；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。未改集合/索引/配置，未发短信，未提交Git。下一步只能在明确授权后做真实配置、预览或设备验收。

**2026-11-03 用户授权部署并再次要求重试，但账号入口双云函数仍在 CLI 云环境发现阶段受阻，部署未开始、云端零写。** 用户“部署”授权的准确范围为 `authAccount` 与 `login`：前者承载本轮账号/安全接口，后者封闭 B02 已接收的 legacy 建号旁路；其他云函数不纳入。官方微信开发者工具 CLI 对 `authAccount` 部署前备份三次均在 `fetching cloud env list` 返回 `ECONNRESET`；第三次明确为开发者工具仍尝试代理`127.0.0.1:7890`，而该端口无监听；进程代理变量为空、WinHTTP为直连，CLI官方帮助无代理覆盖参数。`before/authAccount`、`before/login`、`after/*` 仍为空，未执行下载备份、`cloud functions deploy` 或回下载比较。阻断报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/report.md`）、机器结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/failure.json`）、代理诊断（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/proxy-diagnosis.json`）、命令3（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/logs/before-authAccount-attempt3-command.json`）。`AE-DEPLOY-20261103=BLOCKED_PRE_DEPLOY`，`activeDeployments=[]`；不能报告部署成功、云端MATCH或云端版本。真实认证/账号写入、集合/索引/配置、短信/HMAC/条款、预览、真机和独立C均未执行；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。下一步需用户明确允许关闭/重启微信开发者工具以清除陈旧代理状态，再从备份重新开始；未重启、未改代理配置；下方X01本地记录为历史。

**2026-11-03 AE-X01 本地联合复核完成，进入 `X01_LOCAL_HANDOFF_READY`，本地 X01 锁关闭。** `AE-X01-LOCAL-20261103` 仅修改A01遗留`run-keyboard-pages.cjs`，关闭`AE-X01-XR01`测试夹具假红；产品源码变化0。补根类`ae-security`并将AE-UI-07迁移至已接收A02的`flex-wrap:nowrap`后，25/25命令EXIT0：22套runner全绿，keyboard`5/0`、48个产品ID全部有本地谱系；双PS`FAIL0/WARN2`、diff-check0。有效源507条，路径摘要`f0ce6124…`、内容摘要`05b5ec30…`，四包变化并集58条；X01 receipt 38文件、16份上游manifest通过。复验报告（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/report.md`）、测试（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/test-results.json`）、ID谱系（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/case-lineage.json`）、AE-COMP结果（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/comp-results.json`）、部署配置矩阵（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/deployment-config-matrix.json`）、真机路线（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/device-handoff.md`）、完整清单（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/manifest.json`）。AE-COMP-01/02/03/05本地通过或mock通过；04为部署/配置交接就绪、真实值`UNKNOWN`；06用户本机000 owner→user冷启动`NOT_RUN`。`USER_PREVIEW_CONFIRMATION=PENDING_USER`；W/Android/iPhone/真实云/CLOUD/部署回读/独立C均`NOT_RUN`。未部署、云调用/云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交。按六包顺序已无剩余实现包；下一步只在需求方明确授权后执行部署/预览/真机或独立审查，不自动继续。下方A02记录为历史。

**2026-11-03 AE-A02-R1 X复核通过，本地前端A02接收并关锁。** A02-R1 manifest`83/83`及集合摘要`52a0a057…`匹配；28路径全部匹配R1前像，最终产品/测试变化0，有效源507条、摘要`f0ce6124…`。X独立复跑12命令均EXIT0：registration`24/0`、security`14/0`、auth`18/0`、entry`40/0`、profile`66/0`、jade-user`112/0`、owner`40/0`、pages`201/0`，双PS`FAIL0/WARN2`，diff-check0；浏览器脚本以字节一致副本在X隔离目录复跑，`PASS_BROWSER_P`32/32，32张原图与A交付逐字节一致。`AE-A02-XR01`关闭为`CLOSED_LOCAL_SCOPE_DISCLOSED`：B02还原件`508480B/0c1174e9…`加完整diff可精确得到当前`510015B/ed33e0ce…`，fixture已纳入R1锁并披露；`AE-A02-XR02`关闭为`CLOSED_LOCAL_BROWSER_P`：登录三模式、注册三状态、安全日夜均已覆盖四宽。接收报告（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/report.md`）、acceptance（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/acceptance.json`）、作者证据核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/artifact-verification.json`）、浏览器核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/browser-verification.json`）、XR01核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/run-pages-verification.json`）、12命令测试（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/test-results.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/manifest.json`）。`AE-A02-IMPL-20261101`已`CLOSED_ACCEPTED`，等级`L_FRONTEND_MOCK_WITH_BROWSER_P`，`activeLocks=[]`、源码/测试写权关闭；首轮receipt/implementation、R1、X handoff/start/首轮review及A01/B01/B02证据冻结。`USER_PREVIEW_CONFIRMATION=PENDING_USER`；W/Android/iPhone/真实云/部署回读/独立C仍`NOT_RUN`。未部署、云调用/云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交；未启动B02、X01或其他下一包。下一步等待需求方明确授权，下方A02-R1记录为历史。

**2026-11-02 AE-A02首轮实现X复核为`REWORK_REQUIRED_SCOPE_AND_P_EVIDENCE`，未接收、未关锁，转入A02-R1。** 实施manifest`41/41`及集合摘要匹配；原27路径中22变化、5保持前像、3个planned-new已创建。X独立复跑registration`24/0`、security`14/0`、auth`18/0`、entry`40/0`、profile`66/0`、jade-user`112/0`、owner`40/0`、pages`201/0`，双PS均`FAIL0/WARN2`，diff-check0；38/38具名案仅L层PASS。两项P1阻断成立：`AE-A02-XR01`为`tools/local-test/run-pages.js`在A02锁期从B02接收后像`508480B/0c1174e9…`漂移至`510015B/ed33e0ce…`并新增A02 fixture，该路径不在首轮27路径且changed-files未声明，故“写集外0”不成立；`AE-A02-XR02`为首轮implementation根无PNG/JPG或浏览器日志，P为`NOT_RUN`，不能用L mock替代。复核报告（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/report.md`）、问题（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/findings.json`）、A02-R1令（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/A02-R1.md`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/test-results.json`）、范围（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/scope-r1.json`）、R1前像（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/r1-baseline.json`）。锁`AE-A02-IMPL-20261101`保持唯一`ACTIVE`并进入`A02-R1`：原27路径精确追加`tools/local-test/run-pages.js`，共28路径；12条必跑命令，新增`browser-evidence.cjs`；证据只写`A/A02/rework-r1/`。R1须完整披露run-pages前后像与必要性，产出320/375/390/430原图和日志，覆盖登录三模式、统一注册页及安全页日夜；产品文件只许修复R1浏览器证据明确暴露的问题。首轮A02 receipt/implementation、X handoff/start及A01/B02/B01证据冻结；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。W/Android/iPhone/真实云/部署回读/独立C均未授权或`NOT_RUN`；未部署、云调用/云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交。下一步由需求方转交独立A执行A02-R1，完成后交X停止；下方A02启动记录为历史。

**2026-11-01 A02首次只读回执通过，X签发本地前端实施锁`AE-A02-IMPL-20261101`。** A02 receipt manifest`28/28`、5主件及digest匹配；504源、A01/B02/B01九个冻结上游输入无漂移，原26候选`23`现存匹配/`3`未创建，38案全`NOT_RUN`。X独立复现基线：run-auth-pages`11/7`、r4-entry`39/1`、r4-profile`63/3`，全部归类旧identityResume夹具、intent reset或来源形状迁移；run-jade-user`112/0`、owner-binding`40/0`、run-pages`201/0`，双PS各`FAIL0/WARN2`、diff-check0。X复核与启动（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/start.md`）、范围裁定（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/scope-decisions.json`）、回执核验（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/receipt-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/baseline.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/manifest.json`）。写集26窄扩至27：仅追加`utils/cloud.js`以经统一cloud.send放行八个B02认证/本人安全动作，禁扩大任意业务action；其他新增0。锁`ACTIVE`且为唯一活动锁，`testWritesAuthorized=true`，38案、11命令，证据只写`A/A02/implementation/`；A02 receipt、X handoff、A01/B02/B01证据冻结。B02、云调用/云写、部署、真实短信/HMAC/条款、真实账号、预览、C和Git仍关闭。下一步由需求方转交独立A实施，完成后交X停止。

**2026-11-01 AE-A02 首次只读交接已备，等待独立A回执；实施锁未开。** B02已接收，A02依赖满足；X核对A01/B01/B02冻结证据，有效源`504`、摘要`f13341ed…`，A02候选`26`路径中`23`现存前像匹配、`3`拟新增不存在，38个AE-REG/AE-SEC/AE-UI案全`NOT_RUN`。交接令（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/start.md`）、X报告（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/report.md`）、输入核验（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/inputs-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/baseline.json`）、基线测试（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/baseline-tests.json`）、红项（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/known-baseline-red.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/manifest.json`）。基线：`run-auth-pages 11/7`、r4-entry `39/1`、r4-profile `63/3`；`run-jade-user 112/0`、owner-binding`40/0`、run-pages`201/0`，双PS均`EXIT0/FAIL0/WARN2`，diff-check0。当前`activeLocks=[]`，A02仅可写`output/account-entry-20261029/A/A02/receipt/`；A02实施、公共mock、后端、真实sender/HMAC配置、云调用/云写、部署、短信、真实账号、预览上传、独立C和Git均关闭。下一步由需求方转交独立A；交回X后停止。

**2026-11-01 B02-R1 X复核通过，本地后端B02接收并关锁。** `AE-B02-XR01`关闭为`CLOSED_LOCAL_TEST`；R1仅改`run-cases.js`/`run-features.js`，B-03/A-26/F-05/F-21原ID保留并迁移为旧入口`UPGRADE_REQUIRED`/零写。X独立复跑15条命令全部EXIT0：AE-REG`16/16`、AE-SEC`14/14`、run-auth`16/0`、run-pages`201/0`、run-cases`42/0`、run-features`25/0`，其余六套后端全绿，双PS均`EXIT0/FAIL0/WARN2`，legacy probe零写，diff-check0。首轮receipt`44/44`、implementation`36/36`及R1/handoff/start证据冻结；504源摘要`f13341ed…`无额外/内容漂移。接收报告（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/acceptance.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/test-results.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/manifest.json`）。`AE-B02-IMPL-20261101`已`CLOSED_ACCEPTED`，`activeLocks=[]`、源码/测试写权关闭；接收等级仅`L_BACKEND_MOCK_WITH_SELFCHECK`。A02、真实短信/HMAC/条款/云配置、云写、部署、真实账号、预览、独立C和Git均未授权；P/W/Android/iPhone/CLOUD/部署/C仍`NOT_RUN`。下一步等需求方明确授权；不得自动开A02。

**2026-11-01 B02首轮实现X复核为`REWORK_REQUIRED_SCOPE_ONLY`，未接收、未关锁，转入B02-R1。** 实现manifest`36/36`，22路径中18变化/4未变、锁外源码0，504有效源仅比开锁前497增加7授权新文件；X独立复跑AE-REG`16/16`、AE-SEC`14/14`、run-auth`16/0`、run-pages`201/0`、其余六套后端`12/0、74/0、9/0、22/0、17/0、25/0`，legacy probe `UPGRADE_REQUIRED`且全表0写，diff-check0。双PS仍`FAIL=2/WARN=2`，唯一失败为锁外旧断言：`run-cases B-03/A-26`、`run-features F-05/F-21`仍要求旧legacy建号/恢复。复核报告（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/report.md`）、问题（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/findings.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/test-results.json`）、B02-R1令（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/B02-R1.md`）、范围（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/scope-r1.json`）、R1前像（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/r1-baseline.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/manifest.json`）。锁`AE-B02-IMPL-20261101`保持`ACTIVE`并进入`B02-R1`，仅允许改`tools/local-test/run-cases.js`、`tools/local-test/run-features.js`，证据只写`B/B02/rework-r1/`；首轮22路径实施产物、B02 receipt、X handoff/start及A01/B01证据冻结。目标15条命令全绿、双PS`FAIL0/WARN2`、30 case与run-auth/run-pages/run-cases/run-features保持。A02、云调用/云写、部署、真实短信/HMAC/条款、真实账号、预览、C和Git仍关闭。下一步由需求方转交独立B执行R1，完成后交X停止。

**2026-11-01 B02首次只读回执通过，X签发本地后端实施锁`AE-B02-IMPL-20261101`。** B receipt manifest`44/44`、497源`PASS_B02_INPUTS`，原20候选`13`现存匹配/`7`未创建；X独立复现`run-auth PASS13/FAIL3`（SEC-05、AUTH-01、AUTH-03旧来源夹具）、其余六套后端`12/0、74/0、9/0、22/0、17/0、25/0`，`run-pages P-111`为日期型`1,000/1000`断言，双PS均`EXIT1/FAIL1/WARN2`，legacy probe确认`users=1/accounts=0`，diff-check0。X复核与启动（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/start.md`）、范围裁定（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/scope-decisions.json`）、回执核验（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/receipt-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/baseline.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/manifest.json`）。写集从20窄扩至22：仅追加`cloudfunctions/login/index.js`收口legacy `register..users/_openid`建号旁路，及`tools/local-test/run-pages.js`修P-111夹具；其他新增0。锁`ACTIVE`且为唯一活动锁，`testWritesAuthorized=true`，30个AE-REG/AE-SEC case、13条命令，证据只写`output/account-entry-20261029/B/B02/implementation/`；B02 receipt、X handoff、A01/B01证据冻结。A02、云调用/云写、部署、真实短信/HMAC/条款、真实账号、预览、C和Git仍关闭。下一步由需求方转交独立B实施，完成后交X停止。

**2026-10-31 AE-B02 首次只读交接已备，等待独立 B 回执；实施锁未开。** 六包顺序下一项为B02，依赖A01已接收。X核对A01/B01接收件及六个冻结manifest无漂移，有效源`497`、摘要`b87c2c75…`；B02候选`20`路径中`13`现存前像匹配、`7`拟新增不存在，30个AE-REG/AE-SEC案全`NOT_RUN`。交接令（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/start.md`）、X报告（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/report.md`）、输入核验（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/inputs-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/baseline.json`）、基线测试（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/baseline-tests.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/manifest.json`）。基线：`run-auth`保留`PASS13/FAIL3`（SEC-05、AUTH-01、AUTH-03旧fixture读取`contextToken/sessionToken`为undefined），其余六个后端runner `12/0、74/0、9/0、22/0、17/0、25/0`，双PS各`27/0、FAIL0/WARN2`，diff-check0；红项不修不遮盖，B须逐ID分类。当前`activeLocks=[]`，B02仅可写`output/account-entry-20261029/B/B02/receipt/`，B02/A02实施、公共mock、后端源码、真实sender/HMAC配置、云调用/云写、部署、短信、真实账号、预览上传、独立C和Git均关闭。下一步由需求方转交独立B；交回X后停止。

**2026-10-31 AE-A01-R1 X复核通过，本地前端A01接收并关锁。** A01-R1 manifest`26/26`及artifactSetDigest匹配；首轮receipt/implementation各`25/25`冻结未漂移，R1仅改`login-sheet.js`与`run-keyboard-pages.cjs`，其余10授权路径保持首轮X收口指纹，495保护源零漂移。X独立复跑identity`10/0`、keyboard`5/0`、既有`6/0、105/0、40/0、201/0`，双PS各`FAIL0/WARN2`、diff-check0；XR01错误事件形状被拒且正确事件`300→0`，XR02窗口恢复`300→0`并可再次开键盘，XR03切模式保持`280`、零高度后清零，blur不单独清零，监听生命周期通过。接收报告（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/acceptance.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/artifact-verification.json`）、键盘探针（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/keyboard-probes.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/manifest.json`）。`AE-A01-IMPL-20261030`已`CLOSED_ACCEPTED`，`activeLocks=[]`、源码/测试写权关闭；接收等级仅`L_FRONTEND_MOCK_WITH_PARTIAL_BROWSER`。A02/B02、后端、云调用/云写、部署、真实账号/短信、预览上传、独立C和Git提交仍未授权；AE-UI-04/05/08延期A02，W/Android/iPhone、真实云和部署仍`NOT_RUN`，键盘黑块根因`UNKNOWN`。下一步等待需求方明确授权，当前停止；下方A01首轮复核与R1令记录为历史。

**2026-10-30 AE-A01 首轮实现 X 复核为 `REWORK_REQUIRED`，未接收、未关锁。** 实施清单`25/25`及artifactSetDigest匹配，原12路径写集准确、10路径变化与声明一致，受保护495源逐字节/SHA零漂移；身份恢复`10/0`、既有`6/0、105/0、40/0、201/0`、双PS各`FAIL0/WARN2`、diff-check0均复现。但键盘`5/0`是假绿：runner发送`{height}`而产品读取`e.detail.height`；正确事件下，窗口恢复无零高度事件仍残留`keyboardHeight=300`，切模式且键盘仍开时延迟审计把`280`误清为`0`。复核报告（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/report.md`）、问题（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/findings.json`）、A01-R1令（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/A01-R1.md`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/artifact-verification.json`）、测试日志（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/test-results.json`）、键盘探针（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/keyboard-probes.json`）。`AE-A01-IMPL-20261030`保持活动并进入`A01-R1`，仅可改原12路径；首轮receipt与implementation冻结，R1证据只写`A/A01/rework-r1/`。A02/B02、后端、云调用/云写、部署、真实账号/短信、预览上传、Git提交和独立C均未授权；AE-UI-04/05/08继续延期A02，W/Android/iPhone、真实云及部署仍`NOT_RUN`，黑块真实根因`UNKNOWN`。下一步由需求方转交独立A执行R1，完成后交X停止。

**2026-10-30 A01首次回执通过，X签发本地实施锁`AE-A01-IMPL-20261030`。** A receipt五个主件及25/25 manifest、artifact digest均匹配，8条命令全部EXIT0；九原候选前像未变，B01三份接收件`10/10、27/27、28/28`和495源摘要保持。18个AE案仍`NOT_RUN`。X裁定`identityResume`为严格成功字段，缺失统一`CONTRACT_MISSING`；不放宽运行时兼容，只追加三个旧runner夹具迁移路径（run-pages、run-owner-binding、run-r3-clock-pages），`run-r4-entry-pages`留A02；intent仅允许非秘密accountId/目标/前身份/原grantId/阶段/时间。复核及实施令（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/start.md`）、裁定（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/scope-decisions.json`）、receipt核验（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/receipt-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/baseline.json`）。当前只开放A01本地前端与定向测试12路径，证据写`A/A01/implementation/`；首轮receipt及B01证据冻结。A02/B02、后端、云调用/云写、部署、真实账号/短信、预览上传、Git提交和独审均未授权。AE-UI-04/05/08仅延期A02，不得算PASS；W/Android/iPhone黑块仍NOT_RUN，真实根因UNKNOWN。下一步由需求方转交独立A实施，完成后交X停止。

**2026-10-30 A01 首次只读交接已备，等待独立 A 回执；产品/测试写锁仍关闭。** B01接收件保持`receipt10/10、implementation27/27、R1 rework28/28`；A01生效源码集495条，相对X00仅含已接收B01三路径更新。A01候选为7现存+2待建，七个现存均匹配X00前像，两个新runner不存在。已有回归基线：r3-entry 6/0、r3-clock 105/0、owner-binding 40/0、run-pages 201/0，双PS各EXIT0/FAIL0/WARN2，diff-check0。交接令（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/start.md`）、前像（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/baseline.json`）、输入核验（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/inputs-verification.json`）、基线测试（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/baseline-tests.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/report.md`）。A01只可写`A/A01/receipt/`；activeLocks=[]、源码/测试写权关闭，A02/B02、云调用/云写、部署、真实账号/短信、预览上传、Git提交和独审均未授权。18案全部产品层NOT_RUN；下一步由需求方转交A01只读任务，回执后X再判是否开实施锁。下方B01接收及返修记录为历史。

**2026-10-30 AE-B01-R1 X复核通过，本地后端 B01已接收并关锁。** 三份manifest `receipt10/10、首轮implementation27/27、R1 rework28/28`匹配；R1仅改 `device-grant.js`与定向runner，生命周期runner未再改，`index.js/onboarding.js`保持原SHA。X独立复跑定向10/0（AE-ID-07共19子探针）、生命周期17/0、context-refresh25/0、R4 onboarding9/0，双PS各EXIT0/FAIL0/WARN2，diff-check0；R4/legacy错来源资格歧义均 `UNAUTHORIZED`零写，revoked/deleted/missing老板资格均 `DEVICE_GRANT_REVOKED`零写，从未取得资格仍走 `activateOwner`。接收报告（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/acceptance.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/artifact-verification.json`）、探针（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/probe-results.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/manifest.json`）。`AE-B01-IMPL-20261030`已关闭，activeLocks=[]、源码/测试写权关闭；接收等级仅 `L_BACKEND_MOCK`，AE-ID-04/05客户端部分留给A01。A01/B02未开锁，P/W、Android/iPhone、真实云、部署、短信、预览上传、Git提交和独立C均NOT_RUN；真实云根因UNKNOWN。下一步等需求方明确授权A01，当前停止。下方R1返修记录为历史。

**2026-10-30 AE-B01 首轮实现 X 复核为 `REWORK_REQUIRED`，未接收、未关锁。** 实施清单27/27、首次回执10/10、四主件和允许写集均匹配；X独立复跑定向10/0、生命周期17/0、context-refresh25/0、R4 onboarding9/0，双PS各EXIT0/FAIL0/WARN2，diff-check EXIT0。但两项 AE-ID-07 阻断成立：错误来源遇资格歧义返回 `CONTEXT_SCOPE_MISSING` 而非 `UNAUTHORIZED`；真实老板 entitlement 撤销后仍返回code0/`synchronized`并写 accounts/sessions/grant。复核报告（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/report.md`）、问题（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/findings.json`）、探针（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/probe-results.json`）、R1返修令（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/B01-R1.md`）。`AE-B01-IMPL-20261030`保持活动，仅在原三路径内返修，首轮receipt/implementation冻结；A01/B02、云调用/云写、部署、真实账号/短信、预览上传、Git提交和独审均未授权。R1交回X前不把10/10或selfcheck绿当作B01通过；下方启动记录为历史。

**2026-10-30 AE-B01 首次回执核对通过，X 已登记本地实施启动，未代 B 写入。** `AE-B01-IMPL-20261030` 是唯一活动锁；B01 四份主回执及清单 10/10 字节/SHA、七份日志授权链和时序均通过，`index.js`/`onboarding.js`保持排除，准确写集仅为 `device-grant.js`、拟新增 `run-identity-backend.cjs` 及必要时 `run-account-lifecycle.js`。启动记录（本地未公开证据：`output/account-entry-20261029/X/B01-start-20261030/report.md`）、实施令（本地未公开证据：`output/account-entry-20261029/X/B01-start-20261030/start.md`）、核对结果（本地未公开证据：`output/account-entry-20261029/X/B01-start-20261030/receipt-verification.json`）、前像（本地未公开证据：`output/account-entry-20261029/X/B01-start-20261030/baseline.json`）。当前三目标前像匹配，新 runner 与 B 实施目录均不存在；AE-ID-01—10 全部 `NOT_RUN`，真实云根因 `UNKNOWN`。A01/B02、云调用/云写、部署、预览上传、真实短信/账号变更、Git 提交和独审均未授权；C 保持停止/未接收。下一步仅由独立 B 按实施令开工，完成交 X 后停止。下方“B01 首次只读核对/锁为空”为历史状态。

**2026-10-29 AE-X00 计划与交接已落盘，下一步 B01 首次只读核对。** 用户确认用户名密码普通注册、三方式新用户统一必填资料与密码、记住服务端最后身份、修键盘黑块及账号安全改密换绑。已建立[六包计划](../tasks/account-entry-20261029/README.md)、[冻结契约](../tasks/account-entry-20261029/api-contracts.md)、[A/B启动提示词](../tasks/account-entry-20261029/start-prompts.md)；51条候选产品/测试路径、54案均尚未实施/执行。156上游源及494源保护基线已核；X00报告及检查（本地未公开证据：`output/account-entry-20261029/X/X00/report.md`）记录实际结果。当前源码/测试锁为空，仅B01本人receipt写权，A01及后续等上游接收；X不代A/B、不派发。000/第三号不重置，新能源仅后续需求；真实短信sender未实现、正式条款/云配置待核，不能靠重部署宣称可用。C保持停止/未接收，本轮无独审、云写、部署、预览上传或Git提交。此前本地修复与旧预览保留，当前手机反馈未关闭。

**2026-10-29 老板绑定修复版新预览码已生成。** 用户请求“预览码”；官方CLI上传预览成功，包1074361B，原二维码（本地未公开证据：`output/audit-fix-20261025/X/preview-owner-binding-20261029/preview.jpg`）、报告（本地未公开证据：`output/audit-fix-20261025/X/preview-owner-binding-20261029/report.md`）。246前端/156联合候选无漂移。本轮无云函数部署/账号写入/正式发布/Git；手机扫码与老板分流/资料修改待用户验证，C审仍停止。

**2026-10-29 老板误入绑定页本地修复完成。** X按用户授权直接实施，产品仅绑定页JS/WXML；专项40/0、七套483/0、三负例拒绝、双PS各EXIT0/FAIL0/WARN2。原416源仅3项指定变化，其余413项匹配，新增专项1件；报告（本地未公开证据：`output/audit-fix-20261025/X/owner-binding-20261029/report.md`）、156路径候选（本地未公开证据：`output/audit-fix-20261025/X/owner-binding-20261029/candidate.json`）。本包锁关闭，activeLocks=[]。云函数未改，未部署/生成新预览/重置账号/补资料/Git；000与第三号保留，新能源仅后续重置需求。实际云根因仍UNKNOWN，微信/真机/真实云NOT_RUN，C审保持停止；下一步新预览真机验证，下方开锁文字仅历史。

**2026-10-29 用户授权X直接实施老板误入绑定页本地修复。** 锁AF-X-OWNER-BINDING-20261029，产品仅绑定页JS/WXML及新增专项测试；执行令（本地未公开证据：`output/audit-fix-20261025/X/owner-binding-20261029/start.md`）。读取服务端身份/资料再分流，正常自动进入保留。000及第三号不重置，新能源仅保留后续重置需求；无云写、部署、上传、Git或C审查授权。

**2026-10-29 已获用户“是”明确上传授权，当前前端微信预览码生成成功。** 官方CLI EXIT0、√ preview；包1067472B，原二维码（本地未公开证据：`output/audit-fix-20261025/X/preview-20261029/preview.jpg`）（47135B）、记录（本地未公开证据：`output/audit-fix-20261025/X/preview-20261029/authorized-report.md`）。246前端文件/155候选无漂移。仅生成预览，未实际扫码/真机验收、未发布正式版，C审仍停止；下方等待授权为历史。

**2026-10-29 预览码已准备，等待源码上传的明确授权。** 自动审批首次超时、重试后明确拒绝，要求用户明确允许“将当前小程序源码上传至微信预览服务，仅生成预览码，不发布正式版”。246前端文件/155候选无漂移，尚未上传或生成二维码。记录（本地未公开证据：`output/audit-fix-20261025/X/preview-20261029/report.md`）。此前双云函数部署事实保持；C审仍停止。

**2026-10-29 用户授权的双云函数部署已完成。** authAccount/userList官方CLI均success=true；备份后部署再回下载，21/21源码/依赖声明字节与SHA一致，当前155路径候选无漂移。报告（本地未公开证据：`output/audit-fix-20261025/X/deploy-20261029/report.md`）、回读比对（本地未公开证据：`output/audit-fix-20261025/X/deploy-20261029/comparison.json`）。云端npm安装各更新3个传递依赖，完整前后包/依赖哈希已存；直接依赖版本不变。本次部署授权收工关闭，activeDeployments=[]。C01仍停止/未接收；真实业务/设备/短信/运行配置未验，前端未上传、未正式发布、未提交Git。

**2026-10-29 用户明确授权部署，X开始authAccount/userList双云函数备份、部署与回读。** 目标沿用当前AppID/环境；准确包21文件冻结于执行令（本地未公开证据：`output/audit-fix-20261025/X/deploy-20261029/start.md`）。源码/测试写权关闭，不恢复C审，不含业务写、短信或小程序上传/正式发布。

**2026-10-29 X02-R1三测试路径已修复并本地收工。** 五旧红项消除，原56ID全保留；九套416/0、17负例拒绝、背景P16/0、双PS各EXIT0/FAIL0/WARN2。只改三测试，455保护文件/152上游/X02历史证据无漂移。报告（本地未公开证据：`output/audit-fix-20261025/X/X02-r1/report.md`）、结果（本地未公开证据：`output/audit-fix-20261025/X/X02-r1/test-results.json`）。锁AF-X02-R1-TESTS-20261029关闭，activeLocks=[]，测试/产品写权关闭。51套台账1560/0为本轮7套+旧44套引用，不是新全跑；C01仍用户停止/未接收，真实层及资源边界保持。未恢复C、部署、Git或自动开下一包。

**2026-10-29 用户“走”授权X直接处理X02三测试路径五红项。** 仅run-account-management-pages.js、run-auth-pages.js、run-foundation.js；原26/18/12用例保留，不改产品/公共mock。锁AF-X02-R1-TESTS-20261029；证据X/X02-r1。C01仍停止，不恢复独审；测试迁移自测不称独审。

**2026-10-29 X02本地回归已执行完：51原套件48通过、3套5失败；三参数38/0，七新增52/0；双PS各EXIT0/FAIL0/WARN2。** 报告（本地未公开证据：`output/audit-fix-20261025/X/X02/report.md`）、结果（本地未公开证据：`output/audit-fix-20261025/X/X02/test-results.json`）、下一包定向处理清单（本地未公开证据：`output/audit-fix-20261025/X/X02/next-fix-brief.md`）。红项在account-management-pages、auth-pages、foundation三测试路径，未改源码或测试。A02 12/0及A03 6/0/四宽P本轮通过，旧环境日志保留。152源/458保护文件无漂移；C01保持停止且未接收，不再补审，真实层/资源/P1/VIS-11等开放。X02本地执行结束，最终放行未通过；未部署、提交或自动开修复包。

**2026-10-29 用户要求下一包，X02本地回归与交接开始。** 按X02执行令（本地未公开证据：`output/audit-fix-20261025/X/X02/start.md`）执行51原runner、3参数场景、7新增命令、双PS；只写X/X02证据与治理。C01保持已停止/未接收，不再补审；本地结果不替代独审、设备或发布。无源码/测试写权及真实操作授权。

**2026-10-29 需求方要求“别审了”：C01审查及补审已停止，当前审查授权已撤销。** activeReviews=[]、currentReviewOrder=null；原任务书与证据仅留历史，不再执行补审。未将停止记为审查通过，X02不启动。已有源码和产出保留，未运行新审查/测试、未自动发消息。

**2026-10-29 C01正式独审首交未接收，签定向补审R1。** X复核（本地未公开证据：`output/audit-fix-20261025/X/C01-review-receive-20261029/report.md`）、直接交C补审令（本地未公开证据：`output/audit-fix-20261025/X/C01-review-receive-20261029/review-r1-order.md`）、问题定位（本地未公开证据：`output/audit-fix-20261025/X/C01-review-receive-20261029/findings.json`）。66清单证据/67实际文件、152源、9518旧保护记录及23任务匹配；原12条成功回归可复用，A02/A03 EPERM保留环境BLOCKED。七探针只做文本检查，50步授权链未落作者记录/实施令，41问题无当前证据定位，逐ID映射及负例未完成，因此不接收CONDITIONAL，不进X02。沿用AF-C01-CORE-REVIEW-20261028，新修订R1只写C/C01/review-r1；原review/三轮receipt冻结，activeLocks=[]，产品/测试源码写权关闭。C可直接补实测，无需再交开工回执；未自动派发、部署、Git或真实操作。

**2026-10-28 C01正式本地独审令已签，待需求方转交C。** 审查令（本地未公开证据：`output/audit-fix-20261025/X/C01-start-20261028/start.md`）、X核对（本地未公开证据：`output/audit-fix-20261025/X/C01-start-20261028/report.md`）、准确输入（本地未公开证据：`output/audit-fix-20261025/X/C01-start-20261028/evidence-inputs.json`）、命令边界（本地未公开证据：`output/audit-fix-20261025/X/C01-start-20261028/approved-commands.json`）。R2的14证据/152源/43记录匹配，但DOC内容未全部通过：授权引错X治理清单、逐问题证据不全及旧结论误用，转为正式审查S0/S1必核项，不再追加文书回执。审查登记AF-C01-CORE-REVIEW-20261028，仅C/review证据、隔离L及重定位A03本地P；activeLocks=[]，产品/测试源码锁仍关闭。7独立探针与13直接+1重定位命令，禁止A03直跑覆盖旧证据。四正式用例当前NOT_RUN；真实层/资源/F01/P02等保留，无自动派发/部署/Git。

**2026-10-28 C01回执R1部分通过，剩余三项转R2补正。** 13证据/152源/原receipt/23任务/9441保护项匹配；43/36计数与补采日志已通过。授权链仍把汇总载体混同修改授权且43历史字节空；41问题无逐层实测状态；方案仍含tools/local-test/...且探针指向冻结目录。X报告（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-r1-20261028/report.md`）、交C补正R2（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-r1-20261028/receipt-r2-order.md`）。只写receipt-r2，已通过项不重复补；无正式审查令，activeLocks=[]，四C01正式用例仍NOT_RUN。原5项范围裁定保留，无自动派发/部署/Git。

**2026-10-28 C01首次回执已复核，退回只读补正R1，暂不签正式审查令。** 11证据/152源/24依赖/23任务/9410原保护记录匹配；X只读新跑EXIT0、9603记录。但C共享覆盖填0（实际43历史记录/36路径）、41问题证据仍占位、分页20与真实limit50及未知写重试语义不准，原stderr/exit未齐。X报告（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/report.md`）、交C补正令（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/receipt-r1-order.md`）、五项裁定（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/scope-decisions.md`）。C只写receipt-r1，原receipt冻结；四正式用例仍NOT_RUN，activeLocks=[]，产品/测试写权关闭。F01/P02、资源分支与真实缺证保留，未自动派发/独审/部署/提交。

**2026-10-28 C01核心候选首次只读交接已备，待需求方转交独立C。** 8包接收件、152有效源、前次X65证据、23任务指纹及保护表核验一致。交C任务书（本地未公开证据：`output/audit-fix-20261025/X/C01-handoff-20261028/C01-handoff.md`）、基线（本地未公开证据：`output/audit-fix-20261025/X/C01-handoff-20261028/baseline.json`）、8包索引（本地未公开证据：`output/audit-fix-20261025/X/C01-handoff-20261028/dependency-index.json`）、只读核验器（本地未公开证据：`output/audit-fix-20261025/X/C01-handoff-20261028/verify-handoff.cjs`）。C本轮仅写C/C01/receipt，先核完整性、共享路径授权链、36+5问题及F01/P02边界并交正式审查方案；4个AF-C01用例仍NOT_RUN，回执后X再签正式审查令。activeLocks=[]，产品/测试写权关闭；短信暂缓、正式政策未齐的能力分支不算核心PASS。未自动发送、独审、部署或提交。

**2026-10-28 AF-B03已由X本地接收，AF-B03-LOCAL-20261027关闭。** 原28/0、补充31/0、观察器15/0；相关7/0、12/0、74/0，4组内存破坏对照均拒绝，清理7项通过，双PS各EXIT0/FAIL0/WARN2。76证据、152联合源、151上游与9265范围外保护项核对一致。接收报告（本地未公开证据：`output/audit-fix-20261025/X/B03-receive-20261027/report.md`）、冻结候选（本地未公开证据：`output/audit-fix-20261025/X/B03-receive-20261027/candidate.json`）、开放边界（本地未公开证据：`output/audit-fix-20261025/X/B03-receive-20261027/open-boundaries.json`）。activeLocks=[]，产品/测试写权关闭；核心8包本地候选齐备，C01未启动。F01旧来源、A07/P02及P/W/D/CLOUD/C保持开放；旧误覆盖事故与红日志保留。未自动派发、提交或部署。下方开锁/待实施文字仅为历史。

**2026-10-27 AF-B03首次回执已核，单测试路径实施令已签。** 61证据、151上游、10只读输入、23任务、9185保护项核验通过；B误覆盖的4份历史证据已由X确认恢复原字节/SHA，事故保留。原runner27/1、内存夹具28/0；来源诊断70/0分55拒绝+15其他，正式观察器须补齐add/链式写盲区。实施令（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/start.md`）、范围/事故裁定（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/scope-decisions.md`）、X报告（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/report.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/baseline.json`）。锁`AF-B03-LOCAL-20261027`仅run-owner-sync.js；原28保留，补充31项独立统计。AF-B03三验收仍NOT_RUN，旧来源边界F01交C01；生产/公共mock/旧证据冻结，未自动派发/部署/Git。下方只读交接状态为历史。

**2026-10-27 下一步AF-B03首次只读核对材料已备，未开写锁。** B01依赖及A07的151有效源、前次X65证据与23任务指纹匹配；X当前未改owner-sync实跑27/1/28、EXIT1，仍为真实auth模块用例读取identities前失败。交B只读任务（本地未公开证据：`output/audit-fix-20261025/X/B03-handoff-20261027/B03-handoff.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/B03-handoff-20261027/baseline.json`）、原日志结果（本地未公开证据：`output/audit-fix-20261025/X/B03-handoff-20261027/baseline-run.json`）。唯一拟议后续测试路径run-owner-sync.js；B本轮仅写B/B03/receipt，需区分来源缺失与配置不匹配的实际入口并交最小夹具方案。回执后X再签实施令，activeLocks=[]，源码/测试写权关闭；AF-B03三验收仍NOT_RUN。A07/P02及外部缺证保持，未自动派发、未启动C01。

**2026-10-27 AF-A07及P01修复已由X本地接收，`AF-A07-LOCAL-20261027`关闭。** 单文件只加五个辅助名称，61新证据、151联合候选、150冻结源、39首次回执、222首次实施证据、前次X119证据、9056保护记录及23任务指纹核验通过。X实际原141例全过、八套464/0、五缺名负例拒绝、双PS各EXIT0/FAIL0/WARN2、diff-check通过。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/report.md`）、冻结候选（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/candidate.json`）、开放边界（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/open-boundaries.json`）。activeLocks=[]，产品/测试写权关闭；P02真实其他路径可达性保持OPEN，P/W/D/CLOUD/C与部署/Git未验。B03尚未接收，C01未开始；本轮不自动开下包或派发。下方返修开锁记录仅留历史。

**2026-10-27 AF-A07三测试候选已复验，JU-61转单文件产品返修，未最终接收或关锁。** X核报告8738B/SHA及222证据、150联合源、147冻结上游、39回执、8667保护记录与23任务无意外漂移；原141例140/1、八套463/1，唯一JU-61，双PS各EXIT0/FAIL0/WARN2，29破坏负例拒绝。继续锁`AF-A07-LOCAL-20261027`，活动写集仅`pages/account/onboarding/onboarding.wxml`五个aria-label，原150源（含三runner）冻结，新联合候选151条。修复令（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/A07-P01-R1.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/rework-baseline.json`）、X报告（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/report.md`）。当前产品未修，覆层112/0不替代真实111/1。P02仅具名返回再认证L路径通过，真实其他路径可达性仍OPEN；W/P/D/CLOUD/C均未验。A交回后X再判接收，无自动派发/部署/Git；下方三测试活动写权已由本令替换。

**2026-10-27 AF-A07首次回执已接收，三条测试路径本地令已签。** X核7320B报告及SHA、39证据、42输入、152候选核对、23任务、147上游、8630保护记录零漂移；原runner新跑jade-user100/12、settings0/1+11未执行、note16/1，settings诊断6/6仅定位。锁`AF-A07-LOCAL-20261027`仅run-jade-user、run-settings-pages、run-customer-note-pages；实施令（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/start.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/baseline.json`）、范围裁定（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/scope-decisions.md`）、复核报告（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/report.md`）。JU-61五控件显式名称缺口保留，JU-52活页切号模块现象须核真实生命周期，不许改弱断言或越权修产品。可完成测试迁移后带具名FAIL交X分流，最终FAIL0未豁免；3条AF用例仍NOT_RUN。无产品/公共harness/云/部署/设备/Git/C权，未自动派发；下方A07仅只读为历史。

**2026-10-27 AF-A05已由X本地接收，`AF-A05-LOCAL-20261027`关闭。** 七路径/170证据/147联合源、140冻结上游、20回执及2459保护记录无意外漂移。X定向4/0，七套264/1（仅既有VIS-01），前像note同16/1；内存单哈希诊断17/0不替代仓库红项。32场景P/16日夜对照、两个反例、双PS各EXIT0/FAIL0/WARN2、diff-check通过。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/report.md`）、冻结候选（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/candidate.json`）、VIS-01裁定（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/legacy-failure-decision.json`）。activeLocks=[]；A07仅备首次只读交接（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/A07-handoff.md`），原两测试写集不自动扩大。W/D、真实云/容量、部署/上传/短信/Git及独立C仍NOT_RUN；未自动派发。下方A05开工记录保留历史。

**2026-10-27 AF-A05首次回执已接收，7路径本地实施令已签。** X核report10444B、manifest7221B/20项及SHA，6现存+1待建、5依赖候选/146有效上游、A04 127源/6共享前像、22输入/23任务文件、2439保护项全部匹配。I01发送端互斥；I02按实际INVALID/STALE；I03重建当前范围后重新确认；I04未知写且快照失效保留待核对，禁止换key/快照重发。锁`AF-A05-LOCAL-20261027`仅两页六文件及新run-a05；A可直接本地实施，4产品caseId仍NOT_RUN。实施令（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/baseline.json`）、四项裁定（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/protocol-decisions.md`）、核验报告（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/report.md`）。后端/公共工具/旧runner、真实云/部署/上传/短信/设备/Git/C均不授权，不自动派发或进入后包；下方A05仅只读交接为历史。

**2026-10-27 AF-A04-R1已由X本地接收，`AF-A04-LOCAL-20261026`关闭。** 336项R1证据/127联合候选匹配，125冻结候选、485首次证据、21条receipt指纹及118份前次X证据零漂移；1761条非目标保护全部匹配。X重放七套301/0、双PS均EXIT0/FAIL0/WARN2，两个负例拒绝；56组按下态P、16组禁用对照、8组客户统计补测通过，新建账本夜间按下7.99:1。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/report.md`）、127路径候选（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/candidate.json`）、有效任务清单（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/task-manifest-effective.json`）。当前activeLocks=[]；A05仅备首次只读交接（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/A05-handoff.md`），未开锁、未派发。W/D、云、部署、上传、短信、Git及独立C仍NOT_RUN；下方首交FAIL与返修令保留历史。

**2026-10-26 AF-A04首交未接收，已签两文件A04-R1返修。** X实核127候选/485证据/1122保护项及23任务文件，意外漂移0；七套301/0、双PS各EXIT0/FAIL0/WARN2。但浏览器P实证夜间“新建账本”按下时文字/背景同为#102A20；前像/当前×日夜×三类控件12场景中当前两类FAIL。仅A可改styles/jade.wxss与run-a04.js，原其余125条冻结，锁ACTIVE_LOCAL_REWORK。图表裁定2路由3画面；客户统计夹具customers应为customer，X校正8组通过，A在R1新证据补齐。复核报告（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/report.md`）、A04-R1令（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/A04-R1.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/rework-baseline.json`）、图表裁定（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/chart-scope-decision.md`）。W/D、云、部署、独立C及Git仍NOT_RUN，A05不开、不自动派发；下方127路径实施令为历史。

**2026-10-26 AF-A04本地127路径实施令已签。** X核回执7153B/SHA、19证据/19输入、4上游候选文件、52有效上游源、20条A03联合候选及13共享前像全部匹配，1122保护项漂移0。127目标=125现存+2待建，42路线/12组件盘点成立；六条产品caseId仍NOT_RUN。锁`AF-A04-LOCAL-20261026`仅主题/显示源码及新runner，A可直接实施本地L/P；实施令（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/baseline.json`）、核验（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/receipt-verification.json`）。系统状态栏/原生触摸等W/D仍缺证；不授权A05、云/部署/上传/短信/设备/Git/C，不自动派发。下方A04未开锁记录为签令前历史。

**2026-10-26 AF-A03-R1已由X本地接收，`AF-A03-LOCAL-20261026`关闭。** R1仅两条断言迁移；作者4364B报告/SHA、40证据、原19候选/37首次证据/2回执、65份前次X证据均匹配，787保护项只有1条授权测试变化、意外漂移0。X新跑R3 6/0、A02 12/0，两种真实runner反例均拒绝，diff-check EXIT0；作者双PS各EXIT0/FAIL0/WARN2原日志已核。前次X五套310/0及P引用未重计。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/report.md`）、20路径候选（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/candidate.json`）、有效任务清单（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/task-manifest-effective.json`）。当前activeLocks=[]；A04仅备首次核对转交（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/A04-handoff.md`），未签实施令、未派发。A03-01至05 W/D及06 P/W/D、真实云/部署/上传/短信/Git及独立C继续NOT_RUN。下方R1返修条为历史。

**2026-10-26 AF-A03首交复核：暂不关锁，签单文件A03-R1。** 5主件/37证据、19候选及952保护项实核，越界漂移0；X五套310/0、双PS各EXIT0/FAIL0/WARN2、四宽P补测通过。但追加R3 5/1、A02 11/1：旧测试要求被V07替换的“登录凭证手机号”，另有indexOf=-1顺序假通过。内存迁移诊断6/0不替代仓库修复。仅A可改run-r3-entry-pages.js的两条文案/存在顺序断言，原19路径只读、首次证据保留；锁ACTIVE_LOCAL_REWORK，A04/A05不开。复核报告（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-20261026/report.md`）、A03-R1令（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-20261026/A03-R1.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-20261026/rework-baseline.json`）。A03-01至05 W/D、06 P/W/D、真实云/部署/上传/短信/Git及独立C均NOT_RUN。

**2026-10-26 AF-A03本地19路径实施令已签。** X实核A回执2文件、A02-R1依赖25/25、A03候选18现存+1待建及四个共享WXML当前冻结SHA；按V01–V07/V10/V11只开19条前端WXML/WXSS、coupon派生JS和新run-a03。P须用本机Chrome做320/375/390/430布局探针；W/D无连接保持NOT_RUN。A可直接实施，证据写A/A03/implementation；不授权A04/A05、部署、真实云/上传/短信/设备/Git/C。实施令（本地未公开证据：`output/audit-fix-20261025/X/A03-start-20261026/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A03-start-20261026/baseline.json`）。

**2026-10-26 AF-A03首次只读回执已核对。** report5750B/`f7ea0404…9f5ab`、candidate-snapshot4230B/`420742cc…58d8`均匹配；19路径快照与当前工作区一致，`run-a03.js`不存在，activeLocks曾为空，产品源码零改动。6条caseId全部NOT_RUN，P/W/D缺口分层保留；本实施令只解除A03本地实现，其他写权不继承。

**2026-10-26 AF-A02本地修复已由X接收，`AF-A02-LOCAL-20261026`关闭。** A02-R1只改2条A路径，累计23改动仍在25白名单；首交其余21条after SHA全部未变，receipt漂移0，950保护集合意外漂移0。X独立重放七套共`363/0`，双PS各EXIT0/FAIL0/WARN2；P-145新序列与有效码`ABC123→DEF456`探针均通过。12条目标L层PASS；AF-A02-07/11的W/D、真实云/部署/上传/短信/设备/Git及独立C仍NOT_RUN。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/candidate.json`）、有效任务清单（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/task-manifest-effective.json`）。当前activeLocks=[]，A停止；A03仅备转交材料（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/A03-handoff.md`），未开锁。

**2026-10-26 AF-A02首交候选未接收，已签`A02-R1`定向返修。** X实核31证据/23真实改动/950保护前像，六套专项162/0、双PS各FAIL0/WARN2均复现；但`AF-A02-08`仍有阻断项：本地已知有效码刷新直接`image(oldCode)`、不先读权威`status`，实际页面反例在服务端换码后仍请求旧码。按新契约裁定P-145仅迁移动作序列并保留语义，X已完成迁移及预期红`P-145 FAIL / Pages 200/1`；A02-R1（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/A02-R1.md`）、复核（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/test-results.json`）、P-145迁移（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/p145-migration.json`）。锁保持ACTIVE_LOCAL_REWORK，仅返修A02的agent-code JS与run-a02；A02-07/11 W/D仍NOT_RUN，locks不关闭、A03/A05不开。

**2026-10-26 AF-A02本地25路径实施令已签。** X实核首次回执5主件/12证据/17输入、A02 23现存+2待建、A01 11+B01 3共14/14冻结上游、12条NOT_RUN及23任务文件；当前产品源码零改动。按C02/C05/C06/C07只开25条前端源码/配置/新runner路径，锁`AF-A02-LOCAL-20261026`；直接实施令（本地未公开证据：`output/audit-fix-20261025/X/A02-start-20261026/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A02-start-20261026/baseline.json`）。A可直接实施，证据写A/A02/implementation，原receipt保持；不授权A03/A05、部署、真实云/上传/短信、设备、Git或C。A02-07/11实施后L/W/D必须分层，缺连接时W/D保持NOT_RUN。

**2026-10-26 AF-A02首次只读回执已核对，实施令已签。** `node output/audit-fix-20261025/X/A02-start-20261026/verify-receipt.cjs`核2个待建runner不存在、23现有目标未改、A01共享record两文件仍在冻结SHA；12条产品用例全部NOT_RUN。A停止状态由本实施令解除为本包本地编码/测试，其他写权仍关闭；下方A01接收条及A02转交材料为历史。

**2026-10-26 AF-A01本地实现已由X接收，`AF-A01-LOCAL-20261026`关闭。** X实核作者28证据/11源码测试/3 B01上游/9347保护前像，`changed-files`与前像同序；X独立重放定向11/0、customer-note 17/0、customers 14/0、Pages 201/0，共243/0，双PowerShell各EXIT0/FAIL0/WARN2，保护区意外漂移及源码新增均为0。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/candidate.json`）、有效任务清单（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/task-manifest-effective.json`）。AF-A01-01至10的L层通过；AF-A01-11仅L层通过，W/D仍NOT_RUN；真实云/B01部署、短信、Git提交及独立C均未执行。当前activeLocks=[]，A停止；A02只备转交材料（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/A02-handoff.md`），未开锁、未派发。

**2026-10-26 AF-A01首次回执已接收，11路径本地实施令已签。** X核17产物/17输入/11前像/3上游源/9347保护文件/23有效任务全部匹配，回执8761B。仅A开放10个页面JS/WXML和新run-a01.js，锁AF-A01-LOCAL-20261026；直接实施令（本地未公开证据：`output/audit-fix-20261025/X/A01-start-20261026/start.md`）、准确前像及B01依赖（本地未公开证据：`output/audit-fix-20261025/X/A01-start-20261026/baseline.json`）。A直接实施，不重复复述；证据写A/A01/implementation，原receipt保留。B01三路径冻结，其他包未开；F04原生缺证分层NOT_RUN不阻塞本地项，无云/部署/短信/提交授权。

- [x] **AF-A01首次核对**：已接收并签当前实施令。
- [x] **AF-A01本地实施及交回**：11路径已由X接收冻结；10条L及AF-A01-11的L层通过，W/D、云/B01部署与独立C仍按层保留。
- [x] **AF-A02本地实施及交回**：A02-R1已接收冻结；12条L与七套363/0通过，07/11 W/D及其他真实层按缺证保留。
- [x] **AF-A03本地实施及交回**：A03-R1已接收；20路径冻结，旧文案与顺序假通过已修复，写锁关闭。L/P按表通过，W/D/云/C缺口保留。
- [x] **AF-A04首次只读核对**：回执已由X核验，127路径准确实施令已签。
- [x] **AF-A04本地实施及交回**：A04-R1由X本地接收，127路径联合候选冻结，夜间按下态与客户夹具补证通过，写锁关闭；W/D、云、独立C仍未验。
- [x] **AF-A05首次只读核对**：20项回执、7路径、5候选/146有效上游及2439保护项已由X核验，四处协议边界裁定完成。
- [x] **AF-A05本地实施及交回**：X接收七路径并关闭本地锁，147联合源冻结；4 L/32 P通过。未知写失效保留待核对；W/D/真实云/C未验，七套仍264/1。
- [x] **AF-VIS01-BASELINE回归迁移**：A07第三测试路径已迁移，X本次复跑note17/0；13px/500/纯文字/朗读/主题与五页无重复品牌语义及上阶段五类破坏证据保留。A07现已本地接收，原生/设备/独立C仍未验。
- [x] **AF-A07首次只读核对**：39证据/42输入/152候选/147上游/8630保护项由X核验零漂移；当前三套原结果100/12、0/1+11未执行、16/1已复现。
- [x] **AF-A07三路径测试迁移及交回**：上阶段222证据、122未迁移回调及29负例保留；P01修复后X本次原141例141/0、八套464/0、双PS0/2。三runner及新增WXML的151联合候选本地接收冻结，AF-A07-LOCAL-20261027已关闭；真实环境和独立C不计通过。
- [x] **AF-A07-P01 / JU-61产品辅助名称缺口**：WXML五个指定aria-label已真实实施，后像3051B/744f365b…匹配令；X实际jade-user112/0、五缺名负例拒绝、移除属性逐字节还原前像。L缺口关闭；微信原生编译/读屏及双平台D仍NOT_RUN。
- [ ] **AF-A07-P02 / JU-52生命周期边界**：A07本地锁已关闭，此项保持OPEN。onBack→reLaunch卸载旧页后再认证的具名L路径PASS；直接API切号保留活页旧表单诊断继续保留。X后续协调C及获授权真实路径核验，确认深链/跨窗口等可达性后另签必要修复；当前NOT_RUN、不称真实泄漏，不授JS/会话写权。

**2026-10-26 AF-B01本地实现已接收，写锁关闭。** X核98清单/3候选/8858非本包文件/5保护原件及13首次回执匹配；X专项与3套相关回归55/0，旧源码对照2/5预期失败，86读零写。作者专项7/0、六套316/0及双PS各FAIL0/WARN2原日志已核，不混算为X新跑。接收报告（本地未公开证据：`output/audit-fix-20261025/X/B01-receive-20261026/report.md`）、冻结候选（本地未公开证据：`output/audit-fix-20261025/X/B01-receive-20261026/candidate.json`）。当前activeLocks=[]，未部署/云/真机/C独审，F07前端仍A01、F03恢复仍A02。

- [x] **AF-B01本地后端读面**：新增真实编辑地址及本人偏好读取，已接收冻结。
- **AF-A01此前转交记录（已完成核对，以顶部实施令为准）**：交A转交材料（本地未公开证据：`output/audit-fix-20261025/X/B01-receive-20261026/A01-handoff.md`），基于已接收B01核11路径/接口/用例，X随后签本包实施令；当前A锁未开。短信暂缓不阻塞本链。

**2026-10-26 AF-B01首次回执已接收，本地三路径实施令已签。** X实核B回执5439B/SHA一致、13产物/19输入/3前像/387源/5保护原件/23任务文件全部匹配。仅B开放userList/index.js、authAccount/index.js及新run-b01.js，锁AF-B01-LOCAL-20261026；直接实施令（本地未公开证据：`output/audit-fix-20261025/X/B01-start-20261026/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/B01-start-20261026/baseline.json`）。B可直接实施，不再复述或重复批准；证据写B/B01/implementation并保留首次回执。A及其他B包关闭，部署/云/短信/提交不授权。7条产品用例仍NOT_RUN，完成交X后才排A01。本段及准确锁覆盖下方“锁为空/未发现B交付”的转交阶段历史。

**2026-10-26 下一步转AF-B01。** 用户要求不再进行新能源本人真机确认，记用户跳过/NOT_RUN，不作为后续阻塞。核心修复先B01补真实地址/本人偏好读面，再A01修资料误写与分配阻断；B转交入口（本地未公开证据：`output/audit-fix-20261025/X/next-B01-20261026.md`）已备。当前未发现B交付、activeLocks仍空；B首次只读核对一次后X签本包实施令，不自动派发，短信资源不阻塞此链。

**2026-10-26 新能源财务云同步已完成。** 用户最终裁定“是财务”。syncFinance20261026的R2已部署并回下载3/3匹配，本地25/0；云干跑READY后execute仅1次，回包超时但回读确认finance、账号/微信/成员映射一致、审计applied、成员版本2，原老板000资格不变；后续干跑ALREADY_SYNCED/零写。同步报告（本地未公开证据：`output/user-role-sync-20261025/X/report.md`）、结案状态（本地未公开证据：`output/user-role-sync-20261025/X/pending-task.json`）。未授予目标老板资格；此授权不打开AF任何实现锁。

- [x] **新能源财务云数据同步**：已部署、干跑、单次执行、回读及零写幂等确认，原老板保留。
- **新能源本人重新进入确认：用户跳过 / NOT_RUN。** 2026-10-26用户要求“不用了，下一步任务”，不再追问或阻塞后续；未标记真机通过。
- [ ] **AF-X01资源准备（部分完成）**：短信按用户要求暂缓；政策来源选微信官方小程序用户隐私保护指引，尚无本项目正式正文/版本/责任方确认，C09/C11未冻结。资源记录（本地未公开证据：`output/audit-fix-20261025/X/X01/report.md`）。X只读核23任务指纹、16项规划检查通过，387源码/测试漂移0；没有新AF实现或C01交付，X02不启动。

**2026-10-25 审计整改任务书已落盘（AF-20261025）。** [总任务书](../tasks/audit-fix-20261025/README.md)、[直接转交文字](../tasks/audit-fix-20261025/start-prompts.md)、[问题对应表](../tasks/audit-fix-20261025/issue-map.md)、制作自检（本地未公开证据：`output/audit-fix-20261025/X/plan/report.md`）。13包/78个具名验收用例，覆盖36个审计问题ID（含重合项）及5项测试/历史缺证跟踪；每包有准确写集、依赖、接口、十节执行步骤、正反例与交付标准。当前是任务书交付，未实施产品修复、未派发、未开生产锁；旧R4锁、原报告和已签认证契约保持。下方三次审计的待修统一由此批承接，不重复计数。文档自检16 PASS/0 FAIL，121链接有效，10组共享写集有先后依赖，387源码/测试文件漂移0；不是产品78例或新独立C通过。

- [x] **AF规划**：13包任务书、接口/视觉规格、41项映射及78条验收完成，路径/依赖/原件保护已核。
- [ ] **AF首批P1**：[B01](../tasks/audit-fix-20261025/B01.md)真实客户地址/本人偏好读面 → [A01](../tasks/audit-fix-20261025/A01.md)修资料误写、分配阻断、作业恢复与列表竞态。需求方转交，X按本包新前像核准确写集；已有有效本包授权时不重复批准。
- [ ] **AF状态与UI**：A01接收后顺序[A02](../tasks/audit-fix-20261025/A02.md)状态/入口 → [A03](../tasks/audit-fix-20261025/A03.md)四图/输入/返回 → [A04](../tasks/audit-fix-20261025/A04.md)36当前页日夜与系统前景。F04原生、UI-S05/S08真实根因分层留证，不能以本地修复关闭真实缺口。
- [x] **AF-B03首次只读核对**：61证据/151上游/9185保护项与4份误覆盖精确恢复已由X复核；当前原27/1、覆层28/0、70来源诊断（55拒绝+15其他）重放一致。事故留档，不能称全过程无越界。
- [x] **AF-B03单路径本地实施**：X已复验接收唯一runner并关锁；原28/0、补充31/0（27拒绝+4正向）、观察器15/0，相关7/0、12/0、74/0，4内存反例拒绝，双PS各EXIT0/FAIL0/WARN2。AF-B03三项仅L通过；152联合候选冻结，其他层及F01保持开放。
- [ ] **AF-B03-F01旧认证来源边界**：旧wechatLogin非空APPID/ENV错配及旧switchIdentity来源错配在本地实际成功并有写，不能计作拒绝。交C01核当前SHA、兼容契约和真实可达性；未证实真实漏洞，B03不授生产修复权。
- [x] **AF能力与回归（核心本地范围）**：[A05](../tasks/audit-fix-20261025/A05.md)、[A07](../tasks/audit-fix-20261025/A07.md)与[B03](../tasks/audit-fix-20261025/B03.md)均已本地接收，核心8包152条联合候选齐备。下一步C01首次只读核对及准确审查令；独审、真实验收及独立能力资源分支不在此勾选范围。当前无写锁，不自动派发。
- [ ] **AF资源分支**：[X01](../tasks/audit-fix-20261025/X01.md)短信/正式政策输入 → [B02](../tasks/audit-fix-20261025/B02.md)真实发送适配/政策读面 → [A06](../tasks/audit-fix-20261025/A06.md)明确阅读同意；资源缺口不拖住首批P1及UI修复。真实发送/部署另核已记录授权，不能由任务书制作推导。
- [ ] **AF复核与接收**：[C01](../tasks/audit-fix-20261025/C01.md)独立核核心/资源两份当前候选 → [X02](../tasks/audit-fix-20261025/X02.md)全量回归/设备/真实环境分层验收。原容量P1及主体前置、VIS-11和既有独审缺证保留，不自动重开历史已接收补审。

**2026-10-25 全42页面补核。** 完整报告（本地未公开证据：`output/project-full-audit-20261025/report.md`）、逐页矩阵（本地未公开证据：`output/project-full-audit-20261025/page-matrix.md`）。补出7组确定功能问题F01/F02/F03/F05/F06/F07/F08，其中P1为F07“只改客户编号连带误写手机号/地址”、F01“分配业务员limit100被后端max50拒绝”；F04勾选双触发为事件模拟风险，待微信原生验证。BUG-03/04扩展到两类客户列表；输入基础样式缺失7页18控件，夜间未绑定31条模板（含6旧/兼容路线），另有纸券不可放大、近期空态/角色管理入口及返回文字重叠。18组隔离诊断、8组浏览器样式探针，不是42页真机通过；原四图及三项能力缺口保持，新增明确“分配全筛选快照未接”的能力范围。没有产品修复、新云调用或独审。

- [ ] **20261025-FULL-AUDIT待修**：优先F07资料误写、F01分配阻断及四图UI-S05/S08真实失败定位，再处理错误恢复、搜索/分页、跨设备主题、二维码和作业恢复；按完整报告逐项验收。F04先补原生触摸复现。共性样式与原四图合并修复、不重复计数；GAP-01/02/03与容量/微信/双平台/C-I缺证仍挂。当前仅完成核对登记，不签实现锁、不自动派发/提交/部署。

**2026-10-25 用户四图 UI 补核：纠正上一轮漏检。** 补核报告（本地未公开证据：`output/project-ui-audit-20261025/report.md`）登记UI-S01至11：发券卡片/标题、日期、0人按钮、输入边界、代理资料失败及恢复、身份返回条/选中样式、绑定错误状态、次要按钮层级、技术文案、系统状态栏对比度。用户截图是本次画面证据，非本代理完成设备全流程验收；两处功能受阻可用缺失tenant_settings隔离复现，但真实云根因未定。11组诊断记录、387源码/测试文件漂移0；原四个bug与三项能力缺口保持。没有产品修复、新云读写或独立审查。

- [ ] **20261025-UI四图待修**：优先核代理资料/绑定的真实返回与目标资料一致性，再修发券布局、日期、输入、选择/提交状态和状态栏；按补核报告逐项验收。与前次UI-01/UI-04重合处合并处理，不重复计数。当前仅核对与登记，源码/测试锁关闭，不自动派发、提交或部署。

**2026-10-25 当前项目 bug/UI/未实现核对。** 核对报告（本地未公开证据：`output/project-audit-20261025/report.md`）确认四项本地产品缺陷：BUG-01 特殊字符密码长度口径不一致、BUG-02 资料冲突后保存按钮空响应、BUG-03 备忘搜索旧响应覆盖新结果、BUG-04 分页失败不可见；另确认真实短信、正式条款同意注册、R3-A03工作人员/业务员“我的”入口三项未交付，并列四类UI不足。51个无参runner中48个EXIT0，owner-sync、jade-user、settings三套红/中止，分别保留夹具/旧流程迁移诊断；三信封场景通过，双PS各FAIL0/WARN2，VIS-11仍INCOMPLETE。387源码/测试等文件无漂移，61候选及已保存部署下载22文件匹配；未改产品源码/旧测试、未调用真实云或新增独审，不是全项目验收。

- [ ] **20261025-AUDIT待修/补齐**：按上述报告逐项安排四个bug、三个能力缺口与UI改进；R3-A03入口仍未实现。保留撤销容量P1、真实运行配置、微信/双平台、实扫码及既定C-I缺证。报告仅核对，不签新写锁、不自动派发、提交或部署；下方R4已部署状态保持。

**2026-10-25 R4云端代码已部署并生成微信预览码。** 按用户明确授权，authAccount/agentCode/activationService/tenantSettings四完整包已部署到cloud1-d0gguty1261ae2317，回下载22/22字节及SHA一致，云SDK2.6.3。官方微信预览码已生成，包956391B；只出码，无手机推送或正式发布。61冻结候选未改，源码锁仍关闭。真实登录/建号、短信、条款与隐私运行配置、微信/双平台验收及C-I未通过本轮验证；P1/owner-sync/VIS-11保留，R2 P0/P1个人主体前置不因R4部署自动解除。 部署回读记录（本地未公开证据：`output/jade-v2-1/R4/X/cloud-deploy-20261025/report.md`）、扫码原图（本地未公开证据：`output/jade-v2-1/R4/X/native-preview-20261025/preview.jpg`）。覆盖下方本次部署“进行中”及旧“未部署”状态，不自动扩到后续云写或发布。

**2026-10-25 R4四函数部署已获用户授权。** 用户明确“先部署”，并另明确授权微信预览上传；本次只部署R4冻结的authAccount/agentCode/activationService/tenantSettings到已确认环境cloud1-d0gguty1261ae2317，先备份后回读SHA。61候选匹配、四完整包22文件已钉；源码写锁仍关闭，不授权集合/索引/迁移/真实短信/业务造数/正式发布。P1个人主体前置结论不变，独审和真机未验保持。当前部署进行中，不能预记成功。 过程目录（本地未公开证据：`output/jade-v2-1/R4/X/cloud-deploy-20261025/`）。

**2026-10-25 P0主体确认更新。** 用户回复“是 个人”：沿用当前AppID wx0844ba8848cfeec9 / 环境cloud1-d0gguty1261ae2317，个人主体已确认，具体控制方未说明。不满足现行已签撤销契约企业测试AppID前置，云P0/P1均NOT_RUN，容量P1保留；不修改契约、不开放云权限或源码锁。 确认记录（本地未公开证据：`output/jade-v2-1/R2/X/P0-subject-confirmation-20261025/report.md`）。此条替代上一条“主体未确认”，R4本地收口不变。

**2026-10-25 撤销容量P1下一步①。** 仅完成P0前置的本地配置核对：AppID wx0844ba8848cfeec9、配置环境cloud1-d0gguty1261ae2317、SDK声明~2.6.3；实际部署SDK/隔离目标/企业主体及AppID归属未核，待用户明确。云P0/P1均NOT_RUN，云请求与业务读写0，未开实现锁。R4本地收口及全部A/B冻结保持。 本地前置记录（本地未公开证据：`output/jade-v2-1/R2/X/P0-preflight-20261025/report.md`）。本条不替代A02接收或授权任何云操作。

**2026-10-25 A02本地接收完成。** A02本地实现及F2小修已由X接收，P-134/P-144本地关闭；X实际十一套636/0，双PS各EXIT0/FAIL0/WARN2，两读取实际本地集成PASS。A/B写锁全部关闭，联合候选61路径（含测试与X维护）冻结，不自动开下一包或补审；P1/owner-sync/VIS-11及云/微信/SDK/独审/双平台缺证保留，不是生产放行，未提交部署。 X接收报告（本地未公开证据：`output/jade-v2-1/R4/X/A02-final-receive-20261025/report.md`）、冻结候选（本地未公开证据：`output/jade-v2-1/R4/X/A02-final-receive-20261025/candidate.json`）。本段与准确锁覆盖下方历史未通过/开锁文字；后续验证须按原阶段另行授权/转交，本轮不派发。

**2026-10-24 A02联合复验最新裁定。** A/B本轮小修已联合收件，两读取本地集成通过；X21套781/2，仅P-134过期提示和P-144旧接线检查留红，双PS各EXIT1/FAIL1/WARN2。原A02-F1/B02-R2子锁关闭，B三路径冻结。只签A02-F2两路径（bind.js及run-pages.js内P134/P144），直接修不重回执/补审、不自动派发；P1/owner-sync/VIS-11及真实层缺证保留，未提交部署。 X记录（本地未公开证据：`output/jade-v2-1/R4/X/A02-joint-receive-20261024/report.md`）、A直接修复令（本地未公开证据：`output/jade-v2-1/R4/X/A02-joint-receive-20261024/A-final-fix-start.md`）。本段及准确锁覆盖下方历史。

## 当前增量 · R4 登录浮窗、首次资料与双身份（2026-10-23）

**2026-10-24 A02限定收件，整包仍未通过；最小修复子锁已签。** X记录（本地未公开证据：`output/jade-v2-1/R4/X/A02-receive-20261024/report.md`）：188产物/19源/B13/8011保护匹配，X八套335/0含新66，实际读取仍2 BLOCKED。旧management25/1、pages3已见FAIL及中止/后续未跑、双PS失败原件保留。原A02十九路径锁关闭；B三路径只读开工令（本地未公开证据：`output/jade-v2-1/R4/X/A02-receive-20261024/B-read-state-start.md`）补状态/公开码，A三路径测试开工令（本地未公开证据：`output/jade-v2-1/R4/X/A02-receive-20261024/A-test-repair-start.md`）迁V21-N06/P-06/07/08/134/143及仅mock.reLaunch。两子锁互斥，直接修不重复回执/补审，不自动派发；修后再联合复跑，不预判全绿或真实层通过，P1/owner-sync/VIS-11保留，无部署提交。

**2026-10-24 A02三裁定及本地锁已签。** X记录（本地未公开证据：`output/jade-v2-1/R4/X/A02-start-20261024/report.md`）、开工令（本地未公开证据：`output/jade-v2-1/R4/X/A02-start-20261024/start.md`）。21产物/33输入/16目标/7989保护及上游43项匹配。A写集19=原16+cloud封装+两旧测试等价迁移，可直接实施、不重复回执/预览/补审。密码状态固定新getSecurityState本人短会话权威boolean；老板公开码固定tenantSettings.get.publicAgentCode，两个后端返回尚缺，已备B三路径只读补丁任务（本地未公开证据：`output/jade-v2-1/R4/X/A02-start-20261024/B-read-state-handoff.md`），未签B锁/未派发。A只可本地替身接线，缺字段显示未知/不可用，B未交则集成BLOCKED；browse/null阶段和recover安全边界见开工令，不扩大业务。A02实施未完成，真实层仍未授权。

**2026-10-24 A01本地实现已接收、写锁关闭。** X复验（本地未公开证据：`output/jade-v2-1/R4/X/A01-receive-20261024/report.md`）：362产物/27源/9691引用匹配。X直接维护JF-41及P-04的退役载体、追加第六条app.json路由指纹链，生产源码未改；三留红均转绿，八套470/0（含新40），双PS各EXIT0/FAIL0/WARN2。原A留红日志保留，不称独立审查或微信/云/双平台通过。下一步A02接续（本地未公开证据：`output/jade-v2-1/R4/X/A01-receive-20261024/A02-handoff.md`）原16路径，尚未签锁；首次开通/绑手机/资料分区端到端仍待本包，P1/owner-sync/VIS-11及真实层保留。不新增补审/自动派发/提交/部署。

**2026-10-24 A01本地锁已签。** X记录（本地未公开证据：`output/jade-v2-1/R4/X/A01-start-20261024/report.md`）、直接开工令（本地未公开证据：`output/jade-v2-1/R4/X/A01-start-20261024/start.md`）。25产物/45输入/23原候选/9656保护匹配；X批准三旧测试准确ID等价迁移，另加utils/config.js仅注册表同步，新写集27（18现存/9待建）。不删安全断言、不改检查器，app.json新指纹链由X交回时追加。A直接实施，不重交回执/预览/补审；仅A01开放，A02/B/部署/云/短信未放行。原缺证按真实实施结果补，不预先全绿。

**2026-10-24 A00-R1已接收，N07预览缺陷关闭。** X接收（本地未公开证据：`output/jade-v2-1/R4/X/A00-R1-receive-20261024/report.md`）：39产物/9599原件指纹匹配，HTML/CSS不变，JS仅36字节清密码插入；作者19/0原日志已核，X独立四分支4/0，内存/DOM密码均0、手机号保留、外部请求0。R1小修授权关闭，A00当前版r1；继承原画面确认，无需重设计/重确认/PDF。原1498/1、N08未测/PARTIAL及真实层缺证保留，不冒称整包全绿。下一步A01接线准备（本地未公开证据：`output/jade-v2-1/R4/X/A00-R1-receive-20261024/A01-handoff.md`），A01/A02锁仍未开，不新增补审/自动派发。

**2026-10-24 A00补证已收，N07小修已签。** X裁定（本地未公开证据：`output/jade-v2-1/R4/X/A00-receive-20261024/report.md`）：284产物/9297保护匹配，确认三源未改；原1498/1/EXIT1不能记全绿。X无网复现network/disabled/conflict/code均保留20字符密码，定位为预览通用失败绕过清理；未证实生产相同行为。A00-R1（本地未公开证据：`output/jade-v2-1/R4/X/A00-receive-20261024/A00-R1.md`）只准新A/A00/r1目录最小修密码清理，HTML/CSS不变、原稿/日志/PDF不改，不重设计、不重复确认画面、不新增补审或接包回执。A可直接修后交回；A01/A02锁仍关闭，N08/PARTIAL和真实层未验保留。

**2026-10-24最新：B02已由X联合接收，本地写锁全部关闭。** X报告（本地未公开证据：`output/jade-v2-1/R4/X/B02-receive-20261024/report.md`）、B01+B02十三路径候选（本地未公开证据：`output/jade-v2-1/R4/X/B02-receive-20261024/candidate.json`）。122产物/8源/8 before/9125保护及15开工产物匹配；X11套252/0含新增22组，phone原1 BLOCKED保留。本地绑定/开通目标资料闸门及草稿衔接缺口关闭；旧owner-sync27/1、P1、VIS-11及真实SDK/云/短信/微信/双平台/C-I未验均保留，不是生产放行。B停止、不续包；下一步A00正式接收/补证交接（本地未公开证据：`output/jade-v2-1/R4/X/B02-receive-20261024/A00-handoff.md`），沿已确认X稿，不重设计、不开A生产锁、不新增补审、不自动派发。以下B02开锁/阻断记录保留历史，当前以本段及准确锁为准。

本段优先于下方历史“当前/未实施/放行”。[有效规格](ui-redesign/v2.1/r4/README.md)、[九包任务及准确锁](../tasks/jade-v2-1/r4/README.md)、X01交付快照（本地未公开证据：`output/jade-v2-1/R4/X/report.md`）。B01本地实现已接收，B02八路径本地锁于2026-10-24签发；目标资料闸门待实施，禁止单包部署，A写锁未开。需求方取消新增补审的决定保持。

- R3基线：CLOCK有部署回读和模拟器真实云进入记录；手机仅用户口述、设备信息不齐。A01/B02及C-I本地接收已存在；831/0为历史实跑，本轮不冒称重跑。候选37/37、A02-R1预览20/20本轮匹配；900保护文件无漂移，HEAD不变。
- X01：规范、接口候选、40项量化标准、九包任务和两个Skill更新完成，独立X预览已交待确认。浏览器作者检查177/0、18场景×4宽溢出0；双PS自检FAIL0/WARN2；两Skill校验通过。新引用/写集检查见本轮报告；6处原有历史断链单列。无生产修改、无本轮C审；这些不是R4生产验收。
- 设计确认：2026-10-23需求方回复“行”，接受上一交付R4-X01；三文件组合SHA `553e8772668136e4fe138655c39e0aeedde854de9630dc5ed4c2592e9dee55f4`，本次73/73清单复核一致。此确认不是生产或安全审查批准。
- X02的PDF子阶段已交：报告（本地未公开证据：`output/jade-v2-1/R4/X/X02/report.md`）、视觉与数值PDF（本地未公开证据：`output/jade-v2-1/R4/X/X02/lc-r4-login-profile-visual-acceptance.pdf`）。62页、1,782,258字节；含40项标准和九包任务书，可提取文字41,381字符；作者渲染排版检查完成。确认预览不变，保护946文件无漂移，HEAD不变；本轮无C审、生产实现、云或设备验收。
- **C-R4-S已由X接收（2026-10-23，允许实施附条件）**：X接收（本地未公开证据：`output/jade-v2-1/R4/X/C-S-receive-20261023/report.md`）、C原报告（本地未公开证据：`output/jade-v2-1/R4/C/S/report.md`）。五产物5/5、契约及输入8/8匹配；唯一签名18133B / `4869f7ad3ef57cbce1cd41b5e6e062a9f7f60576581a2d479d63c082ea0969eb`，API09十五项契约裁定齐全。不是实现通过；原签名文件不改。R4-CS-N3双CAS组合交B01本地测试和后续C-I；SDK/真实短信/正式条款/云/设备按原闸门。
- **B01只读回执已核对（2026-10-23）**：X报告（本地未公开证据：`output/jade-v2-1/R4/X/B01-receipt-review-20261023/report.md`）。B四产物4/4、九目标9/9、41只读/14副本、X18产物/909精确after路径/184旧收件及旧B201/148目录树均匹配；零产品测试。R4-B01-R1的selectedIdentity=null与旧scope只接受user/owner确有编码缺口，未判生产漏洞；父契约不改，补充6822B / `e42a59594cdba5542f60c6727f9f872252f7a8d3089965c6b67b546069467d08`待C定向补审（本地未公开证据：`output/jade-v2-1/R4/X/B01-receipt-review-20261023/C-S-R1-handoff.md`），只审新增范围/出口及分包，不重开父十五项。
- **B01本地锁已签（2026-10-23）**：需求方明确“别审了，没那么多事”，取消X新增R1补审；开工令（本地未公开证据：`output/jade-v2-1/R4/X/B01-start-20261023/start.md`）、签锁报告（本地未公开证据：`output/jade-v2-1/R4/X/B01-start-20261023/report.md`）。开锁前1145项核验无漂移；R1技术补充由X裁定，未获独立C补审，不冒称通过。B直接按已交回执和九路径锁实施，无须重交/等待C-S-R1，交回即停；仅entry及资料状态，bindPhone完整流程归B02。新实施证据写B/B01/implementation，原receipt不覆盖。A00仍预览阶段，未自动派发/提交/部署。
- 本次重传的R3七文件F1为已接收历史：12551B报告签名及177产物均匹配，沿用R3-X09与后续独审/部署记录，不重开、不重跑291/0等旧结果，不将旧F1充当R4-A00。
- **B01本地交付已接收（2026-10-23）**：X接收（本地未公开证据：`output/jade-v2-1/R4/X/B01-receive-20261023/report.md`）、冻结候选（本地未公开证据：`output/jade-v2-1/R4/X/B01-receive-20261023/candidate.json`）。130产物/9当前源/9 before/8921旧保护文件及X启动15产物匹配；X实际九套224/0（含新增21组），phone原1 BLOCKED保留。B原owner-sync27/1、root42/25/201及双PS FAIL0/WARN2为作者原日志已核，X不冒称重跑。写锁关闭，B本包停止，未代改源码/提交/部署。
- **B02集成阻断保留**：agentCode.bindV2与activationService兑换旧入口尚未核R4目标user/owner资料；B01只封authAccount自身，N23跨消费者未闭环。下一包按B02交接（本地未公开证据：`output/jade-v2-1/R4/X/B01-receive-20261023/B02-handoff.md`）原八路径补目标门槛/草稿事务，再绑手机和改代理名；B02未签新锁，不自动开工。无新增补审轮次，禁止B01单包部署。
- 仍未关闭：真实短信、完整Android/iPhone、旧撤销容量P1、owner-sync、VIS-11及当前真实云新增契约验证；不借本轮规范工作宣称解决。
- **B02本地八路径锁已签（2026-10-24）**：开工令（本地未公开证据：`output/jade-v2-1/R4/X/B02-start-20261024/start.md`）、X记录（本地未公开证据：`output/jade-v2-1/R4/X/B02-start-20261024/report.md`）。B口述回执两次审批超时未落盘，X不要求重试，实际核上游12/12、B139/139、X37/37及9062引用一致，直接形成X接收/锁/前像。开通改名字段expectedOnboardingVersion对账号onboarding.version；开通后代理改名expectedVersion对agentProfileVersion，幂等/同事务版本推进见开工令。正式API因网络未核仍未核，不阻本地；无新增补审、无源码修改/产品测试/真实操作。B直接实施，交回即停；以下旧“B02未开锁”均属此前历史。

下方保留各历史批次的原始进度和证据，不再作为R4开工令。

## 当前增量 · V2.1 R3 进入故障、自动登录与浮层（2026-10-20）

本段优先于下方历史“当前/放行”，只替换[R3明确范围](ui-redesign/v2.1/r3/README.md)。[任务与写集](../tasks/jade-v2-1/r3/README.md)、本轮取证（本地未公开证据：`output/jade-v2-1/R3/X/report.md`）。现有未提交成果保留，旧R2认证/撤销契约指纹不改。

- X01：规范、准确写集、功能位置矩阵、30项数值用例及本地取证已落盘；不等于进入故障已修复。六套既有专项134通过/0失败；双PS重跑FAIL=0/WARN=2；Skill校验通过；新R3自动进入反例仍不满足。37文件引用/所有权检查错误0，生产/旧测试及其余845个基线文件指纹不变。
- 阶段1：**仍未通过；2026-10-19真实云/模拟器已定位下一阻断**。用户已自行补建`auth_throttle/auth_challenges`，当前31项云清单确认存在；客户端count均`-502003`拒读，完整ACL配置仍待独立回读。经明确授权，实际微信登录取得短会话与续登录材料；一次模拟器重新载入、手动点击0次，自动恢复也取得短会话，但`utils/session-state.js:348`把服务器绝对期限与本机时间零容差比较，真实响应越界982ms被误拒为`CONTRACT_MISSING/续期响应期限不正确`。详见本次取证与最小修补交接（本地未公开证据：`output/jade-v2-1/R3/X/entry-check-20261019/report.md`）。无生产代码修改、无部署、无经营写入；新认证修补仍需C-S/X门禁，手机首页及业务读取出口未过。此前“无调试连接”判断已由官方CLI当前连接证据纠正。
- **C-R3-S-CLOCK已由X接收（允许实施，附条件）**：C原报告（本地未公开证据：`output/jade-v2-1/R3/C/S-CLOCK/security-review.md`）、X接收（本地未公开证据：`output/jade-v2-1/R3/X/clock-C-S-receive-20261019/report.md`）。批准唯一为10683B/0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc。C五产物5/5、九输入9/9、原X27引用27/27及360份生产/原测试均一致。接收的是独立规格/源码审查，未把X旧25/0算作C自跑或实现通过；契约原件未改。
- **B00-CLOCK本地实现已接收，B三文件写锁关闭并冻结（2026-10-20，R3-X06）**：X接收报告（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/report.md`）。114产物、3源码及390包外保护路径匹配；生产只新增同事务 `serverNowMs: now`。X复跑四专项72/0，45条扩展命令1253/1，与B逐套零差异；双PS各EXIT0/FAIL0/WARN2。X隔离重载原源码复现新字段红例0/1；旧24条context断言保留且新增1条。B不得继续改已交回三文件或自行续包，X未代改生产。
- **R3-B00-CLOCK-01未关闭：owner-sync旧夹具失败**。原命令仍27/1、EXIT1；X加载补丁前真实模块同样27/1，实际wechatLogin为UNAUTHORIZED，因测试可信环境缺APPID/ENV。仅在隔离进程补齐这两个测试字段后28/0，原断言未删；正式runner未改，不能以诊断28/0代替正式结果。分诊（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/owner-sync-triage.md`）。该既存失败不阻B00限定本地接收和A00只读回执，但继续带入联合复验/C-I；正式夹具修订需另签单文件范围，不授权放宽生产鉴权。
- **A00-CLOCK-F1本地修订已接收，68项新增失败关闭（2026-10-20，R3-X09）**：X接收报告（本地未公开证据：`output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/report.md`）。177产物/7测试/11冻结源及1751去重引用实核无漂移；X实际复跑七套291/0、原七套463/0、CLOCK105/0、45命令1253/1、30子套829/0、双PS各EXIT0/FAIL0/WARN2。291原ID/标题一致、895原assert行保留；P-143/P-145原check及其余页面测试原文不变。保留owner-sync旧1FAIL和VIS-11缺覆盖导致聚合EXIT1，不宣称全项目全绿。X08的1185/69原件继续保留为历史，不回写抹掉。
- **C-I-CLOCK材料已接收、完整放行暂不采纳（2026-10-20，R3-X10）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/report.md`）。C36产物、18源码及1884去重引用均匹配；X读C十四套原日志/退出码实核689/0成立，双PS文本FAIL0/WARN2。原45枚举只有13条独立记录，另有clock105/0，尚缺32条；四个直接修改过的customer-note/coupon/ledger/statistics页面套件未交独立可验结果。run-all的git EPERM属真实环境限制，但不证明单独Node脚本不能跑；owner-sync是jade-v2-1误路径，正确位置为jade-v2。X另实跑四套70/0和正确owner27/1，不算C补证。
- **C-R1执行补证已接收，剩同轮最小澄清（2026-10-20，R3-X11）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/report.md`）。32条原命令/原日志/exit逐条实核669/1，复用原13条584/0，合并45条1253/1与基线一致；clock105/0另列，X本轮未重跑测试。18源码未变，X10保护1905项当前全部一致、漂移0；C所报43项未附逐项记录且当前不能复现。C目录72文件，manifest列38产物均MATCH但漏33个exit，X已另存原件指纹。没有新生产缺陷，不能把执行全齐推成语义审查也全齐。
- **C-ADDENDUM记录更正与归档接收，独立语义仍有限（2026-10-20，R3-X12）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-addendum-receive-20261020/report.md`）。新17文件、16产物及33个exit引用全部MATCH；18源/契约不变，X新快照1987/0；旧快照6差异恰为X11已登记统筹更新，不是新漂移。12份patch全部hunk与X重生成差异一致。EXP/CLK引用更正、43项及责任归因撤回、33exit归档关闭；C的开收工汇总不冒充两个时点的逐项原始记录，当前保护以X实际逐文件证据为准。功能测试新增0，原45条1253/1、clock105/0保留。
- **六文件独立补审已接收，CLOCK本地实现审查收口（2026-10-20，R3-X13）**：X接收（本地未公开证据：`output/jade-v2-1/R3/X/targeted-review-20261020/report.md`）、临时C报告（本地未公开证据：`output/jade-v2-1/R3/C/I-CLOCK-targeted/review.md`）。需求方明确授权一名临时独立审查者，44/44实际差异块实读，迁移新增阻断0；X核C14实件、31引用、六份diff与44条记录匹配，开收工保护各2015/0、18源/契约不变。关闭X12剩余语义缺口，不再重复退整包。C/X本轮新功能测试均0，原六日志107/0只复用不重计。N35仅9具名单元、N38手工节点非真机、空轨迹不能单独证明业务充分等边界保留；原owner-sync/VIS-11不关闭。临时C已停止，五份治理更新由X单写。
- **authAccount完整包已部署并回读8/8 MATCH（2026-10-21）**：授权＝环境`cloud1-d0gguty1261ae2317`、完整authAccount包、X执行、有效期至20:00、git记录。候选提交`9377be6`（4文件+236/−27：index/device-grant/session＋新增context-refresh）；部署前云端基线7件同本地、唯一差异`context-refresh.js`14616/`7f947601…`→14634/`5db995ca…`；`deploy` success=true/filesCount=8/packSize=34.4KB/EXIT0；after下载比对**8/8 bytes+SHA MATCH**。证据（本地未公开证据：`output/jade-v2-1/R3/X/deploy-20261021/report.md`）。**部署不等于运行验收**：CLK-15/16（已有资格自动进入/身份代理/一项业务读取/双平台）、ACL独立回读、微信W均未执行；owner-sync 27/1、VIS-11、R2撤销P1照挂。
- **CLK-15模拟器实云出口通过（2026-10-21）**：部署后官方`simulator_refresh`零手动登录点击重载→自动进入`pages/finance/summary/summary`（账面），admin/owner/ready、hasBusinessContext=true、persistentEnabled=true、coordinatorState=ready、**errorCode=null**（10-19同路径为982ms越界`CONTRACT_MISSING`）；一次只读`ledgerBook.list`（schemaVersion2）返回**code0、items2、total在位**。证据（本地未公开证据：`output/jade-v2-1/R3/X/verify-20261021/report.md`）。**这是模拟器＋真实云，不是Android/iPhone**；CLK-16、手机复验、完整ACL独立回读、微信W仍挂；本轮无短信/索引/迁移/造数/部署/业务写。
- **A02浮层结构已由用户确认（2026-10-21）**：X侧结构预览＝单一“登录/注册”入口打开底部三态浮层（**默认手机号验证**，小字切密码登录/微信授权，注册入口），14814 B/`18d2d16b49ae9b04587d0f2820f0f26e6b3982d0dbc67331d71252671cbbdb01`，确认记录（本地未公开证据：`output/jade-v2-1/R3/X/A02-preview-20261021/report.md`）。**仅结构基线，不是生产放行**：A02正式预览（四宽/错误态/键盘/短信未配置）仍待A01交回后由A制作并另确认SHA；生产门槛=A01＋阶段2＋新C-R3-S＋B02真实短信接口＋X放行（均未满足）。短信未配置前手机号验证态必须明确不可用。
- **CLK-16用户真机口述通过（2026-10-21）**：用户扫`preview-2010.jpg`后回复“有/通过”，口述确认：无需点登录自动进账面、老板身份、账面有真实数据。口述记录（本地未公开证据：`output/jade-v2-1/R3/X/verify-20261021/phone-user-report.md`）。**设备元数据未采集**（机型/系统/微信版本、截图均无），按规则记“用户真机口述通过／设备信息待补”，不写成完整真机证据；Android/iPhone分别记录、员工岗位业务读取、ACL回读、微信W仍挂。C-R3-S转交文字已备：交接（本地未公开证据：`output/jade-v2-1/R3/X/C-R3-S-handoff-20261021/C-S-handoff.md`）（受审auth-contract 10147B/`9a52e2be…`；转交即派遣）。
- **下一步：真实运行验证（部署已完成，见上条）**。部署与回读已完成；CLK-15/16“已有资格自动进入、正确身份/代理、一项业务读取、双平台”仍需另行授权执行；完整ACL配置独立回读仍待补。当前不再补六文件审查，不自动进入真实认证/业务读写。
- B00/A00-CLOCK范围仍是1后端＋2前端生产文件，禁止UI/岗位/账务改动。后端与客户端限定本地实现及独立实现审查已接收、后端未部署，不能称进入阻断已修复。sessionLocalDeadlineMs只作调度、不授权限/清凭证；生产/测试写锁继续关闭。CLK-15/16仍NOT_RUN；原完整R3和撤销容量P1不因本包材料接收关闭。
- B01：其余诊断只在X重新给出确证根因/白名单后执行，不与CLOCK抢写。没有手机“登录→正确身份/代理→首页→读取岗位业务”证据，不关闭阶段1。两集合已补，完整ACL配置独立回读仍待补，不再默认建库。
- [x] **R3完整认证契约C-S已接收，允许实施（附条件）（R3-CS-RECEIVE-20261021）**：X接收（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/report.md`）、C报告（本地未公开证据：`output/jade-v2-1/R3/C/S/security-review.md`）。C五产物指纹5/5；受审契约10147B/`9a52e2be…`与交接逐字节一致，CLOCK 10683B/`0bb180ed…`不变；AUTH-06十一项全PASS、替换边界六项PASS。X独立抽核源码行（auth_challenges/challenge hash/TTL/attempts/sendCode白名单/idemGate/频控注释/phone凭证）全部命中，login无challenge/sms、前端SMS密钥0。**契约SHA冻结：任何改动重审。** 非阻断：N1对齐`account_credentials(kind:'phone')`；N3频控改60s＋Asia/Shanghai自然日≤10跨用途共享。**A01/B02开工回执交接已备**：A01（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/A01-handoff.md`）、B02（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/B02-handoff.md`）——转交后先交回执，X核对才开写锁；短信供应商/模板/费用/测试号另行授权；R2-B-02 P1不隐性关闭。

- [x] **A01/B02 开工回执已核，单写锁已开（R3-A01-B02-START-20261021）**：X核对报告（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-start-20261021/report.md`）、锁（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-start-20261021/start-lock.json`）。A01五产物指纹一致、writeSet30/30（25现存+5待建）、inputs15/15；B02 receipt 6588B/`1fe6510d…`、17保护路径17/17、7文件（4现存+3待建）；基线HEAD`3293229`＋dirty76一致、A01∩B02=0。file-ownership已置`activeProductionPackages=["R3-A01","R3-B02"]`，两包生产/测试写权已开。**禁止**部署/云写/真实短信/索引/迁移/提交/改context-v2/碰A02-A03/R2-B02；契约SHA冻结。A/B完成本包即交回，不自动接后包。
- [x] **A01/B02实现已接收并冻结（R3-A01-B02-RECEIVE-20261021）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-receive-20261021/report.md`）、候选（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-receive-20261021/candidate.json`）。A清单25/25、B清单24/24 MATCH；X独立复跑：r3-session8/0、phone-code6/0+1BLOCKED、r2-pages35/0、auth16/0、lifecycle17/0、context25/0、clock105/0+16/0；run-all 30套**831/0**（30子套EXIT0；目标89/90仅缺VIS-11）；双PS FAIL0/WARN2；14副本未变、login-sheet/grantCleanup不存在、login/index未变；post-lock tracked 22件全部落在写集（19A+3B）。**写锁已关闭、候选冻结**；A证据根按`A/A01/`接受（锁生成的`A/R3-A01/`为X命名错误）。N24真实短信/云/W/双平台/C-I未验。下一步：转C-I交接（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-receive-20261021/C-I-handoff.md`）；A02预览交接（本地未公开证据：`output/jade-v2-1/R3/X/A01-B02-receive-20261021/A02-preview-handoff.md`）只允许预览。
- [x] **A01+B02 C-I已接收，允许本地实现通过（附条件）（R3-CI-A02-RECEIVE-20261021）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/C-I-A02-receive-20261021/report.md`）、C报告（本地未公开证据：`output/jade-v2-1/R3/C/I/review.md`）。C四产物指纹一致、清单23/23；X复核候选37/37；契约不变、禁用面干净；HEAD关系0f17a5f→7e5b58e为治理提交，无源码漂移。C侧run-all因环境git EPERM=NOT_COMPLETED，X已独立跑30套831/0。**阻断0**；N24/云/W/双平台/真实SDK均NOT_RUN。附条件实施：N24等补齐后另证。
- [ ] **A02-R1预览已交，待用户确认新SHA（2026-10-22）**：A交付`preview-r1`：清单**20/20**、15张截图、无背景工作台（中性入口页）、四宽溢出0、三态/错误/键盘齐全；preview.html（本地未公开证据：`docs/output/jade-v2-1/R3/A/A02/preview-r1/preview.html`） **32156B/`b66bb8bf…`**、A报告（本地未公开证据：`output/jade-v2-1/R3/A/A02/preview-r1/report.md`）。设计/分工见plan（本地未公开证据：`output/jade-v2-1/R3/X/A02-revision-20261022/plan.md`）。**旧预览2ec83fc6作废**；用户确认新SHA后X才签A02生产锁（旧登录页→跳板、入口页开浮层）。生产写权仍关。

> 注：旧C-R2-S/C01-S不覆盖本SHA；真实短信供应商/模板/费用/测试号仍另行授权。
- A02：阶段2通过后先交独立浮层预览；需求方确认该预览版本后再接生产。现在不制作外观完成假象，不改全站字号。
- A03/C-R3-I：待前序交回，按入口矩阵真实点击及独立审查；微信/真实云/Android/iPhone均未验收。
- 真实短信、环境建集合/索引、迁移、部署、造数仍逐项授权；原主体/环境选择待确认和撤销容量P1继续单列，不借R3默认解锁。无自动派代理、消息、提交或发布。

下方R2条目是保留的阶段历史和未关闭事项，不授予新的生产文件写权。

## 当前增量 · V2.1 R2 交互、菜单与自动登录（2026-10-16）

本段优先于下方历史“当前/放行”，不重开旧七包；旧验收缺口仍保留。规格[JADE-V2.1-R2-20261015](ui-redesign/v2.1/r2/README.md)，[任务](../tasks/jade-v2-1/r2/README.md)，X证据（本地未公开证据：`output/jade-v2-1/R2/X/report.md`）。

- [x] **R2-X 规范冻结及作者复验**：九项反馈、5份增量规范、4份十项角色任务＋入口/精确所有权、30项数值与手机操作单、两个Skill入口已落盘。既有三组测试52 PASS/0 FAIL；补充四个离线反例均未满足目标，不能宣称修好。双PS自检FAIL0/WARN1。原启动修复保护，本轮生产改动0；文件/引用/编码和Skill结果以X原始日志/manifest为准。
- [x] **R2-X规范包接收核对（2026-10-15）**：接收记录（本地未公开证据：`output/jade-v2-1/R2/X/receipt-20261015/report.md`）。原清单67/67一致，6245个白名单外已有基线文件无漂移，启动修复3/3一致；原始日志52/0、四个反例未达标均核实，本次未重跑功能测试。接收检查18/0；仅新增接收证据和本条登记，生产改动0。可将明确S阶段的转交文字（本地未公开证据：`output/jade-v2-1/R2/X/receipt-20261015/C-S-handoff.md`）交独立C；不代表安全契约通过。
- [x] **C-R2-S已接收，契约允许实施（2026-10-15）**：C报告（本地未公开证据：`output/jade-v2-1/R2/C/S/security-review.md`）13427 B/f8570542103a33c52414e341a3c11e49c9966acf2f36e1efb641535d64ab3f8d；批准仅认证契约14907 B/42cc7419b02054493665ecbd26cb3671cc97a33e2df1809871bebb802849792e。X接收（本地未公开证据：`output/jade-v2-1/R2/X/C-S-receive-20261015/report.md`）：C清单24输入+6产物30/30及清单自身匹配，前次X107条匹配，6245保护文件无漂移；核C原始日志52/0，X未重跑。三条非阻断建议分配B限流键隔离/A浏览态认证传输/B副本冻结；AUTH原件不变，任务书增量另钉。C核到14动作=13认证只读候选+1公开接口，不等于副作用核验通过。
- [x] **R2 A/B回执已接收并明确放行本地实施（R2-AB-START-20261015）**：X记录（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/report.md`）。A清单24条、B清单40条匹配；X接收18/0、独立复跑A只读预检23/0，核B原预检13/0与6份语法通过；6245已有保护文件、22审计源码和14副本无漂移。A原22/0与回报23/0差别为manifest生成后新增一项，已复跑证实。功能未验，原回执23件留不可变副本。
- [x] **R2 A/B实现材料已接收、X分诊完成（R2-AB-TRIAGE-20261016）**：X报告（本地未公开证据：`output/jade-v2-1/R2/X/triage-20261016/report.md`）。A31源码/45产物、B8源码/141产物及输入14项均匹配；A只读核验10/0（含6202既有保护文件），C6产物与14副本无漂移。X当前正式页面191/10；双PS各EXIT1/FAIL1/WARN2；R2前端35/0、上下文24/0（均L）。B旧101/100采样期间源码变化，不代表当前100个问题；本次没有将诊断199/2算作验收。
- [x] **R2-A单文件定向修订本地接收（R2-A-TEST-RECEIVE-20261016）**：X报告（本地未公开证据：`output/jade-v2-1/R2/X/A-test-receive-20261016/report.md`）。本阶段只有run-pages.js变化，正式201个ID同序保留；A报告6669 B/manifest37761 B，47产物、65冻结源码、756受跟踪保护文件、46旧A证据及22审计输入匹配。X独立复跑总页201/0、七套160/0、双PS各EXIT0/FAIL0/WARN2；前后源漂移0。准确关闭R2-A-02本地迁移及R2-B-01当前页测失败，不关闭真实云/设备或整包验收。
- [x] **R2-A-01四项副作用已裁定**：13项逐项决定（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/retry-decisions.md`）。9项允许；getProfile仅contextToken且sessionToken字段不存在时允许，session形态自动重试0；三个statistics动作发出后自动重放0，仍须首次预检续期、错误可见、用户明确重新加载。AUTH原件SHA不变，不改聚合后端；A已按冻结B源更新13项审计，X接收时核22源指纹及变更认证分支，完整副作用独审与真云仍交C-I及后续验证。
- [x] **R2-B-03只读设计已接收（R2-AB-RECEIVE-20261016）**：X裁定（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/revocation-decision.md`）。B513条指纹一致，X复制模型7/0、context24/0。选原子权威撤销＋全入口拒绝＋历史软整理为后续契约方向；拒绝仅清过期行/擅加限额作为最终方案，未授予实现写权。
- [ ] **R2-B-02仍P1；安全方案与云验证待完成**：当前实现未改变。先独立C预审设计，X落完整新契约后须新SHA C-S；P0为下一项云元数据核验，环境/企业appid归属/有效期及授权未给，当前不执行。P1探针/部署/写集合和P2/P3/P4都未批准。
- [x] **R2-C-I部分审查已交回并由X复验（R2-CI-TRIAGE-20261016）**：X报告（本地未公开证据：`output/jade-v2-1/R2/X/C-I-triage-20261016/report.md`）。固定759/759、C直接22/22匹配；C聚合中的5份日志指纹不符、624/7漏计，交C新目录补正。X原样全量819/8（27绿/3红），旧90覆盖89仅缺VIS-11；已知DEFECT1单列。不能宣告整包通过。
- [x] **R2-A-03本地修订已接收（R2-AB-RECEIVE-20261016）**：报告（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/report.md`）。A531收件与847保护引用MATCH；X独立30套827/0、三套183/0、新R235/0、context24/0、未知岗位完整负例2/0、双PS EXIT0/FAIL0/WARN2。确认未知岗位L层已修与原8FAIL归零，待独立C复核。四路径写权收回，VIS-11缺覆盖使聚合EXIT1仍保留。
- [x] **C-I已落盘补正核对**：原授权correction-20261016目录已有完整四件，X核7直接引用及30日志均MATCH；C承认旧5日志前像不可恢复并重算819/8，撤回旧夹具/跨例污染的产品定性。两处文字计数交下一报告顺带澄清；不作为A新修订的C审。
- [x] **R2-C-I-R1已明确签发待需求方转交**（已转交并收回，见下条）：交接（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/C-I-R1-handoff.md`）、新候选（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/candidate.json`）。审冻结当前实现＋B设计意见，补全9+1逐动作副作用等可本地检查；设计意见不替新SHA C-S，不代W/CLOUD/D、VIS-11扫码或原C01-I最终14项。
- [x] **R2-C-I-R1已接收并分诊（R2-CI-R1-RECEIVE-20261016）**：X接收报告（本地未公开证据：`output/jade-v2-1/R2/X/C-I-R1-receive-20261016/report.md`）。收件全 MATCH：C五产物指纹5/5、清单**75/75**、候选固定输入**950/950**（459＋24＋467）、correction回执3/3、首轮I/correction原件未改、AUTH 14907B/42cc7419…不变、HEAD e0d801b7＋dirty66。X独立复跑：run-all 30套**827/0**（30子套EXIT0；聚合EXIT1＝VIS-11缺覆盖by design；与C逐套**零差异**）、R2 **35/0**、context **24/0**、完整负例副本**2/0**、双PS FAIL0/WARN2、diff-check 0。裁定：**A侧8项原失败L层关闭**；**产品实现层0新阻断**；9+1只读处理体零写（helper链/重试语义为观察项）；**R2-B-02维持P1**（方案B仅方向、当前不可实施；新契约须X落规格＋新SHA C-S，未授权）。包内一处文字矛盾（负例“未重跑”声明 vs 同目录运行产物）列入C下一报告顺带澄清，不加减结论。C已停止；云P0、VIS-11、W/设备照挂。
- [x] **R2-B-02新契约规格已落盘（R2-B02-SPEC-20261016）**（已转交C-S并收回，见下条）：产出：[撤销契约](ui-redesign/v2.1/r2/revocation-contract.md)（16311 B/`40163f60f14ae4cb194982c175dc8a528acaaeb3311b63f9492cd3bec6cf3577`，R2-B02-00—12：权威谱系`context→直接session→session.grantId→grant`、T+五条即时性断言、签发/业务写`barrierRevision`冲突栅栏、14副本＋13入口＋业务事务库逐点写集、enable换绑O(1)、Wave1/2发布回滚、`DEVICE_GRANT_UNRESOLVED`/`AUTHORITY_REQUIRED`新码、P0/P1依赖圈定）、X报告（本地未公开证据：`output/jade-v2-1/R2/X/B02-spec-20261016/report.md`）、C-S交接（本地未公开证据：`output/jade-v2-1/R2/X/B02-spec-20261016/C-SB02-handoff.md`）（C输出只写`output/jade-v2-1/R2/C/S/B02-20261016/`）。X本轮生产/测试改动0。
- [x] **R2-B02 C-S已接收并核准（附条件）（R2-B02-CS-RECEIVE-20261016）**：X核准记录（本地未公开证据：`output/jade-v2-1/R2/X/B02-CS-receive-20261016/report.md`）。C五产物指纹5/5（security-review.md 8798 B/`ed01593f…`）；裁定=**可实施（附条件）**、§R2-B02-12十一项全PASS。X独立对账：14副本实测（逐字节一致）；`verifyContextRecord` 37行＝14定义＋**23真实调用点/18文件，全部在§11写集内→零覆盖缺口**；抽样行号5处全命中；契约/AUTH/HEAD/dirty未漂移。**契约SHA `40163f60…` 冻结为已批准版本：任何修订即作废，须对新SHA重交C-S。** 实施条件（缺一不可）：**P0只读元数据（隔离环境＋企业测试appid归属＋明确授权）→ P1①②（写-写冲突检出/重试可控）→ Wave 1→2**；实现后C-I逐点核9+1零写、全入口authority、业务库穷举。**实施包/单写锁未签发**；部署/云写/索引/迁移未授权；R2-B-02在P0/P1前保持P1；P0–P4、真云/W/双平台/员工实点/旧C01-I照挂。待需求方：P0授权口径与P1预算，或明确推迟。
- [ ] **主体与appid归属未核（2026-10-17需求方披露，项目级闸门）**：`project.config` 现为 `wx0844ba8848cfeec9`，**企业主体未验证**；项目计划最终挂到需求方（她）已验证微信名下的小程序。影响：①微信认证/类目/备案/发布全部后置；②**P0/P1的"企业测试appid归属已核"前置不成立，当前不执行**；③若最终是**新AppID**：云环境/集合/索引/secrets需重建，17处`transportOpenId`/27处`getWXContext`的openid全变，现有会话与设备资格失效，需数据迁移与重新登录；④若走**主体变更/迁移**（AppID不变）：云环境可能保留，以微信后台实际流程与可迁移范围为准。**待拍板**：走主体变更还是她新注册；最终环境ID、数据迁移窗口。在此之前当前环境只保留可丢弃测试数据，不为旧环境追加部署/secrets/索引。Y-5"企业号注册→认证→备案"原定"功能做完再启动"，现功能已收口，窗口已到。
- [x] **本体清零 · A-10a定向修复（R2-B-A10A-20261017）｜已交回、X接收通过**：`run-cases`原唯一DEFECT=停用账号仍可经legacy `login` 登录；本包仅改 `cloudfunctions/login/index.js`（login分支、deleted判断后新增 `is_active===false → FORBIDDEN『账号已停用，请联系管理员』`）＋`run-cases.js`（A-10a转PASS、新增A-10c活跃用户阳性对照）。[任务书](../tasks/jade-v2-1/r2/B-A10a.md)。**2026-10-17 X接收：B五产物指纹5/5；after=login 16575/`87c4025f…`＋run-cases 69392/`81c9b208…`，净变化仅两文件；X复跑 `run-cases` 42/0/**DEFECT=0**、`run-auth` 15/0、`git diff --check` 0；dirty 66→68仅增两文件；双PS采信B两份同哈希日志（`0990ab8d…`，X本轮未重跑）。A-10a关闭**；主认证链SEC-05不变。未部署/未提交/零云写。
- [ ] **真机反馈（2026-10-17 21:26）→ 已定位并修复，待复测**：登录成功后「保持登录尚未启用／服务暂时不可用」＝enable 在云端失败。**已证实两因**：①`account_device_grants` 集合不存在（只读探针 `-502005`；`account_sessions`/`users` 对照均 `-502003`）；②云端 authAccount 为 R2 前版本（回下载无 `lib/context-refresh.js`，index/device-grant/session 哈希均不同）。**处置**：需求方建集合（探针复测 PASS：存在＋权限最严）；X 部署 authAccount（8 文件/34.4 KB，success=true）→ 回读**8/8 逐字节 MATCH**（index `fcd37587…`、context-refresh `7f947601…`）。新预览码 `%TEMP%\jade-v21-r2-preview-20261017\preview2.jpg`（45,819 B／包 914,509 B）。**待真机复测：登录→「保持登录」启用成功、进入应用后 refreshContext 正常。**

授权边界：以R2-AB-RECEIVE-20261016及新单写锁（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/file-locks.json`）为准。A/B所有生产/正式测试冻结；C的I/R1-20261016已完成，B02阶段C只写`output/jade-v2-1/R2/C/S/B02-20261016/`；X只协调与证据。认证契约原42cc7419…不变，新机制尚无实现权；本轮X生产/正式测试修改0。没有自动派发、消息、提交、部署、云写或旧真实环境沿用许可。

## 当前执行 · V2.1 十四项补丁（2026-10-14）

- [x] **P00 / X：规范包已落盘，作者自检完成**。基线e58ac8181d36e56570367cbbc41f4c7bdce3299d，732跟踪文件、共3648保护文件；6份增量规范、7包十项任务书、58项验收及两个Skill入口完成。[入口](ui-redesign/v2.1/README.md)、报告及交付清单（本地未公开证据：`output/jade-v2-1/P00/report.md`）。更新23个已有规范/协作/Skill文件，新增15个规范/任务文件；生产改动0，非白名单保护文件最终漂移0。本P00不代表14项已修复；无独立C审。
- [x] **C01-S首审已接收，结论需改契约**：原C报告（本地未公开证据：`output/jade-v2-1/C01/security-review.md`）13619 B/SHA256 f25b073fa5a6721c028258927791251739edd71cea1704f4013c64e84a34ebd8。X重算6规范+5源码+9产物共20/20一致，manifest自身4096 B/6b5ddd9204b77b4a911adb44ffbe054111b14b10afe2278a30367941b10e96ff；六份C原始stdout合计97/0与声明一致，X未重跑生产测试。S-03阻断1，S-01/04/06需同批补明确，S-08/09/10带入B01证据；未批准实施。
- [x] **X规范修订 C01S-R1-20261014 已落盘**：报告（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/report.md`）。S-03选独立revokeSecret方案（仅撤销不恢复），补私有键、非空可信微信、首次激活及未激活24h边界、撤权含context；API-X/58项矩阵/B01/A01任务同步。仅规范与本包证据，旧P00/C产物保留，未动生产。
- [x] **C01-S / R1复审接收并经X核对（2026-10-14）**：C报告（本地未公开证据：`output/jade-v2-1/C01/R1/security-review.md`）11653 B/1ec8f27e36739820e6a7ac79f536892eff0221a8e33d368892e304371ee65790，裁定允许实施，S-03解除。X重算4主件、C清单14条、原X修订57条全部MATCH；核C六份原始stdout97/0，未复跑生产测试。接收及签发（本地未公开证据：`output/jade-v2-1/P00/B01-issue-20261014/report.md`）。计数勘误：C交回“12份产物”，实际products=9（加manifest自身为4主件+6日志），不存在缺件。新安全实现/CLOUD/设备仍未验证。
- [x] **B01任务已签发（2026-10-14）**：[B01](../tasks/jade-v2-1/B01.md)，仅账号/成员/资料/干跑后端包，36路径=27现存+9计划新建；安全API保持29848 B/fde68ba48157432059dba255d8efeb1649e7866b7a55951137b425098850b3ba。R1-01/02/03进入原契约实现验收，R1-04不新增硬上限、记容量观察；S-08/09/10条件保留。
- [x] **B01开工回执已核对，明确放行本地实施（2026-10-14）**：X记录（本地未公开证据：`output/jade-v2-1/P00/B01-start-20261014/report.md`）。回执五件真实存在，4件清单内产物SHA匹配；36白名单状态（27现存/9待建）一致，C14条指纹及X签发27条输入/证据匹配，3800保护文件异常漂移0。B复述目标/接口/单位/限制/用例与任务一致，开工等待解除。R-V21-B01-01采纳三个带参模式；X实跑books9/0、statistics15/0、customers14/0，合计38/0，均MOCK_ONLY。
- [x] **R-V21-B01-02已裁定，B继续实施（B01-R02-20261014）**：X裁定（本地未公开证据：`output/jade-v2-1/P00/B01-R02-20261014/report.md`）。无映射旧A-16四次成功与API-M冲突属实；白名单精确增加tools/local-test/run-cases.js，36→37（28现存/9待建），仅A-16/A-17与专用roleSeed/辅助，B唯一写入，X不代改测试。保留合法改岗、审计与原六项拒绝，新增缺桥/多义与owner独立反例；API/数值标准不变，不豁免FAIL0、不动selfcheck。X实跑旧基线40 PASS/0 FAIL/1既知DEFECT，非V2.1通过；裁定已关闭，迁移实现待B交回。
- [x] **B01首批本地实现交付已接收，整包未验收**：B报告（本地未公开证据：`output/jade-v2-1/B01/report.md`）35882 B/acb3f0a3f1687c4eaf9ee644b4619deb0987d64a2b34b5c77af563eec5bbaf52。X核37源码、55产物、20命令日志指纹均匹配；34文件已改（25修改+9新建），白名单外源码变化0。B定向11命令190次PASS/0FAIL（含重复执行），1既知DEFECT，双PS日志FAIL0/WARN1；X本次核原始日志，不冒称已独立复跑或C实现审。
- [x] **R-V21-B01-03已裁定（B01-R03-20261014）**：X裁定及复现（本地未公开证据：`output/jade-v2-1/P00/B01-R03-20261014/report.md`）。X在内存复现旧tenantMigrate对已映射users补默认租户、成员仍属另租户、版本不变。精确追加tenantMigrate/index.js，37→38，B唯一写入；先完整筛冲突再原子重读/提交，缺tenant且accountId非缺省候选拒绝MEMBERSHIP_SYNC_REQUIRED，整次回填零部分提交。保留无映射A-15，新增反例只在已授权membership专项；不授权部署或真实迁移。仅授权裁定关闭，保护尚未实现验证。
- [x] **B01-R03本地交回经X复核通过（2026-10-14）**：X复核报告（本地未公开证据：`output/jade-v2-1/P00/B01-local-review-20261014/report.md`）。38源码、82产物指纹0不匹配；相对R03接收基线恰好只改tenantMigrate与membership专项两文件，3932保护文件漂移0、额外源码0。X独立重跑11条定向命令合计201 PASS/0 FAIL、另1既知DEFECT；双PS均退出0且FAIL0/WARN1，diff-check通过。旧实现红证8/10、修复绿证18/0，红证非加载/语法失败。**仅L层闭环**：B01整包仍未验收，CLOUD/W/R/Android/iPhone保持未完成。
- [x] **A01/B02已签发开工回执阶段（A01-B02-ISSUE-20261014）**：用户“下一步”后X核依赖及文件互斥，签发记录（本地未公开证据：`output/jade-v2-1/P00/A01-B02-issue-20261014/report.md`）。A01共96路径（95现存/1待建）、B02共21路径（17现存/4待建），交集0；B01的userList/index.js解除旧锁并预留B02单写，其他37路径冻结。用户分别转交[A01](../tasks/jade-v2-1/A01.md)给A、[B02](../tasks/jade-v2-1/B02.md)给B；X未发送消息或派代理，未改生产。
- [x] **A01/B02开工回执核对通过，明确允许并行本地实施（A01-B02-START-20261014）**：X放行记录（本地未公开证据：`output/jade-v2-1/P00/A01-B02-start-20261014/report.md`）。A五件/B九件回执已冻结，A17/B21条输入及两包117路径、B01依赖等共320条引用MATCH，4031保护路径未知漂移0；A96/B21写入交集0。B11前置/17语法为预检，A27数值未执行，不冒称功能通过。A退出存储失败提示按API-A3.3收口；B的R-V21-B02-01按不可变revision+固定边界+物化快照方向放行，真实XLSX不能由XML替代，详任务§1；API/58项数值及白名单不改。
- [x] **A01/B02已交回并通过X接收复验（L层）（A01-B02-RECEIVE-20261014）**：接收报告（本地未公开证据：`output/jade-v2-1/P00/A01-B02-receive-20261014/report.md`）。材料A五件/B六件逐件字节+SHA **11/11 MATCH**；白名单A 96（41改/55未改）、B 21（16改/5未改）复跑前后各对盘 **bad=0**；X独立复跑21条全 **EXIT=0**（foundation 54/0、user 112/0、pages 201/0、account-management-pages 26/0、auth/settings/customer-note 17/17/12/17、ledger-amendments 16/0、export 8/0、books 9/0、confirmation 16/0、statistics 15/0、ledger 46/0、cases 40/0+1旧DEFECT、features 25/0、consistency 27/0、account-lifecycle 15/0、membership-sync 18/0、customers 14/0、双selfcheck FAIL0/WARN1）；git diff --check=0。**R-V21-A01-01关闭**：X迁移JF-40/41、JU-02/03/62/94六条（判据未降；迁移前52/2、108/4 → 迁移后54/0、112/0）。B02两条after因X EOF空白修复更新（complete-v2 22535/f489a931…、confirm-v2 20960/a0441782…，已声明、B无返工）；A01 manifest内部4+1条为开工时点旧值（记录级）。边界映射113状态行全归属、未知来源0。**候选冻结提交 `3796e55` 已执行**（132文件，+8277/−2242；未推送、未部署）。**未执行**：C01-I、X01、云/索引/短信/迁移/造数/部署/真机。
- [x] **A02已签发（A02-ISSUE-20261014，待用户转交、A先交开工回执）**：A01/B02交回后前置满足，X核对依赖与文件互斥并落签发记录（本地未公开证据：`output/jade-v2-1/P00/A02-issue-20261014/report.md`）＋baseline（本地未公开证据：`output/jade-v2-1/P00/A02-issue-20261014/baseline.json`）。38路径=37现存+1待建（`tools/local-test/jade-v2-1/run-interaction-events.js`，在plannedNewFiles内）；与A01/B01/B02写入交集0/0/0；`run-all`与`tap-feedback`锁归A02、A01锁不在其面；依赖pins 33全MATCH、保护面774、HEAD=`89d4a00`。用户转交[A02任务书](../tasks/jade-v2-1/A02.md)给A；先复述、交开工回执，X核对后实施。**未授权**：部署/云写/真机/提交；X不自动发消息、不派代理；X01需待A02交回。
- [x] **A02开工回执核对通过，允许实施（A02-START-20261014）**：放行记录（本地未公开证据：`output/jade-v2-1/P00/A02-start-20261014/report.md`）。回执五件 **5/5 MATCH**；8项核对全过——38路径现值与工作区一致（37现存+1待建）、路径SHA `e114a5cc…` 复算一致、与A01/B01/B02交集0/0/0、工作区除76/77外**零漂移**（A未写任何文件）、26条用例（N18–N40/N54/N57/N58）各层全"未执行"、manifest内部哈希全对；复述（I04–08、API-L、单位、700/550/600金额基准、必保留）与任务书一致。A按任务书步骤1→8实施；`run-all --output-dir`为实施项、VIS-11缺口89/90保持可见；W/D未授权留未执行；交回即停、不续X01。
- [x] **A02交回并通过X接收复验（L层）（A02-RECEIVE-20261014）**：接收报告（本地未公开证据：`output/jade-v2-1/P00/A02-receive-20261014/report.md`）。材料6/6 MATCH；白名单38（17改/21未改）after逐条一致bad=0、**before与签发baseline 38/38一致**；工作区21条变化全归属（unexpected=0）。**X迁移两处**：run-pages 9条夹具（复现192/9→**201/0**）、selfcheck第四式`.actions.includes`（FAIL2→**0**）；P-199在途迁移**追认**。X独立复跑9条全绿（interaction 8/8、ledger-pages 19/19、coupon-pages 20/20、jade-user 112/0、run-all **30套827/0 bad=0**（exit1=VIS-11缺口by design）、双selfcheck FAIL0/WARN1、diff=0）。**X01覆盖事故**：A02早期无参run-all覆盖两份X01 JSON→X备份现场并从Git对象 `2f18f408` 二次恢复（74929B/`aa3898dd…`，与P00一致）；A02内已根治`--output-dir`。A无返工；三处知情项接受（done不开放终止/detailV2缺alertDebt·shop/无客户名）；run-jade-user模拟器夹具归下次W前待办。**候选冻结提交 `d827b2a` 已执行**（23文件，+2079/−166；含X空白修复1处run-interaction-events.js:631 47198→47197B/`e5c13e92…`；未推送、未部署）。**未执行**：W/D/CLOUD/R/C01-I/微信/真机/X01。
- [ ] **R1-04容量观察**：B01已交本地资格计数（3条中2 active/1来源替换revoked）及增长/隔离说明；真实文档大小、读成本和容量仍未测，X后续决定是否另设上限。当前无固定上限，不宣称已完成容量/滥用保障，不改变合法其他设备或已有安全限流。
- [ ] **X01：真机登录已成功（R1+全量部署证实）；待控制台配置REFERRAL_TOKEN_SECRET×3后重试员工列表；N16未完成**：报告（本地未公开证据：`output/jade-v2-1/X01/report.md`）｜部署记录（本地未公开证据：`output/jade-v2-1/X01/deploy-20261015/summary.md`）。真机复验（3）：**已登录进入客户页**（四导航在位）；员工列表报「服务暂未配置完成」→根因=`REFERRAL_TOKEN_SECRET` 未配（userList/agentCode/coupon 三函数；**B01 index-plan 部署前置漏项，X记档**）。**待用户控制台配置后重试**（无需换码/重部署；值见 env-setup/，勿入库）。种子175已落云复核（64/54/57）；N16未完成（已复原）。未完成：员工列表真机回执、完整D04、C01-I、提交。
- [ ] **C01-I及X收口**：整批独审、Android/iPhone和58项分层证据待实施后取得；旧X02-C2不覆盖V2.1。

本次重跑旧六套97/0；事件回放仍复现详情2次导航、终态长按1次错误调用。未重跑微信/真云/真机，未部署、迁移、提交或发布。下方X02为前轮历史记录，其尚存设备/发布闸门不因新计划自动关闭。
补充全量回归：25套742/0，但覆盖89/90缺VIS-11、汇总退出1，不算全通过。旧汇总器覆盖的两份X01 JSON已按开工SHA原样恢复，本次结果分开保留P00；A02须落实明确输出目录并处理覆盖证据，不放宽目标。双PS FAIL0/WARN1；Skill及元数据通过；详情看P00原始日志。

## 当前执行状态 · X02待微信/真机/真云验收，O1复审合并后续批次（2026-10-12）

- [x] **X02-F2前端定向修复／作者自检完成（用户“修”）**：X在本对话临时执行，生产仅入口、登录、账单JS/WXML、客户JS五文件；无凭证先走完整V2微信登录，未知/失败数值用“—”，失败时记一笔不遮重试。auth-pages17/0、foundation54/0、pages201/0，双PS FAIL=0/WARN=1；官方预览包863639 B。微信模拟器真实走入口→登录→绑定页。修复报告（本地未公开证据：`output/jade-v2-delivery/X02/entry-repair-20261012/report.md`）、新预览码（本地未公开证据：`output/jade-v2-delivery/X02/entry-repair-20261012/preview.jpg`）。本轮无独立C审，未提交、后端部署或迁移；不是手机业务通过。
- [x] **X02 login缺依赖已修（2026-10-12，用户明确授权）**：仅重部署`login`并启用`--remote-npm-install`，Updating首轮拒绝后一次重试成功。回下载源码3/3 MATCH，已含`wx-server-sdk 2.6.3`及`@cloudbase/node-sdk 2.9.1`；真云只读`resolveInvite`、`listStores`均transportSuccess=true/ok=true。官方自动化通道先超时，同实例附着后一次限时复核成功。修复报告（本地未公开证据：`output/jade-v2-delivery/X02/login-repair-20261012-002841/report.md`）；原诊断（本地未公开证据：`output/jade-v2-delivery/X02/runtime-login-20261012/diagnosis.json`）保留。未改生产源码、未部署其他函数，未主动执行账号映射写入。
- [x] **X02 ledgerList/oilRequest缺依赖已修（2026-10-12，用户明确授权）**：逐个重部署并启用远端安装，均在首轮Updating拒绝后仅重试一次成功。回下载6/6源码与基线及本地MATCH，均含wx-server-sdk 2.6.3及@cloudbase/node-sdk 2.9.1；真云旧接口ledgerList.overview、oilRequest.stats均transportSuccess=true/ok=true。userList.employeesV2空contextToken反例返回INVALID_PARAM。未改生产源码或部署其他函数；本轮无独立审查。修复报告（本地未公开证据：`output/jade-v2-delivery/X02/data-dependency-repair-20261012-004638/report.md`）。只关闭依赖故障，不关闭V2正例或手机页面验收。
- [x] **X02-F3单账号资格同步与云端参数兼容修复完成**：需求方明确同意后，X临时实现受限legacyOwnerSync；真云干跑候选1/冲突0/写0，execute新增1，重复写0。只读审计确认原账号/代理SHA匹配、旧admin仍启用，membership仍0。修正ledgerBook/ledgerList/statistics/userList对微信注入userInfo/tcbContext的误拒绝，权限声明与context校验不变。五函数已部署、源码3+18全匹配，真云12/12成功。专项28/0、带传输字段三套38/0、回归40/0+25/0+201/0、双PS FAIL0/WARN1。报告（本地未公开证据：`output/jade-v2-delivery/X02/owner-sync-20261012/report.md`）、新预览码（本地未公开证据：`output/jade-v2-delivery/X02/owner-sync-20261012/preview.jpg`）。无C独审、未发布；模拟器跳转自动化超时，不能称五页渲染通过。
- [x] **X02官方预览码已生成（2026-10-12）**：需求方确认有账号并要求提供预览码；本机 `wechatide.cmd -c Codex create_preview_qrcode` 可用，纠正此前仅查会话工具列表而判缺工具的结论。EXIT=0、success=true、包863247 B；二维码原件（本地未公开证据：`output/jade-v2-delivery/X02/preview-20261012-001433/preview.jpg`）47905 B／SHA256 `40680666a11d52c13212b1c29a274f7ad57f740ebf74f6d14140cccf227fd5cb`，470×470，与命令返回图片逐字节一致。执行摘要（本地未公开证据：`output/jade-v2-delivery/X02/preview-20261012-001433/result-summary.json`）。未使用auto_preview；扫码反馈、视觉量测、真云正例和索引后验仍未采集。
- [x] **X02二次预览码（2026-10-12 12:38，供手机复验）**：需求方选①手机复验后重出（上一枚00:14已超预览码有效窗口）。EXIT=0、success=true、包863639 B；二维码（本地未公开证据：`output/jade-v2-delivery/X02/preview-20261012-123852/preview.jpg`）48324 B／SHA256 `75D9ED76a594c8781912899e43e3cc4bbd3d3b7bfd152056fb78939cb232e821`，470×470；四输入（project.config.json/app.json/utils/config.js/run-vis11.js）执行前后MATCH=True。摘要（本地未公开证据：`output/jade-v2-delivery/X02/preview-20261012-123852/result-summary.json`）。未用auto_preview；扫码与手机反馈待用户回报后另记。
- [x] 需求方「开」后执行 X02 离线段：报告（本地未公开证据：`output/jade-v2-delivery/X02/report.md`）。VIS-11(a)素材/源码语义与(b)示意码反例：29/0；41注册路由、96 PNG、25条件引用素材；客户备忘17/0、设置12/0；双PS自检FAIL=0/WARN=1；迁移/聚合合成干跑写库0。没有生产改动、提交、部署或发布。
- [x] **X02-F1的A实现／X代码复验**：[X02 §14](../tasks/jade-v2/X02.md)、X复验报告（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/report.md`）。两文件恰好四处修改，导航22px；29件A交付MATCH、723个非目标受跟踪文件未变、六只读依赖与23件旧证据未变。A红证52/2仅JF-43/JF-44；X独立复跑54/0＋199/0＋29/0，assert200/strictEqual106不减。A停止、两文件写锁解除；仅关闭原24px源码偏差，不关闭视觉整项。
- [x] **X02-F1/VIS-11独立C审查已交回，技术结论接收**：X核验（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1/report.md`）。502/502冻结输入MATCH，C三份VIS-11 JSON与X-F1逐字节相同；实际foundation54/0、pages199/0且A/X/C用例集合相同。F1-L关闭，VIS-11(a)(b)仅L层声明范围通过；(c)BLOCKED，整体INCOMPLETE。X本次核证据，未重复执行测试。
- [x] **C两处交付勘误通过，独立复审附件关闭**：[X02 §17](../tasks/jade-v2/X02.md)、关闭报告（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1-close/report.md`）。最终三文件指纹MATCH，report为11322 B／8acebb32…，清单7/7；pages199、foundation54，A/X/C集合一致；冻结502/502、九份原始证据未变，C仅改三份授权文档。X未重跑测试或改C产物。R1/R2关闭，C停止，无新任务；VIS-11整项、完整视觉和X02整包仍未完成。
- [x] **X02-O1已实现并经X作者自检**：[执行记录](../tasks/jade-v2/X02.md)、报告（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/report.md`）。仅X验收器动态status与备注；当前22px显示源码匹配、仍需运行时量测。旧六输入探针1/5复现，新6/0；原VIS-11 29/0不减，双PS FAIL=0/WARN=1。89份历史证据及生产源码未变。旧C-F1关闭状态保留，新器具不冒用旧C审。
- [ ] **O1尚未独审，合并下一批既有C复审，不单独派发**：2026-10-12纠正复审拆分过细；撤回原“现在转交C-O1”的安排，[X02 §19](../tasks/jade-v2/X02.md)仅留档。O1已完成X针对性自检，不阻塞继续收集微信/真机/真云证据；待后续实质改动或新验收证据形成批次，再一并审查。历史冻结清单保留，不能据其READY字样自行开工；当前没有新增A/B/C任务，也不把O1标成已独审。
- [ ] **X02手机复验及其余云/设备证据**：本轮同一微信账号已能正常获得owner/admin/原代理上下文，账本/账单/订单/员工/金额及客户统计共12个真实接口成功。用户须扫码后选“以老板身份进入”，复验账单、订单、统计、客户、我的账本显示真实数据或正常空态。模拟器跳转调用超时，未取得五页运行时通过；修复后手机反馈、手机与本机账号标识对照、Android/iPhone机型/OS/微信/基础库、四宽/大字/读屏/键盘/图表拖动、真实代理码扫码仍未采集。设备矩阵59项不据接口成功自动关闭，索引全面后验未完成。
- [ ] **X02视觉实测/发布准备**：新预览已生成；F1普通/cover底栏、浅深返回22px实际节点量测仍缺。只完成本轮5函数云回下载，未完成全量云回退复验；支付/短信/批量迁移保持原闸门，本次仅1条老板资格为明确授权例外。VIS-11整体、完整视觉及X02整包未通过；不自动新增任务、提交或发布。
- [x] **X02-F4：统计页 RETRYABLE 根因定位、修复与部署验证（2026-10-12）**：根因＝聚合 refresh 回写读回 meta 携带 `_id`，`@cloudbase/database` 的 `set()` 拒收（'不能更新_id的值'）→ catch-all RETRYABLE（首读 rebuild 无 `_id` 故 10:18 成功；数据未变已离线复算）。修复＝`cloudfunctions/statistics/index.js` refresh 前 `delete refreshed._id`。**已部署（一次成功，5文件/23.0KB）＋回读 5/5 逐字节 MATCH＋真云正例 moneyOverview/customerOverview 双 PASS（部署前 RETRYABLE）＋computedAtMs 10:18:14→13:03:20 回写持久化**。离线全矩阵 25 套件绿＋双 PS FAIL=0/WARN=1；顺带迁移三处旧期望（JS-31／R1-P02／JU-03）。剩余：手机端重开预览版复测统计页（前端未改、无需换包）；未提交。诊断（本地未公开证据：`output/jade-v2-delivery/X02/phone-feedback-20261012-1242/diagnosis.md`）｜闭环（本地未公开证据：`output/jade-v2-delivery/X02/statistics-fix-20261012/closure.md`）
- [x] **X02 真云读面补扫（2026-10-12）**：owner 上下文 **16/16 核心读动作真云正例 PASS**（getContext／ledgerBook.list／ledgerList overview·annualOverview·list／oilRequest list·stats／userList employeesV2·customersV2·customerDetailV2／statistics customerRanking·customerDetail／tenantSettings.get），顺带侧证索引未退化。信息性：staffNote.list NOT_FOUND、coupon.listMine FORBIDDEN（本账号身份不适用）；**`listMine` 正例仍缺**——user 身份可切换但不下发 contextToken（需真实 user 账号）。报告（本地未公开证据：`output/jade-v2-delivery/X02/read-sweep-20261012/report.md`）；未提交。
- [x] **冻结提交（2026-10-12）**：X02 候选冻结＝**`b30fb5c`**（27 文件，+1442/−63；定向 add，排除 `tmp/`／`output/`／`docs/design-preview/`；含 `cloudfunctions/legacyOwnerSync` 与三个新器具入库）。覆盖 F1 22px＋C-F1/O1、F2 入口/登录修复、F3 owner-sync＋传输兼容（已部署）、统计 refresh `_id` 修复（已部署验证）、runner 迁移三处、read-sweep 与文档同步。未推远端。
- [ ] **F1 W层量测通道受阻（2026-10-12）**：试官方 `simulator_open_page`＋`automation_evaluate`／直连 automator：页面可打开，但 evaluate 注入 `getApp()` 不可得、量测 evaluate 超时（与昨夜同类墙）——按纪律停手；22px 运行时宽高待真机。尝试记录（本地未公开证据：`output/jade-v2-delivery/X02/f1-wmeasure-20261012/attempt.md`）
- [x] **手机复验·统计页通过（2026-10-12）**：用户重开预览版复测统计页＝**正常**（F4 修复的真机侧确认；客户页此前亦正常）。设备信息（机型/OS/微信版本）与四宽/大字/读屏/键盘/扫码仍缺。
- [x] **X02-C2 合并复审批次已签发（2026-10-12）**：[X02 §24](../tasks/jade-v2/X02.md)＋[候选清单](../tasks/jade-v2-candidate-x02.json)（baseline `b6f342d`→候选 `b30fb5c`；30 项＝23 源码/工具＋7 docs，reviewInputs 26 全解析）。范围＝F2／F3／F4／O1＋三处迁移；C 唯一写 `output/jade-v2-delivery/X02/C2/`；**待需求方转交 C**。
- [x] **X02-C2 已收口（2026-10-13）**：C 交回 **0 阻断**（1 轻微 F-01／3 记录级）；X 复核 C 四件 4/4＋清单内 28 条 28/28 MATCH；X 独立复跑六套必跑逐项相符（15/0、49/0、66/0、112/0、201/0、29/0 c=BLOCKED）＋附加（foundation 12/0、owner-sync 28/0、identity 9/0/0）；候选 **49 pins drift=0**；**F4 判别力 X 独立复现与 C 逐字一致**（orig `SET_REJECTS=0/48/79`＋15/0；mutant `17/44/69`＋PASS=7 FAIL=8）。**候选冻结随分诊结束，后续变更按新 revision**。报告（本地未公开证据：`output/jade-v2-delivery/X02/C2/report.md`）
- [ ] **X 工具待办（F-02 采纳）**：`run-statistics` 增 refresh 分支回归（断言 `set()` 入参不含 `_id`，或固定 TTL 制造超窗），防结构性零覆盖复发。
- [ ] **观察项（F-01 接受，不返修）**：`legacyOwnerSync` 缺记录哨兵匹配的是离线替身文案；真 SDK 在 `throwOnNotFound:false`（含事务句柄）下不抛、哨兵不可达。一次性工具、真云路径已实证；任何再部署该函数时顺手改为字符串形态或删除。

## 当前执行入口 · JADE-V2.0 正式规范、Skill与数值PDF（2026-10-09）

需求方已要求将确认方案更新为MD/Skill及详细任务/验收PDF。本阶段交付“规范包＋可执行任务规划＋数值化视觉验收材料”，不实施生产，不改真实权限，不宣称新功能上线。

- [x] 上阶段现状复验留档：报告（本地未公开证据：`output/jade-v2-preview/acceptance-report.md`）。双PS FAIL=0/WARN=1、六专项319通过为上阶段结果；48源码/15截图指纹与301阶段属于既有证据，本次没有重跑微信或云端。
- [x] 更新[三份核心规范及六份明细](ui-redesign/v2/README.md)、两个项目Skill与协作入口。当前标准JADE-V2.0；旧文原件在output/jade-v2-spec/before，不覆盖历史责任。
- [x] 新增[21包十项任务书](../tasks/jade-v2/README.md)、[44页入口映射](ui-redesign/v2/page-catalog.md)、[90项具名数值验收](ui-redesign/v2/numeric-acceptance.md)，权限/金额/字段/步骤/文件/停止条件逐项落盘。
- [x] 数值与视觉PDF（本地未公开证据：`output/pdf/luchuang-jade-v2-delivery-and-numeric-acceptance.pdf`）：346页、67场景、117原始分屏，中文可搜索，附任务/页面/用例/量测JSON。文档1114项、PDF1010项检查全部通过；逐文件字节/SHA见交付清单（本地未公开证据：`output/jade-v2-spec/delivery-manifest.md`）。
- [x] 585个既有受保护文件指纹一致，越界新增0；原预览SHA不变；原品牌字体13px/500不改。本轮未提交、部署、发布或自动派发；仅作者自检，无C独审。
- [x] **X00 已完成**（2026-10-09，需求方授权后）：90 用例 ID 唯一、44 页唯一、**585 受保护文件 585/585 MATCH 0 漂移**、10 个现役云函数动作对照、21 包文件锁矩阵（25 条共享路径）；冻结 [X00-F1—F5](ui-redesign/v2/api-contracts.md)（基线/信封/认证安全门限/索引/复审）＋[IMPL-07 签发矩阵](ui-redesign/v2/implementation-plan.md)。产出 `output/jade-v2-delivery/X00/{report.md, changed-files.json, test-results.json, checks.log, file-lock-matrix.log}`。**未改生产代码、未部署、未提交、未创建云索引、未发短信/支付。**
- [x] **包级开工基线已签发**（X00 附件）：baseline-A01.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A01.json`） 6642B/`7491b315…`（28 条既有指纹含 `styles/jade.wxss` 36917B/`1bf48ff7…`＋4 条拟新增）、baseline-B01.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B01.json`） 2365B/`d0eebe69…`（10 条全拟新增）；原始指纹 pkg-baseline-raw.log（本地未公开证据：`output/jade-v2-delivery/X00/pkg-baseline-raw.log`） 3741B/`ad5490d5…`。**口径＝沿用 `output/jade-v2-spec/baseline.json`（585/585 MATCH）＋X00-F1，按当前工作区冻结，不按 HEAD 还原。**
- [x] **A01／B01 复述已核对通过并发放开工回执**（2026-10-09）：A01 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A01-start.md`）（基线 28 既有＋4 拟新增裁定、8 条 NUM 原文、5 条追加约束）、B01 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B01-start.md`）（四点裁定：动作面仅 `getContext`／PBKDF2 ≥100k 且 ≤250ms 则提 600k／干跑只用合成夹具＋静态盘点／按当前工作区实施；SEC-03 的 note 子句记 BLOCKED）。两条线可开工。
- [x] **B01 已交回并通过 X 复验（代码/离线层）**：10 白名单逐字节 MATCH、585 受保护 **0 漂移**、白名单外锚点 8/8；X 独立复跑 `run-identity` **PASS=8/FAIL=0/BLOCKED=1**、干跑 `writeOperations=0/mergeActions=0`、consistency 27/0、cases 40/0（＋1 旧 DEFECT）、features 25/0、pages 199/0、双 selfcheck FAIL=0/WARN=1、diff-check 0；PBKDF2 600k 实测 83–89ms → 默认 **600,000**。X 复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B01.md`）｜SEC-03 的 note 子句按回执记 **BLOCKED（依赖 B04）**。
- [x] **R-JV2-B01-01 采纳** → 新增 **X00-F6 服务端专用集合登记**（[api-contracts.md](ui-redesign/v2/api-contracts.md)）：`COLLECTION_*` 仍须与客户端 `CONFIG.COLLECTION` 全等；服务端专用集合走 `V2_COLLECTIONS` 并登记，后续 B 包**未登记不得建集合/索引**。
- [x] **C00 可签发**（依赖 B01 交回＋X 复验通过 ✓）：C00 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-C00-start.md`）（含 B01 十件指纹、4 条 NUM 原文、审查要点与 BLOCKED 边界）。B02 待 C00 出报告且 X 确认无阻断后才可签。
- [x] **C00 已交回并通过 X 接收分诊**：六件逐字节 MATCH；**B01 十件 0 变化**、585 受保护 0 漂移（C 未改作者代码/规范）。裁定：**无阻断 B02**；分诊表（本地未公开证据：`output/jade-v2-delivery/X00/triage-C00.md`）——F1（finance 缺 `members.assign`）→ 改代码；**F2（note 原样透传）／F3（`maskRef` 48bit 可还原）／F5（计数恒真）＝高/证据缺陷，MIG 前必须修**；F4 补保留字段；F6 旧数据索引实测＝MIG 授权前置；C 环境 selfcheck 阻塞记观察项（X 侧复核仍 FAIL=0/WARN=1）。caseId 口径采用：SEC-01 未验证／SEC-03 PARTIAL_BLOCKED／SEC-07 分层／AUTH-06 PASS 附条件。
- [x] **B02 可签发**：回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B02-start.md`）＋baseline-B02.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B02.json`） 4815B/`efc44ff3…`（23 条＝7 既有＋16 拟新增；X 白名单增补 `tools/jade-v2-migration-dryrun.js`）；附 **B02-A1…A5**（finance 能力、note 白名单化＋敏感扫描、maskRef 改密钥 HMAC≥64bit、保留字段补 `identity/authVersion`、计数改双来源）。**A2/A3/A5 未完成且 X 未复验前不得申请真实 MIG 授权。**
- [x] **A01 已交回并通过 X 复验（代码/离线层）**：四件 4/4 MATCH；白名单恰好 **5 改＋1 新**、**白名单外 557/557 零漂移**；`run-foundation` **12/12**、cases 40/0（＋1 旧 DEFECT）、features 25/0；三条旧口径断言（P-42／JF-18／JF-22）与 DEC-01 财务四导航互斥 → **X 已按 V2 迁移**（`run-pages.js` 463674/`e4471878…`、`run-jade-foundation.js` 32763/`ab94f882…`），迁移后 **run-pages 199/0、run-jade-foundation 54/0、双 selfcheck FAIL=0/WARN=1、diff-check 0**；原失败证据保留。A01 复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A01.md`）
- [x] **B02 §10 上报已裁定（①）**：开通事务的 work 账本＝**补登记 `ledger_books` 到 X00-F6**（引入包：B02 初始化 work 行／B05 完整动作），**不引入 `tenants` 集合**（租户＝`tenant_id` 字符串＋`tenant_settings`）；`bookId='work:'+tenantId` 确定性 ID；work 行与未用码/资格/公开码/老板资格/消费码状态**同一原子单元**；公开码若写 `agent_codes` 只写本事务新建行、冲突即停报。裁定全文（本地未公开证据：`output/jade-v2-delivery/X00/ruling-B02-ledger-books.md`）。**批准并行开工**（authAccount 11 动作＋B02-A1…A5＋login＋tenantSettings＋run-auth＋本裁定口径的 activationService）。
- [x] **B02 已交回并通过 X 复验（除 1 处阻断）**：三件 3/3 MATCH；白名单 23 条＝**2 未变＋5 改＋16 新建、0 缺**；**B01 非本包文件零改动**；四份 `context-v2.js` 同字节；`run-activation` **6/0**、`run-identity` **8/0/1BLOCKED**、干跑 `allPass`＋写 0（CLI **40/40 全绿**）、cases 40/0＋1 旧 DEFECT、features 25/0、pages 199/0、双 selfcheck FAIL=0/WARN=1、diff-check 0；A1/A3/A4/A5 代码点与断言在位。B02 复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B02.md`）
- [x] **R-JV2-B02-01 已关闭（X 复验通过 2026-10-10）**：B 交最小修订两件 `account-map.js` 11375/`feaf32c7…`＋`run-auth.js` 40078/`09144e11…`（掩码匹配前剔除 `h#<hex16>`＋A2 固定键 `b02-a2-scan-key`，原断言未放宽）。X 独立复跑 **50/50 EXIT=0、每轮 15/15、B02-A2 行 50 次逐字节一致**；独立探针 2000 随机掩码引用 **0 假阳性**、真实手机/证件/邮箱/长数字仍全拒；全套件重跑全绿（activation 6/0、identity 8/0/1BLOCKED、干跑 allPass/写0、cases 40/0＋1旧DEFECT、features 25/0、pages 199/0、双 selfcheck FAIL=0/WARN=1 同字节、diff-check 0）。**A2/A3/A5 → 原 MIG 前置在该轴满足；真实 MIG/集合/索引仍须单独授权。**残余面（`h#`＋真实 16 位数字串会被豁免）留 C01/X01。修订复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B02-rev1.md`）
- [x] **A02/B03 已签发（2026-10-10）**：A02 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A02-start.md`）＋baseline-A02.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A02.json`） 6261B/`24d575fb…`（34＝2既有＋32新增）；B03 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B03-start.md`）＋baseline-B03.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B03.json`） 3016B/`d2c42087…`（14＝4既有＋10新增）。由用户转交对应独立对话；开工前先按 COORD-03 复述、X 核对后实施。
- [x] **A02/B03 复述已由 X 核对通过（2026-10-10）**：A02 确认（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A02-start-addendum.md`）（无新增裁定，回执 D1—D7 生效）；B03 补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B03-start-addendum.md`）（四项裁定：API-03 原名落点 userList 7＋agentCode `referralCode`/bind 扩展、manager＝admin＋finance 逐动作、`pinyin-pro@3.29.5` 精确 pin＋离线注入 romanizer、`REFERRAL_TOKEN_SECRET` 环境变量＋HMAC 冻结）。两线可按各自步骤 1→ 开工；SEC-05 客户端缓存归 A 线、跨代理审批只做回归。
- [x] **A02 交回 · X 接收复验（2026-10-10）**：三件 3/3、31/31 after、14/14 caseId、`run-auth-pages` 14/0、24 路由无悬空；585 漂移归因复算与 A 自报 6 条逐条一致。X 已迁移 P-04／JF-47／SEC-03f（`run-pages` 463823/`c7fc5ac9…`、`run-jade-foundation` 32779/`1387b7f4…`、`run-identity` 23584/`8b7a1b50…`＋修正案 2060/`35934ee5…`）。**唯一未闭：`utils/config.js` registeredPages 17→24 → 已签发 A02 补充授权（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A02-supplement-01.md`） 2292/`6415a600…`**，待 A 补充交回。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A02.md`）
- [x] **B03 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、23/23、baseline 14 对盘、六副本同字节、`pinyin-pro@3.29.5` 精确 pin、runner 14/0、10/10 caseId；跨线 P-04／SEC-03f 由 X 迁移关闭，JF-47 余项归 A02 config 补充；迁移后全套件绿（pages 199/0、identity 8/0/1BLOCKED、双 selfcheck FAIL=0/WARN=1、diff 0）。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B03.md`）。**B04（依赖 B02）／B05（依赖 B03）可签发**；A03 待 A02 补充＋B04。
- [x] **A02 补充 01 交回 · X 复验通过 → A02 关闭（2026-10-10）**：`utils/config.js` 26085/`8adf14a0…`（diff 仅 +7 路由＋2 注释行；既有 17 条与 NAV 其他字段零改动）；两表 24=24；7 条命令 EXIT=0（双 selfcheck FAIL=0/WARN=1 同字节、pages 199/0、jade-foundation **54/0**、foundation 12/12、auth-pages 14/0、jade-user 112/0）；补充件 `supplement-01.md` 4232/`d57ff47e…`。复验 §7（本地未公开证据：`output/jade-v2-delivery/X00/review-A02.md`）。**A03 前置＝A02 ✓＋B03 ✓＋B04（待签发）；B04/B05 可签发。**
- [x] **B04/B05 已签发（2026-10-10）**：B04 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B04-start.md`）＋baseline-B04.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B04.json`） 2042B/`1089e915…`（9 全拟新增）；B05 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B05-start.md`）＋baseline-B05.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B05.json`） 3513B/`ceee9f75…`（17＝2既有＋15新增）；两包白名单零重叠。X00-F6 追加登记 `staff_notes`（B04）与 `export_jobs`（B05）；B05 冻结 `exceljs@4.4.0` 精确 pin（不装库）。**先 B04 交回，再开 B05**；A03 仍待 B04。
- [x] **B04 复述已由 X 核对通过（2026-10-10）**：补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B04-start-addendum.md`） 四项裁定——①非可见对象统一 `NOT_FOUND`（身份层错仍 CONTEXT_EXPIRED/UNAUTHORIZED）②排序 `isPinned desc→updatedAt desc→noteId asc`＋keyset 游标绑定 owner/tenant/query ③`ownerAccountId=accounts._id` 服务端上下文、变岗/转租户即时拒绝 ④空标题取正文首行截 50 码点、excerpt 前 100 码点原文。**B04 可开工；B05 排队**。
- [x] **B04 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、19/19（6 源＋13 日志）、baseline 9/9 兑现、`run-notes` 10/0、caseId 7/7；**SEC-03g 由 X 迁移为真探针闭环**——`run-identity` **9/0/0**（平台/财务/老板 6 次读他人 note 全 `NOT_FOUND`、0 成功、无正文；迁移件 27050/`0cfe47ef…`，不读 B 结果文件）；全套件回归绿（cases 40/0＋1旧DEFECT、features 25/0、pages 199/0、auth 15/0、activation 6/0、customers 14/0、干跑写 0）＋双 selfcheck FAIL=0/WARN=1＋diff 0。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B04.md`）。**B05 可复述开工；A03 前置（A02✓＋B03✓＋B04✓）已满足，可签发。**
- [x] **B05／A03 均已签发（2026-10-10）**：B05 回执/基线在 B04 落地后复核 **drift=0**（receipt 7317/`5cec1b94…`、baseline 3513/`ceee9f75…`，17＝2既有＋15新增）；A03 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A03-start.md`）＋baseline-A03.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A03.json`） **8084B/`390c842e…`**（41＝17既有＋24新增；X 白名单增补 `utils/config.js` 两表同步 24→29）。A03 与 B05 **白名单零重叠、可并行**；各线先按 COORD-03 复述、X 核对后实施。
- [x] **A03／B05 复述已由 X 核对通过（2026-10-10）**：A03 确认（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A03-start-addendum.md`）（41/41 复核、SEC-03f 由 X 出 amendment-02 续链、并发归因重申）；B05 补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B05-start-addendum.md`） 六项裁定——V2 分流／bookId 语义（虚拟 work 条目）／金额双写十进制精确／BOOK-03 不扩围／`export_jobs` 单活令牌＋TOKEN_EXPIRED／离线 xlsx 模型证据粒度。两线可开工（并行）。
- [x] **A03 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、34/34、baseline 41 bad=0、日志 30/30、caseId 16/16；18 条旧断言全部由 X 迁移（`run-pages` 464829/`45c6a89c…`、`run-jade-user` 232301/`3c86e927…`、`jade-v2/run-foundation` 31350/`252e88e2…`、`jade-v2/run-auth-pages` 28281/`a85f0624…`、`jade-v2/run-identity` 27682/`39c1e6c9…`＋修正案 02 2266/`d37b1316…`）；迁移后全套件绿（pages 199/0、identity 9/0/0、双 selfcheck FAIL=0/WARN=1、diff 0）。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A03.md`）。**A04 待 B06/B07；B06 可签发。**
- [x] **B05 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、31/31、baseline 17 bad=0、13/13、十份 context-v2 全等、`exceljs@4.4.0` 精确 pin（未装库）；`run-books` 9/0＋`run-export` 7/0；跨线红点随 A03 迁移归零。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B05.md`）。**B06（依赖 B03＋B05）可签发。**
- [x] **B06 已签发（2026-10-10）**：回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B06-start.md`）＋baseline-B06.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B06.json`） **2790B/`46cc4007…`**（13＝2 既有 `oilRequest` 两件＋11 拟新增）；F6 追加登记 `coupon_batches`／`coupons`／`coupon_events`；`jobId=batchId`、核销/附属账归 B07、零云写。由用户转交 B 对话；先复述、X 核对后实施。
- [x] **B06 复述已由 X 核对通过（2026-10-10）**：补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B06-start-addendum.md`） 六项裁定——确定性 couponId（`c_`+128bit）／`COUPON_FACE_EXCEEDS_ORDER`＋remaining 不落账＋litre 可预留／事件 append-only＋确定性幂等键／jobStatus 四态＋errors 截断 100／selection 复用＋同租户复核／updateStatus V2 分流＋释放同事务。**B06 可开工**；B07 待 B06 交回。
- [x] **B06 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、26/26（10 源/工具/夹具＋16 日志）、baseline 13 bad=0、caseId 9/9；`run-coupon-reservation` **11/0**（9 caseId＋EVT/CTX，12 份 context-v2 全等）；全量回归绿（pages 199/0、identity 9/0/0、双 selfcheck FAIL=0/WARN=1、diff 0）。七处修复读码核对无越界：expired 事件跟释放目标、version 每次状态变更 +1（**B07 核销须延续**）、无 redeem/ledger 写入。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B06.md`）。**B07（依赖 B05＋B06）可签发。**
- [x] **B07 已签发（2026-10-10）**：回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B07-start.md`）＋baseline-B07.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B07.json`） **4882B/`c2468182…`**（23＝15 既有＋8 拟新增；context-v2 加到 13 份）。冻结：原子确认（主/核销/附属/幂等同一事务、`coupon-expense:<recordId>`、失败 0/0/0/0→重试 1 组）、券面服务端只读、version 每次状态变更 +1（redeem 延续）、纸券证据四拒绝、回款不重消、已确认券单拆删未定则阻断。由用户转交 B 对话；先复述、X 核对后实施。
- [x] **B07 复述已由 X 核对通过（2026-10-10）**：补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B07-start-addendum.md`） 两点裁定——①version 按「每次变更 +1」动态实现（示例 4 非固定值、禁硬编码）；②纸券云绑定＋真云原子性＝部署前置（离线注入缝证 0/0/0/0→1 组，报告分层）。精化：返回形态／券附属行字段／核销只在 confirmRecordV2 事务内。**B07 可开工**；B08/A04 待 B07 交回。
- [x] **B07 交回 · X 复验通过（代码/离线层，2026-10-10）**：三件 3/3、37/37、baseline 23 bad=0、caseId 14/14；`run-confirmation` **15/0**（14 caseId＋B07-CTX，13 份 context-v2 全等）；全量回归绿（coupon 11/0、books 9/0、export 7/0、notes 10/0、customers 14/0、identity 9/0/0、pages 199/0、双 selfcheck FAIL=0/WARN=1、diff 0）。§6 三口径读码＋实测双证：V2 时间统一 Date（B06 回归无回退）、CAS 双错误码、入账＝实收＋券＋附属支出单列。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B07.md`）。**B08（依赖 B07＋B03）与 A04（依赖 A03＋B06＋B07）均可签发。**
- [x] **B08／A04 均已签发（2026-10-10）**：B08 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B08-start.md`）＋baseline-B08.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-B08.json`） **2470B/`3df167ab…`**（11＝2 既有＋9 新）；F6 追加 `stat_aggregates`／`customer_contributions`／`aggregation_jobs`。A04 回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A04-start.md`）＋baseline-A04.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A04.json`） **8987B/`c57d4432…`**（46＝26 既有＋20 新；X 白名单增补 `utils/config.js` 两表 29→33）。两包零重叠、可并行；各线先复述、X 核对后实施。
- [x] **A04／B08 复述已由 X 核对通过（2026-10-10）**：A04 确认（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A04-start-addendum.md`）（26/26＋20/20 复核；两表 29→33 只追加；完成时不显示已核销）；B08 补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B08-start-addendum.md`） 两点裁定——①旧路径 schemaVersion:2 分流、旧信封/动作逐字节保留；②SEC-04 限统计侧（sales 仅本人详情；概览 FORBIDDEN；导出属 B05）。两线可开工（并行）。
- [x] **A04 §10 上报已裁定（路径①）＋R-JV2-A04-01 已签发（2026-10-11）**：读链缺口经 X 读码确认（doc 已持久化、缺在投影层）。[任务书](../tasks/jade-v2/R-JV2-A04-01.md)＋回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-R-JV2-A04-01-start.md`）＋baseline（本地未公开证据：`output/jade-v2-delivery/X00/baseline-R-JV2-A04-01.json`） 1571B/`1762a026…`（6＝4 既有＋2 新）：B 线**只增投影**（订单读面 6 字段＋待确认读面 4 字段），旧信封/写链零改；A04 待本补丁交回后继续。
- [x] **B08 包内复验通过（2026-10-11）**：三件 3/3、28/28、baseline 11 bad=0、caseId 14/14、`run-statistics` **15/0**（14 份 context-v2 全等）；X 已迁移 P-21（run-pages 199/0）与 run-jade-stats JS-31/33-37（49/0）；`aggregation_jobs` 撤销登记。**唯一跨线＝SEC-03f 待 A04 交回出 amendment-03**；B08 不返修。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B08.md`）
- [x] **R-JV2-A04-01 复述已由 X 核对通过（2026-10-11）**：补充回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-R-JV2-A04-01-start-addendum.md`）——命名 `B06-READ`/`B07-READ`；旧行 `couponState=null`（`'none'` 只写新单）；显式 0 保留；六字段进基础投影且不带内部字段；yuan/litre/旧行三向断言。**B 可开工**；交回后 A04 续作。
- [x] **R-JV2-A04-01 停写请示已裁定（选 A，2026-10-11）**：裁定书（本地未公开证据：`output/jade-v2-delivery/X00/ruling-R-JV2-A04-01-01.md`）——`B06-READ` 改为「`list` 运行时三向＋同投影函数代码级断言＋`listMine` 参数约束」；`listMine` happy-path 回读＝部署前置（真云 `_.in`/BSON 跨型）；**不改 mock-cloud.js**。B 可继续收尾。
- [ ] **工具待办（X 线）**：`tools/local-test/mock-cloud.js` 缺字段级 `__in` 与 BSON 跨型忠实比较（Date/number），导致 `listMine` happy-path 离线取证受限；登记为后续 X 工具包（改动会波及全仓库套件，单独评估）。
- [x] **R-JV2-A04-01 交回 · X 复验通过（2026-10-11）**：产出 2/2（report 8325/`c51211cb…`、test-results 4698/`a3a62de6…`）；4 源按 baseline 纯增；`mock-cloud.js` 与 X00 基线 hash MATCH（未改）；`run-coupon-reservation` **12/0**（B06-READ 三段式）＋`run-confirmation` **16/0**（B07-READ）；全量回归绿（pages 199/0、jade-stats 49/0、statistics 15/0、双 selfcheck FAIL=0/WARN=1、diff 0）。`listMine` happy-path＝部署前置（已披露）。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-R-JV2-A04-01.md`）。**A04 即续作阻塞项。**
- [x] **A04 交回 · X 接收复验（包内通过，2026-10-11）**：三件 3/3（report 14488/`e9b8eeff…`、changed 16094/`17bbb7ca…`、results 19074/`16ea123d…`）；changed 35/35（18 改＋17 新）、log 14/14、未改 8/8、baseline 46 bad=0、两表 33=33；`run-coupon-pages` **18/0**；全量回归绿（pages 199/0、jade-user 112/0、identity 9/0/0、coupon-pages 18/0、双 selfcheck FAIL=0/WARN=1、diff 0）。**amendment-03**（2353/`2de2370e…`）与 5 条 runner 迁移（P-27/79/126、JU-09/11）在 08:21-08:22 落盘、A04 报告未署名——X 逐项复核内容符合裁定并采纳。**未关闭原因**：JH-15 两处 `.length` 待微补丁。补充授权（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A04-supplement-01.md`）
- [x] **B08 已关闭（2026-10-11）**：SEC-03f 随 amendment-03 续链复跑关闭（`aaf4b4e9…`→`e6800766…`＋33 路由全表；identity **9/0/0**）；B08 包内 + 跨线全部绿，无返修。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-B08.md`）
- [x] **A04 补充 01 交回 · X 复验通过 → A04 关闭（2026-10-11）**：三件套＋runner **4/4 MATCH**（report 16576/`2a2a0228…`、changed 18312/`c906f278…`、results 23711/`58b7cab8…`、runner 47924/`a6467349…`）；两处 `.length` 归零实况核实＋`F-JH15-01/02` 两态证据；迁移前复现与交回一致（pages 198/1、jade-user 110/2）→ **X 迁移 3 条**（P-160／JU-87／JU-102，意图保留＋反向禁止旧串；`run-pages` 466099/`087684de…`、`run-jade-user` 232996/`78aca060…`）→ 复跑 pages **199/0**、jade-user **112/0**、coupon-pages **20/20**、cases 40/0＋1旧DEFECT、features 25/0、双 selfcheck FAIL=0/WARN=1、diff 0。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A04.md`）
- [x] **A05 已签发（2026-10-11）**：回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A05-start.md`）＋baseline-A05.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A05.json`） **4486B/`ca949693…`**（23＝11 既有＋12 拟新增）；X 白名单增补 `utils/config.js`（两表 33→35，只许追加，JF-47 守卫）；16 caseId（VIS-04/06/07/08、BOOK-01…06、EXP-01…06）。依赖 A04✓＋B05✓＋B07✓ 满足；用户转交后先复述、X 核对后实施；不触 cloudfunctions。
- [x] **B02 复述核对通过并发放补充回执**：receipt-B02-start-addendum.md（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B02-start-addendum.md`） 四点裁定——①**批准登记 4 个服务端专用集合**（`auth_challenges`/`activation_codes`/`auth_throttle`/`request_keys`，已写入 X00-F6；`request_keys` 须提交 TTL/清理策略；仍不授权建集合/索引）②`context-v2.js` 四份**逐字节一致**＋run-auth 断言 SHA 全等 ③未开通 owner 只拿**基础账号上下文**（无 tenant/role、capabilities=[]、TTL≤10min），业务动作一律 FORBIDDEN ④**写动作一律要求 `clientRequestId`**（含 `sendCode`/`switchIdentity`/`logout`；`sendCode` 同键重放不重复发）。
- [x] **A05 交回 · X 复验通过（代码/离线层，2026-10-11）**：接收 5/5 MATCH（report 15457/`b7b014ca…`、changed 12535/`35be4b7e…`、results 19520/`af92cb35…`、runner 43127/`81519bc6…`、A05.md 6308/`ab03f9f9…`）；白名单 23/23＋未改 3/3＋日志 15/15＋基线 11 条交叉＝**BAD=0**；app.json/config 两表 35 同序全等、cloudfunctions 零触碰。迁移前复现＝A 交回（pages 197/2＝P-86/P-87；identity 8/1＝SEC-03f；双 selfcheck FAIL=2/WARN=1）。**X 迁移/签件 3 件**：①P-86/P-87 改 V2 载荷（`amountCents`＋`schemaVersion:2`＋`clientRequestId`，旧元字段反向禁止）→ `run-pages.js` **467148/`e5357bdc…`**、pages **199/0**；②**amendment-04** **2249/`c92abbaa…`**（`e6800766…`→`c0601a29…`＋35 路由全表）→ identity **9/0/0**；③selfcheck 第 11 项扫描器（允许守卫＋白名单数组计入实现证据；ASCII-only）→ **20730/`190cbf2c…`**、双解释器 FAIL=0/WARN=1（日志逐字节相同）。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A05.md`）｜裁定（本地未公开证据：`output/jade-v2-delivery/X00/ruling-A05-01.md`）。未部署/未提交/未启微信。
- [ ] **B05-R1（新，X 裁定 ④）**：`ledgerExport.status` 成功响应补 `asOf`＋按 API-05 给 `expiresAt`（保留 `tokenExpiresAt` 兼容）；B 线下一窗口执行，与部署前置同窗。依据 ruling-A05-01 ④（本地未公开证据：`output/jade-v2-delivery/X00/ruling-A05-01.md`）。
- [x] **冻结提交（2026-10-11）**：JADE-V2 至 A05 候选冻结＝**`af69c27`**（270 文件，+48958/−3597；定向 add，排除 `tmp/`／`output/`／`docs/design-preview/`）。冻结后 run-pages 复跑 **199/0**；工作区仅剩上述三个未跟踪产物目录。未部署、未推远端。
- [x] **C01 独立审查已放行（2026-10-11）**：受审候选＝**`af69c27`**；[C01 §11 放行](../tasks/jade-v2/C01.md)＋[候选清单](../tasks/jade-v2-candidate.json)（270 路径＝210 源码/工具＋60 docs/tasks；27 项静态受审输入）。**范围＝A01–A05＋B01–B08＋X00 规格/工具**；A06、A07、X01、X02、PAY00 **不在集合内**，依赖它们的 caseId 标 NOT_DELIVERED。已知缺口 6 条随包交底；C 唯一可写 `output/jade-v2-delivery/C01/`（report/changed-files/test-results＋日志）。生成器：`tools/build-jade-v2-candidate.cjs`（R-J02-S-02 采纳项落地）。已交回并通过 X 复验与分诊（见下条）。
- [x] **C01 交回 · X 复验通过并分诊（2026-10-11）**：C 四件 **4/4 MATCH**（report 10153/`801574a4…`、changed 7091/`e410ab45…`、results 57908/`3481d358…`、runners.log 3138/`7ea5c93e…`）；X 独立重跑候选生成器＝**297/297 drift=0**，独立复跑 19 项＝**484 PASS／0 FAIL／1 旧 DEFECT**（与 C 逐套一致），越界检查仅剩三个产物目录。分诊：**C01（离线/静态/清单层）通过、0 阻断**；①接受「离线通过＋云/真机留 X02」分层裁决；②`ledgerExport.status` 缺口维持 **B05-R1 保留不阻断**（导出链判完整前必须先执行 B05-R1）；③C 深读 ~20 文件本轮接受，**C01-R2 须按具名补读清单**（钱/券/权限/身份核心＋A06/A07 新码）；④selfcheck 环境阻塞判为**工具缺陷已修**（`tmp/`／`output/`／`design-preview` 移出全仓扫描；遍历改 `GetTreeFiles`，拒读不再终止且排除目录外的拒读会 WARN）→ 双解释器 **exit=0／FAIL=0/WARN=1／日志逐字节相同**。复验与分诊（本地未公开证据：`output/jade-v2-delivery/X00/review-C01.md`）
- [ ] **C01-R2（待排）**：触发＝A06/A07 交付＋X01 集成复验完成（或经批准的真云/真机证据）；范围＝A06/A07 新增代码＋review-C01 §3③（本地未公开证据：`output/jade-v2-delivery/X00/review-C01.md`） 具名补读清单＋云层复核。
- [x] **A06 已签发（2026-10-11）**：[A06 §11 放行](../tasks/jade-v2/A06.md)——实际基线 **`ee17903`**；依赖 A05✓＋B08✓ 已满足；上游按现物钉住（`statistics/index.js` 59889/`c2929e2f…`＋两个 lib）；白名单＝§4 原文（`ledger-stats`×4／`admin/user-detail`×4／`customer-trend`×4／`utils/statistics.js`＋新建 `run-statistics-pages.js`＋三个 A06 产物）；`run-statistics.js` **不在白名单**（新断言写进新 runner）；12 caseId＝C01 记 NOT_DELIVERED 的 12 条（CAP-02、CHART-01…08、MNY-04、VIS-05、VIS-13）。A 先复述、X 核对后开工。
- [x] **B05-R1 已签发（2026-10-11）**：[任务书](../tasks/jade-v2/B05-R1.md)——`ledgerExport.status` 成功响应补 `asOf`（取 job 的 `asOfIso`，恒在、缺失给 null）＋`expiresAt` 别名（保留 `tokenExpiresAt`）；非成功状态不加字段；白名单＝`cloudfunctions/ledgerExport/index.js`＋`tools/local-test/jade-v2/run-export.js`＋B05-R1 三件套；零云写、不部署。与 A06 **零文件重叠**，可并行。
- [x] **A06 复述核对通过＋三条裁定（2026-10-11）**：放行源 `A06.md` 8589/`986068c2…`；HEAD=`2e9bc67`、`ee17903..HEAD` 仅 4 个 md（代码零差异）；A 自建指纹与 X 独立复算逐条吻合。**X 补出基线** `baseline-A06.json` **4456/`23373c0a…`**（13 件取 HEAD＝开工前版本，不依赖 A 自报）。裁定：**①bookId**＝moneyOverview 取会话级当前账本（空→work、失败→未就绪可重试）、客户三动作不传 bookId；加钉切本必须清缓存重取＋hero 可见当前账本。**②收入环保留双环**（ART-08:115）——用 moneyOverview 同响应分项（实收／券入账／残差＝incomeCents−两者，命名「回款与其它」），合计须＝incomeCents（0 分），不自洽即降级为「金额口径」块、不编数；**不新增 B 包**。**③`run-jade-stats.js` 不改**，互斥断言留证交 X 复验迁移；迁移口径已给：JS-13 过期（page-catalog:23/171＝P-stats 角色 finance,admin；decision-register:7＝财务经营与老板同级）→ 迁为「staff/user 拒、finance 放行」；JS-01 取决于 A06 是否保留 V1 读路径，A 须在报告写明。**在途开工追认**（仅白名单内 2 文件、未提交）：责任记 A（应先核对后开工）＋记 X（未随包出 receipt/baseline）。回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A06-start-addendum.md`）
- [x] **B05-R1 复述核对通过（2026-10-11）**：B **抓出 X 任务书字段名错误**——落库是 `job.asOf`（`lib/export-jobs.js:43`），`asOfIso` 只是 `buildJobRow` 入参名；任务书 §3/§5.1 已订正。新增防混淆裁定：响应 `expiresAt`＝**下载令牌过期**（与 `tokenExpiresAt` 同值），**不得**取 job 行的 `expiresAt`＝24h 文件保留；B 须加注释锁死语义。回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-B05-R1-start-addendum.md`）
- [ ] 其余按 IMPL-07 依赖串行。A/B/C 仍为用户独立对话，不因任务书已生成自动开工。
- [ ] 真实短信/支付/生产迁移/云索引创建各自授权；价格、期限、商户/退款、资质未定，PAY00 保持受阻。
- [ ] 生产待实现/验证：私人云备忘、客户服务端全量筛选/拼音排序、业务员对象权限、统计容量、券事务、多账本导出、双身份和新财务经营能力。不能只补前端按钮。
- [ ] 既有及新版验收缺口：真实折线触控、四宽/大字/键盘/安全区、真实云与微信、最新C审、Android/iPhone。浏览器或PDF生成不能关闭这些项。

HEAD db77f66b7bfdd2d5c018299be0fa610c63b77a3e，保留现有未提交R4-R4候选。本段是唯一活状态；下方旧“当前/尚未实施/全链通过”均只属于原日期和原版本。

## 历史候选记录 · A05-R4-R4 五项用户反馈（2026-10-09）

**X结论：用户对账单顶部/月统计、客户列表位置、客户趋势逻辑、客户详情提出五项修正。已确认同图左右双轴，并保留消费客户/新增注册两条人数线。新标准与24文件任务已落盘，尚未实施；起点保留R4-R3候选，不再次回滚。**

- [x] [五项量化标准](ui-redesign/visual-standard-r4-r4.md)与[24文件A任务](../tasks/round-jade-03-a-r4-r4.md)已出；同步R4/ART/DEV/五轮计划，废止旧PDF互斥/禁双轴。
- [x] 核实当前偏差：月条省略且shortMoney舍分；客户管理位置/卡外筛选错误；详情仍为白色身份/消费卡及12/14/12卡壳。新规格明确位置和13/12月条，不缩三KPI。
- [x] A复述已由X核对：[开工回执](../tasks/jade-03-a-r4-r4-x-start-receipt.md)。X独立复算188/188文件＋11/11输入MATCH；六项差异通过，T08安全区仅待验假设，738/772不得当实测。
- [x] A 已按 24 文件白名单交回（`delivery-jade-03-a-r4-r4.md` 16846B/`d742f343…`）：19 改/5 未改、164 冻结 0 漂移、11 输入 0 漂移、报告 24 行指纹 X 复算 0 不符；T08 按用户指示未改，只留只读探针请求。
- [x] X 离线全量复跑全绿：双 selfcheck FAIL=0/WARN=1；pages 199/0、stats 49/0、user 112/0、foundation 54/0、progress 66/0、finance 11/0、ledger 46/0、requests 67/0；diff-check 0。
- [x] X 运行闸门（390）跑到 `03-customer-both` 停：**双开三线/双轴各项已闭环**（父/子 both、轴文案「人（左轴）· 元（右轴）」、图例三件套全对），唯一不符＝文字数据行金额写 `¥0.00` 而标准要求「元」；清理三事实 overall=true，无写动作。X 复验（本地未公开证据：`docs/tasks/jade-03-a-r4-r4-x-review.md`）
- [x] **R-J04-A05-R4-R4-01 已修**（`utils/statistics.js` 24635/`728503e0…`、`run-jade-stats.js` 74079/`bd2ac86d…`，runner 未动 232169/`06bbb3c1…`，报告 §11 18479/`36362355…`）：4/4 MATCH、冻结 164 零漂移、输入 11/11；`textRows` 现为 `plainMoney + ' 元'`，people/`未发生`/`readoutOf` 未动。
- [x] **X 完整运行闸门通过**（390，15 图 / 301 阶段 / 0 失败 / 清理三事实 overall=true）：三态真值表全闭环（people 2 图例·人／**both 3 图例·人（左轴）·元（右轴）**／consumption 1 图例·元）、年↔月/刷新/详情返回保持、文字数据行现在带「元」；金额柱图拖动 -1→29 ✅。X 复验（本地未公开证据：`docs/tasks/jade-03-a-r4-r4-x-review.md`）｜原件 `tmp/jade-a05-r4-r4/x-runtime/`。
- [x] **T08 底栏几何闭合**：组件 spacer 实高 **106** → `barTopDerived=738`（实测推导，R3 的 738/772 假设作废）；用户真机复看「**线不压**」照录，模拟器 canvas 压 cover-view 按 **devtools 渲染差异**记录（不写真机通过）。
- [x] 预览码（COORD-10 只出二维码、未推送）：`preview-a05-r4r4.jpg` 46729 B/470×470/`41935beb…`。
- [ ] 折线真实拖动（合成触摸无 CanvasTouch.x）、R3 支出环/点读区实图、详情两来源两粒度与 Q01–Q06 原图补齐（本轮运行已覆盖三态与底栏带四态，其余按需补）。
- [ ] 320/375/390/430及大字/长金额/安全区；R3支出环/点读区实图缺口仍需补。用户账单照片仅算该状态反馈，未采集设备/OS/微信版本，不算整包真机通过。
- [ ] C独立审查与用户最终视觉验收。预览按COORD-10只出二维码、禁auto_preview；未提交、未部署、未发布。

接口边界：详情无期间订单实收/原始欠款拆分，新标准已明确只展示已有字段并披露差异；不要求前端伪算，不新增后端任务。所有活待办以上面为准，下方均为历史快照。

## 历史执行入口 · A05-R4-R3 统计页量化返修（2026-10-08）

**X 结论：R4-R2 已在字节层接收通过并出码（`571783B`）；用户扫码后提 8 条（含撤回"默认按月"），已签发 10 文件[R4-R3 任务书](../tasks/round-jade-03-a-r4-r3.md)＋[基线 json](../tasks/jade-03-a-r4-r3-baseline.json)，待需求方转交 A。** 规范同步：[U-10 支出构成环＋§5.5 增补](../docs/ui-redesign/visual-standard-r4.md)；[COORD-10 预览只出二维码](../docs/ui-redesign/coordination.md)。

| 责任 | 当前事实 | 下一动作 |
| --- | --- | --- |
| 用户反馈 | ①预览只出二维码、不推送 ②抬头比 PDF 高≈33px ③按日柱实测仅 3px 宽 ④支出构成要环形图＋内字缩小号 ⑤按标准量化；补充：粒度写"按日/切换日月"、年模式写"2026年"、两图按住左右拖动点读、客户点读区删第二个框照 S48 | 已全部量化为 R3-01…R3-07 写进任务书，无可自由发挥项 |
| A | 未开工；起点＝R4-R2 未提交候选，**其 6 个文件不回退** | 需求方转交任务书 → A 按 10 文件白名单实施 → 交 `tasks/delivery-jade-03-a-r4-r3.md` |
| X | R4-R2 接收复算 21 MATCH＋6 CHANGED＋0 漂移；11 命令全 EXIT=0；预览码 571783B（QR 47175B/`0b5ed490…`） | A 交回后跑离线全量＋微信 390 量值表（含 R4-R2 未验：cover-view 遮挡、四项真点、消费真点击）＋320/375/430＋大字，然后**只出二维码** |
| B/C/设备 | 无后端改动；C 未参与 R4-R2/R4-R3；真机仍待用户 | 候选冻结后再排 C 独立审查与用户最终视觉验收 |

- [x] R4-R2 接收复算＋X 独立复跑离线 11 命令全绿（pages193/stats39/user111/foundation54/finance11/progress66/ledger43/requests67、双 selfcheck FAIL0/WARN1、diff-check 0）。
- [x] COORD-10 立规：预览只出二维码（`create_preview_qrcode --qr-format image`），**禁用 `auto_preview` 推送**；写入 77/80。
- [x] A 按 R4-R3 任务书实施并交回（`delivery-jade-03-a-r4-r3.md` 12137B/`84b33f39…`；10 白名单＋报告 11/11 MATCH、冻结 0 漂移、白名单外零变化）。X 热修 runner 两处工具 bug（`offset()` 无 height、折线探针缺 CanvasTouch x/y）→ 有效版 225925B/`274c800f…`。
- [x] X 离线全量复跑：双 selfcheck FAIL=0/WARN=1、pages 194/0、stats 45/0、user 111/0、foundation 54/0、progress 66/0、finance 11/0、ledger 43/0、requests 67/0、diff-check 0。
- [x] X 运行闸门（390，3 次有界，13 图/239 阶段 0 失败/清理三事实全绿）：**R3-01 抬头 246.93（目标246.3±2）✅、三胶囊顶距导航下沿 228.93（目标229.3±2）✅**；R3-02 文案 ✅；R3-03 按日画布 884.54×140＋柱图拖动 -1→29 ✅；R3-04/05/06 离线断言 ✅（实图未取）；**T08 未过：12/13 两张客户图折线穿底栏带（110 墨迹像素 x43..71）**；折线拖动合成触摸无法驱动（未验证）。原件 `tmp/jade-a05-r4-r3/x-runtime/`，X复验（本地未公开证据：`docs/tasks/jade-03-a-r4-r3-x-review.md`）。
- [ ] **待需求方扫码定真机**（只出二维码，COORD-10）：真机重点看 ①消费/人数图折线是否仍压底栏 ②折线按住左右拖动是否生效；若真机同样穿透 → 出定向退修包。
- [ ] 支出构成环、客户点读区**实图未取**（在首屏之下）；320/375/430＋大字照挂。
- [ ] C 独立审查与用户最终视觉验收照挂。

## 历史执行入口 · A05-R4-R2定向退修：图表覆盖底栏，消费真点击待验（2026-10-08）

**X结论：R1四项定向修复已交回并通过源码与离线复验；R4整体视觉未通过，21个前端/测试候选仍未提交。已补齐5页实际原图预览并发现Canvas覆盖底栏，按13文件[R4-R2任务](../tasks/round-jade-03-a-r4-r2.md)定向退修。** R2正向回滚历史保留，不再重复回滚。原U-01至09决定保持，包括统计仅抬头纵向例外、长金额允许变宽、客户筛选仅已加载且新注册按上海本月。

| 责任 | 当前事实 | 下一动作 |
| --- | --- | --- |
| A/X接收 | R1报告39894B；84/84指纹MATCH；9项改变/15项未变。四项定向修改及八套件通过 | R1四项不重做；下一包[R4-R2](../tasks/round-jade-03-a-r4-r2.md)仅修图表/底栏与取证runner，用户转交A后按白名单实施 |
| X验证器 | 自己的数组日志导致双selfcheck假红；修根对象扫描后20个正反例通过，双解释器FAIL0/WARN1 | 原失败证据保留；工具修正不等于视觉通过 |
| X运行 | 后续项目外取图成功，5个不同状态原图、老板四格底栏；390逻辑宽度。金额/客户入口已实际点击，消费图仅程序切换；两轮恢复三事实全绿 | 五页预览（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/index.html`）供复看；图表穿透底栏已判FAIL，X接A修复后复测；旧A恢复未知仍保留 |
| B/C/设备 | 本轮无后端改动、部署、C审或真机；旧会话完整恢复仍未知 | 后续候选及证据齐后独立C和用户视觉/设备验收 |

- [x] R2回滚、PDF指纹与78规则/49场景标准、R4任务及开工回执保留。
- [x] R4三缺陷和客户筛选缺项已定向R1修正；X84项接收、24源码终检及11命令均通过。
- [x] 按用户要求将“没关旧实例却称新实例”写入history JH-06，附退出三事实；JH-07记录X验证器假红及修复；JH-20记录漏底栏/重复图/迟查GitHub，COORD-09明确两次失败或10分钟无新证据先检索。
- [x] 补齐5个不同状态原图及四格底栏；两次只读会话恢复完整核验。交互预览、R4-R2任务和大计划更新落盘。
- [x] 用户明确授权后，微信官方`auto_preview`返回`ok:true / success:true`，预览包570693B；原始输出已归档。手机实际打开及视觉验收未采集，不计真机通过。
- [x] A按R4-R2修Canvas覆盖底栏及runner项目外输出/准确场景判定；交新报告，R1四项不重做。**A已交回（18:42）：6改7未改；X重算27文件基线=21 MATCH＋6 CHANGED＋0漂移（6项与A自报逐项同）、报告14449B/`ffc0ec5a…`；另与R4-R1接收清单24文件交叉核20 MATCH＋4 CHANGED，无越界。**
- [x] X为R4-R2候选出官方预览码（2026-10-08 19:08）：`auto_preview` `success:true`、包571783B；QR=`C:\Users\180423\AppData\Local\Temp\jade-a05-r4-r2-x-verify\preview-a05-r4r2.jpg`（47175B/`0b5ed490…`，470×470）。X本次独立复跑双解释器selfcheck（FAIL=0/WARN=1）＋八套件（pages193/stats39/user111/foundation54/finance11/progress66/ledger43/requests67）＋diff-check全EXIT=0。**该码仍是未过运行时复验的候选**；cover-view实测与消费真点击见下条。
- [ ] X接回后复测金额/人数/消费图滚动至底栏的遮挡与导航点击，补消费真点击、刷新/桶/年/月/人数/排行/返回完整链；程序切换图不算通过。
- [ ] V0–V6全量：320/375/390/430真实量值、默认/长数同状态原图、三页胶囊位置尺寸和底部留白；大字/读屏/键盘/安全区、设备/OS/微信信息与真云联调分别补证。
- [ ] C独立审查及用户最终视觉验收；生产候选提交与发布保持未完成。
- [ ] 第4轮B03→A06和第5轮发布准备按原路线后续安排，本轮不启动；其他业务/资质/权限待办仍有效。

旧checker仅9组29属性，不是全量PDF验收。下方“最新/当前”均为历史快照，与本节冲突以本节为准。原始证据和A报告不改写。

## 历史记录（保留当时结论，非当前执行授权）

> **所有待办只在这里。** 四线（X / A / B / C）和需求方都只看这一个文件。墨玉新任务A完整前端/B后端/C独立审查；下方旧轮次职责留档。
> 维护：**X**（主控）。规则：任何文档里冒出新待办，都要同步到本文件；本文件没有的，就不算待办。
> 最后更新：2026-10-03（**X：第 25 轮 A/B 全部交回并过闸 —— 双解释器 FAIL=0/WARN=1、10 套件 419/FAIL=0；preview 330623 B + 6 张截图（X 代跑）；`userList`/`ledgerList` 部署 + 回读 4/4 MATCH；待真机 + C 审**）
> 设计分支更新：2026-10-04（**JADE-1.0-T2：取消附加品牌图形，恢复纯文字“磊记 · 代理名”，原字体13px/500不变；先交回预览，旧T1 PDF不再作为当前验收稿**）。不改变上方第25轮实现、部署及验收状态。
> 执行更新：2026-10-05（**X-V2三页视觉复验通过（390基准）**：一次CLI auto以`--project`显式绑定本项目后，未修改runner视觉模式12图/522阶段0失败、普通模式8图/111阶段0失败；层叠−18、主按钮内宽比1、48px数量、日期完整单行、折叠15px/500高52px、空错互斥、长名不遮胶囊/按钮均有原图＋实测；两轮清理三事实全绿、备份已删；48源码＋58冻结＋A报告107项指纹ALL_MATCH。[V2结果](../tasks/jade-01-x-v2-review.md)。与T2 PDF的4项可见差异D1–D4已由需求方拍板（见下条）；320/375/430、系统大字/读屏、真云/真机、用户终验与C审仍未采集。前序[X-V1最小截图](../tasks/jade-01-x-v1-review.md)。R3日志P1仍为代码/离线已关闭；**P3-B已由A-P4复验解除**，A/B停止）。
> 需求方拍板（2026-10-05 · D1–D4 · A-P4已落盘）：①进度页删两个“刷新”与“重试本区”，失败改弹提示（按原因分文案、同因去重、3秒窗口）、下拉刷新恢复、保留“加载更多”；②进度历史终态用PDF黑色“完成/取消”文本；③“我的”历史时间改具体日期（`YYYY-MM-DD`，去掉“N天前”）；④数量输入超长提供可达策略（自动滚到末尾或“内容较长”小提示），48px不变。X已同步[美术方向](ui-redesign/art-direction.md)（UI-02/S3）、登记本文件并落[A-P4任务书](../tasks/round-jade-01-a-p4.md)；改完由X跑progress用例＋一次视觉复验（失败态截图无行内错误文字与按钮、下拉可恢复），P3-B待P4通过后放行。
> 复验更新：2026-10-05（**X-V3：A-P4复验通过（离线＋390视觉）**：7白名单文件按报告落地，48项源码/测试差异恰为这7个；双解释器FAIL=0/WARN=1、foundation 54/0、progress 66/0、user 93/0（JU-87..93新增，JU-18/19改下拉触发、JU-20未动）；视觉15图/539阶段0失败、清理三事实全绿，D1失败态（原生toast＋无行内错误文字/按钮＋下拉恢复）、D2黑色“完成/取消”、D3具体日期、D4“内容较长”全部实证。[V3结果](../tasks/jade-01-x-v3-review.md)。复验命中并热修runner一处“恢复核验布尔取反”（测试工具，非生产）；有效runner=126902 B/`373200a2…`。**P3-B门槛解除**，下一包待需求方安排。）
> P3-B启动＋预览码：2026-10-05（需求方指令“p3-b”；**预览码已出：471.2 KB、470×470**，`C:/Users/180423/AppData/Local/Temp/jade-01-x-v3/preview-p4.jpg`——首次预览被2MB上限挡下（tmp/output/docs被打包），X将`project.config.json`的packOptions新增tmp/output/docs/tasks/tools忽略（仅打包项，`53e431d9→5547afb5…`，不改运行时）。**[A-P5任务书](../tasks/round-jade-01-a-p5.md)已落盘，待转交A**：进入/注册/介绍＋UI-12/13/14小页按T2 PDF收口。）
> 复验更新：2026-10-05（**X-V4：A-P5六面通过（离线＋普通模式视觉）；visual-p3全量回归未闭合（环境）**。离线：双解释器FAIL=0/WARN=1、foundation 54/0、progress 66/0、pages 152/0、user 100/0（JU-94..100）、diff-check=0。普通模式：清一次指定项目compile缓存重编译后，10图/227阶段0失败、六面测量全命中、清理全绿；逐面目视对照T2 PDF通过，生产差异照实登记。[V4结果](../tasks/jade-01-x-v4-review.md)。visual-p3四次有界尝试均遇截图/实例超时（7→8→3→0图），两轮就绪探针NOT_READY（`getPageMetaByWebviewId`为null），按停止条件交回（**后由X-V5补跑闭合，见下条**）。裁定：弹层小标题接受14/500（不扩语义门槛）；P3-B六面完成。X热修0次（本轮未改runner）。）
> C候选放行：2026-10-05（**首轮实施候选已冻结，待需求方转交C**：[jade-01-candidate.json](../tasks/jade-01-candidate.json)（43476 B：HEAD＋48项当前hash与相对R3的15项差异＋58项冻结对象＋A报告＋规范/PDF/报告输入索引29项）；[C任务书§11已补“实施候选放行”](../tasks/round-jade-01-c.md)。已知缺口随包交底：visual-p3回归未闭合、B00未部署、无真机/多宽度/大字/读屏、本轮前无墨玉C报告。**C审期间受审集合冻结**；C唯一可写`tasks/review-jade-01.md`。）
> C入库分诊：2026-10-05（**C报告已收**：[review-jade-01.md](../tasks/review-jade-01.md) 10507 B/`ce2f41d5bec45da995486a57010487af269ca9fd9faaa809b5d801ca34168175`——规格 0/0/0；实施 **0 必须改/0 建议改/1 存疑**（R-J01-S-01：候选 prior 无法独立复算，观察项、不返工；prior 链自本候选起入仓）→ **代码侧有条件放行**。X 独立复算候选 136 项全 MATCH；**候选冻结随分诊结束**，后续变更按新 revision。保留缺口：visual-p3 15图补跑、B00 部署/真云（另行授权）、真机/320/375/430/大字/读屏、用户最终视觉确认。）
> 收口执行：2026-10-05（**X-V5 四项均完成**：① **visual-p3 补跑通过**——全新实例一次通过，15图/539阶段0失败/清理全绿（runtime `b61ad8a9…`，退化同hash现象不复现）；② **提交冻结**=`4cafba4a2be04fc826926b985847d1f0c98252ee`（199文件，+26417/−1525；定向add，tmp/output/design-preview 未入库）；③ **B00 部署+回读 MATCH**——云端旧版49003→新版56760与本地逐字节一致（package.json一致）；真云 smoke=admin 对 listMine 两分区均 FORBIDDEN（正例 user 身份未取，登记未验证）；④ **预览码**=481.5 KB（`jade-01-x-v5/preview-jade-c01.jpg`，`abd08bd4…`）。缺口仍挂：真机/320/375/430/大字/读屏、B00正例/索引/混型/>1000条、用户终验。）
> 第二轮启动：2026-10-05（[A03任务书](../tasks/round-jade-02-a.md)＋[B02任务书](../tasks/round-jade-02-b.md)已落盘待转交。**顺序=A03先行**（订单/账面八面 UI-05/07/15/16/17/20/21/22 墨玉收口＋旧账面缺字段兼容＋移除财务分析区）→ **X兼容闸门** → B02（`ledgerList`/`userList` 角色投影；**未过闸不得开工**）；部署与真云联调另行授权，滚动发布风险由X登记。）
> A03复验：2026-10-05（**X-V6：A03离线通过；1项定向退修；兼容闸门=通过**：13文件全SHA一致（mismatch=0）、A报告183845 B且原167508 B前缀`a49e427a…6337c0`逐字节保持、run-pages原ID 0缺失（新增恰P-157/158、0重复）、X独立重跑 selfcheck双解释器FAIL=0/WARN=1＋pages 154/0＋features 25/0＋ledger 43/0＋cases 40/0＋foundation 54/0＋progress 66/0＋user 100/0＋diff-check 0；P-157缺字段负例在位PASS、无分析入口实测 → **已在本文发布“A03缺字段兼容通过”，B02解锁**；退修1项=`detail.js`终止显示仍写死admin-only（任务书§5要求admin+finance）→[A03-R1退修包](../tasks/round-jade-02-a-r1.md)（详情一行＋runner订单/账面截图段，X补图后重冻hash）；视觉/真机/多宽度/大字/读屏/真云/C审照挂。[X-V6报告](../tasks/jade-02-a-x-review.md)）

> A03-R1复述核对：2026-10-05（**X通过，A可开工**：基线HEAD与四项冻结指纹实测全对上——报告183845 B/`0937fe6f…`、`run-jade-user.js` 138879 B/`93b11a6d…`、`run-pages.js` 378681 B/`d361cdc5…`、`detail.js` 28900 B/`db42cda3…`；截图定案**10张**（11–19＋`20-order-detail-finance`专项取证财务终止可见）；记一笔按生产`ledger-detail?mode=add`小页出图、映射表标注形态差异，不改结构。[回执入任务书](../tasks/round-jade-02-a-r1.md)）
> A03-R1复验：2026-10-05（**X-V7：R1＋R2 全通过，A03 代码侧闭合**。离线：双解释器 selfcheck FAIL=0/WARN=1、pages 155/0、user 101/0（P-159/JU-101 新增、原 ID 0 缺失）、diff-check 0。390 视觉：三次尝试如实留档，最终 **20图/420阶段0失败/exceptions=0/清理三事实全绿/EXIT=0**；逐面对照 T2 PDF 十面通过，**财务详情“终止（作废）”可见（staff 不可见）=R1 视觉实证**。X 补正 runner 2 处：① 第10张图 `20-order-detail-finance`（A 漏交）② 角色夹具身份进白名单（A 新场景致收尾守卫拒绝恢复）→ 重冻 `run-jade-user.js`=152295 B/`6d47e92f…`；补正后离线 101/0 复跑。**提交冻结=`b62926a`（21文件，+1033/−137；定向 add，tmp/output/design-preview 未入库）**。[X-R1 报告](../tasks/jade-02-a-x-r1-review.md)；A 交付原样 151462 B/`0544334c…` 留档））
> A03视觉更正：2026-10-05（需求方看 V7 对照图指出“通过你个蛋！这是一个东西吗”，三点：①**底部导航没改**②**UI 根本不是一样的**③**还留了大量原有的色彩**。X 复核确认：V7 把与 T2 的结构性差异当“既定”通过属误判——**撤回 V7 视觉通过，A03 视觉=不通过、重开**。硬差距：订单无三统计卡、筛选圈与 PDF 不符、条目浅蓝底非白底、主操作是文字链；详情进页即编辑（PDF=查看态＋独立编辑）；完成并记账=半屏抽屉（PDF=全页＋收款方式＋摘要）；记一笔=chip 表单（PDF=字段表单）；待确认=账面内连续流（PDF=独立小页卡）；账目详情缺修改区；**主按钮/FAB/底栏沿用旧浅绿 `#7EDA84`＋旧浅蓝状态底（均不在 ART-02 令牌）**；底部导航 label/组成/选中态未按 T2。`b62926a`=**未过视觉验收的候选**（保留不撤）。**返修＝[A03-R2 任务书](../tasks/round-jade-02-a-r2.md)**（按 T2 全量重做八面＋底部导航＋旧色清理；三统计卡计数待 X 排 B 小包/现有口径）；错误档案 **JH-14**；差距清单入 [R1 报告 §十](../tasks/jade-02-a-x-r1-review.md)。）
> A03-R2复述核对：2026-10-05（**X通过，A可开工**：底栏根因实核＝`requests.wxml:214`/`summary.wxml:214` 未传 `jade`（组件 jade 分支与 `THEME.jade.action #2D6A55` 在位）；核准①现有路由＋mode/view、**不动 app.json**（JF-47 17 页保持）②计数＝已加载本地计数，`hasMore`/非“全部”筛选时显示“…”、全量留 B 小包③旧色只清 jade 作用域、config 旧键不动④admin `bill` key＋`客户` label、统计第 3 轮、期间＝hero 文字 picker、类型＝13px 文字链；**加项：底栏四宿主统一启用 jade**（再＋`staff/record`、`admin/users` 各一行）；[回执入任务书](../tasks/round-jade-02-a-r2.md)）
> A03-R2复验（X，第一轮）：**未通过——1 硬缺陷＋1 对齐项＋1 组条件审计，退修 [A03-R2a](../tasks/round-jade-02-a-r2a.md)**。已通过项：22 图/518 阶段 0 失败/清理三事实全绿；订单三统计卡＋角色 chips＋白底左条条目＋实心深绿主操作；详情查看态/编辑小页/完成全页；账面三白卡/待确认入口/深绿 52px FAB；账目详情/记一笔/老板订单/财务详情；**底栏四宿主 jade＋“账单/客户”label 实证通过**；八面文件旧色（#7EDA84/#C9DDFF/#EAF2FF）0 命中。缺陷：①待确认页“其余待确认”因 `wx:if="{{pendingRest.length}}"` 在 glass-easel 运行时恒假而**永不渲染**（X 三步运行时定位：标记可渲染/裸数组可渲染/length 变体恒假；诊断改动已逐字节还原）②老板待确认双按钮应并排（T2 41）③同族 `.length` 条件审计（orders/ledger 空态、detail 提示、ledger-detail 修改记录）。X 热修 runner 1 处（`.ledger-fab`→`.jade-fab`×3；A 交付 154687/`9d7c8f0b…`→热修 154681/`4960427447…`）。错误档案 **JH-15**。）
> A03-R2a复验：2026-10-05（**X-R2 第二轮：通过，A03 代码侧闭合**。11 文件指纹全对；报告 212875 B、原 204045 B 前缀 `a6fcfc01…` 纯追加；离线 selfcheck 双解释器 FAIL=0/WARN=1、pages **157/0**（ID 149→151，+P-160/161）、user **102/0**（+JU-102）、diff-check 0。390（清缓存＋全新实例）：**22 图 / 566 阶段 0 失败 / exceptions=0 / 清理三事实全绿**；**D2_PROBE 正负两态全对**：其余卡 `pendingFinance={cards:2,restItems:1}`、单条负态 `pendingSingle={cards:1}`、老板 `pendingAdmin={actions:1,buttons:2}`、orders/ledger 空态、detail/logs 两态、`completePayOptions=3`；逐面 montage：17 出“其余待确认”卡、18 双钮并排、11/12/19 无回归。runner 冻结=162101 B/`4191050f…`（A 交付原样）。**提交候选冻结=`51258e0`（24 文件，+2102/−1813；定向 add，tmp/output/design-preview 未入库）**。未验证照挂：真机/320/375/430/大字/读屏/键盘/真云/C审/用户终验。[X-R2 报告](../tasks/jade-02-a-x-r2-review.md)；JH-15 关闭））
> A03-R2更正（细节审撤回）：2026-10-05（需求方复核：“**不通过，你有按标准审核？这样式细节都不一样**”→ X 复核确认：只核到“结构/大色块/旧色/关键测量”，**漏了细节级核对** → **撤回 R2a“通过”**，出 [A03-R2b 细节返修单](../tasks/round-jade-02-a-r2b.md)；错误档案 **JH-16**。已实锤差异：①待确认卡渲染 **`¥¥960 / ¥¥240` 双币符**（`shortMoney` 自带 ¥＋模板又补 ¥，`summary.wxml:33/34`）②金额格式：三卡 `¥128600` vs T2 `128,600`（千分位无 ¥）、流水 `+¥3000/−¥280` vs `+3,000/−280`③订单搜索卡缺 T2“搜索门店或备注”标签④表头缺代理名（T2 `磊记 · 磊城` / `磊城 · 技术人员`；先查取数、夹具补名）⑤尺寸/形态：统计卡高度、chips/搜索按钮、待确认标题、详情操作双按钮等宽、底栏图标风格——A 须按 T2 原图量取并出“量取值→实现值→改后值”逐项表。候选 `51258e0`=**未过细节验收的候选**（保留不撤）。[X-R2 报告 §七更正](../tasks/jade-02-a-x-r2-review.md)）
> A03-R2b复验（X）：基本通过，**1 处定向退修**。9 文件指纹全对、报告 223080 B/原 212875 前缀 `2a0f56ea…` 纯追加；离线 selfcheck 双解释器 FAIL=0/WARN=1、pages **158/0**（ID 151→152，+P-162）、user 102/0、diff-check 0。运行时（清缓存＋全新实例）：**D1 `¥960/¥240` 无 ¥¥、D2 `128,600/42,180/86,420`＋`+3,000/−280`、D3 搜索标签、D4 `AGENT_NAME_PROBE={fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 技术人员'}`、D5 其余项（统计卡 82/19px、chips 44 胶囊、行按钮 46、详情双按钮等宽）全过**；22 图/752 阶段 0 失败/清理全绿（诊断跑 t5XdOs）。**唯一未过：搜索按钮实测 72×46（要求 52×46）**——根因=`styles/jade.wxss:191` 旧 `min-width:72px` 未清；见 [R2b 回执 §6](../tasks/round-jade-02-a-r2b.md)（X 诊断用临时软化已逐字节还原，runner=168332/`d434fe82…`）。
> A03-R2b-1复验（X）：**全绿，细节返修通过**。jade.wxss=25620 B/`40d5ed64…`；报告 225656 B、原 223080 前缀 `7e178f57…` 纯追加；离线 selfcheck 双解释器 FAIL=0/WARN=1、pages 158/0、user 102/0、diff-check 0；运行时（清缓存＋全新实例）**22 图/752 阶段 0 失败/清理三事实全绿**、**原版断言全过（`.jade-orders-search-button=52×46±1.5`）**、`AGENT_NAME_PROBE=磊城`。**预览码已出**：TOTAL **480.5 KB / 492030 B**；QR=`C:\Users\180423\AppData\Local\Temp\jade-02a-r2b1-x-verify\preview-jade-r2b1.jpg`（47022 B/`e1b52dbd…`）。**提交候选冻结=`e2c80ae`（14 文件，+488/−54；tmp/output/design-preview 未入库）**；[R2b §7](../tasks/round-jade-02-a-r2b.md)。
> A03真机反馈（需求方）：2026-10-05（扫预览码真机复看，列 **10 项返修** → **[A03-R3 任务书](../tasks/round-jade-02-a-r3.md)**：①三统计卡须**与墨绿头部重叠**（目标稿实证；现完全在下方）②订单条目**硬角**（不再 12px 圆角）③删“省略收支”折叠摘要（旧需求）④**逐颗胶囊**字号/位置对目标稿量取（真机偏大）⑤点三统计卡＝**筛选＋滚到订单列表全屏位**⑥账条颜色/金额按美术标准（收入＝正文深色非绿、支出＝金棕 `#896142`、千分位）＋**修大数换行**（真机 “2,002.2/3”“9,024.7/7”）⑦点击反馈改 **vx 式**：按下整条变灰、松开在判定区才触发、可移出取消（删涟漪特效）⑧**单击进详情**（删双击）⑨**修长按双触发**⑩订单删除/加载/错误按 **ART-03** 美术标准，不得用系统默认 toast/modal。**手势口径覆盖第 25 轮**（单击触发、无双击）。A03 模拟器层通过、**真机层返修中**；JH-16 记复发（卡片重叠/硬角/账条颜色＝细节漏检）。）
> R3第10/11项补强（X）：2026-10-05（①需求方指出“**这个没写吗？**”并给 8 张目标稿状态/确认层截图 → X 复核：目标稿 `docs/design-preview/jade-design-atlas.html` 的 **`states`**（空白/加载/失败/无权限/欠款限制）与 **`danger`**（终止/停用/注销确认）两页是既存验收材料，R3 初稿第 10 项只写“按 ART-03”属漏引。已按**原文案**钉入 [R3 §2.10](../tasks/round-jade-02-a-r3.md)：五态文案与样式＋ danger 确认层（`先不操作`＋红色确认；三种对象文案照目标稿），要求做成 jade 域可复用“状态块＋确认层”，八面全部切换、**禁用系统默认 toast/modal/loading 样式**；用户管理/客户页第 3 轮复用同一套。JH-16 补“任务书引用美术标准必须点名具体目标稿页”。②需求方追加第 11 条：**删掉现有独立筛选**，功能收进上方统计卡——“俩胶囊”＝账面 收入/支出 两张卡（点击自动筛选、再点取消回全部）；订单页同第 5 条合并：点三卡＝筛选＋滚到列表全屏位、再点取消，chips 行（含“已确认”单筛入口）随“现有筛选”一并退场（如需保留已确认入口，A 复述里给替代位）。）
> R3选中态口径（需求方定）：2026-10-05（胶囊/统计卡作筛选时——默认＝**白底＋正文深色 `#203129`**；选中＝**美术标准绿 `action #2D6A55` 底＋白字**；禁用旧浅绿 `#7EDA84` 或自造绿。已写入 [R3 §2.5/§2.11](../tasks/round-jade-02-a-r3.md)。）
> R3签发前复核（X）：2026-10-05（①发现 **staff「预约」卡无服务端筛选参数**（`oilRequest.list` 未知 status 直接 INVALID_PARAM）→ **本轮裁定：预约卡保持静态、不做点击**；预约筛选由 X 另排 B 小包（`oilRequest.list` 增 booked 过滤）过闸后再接——需求方如需本轮即筛可一句话翻案。②批准新增 `components/jade-state/`、`components/jade-dialog/`、`components/jade-feedback/` 三组件＋2 mixin；状态图标 `images/jade/active/state-wifi-off.png`、`images/jade/active/state-shield-check.png` 已按图标库同源生成入库（96×96/#2D6A55），空态复用 `images/jade/active/clipboard-list.png`。③前置回执（点卡筛选期数字保持全量值、折叠条退场后统计区常驻展开、五态中“欠款限制”本包不接线、终止对象行用「客户名·当前状态」、`dbltap` 单击别名仅留 record/users、session-state 弹窗保持、chips 量取表范围、Q1 文案以目标稿原句、Q4/Q5/Q6 裁定）入 [R3 §6](../tasks/round-jade-02-a-r3.md)，A 复述直接引用；docs/10 旧“收入绿/支出红”句已同步 R3 口径。）
> R3交回＋X复验（X）：2026-10-05（**追认**：A 白名单外最小改 `tools/local-test/run-session.js`（S-09/S-10 两条断言随折叠/双击退场改写、ID 保留、config 折键保留为未用键）——X 逐行复核属契约变更波及的测试文件，**追认准**（X 任务书 §3 白名单漏列该文件，责任记 X）。离线复算全绿：双解释器 FAIL=0/WARN=1、pages **164/0**（原 158 全保留＋P-163…168）、user **106/0**（＋JU-103…106）、foundation 54/0、progress 66/0、session 18/0、ledger 43/0、consistency 26/0；报告 241776 B/`370B57FF…`、前 225656 B 前缀 `2DD3B4D9…` 逐字节保持。模拟器（清 compile 缓存＋close→auto 全新实例）：六次有界尝试，前三次命中**工具层**问题并当场热修 runner（① `Element.style('border-radius')` 返回 null → radiusEvidence“不伪填”双通道；② 账条颜色行内作用域查询恒空 → 改页面级查询；③ request 页 `identityReady` 冷启动时序 → 有界等待；④ 夹具增 `listError/listForbidden`＋补拍 25/26/27/28/29 五张状态/确认层图；⑤ 点卡滚动量＋取消不滚动断言＋23b 图）——**无一处触生产代码**；第 4–6 次连续通过：**30 图/805 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿/backupRetained=false**，`scroll={afterPick:380.7,cancelBefore:300,cancelAfter:300}`、`r3LedgerColors=["rgb(32,49,41)","rgb(137,97,66)","rgb(32,49,41)"]`、选中卡底 `rgb(45,106,85)`、chips 44/15px、重叠 -17.5px、单击进详情、单选取消不滚动全实证。**复验结论＝1 项定向退修**：[A03-R3-R1](../tasks/round-jade-02-a-r3-r1.md)——**jade-state 三态图标不渲染**（25/27/28 实图为空白青瓷块；疑似 named slot 未启用 `multipleSlots`；同批导航图标正常、容器正常），详见 [docs/80 R3 附录](../docs/80-verification.md)。预览码**待退修通过后由 X 出**；真机/多宽度/大字/读屏/真云/C审照挂。）
> R3 图标口径（需求方＋X）：2026-10-05（状态块“先无图标”为需求方当时答复→现确认要图标；**X 已从设计图标库提取三图**：`images/jade/active/clipboard-list.png`（库内导出）、`state-wifi-off.png`（1911 B/`cc5c60aa…`）、`state-shield-check.png`（2069 B/`a162258e…`），管道一致性实证＝clipboard-list 自渲染 vs 库内 active/96 导出**逐像素 diff=0**；两枚新图并同步进 `output/jade-icon-library`（svg/current-color、svg/active、png/active/{24,48,96}）。[A03-R3-R1](../tasks/round-jade-02-a-r3-r1.md) 范围收敛为“让图标渲染＋守卫”，不重画素材。）
> R3-R1 复述核对（X）：2026-10-05（**通过、可开工**：A 的根因证据经 X 复算——全仓仅两处 `<slot>`：`tap-feedback` 匿名可用 / `jade-state` 命名失败，且全仓无 `multipleSlots`；**裁定选 (a)**：只动 `jade-state.wxml`（删 named slot、直渲 `<image>`，扩展点＝`icon` 属性）；守卫＝runner 三场景 `.jade-state__icon-img` 存续/30×30±0.5/src 三路径＋run-pages 新 ID 静态守卫（原 ID 只增不减）。回执入 [R3-R1 §11](../tasks/round-jade-02-a-r3-r1.md)；A 交回后 X 清缓存重跑 --simulator 出图并出预览码。）
> R3-R1 复验（X）：2026-10-06（**通过，R3 前端代码侧闭合**：`jade-state` 三态图标直渲修复＋守卫（runner 三场景 30×30/src 三路径带原始值、`P-169` 静态）全过；X 工具层热修 2 处（主错误打印＋组件实例内查询）后模拟器 **30 图/817 阶段 0 失败/清理三事实全绿**；冻结 **`2a0300d`**（38 文件，+2481/−851）＋有效 runner 187298 B/`67B4653D…`；**预览码已出：TOTAL 516.9 KB/529319 B，QR=`…\jade-02a-r3r1-x-verify\preview-jade-r3.jpg` 47898 B/`c30fc80e…`（470×470）交需求方真机复看**。真机/320/375/430、大字/读屏、键盘、真云、C 审照挂。）
> R4启动（需求方 2026-10-06 真机复看第二批 5 条）：2026-10-06（①大标题加粗（账单/账面/记一笔 等，“后面也需要”）②账单页“胶囊位置依旧没改”（X 取证＝**三张统计卡未压入墨绿头部**；订单页 -17.5px 已做、账单页漏做）＋**向上滚动 UI 不收缩**（账单页固定头部＋内嵌滚动区）③点“待接”等统计卡的**滚动效果没了**（真机无滚动；疑似 `restorePageScroll` 回滚/时序）④从其他页切回账单页**整页抽动**⑤“老板工作区”等 hero 小字**字号偏大**（现 32rpx≈16.6px vs 目标 13px/400）。已落 [A03-R4 任务书](../tasks/round-jade-02-a-r4.md)（D1–D6，含白名单/验收/量取值），待转交 A；A 复述→X 核对→开工→X 模拟器复验＋预览码→需求方真机。）
> R4复述核对（X）：2026-10-06（**通过、可开工**；A 的事实更正已核＝`initialRenderingCache:"static"` 全仓 3 处，本轮只删 summary.json 一处、另两处登记观察项；**D1 拍板＝全站 700（含用户端）**——需求方追加“用户的大标题也没加粗”并指“看标准”：X 已核标准原文（ART-03 页标题字重 600 / 目标稿 h1 CSS 600）、运行时实测（用户+管理四页 computed 全＝600）与目标稿像素密度（196.2‰ vs 189.7‰，模拟器上同粗）→ 差异在真机字体把 600 渲染为常规；故按“加粗观感”落地 **700**，并同步 [ART-03 表](../docs/ui-redesign/art-direction.md)（600→700＋2026-10-06 说明）。白名单增补 `run-jade-foundation.js`（JF-50 600→700）＋`run-jade-user` 三处标题断言同步，`jade-section-title` 17/600 不动；D2–D6 方案照收。**D7 追加**（需求方二次复看“查看进度位置错了”）：X 取证＝`.jade-latest-actions .jade-main-link` 按钮盒 184×48、文字左对齐（旧 `.jade-main-link{text-align:left}`）→ 文字右缘距卡片右内距约 80px；目标稿为右对齐。已并入 [A03-R4](../tasks/round-jade-02-a-r4.md) §5/§6/§8。回执入 A03-R4 §11；A 开工后由 X 清缓存跑 --simulator 复验并出预览码。）
> R4交回＋X复验（X）：2026-10-06（**通过，预览码已出**：10 文件指纹全对、报告 254586 B/`BACDD35B…` 前 245945 前缀 `6BE1BC61…` 保持；离线 selfcheck 双解释器＋pages **171/0**＋user **107/0**＋foundation 54/0（JF-50=700）＋session 18/0＋ledger 43/0＋progress 66/0；模拟器清缓存＋全新实例**一次通过：32 图/934 阶段 0 失败/清理三事实全绿**；D1–D7 全实证（标题 700×11 处 / 压入 -17.5px / hero 103→-156 / 滚动 370.67→370.67 不回落＋取消 300→300 / 首帧 Δ0 / 小字 13px / 查看进度 delta0）；冻结 **`58522d9`**（10 文件，+424/−84）。**预览码：TOTAL 517.4 KB/529860 B，QR=`…\jade-02a-r4-x-verify\preview-jade-r4.jpg` 47318 B/`33261ac4…`（470×470）交需求方真机复看**。已知项：另两处 initialRenderingCache 观察、D3 顶到头触发与首次恢复位置一次性差异（随包交底）。真机/多宽度/大字/读屏/真云/C 审照挂。）

> R5待办登记（X）：2026-10-06（需求方真机复看 R4 预览后追加两条、要求**与下一轮一起做**：①账单页顶部下拉刷新浮标「已刷新」体验拖沓（真机实拍 `微信图片_20261006022802_39_291.jpg`）；②**账面改成与订单页同款滑动**——现制为内嵌 scroll-view（`summary.wxml:87-95` 的 `refresher-enabled`/`refresher-default-style="none"`/`pull-ball slot="refresher"`）刷新位怪异；订单页为页面级（`requests.json:4` `enablePullDownRefresh`＋`requests.js:591` `onPullDownRefresh`，无浮标）。**拟 R5-D1**：账面迁页面级滚动＋页面级下拉刷新、退场内嵌 `refresher`＋`pull-ball`（`summary.json` 现无 `enablePullDownRefresh`，迁移时开启；`pull-ball` 组件本体是否退场随 `ledger-stats` 定）。**必迁/回归清单**：`streamScrollTop` 恢复（`restoreStreamScroll`）、`measureStream`、锚定预取（`prefetchStreamTail`）、月跟随、上拉加载更新月份（`onStreamTop`）、整日分页（`onStreamEnd`）、返回恢复筛选与滚动位置；R4-D2（三卡 -17.5px 压入）/D3（hero 随滚动滑出）/D5（切回不抽动）须在新滚动模型下重验。观察项：`pages/finance/ledger-stats`（年度账面统计）仍是同模式 refresher＋pull-ball。R5 任务书待需求方排期后出具；R4 预览码与冻结 `58522d9`/`6b56897` 不动。）

> R5任务书（X）：2026-10-06（需求方回「开」→ **[A03-R5 任务书](../tasks/round-jade-02-a-r5.md) 落盘待转交 A**：账面/账单页迁**页面级滚动＋页面级下拉刷新**（订单同款），退场内嵌 `refresher`＋`pull-ball`（`ledger-stats` 不动）；含行为等价重建清单（月跟随/预取/整日分页/到顶 prepend/锚定/返回恢复）与 runner 守卫更新（原 ID 只增不减）；基线 `050e8a9`；R4 冻结 `58522d9`/`6b56897` 与预览码不动。A 先复述、X 核对后开工。）
> R5复述核对（X）：2026-10-06（**通过、可开工**：A 两处更正均成立——实测 HEAD=`ed701d9`（任务书提交本身）、报告现值 254586 B/`BACDD35B…`（§1 已由 X 更正）；D1/D2/D3/D4 方案照收，补钉/裁定四条——①`utils/navbar` import 保留（D3 表头换算要 `navH`），只删 `ledgerPageStyle`；②回顶/重置须清零 `data.streamScrollTop`（`549/677/824` 三处 restore 读它）；③内容总高只缓存、不得每帧 selectorQuery；④`captureAnchor` 改窗口带＋`pendingView` 变整页可滚（正向差异）两项准。本地常量 50/2px、不动 config。回执入 [R5 §11](../tasks/round-jade-02-a-r5.md)。）
> R5交回＋X复验（X）：2026-10-06（**通过，预览码已出**：8 文件指纹全对、报告 263871 B/`A29A64CD…` 前 254586 前缀 `BACDD35B…` 保持；离线双解释器 FAIL=0/WARN=1、pages **174/0**（＋P-176/177/178）、user 107/0、foundation 54/0、progress 66/0、consistency 26/0；模拟器首跑 03-progress 截图 automator 超时（4 图后中止、清理全绿）→ **全新实例一次有界重试通过：32 图/934 阶段 0 失败/清理三事实全绿**；R5-D1 全实证——heroTop 103→−157（整页滚动）、切回 Δ0、无 `refresher`/`pull-ball`/「已刷新」、`stopPullDownRefresh` 恰一次、到顶正反例；**预览码 TOTAL 501.3 KB/513330 B，QR=`…\jade-02a-r5-x-verify\preview-jade-r5.jpg` 47064 B/`2F572917…`（470×470）交需求方真机复看**；冻结 **`ad13941`**（8 文件）。`run-session.js` 白名单漏列已追认（S-09 最小适配，责任记 X）。真机/320/375/430、大字/读屏、键盘、真云、C 审照挂。）
> R5真机通过（需求方）：2026-10-06（扫 R5 预览码真机复看→**通过**：整页滚动＋页面级原生下拉指示器认可，原两条「太拖」「刷新位怪」关闭；**R5 代码侧（`ad13941`）＋真机侧双闭合**。仍挂：320/375/430、系统大字/读屏、键盘、真云、C 审；观察项：`ledger-stats` 内嵌刷新、`summary.wxml` 空 `style="{{ledgerPageStyle}}"` 死绑定待下轮顺手清。）
> B02交回＋X复验（X）：2026-10-06（**代码侧通过；冲突已裁定；未部署**：4 文件指纹全对、报告 28724 B/`7FF188DB…` 前 21955 前缀 `BC830C73…` 保持；投影=finance 只回对账标量、admin 旧字段过渡兼容；离线 run-jade-finance **11/0**、热修后 run-ledger **43/0**、selfcheck 双解释器 **FAIL=0/WARN=1**（cases 40/0＋1DEFECT、features 25/0、pages 174/0）；**CONFLICT-01 裁定**＝追认白名单增列 `run-ledger.js`（任务书 §4 漏列，责任记 X）＋7 条切 `actor: ADMIN`（原 ID/总数 43、语义不变；finance 负例由 FJ-01..04/11 承接），X 按 runner 热修惯例落地（run-ledger 53799 B/`2F25E144…`）；前端集成只读核对通过（summary/ledger-stats 兜底、汇总仅老板页）。冻结 **`8e79f4f`**（5 文件）。**部署/回读 MATCH/真云 smoke/滚动发布待需求方授权**；C 审/真云/模拟器/真机/多宽度照挂。）
> B02部署＋回读＋真云smoke（X）：2026-10-06（需求方授权「部署」→ **ledgerList/userList 已部署**：before 30526/`56E10CF2…`、37445/`4F6AA79E…` → after 31619/`9FB1DDF3…`、38080/`35F58882…`＋两份 package.json，**回读逐字节 4/4 MATCH**；**真云只读 smoke（admin）全过**：login role=admin、overview keys 含 rankBy/ranking、伪造 role/tenant 不改变结果、annualOverview 含 months/categoryBreakdown、list 信封+5 条、summary 全字段；全部只读、无写云端、无 PII。**未采集**：finance 真云正例（无 finance 登录态；投影由 FJ-01..04/11 覆盖＋云端字节与本地一致）、索引/混型/>1000、C 审、模拟器、多宽度/大字/读屏/真机。）
> C02候选放行（X）：2026-10-06（**第二轮实施候选冻结、放大审**：[jade-02-candidate.json](../tasks/jade-02-candidate.json)（52535 B/`B38F9CA6…`：HEAD `c0ee1c0`；相对首轮冻结 `4cafba4` 共 **71 项变化**——源码/组件/页面/样式/工具/图片 50＋docs/tasks 21；58 项首轮冻结对象复算 **57 项 0 变化**、`delivery-jade-01-b.md` 按计划只追加；22 项静态输入）＋**[C02 任务书 §11](../tasks/round-jade-02-c.md) 已放行**；C 唯一可写 `tasks/review-jade-02.md`。已知缺口随包交底：finance 真云正例、索引/混型/>1000、B00 正例、320/375/430/大字/读屏/键盘、真机矩阵。待需求方转交 C。）
> C02分诊（X）：2026-10-06（C 报告入库：[review-jade-02.md](../tasks/review-jade-02.md)（9138 B/`ED7B833B…`）→ **有条件通过（代码侧）**：0 必须改/1 建议改/2 存疑。分诊：**R-J02-C-01 已修**（`docs/76` EOF 空行＋B 任务书行尾空白 → 修复提交 `713b2f6`；`git diff --check 4cafba4..HEAD` **exit=0**）；**R-J02-S-01 采纳**（后续证据快照落 `output/`，不再只留 `%TEMP%`）；**R-J02-S-02 采纳**（下轮 candidate 生成器把 76/77/80 移出 docsFiles）。无 A/B 返工项；50 源码零漂移。**候选冻结随分诊结束**（后续变更按新 revision）。C 实跑收录：5.1 selfcheck 446P+1DEFECT、FJ 11/0、ledger 43/0、user 107/0、foundation 54/0、progress 66/0、cases 40/0+1DEFECT、features 25/0（C 机无 pwsh7）。未采集照挂：finance 真云正例、索引/混型/>1000、B00 正例、320/375/430/大字/读屏/键盘、真机矩阵。）
> B小包任务书（X）：2026-10-06（**[B2 任务书](../tasks/round-jade-02-b2.md) 落盘待转交 B**：①`oilRequest.list` 增派生视图 `booked`——`expect_at` 非空且状态 ∈ {pending,accepted}（与 staff 现所见一致，X 已核 `requests.js:168`/`oilRequest:785-789`）；②新增只读 action `stats` 四键全量计数（pending/accepted/booked/pendingConfirm；`canHandleOrders` 门、租户内、不叠加筛选）。白名单＝`oilRequest/index.js`＋`run-requests.js`（原 61 例只增不减）＋B 报告只追加；不含前端/部署。基线 `d29e6c1`；B 先复述、X 核对后开工；过闸后 X 再出 A 接线小包（预约卡可点＋三卡数字切服务端全量，保留 R3 §6.3-3 筛选期口径）。）
> B2复述核对（X）：2026-10-06（**通过、可开工**：实测 HEAD=`6177765`（任务书提交本身）；三问裁定——①本包用独立 `C.BOOKED_VIEW='booked'`，**不动 `C.STATUS_VIEW`**（X 已核 K-16 为全等比较，`run-consistency.js:189-193`；A 接线包不强制并入）；②`stats` 租户读纪律与 `list` 同源；③新增 `oilRequest|stats` 进 selfcheck 第 11 项 WARN 明细——接受，FAIL=0/WARN=1 不变。`_.gt('')`（缺失/空串→出）＋`_.or` 状态集合口径准；回执入 [B2 §11](../tasks/round-jade-02-b2.md)。）
> B2交回＋X复验（X）：2026-10-06（**代码侧通过；未部署**：3 文件指纹全对、报告 34292 B/`7260604F…` 前 28724 前缀 `7FF188DB…` 保持；实现复核=booked 共用 `bookedConditions()`（`_.gt('')`＋`_.or`，缺失/空串→出）、`C.BOOKED_VIEW` 独立常量（K-16 不动）、stats 四键租户纪律同 list；离线 run-requests **67/0**（原 61 全在位＋Q-62…Q-67：三态/叠加/非法 status/四键同构＋空库/拒绝矩阵/租户隔离）、selfcheck 双解释器 **FAIL=0/WARN=1**（第 11 项按预告新增 `oilRequest|stats`，A 接线后消失）；冻结 **`5156a0a`**（3 文件）。**部署/回读 MATCH/真云 smoke 待需求方授权**；过闸后 X 出 A 接线小包（预约卡可点＋选中态、三卡数字切服务端全量，保留 R3 §6.3-3）。）
> B2部署＋回读＋真云smoke（X）：2026-10-06（需求方授权「部署」→ **oilRequest 已部署**：before 56760/`0CBD925C…` → after 59629/`8434CE79…`＋package.json，**回读逐字节 2/2 MATCH**；**真云只读 smoke（admin）全过**：login role=admin、`stats` ok 四键全数值、`list status='booked'` ok（listLen=1、状态=pending、allActive/allBooked=true）、非法状态 INVALID_PARAM 未放宽；全部只读、无 PII。**未采集**：staff/finance 真云正例（无登录态；本地 Q-62…Q-67 已覆盖）。下一步 X 出 A 接线小包（预约卡可点＋选中态；三卡数字切 `stats` 全量，保留 R3 §6.3-3）——接线后第 11 项 WARN 明细 `oilRequest|stats` 消失。）
> A-R6接线任务书（X）：2026-10-06（**[A03-R6 任务书](../tasks/round-jade-02-a-r6.md) 落盘待转交 A**：①staff「预约」卡接线——`statStatusValue('booked')='booked'`、去掉 `onPickCircle` 静态守卫、走既有筛选/取消/滚动链（R3 第 5/11＋R4-D4）；②三卡数字切服务端 `oilRequest|stats` 四键全量（staff=待接/已接/预约；finance·admin=待接/已接/待确认；筛选期保持上次全量值 R3 §6.3-3；失败保持上次值）；③`statsReliable`/本地计数退役与缓存同步；④P-71 改写＋新增断言（原 ID 只增不减）。白名单＝`requests.{js,wxml,wxss,json}`＋两个 runner＋A 报告；不动 config/云函数/部署。基线 `698fccf`；A 先复述、X 核对后开工；接线后 selfcheck 第 11 项 WARN 明细 `oilRequest|stats` 消失。）
> A-R6复述核对（X）：2026-10-06（**通过、可开工**：实测 HEAD=`91fadd5`（任务书提交本身）；报告前缀更正为 **263871 B/`A29A64CD…`**（复述里的 254586 系旧值）；五取数时机＋筛选期不动准；`—` 呈现准（加钉：缓存 stats 加 `statsV:2` 防旧口径数字短暂回显）；`statsReliable` 直接删除准；P-179…P-183 空号已核可用；回执入 [R6 §11](../tasks/round-jade-02-a-r6.md)。）
> R6交回＋X复验（X）：2026-10-07（**通过，预览码已出**：requests.js 51589/`853EA01C…`、报告 271310/`18F6C5C3…` 前 263871 前缀 `A29A64CD…` 保持；**X 热修 runner 1 处**——A 把财务三卡 stats 断言误放账面页（该页无 `stats` 字段）致模拟器 #1 TypeError，删除后有效 runner 200372/`97FF73AF…`（财务映射由离线 P-71/P-179＋boss 段覆盖）；离线双解释器 FAIL=0/WARN=1（pages **179/0**、user 107/0、foundation 54/0、progress 66/0），**第 11 项 WARN 明细 `oilRequest|stats` 已消失**；模拟器全新实例 **32 图/951 阶段 0 失败/清理三事实全绿**——staff 三卡=夹具 stats 4/2/3、boss=4/2/1、预约卡点击→`status:'booked'`＋选中 `#2D6A55`＋全屏位 370.67、再点取消不滚；**预览码 TOTAL 501.7 KB/513756 B，QR=`…\jade-02a-r6-x-verify\preview-jade-r6.jpg` 46944 B/`2BAD24F1…`（470×470）交需求方真机复看**；冻结 **`91b06aa`**（4 文件）。真机/320/375/430、大字/读屏、键盘、真云、C 审照挂。）
> R6复看补充（X）：2026-10-07（需求方「没有可看的数据」→ X 只读探针：真云 admin 视角 **订单 12 条**（待接1/完成4[含待确认1]/取消3/终止4）、`stats={pending:1,accepted:0,booked:1,pendingConfirm:1}`；**「预约」卡仅 staff 可见**（老板号订单页无此卡）→ 结论：不是没数据，是老板号看不到本轮主变更。X 测具补图 23c/23d（tool-only，runner v3 200901/`6A8EFFF2…`；**34 图/956 阶段 0 失败**），23d=预约卡 `#2D6A55` 选中态实图（待接4/已接2/预约3）；应用代码仍=冻结 `91b06aa`。）
> 交接刷新＋测试数据（X）：2026-10-07（需求方：「1.造数据 2.交接文档」。①按授权造 2 张真云测试单——A=`5ff1e8726ac5280c00d7ef6e35650425`（待接、无预约时间）、B=`f84116646ac5280d02e88b9c4da84c1f`（pending+「后天下午」→ 已转 accepted），备注「测试数据（X造，可终止）」；造后探针：**待接2/已接1/预约2**（list 14 条）——staff 页三口径现可区分；复核后由 X 终止清理。②`docs/77` 已刷新：顶部总览＋「新 X 开场提示词」更新到当前状态（R3–R6/B02/B2/C02 全闭合；下一步选项=第三轮／C 增补／证据矩阵）。）
> C增补审出包（X）：2026-10-07（需求方点「C审」→ **第二轮实施候选·增补已冻结**：[jade-02-candidate-addendum.json](../tasks/jade-02-candidate-addendum.json)（**16915 B / `FC8FFE3AE7F6D093BB613CD4BA1EA8F9186396D0F7E86B95D634E3C49E95D912`**）——基线＝C01 候选 HEAD `c0ee1c0`、HEAD＝`4d5ed28`。**Δ 17 项**：源码 5＝`oilRequest/index.js` 59629/`8434CE79…`（B2）、`requests.js` 51589/`853EA01C…`（R6）、`run-jade-user.js` 200901/`6A8EFFF2…`、`run-pages.js` 454197/`75880870…`、`run-requests.js` 64255/`7B9F64F9…`；docs/tasks 8；状态文档 3（76/77/80 按 R-J02-S-02 移出冻结，`tasks/round-jade-02-c.md` 列入 excludedFromFreeze 防自引用）。**C01 已审对象复算 132 项→8 项变化全部在 Δ 内、`unexpectedCount=0`**（其余 124 项须零变化）。[C 任务书 §12](../tasks/round-jade-02-c.md) 已放行：**唯一可写文件改为 `tasks/review-jade-02-addendum.md`**；原 `tasks/review-jade-02.md`（9138 B/`ED7B833B…`）保持逐字节不变。X 侧实跑：双解释器 selfcheck FAIL=0/WARN=1（WARN 明细已无 `oilRequest|stats`）、pages 179/0、requests 67/0、user 107/0、foundation 54/0、progress 66/0、finance 11/0、ledger 43/0、session 18/0、cases 40/0＋1旧DEFECT、features 25/0、services 11/0、records 41/0、probe 7/0、contracts 26/0；`oilRequest` 本地字节＝云端已部署（回读 2/2 MATCH）。**待需求方转交 C**；未采集照挂：finance/staff 真云正例、320/375/430、大字/读屏/键盘、R6 真机。）
> C增补审分诊（X）：2026-10-07（C 报告入库 [review-jade-02-addendum.md](../tasks/review-jade-02-addendum.md)＝**7908 B / `C77EEDA653D467637B2F37CD6A4D66B7D842EA247DBB7E7B1BD09F898A939C1B`** → **有条件通过（代码侧）：0 必须改 / 1 建议改 / 0 存疑**。**R-J02-C02-01 采纳**：`tasks/round-jade-02-c.md` 同时在 `reviewInputs`（冻结旧值 9473/`57C59375…`）与 `excludedFromFreeze`（声明不记 hash），自相矛盾 → X 从 `reviewInputs` 移除该条目（**27→26**）并**复冻** [jade-02-candidate-addendum.json](../tasks/jade-02-candidate-addendum.json)＝**17617 B / `09835D2FCD5186BA7A355B848FC1B94E9D1588C3F01EE5819E524EBA410BBBB4`**（`supersedes` 记录被替代版本 16915/`FC8FFE3A…`@`27abdcc`）；受审集合逐项 hash 未变（源码 5＋docs/tasks 8＋`c01Drift` 132/8/0）。分诊入 [70 §3.13](../docs/70-stage-report.md)＋[80 附录](../docs/80-verification.md)。C 独立复算与 X 记录一致（prior 5/5 全对、docsFiles 8 项零失配、余 124 项零变化）；C 实跑 requests 67/0、pages 179/0、user 107/0、foundation 54/0、progress 66/0、FJ 11/0、ledger 43/0、cases 40/0＋1旧DEFECT、features 25/0 只增不减。**候选冻结随本次分诊结束，复冻版为准**。同期真云测试数据已按需求方点选「终止清理」终止两张（`5ff1e872…`／`f8411664…`，走云函数 `oilRequest.updateStatus`＋守卫，不直写库）：只读复核 14 条＝terminated 6/cancelled 3/pending 1/done 4、无遗留活跃测试单、stats 回到 1/0/1；开发者工具仍处自动化模式（未关闭）。未采集照挂：finance/staff 真云正例、320/375/430、大字/读屏/键盘、R6 真机、C 机 pwsh7。）
> 第3轮启动（X）：2026-10-07（需求方「开」→ 第三轮第一包 **[B01 任务书](../tasks/round-jade-03-b.md) 落盘待转交 B**：新建 `statistics` 云函数实现 DEV-05 契约版本1 四 action（`moneyOverview`/`customerOverview`/`customerRanking`/`customerDetail`）＋独立测试 `tools/local-test/run-jade-statistics.js`；白名单＝`cloudfunctions/statistics/{index.js,package.json}`＋该测试＋B 报告只追加。**X 本包冻结的关键机制**：①信封＝成功 `{code:0,message:'ok',data}`、失败字符串码（DEV-05 §5.7 八码，不新增）；②鉴权＝`users.role==='admin'` ∧ 在用 ∧ 未注销 ∧ 有租户，`platform_admin` 不豁免，禁止 openid 名单；③口径照 DEV-04（经营订单三条候选分支、纯欠款单不得被 `paid>0` 过滤、消费＝Σ(paid+debt) 按 `recorded_at` 归期、元→分走字符串定点不用浮点、人数三定义、欠款 `max(0, Σdebt−settled)`）；④**排行快照与游标**（DEV-05 要求「由 B01 任务书明确」→ X 定：`snapshotVersion=sha256(排序后 身份|消费|笔数|升量)`，游标 `base64url{v,tenant,periodType,period,sort,offset,snapshotVersion}`，服务端每次重算比对、不符即 `CURSOR_EXPIRED` 且不返回任何行；不下发身份、不采信客户端金额/身份）；⑤完整扫描不得依赖默认 20/100 条、不得 `.limit(1000)` 当完整，超限返回 `AGGREGATION_INCOMPLETE`；⑥本地替身 `_.in` 未实现（用 `_.or`），新增 S-01…S-12＋SB-01…SB-10。顺序＝**B01 → X 契约/后端验收 → A05**；本包不部署、不建集合/索引，过闸后由 X 授权部署。未采集照挂：finance/staff 真云正例、320/375/430、大字/读屏/键盘、R6 真机、C 机 pwsh7。）
> B01复述核对（X）：2026-10-07（**通过、可开工**：实测 HEAD=`6907352`（任务书提交本身；相对任务书写值 `69c1a93` 仅 76/77/任务书三文件、**代码零差异**）；七问裁定＋补钉三条入 [B01 §11](../tasks/round-jade-03-b.md)。要点：`pendingCount` 沿用既有待确认视图（`requests` 的 `done∧confirmed===false`）**不按期间**、严格本租户（不放宽 `platform_admin`）→ **A05 文案不得写「本月/本期」**；畸形金额边界＝待确认行整行跳过且不检查其金额、其余行金额「存在但不可解析」→`DATA_INCONSISTENT`、**字段缺失≠畸形，按 0**；`expenseComposition` 只列非零分类、无支出为 `[]`（与 `incomeComposition` 恒三键的不对称是 §5.6 既定形态，A05 不得改）；非 ranking 传 `pageSize/cursor` → `INVALID_ARGUMENT`；客户判据＝同租户∧未注销、**不额外限定 `role`**；`MAX_SCAN_ROWS=5000` 超预算 → `AGGREGATION_INCOMPLETE`（**登记已知限制**：>5000 行时统计页稳定不返回部分值，预聚合排后续轮）；`ledger_entries` 用 `confirmed===true`、`oil_records` 用 `confirmed!==false`；本包不用 `aggregate`，完整性靠 SB-09 的 >5000 条夹具证明。）
> B01复验（X）：2026-10-07（**未通过——1 必须改 ＋ 1 建议改**。交回 4 文件指纹全 MATCH（`statistics/index.js` 28874/`6B4C57C8…`、package.json 222/`195117DD…`、run-jade-statistics 48157/`22438F6A…`、报告 43655/`E4D5222F…`，前 34292 前缀 `7260604F…` 逐字节保持）；离线双解释器 FAIL=0/WARN=1、run-jade-statistics 25/25、既有七套件不回退、diff-check=0。**X 独立复验**（自建夹具、不读 B 用例，`tmp/jade-03-b01-x-verify/`）11 PASS／1 FAIL：**R-J03-B01-01【必须改】`statistics/index.js:629-631` 把 `users.debt_settled_total`（元）当「分」去减 `debtByIdentity`（分），`currentDebtCents` 偏低**——实测 300 元欠款−100 元结清 → 期望 20000 分、实测 29900（证据：`userList:521/532/580`、`oilRequest:240-254` 均为元）；**R-J03-B01-02【建议改】`scanRows`（:251）的 skip/limit 跨页扫描无 `orderBy`**，同仓 `ledgerList.fetchAll`（:189-200）先例是带排序的（未复现，属代码审读）。退修单入 [B01 §12](../tasks/round-jade-03-b.md)，证据入 [80 附录](../docs/80-verification.md)。**本包未冻结、未提交代码、未部署**；B 修完交回后 X 复跑同一命令集全绿才冻结。）
> B01复验第二轮（X）：2026-10-07（**通过，候选已冻结 `211ba87`；未部署**。退修 4 文件指纹全 MATCH（`statistics/index.js` 29191/`26AB1A6B…`、run-jade-statistics 50614/`CC0D6415…`、报告 47494/`B158EABB…` 且前 43655 前缀 `E4D5222F…` 逐字节保持、package.json 222 未改）；两处修法 X 已读源码实证——`currentDebtCents` 先 `moneyCents(target.debt_settled_total,'SETTLED')`（:632）、`scanRows` 加 `.orderBy('_id','asc')`（:252），全文件再审无第二处单位混用。**X 独立夹具 12/12**（上轮 11/12，唯一红灯 X-07 转绿）；B 套件 27/27（+SB-11 结清额非 0、SB-12 250 条跨页）；双解释器 FAIL=0/WARN=1；既有七套件不回退；diff-check=0。**下一步＝待需求方授权部署**（`statistics` 新函数 → 回读 MATCH → 真云 admin 只读 smoke 四 action），过闸后 X 出 A05。未采集照挂：真云正例、索引/性能、>5000 行真云表现、A05 接线、320/375/430、大字/读屏/键盘、真机、C 独立审查。）
> B01部署＋回读＋真云smoke（X）：2026-10-07（需求方授权「部署」→ **statistics 已上真云，云端＝冻结版 `211ba87`**。部署过程如实记录：第 1 次被腾讯云「函数处于 Creating 状态」挡下、第 2 次 `ECONNRESET`、第 3 次 CLI 长时间无输出后最终返回 `timeout waiting for function to deploy`（**本地等待超时**，未再重试）——**代码实际已上传成功**（首次创建新函数「建完即抢传代码」是已知时序坑）。**回读逐字节 2/2 MATCH**：`statistics/index.js` local=cloud=29191/`26AB1A6B…`、`package.json` 222/`195117DD…`；下载目录含 `node_modules` → `--remote-npm-install` 生效。**真云只读 smoke（admin，四 action）全过**：新信封 `[code,data,message]` 生效；moneyOverview 2026-10 income 1102700／expense 200223／balance 902477 自洽、trend 31 桶、收入构成三键合计=总额、支出构成只列非零；customerOverview registered 1／new 0／consuming 1／500 分／1 笔／1 升且 Σ桶=总额；customerRanking totalCustomers 1、rank 连续、snapshotVersion 64 hex、无身份泄露；customerDetail 与排行首项一致、`debtAsOf===asOf`；**反例五连全对**（保留字段／坏期间／未知 action／垃圾游标／非-ranking 参数 → `INVALID_ARGUMENT`×4＋`CURSOR_EXPIRED`，data 全 null）。旁证只读 `userList.list` 角色分布 total=3 `{user:1,staff:1,admin:1}` deleted=0 → `registeredCustomerCount=1` 与数据相符（账号构成较 2026-10-02 记录有变化，属数据变化）。**下一步＝X 出 A05 任务书**（老板「统计」＋「客户」两面＋底栏补到 4 格）；接线前 selfcheck 第 11 项会持续报四条 `statistics|…` 明细，属预期。未采集照挂：>1000 条/索引与性能、>5000 行真云表现、staff/finance 真云反例、320/375/430、大字/读屏/键盘、真机、C 审查。）
> 第三轮A05任务书（X）：2026-10-07（**[A05 任务书](../tasks/round-jade-03-a.md) 落盘待转交 A**（基线 `25dc0b2`）：①**UI-08 老板统计**（重构 `pages/finance/ledger-stats`，标题/期间→**金额｜客户**分段开关→摘要→图→构成或消费排行→口径说明；接已部署的 `statistics.moneyOverview/customerOverview/customerRanking`）②**UI-09 老板客户**（`pages/admin/users`：品牌→搜索→列表→管理工具，**按 `userId`** 进详情）③**UI-23/UI-25**（`user-detail` 加期间统计块与消费折线；管理项**保持现有许可**）④**底栏 3→4 格**（账单/订单/统计/客户，达成 4/2/2/4）。新增 `components/customer-trend`＋`utils/statistics.js`；白名单 10 项，**本包零云函数改动**。**X 冻结点**：只用现成接口（X 已逐个核过 `userList.list/detail/setRole/setActive/deleteUser/settleDebt/unlockDebt`、`agentCode.pendingChanges/acceptChange/rejectChange/status` 全存在）；统计页图标**复用既有** `images/jade/*/chart-no-axes-combined.png`（五种色调已在库，**不新增素材**）；`pendingCount` 文案**只能写「当前待确认」，不得写「本月」**；ART-07 十条逐条可验（人数两线/消费单线/不双轴/过去 0 未来 null「未发生」/当前桶「截至当前」/点选取值/「查看文字数据」/轴字 ≥12px、小屏 ≤4 刻度/不用平滑曲线/红色不用于低消费）；人数**禁止把桶相加当期间总数**；排行「前 5」是前端折叠、`CURSOR_EXPIRED` 重拉第一页；`currentDebtCents` 标「当前」不归期间；**本页滚动/刷新按 R5 同款迁移**（退场内嵌 `refresher`＋`pull-ball`，76 里该观察项随本包闭合）；接线后 selfcheck 第 11 项四条 `statistics|…` WARN 明细必须消失。未采集照挂：真机、320/375/430、大字/读屏、键盘、C 审查。）
> A05复述核对（X）：2026-10-07（**通过、可开工**：实测 HEAD=`eff9186`＝任务书写值 `25dc0b2` ＋任务书提交本身（代码零差异）；A 的只读复核 X 逐项复算全 MATCH（任务书 16692/`9DB9DDE7…`、ART 27686/`517EFAD5…`、DEV 49734/`CA95DD46…`、报告 271310/`18F6C5C3…`；两新增件不存在；图标五色调在库；config 无 `stats`；`ledger-stats.json` 确含 `initialRenderingCache:"static"`）。**六处裁定入 [A05 §11](../tasks/round-jade-03-a.md)**：①**R5 迁移范围＝只要**页面级滚动＋页面级下拉（结束恰一次 `stopPullDownRefresh`）＋退场 `pull-ball`/`refresher-*` 死引用＋返回恢复位置；**不迁** summary 的月份锚定/预取/整日分页；②`initialRenderingCache:"static"` **删**（R4-D5 同源风险）；③「查看文字数据」由组件内置折叠区＋`showData:{open}`，文字必须来自服务端同一组 `trend`；④排行：展开先给已取 20、到底无“加载更多”、翻页手动走 `nextCursor`、**下拉/切期间丢弃已翻页并折叠回前 5**；⑤UI-23 期间由来源带参、无参默认本月、**不加期间切换控件**；⑥run-pages 改写清单照准但**原 ID 一个不能少**＋报告须给「原语义→新语义→等价理由」，结构已变的（如 P-103 的 12 命中层）必须写**不弱于**的新断言。**硬约束**：`users.wxml` 必须保留 `bind:dbltap="onUserDblTap"`（`run-jade-user.js:1008` 断言，该文件不在白名单）；**补钉**：四条 `statistics` 请求必须写成**字面量**直接落在 `pages/**`（selfcheck 第 11 项只扫 `pages/**`，`utils/statistics.js` 不得做唯一请求入口），否则 WARN 不会消失。另登记新观察项：`pull-ball` 在本包后将无页面引用，**本包不删组件文件**，删否待 X 后续裁定。未采集照挂：真机、320/375/430、大字/读屏、键盘、C 审查。）
> A05闸门第一轮（X）：2026-10-07（**除一项外全绿 → 退修 [A05-R1](../tasks/round-jade-03-a-r1.md)**。A 报的关键件指纹 X 逐项复算全 MATCH（`ledger-stats.js` 34790/`AE19AD72…`、`users.js` 11338/`212EDAC2…`、`user-detail.js` 12422/`7303968C…`、`customer-trend.js` 13241/`4C471FFE…`、`utils/statistics.js` 19059/`B53E4765…`、`config.js` 25586/`5210BB4B…`、`run-pages.js` 448448/`66A84275…`、`run-jade-stats.js` 25214/`2CF88926…`；报告 288348/`56ED2284…` 前 271310 前缀 `18F6C5C3…` 保持）；X 复跑：run-pages **185/0**（+P-184…P-189）、run-jade-stats **19/0**、其余八套件不回退；**selfcheck 第 11 项四条 `statistics|…` WARN 已消失＝接线属实**。**X 本轮改测试工具四处**（前提已变的升级，非放宽）：JU-01 改「admin 含 stats 且四件套存在」（保留无死入口意图）、JF-18 三键→四键、JF-43 八图标→九图标（增 `stats:'chart-no-axes-combined'`）、K-20 去掉「统计页须仍发年度请求」旧前提；**并新增 K-27**（统计页三条＋详情一条只走 statistics、不得回落 ledgerList）。⚠️ **编号更正**：该断言 X 首版误写成 K-22（撞号，K-22 是 `ledgerList.remove` 契约），A 在 A05-R1 复述中指出，X 已改名 **K-27** 并同步本文/77/80/R1 任务书。**阻断项 R-J03-A05-01**：A 自留的年度兜底（年模式遇 statistics 服务类错误回落 `annualOverview`）→ K-27 实测 `statsNoLedgerList=false` → **裁定删**（该兜底是为满足旧 K-20 而存在，且两页各有一套实现算同一指标，回落＝同页混口径）。退修白名单 **4 文件**（含 `ledger-stats.wxml`：X 已授权只删第 93 行那条 `wx:if="{{money.data.fallback}}"` 死分支；`jade-stats-empty` 类与 JS 里 `normalizePeriod` 的 `fallback` 局部变量**保留**）。**当前 selfcheck＝FAIL=1/WARN=1（NOT READY）——这一红是新增守卫打中兜底，不是 A05 回归**；退修交回后应回到 FAIL=0。未采集照挂：模拟器出图与 preview（等退修后一并做）、真机、320/375/430、大字/读屏、键盘、真云、C 审。）
> A05闸门第二轮（X）：2026-10-07（**离线全绿 → 候选冻结 `5ee56e5`（21 文件，+4700/−2530）；模拟器授权态出图未采集**。退修 4 文件指纹全 MATCH（`ledger-stats.js` 31143/`17F96B9F…`、`ledger-stats.wxml` 14445/`CB2170B1…`、`run-jade-stats.js` 25438/`E6A191E6…`、报告 293972/`760368B4…` 且前 288348 前缀 `56ED2284…` 逐字节保持）；X 独立跑残留检索：三页无 `ledgerList`/`annualOverview`/兜底文案/`money.data.fallback`，仅剩 §10 钉保留的期间默认值 fallback；X 读源码复核 `loadMoney` 单路径＋seq 竞态守卫＋失败态、`CURSOR_EXPIRED` 复位路径。**离线**：run-consistency **27/0（K-27 转绿）**、run-pages 185/0、run-jade-stats 19/0、user 107/0、foundation 54/0、ledger 43/0、requests 67/0、records 41/0、jade-finance 11/0、jade-progress 66/0、session 18/0、双解释器 selfcheck FAIL=0/WARN=1（四条 `statistics|…` 仍缺席）、diff-check=0。**预览码已出**：TOTAL 542.1 KB/555139 B，QR=`…\Temp\jade-a05-x-verify\preview-a05.jpg`（46567 B）**交需求方复看**。⚠️ **模拟器授权态出图未采集**（工具层故障：IDE 重启后 `page.$$()` 取不到节点、`page.data()`/`evaluate` 多次超时、入口页 `onRetry` 后 `reLaunch` 静默不跳；6 个脚本方案均只拿到部分图）——唯一有效实图＝**S4 无权限态**（会话缺失时正确渲染「当前身份无法查看」＋回退按钮、不渲染数据，符合 §6-B/§6-J）。未采集照挂：金额/客户/详情授权态出图、真机、320/375/430、大字/读屏、键盘、C 审。）
> A05-R2返修单（X）：2026-10-07（需求方「A 复工几次都是一坨，你来比对出任务」→ X 先定边界再比对：**工作区有 9 个未授权、未验证的自称「A05-R2」改动**（组件 3＋统计页 3＋报告＋两 runner；组件头注释自述 R2），按「没拿到任务书不许开工」**不算交付**，冻结基线仍是 `5ee56e5`。**X 的可证明比对结论**：①**图上点选被删**——R2 把 `onCanvasTap`/`customer-trend__tip` 整段换成下拉 picker，与 ART-07 第 5 条冲突（点选/触摸是主路径，日期选择器只是无障碍**补充**）→ 必须恢复；②**非令牌色** `#2E3338`（图表气泡底色，ART-02 无此色）；③逐条核过、**判为保留**的：期间/粒度「本月·按日／本年·按月」与 ART-07 第 1 条一致（目标稿 atlas 的「近 6 个月/全年」是设计预览，不作验收依据）、`expenseComposition` 卡（DEV-05 §5.2 明确要求两个构成字段）；**判为回滚**的：模式开关由分段（`role=tablist/tab`）被改成 chip、组件事件名契约漂移。返修单＝[A05-R2](../tasks/round-jade-03-a-r2.md)（D1 恢复图上点选＋保留 picker/文字数据为补充；D2 未授权改动逐条归位表；D3 清非令牌色；D4「目标值→实现值→改后值」逐项表；D5 UI-23 顺序复核；**D6 视觉证据由 A 出**——X 侧模拟器本轮坏：`page.$$()` 取不到节点、`page.data()/evaluate` 超时、`reLaunch` 静默失效，6 个脚本方案均失败，只拍到「无权限态」一张）。⚠️ **X 看不到渲染**：视觉层的「一坨」无法仅凭源码比对穷尽，**已请需求方给 1 张手机截图或 2–3 条具体症状**以扩充条目。未采集照挂：授权态出图、真机、320/375/430、大字/读屏、键盘、C 审。）
> A05-R2重写＋回滚＋模拟器二次尝试（X）：2026-10-07（需求方给了 **7 张真机截图**并指示「**先回滚再出任务**」→ ①**回滚**：A 那 9 个未授权改动先存补丁 `tmp/jade-a05-gap/r2-unverified.patch`（99782 B），工作区回到冻结候选 `5ee56e5`，关键文件与冻结 blob 逐字节 SAME（已核）；②**模拟器第二次尝试成功**：拍到冻结版**授权态实图** `tmp/jade-a05-gap/shots-g/g01-money.png`（真云数据：收入 ¥11,027／支出 ¥2,002.23／当前待确认 1／31 个日桶），实看确认冻结版头部**四枚分段挤一行、第 4 枚「客户」被右缘裁切**；③**[A05-R2 任务书按证据重写](../tasks/round-jade-03-a-r2.md)**：D1 期间/模式分段**分两行**不裁切（≥44px／14px／选中 `#2D6A55`，`role` 保留 tablist/tab）；D2 趋势图 **Y 轴按当前粒度桶值取上限**（两版都有：按日只有 10-01 有数，却画到 ¥1.1万，柱高与刻度不自洽）；D3 客户摘要第三卡「消费合计 5」**缺单位**；D4 收入构成**环图 2 块 vs 图例 3 条**不一致（0.0% 仍占图例）；D5 客户页标题「客户列表(3人)」与摘要/内容矛盾（**X 裁定保留全量账号列表、改标题为「账号列表（已加载 N 人）」**）；D6「归属申请（**）**」空括号（模拟器读数 `pendingChanges:[]` —— 是数组不是计数）；D7 **恢复图上点选**（picker 与文字数据仅作补充）；D8 归位表＋量值表＋≥6 张原图。证据说明：需求方 7 张是真机拍摄的 **R2 状态**；冻结版实图只拿到 g01 一张，g02/g03 因入口页/会话问题不可用作客户模式与客户页证据。未采集照挂：客户模式授权态实图、320/375/430、大字/读屏、键盘、C 审。）
> A05-R2复述核对＋D2撤回（X）：2026-10-07（A 复述提出「按代码 D2 不成立」，X 用**真云逐桶探针**裁定：`moneyOverview{2026-10}` ＝ 10-01 收 ¥22.00/支 ¥2.23、**10-02 收 ¥11,002.00/支 ¥2,000.00**、10-03 收 ¥3.00（合计收入 ¥11,027／支出 ¥2,002.23，与页面一致）→ **轴 ¥1.1万＝桶最大值取整、那根满高柱就是 10-02，前后端都对 → D2 作废**（不许改取轴/柱高，也不许加"桶 max≪合计"特判；观感问题另开单）。**两问裁定**：①颜色令牌**纳入本包**（D3：冻结版仍走 `CONFIG.ledger` 旧盘 `#43A047/#F57C00/chartPalette` ＋气泡 `#2E3338`，均非 ART-02，迁到 `#2D6A55/#896142/#426B80/#C5221F/#5D7066/#D7E2DA` 并全页复扫零非令牌色）；②**行尾准 A 提议**：回滚因 `core.autocrlf=true` 还原成 CRLF 与 LF 指纹不符，开工前先把 9 个文件转回 **LF**（只改行尾），X 已登记该环境陷阱（是否加 `.gitattributes` 由 X 后续裁）。任务书按真数据重写＝[A05-R2](../tasks/round-jade-03-a-r2.md)：D1 分段分两行不裁切（≥44px/14px/保留 tablist/tab）、D3 颜色令牌、**D4 客户模式缺「在册/消费/新增注册」摘要**（回滚后 wxml 客户模式只有客户趋势＋消费排行；补摘要，人数「位」、金额 `¥`＋两位小数）、D5 收入构成 0.0% 不进图例（`legendOf:113-123` 无过滤）、D6 客户页标题改「账号列表（已加载 N 人）」（保留全量账号列表）、D7 归属申请绑 `pendingChanges.length`、D8 **不许删图上点选**（冻结版组件本有 `onCanvasTap`+tip，R2 删了；picker 只能作补充）、D9 归位表＋量值表＋≥6 张原图。未采集照挂：客户模式授权态实图、320/375/430、大字/读屏、键盘、C 审。）
> A05-R2闸门（X）：2026-10-07（**通过 → 候选冻结 `437aae5`（10 文件）；预览码已出**。10 文件指纹全 MATCH，报告前缀 `293972/760368B4…` 逐字节保持；**10 文件全 LF**（回滚产生的 CRLF 已按裁定转回）。X 复跑：run-consistency **27/0**（K-27 PASS）、**run-pages 190/0**（P-190…P-194）、**run-jade-stats 21/0**（JS-20/21）、user 107/0、foundation 54/0、finance 11/0、progress 66/0、ledger 43/0、requests 67/0、records 41/0、session 18/0、diff-check=0。逐条复核（读源码＋目视 A 的 8 张模拟器原图，X 目视前先缩图）：**D1** ✅ 分段拆两行（`switchcard{flex-direction:column}`＋`seg{width:100%}`，实图两行完整不裁切、role=tablist 保留）；**D2** ✅ 未动取轴/柱高；**D3** ✅ 三份 wxss 零非令牌色（X 独立扫）；**D4** ✅ 摘要卡**本来就在**（冻结版 `data-part="customer-summary"`，**X 上次用过滤式结构 dump 误判为"缺"→ 已更正**）、单位统一「位」；**D5** ✅ legendOf 过滤 0/0.0%；**D6** ✅ 标题「账号列表（已加载 N 人）」（实图确认）；**D7** ✅ 绑 `pendingChanges.length`，0 态显示「暂无待处理的换代理申请」（实图确认）；**D8** ✅ `onCanvasTap`+`__tip` 均在；**D9** ✅ R2-4/5/6 三件套＋8 张原图。**遗留（非阻断·建议改）**：人数单位不统一——摘要/排行「位」、趋势图 `unitText='人'`（`customer-trend.js:68/107`），系 X 在 D4 定「位」的连带，等需求方一句话定方向。**预览码**：TOTAL 542.4 KB/555383 B，QR=`…\Temp\jade-a05-r2-x-verify\preview-a05-r2.jpg`（46841 B）交需求方复看。未采集照挂：真机、320/375/430、大字/读屏、键盘、页面真云联调（本轮仅模拟器读真云数据）、C 审。）
> 视觉标准机械锁＋A05-R3开工单（X）：2026-10-07（需求方「你是所有都没按标准！把 PDF 所有标准写死进开工」→ X 先把标准**机械化**，不再靠人抄：①**`tools/build-t2-lock.cjs`** 从 T2 稿源（`…\jade-selected-preview.html`，SHA `A831E5BA…`）**机械提取全部 304 条规则 / 23 个令牌 / 25 个页面** → **`docs/ui-redesign/t2-visual-lock.json`**（94988 B，源 SHA 锁死，改图纸必须重跑）；②**`tools/check-t2-lock.cjs`** 按 lock 逐属性核对实现（变量与色值先归一，避免假差异）→ **当前 FAIL=10**：`.jade-kpi-row/.jade-kpi/.jade-kpi__label/.jade-kpi__value/.jade-mode/.jade-mode__item/.jade-choice` **七类不存在**＋**三页三套旧类**（账单 `jade-ledger-card`／订单 `jade-stat`／统计 `jade-stats-summary__cell`）；`jade-main-panel` 与 `jade-main-primary` 经核**已等于 T2**。另量出两条同源不一致：页面左右内边距**账单 18px vs 订单 20px**、订单列表面板 `padding-bottom:4px`（不满足 T2 的尾部预留）。③**[A05-R3 开工单](../tasks/round-jade-03-a-r3.md)**：建**一套**统一类（值全取 lock）＋三页换类＋统计/客户页照 T2（hero 大数值＋标签、模式 `.jade-mode`、粒度/筛选 `.jade-choice`、趋势照 T2、排行「查看全部 N 位」、口径折叠、客户页筛选胶囊与标签式行）＋**P0 修「消费金额点不开」**（组件事件名大小写＋`compute()` 覆盖 `innerMode` 两处）＋用户定三条（金额趋势近 6 个月可横滚、客户列表保留全量、期间/粒度收成 hero 两个小块并删「月度｜年度」大按钮）；**硬门槛＝`check-t2-lock.cjs` 必须 PASS**，X 冻结时把它接进 selfcheck 常驻。④**责任认定**：前两轮"每次都不一样"的根因是 X 没把跨页一致与全量视觉值写进开工与验收——本轮起以 lock 为准，不再以人抄为准。）

> A05-R3升级为「删旧重写」（X）：2026-10-07（需求方：「把之前的旧统计全删了，不要再用之前的东西改个颜色糊弄我，重写，上网」。X 三条动作：①**把"删旧"变成机器断言**——`check-t2-lock.cjs` 增「统计页去旧」四条：不得 `require('utils/ledger')`、不得读 `CONFIG.ledger`、不得调 `pieLayout(`、不得用 `barMidRatio` → **当前 FAIL=14**（原 10＋新 4）；②**联网核过技术选型**：ECharts 小程序版 `ec-canvas/echarts.js`＝**1,017,477 B**，而当前整包预览 **542 KB**，且本项目小程序端**零依赖零构建** → **冻结为：不引库，用原生 `<canvas type="2d">` 按 T2 几何自绘**（T2 稿本身即坐标/路径绘制，可 1:1 复刻）；③**[A05-R3 开工单](../tasks/round-jade-03-a-r3.md) 改为整页重写版**：统计页四件套允许全量替换、白名单加 `styles/jade.wxss`、三页换统一类、统计/客户页照 T2、P0 修「消费金额点不开」、期间/粒度收成 hero 两块并删「月度｜年度」大按钮、金额趋势近 6 个月可横滚、客户页保留全量账号＋T2 行样式；硬门槛＝`check-t2-lock.cjs` 从 **FAIL=14→PASS**，X 冻结时接进 selfcheck 常驻。注：`utils/ledger.js` 与 `CONFIG.ledger` **本体保留**（summary/requests/complete-sheet 仍在用），只是统计页不许再用。上游 [T2 lock 与旧记录] 见下一条。）

> A05-R3复述核对＋四裁定（X）：2026-10-07（**通过、可开工**。①**Q1 准 (a)：X 自己改 `run-jade-user.js` 且已改完**——`JU-103` 改断 `jade-kpi--selected`；`JU-106` 三条旧 CSS 断言改为统一类（`.jade-kpi__label` 12px／`.jade-kpi__value` 19px／`.jade-kpi--selected .jade-kpi__value{color:#FFFFFF}`）；模拟器路径 15 处选择器换 `.jade-kpi*`；**现状 105 PASS/2 FAIL，两条红就是本轮任务**；旧 CSS 两组规则**物理删除**；统一选中态类名＝`.jade-kpi--selected`。②**Q2 准 (a)：客户页筛选走前端本地筛**（X 已核 `userList/index.js:222/227` 每行带 `total_debt` 与 `created_at`）——约束：点「有欠款/新客户」先把剩余页拉全（≤10 页），拉不满则行内提示「仅按已加载 N 条筛选」；口径 有欠款=`total_debt>0`、新客户=本月注册（Asia/Shanghai）；**不派 B 包**。③**Q3 准 A 的读法（也是更正我的话）**：严格按 lock 三等分＋长数字换行，**不做单颗变宽**。④**Q4 准 A 的方案**：窗口＝含 hero 选定月往前 6 个月，数据用年度调用按月切、跨年补一次上一年再合并；向左滚过左界再追加更早 6 个月；客户模式按月＝当年 12 个月不横滚。⑤用例迁移范围照准（run-pages 29 例原 ID 不减＋逐条等价说明；JS-11/20 改断大小写双发；新增 P-195 起、JS-22 起）。回执全文入 [A05-R3 §6](../tasks/round-jade-03-a-r3.md)。）

> A05-R3闸门（X）：2026-10-07（**除一项外全绿 → 定向退修 [R3-R1](../tasks/round-jade-03-a-r3-r1.md)**。16 文件指纹全 MATCH、报告前缀 `306760/2AEF3254…` 保持；**第一门槛 `check-t2-lock.cjs`＝PASS**（14 条全清：7 个统一类按 lock 值在位＋三页同用 `jade-kpi`＋统计页去旧四条）；离线全绿：consistency 27/0、**run-pages 194/0**、**run-jade-stats 25/0**、**run-jade-user 107/0**（X 加的 JU-103/JU-106 转绿）、foundation 54/0、finance 11/0、progress 66/0、ledger 43/0、requests 67/0、records 41/0、session 18/0、双解释器 selfcheck FAIL=0/WARN=1（四条 `statistics|…` 缺席）、diff-check=0。**目视核对**（X 先缩图再看账单/订单/统计三张）：三页顶部三胶囊**位置尺寸圆角已一致**（用户点名项达成）；统计页 hero＝「经营统计」＋大数值＋标签＋两个 `.jade-choice`；金额/客户为 `.jade-mode`；趋势＝万元＋分组柱；P0「消费金额切换」有实图 `r3-stats-customer-spend.png`＋JS-22 佐证。**唯一阻断 R-J03-A05-R3-01**：胶囊金额被劈成两行（`¥11,027.0` / `0`）——根因是值取「¥＋两位小数」而 lock 允许任意换行；**裁定按 T2 的 `money()` 口径改**（千分位、去整数尾零、**不带 ¥**；hero 仍带 ¥），账单/订单同口径。**残留已登记（非阻断）**：`user-detail` 仍用 `.jade-stat__label/__value`，`jade.wxss` 因此留 2 条兼容规则（其余 `.jade-ledger-card*`／`.jade-stats/__summary` 已物理删除）——彻底清需另给 `user-detail` 白名单，待需求方定。未采集照挂：真机、320/375/430、大字/读屏、键盘、页面真云联调、C 审。）

> R3-R1扩为「格式＋彻底清旧类」（X）：2026-10-07（需求方回「清」→ X 把 `user-detail` 的去旧并入 [R3-R1](../tasks/round-jade-03-a-r3-r1.md)，不另开一轮。事实核对：`user-detail.wxml:49-58` 三格（消费笔数/订单加油量/当前欠款）写着 `jade-cd-cell__label jade-stat__label`，**字号颜色靠共享旧类撑着**（页面局部类只有 margin），所以共享样式才留了两条兼容规则。**改法＝视觉零变化**：把旧类声明**照搬**进 `.jade-cd-cell__label/__value`（13px/#5D7066 与 19px/600/#203129/tabular-nums/nowrap，`--debt` 红保留）→ wxml 摘掉 `jade-stat__*` → `styles/jade.wxss` 删掉两条兼容规则。**检查器已加「旧类彻底清」三条断言**（jade.wxss 不含 `jade-stat__label/__value/jade-ledger-card`；user-detail.wxml 不含 `jade-stat__`）→ 当前 **FAIL=3**，清完必须全绿。R3-R1 白名单相应加 `user-detail.{wxml,wxss}` 与 `styles/jade.wxss`（仅删那两条），并加一张客户详情原图（证明视觉与改前一致）。）

> A05-R3-R1闸门（X）：2026-10-07（**通过 → 候选冻结 `ae96a80`（18 文件，+2085/−1725）；T2 lock 接入 selfcheck 常驻**。交回 7 文件指纹 X 复算全 MATCH（`ledger-stats.js` 28898/`7FD0D806…`、`user-detail.wxml` 9476/`12ABC13A…`、`user-detail.wxss` 2562/`E76E754C…`、`styles/jade.wxss` 27831/`12CF823E…`、`run-pages.js` 453893/`F1CEEB91…`、`run-jade-stats.js` 39355/`64AA76B0…`、报告 335830/`19F3D89B…`，前 323238 前缀 `2DE5D303…` 逐字节保持）。**第一门槛 `check-t2-lock.cjs`＝PASS**（含新增「旧类彻底清」4/4：`jade.wxss` 不含 `jade-stat__label/__value/jade-ledger-card`、`user-detail.wxml` 不再用 `jade-stat__*`）。**D1 实证**（X 先缩图目视 `r3r1-stats-money.png`）：三胶囊＝「收入 11,027／支出 2,002.23／当前待确认 1 笔」**单行无断行、不带 ¥**，hero 仍 `¥9,024.77`；账单 `r3r1-summary.png`＝11,027/2,002.23/9,024.77；订单 `r3r1-requests.png` 同口径。**D2 裁定（X 更正自己的措辞）**：任务书 §2.1.1 字面「把声明照搬进页面局部类」与既有硬门 **P-56**（`SCALE_PAGES` 含 user-detail，「在用页面一律不许出现页级字号」）互斥——字面做法实测 P-56 FAIL/PAGE 194/1；A 取保门解：同批声明**换名留在全局层** `.jade .jade-cd-cell__label/__value`（值与被删的 `jade-stat__*` 逐条相同），wxml 摘旧类；before/after 原图差 48px 全在状态栏时钟（A 留档）→ **X 的措辞错、A 的判断对**。离线（X 复跑）：checker PASS；双解释器 selfcheck **FAIL=0/WARN=1**；run-consistency 27/0、`run-pages` **195/0**（P-56「在用页级字号=无」）、`run-jade-stats` **27/0**、user 107/0、foundation 54/0、finance 11/0、progress 66/0、ledger 43/0、requests 67/0、records 41/0、session 18/0；`git diff --check`=0。**常驻化**：`tools/selfcheck.ps1` 新增**第 13 项 "T2 visual lock conformance"**——跑 `check-t2-lock.cjs`，红即 FAIL；此后「和 PDF 不一样」由机械门槛接住、不再靠人眼。**预览码已出**：TOTAL 546.4 KB/559550 B，QR=`C:\Users\180423\AppData\Local\Temp\jade-a05-r3-x-verify\preview-a05-r3.jpg`（46866 B）交需求方复看。未采集照挂：真机、320/375/430、大字/读屏、键盘、页面真云联调、C 独立审查。）

> A05-R3-R1复看＝不通过（X）：2026-10-08（需求方扫 R3-R1 新预览码（10-08 生成，`preview-a05-r3b.jpg`，TOTAL 546.4 KB/559550 B）后原话「**还不如上一版**」，未给具体条目 → **R3-R1 真机层被否**。机械层证据照旧成立（check-t2-lock 22 条 PASS、selfcheck 第 13 项、12 套件全绿）——**属性一致 ≠ 观感通过**；以需求方判定为准。对照版本：上一版＝A05-R2 冻结 `437aae5`（preview-a05-r2.jpg）；本版＝R3＋R3-R1 冻结 `ae96a80`。**待点单**：①回滚到 `437aae5` ②定向退修（需 1–2 条具体差异或截图）③其它。）

### 墨玉第1轮 · 历史执行快照（当前见顶部R4入口）

> 视觉基准（2026-10-04用户明确指定）：T2模型可读PDF（本地未公开证据：`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`），105页，SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。**目标稿已确认，实际实现仍在P3收口。** 当前R1原图对照（本地未公开证据：`output/jade-01-p3r1-x-review/index.html`）含三页4张选用原图；前次P3-A（本地未公开证据：`output/jade-01-p3a-x-review/index.html`）及返修前对照（本地未公开证据：`output/jade-01-p3-visual-review/index.html`）保留历史。图库接入、局部视觉通过和最终验收分开记录。

计划：[第一轮计划与五轮路线](ui-redesign/round-01-plan.md)。任务：[X](../tasks/round-jade-01-x.md)／[A](../tasks/round-jade-01-a.md)／[B](../tasks/round-jade-01-b.md)／[C](../tasks/round-jade-01-c.md)。基线HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`；原282个脏文件和140个生产/测试文件hash见`tasks/jade-01-baseline.json`。

| 项目 | 当前事实/门槛 | 下一动作及责任 |
| --- | --- | --- |
| 首轮规划 | 原计划/候选/快照保持；原始验证证据留项目外 | 当前看[R3 X验收](../tasks/jade-01-p3r3-x-review.md)；R3离线包通过，未形成整个首轮通过候选 |
| 本次交付复验 | 48项中仅runner变化＋A报告追加；原前缀与58项冻结文件/证据保持；630 PASS/0FAIL＋1旧DEFECT | 双解释器FAIL=0/WARN=1，foundation54/progress66/user86；旧84个JU ID/标题保留；四清理/四标签独立离线检查通过 |
| X-V1→X-V2 | V1入口截图2/2成功（231×497）；V2完成：显式绑定后视觉12图/普通8图、0运行失败、清理三事实全绿、三页矩阵通过 | [V2结果](../tasks/jade-01-x-v2-review.md)；D1–D4已拍板，[A-P4](../tasks/round-jade-01-a-p4.md)已派；P3-B待P4复验放行 |
| X00/G2/G3 | R3日志脱敏通过；R2两份A结果清理overall=true但0图；V2已取得三页微信原图＋节点实测 | JADE-R2-X-01代码/离线关闭；三页390基准齐证（V2）；320/375/430、进度页错误态单图与真机继续未证，G3不关闭 |
| A-P4→X-V3 | 7白名单文件落地（48项差异恰为这7个）；离线全0失败；视觉15图/539阶段0失败、清理全绿；D1–D4全实证 | X热修runner恢复断言取反→有效版126902 B/`373200a2…`；[V3结果](../tasks/jade-01-x-v3-review.md)；**P3-B门槛解除** |
| 财务终止 | **需求方本次已确认保留老板＋财务终止**；ART/DEV原冲突已改，生产权限未动 | A03-R1 已把详情页从 admin-only 修复为 admin+finance（离线 P-159＋390 视觉 20 号图双证，[X-R1](../tasks/jade-02-a-x-r1-review.md)）；仅老板确认入账不变 |
| A01→A02/P3 | 三页生产未改；R3两文件修复包通过，A已更正恢复参数表述；旧视觉证据保持原版本归属 | **A本包停止，无新增代码退修项**；X剩余运行验证的390基准部分已由V2完成；D1–D4返修见[A-P4](../tasks/round-jade-01-a-p4.md) |
| B00 | **listMine 已部署并回读 MATCH**（`oilRequest/index.js` 56760 B，云端旧版49003→新版与本地逐字节一致；package.json一致）；真云 smoke=admin FORBIDDEN×2（仅user可用门生效） | 正例（真实user身份分页）、索引/created_at混型/>1000条、三个count成本/并发仍未验证 |
| 图标P1 | 已导入且接入；P3不改素材，PDF第4页的18px实测与20—24px规范差异显式记录 | 保持P1的24px图标/48px热区；按PDF还原选中短横线、字重及层次，不能仅换素材算完成 |
| 自检误报 | B发现并由X复现；第4项将新文件名截成不存在的编号文档；已修完整文件名匹配和ui-redesign解析 | 工具增量基线为`tasks/jade-01-start-baseline.json`；原baseline/计划manifest不覆盖 |
| C01 | [C报告已入库分诊](../tasks/review-jade-01.md)（10507 B/`ce2f41d5…`）：规格0/0/0；实施0/0/1（R-J01-S-01观察项）→**代码侧有条件放行**；候选136项X复算全MATCH | 冻结结束，后续变更按新revision；缺口（visual-p3补跑/部署真云/真机/用户终验）见76其余条目与[70 §3.11](70-stage-report.md) |
| 部署/微信/真机 | R2两次截图失败保留；R3仅离线；V2已取得390基准三页12图＋普通模式8图，清理全绿 | 320/375/430、系统大字、读屏、真云/部署/真机仍未验证；截图为230×497缩放输出，超时根因未确认 |
| 历史错误维护 | [档案](ui-redesign/error-history.md)JH-11补R3关闭版本与四分支；JH-05补恢复保持，JH-07记X的VM比较误报 | 后续变更保留JU-85/86及相关保护负例；原失败留档，活待办仍仅此处 |
| 第25轮C历史补登记 | `tasks/review-r25.md`已在本地，9118 B，0必须改/0建议改/0存疑；hash见首轮计划 | 不再重复派同一轮；报告仍未采集真机，不能作为墨玉C证据 |

- [x] 首轮计划、四线十项任务书、原工作区快照和本地回归基线落盘。
- [x] 保留admin+finance终止决定同步ART/DEV/技术计划入口；双信封差异登记。
- [x] A/B真实首次复述已由X读取核对；G0仅对A01/B00放行，边界见X开工记录。
- [x] 需求方指定T2模型可读PDF作为视觉验收基准；版本/hash/首轮页码已冻结，不再询问选哪个稿。
- [ ] 实际小程序最终视觉验收：当前已被需求方否决，按P3逐图返修；目标稿确认不等于实现通过。
- [x] A01与B00按不重叠文件交回，X验文件/字节/hash/白名单及本地回归，冻结阶段候选。
- [x] 需求方提供图标库；X先落验收报告，再导入70 PNG与许可，出A-P1材料接入补丁。
- [x] A按P1接入指定图标并交A02代码和用户测试；X核文件及本地回归，运行验收仍未通过。
- [x] **JADE-A02-G3-01／A-P2**：A交平台修复及六页夹具/8张非空图；X核47项文件和foundation/user回归。原成功runner与当前新增诊断版本分开，不宣称整个G3通过。
- [ ] **P3-A／G3-02**：主结构和部分状态有实证；当前完整runner、空记录、长名大数和边界尚未齐证，不验收。
- [x] **P3-A-R1交付复核**：48项与范围通过；621本地PASS；日期390单行已实证。运行门槛失败部分转R2，勾选仅表示交付复核完成。
- [x] **P3-A-R2交付复核**：当时两文件范围/原报告前缀/9份项目外证据已核；628项离线通过，但新增P1导致R2不验收；后续修复见下一行，不改写原失败。
- [x] **JADE-R2-X-01／R3**：[X离线验收通过](../tasks/jade-01-p3r3-x-review.md)，630 PASS/0FAIL＋1旧DEFECT；四种清理分支和四种场景标签均无原始标记，身份保护与正常恢复保持。代码/离线层关闭，A本包停止。
- [x] **X-V1最小截图环境**：只读查询、入口截图2/2有效，前后会话标记一致，未重启/清缓存/注入；原因未明，不宣称此前故障已修复。
- [x] **X-V2三页视觉复验**（[结果](../tasks/jade-01-x-v2-review.md)）：390基准通过——视觉12图/普通8图、0运行失败、清理三事实全绿；日期PASS、折叠2×52px、空错互斥、长名/大数、导航短横均有实测。D1–D4已拍板并派[A-P4](../tasks/round-jade-01-a-p4.md)；320/375/430、大字/读屏与真机确认另收；未循环重跑、未签无证据的A补丁。
- [x] **历史错误档案**：已维护至11条并接入docs/90；每次复发/修复/交回由X核证维护，不另建待办表。
- [x] **A-P4 可见差异返修**（[结果](../tasks/jade-01-x-v3-review.md)）：进度失败态（删“刷新/重试本区”、toast分文案去重、下拉恢复）、历史终态黑色“完成/取消”、“我的”具体日期、超长输入“内容较长”；离线93/0＋视觉15图0失败、清理全绿；X热修runner恢复核验取反（有效版126902 B/`373200a2…`）。
- [x] **P3-B 门槛解除**：V2三页校样＋A-P4复验均通过（[V2](../tasks/jade-01-x-v2-review.md)/[V3](../tasks/jade-01-x-v3-review.md)）。
- [x] **A-P5（P3-B 六面）**（[结果](../tasks/jade-01-x-v4-review.md)）：进入/注册/介绍＋UI-12/13/14收口；离线全绿（user 100/0）、普通模式10图/227阶段0失败、六面测量与逐面对照通过；弹层小标题接受14/500；13文件与A报告前缀均已核。
- [x] **visual-p3 全量回归补跑（环境缺口）**：X-V5 全新实例（quit至0进程→auto→就绪探针READY）一次通过——15图/539阶段（531+8）/0失败/清理三事实全绿/EXIT=0；V4 的退化同hash现象不复现。
- [ ] 分页实际云查询/索引验证；旧20条不可当全量历史；云未授权不冒称联调。
- [x] **C独立审查（首轮实施候选）**（[报告](../tasks/review-jade-01.md)）：规格 0/0/0、实施 0/0/1 → 代码侧有条件放行；R-J01-S-01 转观察项（prior 链自本候选起入仓，见[70 §3.11](70-stage-report.md)）；不宣布生产通过，缺口照挂。
- [ ] **第2轮（A03→X兼容闸门→B02）**：A03 **模拟器层**已过（X-V6 闸门；R1 终止显示；R2/R2a 结构重做＋glass-easel `.length` 修复；R2b/R2b-1 细节返修通过——`¥`/千分位/标签/代理名/搜索按钮 52×46，22 图/752 阶段）；**真机层返修中 → [A03-R3](../tasks/round-jade-02-a-r3.md)**（10 项：重叠/硬角/删省略/胶囊量取/点击滚动筛选/账条颜色金额/点击反馈 vx 式/单击进详情/长按双触发/删除加载错误美术标准）。**预览码**（上一轮）：480.5 KB/492030 B。待办：**[B02](../tasks/round-jade-02-b.md) 服务端角色投影**（部署/回读MATCH/真云联调另行授权）；三统计卡全量计数待 B 小包。**A03-R3 复验＋B02 收口后转 C 独立审查**。
- [ ] 第3轮B01→A05：**排行数据版本/游标失效机制已由 X 冻结**（[B01 任务书](../tasks/round-jade-03-b.md) §6-E，2026-10-07 落盘待转交 B），再做统计与客户；全量/金额/权限验证后才最终4/2/2/4。
- [ ] 第4轮B03→A06：先冻结幂等/CAS/索引与搜索游标，再接私有备忘与工具。
- [ ] 第5轮X05→C01→X06：全矩阵、C阻断项、Android/iPhone及发布准备；发布另行授权。

### 墨玉全量重设计 · 规范包与修订预览

- **最新已明确**：加油 1 / 进度 2 / 了解我们同风格留空 / 我的 3；进入、完善资料 1；订单外框 1 + 条目 2；记录为备忘录、顶部带二维码工具；财务账面 1 且无统计分析；老板账单共用账面、统计 1、客户 1。
- **导航定向**：用户 = 加油 / 进度 / 了解我们 / 我的；工作人员 = 订单 / 记录；财务 = 账面 / 订单；老板 = 账单 / 订单 / 统计 / 客户。统计仅老板展示“金额 / 客户”切换，客户统计含人数和消费排行，客户详情带统计；旧“全部去排行”建议被本轮要求覆盖，账面仍不放排行。
- **唯一有效规范**：`docs/ui-redesign/art-direction.md`、`development-plan.md`、`coordination.md`；项目技能`.agents/skills/lc-jade-art/`、`lc-jade-delivery/`。`99`仅记录预览，`96`—`98`及旧三方案/PNG全部保留为历史，不覆盖他人导出。
- **修订**：品牌恢复纯文字“磊记 · 代理名”，不拆字、不包底，保留原字体13px/500；账面唯一右下“＋记一笔”；客户统计人数/消费折线、详情折线、月日/年月粒度、点选准确值/文字数据。超管后续建设当前预留，无新增可访问空页/账号/跨租户权。
- **设计阶段证据快照**：T2当时通过347项原型断言、187项规范检查及49场景隔离离线渲染，作者核对深浅抬头；非品牌源哈希不变。旧T1的52页PDF为历史证据，不套用到T2。该设计阶段未改生产代码、未提交部署、无独立审查或微信/真机；后续A01/B00代码和素材导入进度见上方当前入口。新statistics/staffNote仍只是计划契约。
- [x] **页面方案选择**：用户本轮明确选定上述 1/2/3 组合，已合并为新版预览。
- [x] **消费与人数口径确认**：有效已确认订单`paid_amount + debt_amount`，欠款是该笔原始欠款，回款不重复消费；在册/新增注册/消费去重及上海期间见DEV-04，不再等待重复拍板。
- [x] **3份MD＋2个项目Skill及预览修订落盘**：逐页UI-01至25、四action统计/私有备忘契约、十项任务书和四角色启动提示词已提供；不等于独立审查通过。
- [x] **T2纯文字品牌恢复**：删除附加品牌图形及分字样式，恢复原文字抬头；美术/开发/统筹/Skill与检查规则同步。T1导出仅作历史文件保留，不再作为当前验收依据。
- [x] **T2模型可读PDF导出**：按用户追加请求生成105页验收稿（本地未公开证据：`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`），49组原图/说明、23个规范色号、399个可见控件记录；[导出检查](design-preview/jade-t2-model-pdf.md)通过，原预览未改。不改变生产任务闸门。
- [x] **目标视觉稿确认**：需求方已指定T2模型可读PDF；原稿选择已定。实际小程序视觉返修及用户最终验收见上方P3，不能混为已通过。
- [ ] **规范包/修订预览独立复核**：已并入首轮实施候选的C审查（[candidate](../tasks/jade-01-candidate.json)/[任务书](../tasks/round-jade-01-c.md)§11）；待需求方转交C，不自动创建对话或派发。
- [x] **首轮任务书与规划基线落盘**：原文件保持；P2技术修复有作者微信证据，当前R3包已通过X离线验收，A本包停止，P3-A整体待X安排后续验证。图标入库、代码接入、真实联调及最终视觉/产品验收分别记录。
- [ ] **超管正式建设前核对**：`users.platform_admin`与旧`PLATFORM_ADMINS`并存逐函数核清，后续单独规格，不在本轮提权或统一权限。
- [ ] **后续生产证据**：实施后分别收本地测试、微信编译、授权后的云验证/C审/Android和iPhone真机；不覆盖第25轮未收证据，不默认发布。

> **新开对话要交接？** 三条线各有一份**自包含**的交接文件（里面含开场提示词，复制即用）：
> X → `docs/77-handover-x.md`　｜　线 A → `docs/78-handover-a.md`　｜　线 B → `docs/79-handover-b.md`

---

## 📌 第25轮生产基线（历史快照，当前墨玉状态见上）

> 以下保留此前轮次的状态记录，不作为墨玉新任务指令。其中“待C/贴round-25-c”的旧下一步已被上方本地C25报告登记更新；真机缺口仍保留，不改写原验证结论。

| 项 | 值 |
| --- | --- |
| **最后更新** | 2026-10-03（凌晨）｜**第 25 轮代码侧完成**：B（组件/页面/云函数）+ A（11 个 `.wxss`）全部过闸；双解释器 **FAIL=0 / WARN=1**、10 套件 **419 / FAIL=0**；`userList`/`ledgerList` 部署 + 回读 **MATCH**；preview **330623 B** + 6 张截图（X 代跑，A 未交自身截图）。**剩：真机 + C 审**（`round-25-c.md` §二 将填）。 |
| **独立对话规矩** | **A、B、C 都是用户分别打开的独立对话，不是 X 的子智能体。** X 只维护任务书 / 交接 / 验证 / 部署 / git / C 分诊；用户把 Markdown 任务书分别贴给对应对话。旧 DeepSeek 子智能体故障仅留档，不得再套到 A/B/C 的身份上。 |
| **最新提交** | **以 `git log --oneline -1` 为准**；第 25 轮 = `7b0a921`（X 启动）→ **B 产出 + X 补丁（随本轮 X 验收）**。第 24 轮链 = `a10e75d` → `4b8f69d` → `3f7a396` → `daafe90` → `2a62a9d`。 |
| **离线自检** | 2026-10-03 X 复跑（A+B 复合）：PS 5.1 与 pwsh 7 均 **`FAIL=0 / WARN=1`**（唯一 WARN = dead feature：后端动作 + `userList|pendingRecords/setStore`）；10 套件 **419 结果 / FAIL=0**（run-cases 41 含 `A-30/A-31`、run-pages 152 含 `P-146~P-156`；`DEFECT=1` 已知）。 |
| **云环境** | `cloud1-d0gguty1261ae2317`（AppID `wx0844ba8848cfeec9`）。第 25 轮 B：`userList` **37445 B / `4F6AA79E1BBE…`**（detail）、`ledgerList` **30526 B / `56E10CF25493…`**（混排 hotfix），部署 + 回下载 **4/4 MATCH**；真云只读复核：detail 脱敏、混排含待确认 1 条。 |
| **第 13 轮 C 审查** | `tasks/review-r13.md`（**16246 B**）：**0 必须改 / 2 建议改 / 2 存疑**，代码侧有条件放行。R13-C-01 已补 K-19 分类副本对账；R13-C-02 已明确“待确认条目可展示但不计日卡合计”并补 L-22；R13-S-02 已用代码注释钉死订单确认入口。仅 R13-S-01 的真云结清事务 / 并发仍待专用测试欠款。 |
| **第 14 轮 C 审查** | `tasks/review-r14.md`（**9974 B**，SHA256 `D1FAE8A230F89E23BF8BE54C27830C4786F7FF9BBB97FFA5EE494D9AC8487E3A`）：**0 必须改 / 0 建议改 / 1 存疑 → 可放行（代码侧）**。唯一 R14-S-01 为流水位置历史偶发现象的上线后观察项，不返工。 |
| **第 7 轮 C 审查** | `tasks/review-r7.md`（**13140 B**）：0 必须改 / 3 建议改 / 1 存疑 → 可放行。分诊结果：**R7-C-01**（`alertOnly` 截断）与 **R7-C-02**（存在性探针）→ **已在第 8 轮修掉并部署**（`LIST_LIMIT_ALERT:1000`；"非本人 / 不存在"统一 `NOT_FOUND`；由 `Q-52` / `Q-51` 守住，X 已独立复现负向对照，见 `docs/80` §21.2）；**R7-C-03** → X 复核**不复现**，不派活；**R7-S-01** → 见下行观察项 |
| **第 8 轮 C 审查** | `tasks/review-r8.md`（**10486 B**，2026-09-29 20:38 入库）：**0 必须改 / 1 建议改 / 0 存疑 → 可放行**。唯一一条 **R8-C-01**：第 7 轮口径的注释没跟着改（`requests.js:9-10` 还写"返回 / 更多 … / 刷新""横向可滑"，`requests.wxml:6` 还写"更多 …"）→ **B-22**（低，只改注释）；另记一条**勘误**：C 说"R7-C-03 已修（14→19 张）"—— 实际是**检查本来就递归扫 `images/`**（`docs/80` §19.7），14 → 17 → 19 只是图片数量在涨，没有"修"这回事 |
| **观察项（R7-S-01）** | 订单/用户量起来后：内部 `list` 每次都现算 `realtimeCustomerMap`（1 个聚合 + `users.limit(1000)`）—— **users 超 1000 会缺人**、调用次数翻倍；到量再谈缓存/并查询。当前规模无碍，**不阻塞** |
| **本期范围** | **第 24 轮 = 用户管理 v2 + C 分诊修复**：① 待确认改**两处确认**（订单页"待确认"圈 + 账面"待确认订单"卡，全量 / 最新在前 / 仅 admin 可确认）② 代理码与二维码改**里页**（用户管理 + 记录页两处入口）③ **注销**按钮放停用旁（软删 + 同微信号可重新注册）④ 用户管理去掉待入账与"改归属（门店）"⑤ 改角色改**页面内弹层**（修"操作已取消"）⑥ B24-1 修 C 的 R23-C-01/02/S-01。任务书 `round-24-b.md` / `round-24-a.md`。 |
| **谁在跑** | **暂停（等需求方）**：第 25 轮 A/B/X 全部交付并过闸；下一手 = ① 真机验收（第 23/24 轮遗留 + 第 25 轮双击/长按、下拉球、待确认混排、订单详情默认编辑、用户详情里页）+ 设备信息 ② 把 `tasks/round-25-c.md` 贴给 C ③ C 报告回来 → X 分诊收口。 |
| **主题色** | **`#7EDA84`**（选中/主按钮）；未选中 `#CDCDCD` —— 见 `docs/72` B9 第七节 |
| **第 15 轮 C 审查** | `tasks/review-r15.md`（**10122 B**，2026-10-01 19:08 入库）：**0 必须改 / 0 建议改 / 0 存疑 → 可放行（代码侧）**。C15-1~C15-5 全复现（日卡整日不拆 / 上海月末边界 / 年度 12 月与权限 / 图表入口位置与 88×88 透明点击区 / 状态恢复与 back.png）；用例 301 → **315** 只增。唯一缝隙：**上海月末·年末的真云边界缺真实数据**，且 C 本机无 PowerShell 7（pwsh 半程采信 X 记录）。 |
| **观察项（R15-S-01）** | **上线后第一次跨月 / 跨年时补一次真云回读**（验上海自然月的月末归属）；不返工、不阻塞。 |
| **第 16 轮状态** | **已收口并收到真机反馈**：提交 `49d41b2`、`FAIL=0 / WARN=1`、未部署、preview 248869 B；需求方 2026-10-01 看 r16 真机提 5 条 → 已全部转入第 17 轮（§八）。⚠️ 机型/系统/微信版本仍未采集；3 条待确认订单仍未造。 |
| **第 17 轮状态** | **真机验收：2 条通过、4 条差评转第 18 轮**（2026-10-01 22:4x）。通过：订单页四圈（含待接）、抬头去横线、气泡定位/字号（U-17/U-18 关闭）。**被否**：跨月"整页单月替换"（改无缝）、柱子太小/灰柱与柱子不一致、金额省略号（X 任务书漏写）、图表切换（改双图同页）。本地证据 `docs/80` §三十三~§三十八，提交链 `dc5006d → 581c70e → 7245280 → aba5a57 → 6050b85` + 收口两笔。**r17 的 C 审暂缓**（等第 18 轮改完一起审，避免审一版马上被推翻的代码）。 |
| **第 18 轮状态** | **真机复看：暴露 5 条**（2026-10-02，转第 19 轮，见 §十）。模拟器侧的成绩仍算数（无缝下拉 / 月份分隔行 / 六处省略 / 双图同页 / 读数带 / 折叠条两行；`338` 结果、preview 260588 B），但 **2/3/5 三条只在真机才现形**（坐标来源、渲染时序、缺上拉链路）。**教训**：模拟器探针不能替代真机。 |
| **第 19 轮状态** | **代码侧放行**（2026-10-02 02:0x）：C 独立审查 **0 必须改 / 0 建议改 / 2 存疑 → 可放行**；六条定稿全部独立复现（中线 0.62 / 读数带 40px"进带柱数=0" / 圆环+引线标签+图例选中态同源 / 饼图坐标兜底四种输入 / 表头零 IntersectionObserver / 六处省略与 8 色对比度 / 零云函数零第三方库）；用例 338→343 只增（P-111 因机制替换改写）。双解释器 `FAIL=0 / WARN=1`；最终 preview `272363 B`。**待需求方真机复看**（第 1 项 = 上拉后有无肉眼可见跳动）。 |
| **第 19 轮 C 审查** | `tasks/review-r19.md`（**10773 B**，SHA256 `11324ECDA5E58112ACCFE5A975518EE773651D2AFE912C6B02641B9EBD598CC6`）：**0 / 0 / 2 → 可放行（代码侧）**。C 明确回答 X 的三个独立判断：92px 污染**接受降级真机拍板**（用 P-122 构造同类时序、闭环仍收敛 delta≈0）、图例加回符合参考图、深色提示对比度 **12.75:1**。⚠️ C 本机 `pwsh` 仍不存在（半程采信 X）。 |
| **观察项（R19-S-01）** | **上拉锚定的观感**：闭环在稳定态收敛（`delta=0.135px / ok`），但真机上"上拉加载后有无肉眼可见跳动"未回报 → 真机复看第 1 项；若复现，按 `round-19-b3` 的口径再收一次（先查表头换月致抬头卡变高的时序缝隙）。**不阻塞**。 |
| **观察项（R19-S-02）** | **图例/虚线的逐像素观感**：参考图一致性与选中虚线 `#B6BCC4`（≈1.6:1，刻意弱化）真机未验；嫌淡只调 `chartGuideColor` 一个常量。**不阻塞**。 |
| **观察项（R17-S-01）** | 气泡宽度随金额增长（`shortMoney` 的 `x.x万`）—— 中间格（当前第 9 格 = 9 月）在超大金额下可能擦到右上角图标；本次实测只有 **0.6px 亚像素**擦边（10 月已 0 重叠）。等量大或真机有观感反馈时把 `tipStyleOf` 的贴右阈值 `index >= 9` 放宽到 `index >= 8`（或改按比例限宽）。不阻塞。 |
| **下一步** | ① 真机复看（清单见「需要你」）② 贴 `round-25-c.md` 给 C（§二 已填、READY）③ C 审 → X 分诊 → 第 25 轮收口与 `docs/76` 换页。 |
| **需要你** | ① 真机验收（第 23 轮 4 条 + 第 24 轮 4 项 + 第 25 轮新交互）+ 机型 / 系统 / 微信版本；新码 `%TEMP%\codex-preview-r25-x.jpg`；② 把 `tasks/round-25-c.md` 贴给 C；③ 可选：云控制台补 `oil_records.request_id` 唯一索引（R24-S-01）。 |
| **第 19 轮（预告）** | **单环境 + `tenant` 字段**多租户：已在第 22 轮落地（`e64658d` 数据隔离 + `3417821` 改角色/空月地板）。 |
| **第 13 轮任务书** | `tasks/round-13-b.md`（开发）/ `tasks/round-13-a.md`（样式与验证）/ `tasks/round-13-c.md`（收口后独立审查）。 |
| **第 14 轮任务书** | `tasks/round-14-b.md`（✅）/ `tasks/round-14-a.md`（✅）/ `tasks/round-14-c.md`（✅）；C 报告 `tasks/review-r14.md`。 |
| **第 15 轮任务书** | `tasks/round-15-b.md`（✅ B 完成，X 云端过闸）/ `tasks/round-15-a.md`（🟢 已解锁）/ `tasks/round-15-c.md`（⏸ 等最终收口）。 |
| **第 16 轮任务书** | `tasks/round-16-b.md`（✅）/ `tasks/round-16-a.md`（✅）/ `tasks/round-16-c.md`（⏸ 等最终收口）。 |
| **第 17 轮任务书** | `tasks/round-17-b.md`（✅）/ `tasks/round-17-a.md`（✅ 含 §五 复测单）/ `tasks/round-17-b2.md`（✅ U-17）/ `tasks/round-17-b3.md`（✅ U-18）/ `tasks/round-17-c.md`（🟢 等需求方贴给 C）。 |
| **第 18 轮任务书** | `tasks/round-18-b.md`（✅）/ `tasks/round-18-a.md`（✅）/ `tasks/round-18-b2.md`（✅ U-19）/ `tasks/round-18-a2.md`（✅ U-20）/ `tasks/round-18-c.md`（🟢 等需求方贴给 C，§三 已填收口信息）。 |
| **第 19 轮任务书** | `tasks/round-19-b.md`（✅）/ `tasks/round-19-a.md`（✅）/ `tasks/round-19-b2.md`（✅）/ `tasks/round-19-b3.md`（✅）/ `tasks/round-19-c.md`（✅ C 报告 `review-r19.md` 已入库分诊）。 |
| **第 20 轮任务书** | `tasks/round-20-b.md`（✅）/ `tasks/round-20-a.md`（✅）/ `tasks/round-20-c.md`（✅ 报告入库 `tasks/review-r20.md`）；**第 21 轮任务书待口径确认后再写**。 |
| **第 21 轮任务书** | `tasks/round-21-b.md`（✅）/ `tasks/round-21-a.md`（✅ 已交付并复验）/ `tasks/round-21-c.md`（✅ C 报告 `tasks/review-r21.md`，8813 B：**0/0/0 可放行**，已收口）。 |
| **第 22 轮任务书** | `tasks/round-22-b.md` / `round-22-b2.md` / `round-22-a.md`（✅ 已收口：数据隔离 tenant 多租户 / 改角色 / 空月地板放宽到 `2026-01`）。 |
| **第 22 轮 · 口径（2026-10-02）** | **改角色** = 做成功能（`round-22-b2.md` B22b-1，admin 可改 4 档 + 留痕）；**老板记账要不要先待确认** = **不用**（维持第 6 轮：admin 记的直接确认）；**空月地板** = 放宽到 `2026-01`（B22b-2）。 |
| **第 23 轮 · 口径（2026-10-02，需求方 4 条）** | ① 代理码加**时效**，在**用户管理**显示；② **用户管理 + 记录**两处放**二维码**，扫了**自动填**；③ 数字码 = **6 位随机**；④ 用户**主页可改归属**，但要**对方 admin 接受**。任务书 `tasks/round-23-b.md`。**同时停用**上一轮的"门店码 / `stores` / 选店页"（新口径：一代理一码、用户=店）。 |
| **第 23 轮任务书** | `tasks/round-23-b.md`（✅）/ `round-23-a.md`（✅ §56）/ `round-23-b2.md`（✅ 已部署 §57）/ `round-23-c.md`（✅ C 报告 `tasks/review-r23.md` 10685 B：**0/2/1 有条件放行**，已分诊）。 |
| **第 23 轮状态** | **代码侧收口、待真机**：A/B 交回 + X 闸门 + `login` 部署 MATCH + preview 308621 B 复核；C 报告 0/2/1；真机 4 条未采集（并入第 24 轮）。 |
| **第 24 轮任务书** | `round-24-b.md`（✅ §59）/ `round-24-a.md`（✅ §60/§61）/ `round-24-c.md`（✅ C 报告 `tasks/review-r24.md` 9610 B：**0/0/1 可放行**，已分诊）。 |
| **第 25 轮任务书** | `round-25-b.md`（✅ §63）/ `round-25-a.md`（✅ §64，X 代验）/ `round-25-c.md`（🟢 §二 已填、READY）。 |
| **第 25 轮状态** | **代码侧完成、待真机 + C 审**：`docs/80` §63（B + X 两补丁）/ §64（A，X 代验）；419/FAIL=0、WARN=1、2 云函数 MATCH、preview 330623 B、截图 6 张。 |
| **第 25 轮 · 口径（2026-10-02）** | ① 单击=涟漪/选中（不进入）、双击=进入、长按=原功能+抖动（不依赖选中），覆盖全局行 ② 全部数据页改下拉球 ③ 待确认混入流水、一列内直接确认、订单页不再确认 ④ 订单详情删 FAB、默认可编辑 ⑤ 用户行双击进新里页 ⑥ 绿色 UI：主绿仅主操作/选中、浅绿分隔、状态色不变。 |
| **第 24 轮状态** | **代码侧收口、待真机**：A/B/hotfix 过闸（409/FAIL=0、7 云函数 MATCH、preview 317072 B、§53.5 1800→900）；C `review-r24.md` **0/0/1**；真机未采集（并入第 25 轮）。 |
| **可选加固（R24-S-01）** | 云控制台给 `oil_records.request_id` 建唯一索引（应用层拦截已覆盖事故形态，索引把防线变绝对）；不阻塞。 |
| **第 24 轮 · 口径（2026-10-02，需求方）** | ① 待确认：**订单页 + 账面两处都能确认**，全量、不分页、最新在前；② 代理码/二维码**两处都进里页**；③ 改角色报"操作已取消"= `showActionSheet`→`showModal` 连弹失败，改**页面内弹层**；④ 注销 = 软删 + 停用，**同微信号可重新注册（降回客户）**；⑤ "账面" = `pages/finance/summary`；⑥ 用户管理删"改归属（门店）"；⑦ skill 不装第三方，自研用户级 skill。 |
| **§53.5 已处置（2026-10-02）** | 需求方批准：软删每对较晚的 2 条（9 月加油收入 **1800 → 900**，真云复核）+ 完成路径加 `request_id` 幂等（`oilRecord.add` 守卫 + `A-27`）+ 连带修 5 处读路径 / 2 处聚合的软删过滤（`A-28/29`）。部署 + 回读 MATCH，证据 `docs/80` §59.7。 |
| **第 20 轮 C 审查** | `tasks/review-r20.md`（**9248 B**，SHA256 `542C33B9DE3345D2…`）：**0 必须改 / 0 建议改 / 1 存疑 → 可放行（代码侧）**。五条全部独立复现；唯一 **R20-S-01** = 云端软删除缺"逐字段回读"（X 已如实声明），C 复核了其余三环（源码无物删 + mock L-40/L-41 + 真云合计精确回位/重复删 NOT_FOUND）后按同一口径记为未验证，**不阻塞**。 |

> **这块是给"上下文断了"准备的**：任何人（或任何新对话）只读这一块 + §一，
> 就知道现在到哪了、下一步做什么。**每完成一件事，第一件事就是更新这块。**

> ## ⚠️ 本期范围（2026-09-27 深夜，需求方定）
> **只做界面，功能后面补。** 页面/导航/文案/字号/颜色/空态要做完并能在真机看到；
> 云函数逻辑、数据校验、账目计算、权限拦截**挂起**。
> 目的：先让老板和上年纪的用户**看到界面**提意见，避免逻辑做完界面推倒重来。

---

## 一、需要你做（**只有你能做**）

| 编号 | 事项 | 急 | 怎么做 |
| --- | --- | --- | --- |
| **Y-1** | 删掉 `oil_records` 里线 A 测试留下的 **2 条垃圾记录** | 低 | 控制台 → 数据库 → `oil_records`，记录 id 见 `docs/80` 6.5。不删也不影响功能 |
| **Y-2** | 建 `requests` 的 **2 个索引** | 低 | 控制台 → `requests` → 索引管理。字段见下方"索引卡片"。**不建也能跑** |
| **Y-3** | 回 **Q-1~Q-3** 的准数 | **部分完成** | ✅ **Q-1 阈值 = 2500 元**（2026-09-28，已写进 `utils/config.js` 的 `debt.limit`）。⚠️ Q-2（超限限制什么）/ Q-3（谁解除）**仍走保守默认**：禁提申报 / 管理员结清。想改随时说，都是一行配置 |
| **Y-4** | 导航栏标题显示什么：「磊记」还是「磊记磊城」 | 低 | 一句话回我就行 |
| **Y-5** | 企业号：注册 → 认证 → 备案 | 缓 | **功能做完再启动**（你定的）。注意免费环境上线后第 15 天到期 |
| **Y-6** | 提供底部导航图标（7 个 × 2 态） | ✅ **已完成** | 2026-09-28 收到并入库 `images/nav/`（14 个 PNG，200×200）。文件名已转 ASCII |
| **Y-7** | 确认**工作人员底部放几个入口** | ✅ **已定** | **订单 + 记录 = 2 格**（需求方 2026-09-28 亲口更正）。原记录"1 个（订单）"与 X 的"`待办订单` + `已完成`"**都作废**；`已完成` 不占格（图标库里也没有它的图标）。线 B 已按此实现并写了用例 `P-31`。 |
| **Y-8** | 排班页（`pages/staff/schedule`）的去留 | ✅ **已定** | 需求方 2026-09-28：**"排班是之前设计，现用记录"** → 排班页**废弃**，第二位用「记录」顶替。线 B **没有删**页面（`AGENTS.md`：不删未被点名的东西），只在文件头标了废弃、并摘掉入口。 |

### 索引卡片（Y-2 用）

| 索引 | 字段 | 排序 |
| --- | --- | --- |
| ①（复合） | `user_openid` | 升序 |
| ①（复合） | `created_at` | 降序 |
| ②（单字段） | `status` | 升序 |

---

## 二、线 A（验证与收口）待办

| 编号 | 事项 | 状态 |
| --- | --- | --- |
| A-1 | 建第一个回滚点 | ✅ 已做（X 代做，`1576d48`） |
| A-2 | 真实云环境越权用例 | ✅ 已做（11 条，9 通过；原始输出见 `docs/80` 第六节） |
| A-3 | 固定 `libVersion`、补页面 wxss | ✅ 已做（本轮 4 个旧页面的 `.wxss`；新增页面见 A-6） |
| A-4 | 复验 `oil_records` 权限 | ✅ 已做（X 修复 → **线 A 独立复跑只读探针**：4/4 集合 `-502003`，PASS） |
| **A-5** | `docs/50` 的"结果"列已过期，与 `docs/80` 对齐 | ✅ **已做**（2026-09-28，线 A：30 条用例的结果列按 `docs/80` 6.1 / 6.2 / 6.5 / 7.2 重写；§6.3 统计表按**证据强度**重排；仍未验的 3 条单独标出缺什么条件） |
| **A-6** | 补 **6 个新页面的 `.wxss`** ＋ 组件 `components/bottom-nav/` 的 `.wxss` | ✅ **已做**（6 个页面 wxss 见 `9e2b5fd`；**尾巴** —— 组件 wxss 于 2026-09-28 建立：该组件的图标/颜色/字号全由 `utils/config.js` 生成，所以文件里**只有说明、没有规则**，别往里面加样式） |
| **A-13** | 把线 B 写在 **WXML 内联 `style`** 里的适老字号收进 `app.wxss` / 页面 `.wxss` | ✅ **已做**（2026-09-28，线 A：页面侧内联样式 **97 → 0**；刻度收进 `app.wxss` 末尾「适老字号刻度」，页内独有样式落各页 `.wxss`；自检 `FAIL=0 WARN=1` **＋ `cli.bat preview` → `CLI_EXITCODE=0`**，证据 `docs/80` 第八节）。⚠️ 尾巴只剩 `docs/70` **U-07**（越界待拍板） |
| **A-14** | 找个**模拟器空档**跑一次 `cli.bat preview`，给 A-13 改过的 WXML/WXSS 补一条**编译**结论 | ✅ **已做**（2026-09-28 13:1x，线 A：X 释放 9420 后当场跑 → `CLI_EXITCODE=0` / `√ preview` / **101743 Byte**；前两次失败也如实记在 `docs/80` §8，**不是"一次过"**） |
| **A-7** | 真机测试（iOS / Android） | ✅ **需求方 2026-09-28 22:1x 确认通过（人眼验收）**：第一屏=加油 / "我要加油"能找到 / 字号观感可以 / keyboard 遮挡未报问题。<br>⚠️ 仍缺"能对外写的证据"：**机型·系统·微信版本**与**截图**（没有就只能写"需求方确认"，不能写"真机测试报告"）。码：`x-preview-r2.jpg`（21:29 / 102316 Byte） |
| **A-8** | 管理员正向路径验证（需要一个管理员账号） | 🟢 **账号已确认就绪（需求方 2026-09-28 22:1x）→ A 可开工**：用户列表 / 汇总 / 启停用 / 结清，每条给"命令 + 输出"。若该号 `users.role` 还不是 `admin`，会被云函数拒（`FORBIDDEN`）——那就把返回原文记下来，别改代码 |
| **A-9** | A-06 / A-10 两条用例：需要**第二个微信账号** | 待办（等你） |
| **A-15（新）** | **复核 C 的审查结论**：第 1 轮报告已到 `tasks/review-r1.md`（23079 字节），逐条给"**复现 / 不复现** + 命令 + 输出" | **可开工**。重点复核：`C-01`/`C-02`/`C-03` 的行号与"实际生效字号"、`C-04` 的对比度数值、`C-05` 的不高亮、`C-06` 的 TypeError 复现（X 已复核过"当前配置没有悬空 key"，请核清"现症 vs 守卫缺失"的区别）。⚠️ 只复核**证据**，不改代码 |
| **A-10** | `docs/60-runbook.md` 第 141~142 行仍在教人填 `ADMIN_OPENIDS`（该常量已被 B0 删除）→ 改成"用控制台把 `users.role` 改成 `admin`" | ✅ **已做**（2026-09-28 00:39，线 A：§7「办法 B」改成**已废弃**，写明唯一来源是 `users.role`，并提醒自检会把白名单回流判 FAIL） |
| **A-11** | `docs/45-workplan.md` §四「当前进度」已过期：仍写"未开发：服务明细/申报单/收款欠款""未验证：越权测试" | ✅ **已做**（2026-09-28 00:39，线 A：§四 重写，写明"活口径看 `docs/76`"，并补上界面这一轮的进展与 B-13 的未确认项） |
| **A-12** | 只读探针 `tools/probe-collections.js` 在**模拟器冷启动**时会假报 `UNKNOWN`（首跑 3 个集合超时、复跑全 PASS）→ 加重试/预热等待再判 FAIL | ✅ **已做**（2026-09-28，X）：哨兵预热 + 每次调用加超时 + 只对 `UNKNOWN` 重试（确定结论一次即定、重试到底仍 `UNKNOWN` 照样 FAIL）；新增套件 `tools/local-test/run-probe.js`（7 条，进自检）。证据 `docs/80` §7。⚠️ **有机的真实冷启动没复现**（跑的时候环境已热），该场景由假模拟器覆盖，见 §7.4 |
| **A-16（新）** | `docs/60` 补一行工具坑：`cli.bat cloud functions download` 的 `--path` 目标目录**必须先存在**，否则报 `Error: 二维码输出路径无效或不存在 (code 17)`（看着像扫码/登录问题）—— 出处 `docs/70` **U-16** / `docs/80` §20.2 | 🟢 **已派活**（`tasks/round-9-a.md` §一；本轮把 `docs/60` 明确加进 A 的可改清单） |
| **A-17（新）** | **独立复验第 8 轮云端哈希**（C 的建议：X 是部署者，复验最好由另一条线跑）：回下载 `oilRequest`（预期 36983B `369001A1EE7A`）+ `oilRecord`（14704B `53717A2C6DEC`），命令 + 输出写进 `docs/80` | 🟢 **已派活**（`tasks/round-9-a.md` §二；要求用 A 自己的临时目录，别抄 X 的） |

---

## 三、线 B（开发）待办

| 编号 | 事项 | 状态 |
| --- | --- | --- |
| B-0 | 收敛 `ADMIN_OPENIDS` 三副本 | ✅ 已做 |
| B-1 | 服务明细 → 降级为"了解我们"介绍位 | ✅ 已做 |
| B-2 | 申报单（创建 / 查询 / 状态流转 / 改预约时间） | ✅ 已做（`oilRequest` 已部署） |
| **B-3** | 记录页**界面**：油量 / 收款 / 欠款 三个大字输入框【逻辑后补】 | ✅ **已做**（44rpx 加粗输入框，欠款那格还加了红色） |
| **B-4** | 汇总页**界面**：数字卡片 + **欠款红字加粗**【逻辑后补】 | ✅ **已做**（= 账面页，见 B-10）；**逻辑也做了** → 见 B-16 |
| **B-5** | 白标配置分层 + 《新代理交付替换清单》 | **挂起**（界面定稿后） |
| **B-6** | 排班：加注释标注"由控制台手工使用"（不做页面） | ✅ **已做**（提交 `fdd7c19`）：`cloudfunctions/shiftList/index.js` 文件头第 4~5 条 + `pages/staff/schedule/schedule.js` 文件头 —— 写明「排班数据由云开发控制台手工维护、`all`/`add` 无页面入口、财务不在范围内」 |
| **B-7** | 三个岗位的**入口显示**（谁能看到哪几个大按钮）【权限校验后补】 | ✅ **界面已做**（工作台按角色渲染；**云函数岗位校验仍后补**，见 B-12） |
| **B-8** | **界面适老化 + 工作台大按钮** ← **本期主线**（见 `docs/72` B8） | ✅ **已做**；**待你在真机上确认字号**（标准：六十岁的人 5 秒找到"我要加油"） |
| **B-9** | 后台页无权限时，文案改成"没有权限"（现在误导为"没有用户"） | ✅ **已做**（U-02，用例 P-26 锁住） |
| **B-10** | **新建「账面」页**（财务 + 老板共用）—— 目前完全没有 | ✅ **已做**（`pages/finance/summary/`，欠款红字 56rpx；无数据时显示 `—` 不报错） |
| **B-11** | **自制底部固定条组件** `components/bottom-nav/` + 主题色收进 `utils/config.js` | ✅ **已做**（提交 `90fb34b`；线 A 代验收：`preview` OK / `selfcheck` FAIL=0）。四角色格数：用户 3 / **工作人员 2（订单 + 记录）** / 财务 2 / 老板 3。组件的 `.wxss` 已由线 A 补上（A-6 尾巴：文件里**只有说明、没有规则** —— 图标/颜色/字号全部来自 `utils/config.js`） |
| **B-14** | 「记录」（**备忘录**）的**存储**：需要一个集合 + 云函数动作（现在完全没有） | 待办【按范围挂起】——页面已能写字、有反馈，**但不发请求、也不做本地暂存**（避免在用户手机里留一批将来要迁移的数据） |
| **B-15** | **独立审查（B-8 界面 / B-11 底部条）**：`docs/40` 要求"写的人不参与审查自己的产出" | 🔁 **已移交 C 线**（需求方 2026-09-28 定：DSH 只当外部审查）→ 见 `docs/93-handover-c.md`，报告落 `tasks/review-r1.md`。**B 不再自审**；历史自审稿 `tasks/line-b-self-review-b8-b11.md` 保留作背景（它自己标注"这不是独立审查"，4 项存疑） |
| **B-16** | **欠款规则逻辑**（`docs/05` A3-6 三条）| ✅ **已做**：阈值 **2500 元**（Y-3 准数）在 `utils/config.js` 的 `debt.limit`；超限禁申报；管理员「结清」解除。⚠️ **曾出现两个副本不一致**：云函数 `oilRequest` 的 `DEBT_LIMIT` 一度仍写 1000（真正生效的是它），2026-09-28 13:00 前已由线 B 改成 2500，并**随 B-13 于 13:3x 部署到云端**；X 新增 `tools/local-test/run-consistency.js`（11 条契约）守住这类漂移，见 `docs/70` U-06。记录套件补了越限种子（W-18 仍锁"达阈值禁申报"） |
| **B-17** | 欠款计算目前是**全表拉回 JS 求和**（mock 不支持聚合查询）→ 数据量上来要换数据库侧聚合 | 待办（不是缺陷，是知道代价先这么做） |
| **B-20（新）** | **撤工作台之后的两处待定口径**：① 财务/老板落地页要不要改成「账面」② 用户底部条第一格要不要从「主页」换成「加油」 | ✅ **2026-09-28 需求方拍板：① 财务/老板落地页 = 账面页 ② 用户底部条第一格 = 加油**（主页保留在后面）。已派 B（任务书 `tasks/round-2-b.md` 第一节），A 复核时盯落地页与高亮是否一致 |
| **B-21（新）** | **按 X 的分诊修 C 第 1 轮报出来的问题**（明细见 `docs/70` §3.2.1） | ① **U-08（C-01）主页字号**：油量/余量按 `.fs-40 .fw-700`、提醒文案 `.muted .fs-32`、表单标签 `.field__label--lg`、保存按钮 `.btn--lg` ② **U-09（C-02）三个可点操作字 22rpx** ③ **U-10（C-03）逐页对照表里其余偏低处** ④ **U-12（C-05）底部条在"非本角色页"不高亮** ⑤ **U-13（C-06）给 `bottom-nav` 加未知 key 兜底**（与 `utils/nav.js` 同口径）。<br>**要求**：只加类名/兜底，**不动 `.wxss`**（那样不触发 U-07 例外）；每修一条补一条**页面层用例**；收工 `selfcheck FAIL=0`。<br>**U-11（C-04）对比度待需求方拍板**，先别动 |
| **B-12** | 云函数侧的**岗位校验**（`finance` 加进四个云函数；财务=账面+全部订单、工作人员=待处理订单） | ✅ **已做**（提交 `fdd7c19`）：`userList` 的 `summary` 放行 finance（`list`/`setActive`/`settleDebt` 仍只给 admin）；`oilRequest` 的 `list`/`updateStatus`/`updateExpectAt` 放行 finance，且**财务看全部状态、工作人员只看待处理**；`oilRecord` 放行 finance 代录；`shiftList` 明确不含财务（排班废弃）。新增用例 **F-01 ~ F-05**（记录套件 22 → 27），财务"能看账面/不能碰用户管理/看全部订单/接单/改时间/完成记账"全部锁住。⚠️ **"财务能操作订单"是按 Q-5 可见范围做的默认，待需求方确认**（不同意改一行） |
| **B-13** | 确认云端的 `oilRecord` 是否已含 **B3 版本**（收款/欠款/代录字段）。23:40 那次部署在 B3 改写之前 | ✅ **已做**（提交 `fdd7c19`）：① 部署前下载云端旧版取证 —— `oilRecord` **4446 B**，`paid_amount`/`debt_amount`/`pay_method`/`operator_openid`/`request_id`/`totalDebt` **0 命中**（旧版坐实）；`oilRequest` 11155 B、`userList` 6072 B 同样落后。② 重新部署 `oilRecord` / `oilRequest` / `userList`（`--remote-npm-install`，3/3 `success=true`）。③ 部署后再下载：三个函数**云端 SHA256 = 本地**（`706AE31B…` / `E73324C4…` / `0D8012B0…`） |
| **B-19** | **撤掉工作台、改落地页**（需求方 2026-09-28 当场定向：**不做工作台，用户第一页就是「加油」**） | ✅ **已做 —— X 代做**（13:2x）：`pages/index/index.js` 改成「用户（含认不出的角色值）→ `/pages/user/request/request`；工作人员 / 财务 / 老板 → `/pages/staff/requests/requests`」；`pages/workbench/workbench.js` 顶部加**废弃**说明（文件保留、不挂入口，同 Y-8 处理）；用例 `P-01/P-02/P-03/P-30` 改期望，新增 `P-47`（脏角色值兜底）/`P-48`（任何角色都不许再进工作台），页面套件 43 → **45**。**代做理由**：需求方当场定的口径 + 线 B 已收工提交 `fdd7c19`，避免再开一轮；`.wxss` 一个字没动（线 A 地盘）。<br>**还差两件（待需求方一句话）**：① 财务 / 老板的落地页要不要改成「账面」② 用户底部条第一格现在是「主页」，要不要把「加油」挪到第一格 |
| **B-22（新）** | **刷新第 7 轮口径的注释**（C 第 8 轮 **R8-C-01**，唯一一条建议改）：`requests.js:9-10` 还写"返回 / 更多 … / 刷新""横向可滑：…更多"，`requests.wxml:6` 还写"更多 …"，实现早已是"两个图标 / 无「…」/ 5 圆不横滑 / 第 5 圈叫筛选" | 🟢 **已派活**（`tasks/round-9-b.md`；判据 = `git diff` 只有注释行、零行为改动） |

---

## 四、最近已完成（只留最近 5 条）

| 完成时间 | 事项 | 证据 |
| --- | --- | --- |
| 13:3x（09-28） | **线 B：B-6 / B-12 / B-13 收口** | 提交 `fdd7c19`；岗位校验补齐 finance（记录套件 22 → **27**）；云端三函数**哈希闭环** |
| 13:1x（09-28） | **线 A：A-5 / A-6 / A-13 / A-14 全部关闭** | 提交 `8cd8c89` + `218e05f`；内联字号 97 → 0；`preview` `CLI_EXITCODE=0` / 101743 Byte；证据 `docs/80` §8 |
| 13:0x（09-28） | **X：A-12 关闭 + 两个新工具套件** | 提交 `0dc1b4c`；探针重试 7 / 配置契约 11；真实云 4/4 PASS（`docs/80` §7.2） |
| 00:5x（09-28） | **线 B：工作台 + 适老化 + 账面页（B-7/8/9/10 的界面部分）** | 提交 `9b35aee`；页面套件 29 → **35**，新增 6 条用例全冲"不许白屏" |
| 00:00（09-28） | **线 A 独立复验集合权限**（U-04 正式收口） | `tools/probe-collections.ps1` 复跑 → 4/4 集合 `-502003`，PASS |

---

## 五、第 8 轮 · 订单页第二轮改版（需求方 2026-09-29 真机反馈，**已收口 2026-09-29**）

> 来源：需求方扫第 7 轮预览码后的三条原话（2026-09-29）。**改造细节等截图确认**（"顶部长条"指哪一根）。
> 现状（X 已核代码）：第二排是一个 `scroll-view`，一行放了 **8 项**（5 个状态圈 + 时间 + 排序 + 搜索），
> 750rpx 宽度放不下、必须横滑才能看到后面的项 —— 见 `requests.js:58-64`（`CIRCLES`）与 `requests.wxml` 第二排。

| # | 需求（原话） | 截图确认后的诊断（2026-09-29 20:02 / **iQOO Neo9**；数据已由需求方清空，空列表是**预期状态**、不是缺陷） | 归属 |
| --- | --- | --- | --- |
| **R8-U-01** | "搜索和正序都放在筛选里，太臃肿了，最好是只有一排" | 截图：第二排 5 个圈里 **「更多」被右边缘裁切**，**时间 / 排序 / 搜索三格完全在屏幕外**（要横滑才看得到）→ 一行 8 项放不下 | B 结构 + A 样式 |
| **R8-U-02** | "顶部长条不美观不对称" | **已确认 = 绿色自定义导航条**：标题"订单"**假居中、实际偏左**（屏幕中线 ≈439px，标题中心 ≈250px）；右侧我们的 **「…」+「刷新」** 紧贴系统胶囊（••• / ◎）→ 右边三组按钮挤在一起 | B/A |
| **R8-U-03** | "没有订单看不了查询" | **已确认 = 空列表 + 查询入口在屏幕外**：截图里可见的只有 全部 / 已确认 / 待确认 / 进行中 /（被裁切的）更多，**没有任何可见的查询入口** | B/A |
| **Y-9（需求方）** | ✅ 截图（2026-09-29 20:02，iQOO Neo9，"数据之前清过"）＋ ✅ "顶部长条" = 绿色导航条；系统 / 微信版本未给（不阻塞） | — | ✅ 已完成 |

### 5.1 X 的改法（**待需求方一句"照这个派"**）

| 位置 | 现在（截图实况） | 改成 |
| --- | --- | --- |
| 绿色导航条 | 标题假居中（偏左）；右侧「…」+「刷新」+ 系统胶囊，三组按钮挤在一起 | 标题**左对齐**紧跟返回图标；右侧**只留「刷新」图标**（「…」去掉 —— "其余状态"并进筛选）；刷新与系统胶囊之间留出间距。**返回 / 刷新改用需求方新给的图标（见 §5.2）** |
| 第二排 | 8 项、横向滚动 → 「更多」被裁切，时间 / 排序 / 搜索在屏幕外 | **一屏一排放得下**：全部 / 已确认 / 待确认 / 进行中 / **筛选** 五个圆，**不横滑**（字号不许低于适老刻度；圆径与间距由 A 实测算，预计要从 140rpx 收到 ≈120rpx） |
| 「筛选」弹层 | 原「更多」弹层：其余状态 + 欠款·未完成 + 手动记一笔 | 再收进 **时间**（今天 / 近 7 天 / 本月 / 自定义）+ **排序**（倒序 / 正序）+ **搜索框**；**能力一个不丢**（"能一键找出要处理的单"必须保留） |
| 空列表 | 只有"没有匹配的订单" | 圆排常驻（筛选入口永远可见）+ 空态补一句引导（例："点『筛选』换个条件看看"） |

### 5.2 需求方新给的两个导航图标（2026-09-29 20:11~20:14，X 已核）

| 源文件（`C:\Users\180423\Downloads\，indf\`） | 尺寸 / 底色 | X 的处置建议 |
| --- | --- | --- |
| `返回.png`（深色） | 200×200 / 透明底 | **入库 `images/ui/back.png`** —— 导航常态用这个 |
| `返回 (1).png`（灰色） | 200×200 / 透明底 | 备用（将来要"按下变灰"再用） |
| `刷新.png`（深色） | 200×200 / 透明底 | **入库 `images/ui/refresh.png`** —— 导航常态用这个 |
| `刷新 (1).png`（灰色） | 200×200 / 透明底 | 备用 |

- 与已入库的 `filter.png` / `tool.png` / `edit-type.png` **同规格**（200×200 透明底），文件名全小写 ASCII，符合自检第 12 项。
- 归属：**B** = 拷进 `images/ui/`（`Copy-Item`，一个像素都不改）+ `utils/config.js` 的 `ICON` 登记 + `requests.wxml` / `detail.wxml` 把文字 `‹` / `刷新` 换成 `<image src="{{icons.back}}">` / `{{icons.refresh}}`；**A** = 显示尺寸与点按区（建议图标 48~56rpx、可点区 ≥88rpx，按适老刻度算）。
- ⚠️ 默认用**深色版**（与现在的深色标题一致）；要用灰色版就一句话。

### 5.3 派活（2026-09-29，任务书已落文件）

- `tasks/round-8-b.md` —— B：导航条（标题真居中 / 去「…」/ 换图标）+ 第二排 5 个圆不横滑 + 筛选弹层 + 空态引导
  ＋ `R7-C-01`（`alertOnly` 截断）/ `R7-C-02`（错误码统一）两条修复 + 用例（只增不减）。
- `tasks/round-8-a.md` —— A：`.wxss` 配合（真居中 / 图标尺寸 / 圆径算得下）+ 云端回下载哈希独立复验 + 真机结论归档（iQOO Neo9）。
- `tasks/round-8-c.md` —— C：第 8 轮收口后审查（§五 的收口 SHA 由 X 在派单时补）。
- 拍板口径（需求方 2026-09-29）：**标题保持居中 = 真居中**；新图标**默认深色版**。

### 5.4 收口记录（2026-09-29 20:4x）

- 提交 **`7d04bee`**（14 files，+468 / −134，回滚点 61）：B 的导航 / 圆排 / 筛选弹层 / 空态 / 两条 C 修复 + A 的 `.wxss` + 两张新图标。
- 门槛：`selfcheck FAIL=0 WARN=1`，八套件 **239**（第 7 轮 236 → **+3**：`P-77` 图标 / `P-78` 筛选弹层 / `Q-52` 截断）。
- 部署：`oilRequest`（`--remote-npm-install`，success=true，12.9 KB）→ 回下载 **MATCH×4**；**当前云端 `oilRequest/index.js` = 36983B `369001A1EE7A`**。
- X 独立负向对照：旧版（`git show HEAD`，limit=100）命中 `[]` → **FAIL**；新版（limit=1000）命中 `["old-alert"]` → **PASS**。
- 预览码：`%TEMP%\codex-preview-r8.jpg`（包体 159083 B）—— **真机验收未做**。
- 证据：`docs/80` §二十（A：样式 / 云端复验 / 真机归档）、**§二十一**（X：收口全记录）。

---

## 六、第 10 轮需求（需求方 2026-09-29 21:1x 口头，**待拍板后派活**）

> 来源：需求方原话四条（A/B 结束后）。现状与方案都写在下面；**两条待确认见 §6.2**。

| # | 需求（原话） | X 的解读 / 方案 | 归属 |
| --- | --- | --- | --- |
| **R10-U-01** | "给所有的页面上面加上长条导航" | 12 个页面统一加**顶部自定义导航条**（同订单页那根：绿色底 / 标题 / 左侧返回 / 右侧刷新；客户端三格页只显示标题、不装返回）。做法：复用订单页 `nav` 类名表，**抽成公共组件**或统一类名，逐页接入 | B 结构 + A 样式 |
| **R10-U-02** | "生产几条记录用来测试" | 造 **6 条订单**（覆盖 待接 / 已接 / 待确认 / 已完成 / 已取消 / 终止）挂在 `001` 名下，让管理端能一路测；**走云函数写入**（项目硬规则：所有写操作走云函数），写完**回读**并登记 id | A（模拟器真登录态；X 给脚本口径） |
| **R10-U-03** | "待接的订单的详情里可以选择接取" | 详情页对 `status = pending` 的单显示「**接单**」按钮（staff / finance / admin 可见），走现有 `oilRequest.updateStatus`（`pending → accepted`）；其它状态不显示；普通用户看不到 | B 结构 + A 样式 |
| **R10-U-04** | "每次进页面都要再加载太慢了上网找解决方法" | 现状（X 已核代码）：`finance/summary`、`admin/users`（一次 3 个请求）、`user/home`、`user/request` 的 **`onShow` 每次都无脑重拉**（只有 `staff/requests` 做了 dirty 标记）→ 按 §6.1 的方案统一改成"**缓存先渲染 + 过期才刷新 + 变更标脏**" | B 结构 + A 复核 |

### 6.1 R10-U-04 的官方资料（X 2026-09-29 联网查证）

| 来源（微信官方文档） | 结论 |
| --- | --- |
| 首屏渲染优化 `…/performance/tips/start_optimizeC.html` | ① **与视图层渲染无关的数据不要放 `data`**；② **首屏请求要提前**（`onLoad` 或更早发起，别等 `onReady`）；③ 官方提供**数据预拉取**与**周期性更新**（需后台配置）；④ **缓存请求数据**：`wx.setStorage` / `wx.getStorage` —— 先渲染缓存、再后台刷新 |
| 页面配置 `…/reference/configuration/page.html` | 页面 json 支持 **`initialRenderingCache`**（`static` / `dynamic` / `capture`，基础库 **2.11.1+**）与 **`handleWebviewPreload`**（2.15.0+）；我们 `libVersion 3.17.3`，**可用** |
| 页面切换优化 `…/performance/tips/runtime_nav.html` | 目标页**已加载**时**不会重新触发 `onLoad`**、只走 `onShow` —— 所以"每次进来都要加载"是**我们自己在 `onShow` 里发的请求**，不是框架行为 |

**X 的方案（照这个派）**

1. 四个页面（`finance/summary`、`admin/users`、`user/home`、`user/request`）改成：`onShow` → **先渲染本地缓存**（`wx.getStorage`，带时间戳），**30 秒内不重复请求**；数据变更（记账 / 接单 / 结清…）后写脏标记，`onShow` 看到标记才强制刷新 —— 与订单页同一套口径；
2. 首次请求从 `onReady` / `onShow` **提前到 `onLoad`**（页面参数就绪即发）；
3. 最重的 1~2 个页面先试 **`initialRenderingCache: "static"`**（先小范围，观察回归）；
4. `data` 只留渲染要用的字段（列表项不塞原始大对象）；
5. **本轮不做**：数据预拉取 / 周期性更新（要后台配置 + 服务端配合，收益与成本不成比例）。

### 6.2 拍板结果（2026-09-29，需求方："行 / 对"）

1. **R10-U-01 = 行**：10 个在用页面统一绿色导航条；客户端三格页与 `index` **只显示标题、不装返回箭头**；废弃页（`workbench` / `schedule`）不接；
2. **R10-U-02 = 对**：测试数据按**订单（`requests`）**造 6 条（覆盖全部状态，挂 `001` 名下）。

> **两条拍板已收到（2026-09-29 需求方："行 / 对"）→ 第 10 轮任务书已落文件，见 §6.4。**

### 6.3 追加需求 R10-U-05（需求方 2026-09-29 追加）

| # | 需求（原话） | X 的解读 / 方案 | 归属 |
| --- | --- | --- | --- |
| **R10-U-05** | "在 进行中 订单的详情里可以填金额和量" | 详情页：`accepted` 单**不用先进编辑模式**，直接给填写区（**量 / 收款 / 欠款 / 收款方式 / 备注**）+ 两个动作 —— 「**保存**」走 `updateOrder`（白名单新增 **`amount`**）、「**完成并记账**」复用列表页同一路径；原隐藏编辑模式保留 | B 结构 + A 样式 |

> 现状（X 已核 `detail.wxml`）：收款 / 欠款输入**藏在编辑模式里**（要点右下角「＋」才出现），**量（升）根本没有输入口** —— 所以这条 = "把填写区搬到明面 + 补上量"。

### 6.4 派活（2026-09-29，任务书已落文件）

- `tasks/round-10-b.md` —— B：① 详情页动作（接单 / 填写区 / `amount` 白名单）② 进页面提速（缓存 + 脏标记 + `onLoad` + `initialRenderingCache`）③ 顶部导航组件 + 10 页接入；
- `tasks/round-10-a.md` —— A：① 造 6 条测试订单（走云函数 + 回读）② 导航组件 `.wxss` + 页面适配 ③ 提速复核；
- `tasks/round-10-c.md` —— C：第 10 轮收口后审查（含**补审第 9 轮** `afa5a9f`）。

### 6.5 第 10 轮收口（2026-09-29 21:5x，**部分交付**）

| 项 | 结果 |
| --- | --- |
| 提交 | `ddce6bc`（20 files，+877 / −16） |
| 已交 | ① 详情页动作（待接「接单」/ 进行中填写区：量·收款·欠款·方式·备注 + 保存 / 完成并记账；`updateOrder` 白名单新增 `amount`）② 进页面提速（`utils/cache.js` + 四页脏标记 + 请求提前 `onLoad` + 两页 `initialRenderingCache`） |
| **未交** | ③ **全页顶部导航** —— `components/top-nav/` 只有 A 写的 `top-nav.wxss`；B 的 `.js/.wxml/.json` 与 **10 页接入全缺**（全仓 `rg top-nav` 只命中那个 wxss 自己）→ **转第 11 轮**（`tasks/round-11-b.md`） |
| 门槛 | `selfcheck FAIL=0 WARN=1`；八套件 **242**（页面 74→**76**、申报 52→**53**、契约 16→**17**） |
| 部署 | `oilRequest` 重部署（success=true，13.0 KB）+ 回下载 **MATCH×4**；当前云端 `oilRequest/index.js` = **37587B `69A1899D3296`** |
| 预览码 | `%TEMP%\codex-preview-r10.jpg`（包体 168036 B）|
| 未验 | 第 10 轮真机；A 造的 6 条测试订单见 `docs/80` §二十三（id 都在）；C 审查（`tasks/round-10-c.md`，含补审第 9 轮） |

## 七、第 11 轮反馈（需求方真机，2026-09-29 22:xx，**待截图 + 待派**）

## 八、第 17 轮反馈与定稿（需求方 2026-10-01 看 r16 真机）

| # | 原话 | X 的理解（**待截图确认**） |
| --- | --- | --- |
| 1 | "圈4无效果" | 若指订单页第 4 个圈 = **「待接」点了没反应**（查 `onPickCircle` 对 `pending` 的处理 + `oilRequest.list` 对 `status='pending'` 的支持）；若指别的第 4 块，等截图 |
| 2 | "圈5只有下滑才切上滑不回去而切不顺畅会切错" | 跨月滚动**只有单向**：需要"上滑回到更近月份也能切回"，并把切换改成**预取 + 阈值**（滚动到底前 N 屏就预取，避免抖/跳错月） |
| 3 | "圈1的俩个统计图还有文字" | 柱状图月份序号已删；**圆形统计大概率仍在画文字**（查 `drawCircle` 里是否 `fillText`），另需确认是否指标题/图例 |
| 4 | "圈2的文字不美观还留下滑线" | 疑似"文字可点"加了**下划线**视觉；等截图确认是哪一处 |
| 5 | "多上网找点教程或开源的写法和美观的ui" | 见 §8.1 |

### 8.1 网络调研（X 2026-10-01 实测可访问，星数取自 GitHub API）

### 8.2 三张真机截图核对（2026-10-01 21:08，X）

- **圈2 = 主收入区文字的下划线**：截图 2/3 里「本月收入」以及顶部「入 / 出 / 待」下方都有横线 → 去掉下划线/边框，保留"文字本身可点"；并入第 17 轮。
- **圈5 = 跨月滚动真的切错了**：截图 3 标题是「2026年8月」，下面列表却是「10月1日 今天」的条目（¥20 与标题下的"本月收入 ¥20"一致）→ **标题与数据不同月**。
  修法：`loadPreviousMonth` 改成**先加载成功再切标题**；补**双向**（下滑=上一月、上滑=回下一月）；用**预取阈值 + 占位**避免抖动/误切。
- **圈1 = 年度统计页**（截图 1）：柱状图已无月份文字（r16 生效 ✓），**圆形统计未截到**；「月度文字明细」12 行纯文字偏冗长。待确认"还有文字"指哪一处。
- **圈4 未定位**：三张截图里没有明显"点了没反应"的控件；候选见 §8.3。

### 8.3 圈位指认与追加拍板（2026-10-01 **已定稿**）

1. **圈4 = 订单页第 4 个圈「待接」**（点了没反应）→ 第 17 轮第 7 条：修通 `status='pending'` 链路（X 闸门先做真云回放定位）。
2. **圈1 = 年度统计页**；「还有文字」= 卡片标题「十二个月收支柱状图」+ 12 行「月度文字明细」→ **两张文字明细卡整体删除**（需求方当天拍板）。
3. 追加拍板：**跨月 = 整页一起切**（标题 / 顶部统计 / 列表同一个月，绝不再错位）；**列表 = 单月替换**（不追加保留历史月）。
4. 追加口径：**可以引第三方库辅助实现，但不许影响原有架构** —— 不替换 `components/` 现有组件与导航、不用库 token 全局覆盖适老字号与色值、依赖局部可整体移除、库名/版本/许可/体积/摘除方法必须报备。**取代** §8.1 结尾"不引库"的结论（调研数据保留）。

## 十一、第 20 轮反馈（需求方 2026-10-02，4 条 —— 3 处口径待确认）

| # | 原话 | X 的理解与口径（**待确认**的用 ⚠️ 标出） |
| --- | --- | --- |
| 1 | "本月收入位子改成本月结余，收入和支出调换" | **需求方已确认：是** —— 抬头**大数字那格改成「本月/本年结余」**（本月/本年切换跟着结余走）；三小项 = **本月收入 / 本月支出 / 待确认**。`annualOverview` 已带 `balance`，**不用改云函数**。归 B（B20-1）+ A 样式 |
| 2 | "柱子没有月份" | 柱状图补 **X 轴月份标注**（1月～12月，32rpx 浅灰、与柱子同格居中；12 个太挤就每 2 格标一个，首末月必标）。归 B（canvas 绘制面）。 |
| 3 | "长按账单可删除" | **需求方已确认：管理和财务都能删** —— 流水明细行**长按 → 二次确认 → 软删除**（`deleted:true` + `deleted_at/deleted_by`），**待确认与已确认条目都可删**（软删除留痕）。云函数 `ledgerList` 新增 `remove`（角色 admin+finance）→ **本轮有云函数改动，X 闸门要部署 + 回下载 MATCH**。归 B（B20-3） |
| 4 | "订单的完成不是浮窗改成富川，默认的左上角没东西就别返回了" | **需求方已确认：「半屏」浮层 + 返回键改在「订单」（页）** —— ①`完成` 的二次确认从 `wx.showModal` 换成**半屏底部浮层**（列表页 + 详情页共用 `components/complete-sheet/`）；②`top-nav` **没有上一页时不渲染返回键**（组件级规则，订单页/详情页直接进入时左上角不再有返回）。归 B（B20-4）+ A 样式 |

> 三处口径已确认（2026-10-02），任务书已出：`tasks/round-20-b.md`（B20-1~4）+ `tasks/round-20-a.md`（样式面）。

## 十二、第 21 轮反馈（需求方 2026-10-02 真机看 r20 · 与 C 报告同批到达，4 条 —— 3 处口径待确认）

| # | 原话 | X 的核实与分诊 |
| --- | --- | --- |
| 1 | "你的无缝账单只有上个月和下个月，如果隔断就不显示" | ⚠️ **待确认**：现状 = 触底追加上一月，地板 `CONFIG.ledger.earliestMonth = '2026-08'`；上拉 prepend 下一个月。先确认是"翻不到更早的月份"还是"中间空月把链条断掉"→ 再定 B 的改法（`docs/70` **U-25**） |
| 2 | "点了完成还是没浮窗" | X 已在模拟器按真实链路复现：点「完成」→ **只展开内联表单（不弹浮层）**；填完点「保存并完成」→ **浮层正常弹出**（390×844、7 行摘要、`z=1100`）。⚠️ **待确认**：是"点完成就该直接弹浮层"（→ 把表单搬进浮层），还是"保存并完成后也没弹"（→ 真机缺陷，要截图/录屏定位）。证据 `docs/70` **U-24** + `%TEMP%\r21-probe.js` |
| 3 | "订单也加长按终止" | 云函数 `oilRequest.updateStatus` 与 `terminated` 状态机**已具备**，但页面层**没有任何入口**。⚠️ **待确认权限**：只给管理端，还是财务也能终止；已完成的单不能终止。→ B（订单行**长按 → 二次确认 → 终止**，照台账长按删除的交互） |
| 4 | "加个点收入就只显示收，[点]支出就只显示支出，不动 ui" | 现状：流水区已有「全部 / 收入 / 支出」三格筛选（`onPickType`），但**抬头三小项不可点、排行榜不随筛选走**。⚠️ **待确认**：是把抬头「本月收入 / 本月支出」做成筛选入口（复用小项 = 不动 ui），还是现有三格在真机上点了没反应。→ `docs/70` **U-27** |

> **需求方 2026-10-02 已回口径**：
> - **#2「完成」**：**对 —— 点「完成」就该直接弹半屏浮层**（填写搬进浮层）→ 派 B（`round-21-b.md` B21-1）+ A 样式。
> - **#3 终止权限**：**管理和财务都能终止**；可终止状态 **已拍板（需求方 2026-10-02 选 A）= 维持第 12 轮 B12-5：待接 / 已接 / 已完成 都能终止**（`cancelled / terminated` 不可再改）；B 不要动 `TRANSITIONS`。
> - **#4 收入/支出筛选**：**先不做**（本轮不派活，登记为"需求方主动缓做"）。
> - **#1 无缝账单**：**空月不显示**（"有空的就不显示，之后或之前"）→ 派 B（B21-2/3 里的 B21-3：跨月**跳过空月**，往下/往上都跳）。
>
> 任务书已出：`tasks/round-21-b.md`（B21-1~B21-3，**含云函数改动** → X 闸门要部署 `oilRequest` + 回下载 MATCH）+ `tasks/round-21-a.md`（浮层表单样式 + preview）。

## 十三、第 22 轮：数据隔离（tenant 多租户）—— 需求方口径已给（2026-10-02）

> 需求方原话要点：**对外一店一码**（谁扫谁的店，客户和店员都不用再选），但**码里同时带 `tenant_id` 和 `store_id`**，
> **隔离靠 tenant、落点靠 store**。嫌码多就先出**一租户一码 + 扫码后选店**，**门店归属做成可改字段**，
> 两种能平滑互换 —— 只要码结构一开始就留这两个字段。

落地要点（X 已写进任务书）：`users.tenant_id/store_id` + 各业务集合带 `tenant_id`（**从 caller 继承，不信前端**）；
新增 `stores` 集合与 `code`（唯一 / 可停用 / 可换发）；扫码 `scene` 用 `t_<tenant>__s_<store>`、链接用 `?t=&s=` 兜底；
**跨租户一律 `NOT_FOUND`**（不泄漏存在性）；平台超管名单写在云函数内、**默认留空**；现有数据回填 `tenant_id='leicheng'`（幂等）。

任务书：`tasks/round-22-b.md`（B22-1~B22-5）。**同轮还要带上真机那两条**（空月口径 + 老板记账要不要待确认，见 §十二）。

## 十、第 19 轮反馈（需求方 2026-10-02 真机复看第 18 轮，5 条）

| # | 原话（摘要） | X 的核实与分诊 |
| --- | --- | --- |
| 1 | "柱状图**下划线整体下移**" | 指柱状图的**中线**（收入向上/支出向下的分界）：`barLayout()` 现在还是 `height/2`，收入柱被挤得矮。→ 中线改 `height × 0.62`（进 `CONFIG.ledger.barMidRatio`）。**归 B**（B19-1） |
| 2 | "**圆型点击无无反应**" | 实锤：`onPieTap` 只认 `detail.x/y` —— 真机给的是页面坐标、或坐标在 `touches/changedTouches` 里时全部落空（模拟器上我喂画布内坐标才通）。→ 坐标兜底链 + "不在画布内就减画布左上角"的换算（单独 query 量 rect，别链式）。**归 B**（B19-2） |
| 3 | "金额（往）下拉时**顶部月份没跟着切**" | 实锤：表头跟视口依赖 `IntersectionObserver`，而 `setupMonthObserver()` 在 `setData` 之后**同步**执行（新分隔行还没渲染就 `observe`），真机上表头卡死。→ 换成**滚动位移计算**：量每个月分隔行的内容绝对偏移，`onStreamScroll` 里取"最后一个越过顶部"的月份，只改文本。**归 B**（B19-3） |
| 4 | "**统计的颜色太深不好看**" | `chartIncomeColor #2E7D32` / 饼图板 `['#2E7D32','#3D6FD8','#C77800','#6B7280',…]` 都是深色系。→ 提亮（收入 `#43A047`、支出 `#F57C00`、饼板 6 色换亮色），**状态色/文字色一律不动**；A 复核对比度。**归 B**（B19-5）+ **A 复核**（A19-1） |
| 5 | "你只做了**下拉无缝，不能上拉看**" | 实锤：第 18 轮把 `bindscrolltoupper` 与"加载更新月份"整条链路删了，头上没有 prepend。→ 加回上拉：**prepend 更新月份 + 滚动锚定**（位置不跳），上界 = 当前真实月。**归 B**（B19-4） |
| 6 | **参考图**（2026-10-02 00:22 发来「记账本」统计页截图，无文字） | 按**统计页视觉基准**对齐：① 实心饼 → **圆环**（内径 0.55）② **引线标签只标前 2 名**（「用途 xx.x%」，取代旧"图上不写字"）③ **图例列表加回**（图标 + 比例条 + 金额 + `›`，整行可点；= 第 17 轮被删"用途文字明细"的图形化版，已标反转提示）④ 柱状图加 **3 档 Y 轴刻度 + 极浅网格** ⑤ 提示框改**深色 + 选中竖直虚线**。不做的：「每日对比」日维度第二张图、7 档刻度。**归 B**（B19-6）+ **A**（A19-3 样式面） |

**背景**：第 18 轮的"无缝下拉 + 表头跟视口 + 读数带 + 折叠条两行"在模拟器上都过了，但真机复看暴露了上面 5 条（2/3/5 是**只在真机才现形**的坐标/渲染时序问题）。X 复盘：**模拟器探针不能替代真机**——坐标与渲染时序这类问题必须留真机复看这一关，本轮起把"真机复看"写进每轮 gate 的最后一步。

## 九、第 18 轮反馈（需求方 2026-10-01 22:4x 真机，4 条 —— 第 17 轮的跨月/图表方案被否）

| # | 需求方原话（摘要） | X 的核实与分诊 |
| --- | --- | --- |
| 1 | "下滑到底就切上一月、上滑下一月，**卡、反复横跳**；**我**看一半的数据呢？**是数据决定表头**，不是你为了表头把我踢到上一月。看（图）1、2，别人是**无缝切换、看完了再切表头**" | **方案否掉重做**：第 17 轮的 `switchStreamMonth()`（整页 setData + 回顶）作废。按需求方给的「记账本」截图（图 1/2）改为**连续列表**：滑到底**追加上一月**、月与月之间插**月份分隔行**（图 2 的「2026年8月｜总支出… 总入账…」）、**表头跟视口**（IntersectionObserver 决定当前月；只改文字不重置列表）。**归 B**（`tasks/round-18-b.md` B18-1） |
| 2 | "柱子**小小一个给谁看**；**点击的判定和图标都不一致**，做好适配" | 图 3 实锤：柱宽只有 26rpx（≈13px）；点过的那格留了一条**满高灰柱**（`.ledger-hit:active` 的 `rgba(31,35,41,.06)`）比真实柱子宽一倍，观感就是"判定的框和柱子对不上"。**归 B/A**：柱宽加到 48rpx、删整列灰底、改成高亮"被点的柱子"本身、气泡贴**柱顶**（用绘图同一套数学，不取 DOM 矩形）。**归 B 主改 + A 删灰底**（B18-2 / A18-1） |
| 3 | "**文字省略到底写不写，3 遍了**！还没有，你有没有写进任务里！省的也不顺" | **X 认账**：查了任务书 —— 第 17 轮只写了"**不换行**"（`round-17-a.md` A17-4 / `round-17-b.md` B17-5+§六），**从没写"省略号"**，也没列全清单、验收也没抽查折叠摘要条 → 图 4 的 `入／¥1800` 折成两行就是这么漏的（`.ledger-summary > view` 只有 `text-align:center`，没有 `nowrap/ellipsis/min-width:0`；flex/grid 里缺 `min-width:0` 时省略号根本不出现 —— "省的也不顺"）。**本轮逐处点名 + 写进任务书 + 长金额种子实测**（`tasks/round-18-b.md` B18-3 / `round-18-a.md` A18-2） |
| 4 | "**不要切换图标了**，把两种图表放到一页，**圆型在上**，且**圆的也能点击看**" | 年度页改版：删切换图标与 `chartMode`，**饼图（上）+ 柱状图（下）同页**；饼图 canvas 加 `bindtap`，用 `event.detail.x/y`（画布内坐标，**不取 rect** —— U-17 的教训）命中扇区 → 气泡「用途 ¥x（x.x%）」。**归 B**（B18-4） |

**X 复盘（流程账）**：第 17 轮"跨月"这条，X 在规划阶段就把"整页单月替换"当成需求方口径写死（其实是我的推导），真机证明不是人家要的 —— 规划时应该拿参考截图对齐再落任务；"省略号"则是**任务书漏写 + 验收漏查**，两笔都算 X 的。

- **长列表/滚动加载**：官方 `wechat-miniprogram/recycle-view` 640★（最后提交 2023-09）—— 适合日卡这种长列表，但与自定义导航/适老样式整合成本高；**本项目继续 onReachBottom + 游标分页**，只借鉴"预取阈值 + 骨架占位"。
- **组件库**：`youzan/vant-weapp` **18457★**（2026-05 有提交）、`Tencent/tdesign-miniprogram` **1772★**（2026-09-30 提交）—— 视觉成熟，但会引入整套 Design Token 与字号，**与"适老刻度 + 现有 300+ 用例"冲突**；建议**只借鉴交互**（分段控件、气泡、开关），不整库引入。
- **图表**：`uCharts`（ucharts.cn HTTP 200）支持点柱 tooltip；本项目已有 canvas 2D 自绘，**继续自绘**，借鉴其"气泡 + 高亮 + 点空白消隐"的交互。
- 结论（**2026-10-01 已作废**）：~~不引库~~ → 需求方当天追加口径：**可引库辅助，但不得影响原有架构**（见 §8.3 第 4 条）。

| # | 原话 | X 的初步理解（**待截图确认，别当结论**） | 归属 |
| --- | --- | --- | --- |
| **R11-U-01** | "ui没按我的改，全是red，有的都没有ui颜色" | ① 订单卡**全被判红**——红档判据是 `未完成 \|\| 实时欠款>0 \|\| debt_settled_total>0`，A 造的 6 条测试单里"未完成"的本来就红，可能被看成"全红"；② "没有 ui 颜色"要具体到元素（是图标没上色，还是状态标签/卡片底色是默认灰） | B（逻辑）+ A（样式） |
| **R11-U-02** | "进行中的 完成 是假按钮" | 详情页「完成并记账」**点了没反应或没走通**。要复现三样：有没有弹二次确认？有没有 toast？云函数报的**原文**是什么？（可能是参数/权限/字段没对齐） | B |
| **R11-U-03** | "收和欠为什么是加的" | 现在是**「金额 = 收款 + 欠款」**（第 7 轮定的口径：金额=应收总价，收款/欠款是它的拆分）。需求方可能想改成：**不加**、或"金额=单价、欠款=金额−收款"。**这是口径问题，等你一句话** | 待口径 |

> **要三样东西才能动手**：① 订单页 + 详情页各一张截图；② 「完成」点下去之后的提示/报错原文；③ 金额口径（金额到底应不应该是"收款+欠款"）。

### 7.1 口径定稿（需求方 2026-09-29 22:xx 追加）

- **R11-U-01 定稿**：红档**去掉"已结清过"这个永久判据** —— `debt_settled_total > 0` **不再单独判红**；红 = 「未完成」或「**该客户实时欠款 > 0**」，
  且**只有"结清那一次"要**；样式明确走**卡片底色**（不是只红文字）。
- **R11-U-02 复现补充**：点「完成」**外面没反应**（没有 loading / 没有 toast），而"里面操作已取消" —— 要求：点击必须有 loading + 成功/失败反馈，
  结束后**回读**刷新页面；不许"界面无反应、数据却已变 / 已取消"。
- **R11-U-03 定稿**：金额不再显示成 `收款 + 欠款` 的相加，改成三段 —— **应收**（其中欠的部分用**小字 "+"** 标注）、**已收**、**还欠**（**含历史**：该客户累计欠款，不只本单）。

**已派活（2026-09-29）**：`tasks/round-11-b.md`（导航组件 + 10 页接入 + 红档判据 + 「完成」反馈 + 三段金额，线 B）/
`tasks/round-11-a.md`（导航样式收口 + 红底色 + 三段排版 + 真机复看，线 A）/ `tasks/round-11-c.md`（收口后审，含补审第 9/10 轮）。

### 7.2 第 11 轮收口（2026-09-29 22:4x）

### 7.3 C 第 11 轮报告分诊（X，2026-09-29 23:0x）

`tasks/review-r11.md`（**13967 B**）：**可放行，0 必须改 / 3 建议改 / 2 存疑**。X 分诊与定稿：

| 条目 | X 的处置 | 归属 |
| --- | --- | --- |
| **R11-C-01**（卡片底色没真变红） | 口径不变：**红档必须落到卡片底色**。**X 拍呈现**：**浅红底 `#FDECEA` + 红字 `#D93025` + 保留左红条**（满底白字对老年用户对比度/观感风险大；要改深浅只动一个常量） | B 给底色数据 + A 收口 + **补一条底色断言**（现在只断 alert 布尔） |
| **R11-C-02**（页头注释第三次过期） | 归 B；并把「**改口径必同步页头注释**」写进 B 的收工清单（防第四次） | B |
| **R11-C-03**（`cache.markDirty('summary')` 重复两行） | 删一行 | B |
| **R11-S-01**（用户列表红条仍永久红） | **覆盖**：后台用户列表也按新口径（去掉 `settled>0` 永久红），一行改 + 用例 | B |
| **R11-S-02**（四页没装返回箭头） | **确认有意**：`register / record / summary / users` 属入口页/底部条页，不装返回；口径修正为「不带返回 = 客户端三页 + `index` + 这四页」 | X 定稿（已定） |

- 勘误：C 复核套件实际 **247 例**（我任务书里写的基线 242 是旧数）→ 以 **247** 为基线。

### 7.4 X 代做（2026-09-30 起，需求方授权："C 的报告你来修"）

### 7.5 第 12 轮反馈（需求方真机 2026-09-30，**X 代做**）

### 7.6 第 13 轮色彩定稿（需求方 2026-09-30，**X 代做**）

> ⚠️ **更正（2026-09-30 需求方）**：本轮**不用 X 代做**，照任务书派活 → `tasks/round-12-b.md`（B）/ `round-12-a.md`（A）/ `round-12-c.md`（C）。

### 7.7 第 12 轮收口（2026-09-30，X）

- 提交 **`652b9e2`**（12 files，+976 / −118）：红档**只看实时欠款**（`unfinished` 解耦，"欠款·未完成"筛选语义不变）、
  **状态色边框**（已确认绿 / 待确认黄 / 有欠红 / 其余**白底**+状态色边）、**管理调整 → 终止（作废）**（已完成也能终止、不写记账、不动欠款）。
- 门槛：`selfcheck FAIL=0 WARN=1`；八套件 **253**（页面 79→**80**、申报 54→**58**、契约 17→**18**）。
- 部署：`oilRequest`（success=true，15.4 KB）+ 回下载 **MATCH** —— 当前云端 = **44774B `57C359B89027`**。
- 预览码：`%TEMP%\codex-preview-r13.jpg`（包体 173840 B）。
- 未验：第 12 轮真机（四档底色 / 状态边框 / 无欠不红 / 已完成可终止）；C 审查 `tasks/round-12-c.md`。

> 📌 **R12-C-02 更正（2026-09-30）**：本节早前写的"其余白底 + 状态色边"**不是现行口径**——
> **配色一律以 `docs/80` §26.7 的（第 13 轮）五档彩色底定稿为准**（代码已按它落地）。
> 另：`THEME.statusAlertBg` 自第 13 轮起**已废弃**（欠款只动边条），常量保留防老引用炸（R12-C-01）。

- **所有状态的卡片都加状态色边框**（像红单那条左竖条，颜色随状态走）；**其余状态不再用透明，改白底**。
- 状态色：**已确认 = 绿色**；**待确认 = 黄色高亮**（有欠也黄）；**有欠款 = 红色**（欠款单变红，但**必须仍能被"欠款·未完成"筛到**）；待接 / 进行中 / 已取消 / 终止 = 白底 + 各自状态色边框。
- 冲突优先级（X 暂定，需求方可一句话改）：**待确认 + 有欠 = 黄底 + 红边**；**已确认 + 有欠 = 绿底 + 红边**。
- 配色按网上惯例 + 对比度 ≥4.5:1 取值（黄底配深字、绿底配深绿字），色值全部收进 `THEME`。

| # | 原话 | X 的核查 / 方案 |
| --- | --- | --- |
| **R12-U-01** | "已结清的还在红 —— 底色方案呢" | **X 已核代码**：云端 `alertOf`（`oilRequest:265`）**已去掉** `settled>0` 判据（红 = 未完成 或 实时欠款>0）；页面侧红档底色是 `THEME.statusAlertBg = #FDECEA`（浅红底）。用户看到的仍是红，**最可能是扫的旧码（r11）**——请以 **r12 码**复看；若仍红，**要一张截图**（哪一屏：订单列表 / 用户列表 / 记录），我按屏定位 |
| **R12-U-02** | "管理调整直接改成终止，终止功能是作废。已完成也应该可以终止并不入账" | 口径：① 管理端「管理调整」按钮 → 直接叫「**终止（作废）**」；② **已完成（done）也允许终止**；③ 终止 = **作废**，**不产生任何记账**（`oil_records` 不写、欠款不增）。实现：`oilRequest` 的 terminate 分支放开对 `done` 的限制 + 前端按钮改名/加二次确认；补用例（已完成可终止 / 终止后无记账 / 欠款不变） |

- **新规矩**：以后 **C 报告里点出的问题由 X 直接改**（不再派 B/A 单开一轮），改完必须标注「**X 代做、无独立执行线**」；
  需要独立验证的部分照旧留给 C 下一轮（不许自证）。
- 本次代做（提交 `7696797` + `a73d05b`，**自检 FAIL=0**）：
  ① **R11-C-01**：`THEME.statusAlertBg = #FDECEA` + `orderCardStyle` 红档走**卡片底色**；`P-64` 改断底色。
  ② **R11-C-03**：删掉重复的 `cache.markDirty('summary')`。
  ③ **R11-S-01**：用户列表红条只看实时欠款（`users.js`）＋ `P-70` 改成 `R,-,-`。
  ⚠️ 过程如实记：`7696797` 提交时自检是 **FAIL=1**（两处旧断言没跟口径），`a73d05b` 才是绿的 —— 又犯了"提交前只看输出尾巴"的老毛病。
- **仍未做**：**R11-C-02**（`requests.js` 页头注释同步第 11 轮口径）—— 下一轮开头就补，并把「改口径必同步页头注释」写进 B 的收工清单。

- 提交 **`c7b3809`**（36 files，+570 / −144）；`selfcheck FAIL=0 WARN=1`；申报套件 53 → **54**。
- 部署 `oilRequest` + 回下载 **MATCH**：当前云端 = **38154B `ACF1A3E6D520`**；预览码 `%TEMP%\codex-preview-r11.jpg`（170944 B）。
- 未验：第 11 轮真机；C 审查（`tasks/round-11-c.md`）。

---

## 八、第 13 轮 · 紧凑订单 / 页面状态 / 记账本账面（2026-09-30，执行中）

> 需求方确认：第 12 轮 r13 真机已通过。下面是新的**实际开发第 13 轮**；旧文档里的“第 13 轮色彩定稿”只是配色版本名，不代表本轮已经做过。

| 编号 | 定稿需求 | 归属 | 状态 |
| --- | --- | --- | --- |
| **R13-U-01** | 订单卡表头改为门店地址；隐藏工作人员、上报时间、业务项；只留用量/应收/已收/实时欠款与主操作+详情，次要操作进详情 | B 结构 / A 样式 | ✅ 代码 / 离线 / 预览完成；待真机 |
| **R13-U-02** | 所有底栏页面按账号+路由恢复滚动、筛选、月份、排行与折叠状态；缓存先渲染，dirty 刷新不重置视图 | B / A 复核 | ✅ 代码 / 离线完成；待真机手感 |
| **R13-U-03** | 账面初始上约 1/3 统计、下约 2/3 日流水；下滚统计折叠，回顶恢复，80rpx 左右带回差 | B 结构 / A 样式 | ✅ 代码 / 离线 / 预览完成；待真机比例与回差 |
| **R13-U-04** | 月收入/支出/结余/待确认；收入排行默认用途、可切门店、前三行再向下展开 | B / A | 🟡 代码 / 只读云烟测完成；真机反馈为数据不足，转 R14-U-05 |
| **R13-U-05** | 新增手工收支、日卡、双击详情、财务/老板编辑、老板确认、FAB 记一笔 | B / A | 🔴 真云写回归失败：第二笔手工账返回 `INTERNAL`，转 R14-U-03 |
| **R13-U-06** | 订单实收算收入；欠款在实际结清日自动生成唯一“欠款回收”收入；待确认不进统计 | B / C 审 | 🟡 mock / 审查通过；真实结清回读与双开并发待专用测试欠款 |

任务书：`tasks/round-13-b.md` / `round-13-a.md` / `round-13-c.md`；C 报告：`tasks/review-r13.md`。`ledger_entries` 存在且小程序端直读被拒，三云函数已部署并完成回下载哈希；索引只按需求方在微信开发者工具中的确认登记。剩余两项是第 13 轮真机与 R13-S-01 真云结清并发。

---

## 九、第 14 轮 · 真机反馈修正（2026-10-01，✅ 整轮完成 / 可放行）

| 编号 | 需求 / 缺陷 | 分工 | 状态 |
| --- | --- | --- | --- |
| **R14-U-01** | 蓝色大按钮改主题绿色，文字改黑；ghost 按钮不留蓝色 | A | ✅ `9bcfe88` 完成；X 静态/模拟器/预览复核通过，待真机观感 |
| **R14-U-02** | 排行维度 / 待确认切换改 `switch.png`；完整与折叠月份切换改左右图标 | B 结构 / A 样式 | ✅ 图标接线与透明 88rpx 点击盒完成；X 复核无白框 |
| **R14-U-03** | “记一笔”返回 `INTERNAL / 服务异常` | B | ✅ `ed540f3` 修复并部署；真云连续四笔创建/确认成功，旧缺 key 手工账可读 |
| **R14-U-04** | A/B/C 是独立对话，不是子智能体；X 主要维护交接、任务书、验证、部署和 C 分诊 | X | ✅ `AGENTS.md`、`docs/40`、现行交接、旧接管文档状态与三份任务书已同步 |
| **R14-U-05** | 生成足够排行数据供查看 | X（B 修复部署后）/ A 验证 | ✅ 用途排行 4/3/2/1、门店排行 7/3；前三/展开/收起与维度往返通过 |
| **R14-U-06** | 切换键与月份箭头不要大白框：保留 ≥88×88rpx 点击区，但外层透明，仅绿色图标可见；无白/灰底、胶囊、边框或阴影 | A | ✅ 计算样式与截图通过；X 人眼复核无大白框 |
| **R14-U-07** | A 自动化曾见切页返回后流水 120→4、折叠态丢失 | X 分诊 / 真机观察 | ✅ X 多次未复现；需求方最终真机“已验收”且未报告该问题，关闭。原始差异证据保留供 C 查看 |
| **R14-U-08** | 第 14 轮最终真机验收 | 需求方 / X 归档 | ✅ 2026-10-01 需求方回复“已验收”；机型、系统、微信版本未采集，不写成完整设备测试报告 |
| **R14-S-01** | A 曾观测流水位置 120→4，但 X 多次未复现、最终真机未报告，且没有根因 | X 上线后观察 | 🟡 C 唯一存疑；不阻塞、不返工。若真机再次报告，先给 session 状态读/写加不含敏感数据的时间戳日志定位竞态，再决定修法 |

**C 第 14 轮结论**：`tasks/review-r14.md`，9974 B；0 必须改 / 0 建议改 / 1 存疑；代码侧可放行。
X 分诊：R14-S-01 接受为观察项；没有 A/B 返工任务。R13-S-01（真实欠款结清事务 + 双开并发）仍是跨轮遗留，
与第 14 轮完成判定分开记录。

**R14-U-03 收口证据**：B 在 `ed540f3` 为新手工账写云函数生成的随机 `manual_` 内部唯一键，旧缺 key
数据兼容，`debt_` 欠款回收幂等键不变；X 部署后通过正式 `ledgerList.addManual` 连续创建/确认四笔，均成功。
回下载 `ledgerList/index.js`（21329 B，`11AB790DE774DDE2170EAECDA4483AD39E2337C79EE8B0A8CCB14065C14EA260`）
与 `package.json`（189 B，`E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E`）均 MATCH。

图标原件：`C:\Users\180423\Downloads\，indf`；映射和 SHA256 见 `docs/77` 与 `tasks/round-14-b.md`。
执行顺序锁定：**B ✅ → X 部署 / 造数 ✅ → A ✅ → X 预览 ✅ → 需求方真机 ✅ → C ✅ → X 收口 ✅**。

---

## 十、第 15 轮 · 日卡完整性 / 年收入 / 年度图表（2026-10-01，🟢 B/X 过闸，交 A）

> 需求方新增四项账面调整，并澄清“每轮结束维护文档”特指 X/A/B/C 的交接文档。
> 本轮任务书：`tasks/round-15-b.md` / `round-15-a.md` / `round-15-c.md`；B 已完成，A 已解锁，C 尚未解锁。

| 编号 | 定稿需求 | 分工 | 状态 |
| --- | --- | --- | --- |
| **R15-U-01** | 日卡不能被月份统计区、筛选条、FAB、底栏/安全区遮挡；接口分页也不能把同一上海自然日拆成两张半卡，月末不串月 | B 数据/结构，A 样式/真机 | 🟢 B 已实现完整日分页，真云 `pageSize=1` 回读同日 7 条；交 A 验视觉与恢复 |
| **R15-U-02** | 大号 `本月收入` 可切 `本年收入`；只切收入主数字，支出/结余/待确认/排行/日卡仍按所选月份；状态需会话恢复 | B 逻辑，A 样式/验证 | 🟢 B 已实现并有离线用例；交 A 验两态样式与往返恢复 |
| **R15-U-03** | 排行切换键左侧增加年度图表入口；独立页默认 12 月收入/支出柱状图，可切年度已确认收入按用途的圆形统计；必须有文字明细，空数据不造假 | B 接口/页面，A 样式/验证 | 🟢 B 已实现、接口已部署回读；新页 `.wxss` 按分工交 A |
| **R15-U-04** | 待确认退出改用图标库 `返回.png` 对应的现有 `CONFIG.ICON.back`；仍回已确认流水，不走页面栈返回 | B 接线，A 点击区验证 | 🟢 B 已接线并有页面用例；交 A 验透明点击区与真机语义 |
| **R15-U-05** | 每轮结束维护 X/A/B/C 四份交接；任务书仍按 A/B/C 三份；`docs/76` 继续作为仓库唯一待办 | X | ✅ 第 15 轮开工交接已同步 |

### 第 15 轮接口与素材锁定

- `ledgerList.annualOverview(year)`：返回年度收入/支出/结余、固定 12 月序列、年度收入用途汇总；
  只给 finance/admin 且启用账号，统计口径与月统计一致，上海自然年边界，不下发敏感身份。
- 主收入状态字段：`incomeScope = month | year`；图表页状态：`year`、`chartMode = bar | circle`、滚动位置；
  均按 `openid + route` 保存，不保存 loading/error/canvas 实例。
- 图表入口原件：`C:\Users\180423\Downloads\，indf\对账_面性.png` → `images/ui/ledger-chart.png`，
  3085 B，SHA256 `416C14180DB1168E9278451815607B8D0F6AE8D8DD0F1673A8325186E27E7E96`。
- 返回图标直接复用仓库 `images/ui/back.png`（图标库 `返回.png` 原件，2948 B，
  SHA256 `E1CCEC6EC939D213973753EEFE110DE9292B6036E84364128D53FC425684BE06`）。
- 串行顺序：**B → X 本地/云端闸门 → A → X preview → 需求方真机 → C → X 分诊收口**。

### B 与 X 中间闸门（2026-10-01）

- B 提交：`ad2d470`，15 文件、`+804/-17`；没有修改 `.wxss`，`git diff --check` 干净。
- X 本地复跑：两个 PowerShell 解释器均 `FAIL=0 WARN=2`，10 套件 313 个结果 `FAIL=0`；新增页缺 `.wxss`
  是 A 的现行任务，不判 B 越界或失败。
- X 只通过微信开发者工具部署 `ledgerList`；回下载 `index.js`（24739 B，
  `8135DA2DA4560DA3E5A463BD92334AF6BF05CE9D51AE2F7D384244FA85C0F47F`）与 `package.json`（189 B，
  `E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E`）均 MATCH。
- 五个敏感集合权限探针 5/5 通过；真实年度接口固定 12 月、4 个用途、字段白名单无敏感身份；真实 2026-10
  流水用 `pageSize=1` 返回同日 7 条，证明云端部署版本会补齐自然日。A 开工闸门已满足。

---

## 变更记录

- 2026-10-01（**X · 第 15 轮 B 后中间闸门**）：验收 B 提交 `ad2d470`；本地 313 项无 FAIL、范围无 `.wxss`；
  `ledgerList` 已经微信云部署并回下载 MATCH，5/5 集合权限、年度 12 月白名单和同日 7 条完整分页真实回读均通过。
  A 任务书现已解锁；B 停止，C 继续等 A/preview/真机最终收口。
- 2026-10-01（**X · 第 15 轮派活准备**）：登记日卡完整性、月/年主收入、年度柱状/圆形统计和待确认返回图标；
  新建三份任务书并同步 X/A/B/C 四份交接。当前只解锁 B，A 等 B/X 闸门，C 等最终收口。
- 2026-10-01（**X · 第 14 轮最终收口**）：C 报告 `tasks/review-r14.md`（9974 B）入库，结论
  0 必须改 / 0 建议改 / 1 存疑，代码侧可放行。X 将唯一 R14-S-01 分诊为上线后观察项，不派返工；
  第 14 轮整轮完成。设备信息与 R13-S-01 仍按证据边界保留，不因本轮完成而伪造关闭。
- 2026-10-01（**X · 第 14 轮真机验收归档**）：需求方对最终预览回复“已验收”；R14-U-07 真机未报告异常，
  与 X 多次未复现证据合并后关闭。设备三项信息未提供，明确记“未采集”。C 任务书解锁，下一步交 C 独立审查。
- 2026-10-01（**X · 第 14 轮 A 后收口**）：验收 A 提交 `9bcfe88`，改动边界正确；两个 PowerShell
  解释器均 `FAIL=0 WARN=1`、301 个结果无 FAIL。X 人眼确认切换图标无白框；独立复测 A 报的 120→4
  未复现，稳定恢复为 120/折叠，转真机观察。最终 preview 成功：225935 B，二维码
  `%TEMP%\codex-preview-r14-x.jpg`（47894 B，SHA256 `D1652FC1DC8EFD2D495236E39BB3B19097EFB76EC9A82200788C81AEB23721C1`）。
- 2026-10-01（**X · 第 14 轮 B 后中间闸门**）：验收 B 提交 `ed540f3`；两个 PowerShell 解释器
  `FAIL=0 WARN=1`、10 套件 301 个结果无 FAIL。部署 `ledgerList` 并回下载 MATCH，5/5 集合权限探针通过；
  用正式云函数生成四条 `[测试][R14排行]` 已确认收入，用途排行 4/3/2/1、门店排行 7/3，旧缺 key 手工账可读。
  需求方追加“切换键不要大白框”，已锁定为透明点击盒 + 仅绿色图标可见，下一步交 A。
- 2026-10-01（**X · 第 14 轮派活准备**）：登记五条真机反馈；真实复现第二笔手工账 `INTERNAL`，
  用现网数量与 CloudBase 唯一索引规则锁定缺字段冲突；重写 `docs/77~79` 现行交接，新增
  `tasks/round-14-a/b/c.md`，并明确 A/B/C 都是独立对话、执行顺序为 B → X → A → C。
- 2026-10-01（**X · 日期翻月自检修正**）：`W-21` 原将“本月 / 上月”夹具写死为 2026-09 / 2026-08，
  进入 10 月后稳定报 `periodPaid=0`；只把这两笔改成运行时本月 / 上月日期，未改业务口径或生产代码。
  修后 Windows PowerShell 5.1 / PowerShell 7 均 `FAIL=0 WARN=1`，10 套件 294 个结果无 FAIL。
- 2026-09-30：按需求方要求停用旧 DeepSeek 会话的跨模型禁派限制；§当前状态同步现行规则，故障与实验记录保留在 `docs/40`、`docs/90`。
- 2026-09-29 21:2x（**X**）：需求方拍板"**行 / 对**"（导航 = 10 个在用页面统一绿色条、客户端页与 `index` 不装返回；测试数据按**订单**造）→ 落地 §6.2；
  并追加 **R10-U-05**（进行中订单详情里填金额和量）→ §6.3；**第 10 轮已派活**：`tasks/round-10-b.md`（详情页接单 + 填写区 + 提速 + 全页导航）/
  `tasks/round-10-a.md`（造 6 条测试订单 + 导航样式 + 提速复核）/ `tasks/round-10-c.md`（收口后审，含补审第 9 轮 `afa5a9f`）。

- 2026-09-27 建立。需求方要求：**三条线的待办集中到一个地方**，他主要只跟 X 沟通。
- 2026-09-28 00:00（**线 A**）：独立复验集合权限（4/4 PASS）；A-4 关闭、A-6 由 3 个页面更正为 **4 个**（补 `pages/staff/record/`）；
  新增 A-10（`docs/60` 还在教人填已删除的白名单，转自 `docs/74` R-01）、A-11（`docs/45` §四 进度过期）、
  A-12（只读探针冷启动假 FAIL）。区段栏数字与 `docs/80` 对齐口径：`18 / 19 / 29 / 11 / 30 / 16`。
- 2026-09-28 00:5x（**线 B**）：回填进度 —— B-3 / B-4 / B-7（界面）/ B-8 / B-9 / B-10 **全部关闭**（提交 `9b35aee`，工作区干净）；
  A-6 由 4 个页面更正为 **6 个**（新增工作台与账面页）；新增 **A-13**（内联字号待收进 `.wxss`）、
  **B-12**（云函数岗位校验，挂起中）+ 说明财务角色当前的可见现象、**B-13**（云端 `oilRecord` 是否含 B3 版本，**未确认**）、
  **Y-8**（排班页孤页）。套件口径更新为 `18 / 19 / 35 / 11 / 30 / 16`。
- 2026-09-28（**需求方口头更正 → 线 B 记录**）：**工作人员还有一个「记录」入口**，
  原来记的"1 个（订单）"和 X 的默认方案"`待办订单` + `已完成`"**都作废**；
  B-11 的底部条按「订单 + 记录」两格设计。需求方说这条**已经跟 X 讲过，但没写进 md**——
  所以由线 B 补记在本文件，避免再丢一次。
- 2026-09-28 01:0x（**线 B**）：需求方又补了一句"**工作人员是从订单页提金额和备注；排班是之前设计，现用记录**"——
  → **Y-7 / Y-8 双双关闭**；线 B 随即落实：订单页改成**页内完成表单**（不再跳记账页）、
  `pages/staff/record/` 改成**只读台账**、排班页标废弃摘入口、工作台工作人员补上「记录」。
  新增 **B-14**（记录页的数据接口，挂起）。套件口径更新为 `18 / 19 / 36 / 11 / 30 / 16`。
- 2026-09-28 01:1x（**线 B**）：⚠️ **上面那条里"只读台账"是我理解错了**。
  需求方更正：**「记录」就是记录，是备忘录** —— 跟金额、订单、账面都无关。
  已当场改成备忘录页（输入框 + 空态 + 反馈），`docs/10` 5.3 节同步更正为「订单 / 记录 / 账面」三件事。
  **这一页前后被理解错过两次**（记账表单 → 台账），两版都写进了 `pages/staff/record/record.js` 的文件头，防止第三次。
  ⚠️ **更正（2026-09-28 01:2x 核查）**：本条原来写的「新增独立审查」**不成立** —— 当时那个文件名并不存在，
  自检第 4 项"文档引用"因此报 dangling（FAIL=1）。**现已把这处引用删掉**：
  规则很简单 —— **文件没产出，就不许写在文档里**（哪怕是写着"它不存在"也算引用，一样会把自检弄红）。
  → 独立审查改成 §三 的一条**待办**（B-15），产出之前不写文件名。
- 2026-09-28 00:39（**线 A**）：**关掉 A-10 / A-11**（两份过期文档已同步：`docs/60` 第 7 节、`docs/45` §四）；
  独立复核线 B 的采样（`FAIL=0 WARN=2`、六个套件 `18 / 19 / 35 / 11 / 30 / 16` 一致）；
  仍待办：A-5（`docs/50` 结果列，需放权）、A-6（6 个页面 `.wxss`）、A-7（真机）、A-8（管理员账号）、
  A-9（第二账号）、A-12（探针冷启动假 FAIL）、A-13（内联字号收进 `.wxss`）。
- 2026-09-28 02:0x（**线 B**）：**B-4 的欠款逻辑做完了（用保守默认值）** ——
  阈值 1000 元收在 `utils/config.js` 的 `debt.limit`；超限禁申报；管理员在用户列表上「结清」解除；
  客户主页与加油页都有红字欠款；账面页与用户列表都带上真实的欠款数字。
  **过程中抓到一个真 bug**：`oilRequest` 用了一个没定义的集合常量，导致欠款恒为 0、限制形同虚设
  （测试 `W-18` 当场抓出来）。新增 `W-17` ~ `W-22` 六条用例，记录套件 16 → **22**。
  新增 **B-17**（欠款计算现在是全表拉回 JS 求和，等换聚合查询）。
  同时 `docs/72` B9 的底部条也收口了：`WARN=2 → 1`，页面套件 36 → **43**。
- 2026-09-28 12:5x（**线 A**）：**A-5 / A-6 / A-13 三件一起收口**。
  ① A-5：`docs/50` 的结果列与 `docs/80` 对齐（30 条用例，统计表按证据强度重排）；
  ② A-6 尾巴：新建 `components/bottom-nav/bottom-nav.wxss`（只有说明，样式归 `utils/config.js`）；
  ③ A-13：页面侧内联 `style` **97 → 0**，刻度统一收进 `app.wxss` 末尾（证据 `docs/80` 第八节）。
  新增 **A-14**（补 `preview` 编译结论 —— 本轮 9420 被 A-12 的探针占着，没抢）。
  ⚠️ **A-13 必须改 `pages/*.wxml`，与 `docs/78` §2 归属表冲突** → 登记 `docs/70` **U-07**，待拍板加不加例外。
  ⚠️ 当时 `docs/80` 第八节与 X 的第七节同处一个文件，所以本轮没有单独提交它。
  **更正（13:1x）**：X 的 `0dc1b4c` 已把第七、八两节一起提交 —— 上面那句"未一起提交"**作废**。
- 2026-09-28 13:0x（**X**）：**A-12 关闭** —— 只读探针加"哨兵预热 + 调用超时 + 只对 `UNKNOWN` 重试"，
  确定结论（`Permission denied` / `ResourceNotFound` / 读到数据）**一次即定**，重试到底仍 `UNKNOWN` 照样 FAIL。
  新增两个 X 侧套件并进自检第 9 项：`tools/local-test/run-probe.js`（7 条，含"关掉重试就复现旧 bug"的有效性证明）、
  `tools/local-test/run-consistency.js`（11 条 `utils/config.js` ↔ 云函数常量契约）。
  真实云环境复跑探针 **4/4 PASS**（第三次独立复验集合权限）；真机上做了"超时压到 1ms"的负向对照。
  ⚠️ **有机的真实冷启动本轮没复现**（跑的时候环境已热）→ `docs/80` §7.4。
  **顺手抓到一处真不一致**：云函数 `oilRequest` 的 `DEBT_LIMIT` 仍是 1000，而 `utils/config.js` 已按 Y-3 定成 2500，
  且**真正生效的是云函数那份** → 登记 `docs/70` U-06；线 B 于同轮已改成 2500（工作区）。
  **另外**：`cli.bat close` 关掉项目窗口，把被 A-12 占着的**自动化端口 9420 释放**（实测端口空闲）→ A-14 现在能跑。
- 2026-09-28 13:0x（**X**）：X-4 出了一张**真机预览二维码**（`cli.bat preview` → `CLI_EXITCODE=0` / `√ preview` /
  包 101743 Byte），路径记在 §二 A-7 那一行。**预览码有时效**，需求方要扫就重跑一次命令，别存着当资产。
  同时把「当前状态」的"最新提交"对到 `218e05f`（20 个回滚点）—— 线 A 上一笔提交自己就是在这个块之后落的，
  所以块里那行当场过期，这次补上。
- 2026-09-28 13:1x（**线 A**）：**A-14 关闭** —— 借 X 释放的 9420 空档补跑 `cli.bat preview`：
  `CLI_EXITCODE=0` / `√ preview` / **101743 Byte**（`docs/80` §8）。**A-13 这条链现在齐了**：
  自检 `FAIL=0 WARN=1` + 编译通过 + 页面侧内联样式 97 → 0。
  ⚠️ 同一轮如实记了两件事：① 第一次采样时端口被 A-12 占着、没去抢；② 第二次尝试用 `cmd /c "…"` 拼引号拼坏，
  **第三次才成功 —— 不是"一次过"**。
- 2026-09-28 13:5x（**线 B**）：**B-6 / B-12 / B-13 三件收口**（提交 `fdd7c19`）。
  ① B-12：`finance` 岗位落地 —— `userList.summary` 放行财务（其余动作仍只给 admin）；
  `oilRequest` 的 list / updateStatus / updateExpectAt 放行财务（**财务看全部状态、工作人员只看待处理**）；
  `oilRecord` 放行财务代录；`shiftList` 明确不含财务。新增用例 **F-01 ~ F-05**（记录套件 22 → 27）。
  ② B-6：`shiftList` / `pages/staff/schedule` 文件头标注「排班由云开发控制台手工维护、不做页面」。
  ③ B-13：部署前下载云端旧版取证 —— `oilRecord` **4446 B、B3 字段 0 命中**；重新部署三个函数
  （`--remote-npm-install`，3/3 `success=true`）后再下载：**云端 SHA256 = 本地**（闭环）。
  ④ 顺带修 4 处过期注释（workbench 的"工作人员 1"、requests / finance / users 的 "staff/admin" 口径）。
  ⑤ **B-15 独立审查本会话又试两次，两个通道都空转**（子 agent 均回"未收到任务"）→ 按 `docs/40` §10
  停止重试，改出**自审** `tasks/line-b-self-review-b8-b11.md`（明确标注"非独立审查"）；**B-15 仍未产出**。
  ⑥ `docs/10` 契约同步：角色表加 `finance`；userList / oilRecord / oilRequest / shiftList 的岗位矩阵与出处。
  自检 `FAIL=0 WARN=1`；八个套件 `18 / 19 / 43 / 11 / 30 / 27 / 7 / 11`。
- 2026-09-28 13:2x（**X**，需求方当场提了三条）：
  ① **「别做工作台，用户第一页就是加油」** → `B-19` 关闭（X 代做，见上表）：落地页改掉、工作台标废弃、
     用例 `P-47`/`P-48` 守住；`docs/79`/`docs/10` 同步（`docs/10` 的路由表原来还写着"一律进工作台"）。
     ⚠️ 两位待确认项：财务/老板落地页、用户底部条第一格要不要换成「加油」。
  ② **"A 说 A-13 涉及它不能动的文件"** → 这是真冲突，`docs/70` **U-07 已拍板**：归属表新增唯一例外
     「**样式搬家**」（线 A 可机械改 `.wxml` 的 `style`→`class`，必须与 `.wxss` 同一次提交），
     `docs/71` §3 与 `docs/78` §2 两处措辞已对齐。**过去是规则自相矛盾，不是线 A 越界。**
  ③ **"B 的子智能体空转"** → **根因查明**（X 上网查：openai/codex `#36586` / `#37237` / `#40069` / `#37822`）：
     派发载荷走 `encrypted_content`，要由 **OpenAI 后端**解密；本会话是**非 OpenAI provider（DeepSeek）**，
     块被静默丢弃 → 子智能体只剩系统上下文，只能回"没收到任务"。**换措辞、重试都没用**；做法写进 `docs/40` §10.1/§10.2。
- 2026-09-28 14:2x（**X**，需求方要评估换到 DeepSeek Harness）：
  **DSH 已装**（官方 `@deepseek-ai/dsh@0.1.7-rc.2` 全局 npm；网页版 `dsh web` 实测 HTTP 200）
  ＋ 需求方自己装了**社区桌面版** `Deepseek Harness Desktop 0.18.0`。
  X 跑了 / 查了这些（证据在 `docs/91-dsh-quickstart.md`）：
  ① 客户端清单：官方**不发安装包**（release 无 assets、桌面 npm 包 404，源码里的 `apps/desktop` 要自己构建）；
     社区至少有 8 个桌面/GUI 客户端，星数最高的两个是 `anywhere-labs/dsh-desktop`（29k）与 `dataelement/dsh-desktop`（10k），
     需求方装的 `dsh-tauri/...`（2.7k）居中。
  ② 安全体检（**未签名**：主 exe / uninstall / `ssh2` 的 `pagent.exe` 全部 NotSigned；**无自启/计划任务/服务**；
     Defender 扫安装目录无命中；会自拉依赖、写 `.anonymous-user-id`；**默认工作区落在 OneDrive 里**；
     `.credentials.yaml` 暂无 key 但 ACL 对 `CodexSandboxUsers` 可读）＋ **本机 Defender 实时保护/行为监控是关的**（比装不装它更该管）。
  ③ 新增 `docs/91-dsh-quickstart.md`：两入口、首次两步配置、本项目四条硬规矩、安全结论、卸载清理。
  ⚠️ **本篇只做评估，没有把任何一条线搬过去**；真要试，第一件事是让它只读跑 **B-15 独立审查**。
- 2026-09-28 15:0x（**X**）：
  ① **新增 `docs/92-handover-plan.md`** —— 给接手方（DSH / 新会话）的**交接任务书**：
     目标分三级（P0 只读 B-15 审查 / P1 真机与账号类 / P2 功能后补）、每阶段一条验收线、
     可直接复制的命令、固定四行汇报格式、9 条已知坑、回滚办法，以及"需要需求方拍板"的清单。
  ② **修了自检第 4 项的假阳性**：`tasks/` 下那份 B-15 审查任务书，**文件名里带数字编号**，
     老正则把它从中间截成"两位数字 + 连字符 + 点 md"的一段假引用，整仓判 dangling（FAIL=1）。
     改法是给正则加前视边界：**只有当那两个数字前面不是字母/数字/下划线时**才算引用。
     并用**负向对照**证明它仍然抓得住真 dangling：临时塞一个指向不存在文档的引用 → 照样 FAIL，删掉 → 恢复 FAIL=0。
     （顺带一个教训：**在文档里写"某个不存在的文件名"本身就会把自检弄红** —— 这一笔当场又踩了一次。）
  ③ 记一笔：**API key 轮换完成** —— 旧 key（指纹 `763f982f…`）已在 DeepSeek 后台作废（实测 401），
     Codex 侧 `config.toml` 已换新 key（指纹 `ee1d9ec3…`、余额 52.72 元）；**DSH 侧当时还拿着旧 key，待需求方在设置页换新**。
     教训：X 那条排查命令把函数名写成 `H`（撞了 `Get-History` 别名），**把 key 明文打进了对话** —— 以后比对密钥一律只算指纹、不落明文。
- 2026-09-28 15:1x（**X**，需求方定结构）：**DSH 不做主体，只当 C（外部独立审查）**；**需求方只跟 X 派活**。
  ① `docs/40` 新增 **§12「四线结构与轮次协议」**：X（主控/验证/git/分诊）/ A（验证收口）/ B（开发）/ C（外部审查），
     六步轮次协议（派活 → 执行 → X 验证 → 收口提交 → 叫 C 审 → X 分诊），并写明"A/B/C 不许互相派活、文件即接口"。
  ② 新增 **`docs/93-handover-c.md`**：C 的自包含交接档案（开场提示词 / 七条铁律 / 报告格式 / 五层+本项目十条审查清单 /
     环境与命令 / **"别报"清单** / 交给谁）。
  ③ `docs/76`：B-15 **移交给 C**；新增 **A-15**（复核 C 的结论：逐条"复现/不复现+命令"）、
     **B-20**（撤工作台后两处待拍板口径）、**B-21**（按 X 分诊修 C 报的真问题）；「当前状态·谁在跑」改成四线结构；
     「下一步」写成下一轮的三份活（C 首审 / A 复核+真机+账号 / B 先做 B-17）。
- 2026-09-28 17:0x（**X**，C 第 1 轮已交）：C 产出 **`tasks/review-r1.md`**（23079 字节，8 条结论 + 3 条存疑 + 1 节"没能验证"），
  X 已分诊（明细 `docs/70` §3.2.1）：
  ① **B 的活（B-21）**：U-08/U-09（两条【必须改】的字号）、U-10（逐页偏低）、U-12（底部条不高亮）、U-13（`bottom-nav` 未知 key 无兜底）——
     全部"只加类名/兜底、不动 `.wxss`"；
  ② **A 的活（A-15）**：复核 C-01~C-06 的证据（逐条"复现/不复现 + 命令"），
     ⚠️ 特别提醒：X 已复核过 **C-06 不是现症**（当前 `NAV.byRole` 没有悬空 key），是**守卫缺失**——复核时把这两件事分开写；
  ③ **X 当场修掉 U-14（C-07）**：自检第 6 项原来只走 `rg`，没 `rg` 就只打 WARN 跳过 —— 扫描没跑而汇总仍说"通过"。
     现加 `Select-String` 兜底，并用**正负双向对照**证明：有 rg 抓到探针 / 无 rg（PATH 缩到只剩 Windows 目录）兜底照样抓到 / 删掉探针恢复 PASS；
  ④ **X 修掉 U-15（C-08）** 的三处旧口径：`docs/72` 的"工作人员 1 格"与"`待办订单`+`已完成`"、`docs/72` 的"新增一个工作台页"、
     `docs/10` 的"入口（工作台上的大按钮）" —— 全部加上作废标记或改写。
  ⑤ 新增两条**待需求方拍板**：C-04 的**对比度**（未选中 1.59:1 / 选中 1.71:1，是否允许把 `#CDCDCD` 调深）、
     C 的 **S-03**（底部条切格用 `redirectTo`，会丢订单页筛选与滚动位置，接受吗）。
- 2026-09-28 17:3x（**X**，需求方第 2 轮拍板 + 派活）：
  ① **拍板结果**：**财务能操作订单** ✅ / **财务·老板落地页 = 账面页** ✅ / **用户底部条第一格 = 加油** ✅；
     C 的对比度（C-04）"**之后再说**"、底部条切格丢筛选（S-03）"**先不管**" —— ④⑤ **挂起、不派活**。
  ② 两份任务书落文件（整份贴进对应会话即可开工）：
     `tasks/round-2-a.md`（A：先复核 C-01~C-06，再真机 A-7，再 A-8/A-9）、
     `tasks/round-2-b.md`（B：**先做 B-20 两条口径**，再修 C-01/02/03/05/06，有余力做 B-17）。
  ③ `docs/76`：「需要你」与「下一步」两行改写；**B-20 从"待定"转为"已派活"**。
- 2026-09-28 21:3x（**X**，第 2 轮收口）：A/B 的产出我核过并提交了 —— 提交 `b2e64f6`，**32 个回滚点**，工作区干净。
  **14 个文件、+517 / -75**：两条拍板口径落地（`NAV.byRole` 与 `index.js` 落地页）、C-01/02/03/05/06 五条修复、
  A 的独立复核（`docs/80` §十，207 行）、**页面套件 45 → 51**（新增 `P-49`~`P-54`）。
  归属检查：**本轮没有任何 `.wxss` 被改**（`.wxss` 归线 A，本轮 A 只写 `docs/80`），越界 = 0。
  ⚠️ 需求方当时的印象是"BA 停了、没写多少" —— **与实际不符**：这轮是 A/B 迄今交付最整齐的一轮之一（记录在此，免得下次误判）。
  X 已按承诺**重出预览二维码**（旧码作废）：`...\x-preview-r2.jpg`，`CLI_EXITCODE=0` / 包 **102316 Byte**。
- 2026-09-28 22:4x（**X**，需求方第 4 轮拍板 + 上网学习）：
  ① **Y-3 的两个口径定了**：**Q-2 就按最保守那条**（超限＝禁止提交新申报，不影响看历史）；
     **Q-3 两种解除** —— 欠款归零（结清）**或** 管理员给一个"**暂时解开一个月**"的**临时解锁**（到期自动恢复限制）。
     → 临时解锁**本期要落地**（字段 + 判定 + 管理端动作 + 按钮 + 四条用例），已派 B（`tasks/round-4-b.md` §二）；
     `docs/05` 的 Q-2/Q-3 两行同步改成"已确认"。
  ② **新 UI 需求（需求方原话）**："**我希望主页在最右边且有滑动切换**"：
     用户底部条顺序改成 `加油 / 了解我们 / 主页`；客户端三格**支持左右滑动切换**。
  ③ **上网学的结论**（官方文档实测可达；Bing 的中文检索这条路没用，直接查了 `developers.weixin.qq.com`）：
     - 官方 **`swiper` 组件**支持 `current` / `duration` / `easing-function` / `circular` → **真滑动可行**，
       但要把客户端三个页签**改成三个组件塞进一个容器页**（架构改动 + 会碰 `.wxss`）；
     - **Skyline 的手势系统**（`horizontal-drag-gesture-handler`）需要 Skyline 渲染器，本项目是 webview + glass-easel → **用不了**；
     - **官方 tabBar 不支持滑动切换**，且我们早已弃用自制底部条。
     → 本轮采用**手势切页方案**（在页面最外层监听 `bindtouchstart/bindtouchend`，算横向位移判方向）：
       改动小、当轮可交付；**代价：切页仍是整页重载、无动画、可能白闪** —— 已写进任务书让 B 如实汇报，
       并在「需要你」里给需求方留了"要不要走 `swiper` 重构换真动画"的选项。
  ④ **A-9 解锁**：第二个微信号**已注册进入** → 派 A（`tasks/round-4-a.md` §一），并要求"用完把账号状态恢复原状"。
- 2026-09-28 22:5x（**X**，云上收口 + 两条需求方口头处置）：
  ① **云函数重新部署（需求方："部署吧"）**：部署前先按 B-13 的老办法**下载云端比对**，
     证实云端仍是旧版（`E73324C4` / `0D8012B0` / `706AE31B`）；
     随后 `cli.bat cloud functions deploy --names oilRequest userList oilRecord --remote-npm-install` **一次成功**；
     部署后**回下载再比对：三个函数与本地逐字节一致**（`2D5E8BB1` / `7D8F4D85` / `97FD4B7A`）
     → **"临时解锁一个月"与"数据库侧聚合"这才真正生效**（此前真机上看到的都是旧逻辑）。
  ② **需求方："已上传"**（体验版）→ **A-10 的身份侧解封**：把第二个号 `001` 加成体验成员后，
     就能用第二个号实测"停用用户不得读写"；在那之前仍写"未验证"。
  ③ **需求方："现暂留"**（针对滑动比例收紧 1.5 → ≈1.8）→ **挂起、不派活**；
     记在这里：社区惯例约 29°（我们当前 1.5 ≈ 33.7°），等哪天手感被投诉再改一个常量即可。
  ④ **需求方："B 完工了"** → B 第 4 轮的产出**已在 `9357193` 收口**（工作区当时已干净），无需再提交。
- 2026-09-28 23:3x（**X**）：① **滑动修复通过**（需求方原话"**可以了**"）—— 死区修复（`.page--swipe`）+ 用例 `P-62` 已在 `cbee226` 收口；
  ② 第 5 轮派活：**A** → `tasks/round-5-a.md`（云端聚合对账 / 临时解锁四路径 / A-10 身份侧 / **管理端界面真机** / 复核死区）；
  **C** → `tasks/round-4-c.md`（补审第 4 轮：临时解锁、聚合等价性、手势与死区、新口径落地，并核 X 的两句声明）；
  **B 本轮待命**（无新活：滑动比例"暂留"、B-14 待拍板、B-5 挂起）。
- 2026-09-29 00:0x（**X**，C 第 4 轮 + A 第 5 轮一起收口）：
  ① **C 第 4 轮**：带条件放行（1 必须改 / 3 建议改 / 1 存疑），报告入 `docs/70` §3.2.4；
     **`R4-C-01` 是真问题**（真云聚合默认只回 20 组 → 客户 >20 时账面漏算、结清额丢失），
     **X 当场修掉**：`mock-cloud.js` 先补上"默认 20 组"这个真云行为（让本地也能红）→ 新增用例 `W-28`（25 客户）
     **修前 FAIL（`totalDebt=2000`）→ 修后 PASS（2250）** → 生产两条管道加 `.limit(1000)` →
     **`userList` 重部署 + 回下载哈希闭环（`707511B9`）**；`R4-C-02`（刘海机型安全区死区）、
     `R4-C-03`（两处注释 + 一段过期 Q-2/Q-3 说明）也一并修掉；
     `R4-S-01`（"结清过又新欠"时解锁窗口是否作废）**挂起等你一句话**。
  ② **A 第 5 轮**：真机已通过（需求方 2026-09-29"真机已通过"）；云端对账与解锁路径 1/2 已实测，
     3/4 未验；**云上留了测试数据要清**（`docs/80` §16.3 有 id）。
  ③ 套件口径：用户页 **59**、记录 **33**（新增 `W-28`）、契约 **12** → 共 **189** 例全绿。
- 2026-09-28 21:4x（**X**，真机首轮反馈 + 上报材料）：
  ① 需求方扫码结果：**主账号可用**（原话"大号可以了还行"）；**小号提示"无权限"** ——
     这是**预览码的正常权限范围**（只认开发者本人 / 项目成员 / 体验成员），**不是缺陷**；
     要让别人看，就在公众平台把对方加成**体验成员**，或发一个**体验版**。
  ② `docs/80` 新增 **§十一**：A-7 记为 **🟡 部分完成**（"能打开"已验、"好不好用"未验），
     四项验收点（第一屏 / 5 秒找到 / 字号 / 键盘遮挡）**仍开口**，并写明**不许升级成"真机验收通过"**。
  ③ 新增 **`docs/94-boss-report.md`** —— 一页纸**上报材料**（已完成 / 质量证据 / 真机如实 / 缺口 / 要你三件），
     口径与 `docs/76` 同步，可直接给老板看。
- 2026-09-29 18:5x（**X**）：**需求方真机反馈三条**（第 7 轮订单页）→ 登记为 **§五「第 8 轮 · 订单页第二轮改版」**
  （R8-U-01 圆排"一排 + 筛选钮" / R8-U-02 顶部长条不对称 / R8-U-03 空列表看不了查询）；
  **细节待截图确认**（Y-9），确认后写第 8 轮任务书派 B/A。同日第 7 轮收口与 C 报告分诊见 `docs/80` §十九、
  §19.7 与「当前状态」块（C 报告 `tasks/review-r7.md`，13140 B，已入库 `334a54e`）。
- 2026-09-29 20:0x（**X**）：需求方回**截图**（**iQOO Neo9**，2026-09-29 20:02；"数据之前清过" → 空列表是**预期态**、不是缺陷），
  并确认 **"顶部长条" = 绿色导航条** → §五 三条诊断全部落定，新增 **§5.1 改法**
  （导航：标题左对齐 + 右侧只留「刷新」；第二排：5 个圆含「筛选」、不横滑；筛选弹层收 时间 / 排序 / 搜索 / 其余状态 / 欠款·未完成 / 手动记一笔；空态补引导）——
  **等需求方一句"照这个派"** 后写第 8 轮任务书（B 结构 / A 样式）。
- 2026-09-29 20:1x（**X**）：需求方补了**导航图标** —— `C:\Users\180423\Downloads\，indf\` 里的
  `返回.png` / `刷新.png`（深色）+ 两个 `(1)` 灰色副本；X 已核：**200×200、透明底**，与已入库的 `filter/tool/edit-type` 同规格。
  → 新增 **§5.2**：入库 `images/ui/back.png` / `refresh.png`（B 拷文件 + `utils/config.js` 的 `ICON` 登记 + wxml 换 `<image>`；A 定尺寸 / 点按区），**默认用深色版**。
- 2026-09-29 20:3x（**X**）：需求方拍板"**开始吧**"（标题保持**居中** = 真居中；新图标**深色版**）→ **第 8 轮已派活**：
  `tasks/round-8-b.md`（三条 UI 改造 + `R7-C-01` / `R7-C-02` 修复 + 用例）/ `tasks/round-8-a.md`（`.wxss` + 云端回下载复验 + 真机结论归档）/
  `tasks/round-8-c.md`（第 8 轮收口后审查），见 **§5.3**。等需求方把两份任务书贴给 B / A。
- 2026-09-29 20:4x（**X**）：**第 8 轮收口**（§5.4）：提交 `7d04bee`；八套件 236 → **239**；部署 `oilRequest` + 回下载 **MATCH×4**
  （当前云端 `369001A1EE7A`）；**X 独立复现 `Q-52` 负向对照**（旧版命中 0 → FAIL / 新版命中 `old-alert` → PASS）；
  新预览码 `%TEMP%\codex-preview-r8.jpg`（159083 B）已出，等需求方真机验收 + C 审查（`tasks/round-8-c.md` §五 已填收口信息）。
  同时：`R7-C-01` / `R7-C-02` 已随本轮修掉并部署；`001.is_active` 已恢复；`docs/70` U-16（download 先建目录）转 **A-16**（下轮随 A 的活补进 `docs/60`）。
- 2026-09-29 20:5x（**X**）：**C 第 8 轮报告入库并分诊** —— `tasks/review-r8.md`（**10486 B**）：
  **0 必须改 / 1 建议改 / 0 存疑 → 可放行**。唯一一条 **R8-C-01**（第 7 轮口径的注释没跟着改：`requests.js:9-10` / `requests.wxml:6`）
  → 登记 **B-22**（低，**只改注释、不改行为**）；另据 C 的建议新增 **A-17**（由 A 独立复验第 8 轮云端哈希 —— X 是部署者）。
  ⚠️ C 报告里"R7-C-03 已修（14→19 张）"一句请**按勘误读**：该检查本来就递归扫 `images/`（`docs/80` §19.7），
  14 → 17 → 19 是图片数量在涨，**没有"修"这回事**。第 9 轮三件小活（`B-22` / `A-16` / `A-17`）等需求方一句话。
- 2026-09-29 21:0x（**X**）：需求方"**派第 9 轮**" → 三份任务书落文件：
  `tasks/round-9-b.md`（**B-22**：只改 `requests.js` / `requests.wxml` 的过期注释；判据 = `git diff` 只有注释行、零行为改动）、
  `tasks/round-9-a.md`（**A-16**：`docs/60` 补"download 前先建目录"；**A-17**：用自己的临时目录**独立复验**第 8 轮云端哈希）、
  `tasks/round-9-c.md`（小轮审查）。第 8 轮真机验收仍待需求方（预览码 `%TEMP%\codex-preview-r8.jpg`）。
- 2026-09-29 21:1x（**X**）：**第 9 轮收口**（提交 `afa5a9f`：B-22 纯注释 / A-16 `docs/60` / A-17 换线复验 **MATCH×4**，证据 `docs/80` §二十二；
  本轮无行为变更，**不单独叫 C**，并入第 10 轮 C 的审查范围）。需求方随后提**四条新需求**（= 第 10 轮）→ 登记 **§六 R10-U-01~04**：
  全页顶部导航 / 造 6 条测试订单 / 详情页「接单」/ 进页面慢。其中 **R10-U-04 已联网查证**（微信官方三篇：首屏渲染优化、
  页面配置 `initialRenderingCache`、页面切换优化；结论 + X 方案见 **§6.1**）→ **等 §6.2 两条拍板**后写第 10 轮任务书。
- 2026-09-30（**X · 第 13 轮本地收口**）：B 长时间停滞后由 X 接管；A 完成样式与独立验证。代码候选提交
  `59e1858`（42 文件，`+3957/-473`）；两个 PowerShell 解释器均 `FAIL=0 WARN=1`，10 套件 292 个结果
  `FAIL=0`（旧有 `DEFECT=2`），DevTools 最终预览 `√ preview / 215833 B`。C 为外部独立模型，Markdown 任务书
  已补成 `tasks/round-13-c.md`，待微信云开发闭环后交付。X 一度误开腾讯云网页登录，现已关闭并纠正；本项目只走
  微信开发者工具内置云开发环境与 CLI。
- [ ] **A06 复验进行中 · 定向退修 A06-R1 已出（2026-10-11）**：A06／B05-R1 交回件 **7/7 MATCH**、X 独立复跑与作者数字逐条一致（statistics-pages 14/14、export 8/8、cases 40/0、identity 9/0/0 等）。§3① 的 11 条旧断言迁移：**run-pages 188/11 → 198/1**（夹具全换 V2＋10 条转绿）；**剩 1 条是产品缺陷**——`ledger-stats.js:762` 在 `onPullDownRefresh` 调 `guardAdmin()`，而 V2 只定义 `guardManager()`（:266）→ 下拉必抛、`stopPullDownRefresh` 永不执行 → 出 **[A06-R1 定向退修](../tasks/jade-v2/A06-R1.md)**（A 只改这一处，不许动测试）。§3② `run-jade-stats`：已从"JS-05 中断"迁到**可跑完 40 PASS/8 FAIL（48）**（夹具换 V2＋JS-01/05/06/07/13 已迁；另加「单例抛错不打断整套」的工具改进）；剩 8 条逐条诊断见 migration-A06-runpages.md（本地未公开证据：`output/jade-v2-delivery/X00/migration-A06-runpages.md`）。**未提交**（迁移中）。
- [x] **A06（含 A06-R1）与 B05-R1 通过（代码/离线层，2026-10-11）**：交回件 **7/7 MATCH**；A06-R1 受修 `ledger-stats.js` **46057/`5b7f0bc4…`**（仅 1 行 `guardAdmin`→`guardManager`，缺陷闭合）。X 迁移收口：`run-pages` 11 条 V1 断言迁 V2＋`run-jade-stats` 夹具/用例迁 V2＋`mock-wx.js` 定时器自动排空；**根因＝旧 JS-12 的 `callFunction` 桩抛错不恢复，导致后续整套云调用进无人排空队列而挂起**。终值：**run-pages 199/0、run-jade-stats 49/0**（迁移前 188/11、JS-05 中断）＋其余套件全绿、双解释器 selfcheck **EXIT=0/FAIL=0/WARN=1**（日志同字节）、`git diff --check`=0。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A06-B05-R1.md`）。仍未采集：部署/真云、微信预览、真机、C01-R2。
- [x] **X 任务书措辞勘误（记 X 账，2026-10-11）**：A06-R1 任务书括注"`stopPullDownRefresh` 永不执行→转圈不停"按 JS 语义不成立（`finally` 恒执行）——缺陷本体成立且已修，措辞责任记 X。
- [x] **A07 已签发（2026-10-11）**：[A07 §11 放行](../tasks/jade-v2/A07.md)＋回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A07-start.md`）＋baseline-A07.json（本地未公开证据：`output/jade-v2-delivery/X00/baseline-A07.json`） **4430/`883a48b8…`**（既有 6＋拟新增 25＋上游 4）。基线 **`7751bd8`**；依赖 A06（含 R1）✓＋B02✓。**X 白名单增补 +1：`utils/config.js`**（两表 35→41 只许追加）；上游钉 `authAccount` 40202/`9ac3be50…`、`lib/session.js` 3528/`bed7c451…`、`tenantSettings` 7767/`4cfbb28c…`；契约＝API-08 原文（仅 manager 改默认单位＋version CAS、theme 存 accounts.preferences 不串账号/租户、联系未配返回 null、yuan/litre 二选一同传 INVALID_PARAM）。**9 caseId＝C01 的 A07 NOT_DELIVERED 组**；app.json 35→41 的 **amendment-05 由 X 出**（A 不改修正案链，交回前 SEC-03f 红属预期）；dead-feature WARN 应 15→12（接线自证）。**本包要求先复述后开工**（A06/A06-R1 已两次记偏差）。A 先复述、X 核对后开工。
- [x] **A07 复述核对通过＋三点裁定（2026-10-11）**：放行件 3/3、既有 6/6、上游 4/4、拟新增 25/25 不存在、**零在途**（§11 硬流程首次被遵守）。裁定：①WARN 计数以 **14→11** 为准（§11 的"15→12"是 X 瞬时态错数，记 X）；②**入口＝白名单漏项**——page-catalog`:114/:189` 规定 manager-mine 从 `pages/user/home/home`（设置）与 `pages/admin/users/users`（工具区）进入，故 **X 追加白名单 +4 件**（只加入口、样式复用既有类、`run-pages` 须仍 199/0；`NAV.items/byRole` 一律不动，manager-mine 不是导航键）；③register 复用只做页面级复用/跳转，**不改注册契约与注册后流转**。回执（本地未公开证据：`output/jade-v2-delivery/X00/receipt-A07-start-addendum.md`）
- [x] **A07 通过（代码/离线层，2026-10-11）**：交回件 **4/4 MATCH**（report 10265/`8afcf7a7…`、changed 15222/`0396953f…`、results 12694/`6e50c993…`、runner 39006/`51588d49…`）、logs 20 条；工作区 **6 改＋24 新页＋1 runner**、cloudfunctions 零改动；两表 **41 同序**。X 独立复跑：settings-pages **12/12**、pages **199/0**、jade-stats **49/0**、双 selfcheck **EXIT=0/FAIL=0/WARN=1**（日志同字节）、**dead 14→11 实证**（三条接线信号消失）。**X 出 amendment-05**（1631/`c0601a29…`→1859/`f5138401…`，41 路由）→ identity **9/0/0**（SEC-03f 修正案=5 链/new/routes 全 true）。入口两处按 page-catalog 落位，`NAV.items/byRole` 未动。复验（本地未公开证据：`output/jade-v2-delivery/X00/review-A07.md`）
- [ ] **观察项（不阻断，交 C01-R2／B 线）**：① `tenantSettings.get` 未下发 `contactPhone`（contact 页按契约显示未配置、零虚构）；② 无 theme 读接口（夜间偏好走会话本地续链＋跨设备冲突显式提示）。两条均为 A07 报告 §7 交底，B 补齐后自动生效。
- [x] **X01 已签发并首跑（2026-10-11）**：[X01 §11 放行](../tasks/jade-v2/X01.md)＋新增聚合器 **`tools/local-test/jade-v2/run-all.js`**（6515/`27cf24d9…`）。首跑：**25/25 套件 EXIT=0、737 PASS／0 FAIL**（17 V2 runner＋8 旧套件），机器生成 `output/jade-v2-delivery/X01/test-results.json`（74930/`3b0223ce…`，含 90 条 caseId 逐条来源与结果）。**目标 caseId 覆盖 89/90**；**唯一缺口＝VIS-11**（图标与真实码，全部离线套件无同名断言，实义散落于 JU-48/JU-51 等旧 ID）→ 登记交 **C01-R2 按 NUM 原文逐子项判定**。报告（本地未公开证据：`output/jade-v2-delivery/X01/report.md`）
- [ ] **X01 未完成的层（照挂）**：CLOUD（部署/真云/回读 MATCH/索引，需逐项授权；部署前置五项未动）、D（真机/四宽/大字/读屏/键盘/微信预览，归 X02）、R（C01-R2）。`run-all.js` 有未覆盖 caseId 时**主动 EXIT=1**（未覆盖＝未绿），本轮因 VIS-11。
- [x] **C01-R2 候选已冻结＋任务书已出（2026-10-11，待需求方转交 C）**：受审候选＝**`b6f342d`**（全线：A01–A07＋B01–B08＋B05-R1＋X 迁移件；`app.json` 41 路由／amendment-01…05）；[候选清单](../tasks/jade-v2-candidate-r2.json) **94626/`7be13ada…`**（302 路径＝239 源码/工具＋63 docs/tasks；27 项静态输入）＋[C01-R2 任务书](../tasks/jade-v2/C01-R2.md)。要点：**测试器具本身在受审集内**（X 改过的四个 runner/mock），C01 的 0 阻断不自动继承；21 条 NOT_DELIVERED 改按**已交付**复审；**VIS-11** 请按 NUM 逐子项判定是否缺证（判缺证由 X 出 A/B 小包，C 不自行补测）。生成器口径已更新（`frozenCommit=head`）。
- [x] **C01-R2 交回 · X 复验通过并分诊（2026-10-11）**：C 四件 **4/4 MATCH**（report 10205/`de75c892…`、changed 2755/`9b73cb28…`、results 41492/`e7bcc208…`、verify-suites.log 4017/`52ba1074…`）；X 独立复跑聚合 **25/25 套件／737 PASS／0 FAIL／89-90 覆盖**（与 C 自跑、与 X01 三方一致）；**候选完好性**：重跑生成器除 C 点名的 4 处易变/换行漂移外零漂移（source/tools 239/239 稳）。裁定：**C01-R2 完成——离线/静态/清单层通过、实现侧 0 阻断**。①接受分层裁决（离线通过＋VIS-11 缺证＋云/真机留 X02）；②**VIS-11 并入 X02**（离线可证部分＝素材ID清单审计＋「示意码不得标可扫」标注负例；真机扫码归 X02），由 X 在 X02 任务书中单列清单，不另开 A 包；③**C01R2-F1 已采纳并修复**——生成器改为「易变文档（76/77/80）不钉哈希＋tracked 文件从 HEAD 取内容」，两次重生成 **drift=0**，正式清单重出 **94599/`bc4553bc…`**；④**F3（`mock-wx.js` 的 `clearTimeout` 空实现）接受为低危工具待办**（下一轮补取消语义或负例，当前无用例依赖、无已知反例）；⑤C 侧 selfcheck 沙箱 ACL 记为环境项不阻断（X 已修 `-ErrorAction SilentlyContinue` 并双解释器 FAIL=0/WARN=1）。**测试器具未被改弱**经 C 独立核验：`run-jade-stats` check 集 49→49、`run-pages` 199→199，看门狗不掩盖失败，`run-all` 任一未覆盖即 EXIT=1。照挂：部署/真云/索引、微信预览、真机/四宽/大字/读屏/键盘（归 X02）。
- [x] **CLOUD 第 1 批 A1 完成（2026-10-11，需求方授权）**：**7 个新函数全部部署＋回读逐字节 MATCH**（activationService 4/4、authAccount 6/6、coupon 5/5、ledgerBook 3/3、ledgerExport 5/5、staffNote 4/4、tenantSettings 3/3；共 30 文件，MISMATCH=0/MISSING=0）。过程留档：首轮判 FAIL 的两处**工具层**原因——①新建函数在 `Creating` 态上传被拒（需等后重试）②X 的判据把表格分隔符写成 ASCII 竖线、实际是 `│`（责任记 X）。**未做**：真云只读 smoke、B（15 集合）、C（索引）、A2（既有函数）／A3（只读比对）。[记录](80-verification.md)
- [x] **CLOUD 1A 三层闭合（2026-10-11）**：**部署 ✓＋回读逐字节 MATCH 7/7（30 文件）✓＋调用级在世 7/7 ✓**。通道修复＝`cli.bat --port 38664 auto …` **附着同一 IDE 实例**（此前直接 `auto` 与 ws 端点错配→automator 不回话；研究结论与现场一致）；顺带用项目自带探针复核 `users/shifts/oil_records/requests/ledger_entries` **全部"存在＋权限最严"**（-502003）。smoke 判据＝结构化 V2 信封＋各自 requestId 前缀。**未采集**：带合法 contextToken 的正例（需真实登录态，归 X02/后续）；B（15 集合）、C（索引）、A2/A3 未开始。[记录](80-verification.md)
- [x] **CLOUD 1B＝14/15（2026-10-11，含勘误）**：**14 个 V2 集合存在且权限最严**（只读探针＋**同批哨兵对照**）；**`account_credentials` 不存在**——需求方在控制台看列表时指出，X 复核确认，**此前"15/15"结论作废并勘误**（教训：判存在必须同批带哨兵，孤立一次 `-502003` 不足定案）。**待补建** `account_credentials`（建后 X 复验）；建集合/设权限只能由需求方在控制台做（`cli cloud` 无数据库命令／客户端 SDK 无 `createCollection`／权限档位仅控制台）。**未做**：C 收口（4 条待改＋3 条待补，见 80 索引节）、A2、A3、合法 token 正例（归 X02）。[记录](80-verification.md)
- [x] **CLOUD 1B 闭合＝16/16（2026-10-11）**：`account_credentials` 补建后复验通过（带哨兵对照：哨兵 MISSING、它 OK），**16 个 V2 集合全部"存在＋权限最严"**。可继续：①给 `account_credentials` 加 `accountId` **唯一**索引（趁空）；②索引侧 4 条删旧建新＋2 条补（清单见 80）→ 之后 C 关；未做 A2/A3、合法 token 正例（归 X02）。
- [x] **CLOUD 1C 索引收口（2026-10-11，需求方报告）**：X 修正版字段名**已逐条对码核对**（`occurred_at`／无 `creator`／`tenantId+bookId+aggregationVersion`／`tenantId+customerId+aggregationVersion`）；需求方在控制台完成 1 新增唯一＋4 删旧建新＋2 补建。**X 无机器复验路径**（客户端不能枚举索引）→ 记为"需求方报告已建"，**不写成 X 已验证**；后验点＝X02 真云查询顺带验索引生效。**至此 CLOUD 第 1 批（A1 函数／B 集合／C 索引）全部收口**；未做：A2（既有 7 函数部署）、A3（只读比对）、合法 token 正例（归 X02）。[记录](80-verification.md)
- [x] **CLOUD 1A3 完成（2026-10-11）**：`serviceList`／`shiftList`／`tenantMigrate` 云端 vs 本地**逐字节 2/2 全 MATCH**（各 2 文件）→ **无需部署，A3 关闭**。工具坑记档：`--path` 用两级不存在父目录会**静默失败**，改一级路径即过。**CLOUD 剩余＝A2**（既有 7 函数部署＋回读 MATCH）。
- [x] **CLOUD 1A2 完成（2026-10-11）＝CLOUD 层五块全部收口**：既有 7 函数**逐个部署＋逐个回读，28 文件全 MATCH**（login/agentCode/ledgerList/oilRequest 各 3/3、oilRecord 4/4、statistics 5/5、userList 7/7）；`userList` 带 `--remote-npm-install` 装 `pinyin-pro` 成功。坑记档：`agentCode` 批跑连败 3 次、**单跑即过**（瞬时态）→ 后续保持"一个一个来"。**未采集**：真云正例（合法 token）、微信预览与真机、索引生效后验——全部归 **X02**。
- [x] **X02 已签发（2026-10-11）**：实际基线＝`b67d951`（CLOUD 层五块收口后）；前置 A07✓／B08✓／C01✓／C01-R2✓（0 阻断）已满足。[X02 §11 清单](../tasks/jade-v2/X02.md)：①真云正例（合法 contextToken 读动作＋`listMine` happy-path）②索引生效后验（X00-F4 口径）③微信编译/预览（COORD-07 只出二维码）④真机矩阵（四宽/大字/读屏/键盘/图表拖动）⑤VIS-11 子清单（素材ID审计＋示意码标注负例＋真机扫码）⑥发布准备核对；白名单追加 `tasks/jade-v2/X02.md`＋`docs/90`。**未开工、未部署、未发布**；真机/预览/真云测试待逐项授权。
**2026-11-08 企业主体新 AppID 迁移数据已导入，等待账号映射。** 当前代码已迁入 `miniprogram-9`，分支 `codex/migration-appid-20261108`；目标 AppID `wx18411c8100c8cf95`、环境 `cloud1-d0g54l5o1508c879f`。官方预览编译成功，包体1,200,006B；16个正式函数和`migrationAdmin`均Active，17/17回下载源文件MATCH；31集合全部`ADMINONLY`，31/31客户端直连拒绝。旧环境导出107行，其中57个`v21test`测试夹具已排除，50行正式业务数据导入并逐集合计数一致；4个真实旧用户保留3个旧OpenID。历史`request_id`存在重复，唯一索引已改为非唯一稀疏索引。一次性导出/导入/清理入口均已禁用，临时令牌已删除。当前仍需首任老板注册激活、真实旧客户逐个映射、内容级核账、旧环境最终停写与设备验收。[迁移记录](99-migration-20261108.md)
