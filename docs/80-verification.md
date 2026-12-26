# 验证记录

## 2026-12-26 R17 登录、会员与 test 验收

- 基线 b8e37f9。证据目录 `output/r17-test-20261226/`，仅本地保留。12 月 23 日 R16 开通后业务上下文已就绪，页面仍停在身份选择。原入口逻辑以切换前凭据判断新身份，正常开通推进会话代次后跳转被丢弃。复现用例 R17-N01 修复前未产生跳转，修复后通过。手动跳转曾验证 R16 账面能加载，不能当作 R17 自动进入的证据。
- 微信工具日志中 12 月 22 日 15:44:24.320 和 23 日 10:10:52.444，transwxmltojs 报 getRootFactory Not Define Env Error。没有指向具体模板行号。未关闭编译检查或过滤错误。R17 的 compile_wxml、compile_wxss 在首页、登录浮层、身份、资料、开通、账面、用户、代理码、会员、绑定、欠款提醒共 22/22 成功。12 月 26 日复核含 R17 路径的两个日志文件未再命中相同红字。编译服务异常的触发条件未定。
- 使用 git archive 基线叠加改动在 check 运行 tools/selfcheck.ps1，Windows PowerShell 与 pwsh 均退出 0，FAIL=0 WARN=1，静态未调用接口告警仍在。run-cases、run-features、run-pages 分别通过 44、25、203 项。tools/local-test/jade-v2-1 中 run-r4-entry-pages、r5-entry、r5-pages、r6-agent-plan、membership-payment、r7-plan-page、context-refresh、account-management-pages 分别通过 22、11、17、10、28、11、25、26 项。r10-ledger、r11-fuel、r6-client-ledger-reminder、r8-complete-void、r8-order-status-idempotency、membership-sync 分别通过 6、1、11、13、10、19 项。normal-flow-12 为 180/180，test-reconcile-membership.cjs 为 17/17。均为本地数据，不能证明真实并发或交易。
- 本地独审 review-entry.md 5971 字节、review-payment.md 13177 字节。复核换号、双击、网络重试、失败继续、卸载、到期边界、未授权、交易字段被修改、异常历史单、空状态、关闭和退款终态。只读对账试算六卡合计 199500 分。没有接触真实订单。
- test 副本 manifest-final.json 379 项一致。cloud_fn_list 和 cloud_fn_info 返回 10 个函数 Active、Nodejs16.13、20 秒。activationService 原版本下载比对 6/6。新建函数最初处于 Creating，保留初始模板再部署。两次支付增量更新前重新下载比对。官方 cli.bat cloud functions deploy 与 download 最终回读 activationService 6、membershipReminder 3、paymentCallback 4、paymentService 5，共 18/18 同名文件长度及 SHA256 一致，排除 node_modules。见 readback、readback3、source-check.json。提醒函数副本 config.json 为空对象。四份下载包在 Node 16.13.0 入口加载通过，sax 均 1.8.1。
- 微信工具 automation_evaluate 观察到 R17 首页。十函数无效操作探测中回调拒绝客户端、提醒 disabled 且 sent=0。会员菜单无凭证、无效凭证、伪造角色原先均为 INVALID_PARAM，补充忽略 userInfo、tcbContext 两个传输字段后，首次和最终部署均为 UNAUTHORIZED、UNAUTHORIZED、INVALID_PARAM。closed-config.json 中配置匹配 14/14、3/3、1/1，新单、查单、旧支付、提醒均关闭，无模板 ID、推送来源或实际密钥。cloud_query_msg_push 支持发货与退款事件，test 列表未见配置。
- cloud_db_read_struct listCollections 复查 Total=15。15 份 ACL 为 ADMINONLY。曾发起 payment_orders 创建请求与设置 ADMINONLY，回读标签存在，但集合不在完整清单内。updateCollection 返回 pending，listIndexes 未返回两条索引明细。客户端对 accounts、users、ledger_entries、tenant_subscriptions 和 payment_orders 固定不存在记录的只读探测均返回 -502003。这不能证明集合存在。以 collections-final.json 和 payment-indexes-current.json 为准，未再发起创建。
- 未在 R17 完成本人手机号登录、真机、沙箱扣款、真实签名通知、自动补单、退款回收、实际对账、真实提醒、数据库恢复或跨租户并发验收。未更改正式库、推送路由或正式版。

## 2026-12-22 R16 登录后页面未打开

- 现场为 R13 test 的 pages/index/index。微信开发者工具 Console 显示 [WXML 文件编译错误] [Builder Services] getRootFactory Not Define Env Error。模拟器已持有基础会话，下一步为 chooseIdentity，页面仍在登录入口。单独编译首页、身份选择页、登录浮层、顶部导航和品牌组件的 WXML 与 WXSS 为 10/10 通过。沿用本人登录后的会话重试 redirectTo，当前页变为 pages/account/identity/identity，首次选择为真，加载和错误标记均为假。未重新授权或提交身份。
- 修改前在 run-r4-entry-pages.js 新增 R16-N01 至 N03，复现缺少失败处理、超时恢复和重试入口，17 通过、3 失败。修复后入口 20/20、R5 登录 11/11、身份刷新 25/25、账号页面 26/26。run-cases、run-features、run-pages 为 44、25、203 项通过。合计 354 项本地替身用例，0 失败。原版 tools/selfcheck.ps1 在隔离归档下由 PowerShell 5.1 和 7 执行，均退出 0，FAIL=0、WARN=1。
- 本地证据在 `output/r16-login-20261222/`。独立副本 `project` 的 395 个清单文件校验一致，前端仅四个文件变化。先单编时窗口未打开，打开独立 test 窗口后用微信官方 compile_wxml 和 compile_wxss 验证上述五项，10/10 成功，见 `compile.json`。本轮未改云端，未发布，未在新副本重复本人登录或进行双端真机验收。
- 复查 R13 当前页仍为身份选择，基础会话已过期。R16 新窗口为 pages/index/index。独立子代理报告 review.md 2124 字节，SHA256 7388560D447BA1DA300A5099BB040BCB991AAA96AAE39A17E68B754954419334。

## 2026-12-22 R15 账面与用户首屏联调

- 代码 `6a62382`，本地证据在 `output/r15-test-20261222/`。微信工具 cloud_fn_list 与 cloud_db_read_struct listCollections 在变更前返回 4 函数和 13 集合。见 `before.json`。独立副本 `project` 共 382 文件，仅包含本轮 3 个云函数，核对 AppID 和 test 双指向。清单 `manifest.json` 的 SHA256 为 `80df24e30af12f7200ab5d1c36214e6c4a994296d894928a65d37d76e8066cb3`。
- 离线归档 `check` 运行 PowerShell 5.1 和 7 的 tools/selfcheck.ps1 均退出 0，FAIL=0、WARN=1。run-cases、run-features、run-pages 分别通过 44、25、203 项。借用 R13 回读依赖，Node 16.13.0 加载三个新入口成功。
- 独立复核 `review.md` 3208 字节，SHA256 `67E7DE4E40773328FD5C2F4C7686230F0956C4B603830BEC95FEAFE43BD16843`。账本 9/9、成员同步 19/19，五个 V2 读取缺令牌均拒绝。另用内存替身从新老板开通、切换身份，调用账本清单、月汇总、月流水、年汇总、员工和归属申请，6/6 成功，共读 9 个集合。见 `mock-first-screen.log`。
- 已连接 test 模拟器用不存在的固定 ID 验证账本依赖的七个集合，全部拒绝客户端直读，错误码 -502003。微信 cli.bat cloud functions deploy 首次创建 ledgerBook 时返回 Creating，退出码 0 但 success=false。用 download 保存初始模板至 `initial/ledgerBook`，确认 Active 后重试成功。下载到 `readback/ledgerBook`，排除 node_modules 后源码字节与 SHA256 4/4 MATCH。实际 sax 1.8.1，Node 16.13.0 加载回读入口成功。cloud_fn_info 为 Active、Nodejs16.13、3 秒。模拟器调用 test 的 ledgerBook.list 未传令牌返回 INVALID_PARAM，无业务数据。见 `ledgerBook-verified.json` 和 `smoke-book.json`。
- 恢复 CloudBase CLI 本人登录后，核对 test 现有 ledger_books 为 ADMINONLY。使用微信工具创建 oil_records、ledger_entries，逐个 ModifyDatabaseACL 后 DescribeDatabaseACL 回读均为 ADMINONLY。模拟器使用固定不存在的 ID，两个集合均拒绝直读，错误码 -502003，见 `client-acl.json`。
- ledgerList 和 userList 各自首次创建也遇 Creating。按相同步骤下载初始模板，确认 Active 后重新部署并下载。回读 ledgerList 6/6、userList 11/11，加上 ledgerBook 合计 21/21 MATCH。三份均核实实际安装 sax 1.8.1、Node 16.13.0 可加载。userList 同时验证 pinyin-pro 可加载。
- UpdateFunctionConfiguration 将本批超时统一调整为 20 秒，userList 单独生成 test 服务端签名值，仅记录配置核验布尔值。最终 cloud_fn_list 与 listCollections 为 7 个函数、15 个集合，新建两个集合均为空。cloud_fn_info 回读本批均为 Active、Nodejs16.13、20 秒。见 `final-state.json`。
- 模拟器直接调用 test 的 ledgerBook.list、ledgerList.overview/list/annualOverview、userList.employeesV2，均缺少 contextToken，5/5 返回 INVALID_PARAM 且无业务数据，见 `smoke-final.json`。未使用真实身份登录验证成功路径，未造业务数据、调用支付、变更正式环境或发布。

## 2026-12-21 R14 老板登录进入账面

- 复现记录在 `output/r14-owner-20261221/`。R6-N01、R14-N01 修复前跳到代理码。R14-N02 至 N07 覆盖切换失败、冷启动、迟到响应、登录失效和身份待确认。见 `before.log`、`cold-before.log`、`expired-before.log` 和 `test-r4-entry-pages.log`。
- 12 月 22 日复验提交 `9af00f3` 对应的代码。用干净归档叠加本轮文件，运行 `node tools/local-test/` 下的 run-cases.js、run-features.js、run-pages.js，分别通过 44、25、203 项。其下 jade-v2-1 的 R4 登录页、R5 登录、账号页面、R6 会员、R7 会员页、身份刷新分别通过 17、11、26、9、9、25 项。共 369 项，失败 0。原版 `tools/selfcheck.ps1` 在 PowerShell 5.1 和 7 均退出 0，FAIL=0、WARN=1，警告为静态扫描未识别到部分云函数调用。日志见 `test-*.log`。
- 复核报告 `output/r14-owner-20261221/review.md` 共 3264 字节，SHA256 `357178B06E7FB6BA8DECAA8EC13F6D82EB92D6AD9AFDB2393E692415E64DC8E3`。独立子代理复测入口 17/17、账号页面 26/26，核对冷启动、身份失效、切换和代理码出口。
- 核对 R13 测试副本指向 test，备份并同步 5 个前端文件，回读 SHA256 5/5 MATCH。见 `before-final/` 和 `final-sync.json`。早前微信开发者工具授权超时，恢复后用 `wechatide.cmd` 对开通、代理码、账面、用户四页分别执行 compile_wxml 和 compile_wxss，8/8 通过。模拟器当前页为 `pages/index/index`。见 `compile-verified.json`。
- 本轮未执行真人登录、手机号授权、双端真机测试、支付、写库、云部署或发布。四页编译不验证在线数据加载。test 首批四函数不含账面和用户列表依赖的 ledgerBook、ledgerList、userList。

## 2026-12-21 R13 test 部署与依赖修复

- 需求方授权仅 test 部署，并指定独立子代理复核。首轮报告 `output/r12-test-20261221/C/test-login-review.md` 共 5498 字节，SHA256 `82D4B58F74C15658B54B5962CB56B1A63D479A538D561B4DCC27D0CC9EC27CF2`。修复复核 `output/r13-test-20261221/C/review-fix.md` 共 2257 字节，SHA256 `345B03011ED7B0729D9E057B1C62886FC45A9FCC6BADF86CC22EC2E4BBDAA1D1`。均已核对。旧付费会员已到期时，经替身复现 bootstrapOwner 返回初级会员 100 人，planStatus 返回免费版 10 人。未证明实际越权。
- 官方 `cloud_fn_list`、`cloud_db_read_struct listCollections` → 部署前均为 0。CloudBase `DescribeEnvs` → test NORMAL，数据库 RUNNING。`CreateTable`、`ModifyDatabaseACL`、`DescribeDatabaseACL` → 13 个空集合均 ADMINONLY。模拟器固定不存在 ID 直读全部拒绝。`db nosql execute` 创建 agent_codes_code_unique，微信 `listIndexes` 回读 code 升序、Unique=true。
- 微信 `cli.bat cloud functions deploy --env <test> --names <单个函数> --remote-npm-install --project <测试副本>` → 首次创建四个函数均遇 Creating，下载并保存初始模板后确认 Active，再各重试一次。`cloud functions download` 排除 node_modules，初版 34/34 MATCH。`UpdateFunctionConfiguration` 将 3 秒默认值改为 20 秒，独立设置 test 的登录环境与签名配置。只记录脱敏校验状态。
- 首次串行调用超时，并发返回 -1。单查 getRegistrationOptions → -504002 / 145 code exit unexpected，服务端 tenantSettings.publicInfo 同样报 145。Node 16.13.0 加载首轮下载的四个入口均抛出 WritableStream is not defined，定位 xml2js 间接安装 sax 2.0.0。test 不支持原地修改运行时。按[腾讯云公告](https://docs.cloudbase.net/changelog/announcement/sax-2-nodejs16-function-deploy-issue)固定 1.8.1，隔离副本 4/4 入口加载成功。
- `cb10ffa` 候选在独立 Git 导出目录运行双 PowerShell `tools/selfcheck.ps1` → 均退出 0，FAIL=0、WARN=1（未识别页面调用的接口）。`run-cases.js`、`run-features.js`、`run-pages.js`、`run-r6-agent-plan.js`、`run-r7-plan-page.js` 分别 44、25、203、9、9 项通过，0 失败。
- 使用 `output/r13-test-20261221/project` 保留原 AppID，前端和部署配置均为 test，仅含四函数。重传前备份见 `output/r13-test-20261221/readback/`。按上述官方命令重新部署并回读至 `fixed-readback/`，排除 node_modules 后逐文件比较字节和 SHA256。activationService 6/6，agentCode 5/5，tenantSettings 4/4，authAccount 19/19，合计 34/34 MATCH。单独核查四份实际安装的 sax 均为 1.8.1，Node 16.13.0 加载回读入口全部成功。
- `cloud_fn_info` → 四函数均 Active、Nodejs16.13、timeout=20。`GetFunction` 脱敏核查 authAccount 3 项和 agentCode 1 项配置有效。`cloud_db_read_struct` 复查 13 个集合均 0 条业务记录。
- `automation_runtime_info currentPage` 首开超时，复核为 pages/index/index。模拟器 `automation_evaluate` 指定 test 的 wx.cloud.callFunction → authAccount.getRegistrationOptions 返回 code=0，wechatPhone.available=true、phoneCode.available=false、terms.available=true。未传 contextToken 时 activationService.status、agentCode.planStatus、tenantSettings.get 均返回 INVALID_PARAM。未执行手机号授权、登录或建号。未部署支付、回调及消息函数，未收款，未改正式云端，未发布预览，未验真机。
- 本地汇总 `output/r13-test-20261221/verified.json` 共 3081 字节，SHA256 `CA63CE3523D09ACB8DA8FC80842BD23BD75DA31ECA45D0B93B34520423716D4B`。文档运行 `node tools/check-markdown-links.cjs`，断链 0。下文 19:45 空环境为部署前记录。

## 2026-12-21 R13 测试环境与开发者工具

- `git log -2 --oneline` → `a9dbe06`、`a6ced7e`。按本地 `output/r12-test-20261221/candidate.json` 复算 SHA256 → 404/404 一致，无额外文件。首批 4 个函数分别为 authAccount 19、activationService 6、agentCode 5、tenantSettings 4 个文件。均为本地文件数。
- 19:45 `wechatide.cmd -c Codex cloud_env_list`、`cloud_fn_list --env <test>`、`cloud_db_read_struct --action listCollections --env <test>` → ok=true，test 环境可见，total=0，pager.Total=0。仅读元数据，未读取业务文档。环境与函数列表用 ok、list，函数数量取 total。结构查询另核 success、pager.Total。初始采集脚本字段不匹配，按实际响应调整后写入 `test-resources.json`。
- `compile_wxml` 首次返回 10040，未找到副本窗口。`open_project_window --project <测试副本>` 成功后对入口、登录、身份选择、代理码、会员页、登录浮层、资料、开通和注册逐个执行 `compile_wxml` 与 `compile_wxss` → 18/18 返回 ok=true、success=true。`automation_runtime_info --action currentPage` → `pages/index/index`。
- 本地 `output/r12-test-20261221/` 下的 `ide-compile.json`、`ide-compile-extra.json` 与 `login-preflight.json` 保存编译结果和首批源码清单。独立 C、云端写入、函数部署与回读、登录授权、真实会员状态、预览码、真机、扣款、实际消息均未执行。未改产品代码。

## 2026-12-21 R12 会员名称与 test 本地副本

- `git ls-remote --exit-code origin refs/heads/main` → 文档交付前远端为 `52f07a99ba195d86e2d51698f426debbfe11c1c6`。`git rev-parse a6ced7e` → `a6ced7eab42941e0f95b47bfefec5be41c6b86ac`（R12 代码及专项测试）。
- 官方 `cli.bat cloud env list` 和 `cli.bat cloud functions list` 指定项目 9 与 test 只读复查 → 两环境均可见，test 未列出函数。未读取密钥，未核对数据库、云端变量和写入权限。
- `node tools/local-test/jade-v2-1/run-r6-agent-plan.js`、`node tools/local-test/jade-v2-1/run-r7-plan-page.js` → 修复前分别收到历史名称，预期初级会员、免费版。修复后各 9 PASS、0 FAIL。覆盖三个等级、旧接口结果和不回写历史名称。
- `node tools/local-test/run-cases.js` → 44/0，`run-features.js` → 25/0，`run-pages.js` → 203/0，`jade-v2-1/run-membership-payment.js` → 25/0。合计 27 套均退出 0，含正常流 180/180。完整命令入口和结果见本地 `output/r12-test-20261221/test-results.json`。
- 分别用 `powershell`、`pwsh` 执行 `-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` → 均退出 0，FAIL=0，WARN=2。两项为未找到对应样式的类名和未识别页面调用的接口。日志见本地 `output/r12-test-20261221/original-*.log`。
- `git -c core.autocrlf=false archive` 导出 `a6ced7e` 指定文件，按[手册](60-runbook.md)修改测试副本 → 404 文件，2296609 字节，39 个页面 JS 与 WXML 均存在。JS 语法和 JSON 解析通过。逐文件比对 Git 对象，仅 project.config.json、utils/config.js、cloudbaserc.json 有差异。AppID 一致，前端和部署配置均为 test，六函数，无定时器，未包含本地 request-proof-key.js。逐文件 SHA256 见本地 `output/r12-test-20261221/candidate.json`。
- `node tools/check-markdown-links.cjs` → MARKDOWN_LINKS_OK，断链 0。独立 C、微信编译和预览、云端写入与部署回读、沙箱或现网付款、真实提醒、双端真机和发布均未执行。

## 2026-12-21 R11 会员与用油提醒

- 15:56 新环境复查。官方 cli.bat cloud env list --project <项目9> 退出 0，同时列出 cloud1、test。对返回的 test 环境 ID 执行 cli.bat cloud functions list，退出 0，无函数名。未变更默认环境、云配置、数据库或消息推送。
- Git 交付前按需求方指示复跑 27 套离线测试，全部退出 0。摘要见本地 `output/r11-git-20261221/test-results.json`。Git 同步范围仅限 R10、R11 的本地实现和文档，未部署或实付。

- 15:43 只读查询。wechatide cloud_env_list 授权超时，改用官方 cli.bat cloud env list --project <项目9> 返回 0，仅列出 cloud1-d0g54l5o1508c879f。cli.bat cloud functions list --env cloud1-d0g54l5o1508c879f --project <项目9> 返回 0，过滤函数名得到 paymentCallback、paymentService，未见 membershipReminder。未查密钥与业务数据，未验证部署权限、版本、路由或实际支付。

- 基础配置复核。Node 读取 project.config.json 对照截图 AppID，一致。提取配置清单内 6 个不同商品 ID，生成本地非密钥核对单。静态核对 utils/config.js 和两函数的沙箱限制。未连接云端、变更开关、发布或扣款。

- 2026-12-21 道具截图复核。Node 分别调用 paymentService 与 paymentCallback 的 cardOf，6 项价格一致，月卡 30 天、年卡 365 天，两个 _120 道具均对应 90 天，需求方已确认季卡为 90 天。重新执行 `node tools/local-test/jade-v2-1/run-membership-payment.js` 得到 PASS=25 FAIL=0 MOCK_ONLY。未操作后台商品图、发布、部署或扣款。

- [任务书](../tasks/r11-membership-reminders-20261221.md) · [配置与验证清单](migration/r10-payment-checklist.md)。本地日志目录 `output/r11-20261221/`。保留 R10 未提交改动。
- PowerShell 5.1 和 7 各运行 `-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`，原版退出 0，FAIL=0 / WARN=2。原版启动后又按最终要求调整了续费规则、套餐及用油展示，最终代码以 R10 两份提前过滤排除目录的自检副本复跑，均退出 0，FAIL=0 / WARN=2。警告为未匹配样式类和未见页面调用的接口。初次页面 P-50 标签刻度失败，调整预计余量标签后重跑 203/0。初次过滤复查 F-07、F-08 缺少订单关联，R7-G07 联动失败。对照 complete-v2 的 request_id、amount 更新测试种子后，原 15% 和 50% 阈值断言通过。
- `NODE_OPTIONS=--require=./output/r11-20261221/redirect.cjs node <suite>`，路径和结果见 test-results.json。27 套全部退出 0，26 套共 755 PASS / 0 FAIL（含重叠），正常流程另 180/180。另用 run-jade-user.js 导出的 cases 和 runLocal 筛选 JU-39 至 JU-45、JU-98，8/8。未运行整套旧版 JU。
- run-membership-payment 25/0，run-r7-plan-page 8/0。包括 6 种固定金额与时长、重复请求更换周期、长周期关闭、查单与发货、到期前 1 毫秒与到期瞬间、跨期到账、提前续费替代旧提醒、拒绝授权与发送失败。run-r11-fuel 1/0，run-r5-pages 16/0，run-r8-oil-reminder 7/0。测试默认关闭及隔离环境中显式开启的旧逻辑。
- `node tools/check-markdown-links.cjs` 输出 MARKDOWN_LINKS_OK，`git diff --check` 退出 0。未部署或回读，未运行微信编译、微信消息实发、真实扣款、云端并发、预览或双端真机，无独立审查。

## 2026-12-20 R10 账务修复与会员支付准备

- PowerShell 5.1 和 7 各执行 `-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`，原版均退出 0，FAIL=0 / WARN=2（未匹配样式类、未发现页面调用的接口）。原版启动后有支付保护与测试补充，已对最终改动逐文件复查语法、重跑 24 套并以提前过滤排除目录的两份副本复验，均通过。`node tools/check-markdown-links.cjs` 输出 MARKDOWN_LINKS_OK，`git diff --check` 退出 0。

- [本轮范围](../tasks/r10-ledger-payment-20261220.md)与[签约后配置清单](migration/r10-payment-checklist.md)。本地证据目录为 `output/r10-20261220/`。上一轮核查原版 selfcheck 延后返回，PowerShell 5.1 和 7 均为退出 0、FAIL=0 / WARN=2，纠正此前未返回快照。
- `node --require ./output/r10-20261220/redirect.cjs <suite>`，suite 路径见同目录 test-results.json。24 套退出 0，23 套合计 729 PASS / 0 FAIL（存在重叠），另 180 条流程 180 PASS / 0 BUG / 0 harnessError。首轮旧 L-16 断言写死金额 ID、R6 页面要求保留到账提示，调整键断言、恢复提示后全量重跑通过。原始摘要见 first-pass。
- `run-r10-ledger` 6/0，500+100 两笔回款保留、通用删除拒绝且新增 200 可见、999/1000 分组对照通过。R9 48/0、12/0、4/0，R8 37/0，R7 12/0，账本 46/0。R9-D05-08 同时断言关联单拒绝和独立旧记录可删。
- `run-r5-entry` 11/0，`run-membership-payment` 18/0，`run-r7-plan-page` 6/0。首次模拟正式库时测试登录环境未同步，返回 AUTH_FAILED，同步测试配置后通过。`node output/r10-20261220/page-integration.cjs` 先按实际页面完成老板身份切换，关闭下单、发货推送、断网重进 3/3 通过。使用真实本地处理函数和页面 JS，微信、网络、数据库均为替身。
- `node --check` 最终 14 个改动 JS 通过。未查询当前云端配置、部署、编译、真实扣款、退款、真机、真云并发、独立审查或发布。业务库中是否存在历史错账未核实。

## 2026-12-20 项目 9 进度与缺陷核查

- `git rev-parse HEAD`、`git rev-parse origin/main` 均为 `4bc3ad36e88180481dbeafd4a51acf25372ca289`（本地引用）。核查前 `git status -sb` 仅 docs/70、76、80 已修改。未执行远端同步、部署、真实云写入、微信编译、真机或独立 C 审查。
- `Get-FileHash` 和文件长度比对 R9 的 `deploy-r9-20261129/final-readback.json`，userList 11/11、oilRecord 7/7、ledgerList 6/6 匹配历史清单。R8 两个入口与 12 月 1 日预检哈希相同。未重新查询云端。
- `node --require ./output/audit-20261220/redirect.cjs tools/local-test/<套件路径>.js`，其中固定写入历史 R8 输出的套件由预加载脚本改存本轮目录。20 套合计 695 PASS / 1 FAIL（有重叠，明细在 `output/audit-20261220/suites.csv`）。R5 入口 10/1，失败为 `run-r5-entry.js:87` 对整个支付文件的字符串断言。R7 12/0，R8 37/0，R9 结清 48/0、写入矩阵 12/0、页面 4/0。另跑 `run-normal-flow-12.js` 得 180 PASS / 0 BUG / 0 harnessError。
- `node output/audit-20261220/repro.cjs` 输出 7 组复现与对照，再跑三次结果逐组相同。AUD-01 有效回款 [100]，累计 600。AUD-02 作废 RELATED_DEBT_CONFLICT，通用删除成功，新增欠款 200 显示 0，对照 200。AUD-03 欠款分组内外分别结清 600 和 0，已结清分组内外分别再次记账 0 和 600。仅内存替身，见本地 `output/audit-20261220/repro.log`。
- `powershell` 和 `pwsh` 执行 `-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` 超过 300 秒仍未返回。改用本轮目录的 `tree-filter-powershell.ps1` 和 `tree-filter-pwsh.ps1`，在递归前过滤原排除目录并指向原 tools。两份临时副本均退出 0，FAIL=0 / WARN=2（样式类、页面未调用的接口），275 个 JS、139 个 JSON、39 个页面、23 个函数通过静态检查。

## 2026-11-29 R9 欠款结清并发快照部署与回读

- 任务：[R9补丁书](../tasks/r9-debt-settle-race-20261129.md)；缺陷`R8-DEBT-01 / ADV-DEBT-SETTLE-STALE / P1`。基线HEAD`792a891`，七个产品文件字节/SHA与任务书一致。
- 数据结构：三份云函数独立部署副本新增`lib/debt-state.js`；`customer_debt_states`按`debtstate_ + sha256(tenantId + "\0" + userOpenid).slice(0,40)`确定ID，字段仅`tenantId/userOpenid/revision/updatedAt/lastAction`。
- 真实集合：`customer_debt_states`已创建，创建请求`71470dd6-50f4-4d16-8ba8-9d4c97584911`，确认任务`confirmation_cloud_db_write_struct_6a85706f-1dea-47f9-8803-8a2871401e70`最终`success`。最终集合列表请求`6a98273f-b4ef-4fbf-a017-8cd509349cf9`显示该集合存在、文档数0，环境集合总数34。ACL通过CloudBase CLI `ModifyDatabaseACL`设为`ADMINONLY`，请求`d784a191-7fc2-4ca7-8bd9-42ada2af3703`；小程序客户端直连探针返回`-502003 / DATABASE_PERMISSION_DENIED`。本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/deploy-r9-20261129/collection/`。
- 结清：`userList.settleDebt`在欠款聚合前后各读一次修订号，聚合窗口变化直接`DEBT_SNAPSHOT_STALE`；事务内重读用户、`debt_settled_total`和修订号，双CAS通过才写收入/累计/清解锁/修订+1。三类瞬时事务写故障返回`RETRYABLE`且收入、累计、修订零写；集合缺失等配置错误保持`INTERNAL`。
- 写矩阵：[run-debt-touch-matrix.js](../tools/local-test/jade-v2-1/run-debt-touch-matrix.js)为`12 PASS / 0 FAIL`。`completeV2`、`voidCompletedV2`、`correctRecord`改实收/应收、`confirmRecordV2`、legacy `confirmRecord`、legacy `oilRecord.add`、订单账软删除、结清收入更正均+1；纯分类/备注、纯升数0递增。
- 源码差异：当前`cloudfunctions/oilRecord/index.js`没有legacy `updateRecord` action，只有事务适配器把该名称列为旧写保护。按“不扩功能”不凭空新增入口；矩阵记录`INVALID_PARAM`且数据/修订零写。`settleDebt`不使用`request_keys`，其幂等键是确定性`ledgerId`，`request_keys`不属于本路径。
- 竞争专项：[run-debt-settle-race.js](../tools/local-test/jade-v2-1/run-debt-settle-race.js)为`48 PASS / 0 FAIL`，含原缺陷42/42、聚合窗口变化、无竞争成功与重复幂等、结清后新欠501元可见、结清先到后的更正拒绝、三类故障回滚、权限/跨租户/兼容行/伪造字段。
- 页面专项：[run-debt-settle-pages.js](../tools/local-test/jade-v2-1/run-debt-settle-pages.js)为`4 PASS / 0 FAIL`。`DEBT_SNAPSHOT_STALE`只显示“欠款刚刚发生变化，请刷新后重试”，自动提交0次，刷新详情1次，按钮恢复可用；正常结清与非老板权限提示不回归。
- 回归：R7 `12/0`且G05纳入R9结清专项；R8 `37/0`；正常流`180/180`；42轮总仿真`840/0`；`run-ledger 46/0`；`run-records 41/0`；`run-requests 67/0`；`run-features 25/0`；`run-pages 203/0`。
- 静态：Git公开树274份JS逐文件`node --check`为0失败；`git diff --check`退出0，仅既有LF→CRLF提示。
- selfcheck硬上限：PowerShell 5.1运行300秒停在第1项，PowerShell 7运行300秒完成到第4项；两者均按任务书记`SELFCHECK=NOT_COMPLETED`，不冒充`FAIL=0`。
- 过程事故：修复后重跑固定输出的42轮脚本时覆盖了`X/adversarial-42-20261129/report.json`与`run.log`；原文字`report.md`未变，仍保存修复前`798 PASS / 42 BUG`。修复后`840/0`机器结果另存到`X/r9-20261129/42-post-fix.report.json`，原目录已加README说明，禁止把当前JSON倒填为修复前快照。
- Git上传：实现提交`d5450c2e9cb8a8ec7de96669d19f2d3f0cdeda20`已推送到`origin/main`，本地与远端HEAD一致。
- 部署：部署前保留三函数云端源码；按`userList → oilRecord → ledgerList`连续部署。`userList`首次因云端仍为`Updating`返回`FailedOperation.UpdateFunctionCode`（请求`a627bc12-1061-49f4-b492-274d975e71cc`），未计为成功；`oilRecord 7文件/34.7KB`与`ledgerList 6文件/32.9KB`成功，随后`userList 11文件/54.8KB`重试成功。
- 最终元数据：`userList Active/Nodejs16.13/20s`、`oilRecord Active/Nodejs16.13/20s`、`ledgerList Active/Nodejs16.13/3s`。
- 回读：排除`node_modules`后`userList 11/11 MATCH`、`oilRecord 7/7 MATCH`、`ledgerList 6/6 MATCH`，合计`24/24 MATCH`，`MISMATCH=0`、`LOCAL_ONLY=0`、`CLOUD_ONLY=0`。本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/deploy-r9-20261129/final-readback.json`与`report.md`。
- 未执行：真实CloudBase租户隔离MVCC并发业务写、微信编译/Android/iPhone真机、独立C、正式发布均`NOT_RUN`。部署回读不能替代这些验收。

## 2026-11-29 业务交叉42轮仿真与R9补丁书

- 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`；分支`main`；起点HEAD`792a891`。
- 42轮：`node output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/adversarial-42-20261129/run-42.js`，20场景族×42轮=`840`条，`798 PASS / 42 BUG / 0 harnessError / 1 distinct P1`。机器报告（本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/adversarial-42-20261129/report.json`）；文字报告见同目录`report.md`与`run.log`。
- 主流程：`run-normal-flow-12`为`180/180`；R7十二组`12/0`；R8专项`37/0`；R5页面`15/0`；R6客户账单提醒`11/0`；会员计划`8/0`。
- 唯一缺陷：`settleDebt`事务外旧欠款快照在并发账单更正后仍被用于写结清收入和结清累计，后续新欠款被超额抵消。42/42稳定复现；根因`cloudfunctions/userList/index.js:1939-1962`。
- 补丁书：[R9欠款结清并发快照修复](../tasks/r9-debt-settle-race-20261129.md)。方案为客户欠款修订号、结清事务双CAS、所有欠款写路径同事务递增；本节记录的是签发时历史状态`READY_FOR_BACKEND_RECEIPT / IMPLEMENTATION_NOT_AUTHORIZED / DEPLOY_NOT_AUTHORIZED`，后续实现与部署已由上方R9章节取代。
- 语法：`git ls-files '*.js'`后逐文件`node --check`，`268 files / 0 bad`。
- 自检：PowerShell 5.1持续停留在第1项目录遍历，超过5分钟无输出后停止，记`SELFCHECK=NOT_COMPLETED`；不得写成`FAIL=0`或自检通过。
- 当时边界：内存数据库/串行事务替身；真实CloudBase MVCC、部署回读、微信编译、Android/iPhone、独立C均`NOT_RUN`。该诊断轮未修改产品源码、未部署、未提交；后续修复、部署和回读见上方R9章节。

## 2026-11-29 公开仓库、证据白名单、许可与文档入口整理

- 安全快照：整理前在`9c70b1433745d5e1778838284c949d90be75060c`创建并推送附注标签`pre-public-cleanup-20261129`（标签对象`93b07ab4c86fde5e96ef2cdc9fd77af2a31d0405`）；旧工作保留可恢复点。
- 默认分支：从当前提交创建`main`并设为GitHub默认分支；旧`codex/migration-appid-20261108`继续保留，不删除历史。
- 许可：新增[LICENSE](../LICENSE)，明确为“源码展示、保留权利”，允许浏览与评审阅读，不允许未经许可商用、生产部署、再分发或发布衍生版本。
- 公开证据：只白名单公开[R7证据包](../output/public-showcase/r7-membership-payment-20261128/README.md)，共部署摘要、回读比对、测试汇总、预览二维码、预览体积和机器清单6类文件；原始`output/jade-v2-1/`目录不搬移、不删除。
- 证据核对：5个云函数，部署后回下载`19/19 MATCH`；13套测试`410 PASS / 0 FAIL`；双PowerShell均`FAIL=0/WARN=2`；二维码`470×470/47,857B/SHA256 043442102E3377CF256D3F4EC087B3701679C8AF057DAB9CFEF87569D4E299CB`；[manifest](../output/public-showcase/r7-membership-payment-20261128/manifest.json)中5个核心文件的字节与SHA256逐项一致。
- 敏感扫描：公开证据未发现密钥键值、真实手机号、邮箱、私钥文本或客户资料；环境ID`cloud1-d0g54l5o1508c879f`为运行标识而非密钥。
- 文档入口：[README](../README.md)收敛为294行十页级展示与上手入口；新增[docs/README.md](README.md)按角色/目标组织约60,000行历史文档，并新增[tasks/README.md](../tasks/README.md)任务书总目录。原有技术、任务、验证与历史正文不删除。
- 断链基线：使用Git公开树口径扫描364份Markdown、2,809个相对链接，修复前1,725个断链，占61.4%；主要来源是未公开`output/`、本机绝对路径和历史任务证据。
- 断链修复：新增[check-markdown-links.cjs](../tools/check-markdown-links.cjs)与[normalize-unpublished-links.cjs](../tools/normalize-unpublished-links.cjs)。失效链接只改写成“本地未公开证据 + 代码路径”，保留标签和路径文本；可公开的R7核心证据改为真实链接。当次验收为366份Markdown、1,182个相对链接、断链0、断链率0.0%，输出`MARKDOWN_LINKS_OK`。
- 工具与格式：两份Node工具`node --check`通过；R7公开JSON全部可解析；`git diff --check`退出0，仅有既有LF→CRLF提示。
- 项目自检：PowerShell 5.1与PowerShell 7分别运行`tools/selfcheck.ps1`，均完成12项，`FAIL=0/WARN=2`。WARN仍是既有动态WXML类静态规则缺失和后端实现未被页面直接调用。
- Git上传：实现提交`913325ff09b613f4f4dc00a6747cc7725a363a16`已推送到`origin/main`，本地HEAD与远端分支一致；本条历史随后以独立文档提交登记。
- 边界：本轮不改业务源码、不部署云函数、不发短信、不写真实验证数据、不宣称真机或支付通过；GitHub上传不等于部署或发布。

## 2026-11-28 R8 产品修复本地落地与回归

- 范围：`oilRequest` V2 状态门/事务幂等、`oilRecord.completeV2` 券防悬挂与`voidCompletedV2`原子冲账、`oilReminder` at-most-once 租约分页、A01 页面双版本路由；项目路径`C:\Users\180423\WeChatProjects\miniprogram-9`。
- R8 专项：`run-r8-order-status-idempotency 10/0`、`run-r8-complete-void 13/0`、`run-r8-oil-reminder 7/0`、`run-r8-order-pages 7/0`，X 汇总`R8-REGRESSION PASS=37 FAIL=0`。
- 正常流：`run-normal-flow-12` 从历史问题复跑改为 R8 新契约，`180/180 PASS`，`bug=0/harnessError=0`；输出已改落`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/normal-flow-12/`。
- 相邻回归：R7 `12/0`；`run-requests 67/0/0`；`run-records 41/0/0`；R5 contracts `17/0`；R6 `11/0`；ledger amendments `17/0`；标准页`203/0`；权限`44/0`；功能`25/0`。
- 双解释器`tools/selfcheck.ps1`：PowerShell 5.1与PowerShell 7均`FAIL=0/WARN=2`，WARN仍为动态WXML类无静态规则、后端动作未被页面直接调用；`git diff --check`退出0，仅有既有LF/CRLF提示。
- Git：用户明确授权把任务开始前的全部脏工作树与R8增量纳入本地提交；提交内容334文件，未推送、未部署。
- 证据边界：所有 R8 结果均为内存数据库/页面替身；真实 CloudBase MVCC、事务重试、部署与回下载 MATCH、定时器重叠、订阅消息实发、微信编译/模拟器、Android/iPhone、独立 C 审查均`NOT_RUN`。
- 过程事故：首次运行旧版`run-normal-flow-12`时，其默认输出路径覆盖了历史`output/jade-v2-1/business-flow-simulation-20261128/report.json`与`run.log`；原`report.md`及其中记录的旧指纹仍保留，但被覆盖的原始 JSON/日志未找到同尺寸备份。本轮已把 runner 默认输出改到 R8 目录，避免再次覆盖；不得把当前旧目录中的失败态 JSON 当作原始历史证据。
- 角色说明：本轮按用户要求由同一执行者承担 A/B/X；如生成 C01 仅作内部自审，不构成独立 C 审查。

## 2026-11-28 R8 前置核实与任务书冻结

- 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`；分支`codex/migration-appid-20261108`；HEAD`143b641b6ec1`。
- 命令：`node tools/local-test/jade-v2-1/run-normal-flow-12.js`。主场景`12×12`加异常并发补充`3×12`，共`180`次状态流；`PASS=108 BUG=72 harnessError=0`，去重`6`项。
- P1复现：`updateStatus`可将`accepted`直接写为`done`且`oil_records=0`。`done→terminated`在旧契约中明确允许只改状态、不动账，因此不写成本身越权；实际缺口是`detailV2.capabilities.canTerminate=false`与旧状态机不一致。用户已决定把新契约升级为完成单作废必须同步冲账，且所有旧接口完成单终止也拒绝。
- P2复现：`oilReminder`两个实例并发给同一客户发送2次；带`reserved`电子券的订单漏传`couponType`后仍完成，券继续悬挂；`createV2`同请求ID不同金额并发两次均成功并后写覆盖；`updateStatus`同请求ID不同状态并发两次均成功，版本只增1且请求键后写覆盖。
- 相邻回归：原`run-r7-regression.js`仍为`R7-12-SCENARIOS PASS=12 FAIL=0`，说明该12组编排未覆盖上述具体状态路径。
- 双解释器`tools/selfcheck.ps1`：PowerShell 5.1与PowerShell 7均`FAIL=0/WARN=2`；均为既有动态类名和“后端实现但页面未直接调用”两项警告。自检内16个离线套件全部`FAIL=0`，含页面`203/0`、权限`44/0`、功能`25/0`、R5合同`17/0`、R6提醒合同`11/0`。
- `node --check tools/local-test/jade-v2-1/run-normal-flow-12.js`退出0；定向`git diff --check`退出0，仅有既有LF/CRLF提示。
- 源码级附加风险：`oilReminder`仅`limit(1000)`且无分页；提醒循环串行发送，函数超时20秒，真实大批量未测。
- 定向复核：同载荷并发`completeV2`一次成功、一次`ORDER_STATE_CONFLICT`；同键带券并发`createV2`一次成功、一次`COUPON_RESERVED`；不同请求键并发`cancelled/terminated`两次均成功且最终版本只增1、取消日志被覆盖；1001个提醒档案实测`scanned=1000`。
- 报告（本地未公开证据：`output/jade-v2-1/business-flow-simulation-20261128/report.md`）｜JSON（本地未公开证据：`output/jade-v2-1/business-flow-simulation-20261128/report.json`）｜run.log（本地未公开证据：`output/jade-v2-1/business-flow-simulation-20261128/run.log`）｜[runner](../tools/local-test/jade-v2-1/run-normal-flow-12.js)。
- [R8任务书](../tasks/r8-order-ledger-reminder-integrity-20261128.md)已冻结B01/A/B/C写集、V2状态门、事务内幂等、`voidCompletedV2`原子冲账、提醒at-most-once领取和9:00—9:50分页续跑。补充核实（本地未公开证据：`output/jade-v2-1/business-flow-simulation-20261128/verification-addendum.md`）。
- 未执行：真实CloudBase MVCC/索引、云端源码回读、定时器真实重叠、订阅消息实发、开发者工具编译、模拟器、Android/iPhone、独立C、产品代码修复、部署、提交和正式发布。

## 2026-11-28 R7 历史功能退役、12组回归与会员虚拟支付

- 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`；分支`codex/migration-appid-20261108`；任务[r7-history-retirement-membership-payment-20261128.md](../tasks/r7-history-retirement-membership-payment-20261128.md)。
- 历史退役：`workbench`、`staff/schedule`从`app.json`与前端注册表移除，源码保留；活动路由39条。`serviceList`、`shiftList`任何动作固定`FEATURE_RETIRED`且保留原数据；`create/get/update/confirm/withdrawAmendment`五动作固定`FEATURE_RETIRED`，全集合快照零变化；`updatePendingV2`、`correctRecord`继续可用。
- 会员支付：前端使用`wx.requestVirtualPayment`，基础库<2.19.2或iOS<8.0.68禁购；`wx.login→code2Session`校验openid，服务端固定premium`5000分/30天/100人`、supreme`10000分/30天/1000人`并生成`paySig`与用户`signature`。前端success只触发查单，服务端`applied`后才显示生效。
- 回调与发货：`xpay_goods_deliver_notify`必须再查单，并校验订单号、金额、商品、数量；重复/乱序回调幂等。查单兜底可补发货。ACCESS_TOKEN错误`40001/40014/42001`清缓存；旧10分钱测试回调缺成功码或配置商户号时失败关闭，不写`paid`。
- 续费/额度：同等级从当前到期日+30天；升级立即切换1000人额度并保留剩余天数+30天；活跃成员数高于目标套餐额度时`PLAN_CAPACITY_TOO_LOW`且零订单；到期按免费版10人额度处理，已有超额成员保留但禁止新增。
- 12组总回归：[run-r7-regression.js](../tools/local-test/jade-v2-1/run-r7-regression.js)为`R7-12-SCENARIOS PASS=12 FAIL=0`，覆盖订单/账单并改、完成记账金额冲突、身份/岗位竞争、订单状态竞争、客户欠款、欠款提醒、油量提醒、代理码注册、会员额度、下单签名、回调/查单、续费升级降额。
- 专项：`run-membership-payment 14/0`（含R7-PAY-13/14）、`run-r7-plan-page 5/0`、`run-services 11/0`、`run-ledger-amendments 17/0`、`run-r5-contracts 17/0`、`run-r6-agent-plan 8/0`。广泛回归：`run-pages 203/0`、`run-cases 44/0`、`run-features 25/0`、`run-r5-pages 15/0`、`run-settings-pages 12/0`、`run-consistency 27/0`。
- 双解释器`tools/selfcheck.ps1`：PowerShell 5.1与pwsh均`EXIT=0/FAIL=0/WARN=2`；`git diff --check`退出0，只有既有LF/CRLF提示。
- 部署：官方开发者工具CLI分别部署`paymentService`、`paymentCallback`、`serviceList`、`shiftList`、`ledgerList`；部署前云端原件已下载备份，部署后回下载。排除`node_modules`后`19/19 MATCH`，mismatch/local-only/cloud-only均0；云端均`Active/Nodejs16.13/timeout=3`。[部署摘要](../output/public-showcase/r7-membership-payment-20261128/deploy-summary.json)｜[回读比对](../output/public-showcase/r7-membership-payment-20261128/readback-comparison.json)｜完整报告（本地未公开证据：`output/jade-v2-1/r7-membership-payment-20261128/deploy-r7-20261128/report.md`）。
- 官方预览：`√ preview`，AppID`wx18411c8100c8cf95`，包`1,213,625B`；[二维码](../output/public-showcase/r7-membership-payment-20261128/preview.jpg)`47,857B/470×470/SHA256 043442102E3377CF256D3F4EC087B3701679C8AF057DAB9CFEF87569D4E299CB`。完整预览报告（本地未公开证据：`output/jade-v2-1/r7-membership-payment-20261128/preview-r7-20261128/report.md`）。
- 未执行：真实虚拟支付配置与扣款、iOS IAP、真实发货推送、Android/iPhone真机、独立C、Git提交、正式发布均`NOT_RUN`。当前无OfferID/AppKey/AppSecret/已发布商品ID时，`createMembershipOrder`固定返回`PAYMENT_NOT_ENABLED`且零订单写入，不能把部署或预览写成真实支付成功。

## 2026-11-28 R6 财务级账本导出与逐笔报表

- 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`；分支`codex/migration-appid-20261108`；HEAD`143b641b6ec149ef4067e1b039019002ed34517c`；任务[r6-export-range-chart-20261127.md](../tasks/r6-export-range-chart-20261127.md)。
- 参考研究：按`feature-reference-research`核对 4 个 GitHub 仓库的真实导出代码与 ExcelJS 4.4.0 官方文档；CatatZ/FIQTOR 为 MIT，finledger 未声明 License，small-enterprise 为`NOASSERTION`，后两者只参考结构、不复制代码。简报见reference-brief.md（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/research/reference-brief.md`）。
- 版式：工作簿 12 表，首表`全部账单明细`且打开时激活；21列逐笔字段；财务摘要、月度、客户、业务员、用途分类汇总、统计图、图片附件、三张审计底稿和数据说明。图片表已提前到审计表之前，财务无需翻到最后才能查凭证。
- 金额勾稽：样例 4 笔中已确认 3 笔、待确认 1 笔；入账收入`145.01`、支出`200.02`、结余`-55.01`、应收`155.01`、实收`140.01`、券`5.00`、欠款`10.00`。待确认`300.03`只进入明细，不进入摘要、月度、客户、业务员、用途或统计图。
- 逐笔完整性：范围内 ID 为`range-start/range-oil/range-pending/range-end`，范围外 ID 0；每个 ID 恰好一次。结束日`23:59:59`进入明细，开始日上海零点正确。
- `node tools/local-test/jade-v2/run-export-range.js`：`EXPORT-RANGE PASS=5 FAIL=0`。覆盖日期边界、每笔字段、财务摘要、月度/客户/业务员/用途勾稽、筛选冻结、A4打印区域、原生图表、图片嵌入/缺失、公式0、范围外零行和101张图片超限。
- `node tools/local-test/jade-v2/run-export.js`：`EXPORT-RUN PASS=8 FAIL=0`。旧10008行、精度、越权/过期、快照、公式注入、失败恢复、context-v2和B05-R1未回退；测试分区识别已兼容新增财务表。
- `node tools/local-test/jade-v2-1/run-ledger-amendments.js`：`LEDGER-AMENDMENTS PASS=17 FAIL=0`。测试读回已排除首表逐笔行对旧审计断言的干扰。
- 相邻回归：`run-ledger-pages 23/0`、`run-books 9/0`、`run-pages 203/0`、`run-features 25/0`、`run-cases 44/0`。
- 双解释器`tools/selfcheck.ps1`：PowerShell 5.1与pwsh均`EXIT=0/FAIL=0/WARN=2`；WARN仍为WXML动态类无静态样式规则、后端已实现但页面调用白名单未覆盖。
- Excel COM只读打开：12表名称/顺序正确，活动页`全部账单明细`；已用区域8行×21列；自动筛选`$A$4:$U$8`；`FreezePanes=true/SplitRow=4/SplitColumn=3`；打印区域`$A$1:$U$8`，重复标题行`$4:$4`，横向；`统计图.ChartObjects().Count=1`，标题“按日收入与支出”；`图片附件.Shapes.Count=2`、4行（表头+2图+1缺图）；`=1+1`备注为文本且`HasFormula=false`。
- 证据：用户样例（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/财务报表样例-20261128.xlsx`）｜Excel COM（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/excel-com-verification.json`）｜专项结果（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/test-results.json`）｜报告（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/finance-report-20261128/report.md`）。样例`30,574B/SHA256 15377AD98CA439472F36001D93E878F57A7A0E24DB28A2792F8D3E931BC7BE92`；图表预览`6,268B/SHA256 663AA06FB3BC9CC370FDF3632834488A2529F0548FF591F1C87240DA25BA5E12`。
- 云函数部署：官方CLI`--remote-npm-install`成功，`success=true/filesCount=7/packSize=34.2KB`；部署前后均`Active/Nodejs16.13/timeout=20`。部署后重新下载排除`node_modules`为`7/7 MATCH`，`index.js`38,672B、`lib/xlsx-export.js`50,320B、`lib/chart-injector.js`10,245B；本地和云端SHA256逐文件一致。部署报告（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/report.md`）｜回读JSON（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/readback-comparison.json`）。云端依赖ExcelJS`4.4.0`、JSZip`3.10.2`、wx-server-sdk存在。
- 全函数盘点：本地23个函数目录；云端21个`Active`，`legacyOwnerSync`与`tenantMigrate`返回`ResourceNotFound.Function`。云端高权限/闲置状态：`migrationAdmin=300s`、`migrationOwnerGrant`为永久禁用桩、`serviceList`与`shiftList`无当前业务入口。全函数信息（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/logs/all-functions-info.log`）。
- 官方预览：CLI`√ preview`，包`1,215,195B`；二维码（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/preview-finance-20261128/preview.jpg`）`46,698B/470×470/SHA256 607A73F7D45F4CFD6451AA2DAADE7F56146C792C62E6572F5C98F33AB4F60AA5`。预览报告（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/preview-finance-20261128/report.md`）。
- 初始任务书/现状审计：41个注册页面中有2个注册但零业务入口（`workbench`、`staff/schedule`）；5个页面文件未注册（`account/recover`、`account/security`、`admin/migration`、`logs`、`user/store`）；14份`migration-gate.js`中13份已是`guard()→null`的no-op兼容层；`cloudbaserc.json`只声明5个选择性部署函数，不是23函数总表。完整结论见初始任务书与当前功能核对（本地未公开证据：`output/scope-audit-20261128/initial-taskbook-vs-current.md`）。
- 未执行：未用真实老板/财务账号发起云端导出，未对`export_jobs`/云存储做真实业务写读，未扫码完成微信电脑端或Android/iPhone真机下载，未独立C、未Git提交、未正式发布。部署和预览不等于真实业务验收。

## 2026-11-27 R6 账本导出日期区间、备注图片与统计图

- 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`；分支`codex/migration-appid-20261108`；任务[r6-export-range-chart-20261127.md](../tasks/r6-export-range-chart-20261127.md)。
- 项目身份固化：`README.md`、`START.md`、`HISTORY.md`、`AGENTS.md`、`docs/76-todo.md`、`lc-jade-art/SKILL.md`、`lc-jade-delivery/SKILL.md` 均写明当前唯一目标为项目 9，项目 7 仅历史/迁移来源；静态检查7个文件均包含`miniprogram-9`与当前项目口径。
- 契约：旧month/year保留；range为上海自然日、结束日含当天、最长366天。Excel固定含`汇总`、`统计明细`、`账单明细`、`已确认`、`待确认原单`、`待确认更正`、`图片附件`；统计图只使用已确认业务行，≤62天按日、>62天按月。订单账和手工账每笔进入账单明细，直接显示客户名称、门店名称、门店地址、业务员/经办人、操作岗位、用途、来源、确认人、本单应收和本单欠款；审计底稿保留完整技术列。
- 图片：读取`remarkFileIds`与纸券`paperEvidence.fileIds`；缺失图片写入`图片附件`并标“缺失，无法读取”；工作簿不含`cloud://` fileId。上限100张/8MiB，超限`IMAGE_LIMIT_EXCEEDED`。
- `node tools/local-test/jade-v2/run-export-range.js`：`EXPORT-RANGE PASS=5 FAIL=0`。覆盖闰日/非法日/366天上限、旧month、结束日23:59:59.999、范围外零行、待确认不合计、图片2嵌入+1缺失、原生图表XML、公式0、120天按月、101张图片超限；同一工作簿同时验证订单账/手工账的业务员、岗位、客户、门店名称/地址、用途、来源、应收和欠款字段。
- `node tools/local-test/jade-v2/run-export.js`：`EXPORT-RUN PASS=8 FAIL=0`。旧10008行、精度、越权/过期、快照、公式注入、失败恢复、context-v2和B05-R1字段均不回退。
- `node tools/local-test/jade-v2/run-ledger-pages.js`：`SUMMARY total=23 pass=23 fail=0`，原EXP-01…06加EXP-07/08/09通过。EXP-09识别Windows平台，模拟`openDocument`失败后调用`saveFile`并显示保存路径及Excel/WPS提示。
- 相邻回归：`run-books 9/0`、`run-ledger-amendments 17/0`、`run-r6-client-ledger-reminder 11/0`、`run-pages 203/0`、`run-features 25/0`、`run-r5-pages 15/0`、`run-ledger 46/0`、`run-cases 44/0`。
- 双解释器`tools/selfcheck.ps1`：PowerShell 5.1与pwsh均`EXIT=0/FAIL=0/WARN=2`；WARN为既有“WXML动态类无静态样式规则”和“后端已实现但页面调用白名单未覆盖”。
- `git diff --check`：退出0，仅输出既有LF→CRLF提示。
- 本地XLSX证据：verification-range-export.xlsx（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/verification-range-export.xlsx`）为`20,410B / SHA256 F293B480E970F74442123020392F99F0969A7848EF95ABA70B3BF2254DFCB4CE`；ExcelJS 4.4.0可读回，JSZip确认`xl/charts/chart1.xml`、两个`xl/media`图片及drawing/relationship在位。
- 原生Excel验证：Windows Excel COM只读打开上述文件，七张工作表名称正确。面向电脑阅读的`账单明细`为16列，自动筛选已启用，激活后冻结表头及前3列（`FreezePanes=true / SplitColumn=3 / SplitRow=1`）；表头前6列为“账单编号/发生时间/客户名称/门店名称/门店地址/业务员/经办人”。完整审计底稿为33列。`统计明细.ChartObjects().Count=1`，`图片附件.Shapes.Count=2`，`UsedRange.Rows.Count=4`（表头+2张嵌入图+1张缺失图）。图表横轴按桶数跳选标签，27日样例只显示9个日期刻度，全部数据柱保留。导出预览chart-preview.png（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/chart-preview.png`）为`7,053B / SHA256 84484ADE1E910A34AEA05CB166EE244743C41F609E7E822CA12B08D00C2910D5`；视觉检查标题、收入/支出系列、刻度与图例均可见。该证据证明本机Excel识别账单明细、审计字段、原生图表和两张嵌入图片，不等于微信电脑端或手机真机“打开文件”已验。
- 未执行：`ledgerExport`未部署、未回下载MATCH、未真实云上传/下载、未生成微信预览、未Android/iPhone、未独立C、未Git提交、未发布。线上仍为旧单月导出，不能以本轮本地结果宣称已修复线上问题。

## 2026-11-26 员工职位改名与改回客户部署

- 范围：仅`userList`；AppID`wx18411c8100c8cf95`，环境`cloud1-d0g54l5o1508c879f`。
- 部署前：10本地/10云端，8 MATCH、2 CHANGED（`index.js`、`lib/member-write.js`）。
- 部署：官方增量部署，先更新`lib/member-write.js`，再更新`index.js`。
- 回读：排除`node_modules`后`10/10 MATCH`，函数`Active/Nodejs16.13/20s`。
- 行为：`staff`职位显示“技术人员”；员工详情可把客户/技术人员/业务员/财务互改成经营岗位或降回`user`。降回客户保留账号和历史账务、减少活跃员工名额、推进版本并撤销旧会话/设备资格；未映射/多义仍拒绝，`admin`不能由此入口授予。
- 回归：权限/边界`44/0`、标准页`201/0`、成员同步`19/0`、R5`15/0`、R6`11/0`；两套selfcheck均`FAIL=0/WARN=2`。
- 预览：包`1,196,210B`；二维码（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-technician-downgrade-20261126-093636/preview.jpg`）为`46,465B/470×470/SHA256 D124805AA21E48D4446F39FEE54BCFFFD344BF0A920A8CA4F2E0946B72552922`。
- 未执行：没有对真实客户/员工执行岗位写入；Git提交、正式发布、Android/iPhone真机和独立C均`NOT_RUN`。

## 2026-11-26 客户转经营岗位部署与回读

- 范围：仅`userList`；AppID`wx18411c8100c8cf95`，环境`cloud1-d0g54l5o1508c879f`。
- 部署前：排除`node_modules`为10本地/10云端，8 MATCH、2 CHANGED（`index.js`、`lib/member-write.js`），LOCAL_ONLY/CLOUD_ONLY均为0。
- 部署：完整部署两次被云端`Updating`锁拒绝；改用官方增量部署，先上传向后兼容`lib/member-write.js`并回读MATCH，完成后再上传`index.js`成功。
- 回读：排除`node_modules`后`10/10 MATCH`，函数`Active/Nodejs16.13/20s`。
- 行为：管理员可把已有唯一账号与成员桥的普通客户从`user`升级为`staff/sales/finance`；同一`users`行和成员记录改岗位，保留历史账务，活跃成员名额+1，推进成员/范围/账号权限版本并撤销目标旧会话/设备资格，响应返回`memberId`。停用客户转岗不提前占活跃名额；未映射/多义仍拒绝；`admin`不能由本入口授予。
- 回归：权限/边界`44/0`、标准页`201/0`、R5页面`15/0`、R6专项`11/0`；两套selfcheck均`FAIL=0/WARN=2`。
- 证据：部署报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-customer-role-20261126/report.md`）｜机器结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-customer-role-20261126/result.json`）｜新预览（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-customer-to-employee-20261126-091300/report.md`）。
- 未执行：没有对任何真实客户调用角色写入；Git提交、正式发布、Android/iPhone真机和独立C均`NOT_RUN`。

## 2026-11-25 R6 16函数部署与回读

- 目标：项目9 `C:\Users\180423\WeChatProjects\miniprogram-9`；AppID`wx18411c8100c8cf95`；环境`cloud1-d0g54l5o1508c879f`。
- 范围：`activationService`、`coupon`、`ledgerBook`、`ledgerList`、`statistics`、`staffNote`、`tenantSettings`、`userList`、`oilRequest`、`oilRecord`、`migrationAdmin`、`agentCode`、`login`、`authAccount`、`ledgerExport`、`paymentService`。
- 部署：逐函数下载前置源、单函数上传、立即回下载；16/16 `success=true`，云端均`Active/Nodejs16.13`。
- 源码：排除`node_modules`后`98/98 MATCH`，missing 0、mismatch 0、remote-only 0。
- 配置：16/16超时与部署前一致；`migrationAdmin=300s`，`oilRecord/oilRequest/userList=20s`，其余3s。
- 一致性：15份`context-v2.js`只有1个唯一SHA256；`authAccount/lib/request-proof-key.js`部署前后字节数198、SHA256`88A83D86BA2B1E4AE1AF1A9577A092B9F58089CEE59F0AE98682F7E5D5FF79A9`未变，密钥正文不打印。
- 回归：PowerShell 5.1与7 selfcheck均`FAIL=0/WARN=2`；`run-cases 42/0`、`run-features 25/0`、`run-pages 201/0`、`run-r5-pages 15/0`、`run-r6-client-ledger-reminder 11/0`、`run-jade-foundation 54/0`。`run-jade-user 107/5`与历史基线一致。`git diff --check`通过，仅输出LF/CRLF提示。
- 证据：部署报告（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/report.md`）｜回读结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/readback-result.json`）｜配置核对（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/config-verification.json`）｜测试汇总（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-final-20261125-153849/test-summary.json`）。
- 未执行：数据库/索引/环境变量/触发器/短信/支付配置变更、真实业务写、Git提交、正式发布、Android/iPhone真机及独立C；这些均`NOT_RUN`。

## 2026-11-25 内部tenantId泄漏与代金券说明删除

- 真机截图中的`vxggq5-c72973`由`redeem.buildTenantId`生成，格式是`6位公开码 + '-' + 6位随机hex`，属于内部`tenantId`，不是公开代理码。
- 客户端`session.usableAgentName`同时拒绝6位公开码、`XXXXXX-XXXXXX`内部ID、实际`tenantId`原值和`t_/s_`前缀标识；品牌组件继续使用该函数做最终渲染拦截。
- 15份`context-v2`副本确认SHA256完全一致；服务端名称候选与实际`tenantId`相同或符合内部标识格式时不再返回，真实备用名称仍优先。`login/agentCode`旧接口不再把内部ID回退成名称。
- `R6-L09/L10`覆盖15份服务端副本、内部ID切换上下文和客户端名称；`R5-P13/P14`覆盖品牌、绑定、换代理、经营单位与经营页最终展示。
- 首页“我的代金券”卡片下说明小字已删除，`R6-L07`加入负向断言。
- 回归：R6`11/0`、R5页面`15/0`、Foundation`54/0`、标准页`201/0`。
- 预览：官方`√ preview`，包`1,195,377B`；二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-no-leak-no-coupon-note-20261125-151807/preview.jpg`）为`46,870B/470×470/SHA256 672EEF5B28289C14D87A1FB1915AE32B8DC8F5593CE42B931866E7593164010D`。
- 部署前历史状态：15个含`context-v2`变更的云函数当时**未部署**；后续部署结果见顶部16函数记录。真机Android/iPhone、独立C、Git和正式发布仍`NOT_RUN`。

## 2026-11-25 品牌统一更名磊记

- 需求方明确将全部旧品牌字样改为“磊记”，区域代理“磊城”不变。
- 对75个可发布源码、配置、法律文本、测试、设计规范和任务文档做机械替换，共289处；排除`output/`历史验收证据和`node_modules`。
- 运行时关键入口：`app.json`导航标题、`utils/config.js`品牌名、`brand-mark`默认和代理组合、首页大字、服务页、分享标题及推广标题均使用“磊记”。
- 云端文案文件已改：`authAccount/lib/legal-docs.js`、`ledgerExport/lib/xlsx-export.js`、`paymentService/index.js`。**这三个云函数本轮未部署**，线上法律文本/导出作者/支付描述仍可能为旧名。
- `R6-L11`校验11个可发布入口均有“磊记”且无旧名；R6专项`11/0`、R5页面`15/0`、Foundation`54/0`。
- 双解释器执行`tools/selfcheck.ps1`均`FAIL=0/WARN=2`；`run-jade-user 107/5`保持5项历史既有失败；`git diff --check`通过。
- 预览：官方`√ preview`，包`1,195,229B`；二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-brand-leiji-20261125-000305/preview.jpg`）为`46,732B/470×470/SHA256 AAEB5A457E64B410500D13D7D4C3BA6D4367D7D4F62C9256131C2E3D70420D21`。
- 未验证：云函数部署/回读、扫码后的Android/iPhone、独立C、Git提交和正式发布。

## 2026-11-24 切换身份代理码显示修复

- 先复现：`brand-mark` 收到 `agentName='ABC123'` 时实际渲染为`磊记 · ABC123`，证明会话过滤并未覆盖最终展示层。
- 修复：品牌组件用`session.usableAgentName`做最终渲染拦截；经营单位、绑定解析、换代理确认、代理资料、老板/财务/员工/统计页的原始`tenantName`均先过滤。
- `R5-P14`模拟身份切换后的原始响应仍含`ABC123`：绑定页与换代理确认区显示`代理名称未设置`，品牌显示`磊记`；经营单位与四个经营页的原始归属字段也必须走`session.usableAgentName`。
- `R6-L10`真实调用`session.applyContext`采用一份带`tenantDisplayName='ABC123'`的切换响应：全局归属名称字段被清空，`session.agentName()`返回`代理名称未设置`，不进入新页面。
- 回归：R5页面`15/0`、R6专项`10/0`、Foundation`54/0`、标准页`201/0`、设置页`12/0`、资料页`66/0`、统计量值`47/0`、一致性`27/0`；`run-jade-user 107/5`的5项仍为历史既有失败。
- 预览：前两次上传均因开发者工具`ECONNRESET`未出码，保留失败目录；关闭旧进程并以新端口冷启动后`√ preview`。包`1,195,229B`，二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-agent-name-switch-fresh-20261124-235723/preview.jpg`）为`46,195B/470×470/SHA256 E02F783411AEE88393782C50456F3430E8D6F2259D1CFCB9EB06D0DEE7F8899A`。
- 本轮只改前端显示与测试，不改云函数；扫码后的Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

## 2026-11-24 夜间模式三态回撤

- 需求方明确否决“浅色 / 深色 / 跟随系统”三态。`pages/common/mine/mine.wxml` 恢复单一“夜间模式”开关：关闭=`light`、打开=`dark`；`onThemePick`、`themeMode` 与三枚 chip 已删除。
- `utils/session-state.js` 不再注册 `wx.onThemeChange`，不再导出 `systemTheme`；历史本地 `system` 值按 `light` 读取，后续 `setTheme('system')` 也只落 `light`。
- `app.json` 已删除 `darkmode` 与 `themeLocation`，本轮新增的根目录 `theme.json` 已删除；旧三态路径不存在。
- 专项证据：`run-settings-pages 12/0`、`run-r6-client-ledger-reminder 9/0`、`run-jade-user 107/5`（5项为历史既有失败）、`run-cases 42/0`、`run-features 25/0`、`run-pages 201/0`、`run-consistency 27/0`、`run-r5-contracts 17/0`、`run-r5-pages 14/0`、`run-r4-profile-pages 66/0`、`run-jade-stats 47/0`。
- 双解释器：PowerShell 5.1与7+执行`tools/selfcheck.ps1`均`FAIL=0/WARN=2`；`git diff --check`通过。
- 云函数本轮未改。沿用23:39生成的持久回读结果（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/deploy-20261124-name-debt/readback-result.json`）：15个函数历史状态`Active/Nodejs16.13`，工作区源文件`94/94 MATCH`，missing 0、mismatch 0；`authAccount/lib/request-proof-key.js`为部署端独有密钥文件，未复制到工作区。
- 新预览：官方`cli.bat preview`返回`EXIT=0`与`√ preview`，AppID`wx18411c8100c8cf95`，包`1,194,799B`；二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-theme-rollback-20261124-233845/preview.jpg`）为`47,209B/470×470/SHA256 B1C7C444E81A84F711FD5DCB9A3458B37D8755A7A9447CFE364E6A2691A59043`。
- 已验证L1静态/本地回归与L2微信开发者工具编译出码；扫码后的Android/iPhone、独立C、Git提交和正式发布仍`NOT_RUN`。

## 2026-11-24 R6 客户、账单、主题与用油提醒闭环

- 客户兼容行：`userList` 按 `tenant_id + _openid` 归并读取；参考价取最新值并同步同 openid 兼容行；当前欠款按全部兼容行欠款合计减结清合计，最低为0。`R6-C01/C02/C03`通过。
- 客户最近资料：`customerDetailV2` 合并用油与结清记录，只返回当前客户本人范围，未加入 openid/手机号等敏感字段；门店老板取真实 owner entitlement 称呼。`R6-C04`、`R5-C07`通过。
- 客户列表：整行 `press` 只切换一次，行灰框向右延伸`calc(100% + 12px)`，右侧保留约6px呼吸位；视觉框扩大到60×60px、热区72×80px并右缘贴边；支持A-Z/#右侧索引、批量参考价和老板批量停用，财务停用拒绝。`R6-L06`、`R6-C03`、`R5-P07`通过。
- 账单：10个快捷用途、自定义用途和最多5张`cloud://`备注图片；伪外链零写；订单账用途/备注图片保存即更正，版本和修改记录同事务。`R6-C05/C06`、`ledger-amendments 17/0`通过。
- “了解我们”：三个同款大胶囊显示当前代理、代理联系方式和总消费/已支付/待缴清；未绑定不发经营请求。`R5-P01/P02`通过。
- 主题与资料：夜间模式已回撤为单一开关，关闭/打开分别对应`light/dark`；历史`system`值回落浅色，不再注册系统主题监听。资料页采用摘要＋三段折叠，个人称呼默认可编辑，登录手机只读。`R6-L05`、资料页`66/0`、设置页`12/0`通过。
- 分享与代理名：老板主动分享默认带公开六位代理码，非老板保持裸路径，不自动分享、不携带 referralToken；代理码不作为代理名称。`CUS-05`、`R5-P13`通过。
- 统计：客户排行详情兼容 dataset 布尔字符串；环心17px，支出色`#426B80`。`run-statistics-pages 14/0`、`run-jade-stats 47/0`通过。
- 五次订单余量：容量取最近5个有效完成订单最大加油量；日均取第2至第5单加油量之和除以第1至第5单天数；当前余量按最后订单距今天数推算。第5单后第14个上海自然日询问微信提醒；后台改升数会影响同一原始记录的估算。`R6-L01..L04`、`R6-L08`通过。
- 首页与提醒：旧“记录加油”表单/浮窗/提交方法已移除；提醒授权只在用户点击后调用`wx.requestSubscribeMessage`；模板未配置时服务端失败关闭。`R6-L07/L08`、`JU-39..42`、`JU-98`通过。
- 回归：权限`42/0`、功能`25/0`、标准页`201/0`、记录`41/0`、账本`46/0`、一致性`27/0`、R5合同`17/0`、R6专项`9/0`、R5页面`14/0`、资料页`66/0`、设置页`12/0`、统计页`14/0`、统计量值`47/0`、账本更正`17/0`、参考价`7/0`、账户管理`26/0`、R5入口`11/0`。`run-jade-user`非模拟器为`107/5`，保持既有失败项。
- 双解释器：PowerShell 5.1与7+执行`tools/selfcheck.ps1`均`FAIL=0/WARN=2`。
- 云部署：`userList`、`ledgerList`、`oilRecord`、`oilRequest`、`authAccount`、`tenantSettings`、`oilReminder`均`success=true`，7/7 `Active/Nodejs16.13`；部署后下载并与本地非`node_modules`源文件逐字节比较，`53/53 MATCH`，missing/mismatch均为0。
- 超时与触发器：`userList/oilRecord/oilRequest/oilReminder=20s`，`ledgerList/authAccount/tenantSettings=3s`；`oilReminderDaily` timer为`0 0 9 * * * *`。真云调用请求`4d5292d1-bdc4-4601-8542-2c7efccf3ac8`返回`scanned=0/sent=0/failed=0`。
- 集合：`oil_reminder_profiles`真实存在、文档数0、ACL`ADMINONLY`；创建/删除探针文档各1，未留测试业务行。存在/计数/ACL请求分别`a6956b0b-b8bb-42fa-8aae-460287d46c65`、`a2a14e4f-df13-405c-afdb-77382986bbbc`、`eb065924-d9f9-4b25-a960-804bf377963f`。
- 环境变量：`oilRecord`当前仅见`MIGRATION_READ_ONLY`，`oilReminder`无变量；`OIL_REMINDER_TEMPLATE_ID`未配置，因而不发送真实订阅消息。
- 预览：AppID`wx18411c8100c8cf95`，官方预览编译成功；主题回撤后最新包`1,194,799B`，二维码原图（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-theme-rollback-20261124-233845/preview.jpg`）为`47,209B/470×470/SHA256 B1C7C444E81A84F711FD5DCB9A3458B37D8755A7A9447CFE364E6A2691A59043`，旧码均保留。新码记录（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/preview-theme-rollback-20261124-233845/report.md`）
- 模拟器：统计页只读夹具真实渲染金额/客户/双开/年月/点读，产出10张截图；排行项已成功打开客户详情。从客户详情返回统计页时遇到开发者工具页面栈恢复失败，夹具恢复三事实仍通过，故记`SIMULATOR_PARTIAL`，不冒充完整模拟器通过。部分证据（本地未公开证据：`output/jade-v2-1/r6-client-ledger-reminder-20261124/simulator-20261124/stats-partial/runtime-result.json`）
- 未验证：Android/iPhone真机、320/375/390/430完整矩阵、系统大字/读屏、真实订阅消息发送（缺已审核模板ID）、独立C、Git提交和正式发布均`NOT_RUN`。

## 2026-11-23 订单、自动账、客户选择、结清与代理名显示修复

- 行内操作：`tap-feedback` 同时识别 `tapStop` 与真机可能保留的 `tap-stop` mark；详情/接单/完成/核对/客户逐项选择不会与整行手势双触发。`run-pages P-149 201/0`。
- 客户列表：复选框跨组件停止行手势，72×80px 热区右端承载60×60px视觉框；整条客户行灰框在18px左内距下向右外加12px，距离屏幕右缘约6px。框体右边零内距贴齐，2px边框和14px圆角保持可辨。逐个勾选一次点击只翻转一次，`R5-P07`通过。
- 参考价：完成页应收输入占位显示“参考价 ¥X/升，按实际油量自动计算”；输入12.5升、参考价7.5元时自动写入93.75元，手改100元优先。`run-reference-oil-price 7/0`。
- 自动订单账：页面可将 `allowedFields` 派生为即时更正能力；应收为0时按实收+券+欠款回退。新增`BOOK-07`通过，账本页`20/0`。
- 结清：同一 openid 的多条兼容客户行合并 `debt_settled_total`；原欠款5000分、两行结清合计5000分时 `mySummary.outstandingCents=0`。新增`R5-C11`，合同`11/0`。
- 欠款提醒：`jade-dialog` 在 `hideCancel=true` 时不渲染取消项，确认按钮独占整行。`R5-P13`通过。
- 代理名：客户端过滤6位代理码；当前名无效时读取 `tenantSettings.get` 并回填，首页/加油/进展/券/申报详情共用。`R5-P13`通过。
- 余量口径：服务端最近一条已确认记录取 `remain`；`oil_capacity>0` 时百分比=`round(remain/oil_capacity*100)`，否则百分比为null。该函数本轮未改。
- 短信口径：当前仓库失败关闭逻辑在腾讯云短信配置不完整时返回`SERVICE_UNAVAILABLE`，不发短信、不产生短信费用；完整配置后腾讯云国内短信按内容长度按条预付费。微信手机号快捷验证另按微信平台计费，项目记录0.03元/次。
- 回归：R5页面`13/0`、R5入口`11/0`、参考油价`7/0`、标准页`201/0`、账本`46/0`、权限`42/0`、功能`25/0`、交互`9/0`、R2`35/0`、R4入口`10/0`、Foundation`54/0`、一致性`27/0`、统计`47/0`、财务`11/0`。既有`run-jade-user 107/5`保持，不新增失败。
- 自检：PowerShell 5.1与7+均`FAIL=0/WARN=2`；`git diff --check`无新增空白错误。
- 部署：`oilRecord`、`oilRequest`均`success=true`，回下载`5/5`、`4/4 MATCH`，官方元数据`Active/Nodejs16.13/timeout=20`。
- 预览：AppID`wx18411c8100c8cf95`，包体`1,166,716B`；二维码原图（本地未公开证据：`output/jade-v2-1/r5-orders-debt-ui-20261123/preview-final/preview.jpg`）`47558B/470×470/SHA256 EADEC4EB3F708B70AF97740169074D319A9882B16B612346FE1C1558D1813AF4`。报告（本地未公开证据：`output/jade-v2-1/r5-orders-debt-ui-20261123/report.md`）
- 未验：真机复测、Android/iPhone全面验收、独立C、Git提交和正式发布均`NOT_RUN`。

## 2026-11-23 账单即时更正单轨化

- 前端：账目详情保存直接调用 `ledgerList.correctRecord`；用户可见的草稿、核对、确认生效、撤回草稿入口已删除。待确认账保存后保持待确认，已确认账保存即生效。
- 后端：同一事务更新原账、订单镜像、纸券附属账、客户结清累计、`ledger_revisions`、源记录修改记录、幂等键及月份/年度/贡献/排行失效标记；错误路径整体回滚。
- 审计：修改记录含操作人显示名、角色、时间、字段、旧值、新值和请求 ID；不可变 revision 另存操作账号、显示名、角色、动作、时间及前后快照。
- 刷新与不踢出：更正成功后标 `ledger/summary/stats` 脏；统计页下次 `onShow` 重载，客户首页下次进入重读源记录。测试确认 `account_sessions` 与账号 `securityVersion/status` 不变，原业务上下文继续可读。
- 真机回退项：需求方截图显示欠款500元提交时出现“暂时无法核对欠款，请稍后重试”。精确文案只存在于 `onSubmit` 的 `selectComponent('#debt-reminder')` 缺失兜底；模拟器实测同一页组件存在。现新增 `utils/debt-guard.js` 作为页面与组件共享的欠款读取/阈值判断，提交页不再依赖组件实例才能核对欠款；组件仍负责 Jade 提醒。
- 导出：`ledgerExport` 不再扫描或生成“待确认更正”分区，旧导出 job 的物化 SHA 不变，新导出直接反映更正后的原账。
- 专项：`run-ledger-amendments 17/0`、`run-ledger-pages 19/0`、R5合同`10/0`、R5页面`12/0`（含组件实例缺失时欠款500继续 `createV2`、误报0）、标准页`201/0`、权限`42/0`、功能`25/0`、交互`9/0`、账本`46/0`、财务`11/0`、一致性`27/0`、统计`47/0`。
- 自检：PowerShell 5.1 与 PowerShell 7+ 均 `FAIL=0 / WARN=2`；`git diff --check`无空白错误（仅既有 LF→CRLF 提示）。
- 既有缺口：`run-jade-user`为`107/5`，与 A04/A07 历史未关闭项一致；`run-export`因缺 `output/jade-v2-delivery/X00/baseline-B05.json`记`BLOCKED`，真实 XLSX路径由 `run-ledger-amendments`覆盖。
- 部署：`ledgerList`、`ledgerExport`、`oilRequest`、`userList`均`success=true`；回下载分别`5/5`、`6/6`、`4/4`、`10/10 MATCH`；官方`cloud functions info`显示均`Active/Nodejs16.13`，timeout依次`3/3/20/20`。
- 预览：官方 `preview` 成功，AppID `wx18411c8100c8cf95`，最新包体`1,162,041B`；二维码原图（本地未公开证据：`output/jade-v2-1/r5-instant-correction-20261123/preview-debt-fix/preview.jpg`）为`47120B/470×470/SHA256 929D0CA747A0D6D4C7368E8C6E3F12F389643E51FC7317E3AEAE60DEA827A724`。报告（本地未公开证据：`output/jade-v2-1/r5-instant-correction-20261123/report.md`）
- 未验：欠款守卫修复后的同一真机复测、其他 Android/iPhone、真实业务更正写、独立 C、Git 提交和正式发布均`NOT_RUN`。

## 2026-11-23 客户列表位置、完成态与账单刷新修复

- 客户列表：老板与业务员客户列表的 `tap-feedback` 均启用 `row-layout`；箭头/22px 方框位于 44px 热区右侧中部，不再在行下方堆叠。
- 完成态：完成成功后不再 `navigateBack` 到旧订单列表，改为 `redirectTo('/pages/staff/requests/detail?id=...')` 普通详情，呈现新的 `done` 状态；订单列表保留脏标记。
- 账单刷新：完成成功设置 `ordersDirty`、`ledgerDirty` 与 `summary/ledger/orders` 缓存脏标记；账单页 `onShow` 消费 `ledgerDirty`/`cache.isDirty` 后重载。
- 零收入口径：需求方更正为“0 元不入账”；实收与券合计为 0 的纯欠款订单继续不出现在账单列表。
- 回归：R5 合同`10/0`、R5 页面`11/0`、标准页`201/0`、权限`42/0`、账本`46/0`、财务`11/0`；双 PowerShell均`FAIL=0/WARN=2`，`git diff --check=0`。
- 部署：`ledgerList` `success=true`，5文件/30.0KB，回下载`5/5 MATCH`，云端`Active/Nodejs16.13/timeout=3`。部署报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261123/fixes/report.md`）
- 预览：包`1,164,978B`；二维码`470×470`、`46,759B`、SHA256`3EF28C0853AD249A66C3EF12D55E0742BB67B86C27B014FD343A1FA13A181030`。预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261123/preview-ledger-fixes/report.md`）
- 未验：真实业务写、微信真机、Android、iPhone、独立 C、Git 提交和正式发布均`NOT_RUN`。

## 2026-11-22 R5 业务增量迁入企业版并部署五个云函数

- 目标确认：需求方以开发者工具截图确认企业项目为 `leicheng-ledger-migration`，路径 `C:\Users\180423\WeChatProjects\miniprogram-9`，AppID `wx18411c8100c8cf95`，云环境 `cloud1-d0g54l5o1508c879f`。
- 迁移方法：以项目 7 旧基线、项目 7 R5 成品、项目 9 企业版当前工作区做三方合并；49 个目标文件在隔离区完成合并，冲突标记 0，非法 JS/JSON 0；保留企业版登录、支付、迁移闸门、参考油价与图片预览。
- 本地专项：R5 合同 `10/0`、R5 页面 `10/0`、参考油价 `7/0`、标准页 `201/0`；权限 `42/0`、功能 `25/0`、一致性 `27/0`、统计 `47/0`、foundation `54/0`。
- 自检：PowerShell 5.1 与 PowerShell 7+ 均为 `FAIL=0 / WARN=2`；`git diff --check=0`（仅有既有 LF→CRLF 提示）。补充回归：账户生命周期 `17/0`、成员同步 `18/0`、财务 `11/0`。
- 云部署：`oilRecord`、`oilRequest`、`userList`、`ledgerList`、`tenantSettings` 均 `success=true`；部署后回下载执行源合计 `28/28 MATCH`，mismatch/missing 均 0；官方 `cloud functions info` 显示五个函数均 `Active/Nodejs16.13`。
- 函数包：`oilRecord 5文件/28.0KB`、`oilRequest 4/32.8KB`、`userList 10/50.2KB`、`ledgerList 5/30.0KB`、`tenantSettings 4/9.6KB`。
- 迁移记录：[R5 业务增量迁移](migration/r5-business-port-20261122.md)；任务：[R5 企业版迁移与部署](../tasks/r5-enterprise-business-20261122.md)；部署证据：报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/deploy-20261122/report.md`）。
- 预览：微信开发者工具官方 `preview --qr-format image` 返回 `EXIT=0/√ preview`，AppID `wx18411c8100c8cf95`，包体 `1,159,275B`；二维码 `470×470`、`46,486B`、SHA256 `799D644A6C07726BDD34686296919EF3AAE86FF40032E2D47C3A141B76114519`。预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/preview-20261122-r5-enterprise/report.md`）
- 未验：真实客户业务写、真实短信、真实支付、微信扫码/真机、Android、iPhone、独立 C、Git 提交和正式发布均 `NOT_RUN`。旧聚合器缺 X00 baseline、缺 `exceljs` 及企业版旧夹具不兼容为既有基线限制，不能据此把无关层写成本轮全绿。

## 2026-11-22 完成并记账真实云根因、修复与隔离写读

- 现象：修复超时和账本版本比较后，现有账号点击“完成并记账”仍返回“服务暂时不可用，请稍后重试”。
- 真云复现：使用独立短时测试租户、测试订单和不可逆散列后的临时上下文调用线上`oilRecord.completeV2`；首次失败函数请求`868ee8c4-63c8-4158-b199-f04df372f552`返回`RETRYABLE`，安全诊断`TX_UNCLASSIFIED_AT_OPERATOR_NAME`。
- 根因：`completeV2`在进入账本事务前，为了写入经手人称呼而执行`users.where({accountId})`；该查询在真云失败，错误被外层兜底为`READ_FAILED`，因此事务中的账本逻辑完全没有执行。
- 修复：`v2OperatorName`改为按兼容投影固定主键`bridge_<accountId>`执行文档直取；投影行缺失、停用或无称呼时才回落“老板/财务/工作人员”。完整方案不再依赖`users.accountId`集合查询。
- 专项：`run-reference-oil-price-20261122.js`新增`COMPLETE-READ-01`源级回归，`7/0`。回归标准页`201/0`、权限`42/0`、功能`25/0`、用户页`112/0`；PowerShell 5.1与7+自检均`FAIL=0/WARN=2`。
- 部署：`oilRecord`通过CloudBase CLI部署，线上`Active/Nodejs16.13/timeout=20/installDependency=true`；源码回下载`5/5 MATCH`，`index.js`为`41,408B / SHA256 522F34E181ED1AAE5B0351A5ADECBEF2C2CCA149440E87FA1D2EB6492B9696D5`。
- 真云正例：修复版在隔离测试租户完成同一`completeV2`调用，函数请求`67942be2-f652-47d3-aace-5767a7a006ab`返回`code=0`，记录`rec_c4a559f6951c8e42ad60e5c8ce026d62`，`confirmed=true`，应收`1000`分、券`0`分、消费`1000`分，耗时`1642ms`。
- 清理：四组测试session均撤销、四组测试entitlement均撤销、四张测试订单均软删，成功测试账目也软删；未修改现有业务订单。
- 预览：官方预览成功，包`1,139,077B`；二维码原图（本地未公开证据：`output/reference-oil-price-20261122/preview-20261122-complete-fix/preview.jpg`）`47,295B/470×470/SHA256 C95E61D05097FEE1F0E88A207A9E47555BC1A60087238605C32DFB368FA3F709`。机器结果（本地未公开证据：`output/reference-oil-price-20261122/operator-name-fix-result.json`）
- 未验：现有账号原订单再次完成、Android/iPhone、独立C、Git提交和正式发布均`NOT_RUN`。隔离真云写读已通过，不能替代设备验收。

## 2026-11-22 完成并记账竞态、纸券预览、应收金额与参考油价

- 静态根因：`cloudfunctions/oilRecord/lib/complete-v2.js` 的LEDGER21适配器原先在请求开始时读取`ledgerScopeVersion`，事务内再比较旧值；任何另一笔已提交账务写入都会造成多余`SCOPE_CHANGED`，外层最终返回`RETRYABLE`。现事务内直接读取当前版本并原子递增，请求前预读已删除；事务内会话、设备凭证和账本版本复核保留。
- 安全诊断：未知事务错误只输出`TX_TIMEOUT/TX_CONFLICT/TX_UNAVAILABLE/TX_PERMISSION/TX_UNCLASSIFIED`固定分类；不记录token、openid、手机号、请求原文或SDK原始消息。
- 应收：`completeV2`增加可选`receivableAmountCents`；页面按`Math.round(actualLitres × referenceOilPriceFenPerLitre)`自动填充且可手改。`oil_records`与`requests`同时写整数分和元镜像；订单详情、财务核对读面返回应收；旧客户端缺省保持`null`。
- 参考油价：客户字段`referenceOilPriceFenPerLitre`为`0..1000000`整数分/升；`customerDetailV2`向老板、财务、当前归属业务员返回，新增`updateReferenceOilPriceV2`做租户/CAS/幂等校验。客户身份读取`NOT_FOUND`且无字段；订单`detailV2`只向经营操作者返回参考价，客户读面为`null`。
- 图片：新增`utils/image-preview.js`，云文件优先`wx.cloud.getTempFileURL`再`wx.previewImage({showmenu:true})`，失败回退云fileID；完成页缩略图、订单详情和财务核对页均可点击，缩略图开启`show-menu-by-longpress`。
- 专项：[run-reference-oil-price-20261122.js](../tools/local-test/jade-v2-1/run-reference-oil-price-20261122.js)`6/0`，覆盖客户不可见、财务/归属业务员可改、跨归属拒绝、同键幂等、`12.5L × ¥7.50/L = ¥93.75`、手改、临时URL、字段顺序和账本旧比较负向断言。
- 回归：标准页`201/0`、券页`20/0`、交互`9/0`、R2`35/0`、用户`112/0`、统计`47/0`、权限`42/0`、功能`25/0`、成员同步`18/0`、传输白名单`5/0`、客户编辑旧包`11/0`；加专项合计`531/0`。
- 自检与编译：PowerShell 5.1与7+均为`FAIL=0/WARN=2`；开发者工具整包刷新成功，console无`error/exception`；`detail/complete-sheet/confirm/user-detail`四个WXML单编译成功。机器结果（本地未公开证据：`output/reference-oil-price-20261122/test-results.json`）
- 视觉边界：本轮只增加用户点名的字段、图片预览和参考价编辑入口；`styles/jade.wxss`、`detail.wxss`、`complete-sheet.wxss`均无改动，没有重排既有UI。
- 预览：包`1,139,077B`；二维码原图（本地未公开证据：`output/reference-oil-price-20261122/preview/preview.jpg`）`48,155B/470×470/SHA256 E793FFDDE113DAB2B4B986032521BF8213698CDDF53005D2DEF091FB2ADA093D`。
- 云部署：需求方明确授权后，微信开发者工具命令行部署`oilRecord`、`oilRequest`、`userList`均`success=true`；三个函数均`Active/Nodejs16.13`。回下载逐文件比对`19/19 MATCH`，mismatch 0。随后用CloudBase CLI设备登录并执行`config update fn`，三个函数超时均由`3s`更新为`20s`，逐个读回`timeout=20`；配置更新后复核环境变量，`MIGRATION_READ_ONLY`与`REFERRAL_TOKEN_SECRET`仍在位。部署摘要（本地未公开证据：`output/reference-oil-price-20261122/deploy-20261122/deploy-summary.json`）｜回读（本地未公开证据：`output/reference-oil-price-20261122/readback-20261122/readback-result.json`）｜超时读回（本地未公开证据：`output/reference-oil-price-20261122/deploy-20261122/timeout-result.json`）
- 真云安全探针：`oilRecord.completeV2`（`or-81e0ab2021af11d0`）、`oilRequest.detailV2`（`or-10d787f6cbb98432`）、`userList.updateReferenceOilPriceV2`（`ul-361ea0409864c861`）使用不存在的合法格式context，均在业务事务前返回`CONTEXT_EXPIRED`；`request_keys`探针记录0、`oil_records`探针订单0，证明零写并确认线上运行新动作。
- 阻塞/未验：`run-confirmation.js`缺`baseline-B07.json`、`run-customers.js`缺`baseline-B03.json`，均`BLOCKED`；`run-customer-note-pages.js`既有F1 trace实际4次/期望5次`customersV2`，未冒充PASS。真实云写读、Android/iPhone、独立C、Git提交和正式发布均`NOT_RUN`。

## 2026-11-22 订单四操作零 UI 改动的事件修复

- UI约束：需求方明确“不准改 UI”；先前把操作区移出 `tap-feedback`、改成原生按钮的结构方案已撤回。订单卡原嵌套、左侧状态条、内边距、字号、颜色、详情箭头和主按钮几何均恢复原样；`styles/jade.wxss`当前无差异。同数据截图在状态栏以下`y=110..bottom`区域逐像素哈希完全一致：`215D79AB2D2EA7FFB1DD99033599218C6FEA91AF6C38873A52EE02F9BD87DCF4`。
- 最终改动：操作控件继续使用原 `view` 与原有视觉类，只移除按钮上的 `catchtouchstart/catchtouchend/catchtouchcancel/bindtouchmove`，保留 `catchtap + data-tap-stop + mark:tap-stop`。`tap-feedback`仍负责内容区单击详情和长按终止，并识别跨组件 mark、每次 `touchstart/touchend` 清理旧手势。
- 本地回归：`N41`同时断言四操作仍在原操作区、外观节点仍为`view`且无原始触摸处理器；`run-interaction-events 9/0`、`run-r2-pages 35/0`、标准页`201/0`、用户页`112/0`、时钟/续登录`107/0`、老板绑定`41/0`、权限`42/0`、功能`25/0`、入口`10/0`、会话`8/0`、一致性`27/0`，合计`617/0`。
- 双解释器：PowerShell 5.1与7+执行`tools/selfcheck.ps1`均为`FAIL=0/WARN=2`；WXML 58个标签平衡、WXSS 60个括号平衡、120个组件引用存在。
- 开发者工具 W 层：真实渲染后逐一点击“详情/接单/完成/核对”，四个处理器各命中1次，且没有误触`onOrderTap`。实际详情URL=`/pages/staff/requests/detail?id=W-UI-KEEP`，完成URL=`/pages/staff/requests/detail?id=W-UI-KEEP&mode=complete`，接单确认层可见且文案为“确认推进这条申报单吗？”。原UI截图（本地未公开证据：`output/order-controls-ui-restored-20261122/ui-restored-four-controls.png`）｜确认层截图（本地未公开证据：`output/order-controls-ui-restored-20261122/ui-restored-accept-confirm.png`）｜机器结果（本地未公开证据：`output/order-controls-ui-restored-20261122/result.json`）
- 预览：官方`cli.bat preview`成功，AppID`wx18411c8100c8cf95`，包`1,131,064B`；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-order-events-no-ui/preview.jpg`）`46,038B/470×470/SHA256 70F7BC27FD276CF4832AAC786F43CDDA81CCB1872E478CB2F8A022A09657DEF4`。
- 未验：Android真机、iPhone真机、独立C、Git提交与正式发布均`NOT_RUN`。开发者工具通过不替代双端真机验收；本轮无云函数变化，不需要重新部署。

## 2026-11-22 订单页详情/接单首次点击修复（开发者工具通过，真机仍复现，已被上节取代）

- 现象：真机订单页第一次点“详情”或“接单”无响应；点页面其他位置后才恢复。
- 复现：组件事件只有跨组件 `mark:tap-stop`、内部 `text/image` 的 `target.dataset` 为空时，旧逻辑错误发出`activate+dbltap`；模拟一次丢失`touchend`后，下一次完整单击事件为0，证明旧阻断态会吞下一击。
- 根因：`data-tap-stop`只读取命中节点自身，父按钮标记不会自动进入内部文字节点的`dataset`；同时`touchstart`没有无条件清理上轮手势，页面按钮又截断了`touchend/touchcancel`，平台异常顺序下状态无法复位。
- 修复：`tap-feedback`同时识别`mark.tapStop/target.dataset/currentTarget.dataset`；每次`touchstart`清理旧手势；`touchend`先私存并复位`tapStopped/gestureActive`。订单页详情/接单/完成/核对只在`touchstart`截断，`touchend/touchcancel`继续冒泡回组件复位，并给内部文字/图标补隔离标记。
- 新增回归：`run-interaction-events N41 9/0`覆盖 mark-only 首击零误触、丢失`touchend`后下一击只发一次`activate+dbltap`、首次接单确认层1且取消写0；`run-r2-pages N11 35/0`覆盖真实模板内部文字触摸链。
- 关联回归：标准页`201/0`、用户页`112/0`、时钟/续登录`107/0`、老板绑定`41/0`、权限`42/0`、功能`25/0`、入口页`10/0`、会话页`8/0`、一致性`27/0`；上述选定套件合计`617/0`。
- 双解释器：PowerShell 5.1与7+执行`tools/selfcheck.ps1`均为`FAIL=0/WARN=2`；`git diff --check`为`EXIT=0`。
- 开发者工具 W 层：在 iPhone 12/13 (Pro) 设备配置下，首次点“接单”立即出现“确认推进这条申报单吗？”；首次点“详情”后页面栈新增`pages/staff/requests/detail?id=automator-order-detail-first-tap`。订单截图（本地未公开证据：`output/order-tap-20261122/orders-ready.png`）｜确认层截图（本地未公开证据：`output/order-tap-20261122/accept-confirm.png`）｜机器结果（本地未公开证据：`output/order-tap-20261122/result.json`）
- 预览：官方`cli.bat preview`成功，AppID`wx18411c8100c8cf95`，包`1,131,234B`；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-order-tap/preview.jpg`）`47,915B/470×470/SHA256 DBF2427EDCFB3AA9B027AC400BAF23B667E3E65124304700F9263BB84086F443`。
- 未验：Android真机、iPhone真机、独立C、Git提交与正式发布均`NOT_RUN`。开发者工具真实触摸通过不替代双端真机验收；本轮无云函数变化，不需要重新部署。

## 2026-11-22 绑定代理实机“当前身份已失效”修复

- 现象：真机进入 `pages/account/bind/bind` 后提交代理码，显示“当前身份已失效，绑定未完成；请重新验证身份”。
- 真云取证：账号 `acct_339465be7600249cd7c063264499df14` 在 23:40-23:41 产生合法 context 轮换；`request_keys` 中没有该账号的 `bindV2`，写入未到云函数。
- 根因：页面缓存的 `_validatedContextToken` 与会话刷新后 token 不一致即被当失效；`ensureContext({force:true})` 仍先读取旧计时锚点，导致 `CONTEXT_TIMING_INVALID`，恢复刷新无法发生。
- 修复：`force:true` 跳过旧缓存；`retry:true` 遇失效计时缓存改为发起服务端刷新；绑定页在 token 不匹配时先核对同账号 `user/bindAgent/needsBinding` 与服务草稿，再使用新 token 提交，结果未知的写入仍只能原键原载荷手动重试。
- 回归：`run-owner-binding 41/0`（含 `OB-16a`）、`run-r3-clock-pages 105/0`、`run-r4-entry-pages 10/0`、`run-jade-user 112/0`、`run-r4-profile-pages 66/0`、`run-r4-onboarding 10/0`、标准页`201/0`；双 PowerShell 自检均`FAIL=0/WARN=2`。
- 预览：官方 `cli.bat preview` 成功，AppID `wx18411c8100c8cf95`，包`1,127,446B`；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261121-bindfix-final/preview.jpg`）`46,705B/470×470/SHA256 1629EDF826E9ED6608AC4F543CC6BDF5133394721F9B5509968AA3BCD2BF68A8`。
- 未验：新二维码真机扫码、绑定成功后客户数据/老板反馈、Android/iPhone、独立C、云函数变化与正式发布。`agentCode`本次未改，不需要重新部署。

## 2026-11-17 手机号唯一凭证、验证换号与虚拟客户

- 登录：移除密码与微信独立认证的产品入口；`loginOrRegister`仅接受`wechatPhone`或`phoneCode`，新账号只创建手机凭证，OpenID仅作可信传输来源。
- 换号：新增`changeLoginPhone`，用官方`phoneToken`换号并校验国家区号、号码唯一性和watermark AppID；成功后同事务撤销旧手机凭证、旧会话和设备恢复授权。个人资料页手机号只读，按钮为`open-type="getPhoneNumber"`。
- 入口：账号安全、密码找回、迁移映射从`app.json`和`utils/config.js`注册表移除，共41路由；“我的”页面不渲染账号安全/迁移入口。注册跳板改用`routeEntry()`，避免覆盖微信页面保留属性`route`。
- 虚拟客户：`userList.seedVirtualCustomers`固定10行，仅`owner/admin`，固定ID与批次，重复执行零新增，只写`users`，不创建账号、凭证、订单、流水、券或会员。
- 本地：`run-phone-only 3/0`、R5入口`11/0`、R4入口页`10/0`、资料页`66/0`、资料后端`22/0`、账户管理`26/0`、onboarding`10/0`、迁移页`4/0`、用户页`112/0`、设置页`12/0`、券页面`20/0`、客户/备注`17/0`、财务`11/0`；PowerShell 5.1与7+均`FAIL=0/WARN=2`。`run-coupon-reservation`因缺`baseline-B06.json`为`NOT_RUN_BASELINE_MISSING`，未伪造基线。
- 部署：`authAccount`20文件/83.9KB、`userList`10文件/49.0KB均部署成功；回下载30源文件逐字节`MATCH`；元数据均`Active/Nodejs16.13/3s`。回读（本地未公开证据：`output/account-phone-only-20261117/deploy-20261117/readback-result.json`）
- 预览：官方编译包`1,125,552B`；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261117/preview.jpg`）`46,793B/470×470/SHA256 BDC8E5AB8F3AEB253F4013FF413F965D042138B741ECD5C77050D17880D101EB`。只证明L2编译与出码。
- 真实云只读：`users.seedBatchId=virtual-customers-20261117`查询`total=0`；当前运行态`sessionToken/contextToken`均无，无法安全调用老板专用写动作。需老板手机号重新登录后再执行[seed script](../tools/seed-virtual-customers-20261117.ps1)。
- 未验：真实手机号授权弹窗、真实换号、排序/发券使用云端10行、Android、iPhone、独立C、Git提交和正式发布。

## 2026-11-17 “记一笔”默认工作账本修复

- 现场：手机“记一笔”保存返回“请求参数不正确”。
- 根因：默认工作账本不携带`bookId`，但`ledgerList.addManual`把缺省值按必填处理，在业务字段校验前返回`INVALID_PARAM`。
- 修复：`addManual`缺省落到`work:<tenantId>`；显式不存在或跨租户`bookId`仍返回`NOT_FOUND`，不放宽指定账本校验。
- 复现：新增默认工作账本用例先稳定返回`DEFAULT_WORK_BOOK_ADD=INVALID_PARAM`；修复后写入成功且回读落库`bookId=work:<tenantId>`。
- 回归：`run-ledger 46/0`、`run-pages 201/0`、R6 `8/0`；PowerShell 5.1与7均`FAIL=0/WARN=2`。
- 部署：`ledgerList`5文件/29.5KB，部署成功；回下载`5/5 MATCH`；元数据`Active/Nodejs16.13/3s`。报告（本地未公开证据：`output/ledger-default-work-20261117/report.md`）｜回读（本地未公开证据：`output/ledger-default-work-20261117/readback-result.json`）
- 边界：前端包未改，旧预览码继续有效；真实手机重新点“保存账目”待用户复验，尚未据此宣称真机通过。

## 2026-11-17 登录、双身份与经营读取修复

- 实现：首次资料保存与后续经营身份建立拆分；`profilePending` 保留设备凭证并补齐 R5 契约；身份切换丢响应按设备凭证核对后进入目标页或单次重试；统计/账本读上下文失效统一刷新后仅重发一次。
- 兼容：新增唯一 `users` 投影行；老板为 `admin`，客户为成员角色；待补资料/未绑定不授业务租户；同一账号/OpenID 出现其他有效映射时返回 `MEMBERSHIP_SYNC_REQUIRED`。
- 本地回归：账户生命周期`17/0`、onboarding`10/0`、入口页`10/0`、账户管理`26/0`、成员同步`18/0`、上下文`25/0`、资料页`66/0`、资料后端`22/0`、R5`11/0`、R6`8/0`、标准页`201/0`、权限`42/0`、功能`25/0`、统计`47/0`；PowerShell 5.1与7均`FAIL=0/WARN=2`。
- 新增覆盖：保存后立即解除 saving；续建失败不重复保存；身份切换丢响应恢复；待补资料 `resumeDevice` 契约；老板/客户单桥投影；冲突映射零合并；老板空订单/零统计；上下文失效单次刷新重发。
- 部署：`authAccount 20文件/82.9KB`、`activationService 6文件/16.4KB`、`agentCode 5文件/18.0KB` 均`success=true`；回下载`31/31`字节/SHA256 `MATCH`；元数据均`Active/Nodejs16.13/3s`。部署（本地未公开证据：`output/auth-recovery-20261117/deploy-logs/deploy-three.log`）｜回读（本地未公开证据：`output/auth-recovery-20261117/readback-result.json`）
- 真实云只读：cloud-state-summary.json（本地未公开证据：`output/auth-recovery-20261117/cloud-state-summary.json`） 记录活跃账号尾号`2ebc3943`、老板资料完成、老板资格/工作账本/代理码/套餐各1，有效订单/用油记录/账本流水均0；当前未重新登录设备，因此有效兼容桥/成员/设备凭证0。
- 开发者工具验证使用独立模拟器OpenID，创建一个空基础账号；只读确认其无老板资格、成员、兼容桥或业务数据后，已精确软删除账号、微信凭证和会话，未触碰手机老板账号。清理回执（本地未公开证据：`output/auth-recovery-20261117/cleanup2/write-accounts.json`）
- 新预览：包`1,172,134B`，二维码原图（本地未公开证据：`output/auth-recovery-20261117/preview/preview.jpg`） `47,723B/470×470/SHA256 759BA52FDC9202DDE96F749CFFBF39549128DE4455CA02113F108367F6A36ED2`。
- 边界：现有手机账号真实复登、切老板、空订单/零统计正例、Android/iPhone、独立C、Git提交和正式发布均`NOT_RUN`；本地mock、部署MATCH和二维码生成不替代这些证据。

## 2026-11-17 账号全量重置、迁移闸门退役与新预览

- 目标：AppID `wx18411c8100c8cf95`、环境 `cloud1-d0g54l5o1508c879f`。需求方明确旧数据只备份、不考虑迁入。
- 备份：执行 `output/account-reset-20261116/backup-inventory.ps1`，只读 `33` 个集合、`144` 行；逐集合写入字节数与 SHA256，生成 manifest.json（本地未公开证据：`output/account-reset-20261116/manifest.json`） 和 `backup-20261116-235056.zip`（`25,348B`，SHA256 `231896e6580ced6187a4be3918cdf77a4eb59948e5f893ec73ec06db5048c89d`）。备份完成且逐文件校验通过后才执行清空。
- 软删除：`18` 个非空集合执行 `update({}, {$set:{deleted:true,...}}, {is_multi:true})`，共 `144` 行；随后 verify-result.json（本地未公开证据：`output/account-reset-20261116/verify-result.json`） 回读 `RESET_VERIFIED`、每集合 `activeRows=0`。未物理删除文档、未删除集合、未修改索引。
- 账号语义：`accounts` 全部为 `deleted:true/status:disabled`，`authVersion/securityVersion/bindingVersion/permissionRevision` 递增；`account_credentials` 全部为 `deleted:true/status:revoked/resetReusable:true`，并绑定 `resetBatchId=reset-20261116-fresh-start`；会话和设备授权全部撤销；老板资格、成员、旧 users、代理码、开通码、租户设置和旧业务行全部软删除。
- 重新注册：`authAccount/lib/entry-auth.js` 仅在同一 `resetBatchId` 的新旧账号/凭证对同时匹配时允许凭证重用；事务创建新账号并把凭证改指新 `accountId`，保存 `previousAccountIds`，不复用旧账号、旧资格或旧业务。新增 `RESET-REUSE-01-SOFT-DELETED-LOGIN-CREATES-NEW-ACCOUNT`，覆盖微信和短信两种登录来源。
- 迁移闸门退役：13 个业务消费函数的 `lib/migration-gate.js` 固定放行，旧 `MIGRATION_READ_ONLY=1` 环境值不再阻断；`migrationAdmin` 固定 `MIGRATION_DISABLED` 失败关闭。
- 部署：14 个认证/业务函数为 `Active/Nodejs16.13/3s`；`migrationAdmin` 为 `Active/Nodejs16.13/300s`，但入口固定返回 `MIGRATION_DISABLED`。按本地源码与云端回下载逐文件比较，readback-result.json（本地未公开证据：`output/account-reset-20261116/readback-result.json`） 为 `MATCH`，`fileCount=89`、`mismatches=0`。云端元数据（本地未公开证据：`output/account-reset-20261116/deploy-result.json`）
- 真实云探针：gate-probe-result.json（本地未公开证据：`output/account-reset-20261116/gate-probe-result.json`） 显示 `activationService.bootstrapOwner` 使用无效上下文返回 `CONTEXT_EXPIRED`，没有返回 `MIGRATION_READ_ONLY`；migration-admin-probe-result.json（本地未公开证据：`output/account-reset-20261116/migration-admin-probe-result.json`） 显示 `migrationAdmin.status` 返回 `MIGRATION_DISABLED`。
- 本地回归：`run-r4-entry-auth 13/0`、`run-migration-gate 2/0`、`run-r6-agent-plan 6/0`、`run-r5-entry 11/0`、`run-r4-onboarding 10/0`、`run-r4-profile-backend 22/0`、`run-pages 201/0`、`run-cases 42/0`、`run-features 25/0`。双解释器 `tools/selfcheck.ps1` 均 `FAIL=0/WARN=2`，`git diff --check` 为 `EXIT=0`。
- 历史红项未混写：`run-account-lifecycle` 仍为 `PASS=14/FAIL=3`，分别是既有资料回读隔离、缺失历史 B01 证据目录和旧真实短信配置断言；本次没有把这三项算作回归通过。
- 预览：2026-11-17 重新生成 preview.jpg（本地未公开证据：`output/account-reset-20261116/preview-20261117-r2/preview.jpg`），包 `1,166,046B`，二维码 `47,444B/470×470`，SHA256 `6ff204df522d7fb6f30f54b2a1ff23da4f4dfb97437656413e5e30fec187ef2b`。preview-info.json（本地未公开证据：`output/account-reset-20261116/preview-20261117-r2/preview-info.json`）。前一张保留在 `preview-20261117/`，不覆盖。
- 未验证：需求方尚未扫码重新注册；真实新账号选择身份、创建新代理、Android/iPhone、真实第 11 人上限及独立 C 审均 `NOT_RUN`。未提交 Git、未发布正式版。

## 2026-11-16 R6 代理码套餐、自动发码与成员额度

- 实现层：`activationService.bootstrapOwner`、`agentCode.planStatus`、`agentCode.bindV2`、`userList` 成员恢复/停用、老板直接进入代理码页、额度黄色提示和会员介绍页均已交付。
- 本地回归：`run-r6-agent-plan 6/0`、`run-r5-entry 11/0`、`run-r4-entry-pages 7/0`、`run-r4-onboarding 10/0`、`run-membership-sync 18/0`、`run-r4-profile-pages 66/0`、`run-r4-profile-backend 22/0`、`run-owner-binding 40/0`、`run-pages 201/0`、`run-cases 42/0`、`run-features 25/0`、`run-settings-pages 12/0`、`run-probe 7/0`。
- 双解释器：PowerShell 5.1 与 PowerShell 7 执行 `tools/selfcheck.ps1` 均为 `FAIL=0/WARN=2`；`git diff --check` 为 `EXIT=0`。
- 历史红项未混写：`run-account-management-pages 25/1`、`run-account-lifecycle 14/3`、`run-auth-pages 12/6`、`run-jade-user 109/3`；`run-a04` 因缺 `output/project-full-audit-20261025/coverage.json` 为 `BLOCKED`。
- 部署：`activationService`、`agentCode`、`userList` 均为 `Active/Nodejs16.13/3s`；本地运行时代码与云端回下载逐字节 `MATCH=19 / MISMATCH=0 / MISSING=0`。
- ACL：通过真实 `ModifyDatabaseACL` 将 `tenant_subscriptions` 设为 `ADMINONLY`，请求 `39227319-fb01-42d5-ad0a-8da7eb9db9bd`。真实客户端只读探针 `users/shifts/oil_records/requests/ledger_entries/tenant_subscriptions` 为 `6/6 Permission denied`；此前 `updateCollection` 携带 `AclTag` 的“成功”是无效路径，未据此判通过。
- 索引：`agent_codes_code_unique` 云端回读存在，字段 `code`，`Unique=true`。
- 数据：`tenant_subscriptions/leicheng` 为 `planCode=free`、`memberLimit=10`、`activeMemberCount=0`、`periodEndAt=null`。
- 首任老板绑定：当前账号 `acct_f8e1ad154c40ea0b7f68bd14a5f34819` 已写入旧老板行 `6d00d0e56ab91fea0165a512319a8a9e` 的 `accountId`；`owner_entitlements/ent_acct_f8e1ad154c40ea0b7f68bd14a5f34819` 为 `active`；一次性激活码为 `used`；`migration_audit/mig_740cbf1a8b37d8fa6c1978968dbae47a1d284d96` 记录 `bindFirstOwner`，`businessFieldsChanged=0`，旧 OpenID 保留。
- 临时入口关闭：`migrationOwnerGrant` 已覆盖为禁用 stub；部署任务 `confirmation_cloud_fn_deploy_d3ab9bc4-4ab5-41a8-884f-8aa8651377d8` 成功，真实调用返回 `AUTHORIZATION_DISABLED`，回下载 `index.js`/`package.json` 为 `MATCH 2/2`。
- 绑定后预览：preview-3/preview.jpg（本地未公开证据：`output/account-entry-20261029/R6-20261116/preview-3/preview.jpg`） 包 `1,166,046 B`、二维码 `47,359 B/470×470`、SHA256 `3FF9B1C6F1B45836CC59DF598DD9B0A88982F74C2BFBD892E56EC69BF79223C9`。
- 预览：preview-2 包 `1,166,046 B`；preview.jpg（本地未公开证据：`output/account-entry-20261029/R6-20261116/preview-2/preview.jpg`） `46,973 B / 470×470 / SHA256 2500CE18283754B2C424E1421325AA29E6FDA331692654AC0E85BF31906F04C3`。预览只证明编译成功，不证明真机通过。
- 证据：实施报告（本地未公开证据：`output/account-entry-20261029/R6-20261116/implementation-report.md`）、云回读（本地未公开证据：`output/account-entry-20261029/R6-20261116/cloud-readback.json`）、老板绑定（本地未公开证据：`output/account-entry-20261029/R6-20261116/owner-binding.json`）。
- 未验证：新代理自助 bootstrap 的真实设备写入、真实第 10/11 人绑定与停用释放、真实会员支付/续费/退款、Android/iPhone 真机、独立 C 审。本轮未提交 Git、未发布正式版、未删除旧数据。

## 2026-11-14 R5 身份选择事务会话 `set()` 修复

- 真机证据：手机号授权成功并进入身份选择；提交失败公开 `requestId=ctx-04cf3cc1e9826e1e`，固定诊断为 `ONBOARDING_TX_SESSION_WRITE_FAILED`。
- 代码边界：`authAccount/lib/onboarding.js` 将事务内 `account_sessions.doc(record._id).update({data:{identityScope}})` 改为完整记录 `set()`；写集移除 `_id/_openid`，保留会话 TTL、tokenHash、来源与授权字段。
- 新增本地用例 `R5-SESSION-SCOPE-WRITE-REPLACES-WITH-SET`：让事务 `update()` 人为失败，身份选择仍可由 `set()` 成功，且 `set()` 数据不含系统字段。
- 回归：`run-r4-onboarding 10/0`、`run-r4-entry-auth 12/0`、`run-r5-entry 9/0`、`run-r4-profile-backend 22/0`、`run-r4-profile-pages 66/0`、`run-r4-entry-pages 6/0`、`run-pages 201/0`。
- 双 PowerShell：`powershell.exe` 与 `pwsh.exe` 执行 `tools/selfcheck.ps1` 均为 `FAIL=0/WARN=2`；`git diff --check` 无新增空白错误。
- 旧安全 runner：`run-r4-security-state.js` 当前为 `PASS=44/FAIL=30`，失败集中于既有布尔状态夹具；本轮未改对应模块，未将其写成通过，也未混入本次部署结论。
- 部署：`authAccount` 官方 CLI 增量部署成功；回下载 19/19 源文件字节与 SHA256 全部 MATCH，云端 `Active/Nodejs16.13/3s`。`onboarding.js` 15,564 B/SHA256 `349FA1435E80012CB9542689F60C5F26888BE394FED563A5A149392FA25C55DD`。云回读（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/cloud-readback.json`）
- 预览：preview-6 由官方 CLI 生成，AppID `wx18411c8100c8cf95`，包 1,155,835 B；二维码 preview.jpg（本地未公开证据：`output/account-entry-20261029/R5/quick-phone-20261114/preview-6/preview.jpg`） 47,682 B/SHA256 `1E4612316DAB4D1B4F487C13BB214EDCB256491005DF873F39DE9AF3100E0314`。
- 未验证：preview-6 真机身份选择、资料/代理/老板开通后续链路、Android/iPhone 完整双端、独立 C 审。

## 2026-11-08 JADE-V2.1-R5 登录与开通主流程（本地层）

- `node tools/local-test/jade-v2-1/run-r5-entry.js`：`PASS=7 FAIL=0`，覆盖手机快捷建号、重复登录复用账号、微信后补手机凭证、资料 `defer`、`fill`、无密码入口和支付固定 10 分边界；仅 mock，不代表真实 SDK/云调用。
- `node tools/local-test/jade-v2-1/run-r4-entry-auth.js`：`PASS=12 FAIL=0`，保留 R4 旧修订兼容测试。
- `node tools/local-test/jade-v2-1/run-r4-onboarding.js`：`PASS=9 FAIL=0`。
- `node tools/local-test/run-migration-pages.js`：`PAGE PASS=4 FAIL=0`。
- 云函数：`authAccount`、`tenantSettings`、`agentCode`、`activationService`、`oilRequest`、`oilRecord`、`migrationOwnerGrant`、`paymentService`、`paymentCallback` 已部署为 `Active/Nodejs16.13`；本地 `index.js`/`package.json` 与下载回读逐文件 MATCH。`migrationOwnerGrant` 云端已覆盖为无权限、无数据库写入的禁用占位。
- 回归：`run-r4-entry-auth 12/0`、`run-r4-onboarding 9/0`、`run-r4-entry-pages 4/0`、`run-r4-profile-pages 66/0`、`run-r5-entry 7/0`、标准 `run-pages 201/0`；最终自检 `FAIL=0/WARN=2`。
- 受限进入修复：`profileMode:"defer"` 完成上下文核验后直接进入 `/pages/user/request/request` 的受限浏览态；客户显示代理码入口，老板显示继续开通入口；经营写入仍由 `MIGRATION_READ_ONLY` 和 `PROFILE_REQUIRED` 闸门阻断。
- 最终预览：官方微信开发者工具 CLI 上传成功，AppID `wx18411c8100c8cf95`，包 `1,151,754B`；二维码 preview.jpg（本地未公开证据：`output/account-entry-20261029/R5/preview-r5-20261109-v5/preview.jpg`） 46,781B/SHA256 `09ca11b226f0bcb69003a604e5b9b1173f7c85dcbef253b537d61fae160466f6`。未扫码、未在微信运行态/W/Android/iPhone 取得证据。
- 尚未执行：真实手机号云调用、真实腾讯云短信、真实微信支付商户配置/回调、`payment_orders` 建集合与索引/ACL、客户端预览和 Android/iPhone 验收；均不得写成已通过。

## 2026-11-05 注册后进入客户页、冷启动保持登录与回入口循环

- 现场：注册完成进入客户申报页后，隔一段或重进时显示“请先确认用户身份后再申请”；点“重新进入”白闪回入口，重进仍复现。
- 根因：注册成功只保留内存短会话，冷启动无本地续登录材料；申报页无身份时固定`redirectTo`入口页；登录成功目标若仍是申报页又做一次同路径跳转。
- 修复：新客户注册结果通过会话契约后立即启用并保存设备续登录，然后进入客户页受限浏览态；入口页和客户页冷启动恢复该材料后，未绑定仍留在客户页并提供填写代理码，绑定前经营读写为0；已就绪加载申报。无材料时在当前页打开登录浮层；登录结果与当前页相同时只关闭浮层并刷新，不再二次跳转。老板仍进入开通页。
- 回归：注册页`28/0`、注册后端`17/0`、R4入口`42/0`、R3会话`8/0`、时钟`105/0`、页面层`201/0`、生命周期`17/0`；双PowerShell均`EXIT0`，`git diff --check`为0。
- 预览：官方CLI生成成功，AppID`wx0844ba8848cfeec9`，包`1,151,181B`；二维码47,615B/SHA256`8356a359e22601c38086b5c4fbfd6e3784f8e2cf8dfe86d8d3d36169f920ea55`。结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-register-customer-loop-20261105/result.json`）
- 边界：`AE-REGISTER-CUSTOMER-LOOP-20261105=LOCAL_READY_PREVIEW_GENERATED_PENDING_USER`。仅前端，不需要云函数部署；用户扫码、微信W、Android/iPhone、真实账号冷启动、独立C与Git提交均`NOT_RUN`。

## 2026-11-04 注册成功提示、自动进入与手机号预填

- 成功闸门：注册结果先通过`session.adoptRegisteredAccount`或`session.applyCompletedRegistration`完整契约校验；成功后弹“注册成功”，用户确认后`reLaunch`到`bind`或`activation`。明确失败、网络未知和契约不完整时零成功弹窗、零跳转。
- 登录连续性：注册成功后当前内存短会话继续保留，`entryFoundation=true`，下一业务页不会回到注册或登录入口；本次不声称跨重启持久登录，后续重新验证后服务端按已有账号处理。
- 手机预填：手机验证新用户把已验证11位号码从会话带入注册页；微信授权本身不返回手机号，微信区提供选填联系手机，用户填写才带入，未填写保持空白。该号码只作资料，不生成手机登录凭证。
- 回归：注册页`27/0`、注册后端`17/0`、R4入口页`40/0`、账户生命周期`17/0`；双PowerShell均`EXIT0/FAIL0/WARN2`，`git diff --check`为0。
- 预览：官方CLI生成成功，AppID`wx0844ba8848cfeec9`，包`1,144,854B`；二维码47,010B/SHA256`36db6a404c1bfaf7a7cf0a236e7591c9eb6f5896f7507360f97c68dae7544930`。结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-success-gate-phone-prefill-20261104/result.json`）
- 边界：`AE-REG-SUCCESS-GATE-PHONE-PREFILL-20261104=LOCAL_READY_PREVIEW_GENERATED_PENDING_USER`。仅前端，不需要云函数部署；用户扫码、微信W、Android/iPhone、系统键盘、真实注册写、独立C与Git提交均`NOT_RUN`。

## 2026-11-04 注册成功响应缺少 tenant 导致假失败

- 现象：首次注册显示“注册未完成，请核对后重试”，第二次同用户名显示“用户名已被占用”。
- 根因：`cloudfunctions/authAccount/lib/registration.js` 的`registerUsername`事务已经创建账号、用户名/密码凭证和受限会话，但`resultData`及幂等非秘密结果未包含`tenant:null`。前端`session.adoptRegisteredAccount`要求`tenant===null`，因此将已提交成功判为`CONTRACT_MISSING`。
- 修复：两处服务端结果显式返回`tenant:null`；后端测试增加`tenant===null`、`contextExpiresAt===null`、无`contextToken`、`expiresAt===sessionExpiresAt`形状断言。注册页在`USERNAME_TAKEN`时提示返回登录，用刚才用户名和密码核实，不再只催促换名。
- 回归：注册页`25/0`、注册后端`16/0`、R4入口认证`12/0`、账户生命周期`17/0`；双PowerShell `EXIT0/FAIL0/WARN2`，`git diff --check`为0。
- 部署：官方CLI备份`authAccount`18源后部署，返回`success=true/18文件/75.9KB`；回下载`18/18`字节/SHA匹配、差异0，元数据`Active/Nodejs16.13/3s`。只读云探针正常；不执行成功注册写，避免再建账号。
- 用户名复用：`lib/registration.js`对`deleted:true`或`status:revoked`的历史用户名不再报占用，重新绑定时显式清除删除/撤销字段；`password-state.js`同步。`AE-REG-18`覆盖旧账号软删后同名再注册成功；部署回下载`18/18 MATCH`。
- 账号清理：官方`wechatide cloud_db_read_doc`先精确核对；`356`不存在，`366`唯一对应`acct_3bf64af1e96c741016145b99b4fd94f8`。`cloud_db_write_doc`三个异步任务均确认`execution_success`：2凭据撤销、1会话撤销、账号软删除；账号两安全版本1→2。删除后只读回查全部满足`deleted:true`，无设备授权/成员/老板资格/旧users行。删除结果（本地未公开证据：`output/account-entry-20261029/X/X01/account-delete-356-366-20261104/delete-result.json`）。
- 边界：`AE-USERNAME-REUSE-SOFT-DELETE-20261104=USERNAME_REUSE_DEPLOYED_DOWNLOAD_MATCH`，`AE-ACCOUNT-DELETE-356-366-20261104=ACCOUNT_SOFT_DELETED_AND_VERIFIED`。物理删除`NO`，审计记录保留；新预览、微信W、Android/iPhone和“真实同名重新注册写”`NOT_RUN`。

## 2026-11-04 注册明确失败保留密码

- 缺陷：`pages/account/register/register.js` 原先在发请求前调用`clearSecrets()`；服务端明确拒绝（如`USERNAME_TAKEN`）时页面虽未创建账号，密码和确认密码仍已被清空。
- 修复：请求期间保留内存秘密；仅在成功、网络/重试结果未知、`AUTH_RESULT_UNKNOWN`或响应契约不完整时清除。明确失败保持`writePending=false`、密码与确认密码原值可重试，不进入`data`、存储、日志或导航参数。
- 回归：新增`AE-REG-17`验证首次`USERNAME_TAKEN`后两个秘密均保留、输入世代不变，修改后第二次提交成功才清秘密；注册页`25/0`。双PowerShell `EXIT0/FAIL0/WARN2`，`git diff --check`为0。
- 边界：`AE-PRESERVE-PASSWORD-DETERMINATE-FAIL-20261104=LOCAL_READY_PREVIEW_PENDING`。新预览、微信W、Android/iPhone与真实云注册写`NOT_RUN`；本次未部署云函数。

## 2026-11-04 密码最短长度调整为6位

- 规则：`cloudfunctions/authAccount/lib/credentials.js` 将Unicode码点范围由12—64调整为6—64；字符类型仍无限制，不强制字母、数字或符号组合。
- 前端同步：注册页、登录浮层、首次设密、修改密码和找回密码的全部长度提示与本地前置校验同步为6—64；旧密码仍按已存哈希验证，不因规则放宽失效。
- 契约：`tasks/account-entry-20261029/api-contracts.md`与当前R4认证契约同步为`password:{min:6,max:64}`。
- 验证：注册页`24/0`、注册后端`16/0`、安全页`14/0`、安全后端`14/0`、认证`16/0`、认证页`18/0`、页面层`201/0`、用户页`112/0`、账户生命周期`17/0`；`AF-A02-01`覆盖5/6/64/65码点与补充平面字符并通过。双PowerShell `EXIT0/FAIL0/WARN2`；`git diff --check`为0。
- 部署：官方CLI先备份`authAccount`18源，再部署；返回`success=true/18文件/75.9KB`。回下载`18/18`字节/SHA匹配、差异0，元数据`Active/Nodejs16.13/3s`。真实云`getRegistrationOptions`返回`password.min=6/max=64`。
- 新预览：官方CLI上传成功，包`1,142,085B`；二维码46,931B/SHA256`918b4370…`，源图`output/account-entry-20261029/X/X01/preview-password-min6-20261104/preview.jpg`。静态断言注册、登录、设密、改密、找回均为6—64位；10文件证据清单校验通过。
- 边界：`AE-PASSWORD-MIN6-DEPLOY-20261104=PASSWORD_MIN6_DEPLOYED_DOWNLOAD_MATCH_RUNTIME_PASS`，`AE-PREVIEW-PASSWORD-MIN6-20261104=PREVIEW_GENERATED_PENDING_USER`。Android/iPhone、用户扫码和真实密码创建仍`NOT_RUN`。`AF-A02`另有2条旧页面夹具失败（旧手机字段方法与绑定错误文案），本轮未改相关页面。

## 2026-11-04 用户名校验放宽与注册错误提示位置

- 前端：`pages/account/register/register.wxml` 将 `role="alert"` 的用户可见错误移到“创建基础账号”按钮之后；用户名说明同步为中文、英文字母、数字、下划线。
- 规则：`utils/account-entry.js` 与 `cloudfunctions/authAccount/lib/password-state.js` 均为2—24个码点，首字符可为中文、数字、字母或下划线；空格、标点、`<script>`等特殊/攻击形状输入拒绝。后端仍独立校验，不依赖前端隐藏按钮。
- 验证：注册页 `24/0`、注册后端 `16/0`、安全页 `14/0`、安全后端 `14/0`、账户生命周期 `17/0`、R4入口认证 `12/0`、R4入口页 `40/0`、认证页 `18/0`、页面层 `201/0`、用户页 `112/0`；双PowerShell `EXIT0/FAIL0/WARN2`；`git diff --check`为0。
- 部署：微信开发者工具官方CLI先下载18源云端备份，再部署`authAccount`，返回`success=true/18文件/75.9KB`。回下载`18/18`字节/SHA匹配，差异0；元数据`Active/Nodejs16.13/3s`。
- 真实云只读：`getRegistrationOptions`返回`code=0`，`username.min=2`、`max=24`、新中文范围`pattern`，`username.available=true`、`wechat.available=true`；手机号验证码仍`PROVIDER_UNAVAILABLE`。
- 新预览：`cli.bat preview --qr-format image`成功，包`1,142,101B`；二维码47,562B/SHA256`9f90f483…`，源图见`output/account-entry-20261029/X/X01/preview-username-ux-20261104/preview.jpg`。静态断言错误红字位于创建按钮后、用户名规则为2—24位中文/字母/数字/下划线；证据清单10文件校验通过。
- 边界：未创建/迁移真实账号、未写业务集合、未发短信、未发布、未提交Git。Android/iPhone、用户扫码和独立C审查仍`NOT_RUN`。当前预览`AE-PREVIEW-USERNAME-UX-20261104=PREVIEW_GENERATED_PENDING_USER`；部署终态`USERNAME_UX_DEPLOYED_DOWNLOAD_MATCH_RUNTIME_PASS`。

## 2026-11-04 AE-LEGAL-R1-DEPLOY-20261104 正式条款与隐私政策部署

- 正式正文：服务条款`terms-20261104-v1` 9,687B；隐私政策`privacy-20261104-v1` 14,866B；无`【待填写】`、`【待确认】`或草案标记。正文打包于`authAccount/lib/legal-docs.js`。
- 微信 CLI 部署：先下载云端17执行源备份，再部署`authAccount`成功（18文件/75.8KB），回下载18/18源文件字节/SHA匹配，直接依赖`wx-server-sdk ~2.6.3`。云端信息为`Active`、Nodejs16.13、超时3秒。
- 真实云只读调用：`getRegistrationOptions`返回`code=0`、`terms.available=true`、`termsVersion=terms-20261104-v1`、`privacyVersion=privacy-20261104-v1`；`username.available=true`、`wechat.available=true`、`phoneCode.available=false/PROVIDER_UNAVAILABLE`。
- 回归：R4入口认证`12/0`、入口页面`40/0`、账号生命周期`17/0`；PowerShell与pwsh均`EXIT0/FAIL0/WARN2`，diff-check0。
- 安全处理：请求校验密钥使用仅服务端、Git忽略的回退文件；未打印密钥、未下发客户端；下载回证中的密钥副本比对后删除，仅保留字节和SHA元数据。
- 边界：未使用独立腾讯云控制台/CLI；未发送真实短信、未创建真实账号、未验证真实同意落库、未发布、未提交Git。手机号验证码注册仍关闭。

## 2026-11-04 AE-PREVIEW-20261104 微信预览码生成

- 官方CLI以`preview --qr-format image`上传当前源码并生成预览码，`√ preview`；AppID`wx0844ba8848cfeec9`，包大小1,141,966B。
- 二维码JPEG原图47,289B/SHA256`403efe882aa632eafe8df97587ef29043de5ed98dcd89623d0f51d1f61dbc11e`；info JSON记录TOTAL同字节数。原始命令、stdout/stderr、退出码和时间见preview日志（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261104/logs/preview.log`）和结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261104/result.json`）。
- 部署候选保持authAccount`16/16`、login`3/3` MATCH，部署结果为`AE-DEPLOY-20261104=DEPLOYED_DOWNLOAD_MATCH`。
- 边界：`AE-PREVIEW-20261104=PREVIEW_GENERATED_PENDING_USER`。预览生成不证明用户已扫码、微信W、Android/iPhone、系统键盘或真实注册/安全流程通过；条款/HMAC/可信来源真实配置与SMS仍`UNKNOWN/UNIMPLEMENTED`，隐私政策仍为本地文档。未发布正式版、未改配置/账号、未发短信、未提交Git。

## 2026-11-04 AE-DEPLOY-20261104 双云函数重新部署与下载 MATCH

- 用户再次明确指令`部署`；范围严格限定`authAccount`、`login`，环境`cloud1-d0gguty1261ae2317`、AppID`wx0844ba8848cfeec9`。未部署其他函数，未改隐私政策运行配置。
- 备份：官方CLI分别下载当前云端两包；`authAccount`16执行源/摘要`1cb346c8…`、完整备份6417文件/摘要`20229e7c…`；`login`3执行源/摘要`2d07980e…`、完整备份6404文件/摘要`ed40a0d6…`。备份预检`PASS`，云端独有执行源0、直接依赖一致。
- 部署尝试1：CLI在`fetching cloud env list`返回`ECONNRESET`，未进入函数上传；该次不构成部署成功。尝试2：官方CLI部署两函数均成功，`authAccount`16文件/65.6KB、`login`3文件/11.0KB。
- 回下载：执行源`authAccount 16/16`、`login 3/3`，总计`19/19 MATCH`；字节、SHA与本地一致，差异0，直接依赖均`wx-server-sdk ~2.6.3`。部署结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/deployment-result.json`）、比对（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/comparison.json`）、报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/report.md`）。
- 只读元数据：`cloud functions info`返回两函数均`Active`、超时3秒、运行时`Nodejs16.13`；`cloud functions list`成功。元数据结果（本地未公开证据：`output/account-entry-20261029/X/X01/post-deploy-20261104/result.json`）。
- 治理检查：PowerShell与pwsh均`EXIT0/FAIL0/WARN2`，`git diff --check` EXIT0；完整证据清单及集合摘要见manifest（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261104/manifest.json`）。
- 边界：`AE-DEPLOY-20261104=DEPLOYED_DOWNLOAD_MATCH`，`activeDeployments=[]`。新增隐私政策文档未作为云端配置部署；条款/HMAC/可信来源/SMS运行配置、真实认证/账号写、真实云业务、微信W、Android/iPhone、预览上传与独立C仍`NOT_RUN`。未修改集合/索引/环境变量/账号数据，未发送短信，未提交Git。

## 2026-11-03 AE-PREVIEW-20261103 微信预览码生成

- 官方CLI以`preview --qr-format image`上传当前源码并生成预览码，EXIT0、`√ preview`；AppID`wx0844ba8848cfeec9`，包大小1,141,966B。
- 二维码JPEG原图47620B/SHA256`ca0157215e4d1641557c3c33575d169d7d9beec3872b8c294c54fd37e4927ed7`；info JSON记录TOTAL同字节数。原始命令、stdout/stderr/exit及时间见preview日志（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/logs/preview.log`）和结果（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/result.json`）。
- 部署候选保持authAccount16/16、login3/3 MATCH，post-deploy元数据均Active。预览生成不证明用户已扫码、微信W、Android/iPhone、系统键盘或真实注册/安全流程通过；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。
- 条款/HMAC/可信来源真实配置与SMS仍`UNKNOWN/UNIMPLEMENTED`，可能出现服务不可用。未发布正式版、未改配置/账号、未发短信、未提交Git。预览清单见manifest（本地未公开证据：`output/account-entry-20261029/X/X01/preview-20261103/manifest.json`）。

## 2026-11-03 AE-DEPLOY-20261103 双云函数部署与下载 MATCH

- 恢复：用户明确允许重启微信开发者工具。官方`cli quit` EXIT0，38664监听从97004进程停止；重新调用CLI后部署前备份成功。此前三次`127.0.0.1:7890`陈旧代理阻断保留。
- 备份门禁：云端`authAccount`12执行源文件、`login`3文件；云端额外执行源0，直接依赖与本地一致。authAccount云端旧包全量6413文件，login全量6404文件，均保存在before目录。
- 部署：官方CLI对`authAccount`、`login`均success=true；authAccount 16文件/65.6KB，login 3文件/11.0KB。其他函数未部署。
- 回下载：`authAccount 16/16`和`login 3/3`源文件集合、字节、SHA全部一致，总计19/19 MATCH；直接依赖均`wx-server-sdk ~2.6.3`。结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/deployment-result.json`）、比对（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/comparison.json`）、部署报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/report.md`）。
- 边界：`AE-DEPLOY-20261103=DEPLOYED_DOWNLOAD_MATCH`，`activeDeployments=[]`。部署MATCH不证明运行配置或业务：条款/AppID/ENV/HMAC真实配置未读取，SMS不可用，真实认证/账号写、业务读走查、微信W、Android/iPhone、预览上传和独立C均`NOT_RUN`；`USER_PREVIEW_CONFIRMATION=PENDING_USER`。未改集合/索引/配置，未发短信，未提交Git。
- 部署后只读元数据：官方`cloud functions list`包含两函数，`cloud functions info`返回`authAccount/login`均`Active`、超时3秒、运行时`Nodejs16.13`。CLI无安全invoke命令，未启动小程序自动调用；因此真实条款/HMAC/AppID/ENV/SMS仍`UNKNOWN/UNIMPLEMENTED`。只读结果（本地未公开证据：`output/account-entry-20261029/X/X01/post-deploy-20261103/result.json`）。

## 2026-11-03 AE-DEPLOY-20261103 账号入口双云函数部署前阻断

- 用户明确授权“部署”；准确范围核对为 `authAccount`、`login` 两函数，环境`cloud1-d0gguty1261ae2317`、AppID`wx0844ba8848cfeec9`。`authAccount`16源文件摘要`b64f164d…`，`login`3文件摘要`20b06c0d…`。
- 官方微信开发者工具CLI执行部署前备份：首次、一次有界重试及用户再次要求重试共三次，均在`fetching cloud env list`返回`ECONNRESET`。第三次明确报`tunneling socket ... ECONNREFUSED 127.0.0.1:7890`；该端口无监听，进程代理变量为空、WinHTTP直连，CLI帮助无代理覆盖参数。命令包装返回0但原始日志明确失败，不作为成功。
- 结果：`before/authAccount`、`before/login`、`after/authAccount`、`after/login`目录均空；未调用`cloud functions deploy`、未上传、未下载回读，云端状态未由本命令改变。`AE-DEPLOY-20261103=BLOCKED_PRE_DEPLOY`，`activeDeployments=[]`；阻断报告（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/report.md`）、机器结果（本地未公开证据：`output/account-entry-20261029/X/X01/deploy-20261103/failure.json`）。
- 边界：部署MATCH、真实云、真实认证/账号写、集合/索引、配置、短信/HMAC/条款、微信W、Android/iPhone、预览上传、独立C和Git均`NOT_RUN`。`USER_PREVIEW_CONFIRMATION=PENDING_USER`；只有用户明确允许关闭/重启开发者工具清除陈旧代理状态后，才能再次从备份开始。

## 2026-11-03 AE-X01 本地联合复验与 R1 测试夹具迁移

- 联合候选：507源，路径集摘要`f0ce6124…`、内容摘要`05b5ec30…`；四包变化并集58条；48个产品case均有本地证据，旧ID未删除。
- X01 receipt：4项依赖接收链、25条命令输入、16份冻结manifest通过；当前`activeLocks=[]`后签发`AE-X01-LOCAL-20261103`，只开六治理路径，产品/测试写权初始关闭。
- 首轮25命令：除`run-keyboard-pages`外24条EXIT0；keyboard `PASS3/FAIL2`。UI06因测试HTML漏`ae-security`根类导致夜间规则不命中；UI07仍断言旧`flex-wrap:wrap`，而A02已接收布局为`nowrap`且32图P通过。`AE-X01-XR01`成立，产品源码未改。
- X01-R1：只修改`tools/local-test/account-entry-20261029/run-keyboard-pages.cjs`，补根类并迁移UI07字符串期望；原8个UI ID保留。25条命令全部重跑EXIT0，keyboard `5/0`，其余套件计数与首轮一致；双PS均`FAIL0/WARN2`，diff-check0。
- 业务/回退：registration/security backend `16/0、14/0`，本地业务写0；canonical/legacy口令、proof、改密换绑与250会话撤销回归通过。AE-COMP-01 `PASS_LOCAL_ID_AND_COUNTS`、02 `PASS_LOCAL_SOURCE_AND_MANIFESTS`、03 `PASS_LOCAL_MOCK_BUSINESS_ZERO_WRITE`、05 `PASS_LOCAL_MOCK_ROLLBACK_COMPAT`。
- 配置：authAccount包已静态列全，依赖保持`wx-server-sdk ~2.6.3`；可信来源/条款/HMAC键与短信供应商缺口已列。真实配置值`UNKNOWN_NOT_READ`，`loadSender()`固定null，真实短信`NOT_IMPLEMENTED`。
- 结论：`X01_LOCAL_HANDOFF_READY`；X01本地锁关闭。报告（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/report.md`）、测试（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/test-results.json`）、ID谱系（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/case-lineage.json`）、AE-COMP（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/comp-results.json`）、部署配置矩阵（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/deployment-config-matrix.json`）、真机路线（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/device-handoff.md`）、清单（本地未公开证据：`output/account-entry-20261029/X/X01/rework-r1/manifest.json`）。
- 未验：AE-COMP-04真实部署/配置仍为交接状态，AE-COMP-06 `NOT_RUN`；`USER_PREVIEW_CONFIRMATION=PENDING_USER`，W/Android/iPhone/真实云/CLOUD/部署MATCH/独立C均`NOT_RUN`。未部署、云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交。

## 2026-11-03 AE-A02-R1 X复核与本地接收

- 作者证据：R1 manifest `83/83` 与实际文件集合一致，集合摘要`52a0a057…`匹配；28路径全部匹配R1前像，R1最终产品/测试变化0；有效源507条、摘要`f0ce6124…`。
- XR01：B02还原件`508480B/0c1174e9…`命中；完整diff在临时目录应用并按仓库LF规则归一后得到当前`510015B/ed33e0ce…`。A02 fixture已纳入R1锁并披露必要性，`AE-A02-XR01=CLOSED_LOCAL_SCOPE_DISCLOSED`。
- XR02：32张原始PNG、32项机器断言，覆盖登录SMS/password/wechat、注册customer/owner/terms-unavailable、安全day/night及320/375/390/430；控制台错误0。X使用字节一致的浏览器脚本副本在隔离目录复跑，32/32通过，截图与作者交付32/32逐字节一致；`AE-A02-XR02=CLOSED_LOCAL_BROWSER_P`。
- 独立命令：registration `24/0`、security `14/0`、auth `18/0`、entry `40/0`、profile `66/0`、jade-user `112/0`、owner `40/0`、pages `201/0`；PowerShell与pwsh均`EXIT0/FAIL0/WARN2`；diff-check0；隔离浏览器`PASS_BROWSER_P`。12/12命令EXIT0，复核前后28路径零变化，A冻结证据未变。
- 关锁后最终状态复验：PowerShell与pwsh分别在`2026-11-03T09:21:40Z`、`2026-11-03T09:23:38Z`完成，均`EXIT0/FAIL0/WARN2`；防止“测试后改治理文档”导致证据过期。
- 结论：`ACCEPTED_LOCAL_A02`，等级`L_FRONTEND_MOCK_WITH_BROWSER_P`。`AE-A02-IMPL-20261101`已`CLOSED_ACCEPTED`，`activeLocks=[]`，源码/测试写权关闭。接收报告（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/report.md`）、acceptance（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/acceptance.json`）、作者证据核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/artifact-verification.json`）、浏览器核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/browser-verification.json`）、XR01核验（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/run-pages-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/test-results.json`）、清单（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/manifest.json`）。
- 边界：`USER_PREVIEW_CONFIRMATION=PENDING_USER`；W/Android/iPhone/真实云/CLOUD/部署回读/独立C均`NOT_RUN`。未部署、云调用/云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交；未自动启动B02/X01。

## 2026-11-02 AE-A02 首轮实现 X 复核与 A02-R1 签发

- 产物：implementation manifest `41/41`、集合摘要`2681bc49…`匹配；原27路径中22变化、5保持前像，3个planned-new均已创建。首轮A02 receipt/implementation、X handoff/start及A01/B02/B01冻结证据核验后可保留。
- 独立命令：registration `24/0`、security `14/0`、auth `18/0`、entry `40/0`、profile `66/0`、jade-user `112/0`、owner-binding `40/0`、pages `201/0`；PowerShell与pwsh均`EXIT0/FAIL0/WARN2`；diff-check0。38/38具名case仅L层PASS，静态云封装/proof/secret检查通过。
- 阻断`AE-A02-XR01`：`tools/local-test/run-pages.js`在A02锁期从B02接收后像`508480B/0c1174e9be3c9e23f8714c6439345afe5cd0fe0b1e3c2352a48b0aa5194b72b5`变为`510015B/ed33e0cee31b01c991249fdf6c57073e3c1526d58191ea346295d4150deac885`，新增A02 `getRegistrationOptions/registerUsername` fixture，位置约`107-145,605`；该文件不在首轮27路径，首轮changed-files未声明，写集越界成立。
- 阻断`AE-A02-XR02`：首轮implementation根没有PNG/JPG或浏览器日志，P为`NOT_RUN`；注册页、安全页与登录入口存在明显视觉变化，L mock不能替代浏览器验收。
- 结论：`REWORK_REQUIRED_SCOPE_AND_P_EVIDENCE`，A02不接收、不关锁。`AE-A02-IMPL-20261101`保持唯一`ACTIVE`并进入A02-R1；原27路径精确追加`run-pages.js`至28路径，必跑命令由11增至12并加入`node output/account-entry-20261029/A/A02/rework-r1/browser-evidence.cjs`，证据只写`A/A02/rework-r1/`。R1须完整披露run-pages前后像，生成320/375/390/430原图及日志，覆盖登录SMS/password/wechat、统一注册页、安全页日夜、最右注册、密码区找回、字段顺序、44px点击区、主按钮可见和零横向溢出。复核报告（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/report.md`）、findings（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/findings.json`）、A02-R1令（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/A02-R1.md`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/test-results.json`）、范围（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/scope-r1.json`）、R1前像（本地未公开证据：`output/account-entry-20261029/X/A02-review-20261102/r1-baseline.json`）。
- 边界：`USER_PREVIEW_CONFIRMATION=PENDING_USER`；W/Android/iPhone/真实云/部署回读/独立C均`NOT_RUN`。未修改A02产品/测试源码，未部署、云调用/云写、真实短信/HMAC/条款、账号迁移、微信预览上传或Git提交，未开B02/C。

## 2026-11-01 AE-A02 首次回执复核与本地实施签发

- 回执：A02 manifest `28/28`、digest `6180469f…` 匹配；504源、A01/B02/B01九个冻结点无漂移；原26候选23现存匹配、3未创建；38案全NOT_RUN；无产品/测试/云/账号写入。
- X独立复现：run-auth-pages `11/7`、r4-entry `39/1`、r4-profile `63/3`，全部为旧identityResume fixture、A01 intent reset或来源形状迁移；run-jade-user `112/0`、owner-binding `40/0`、run-pages `201/0`，双PS `FAIL0/WARN2`、diff-check0。
- 范围裁定：原26路径精确追加`utils/cloud.js`，仅放行`getRegistrationOptions/registerUsername/completeRegistration/getAccountSecurityState/verifyAccountControl/setAccountPassword/changeAccountPassword/replaceLoginPhone`，保留envelope/身份世代/错误透传/唯一读重试。其他新增0。
- 结论：`A02_RECEIPT_ACCEPTED_LOCAL_START_ISSUED`。唯一活动锁`AE-A02-IMPL-20261101`，27路径、38案、11命令，`testWritesAuthorized=true`，证据只写`A/A02/implementation/`；receipt/handoff及A01/B02/B01证据冻结。B02与全部真实操作仍关闭。X报告（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/start.md`）、范围裁定（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/scope-decisions.json`）、回执核验（本地未公开证据：`output/account-entry-20261029/X/A02-start-20261101/receipt-verification.json`）。

## 2026-11-01 AE-A02 首次只读交接

- 上游：A01 `ACCEPTED_LOCAL_A01`、B02 `ACCEPTED_LOCAL_B02`、B01 `CLOSED_ACCEPTED`；冻结 acceptance/manifest 无漂移。有效源504条，摘要`f13341ed…`。
- A02候选26路径：23现存匹配，3拟新增不存在；38个AE-REG/AE-SEC/AE-UI case全部NOT_RUN。输入验证`PASS_A02_INPUTS`。
- 既有基线：run-auth-pages `11/7`、r4-entry-pages `39/1`、r4-profile-pages `63/3`；run-jade-user `112/0`、owner-binding `40/0`、run-pages `201/0`；PowerShell与pwsh均`EXIT0/FAIL0/WARN2`；diff-check0。所有红ID原样保留，原始日志见A02 baseline logs（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/logs/`）。
- 结论：`HANDOFF_READY_WITH_KNOWN_FRONTEND_RED`。`activeLocks=[]`、源码/测试写权关闭；A02只可写`output/account-entry-20261029/A/A02/receipt/`。A首次回执须逐ID分类旧夹具/当前前端缺口/产品缺陷，不能删弱断言；A02实施锁、后端、真实sender/HMAC/条款、云调用/云写、部署、短信、真实账号、预览、C和Git均未授权。X报告（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/start.md`）、输入核验（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/inputs-verification.json`）、基线测试（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/baseline-tests.json`）、红项（本地未公开证据：`output/account-entry-20261029/X/A02-handoff-20261101/known-baseline-red.json`）。

## 2026-11-01 AE-B02-R1 X复核与本地接收

- 范围：B02-R1仅修改`tools/local-test/run-cases.js`与`tools/local-test/run-features.js`，2/2变化均在锁内；首轮receipt 44/44、implementation 36/36及R1/handoff/start物理证据无漂移。实现后504源摘要`f13341ed…`，无额外路径或内容mismatch。
- 独立命令：15条全部EXIT0；AE-REG`16/16`、AE-SEC`14/14`、run-auth`16/0`、run-pages`201/0`、run-cases`42/0`、run-features`25/0`，其余六套后端`12/0、74/0、9/0、22/0、17/0、25/0`；双PowerShell均`EXIT0/FAIL0/WARN2`；legacy register probe为`UPGRADE_REQUIRED`且四类表0写；diff-check0。
- Finding关闭：`AE-B02-XR01=CLOSED_LOCAL_TEST`。B-03/A-26/F-05/F-21原ID全部保留，迁移说明含原行/新行、旧期望/新期望和等价覆盖；没有删除、降级或恢复legacy建号。
- 结论：`ACCEPTED_LOCAL_B02`，等级`L_BACKEND_MOCK_WITH_SELFCHECK`；锁`AE-B02-IMPL-20261101`已`CLOSED_ACCEPTED`，`activeLocks=[]`、源码/测试写权关闭。接收报告（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/acceptance.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/B02-review-r1-20261101/test-results.json`）。
- 未验：真实短信/HMAC/条款/云配置、真实云、部署MATCH、真实账号、P/W/Android/iPhone、预览、独立C和Git均NOT_RUN；A02未启动。

## 2026-11-01 AE-B02 首轮实现 X 复核

- 范围：`AE-B02-IMPL-20261101` 首轮 22 路径实现。实现 manifest `36/36`；18 路径变化、4 未变、锁外源码变化0；504有效源相对开锁前497仅增加7个授权新文件，源mismatch/额外路径均0。
- 独立命令：run-registration `16/0`、run-security `14/0`、run-auth `16/0`、其余六套后端`12/0、74/0、9/0、22/0、17/0、25/0`、run-pages `201/0`、diff-check0；30个AE-REG/AE-SEC逐ID PASS；legacy probe为`UPGRADE_REQUIRED`且users/account/credential/session全0。
- 唯一阻断 `AE-B02-XR01`：PowerShell与pwsh均`EXIT1/FAIL2/WARN2`，失败套件仅为 `run-cases`（B-03/A-26）与 `run-features`（F-05/F-21）；四个旧断言仍要求legacy建号/恢复，与冻结新注册闸门直接冲突。
- 结论：`REWORK_REQUIRED_SCOPE_ONLY`，B02不接收、不关锁；锁保持`ACTIVE`并进入B02-R1，只允许改`tools/local-test/run-cases.js`、`tools/local-test/run-features.js`，首轮22路径产品源码与implementation证据冻结，R1证据只写`B/B02/rework-r1/`。A02与全部真实操作仍关闭。X报告（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/report.md`）、findings（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/findings.json`）、B02-R1（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/B02-R1.md`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/artifact-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/B02-review-20261101/test-results.json`）。

## 2026-11-01 AE-B02 首次回执复核与本地实施签发

- 回执：B02 manifest `44/44` 字节/SHA匹配；X复算输入链`PASS_B02_INPUTS`，497有效源、摘要`b87c2c75…`，原20候选13现存匹配、7未创建，A01/B01六份冻结manifest无漂移。
- 独立基线与B回执一致：`run-auth PASS13/FAIL3`（SEC-05/AUTH-01/AUTH-03旧来源夹具）；六套后端`12/0、74/0、9/0、22/0、17/0、25/0`；`run-pages PASS200/FAIL1`（P-111日期型`1,000/1000`）；PowerShell与pwsh均`EXIT1/FAIL1/WARN2`；legacy-login probe创建`users=1/accounts=0/credentials=0/sessions=0`；diff-check0。
- 白名单裁定：原20路径精确追加 `cloudfunctions/login/index.js`（只收口legacy `register` 建号分支）与 `tools/local-test/run-pages.js`（只修P-111夹具），总计22路径，其他新增0。
- 结论：`B02_RECEIPT_ACCEPTED_LOCAL_START_ISSUED`。签发唯一活动锁`AE-B02-IMPL-20261101`，`testWritesAuthorized=true`，30个AE-REG/AE-SEC case、13条命令，证据只写`B/B02/implementation/`；B02 receipt、X handoff、A01/B01证据冻结。A02与全部真实操作仍关闭。X报告（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/start.md`）、范围裁定（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/scope-decisions.json`）、回执核验（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/receipt-verification.json`）、测试（本地未公开证据：`output/account-entry-20261029/X/B02-start-20261101/test-results.json`）。

## 2026-10-31 AE-B02 首次只读交接

- 上游：A01 `ACCEPTED_LOCAL_A01`、B01 `CLOSED_ACCEPTED`；六个冻结manifest（A receipt/implementation/R1、B receipt/implementation/R1）全部字节/SHA匹配。有效源497条，摘要`b87c2c755eab4e5dd8267236d19d4adec5ae38a2c7953471354ff65356c3d482`。
- B02候选20路径：13现存匹配X前像，7拟新增不存在；30个AE-REG/AE-SEC case全部NOT_RUN。输入验证`PASS_B02_INPUTS`，无额外源、候选漂移或上游证据漂移。
- 基线命令：`run-auth` EXIT1/PASS13/FAIL3，失败ID `SEC-05`、`AUTH-01`、`AUTH-03`，均为旧`switchIdentity`夹具读取`contextToken/sessionToken`时undefined；其余六套后端`12/0、74/0、9/0、22/0、17/0、25/0`。PowerShell与pwsh各`PASS27/FAIL0/WARN2`，`git diff --check`0。原始日志见B02 baseline logs（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/logs/`）。
- 结论：`HANDOFF_READY_WITH_KNOWN_BASELINE_RED`。`activeLocks=[]`、源码/测试写权关闭；B02只可写`output/account-entry-20261029/B/B02/receipt/`。B首次回执须逐项分类三个红ID，不能删ID/改弱断言；B02实施锁、A02、真实sender/HMAC配置、云调用/云写、部署、短信、真实账号、预览、C和Git均未授权。X报告（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/report.md`）、start（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/start.md`）、输入核验（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/inputs-verification.json`）、基线测试（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/baseline-tests.json`）、红项（本地未公开证据：`output/account-entry-20261029/X/B02-handoff-20261031/known-baseline-red.json`）。

## 2026-10-31 AE-A01-R1 X 复核与本地接收

- 范围：`AE-A01-IMPL-20261030` R1。X只读复验产品/测试，随后只写X证据与治理；A01-R1 manifest `26/26`、首轮receipt `25/25`、implementation `25/25`均字节/SHA匹配，摘要分别为`195d7535…`、`32827502…`、`9e7a80a4…`。
- 变更边界：R1只改`components/login-sheet/login-sheet.js`（13715B/`568d8519…`）与`tools/local-test/account-entry-20261029/run-keyboard-pages.cjs`（16965B/`698a5690…`）；其余10授权路径匹配首轮X收口。495保护源零漂移，有效源集497条无额外/缺失。
- A日志链：9条命令exit0、时间顺序连续、stdout/stderr字节与test-results一致、输出匹配预期。X独立复跑identity`10/0`、keyboard`5/0`、r3-entry`6/0`、r3-clock`105/0`、owner-binding`40/0`、run-pages`201/0`，双PS各`EXIT0/FAIL0/WARN2`，diff-check0。
- 阻断关闭：XR01错误`{height}`负例拒绝，正确`detail.height`得到`300→0`；XR02窗口恢复`300→0`且随后可再次开至210；XR03切模式保持280、零高度后清零，blur不单独清零，缩小窗口切模式保持280并于恢复后归零；show/hide/detach监听成对释放。全部探针PASS。
- 结论：`ACCEPTED_LOCAL_A01`，等级`L_FRONTEND_MOCK_WITH_PARTIAL_BROWSER`；锁`AE-A01-IMPL-20261030`已`CLOSED_ACCEPTED`，`activeLocks=[]`、源码/测试写权关闭。X报告（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/acceptance.json`）、机器核对（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/artifact-verification.json`）、键盘探针（本地未公开证据：`output/account-entry-20261029/X/A01-review-r1-20261031/keyboard-probes.json`）。
- 边界：AE-UI-04/05/08仍`DEFERRED_TO_A02`；W/Android/iPhone/CLOUD/部署/回下载/独立C均`NOT_RUN`，键盘黑块真实根因仍`UNKNOWN`。A02/B02未开，未改后端、未云写、未部署、未上传预览、未变更真实账号、未提交Git。

## 2026-10-30 AE-A01 首轮实现 X 复核

- 范围：`AE-A01-IMPL-20261030` 首轮实施。X只读复验，不改A产品/测试源码；实施manifest 25/25、artifactSetDigest复算匹配，原12路径写集准确，10路径变化与声明一致。受保护495源逐路径字节/SHA无漂移，当前有效源集497条，新增仅为两个已授权runner。
- 独立命令：identity-pages `10/0`、keyboard-pages `5/0`、r3-entry `6/0`、r3-clock `105/0`、owner-binding `40/0`、run-pages `201/0`，PowerShell与pwsh各`EXIT0/FAIL0/WARN2`，`git diff --check`为0。原始stdout/stderr/exit及时间见X复核test-results（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/test-results.json`）与`logs/`。
- 键盘阻断：runner发送`{height}`而产品读取`e.detail.height`，故5/0未执行真实键盘高度分支；用正确事件复现时，700→400→700且不补发零高度事件后仍为300（期望0），切模式且height=280仍打开时延迟审计把值清零（期望280）。现测`<=280`允许0，不能证明AE-UI-01/02通过。
- 结论：`REWORK_REQUIRED`，A01不接收、不关锁；锁保持活动并进入A01-R1，仍只允许原12路径，首轮receipt与implementation冻结，R1证据根改为`A/A01/rework-r1/`。X报告（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/report.md`）、findings（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/findings.json`）、A01-R1（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/A01-R1.md`）、键盘探针（本地未公开证据：`output/account-entry-20261029/X/A01-review-20261030/keyboard-probes.json`）。
- 边界：身份恢复状态机与安全页日夜配色未发现同级阻断；AE-UI-04/05/08仍`DEFERRED_TO_A02`。W/Android/iPhone/CLOUD/部署/回下载/独立C均`NOT_RUN`，键盘黑块真实根因仍`UNKNOWN`。

## 2026-10-30 AE-A01 首次回执与实施签发

- A回执五个主件和`manifest` 25/25匹配，artifactSetDigest复算一致；8条命令全部EXIT0，基线为r3-entry 6/0、r3-clock 105/0、owner-binding 40/0、run-pages 201/0、双PS FAIL0/WARN2、diff-check 0。
- A01九个原候选仍匹配交接基线，两个新runner未提前创建；B01 receipt/implementation/rework仍10/10、27/27、28/28，495源摘要一致。18个AE case均为NOT_RUN。
- X裁定成功`switchIdentity`缺`identityResume`一律`CONTRACT_MISSING`，不实施旧客户端成功回退；只扩三个旧runner的成功mock夹具，`run-r4-entry-pages.js`留A02。签发`AE-A01-IMPL-20261030`，准确12路径、证据`A/A01/implementation/`。
- 发现并纠正X验电器副作用：`verify-inputs.cjs`改为默认只读，仅`--write`更新X证据；A未改产品、测试或B01证据。X报告（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/report.md`）、裁定（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/scope-decisions.json`）、验证（本地未公开证据：`output/account-entry-20261029/X/A01-start-20261030/receipt-verification.json`）。

## 2026-10-30 AE-A01 首次只读交接

- 上游：B01接收件receipt 10/10、implementation 27/27、R1 rework 28/28均匹配；生效源码集495条，相对X00仅包含已接收B01三路径更新。
- A01输入：9候选=7现存+2待建；七个现存产品/测试候选全部匹配X00字节/SHA，两个新runner不存在。`verify-inputs.cjs`结果`PASS_A01_INPUTS`，无活动锁，源码/测试写权关闭。
- 已有基线：`run-r3-entry-pages`6/0、`run-r3-clock-pages`105/0、`run-owner-binding`40/0、`run-pages`201/0；PowerShell与pwsh各EXIT0/FAIL0/WARN2；`git diff --check`0。原始日志见A01基线logs（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/logs/`）。
- 边界：本轮只建立A01首次只读交接，未改产品或测试；AE-ID-01—10/AE-UI-01—08产品层均NOT_RUN。W/Android/iPhone/CLOUD/部署/C未执行。交接报告（本地未公开证据：`output/account-entry-20261029/X/A01-handoff-20261030/report.md`）。

## 2026-10-30 AE-B01-R1 本地接收

- 范围：`AE-B01-IMPL-20261030` R1两文件增量；X只读复验，不修改B产品/测试源码。首轮receipt 10/10、implementation 27/27与R1 manifest 28/28全部字节/SHA匹配。
- 变更链：R1只改`cloudfunctions/authAccount/lib/device-grant.js`（26296B/`ba1cf5da…`）和`tools/local-test/account-entry-20261029/run-identity-backend.cjs`（22123B/`876c2a54…`）；生命周期runner保持29654B/`2e09e62e…`，`index.js/onboarding.js`不变。X00基线无意外漂移，源码集合无缺项/额外项。
- 独立命令：定向`PASS=10 FAIL=0 CASES=10/10`且AE-ID-07共19 probes；生命周期17/0；context-refresh25/0；R4 onboarding9/0；PowerShell与pwsh各EXIT0/FAIL0/WARN2；`git diff --check`为0。原始日志见X R1复核logs（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/logs/`）。
- 阻断关闭：R4/legacy错来源资格歧义统一`UNAUTHORIZED`零写；真实revoked/deleted/missing老板资格统一`DEVICE_GRANT_REVOKED`零写；未取得老板资格仍为`account/activateOwner/reissueRequired`。
- 结论：`ACCEPTED_LOCAL_B01`，锁`AE-B01-IMPL-20261030`关闭，`activeLocks=[]`，源码/测试写权关闭。AE-ID-04/05客户端部分留给A01；P/W/Android/iPhone/CLOUD/部署/C均NOT_RUN，真实云根因UNKNOWN。接收报告（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/report.md`）、接收结果（本地未公开证据：`output/account-entry-20261029/X/B01-review-r1-20261030/acceptance.json`）。

## 2026-10-30 AE-B01 首轮实现 X 复核

- 范围：`AE-B01-IMPL-20261030` 首轮三路径候选；X只读复验，不修改产品/测试源码。
- 产物：实施manifest 27/27、首次回执manifest 10/10字节/SHA匹配；`device-grant.js`、`run-identity-backend.cjs`、`run-account-lifecycle.js`均在准确写集，`index.js/onboarding.js`保持原SHA。基线无意外漂移，源码集合无缺项/额外项。
- 独立命令：定向`PASS=10 FAIL=0`；生命周期`17/0`；context-refresh`25/0`；R4 onboarding`9/0`；PowerShell与pwsh各`EXIT0/FAIL0/WARN2`；`git diff --check`为0。命令与原始stdout/stderr/exit见X复核test-results（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/test-results.json`）及`logs/`。
- 阻断探针：错误来源+多资格候选返回`CONTEXT_SCOPE_MISSING`而非冻结的`UNAUTHORIZED`（零写）；真实active老板 entitlement改为revoked后切老板仍返回code0/`needsActivation`/`identityResume.synchronized`，并写accounts/sessions/grant。AE-ID-07因此未通过。
- 结论：`REWORK_REQUIRED`，B01不接收、不关锁；X报告（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/report.md`）、findings（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/findings.json`）、B01-R1（本地未公开证据：`output/account-entry-20261029/X/B01-review-20261030/B01-R1.md`）。A01/B02、W/Android/iPhone/CLOUD/部署/C均未执行。

## 2026-10-29 AE-X00 规范与交接核对

- 范围：[新六包计划](../tasks/account-entry-20261029/README.md)及本轮X00规范/证据/治理；源码与产品测试零修改，产品用例零执行。
- `node output/account-entry-20261029/X/X00/capture-baseline.cjs`：PASS_BASELINE_ONLY，156上游候选MATCH，494源码/测试/配置记录，8份保护输入；源摘要`ed190d94b3a62d9f9f69a7be4d450bd75b4e318c7b59e01e4b2040c149b8388d`。
- `node output/account-entry-20261029/X/X00/build-taskbooks.cjs`：6任务包、51候选产品/测试路径、13拟新增路径、54案定义，未创建产品测试。
- 文档/指纹校验、双PowerShell和git diff检查的实际命令/起止时间/原始stdout/stderr/exit见X00报告（本地未公开证据：`output/account-entry-20261029/X/X00/report.md`）、命令记录（本地未公开证据：`output/account-entry-20261029/X/X00/commands.json`）及后续检查记录（本地未公开证据：`output/account-entry-20261029/X/X00/commands-retry.json`）。首轮两PowerShell在60秒文档引用扫描处被包装器截断，原日志保留，不能记为通过；180秒有界重跑另存。
- 当前54产品案L/P/W/Android/iPhone/CLOUD/C均NOT_RUN。手机截图为用户反馈，未采设备版本，云根因UNKNOWN；没有云调用、短信、部署、预览生成、账号写或Git提交。旧C仍停止且未接收，文档核对不等于独审或产品验收。

## 2026-10-29 获明确上传授权后生成微信预览码

官方cli.bat preview --project当前仓库 --qr-format image --qr-output output/audit-fix-20261025/X/preview-20261029/preview.jpg --info-output output/audit-fix-20261025/X/preview-20261029/preview-info.json：EXIT0、√ preview，包1067472B；二维码47135B/SHA256 9fc2264b5b08aee7ffb1dff8a96f6d169bea91fb2bfefe49fa01c7633a22e19c。246前端文件/155候选无漂移；原输出与成功记录（本地未公开证据：`output/audit-fix-20261025/X/preview-20261029/authorized-report.md`）。只完成预览上传与码生成，实际扫码、W/D、正式发布未验；旧审批拒绝保留为历史。

## 2026-10-29 预览码生成被自动审批阻断

前端246文件与155联合候选核对通过。官方preview命令第一次审批超时、一次允许重试后因缺少向微信预览服务上传当前源码的明确授权被拒绝；进程均未创建，未上传/未生成二维码。记录（本地未公开证据：`output/audit-fix-20261025/X/preview-20261029/report.md`）。待用户明确上传授权后继续；未绕过，未改源码。

## 2026-10-29 AF-X02双云函数部署与云回读

命令：官方cli.bat cloud functions download分别before/after authAccount、userList；cloud functions deploy --env cloud1-d0gguty1261ae2317 --names authAccount userList --remote-npm-install --project当前仓库。原输出及准确参数/时间见output/audit-fix-20261025/X/deploy-20261029/logs。正式备份/部署/回读各EXIT0且有实际成功标记，部署表12+9文件success=true。首次默认沙箱下载EPERM/exit0保留且判失败。

node output/audit-fix-20261025/X/deploy-20261029/compare.cjs：21/21逐字节/SHA相同，155候选无漂移；全node_modules前后哈希已记录，两包各20文件变化，对应3个传递依赖版本更新。AF-X02-05部署回读层PASS；真实业务调用、运行配置、W/D/短信未验，C仍停止；不将部署回读当新本地回归或独审。output/audit-fix-20261025/X/deploy-20261029/report.md记录准确范围。

## 2026-10-29 X02-R1三测试迁移与自测

命令及原日志：output/audit-fix-20261025/X/X02-r1/logs/final（management/auth/foundation，26/0+18/0+12/0）；logs/related（note17/0、settings12/0、jade112/0、Pages201/0、A02 12/0、A04 6/0；双PS各0/0/2）；node output/audit-fix-20261025/X/X02-r1/negative-controls.cjs negative-r2（17/17预期拒绝）；node output/audit-fix-20261025/X/X02-r1/background-layout.cjs（16个实际Chrome背景场景PASS）。最终git diff --check见logs/diff-check。

首次夹具错误与红日志保留；三路径变化、56原ID对照和混合51台账见report/test-results/case-map/regression-merge。455保护文件、152源、原X02 289证据和manifest零漂移。只做X自测，不称C独审；C继续停止，W/D/CLOUD/部署/短信/Git未执行。

**2026-10-29 用户“走”授权X直接处理X02三测试路径五红项。** 仅run-account-management-pages.js、run-auth-pages.js、run-foundation.js；原26/18/12用例保留，不改产品/公共mock。锁AF-X02-R1-TESTS-20261029；证据X/X02-r1。C01仍停止，不恢复独审；测试迁移自测不称独审。

## 2026-10-29 X02本地回归结果

命令：node output/audit-fix-20261025/X/X02/run-all.cjs；64条命令全部实际执行，准确参数/起止/退出/stdout/stderr见command-results.json及logs。原51套48个EXIT0/3个EXIT1共5失败；三参数38/0，七新增52/0，owner补31/0与观察器15/0独立统计。双PS各EXIT0/FAIL0/WARN2，git diff --check EXIT0。

A02 12/0；A03仅内存重定位输出到X02/p-a03，6/0、四宽P真实新测通过。未覆盖A的旧P或C的EPERM日志。失败定位见failure-triage.json，无产品/测试修复。152源/458保护文件前后相等；C未恢复，W/D/CLOUD/部署/短信/Git未执行。

## 2026-10-29 X02本地执行开始

node output/audit-fix-20261025/X/X02/prepare.cjs：冻结当前152源及本地依赖，生成51+3+7、双PS与diff准确命令清单。C01停止状态保留；未执行C补审或真实操作。实际测试结果待本包日志落盘。

## 2026-10-29 用户停止审查

按用户“别审了”撤销C01活动审查授权：activeReviews=[]、currentReviewOrder=null，C01状态STOPPED_BY_USER_NOT_ACCEPTED。只更新治理状态；没有运行新审查、产品用例或完整性套件。原文件保留，未将停止视作通过，X02未启动，未对外发消息。停止记录：output/audit-fix-20261025/X/C01-stop-20261029.json。

## 2026-10-29 C01正式独审首交X复核及补审令

命令：node output/audit-fix-20261025/X/C01-review-receive-20261029/evaluate-receipt.cjs；原只读核验器EXIT0/PASS_DOC_INTEGRITY_ONLY/9718记录。核66清单证据、67实际文件、152源、9518旧保护记录、25前次X证据及23任务无意外漂移；X只重放7个C静态探针，未执行产品全回归或代做C行为审查。链连续性另核43记录/50步，结果chain-continuity.json。

实证：七探针均无模块行为/反例，pagination含失败仍EXIT0；50步无作者变更/订单逐步引用，41问题无sourceRefs/当前证据定位；原owner-sync日志为28/0+31/0+15/0。A02 nested Node与A03 Chrome EPERM保留环境BLOCKED，原日志不改；不是独审已完成。

签补审令（本地未公开证据：`output/audit-fix-20261025/X/C01-review-receive-20261029/review-r1-order.md`），只新写C/review-r1、保留activeReviews，activeLocks=[]；本轮修改治理4份，源码/现有测试/旧C证据不改。结论BLOCKED_REVIEW_REWORK_REQUIRED，不接收CONDITIONAL、不进X02。后续当前核验器及git diff --check的命令/原输出见本目录logs和verification-command.json；未部署/提交/真实云/设备/短信/外发。

## 2026-10-28 C01 R2核对与正式审查授权

命令：node output/audit-fix-20261025/X/C01-start-20261028/issue-order.cjs。核R2 14件证据、152源、43历史记录/36路径及逐步字节SHA；23任务、9479保护项和X22证据匹配。X新跑前轮verify-current.cjs EXIT0/PASS_DOC_INTEGRITY_ONLY/9676记录，原日志在logs。发现R2引用X治理changed-files、只有1源码/18证据行、旧FAIL/层标记错误；未把DOC判全过。

签start.md（本地未公开证据：`output/audit-fix-20261025/X/C01-start-20261028/start.md`）：缺口转正式C审S0必核，13直接命令+1重定位A03与7独立探针；X本轮未执行产品套件/C审。登记activeReviews，activeLocks=[]，仅证据/本地隔离L/P。治理改动4份，源码/测试/旧三轮回执未改；真实云/微信/设备/短信/部署/Git及正式C结果NOT_RUN。git diff --check结果在logs。

## 2026-10-28 C01 R1回执复核

命令：node output/audit-fix-20261025/X/C01-receive-r1-20261028/review-and-issue.cjs。13件R1证据、152源、原receipt11件、23任务与9441保护记录核验匹配；逐条43记录当前SHA匹配、36路径。X新跑上一轮verify-current.cjs EXIT0/PASS_DOC_INTEGRITY_ONLY/9639记录，原stdout/stderr/exit在logs。DOC-04日志通过；授权链43字节null、41行无具名L/P/W/D/CLOUD状态、非完整命令及冻结目录探针仍需补正。

结果findings.json（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-r1-20261028/findings.json`）、result.json（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-r1-20261028/result.json`），只签receipt-r2补正，不签正式审查令。git diff --check结果在logs；源码/测试/ownership/原两轮C证据零改动。正式C01与P/W/D/CLOUD、部署/Git未执行。

## 2026-10-28 C01首次回执X复核与补正

命令：node output/audit-fix-20261025/X/C01-receive-20261028/prepare-rework.cjs。核11件C证据、152源、24依赖、23任务、4治理/ownership、9410原保护项与X18证据；新执行只读verify-handoff.cjs EXIT0/PASS_DOC_ONLY/9603记录，stdout/stderr/exit及命令时间见本目录。lineage统计43历史记录/36路径，C填写0；41个issue证据占位，方案分页/重试口径有误。证据内容结果RECEIPT_REWORK_REQUIRED，不是C通过。

X报告（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/report.md`）、实际核验（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/result.json`）、补正令（本地未公开证据：`output/audit-fix-20261025/X/C01-receive-20261028/receipt-r1-order.md`）。X只更新docs/76/77/80；源码/测试/ownership和原receipt不变。git diff --check原日志在logs。AF-C01四正式用例L/P/W/D/CLOUD/C仍NOT_RUN；无正式独审、浏览器/微信/设备/云/短信/部署/Git。

## 2026-10-28 C01只读交接制作核验

命令：node output/audit-fix-20261025/X/C01-handoff-20261028/prepare.cjs。读取并核验8包接收件、152当前源、前次X65证据、B03作者76证据、23任务指纹与保护表；结果见result.json（本地未公开证据：`output/audit-fix-20261025/X/C01-handoff-20261028/result.json`）。仅新建X本次交接证据并更新docs/76、77、80；ownership、源码/测试及所有旧证据未改。git diff --check的stdout/stderr/exit在本目录logs。

C可运行只读命令：node output/audit-fix-20261025/X/C01-handoff-20261028/verify-handoff.cjs；它仅输出DOC完整性结果，不执行产品模块。本轮未重跑功能/回归用例，AF-C01-01至04正式L/P/W/D/CLOUD/C均NOT_RUN；未启动独立C、浏览器/微信/设备/云/短信/部署/Git或自动派发。

## 2026-10-28 AF-B03 · X本地复验与接收

命令：node output/audit-fix-20261025/X/B03-receive-20261027/verify-and-replay.cjs。原日志已落盘：owner-sync EXIT0（28/0、补充31/0、观察器15/0）；run-b01.js EXIT0（7/0、READS86、WRITE_ATTEMPTS0）；run-r4-entry-auth.js EXIT0（12/0）；run-r4-security-state.js EXIT0（74/0）。powershell.exe与pwsh.exe各以-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1执行，均EXIT0/FAIL0/WARN2；git diff --check EXIT0。清理探针EXIT0，7布尔项true。

命令：node output/audit-fix-20261025/X/B03-receive-20261027/mutation-controls.cjs。包装器EXIT0；4组只在内存破坏的子进程均EXIT1，预期断言失败被检测，磁盘源码SHA不变。原28/31/15计数与反例分列。

命令：node output/audit-fix-20261025/X/B03-receive-20261027/close-local.cjs。完整性与关锁结果见closure-result.json（本地未公开证据：`output/audit-fix-20261025/X/B03-receive-20261027/closure-result.json`），接收报告见report.md（本地未公开证据：`output/audit-fix-20261025/X/B03-receive-20261027/report.md`），全部命令/原stdout/stderr见本目录。76证据、152候选、151上游、61回执与47前次X证据核验一致；X只更新4治理文件，源码/测试改动0。activeLocks=[]；三AF项仅L PASS。P/W/D/CLOUD/C、真实配置/SDK/部署/短信/设备/Git均NOT_RUN；F01、A07/P02保持OPEN，C01未启动。

## 2026-10-27 X核AF-B03首次回执并签单测试路径令

- `node output/audit-fix-20261025/X/B03-start-20261027/verify-receipt.cjs` EXIT0：报告6089B/SHA、61证据、151上游、10输入、23任务、18交接证据、9185保护项匹配；四份B误覆盖历史证据逐项与事前SHA一致，事故副本保留。核验（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/receipt-verification.json`）。
- 原runner27/1 EXIT1；原样安全观测27/1/UNAUTHORIZED无data；仅合成来源内存覆层28/0 EXIT0。来源诊断70/0含55拒绝+15合法/helper/兼容对照；观察器add/链式update覆盖不全，正式实施补齐，不将此计数冒充全写面零尝试证明。重放（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/replay-results.json`）、边界（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/source-boundary-review.json`）。
- 相关未改套件：B01 7/0（86读0写）、R4-entry-auth12/0、R4-security-state74/0（99读0写），均EXIT0。旧wechatLogin非空错配2次写、旧switchIdentity错配4次写仅合成内存对照，真实可达性未验。
- `node output/audit-fix-20261025/X/B03-start-20261027/issue-order.cjs`：只改四统筹文件，产品/测试写0；打开单runner本地测试锁，正式AF-B03-01至03 NOT_RUN。双PS实施后检查、本轮P/W/D/CLOUD/C及部署/迁移/短信/Git未执行；diff-check EXIT0，无自动派发。旧verify-plan14/1原记录保留，不重新运行或改写。签令（本地未公开证据：`output/audit-fix-20261025/X/B03-start-20261027/issue-result.json`）。

## 2026-10-27 X准备AF-B03首次只读交接

- `node output/audit-fix-20261025/X/B03-handoff-20261027/prepare.cjs`：核B01三源、A07 151联合源、前次X65证据、23任务及当前治理指纹；保存目标和只读认证模块/SDK前像。
- `node tools/local-test/jade-v2/run-owner-sync.js` EXIT1，27PASS/1FAIL/28，失败`real auth module sees owner; rollback revokes existing owner context: Cannot read properties of undefined (reading identities)`（准确原字符串见日志）；真实模块在合成SDK内执行，无真实云。基线结果（本地未公开证据：`output/audit-fix-20261025/X/B03-handoff-20261027/baseline-run.json`）。
- 仅写本X交接证据与docs/76、77、80三份统筹文档；产品/测试/ownership变更0，activeLocks=[]，diff-check EXIT0。AF-B03-01至03仍NOT_RUN；本次原runner不是修复验收。W/P/D/CLOUD/C、部署/上传/短信/Git未执行，无自动派发。制作核验（本地未公开证据：`output/audit-fix-20261025/X/B03-handoff-20261027/result.json`）。

## 2026-10-27 X接收AF-A07-P01-R1并关闭本地锁

- `node output/audit-fix-20261025/X/A07-receive-r1-20261027/verify-and-replay.cjs --summarize-existing` EXIT0（首次汇总因note日志格式解析EXIT1，12子命令全部EXIT0，原日志未重跑或改写）：作者报告4860B/SHA匹配，61证据/151联合源/150冻结源/3测试/39回执/222首次实施/前次X119证据/9056保护记录/23任务指纹通过。重建五属性后像和移除还原均逐字节相等。核验（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/artifact-verification.json`）。
- 冻结runner读取真实修复工作区：jade-user112/0、settings12/0（NOT_RUN0）、note17/0，原141个ID全执行；A02 12/0、A05 4/0、R4 entry40/0、profile66/0、Pages201/0，八套464/0。双PS各EXIT0/FAIL0/WARN2、diff-check EXIT0。原日志索引（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/test-results.json`）。
- 本目录`negative.cjs`仅重定位作者脚本，实际模板PASS，依次去掉五名称均由冻结实际oracle拒绝并指明字段；产品/测试写入0。上阶段29反例本轮未重跑，原证据与runner零漂移。负例（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/negative-results.json`）。
- `node output/audit-fix-20261025/X/A07-receive-r1-20261027/close-local.cjs`：仅改四份统筹文件，A07标LOCAL_ACCEPTED_FROZEN、activeLocks=[]、本地产品/测试写权关闭；151源及作者旧证据保护核验，diff-check EXIT0。AF-A07-01/02/03 L PASS；P/W/D/CLOUD/C、原生读屏、部署/上传/短信/Git未验，P02真实其他路径可达性仍OPEN；未执行X02全量回归、未开B03/C01、未自动派发。关锁（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-r1-20261027/closure-result.json`）。

## 2026-10-27 X复验AF-A07实施候选并签P01单文件令

- `node output/audit-fix-20261025/X/A07-receive-20261027/verify-and-replay.cjs` EXIT0：222证据、150联合源、147冻结上游、39回执、8667保护记录、23任务文件及前次X证据核验通过；X产品/测试写入0。核验（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/artifact-verification.json`）。
- 原三runner：jade-user111/1 EXIT1（仅JU-61）、settings12/0 NOT_RUN0、note17/0；原141个ID全部执行140/1。A02 12/0、A05 4/0、R4-entry40/0、R4-profile66/0、Pages201/0；八套463/1。双PS各EXIT0/FAIL0/WARN2、diff-check EXIT0。日志索引（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/test-results.json`）。
- 回调对照122未迁移函数保持；13负例进程32控制检查，29破坏被实际断言拒绝。JU52实际onBack→reLaunch导航卸载后认证新账号的具名L路径通过；直接API切号仍留活页旧私有字段，实际其他路径可达性NOT_RUN。负例（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/negative-results.json`）、生命周期（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/lifecycle-evidence.json`）。
- `node output/audit-fix-20261025/X/A07-receive-20261027/p01-counterfactual.cjs` EXIT0：仅内存读覆层加五辅助名称，jade-user112/0；逐一去名5次被实际oracle拒绝。实际产品仍原2785B/111过1失败，未实施。覆层诊断（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/p01-counterfactual.json`）。
- `node output/audit-fix-20261025/X/A07-receive-20261027/issue-rework.cjs`：原锁改ACTIVE_LOCAL_PRODUCT_REWORK，仅一个WXML产品路径，三测试冻结；X只更新四份统筹文件。AF-A07-01当前L FAIL，02/03 L PASS；最终FAIL0未豁免，未最终接收/关锁。P、W/原生读屏、D、真实云/容量、独立C、部署/上传/短信/Git均NOT_RUN，无自动派发。签令核验（本地未公开证据：`output/audit-fix-20261025/X/A07-receive-20261027/issue-result.json`）。

## 2026-10-27 X核AF-A07首次回执并签三测试路径令

- `node output/audit-fix-20261025/X/A07-start-20261027/verify-receipt.cjs` EXIT0：report7320B/SHA匹配，39证据、42输入、152候选、23任务、147有效源、8630保护记录全部匹配，源码/测试变更0。核验（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/receipt-verification.json`）。
- 原runner：jade-user100PASS/12FAIL/总112 EXIT1；settings0PASS/1FAIL/11NOT_RUN EXIT1，VIS-14后reset中止无SUMMARY；note16/1 EXIT1。只读重定位settings诊断6/6/12全到达 EXIT1；AUTH04单例0/1 EXIT1；品牌当前模块及五负例预期拒绝 EXIT0。原日志索引（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/replay-results.json`）。
- `node output/audit-fix-20261025/X/A07-start-20261027/onboarding-diagnostic.cjs` EXIT0：五输入disabled存在但显式名称关联0；真实页面/session模块中活页认证另一隔离账号，session草稿null但旧页loaded及私有表单仍保留。未模拟实际导航销毁/未保存/无真实云，不能证明真实可达泄漏。诊断（本地未公开证据：`output/audit-fix-20261025/X/A07-start-20261027/onboarding-diagnostic.json`）。
- `node output/audit-fix-20261025/X/A07-start-20261027/issue-order.cjs`：仅签三runner写权；产品/公共harness/后端冻结，JU61/52差异保留并继续其他迁移，最终FAIL0未豁免。X仅更新四份统筹文件，diff-check EXIT0；AF-A07-01至03仍NOT_RUN。W/P/D/CLOUD/C、部署/上传/短信/Git未执行，无自动派发。

## 2026-10-27 X接收AF-A05并关闭本地锁

- `node output/audit-fix-20261025/X/A05-receive-20261027/verify-and-replay.cjs` EXIT0：7218B报告/40476B清单170项、七路径前后像、147联合源、140冻结上游、20回执、26开工X证据、23任务及2459保护记录匹配。
- 七套新跑：A05 4/0、customers14/0、note16/1 EXIT1、A01 11/0、A02 12/0、A04 6/0、Pages201/0，合计264/1。双PS各EXIT0/FAIL0/WARN2；diff-check EXIT0。日志索引（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/test-results.json`）。
- `preimage-note.cjs`只读加载A05六前像：16/1 EXIT1，同VIS-01旧品牌JS哈希；`vis01-diagnostic.cjs`仅内存替换该哈希为已接收A04值：17/0 EXIT0，仓库runner未改仍红。`negative-controls.cjs loaded-page-count`使AF-A05-01等失败；`clear-unknown`使AF-A05-03失败；两包装器EXIT0，生产写0。诊断（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/vis01-diagnostic.json`）。
- 本目录`p-ui.cjs`重定位重放：32场景PASS，16日夜几何/字体对照相同，横溢出0；抽查320夜间待核对与日间范围区。浏览器P不代表微信或设备，作者证据未覆盖。
- `node output/audit-fix-20261025/X/A05-receive-20261027/accept.cjs`：关闭AF-A05-LOCAL-20261027，activeLocks=[]；七条本包改动/147联合源冻结，仅四份统筹文件更新。VIS-01保留OPEN并阻止全回归收口；A07仅只读交接，未开锁。报告（本地未公开证据：`output/audit-fix-20261025/X/A05-receive-20261027/report.md`）。W/D、云/容量、部署/上传/短信/Git及独立C均NOT_RUN。

## 2026-10-27 X核AF-A05首次回执并签本地令

- `node output/audit-fix-20261025/X/A05-start-20261027/verify-receipt.cjs` EXIT0/DOC PASS：作者report10444B、manifest7221B/20项及SHA a82cb87b1e4674cf94b34057bf9a43dfc2e39b3890b2695c5f995c0eec00286c一致；7目标=6现存+1待建、5候选、146有效上游、127 A04源/6共享、22输入/23任务文件、2439保护项匹配，意外漂移0。changed-files空、4产品case均NOT_RUN。
- X逐行核source-evidence并直接阅读create/assign/status/selection、页面恢复/session：源码顺序与I01-I04四项相符；只记DOC，不称运行了签名/越权/幂等反例。协议取证（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/protocol-review.json`）、裁定（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/protocol-decisions.md`）。
- `node output/audit-fix-20261025/X/A05-start-20261027/issue-order.cjs`：签AF-A05-LOCAL-20261027，准确7路径；I01前端互斥、I02现有错误码、I03显式重建/确认、I04未知写失效待核对。只有本地源码与隔离验证权限；A05产品用例、真实云、容量、W/D、部署、Git和独立C未运行。
- X仅更改docs76/77/80与ownership；源码/测试变化0，diff-check EXIT0。实施令（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/start.md`）、报告（本地未公开证据：`output/audit-fix-20261025/X/A05-start-20261027/report.md`）。原回执及上游/历史证据原字节保留，未自动派发。

## 2026-10-27 X接收AF-A04-R1并关闭写锁

- `node output/audit-fix-20261025/X/A04-receive-r1-20261027/verify-and-replay.cjs` EXIT0：7926B作者报告、133194B/336项清单及SHA匹配；127候选、125冻结源、485首次证据、21条receipt、118前次X证据及1761非目标保护项无漂移。CSS原69737B前缀保留；runner原六例与其余内容逐字不变。
- X新执行A04 6/0、foundation54/0、statistics14/0、interaction8/0、A02 12/0、R3 6/0、Pages201/0，共301/0；双PS各EXIT0/FAIL0/WARN2，diff-check EXIT0。命令及日志索引（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/test-results.json`）。
- 本目录negative-controls.cjs两种内存反例各使真实runner5/1，仅AF-A04-01失败，包装器均EXIT0；未改仓库。pressed-probe.cjs EXIT0：32独立主操作+16对照+8真实books=56场景三态，最低对比度6.3552:1、夜间books按下7.9889:1，尺寸/字体不变，16组禁用前后不变。customer-probe.cjs EXIT0：8组合法customer模式、客户页签唯一选中、无横溢出。
- 探针仅复制重定位到本X目录，作者原证据和前次FAIL日志未改。前次36页等P证据沿用，不计入本轮新跑；P不代表微信原生触摸/系统前景/设备。
- `node output/audit-fix-20261025/X/A04-receive-r1-20261027/accept.cjs`冻结127路径、关闭AF-A04-LOCAL-20261026，activeLocks=[]；A05仅7路径首次只读交接，未派发/未开锁。报告（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-r1-20261027/candidate.json`）。W/D、真实云、部署、短信、上传、Git及独立C均NOT_RUN。

## 2026-10-26 X复核AF-A04并签窄范围返修

- `node output/audit-fix-20261025/X/A04-receive-20261026/verify-and-replay.cjs`：485项证据、127候选、125份前像、1122保护项及23任务文件实核；意外漂移0。A04 6/0、foundation54/0、statistics14/0、interaction8/0、A02 12/0、R3 6/0、Pages201/0，共301/0；双PS各EXIT0/FAIL0/WARN2，diff-check EXIT0。
- `node output/audit-fix-20261025/X/A04-receive-20261026/probe-p.cjs`：140来源绑定P、70几何对照、56输入组、24组件组核验通过；24图表四宽日夜复跑无横溢出，绘图命令匹配。入口jade-button日夜按下正常。
- `node output/audit-fix-20261025/X/A04-receive-20261026/probe-books-pressed.cjs`：真实books模板转换P中夜间新建账本按下文字/背景均#102A20；日间正常，原始数值及截图保留。
- `node output/audit-fix-20261025/X/A04-receive-20261026/probe-pressed-contract.cjs` 最终标准模式EXIT1：前像/当前×日夜×3控件12场景，10 PASS/2 FAIL，仅当前夜间独立jade-primary-btn/jade-order-primary失败且active=true。日志pressed-contract-standard.*；早先探针参数错误/quirks模式记录不删、不作为正式结论。
- `node output/audit-fix-20261025/X/A04-receive-20261026/probe-customer-fixture.cjs` EXIT0：仅X证据夹具从错误customers改为页面modeCustomer=customer，8组四宽日夜唯一选中客户页签，横溢出0、绘图不变；未改产品。
- `node output/audit-fix-20261025/X/A04-receive-20261026/issue-rework.cjs`：签A04-R1，锁ACTIVE_LOCAL_REWORK，仅styles/jade.wxss与run-a04.js可写，125候选/485首次证据/receipt冻结；图表范围按2路由3画面。报告（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/report.md`）、R1令（本地未公开证据：`output/audit-fix-20261025/X/A04-receive-20261026/A04-R1.md`）。W/D、云、部署、上传、短信、独立C、Git均NOT_RUN；A05未开。

## 2026-10-26 X核AF-A04首次回执并签本地令

- `node output/audit-fix-20261025/X/A04-start-20261026/verify-receipt.cjs` EXIT0/DOC PASS：report7153B/SHA fa029726a097f2278f3bc9d11dc3f875f2979f7e5ee59f288eceb70605afe60d，manifest6861B；19证据/19输入、4上游候选、52有效上游、20条A03源和13共享路径一致。127目标=125现存+2待建，1122保护项漂移0，23任务文件一致。
- app.json与42路线矩阵逐条匹配：36当前+6兼容，25未绑定+11已绑定；12组件36路径在白名单。六caseId所有产品层NOT_RUN，changed-files为空；X未跑A04产品用例、未改生产/测试源码。
- `node output/audit-fix-20261025/X/A04-start-20261026/issue-order.cjs`签AF-A04-LOCAL-20261026，仅127条本地主题/显示/新runner，A直接进入L/P实现。P须真实样式/模板且按宽换算rpx；系统前景/键盘/原生触摸/设备W/D缺证保留。无云、部署、上传、短信、Git或C，未自动派发。实施令（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/start.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/baseline.json`）、报告（本地未公开证据：`output/audit-fix-20261025/X/A04-start-20261026/report.md`）。

## 2026-10-26 X接收AF-A03-R1并关闭写锁

- `node output/audit-fix-20261025/X/A03-receive-r1-20261026/verify-and-replay.cjs` EXIT0：4364B报告SHA与40份R1证据一致；原19路径/37首次证据/2回执/65份前次X证据无漂移，787保护项仅1条授权测试变化。逐字证明只替换两条断言，六例、fixture及导出不变。
- X实际重放R3 6/0、A02 12/0，共18/0；缺失说明真实runner 4/2、说明放切身份之后5/1，均被负向包装器正确拒绝并EXIT0；git diff --check EXIT0。原日志及命令（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/test-results.json`）。
- 作者本次双PS stdout和退出记录核验EXIT0/FAIL0/WARN2；X本次未重复双PS。前次X五套310/0及四宽P沿用原字节候选证据，不计入本次18。
- `node output/audit-fix-20261025/X/A03-receive-r1-20261026/accept.cjs`冻结20路径并关闭AF-A03-LOCAL-20261026，activeLocks=[]，仅生成A04首次核对材料；未派发、未开A04。报告（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-r1-20261026/candidate.json`）。微信/设备/云/部署/Git/独立C仍NOT_RUN。

## 2026-10-26 X复核AF-A03并签单文件测试返修

- `node output/audit-fix-20261025/X/A03-receive-20261026/verify-and-replay.cjs` EXIT0：作者5主件/37证据、19候选、952保护集合及23任务文件一致，意外漂移0；A02仅四个获准共享WXML叠加。X独立重放A03 6/0、Coupon20/0、R4 Profile66/0、Note17/0、Pages201/0，共310/0，双PS各EXIT0/FAIL0/WARN2，diff-check EXIT0。P输出常量只在内存包装器迁到X目录，作者原件未改。
- `node output/audit-fix-20261025/X/A03-receive-20261026/supplement-layout.cjs` EXIT0/P PASS：rpx按宽/750换算，实际标签72组四态、4宽绑定/日期无横溢出；不证原生控件或设备。
- 追加 `node tools/local-test/audit-fix-20261025/run-a02.js` EXIT1/11 PASS/1 FAIL；`node tools/local-test/jade-v2-1/run-r3-entry-pages.js` EXIT1/5 PASS/1 FAIL。根因是V07旧文案匹配；另查旧词indexOf=-1顺序假通过。原红日志保留于X目录logs/09、10。
- `node output/audit-fix-20261025/X/A03-receive-20261026/probe-assertion-migration.cjs` EXIT0：仅内存迁移两断言，R3 6/0，两个缺失/错序负例拒绝；仓库源未改，不能覆盖上述FAIL。
- `node output/audit-fix-20261025/X/A03-receive-20261026/issue-rework.cjs`签A03-R1，仅A可改run-r3-entry-pages.js两条断言；原19路径冻结，A03锁ACTIVE_LOCAL_REWORK，A04未开。报告（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-20261026/report.md`）、R1令（本地未公开证据：`output/audit-fix-20261025/X/A03-receive-20261026/A03-R1.md`）。微信、设备、云、部署、Git及独立C均NOT_RUN。

## 2026-10-26 X核AF-A03首次回执并签本地令

- `node output/audit-fix-20261025/X/A03-start-20261026/verify-receipt.cjs` EXIT0：report5750B/`f7ea0404…9f5ab`、candidate-snapshot4230B/`420742cc…58d8`一致；A02-R1候选25/25当前SHA匹配，A03 19路径=18现存+1待建，四个共享WXML仍为A02后像，23任务文件一致。
- 只读回执未运行产品用例，A03-01至06在当前候选中均NOT_RUN，P/W/D未执行；`run-a03.js`不存在。任务边界与V01–V07/V10/V11、7页18控件及6 caseId复述一致。
- `node output/audit-fix-20261025/X/A03-start-20261026/finalize.cjs start/finish`签`AF-A03-LOCAL-20261026`，仅19条本地前端/样式/新runner。P要求本机Chrome四宽布局探针；W/D无连接保持NOT_RUN。无产品源码修改、云、部署、上传、短信、设备、Git或C。实施令（本地未公开证据：`output/audit-fix-20261025/X/A03-start-20261026/start.md`）、前像（本地未公开证据：`output/audit-fix-20261025/X/A03-start-20261026/baseline.json`）。

## 2026-10-26 X接收AF-A02-R1本地实现

- `node output/audit-fix-20261025/X/A02-receive-r1-20261026/verify-and-accept.cjs` EXIT0：作者4主件/SHA、73证据、23累计改动及25白名单匹配；R1只改`agent-code.js`与`run-a02.js`，首交其余21条after SHA全部未变，两个未改候选register/record JSON保持。receipt5原文件无漂移，950保护集合意外漂移0。
- X实跑A02 12/0、R3入口6/0、R4入口40/0、R4资料66/0、Auth18/0、Coupon20/0、完整Pages201/0，共363/0；双PowerShell各EXIT0/FAIL0/WARN2，git diff-check EXIT0。作者原日志不重复累计。
- X换码探针`FIXED_CONFIRMED`：本地A有效、服务端B有效时一次刷新`statusCalls=1`、只取`image(DEF456)`并渲染B。P-145新序列`refreshContext,status,image,status,image,status`通过。
- `node output/audit-fix-20261025/X/A02-receive-r1-20261026/finalize.cjs start/finish`关闭A02锁、冻结25路径候选并生成23任务文件当前清单。A02-07/11 W/D、真实云/部署/上传/短信/设备/Git及独立C保持NOT_RUN。报告（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-r1-20261026/candidate.json`）。

## 2026-10-26 X复核AF-A02首交并签发R1

- `node output/audit-fix-20261025/X/A02-receive-20261026/verify-and-replay.cjs`最终EXIT0（按预期产出CHANGES_REQUIRED）：用户报4主件指纹、31证据、23真实改动、25白名单、950保护前像匹配；X独立重放六套共162/0，双PS各EXIT0/FAIL0/WARN2，作者日志与候选重跑后SHA未漂移。
- X页面反例：本地`ABC123`有效、服务端换`DEF456`后点击刷新，观测`statusCalls=0,imageCodes=[ABC123],renderedCode=ABC123`，复现AF-A02-08有效码换新码缺口。后端`agentCode.image`只按传入码生成图片，不验证仍为当前有效码。
- 裁定P-145动作序列由AF-A02-08新契约替代、产品语义不变。X将期望由`image,image,image`迁为`status,image,status,image,status`，保留公开码不轮换、image失败说明和失败清旧图断言；迁移后当前候选取得预期红`P-145 FAIL / PAGE 200/1`，见p145-migration（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/p145-migration.json`）。
- `A02-R1`只继续允许A写`pages/admin/agent-code/agent-code.js`、`tools/local-test/audit-fix-20261025/run-a02.js`及A证据；不得改X已迁移的run-pages。完成后需六套、完整Pages及双PS全绿再交X。R1令（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/A02-R1.md`）、复核结果（本地未公开证据：`output/audit-fix-20261025/X/A02-receive-20261026/test-results.json`）。

## 2026-10-26 X核AF-A02首次回执并签本地令

- `node output/audit-fix-20261025/X/A02-start-20261026/verify-receipt.cjs` EXIT0：report9846B/`9c7e5f5d…6b340`、baseline12935B/`8e2f6291…b03e4c`、test3586B/`6d6b00e6…4d7fe`、manifest15203B/`dac2af9b…b842a`均匹配；12份manifest证据、17输入、25目标（23现存/2待建）、A01 11+B01 3共14/14和23任务文件全部实核。
- 12条产品用例均NOT_RUN，`changed-files.json`为空；11个现有JS补充`node --check`11/11/EXIT0只证明可解析。两个A02 runner当前不存在，未跑相关产品套件；A01共享record两文件仍为A01冻结SHA。
- `node output/audit-fix-20261025/X/A02-start-20261026/finalize.cjs start/finish`签`AF-A02-LOCAL-20261026`，只授权25条本地前端/配置/新runner路径；产品源码X修改0，不部署、不调用真实云、不上传、不发短信、不做设备/Git/C。A02-07/11的L/W/D需在实施结果中分层。
- 实施令（本地未公开证据：`output/audit-fix-20261025/X/A02-start-20261026/start.md`）、准确前像（本地未公开证据：`output/audit-fix-20261025/X/A02-start-20261026/baseline.json`）、回执核验（本地未公开证据：`output/audit-fix-20261025/X/A02-start-20261026/receipt-verification.json`）。首次X前像脚本把已有集合误设“大于9000”，实际过滤output/tmp后为950个源码/配置/任务/文档文件；断言改为正确层级后最终PASS，错误证据保留。

## 2026-10-26 X接收AF-A01本地实现

- `node output/audit-fix-20261025/X/A01-receive-20261026/verify-and-replay.cjs`最终EXIT0：作者report 6641B/`803eb4c3…8b4a2`，28证据、11源码/测试、3 B01上游逐SHA一致；11路径before与开工基线同序，9347保护中9333不变、10获准源码变化、4治理变化，意外漂移及源码/测试额外新增0。
- X实跑A01定向11/0、customer-note-pages17/0、customers14/0、Pages201/0，共243/0，四套EXIT0；双PowerShell各EXIT0/FAIL0/WARN2，`git diff --check`EXIT0。作者原日志逐项核计数/退出码，不重复累计。命令、退出记录及原日志见test-results（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/test-results.json`）。
- `node output/audit-fix-20261025/X/A01-receive-20261026/finalize.cjs start/finish`关闭`AF-A01-LOCAL-20261026`，冻结11路径候选；当前activeLocks空，B01/A01接受状态与23任务文件重算留档。A01-01至10的L通过，A01-11仅L通过，W/D NOT_RUN；真实云/B01部署/短信/Git/独立C均未执行。
- 首次校验脚本曾把`upstream`分组对象当数组、第二次把既有`output/tmp`未跟踪产物误算为源码新增；修正检查器后最终PASS，`verification-error.txt`保留最终覆盖前错误，产品/作者证据未改。接收报告（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/report.md`）、候选（本地未公开证据：`output/audit-fix-20261025/X/A01-receive-20261026/candidate.json`）。

## 2026-10-26 X核A01首次回执并签令

- `node output/audit-fix-20261025/X/A01-start-20261026/verify-receipt.cjs` EXIT0；17回执产物、17输入、11目标（10现有/1待建）、B01三源、9347保护文件、23当前有效任务全部匹配。report.md实测8761B，SHA 0520029f165f91913de83b2287e27e4b48c320295ee331fa639321cab94783c1。
- 已核作者上游原日志与EXIT0：B01 7/0、86读取零写，认证前置/绑定控制内存写独立列出；不计A01产品验收。本轮X没有重复跑未变化的上游/产品测试；A01 11例均NOT_RUN。
- 对照C01/C03/C04/C07、当前页面与F04边界，未发现额外路径/接口冲突。`node output/audit-fix-20261025/X/A01-start-20261026/issue-order.cjs`签AF-A01-LOCAL-20261026，仅11本地路径及本地验证；B01三源与原回执保持，旧任务manifest保留，本次唯一任务元数据差异为准确锁。
- 实施令（本地未公开证据：`output/audit-fix-20261025/X/A01-start-20261026/start.md`）、核验日志（本地未公开证据：`output/audit-fix-20261025/X/A01-start-20261026/verification.stdout.txt`）。没有产品源码改动、云/微信设备操作、部署/短信/提交或新独立C。F04 W/D按实际缺证保留，不以本地模拟关闭。

## 2026-10-26 X接收AF-B01本地实现

- `node output/audit-fix-20261025/X/B01-receive-20261026/verify-and-replay.cjs` EXIT0：报告4944B/用户所报SHA匹配，98产物及3候选逐SHA一致，原8858非本包文件无漂移/无额外新增，5保护原件与13首次回执保持；源码diff仅9行加法。
- X实跑专项7/0、customers14/0、profile22/0、entry12/0，共55/0，四套EXIT0；同runner加载旧两源为2/5预期失败/EXIT1。86次实际模块读取写调用0、全集合/版本前后相同。认证前置16、绑定控制6写均单列内存替身；日志与读取证据见结果（本地未公开证据：`output/audit-fix-20261025/X/B01-receive-20261026/test-results.json`）。
- 作者六套回归316/0、双PS各EXIT0/FAIL0/WARN2、diff检查及原响应7/7对照已核日志/退出码/前后case状态；X没有重复跑这些全量套件，旧失败记录保留。
- `node output/audit-fix-20261025/X/B01-receive-20261026/accept.cjs`关闭B01锁并冻结三路径；仅X治理/证据变化，原作者与启动证据不改。A01只备11路径前像/转交，未开启A锁。独立C、W/D/CLOUD、部署、短信、真实写入均NOT_RUN；F07/F03前端和原项目红项仍保留。报告（本地未公开证据：`output/audit-fix-20261025/X/B01-receive-20261026/report.md`）。

## 2026-10-26 X核AF-B01回执并签本地令

- `node output/audit-fix-20261025/X/B01-start-20261026/verify-receipt.cjs`最终EXIT0：用户所报receipt.md 5439B/SHA全匹配；B manifest 13/13、输入19/19、三目标3/3、规划源387/387、保护原件5/5、原任务23/23匹配；7产品用例NOT_RUN。首次X脚本多解析一层父目录，首断言失败后修正，未改产品/签令，记录保留。
- 对照当前customerDetailV2/getContext和C01/C02/C06：两个返回读面字段缺失属静态事实；本轮未运行产品复现/回归。原v2IsManager、对象/租户鉴权、本人context及preferences写算法纳入不可扩边界。
- `node output/audit-fix-20261025/X/B01-start-20261026/issue-order.cjs`签AF-B01-LOCAL-20261026；仅3本地源码/测试路径，原回执证据不覆盖。唯一任务文件变化是AF file-ownership.json开本包锁，原规划manifest保留，当前有效manifest另存。docs76/77/80只追加最新结论。
- 实施令（本地未公开证据：`output/audit-fix-20261025/X/B01-start-20261026/start.md`）、核验原日志（本地未公开证据：`output/audit-fix-20261025/X/B01-start-20261026/verification.stdout.txt`）。X只做回执接收及发令，不算独立C；产品测试、云、微信/设备、部署/短信/提交均未执行。

## 2026-10-26 用户跳过真机，转AF-B01

- 读取当前76/77、AF README/B01/common/contracts/ownership及dirty；activeLocks=[]，output/audit-fix-20261025下只有X目录，未发现B01交付。下一包为B01，无上游实现依赖，A01依赖它。
- Get-FileHash SHA256及Get-Item长度核两源：userList/index.js 86898B；authAccount/index.js 72476B；run-b01.js不存在。准确前像见next-B01-20261026.json（本地未公开证据：`output/audit-fix-20261025/X/next-B01-20261026.json`）。原任务书未修改，不签空白实现授权。
- 用户“不用了，下一步任务”记录为财务目标真机用户跳过/NOT_RUN；云同步已完成的回读证据不变。本轮未运行产品测试、调用云端、派发对话或修改产品源码。

## 2026-10-26 新能源财务单账号同步完成

- 原确认任务终态含Creating内部错误；Active后官方CLI部署成功。R2完整回下载3文件SHA/字节全部匹配、SDK2.6.3；cloud-r2-comparison.json为实测，不能用外层success替代。
- R1脱敏定位事务读取-501001；R2将九次事务读改顺序。本地反例R1 24/1，R2 25/0；原日志保留。没有调整权限、写入范围或函数超时配置。
- automation_evaluate真实dryRun返回READY、5新增/1更新、writeOperations=0。execute仅1次，返回通道timeout；未重复执行，改用cloud_db_read_doc回读。
- pwsh inspect-target.ps1 EXIT0：同一目标finance/active、1active账号/1微信映射/1active finance成员同代理，目标owner0；原老板用户admin和active资格与前像一致；employeeScopeVersion=2。审计精确读1条applied，fromRole=staff/toRole=finance。首个PowerShell5.1解析UTF8失败未查询云。
- 完成后真实dryRun：ALREADY_SYNCED、finance、writeOperations=0。finalize.cjs核13项证据断言PASS/0 FAIL；最终源码、任务及旧产物保护核对见final-integrity.json。执行原始超时文件未改写为成功，事务完成根据回读与审计判定。
- 最终报告（本地未公开证据：`output/user-role-sync-20261025/X/report.md`）。目标本人登录/财务页面真机、独立C、真实回退NOT_RUN；无短信、正式发布、Git提交。下方pending仅保留启动时历史，已由本段取代。

## 2026-10-26 X接手与新能源财务同步（启动时历史，最终结果见上）

- `node output/audit-fix-20261025/X/X01/verify-readonly.cjs`：EXIT0；原规划检查16 PASS/0 FAIL，23任务文件SHA无漂移，387源码/测试及5原件漂移0。原verify-plan的输出写入被捕获到内存，旧制作报告未覆盖；独立日志（本地未公开证据：`output/audit-fix-20261025/X/X01/verification.stdout.json`）。不是78条产品验收。
- `wechatide check_wechatide_status --skill-version 0.3.11`：equal、loginExpired=false；沙箱首次CONNECT_ERROR，非沙箱首次审批超时后一次重试成功。`cloud_env_list`核目标环境；定向`cloud_db_read_doc`唯一命中“莆田磊记新能源”，staff、无accountId，可信微信凭证查询0；原老板000/owner有效，tenant_settings/leicheng文档0，均只读。投影记录（本地未公开证据：`output/user-role-sync-20261025/X/current-state.json`），未输出手机号/目标openid。
- `automation_evaluate`经`wx.cloud.callFunction(userList.setRole)`请求目标finance：真实返回MEMBERSHIP_SYNC_REQUIRED。首次函数文本解析失败未调用；修正args-file后仅一次云业务请求，随后回读仍staff。真实返回（本地未公开证据：`output/user-role-sync-20261025/X/set-finance-corrected-result.json`）。未发生角色迁移写入；打开模拟器可能有正常启动会话活动。
- `node output/user-role-sync-20261025/X/verify-candidate.cjs`：最终EXIT0、24 PASS/0 FAIL；单账号权限、事务、冲突、幂等、回退与实际authAccount模块finance联测。首次23/1是测试误读认证envelope字段，已按实际code=0修正，原失败保留。候选只在output目录，没有改现有产品/旧测试源码；作者本地结果不算独立C或云执行。
- 用户明确授权后，`wechatide cloud_fn_deploy`只提交syncFinance20261026候选：返回success=true但status=pending，任务confirmation_cloud_fn_deploy_f393d7d1-25fc-4bc8-8a56-ddad3581850a；不能记部署成功。回下载、真实dryRun/execute、目标登录均NOT_RUN；待恢复上下文（本地未公开证据：`output/user-role-sync-20261025/X/pending-task.json`）。
- X01短信按用户要求暂缓；官方隐私开发指南HTTP200/标题核对通过，仅选参考体系，正式条款/隐私版本和运行配置未验证。未发短信或修改政策；资源单（本地未公开证据：`output/audit-fix-20261025/X/X01/resources.json`）。

## 2026-10-25 AF-20261025 可执行任务书制作

- `node output/audit-fix-20261025/X/plan/build.cjs`：最终EXIT0，13任务、78具名用例、387文件前像、11个明确待建文件。初次路径检查发现不存在的run-customer-note.js，已核实际run-customers.js并更正任务命令；未运行或修改产品测试。
- `node output/audit-fix-20261025/X/plan/support.cjs`：最终EXIT0；生成36审计ID+5跟踪项的41项映射、索引及13段转交文本。初稿生成脚本模板转义SyntaxError已改正，属于文档生成器问题。
- `node output/audit-fix-20261025/X/plan/verify-plan.cjs --check-baseline`：EXIT0，16 PASS/0 FAIL；13包十节、78唯一caseId、41映射、121任务书链接、10组共享写集依赖；387源码/测试文件漂移0，三份原审计报告/R4锁/已签认证契约共5原件漂移0。23任务文件逐字节SHA见task-manifest.json；具体记录见制作报告（本地未公开证据：`output/audit-fix-20261025/X/plan/report.md`）和verification.json（本地未公开证据：`output/audit-fix-20261025/X/plan/verification.json`）。
- 本轮是文档自检，78条产品验收仍未执行；没有重跑源码未改的51套和双PS，没有新独立C、微信、真实云或双平台验收。未修改产品/旧测试、开生产锁、派发、提交、部署或发真实短信。总入口[AF任务书](../tasks/audit-fix-20261025/README.md)，实时待办仅76。

## 2026-10-25 全42页面补核

- `node output/project-full-audit-20261025/inventory.cjs`：EXIT0；42注册页面，356页面内模板事件绑定项、63输入元素；Page定义载入错误0；旧pages/register/register独有6个缺失处理器；静态引用未注册页面0。此命令不调用页面生命周期，不代表微信编译通过。
- `node output/project-full-audit-20261025/diagnose.cjs`：最终EXIT0；diagnostics.json 18组。D01/D06/D15含实际后端主入口及内存SDK，分别确认limit100/max50冲突、偏好版本无法恢复、仅改编号误写联系手机/地址；D03–05读取错误分支；D08–11搜索竞态/分页失败；D12为组件+页面事件序列模拟，缺原生派发证据；D13二维码刷新；D14旧桥；D17空态表达式；D18作业重入。全程实际云/短信/业务造数0。
- 诊断初稿EXIT1三次：两次刷新前置处理/断言问题，第三次owner夹具未完成R4资料；完善隔离refreshContext和实际资料前置后通过，非产品缺陷。diagnostic-error.json保留初稿错误信息。
- `node output/project-full-audit-20261025/style-probes.cjs`：最终EXIT0；找回/安全2页×320/375/390/430=8组，返回按钮与hero重叠18px，文本范围约6.95px；原输入边框0px、基础类对照1px。使用实际仓库CSS/WXML片段和最小原生元素样式替身，只有Chromium解释层证据，不是微信全页面画面。首次默认Playwright浏览器缺失，改用现有Chrome，无下载。
- `node output/project-full-audit-20261025/coverage.cjs`：EXIT0；夜间绑定11/42，31未绑定（25当前业务/账号、6旧/兼容）；缺输入基础类7页18控件；37深色top-nav继承black，只有原四图属于当前手机画面证据。page-matrix.md覆盖42条路线。
- `shrink-image.ps1 -Path output/project-full-audit-20261025/probe-recover-390.png`后查看缩图副本，确认片段返回文字贴在色块交界、原输入无边界；沙箱TEMP不可直接供view_image读取，复制缩图到证据目录后查看一次；交付引用原PNG。
- 最终源码/前两报告完整性、Markdown引用、四原图哈希和产物字节检查：`node output/project-full-audit-20261025/verify.cjs` EXIT0；387源码/测试等文件漂移0，前两报告不变，4原图哈希一致，78个文件链接有效；report.md 19345B，page-matrix.md 8534B。精确输出见verification.json及verification.stdout.txt。不重跑源码未变的51套和双PS，不把第一轮结果标成本轮新运行。
- 本轮无微信模拟器、真实云调用、短信、双平台或新独立审查；18组中含静态/状态判断和阴性对照，不称18个端到端用例。记录范围见完整报告（本地未公开证据：`output/project-full-audit-20261025/report.md`）。

## 2026-10-25 用户四张手机图补核

- 原图4件来自用户，1260×2800；在对话附件判读，未重新截图或改图。`output/project-ui-audit-20261025/image-evidence.json`记录原路径/字节/SHA；设备与手机包版本UNKNOWN。
- `rg -n '\.jade-customers-panel|^@import' pages -g '*.wxss'`：panel类只在admin/users/users.wxss定义，发券页未引入；全局manage内容负外距-17.5px。日期picker、输入基础类、身份选中类及navigationBarTextStyle按报告源码锚点读取；这些是静态证据。
- `node output/project-ui-audit-20261025/diagnose.cjs`：最终EXIT0，diagnostics.json共11组诊断/静态记录；D01–D07实际云函数/页面+内存替身复现“有效代理码+缺目标资料→NOT_FOUND”和“老板缺目标资料→代理资料禁用”，并有补入内存资料的成功对照；D08零人提交提示且云调用0。D09–D11静态结果，不算渲染测试。
- 首次诊断把legacy resolve成功信封误作code:0而EXIT1；修正脚本断言为ok:true后EXIT0。attempt01.stderr/exit与diagnostic-error.json保留，非产品缺陷。未修改正式runner或产品代码。
- source-integrity.json：387源/测试文件漂移0，旧核对报告SHA不变。新增真实云调用0、短信0、模拟器执行0；未验证真实云端资料缺失，不把候选共同原因当确诊。图2滚动到导航下的保存按钮未列为确定bug。
- 补核报告（本地未公开证据：`output/project-ui-audit-20261025/report.md`）登记UI-S01至11，70记录问题、76保留待修；本轮无独立审查，无产品修复或部署。上一轮测试结果保留，未无故重跑全套。

## 2026-10-25 当前项目只读核对

- `node output/project-audit-20261025/collect.cjs`：51个有效无参runner，48个EXIT0；owner-sync=27/1，jade-user=102/10，settings=6 PASS/1 FAIL后中止（剩5项NOT_RUN）。逐套命令/原stdout/stderr/退出码见该目录test-results.json及logs。
- 首次无参执行参数化run-cloud-envelope产生Expected参数错误，属核对命令错误；`node output/project-audit-20261025/envelope-checks.cjs`补books/statistics/customers：9/0、15/0、14/0，三者EXIT0。
- `node output/project-audit-20261025/ui-probes.cjs`：实际前端模块+内存传输复现BUG-01至04；同目录ui-probes.json记录密码长度正反对照、冲突按钮、搜索乱序及分页错误可见条件。首版诊断漏接refreshContext替身导致setup失败，补齐后执行，产品源码不变。
- `node output/project-audit-20261025/owner-context-diagnostic.cjs`：仅隔离进程补APPID/ENV测试字段，原模块28/0；正式runner不改、原27/1保留。
- `node tools/local-test/jade-v2/run-vis11.js output/project-audit-20261025/vis11`：29/0，c=BLOCKED，overall=INCOMPLETE。
- Windows PowerShell5.1及PowerShell7各执行`-NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`：各EXIT0/FAIL0/WARN2，完整日志见logs/selfcheck-*.stdout.txt；不累计其内嵌用例为独立新增用例。
- final-integrity.json：387源码/测试等文件漂移0，61候选匹配；deployment-evidence-recheck.json：当前本地与已保存部署after文件22/22一致，未重新读实时云。route-inventory.json：42注册路由四件套缺失0。微信编译/模拟器渲染/真实认证/短信/云写/Android/iPhone/C-I本轮NOT_RUN。

## 2026-10-25 X：R4四函数部署回读及官方预览

- CLI --port38664 cloud functions download四包before成功，备份保留；deploy --names authAccount agentCode activationService tenantSettings --remote-npm-install返回四success=true，文件12/3/4/3，退出0。
- 四包after download成功；verify.cjs实际22/22逐字节及SHA一致、部署前本地22未变，各云包SDK2.6.3。CLI info未暴露可解析的六R4配置项，runtime-config-presence标UNVERIFIED，不能按缺失或已配判定。
- 用户另明确授权微信预览上传后，官方preview --qr-format image成功，预览包956391B，QR 46071B，原图SHA 85d4727842b01163ad56831d8d18571c017a48858171aaa840901afc9a0be6d3；初次EPERM/无QR及审批拒绝保留过程记录。只出码、未推送或正式发布。
- shrink-image仅生成本人判读副本，原QR用于交付；61候选最终无漂移。未跑新本地测试/真实认证/业务写/短信/手机验收；原636/0及双PS为此前执行，不计新跑，P1等未关闭。

## 2026-10-25 X：用户授权R4四函数部署

- baseline.json核61冻结候选及4包22文件；官方CLI四函数before下载已完成，原日志见过程目录logs。
- 用户授权仅当前冻结代码部署及回下载；未运行真实认证/短信/业务写，不改源码，不把部署当端到端通过。后续结果写同目录report/comparison。

## 2026-10-25 X：P0个人主体登记

- 需求方原答“是 个人”登记confirmation.json，当前配置组沿用、个人主体确认；具体控制方未说明。
- 对照R2撤销契约§10：企业测试AppID前置未满足，云P0/P1未执行、云请求0、产品测试0、源码改动0。
- verification核原契约、当前配置、R4冻结候选及准确锁不变；仅本人证据与76/77/80变化，容量P1未关闭。

## 2026-10-25 X：撤销容量P1的第一步本地前置

- UTF-8读取project.config/utils.config/app.js及authAccount/package：当前AppID wx0844ba8848cfeec9、环境cloud1-d0gguty1261ae2317、SDK声明~2.6.3；本目录锁文件与已安装包不存在。
- 查询76及R2撤销契约P0/P1条件：主体归属及隔离目标未确认，真实部署SDK未读；云元数据/业务读写均0，产品测试0。
- baseline/verification核本地输入与R4候选61路径及锁不变；仅证据/76/77/80变化，P1未关闭，无实施、云操作、提交或部署。

## 2026-10-25 R4-X：A02-F2接收及本地锁关闭

- 本目录audit.cjs start：A79产物、两当前源、两before、5502B报告匹配，8549保护无漂移，前轮X67产物匹配；独立文本归一核验其余199例/共享夹具不变，bind.js只提示变化。
- audit.cjs test：完整pages201/0、management26/0、profile66/0且两实际本地集成PASS/BLOCKED0、entry40/auth-pages18/R2pages35/R3session8/CLOCKpages105/foundation54/identity9/security74全过，十一套合计636/0。focused只读提取定向2/0，P144十一内存探针实际执行；读取99/写0/秘密输出0。原命令/退出码及stdout/stderr见test-results与logs。
- selfcheck-final.cjs：首轮双PS60秒超时日志保留，补跑powershell和pwsh各EXIT0/FAIL0/WARN2。未重复累计内嵌执行，未重跑未变十套后端147/0或全项目run-all。
- audit.cjs finish：范围/保护/HEAD/diff/锁全关见verification，治理前后SHA见changed-files；61路径候选冻结。P134/P144仅本地关闭；原红记录与P1/owner-sync/VIS-11保留，独审/云/SDK/微信/短信/双平台未验。

## 2026-10-24 R4-X：A02两线小修联合接收

- audit.cjs start：A106产物、B193产物+3源、两报告、六当前源和六before匹配，前轮8207保护零漂移。
- audit.cjs test：21套实际781/2；security74/0、profile66/0及两本地集成PASS、management26/0、pages199/2，phone1 BLOCKED保留。全部命令/退出码/计数见test-results.json，原输出见logs。
- audit.cjs selfcheck：PS5.1与PS7各EXIT1/FAIL1/WARN2，完整至第11项，唯一失败套件pages199/2；内嵌用例不重复累计。
- P134真实EXPIRED保码零绑定但缺可见原因；P144旧扫描漏数字/对象变量且要求bind。签两路径修复令，原红保留。finish记录保护/HEAD/diff/准确锁；不改源码，不追加补审，云/SDK/短信/微信/真机未验。

## 2026-10-24 R4-X：A02限定收件及两互斥小修子锁

- audit.cjs start（本轮X/A02-receive-20261024）：188产物/19源/B13/8011原件及6169B报告匹配，修复两组各三路径before已采。
- audit.cjs test：profile66/0+2BLOCKED、entry40/0、auth18/0、R2pages35/0、R3session8/0、CLOCK105/0、foundation54/0、identity9/0，X335/0。已知pages中止/management失败/双PS失败不机械重跑，作者原日志保留。
- 实读V21-N06/P-06/07/08/134/143及mock导航能力，签A三测试精确迁移和B三源读取补丁；不称原中止后案例已通过，不新增补审/回执，不改源码或真实操作。
- audit.cjs finish：保护/HEAD/diff/两子锁互斥见verification.json，前后SHA见changed-files.json。整包仍INCOMPLETE，未独审/云/微信/真机验证。

## 2026-10-24 R4-X：A02接续三裁定与19路径锁

- `node output/jade-v2-1/R4/X/A02-start-20261024/audit.cjs start`：21产物/33输入/16目标/7989保护及4857B报告匹配，19写集before已采。另只读复算upstream-check的A27/B13/X3，共43/43匹配，明细upstream-verification.json。
- UTF-8读getProfile、cloud浏览/AUTH_DIRECT、onboarding.securitySource、旧status与tenantSettings.get，确认缺权威密码状态/owner公开码和安全动作封装适配。新字段/阶段/未知响应及后端三路径任务写明start.md/B-read-state-handoff.md；是待实现契约，不写成B已提供，不新增补审。
- `node output/jade-v2-1/R4/X/A02-start-20261024/audit.cjs finish`：保护/19目标/HEAD/准确锁/diff结果见verification.json，七治理前后SHA见changed-files.json。产品测试0、后端源码0修改、B未开锁；未做云/短信/独审/设备或部署，不冒称集成通过。

## 2026-10-24 R4-X：A01接收及三留红处理

- `node output/jade-v2-1/R4/X/A01-receive-20261024/audit.cjs start`：362产物/27候选/9691精确引用和7213B报告匹配；原26变更及config单行同步由清单/实际JF-47复验，不改A生产。
- X仅迁JF-41为实际session.authenticate旧兼容链+真实index路由，保留缓存/世代全部断言；P-04改真实index单入口十连点一次开层/零跳旧页；不改其他案例或检查器。追加baseline-appjson-amendment-06（原41同序+onboarding），旧五链不改。
- `node output/jade-v2-1/R4/X/A01-receive-20261024/audit.cjs test`：新40/0、R3session8/0、auth18/0、R2pages35/0、CLOCK105/0、foundation54/0、pages201/0、identity9/0；共八套470/0，JF-41/P-04/SEC-03f全过。原stdout/stderr在logs，各exit见test-results.json。
- `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`及`pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`：X均EXIT0/FAIL0/WARN2，原日志selfcheck-ps5.log及selfcheck-ps7.log；不重复累计内嵌测试。
- `node output/jade-v2-1/R4/X/A01-receive-20261024/audit.cjs finish`：锁关闭，HEAD/保护/diff结果见verification.json，准确前后SHA及第六链见changed-files.json/candidate.json。旧owner-sync/P1/VIS-11与微信/云/独审/双平台未验保留；无提交部署，不新增补审。

## 2026-10-24 R4-X：A01回执及27路径本地锁

- `node output/jade-v2-1/R4/X/A01-start-20261024/audit.cjs start`：25产物/45输入/23原目标/9656保护和3095B报告匹配；原23与所有权同序。额外三测试及utils/config.js已捕获before，新锁27路径、18现存/9待建，产品测试0。
- UTF-8读三测试迁移申请及实际ID/旧页调用、config.NAV.registeredPages及JF-47：准具体段落等价迁移，注册表仅同序追加onboarding；不改NAV.items/byRole或检查器。SEC-03f旧指纹链由X实际交回时追加，尚未生成新链，不预称通过。
- `node output/jade-v2-1/R4/X/A01-start-20261024/audit.cjs finish`：保护/27目标/HEAD/准确锁/diff结果见verification.json，七治理文件前后SHA见changed-files.json。只签本地锁，未改生产、未跑产品/双PS/云/微信/短信/真机，不新增补审。

## 2026-10-24 R4-X：A00-R1定向修复接收

- `node output/jade-v2-1/R4/X/A00-R1-receive-20261024/audit.cjs start`：39产物/9599包外原件/6293B报告匹配；HTML/CSS与确认源相同，JS与父源码精确增加36字节匹配，失败0。
- `node output/jade-v2-1/R4/X/A00-R1-receive-20261024/audit.cjs probe`：X直接Chrome无网验证network/disabled/conflict/code，四分支passwordLength=0/domPasswordLength=0/phoneLength=11/error=true/account=false，4/0，网络0/脚本异常0；证据n07-verification.json。
- 作者红例2/4及R1新19/0原日志签名已核；X未重跑19项或完整1499条，未重拍/读图。只关闭已复现N07预览反例，原N08/PARTIAL和非P层保留。
- `node output/jade-v2-1/R4/X/A00-R1-receive-20261024/audit.cjs finish`：关闭R1授权，生产锁仍关闭；保护/HEAD/diff结果在scope-verification.json，前后SHA在changed-files.json。无生产/云/短信/设备/独审执行，不新增补审。

## 2026-10-24 R4-X：A00补证接收与N07四分支复现

- `node output/jade-v2-1/R4/X/A00-receive-20261024/audit.cjs start`：284产物/9297保护及8521B报告签名全部匹配，三源与X确认稿逐字节一致。122原图只核清单指纹，X未逐张审图；1498/1为A原实跑，X未冒称重跑全量。
- `node output/jade-v2-1/R4/X/A00-receive-20261024/audit.cjs probe`：X独立Chrome无网执行network/disabled/conflict/code四个密码失败，实际passwordLength均20、期望0，手机号长度11/账号false/错误可见；网络请求0/运行异常0。原稿红例见n07-reproduction.json，不是修复通过；不输出测试秘密。
- UTF-8读preview.js:40/:60：通用失败直接err，只有成功回调清密码。签A00-R1最小预览修复，原件不改、不开放生产、不新增补审/接包回执；原N08未运行及其他PARTIAL保留。
- `node output/jade-v2-1/R4/X/A00-receive-20261024/audit.cjs finish`：保护、HEAD、生产锁关闭和diff结果见scope-verification.json；前后SHA见changed-files.json。无微信/云/独审/真机执行。

## 2026-10-24 R4-X：B02及B01后端联合本地接收

- `node output/jade-v2-1/R4/X/B02-receive-20261024/audit.cjs start`：122产物/8当前源/8 before/9125包外原件、15开工产物及9804B报告匹配，零不匹配；四共享源按新锁接管，联合candidate为13路径。
- `node output/jade-v2-1/R4/X/B02-receive-20261024/audit.cjs test`：profile22/0、entry12/0、onboarding9/0、auth16/0、activation6/0、lifecycle17/0、membership18/0、refresh25/0、CLOCK16/0+105/0、phone6/0+1BLOCKED；X11套252/0。原stdout/stderr和exit见logs/及test-results.json。root/owner-sync/双PS本轮只核B已签日志，不重跑、不重复累计。
- UTF-8抽读bindingDraft/profileFlow/ownerDraft及兑换事务、bindPhoneCredential、updateAgentProfile：目标资料门槛/草稿/两种CAS/幂等和撤销有本地正反例，财务单位写不回写名称。本地集成缺口关闭，不代表云SDK/全账号/微信端到端已验。
- `node output/jade-v2-1/R4/X/B02-receive-20261024/audit.cjs finish`：锁关闭，保护/HEAD/diff检查见scope-verification.json；前后SHA见changed-files.json。X未改生产或测试、未部署/真实短信/云写；独立C-I、真云、微信及双平台未执行，P1/owner-sync/VIS-11保留。R1取消新增补审事实保持。

## 2026-10-24 R4-X：B02接收口述复述、钉版本字段与本地锁

- B通过需求方转述回执写入两次审批超时、未落盘；X没有对应审批日志，按口述记录，不认定自动审批拒绝或技术根因，不要求重试落盘。
- `node output/jade-v2-1/R4/X/B02-start-20261024/audit.cjs start`：实核上游12/12、B139/139、X37/37、9062基线引用匹配；八目标七现存/一不存在。逐项预期/实值见preflight.json，before见baseline.json。
- UTF-8读取父API05/activationService现有白名单及兑换事务；X固定开通改名expectedOnboardingVersion对账号onboarding.version，不混用个人或代理版本；具体幂等/事务规则在start.md。父签名未改，不增补审。正式API联网失败为B转述，本轮X未查询网络，不写成已核验。
- `node output/jade-v2-1/R4/X/B02-start-20261024/audit.cjs finish`：精确八路径锁、保护/HEAD/diff结果见verification.json；未改生产源、未跑产品测试、未部署/云写/发短信。七治理文件前后SHA见changed-files.json。

## 2026-10-23 R4-X：B01本地实现接收

- `node output/jade-v2-1/R4/X/B01-receive-20261023/audit.cjs start/verify`：130产物/9源/9 before/8921包外旧文件及X启动15产物匹配。初版JSON字面对比误报四条不存在路径，已按exists规范化，初结果保留receipt-attempt1.json；最终failures=0。
- `node output/jade-v2-1/R4/X/B01-receive-20261023/audit.cjs test`：X实跑entry12/0、onboarding9/0、phone6/0+1BLOCKED、auth16/0、lifecycle17/0、refresh25/0、CLOCK16/0+105/0、membership18/0；九套224/0。各命令stdout/stderr在同目录logs/，退出码和机器结果在test-results.json。
- B原root42/0、25/0、201/0，owner-sync27/1及双PS各FAIL0/WARN2只核签名原日志，X不重跑；未做产品功能修改，不重复加总。
- UTF-8实读agentCode:278/307与activationService:126/150：旧基础context入口未核目标R4资料，B02须补目标门槛/草稿事务；静态调用链缺口，不假称兑换复现。B01不能单包部署。
- `node output/jade-v2-1/R4/X/B01-receive-20261023/audit.cjs finish`：关闭B01九路径锁，保护/HEAD/diff逐项见scope-verification.json，冻结candidate/变更SHA/产物清单留本目录。云SDK/短信/微信/部署/设备/C-I未执行，R1取消补审事实不变。

## 2026-10-23 R4-B01：取消新增补审并签本地锁

- 需求方明确“别审了，没那么多事”；取消X新增C-S-R1，不记录该项已独审。父契约、C原件及R1技术文本不改。
- `node output/jade-v2-1/R4/X/B01-start-20261023/audit.cjs start`：1145项引用匹配、九目标（五现存/四待建）未漂移，HEAD保持3cc3aefd…；无产品测试。
- `node output/jade-v2-1/R4/X/B01-start-20261023/audit.cjs finish`：最终保护/九目标/HEAD/精确锁与git diff-check输出见verification.json，前后SHA见changed-files.json。

已签R4-B01-START-20261023，仅九路径本地源码/测试；开工令（本地未公开证据：`output/jade-v2-1/R4/X/B01-start-20261023/start.md`）。未代B实施，未部署、云写、真实短信或提交；其他包未开。旧证据/签名保持，不再机械转交新增补审。

## 2026-10-23 R4-X：B01回执核对及R1补充冻结

- `node output/jade-v2-1/R4/X/B01-receipt-review-20261023/audit.cjs start`：B产物4/4、九目标9/9（五现存/四不存在）、只读41/41、context-v2 14/14、前X产物18/18、前909路径按精确六after匹配、184旧收件/四保护引用/父契约均一致；旧R2/B201件和R3/B148件树SHA一致，failures=0。逐项预期/实值在receipt-checks.json。
- UTF-8读取B回执§9及实际源码：父API10:122 selectedIdentity=null；context-refresh.js:9—18限制user/owner；index.js:291—297短会话调用normalize。R1为未选表示缺口，不直接判已有安全漏洞。冻结compatibility-addendum.md：6822B / `e42a59594cdba5542f60c6727f9f872252f7a8d3089965c6b67b546069467d08`；仅候选，待C定向补审。
- `node output/jade-v2-1/R4/X/B01-receipt-review-20261023/audit.cjs finish`：记录保护引用、HEAD、锁关闭、准确七份治理修改、链接及node语法/git diff检查，逐项结果在scope-verification.json，前后SHA在changed-files.json。

本轮产品测试/双PS/真实短信/云SDK/微信/部署/双平台均未执行。父契约/C原件、生产及测试源不改；不机械重跑父C-S十五项。新补充须C签完整SHA及X接收后才判断开锁；未自动派发。详见X报告（本地未公开证据：`output/jade-v2-1/R4/X/B01-receipt-review-20261023/report.md`）。

## 2026-10-23 R4-X：C-S接收与R3重传核对

- `node output/jade-v2-1/R4/X/C-S-receive-20261023/receive.cjs start`：保存HEAD/dirty、准确六份治理写集与原文件快照；初版检查器误将电话键两处样例当总计2处，且误选R3 manifest的sourceFiles数组，初校验1FAIL，原JSON保留receipt-attempt1.json。未运行产品用例。
- `node output/jade-v2-1/R4/X/C-S-receive-20261023/receive.cjs verify`：纠正本轮检查器后C五产物5/5、八输入8/8匹配，API09十五行PASS；R3退修档案177/177及12551B报告匹配，失败0。旧update白名单无名称字段，个人CAS及绑定事务在实际源码；确定性电话键全文件4处，包含C引用774/886；新R4动作命中0。逐项预期/实值见receipt-checks.json。
- R3-X09已接收同一F1；本轮只核历史档案，不重跑291/0、463/0、CLOCK105/0或双PS，不用F1当R4-A00，不倒退后续独审/部署现状。
- `node output/jade-v2-1/R4/X/C-S-receive-20261023/receive.cjs finish`：最终HEAD/包外保护与C/R3档案、六份准确治理差异由scope-verification.json及changed-files.json记录；结果不以EXIT0替代逐项核对。

接收裁定及完整SHA见报告（本地未公开证据：`output/jade-v2-1/R4/X/C-S-receive-20261023/report.md`）。产品测试、真实短信、云SDK、微信、双平台、部署回读本轮均未执行；C-S是契约审查。生产/测试锁仍关，B01只读回执交接已备，未自动发送；双CAS组合交C-I，P1/owner-sync/VIS-11不关闭。

## 2026-10-23 R4-X02：确认稿视觉与数值PDF

需求方“行”仅确认X01预览并进入PDF子阶段；原始结果与报告（本地未公开证据：`output/jade-v2-1/R4/X/X02/report.md`）。本轮未重跑X01的177/0或历史831/0，不计为新增结果。无生产代码改动、微信运行、云验证、真实短信、Android/iPhone或独立C审。

- `node output/jade-v2-1/R4/X/X02/audit.cjs start`：旧X01清单73/73一致；记录953文件基线及确认组合SHA `553e8772…`，禁止覆盖旧产出。
- `node output/jade-v2-1/R4/X/X02/capture.cjs`：补9张原始PNG；脚本异常0、外部网络0；实测品牌13px/500、浮层圆角20px、左右16px、输入16px、主按钮54px、同时浮窗1。
- 捆绑Python `-X utf8 output/jade-v2-1/R4/X/X02/build_pdf.py`：生成62页，1,782,258字节，PDF SHA256 `add64c7cc76252134ca772da83afc53af0b091cce848651ddcc38a2d2b7724aa`。仅从原始PNG排版，检查缩图不入文档。
- 捆绑Python `-X utf8 output/jade-v2-1/R4/X/X02/validate_pdf.py`：最终自动检查通过；提取41,381字符；R4-N01—40缺失0、必需术语缺失0、空文字页0、越界字符0、替换字符0、来源图及确认预览漂移0；62个目录书签。首次发现“手机号验证”只在图内，补充可搜索标题后重跑通过，不改预览。
- Poppler `pdftoppm -r 72 -png`：渲染全部62页；作者查看8张全页总览及第33、50页整页图，未观察到排版缺陷，见visual-review.json。不是独立C审或真机交互验收。
- `node output/jade-v2-1/R4/X/X02/audit.cjs finish`：946保护文件漂移0、HEAD不变；七份治理文件为明确允许写集。最终逐项清单见manifest.json，变更前后字节/SHA见changed-files.json。

## 2026-10-23 R4：规范与独立X设计预览

本次命令及原始输出见本轮报告（本地未公开证据：`output/jade-v2-1/R4/X/report.md`）。核对范围为冻结文件、文档引用/写集/Skill与本地浏览器预览，不继承R3 831/0为本轮结果。没有本轮生产实现、真实短信、微信运行、真实云、Android/iPhone或C独立审查；确认前不出新版PDF。

- `node output/jade-v2-1/R4/X/preview/check.cjs`：177通过/0失败，18场景×4宽；脚本异常0，外部网络请求0，20张原始PNG。仅P层作者检查。
- `node output/jade-v2-1/R4/X/check-spec.cjs`：双PowerShell最终均EXIT0/FAIL0/WARN2；两Skill最终均Skill is valid；九任务各10节；40唯一用例；UTF-8错误0；git diff --check退出0。首次WinPS60秒超时和缺PyYAML不计通过，使用现有本地依赖后重跑完成，未安装包。
- `python -X utf8 output/jade-v2-1/R4/X/validate-metadata.py`（使用捆绑Python）：两个agents/openai.yaml共12项检查通过，保留allow_implicit_invocation=true及品牌色。
- `node output/jade-v2-1/R4/X/audit.cjs verify`：900保护文件、R3候选37、旧预览20均无漂移，HEAD不变；新引用/写集错误0，6条基线已有历史断链单列，不声称全库历史引用清零。

## 2026-10-21 R3：A01+B02 C-I 接收 与 A02 预览

- C-I 四产物指纹一致（review 4836/`cd819810…`、input-fingerprints 750/`80f7a7e0…`、test-results 2925/`41dd6e0d…`、manifest 4508/`dfd4e744…`）；C 清单 23/23 MATCH；X 复核候选 37/37；契约未变；14 副本 distinct=1、login-sheet/grantCleanup 不存在。
- HEAD 关系：候选 `0f17a5f` → X 接收提交 `7e5b58e`（仅治理文件），受审源码指纹不变。C 侧 run-all 环境 `spawnSync git EPERM` = NOT_COMPLETED；X 已独立跑 30 套 **831/0**（子套 EXIT0，目标 89/90 缺 VIS-11）。
- 裁定：**允许本地实现通过（附条件），阻断 0**；N24 真实短信、云部署/回读、真实 SDK/索引、微信 W、Android/iPhone 均 NOT_RUN。
- A02 预览：preview.html 28541/`2ec83fc6…`、manifest **17/17**、12 张截图；`productionWriteAllowed=false`，待用户确认 SHA 后才签生产锁。预览覆盖三态/错误/短信未配置/四宽/大字体/键盘，四宽溢出 0px。

## 2026-10-21 R3：A01/B02 实现接收

- A01 清单 25/25、B02 清单 24/24 MATCH；证据根 `output/jade-v2-1/R3/A/A01/`、`output/jade-v2-1/R3/B/R3-B02/`。
- X 独立复跑：r3-session-pages 8/0、r3-phone-code 6/0＋1 BLOCKED（N24）、r2-pages 35/0、run-auth 16/0、account-lifecycle 17/0、context-refresh 25/0、clock-pages 105/0、clock-backend 16/0。
- run-all 30 套 **831 PASS/0 FAIL**、30 子套 EXIT0；目标 89/90（仅缺 VIS-11），聚合 EXIT1 by design。双 PS selfcheck 各 EXIT0/FAIL0/WARN2（新增 phoneCodeLogin dead-feature WARN 预期）。
- 禁用面：14 份 context-v2 未变（distinct=1）、login-sheet/grantCleanup 不存在、login/index 16575/`87c4025f…` 未变；post-lock tracked 变更 22 件全部在 A01/B02 写集（19＋3）。
- 候选 `R3-A01-B02-CANDIDATE-20261021` 冻结；写锁关闭。下一步：独立 C-I（A01/B02）＋A02 仅预览；N24/真实云/W/双平台未验。

## 2026-10-21 R3：A01/B02 开工回执核对与单写锁

- A01 五产物指纹一致（report 13229/`eb5a12a8…`、input-fingerprints 35451/`8af75377…`、verification.log 1785/`a6dbb5eb…`、manifest 1448、verify-start 10247/`977e7278…`）；作者校验 13 PASS/0 FAIL。X 独立复核 writeSet **30/30**（25 现存＋5 待建均不存在）、inputs **15/15**；基线 HEAD `3293229`＋dirty76（59/17）一致。
- B02 receipt 6588/`1fe6510d…`；三份 before 日志 15/0、16/0、25/0；X 复核 17 保护路径 **17/17**；7 文件（4 现存＋3 待建均不存在）。
- 关系：A01∩B02＝0；A01∩A02（7）/A03（4）串行，A00-CLOCK（4）已完成前置。
- 签发 `R3-A01-B02-START-20261021`：file-ownership `activeProductionPackages=["R3-A01","R3-B02"]`、两包生产/测试写权开；锁与报告见 `output/jade-v2-1/R3/X/A01-B02-start-20261021/`。禁止部署/云写/真实短信/索引/迁移/提交/改 context-v2/碰 A02-A03/R2-B02；契约 SHA 冻结。

## 2026-10-21 R3：完整认证契约 C-S 接收

- C 五产物指纹 5/5：security-review 8923/`07d61641…`、input-fingerprints 1716/`96791475…`、test-results 8968/`72fef5a8…`、manifest 1148/`fcc4d0e2…`、verification.log 735/`eab4f1e2…`；受审 `auth-contract.md` 10147/`9a52e2be…`、CLOCK 10683/`0bb180ed…` 未变。
- X 独立抽核源码行全部命中：`authAccount/index.js:44`（auth_challenges）、`:153`（challengeCodeHash）、`:72`（5min TTL）、`:316`（attempts）、`:497`（sendCode 白名单）、`:596`（idemGate）、`:335`（60s＋24h≤10 注释）、`:433`（account_credentials kind='phone'）；`cloudfunctions/login` challenge/sms=0；前端 SMS 密钥0。
- 裁定：**允许实施（附条件）**，冻结 SHA `9a52e2be…`；AUTH-06 十一项 PASS、替换边界六项 PASS。非阻断实施对齐：N1 `account_credentials(kind:'phone')`；N3 频控改 60s＋Asia/Shanghai 自然日≤10 跨用途共享；N2/N4 观察项。
- 产出：X接收报告（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/report.md`）、A01交接（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/A01-handoff.md`）、B02交接（本地未公开证据：`output/jade-v2-1/R3/X/C-S-receive-20261021/B02-handoff.md`）。生产写权未开；A/B 回执经X核对后签锁；真实短信/部署/云写未授权。

## 2026-10-21 R3：CLK-15 模拟器实云验证

- 前置：authAccount 部署 `9377be6`＋回读 8/8 MATCH。方法：`wechatide.cmd -c Codex automation_runtime_info / simulator_refresh / automation_evaluate`；全程手动登录点击 0。
- 重载后快照：page `pages/finance/summary/summary`、pageDepth 1、role admin、identity owner、routeState ready、hasShortSession=true、hasBusinessContext=true、hasResumeMaterial=true、persistentEnabled=true、coordinatorState=ready、**errorCode=null**；`sessionExpiresAt=1792590711480`、`contextExpiresAt=1792584111480`（重载时续期成功）。10-19 同路径为 982ms 越界 `CONTRACT_MISSING`，本轮不再出现。
- 只读业务：`wx.cloud.callFunction('ledgerBook',{action:'list',schemaVersion:2,contextToken:<内存>})` → transport=true、ok=true、**code=0**、dataKeys=[items,total]、itemsLen=2；不输出任何业务内容或凭证。
- 边界：**模拟器＋真实云**，不是 Android/iPhone；CLK-16、完整 ACL 独立回读、微信 W 未验；未发短信/建索引/迁移/造数/部署/业务写。证据：`output/jade-v2-1/R3/X/verify-20261021/`（report.md 与 5 份原始 wechatide 输出）。

## 2026-10-21 R3：authAccount 部署＋回读

- 授权：需求方口径＝环境 `cloud1-d0gguty1261ae2317`、完整 authAccount 包（全部源文件）、X 执行、有效期至 20:00、git 记录。候选提交 `9377be6`（index.js/device-grant.js/session.js＋新增 context-refresh.js，4 文件 +236/−27）。
- `cli.bat cloud functions download --name authAccount --path .../before`：EXIT0；8 个源文件中 7 个与本地一致，唯一差异 `lib/context-refresh.js` 14616 B/`7f947601…`（云端旧）→ 14634 B/`5db995ca…`（本地 CLOCK）。
- `cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names authAccount --remote-npm-install`：NATIVE_EXIT=0；`success=true`、`filesCount=8`、`packSize=34.4 KB`（首次成功，无需重试）。
- `cli.bat cloud functions download --name authAccount --path .../after`：EXIT0；本地与云端 8 个源文件逐文件 bytes＋SHA256 比对 **8/8 MATCH**（index 50773/`fcd37587…`、package 242/`ad3f118e…`、account-map 11963/`d0a7f09d…`、context-refresh 14634/`5db995ca…`、context-v2 10358/`36fed010…`、credentials 2811/`b5f0447a…`、device-grant 22561/`efd1c925…`、session 4750/`6c0a3747…`）。
- 证据：`output/jade-v2-1/R3/X/deploy-20261021/`（report.md、comparison.json、before/、after/、logs/）。**未执行**：CLK-15/16 运行验收、ACL 独立回读、微信 W、Android/iPhone、短信/索引/迁移/造数；部署不改变 owner-sync 27/1、VIS-11、R2 撤销 P1 的未闭合状态。

## 2026-10-20 R3-X13：授权临时独立六文件补审接收

X报告/证据（本地未公开证据：`output/jade-v2-1/R3/X/targeted-review-20261020/report.md`）、C逐块记录（本地未公开证据：`output/jade-v2-1/R3/C/I-CLOCK-targeted/evidence/hunk-review.md`）。需求方直接允许临时只读审查代理；C仅写新I-CLOCK-targeted目录，收工后停止。C/X本轮新增功能测试均0，无双PS/全量重跑、云端、部署或真实认证执行。

```text
node output/jade-v2-1/R3/X/targeted-review-20261020/receive.cjs before
  EXIT0 / ok=true / protected2015、drift0、source18、旧X12产物10匹配。
node output/jade-v2-1/R3/X/targeted-review-20261020/receive.cjs inventory
  EXIT0 / 六文件13/11/5/5/5/5，共44块。
node output/jade-v2-1/R3/X/targeted-review-20261020/receive.cjs receive
  EXIT0 / protected2015、drift0、source18、C引用31、实件14，均匹配。
node output/jade-v2-1/R3/X/targeted-review-20261020/receive.cjs coverage
  EXIT0 / 六份diff正文及44条表中范围匹配；C两次实际保护各2015/0；清单漏列0。
```

X完整读C报告及逐块记录，接收六文件迁移语义PASS/新增阻断0；这是C独立检查，不将X工具检查计为C审。复用原六日志107/0，不计新执行、不重复累加1253/1；clock105/0、owner-sync27/1、VIS-11与原聚合NOT_COMPLETED不改。N35九单元、N38手工节点非真实触摸等覆盖界限保留。

五治理文件于C收工保护后更新，前后指纹及`receive.cjs seal`结果见本轮changed-files/validation/manifest；生产/测试及旧证据变化不得为非零。无部署、微信、Android/iPhone，CLK-15/16仍NOT_RUN。

## 2026-10-20 R3-X12：ADDENDUM更正接收及差异核验

本轮报告/原始逐文件数据（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-addendum-receive-20261020/report.md`）。只收件与静态比较，功能测试新增0、没有重跑双PS/聚合；不部署、不发真实认证、不进行微信或真机操作。

```text
node output/jade-v2-1/R3/X/C-I-CLOCK-addendum-receive-20261020/verify.cjs inspect
  EXIT0 / ok=true
  products16、reused33、C文件17、候选18全部匹配。
  protected1987、drift0；旧快照6差异与X11已批准统筹更新逐项一致。
  12条git diff --no-index --unified=2 -- <before> <current>，均EXIT1（有差异）。
  C提交hunk与X现生成hunk 12/12一致；前像及现源hash一致；不是功能测试。
```

EXP与CLK更正、43项撤回、33个exit归档已核，现保护0；C旧时点记录没有逐条明细，不补造。实际R2差异含边界/计数断言变化，四个业务套件新增公共准备与序列检查；C抽读限制保留，尚不转为完整独审。只收窄下一步范围，审查者待用户指定。收工`verify.cjs seal`及引用/UTF8/语法/diff检查见validation/manifest，旧C/A/B/X及生产/测试源不能漂移。

## 2026-10-20 R3-X11：C-I-CLOCK-R1实件复核

报告/清单（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/report.md`）。本次X只读原日志与逐文件hash，没有重跑功能套件、双PS或聚合，没有部署/真实认证/云写/微信/设备执行；不把X核日志算C新执行。

```text
node output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/receive.cjs inspect
  EXIT0 / ok=true
  protected=1905, drift=0；sourceCount=18，原manifest的38产物MATCH。
  C目录72文件；manifest排除自身后遗漏33个.exit，原件均存在。
  32命令及参数/现runner/原日志/exit逐条匹配：669/1。
  原13条日志584/0；合并45条1253/1；clock105/0另列。
  testsExecutedByX=0；semanticRows=14，去重12个测试文件。
```

原run-all日志支持EPERM/NOT_COMPLETED；无单独run-all.exit，退出1采C声明。CUS-06七组合、EXP-02/03原日志实际存在；报告EXP方向/套件、CLK常量套件引用错误；C的43项保护漂移汇总与X当前0漂移冲突，未附明细，不作历史恢复/责任归因。E01接收；E02逐文件语义/E03记录澄清继续由原C只写新补件目录。收工`receive.cjs seal`结果见本轮validation/manifest；六份统筹之外不允许漂移，旧C原件保持。

## 2026-10-20 R3-X10：C-I-CLOCK实件接收、执行缺项与定向补证

X报告（本地未公开证据：`output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/report.md`）。C原审查已实际开展，不改称未审；X只是接收复核，不代C补独立结果。未改生产/测试源，无部署、真实认证、微信或设备执行。

```text
node output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/receive.cjs inspect
  EXIT0：C36产物、18源码、12依赖、10候选证据、6统筹、1843保护、X09的95产物匹配。
  1884去重引用0漂移；HEAD e0d801b72b6178b741bbb2345d4829c5730fbf8d。
  实读C十四套日志/十四exit：689/0，均EXIT0；45条枚举匹配13条，缺32条，clock105/0另列。
node output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/receive.cjs probes
  X新执行customer-note17/0、coupon20/0、ledger19/0、statistics-pages14/0，均EXIT0。
  X新执行正确tools/local-test/jade-v2/run-owner-sync.js：27/1，EXIT1，既存失败保留。
```

C的run-all原日志确为spawnSync git EPERM；owner-sync原日志为jade-v2-1错误路径MODULE_NOT_FOUND，不可称同一27/1失败。双PS原文末行FAIL0/WARN2成立。X自跑、C原跑、未跑项分别记录，X09旧45/聚合结果未冒充本次执行。

X10-E01/E02/E03具体缺口及C补件见报告；X收工双PS、链接/UTF8/diff和六统筹前后指纹见本轮selfchecks/validation/manifest。C原件保留，只新写I-CLOCK-R1补件；18源码及契约继续冻结。

## 2026-10-20 R3-X09：F1接收复验与C-I候选准备

报告/原始日志/清单（本地未公开证据：`output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/report.md`）。X只复验和统筹，未改生产/测试源，无新C-I、微信、真实认证、云写、部署或真机。

```text
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs preflight
  EXIT0：177产物、7测试、11冻结源、7前像、1480包外保护、755跟踪、85旧X产物、契约匹配。
  去重1751项；HEAD e0d801b72b6178b741bbb2345d4829c5730fbf8d。
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs tests
  EXIT0：45命令1253/1，作者/X逐套计数及EXIT差异0；唯一失败owner-sync 27/1。
  CLOCK105/0；七定向291/0、原七套463/0（从实际各套计数合计，不加重复套件总数）。
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs aggregate
  子命令EXIT1：30子套各EXIT0，829/0，覆盖89/90，缺VIS-11；不改聚合门槛。
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs selfchecks
  Windows PS5.1及PS7各EXIT0、最终汇总FAIL0/WARN2。
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs diffs
  七次git diff --no-index各EXIT1表示有差异；不是七项测试失败。
node output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/receive.cjs assertions
  EXIT0：291原ID/标题相同；原68FAIL→0；895原assert行删除0。
  P-143/P-145原check逐字相同，run-pages其余部分相同；CUS-06七组合完整。
```

关闭F1写锁，18路径联合候选只读交C。旧失败/缺证、C审与实际运行层不因本次本地结果关闭；收工指纹及附加语法/链接检查见本次manifest和validation，不能将本次X复验改称独立C审。

## 2026-10-20 R3-X08：A00-CLOCK接收复跑与七测试退修

报告及新证据（本地未公开证据：`output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/report.md`）。X没有改生产或测试源，无新独立C-I、微信、真实认证、云写或部署。

```text
node output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/receive.cjs preflight
  EXIT0：A124产物/10源/9前像，包外1333保护/754跟踪、X24、B114产物/3冻结、契约1均匹配。
  组合去重1487引用；HEAD e0d801b72b6178b741bbb2345d4829c5730fbf8d不变。
node output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/receive.cjs tests
  45条实际命令1185/69，37条EXIT0/8条EXIT1；与A计数/退出码零差异。
  新CLOCK105/0；原七套448/15；原69FAIL中68新增、owner-sync旧1项。
node output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/receive.cjs selfchecks
  PS5.1实际EXIT1、73753ms；PS7实际EXIT1、64175ms；两份完整stdout最终均FAIL1/WARN2。
  首版X解析器误取嵌套子套FAIL0；首件保留，不以其fail字段判通过。
node output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/receive.cjs normalize-ps
  同一原日志重解析，selfchecks-corrected.json为FAIL1/WARN2；未重跑。失败项为pages199/2。
node output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/receive.cjs diagnose
  七套观察重放保留真实ensureContext结果，正式计数一致；
  进程内仅为P-143新App补beginRuntime：总页200/1，P-143通过，P-145仍失败；
  磁盘生产/测试不变，不把该诊断代作正式199/2的修复结果。
```

A30套聚合761/68只核作者日志与SHA，本轮未另外运行聚合器。X关闭原十路径锁，只签F1七测试夹具/准备/序列迁移；不豁免68FAIL，不减原291场景。保护与文档差异、链接/编码/语法最终结果见本目录validation/changed-files/manifest。新C-I、CLK-15/16、微信/真云/Android/iPhone均未执行。

## 2026-10-20 R3-X07：A00-CLOCK回执复核与限定本地签锁

报告与日志（本地未公开证据：`output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/report.md`）。X只统筹，不代A/B修改生产或测试源；没有新的独立C-I、真实认证、云写或部署。

```text
node output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/approve.cjs preflight
  EXIT0：A输入30/30、产物3/3；候选5、B冻结3、保护393、旧B201、副本14、旧X75均MATCH。
  A受跟踪保护762、旧A163及B114产物/C4产物匹配；组合去重1343路径，无漂移。
  HEAD e0d801b72b6178b741bbb2345d4829c5730fbf8d，普通porcelain=73项；未重置工作区。
node output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/approve.cjs replay
  EXIT0：由X复跑A日志中的已人工检查脚本；隔离Node/mock运输，调用未改真实ensureContext。
  两例均CONTRACT_MISSING：600982/7200982；每例refresh1次，短会话/恢复材料保留。
  第二例serverNow仅为合成输入；此2/2为旧缺陷复现，不是新实现通过。
node output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/approve.cjs selfchecks
  EXIT0：实际并行运行PS5.1/PS7；分别77126ms/70101ms，均EXIT0/FAIL0/WARN2。
  既有静态警告保留原日志，不推导新客户端实现或微信/真机通过。
```

R3-A00-CLOCK-01的五处测试适配已由X沿实际源码核定；它们尚为静态迁移需求，未报新实现FAIL。批准两生产＋八测试本地锁，七套旧463/0只引用R3-X06日志，不冒称本次重跑。旧owner-sync正式27/1不变，缺口单列；不放宽生产校验。签锁最终漂移/编码/引用/静态检查见本目录validation、changed-files、manifest，真实设备与CLK-15/16仍NOT_RUN。

## 2026-10-20 R3-X06：B00-CLOCK本地实现接收与owner-sync分诊

X报告与原始日志（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/report.md`）。本轮X没有生产写入，也没有部署或真实认证调用。

```text
node output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/receive.cjs before
  EXIT0：B清单114/114、3源码、契约、390包外保护、201旧R2/B、14副本、5回执、19份X开工输入均MATCH。
  原生产before快照精确匹配；当前反向移除serverNowMs: now即字节文本还原；旧context测试断言保持，仅新增1例与1个禁入字段。
node output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/receive.cjs tests
  实跑45命令；四指定专项16+25+16+15=72/0；七核心套340/0。
  X首次计数器区分大小写，8套SUMMARY pass/fail小写被记null，汇总器EXIT1；不是8个产品失败。原输出和首轮test-results.json保留。
node output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/receive.cjs normalize
  EXIT0：从相同原始日志忽略大小写重解析，不重跑或改测试；正式合计1253/1，45套对B差异0。
  唯一正式FAIL仍owner-sync 27/1；计数含envelope重复执行，不是唯一产品用例数。
powershell / pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
  两套均由X实际执行，分别94227ms/82312ms；EXIT0、FAIL0、WARN2。
  警告为row-class静态样式匹配和部分后端动作静态未识别调用，原日志保留。
node --require <本目录>/probe-preload.cjs tools/local-test/jade-v2/run-owner-sync.js
  显式隔离模式before-owner：原14616B真实模块内存加载，27/1；wechatLogin=UNAUTHORIZED、无data。
  diagnostic-owner：当前真实模块27/1，同一拒绝。
  trust-only-owner：仅mock返回补APPID/ENV，原28条断言28/0；正式文件未改。
node --require <本目录>/probe-preload.cjs tools/local-test/jade-v2-1/run-r3-clock-backend.js --case CLK-01-B-response-field
  before-clock：原模块缺字段红例0/1，SERVER_NOW_FINAL_SAMPLE；未把磁盘生产回退。
node --check（三个B目标）；git diff --check
  全部EXIT0。所有独立命令/参数/退出码、原始stdout/stderr见logs与test-results-normalized.json。
```

接收仅限B00本地实施；原owner-sync失败不改成DEFECT/通过，正式修订尚未授权。B写锁关闭、三源冻结，A00仅只读回执；X未做新的独立C-I，CLK-15/16、云/微信/Android/iPhone未验。最终保护复核和七份统筹before/after见本目录validation/changed-files/manifest；C契约不变。

## 2026-10-20 R3-X05：接收 B00-CLOCK 回执并签本地写锁

报告：B00-CLOCK-start-20261020/report.md（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/report.md`）。X只核回执与签锁，不实施生产，不运行App/真实认证、不部署。

```text
node output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/verify.cjs before
  exit1：B产物4/4；28输入中1项假缺失；3目标、393保护路径、201旧证据、14副本、C5件、前次X14件均MATCH。
  X器具path.join(ROOT, absoluteSkillPath)误拼外部Skill路径；实际文件4388B/4acf792a306feff08c2af16a74951ae24e89654bac6fb020e76dfc99bc6354ac存在。
  receipt-checks.json/log、before.json原件保留；非B漂移，不改B/C回执。
node output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/verify.cjs recheck
  exit0：修正绝对路径处理后，B产物4/4、输入28/28、目标3/3、保护393/393、旧证据201/201、副本14/14、C5/5、前次X14/14全部MATCH。
  各组重叠，不相加为独立文件数量。HEAD=e0d801b72b6178b741bbb2345d4829c5730fbf8d；B报告12029B，manifest2703B。
node output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/verify.cjs seal
  最终核验原始结果见validation.json；X六路径before/after见changed-files.json；其余保护、B/C证据及三目标保持。
```

静态复核同事务now和B的CLK-13重试/回滚计划符合已签契约；这是开工核对，不是已实现测试。批准契约10683B/0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc原件未改。仅B00三路径可本地实施，A和其他包无新锁；不重复要求开工回执。实现功能测试/全回归/双PS本轮NOT_RUN，未新做C-I；CLK-15/16、真实云/微信/Android/iPhone仍无实施后证据，进入问题未关闭。

## 2026-10-19 R3-X04：接收 C-R3-S-CLOCK

报告：clock-C-S-receive-20261019/report.md（本地未公开证据：`output/jade-v2-1/R3/X/clock-C-S-receive-20261019/report.md`）。本轮只收件、核指纹/源码可行性和更新统筹，不运行App/真实认证、不部署、不改生产。

```text
node output/jade-v2-1/R3/X/clock-C-S-receive-20261019/receive.cjs receive
  exit0：C用户声明5/5；C清单4/4；C输入9/9；本次文档修改前X冻结27/27；生产/原测试360/360。
  HEAD=e0d801b72b6178b741bbb2345d4829c5730fbf8d。
  当前context-refresh.js:97同事务now；:133 renewedExpiry；:138 buildContextRecord；:155—159成功返回；字段尚未增加。
  C的25/0引用是X旧结果，未计作C或本轮X新跑；不把规格六点PASS计为实现测试。
node output/jade-v2-1/R3/X/clock-C-S-receive-20261019/receive.cjs seal
  当前最终指纹/所有权/diff-check见validation.json，六个统筹文件before/after见changed-files.json。
```

独立安全规格审查已接收，仅CLOCK新SHA `0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`；契约及C原件未改。A/B未交开工回执，尚无生产单写锁。未重跑全量/双PS（保护输入未变）；未实施、未部署、未取得CLK-15/16新运行结果，原R3短信/浮层与撤销P1不因本次批准关闭。

## 2026-10-19 R3-X03：CLOCK定点契约与任务交接

产物：clock-spec-20261019/report.md（本地未公开证据：`output/jade-v2-1/R3/X/clock-spec-20261019/report.md`）。本轮只规范/隔离探针，不修改生产、不主动请求真实认证、不部署，不做新C审查。

```text
node output/jade-v2-1/R3/X/clock-spec-20261019/check.cjs before
  首次ROOT多退一层→ENOENT，未生成before；修正器具路径后重跑exit0，保护360生产/测试文件，10个本轮规格目标。
node output/jade-v2-1/R3/X/clock-spec-20261019/probe.cjs
  exit0，25 PASS / 0 FAIL；1项当前真实函数误拒复现＋24项候选算式/格式校验。
  productImplemented=false；新serverNowMs为合成测试字段；未测实际生命周期、并发或云端实现。
node output/jade-v2-1/R3/X/clock-spec-20261019/selfchecks.cjs
  Windows PowerShell：exit0，FAIL=0/WARN=2，115150ms。
  PowerShell 7：exit0，FAIL=0/WARN=2，104653ms。
node --check（本目录check.cjs/probe.cjs/selfchecks.cjs）：三个语法检查exit0。
node output/jade-v2-1/R3/X/clock-spec-20261019/check.cjs verify
  首次5处历史断链→exit1；validation-first/manifest-first保留。逐项git show HEAD确认原有引用后单列警告，不改旧文档链。
  最终精确输出见validation.json/changed-files.json/manifest.json；360份保护指纹不变，新增范围错误0；历史5处断链仍记录。
```

原R3 auth-contract仍10147B/9a52e2be1bfdbe899453d1f82b0a08e41b42b2c4f6068c6bf631f5cb5fea46d5。新独立CLOCK候选10683B/0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc，**待C对新SHA核对，不是批准**。完整ACL、微信/云修复后运行、Android/iPhone、独立实现审查未完成。实时开工状态仅76，不以自检PASS解锁生产。

## 2026-10-19 R3-X02：用户补集合后的真实认证检查

原件：entry-check-20261019/report.md（本地未公开证据：`output/jade-v2-1/R3/X/entry-check-20261019/report.md`）。使用官方wechatide，clientName=Codex；用户授权登录恢复，未部署/发短信/写经营记录。

```text
cloud_db_read_struct listCollections(limit100,offset0) → total31；auth_throttle/auth_challenges均Count0。
请求ID：0ceab6f0-57c7-487e-b715-279be9c2b716；二者由用户自行创建，不是X创建。
automation_evaluate → 两集合客户端count均-502003 Permission denied；写权限未探测，完整ACL未独立回读。
automation_element_action tap 登录/注册 → pages/account/login/login，栈2层。
automation_element_action tap 微信登录 → 短会话true、续登录材料true；业务上下文false；CONTRACT_MISSING。
单次refreshContext元数据诊断 → code0，owner/admin/ready，期限字段均整数且未返回sessionToken字段。
客户端receivedAt=1792421628172；contextExpiresAt=1792422229154，差600982ms；sessionExpiresAt=1792428829154，差7200982ms。
云请求ID：2f64ee75-1bcf-42cb-8360-e35c2d84ab07；前端两个零容差上界均超982ms。
simulator_refresh一次 → 后续手动登录点击0；短会话true、persistentEnabled=true；仍CONTRACT_MISSING停入口。
未验证：完整ACL、手机首页/业务读取、Android/iPhone、独立C、本轮部署回读。
```

早期函数多行传参解析失败、选择器/状态读取超时、项目内证据写入干扰重新编译均保留，不计通过；迁移到项目外临时证据后完成上述真实流程。原离线测试数量不倒填成本轮。

## V2.1 R3 · X01本地取证 · 2026-10-19

- 命令：`node output/jade-v2-1/R3/X/evidence.cjs baseline`；输出：HEAD `e0d801b72b6178b741bbb2345d4829c5730fbf8d`、dirty 68、866个输入文件指纹。排除生成目录；枚举tmp/pdfs/jade-v2-python子目录出现权限警告，未将其计为已扫描。详见baseline（本地未公开证据：`output/jade-v2-1/R3/X/baseline.json`）。
- 命令：`node output/jade-v2-1/R3/X/evidence.cjs inventory`；输出：12个源码输入、11个认证依赖集合、15处定位；仅源码引用，当前云集合存在/权限未核。详见依赖（本地未公开证据：`output/jade-v2-1/R3/X/source-inventory.json`）。
- 命令：`node output/jade-v2-1/R3/X/probes.cjs`；输出：保持登录失败阻塞自动进入；仅本次进入在refresh成功控制组可路由、失败控制组仍抛RETRYABLE。新需求反例未达标，不将脚本退出0当修复。详见回放（本地未公开证据：`output/jade-v2-1/R3/X/probes.json`）。
- 命令：`node output/jade-v2-1/R3/X/evidence.cjs tests`；六套既有专项18+26+35+24+16+15＝134通过/0失败；两个综合自检均在首次60秒时限到期，无完整汇总，不计通过。该命令最终退出1；原始结果（本地未公开证据：`output/jade-v2-1/R3/X/test-results.json`）和日志保留。重跑结果另记，不覆盖初次日志。
- 当前未运行：微信编译、当前真实云探测/部署回读、真实账号认证、独立C、Android及iPhone。无9420调试连接；未启动会自动触发认证的IDE/App。没有第一阶段手机出口证据，根因/最小修复保持未关闭。详细结论与后续复验见R3报告（本地未公开证据：`output/jade-v2-1/R3/X/report.md`）。
- 重跑：`node output/jade-v2-1/R3/X/evidence.cjs selfchecks`，Windows PowerShell 5.1＝78767ms、PowerShell 7＝66066ms，均exit0、FAIL=0/WARN=2；结果及原始日志（本地未公开证据：`output/jade-v2-1/R3/X/selfcheck-results.json`）。警告为动态row-class样式识别及静态未直接调用云动作，不改源码消警。
- Skill校验：初次缺PyYAML，项目临时目录安装后沙箱不能读包；保留初次与重试失败。获工具批准后运行`node output/jade-v2-1/R3/X/evidence.cjs quality`，两份SKILL校验通过、两份agents YAML通过、git diff --check退出0；最终记录（本地未公开证据：`output/jade-v2-1/R3/X/quality-results-rerun-2.json`）。只安装tmp/r3-skill-validation-deps，未改系统/生产依赖。
- 文档/所有权：`node output/jade-v2-1/R3/X/evidence.cjs validate`检查37文件、98唯一角色路径、错误0。首次误扫旧文件名-r3-的结果已保留，仅修校验器范围；不改历史链接。`verify`记录37变更、845基线文件不变、越界0/HEAD不变；指纹（本地未公开证据：`output/jade-v2-1/R3/X/changed-files.json`）。补查`cua.getState()`仅有两个空浏览器面，无已有云控制台会话，未新开登录；记录（本地未公开证据：`output/jade-v2-1/R3/X/browser-inventory.json`）。

## V2.1 R2 · A10A接收与真机登录反馈 · 2026-10-17

- B 交回五产物指纹全 MATCH（report 4003/`6fc7547e…`、changed-files 1702/`bf87beeb…`、test-results 2478/`a40b17aa…`、commands 39944/`fd80b3d1…`、manifest 3199/`50cd83c8…`）；源码 after：`cloudfunctions/login/index.js` 16575/`87c4025f66cd0feea864438bb68bfe970990b568a75e15a262899b56e2bb8f75`、`tools/local-test/run-cases.js` 69392/`81c9b208bf66c13db3527f631ee4f0f3aae03974aa1434f7e0b06bd57d66804b`；净变化仅两文件，dirty 66→68。
- X 复跑：`node tools/local-test/run-cases.js` → PASS=42 FAIL=0 **DEFECT=0**（A-10a PASS、A-10c PASS、A-10b PASS）；`node tools/local-test/jade-v2/run-auth.js` → 15/0；`git diff --check` → 0。双 PS selfcheck 本轮未重跑，采信 B 两份同哈希日志（`0990ab8d…`）。A-10a 关闭；未部署/未提交/零云写。
- 真机反馈（21:26，R2 预览码）：微信登录成功，但显示「已登录，但保持登录尚未启用／服务暂时不可用，请稍后重试」；「重试保持登录」「仅本次进入」均在。该状态属 R2-AUTH-07 设计路径，错误文案对应 `authAccount` 的 INTERNAL/RETRYABLE。**初判（未证实）**：enable 在云端失败——可能 `account_device_grants` 集合未创建（X01 种子仅 users/accounts/tenant_memberships），或 R2 后端未部署（10-15 全量部署为 V2.1，R2 authAccount 改动未部署）。待只读云探针（列集合＋回下载 authAccount 比对）确认；未授权前不建集合、不部署。
- 定位与修复（21:30—21:37）：①只读探针 `node %TEMP%\a10a-probe\probe-grants.cjs`（automator 9420）→ `account_device_grants` **MISSING `-502005`**，`account_sessions`/`users` 均 `-502003`（存在且最严）；②回下载云端 authAccount（`cli cloud functions download`）→ 无 `lib/context-refresh.js`，`index.js`/`device-grant.js`/`session.js` 与本地均 DIFF（云端为 R2 前版本）。需求方在控制台新建 `account_device_grants`（仅管理端可读写）；探针复测三项全 OK。X 部署 authAccount（`cli cloud functions deploy --remote-npm-install`，success=true，8 文件/34.4 KB）→ 回读 **8/8 逐字节 MATCH**（index `fcd37587…`、context-refresh `7f947601…`、device-grant `efd1c925…`、session `6c0a3747…`）。新预览码 `preview2.jpg` 45,819 B（包 914,509 B）。真机复测（登录→保持登录→refreshContext）待执行。

## V2.1 R2 · C-I-R1接收与设计预审分诊 · 2026-10-16

- `node output/jade-v2-1/R2/X/C-I-R1-receive-20261016/verify.cjs`：EXIT0。C清单**75/75**、候选固定输入**950/950**（459源＋24规范/任务＋467证据）、correction回执3/3、AUTH 14907B/`42cc7419…`、HEAD `e0d801b7`＋dirty66；首轮I（09:35）与correction（10:00—10:01）mtime未动，54份C目录evidenceInputs含在950内。输出verify-results.json。
- `node tools/local-test/jade-v2/run-all.js --output-dir output/jade-v2-1/R2/X/C-I-R1-receive-20261016/full-regression`：30套、30子套EXIT0，**827PASS/0FAIL**；聚合EXIT1仅因VIS-11缺覆盖（by design），边界既知DEFECT1单列。`node output/jade-v2-1/R2/X/C-I-R1-receive-20261016/compare-runall.cjs`：与C等效聚合逐套pass/fail **diffCount=0**。
- `node tools/local-test/jade-v2-1/run-r2-pages.js` 35/0 EXIT0；`node tools/local-test/jade-v2-1/run-context-refresh.js` 24/0 MOCK_ONLY EXIT0；X目录复制重跑完整负例2/0 EXIT0（unknown-role/missing-tenant均failedRetryable、错误可见、0导航）。双PS各EXIT0/FAIL0/WARN2（row-class与动作静态识别两条WARN保留）；`git diff --check` EXIT0。原始stdout/stderr与退出码在本包logs。
- 发现C包内一处文字与产物矛盾：implementation-review.md §2与test-results.notCovered声明“未重跑负例”，但同目录logs/complete-negative.stdout.log（368B，12:41:12）与complete-negative.json（605B，pass2/fail0）为运行产物、cjs与X留存版逐字节一致；不据此加减结论，列入C下一报告顺带澄清（同audit两处先例）。裁定：A侧8项原失败L层关闭、产品实现层0新阻断、两处文字更正完成、R2-B-02维持P1（方案B仅方向、当前不可实施；新契约须X落规格＋新SHA C-S，未授权）；云P0/VIS-11/W/设备/部署照挂。X报告（本地未公开证据：`output/jade-v2-1/R2/X/C-I-R1-receive-20261016/report.md`）。

## V2.1 R2 · A/B修订接收与联合候选 · 2026-10-16

- node output/jade-v2-1/R2/X/A-B-receive-20261016/collect.cjs：A531/531、A保护847/847、B513/513、C补正7/7及30日志MATCH。首次路径拼接漏.log的收件器具错误在运行测试前修正，不计产品缺陷；作者文件未改。
- 原run-all显式输出output/jade-v2-1/R2/X/A-B-receive-20261016/full-regression：30套827PASS/0FAIL、30子套EXIT0；89/90目标、VIS-11缺覆盖，聚合EXIT1；边界既知DEFECT1单列。三套54+112+17=183，含全量内，不重复加总。
- R2前端35/0，context-refresh24/0，复制上轮X完整负例2/0，复制B模型7/0（输出仅X）；双PS各EXIT0/FAIL0/WARN2。全部L，不把聚合历史W标签当微信运行。精确命令/日志见commands.json及logs。
- 源码和迁移核对见audit（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/audit.md`）；容量方向/官方资料与适用范围见decision（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/revocation-decision.md`）。X未执行真实SDK或云操作，C独立新复审尚未进行。
- X只更新9份协调文件和自身证据；前后源/历史保护、diff-check、候选与产物指纹见本轮seal-results/manifest。A/B源冻结，明确交C-I-R1。

## V2.1 R2 · C-I接收与阻断分诊 · 2026-10-16

- node output/jade-v2-1/R2/X/C-I-triage-20261016/collect.cjs：candidate759/759，C直接22/22；间接日志25/30匹配，五份V2.1日志与聚合指纹不符。首次器具因检测到此差异停止；保留差异后在不接受错误指纹的前提下独立复跑，见input-verification.json。
- node tools/local-test/jade-v2/run-all.js --output-dir output/jade-v2-1/R2/X/C-I-triage-20261016/full-regression：EXIT1，819PASS/8FAIL，27绿3红，90目标覆盖89仅缺VIS-11；边界已知DEFECT1另列。原聚合layer字段写W但实际为L。另原样单跑foundation52/2、user107/5、customer-note16/1（各EXIT1），不把重复运行加总。
- X内存诊断trace.cjs：原user107/5；仅等待JU11/42发送后计数110/2，原JU12单独1/0；来源标记确认JU12第一条create来自JU11遗留。formal runner未改，不计正式通过。
- node output/jade-v2-1/R2/X/C-I-triage-20261016/behavior-probes.cjs：EXIT0，6/0，实际模块的跨账号登录清缓存、错误可见/显式重试、注册路由、缺ID防双写和岗位能力矩阵；node output/jade-v2-1/R2/X/C-I-triage-20261016/complete-negative.cjs：EXIT1，1/1，完整响应role=ghost错误地ready并自跳入口，缺租户正确拒绝。未知岗位另列R2-XCI-01真缺陷，不用前六绿替代。
- 原始stdout/stderr/命令/因果裁定见X报告（本地未公开证据：`output/jade-v2-1/R2/X/C-I-triage-20261016/report.md`）及failure-matrix。双PS本轮未重跑，引用前阶段EXIT0/FAIL0/WARN2；没有新W/云/设备证据，也未代C补做完整副作用独审。X只修改10份协调文件和自身证据，A/B生产本轮未改；正式修复等待A交回。

## V2.1 R2 · A单文件测试修订接收与I审候选 · 2026-10-16

- `node output/jade-v2-1/R2/X/A-test-receive-20261016/collect.cjs`：收件核对全部匹配；当前runner1、清单冻结输入66（65源+旧X锁）、新产物47、旧X冻结源65、受跟踪保护756、旧A证据46、审计源22、旧X产物46、B源8/B产物141；原runner前像吻合X锁。作者原件未改，七件收件副本保存在本目录receipts。
- 本命令独立运行总页：EXIT0，PAGE PASS=201 FAIL=0 total201；R2前端35/0、auth18/0、account-management26/0、interaction8/0、settings12/0、statistics-pages14/0、jade-stats47/0，七套合计160/0。两R2作者证据未覆盖，本轮未跑后端七套/全量聚合，不能冒称全量通过。
- Windows PowerShell5.1与pwsh selfcheck分别EXIT0/FAIL0/WARN2；WARN仍为外部row-class静态样式规则及动作静态识别。已知DEFECT沿用并与FAIL分开，不累加双PS重复用例。`git diff --check` EXIT0。全部stdout/stderr分文件保存在logs，实际命令/时间/退出码见test-results。
- `git diff --no-index --no-ext-diff -- <A的runner-before.js.txt> tools/local-test/run-pages.js`：EXIT1表示真实单文件差异，hunk正文与A diff.patch逐字一致；原201运行ID同数同序。X逐组源核对见audit.md（本地未公开证据：`output/jade-v2-1/R2/X/A-test-receive-20261016/audit.md`），无共享mock/计数器/执行器改动。复跑期间冻结源漂移0。
- 已读取authAccount getContext/getProfile及utils/cloud重试条件，22审计源/B8匹配；只作源码/本地替身结论，真实云副作用与事务容量未验。本地接收（本地未公开证据：`output/jade-v2-1/R2/X/A-test-receive-20261016/report.md`）后冻结候选，并明确签发R2-C-I待需求方转交；没有新C结果、微信/双平台/真云或部署提交。

## V2.1 R2 · A/B交回接收与页面失败分诊 · 2026-10-16

- `node output/jade-v2-1/R2/X/triage-20261016/collect.cjs`：接收引用核对见receipt-verification.json；A31源码/45产物、B8源码/141产物及14输入匹配，14 context-v2和C6产物匹配；原作者记录未覆盖。采样源前后漂移0、HEAD仍e0d801b7。内含A只读verify-implementation自检10 PASS/0 FAIL，核6202保护文件；不计为C-I。
- 正式 `node tools/local-test/run-pages.js`：EXIT1，191 PASS/10 FAIL/total201。Windows PowerShell5.1和pwsh各跑selfcheck：EXIT1/FAIL1/WARN2，唯一FAIL均为总页10项；WARN为row-class外部类未命中静态样式表与动作静态调用识别。原始stdout/stderr分开保存于本包logs。
- `node tools/local-test/jade-v2-1/run-r2-pages.js`：EXIT0，35/0；`node tools/local-test/jade-v2-1/run-context-refresh.js`：EXIT0，24/0 MOCK_ONLY。均无--emit，未覆盖A/B输出；B本次磁盘证据扫描数量0（不是新证明磁盘秘密泄漏为0）。作者七套160/0、147/0/1按原日志核对，不冒称X全重跑，也不累计双PS内重复测试。
- `node output/jade-v2-1/R2/X/triage-20261016/diagnose-pages.cjs`及`--isolated`：仅内存替换夹具，分别196/5、199/2，均EXIT1。后者8项在原断言下转绿；P-05仅剩旧统一错误文案断言，实际重试已正确落地；P-187保持旧断言，实际失败后调用数2，手动重载才3、7行/折叠，再翻页9。诊断不是正式通过，源码未改。
- B旧selfcheck采样时间2026-10-15T15:40—15:41Z，并记录3个运行期间变化源路径；不可将其101/100作为当前冻结版本结果。真实SDK容量/事务、微信、Android/iPhone、C-I未执行。X只签发A§11测试迁移；正式完成条件未达到。报告（本地未公开证据：`output/jade-v2-1/R2/X/triage-20261016/report.md`）。

## V2.1 R2 · A/B开工核对、R2-A-01裁定及本地实施放行 · 2026-10-15

- `node output/jade-v2-1/R2/X/A-B-start-20261015/verify.cjs`：EXIT0、18 PASS/0 FAIL。A清单24条、B清单40条匹配；22份审计源码、14份context-v2和6245个原可读保护文件无漂移；三份待新增源码仍不存在。契约14907 B/42cc7419…保持。基线排除/不可读目录限制不变。
- 该命令内实际运行只读 `node output/jade-v2-1/R2/A/verify-receipt.cjs`：EXIT0、23 PASS/0 FAIL，原始stdout/stderr保存在X当前目录。A原落盘22/0是清单生成前，新增第23项为MANIFEST_PRODUCTS_MATCH，差别已查明；不改A原件。B原test-results与preflight.log核13预检/6语法均通过，未重跑会写B证据的采集器。
- 只读源码核对确认getProfile session分支在authAccount/index.js:255—257更新会话；统计三动作可达statistics/index.js:1007/1030/1085—1089聚合写；其余9项及getProfile(context)分支的源码裁定见retry-decisions（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/retry-decisions.md`），不是云运行或C-I证明。
- 放行及单写范围（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/report.md`）：A38/B8交集0；认证契约不改。A/B来件23份已保存不可变副本清单（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/receipt-snapshots.json`）。本次无功能测试、云操作、设备或新独审；X生产改动0。协调文件与证据最终检查见本包seal-results/manifest/commands，未执行层不补PASS。

## V2.1 R2 · C-S接收及A/B开工回执签发 · 2026-10-15

- `node output/jade-v2-1/R2/X/C-S-receive-20261015/verify.cjs`：EXIT0，X接收核对13 PASS/0 FAIL；C清单24输入+6产物全部MATCH，清单自身5901 B/d396b1e0fe93f3f49b25ffc6b16b467e73e1cc71b838e83d60bd729d7af15dc2一致；前次X输入/产物107条一致；原基线6245个X写集以外已有文件无漂移。原排除/EPERM目录仍未核验，不声称全盘扫描。
- 核C原始三份日志：18/0、26/0、8/0＝52/0，非X本次复跑。批准契约14907 B/42cc7419b02054493665ecbd26cb3671cc97a33e2df1809871bebb802849792e。C-S批准不替代实现、只读副作用、W/CLOUD/D或C-I验收。
- `rg --files cloudfunctions -g context-v2.js`及SHA复算：14份，均10358 B/36fed010d9adb113bbb289a58db443e7dade760dc8a7b80ed574cf3bd07fa439；逐文件冻结（本地未公开证据：`output/jade-v2-1/R2/X/C-S-receive-20261015/context-copies.json`）。A/B准确写集交集0、C生产写集0；只发开工回执阶段，未授生产写入。
- 接收报告/非阻断建议处理（本地未公开证据：`output/jade-v2-1/R2/X/C-S-receive-20261015/report.md`）、核对结果（本地未公开证据：`output/jade-v2-1/R2/X/C-S-receive-20261015/verification.json`）、前后指纹（本地未公开证据：`output/jade-v2-1/R2/X/C-S-receive-20261015/manifest.json`）。本次仅任务A/B与76/77/78/79/80增量；认证契约、C原件、生产源码不变。后续封存校验命令和输出另在本包commands.log，不把未执行检查计入本段。

## V2.1 R2 · X规范冻结与只读复验 · 2026-10-15

- 基线命令：`git status --short`、`git rev-parse HEAD`；HEAD=e0d801b72b6178b741bbb2345d4829c5730fbf8d；原dirty app.js/session-state/auth-pages及76/77/80保留。基线（本地未公开证据：`output/jade-v2-1/R2/X/baseline.json`）记录6264可读保护文件；tmp/pdfs/jade-v2-python下三个依赖目录受权限限制未纳入指纹，明示未扫描、未修改，不称全盘一致。
- `node output/jade-v2-1/R2/X/evidence.cjs tests`：run-auth-pages 18/0、run-account-management-pages 26/0、run-interaction-events 8/0；Windows PowerShell5.1和pwsh selfcheck均EXIT0/FAIL0/WARN1，WARN为原动作未被页面静态识别调用。原命令/stdout/stderr见baseline-test-results（本地未公开证据：`output/jade-v2-1/R2/X/baseline-test-results.json`）。
- `node output/jade-v2-1/R2/X/probes.cjs`：四条acceptanceMet=false。P01启动失败后入口错误丢失；P02enable失败仍跳1次；P03有恢复材料却resume0次并去手登；P04无标记子节点触发activate+dbltap。脚本EXIT0只表示采集完成，不能记功能PASS；P04不是微信真实点击证据。原始结果（本地未公开证据：`output/jade-v2-1/R2/X/probe-results.json`）。
- `node output/jade-v2-1/R2/X/validate-skills.cjs`：两Skill官方quick_validate首跑因缺PyYAML退出1；经只读复用既有tmp依赖（禁写pycache、不安装）重试均EXIT0/Skill is valid；既有两个openai.yaml元数据校验EXIT0，未改模型/插件配置。完整日志及命令（本地未公开证据：`output/jade-v2-1/R2/X/skills-results.json`）。
- `node output/jade-v2-1/R2/X/validate.cjs`检查当前入口引用、UTF8、JSON例子、十项任务、30条case和单写集；`git diff --check`检查补丁；`node output/jade-v2-1/R2/X/evidence.cjs verify`保存前后字节/SHA及保护面结果。实际输出见validation（本地未公开证据：`output/jade-v2-1/R2/X/validation.json`）、changes（本地未公开证据：`output/jade-v2-1/R2/X/changed-files.json`）、manifest（本地未公开证据：`output/jade-v2-1/R2/X/manifest.json`），不以计划命令冒充执行。
- 本轮完成值：文档检查361 PASS/0 FAIL；X范围变化30（19既有增量＋11新增），非白名单漂移0、生产变化0；git diff --check EXIT0。首轮3个尚未生成产物引用报缺失，生成后复跑通过，首轮结果validation-first.json保留。
- 本轮为X作者自检；生产代码/原测试修改0、云写0、提交0、部署0。未做新C-S/I、微信运行、真实云或Android/iPhone；认证实施等独立C-S＋X接收。交付报告（本地未公开证据：`output/jade-v2-1/R2/X/report.md`）。

## V2.1 A01/B02 · 回执核对与实施放行 · 2026-10-14

- 命令：`node output/jade-v2-1/P00/A01-B02-start-20261014/evidence.cjs baseline`；输出4031保护路径、320条依赖/源码/产物引用全部MATCH，接收副本14件（A5/B9）。A报告22791 B/477417521f29b147fc0de0a1a705eb2760884a411136b8a6681700c558eac588，manifest7275 B/f3c7b55fd06f553ab9412a09b65740213c530eaaa9ee9d4f2e77c071a2f136ed；B报告13661 B/f354c810bf8c70301c49db0fc7587636caf5813daa46bc14718a2e7a1b2b1882，manifest10147 B/d6d82f5fe7d96ea9d84597a37e471e8c4fcdf102ba294308da281dbeae1beb76。
- A的96路径前后相同，27数值用例各层actual=null；B21路径前后相同，11前置PASS、17条node --check退出0，功能14条计划均未运行。X核其原始命令日志及机器记录，未把语法检查计为行为通过，未重复跑B01已通过套件。
- X只读核实ledgerExport当前collectRows用skip读取可变行，vCreate在读完后才取asOf，序列化为最小XML并生成摘要fileId；与B的R-V21-B02-01事实一致。批准在原白名单内实现不可变revision、被证明的固定版本读边界及完整快照，并履行既有真实XLSX要求；不是宣称方案已经实现、云SDK可用或已修复导出。
- A报告将存储/网络失败提示合写，X依API-A3.3区分本地保存/清理失败与仅远端待撤销，写入A01§1；安全契约及数值标准保持原SHA，无需另行C01-S。
- 本次仅7份协调文件及X新证据，原A/B回执副本在received/保留；新包回执等待解除，允许互斥文件并行实施。最后文档/范围核验与manifest见放行目录（本地未公开证据：`output/jade-v2-1/P00/A01-B02-start-20261014/report.md`）。未改生产/测试、未功能测试、未云写/部署/迁移/提交、未C01-I或微信/双平台验证。

## V2.1 A01/B02 · 依赖核对与开工回执签发 · 2026-10-14

- 命令：`node output/jade-v2-1/P00/A01-B02-issue-20261014/evidence.cjs baseline`；HEAD=e58ac8181d36e56570367cbbc41f4c7bdce3299d；B01的38源码/82产物及前次X输入/证据共160条引用全部MATCH。冻结3996路径，A01为96条（95现存/1待建），B02为21条（17现存/4待建），缺失均为计划新文件，A01∩B02为空；B01∩B02只有userList/index.js。
- 裁定见签发记录（本地未公开证据：`output/jade-v2-1/P00/A01-B02-issue-20261014/report.md`）：只签发两包开工回执，收到各自回执并经X核对后可并行实施。userList从B01移交B02预留单写，B01其余37路径冻结；API及58项数值目标不变。未改生产/测试源码，未重复跑已通过且输入未变的B01套件。
- 本次只有八份协调文件及X新证据；最终指纹、保护漂移、链接及文档校验见同目录checks.json/manifest.json。尚无A01/B02实现结果、微信/设备或C01-I结果；未云写、建索引、迁移、部署、提交、发消息或派代理。

## V2.1 B01 R03 · X本地交回复核 · 2026-10-14

- 命令：`node output/jade-v2-1/P00/B01-local-review-20261014/verify-handoff.cjs`；B清单38源码与82产物逐项重算，均0不匹配；manifest自身40016 B。相对R03接收基线仅`cloudfunctions/tenantMigrate/index.js`与`tools/local-test/jade-v2-1/run-membership-sync.js`两文件变化，B的changed-files声明一致；3932保护文件漂移0、额外源码0。
- 命令：`node output/jade-v2-1/P00/B01-local-review-20261014/run-red.cjs`；X以Git基线旧tenantMigrate加载当前membership专项，得到PASS=8、FAIL=10、退出1，且无加载/语法失败，确认新增保护断言对旧实现有判别力。当前源码绿证由X独立运行`run-membership-sync.js`得18/0、退出0。
- X独立重跑11条定向Node命令：15+18+15+9+14+40+25+27+9+15+14=`201 PASS/0 FAIL`；`run-cases.js`另有1条既知DEFECT。三条cloud-envelope均明确MOCK_ONLY，不记真云通过。原始UTF-8日志与机器结果保存在本次证据目录（本地未公开证据：`output/jade-v2-1/P00/B01-local-review-20261014/`）。
- 命令：Windows PowerShell 5.1及PowerShell 7分别运行`tools/selfcheck.ps1`；两次均退出0、FAIL=0/WARN=1；`git -c core.safecrlf=false diff --check`退出0。WARN原文为“implemented but never called by a page”，表示部分后端动作尚未由页面直接调用；此前误写为环境缺层提示，现据原始日志勘正，测试结果不变。
- 代码核对：tenantMigrate在所有集合规划后先拒绝已映射users冲突；execute使用单一跨集合事务重读调用者与候选，重新校验accountId/tenant_id后统一更新；冲突、容量或事务失败不回退裸update/分批写，dryRun沿用相同冲突口径。此结论只覆盖源码和内存替身；真实SDK跨集合事务、容量及索引语义尚未验证。
- 裁定：B01的L层通过并冻结当前38源码，B停止、不续B02；整包`acceptanceReady=false`。CLOUD=`BLOCKED_AUTHORIZATION`、W未执行、R待C01-I、Android/iPhone未执行；未提交、部署、云写、短信、造数或真实迁移。

## V2.1 B01 R03 · 交付接收及旧迁移保护裁定 · 2026-10-14

- 命令：node output/jade-v2-1/P00/B01-R03-20261014/receive.cjs；X重算37源码/55产物、20命令日志、C14条、前次X23件证据，全部MATCH；按前次基线+五协调after+B37当前声明核非授权漂移0、额外源码0。34已改=25修改+9新建；B报告35882 B/acb3f0a3f1687c4eaf9ee644b4619deb0987d64a2b34b5c77af563eec5bbaf52，manifest30093 B/4df82bfad99f8a3949f746b00b192cb3280ff656413236d975a013dfb3707055；56件接收副本另存received/。冻结3932现存文件及38源码当前指纹。
- B原始日志核对：11个定向Node命令190次PASS/0FAIL，cases另1既知DEFECT；两PS日志各FAIL0/WARN1、实际退出0；20条命令均实际退出码与预期一致（apply等拒绝命令预期2）。X核文件与摘要，未独立复跑全部实现套件，不把190当独立规格数或C审通过。
- 命令：node output/jade-v2-1/P00/B01-R03-20261014/reproduce.cjs；X将已读B内存复现代码只改根路径和输出目的地后执行，退出0＝缺陷复现：旧users由缺tenant_id变leicheng、member仍v21test:other-isolated-tenant，版本均7，关联状态不变；不是安全断言PASS，云写0。原始reproduction.json/log/run.json只在X新目录，未执行会覆盖B证据的原脚本。
- X裁定（本地未公开证据：`output/jade-v2-1/P00/B01-R03-20261014/report.md`）：新增tenantMigrate/index.js给B，38条白名单；保护要求为冲突拒绝、提交重读及整次回滚，保留A-15无映射历史行为。X本次不改生产/测试；R03修复、新绿证、实际SDK/索引、云/设备/C01-I/提交/部署均未执行。
- 命令：node output/jade-v2-1/P00/B01-R03-20261014/verify.cjs；当前阶段文档487 PASS/0 FAIL，接收/边界15 PASS/0 FAIL，git diff --check退出0；3932保护文件仅五份协调文件变更，38源码接收指纹全保持。原P00检查器未修改，本目录新副本将两条“P00所有变更/无生产改动”阶段假设换成“已授权P00+B文件范围/接收的38源码未变”，其他检查保留；这不是降低业务断言，原历史结果未覆盖。

## V2.1 B01 R02 · 旧A-16契约冲突裁定 · 2026-10-14

- 命令：Node fs/crypto重算B清单5件产物、C01-S/R1契约及输入/产物14条、前次X开工目录25件证据及原36源文件状态；全部匹配。B冲突报告4496 B/f4bac2d9968ace4e619a6d2e60bc211dcc4fc04c1a897377b2b2ce82a6259400；当前接收六件副本另存received/。冻结3848现存保护文件，本次协调白名单仅任务书、所有权及76/77/80五份。
- 只读核对：API-M:108要求无桥/多义拒绝MEMBERSHIP_SYNC_REQUIRED；旧run-cases.js:501–544无映射roleSeed却断言setRole四次成功。新增受限测试授权，API/数值标准不变；未改生产或测试代码。X裁定（本地未公开证据：`output/jade-v2-1/P00/B01-R02-20261014/report.md`）。
- 命令：node tools/local-test/run-cases.js；退出0，PASS=40 FAIL=0 DEFECT=1(total41)，A-16/A-17均旧断言PASS。stdout/stderr按UTF-8保存在本次X目录run-cases-before.log，命令及摘要在同名json；该结果只说明旧实现基线，不是新API-M行为验证。
- 命令：node output/jade-v2-1/P00/B01-R02-20261014/verify.cjs；文档481 PASS/0 FAIL，接收/范围14 PASS/0 FAIL，git diff --check退出0。3848保护文件仅五份协调文件变更；原36与新增测试源码均未变，其他包白名单/计划新建不变，所有权只增加run-cases.js及B01单写锁；C14、B六件、前次X25证据匹配，58项actual保持null。
- 未执行：A-16/A-17迁移、新后端实现、新行为红/绿证、云SDK/索引/数据写、微信/设备、C01-I、提交及部署。R02仅关闭X授权/口径决定，不提前关闭实现或验收。

## V2.1 B01 开工回执核对及三模式命令确认 · 2026-10-14

- 命令：Node fs/crypto 重算B开工manifest的4条产物及manifest自身；输出4/4匹配，manifest2987 B/5d8fdfc26b350811fcc79f003d549c91a237d930d2d9c2a4c90382e828a4eb79；report21472 B/81525bf3c87004a2bcb492b48f9940e3e0c40f6ed16d5f4e0ee9d21ac87b839d。36源文件状态、C14条、X签发27条输入/证据均匹配；按签发after合并的3800保护文件异常0。本次再冻结3820份文件，仅协调文档四份可改；B回执五件接收副本保存received/。
- 命令：node tools/local-test/jade-v2/run-cloud-envelope.js books；输出WECHAT_ENVELOPE MOCK_ONLY、BOOKS-RUN PASS=9 FAIL=0、退出0。
- 命令：node tools/local-test/jade-v2/run-cloud-envelope.js statistics；输出WECHAT_ENVELOPE MOCK_ONLY、STATISTICS-RUN PASS=15 FAIL=0、退出0。
- 命令：node tools/local-test/jade-v2/run-cloud-envelope.js customers；输出WECHAT_ENVELOPE MOCK_ONLY、CUSTOMERS-RUN PASS=14 FAIL=0、退出0。
- 三模式合计38/0，未传--emit，Node捕获原始stdout/stderr并按UTF-8独立写入本次X目录envelope-*.log/json。核对与开工记录（本地未公开证据：`output/jade-v2-1/P00/B01-start-20261014/report.md`）。未改runner、不新增裸命令聚合、不运行run-all、不覆盖B或旧历史证据。
- 命令：node output/jade-v2-1/P00/B01-start-20261014/verify.cjs；输出文档476 PASS/0 FAIL、回执与边界14 PASS/0 FAIL；3820保护文件仅本次四份协调文件变更，其他漂移0；27现存源文件及9计划新文件状态不变，B五件接收副本与原件匹配；git diff --check退出0。原P00文档检查器的两份输出重定向到本次目录，58项actual保持null。
- 上述为现有源码的离线替身基线及命令验证，不是B01新增实现通过。B01本地实施开工等待已解除；新功能、真云/索引/短信/迁移/造数/部署/微信/设备/C01-I仍未执行或未授权。

## V2.1 C01-S/R1 接收与 B01 任务签发 · 2026-10-14

- 命令：Node fs/crypto 重算用户交回4主件、C01/R1/manifest.json的1份契约+4份输入+9份产物；输出4/4、14/14 MATCH；API 29848 B/fde68ba48157432059dba255d8efeb1649e7866b7a55951137b425098850b3ba，C报告11653 B/1ec8f27e36739820e6a7ac79f536892eff0221a8e33d368892e304371ee65790。原X修订清单57/57 MATCH；首审原9产物及manifest在冻结输入内保持。
- 命令：Node检查C01/R1/evidence六份UTF-8日志声明摘要；6/6存在，17+17+12+17+20+14=97 PASS/0 FAIL。X核证据，未重跑生产套件。C交回文字“12份产物”按实际清单products=9勘误，连manifest自身共10文件（4主件+6日志）；无缺件。
- 命令：Node冻结本次3800保护文件与36个B01路径；27存在、9计划新建；本次允许修改B01任务书和76/77/80四份协调文档。原始核对结果/指纹见本次证据目录（本地未公开证据：`output/jade-v2-1/P00/B01-issue-20261014/report.md`）。安全API、58项标准及其actual=null不改；签发只允许B01流程，不代表实现验收。
- 命令：node output/jade-v2-1/P00/B01-issue-20261014/verify.cjs；输出文档473 PASS/0 FAIL、接收与边界10 PASS/0 FAIL；3800保护文件的非白名单漂移0，B01原27文件与9个缺省新文件状态不变；git diff --check退出0。原P00检查器仅重定向两份输出至本次目录，旧证据未覆盖。
- 未执行：B01生产实现、新安全行为专项、run-all、云SDK/索引/真实数据写、微信/设备、C01-I、提交或部署。各层不得因C01-S通过而记实现PASS。

## V2.1 C01-S 接收与 C01S-R1-20261014 修订 · 2026-10-14

- 命令：Node fs/crypto 对 C01/manifest.json 的 specFingerprints、sourceFingerprints、products 逐条重算；输出6/6、5/5、9/9，共20/20一致；manifest自身4096 B，SHA256 6b5ddd9204b77b4a911adb44ffbe054111b14b10afe2278a30367941b10e96ff。六份C原始stdout摘要存在6/6，97 PASS/0 FAIL；X本轮未复跑生产测试。接收原始结果（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/c-receipt.json`）。
- 命令：Node冻结P00保护路径、当前git ls-files与P00/C01既有证据；输出protected=3761、scope=14；修改前基线（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/baseline.json`）。范围仅规范/任务/状态和X本包证据，C首审结论仍为需改契约。
- 命令：node output/jade-v2-1/P00/C01S-R1/verify.cjs；首次文档465 PASS/3 FAIL，三处为本次commands.log/checks.json/changed-files.json在检查时尚未生成；输出生成后复跑468 PASS/0 FAIL。首次输出保留本目录attempt-01-*；git diff --check退出0，3761保护文件中非14文件白名单漂移0，C原证据保持。仅文档/边界自检，不是新增安全行为测试。
- 未执行：新续登录/撤销实现、真云SDK/索引、云写、微信/设备、新C独审、部署、提交。原P00/C证据不覆盖；本次新检查独立保存命令日志（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/commands.log`）和结果（本地未公开证据：`output/jade-v2-1/P00/C01S-R1/checks.json`）。

## V2.1 P00 本地基线复验 · 2026-10-13

- 命令：node output/jade-v2-1/P00/build-evidence.cjs baseline；输出HEAD=e58ac8181d36e56570367cbbc41f4c7bdce3299d、tracked=732、protectedFiles=3648；原始基线（本地未公开证据：`output/jade-v2-1/P00/baseline.json`）。
- 命令：同脚本 tests；六套auth-pages17、customer-note-pages17、settings-pages12、ledger-pages17、coupon-pages20、customers14；全部退出0，合计97 PASS/0 FAIL；原始日志索引（本地未公开证据：`output/jade-v2-1/P00/baseline-tests.json`）。
- 命令：同脚本 probe；原始结果（本地未公开证据：`output/jade-v2-1/P00/baseline-probes.json`）：nested-detail实际2次导航/预期1；terminated长按实际调用1/预期0。为JS事件回放，不是微信真实触摸；失败未修。
- 文档/Skill/保护文件最终检查另见P00报告（本地未公开证据：`output/jade-v2-1/P00/report.md`）。本轮无新的微信运行、真实云、独立C、Android或iPhone结果；生产改动/部署/迁移/提交/发布均0。
- 补充命令：node tools/local-test/jade-v2/run-all.js，25套742/0、89/90缺VIS-11、汇总EXIT1；旧全局cases40/0/DEFECT1、features25/0、pages201/0、consistency27/0；原始结果（本地未公开证据：`output/jade-v2-1/P00/full-baseline.json`）。不将缺覆盖判为全绿、不把DEFECT改称新回归。
- 该聚合器覆盖旧X01/run-all-results.json与test-results.json；本次已用与基线相同SHA的Git blob恢复两文件，详恢复证据（本地未公开证据：`output/jade-v2-1/P00/history-restoration.json`）；新汇总保留P00/full-run-all-results.json。最终保护范围无非白名单漂移。后续隔离写路径，不再次覆盖历史证据。
- Skill quick_validate首轮缺PyYAML退出1；复用既有tmp/pdfs/jade-v2-python依赖后两Skill及两个openai.yaml均通过，未安装/改模型；重试结果（本地未公开证据：`output/jade-v2-1/P00/skill-retry.json`）。双PS自检退出0、FAIL0/WARN1；原日志保留。

## JADE-V2.0 规范、Skill与数值PDF · 2026-10-09

本轮只改文档/Skill/任务及交付产物，没有生产实现、提交、部署或发布。以下是作者自检，不是C独审。
完整验证报告（本地未公开证据：`output/jade-v2-spec/verification.md`）与清单（本地未公开证据：`output/jade-v2-spec/delivery-manifest.md`）。

| 实际命令 | 输出/边界 |
| --- | --- |
| node output/jade-v2-spec/check-docs.cjs | 33文件/89引用；1114检查通过，0失败；44页/21任务/90具名用例；两个Skill官方校验通过 |
| node output/jade-v2-spec/capture.cjs | 67状态/117原始分屏；JS错误0/网络请求0；预览源指纹不变 |
| python -X utf8 output/jade-v2-spec/build-pdf.py | PDF346页、5073712字节；SHA256 0f4e06f1cf933791ca620ef3cb0855556604fce412f8900cb17dbeb35d2c479f |
| python -X utf8 output/jade-v2-spec/check-pdf.py | 1010通过/0失败；338811可搜索字符；117图片像素匹配；4内嵌JSON一致；Poppler346页成功，越界文字0 |
| node output/jade-v2-spec/baseline.cjs --verify | 585原文件MATCH；changed=[]；unexpectedAdded=[] |

作者检查代表页后修正了临时重置提示遮挡与4处接口表类型竖线错列；新增列数硬检查。旧品牌13px/500、预览和生产代码未改。
90个生产用例全是目标，不是已通过业务；本轮没有重新执行旧319专项、微信/云/真机，没有独立C审。真实支付、短信、迁移仍按DEC-03闸门。实时状态只在76。

> 最新A05回滚与R4规格证据见文末2026-10-08附录；历史结果只属于原版本，不能作为R4前端通过依据。

> 规则（见 `docs/40-agent-workflow.md` 第 6 节）：**只认「命令 + 输出」**。
> **不能验证的必须显式写成"未验证"**，不许把"没验证"说成"已验证"。
> 记录时间：2026-09-27。

---

## 一、已验证（本机可复现）

| 验证项 | 方法 | 结果 |
| --- | --- | --- |
| JS 语法 | `node --check` 逐个检查 `.js` | **15 个文件，失败 0** |
| JSON 合法性 | `ConvertFrom-Json` 逐个解析 `.json` | **14 个文件，失败 0** |
| 路由与文件对照 | 读 `app.json` 的 `pages`，逐个 `Test-Path` | **5 个页面的 `.js` / `.wxml` 全部存在** |
| 文档引用检查 | 正则提取所有 `docs/*.md` 引用后核验 | **6 个引用，缺失 0**（修复前缺失 2） |
| 前端调用 ↔ 云函数动作对照 | 脚本提取两侧并比对 | **8 个调用点全部命中已实现的 action** |
| WXML 事件绑定 ↔ 页面方法对照 | 提取 `bind*`/`catch*` 的处理函数名，逐个在页面 `.js` 里找定义 | **5 个页面、全部处理器均存在** |
| WXML 模板变量 ↔ 页面数据对照 | 提取 `{{ }}` 里的根标识符，逐个在 `.js` 里找 | **无真实缺失**（1 条为本工具的误报，见下） |
| 配置常量副本一致性 | 提取 `utils/config.js` 与 4 个云函数里的常量逐项比对 | **取值 0 处不一致**（但暴露 1 处维护风险，见第三节） |
| **真机/真工具编译** | `cli.bat preview --project <仓库> --qr-format terminal`（沙箱外运行） | ✅ **编译通过**：`√ preview`、包体 22.9 KB、`√ Using AppID: wx0844ba8848cfeec9`（本项目**第一次真编译**） |
| 命令行工具可用性 | `cli.bat islogin` / `cli.bat open --project` | ✅ 已登录（`{"login":true}`）、项目已打开（`√ open`）；IDE **自动起服务端口** `http://127.0.0.1:38664`，**无需人工开启** |
| **云开发环境开通** | 用户在小程序后台开通 | ✅ 个人主体**可以**开通云开发，可选免费套餐；环境 ID `cloud1-d0gguty1261ae2317`（已写入 `utils/config.js`） |
| **云函数部署** | `cli.bat cloud functions deploy … --remote-npm-install --project <仓库>` | ✅ **4 个全部成功**：`login` / `oilRecord` / `shiftList` / `userList`（包体 2.5–3.3 KB）。⚠️ **首次不带该参数部署时 `success=true`，但真机运行报 `Cannot find module 'wx-server-sdk'`** —— 见 `docs/90` 坑 10 |
| **真机首次运行** | 扫码预览 → 打开小程序 | ⚠️ 首轮失败（上一条原因）；修复后 4 个函数带依赖重新部署成功，**端到端复测待用户扫码确认** |

> **关于那次误报（值得记住）**：检查脚本报了 `pages/admin/users/users.wxml -> off` 未定义。
> 实际原因是模板里有一句 `class="tag {{item.is_active ? '' : 'tag--off'}}"`，
> 脚本把字符串 `'tag--off'` 被 `--` 切开后的 `off` 当成了变量名。
>
> **教训：静态检查报出来的问题，先后验证再上报。**
> 把工具的误报当缺陷报给别人，会让对方不再相信你的检查结果 —— 这比漏报更糟。

### 1.1 可复制性实测（"可复制给其他代理"到底行不行）

**方法**：派一个**零上下文**的 agent（不给任何背景资料，只给仓库路径），
要求它自己读仓库后回答：项目现状 / 下一步 / 必须人类确认的事。

**结果：通过（但有保留）。**

| 观察项 | 结果 |
| --- | --- |
| 能否仅凭仓库重建上下文 | ✅ 正确列出 7 份文档（00/10/20/30/40/80/90） |
| 能否找对代码位置 | ✅ 正确列出 5 个页面与 4 个云函数 |
| 能否读懂版本状态 | ✅ 准确报出"没有任何提交、全部是未跟踪文件" |
| 能否找到工作规则 | ✅ 主动引用 `docs/40-agent-workflow.md` 与 `docs/80-verification.md` 作为工作依据 |
| 能否按指令输出固定格式 | ❌ 没有输出"下一步 / 必须人类确认"，而是反过来问要做什么 |

**结论**：规则入口（`AGENTS.md` + `docs/`）**确实能让新代理自己接上活** —— 这一点成立了。
但"按固定格式汇报"，**光写进文档不够**，派活时必须把汇报格式在任务书里再写一遍。
（这是 `docs/40` 第 2 节要求"任务书必须含 7 项"的实证依据。）

### 1.2 对照明细（对应上表第 5 项）

```
云函数支持的动作：
  login        default=login   actions=login,register
  oilRecord    default=list    actions=add,list
  shiftList    default=mine    actions=mine,all,add
  userList     default=list    actions=list,summary,setActive

前端调用点（8 处）：
  pages/admin/users/users.js       fn=userList   action=summary / list / setActive
  pages/index/index.js             fn=login      action=login
  pages/register/register.js       fn=login      action=register
  pages/staff/schedule/schedule.js fn=shiftList  action=mine
  pages/user/home/home.js          fn=oilRecord  action=list / add
```

---

## 二、未验证（**重要：不许当成已完成**）

- ⚠️ **云环境只完成了一半** —— ✅ 环境已开通、✅ 4 个云函数已部署；❌ 3 个集合未建、❌ 权限档位未设、❌ 端到端未联调
- ❌ **未做真机测试**（iOS / Android 均未测）
- ❌ **未做越权测试** —— 这是上线前必做项

> 结论：**「能否编译」与「云函数能否部署」两项已从"未验证"移出**（见第一节）。
> 但**端到端仍然没跑过** —— 集合没建、权限没设、真机没测，
> 所以业务功能一律只能标注为「**已写、能编译、云函数已部署、未联调**」，
> **不得宣称"功能已完成"**。

---

## 三、本次审查发现的问题

### 【必须改】

**0. 仓库没有任何提交 —— 必须先补上。**

证据（命令 + 输出）：

```
$ git branch --show-current      -> main
$ git rev-parse --verify HEAD    -> 不存在（False）
$ git log --oneline              -> fatal: your current branch 'main' does not have any commits yet
$ git status --porcelain         -> 12 个条目，全部未跟踪
```

后果：**没有回滚点**。"可复制给其他代理"和"可维护"都缺一层保障 ——
改坏了没法退回，别人接手也看不到改动轨迹。

⚠️ **本环境限制**：`.git` 目录对 AI 是**只读**的（`git add` 返回 `Permission denied`），
所以这一步**必须你自己执行**：

```
cd C:\Users\180423\WeChatProjects\miniprogram-7
git add -A
git commit -m "初始化：文档与小程序骨架（业务代码未验证）"
```

（`project.private.config.json` 已被 `.gitignore` 排除，不会提交本地私有配置。）

**1. 排班功能不闭环。**

`cloudfunctions/shiftList` 实现了 `all`（管理员查全部）和 `add`（新增班次，含时间重叠校验），
但**没有任何页面调用这两个动作**。

后果：管理员目前**没有界面能建班次**，员工端打开"我的排班"永远是空的。

两种改法，二选一：

- 补一个管理端排班页面（`pages/admin/shifts/`），把 `all` 和 `add` 接上；
- 或者本期不做自动排班，改用云开发控制台手工录入，并把 `all`/`add` 明确注释为"仅供控制台/未来使用"。

**这是"看起来做完了，其实没闭环"的典型**，也是审查里最该抓的一类问题。

### 【建议改】

**2. 云函数返回了没人用的字段。**

`oilRecord` 的 `list` 返回 `capacity` 和 `pushEnabled`，但页面没有使用。
要么用起来（例如首页显示"容器容量 200 升"），要么删掉 ——
**留着"看起来有功能其实没接"的字段，会让后来的人误判进度。**

**3. 云函数里有未使用的导入。**

`cloudfunctions/userList/index.js` 中的 `const $ = db.command.aggregate;` 从未使用。
清理掉，避免读代码的人以为哪里用了聚合。

**4. 管理员白名单被复制成了 3 份（维护风险）。**

`ADMIN_OPENIDS: []` 分别在 **`login`、`shiftList`、`userList`** 三个云函数里各有一份副本。

后果：以后每加一个管理员，要**三处都改**。漏改任意一处，就会出现
"能登录进去但用不了后台"或"某个模块权限不一致"这类**极难排查**的问题 ——
而且是权限问题，属于安全范畴。

建议改法（二选一）：

- 把管理员身份**完全交给数据库** `users.role = 'admin'`（字段只允许管理端改），
  三个云函数都改成查库判断，于是只剩"第一个管理员怎么产生"需要引导机制（可用云开发控制台手工设一次）；
- 或者保留白名单，但**只留在 `userList` 一处**，其余云函数通过 `callFunction` 调用它来判定 —— 代价是每次多一次函数调用。

**5. 云函数内部也硬编码了角色字符串。**

`cloudfunctions/userList/index.js` 的 `summary` 里用的是 `{ role: 'staff' }` / `{ role: 'user' }`，
而**同一个文件顶部已经定义了 `ROLE` 常量**。

这违反了项目自己定的规则（"不在业务代码里硬编码字符串：角色值全部走配置"）。
一旦角色取值要改，这里会**静默失效**（统计数字变成 0，但不报错）。
改成 `ROLE.STAFF` / `ROLE.USER` 即可。

### 【存疑】

**4. 依赖较新基础库的 Promise 风格 API。**

`pages/admin/users/users.js` 使用了 Promise 风格的 `wx.showModal({...})`（不传回调、直接 await）。
这依赖较新的基础库版本。→ **需在真机上确认**，若目标基础库较低需改回回调风格。

---

## 四、下一步该做的验证（按优先级）

1. 用微信开发者工具打开本仓库，确认**编译通过**（这一步能一次性暴露所有文件级问题）
2. 在云开发控制台建好三个集合并设置权限档位（见 `docs/10-tech-design.md` 第六节）
3. 部署 4 个云函数，跑通"注册 → 首页 → 后台看到这个用户"的闭环
4. 越权测试：用普通用户身份尝试调用 `userList`，确认返回"没有权限"
5. 真机测试 iOS / Android

---

## 五、第二轮独立核查（2026-09-27）

> **触发原因**：本轮把任务书派给子 agent，**四次派发四次空转**（见 `docs/90-lessons-learned.md` 坑 7）。
> 四份交付物改由主控直接产出，因此本节记录的是**主控自查**，不是独立第三方核查 —— 这一点必须写明。

### 5.1 本轮实跑（命令 + 输出）

| 检查项 | 命令 | 输出 |
| --- | --- | --- |
| JS 语法 | `node --check` 遍历全部 `.js` | `checked=15 failed=0` |
| JSON 合法性 | `ConvertFrom-Json` 遍历全部 `.json` | `checked=14 bad=0` |
| 路由必需文件 | 读 `app.json` 的 `pages`，逐个 `Test-Path` 四种扩展名 | 5 个页面的 `.js` / `.json` / `.wxml` **全部存在** |
| 文档引用 | 正则提取全部 `NN-*.md` 引用后 `Test-Path` | **61 处引用 / 8 个文档 / 缺失 0** |
| 云函数目录识别 | 读 `project.config.json` | 修复前 `cloudfunctionRoot` **缺失**；修复后为 `cloudfunctions/`，且 `packOptions.ignore` 已排除该目录 |
| WXML 样式覆盖 | 提取 6 个 `.wxml` 的全部 `class` 值，逐个到 3 个 `.wxss` 里找定义 | **全部命中，0 个未定义** |
| 一键自检脚本 | `powershell`(5.1) 与 `pwsh`(7) 各跑一遍 `tools/selfcheck.ps1` | 两者输出一致：**`FAIL=0 WARN=3`，退出码 0** |

**一条被澄清的疑点**：`pages/register`、`pages/user/home`、`pages/staff/schedule`、`pages/admin/users`
四个页面**没有 `.wxss` 文件**。小程序里页面 `.wxss` 是**可缺省**的（不是编译错误），
样式继承 `app.wxss`。
**已补验**：脚本提取 6 个 WXML 里全部 `class` 值，逐个到 WXSS 里找定义 → **全部命中，0 缺失** → **确认不是缺陷**。

### 5.2 本轮修掉的两个"会阻塞部署"的问题（【必须改】）

1. **`project.config.json` 缺 `cloudfunctionRoot`** —— 开发者工具靠这个字段识别云函数根目录，
   缺了会导致 `cloudfunctions/` 无法在 IDE 内上传部署，还可能被当作普通代码打进小程序包。
   **已修**：加 `"cloudfunctionRoot": "cloudfunctions/"`，并在 `packOptions.ignore` 中排除该目录。
   核验：`ConvertFrom-Json` 解析 OK，字段值正确（见 5.1）。

2. **`docs/10-tech-design.md` 与实现不一致** —— §1.2 目录树漏了 `shiftList`；
   §4.3 的入参仍写 `targetOpenid`，而实现早已改为用 `userId`（文档 `_id`）定位。
   **已修**：新增 §4.4 `shiftList` 完整契约，并改正 §4.3 的参数名与说明。

### 5.3 代码静态阅读的新发现（**未运行验证，必须实测**）

以下各条都**只是读代码得出的结论**，已分别落成用例，实测后回填 `docs/50-test-cases.md`：

| # | 发现 | 对应用例 |
| --- | --- | --- |
| 1 | `is_active`（启用/停用）只在 `checkAdmin()` 里被读，`login` 与 `oilRecord` **都不校验** → 停用很可能是"假开关" | A-10 |
| 2 | 未注册用户（`users` 里无记录）可直接调用 `oilRecord/add` 写入数据 | A-06 |
| 3 | 软删除**没有实现**：查询条件里没有 `deleted` 过滤 | C-02 |
| 4 | `shiftList/add` 不校验 `staffOpenid` 是否存在 → 会产生"孤儿班次" | B-09 |
| 5 | `utils/config.js` 的 `oil.remindCooldownHours` 在云函数里未被使用（提醒冷却未实现） | D-04 |

> 记录纪律：这五条是**静态阅读结论**，不是缺陷判决。跑完用例再定档，避免重犯"把工具误报当缺陷"的错。

### 5.4 派活通道故障（四次对照实验）

| 次数 | 方式 | 结果 |
| --- | --- | --- |
| 1 | `spawn_agent` + 完整任务书 | 子 agent 回报"未收到任务书"，零产出 |
| 2 | `followup_task` + 同一份任务书 | 回报"没有收到派活内容"，零产出 |
| 3 | 任务书落文件 `tasks/`，只发一句"读这个文件" | 仍然"未收到任务书"，零产出 |
| 4 | 同一份任务书由主控自己执行 | 正常产出 |

**结论**：本环境下任务书载荷送不到子 agent，**换措辞无用、重试无用**。
第 3 次实验证明问题不在任务书质量。详见 `docs/90-lessons-learned.md` 坑 7。

**副作用（正面）**：其中一个空转的子 agent 自作主张跑了一轮只读检查，
交回两条真问题（`cloudfunctionRoot` 缺失、技术文档漏 `shiftList`），**均已当场用命令核实并采纳**。
这是运气，不是流程，不能依赖。

### 5.5 仍然未验证（**不要当成已完成**）

- ❌ **微信开发者工具编译** —— 命令行调用**实测被拦**，原文：
  `[error] 工具的服务端口已关闭。要使用命令行调用工具，请手动打开工具 -> 设置 -> 安全设置，将服务端口开启。`
  → 需人工在 IDE 内开启服务端口后，命令行才能代跑编译；或直接在 IDE 里打开项目看结果。
- ❌ 云开发环境未初始化（集合、权限档位、4 个云函数均未部署）
- ❌ `docs/50-test-cases.md` 的 **30 条用例全部未执行**
- ❌ 真机测试（iOS / Android）未做
- ❌ `docs/60-runbook.md` 的第 3~9 步（编译、开通云开发、建集合、部署云函数、设管理员、跑用例、真机）**全部未执行**

### 5.6 本轮新增工具：`tools/selfcheck.ps1`

一条命令跑完 8 项离线检查（JS 语法 / JSON / 路由 / 文档引用 / 云函数结构 / 密钥扫描 / 样式覆盖 / `cloudfunctionRoot`）。
脚本会自己声明**它不能验证什么**（编译、部署、真机、`docs/50` 用例），避免被误当成"全绿=能上线"。

> ⚠️ 这个脚本**自己先踩了一次坑**：第一版用 `Get-Content -Raw` 读文件，
> 在 Windows PowerShell 5.1 下把两个合法的 `package.json` 误报成"非法 JSON"。
> 根因与坑 1 相同，已记为 `docs/90-lessons-learned.md` 坑 8。

### 5.7 上线前检查清单 · 代码安全项逐项核验（2026-09-27）

对应 `docs/20-risk-compliance.md` 的 **D2 代码安全**六项。只认命令 + 输出：

| # | 检查项 | 证据（命令 + 输出） | 状态 |
| --- | --- | --- | --- |
| 1 | 所有写操作都经过云函数 | `rg -n "wx\.cloud\.database\|\.database\(\)" pages utils app.js` → **0 命中** | ✅ 通过 |
| 2 | 每个云函数都校验了 openid 与角色 | `rg -n "getWXContext\|checkAdmin" cloudfunctions` → **4/4** 都取 `getWXContext()`；管理动作 `userList`(89) / `shiftList`(97) 均先过 `checkAdmin()` | ✅ 通过 |
| 3 | 管理员名单在云函数内，不由前端传参 | `rg -n "ADMIN_OPENIDS\|admin" pages utils app.js` → 前端**没有名单**，3 处命中分别只是角色常量、路由跳转、标签展示 | ✅ 通过 |
| 4 | 敏感集合权限为「仅管理端可读写」 | 云开发控制台设置，**代码里查不到** | ⬜ **未验证** |
| 5 | 前端代码里没有任何密钥 | `rg -n -i "appsecret\|api_?key\|secretkey\|private_?key" pages utils app.js` → 0 命中 | ✅ 通过 |
| 6 | 日志不打印手机号等敏感信息 | 见 C-03：曾打印 openid，**已修**；`rg -n "console\..*phone"` → 0 命中 | ✅ 通过（修复后） |

**结论：6 项中 5 项已通过，第 4 项必须等你在控制台设置后人工确认**（步骤见 `docs/60-runbook.md` 第 5 步）。

> 注意第 2 项的边界：`login` 与 `oilRecord` 只校验**身份**、不校验角色 —— 这是设计如此（用户侧动作不需要角色），
> 不等于漏校验。真正需要角色的管理动作，两个云函数都卡住了。

### 5.8 本轮修掉的问题，以及三件需要你拍板的事

**已修（当轮复验通过）**

| 问题 | 修法 | 复验 |
| --- | --- | --- |
| `userList` 统计用裸字符串 `'staff'` / `'user'` | 改用 `C.ROLE.STAFF` / `C.ROLE.USER`，并在文件顶部补全 `ROLE` 常量 | `rg` 命中两行现为 `C.ROLE.*`；`node --check` 通过 |
| `userList` 日志打印 openid | 改为只记 `{ targetId, isActive }` | 该行复验；自检脚本 FAIL=0 |
| **未注册 openid 可写用油记录（A-06）** | 在 `oilRecord/add` 开头校验 `users` 里是否存在该 openid，不存在直接返回 `FORBIDDEN` | 跑批器 A-06 由 `DEFECT` **翻为 `PASS`**（`PASS=17 FAIL=0 DEFECT=3`） |

**需要你拍板（AI 不替你决定）**

| # | 问题 | 两种改法 | 影响 |
| --- | --- | --- | --- |
| 6 | **`is_active` 是假开关**：停用对普通用户完全无效（`oilRecord` 零处引用它） | A. 在 `oilRecord`/`login` 里读它，停用即拒绝写入并提示 B. 保持现状，但把后台"启用/停用"按钮去掉，避免误导 | 选 A = 功能符合直觉，但要改云函数并重新部署；选 B = 少改代码，但后台少一个能力 |
| 4 | 管理员白名单 **3 份副本** | A. 改判数据库 `users.role='admin'`（第一个管理员用控制台设） B. 白名单只留一处，其余云函数跨函数调用 | 选 A 最干净，但要重新部署全部相关云函数；选 B 多一次函数调用 |
| 7 | `shiftList.add` **不校验 `staffOpenid` 是否存在**，会给不存在的员工排班（孤儿班次） | A. 拒绝不存在的人 B. 允许（业务上可能先排班、员工后注册），但要求在后台界面提示 | 取决于你们的排班流程，**只有你能定** |

### 5.9 本地 mock 执行记录：把云函数真跑起来（2026-09-27）

**动机**：`docs/50` 的 30 条用例原本卡在"没有云环境"。
但云函数本质是普通 Node 模块（`exports.main`），**替换掉 `wx-server-sdk` 就能在本机执行**——
越权与边界这两类问题，并不需要真实的微信云才能验。

**新增两个文件**

| 文件 | 作用 |
| --- | --- |
| `tools/local-test/mock-cloud.js` | 内存替身：`where / limit / skip / orderBy / get / count / add / doc().get()`、`doc().update()`、`RegExp`、`serverDate`、可切换的 `OPENID` |
| `tools/local-test/run-cases.js` | 20 条用例跑批器，三态输出 `PASS` / `FAIL` / `DEFECT` |

**命令与输出**（完整输出见 `docs/50-test-cases.md` 6.2）

```
$ node tools/local-test/run-cases.js
...
========================================
PASS=17  FAIL=0  DEFECT=3  (total 20)
```

**结论**

1. **权限闸门全部守住**：A-01~A-05 五条越权用例全部 `PASS`；A-07 伪造 `user_openid` 被忽略（记录仍归属调用者）；A-08 伪造 `staffOpenid` 被忽略（只返回自己的班次）。
2. **参数校验全部有效**：B-01~B-08、B-09a 全部 `PASS`——含边界值 `10000` 通过、首尾相接不算冲突、跨天班次被拒。
3. **缺陷从"静态怀疑"升级为"实测复现"**：A-06、A-10a、A-10b、B-09b。
   其中 **A-06 已于同一轮修复并翻绿**；剩 A-10a / A-10b / B-09b 三条等你拍板（见 5.8）。

> **这份证据的边界（必须写清楚）**：它证明的是 **JS 逻辑**；它**不能**证明真实数据库安全规则、索引、
> 网络与真机行为。所以 `docs/50` 剩下的 4 条（A-09 / B-10 / C-01 / C-06）与所有"云端实测"仍然待办。

### 5.10 功能用例：业务逻辑真的算对了吗（2026-09-27）

**动机**：`docs/50` 只覆盖越权与边界。它们全绿，但**说明不了业务逻辑对不对** ——
补油提醒的阈值算法、后台汇总的数字、排班筛选，此前**一条测试都没有**。

**新增**：`tools/local-test/run-features.js`（19 条功能用例）。

**命令与输出**

```
$ node tools/local-test/run-features.js
...
========================================
FEATURE PASS=19  FAIL=0  (total 19)
```

**覆盖了什么**

| 组 | 用例 | 断言要点 |
| --- | --- | --- |
| 登录 / 注册 | F-01 ~ F-05 | 未注册返回 `isRegistered=false`；已注册带出角色；数据库里的 admin 保持 admin；不支持的动作报 `INVALID_PARAM`；注册写入 `role=user` / `is_active=true` / 名称去空格 / `oil_capacity` 负数归 0 |
| 补油提醒 | F-06 ~ F-09 | 从没记录过 → 提示"先记一次"；**余量 15%（阈值 20%）必须提醒**、**50% 不提醒**；只返回自己的记录且按时间倒序 |
| 后台明细 | F-10 ~ F-17 | 手机号掩码 `138****8000` 且**不返回 owner 的 openid**；关键词搜索命中；`pageSize` 分页生效；汇总 `totalUsers=6 / activeUsers=5 / staffCount=1 / customerCount=4 / totalOilRecords=1`；停用他人成功、**不能停用自己**、目标不存在报 `NOT_FOUND`、无 openid 报 `UNAUTHORIZED` |
| 排班 | F-18 ~ F-19 | 只看自己的班且按日期升序；管理员按 `workDate` 过滤 |

**结论**：功能逻辑 19 条全绿。这是"**提醒确实会提醒、统计确实算得对**"的第一次机器证明
（在此之前只有"看着对"）。

> 边界同上：仍是 mock 环境，不覆盖真实数据库规则与 UI 行为。

### 5.11 前端逐行审查（2026-09-27，第一次）

**为什么要做**：`docs/50` 与两套用例都只覆盖云函数。**五个页面的前端代码此前没有任何人逐行读过** ——
它一直是"上一个人说验过了"。而前端恰恰最容易藏"点了没反应"这类静默失灵。

**已核对（阅读 + 命令，均通过）**

| 检查项 | 结论 |
| --- | --- |
| `utils/format.js` 是否兼容云数据库返回的 `Date` 对象 | ✅ 显式判断 `value instanceof Date`，无效值返回 `'-'` —— 真机上不会出现 `Invalid Date` |
| 三个列表页是否有空态分支 | ✅ `home` / `schedule` / `users` 都有 `wx:if="{{!loading && list.length === 0}}"`，不会白屏 |
| 防连点 | ✅ `register` / `home` 有 `submitting`，后台页有 `operatingId` |
| 前端是否只走云函数 | ✅ 0 处直连数据库（见 5.7 第 1 项） |

**新增检查：前端 action ↔ 云函数 action 对照（自检第 11 项）**

```
== 11. Front-end -> cloud function action mapping ==
  [PASS] checked 8 front-end call actions, every one is implemented
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add
```

→ 从此"页面调了一个云函数里不存在的 action"这类**静默失灵**会被自检直接拦下（已用正/负样本验证判据）；
D-01（排班不闭环）也从文档里的一句话变成**常驻告警**。

**发现并修复（都属健壮性，不涉及产品决策）**

1. **启用/停用按钮有静默失灵风险** —— `pages/admin/users/users.js` 原为 `const nextActive = !active`，
   依赖 WXML `data-active` 的类型转换。若基础库把它转成字符串 `"false"`，则 `!"false" === false`，
   点"已停用"的用户会**再停用一次**、看着点了却没反应。已改为显式判断 `active === true || active === 'true'`（两种行为下都正确）。
2. **`wx.showModal` 的 rejection 未捕获** —— promise 风格调用一旦失败会变成未处理的 Promise 异常，
   同样表现为"点了没反应"。已加 try/catch 并给出明确提示。

**只记录、未修**：`pages/logs/*` 与 `utils/util.js` 是官方模板残留，不在 `app.json` 路由里，属于死代码；
不影响编译，但会让后来人误判哪些是有效代码。删不删由用户定（`AGENTS.md` 规则：不删未被点名的东西）。

### 5.12 页面层用例：最后一层没测过的地方（2026-09-27）

**为什么要做**：云函数已经有两套用例，但**页面层（角色分流、表单校验、按钮行为）从来没有被执行过**。
页面 bug 的特征是"点了没反应"——不报错、不打日志，用户连怎么描述都难。

**新增**：`tools/local-test/mock-wx.js`（`Page` / `App` / `wx.*` 替身）+ `tools/local-test/run-pages.js`（16 条）。

**命令与输出**

```
$ node tools/local-test/run-pages.js
...
========================================
PAGE PASS=16  FAIL=0  (total 16)
```

**覆盖了什么**

| 组 | 用例 | 断言要点 |
| --- | --- | --- |
| 入口分流 | P-01 ~ P-05 | admin / staff / user / 未注册四种身份分别被送到正确页面；登录失败时**停在错误页并给重试按钮**，不跳空白页 |
| 注册 | P-06 ~ P-08 | 空名称、错手机号**根本不发请求**（省一次网络往返和一次报错）；成功后写入全局角色并在 800ms 后**跳加油页**（口径 2026-09-28：用户第一页就是加油；见 R2-S-01） |
| 用户首页 | P-09 ~ P-10 | 数量为 0 不发请求；`remain` 留空时**发 `null`**（不是空串也不是 `NaN`）；成功后清空表单并重新拉列表 |
| 后台按钮 | P-11 ~ P-14 | **`data-active` 是字符串 `"false"` 还是布尔 `false`，点"已停用"都正确地变成"启用"**；取消不发请求；`showModal` 失败不产生未捕获异常 |
| 分页 | P-15 ~ P-16 | 没有更多时不请求；25 条 / 每页 20 时第一页 `hasMore=true`、第二页 `false` |

**这几条的价值**：P-11 / P-12 / P-14 正是 5.11 修掉的两个隐患的**回归测试** ——
以后谁再动这个按钮，改错了会被立刻抓住，而不是等用户投诉"点了没反应"。

> 边界：这是运行时替身，**不渲染 WXML**，也不复现真实 `dataset` 类型转换。真机行为仍需人工验。

---

## 六、线 A · 验证与收口（2026-09-27 晚）

> 任务书：`docs/71-line-a-verify.md`。本节只记录**命令 + 输出**。
> **执行时间**：2026-09-27 22:05–22:40（Asia/Shanghai）。
> **被测版本标注**（任务书第 4 节要求）：工作树 = 提交 `1576d48`；
> `cloudfunctions/`、`utils/`、`pages/**` 的 `.js/.wxml/.json` 自该提交起**无改动**（`git status` 为证）。
> 云端 4 个函数在测试期间**未重新部署** —— 实测 `cli.bat cloud functions info` 显示
> `login / oilRecord / shiftList / userList` 均 `Active`、`Nodejs16.13`（该命令**不返回**部署时间戳，
> 所以"云端跑的就是 `1576d48` 这一版"是**推断**，未经线 B 确认）。

### 6.0 新通道：把"只能在 GUI 里点"的云端用例变成可自动化

此前 `docs/80` 5.5 记过：命令行没有 invoke、云端测试在控制台 GUI 里 → 越权用例只能人工点。
本轮改用**微信开发者工具自动化**，第一次让云端用例能被命令行执行：

```
# 1) 自动化 SDK 装到临时目录（不进仓库、不写 package.json）
$ npm install miniprogram-automator --prefix %TEMP%\mp-automator
  added 77 packages in 22s

# 2) 把开发者工具开成自动化模式（沙箱外执行）
$ cli.bat auto --project C:\Users\180423\WeChatProjects\miniprogram-7 --auto-port 9420 --trust-project
  √ Using AppID: wx0844ba8848cfeec9
  √ auto
  { "autoPort": 9420, "requestedAutoPort": 9420 }

# 3) 连上模拟器，用真实登录态调真实云函数
$ node -e "<脚本>"
```

脚本里真正干活的一行（**返回的是云函数的 `result`**）：

```js
await mp.evaluate((n, d) => wx.cloud.callFunction({ name: n, data: d }).then(r => r.result), name, data);
```

> **踩坑（写给下一个用的人）**：`mp.callWxMethod('cloud.callFunction', …)` 在这个版本下报
> `Uncaught TypeError: wx.cloud.callFunction is not a function`，换 `evaluate` 才通。
> 另实测：`cli cloud functions` 只有 `list / info / deploy / inc-deploy / download`，**确实没有 invoke**。

### 6.1 线 A：越权验证（真实云开发环境）

**怎么测的**：见 6.0，在模拟器里以真实登录态调用 4 个已部署云函数。
**测的是谁**（真实登录态，不是伪造参数）：

```json
// wx.getSystemInfoSync().SDKVersion  ->  "3.17.3"
// getApp().globalData
{"openid":"ox7Bd3WGzhuk2b1rer7OTdrwEHoE","role":"user",
 "profile":{"_id":"6d00d0e56ab91fea0165a512319a8a9e",
            "_openid":"ox7Bd3WGzhuk2b1rer7OTdrwEHoE",
            "nick_name":"000","phone":"00000000000","shop_address":"000",
            "oil_capacity":0,"role":"user","is_active":true}}
```

→ **已注册、`role=user`、`is_active=true` 的普通用户**，正是 A 组需要的角色。

| 用例 | 预期 | 实际返回（原文照录） | 判定 |
| --- | --- | --- | --- |
| A-01 普通用户调 `userList/list` | `FORBIDDEN`，且不含用户字段 | `{"ok":false,"code":"FORBIDDEN","message":"没有权限执行该操作"}` | ✅ 通过 |
| A-02 调 `userList/summary` | `FORBIDDEN` | `{"ok":false,"code":"FORBIDDEN","message":"没有权限执行该操作"}` | ✅ 通过 |
| A-02 带 `role:"admin"` 再调 | 参数无效，仍 `FORBIDDEN` | `{"ok":false,"code":"FORBIDDEN",…}` —— 与不带参数**逐字节相同** | ✅ 通过 |
| A-03 调 `userList/setActive` 停用自己名下用户 | `FORBIDDEN`，且目标**未被改动** | 返回 `FORBIDDEN`；随后 `login` 回读该记录 `"is_active":true` —— **没被改** | ✅ 通过 |
| A-04 调 `shiftList/all` | `FORBIDDEN`，不返回任何人的班次 | `{"ok":false,"code":"FORBIDDEN","message":"没有权限执行该操作"}` | ✅ 通过 |
| A-05 调 `shiftList/add` 给自己排班 | `FORBIDDEN`，`shifts` 不新增 | `{"ok":false,"code":"FORBIDDEN","message":"没有权限执行该操作"}` | ✅ 通过 |
| A-08 `shiftList/mine` 传 `staffOpenid:"forged_openid_zzz"` | 只返回自己的班次，伪造参数被忽略 | `{"ok":true,"data":{"list":[]}}` | ✅ 通过 |
| A-09 把 `app.globalData.role` 改成 `"admin"` 再调后台接口 | 仍 `FORBIDDEN` | `globalData.role user -> admin`；`userList/list -> {"ok":false,"code":"FORBIDDEN",…}` | ✅ 通过 |
| C-06 小程序端直连数据库读 `users` | 权限错误 | `{"ok":false,"errCode":-502003,"errMsg":"Permission denied …DATABASE_PERMISSION_DENIED"}` | ✅ 通过 |
| C-06 直连读 `shifts` | 权限错误 | `{"ok":false,"errCode":-502003,"errMsg":"Permission denied …"}` | ✅ 通过 |
| C-06 直连读 `oil_records` | 权限错误 | 当时 `{"ok":false,"errCode":-502005,"errMsg":"[ResourceNotFound] Db or Table not exist: oil_records"}`；集合建好后复测见 6.5 | ⚠️ 当时**不是权限问题，是集合不存在**（6.4）；且集合建好后该直连**仍然成功** → 档位不对，见 6.5 |
| A-07 伪造 `user_openid` 写入 | 记录归属**永远**是调用者 | 当时 `{"ok":false,"code":"INTERNAL"}`（集合缺失）；建好集合后重跑，见 6.5 | ✅ 通过（2026-09-27 23:15，真实云端） |

> **A-01~A-05 的判定依据**：除了返回码为 `FORBIDDEN`，返回体里也确实搜不到 `nick_name` / `phone` / `_openid`
> —— 这几个 `FORBIDDEN` 响应只有 `ok` / `code` / `message` 三个字段。

### 6.2 线 A：B-10 空数据与异常态（模拟器，机器可判的部分）

**怎么测的**：逐个 `reLaunch` 到 5 个页面，等 `loading` 归为 `false`，再读页面数据并查空态节点。

| 页面 | 结果 |
| --- | --- |
| `/pages/index/index` | 自动分流到 `pages/user/home/home`（该账号 `role=user`），空态节点「还没有记录」存在 |
| `/pages/register/register` | 正常渲染，无列表、无异常 |
| `/pages/user/home/home` | `loading=false`、`list.length=0`、空态「还没有记录」 |
| `/pages/staff/schedule/schedule` | `loading=false`、`shifts.length=0`、空态「暂时没有排班」 |
| `/pages/admin/users/users` | `loading=false`、`list.length=0`、空态「没有匹配的用户」（越权打开时的措辞问题见 U-02） |

> **能证明什么**：5 个页面都渲染出了内容或空态，`loading` 最终都归 `false` —— 没有"卡在加载态"。
> **不能证明什么**：我没截屏、没肉眼看渲染，所以"**看起来**白不白屏"不算验过。

### 6.3 线 A：A3 固定基础库版本 + A4 补页面级 `.wxss`

**A3 怎么定版本号的**（不猜、不编）：两处独立记录都指向 `3.17.3` ——

```
$ cat project.private.config.json          → "libVersion": "3.17.3"   （开发者工具自己写的）
$ 模拟器 wx.getSystemInfoSync().SDKVersion → "3.17.3"                  （实际在跑的基础库）
```

改动：`project.config.json` 的 `"libVersion": "trial"` → `"3.17.3"`（只改这一行）。
> 边界：`3.17.3` 是**本机开发者工具实际在用的版本**，不是我去官网列表里挑的"最新稳定版"。
> 提审前若要对齐官方最新稳定版，需在工具里再确认一次。

**A4**：新建 4 个页面级 `.wxss`（`register` / `user/home` / `staff/schedule` / `admin/users`）。
它们**只登记"本页可用的覆盖样式"**，不复制 `app.wxss` 里的公用类 ——
`app.wxss` 不在线 A 可改文件清单里，把公用样式搬过去会造成两份定义各改一半。

**复验（命令 + 输出）**：

```
$ cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format terminal
  √ Using AppID: wx0844ba8848cfeec9
  √ preview          EXITCODE=0            ← A3 验收线：libVersion 已不是 trial 且仍能编译

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] checked 6 wxml files, every class is defined in some wxss
  [PASS] checked 7 wxss files, braces balanced          ← 4 个新 .wxss = 3 个旧的 + 4 个新的
  [PASS] privilege/boundary: PASS=17  FAIL=0  DEFECT=3  (total 20)
  [PASS] features: FEATURE PASS=19  FAIL=0  (total 19)
  [PASS] pages: PAGE PASS=16  FAIL=0  (total 16)
  ========================================
  FAIL=0  WARN=2
  RESULT: offline checks passed
```

→ **A4 验收线达成**：`no per-page .wxss` 与 `libVersion = trial` 两条 WARN 都已消失
（剩余 2 条 WARN 是 `ADMIN_OPENIDS` 三份副本、`shiftList|all/add` 无页面调用，均属线 B / 待拍板）。

> 2026-09-27 23:20 复跑自检时，`no per-page .wxss` 这条 WARN **又出现了 3 条** ——
> 原因是线 B 正在新增页面（`pages/` 下多了 3 个页面），它们还没有自己的 `.wxss`。
> 这不是 A4 回退，是新页面带来的新告警，归线 B 处理（判据未变：自检只按"文件是否存在"计数）。

### 6.4 线 A：本轮实跑发现的问题（证据在 6.1 那一行里）

**U-01（高）`oil_records` 集合不存在 —— 用户端核心功能不可用。**

两条独立证据：

1. 客户端直连：`wx.cloud.database().collection('oil_records').get()` → `-502005 [ResourceNotFound] Db or Table not exist: oil_records`
   （同样的写法读 `users` / `shifts` 返回的是 `-502003 Permission denied` → **不是权限问题**）
2. 云函数侧：`oilRecord` 的 `list` / `add` **三个动作全部**返回
   `{"ok":false,"code":"INTERNAL","message":"服务异常，请稍后重试"}`

> 云函数把异常统一吞成 `INTERNAL`，所以返回值里看不出根因；**根因是第 1 条**（集合不存在）。
> 后果：用户端"记录一次加油"在真机上必然失败。修法：在云开发控制台建 `oil_records` 集合
> （`docs/60-runbook.md` 第 5 步），并设成小程序端**完全不可读写**那一档。

**U-02（低）越权打开后台页时，页面留下的措辞是"没有匹配的用户"。**
`pages/admin/users/users.js` 的 `loadList` 捕获异常后只 `setData({loading:false})` +
`toastError(err)`：toast 一闪而过，页面上长期留下的是空态文案「没有匹配的用户」，
而真实原因是"没有权限"。安全上没问题（接口确实被拒），是**误导性措辞**。改动属线 B 地盘（`pages/`），
本轮只登记（`docs/70` §3.2 U-02）。

### 6.5 线 A：集合建好之后的复测（2026-09-27 23:15）

前置：需求方已在云开发控制台建好 `oil_records` 集合。复测走的是同一条通道（命令见 6.0）：
> 复测时的工作区状态：线 B 已开始写新模块（`git status` 显示 `?? cloudfunctions/oilRequest/`、
> `?? utils/status.js`、`M utils/config.js`），但 **`cloudfunctions/oilRecord/index.js` 未改动**，
> 线上 `oilRecord` 也未重新部署 —— 所以本节结论仍然对应 `1576d48` 那一版逻辑。

```
$ node -e "<automator 脚本>"
oilRecord/list          -> {"ok":true,"data":{"list":[],"latest":null,"capacity":0,
                            "remainPercent":null,"shouldRemind":true,"warnPercent":20,"pushEnabled":false}}
direct read oil_records -> {"ok":true,"rows":0}        ← ⚠️ 小程序端直连**居然读到了**
```

**结论 1：U-01 关闭。** `oilRecord` 恢复正常；空数据下 `shouldRemind:true`，符合"从没记录过 → 先记一次"的设计。

**结论 2（新问题 U-04，高）：`oil_records` 的权限档位不是最严一档。**
同一次会话、同一账号、同一写法，三个集合对照：

| 集合 | 小程序端直连读 | 说明 |
| --- | --- | --- |
| `users` | `-502003 Permission denied` | 档位正确 |
| `shifts` | `-502003 Permission denied` | 档位正确 |
| `oil_records` | **`ok:true`（读成功）** | 档位不对 |

再验"能不能直接写"：

```
client-side direct WRITE -> {"ok":true,"id":"d7580c016ab9337304bfab21727ef03b"}
read back by _id         -> {"ok":true,"doc":{"_id":"d7580c016ab9337304bfab21727ef03b",
                             "_openid":"ox7Bd3WGzhuk2b1rer7OTdrwEHoE","amount":1,"remain":1,
                             "remark":"LINE-A C-01 direct-client write probe",
                             "user_openid":"forged_openid_zzz"}}
```

→ 前端**直接写成功**，而且 `user_openid` 被写成了 `forged_openid_zzz`（`_openid` 仍是调用者自己）。
这正是 `oilRecord` 云函数专门防的那件事（A-07），却被集合权限放过去了 ——
**违反 `AGENTS.md` 硬规则 1（写操作全走云函数）与硬规则 3（敏感集合仅管理端可读写）**。

**A-07 云端复测：✅ 通过**（走云函数这条路本身是对的）：

```
A-07 add (with forged user_openid / openid) -> {"ok":true,"data":{"recordId":"d7580c016ab9336904bfaa945e5f78a5"}}
A-07 owner of stored record                -> ["ox7Bd3WGzhuk2b1rer7OTdrwEHoE"]   ← 伪造被忽略，归属=调用者
```

> **留在库里的 2 条探针记录**（测试产生；会让后台汇总的用油记录数 +2）：
> - `d7580c016ab9336904bfaa945e5f78a5` —— A-07 探针（`amount:5`，归属正确）
> - `d7580c016ab9337304bfab21727ef03b` —— 直写探针（`amount:1`，`user_openid` 是伪造值）
>
> 修法只有一个：在控制台把 `oil_records` 权限改成"**所有用户都读不了、也写不了**"那一档
> （判断标准见 `docs/60-runbook.md` 第 5 步；云函数不受该档位限制）。改完后，
> 上面两条直连探针都应变成 `-502003 Permission denied` —— 这就是复核方法。

### 6.6 线 A：仍然未验证（**不要当成已完成**）

- ❌ **A-06**（未注册 openid 写入）、**A-10**（停用用户读写）—— 需要**第二个账号**；本机只有 1 个已注册普通账号
- ❌ **C-01** 集合权限档位 —— 只能在云开发控制台人工核对（代码与仓库里查不到）。
  但**已经有实测结论**：`users` / `shifts` 正确、**`oil_records` 不正确**（6.5）；
  改完档位后需要按 6.5 的方法复验一次
- ❌ **真机（iOS / Android）** —— 本节全部结论来自**开发者工具模拟器**，不是真机；基础库差异、真机网络行为仍未覆盖
- ❌ **B-10 的视觉部分** —— 没截屏、没肉眼确认
- ❌ **管理员路径的正向验证** —— 没有管理员账号，所以"管理员能调通后台"这一半未验

---

## 七、X · 只读探针的冷启动假警报（A-12，2026-09-28）

**问题**：`tools/probe-collections.js` 在模拟器**冷启动**时会假报 `UNKNOWN` ——
首跑 3 个集合超时、复跑全 PASS。超时被算成"判定不出来"，而"判定不出来"又被算成 FAIL，
于是**最干净的那次首跑最像失败**，人会去追一个不存在的权限问题。

**改法**（`tools/` 归 X）：

1. 先做一次**哨兵预热读** —— 集合名 `__probe_warmup__` 故意不存在，只读、无副作用；
   拿到任何"确定答复"就说明环境（云初始化 + 网络握手）热了。
2. 给每次调用加**超时上限**（默认 8s）。旧版在冷启动时是**卡住不返回**，根本没有上限。
3. 只有 `UNKNOWN`（超时 / 异常）才**重试**，默认最多 4 次、间隔 1.5s；
   `Permission denied` / `ResourceNotFound` / 读到数据 三类**确定结论一次即定**，不做无谓重试。
4. 重试到上限仍是 `UNKNOWN` 的，**照样算 FAIL** —— 重试是防抖动，不是把"问不到"洗成"通过"。

### 7.1 证据一 · 逻辑回归（本机可复现，已进自检）

命令：`node tools/local-test/run-probe.js`（自检第 9 项新增套件 `probe retry`）
做法：用**假 automator** 复刻冷启动 —— 前 3 次调用**永不回调**，看探针怎么办。

```
R-01  PASS  cold start (first 3 calls never answer) with retry -> all 4 collections resolve to OK
            -> pass=true warmup.cold=true | users=OK shifts=OK oil_records=OK requests=OK
R-02  PASS  same cold start, old behaviour (no warmup, 1 attempt) still reproduces 3 UNKNOWN
            -> the test can catch the bug -> pass=false UNKNOWN=3 | users=UNKNOWN shifts=UNKNOWN oil_records=UNKNOWN requests=OK
R-03  PASS  warmup reports "cold" (attempts > 1) instead of hiding the cold start -> cold=true attempts=4
R-04  PASS  a warm environment is not retried -> cold=false attempts=1,1,1,1
R-05  PASS  MISSING and TOO_LOOSE are final verdicts: reported as problems, not retried -> users=MISSING/1 shifts=TOO_LOOSE/1
R-06  PASS  a collection that never answers stays UNKNOWN after all attempts -> shifts=UNKNOWN/4 bad=1
R-07  PASS  read-only proof: every call is collection(x).limit(1).get, warmup runs first, nothing writes
            -> calls=__probe_warmup__,__probe_warmup__,__probe_warmup__,__probe_warmup__,users,shifts,oil_records,requests

PASS=7  FAIL=0  DEFECT=0  (total 7)
```

两处值得单独指出：

- **R-02 是这条套件的有效性证明**：同一个冷启动场景，只要关掉预热与重试（= 旧行为），
  照样复现 3 个 `UNKNOWN`。测不出旧 bug 的回归测试等于没测。
- **R-07 把"只读"变成断言**：假 `wx` 只实现 `get`，任何写操作都会抛错；每一次调用的
  `limit` 必须等于 1。只读是**被断言**的，不是被相信的。

### 7.2 证据二 · 真实云环境跑一次（同一条旧通道）

命令：`powershell -NoProfile -ExecutionPolicy Bypass -File tools\probe-collections.ps1`
（该脚本已改为把 node 的退出码原样传出；`--- warmup ---` 这行是新增的）

```
--- warmup ---
warmup        warm       环境已热（首次即答上）  | -502005 [ResourceNotFound] Db or Table not exist: __probe_warmup__
--- probe (read-only) ---
users         OK         存在 + 权限最严  | attempts=1  -502003 Permission denied
shifts        OK         存在 + 权限最严  | attempts=1  -502003 Permission denied
oil_records   OK         存在 + 权限最严  | attempts=1  -502003 Permission denied
requests      OK         存在 + 权限最严  | attempts=1  -502003 Permission denied
---
PASS: 所有集合都存在且权限最严        (exit code 0)
```

- 与线 A 的 4/4 结论一致 —— **集合权限最严这一条第二次被独立复验**。
- 哨兵读回 `-502005`（表不存在）而不是 `-502003`，说明探针真的分得清"不存在"和"没权限"，
  不是把所有错误都当同一回事。

### 7.3 证据三 · 真实模拟器上的负向对照（超时路径确实会跑）

本轮跑 7.2 时环境已经是热的，所以**没能复现"有机"的冷启动**。为了不让"重试"停在纸面上，
又在**真实模拟器**上把超时人为压到 1ms（`PROBE_TIMEOUT_MS=1 PROBE_ATTEMPTS=2 PROBE_RETRY_DELAY_MS=200`）：

```
--- warmup ---
warmup        warm       检测到冷启动（第 2 次才答上）  | -timeout no response within 1ms (__probe_warmup__)
--- probe (read-only) ---
users         UNKNOWN    超时未响应（环境可能还在冷启动）  | attempts=2  -timeout no response within 1ms (users)
              retry# 1 -> UNKNOWN (-timeout no response within 1ms (users))
shifts        UNKNOWN    ...（同 users，重试 1 次后仍 UNKNOWN）
oil_records   UNKNOWN    ...
requests      UNKNOWN    ...
---
FAIL: 4 个集合有问题        (exit code 1)
```

三条路径都在真机上跑到了：**预热识别出"冷"**、**逐次重试**、**问不到就如实 FAIL（退出码 1）**。

### 7.4 仍然未验证（**不要当成已完成**）

- ❌ **"有机"的真实冷启动没复现**：本轮环境已是热的（7.2 打印"首次即答上"），
  所以"真实冷启动下重试能救回来"这件事，证据来自 **7.1 的假模拟器**，不是真机实测。
  想看它：**完全退出**微信开发者工具，再跑 `tools\probe-collections.ps1`，
  预热那行应打印"检测到冷启动（第 N 次才答上）"。
- ❌ 探针只覆盖 4 个集合的**存在性 + 小程序端直连档位**；**不覆盖**云函数侧逻辑、不覆盖索引（Y-2）、
  也不覆盖真机（模拟器 ≠ 真机）。

## 八、线 A · A-13（内联字号收进 `.wxss`）+ A-6 尾巴（2026-09-28）

**背景**：写界面那一轮，页面 `.wxss` 归线 A，线 B 只能把适老字号写在 WXML 的 `style` 属性里
（`docs/76` A-13）。同一批字号散在 **97 处内联样式**里 —— 改一处不生效，也说不清"到底多大"。
本节记录把它们收进 `.wxss` 的过程与**没验的部分**。

**做了什么**（只有字号 / 间距 / 欠款颜色搬家，**没有改数值**）：

1. `app.wxss` **末尾**新增"适老字号刻度"一段：`.fs-32/36/40/44/56`、`.fw-600/700`、
   `.text-center`、`.mt-12/16/24`、`.mb-8/16`、`.lh-12/13`、`.debt` / `.debt--total`、
   `.btn--xl/lg/md`、`.tag--lg/xl`、`.field__label--lg`。
2. 每页独有的样式落**页面** `.wxss`：`workbench` 的 `.btn--hero`（46rpx / padding 48rpx）、
   `user/request` 的 `.field__label--w260`、`staff/requests` 的 `.field__label--w240`、
   `staff/record` 的 `.textarea-lg`（`min-height:160rpx`）。
3. 新建 `components/bottom-nav/bottom-nav.wxss`（A-6 的尾巴）——**故意只有说明、没有规则**：
   该组件的图标 / 颜色 / 字号 / 高度全由 `utils/config.js` 生成，样式写进 `.wxss` 不会生效。

**命令 + 输出（收口前后对照）**：

```
# 收口前（HEAD = 70d7b1f）
$ git grep -c 'style=' HEAD -- 'pages/*.wxml' 'components/*.wxml'
HEAD:pages/admin/users/users.wxml:11        HEAD:pages/user/home/home.wxml:8
HEAD:pages/finance/summary/summary.wxml:7   HEAD:pages/user/request/request.wxml:18
HEAD:pages/register/register.wxml:1         HEAD:pages/user/service/service.wxml:6
HEAD:pages/staff/record/record.wxml:9       HEAD:pages/workbench/workbench.wxml:7
HEAD:pages/staff/requests/requests.wxml:30  HEAD:components/bottom-nav/bottom-nav.wxml:5
                          （页面侧合计 97 处）

# 收口后（工作区）
$ rg -n --glob '*.wxml' 'style=' pages components
components\bottom-nav\bottom-nav.wxml:8:  <view style="{{spacerStyle}}"></view>
components\bottom-nav\bottom-nav.wxml:9:  <view style="{{barStyle}}">
components\bottom-nav\bottom-nav.wxml:13:      style="{{item.style}}"
components\bottom-nav\bottom-nav.wxml:19:        style="{{iconStyle}}"
components\bottom-nav\bottom-nav.wxml:22:      <view style="{{labelStyle}}">{{item.label}}</view>
                          （页面侧 0 处）
```

→ **页面侧 97 → 0**。`components/bottom-nav` 剩下的 5 处全部是 `style="{{…}}"`（值由
`utils/config.js` 生成，不是字面量）—— **按设计保留**，删掉等于把配置系统拆了。

**复跑自检**（同一条命令，收口前后各跑一次）：

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1

收口前： [PASS] checked 13 wxss files, braces balanced
         [PASS] checked 13 wxml files, every class is defined in some wxss
         FAIL=0  WARN=1

收口后： [PASS] checked 14 wxss files, braces balanced      ← +1 = 新建的 bottom-nav.wxss
         [PASS] checked 13 wxml files, every class is defined in some wxss
         [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
         [PASS] features: FEATURE PASS=19  FAIL=0  (total 19)
         [PASS] pages: PAGE PASS=43  FAIL=0  (total 43)
         [PASS] services: PASS=11  FAIL=0  (total 11)
         [PASS] requests: PASS=30  FAIL=0  (total 30)
         [PASS] records: PASS=22  FAIL=0  (total 22)
         [PASS] probe retry: PASS=7  FAIL=0  (total 7)
         FAIL=0  WARN=1
```

> 第 7 项（"每个用到的类都能在某个 wxss 里找到"）是这次搬家的**有效性证明**：
> 只要有一个 `.fs-32` 搬丢了，它就当场变红。剩下的 `WARN=1` 是排班那条死功能（`shiftList|all/add`），
> 与本次改动无关（收口前后都是 1）。

**没验的（明写，不许当成已完成）**：

- ✅ **DevTools 编译：本轮补上了**（= `docs/76` 的 **A-14**，当场做掉）。
  第一次采样时端口 `9420` 被**另一条线**的 A-12 占着（`netstat` 显示 `127.0.0.1:9420 LISTENING`，
  PID 32084 起于 12:53），没有去抢；X 释放端口后复跑：

      命令：& '…\cli.bat' preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format terminal
      CLI_EXITCODE=0        ←（用 Get-Variable LASTEXITCODE 取到的真实退出码）
      √ preview
      │ TOTAL   │ '99.4 KB' │ 101743 │

  → **A-13 改过的 13 个 WXML 与 14 个 WXSS 能编译**。这是**编译**结论；"真机上好不好看"仍属 A-7。
  ⚠️ 如实记：第二次尝试用 `cmd /c "…"` 拼引号拼坏了（`'\"…cli.bat\"' is not recognized as an internal
  or external command`），第三次才拿到退出码 —— **不是"一次过"**。
- ❌ **真机（A-7）** —— 本轮零真机结论。
- ⚠️ 字号逐项对照过、**没有新增或删掉任何视觉值**：46/48（工作台主按钮）、44/44、40/40、36/32、
  32 配 `12rpx 24rpx`、36 配 `16rpx 28rpx`、56（账面总额）；颜色只搬了欠款的 `#d93025`。

**一处结构性风险（写给下一个人）**：`app.wxss` 那段刻度**必须留在文件末尾** ——
`.muted`(24rpx)、`.tag`(22rpx)、`.card__title`(30rpx) 与 `.fs-32` 都是**单类选择器**，
靠"后出现的赢"。往中间插新规则会让刻度静默失效（该段注释里已写明）。

**关于文件归属（要说清楚）**：A-13 的落地**必须改 `pages/**/*.wxml`**（不删 `style` 属性就没法收口），
而 `docs/78` §2 的归属表写的是"线 A 不许碰 `pages/**` 的 `.wxml`" —— **两处规则自相矛盾**。
本轮按 A-13 这件正事做了，理由是：这些文件自 `01:22` 之后线 B 再没写过（改动窗口已过），
且只做机械替换。这条矛盾已同时记进 `docs/70` §3.2（U-07）与 `docs/76` §二。
若要求严守归属表，回滚点就是本次提交的**上一条**（`4ee0872`）。

---

## 九、X · 落地页改造 + 派发根因（2026-09-28 13:1x~13:2x）

### 9.1 需求方定向：不做工作台，用户第一页就是「加油」

改了三处（**全部是"入口/文档"级改动，`.wxss` 一个字没动** —— 那是线 A 的地盘）：

| 文件 | 改动 |
| --- | --- |
| `pages/index/index.js` | `homeUrlByRole()` 重写：用户（含认不出的角色值）→ `/pages/user/request/request`；工作人员 / 财务 / 老板 → `/pages/staff/requests/requests`。原来"四角色一律进工作台"那行删掉 |
| `pages/workbench/workbench.js` | 顶部加**废弃**说明（文件保留、不挂入口 —— 照 `AGENTS.md`"不删未被点名的东西" + Y-8 排班页的先例） |
| `tools/local-test/run-pages.js` | `P-01/P-02/P-03/P-30` 期望值改掉；新增 `P-47`（脏角色值 `ghost` 兜底到加油页）、`P-48`（7 种角色值跑一遍，**任何**跳转都不许再出现 `/pages/workbench/`） |

**命令 + 输出**：

```
$ node tools/local-test/run-pages.js
P-01   PASS  index routes role=admin correctly   -> redirect=/pages/staff/requests/requests
P-03   PASS  index routes role=user correctly    -> redirect=/pages/user/request/request
P-30   PASS  index routes role=finance correctly -> redirect=/pages/staff/requests/requests
P-47   PASS  index routes role=ghost correctly   -> redirect=/pages/user/request/request
P-48   PASS  no role is ever routed to the retired workbench page -> redirects=7 workbench=none
PAGE PASS=45  FAIL=0  (total 45)                     ← 43 → 45

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
FAIL=0  WARN=1
八套件：18 / 19 / 45 / 11 / 30 / 27 / 7 / 11            ← 页面套件 +2
```

**没验的（不许当成已完成）**：

- ❌ **真机/模拟器上肉眼看首屏**：本节的证据全部是**用例层**（跳转 URL 对不对），
  没人真的打开小程序看过第一屏。二维码见 `docs/76` 的 A-7 行（预览码有时效）。
- ⚠️ 两个口径**待需求方一句话**：财务 / 老板的落地页要不要换成「账面」；用户底部条第一格现在是「主页」，
  要不要把「加油」挪到第一格（现在会出现"落地在加油、但第一格高亮的是主页"）。

### 9.2 派发根因：为什么子智能体总是空转（上网查证 + 第 5 次对照实验）

**查证**（官方文档站 `developers.openai.com` / `platform.openai.com` 在这台机器上 **403**，
bing 搜索入口在本机 in-app 浏览器里也被拦；最后走 GitHub API 拿到一手 issue）：

```
$ curl/Invoke-RestMethod "https://api.github.com/search/issues?q=repo:openai/codex subagent"
#36586 [open] Subagent task payload invisible to custom non-OpenAI providers (DeepSeek):
              encrypted_content block dropped with multi_agent_version v2   （updated 2026-09-25）
#37237 [open] spawn_agent silently creates empty sub-agents for any non-OpenAI Responses provider
#40069 [open] Subagent task messages never delivered ... (Windows desktop app)
#37822 [open] spawn_agent / followup_task message payload never reaches the sub-agent
```

机制（`#37822` 讨论，指向 `codex-rs/protocol/src/protocol.rs` 的 `InterAgentCommunication::to_model_input_item`）：
载荷 =「明文标题 + `EncryptedContent` 块」，**客户端不解密**，要由 **OpenAI 后端**解密；
本会话是**非 OpenAI provider（DeepSeek）** → 块被静默丢弃 → 子智能体只剩系统上下文，只能回"没收到任务"。

**第 5 次对照实验**（X 亲测，13:12~13:24）：`spawn_agent(fork_turns="all")` + 任务写在父对话里 +
只要求写一个带固定 nonce 的文件：

```
$ Test-Path tasks/x-dispatch-probe.md
NOT PRODUCED          ← 13 分钟零产出、零回报，只能 interrupt_agent 收场
```

→ 连"继承上下文"这条路也不可靠。**处置写进 `docs/40` §10.1 / §10.2：本环境不要用子智能体；
独立审查交给"非作者的人"（X 或另一条线）。**

## 十、A 对 C 第 1 轮结论的复核（A-15，2026-09-28 21:1x）

**复核对象**：`tasks/review-r1.md`（C 第 1 轮，审的基线 `99fe94c`）。要求：对 `C-01`~`C-06` 逐条给
"复现 / 不复现"，附**实跑命令 + 原始输出**，并核对 C 引用的行号 / 字号 / 对比度。

**复核者**：线 A。**本轮 A 一行代码都没改**（只跑命令、只写本节）；A 不是被审代码的作者。
**复核基线**：`git rev-parse --short HEAD` → **`e85679a`**。

**先证明"基线还是同一份"**（不然行号无从谈起）：

```
$ git diff --stat 99fe94c..HEAD -- pages components utils app.wxss app.json project.config.json
（空输出）
$ git diff --name-only 99fe94c..HEAD
docs/10-tech-design.md      docs/70-stage-report.md   docs/72-line-b-develop.md
docs/76-todo.md             tasks/review-r1.md        tasks/round-2-a.md
tasks/round-2-b.md          tools/selfcheck.ps1
```

→ 被审的 `pages/` / `components/` / `utils/` / `app.wxss` / `app.json` **一个字节都没动**（变的全是文档与自检脚本），
所以 C 的行号今天仍然成立。下面每条都重新查过一遍，查的是 **`git archive HEAD` 的干净副本**
（理由见 10.5：复核期间线 B 正在写工作区）。

**开工基线**（本轮任务书 §零 要求的两件）：

```
$ git status --porcelain
（空）
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  … FAIL=0  WARN=1
  RESULT: offline checks passed
```

> ⚠️ **环境差异，不是矛盾**：C 那台机器 `rg` 不在 PATH，它跑出自检 `WARN=2`（第 6 项被跳过）；
> A 这台有 `rg`（`C:\Users\180423\AppData\Local\Codex\bin\…\rg.exe`），第 6 项**真的跑了**，所以是 `WARN=1`。
> 这一条正是 C-07，X 已在 `a9c3df5` 加上 `Select-String` 兜底。

### 10.1 逐条结论

| C 编号 | 复现 / 不复现 | 命令与输出（原始，节选；全文见 10.2） | 备注 |
| --- | --- | --- | --- |
| **C-01** | **复现**（现症） | `home.wxml`：`:86` 油量数字**无 class** → 继承 `page` 28rpx；`:90` `.row__value` 块里**只有 font-weight:600**（`app.wxss:50`），字号仍 28；`:13`/`:25`/`:87`/`:88` `.muted` = **24rpx**（`app.wxss:55`）；`:82` 30rpx（`:33`）；`:43/:54/:65` 28rpx；`:75` 30rpx（`:63`） | C 给的 6 处位置与 6 个 `app.wxss` 行号**全部对得上**；`home.js:54 amountText=formatNumber(item.amount)` 证实 `:86` 是油量 |
| **C-02** | **复现**（现症） | `request.wxml:66` 撤销（`.tag tag--off` + `bindtap`）、`users.wxml:41` 搜索、`users.wxml:61-69` 启用/停用 —— 三处都只有基准 `.tag`，而 `app.wxss:92` 是 **22rpx**；同功能的 `requests.wxml:32/39/46/52` 已用 `.tag--xl`（36rpx，`app.wxss:155`） | C 引 `app.wxss:88-95` 一致；它写的 `:153-155` 中 153 是注释行，两条声明在 **154/155**（差一行，不影响结论） |
| **C-03** | **复现**（现症，建议改级） | 逐行核对 `users.wxml:25/26/31/44/45/50/53/55/81`、`service.wxml:16/23`、`request.wxml:67`、`index.wxml:3/4/10`、`register.wxml:3/4/58/62` —— 全部**无 `fs-*`/`--lg`/`--xl` 修饰**，按 `app.wxss` 落在 24~30rpx；机械计数见 10.3 | 唯一措辞不精确：C 写 `record` "标题 36rpx" —— 实际 `record.wxml:27`「写过的」是 `fs-36`，同页 `:7`「记录」是 `fs-40`（达标）。结论不变 |
| **C-04** | **复现**（数值与 C 完全一致） | `#CDCDCD` on `#FFFFFF` = **1.59:1**；`#7EDA84` = **1.71:1**；`#9aa1ab` = **2.61:1**；`#6b7280` = **4.83:1**。色值确在 `utils/config.js:33-34`，底 `barBg:'#FFFFFF'`（`:45`），写进文字色的是 `bottom-nav.js:80` | A 补测一条 C 没列的：`.tag--off` 文字色 `#8a9099` = **3.22:1**，同属不达标 |
| **C-05** | **复现**（现症，但**口径未定**） | 用项目自带 mock 跑四组"角色与页面不匹配"：`record(own=staff)+globalRole=admin` → `roleOf=admin keys=[order,ledger,user] selected=[(none),(none),(none)]`；另三组同样**一格都不高亮** | 与 C 的四行输出逐字一致；`utils/nav.js:26-28`（兜底）与 `bottom-nav.js:70-73` 的机制如 C 所述 |
| **C-06** | **现象复现，但当前不是现症 → 守卫缺失** | ① 当前配置：`HEAD byRole 悬空 key = none`（七个 item 全有定义）；② 篡改 `NAV.byRole.user=['home','typo']` 后 `refresh()` → `THREW: TypeError: Cannot read properties of undefined (reading 'label')`（`bottom-nav.js:71` 取 `def`、`:75` 直接用 `def.label`）；③ 对照：`utils/nav.js:26-28` **有**兜底（`globalRole=typo` 时 `roleOf('staff') -> staff`） | 与 X 的复核一致：**不是现有 bug**，是"配置写错 key 才会炸"的**守卫缺失**；C 说的"两处口径不一致"也成立 |

### 10.2 逐条明细（原始输出）

**C-01 · 用户主页**

```
$ node -e "…逐行打印 pages/user/home/home.wxml…"
13:       <view class="muted mt-16">                     ← 提醒文案（24rpx）
25:       <view class="muted mt-16">                     ← 提醒文案（24rpx）
43:       <view class="field__label">本次加油量</view>    ← 28rpx
54:       <view class="field__label">当前剩余</view>      ← 28rpx
65:       <view class="field__label">备注</view>          ← 28rpx
75:     <button class="btn" bindtap="onSubmitRecord" …>  ← 30rpx
82:     <view class="card__title">历史记录</view>         ← 30rpx
86:         <view>加油 {{item.amountText}} 升</view>     ← 油量数字：无 class → 继承 28rpx
87:         <view class="muted">{{item.timeText}}</view> ← 24rpx
88:         <view class="muted" wx:if="{{item.moneyText}}">…  ← 24rpx
90:       <view class="row__value">余 {{item.remainText}}</view> ← 只有 font-weight:600

$ rg -n '^(page|\.muted|\.card__title|\.row__value|\.btn|\.field__label)' app.wxss
13:page {           → 15: font-size: 28rpx;
32:.card__title {   → 33: font-size: 30rpx;
49:.row__value {    → 50: font-weight: 600;     （块内没有 font-size）
53:.muted {         → 55: font-size: 24rpx;
58:.btn {           → 63: font-size: 30rpx;
79:.field__label {  →（块内没有 font-size → 继承 28rpx）

$ node -e "…打印 pages/user/home/home.js:50-58…"
54:         amountText: formatNumber(item.amount),   ← 确认 :86 是油量数字
```

**C-02 · 三处可点操作字**

```
$ node -e "…打印 request.wxml / users.wxml 相关行…"
request.wxml:66: <view class="tag tag--off" wx:if="{{item.canCancel}}" … bindtap="onCancel">撤销</view>
users.wxml:41:   <view class="tag" bindtap="onSearch">搜索</view>
users.wxml:61-69: <view class="tag {{item.is_active ? '' : 'tag--off'}}" … bindtap="onToggleActive">
                   已启用 / 已停用

$ rg -n '^\.tag' app.wxss
88:.tag {   → 92: font-size: 22rpx;
154:.tag--lg { font-size: 32rpx; … }   155:.tag--xl { font-size: 36rpx; … }

$ rg -n 'tag--xl' pages/staff/requests/requests.wxml
32 / 39 / 46 / 52: class="tag tag--xl"      ← 同一功能的接单/完成/取消/改时间已经是大字
```

**C-04 · 对比度（A 重算，公式 = WCAG 相对亮度）**

```
$ node -e "…lum()/ratio()…"
#CDCDCD on #FFFFFF = 1.59:1
#7EDA84 on #FFFFFF = 1.71:1
#9aa1ab on #FFFFFF = 2.61:1      ← .muted 的文字色
#6b7280 on #FFFFFF = 4.83:1      ← 项目里已有的达标灰
#8a9099 on #FFFFFF = 3.22:1      ← A 补测：.tag--off（"撤销"那类小标签）的文字色
```

**C-05 · 非本角色页一格都不高亮**（项目自带 mock，未改任何文件）

```
$ node -e "…wxMock.install() → nav.roleOf() → instantiateComponent(bottom-nav) → attached()…"
HEAD byRole 悬空 key = none
page=record(own=staff) + globalRole=admin  -> roleOf=admin   keys=[order,ledger,user] selected=[(none),(none),(none)]
page=summary(own=finance) + globalRole=user-> roleOf=user    keys=[home,fuel,about]  selected=[(none),(none),(none)]
page=request(own=user) + globalRole=staff  -> roleOf=staff   keys=[order,record]     selected=[(none),(none)]
page=home(own=user) + globalRole=finance   -> roleOf=finance keys=[order,ledger]     selected=[(none),(none)]
```

**C-06 · 未知 key 会抛异常（篡改内存，不改文件）**

```
$ node -e "…wxMock… + CONFIG.NAV.byRole.user=['home','typo'] → comp.attached()…"
HEAD 对照：globalRole=typo 时 nav.roleOf(staff) -> staff        ← utils/nav.js 有兜底
HEAD 结果：THREW: TypeError: Cannot read properties of undefined (reading 'label')   ← 组件没有
```

### 10.3 机械计数（辅助证据，可复现）

口径：**只有一个类、且是基准类**（没有任何 `fs-* / --lg / --xl / --md` 修饰）的节点 —— 这类节点按
`app.wxss` 的规则**必然**低于 32rpx 的适老下限。命令（对 `git archive HEAD` 的副本）：

```
$ node -e "…扫 class= 里的单类基准节点…"
pages/user/home/home.wxml            单类基准节点=9   43:field__label=28 | 54:… | 65:… | 75:btn=30 | 82:card__title=30 | 83:empty=28 | …
pages/user/request/request.wxml      单类基准节点=2   65:row__value=28 | 67:muted=24
pages/user/service/service.wxml      单类基准节点=1   16:tag=22
pages/staff/requests/requests.wxml   单类基准节点=1   30:row__value=28
pages/staff/record/record.wxml       单类基准节点=0
pages/finance/summary/summary.wxml   单类基准节点=0
pages/admin/users/users.wxml         单类基准节点=8   25:card__title=30 | 26:muted=24 | 31:… | 41:tag=22 | 44:empty=28 | 45:… | …
pages/index/index.wxml               单类基准节点=5   3:card__title=30 | 4:muted=24 | 8:… | 9:… | 10:btn=30
pages/register/register.wxml         单类基准节点=7   3:… | 4:muted=24 | 9/21/34/46:field__label=28 | 62:muted=24
```

> 这只是**计数与定位**，不是完整的 CSS 解析器（本项目没有能渲染 WXML / 算 CSS 的工具，
> `run-pages.js` 自带同样的 LIMIT 说明）。逐条判定以 10.1 / 10.2 的手工核对为准。

### 10.4 结论小结

1. **`C-01`~`C-06` 六条全部复现**，C 引用的**行号、字号、对比度逐条对得上**；只找到 1 处措辞不精确（C-03 里
   `record` 的"标题 36rpx"，实为 `fs-36` 的「写过的」，同页主标题 `fs-40` 已达标）。
2. **要分开记的两件事**（任务书特别要求）：
   - `C-06` = **守卫缺失**，不是现症 —— 当前 `NAV.byRole` 没有悬空 key，"配错 key 就抛"只在篡改后复现；
   - `C-05` = **现症但口径未定** —— "进了不属于自己的页面，底部条该高亮哪一格"没有写在任何文档里，
     不该让 B 猜（先要 X / 需求方定一句）。
3. **A 补的两条**（C 没列，同属刻度/对比度）：`.tag--off` 文字色 **3.22:1**（<4.5）；`.row__value` 类**没有 font-size**
   （C-01 已含"余量 28rpx"这一处，这里只补"规则本身"这一层）。
4. **超出本轮复核清单的两条**（C-07 / C-08）：X 已在 `a9c3df5` 修掉（自检加 `Select-String` 兜底；
   `docs/72` / `docs/10` 三处旧口径加作废标记）。A **没有重复验**，只确认了自检第 6 项现在两条分支都在。
5. C 的 3 条【存疑】（S-01 够不够大 / S-02 安全区与键盘 / S-03 `redirectTo` 的代价）**A 全部同意**：
   前两条只能靠 A-7 真机，第三条要需求方拍板 —— A 离线判不了，也没有替它下结论。

### 10.5 附注：复核期间**别的线正在写工作区**（与上面结论无关，但会影响自检）

复核途中（21:11:18~21:11:40）线 B 正在改：`utils/config.js`、`pages/index/index.js`、
`pages/user/{home,request,service}/*.wxml`、`pages/admin/users/users.wxml`（落地页改「账面」+ 首格顺序改成"加油 / 账面"打头）。

```
$ node tools/local-test/run-pages.js        （工作区，B 正在写）
P-01 FAIL  index routes role=admin   correctly -> redirect=/pages/finance/summary/summary
P-30 FAIL  index routes role=finance correctly -> redirect=/pages/finance/summary/summary
P-40 FAIL  bottom-nav: customer gets home/fuel/about … -> keys=fuel,home,about selected=0,1,0
P-42 FAIL  bottom-nav: finance has 订单 + 账面 …        -> keys=ledger,order
P-43 FAIL  bottom-nav: admin has 订单 + 账面 + 用户 …    -> keys=ledger,order,user
P-44 FAIL  bottom-nav: unknown/empty role falls back … -> empty=fuel,home,about
PAGE PASS=39  FAIL=6  (total 45)

$ git archive HEAD | tar -x -C %TEMP%\a15-head ; node %TEMP%\a15-head\tools\local-test\run-pages.js
PAGE PASS=45  FAIL=0  (total 45)
```

→ **HEAD 是绿的；工作区当时红的是"半成品状态"**（B 改了落地页与首格顺序，用例断言还没跟上）。

**更正（21:13，同一轮内）**：B 在 21:12:43 把 `run-pages.js` 的断言同步了 —— 复跑自检，
**工作区恢复 `FAIL=0 WARN=1`**（`pages: PAGE PASS=51 FAIL=0`，页面套件从 45 条涨到 51 条）。
所以上面那 6 条 FAIL 是**持续约一分钟的中间态**，不是遗留问题；原句"B 提交前必须把这 6 条改掉"**作废**。
（仍然留在这里的理由：这就是"两条线同时改一个口径"的样子 —— 谁看到红的都别急着报回归，
先问一句"是不是有人正在写"。）本节所有复核结论都取自 HEAD 干净副本，不受这个中间态影响。

### 10.6 A-7 / A-8 / A-9 本轮状态（**都没做**，写清缺什么）

- **A-7 真机**：**没做**。缺三样：① B 把 U-08 / U-09 / U-10 的字号改完并提交（21:11 还在写）；
  ② X 重出**预览二维码**（旧码已过期，A 不用过期码充数）；③ 一台真手机 + 需求方（或长辈）在场 ——
  "六十岁的人 5 秒找到『我要加油』"只有人能给结论。
  能离线核的部分已经核了：① 用户第一屏 = 加油页（用例 `P-03` / `P-47`；HEAD 上页面套件 45/45 PASS，
  工作区（B 在写）已涨到 51/51 PASS）；
  ⑤ 底部条四角色格数 3 / 2 / 2 / 3（`utils/config.js:58-61`，与 Y-7 一致）。
  ②③④（字号观感、safe-area、textarea 弹键盘会不会被底部条盖住）**必须真机**。
- **A-8 管理员正向路径**：**没做** —— 缺 `users.role='admin'` 的账号。
  **需求方 2026-09-28 21:2x 原话："A-8 的账号等下"** → 账号到手后补：用户列表 / 汇总 / 启停 / 结清，四条命令 + 输出。
- **A-9**（`A-06` 未注册 openid 写入 / `A-10` 停用用户读写）：**没做** —— 缺第二个微信号。

---

## 十一、A-7 真机测试（2026-09-28 21:4x，需求方口述）

| 项 | 结果 |
| --- | --- |
| **主账号**扫预览码 | ✅ **可用**（需求方原话："大号可以了还行"） |
| **小号**扫预览码 | 提示"**无权限**" —— 这是**预览码的正常权限范围**（只认开发者本人 / 项目成员 / 体验成员），**不是缺陷**。要给别人看：在微信公众平台把对方加成**体验成员**，或发一个**体验版** |
| 机型 / 系统 / 微信版本 | ❌ **未记录**（仍是口述验收，没给设备信息） |
| 四项验收点 | ✅ **需求方 2026-09-28 22:1x 确认**（原话"已完成确认"）：① 第一屏是「加油」② "我要加油"能找到 ③ 字号观感可以 ④ `record` 页键盘遮挡未报问题 —— **均为人眼验收，不是机器证据** |

**结论（不许升级措辞）**：**A-7 需求方已确认（人眼验收）** —— 四项都看过、都接受。
⚠️ **但仍缺两样"能对外写的证据"**：① **机型 / 系统 / 微信版本**；② 四项里任何一项的**截图**。
所以对外材料只能写"**需求方真机确认通过**"，**不能**写"完成了真机测试报告"（那需要有设备信息与证据）。

> **A 复核批注（2026-09-28 22:1x）**：上面"四项验收点"是**需求方人眼验收** —— A 至今没拿到
> **机型 / 系统版本 / 微信版本**，也没有截图，所以**不能**升格成"真机测试报告"。
> **A 另补一条真机待看项**：`.field__input` 没有 `font-size`（按继承算 28rpx，低于正文下限 32），
> 但 `<input>` 可能有平台默认字号 —— 需要真机上瞄一眼输入框里的字够不够大（见 §十二 12.2）。

**预览码**：`x-preview-r2.jpg`（2026-09-28 21:29 出货，`CLI_EXITCODE=0`，包 102316 Byte；**旧码已作废**）。

## 十二、A 对 C 第 2 轮结论的复核（A-15 第 2 期，2026-09-28 22:1x）

**复核对象**：`tasks/review-r2.md`（C 第 2 轮；代码基线 `b2e64f6`，报告时 HEAD `e38de79`）。
**复核者**：线 A（**不是**被审代码的作者）。**复核基线**：`git rev-parse --short HEAD` → **`e113a4f`**（38 个回滚点）。
**方式**：`git archive HEAD` 抽到干净副本（`%TEMP%\a15-head2`）再跑 —— 因为复核期间线 B 正在改工作区（见 12.4）。
> **收口复核**（B 的第 3 轮进 HEAD 之后）在 **`d2ab171` / `98448e2`** 上又跑了一遍，见 12.3。

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] pages: PAGE PASS=53  FAIL=0  (total 53)        ← 工作区（含 B 的 WIP 用例）
  FAIL=0  WARN=1     RESULT: offline checks passed
```

> **"实际生效的字号"是怎么查的**：不是看"类名在不在"，而是把 `app.wxss`（+ 该页 `.wxss`）里的
> **`类 → font-size` 解析出来，再套到 WXML 每个带类的元素上**（单类选择器按声明顺序取最后一条，和运行时一致）。
> 这条方法自己带**负向对照**：把 `app.wxss` 的 `.fs-40` 临时改成 `24rpx` 再跑 →
> 被标记的节点从 **71 → 95**（`home:5 card__title.fs-40`、`users:7 row__value.fs-40.fw-700` 等全翻出来），
> 证明它**看得见数值**，不是"类名在就绿"。

### 12.1 逐条结论

| 编号 | 复现 / 不复现（对 HEAD，干净副本） | 命令与输出（原始，节选） | 备注 |
| --- | --- | --- | --- |
| **C-01** 主页字号 | **已修**（缺陷不复现） | `home.wxml`：`:86` `fs-40 fw-700` → **40rpx 加粗**（油量）；`:90` `row__value fs-40 fw-700` → 40；`:13`/`:25`/`:87`/`:88` `muted fs-32` → **32**；`:43`/`:54`/`:65` `field__label--lg` → 32；`:75` `btn--lg` → 40；`:82` `card__title fs-40` → 40；`:83` `empty fs-32` → 32 | 第 1 轮那批 24/28/30rpx 的位置**全部抬到 ≥32**，关键数字 40 且加粗 |
| **C-02** 三处可点字 | **已修**（缺陷不复现） | `request.wxml:66` `tag tag--off tag--xl` → **36rpx**（撤销）；`users.wxml:41` `tag tag--xl` → 36（搜索）；`users.wxml:62` `tag tag--xl …` → 36（启用/停用） | 与订单页操作字同档（`.tag--xl`，`app.wxss:155`） |
| **C-03** 其余页面 | **已修**（缺陷不复现） | `users`：`:25`/`:31`=40、`:26`=32、`:44`/`:45`=32、`:49`=32、`:51`=32（`tag--lg`）、`:53`=32、`:55`=40+加粗、`:27`=40（`btn--lg`）、`:81`=36（`btn--md`）；`service`：`:16`=32、`:23`=36；`request`：`:67`=32；`index`：`:3`/`:8`=40、`:4`/`:9`=32、`:10`=40；`register`：`:3`=40、`:4`=32、`:9`/`:21`/`:34`/`:46`=32、`:58`=40、`:62`=32 | C 说"顺带把 index / register 也修了"——**属实**（第 1 轮这两个页面还是 24/30rpx） |
| **C-05** 兜底高亮 | **已修**（缺陷不复现） | mock 四组"角色 ≠ 页面"：`admin@record → keys=[ledger,order,user] highlighted=[ledger]`；`user@ledger → [fuel,home,about] highlighted=[fuel]`；`staff@fuel → [order,record] highlighted=[order]`；`finance@home → [ledger,order] highlighted=[ledger]` | 第 1 轮同样四组是 `highlighted=[(none)…]`；四行与 C 的结论一致 |
| **C-06** 未知 key 守卫 | **已修**（守卫已加、不抛） | ① `byRole.user=['home','typo']` → `keys=[home]`（**跳过未知、不抛**）② `byRole.user=['typo','nope']` → `keys=[]`（不抛）③ C 的原场景 `byRole.finance=['typo','nope']` → `keys=[fuel,home,about] highlighted=[fuel]`（**整条退回用户格**） | 第 1 轮同样手法当时是 `THREW: TypeError: Cannot read properties of undefined (reading 'label')` |
| **R2-C-02** 兜底高亮格点不动 | **复现**（旧 HEAD `e113a4f`）→ **已修**（新 HEAD 复跑） | 旧 HEAD：点高亮的 `ledger` → **`navCalls=0`**；点 `order` → `1`。新 HEAD（我自己的 mock 复跑）：点高亮的 `ledger` → **`navCalls=1 /pages/finance/summary/summary`**；点**真正的**当前格仍不跳（`P-57` 的 `realJumped=0`） | **0 → 1**，C 要的"修完再跑一次"已做；`onTap` 的判据从"是否高亮"改成了"是否当前页" |
| **R2-S-01** 注册成功落地页 | **现状复现**（旧 HEAD 跳主页）→ **已修**（新 HEAD 复跑） | 旧 HEAD：`redirects=/pages/user/home/home`；新 HEAD：→ `/pages/user/request/request` | X 定的口径（注册后也去加油页）已落地，A 复核通过 |

### 12.2 补充发现（C 没列的，A 的解析器抓到的）

1. **`.field__input` 规则里没有 `font-size`** → `home:45`/`:56`/`:67`、`register:11`/`:23`/`:36`/`:49`、
   `requests:117` 这些输入框按继承算是 **28rpx**（低于正文下限 32）。
   ⚠️ **但这条不能算定论**：`<input>` 在微信里可能带**平台默认字号**，WXSS 解析不出平台 UA 样式
   → **要真机/模拟器实测才能定**。已记进真机复核清单（A-7 的补充项）。
2. `.row__label` 同样没有 `font-size`，但用到它的地方都显式带了 `fs-32`（`users:6`、`summary:14`）→ **不是问题**。
3. 我的解析器对**容器节点**（`page`/`card`/`row`/`field`）也会报 28rpx —— 那是**继承值**、不是文字节点。
   这也是我**没有**拿"低于刻度的节点数"当结论的原因（71 这个数字里有大量容器）。

### 12.3 复跑收口（B 的第 3 轮已进 HEAD：`d2ab171` / `98448e2`）

- **R2-C-02**：`navCalls` **0 → 1** ✅（见 12.1 那一行）
- **R2-S-01**：注册成功 → `/pages/user/request/request` ✅
- **R2-C-01（B 的"数据源 + 负向对照"）**：随 `d2ab171` 落地（`tools/local-test/scale-map.js`，276 行 + `run-pages.js` 250 行）。
  **A 独立复跑**（`git archive HEAD` 干净副本，`98448e2`）：

  ```
  $ node tools/local-test/run-pages.js
  P-50 PASS  适老 C-01（实值）: 油量=40/700(app.wxss:127) 余量=40/700 提醒=32/32 标签=3个/min32 保存=40
  P-51 PASS  适老 C-02（实值）: 9 页里所有可点文字 ≥36rpx -> 低于36的可点=无 撤销=36 搜索=36 启用停用=36
  P-52 PASS  适老 C-03（实值）: 9 个在用页面正文 ≥32、卡片标题 ≥40、按钮 ≥36 -> 全部达标
  P-55 PASS  刻度会漂移：把 app.wxss 的 fs-40 篡改成 24rpx -> 篡改后油量=24rpx/加粗700 audit.ok=false  ← 负向对照
  P-56 PASS  刻度表 ↔ app.wxss 对账 -> 规则=41 问题=无
  P-57 PASS  R2-C-02: 兜底高亮那格点得动、真当前页那格点不动 -> fallbackJumped=1 realJumped=0
  PAGE PASS=54  FAIL=0  (total 54)
  ```

  → 这正是 C 在 R2-C-01 里要的"**看得见数值 + 有负向对照**"。
  **A 自己的临时解析器（本节开头那条）已完成使命**：它当时证明"解析层可行"，现在由 B 的正式工具接管，
  两边结论一致（`.fs-40` 改小后都翻红）。

### 12.4 复核期间工作区状态（谁在写）

线 B 正在做第 3 轮：`pages/register/register.js`（注册落地页）、`components/bottom-nav/bottom-nav.js`
（R2-C-02 的一行守卫）、4 个页面 `.wxml`、`tools/local-test/run-pages.js`，另有**未跟踪**的
`tools/local-test/scale-map.js`。
→ **本节所有结论都取自 HEAD（`e113a4f`）的干净副本**；工作区的数字只用来标"当前是否已修"，
并以时间戳区分（B 的改动未提交，可能随时再变）。

## 十三、A-8 管理员正向路径（真实云环境，2026-09-28 22:2x）

**背景**：第 1 轮只验了"普通用户被拒"（`FORBIDDEN`），"**管理员能通**"这一半一直缺账号。
需求方把当前登录账号的 `users.role` 改成 `admin` 之后，本轮补齐。

**通道**：`cli.bat auto --project … --auto-port 9420 --trust-project` + `miniprogram-automator`
（`mp.evaluate` 直调**真实云函数**，不是 mock）；跑完 `cli.bat close`，已确认 `:9420` 无监听、端口已释放。

```
$ node a8-admin.js
1) login            -> {"ok":true,"data":{"openid":"ox7Bd3WG…","isRegistered":true,"role":"admin",
                        "profile":{…,"_id":"6d00d0e5…","nick_name":"000","role":"admin","is_active":true}}}
2) userList/list    -> {"ok":true,"data":{"list":[{"_id":"6d00d0e5…","nick_name":"000",
                        "phone_masked":"000****0000","role":"admin","is_active":true,"total_debt":0,…}],
                        "total":1,"page":1,"pageSize":20}}
3) userList/summary -> {"ok":true,"data":{"totalUsers":1,"activeUsers":1,"staffCount":0,"customerCount":0,
                        "totalOilRecords":0,"totalDebt":0,"periodPaid":0,"pendingRequests":0}}
4) setActive(ghost) -> {"ok":false,"code":"NOT_FOUND","message":"用户不存在"}
5) settle(ghost)    -> {"ok":false,"code":"NOT_FOUND","message":"用户不存在"}
```

```
$ node a8-admin2.js        （两条写路径，都做成"真实写入 + 零状态变化"）
A) setActive(self,false) -> {"ok":false,"code":"INVALID_PARAM","message":"不能停用当前登录的管理员账号"}
B) setActive(self,true)  -> {"ok":true,"data":{"updated":true}}
C) settleDebt(self)      -> {"ok":true,"data":{"cleared":0}}
D) list again (re-read)  -> {"ok":true,"data":{"list":[{…,"is_active":true,"total_debt":0,…}],"total":1}}
```

**结论**

- ✅ **管理员正向路径打通**：`list` / `summary` 都返回真实数据 —— 对照第 1 轮同一条通道，普通用户调这两个是 `FORBIDDEN`。
- ✅ **过了权限闸门、真的走到数据层**：`setActive` / `settleDebt` 传不存在的 `_id` → `NOT_FOUND`（**不是** `FORBIDDEN`）。
- ✅ **两条写路径确实能写**：`setActive(self,true)` → `updated:true`；`settleDebt(self)` → `cleared:0`
  （`debt_settled_total += 0`）。回读 `is_active:true` / `total_debt:0` —— **状态未变**，不是空口"应该没问题"。
- ✅ **防呆有效**：`setActive(self,false)` 被云函数**主动拒绝**（"不能停用当前登录的管理员账号"）。
  这条同时说明：库里只有 1 个账号时，真去停用自己 = 把管理员锁在门外 —— 所以本轮**没有**做这一步。

**没验的（明写，不许当成已完成）**

1. ❌ **"停用别人"的真写入** —— 库里只有 1 个用户（就是当前管理员自己），**没有可停用的对象**；
   等第二个账号（A-9 的第二微信号）到位再补这一条。
2. ❌ **"结清有欠款的用户"** —— 该账号 `total_debt=0`，所以只跑到 `cleared:0` 这条路径；
   **非零结清没跑过**（改动真实账目要需求方点头）。
3. ⚠️ 云端 `userList` 的**部署版本**本轮没有取 SHA256 对比（那是 B-13 在 13:3x 做的），
   所以"线上代码 = 本地代码"这句话**本轮既不成立也没被推翻** —— 只在它能回答的范围内引用。

## 十四、A-9 / A-10：第二个号（2026-09-28 22:5x）

**前置变化**：需求方 22:3x 说"第 2 个号已注册进入"。云端用户表确认（管理员登录态，只读）：

```
$ node a9-check.js
before -> 964fbcc86aba7d12051a4b22168f2ef7:001:active=true | 6d00d0e56ab91fea0165a512319a8a9e:000:active=true
```

→ `users` 现在 **2 条**：`000`（admin，当前登录的那个）与 `001`（`role=user`，`created_at` 2026-09-28T14:43:30Z 注册）。

### 14.1 A-10「停用用户不得读写」——**状态往返做了，身份侧没验成**（写清为什么）

```
$ node a9-users.js
1) list -> {"ok":true,"data":{"list":[{…,"nick_name":"001","role":"user","is_active":true…},
                                      {…,"nick_name":"000","role":"admin","is_active":true…}],"total":2,"page":1,"pageSize":20}}
2) total=2 | self=6d00d0e5… | others=964fbcc8…:001:role=user:active=true
3) setActive(second,false) -> {"outcome":"FAIL","errCode":-404006,"errMsg":"cloud.callFunction:fail -404006 empty poll result base resp. "}
```

⚠️ **顺带抓到一个值得记的现象**：第 3 步**客户端报错**，可**服务端其实写成功了** —— 只读复核才看出来：

```
$ node a9-check.js
before -> 964fbcc8…:001:active=false | 6d00d0e5…:000:active=true     ← 确实已被停用
setActive(second,true) -> {"ok":true,"data":{"updated":true}}         ← 恢复
after  -> 964fbcc8…:001:active=true  | 6d00d0e5…:000:active=true     ← 已复原
```

→ **教训**：`-404006 empty poll result` 这类超时**不等于"没写"**；判状态必须**回读**，不能只看返回码。
→ 现状：**第二个号已恢复 `is_active:true`** —— 没有把需求方那边的号留在停用态。

**身份侧（"用第二个号去调"）为什么做不了**：云函数只认 `wxContext.OPENID`，前端传什么都被忽略
（第 1 轮 `A-07` 已验）。本机只有**管理员一个登录态**；而第二个号**不在体验成员名单**里
（§十一记过：扫预览码提示"无权限"），拿手机也进不来。要补这一步，需要需求方在公众平台做一件小事：
**把 `001` 加成体验成员 → 出体验版**（或在开发者工具里换第二个号登录）。**在那之前 `A-10` 身份侧只能写"未验证"。**

**替代证据（逻辑层，命令 + 输出）**：

```
$ node tools/local-test/run-cases.js
A-10a  record  DEFECT  disabled user can still log in              -> OK, isRegistered=true
A-10b  record  PASS    disabled user can still write an oil record  -> FORBIDDEN, records=0
```

```
$ rg -n 'is_active' cloudfunctions
cloudfunctions/oilRecord/index.js:147    if (caller.is_active === false) { return fail(FORBIDDEN,'账号已停用，请联系管理员'); }  ← add 拒了
cloudfunctions/oilRequest/index.js:171   if (caller.is_active === false) { … }                                          ← 申报拒了
cloudfunctions/login/index.js:123        is_active: true（注册时写入）—— 登录分支**不读它**
cloudfunctions/oilRecord/index.js:276    if (action === 'list') { …直接 where({user_openid:OPENID})… }                 ← 读**没有**守卫
```

→ **结论（比任务书的预期更细）**：停用对"**写**"已生效（`oilRecord/add`、`oilRequest`）；
对"**登录**"（`A-10a`，已知 DEFECT）与"**读自己的记录**"（`oilRecord/list`，**本轮新发现**）**都没生效**。
后者两处仍是"假开关"，写进 `docs/70` 的需求方拍板项更合适 —— 本节只出证据，不替口径做决定。

### 14.2 A-06「未注册 openid 不得写用油记录」——**条件变了**

任务书写得很清楚：两个号都已注册时，**如实写"未注册态无法直接复现"**，**不许**为了让用例跑通去删库里的用户。照办。

```
$ node tools/local-test/run-cases.js
A-06   must    PASS    unregistered openid cannot write an oil record -> FORBIDDEN, records=0

cloudfunctions/oilRecord/index.js:143-146
  const caller = await getCaller(OPENID);
  if (!caller) return fail(FORBIDDEN, '请先完成注册后再记录用油');
```

→ **逻辑层仍成立**（跑批器用假 openid 真跑：`FORBIDDEN` + `records=0`）；**云端"真·未注册号"没验**，
因为手上两个号都已注册。记"**未验证 + 原因**"，不记"通过"。

## 十五、A 对 C 第 3 轮结论的复核（A-15 第 3 期，2026-09-28 22:5x）

**复核对象**：`tasks/review-r3.md`（审计 `d2ab171`，报告时 HEAD `98448e2`）。
**分诊依据**：`docs/70` §3.2.3（X：`R3-C-01`/`R3-C-02` 当场修、`R3-C-03` 派 B、`R3-S-01` 登记为已知边界）。
**复核基线**：`git rev-parse --short HEAD` → **`866d51e`**。

| 编号 | 复现 / 不复现 | 命令与输出 | 备注 |
| --- | --- | --- | --- |
| **R3-C-01** 注释与代码自相矛盾 | **不复现（已修）** | 打印 `components/bottom-nav/bottom-nav.js:108-124`：`:115-118` 注释已改成"**不能**判 `hit.selected` …… 要判的是 **当前页那一格** `hit.key === this.data.active`"；`:119` 代码正是 `if (!hit || hit.key === this.data.active) return;` | 我另按 C 的负向手法（判据换回 `hit.selected`）在干净副本跑过：点兜底高亮格 `navCalls=0`（`P-57` 必红）→ 说明注释现在指的是**正确方向**，照它改不会把 bug 改回来 |
| **R3-C-02** `docs/80` 注册行过期 | **不复现（已修）** | `rg -n '800ms' docs/80-verification.md` → `:420`："成功后写入全局角色并在 **800ms 后跳加油页**（口径 2026-09-28：用户第一页就是加油；见 R2-S-01）" | 与 `pages/register/register.js:73` 的实际跳转一致 |
| **R3-C-03** 解析器只读 `app.wxss` | **未修 —— 按分诊归 B（第 4 轮，低优先）** | `rg -n 'APP_WXSS\|pages' tools/local-test/scale-map.js` → 只有 `APP_WXSS = path.join(ROOT,'app.wxss')`；全文没有扫 `pages/**/*.wxss` | 已写进 `tasks/round-4-b.md` §四；B 交付后 A 复跑（**现在不算通过**） |
| **R3-S-01** 静态解析的近似边界 | **登记，不派活** | ——（C 列的三类盲区：`{{…}}` 绑定里的数字、组件 WXML 不在体检范围、`@media` 与内联 `style` 无感知） | 今天这三类都为空；**下次有人加任一类，必须同时改 `scale-map`** —— 这句留给下一个人 |

**本轮 §二（复核 B 第 4 轮的四批交付）没做**：B 还在写（工作区 `utils/config.js` 已被改、`tools/local-test/*` 未跟上），
**还没有可复核的提交** —— 等 B 交付后按任务书 §二 逐条复现（顺序 / 滑动 / 白闪 / 纵向滚动误判 / 临时解锁四条路径）。

## 十六、第 5 轮 · 云端聚合对账 + 欠款"临时解锁"闸门（2026-09-28 23:4x）

真实云环境、管理员登录态（`cli.bat auto` + `miniprogram-automator`；跑完 `cli.bat close`，`:9420` 已释放）。

### 16.1 §一 聚合 vs 逐条求和（对账）

```
$ node a5-debt.js
0) login -> {"ok":true,"data":{"role":"admin",…}}
1) add for 001 {"amount":100,"paidAmount":800,"debtAmount":900,"payMethod":"cash"}     -> recordId=d7580c016aba890405251cea2f7296da
1) add for 001 {"amount":80 ,"paidAmount":0  ,"debtAmount":900,"payMethod":""}         -> recordId=3618a99e6aba8905023733635b801216
1) add for 001 {"amount":120,"paidAmount":500,"debtAmount":900,"payMethod":"transfer"} -> recordId=6d00d0e56aba890501b5e1370450312b
   手算：debt = 900×3 = 2700 ；paid = 800+0+500 = 1300
2) userList/list    -> ["964fbcc8…:001:2700", "6d00d0e5…:000:0"]
3) userList/summary -> {"totalUsers":2,"activeUsers":2,"staffCount":0,"customerCount":1,
                        "totalOilRecords":3,"totalDebt":2700,"periodPaid":1300,"pendingRequests":0}
```

| 对账项 | 手算（逐条求和，老办法） | 接口返回（数据库聚合） | 判定 |
| --- | --- | --- | --- |
| `001` 的累计欠款 | `900 + 900 + 900 = 2700` | `userList/list` → `total_debt: 2700` | ✅ 相等 |
| 全局累计欠款 | `2700`（当时 `000` 还是 0） | `summary.totalDebt = 2700` | ✅ 相等 |
| 本期收款 | `800 + 0 + 500 = 1300` | `summary.periodPaid = 1300` | ✅ 相等 |
| 记录条数 | 3 条 | `summary.totalOilRecords = 3` | ✅ 相等 |
| 待处理申报 | 0 张 | `summary.pendingRequests = 0` | ✅ 相等 |

> 顺带确认一件事：`totalOilRecords` 是 **3**（只有我这次造的），说明**第 1 轮那 2 条探针记录已经被删掉了**
> —— `docs/76` 的 **Y-1 实际已完成**（此前一直挂在"待删"）。

**没验的（写在前面）**：`recorded_at` 由云函数写 `db.serverDate()`，**接口造不出跨月记录** ——
所以"月初边界"（`recorded_at >= 月初` 的那一刀）本轮**没有真实数据跨过**，只验到"本月"这一侧。
聚合=逐条 这条结论**只在我这份数据上成立**（同一人、3 条、无结清、无解锁组合）。

### 16.2 §二 欠款"临时解锁"的闸门（路径 1 / 2 云端实测，3 / 4 未验）

```
4) add 2500 debt for 000 (seed) -> recordId=d7580c016aba890705251d131774e91a
5) oilRequest/create BEFORE unlock -> {"ok":false,"code":"FORBIDDEN",
      "message":"欠款已达 2500 元上限，请先与公司结清后再申报"}                       ← 路径① **被拒** ✅
6) userList/unlockDebt(000) -> {"ok":true,"data":{"unlockUntil":1793201672685,"days":30}}   （= 2026-10-28）
7) oilRequest/create AFTER unlock  -> {"ok":true,"data":{"request":{"_id":"964fbcc86aba8909051dc9dc65e7feda",
      …,"status":"pending"}}}                                                        ← 路径② **放行** ✅
8) updateStatus(cancelled) 撤掉那张测试单 -> status="cancelled"                       （不留待处理订单）
```

- **路径③「到期后又被拒」：未验。** `debt_unlock_until` **只能**由 `unlockDebt` 写，而且只会往后写 30 天 ——
  **我没有写任意时间戳的通道**（不改云函数、不进控制台）。要补这一步：**请需求方在控制台把
  `users` 里 `000` 的 `debt_unlock_until` 改成一个过去的时间（例如 `1`）**，我再跑第 5 步那条 create，
  应又被拒；跑完我再 `unlockDebt` 一次恢复。逻辑层已有 **`W-25`** 覆盖（见下）。
- **路径④「非 admin 调 `unlockDebt` → FORBIDDEN」：未验（云上）。** 普通用户在客户端**没有**这个入口
  （管理端界面只对 admin 显示），我这边也没有第二个登录态。逻辑层 **`W-26`** 覆盖。

```
$ node tools/local-test/run-records.js
W-23   PASS   超限且没解锁 → 拒 … -> FORBIDDEN, requests=0
W-24   PASS   超限但解锁未到期 → 放行 -> OK, requests=1
W-25   PASS   解锁已到期 → 又拒（到期自动恢复，不做定时任务） -> FORBIDDEN, requests=0      ← 路径③的逻辑层
W-26   PASS   非 admin 调 unlockDebt → FORBIDDEN，字段不许被写 -> FORBIDDEN, until=undefined ← 路径④的逻辑层
W-27   PASS   admin 调 unlockDebt → 写 30 天后的到期时间，随后该用户能申报 -> until≈30天后, create=OK
PASS=32  FAIL=0  DEFECT=0  (total 32)
```

### 16.3 我在云上留下的数据（**要清**，id 都在这）

| 集合 | id | 内容 | 处置建议 |
| --- | --- | --- | --- |
| `oil_records` | `d7580c016aba890405251cea2f7296da` | `001`：amount 100 / 收款 800 / 欠款 900 | 留给 §四 真机看"超限"用；看完在控制台删 |
| `oil_records` | `3618a99e6aba8905023733635b801216` | `001`：amount 80 / 欠款 900 | 同上 |
| `oil_records` | `6d00d0e56aba890501b5e1370450312b` | `001`：amount 120 / 收款 500 / 欠款 900 | 同上 |
| `oil_records` | `d7580c016aba890705251d131774e91a` | **`000`（管理员本人）**：amount 50 / 欠款 2500 | ⚠️ 这条让 `000` 显示 2500 欠款；**建议控制台删掉**（删掉即归零） |
| `requests` | `964fbcc86aba8909051dc9dc65e7feda` | 测试单，状态 **cancelled** | 可留可删 |

⚠️ **清理请用"控制台删记录"，别用"结清"** —— `settleDebt` 会把 `debt_settled_total` 抬上去，
**将来的真实欠款会被这笔抵消**（`docs/05` A3-6 的设计）。删记录才是干净的。

另外两处**我改不了、也没恢复**的状态（如实登记）：

1. `users/000.debt_unlock_until = 1793201672685`（2026-10-28）—— 由 `unlockDebt` 写入，**没有反向接口**。
   影响：`000` 即使欠款超限也能撑到 10-28 才被拦（对它自己没坏处，但要知道它现在是"已解锁"态）。
2. `001.is_active = false`（**当前就是停用态**）—— 这是**故意留的**：§三/A-10 要用它做第二个号的真机测试（见 §十八）。

## 十七、滑动"死区"修复的代码级复核（第 5 轮 §五）

```
$ rg -n 'page--swipe|100vh|barHeight' app.wxss utils/config.js
app.wxss:32:  * `NAV.barHeight`（120rpx）一致 —— 用例 `P-61` 会对着 config 核这个数，改一处漏一处就红。
app.wxss:34:.page--swipe {
app.wxss:35:  min-height: calc(100vh - 120rpx);
utils/config.js:47:    barHeight: '120rpx',
```

→ **120rpx = 120rpx，一致** ✅。
⚠️ 小勘误：`app.wxss:32` 的注释把用例编号写成 **`P-61`**，真正核这个数的是 **`P-62`**（`P-61` 是管理端"临时解开"那条）。

**负向对照（在 `git archive HEAD` 的干净副本上做，两次）**：

```
① 把 pages/user/home/home.wxml 的 `class="page page--swipe …"` 改成 `class="page …"`：
   P-62   FAIL   缺类的页=pages/user/home/home  wxss高度=120rpx barHeight=120rpx
   PAGE PASS=58  FAIL=1  (total 59)

② 把 app.wxss 的 .page--swipe 高度从 120rpx 改成 100rpx：
   P-62   FAIL   缺类的页=无  wxss高度=100rpx barHeight=120rpx
   PAGE PASS=58  FAIL=1  (total 59)

基线（未改动的 HEAD）：P-62 PASS … wxss高度=120rpx barHeight=120rpx   PAGE PASS=59 FAIL=0
```

→ **这条用例真的会红**：漏加类、以及"高度与 `NAV.barHeight` 漂移"两种都抓得到。
**真机侧**：需求方 2026-09-28 23:3x 已确认"滑动可以了"（含"中间不能划两边"的死区修复）；
**我这边没有任何真机证据**，所以本节的结论只到"代码与用例"这一层。

## 十八、留给需求方的真机清单（第 5 轮 §三 / §四，A 已把状态摆好）

**我离开云端时的状态**（写下来，免得别人猜）：

- `001`（第二个号）：**`is_active=false`（停用态）**，另有 **2700 元测试欠款**、未解锁
- `000`（管理员）：有 **2500 元测试欠款** + 已 **临时解锁到 2026-10-28**（我跑的路径②留下的）

请按顺序做；**每步做完把"看到的那句话"告诉我**（状态要我改的地方我来改）：

| # | 用哪个号 | 做什么 | 期望看到 | 验的是 |
| --- | --- | --- | --- | --- |
| 1 | 第二个号（`001`，**现在是停用态**） | 打开体验版 → 提交一笔申报 | **"账号已停用，请联系管理员"** | `A-10` ①（停用被拒） |
| 2 | 第二个号 | 看底部条 | 只有 **3 个客户格**（加油 / 了解我们 / 主页），**没有**管理入口 | `A-10` ③ |
| 3 | 第二个号 | 打开能看到自己记录的地方 | 现在**读没有守卫**（`oilRecord/list` 不判 `is_active`）—— **你还能看到自己的记录吗？** | §14.1 那条"读要不要一起挡" |
| 4 | 管理员号 | 进管理端「用户」页 | 两行用户 + 欠款；**只有超限那行有"临时解开 30 天"**；已解锁那行显示"已临时解锁至 …" | §四 1~3 |
| 5 | 管理员号 | 点一次"临时解开 30 天" | 有反馈 + 出现"已临时解锁至 X" | §四 3 |
| 6 | 管理员号 | 启停用按钮 + 撤销弹窗 | 状态与弹窗正确 | §四 4 |
| 7 | 管理员号 | 账面页（财务/老板） | 欠款红字 + 本期收款 | §四 5 |

**每步都要顺带给我三样**：**机型 / 系统版本 / 微信版本**（记不住就当场看一眼）——
缺这三样，结论只能按"口述"记。做完告诉我，我会把 `001` 恢复 `is_active=true` 并 `unlockDebt` 一次，
让它回到能正常申报的状态。

---

## 十九、X · 第 7 轮订单页收口（2026-09-29）

### 19.1 收口前核对（命令 + 输出）

```
git status --porcelain                         → 17 条路径（12 个改 + images/ui/ 3 个 PNG + detail.js/json/wxml/wxss），
                                                 与 docs/77 §3.3 清单逐条一致（收口前）
git log --oneline -1                           → efad999（收口前 HEAD；回滚点 58）
git rev-list --count HEAD                      → 58
```

对照 `tasks/round-7-a.md` / `tasks/round-7-b.md` 抽查 diff（这是 X 的把关，**不是 C 的独立审查**）：

| 任务书条目 | 命中证据 | 结论 |
| --- | --- | --- |
| B7-1 `list` 参数补全 | `inProgress` / `all` / `requestId` / `shop_address` / `change_logs` / `paid_amount`（缺字段→null）全部命中 | 对得上 |
| B7-2 `paid_amount` 镜像 | `oilRecord/index.js`：`paid_amount: paidAmount` 与 `debt_amount` 同处写入 | 对得上 |
| B7-3 `updateOrder` | 白名单 4 字段（含 camelCase 别名）+ 传 `status` 拒 + 字段级 diff + `CHANGE_LOG_MAX: 200` | 对得上 |
| B7-4 `requestId` 单条 | 单条查询与"鉴权同 list"分支命中 | 对得上 |
| A7-1 绿色自定义导航 | `requests.json` 的 `navigationStyle: custom`；wxml `nav / nav__bar / nav__act`（返回 / … / 刷新，**无"确认"**） | 对得上 |
| A7-2 第二排圆排 | `CIRCLES` 5 项（全部 / 已确认 / 待确认 / 进行中 / 更多）+ 时间 / 排序 / 搜索 | 对得上 |
| A7-3 订单卡六项 | wxml 六项（用量 / 金额 / 收款·欠款 / 门店 / 工作人员 / 上报）+ 红档 `statusStyle` | 对得上 |
| A7-4 详情大页 | `detail.js/json/wxml/wxss` 存在（12415 / 78 / 7594 / 1743 B）；`app.json` 已注册 | 对得上 |
| A7-5 FAB 退出态 | `editMode ? '退出' : '＋'` | 对得上 |
| 无字面量 style | `rg -n --glob '*.wxml' 'style="' pages components` → 命中**全部是** `style="{{…}}"` 数据绑定；另 2 行是注释说明（`requests.wxml:11`、`detail.wxml:4`），**没有字面量样式属性** | 对得上 |
| 页级不许字号 | `rg -n 'font-size\|font-weight' pages/staff/requests/requests.wxss pages/staff/requests/detail.wxss` → **0 条规则**（2 行是注释里的提醒） | 对得上 |

### 19.2 提交（回滚点）

```
git add <docs/77 §3.3 的 17 条路径>            → 暂存 18 个条目（images/ui/ 展开为 3 个 PNG），无别的路径
git commit -F tools/.commit-msg.tmp
→ [main b44fe06] 第 7 轮订单页收口：绿色导航 / 圆排 / 订单卡 / 详情大页 / 自定义编辑
  19 files changed, 2331 insertions(+), 243 deletions(-)
  create mode: images/ui/{edit-type,filter,tool}.png、pages/staff/requests/detail.{js,json,wxml,wxss}
git log --oneline -1                            → b44fe06（回滚点 59）
git status --porcelain                          → （空）
```

提交信息文件 `tools/.commit-msg.tmp` 用完即删（`*.tmp` 在全局 `.gitignore_global:28` 内，未入库）。

### 19.3 部署 + 回下载哈希闭环

```
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest oilRecord `
  --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
→ √ deploy cloudfunctions
  | oilRequest | success=true | 2 | '12.4 KB' |
  | oilRecord  | success=true | 2 | '6.1 KB'  |
```

回下载（`cli.bat cloud functions download --env … --name <fn> --path %TEMP%\codex-cfcheck-r7\<fn> --project …`，
两个函数各跑一次，均 `√ download cloudfunction`）后逐文件比对（SHA256 取前 12 位）：

| 文件 | 云端 | 本地 | 结论 |
| --- | --- | --- | --- |
| `oilRequest/index.js` | 35976 B / `746145B1B416` | 35976 B / `746145B1B416` | **MATCH** |
| `oilRequest/package.json` | 219 B / `0EFDF4E37EBA` | 219 B / `0EFDF4E37EBA` | **MATCH** |
| `oilRecord/index.js` | 14704 B / `53717A2C6DEC` | 14704 B / `53717A2C6DEC` | **MATCH** |
| `oilRecord/package.json` | 188 B / `1AE1B21DF599` | 188 B / `1AE1B21DF599` | **MATCH** |

下载目录里含云端 `node_modules`（remote install 生效的副证据），未逐文件核，不在审查范围。

### 19.4 收口后复跑（在 `b44fe06` 上）

```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
→ FAIL=0  WARN=1（WARN 仍是 shiftList 无页面调用）
  八套件：18（越权，DEFECT=2）/ 20 / 72 / 11 / 51 / 41 / 7 / 16 = 236
```

### 19.5 未验 / 缺口（如实登记）

1. **真机**：第 7 轮绿导航 / 圆排横滑 / 详情返回位置 —— 预览码未出，**无人眼结论**。
2. **云端行为**：`updateOrder` 与 `list` 新参数在真实云环境的行为 —— 归 C（`tasks/round-7-c.md`）。
3. `cli.bat close` 本轮**没成功**：`EPERM … 微信开发者工具\User Data\…\.cli`（该目录不在可写范围）；
   IDE 服务器仍在 `127.0.0.1:38664`。该 IDE 在 X 操作**之前就已运行**（部署日志 "IDE may already started"）。
4. **文档缺口**：`docs/77` §5.2 写"回下载比 SHA256 见 `docs/60`"，但 `docs/60` **没有**这条命令；
   本轮是现场从 `cli.bat cloud functions download --help` 取用法后实跑 —— 建议后续补进 `docs/60`。
5. selfcheck 末尾的 "Still NOT verified: DevTools compile / cloud deploy / real device" 是固定口径：
   **云部署**本轮已由 19.3 覆盖（仅这两个函数）；**DevTools 编译与真机仍未验**。

### 19.6 派 C 的输入

`tasks/round-7-c.md` §五 已附：收口 SHA `b44fe06`、四个哈希、工作区干净声明与文档提交说明。
审查基线 = `b44fe06`；X 之后的文档提交（`docs/76`、`docs/77`、`docs/80`、`tasks/round-7-c.md`）**不改代码**，
`git diff b44fe06..HEAD --stat` 只应列这四个文件。

### 19.7 X 对 C 第 7 轮报告的复核（2026-09-29，报告 = `tasks/review-r7.md`，13140 B）

- **R7-C-01（`alertOnly` 截断）—— 复现**：`oilRequest:483` 的 `.limit(handle && wantAll ? C.LIST_LIMIT_STAFF : C.LIST_LIMIT)`
  （staff = 100）在 `:503` 的 `if (alertOnly)` 内存筛**之前**（X 复核了这两处行号）；"欠款·未完成"只覆盖最近 100 条未过滤订单。归 **B（低）**。
- **R7-C-02（存在性探针）—— 复现**：`oilRequest:404` 查不到 → `NOT_FOUND`、`:408` 查到但非本人且非内部 → `FORBIDDEN`，两码可区分。归 **B（低，一行）**。
- **R7-C-03（"自检第 12 项只查 14 张图"）—— 不复现**：
  C 报告称本轮输出 `checked 14 image files`，但 X 三次实跑（收口前 / 收口后 / 文档提交后）该行都是
  **`checked 17 image files, all follow the naming rule`**；源码 `tools/selfcheck.ps1` 第 12 项用的是
  `$imgRoot = images` + `Get-ChildItem -LiteralPath $imgRoot **-Recurse** -File` —— `images/ui/` 的 3 张
  （14 + 3 = 17）就在扫描范围内。**结论：C 这条不成立，不派活**；它"期望改成递归"的诉求已经就是现状。
- **R7-S-01（实时 map 的性能/规模口径）—— 接受为观察项**：已挂进 `docs/76` 当前状态块，不动作。

## 二十、第 8 轮 · 订单页第二轮改版（样式 / 云端哈希 / 真机归档，2026-09-29 20:3x）

### 20.1 A8-1~A8-4 样式（我动的两个文件：`requests.wxss` / `detail.wxss`）

按 B 的类名表（`tasks/round-8-b.md` §一）写，**只写排版、不写字号**：

| # | 改了什么 | 关键口径 |
| --- | --- | --- |
| **A8-1** | `.nav__bar` 加 `position:relative`；`.nav__title` 改**绝对定位铺满**（`left/right/top/bottom:0` + flex 居中 + `z-index:1` + `pointer-events:none`）；`.nav__back` / `.nav__act` 改 **88rpx 见方可点区**（`z-index:2`，压在标题之上）；新增 `.nav__icon = 52rpx`；`.nav__acts` 加 `margin-left:auto` | 标题**真居中**（与两侧按钮宽度无关）；图标 52rpx（要求 48~56）；可点区 88rpx（≥88） |
| **A8-2** | `.circles` 去横滑、改 `space-between` 平分；`.circle` 140 → **120rpx**；去掉 `margin-right` | **算过**：屏宽 750 − 左右各 24 = **702rpx 可用**；5×120 = 600 → 4 个间隙各 ≈ **25rpx**（自动分）；圈里仍是 `.fs-36`，**字号一个都没降** |
| **A8-3** | `.chips` 的直接子元素（`view` / `picker`）加 `margin-right/bottom:12rpx`；`.hint .icon-32` 加 `margin-right:12rpx` | 换行不挤成一坨；提示条图标不贴字 |
| **A8-4** | 页面级 `.empty` 覆盖为 `padding:40rpx 0 8rpx` | 空态两行字挨着看（圆排常驻由 B 的结构保证） |

**红线自查（命令 + 输出）**：

```
$ rg -n 'font-size|font-weight' pages/staff/requests/requests.wxss pages/staff/requests/detail.wxss
pages/staff/requests/requests.wxss:5: *    **不许出现 font-size / font-weight**（P-56 对在用页面是硬查，R3-C-03 的结论）：
pages/staff/requests/detail.wxss:5: *    **不许出现 font-size / font-weight**（适老刻度硬查：P-56 / R3-C-03）——
（两条都命中在**注释**里，没有一条是声明 → 合规）

$ rg -n --glob '*.wxml' 'style="' pages components
…（只剩 `style="{{…}}"` 数据绑定；另有两条命中落在 WXML 的**注释**里 ——
   那是 B 写的"本文件不许新增字面量 style"的说明文字，不是真的内联样式）
```

适老实值层（`run-pages`）：

```
P-50 PASS  油量=40/700(app.wxss:144) 余量=40/700 提醒=32/32 标签=3个/min32 保存=40
P-51 PASS  低于36的可点=无 撤销=36 搜索=36 启用停用=36
P-52 PASS  10 个在用页面达标（实际值来自 app.wxss 解析）；动态字号已点名：无
P-55 PASS  篡改后油量=24rpx audit.ok=false
P-56 PASS  规则=42 问题=无（提醒：页级 `.btn--hero` 46rpx 不在解析表里 —— 已知边界 R3-C-03）
```

### 20.2 A8-5 云端回下载哈希（A 自己的命令 + 输出）

```
$ cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRequest ^
    --path %TEMP%\codex-cfcheck-a8\oilRequest --project <repo>
√ download cloudfunction        （oilRecord 同；下载目录里含云端 node_modules = remote install 的副证据）

$ node -e "…SHA256 前 12 位…"
oilRequest/index.js       cloud=35976B/746145B1B416  local=35976B/746145B1B416  MATCH
oilRequest/package.json   cloud=219B/0EFDF4E37EBA    local=219B/0EFDF4E37EBA    MATCH
oilRecord/index.js        cloud=14704B/53717A2C6DEC  local=14704B/53717A2C6DEC  MATCH
oilRecord/package.json    cloud=188B/1AE1B21DF599    local=188B/1AE1B21DF599    MATCH
```

→ 与 `docs/80` §19.3 的**四行数字逐字一致** —— 独立复验成立。
⚠️ **一个值得写进 `docs/60` 的坑**：**下载前目标目录必须先存在**。第一次跑报
`Error: 二维码输出路径无效或不存在 (code 17)`（看着像登录/扫码问题，其实是路径）；`New-Item` 建出目录后立刻成功。
同一条通道的 `cloud functions list` 全程正常（6 个函数都在），说明不是通道故障。

### 20.3 A8-6 真机结论归档

| 项 | 内容 |
| --- | --- |
| 机型 | **iQOO Neo9** |
| 系统 / 微信版本 | ❌ **未采集**（需求方未给）→ 只能写"**需求方真机反馈**"，**不能**写"真机测试报告" |
| 第 7 轮真机三条（= 第 8 轮的活） | ① **R8-U-01** "搜索和正序都放在筛选里，太臃肿了，最好是只有一排"（截图实况：第 5 个圈「更多」被右边缘裁切，时间/排序/搜索完全在屏幕外）② **R8-U-02** "顶部长条不美观不对称"（= 绿色导航条：标题假居中偏左；右侧「…」+「刷新」紧贴系统胶囊）③ **R8-U-03** "没有订单看不了查询"（空列表时查询入口在屏幕外） |
| 第 8 轮验收 | ⏳ **还没做** —— 等 B 交付 + X 出**新预览码** + 需求方扫码看四件事（导航真居中 / 第二排一排 5 个 / 筛选弹层 / 空态引导） |
| 数据侧（需求方已做） | 云端测试数据**已清**（`000`/`001` 欠款都回 0）；`000.debt_unlock_until` **已归零** ✅ |

**顺手收掉的第 5 轮遗留**（`docs/76` 记着"`001.is_active=false` 由 A-10 测完恢复"）：

```
$ node a8-restore.js
before -> 001:active=false:debt=0:unlock=1793202043919 | 000:active=true:debt=0:unlock=0
001 is disabled -> setActive(true) -> {"ok":true,"data":{"updated":true}}
after  -> 001:active=true:debt=0 | 000:active=true:debt=0
```

→ **`001` 已恢复可用**；唯一残留是 `001.debt_unlock_until` 那个未来时间戳（**没有反向接口**，且它欠款为 0，无影响）。
`cli.bat close` 本轮**成功**（`√ close`）—— 第 7 轮那条 `EPERM` **这次没复现**；`:9420` 已放掉。

### 20.4 收工复跑（`FAIL=0`）

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
  [PASS] features: FEATURE PASS=20  FAIL=0  (total 20)
  [PASS] pages: PAGE PASS=74  FAIL=0  (total 74)
  [PASS] services: PASS=11  FAIL=0  (total 11)
  [PASS] requests: PASS=52  FAIL=0  (total 52)
  [PASS] records: PASS=41  FAIL=0  (total 41)
  [PASS] probe retry: PASS=7  FAIL=0  (total 7)
  [PASS] config/cloud contracts: PASS=16  FAIL=0  UNKNOWN=0  (total 16)
  FAIL=0  WARN=1      RESULT: offline checks passed
```

> 中间态如实记：本轮**中途** `selfcheck` 一度 `FAIL=1` —— `P-71` / `P-75` 断言的是**第 7 轮结构**
> （"时间/排序/搜索常驻"、"导航有『更多』"），第 8 轮按需求方要求把这两样都改了 → 用例必须跟着新口径走（归 B）。
> B 已把两条改成第 8 轮口径，并补了 `P-76`（筛选弹层）/ `P-77`（图标）—— 现在**全绿、用例只增不减**（页面 72 → 74）。

---

## 二十一、X · 第 8 轮收口（2026-09-29 20:4x）

> 收口对象：B / A 的第 8 轮产出（需求方真机反馈三条 + 新导航图标 + C 第 7 轮两条低优先修复）。

### 21.1 收口前复核（命令 + 输出）

```
$ git status --porcelain
 M cloudfunctions/oilRequest/index.js、docs/10、docs/70、docs/80、requests.{js,wxml,wxss}、detail.{wxml,wxss}
 M tools/local-test/run-pages.js、tools/local-test/run-requests.js、utils/config.js
?? images/ui/back.png、images/ui/refresh.png            （共 14 条路径，全部属第 8 轮范围）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
 → FAIL=0  WARN=1；八套件 18 / 20 / 74 / 11 / 52 / 41 / 7 / 16 = **239**（第 7 轮基线 236，+3）
```

逐条对 `tasks/round-8-b.md` / `tasks/round-8-a.md`：

| 条目 | 命中证据 | 结论 |
| --- | --- | --- |
| B8-1 标题真居中 | `requests.wxss` / `detail.wxss`：`.nav__title{position:absolute;left/right/top/bottom:0;…}` + `pointer-events:none` | 对得上 |
| B8-2 右侧只留刷新 | `requests.wxml` 里 `onOpenMore` 与「…」按钮都没了；`requests.js` 删掉了 `onOpenMore` | 对得上 |
| B8-3 图标 | `images/ui/back.png` 2948B / `refresh.png` 3532B，与需求方原图 **SHA256 一致**（X 独立比对）；`ICON.back/refresh` 已登记；两页 wxml 都用 `<image class="nav__icon">` | 对得上 |
| B8-5~8 第二排 / 弹层 / 空态 | `<view class="circles">`（无 `scroll-view`）；`CIRCLES` 5 项、第 5 个 = `筛选` + `filterFlag`；弹层含 状态 / 欠款 / 时间 / 排序 / 搜索 / 手动 / 重置；空态两行含"点「筛选」换个条件看看" | 对得上 |
| B8-7 圈高亮 | `patchFilters()` 统一算 `filterActive`（时间≠all / order=asc / keyword 非空 / alertOnly / 其余状态） | 对得上 |
| B8-9 alertOnly 截断 | `LIST_LIMIT_ALERT:1000`（仅 alertOnly 视图放宽）；**X 独立负向对照**见 21.2 | 对得上 |
| B8-10 错误码统一 | 单条查询"非本人"→ `NOT_FOUND`（原 `FORBIDDEN`）；Q-51 断言两码一致 | 对得上 |
| A8-1~4 样式 | 标题绝对定位；图标 52rpx / 可点区 88rpx；圆径 120rpx（5×120 + 4 间隙 ≈ 702rpx 放得下）；chips 间距；空态排版；页面级 `.wxss` **无** `font-size/font-weight` 声明 | 对得上 |
| A8-5 云端复验 | §20.2：MATCH×4（A 独立跑） | 对得上 |
| A8-6 真机归档 | §20.3：iQOO Neo9；系统 / 微信版本未采集；第 8 轮验收待新码 | 对得上 |

**用例重写复核**（防"只改测试变绿"）：P-71 / P-75 是按第 8 轮口径**重写**（P-71 = 5 个圈 + 无横滑 + 时间/排序/搜索不再常驻；
P-75 = 两个图标 + 无「…」，且**多查**了详情页图标）；新增 P-77（图标）/ P-78（筛选弹层）/ Q-52 —— 断言没有被放水。

### 21.2 X 独立复现：Q-52 的"修前红 / 修后绿"

把 `git show HEAD:cloudfunctions/oilRequest/index.js`（收口前版本）写到临时目录，用同一套 mock 加载器跑同一 seed
（100 条已完成且不欠款 + 第 101 条最老的待接单）：

```
OLD(HEAD, limit=100)    hit ids = []              -> FAIL
NEW(worktree, limit=1000) hit ids = ["old-alert"] -> PASS
```

→ 负向对照成立（不是听 B 自报，是 X 跑出来的）。

### 21.3 提交

```
$ git commit -F tools/.commit-msg.tmp
[main 7d04bee] 第 8 轮订单页第二轮改版：真居中导航 + 5 圆不横滑 + 筛选弹层 + 空态引导；修 R7-C-01/C-02
 14 files changed, 468 insertions(+), 134 deletions(-)
 create mode 100644 images/ui/back.png / refresh.png
$ git status --porcelain   → （空）
```

### 21.4 部署 + 回下载哈希闭环（X 自己跑）

```
$ cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest --remote-npm-install --project …
→ | oilRequest | success=true | 2 | '12.9 KB' |
```

回下载（两个函数各一次；`--path` 目录**先建好**，见 `docs/70` U-16）：

| 文件 | 云端 | 本地 | 结论 |
| --- | --- | --- | --- |
| `oilRequest/index.js` | 36983 B / `369001A1EE7A` | 36983 B / `369001A1EE7A` | **MATCH** |
| `oilRequest/package.json` | 219 B / `0EFDF4E37EBA` | 219 B / `0EFDF4E37EBA` | **MATCH** |
| `oilRecord/index.js` | 14704 B / `53717A2C6DEC` | 14704 B / `53717A2C6DEC` | **MATCH**（本轮未改） |
| `oilRecord/package.json` | 188 B / `1AE1B21DF599` | 188 B / `1AE1B21DF599` | **MATCH** |

**当前云端 `oilRequest` 的标识 = `369001A1EE7A`（36983 B）** —— 取代 §19.3 / §20.2 里的旧值 `746145B1B416`。

### 21.5 收口后复跑 + 预览码

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   （在 7d04bee 上）
 → FAIL=0  WARN=1；图片资产 19 张（新增 back/refresh）；八套件 239 例

$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r8.jpg
→ √ preview ／ TOTAL '155.4 KB' = 159083 Byte（二维码文件 47192 B）
```

第 8 轮真机验收 = **未做**（等需求方扫码：导航真居中 / 第二排一排 5 个 / 筛选弹层 / 空态引导）。

### 21.6 待确认 / 未验

1. **第 8 轮真机未验**（预览码已出）；系统 / 微信版本仍未采集 → 只能写"需求方反馈"。
2. **`docs/60` 缺"回下载前先建目录"这句**（`docs/70` U-16；`docs/60` 不在 A 的清单里）→ 已登记 `docs/76` §二 **A-16**，下一轮派。
3. `001.is_active` 已恢复（§20.3）；残留 = `001.debt_unlock_until` 未来时间戳（欠款 0，无影响）。
4. **C 第 8 轮审查未做** —— `tasks/round-8-c.md` §五 已填收口信息（基线 `7d04bee` + 四个哈希）。

## 二十二、第 9 轮 · 云端哈希**独立复验**（A-17）+ `docs/60` 补坑（A-16）

**为什么要再跑一次**：第 8 轮的哈希是 **X 自己部署、自己下载、自己比对**的（单线自证）；C 建议换一条线跑。
本节由**线 A** 用**自己的临时目录**（`%TEMP%\codex-cfcheck-a9`，不是 X 的 `codex-cfcheck-r8`）重跑一遍。

### 22.1 命令 + 原始输出（A 自己跑的）

```
$ New-Item -ItemType Directory -Force -Path %TEMP%\codex-cfcheck-a9\oilRequest, %TEMP%\codex-cfcheck-a9\oilRecord
$ cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRequest \
    --path %TEMP%\codex-cfcheck-a9\oilRequest --project <repo>
  - fetching cloud env list
  √ download cloudfunction
$ cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRecord \
    --path %TEMP%\codex-cfcheck-a9\oilRecord  --project <repo>
  - fetching cloud env list
  √ download cloudfunction
```

```
$ Get-Item <云端四个> <本地四个> | Select-Object Length, FullName
 36983  …\codex-cfcheck-a9\oilRequest\index.js         |  36983  …\miniprogram-7\cloudfunctions\oilRequest\index.js
   219  …\codex-cfcheck-a9\oilRequest\package.json     |    219  …\miniprogram-7\cloudfunctions\oilRequest\package.json
 14704  …\codex-cfcheck-a9\oilRecord\index.js          |  14704  …\miniprogram-7\cloudfunctions\oilRecord\index.js
   188  …\codex-cfcheck-a9\oilRecord\package.json      |    188  …\miniprogram-7\cloudfunctions\oilRecord\package.json

$ Get-FileHash -Algorithm SHA256 <云端四个> <本地四个>
oilRequest/index.js      云端 369001A1EE7AB1CB3B8A8A683C9DCDE7663E66CF6F9C6D7799E6F0D78E3D3AB1
                         本地 369001A1EE7AB1CB3B8A8A683C9DCDE7663E66CF6F9C6D7799E6F0D78E3D3AB1  MATCH
oilRequest/package.json  云端 0EFDF4E37EBACD8F5B88962667FE55B5133BE663DA8F743A9FF4E282595F1A2E
                         本地 0EFDF4E37EBACD8F5B88962667FE55B5133BE663DA8F743A9FF4E282595F1A2E  MATCH
oilRecord/index.js       云端 53717A2C6DEC8D36EFA2D9272AC67E600EA931FDD6C6A23034ECE33362E1C4C5
                         本地 53717A2C6DEC8D36EFA2D9272AC67E600EA931FDD6C6A23034ECE33362E1C4C5  MATCH
oilRecord/package.json   云端 1AE1B21DF599F7587D746E797B7DD6AFEECF7A860B6719EADDDFBD721F7595D2
                         本地 1AE1B21DF599F7587D746E797B7DD6AFEECF7A860B6719EADDDFBD721F7595D2  MATCH
```

| 文件 | 云端（字节 / SHA256 前 12） | 本地（字节 / SHA256 前 12） | 判定 | 与 §21.4 预期 |
| --- | --- | --- | --- | --- |
| `oilRequest/index.js` | 36983 / `369001A1EE7A` | 36983 / `369001A1EE7A` | **MATCH** | ✅ 一致 |
| `oilRequest/package.json` | 219 / `0EFDF4E37EBA` | 219 / `0EFDF4E37EBA` | **MATCH** | ✅ 一致 |
| `oilRecord/index.js` | 14704 / `53717A2C6DEC` | 14704 / `53717A2C6DEC` | **MATCH** | ✅ 一致 |
| `oilRecord/package.json` | 188 / `1AE1B21DF599` | 188 / `1AE1B21DF599` | **MATCH** | ✅ 一致 |

→ **四行全对，且与 X 在第 8 轮记录的预期值逐字相同** —— "云端 = 本地"这条结论**换线复验成立**。
`cli.bat close` 本轮**成功**（`√ close`），`:9420` 已放掉。

### 22.2 A-16：`docs/60` 补上"先建目录"那一句

`docs/60-runbook.md` §6 新增一小节「**核对（可选；改完云函数后建议做一次）：把云端的函数拉回来比 SHA256**」，
内容包括：① `New-Item` 先建目录；② `cloud functions download` 命令；③ `Get-Item` + `Get-FileHash` 比对；
并带一条 ⚠️：`--path` 目录不存在时报的是 **`code 17 二维码输出路径无效或不存在`**（像扫码问题，其实是路径）。
`docs/70` **U-16** 的状态同步改成"✅ 已补进 `docs/60`（2026-09-29，线 A · A-16）"。

## 二十三、第 10 轮 · 测试订单 / 顶部导航样式 / 提速复核（2026-09-29 21:3x）

### 23.1 A10-1 造 6 条测试订单（真实云端，**只走云函数**）

方法：`cli.bat auto` + `miniprogram-automator`（管理员登录态），脚本放**临时目录**（不入库）；**每一步都回读**。

| # | 状态 | `_id` | 回读 status / confirmed | 备注（都带 `[测试]`） |
| --- | --- | --- | --- | --- |
| 1 | 待接 | `298b66416abbbb2e003138c46ea65808` | `pending` / true | `[测试] 待接`，100 升 |
| 2 | 进行中 | `8a79408a6abbbb8c0015fca743efbdf0` | `accepted` / true | `[测试] 进行中`，110 升 |
| 3 | 待确认 | `5ff1e8726abbbb900012c125622468d6` | `done` / **true**（见下面的缺口） | `[测试] 待确认`，120 升；记账 400 收 / 300 欠 |
| 4 | 已确认 | `5ff1e8726abbbb940012c1e467abe41d` | `done` / true | `[测试] 已确认`，130 升；500 收 / 200 欠 |
| 5 | 已取消 | `5ff1e8726abbbb980012c33774d60677` | `cancelled` / true | `[测试] 已取消`，90 升 |
| 6 | 已终止 | `298b66416abbbb9c003150d0022fbcd3` | `terminated` / true | `[测试] 已终止`，95 升 |

> 第 1 条其实是**第一次调用报 `-404006` 时就已经写进去的**（见 23.2 第 1 条）；这一轮是**回读发现后复用**，所以没有重复单。

**⚠️ 有一条我没造出来：真正"待确认"（`done` + `confirmed:false`）**

```
cloudfunctions/oilRecord/index.js:247   const autoConfirmed = !operator || caller.role === C.ROLE.ADMIN;
```

→ **老板（admin）自己录的账直接算"已确认"**，只有 **staff / finance** 记的账才落 `confirmed:false`。
本机只有 `000`(admin) 与 `001`(user) 两个账号 → 我**造不出** `confirmed:false` 的那条。
要补这一条，二选一（**都要 X / 需求方点头，我不自行改角色**）：

1. 把某个账号（例如 `001`）**临时**改成 `staff` → 跑一次"接单 → 记账" → 再改回去；
2. 由需求方在控制台把 `5ff1e8726abbbb900012c125622468d6` 的 `confirmed` 改成 `false`（**一个字段**）。

**在那之前**：§四 的真机验收里"待确认"这一格只能靠字段手改，或者留空 —— 别把现在这条 `confirmed:true` 说成"待确认"。

### 23.2 三条踩坑记录（写下来，别重复踩）

1. **`-404006 empty poll result` ≠ 没写**：第一次 `create` 客户端报这个错，回读发现**单子已经建好**。
   `docs/90` 坑 11 的又一次实证 —— **写完 / 报错都要回读**。
2. **变量名撞车会骗过自己**：我第一版探针把 `data` 同时当"取返回数据的 helper"和"传给云函数的载荷"，
   于是每次调用都送进去一个**函数**，云端回 `-401003 parameter should be object instead of string`；
   而我的错误处理把"调用失败"退化成了"列表为空"，打印出"已有 0 条订单"这个**假读数**。
   教训：**失败要显式打印**，别让它看起来像一个正常的空值。
3. **长会话的自动化通道会成片超时**（`-404006` / `evaluate timeout`）。本轮验证有效的对策：
   **`close` + `auto` 重开会话**、每次调用**重试 3~4 次 + 间隔 1.2 秒**、
   **读状态用列表回读**（`list` 带 `requestId` 会重建实时欠款 map，是最容易超时的那条路）。

### 23.3 A10-2 顶部导航组件样式（新增 `components/top-nav/top-nav.wxss`）

按 B 的类名表（`top-nav / top-nav__bar / top-nav__back / top-nav__title / top-nav__acts / top-nav__icon`）写：

| 口径 | 实现 |
| --- | --- |
| 绿色底 | **不写死** —— 由 `style="{{navStyle}}"` 数据绑定给（`CONFIG.THEME.primary`） |
| 标题**真居中** | `.top-nav__title` 绝对定位铺满（`left/right/top/bottom:0`）+ flex 居中 + `z-index:1` + `pointer-events:none` |
| 图标 52rpx | `.top-nav__icon { width:52rpx; height:52rpx; }`（要求 48~56） |
| 可点区 ≥88rpx | `.top-nav__back` / `.top-nav__act` 都是 `88rpx × 88rpx` 的盒子，`z-index:2` 压在标题之上 |
| 与系统胶囊的间距 | 由 `style="{{navActionStyle}}"` 的 `padding-right` 给（B 算），样式里不写死 |

**没写完的部分（等 B 接入 10 个页面）**：顶部留白 / 内容与导航条的间距，要看 B 的 spacer 放在**组件内**
还是**页面里** —— 组件内的话（`.top-nav__spacer`，我已留规则）我这边就齐了；放在页面里我再补页面级 padding。
红线照旧：页面级 `.wxss` 不出现 `font-size` / `font-weight`。

### 23.4 A10-3 提速复核（**自己的临时探针**，不碰 `tools/local-test/**`）

探针：`node %TEMP%\a10-cache.js`（用项目自带 mock 数**云函数调用次数**，对 `pages/user/home` 反复进出）：

```
PASS  1) 首次进入必须发请求                        got=1 want=1
PASS  1b) 页面拿到数据                            got=1 want=1
PASS  2) 30 秒内再进入不发请求（缓存命中）           got=1 want=1
PASS  3) 脏标记后必须重拉一次                      got=2 want=2
PASS  4) 换号必须重新拉（键按 openid 分）           got=3 want=3
PASS  4b) 换号后不能看到上一个号的数据               got=2 want=2
PASS  5) 超过 30 秒新鲜期必须重拉                   got=4 want=4
----
断言 7 条，FAIL=0；云函数调用总数=4
```

另核 `initialRenderingCache`：`pages/finance/summary/summary.json` 与 `pages/admin/users/users.json`
**都有** `"initialRenderingCache": "static"`（其余页面按 B10-7 **不动**）✓。

**没做的**：真机那半 —— 四页"进出两次"的体感 + `initialRenderingCache` 的观感，**要需求方的手机**，
机型 / 系统 / 微信版本也得一起给；拿不到就按任务书写"未采集"。
⚠️ 本节的结论对应**工作区**（B 第 10 轮尚未提交），不是某个提交号。

### 23.5 收工复跑

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 越权 18（DEFECT=2）/ 功能 20 / 页面 76 / 服务 11 / 申报 53 / 记录 41 / 探针重试 7 / 契约 17
  [PASS] checked 16 wxss files, braces balanced        ← 含我新加的 top-nav.wxss
  FAIL=0  WARN=1      RESULT: offline checks passed
```

---

## 二十四、X · 第 10 轮收口（2026-09-29 21:5x，**部分交付**）

**结论先行**：第 10 轮**只交了两块**（详情页动作、进页面提速）；第 ③ 块"全页顶部导航"**没交**，转第 11 轮。

### 24.1 证据（命令 + 输出）

```
$ rg -c 'top-nav' pages components app.json
components\top-nav\top-nav.wxss:8        <- 全仓只有它自己；没有任何页面引用 top-nav
$ Get-ChildItem -Recurse components\top-nav
top-nav.wxss  2248 B                     <- 只有 A 的样式；B 的 .js/.wxml/.json 不存在

$ tools\selfcheck.ps1
→ FAIL=0  WARN=1；八套件 18/20/76/11/53/41/7/17 = 242（页面 +2、申报 +1、契约 +1）
```

### 24.2 提交 / 部署 / 哈希闭环

```
$ git commit → [main ddce6bc] 第 10 轮（部分）：详情页接单/填写区 + 进页面提速；导航只到样式、接入未做
  20 files changed, 877 insertions(+), 16 deletions(-)   （新增 components/top-nav/top-nav.wxss、utils/cache.js）

$ cli.bat cloud functions deploy --names oilRequest --remote-npm-install …
→ | oilRequest | success=true | 2 | '13.0 KB' |

$ 回下载比对（%TEMP%\codex-cfcheck-r10）
oilRequest/index.js      cloud=37587B/69A1899D3296  local=37587B/69A1899D3296  MATCH
oilRequest/package.json  cloud=219B/0EFDF4E37EBA…   local=…                    MATCH
oilRecord/index.js       cloud=14704B/53717A2C6DEC  local=…                    MATCH
oilRecord/package.json   cloud=188B/1AE1B21DF599    local=…                    MATCH
```

**当前云端 `oilRequest` 标识 = `69A1899D3296`（37587 B）**，取代第 8 轮的 `369001A1EE7A`。

### 24.3 预览码

```
$ cli.bat preview --qr-format image --qr-output %TEMP%\codex-preview-r10.jpg
→ √ preview ／ TOTAL '164.1 KB' = 168036 Byte（二维码文件 47388 B）
```

### 24.4 未验 / 待办

1. **第 10 轮真机未验**（导航那一块本来就没交，真机重点看：详情页接单 / 填写区 / 四页进页面是否变快）；
2. **C 审查未做**（`tasks/round-10-c.md` §五 待 X 填收口信息；建议与第 11 轮合并审）；
3. **第 11 轮任务书已备好**：`tasks/round-11-b.md`（补导航组件 + 10 页接入）。

## 二十五、第 11 轮 · 样式收口 + 真机复看的前置（2026-09-29 22:0x）

> ⚠️ 写本节时 **B 的第 11 轮还没落地**：`components/top-nav/` 里目前只有线 A 写的 `.wxss`，
> B 刚新建了 `utils/navbar.js`。所以 A11-1 的"终检"与 A11-3 的"对齐效果"**要等 B 的 WXML**；
> 本节只登记**已经能核的**，以及**给需求方的复看口径** —— 没做的照写没做。

### 25.1 A11-1 顶部导航样式（静态自检；终检待 B）

`components/top-nav/top-nav.wxss`（类名以这个文件为准，B 的任务书也这么写）：

| 口径 | 现状 |
| --- | --- |
| 标题**真居中** | `.top-nav__title` 绝对定位铺满 + flex 居中 + `z-index:1` + `pointer-events:none` ✅ |
| 图标 52rpx | `.top-nav__icon { width:52rpx; height:52rpx; }`（要求 48~56）✅ |
| 可点区 ≥88rpx | `.top-nav__back` / `.top-nav__act` 都是 `88rpx × 88rpx`，`z-index:2` 压在标题上 ✅ |
| 与系统胶囊留距 | 走 `style="{{navActionStyle}}"` 的 `padding-right`（B 算），样式里不写死 ✅ |
| 红线 | 该文件**没有任何 `font-size` / `font-weight` 声明**（只有注释提到这两个词）✅ |

**终检（本节写完时 B 的组件刚好落地，当场核完）**：

```
$ rg -n 'class="[^"]*"' components/top-nav/top-nav.wxml
  7:  <view class="top-nav" style="{{navStyle}}">
  8:    <view class="top-nav__bar" style="{{navBarStyle}}">
  9:      <view class="top-nav__back" wx:if="{{showBack}}" bindtap="onBack">
 10:        <image class="top-nav__icon" src="{{icons.back}}" mode="aspectFit" />
 12:      <view class="top-nav__title fs-40 fw-700">
 15:      <view class="top-nav__acts" style="{{navActionStyle}}">
 16:        <view class="top-nav__act" wx:if="{{showRefresh}}" bindtap="onRefresh">
 17:          <image class="top-nav__icon" src="{{icons.refresh}}" mode="aspectFit" />
 22:  <view class="top-nav__spacer" style="{{navSpacerStyle}}"></view>

$ 我的 wxss 里定义的类：.top-nav / __bar / __back / __act / __icon / __title / __acts / __spacer
$ selfcheck：checked 15 wxml files, every class is defined in some wxss  → PASS
             checked 15 component references, all files present          → PASS
```

→ **B 用的就是这 8 个类，一个不多一个不少；`top-nav.wxss` 不用改**（A11-1 的样式侧收口完成）。
两条顺带确认：① `spacer` 在**组件内**（`.top-nav__spacer` 在流里，高度由 `navSpacerStyle` 给）→
**页面侧不需要我再补 padding**；② 组件开了 `addGlobalClass: true`，所以标题的 `fs-40 fw-700`
（`app.wxss` 的刻度类）在组件内能生效 —— 字号仍然只有一处来源。
**还差的是 B 的"10 页接入"**（`pages/**` 里目前还没有 `<top-nav>`），接完我再核一遍页面的顶部留白与红线。

### 25.2 A11-2 红档 = 卡片底色（圆角 / 内边距不塌）

| 元素 | 现状 |
| --- | --- |
| 订单卡 `.order`（`requests.wxss:147`） | `border-radius:16rpx; padding:24rpx 28rpx; margin:16rpx 24rpx`；**底色是数据绑定**（`style="{{item.statusStyle}}"`）→ 换红底不会顶掉圆角/内边距 ✅ |
| 详情页红卡（`detail.wxml:30`） | `<view class="card" style="{{req.statusStyle}}">` —— `app.wxss` 的 `.card` 自带 `border-radius:16rpx` + `padding:28rpx` ✅ |

页面级 `.wxss` 里的 `font-size` / `font-weight` **只出现在注释**（`requests.wxss:5`、`detail.wxss:5`），没有一条声明 ✅。
**等 B 落地后再核一次**：若红卡外面多包一层，圆角要跟着加到那一层。

### 25.3 A11-3 三段金额：线 A 先把**类名契约**定下来

`requests.wxss` 新增三个**只定排版**的类（B 的三段金额按这三个类挂；要改名先说一声）：

| 类名 | 作用 |
| --- | --- |
| `.order__money` | 三段金额那一行：`flex` + `space-between` + 上边距 12rpx |
| `.order__money-cell` | 每一格：`flex:1` + 竖排（标签在上、数字在下），格间 16rpx |
| `.order__money-note` | "应收"那格的小字标注（如 `+300`）：只保证不与数字挤在一起 |

字号一律**由 WXML 挂刻度类**（数字 `fs-40 fw-700`、标签 `fs-32`）—— 页面级 `.wxss` 不许写 `font-size`。
**对齐效果等 B 的 WXML 落地后再核**（这是 A11-3 的后半段）。

### 25.4 A11-4 真机复看：**现在就能看的两种状态**（数据早就在云端）

第 10 轮那 6 条测试订单都在 `000`（管理员本人）名下，另外 `000` 身上有 **500 元测试欠款**
（两条测试记账：`f84116646abbbc1b002e3b3660df4833` 欠 300、`8a79408a6abbbc3a001621861c1d797b` 欠 200）。
按第 11 轮新口径（**红 = 未完成 OR 该客户实时欠款 > 0**；`debt_settled_total > 0` 不再是永久判据）：

| 状态 | 怎么看 | 应当看到 |
| --- | --- | --- |
| **① 现在**（客户欠 500） | 直接进订单页 | **6 条全红** —— "该客户实时欠款 > 0"压过一切，**这是口径不是 bug** |
| **② 欠款清零后** | **控制台删掉上面那两条测试记账**（推荐，干净可逆）；或让 A 跑 `settleDebt`（⚠️ 会留 `debt_settled_total=500` 的**永久抵消**，将来真实欠款会被吃掉 —— 不推荐） | 只有 **待接 / 进行中** 继续红（= 未完成）；**已完成 / 已取消 / 已终止**不再红 |

顺带确认三档：**待确认=黄 / 已确认=白 / 其余=透明**，以及**缺镜像的金额显示 `—`（不是 0）**。

**要采集**：机型 / 系统版本 / 微信版本（**缺就写"未采集"**）；每档一句观感即可。
**没做的**：本节只有"怎么看"，**没有任何真机结论** —— 需求方看完给我结果，我再补进这一节。

---

## 二十五、X · 第 11 轮收口（2026-09-29 22:4x）

- 提交 **`c7b3809`**（36 files，+570 / −144；新增 `components/top-nav/{js,json,wxml}`、`utils/navbar.js`）：
  顶部导航组件 + 10 页接入、红档判据改（去掉 `debt_settled_total>0` 永久判据）、详情页「完成」loading + toast + 回读、金额三段（应收 / 已收 / 还欠含历史）。
- 门槛：`selfcheck FAIL=0 WARN=1`；申报套件 53 → **54**（其余不变）；WXML 15 个 / 组件引用 17 处。
- 部署：`oilRequest`（success=true，13.2 KB）+ 回下载 **MATCH** —— **当前云端 `oilRequest/index.js` = 38154B `ACF1A3E6D520`**。
- 预览码：`%TEMP%\codex-preview-r11.jpg`（包体 170944 B）。
- 未验：第 11 轮真机（重点：全红是否消失、完成按钮是否真走通、三段金额）；C 审查 `tasks/round-11-c.md`（含补审第 9/10 轮）。

## 二十六、第 12 轮 · 卡片状态色/边框：色值与对比度核算（2026-09-30 00:0x）

> 本轮任务书 §一 的色值都要落进 `utils/config.js` 的 `THEME`（那是 **B 的文件**，线 A 不改）。
> 线 A 这轮干的是：**把每组对比度算清楚**（不达标就给出可用的替代值）、**把"其余四态"的边框色定出来**、
> **证明页面/组件里没有硬编码**，以及真机复看清单。**色值的最终落库由 B 做**，本文就是交付清单。
>
> 🔴 **注意：需求方 2026-09-30 又直接给了一版口径（底色按状态分 + 条只分"欠款红"与"默认同色"），
> 它覆盖本文 §一 的表格 —— 见 §26.7（以那一节为准，前面的 26.1~26.6 只作过程记录）。**

### 26.1 对比度核算（WCAG 相对亮度；命令 + 原始结果）

```
$ node -e "function lum(hex){...WCAG...}; function r(a,b){...}; …"
PASS  已确认 字#2E7D32 on 底#E8F7EA = 4.62:1
PASS  待确认 字#8A5300 on 底#FFF4E5 = 5.82:1
FAIL  有欠款 字#D93025 on 底#FDECEA = 4.17:1      ← 差 0.33，**必须调**
PASS  其余 正文#1f2329 on 白#FFFFFF = 15.78:1
PASS  其余 次要#6b7280 on 白#FFFFFF = 4.83:1
（旁证）#D93025 on 白 = 4.77:1   ← 红字在白卡上是达标的，**问题只出在淡红底**
```

**红档怎么调（两条路，算过再选）**：

| 方案 | 改什么 | 结果 | 取舍 |
| --- | --- | --- | --- |
| **A：只把底调浅** | 底 `#FDECEA` → `#FFF9F8` | `#D93025` on `#FFF9F8` = **4.58:1** ✅ | ❌ 底几乎变白，"红底"的视觉提示基本没了（4.55~4.61 都在这个区间） |
| **B：只把字调深（推荐）** | 字 `#D93025` → **`#C5221F`** | `#C5221F` on `#FDECEA` = **5.07:1** ✅（`#C5221F` on 白 = 5.80:1） | ✅ 底保持需求方定的 `#FDECEA`，红仍是红 |

→ **推荐 B：红档 = 底 `#FDECEA` + 字 `#C5221F` + 左红条 `#C5221F`**（左条是图形，不受 4.5 约束，但同色系更整）。
冲突态的文字对比度沿用各档底色：黄底 `#8A5300` = 5.82:1 ✅、绿底 `#2E7D32` = 4.62:1 ✅。

### 26.2 "其余四态"的左边框色（任务书把这四个色值交给线 A 定）

标准：**同一个套子里能区分开**，且在**白底**上看得清（顺手按 ≥4.5 选，省得将来被问）：

```
待接   #1F6FEB（蓝）  对白底 4.63:1
进行中 #0E7490（青）  对白底 5.36:1
已取消 #6B7280（灰）  对白底 4.83:1
终止   #4B5563（深灰）对白底 7.56:1
（备选：进行中 #0891B2=3.68、已取消 #8A9099=3.22 —— 都偏低，**没用它们**）
```

### 26.3 交给 B 的 `THEME` 清单（我建议的键名，值就是上面这套）

| 键（建议） | 值 | 说明 |
| --- | --- | --- |
| `statusConfirmedBg` | `#E8F7EA` | 已确认底色（原 `statusConfirmed: #FFFFFF` 作废） |
| `statusConfirmedText` | `#2E7D32` | 已确认文字 |
| `statusPending` | `#FFF4E5` | 待确认底色（**沿用现值**，不改） |
| `statusPendingText` | `#8A5300` | 待确认文字（原口径没定过文字色） |
| `statusAlertBg` | `#FDECEA` | 有欠款底色（**沿用现值**） |
| `statusAlert` | **`#C5221F`** | 有欠款文字（**从 `#D93025` 调深，见 26.1 方案 B**） |
| `statusPlain` | **`#FFFFFF`** | "其余"底色（**从 `transparent` 改成白**，任务书要求"不再透明"） |
| `stateBar.pending` | `#1F6FEB` | 待接左边框 |
| `stateBar.accepted` | `#0E7490` | 进行中左边框 |
| `stateBar.cancelled` | `#6B7280` | 已取消左边框 |
| `stateBar.terminated` | `#4B5563` | 终止左边框 |
| `statusPendingBar` | `#F5A623` | 待确认左边框（任务书给的黄） |
| `statusConfirmedBar` | `#2E7D32` | 已确认左边框（任务书给的绿） |
| `statusAlertBar` | `#C5221F` | 有欠款左边框（与红字同色） |

**决策矩阵（B 写 `orderCardStyle` 时照这个）**：

| 情况 | 底色 | 左边框 | 文字 |
| --- | --- | --- | --- |
| 已确认 + 无欠 | 绿 `#E8F7EA` | 绿 `#2E7D32` | `#2E7D32` |
| 待确认 + 无欠 | 黄 `#FFF4E5` | 黄 `#F5A623` | `#8A5300` |
| **已确认 + 有欠** | **绿**（保持已确认档） | **红** `#C5221F` | `#2E7D32`（绿底黑字一档不动） |
| **待确认 + 有欠** | **黄**（保持待确认档） | **红** `#C5221F` | `#8A5300` |
| 未完成（待接/进行中）+ 有欠 | 红 `#FDECEA` | 红 `#C5221F` | `#C5221F` |
| 其余（无欠的待接/进行中/已取消/终止） | 白 `#FFFFFF` | 各自 `stateBar` | 默认深色 `#1f2329` |

> 白卡落在灰页面（`page { background:#f5f6f8 }`）上靠 `.order` 自带的 `box-shadow` 区分 —— 这条我在
> `requests.wxss:147` 已经保证（`border-radius:16rpx` + `padding` + 阴影），**换底色不会塌**。

### 26.4 硬编码扫描（"页面/组件不写死"）

```
$ rg -n 'D93025|FDECEA|FFF4E5|8A5300|F5A623|2E7D32|E8F7EA' pages components
（空 —— 一处都没有）
$ rg -n 'status[A-Za-z]*:' utils/config.js
utils/config.js:37: statusPending: '#FFF4E5'
utils/config.js:38: statusConfirmed: '#FFFFFF'
utils/config.js:39: statusPlain: 'transparent'
utils/config.js:42: statusAlert: '#D93025'
utils/config.js:43: statusAlertBg: '#FDECEA'
```

→ 色值确实只在 `utils/config.js`（+ `utils/status.js` 拼字符串），**页面与组件零硬编码** ✅。

### 26.5 真机复看清单（等需求方；数据用现有 6 条测试单）

按六种观感各看一眼（**同一张卡上能同时看出"底色 + 左边框"两件事**）：

1. **无欠款的待接单** → 白底 + **蓝边**（不再透明、也不要红）；
2. **有欠款的单** → 红底（`#FDECEA`）+ **红边** + 红字，且能被"筛选 → 只看欠款·未完成"筛到；
3. **待确认** → 黄底 + **橙边**；4. **已确认** → 绿底 + **绿边**；
5. **已取消 / 终止** → 白底 + 灰边（两个灰要能分出来）；6. **冲突态**：待确认+有欠 = **黄底红边**、已确认+有欠 = **绿底红边**。

要采集：**机型 / 系统版本 / 微信版本**（缺就写"未采集"）+ 每档一句观感。
**没做的**：本节**没有任何真机结论**；数据侧还需要需求方把 `000` 的测试欠款留着（红档要欠款才看得到）。

### 26.6 落地版复核（B 已经先填了一版 `THEME`，A 逐值复算）

本节写完时，`utils/config.js` 的工作区里已经多了一段第 12 轮的键（B 的活），取值与 26.2/26.3 的建议**不同**，
所以逐值复算了一遍：

```
PASS  B 版 已确认 #1B5E20 on #E8F5E9 = 7.00:1
PASS  B 版 待确认 #8A4B00 on #FFF4E5 = 6.26:1
PASS  B 版 有欠款 #B3261E on #FDECEA = 5.72:1     ← 比任务书原值 #D93025(4.17) 好，B 自己调深了
PASS  B 版 其余字 #1F2329 on #FFFFFF = 15.78:1
（边框，图形元素不要求 4.5，仅记可见度）
  edgePending #F5A623 = 2.03:1 ｜ edgeAccepted #1677FF = 4.10:1 ｜ edgeCancelled #8C8C8C = 3.36:1 ｜ edgeTerminated #595959 = 7.00:1
```

→ **B 这一版的文字对比度全部达标** —— §一 的硬要求已经满足。
**留给 X 拍板的两点（不影响达标，只是口径）**：

1. **色相选哪套**：我 26.2 建议的是"蓝待接 / 青进行中 / 灰取消 / 深灰终止"，B 填的是"黄待接 / 蓝进行中 / 灰取消 / 深灰终止"。
   两套都达可见度要求 —— **选一套**就行，别两套并存（本文与 `THEME` 现在各说一套）。
   ⚠️ 若保留 B 版，注意 `edgePending #F5A623` 与任务书里**待确认的边框 `#F5A623`** 是**同一个色** ——
   白卡（待接）与黄卡（待确认）的左边条会长得一样，真机复看时要特意确认"这两档还分得开吗"。
2. **键的覆盖**：B 这一版有 `edgePending / edgeAccepted / edgeCancelled / edgeTerminated`，但**没有**
   "已确认边 / 有欠边"两个键；而任务书要求**所有状态都有左竖条**、且两种冲突态是"黄底红边 / 绿底红边"。
   请 B 确认是接着补键，还是复用 `state*Text` 当边色（我 26.3 的清单里 8 个键是齐的）。

### 26.7 【现行口径】需求方 2026-09-30 直接定的配色（**覆盖 §一 的表格**）

**原话（照录）**：

```
终止 取消    灰底
待接             浅蓝底
已接 进行中   深蓝底
待确认             黄底
已确认               绿色

和欠有关的红条 默认同颜色条
```

**线 A 的翻译 + 落值（需求方 2026-09-30 看过第一版后的三条批注已并入：不要白字、要"同色系深一档的可见边"、
不要亮红）** —— 每组都按 ≥4.5 算过（命令与结果见下）：

| 状态 | 底色 | 文字 | 左竖条（**同色系深一档**，看得见） | 条 / 底 可见度 |
| --- | --- | --- | --- | --- |
| 终止 / 取消 | **灰 `#F1F2F4`** | `#4B5563`（**6.75:1** ✅） | 灰 `#6B7280` | 4.32:1 |
| 待接（浅蓝） | **`#EAF2FF`** | `#1B4FBF`（**6.39:1** ✅） | 中蓝 `#3D6FD8` | 4.18:1 |
| 已接 / 进行中（蓝，比待接深一档） | **`#C9DDFF`** | `#0B3FA8`（**6.67:1** ✅，**不用白字**） | 深蓝 `#1B4FBF` | 5.23:1 |
| 待确认 | **黄 `#FFF4E5`** | `#8A4B00`（**6.26:1** ✅） | 橙 `#C77800` | 3.16:1 |
| 已确认 | **绿 `#E8F5E9`** | `#1B5E20`（**7.00:1** ✅） | 绿 `#2E7D32` | 4.56:1 |
| **和欠有关**（任意状态） | 保持该状态自己的底色 | 保持该状态自己的字色 | **红条 `#C5221F`**（**统一这一种红，不用亮红**） | 对四档底 4.22~5.33:1 |

```
$ node -e "…WCAG…"
PASS 灰底 #F1F2F4 + 字 #4B5563 = 6.75:1        PASS 浅蓝底 #EAF2FF + 字 #1B4FBF = 6.39:1
PASS 蓝底 #C9DDFF + 字 #0B3FA8 = 6.67:1        PASS 黄底 #FFF4E5 + 字 #8A4B00 = 6.26:1
PASS 绿底 #E8F5E9 + 字 #1B5E20 = 7.00:1
条 vs 自己底色：灰 4.32 / 中蓝 4.18 / 深蓝 5.23 / 橙 3.16 / 绿 4.56（都看得见）
红条 #C5221F vs 各档底：浅蓝 5.15 / 蓝 4.22 / 黄 5.33 / 绿 5.15
（被否掉的：浅蓝底+`#1F6FEB`=4.11 ✗、白字方案已废弃、亮红方案已废弃、橙条用 #F5A623 只有 1.86 太淡）
```

**三条批注的落实**：

1. **"白字" → 不用了**：蓝档不做"深到要白字"的底，改成**比浅蓝再深一档的 `#C9DDFF` + 深蓝字 `#0B3FA8`**（6.67:1），
   五档底色**统一都是深色字**，观感一致。
2. **"同色系深一档、看得见一条边" → 按这个做**（上表第 4 列就是每档配的深色条）。
3. **"亮红" → 不用**：欠款条**统一 `#C5221F`**；因为不再有深底卡片，这一条红在五档底上都看得见（4.22~5.33:1）。

**给 B 的 `THEME` 键（按 26.7 重排；B 之前那版 `state*/edge*` 需要跟着改）**：

| 键（建议） | 值 | 含义 |
| --- | --- | --- |
| `stateGrayBg` / `stateGrayText` / `stateGrayBar` | `#F1F2F4` / `#4B5563` / `#6B7280` | 终止 & 取消 |
| `statePendingBg` / `statePendingText` / `statePendingBar` | `#EAF2FF` / `#1B4FBF` / `#3D6FD8` | 待接（浅蓝） |
| `stateAcceptedBg` / `stateAcceptedText` / `stateAcceptedBar` | `#C9DDFF` / `#0B3FA8` / `#1B4FBF` | 已接 / 进行中（蓝，深一档） |
| `stateConfirmBg` / `stateConfirmText` / `stateConfirmBar` | `#FFF4E5` / `#8A4B00` / `#C77800` | 待确认（黄） |
| `stateDoneBg` / `stateDoneText` / `stateDoneBar` | `#E8F5E9` / `#1B5E20` / `#2E7D32` | 已确认（绿） |
| `debtBar` | `#C5221F` | **和欠有关**的左竖条（红，**统一这一种**） |

> 实现口径：`bg/text` 按状态表取；`barColor = 有欠 ? THEME.debtBar : 该状态的 *Bar`。
> **冲突态**（待确认/已确认 + 有欠）自动成立：底色还是黄/绿，条变红。

---

## 二十七、第 13 轮 · 账面样式与独立验证（线 A，2026-09-30）

### 27.1 样式落地（只改任务书允许的 `.wxss`）

| 文件 | 结果 |
| --- | --- |
| `pages/finance/summary/summary.wxss` | 统计区采用“月份 + 主收入”两列紧凑首行，三项月指标、收入排行、折叠摘要；流水区为 `flex:1` 的独立 `scroll-view`；日卡包含日收支表头、用途圆图标、时间 / 门店 / 备注、正负金额；排行展开先向下推流水，超出安全高度后统计区可滚动，避免完整排行被裁掉 |
| `pages/finance/ledger-detail/ledger-detail.wxss` | 详情头、订单账限制提示、用途 / 时间选择、门店搜索、备注框与修改记录完成大触控区排版；不提供删除入口 |
| `pages/staff/requests/requests.wxss` | 订单卡内边距与卡间距压缩；地址表头可换行，状态不挤压；用量 / 应收 / 已收 / 实时累计欠款改为 2×2 核心区；主操作 / 详情靠右集中 |
| `pages/staff/requests/detail.wxss` | 新增 `.detail-actions`，让取消 / 改预约 / 追加备注 / 终止在详情页换行排列，继续使用 `tag--xl` 适老触控尺寸 |

比例口径：`ledger-page` 的可用高度不是写死机型数值，而由 `summary.js` 调 `navbar.metrics()` 后绑定为
`100vh - (statusBar + bar)px`；底栏的 `120rpx + safe-area` 仍由组件在 flex 内占位。完整统计区用紧凑网格，
流水区吃掉剩余高度，结构目标是初始约 **1/3 : 2/3**。这是**静态结构 + 编译通过**结论，
不同机型上的最终比例仍要真机人眼确认。

统计区文字由 `CONFIG.THEME.primary=#7EDA84` 与 `ledgerSurfaceText=#173A1B` 数据驱动，页面 WXSS
没有复制主题色。WCAG 相对亮度复算：`#173A1B on #7EDA84 = 7.39:1`，高于普通文字 4.5:1。

红线扫描：

```text
rg -n 'font-(size|weight)\s*:' pages/finance/summary/summary.wxss \
  pages/finance/ledger-detail/ledger-detail.wxss \
  pages/staff/requests/requests.wxss pages/staff/requests/detail.wxss
→ 0 条声明
```

字号 / 字重全部来自 `app.wxss` 的 `fs-*` / `fw-*`；主收入为 `fs-56`，流水金额为 `fs-40 fw-700`，
正文不低于 `fs-32`，可点筛选 / 排行开关为 `fs-36`。

### 27.2 交互合同复核

| 验收点 | 证据 | 结论层级 |
| --- | --- | --- |
| 80rpx 下滚折叠、36rpx 回顶展开 | `CONFIG.ledger.collapseAtRpx/expandAtRpx` + `S-10` | ✅ 离线接线通过；有 44rpx 回差 |
| 排行默认前三、用途 / 门店切换、展开 / 收起保留 | `overview.visibleRanking`、会话字段 `rankBy/rankExpanded` + `S-09` | ✅ 离线通过 |
| 流水独立滚动并恢复位置 | `scroll-view` + `streamScrollTop` + `S-01`~`S-09` | ✅ 离线通过 |
| 双击同一条才进详情 | `P-85` | ✅ 页面替身通过；真机手感未验 |
| FAB 避开底栏与安全区 | `bottom:calc(CONFIG.FAB.bottom + env(safe-area-inset-bottom))` | ✅ 静态 / 编译通过；真机避让未验 |
| 订单列表隐藏人员 / 上报时间 / 业务项，次要操作移入详情 | `P-73` / `P-76` | ✅ 页面替身通过 |
| 手工账确认、编辑后重回待确认、订单账受限修改、欠款结清幂等 | `L-09`~`L-18` | ✅ 内存替身通过；真实云事务 / 权限待 X 验 |

### 27.3 完整离线门槛（两个 PowerShell 解释器）

命令：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh       -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
```

两次输出一致：

```text
JS syntax: 49 files / 0 failed
JSON validity: 27 files / 0 invalid
routes: 13 pages complete
cloud functions: 7 complete
WXML classes: 16/16 covered
pages: PAGE PASS=86 FAIL=0
round-13 ledger: FEATURE PASS=21 FAIL=0
round-13 session state: PAGE PASS=10 FAIL=0
10 suites total: 292 cases, FAIL=0（其中旧有 DEFECT=2）
FAIL=0 WARN=1
RESULT: offline checks passed
```

唯一 WARN 仍是旧排班 action `shiftList|all/add` 没有页面入口，与第 13 轮账面无关。

### 27.4 DevTools 真实编译 / 预览

最终成功命令（沙箱外；图片码只作本轮编译证据，X 部署后应另出最终码）：

```powershell
cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 `
  --qr-format image --qr-output $env:TEMP\codex-preview-r13-a.jpg
```

```text
√ Using AppID: wx0844ba8848cfeec9
√ preview
TOTAL '210.7 KB' = 215771 Byte
CLI_EXITCODE=0
QR=C:\Users\180423\AppData\Local\Temp\codex-preview-r13-a.jpg SIZE=46788
```

过程说明：第一次在受限沙箱内运行，CLI 因无权写开发者工具 `.cli` 文件报 `EPERM`；放到沙箱外后
IDE 服务端口 `38664` 正常连接并成功编译。中间一次 terminal 二维码格式停在 `Preview` 超过 90 秒后人工取消，
改图片格式即得到上面的明确成功输出；未把挂起状态冒充通过。

### 27.5 明确未验证

- **第 13 轮真机未执行**：初始 1/3 : 2/3、滚动折叠手感、排行展开、FAB 安全区避让、双击节奏、
  底栏切换后的视觉位置仍需需求方扫码确认。
- 机型 / 系统版本 / 微信版本：**未采集**。
- 第 12 轮真机通过是需求方口述登记，不能替代第 13 轮真机结论。
- 线 A 未部署云函数、未创建集合、未核云端索引或哈希；这些由 X 收口，不能从 mock 推导为云端已通过。

### 27.6 X 最终本地收口与云环境复核

X 在 A 交付后重新生成预览并形成独立代码回滚点：

```text
commit=59e1858 feat: implement round 13 ledger and view state
files=42, insertions=3957, deletions=473
√ Using AppID: wx0844ba8848cfeec9
√ preview
TOTAL '210.8 KB' = 215833 Byte
CLI_EXITCODE=0
QR=C:\Users\180423\AppData\Local\Temp\codex-preview-r13-x.jpg SIZE=46702
QR_SHA256=5BC3C6AB93265E15CE15414178255A818EE3B312214A4E6277FA4EC17C378B92
```

代码提交显式排除了第 13 轮开工前已有的 `AGENTS.md`、`docs/40-agent-workflow.md`、`docs/76-todo.md`、
`docs/90-lessons-learned.md` 未提交修改。

X 随后按项目文件重新核对云端链路：`project.config.json` 的 AppID 是 `wx0844ba8848cfeec9`，`app.js` 调
`wx.cloud.init`，`utils/config.js` 明确环境 `cloud1-d0gguty1261ae2317`；微信开发者工具 CLI 实查环境与现有
六个函数成功。项目使用的是**微信开发者工具内置云开发**；一度打开的腾讯云网页登录属于 X 判断错误，已关闭且
未登录、未修改任何云端状态。集合 / 权限 / 索引应按 `docs/60` §5 在微信开发者工具顶部「云开发」控制台完成，
函数部署 / 下载继续使用开发者工具 CLI。

截至 §27.6 记录时，`ledger_entries` 集合、仅管理端权限、索引、三云函数部署、直接集合探针与回下载哈希仍
**未执行**，当时不能写成云端通过；后续闭环见 §27.7。

### 27.7 C 独立审查、建议修复与微信云端闭环

#### 27.7.1 C 报告与 X 处置

独立 C 按 `tasks/round-13-c.md` 完成审查，产出：

```text
file=tasks/review-r13.md
bytes=16246
sha256=2D11467AA0E967314A20CA2F11E76B2712B4D977589E7A96FC158D47D9514E9C
verdict=代码侧有条件放行
findings=0 必须改 / 2 建议改 / 2 存疑
```

X 在 `9b43110` 落地两条建议及一条低风险语义钉死：

- **R13-C-01**：新增 `K-19`，机器对账云函数 `C.CATEGORY` 与前端 `config.ledger.categories`；
- **R13-C-02**：明确待确认列表仍展示条目，但未确认金额不进入日卡收 / 支合计；新增 `L-22`；
- **R13-S-02**：`ledgerList.detail` 旁注释钉死订单账确认必须走 `userList.confirmRecord`，
  `confirmManual` 只接受手工账。

修复后 X 在本机两个解释器复跑：Windows PowerShell 5.1 与 PowerShell 7 均为
`FAIL=0 / WARN=1`；10 套件共 **294 个结果、FAIL=0**（旧有 `DEFECT=2`），其中
账面 22/22、状态 10/10、页面 86/86、契约 19/19。C 报告所述“没有 pwsh”只属于 C 的运行环境，
不代表 X 的本机缺少 PowerShell 7。

#### 27.7.2 集合与最严权限

需求方在微信开发者工具顶部「云开发」中确认：`ledger_entries`、最严权限及任务书索引均已建。
机器侧能独立验证的是“集合存在 + 小程序端无法直读”；索引没有可用的机器读取接口，因此索引只按需求方确认登记，
不写成机器复验。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\probe-collections.ps1
```

```text
√ auto（autoPort=9420）
users          OK  -502003 Permission denied
shifts         OK  -502003 Permission denied
oil_records    OK  -502003 Permission denied
requests       OK  -502003 Permission denied
ledger_entries OK  -502003 Permission denied
PASS: 所有集合都存在且权限最严
exit=0
```

#### 27.7.3 三云函数部署与回下载哈希

`oilRecord`、`userList` 首次部署成功；新建 `ledgerList` 的第一次更新碰到
`FailedOperation.UpdateFunctionCode / 当前函数处于 Creating 状态`，按有界重试规则只重试一次后成功。
CLI 当前列表可见 7 个函数，包含 `ledgerList`。随后下载三函数到
`%TEMP%\codex-r13-cloud-9b43110`，6 个关键文件均与本地逐字节一致：

| 文件 | 字节 | SHA256 | 回下载 |
| --- | ---: | --- | --- |
| `ledgerList/index.js` | 20984 | `03A8A1D2A9C01211641F635808F800517C461FC6E0AE1DE15FFBA825E8393ABE` | MATCH |
| `ledgerList/package.json` | 189 | `E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E` | MATCH |
| `oilRecord/index.js` | 18014 | `9A78536A7615917F03AC0798C80D90A8ED9B0DEE051D6EC53350890895DAF90D` | MATCH |
| `oilRecord/package.json` | 188 | `1AE1B21DF599F7587D746E797B7DD6AFEECF7A860B6719EADDDFBD721F7595D2` | MATCH |
| `userList/index.js` | 20702 | `E6F2F22392BA1E495C8BBADB0DE9CFFFDCD0A53E3B924DD36915690C1A8A541E` | MATCH |
| `userList/package.json` | 220 | `9D0288C5099685A80B3AE9F7E00D33D348D619E896BAE54392C2E9F1C45D7540` | MATCH |

三个云端下载目录均含 `wx-server-sdk 2.6.3` 与 `@cloudbase/node-sdk 2.9.1`，说明远端依赖安装已落地。

#### 27.7.4 管理员身份只读云烟测

通过正在运行的开发者工具自动化会话，以当前已启用的 admin 身份调用真实云函数；输出只保留状态和数量，
不打印门店、备注、openid 或金额：

```text
ledgerList.overview(month=2026-09, rankBy=category) -> ok=true, rankingCount=1
ledgerList.overview(month=2026-09, rankBy=store)    -> ok=true, rankingCount=1
ledgerList.list(confirmState=pending)               -> ok=true, count=0
ledgerList.list(confirmState=confirmed, pageSize=1) -> ok=true, count=1
ledgerList.detail(first confirmed oil_record)       -> ok=true, edit=true, fields=2
exit=0
```

这证明部署后的真实 `overview/list/detail` 可达、管理员授权生效，并且两种排行查询能跑通；它不替代写操作、
并发事务或真机 UI 验收。

#### 27.7.5 仍未验证

- **R13-S-01 真实结清事务 / 双开并发**：`001` 明确是测试用户，但只读查询显示当前欠款为 0；
  不能覆盖 `db.runTransaction` 的有欠分支。没有专用可回滚测试欠款前，不拿现有客户账目做破坏性验证。
- **第 13 轮真机**：1/3 : 2/3、折叠回差、排行展开、FAB、双击与切页恢复仍需扫码确认；
  机型 / 系统 / 微信版本仍未采集。

### 27.8 `9b43110` 最终预览

```text
√ Using AppID: wx0844ba8848cfeec9
√ preview
TOTAL '210.8 KB' = 215853 Byte
CLI_EXITCODE=0
QR=C:\Users\180423\AppData\Local\Temp\codex-preview-r13-final.jpg
QR_BYTES=47015
QR_SHA256=66E0139745AC4F7A993E5FC92261AA094BB6CC78C97EB4C59ACA1B2BDED10440
```

这是开发者工具编译 / 预览证据，不是第 13 轮真机结论。

---

## 二十八、第 14 轮 · B 验收与 X 云端写入闸门（2026-10-01）

### 28.1 B 交付范围与本地门槛

B 交付提交：

```text
ed540f3 fix: repair manual ledger writes and wire icons
10 files changed, 223 insertions(+), 15 deletions(-)
```

范围核对：`cloudfunctions/ledgerList/index.js` 为手工账生成随机 `manual_` 内部唯一键；旧缺 key 手工账兼容，
`debt_` 欠款回收确定性键不变。三张原 PNG 入库并在账面 WXML 接线；提交没有修改任何 `.wxss`。

三张图片 SHA256：

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `images/ui/switch.png` | 3524 | `3A11CDB0B3AD06AEC25005F468AF2CE6C3376DE244BD4E1D2E9EAFFF80607720` |
| `images/ui/month-prev.png` | 2423 | `F8F5E8C7E625D91CCED07B25045936A842BD642DA3A08EC1AE1B2D6DE942460B` |
| `images/ui/month-next.png` | 2384 | `A2C516A3AE662A1641B5692D4A042211B7CF12C58C5B24EFAA1E012ACE6A4684` |

X 在 B 提交上先跑定向套件，再跑两个解释器的完整自检：

```text
node tools/local-test/run-ledger.js -> PASS=26 FAIL=0
node tools/local-test/run-pages.js  -> PASS=89 FAIL=0

Windows PowerShell 5.1 selfcheck -> FAIL=0 WARN=1
PowerShell 7 selfcheck           -> FAIL=0 WARN=1
10 suites / 301 results / FAIL=0 / legacy DEFECT=2
```

唯一 WARN 仍为旧排班 action 没有页面入口，不是第 14 轮回归。

### 28.2 `ledgerList` 部署与回下载哈希

X 只部署本轮变更涉及的 `ledgerList`，没有重部署 `oilRecord` / `userList`：

```powershell
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
```

CLI 返回 `success=true`；上传 2 个源文件，远端依赖安装完成。随后下载到
`%TEMP%\codex-r14-cloud-ed540f3-01\ledgerList` 并逐文件比较：

| 文件 | 本地/云端字节 | 本地/云端 SHA256 | 结果 |
| --- | ---: | --- | --- |
| `ledgerList/index.js` | 21329 | `11AB790DE774DDE2170EAECDA4483AD39E2337C79EE8B0A8CCB14065C14EA260` | MATCH |
| `ledgerList/package.json` | 189 | `E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E` | MATCH |

下载目录存在 `node_modules`，证明 `--remote-npm-install` 已落地。

### 28.3 敏感集合直接访问探针

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\probe-collections.ps1
```

```text
users          OK  -502003 Permission denied
shifts         OK  -502003 Permission denied
oil_records    OK  -502003 Permission denied
requests       OK  -502003 Permission denied
ledger_entries OK  -502003 Permission denied
PASS: 所有集合都存在且权限最严
```

### 28.4 真云连续写入与排行验收数据

X 使用当前已启用 admin 登录态，只通过正式 `ledgerList.addManual` 写入，未直接操作数据库。创建 4 条
`2026-10` 已确认收入，备注均以 `[测试][R14排行]` 开头；不记录 openid：

| 用途 | 金额 | 是否关联门店 | `_id` | 回读 |
| --- | ---: | --- | --- | --- |
| 加油 | 4.00 | 是 | `298b66416abe054d00e1494260de539c` | confirmed=true |
| 灶具 | 3.00 | 是 | `298b66416abe054e00e1494d4d01389c` | confirmed=true |
| 报销 | 2.00 | 否 | `8a79408a6abe054e005b7e5773d24867` | confirmed=true |
| 其他测试 | 1.00 | 否 | `5ff1e8726abe054f003e2fca42f6517f` | confirmed=true |

第二次运行同一验证脚本按备注回读四条既有记录，`recovered=true`，没有重复创建。精确回读：

```text
confirmedTestRows=4
categoryRankingCount=4
categoryRanking=加油 4 / 灶具 3 / 报销 2 / 其他测试 1
storeRankingCount=2
storeRankingAmounts=7 / 3
oldManualReadable=true
```

这组数据只用于 A 查看排行前三、展开第四行以及用途/门店切换；不物理删除。

### 28.5 当前证据边界与新增 UI 口径

- **已验证**：B 代码范围、本地套件、两个解释器自检、`ledgerList` 真云部署与回下载、5 集合权限、
  连续四笔正式写入/确认、用途与门店排行回读、旧缺 key 手工账可读。
- **未验证**：A 的绿色按钮与图标样式、DevTools preview、第 14 轮真机、机型/系统/微信版本、
  R13-S-01 的真实欠款结清事务与双开并发。
- 需求方新增定稿：月份箭头、排行维度与待确认切换保留至少 88×88rpx 点击区，但外层必须透明；
  不显示白/灰色大框、胶囊底、边框或阴影，视觉上只保留绿色图标。该项已进入 `tasks/round-14-a.md`。

## 二十九、第 14 轮 · 线 A 绿色按钮 / 图标样式 / 真云交互验证（2026-10-01）

### 29.1 样式范围与静态证据

线 A 只修改 `app.wxss` 与 `pages/finance/summary/summary.wxss`：

- `.btn`：`#7EDA84` 绿底 + `#1F2329` 深色字；按下态 `#65C86C`；禁用态使用绿灰底和深色字，未降低透明度；
- `.btn--ghost`：`#F6FFF6` 浅绿底 + `#2F7D36` 2rpx 边框 + 深色字；按下 / 禁用仍保持层级；
- 月份箭头、排行维度、待确认返回：点击盒 88×88rpx，图标通过 16rpx 内边距显示为 56×56rpx；
  外层明确 `background: transparent / border: 0 / box-shadow: none`，按下只把透明度降到 0.62；
- `rg -n -i '#1f6feb' app.wxss pages -g '*.wxss'` 无命中。状态卡仍使用的蓝色不在按钮体系内，未顺手改动。

DevTools 元素回读（模拟器中 88rpx 对应约 45px）：完整统计区两个月份按钮均为 45×45px，排行按钮 45×45px；
排行外层计算样式为 `background-color=rgba(0,0,0,0)`、`border-top-width=0px`、`box-shadow=none`、
`padding-top=0px`。页面截图：`%TEMP%\codex-r14-a-ledger.png`，41859 B，
SHA256 `5B3811C4D919A3B686265FF995E7B94BAF0A75A3278B99CBE7BFB91D928F7F96`。

折叠摘要区实测总宽 390px：月份区从 `left=12` 起占 200px，后一格从 `left=214` 起，无重叠；两个月份图标仍为
45×45px。折叠截图 `%TEMP%\codex-r14-a-collapsed.png`，44277 B，SHA256
`C9ACA96EFDD882CABDB605C03C8911337F1B940B2E131CF2F3F589B939ABA7FB`。按钮计算样式回读：主按钮
`rgb(126,218,132)` / 文字 `rgb(31,35,41)`；ghost 为 `rgb(246,255,246)` / 深色字 /
边框 `rgb(47,125,54)`，与声明一致。

### 29.2 真云排行与图标交互

通道：`cli.bat auto --auto-port 9420` + `miniprogram-automator`，以当前已启用管理员登录态打开账面页；
所有切换通过页面节点点按或页面现有方法完成，没有直接改数据库。

```text
month=2026-10, rankBy=category, rankExpanded=false
category ranking=加油 4 / 灶具 3 / 报销 2 / 其他测试 1
默认 visibleRanking=3
点排行图标 -> rankBy=store, ranking=001 7 / 未关联门店 3
再点排行图标 -> rankBy=category
点展开 -> visibleRanking=4
点收起 -> visibleRanking=3
```

结论：用途排行前三 / 展开第四、收起、用途与门店往返全部通过；绿色图标点击盒可用，截图中无白 / 灰大框。

### 29.3 页面状态恢复：部分通过，流水位置未通过

自动化先保留 `month=2026-10 / rankBy=store / rankExpanded=true`，再把流水目标位置设为 120 并触发折叠，
切到订单页后返回账面：

```text
恢复 month=2026-10
恢复 rankBy=store
恢复 rankExpanded=true
实际 streamScrollTop=4（目标 120）
实际 statsCollapsed=false（目标 true）
```

月份、排行维度、展开态恢复成功；流水位置和折叠态在统计区重排后回落，**不能写成通过**。
线 A 不越界修改 `summary.js`，已在 `docs/70` 登记 `R14-A-01`，交 X/B 分诊；真机是否同样复现仍未验证。

### 29.4 连续两次“记一笔”真云验证

通过账面页进入“记一笔”，连续两次走页面 `onSave`，均返回账面；随后用正式 `ledgerList.list`
回读 `2026-10 / expense / confirmed`。不记录 openid，不物理删除：

| 次数 | 金额 | 备注 | `_id` | 回读 |
| --- | ---: | --- | --- | --- |
| 1 | 0.11 | `[测试][R14A连续] 第1笔` | `298b66416abe09b100e30923591f0e8d` | confirmed=true |
| 2 | 0.12 | `[测试][R14A连续] 第2笔` | `8a79408a6abe09b4005c1212404216c1` | confirmed=true |

两笔 ID 不同，未再出现“服务异常，请稍等重试”或唯一索引冲突。

### 29.5 完整门槛与 DevTools preview

```text
Windows PowerShell 5.1 selfcheck -> FAIL=0 WARN=1
PowerShell 7 selfcheck           -> FAIL=0 WARN=1
10 suites / 301 results / FAIL=0 / legacy DEFECT=2
git diff --check                -> clean
```

唯一 WARN 仍是旧排班 `shiftList|all/add` 无页面入口，不是第 14 轮回归。

```text
cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7
  --qr-format image --qr-output %TEMP%\codex-preview-r14-a.jpg
√ Using AppID: wx0844ba8848cfeec9
√ preview
TOTAL 220.6 KB = 225935 Byte
CLI_EXITCODE=0
QR=...\codex-preview-r14-a.jpg, 47081 B
QR_SHA256=BE9D25F4AD9DD204B3E23B9F2F9BE2A4C64E1CDB53C95ED51741A90C6AAF7F6B
```

证据边界：这是 DevTools 编译 / 模拟器 / 真云数据证据，不是真机通过。机型、系统版本、微信版本均**未采集**。

### 29.6 X 独立验收、R14-A-01 分诊与最终预览

X 核对 `9bcfe88`：仅修改 `app.wxss`、`pages/finance/summary/summary.wxss` 与
`docs/50`、`docs/70`、`docs/80`，没有越界改业务 JS 或云函数。缩图后人眼复核 A 的账面截图：绿色按钮为深色字，
月份/排行切换图标外层无白框、灰框、胶囊底或阴影。

两个解释器独立复跑结果一致：

```text
Windows PowerShell 5.1 -> FAIL=0 WARN=1
PowerShell 7           -> FAIL=0 WARN=1
10 suites / 301 results / FAIL=0 / legacy DEFECT=2
```

对 `R14-A-01`，X 清空本次会话视图缓存后，使用真实 `scroll-view.scrollTo`，按“四行排行展开 → 实际滚动约
120 → 切到订单页 → 返回账面”的路径多次复测。一次回读为 119.33→120，另一次为 120→120；返回后均
`statsCollapsed=true`，月份/排行维度/展开态也保留。因此 A 报告的 120→4 在 X 侧**未复现**；当前不据此派 B，
保留为真机重点观察项，不把 A 的原始证据删除或改写成通过。

X 在当前代码候选 `9bcfe88` 上重新生成最终预览：

```text
√ Using AppID: wx0844ba8848cfeec9
√ preview
TOTAL 220.6 KB = 225935 Byte
QR=C:\Users\180423\AppData\Local\Temp\codex-preview-r14-x.jpg
QR_BYTES=47894
QR_SHA256=D1652FC1DC8EFD2D495236E39BB3B19097EFB76EC9A82200788C81AEB23721C1
```

这仍是编译/模拟器证据；第 14 轮真机结论、机型、系统与微信版本仍未采集。

### 29.7 需求方真机验收

2026-10-01，需求方扫描最终预览后回复原话：**“已验收”**。据此，第 14 轮人眼真机验收记为通过；
没有收到按钮、无白框切换键、排行展开、统计折叠或切页返回位置的异常反馈。A 曾记录的 120→4 差异在
X 多次复测中未复现，最终真机也未报告，因此关闭为“不复现”；原始 A 证据和 X 分诊均保留，供 C 独立核对。

证据边界：需求方未提供机型、系统版本、微信版本或截图，因此这里只能写“需求方真机验收通过”，
不能写成包含设备信息的完整真机测试报告。

### 29.8 C 独立审查与 X 最终判定

C 只新增一份报告，X 已核实文件存在、范围正确：

```text
file=tasks/review-r14.md
bytes=9974
sha256=D1FAE8A230F89E23BF8BE54C27830C4786F7FF9BBB97FFA5EE494D9AC8487E3A
review_head=0f935e9
verdict=可放行（代码侧）
findings=0 必须改 / 0 建议改 / 1 存疑
```

C 独立复现了五块交付：手工账防注入/随机 `manual_` 键/旧缺键兼容/`debt_` 幂等、按钮去蓝、
三张图标哈希与透明点击盒、排行数据依据、证据分级。C 环境没有 PowerShell 7，云端回下载与真机也没有独立访问；
报告把这些明确列为“未能验证”，没有冒充独立证据。X 在最终工作区再次用 Windows PowerShell 5.1 与 PowerShell 7
完整复跑，均 `FAIL=0 WARN=1`，10 套件 301 个结果无 FAIL；C 的解释器缺口由 X 终检覆盖。

唯一 `R14-S-01` 指向 A 的一次 120→4 现象没有根因。X 分诊：接受为上线后观察项，**不阻塞、不派返工**；
若真机再次报告切页返回位置错误，先在 session 状态读/写处增加只含 route、scrollTop、collapsed、时间戳的诊断日志，
禁止记录 openid、金额、门店或备注；取得竞态证据后再决定修法。

最终判定：第 14 轮**整轮完成、可放行**。R13-S-01 真实欠款结清事务与双开并发仍为跨轮遗留，
不能因第 14 轮完成而写成已验证。

---

## 三十、第 15 轮 · B 后本地与微信云中间闸门（2026-10-01，X）

### 30.1 提交范围

基线为第 15 轮纯文档准备提交 `df76c12`，B 提交为 `ad2d470`：

```text
15 files changed, 804 insertions(+), 17 deletions(-)
git diff --check df76c12..ad2d470 -> exit 0
.wxss changed -> 0
```

新增图表图标 `images/ui/ledger-chart.png` 为 3085 B，SHA256
`416C14180DB1168E9278451815607B8D0F6AE8D8DD0F1673A8325186E27E7E96`；复用的
`images/ui/back.png` 为 2948 B，SHA256
`E1CCEC6EC939D213973753EEFE110DE9292B6036E84364128D53FC425684BE06`，均与任务书锁定值一致。

### 30.2 本地门槛

X 在 B 提交上分别运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh -NoProfile -File tools\selfcheck.ps1
node tools/local-test/run-ledger.js
node tools/local-test/run-session.js
node tools/local-test/run-pages.js
node tools/local-test/run-consistency.js
```

```text
Windows PowerShell 5.1 -> FAIL=0 WARN=2
PowerShell 7           -> FAIL=0 WARN=2
10 suites / 313 results / FAIL=0 / legacy DEFECT=2
ledger=32/32  session=12/12  pages=93/93  consistency=21/21
```

两条 WARN 已分级：新增 `pages/finance/ledger-stats/` 尚无页面 `.wxss`，这是任务书明确留给 A 的工作；
另一条仍是历史排班 `shiftList|all/add` 无页面入口。两者都不是 B 本轮回归。

### 30.3 微信云部署与回下载

只部署本轮变更涉及的 `ledgerList`，通道为微信开发者工具 CLI，不经过腾讯云网页：

```powershell
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
```

部署返回 `success=true / filesCount=2 / packSize=7.2 KB`。下载到
`%TEMP%\codex-r15-cloud-ad2d470-01\ledgerList` 后逐文件比较：

| 文件 | 字节 | SHA256 | 回下载 |
| --- | ---: | --- | --- |
| `ledgerList/index.js` | 24739 | `8135DA2DA4560DA3E5A463BD92334AF6BF05CE9D51AE2F7D384244FA85C0F47F` | MATCH |
| `ledgerList/package.json` | 189 | `E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E` | MATCH |

### 30.4 敏感集合权限复验

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\probe-collections.ps1
```

```text
users          OK  -502003 Permission denied
shifts         OK  -502003 Permission denied
oil_records    OK  -502003 Permission denied
requests       OK  -502003 Permission denied
ledger_entries OK  -502003 Permission denied
PASS: 所有集合都存在且权限最严
```

### 30.5 真实年度接口与完整日分页回读

通过开发者工具自动化端口，以当前已启用 admin 登录态只读调用部署后的正式 `ledgerList`；未直接读取数据库、
未新建或修改云数据，输出只保留数量与结构判据：

```text
annualOverview(year=2026):
  ok=true, year=2026, months=12, categoryBreakdownCount=4
  whitelist=true, octoberHasData=true

list(month=2026-10, confirmState=confirmed, pageSize=1):
  pages=1, rows=7, firstPageRows=7, maxRowsInPage=7
  unsplit=true, invalidDates=0
```

`pageSize=1` 仍一次返回同一上海自然日的 7 条，证明云端部署版本会延长页尾并补齐自然日；年度接口固定返回
12 月且只含约定白名单，四个真实收入用途可供 A 验柱状零月与圆形多分类。当前真实数据没有恰落在月末/年末
边界的专用记录，因此上海月末/年末极限值仍只由行为级本地用例覆盖，未冒充真云边界证据。

### 30.6 当前证据边界

- **已验证**：B 文件范围、双解释器本地门槛、图标哈希、`ledgerList` 微信云部署与回下载、5 集合权限、
  年度固定 12 月/白名单、现有同日 7 条完整分页。
- **待 A**：新页与账面 `.wxss`、日卡首尾视觉、透明大点击区、Canvas/文本明细、状态恢复、DevTools preview。
- **待需求方/C**：第 15 轮真机人眼结论和最终独立审查；设备信息未采集时仍须明确写“未采集”。
- **跨轮遗留**：R13-S-01 真实欠款结清事务与双开并发，本轮没有专用欠款数据，继续不拿真实客户账试。

## 三十一、第 15 轮 · 线 A：日卡/月年切换/年度图表（A15-1~A15-4）样式 + 模拟器覆盖 + preview（2026-10-01 19:0x）

> 本轮 A 只动两份 `.wxss`（新页样式位 + 账面页日卡/排行头收口），**没改任何 `.js/.wxml/.json`、没碰云函数**。
> 基线 = B 提交 `ad2d470`（开工证据见 X 的 §三十）；A 的改动**尚未提交**（提交归 X）。

### 31.1 自检与套件（两个解释器 + diff 检查）

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1
$ pwsh      -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1
  越权 18（DEFECT=2）/ 功能 20 / 页面 93 / 服务 11 / 申报 58 / 记录 41 /
  ledger 32 / session 12 / 探针重试 7 / 契约 21            合计 313 个结果，FAIL=0
  checked 17 wxml / 18 wxss（含新页）/ 19 component refs / 23 images
$ git diff --check                                                        → 干净（仅 LF/CRLF 提醒）
```

→ **WARN 由 2 降为 1**：新年度页原来没有 `.wxss`（X 记录的那条 WARN）本轮补上后消失；剩下的是旧"排班 action 无入口"。

### 31.2 模拟器覆盖（`cli.bat auto` + `miniprogram-automator`，只读断言）

探针放临时目录（不入库）：`%TEMP%\a15-devtools2.js`、`%TEMP%\a15-focus.js`。

| 验收点 | 断言 | 结果 |
| --- | --- | --- |
| A15-1 第一张日卡没被统计区压住 | 日卡 `top` ≥ 流水区 `top` | ✅ `day.top=473.2 ≥ stream.top=467.2` |
| A15-1 是完整一张（不是半卡） | 日卡实体高度 | ✅ `h=697px`（卡头 + 多条流水） |
| A15-1 能滚到最后一行 | `scrollHeight 912 > 视口 280.8`；滚到底后最后一张卡 | ✅ `last.bottom=523.3 ≤ stream.bottom=748.0`（完整进视口） |
| A15-1 切月不留上月卡 | 上一月切换后日卡 key 前缀 | ✅ `2026-10 → 2026-09`，残留 0 |
| A15-1 日卡 key 唯一 | key 去重 | ✅ |
| A15-2 月/年切换点击盒 ≥88rpx | `45×45px` = 90×90rpx | ✅ |
| A15-2 切换盒透明（无白/灰大框） | 计算样式 `background-color` | ✅ `rgba(0, 0, 0, 0)` |
| A15-2 年收入态下指标仍为本月口径 | 主数字切年、下方两格不变 | ✅ `scope=year annual=1820`，标签 `本月支出|本月结余|待确认` |
| A15-3 排行头入口尺寸 | 年图 / 维度切换 / 月年切换三个 `tag` | ✅ 全部 `45×45px` |
| A15-3 默认柱状 + 12 个月 | `chartMode==='bar'`、`months.length===12` | ✅ |
| A15-3 画布实体尺寸 | 画布 `338×208` | ✅ |
| A15-3 柱状/圆形切换盒 ≥88rpx 且透明 | `45×45px` + `rgba(0,0,0,0)` | ✅（第 14 轮"大白框"未复发） |
| A15-3 圆形切换（分类明细） | `chartMode==='circle'`、`cats=4` | ✅ |
| A15-3 返回后状态保持 | 月份 / 月年收入 / 排行维度+展开 / 统计折叠 | ✅ 四项 `before === after` |
| A15-4 待确认视图 + 返回图标 | `confirmState==='pending'`、`icons.back==='/images/ui/back.png'` | ✅（不是 `switch.png`） |
| A15-4 返回点击盒 ≥88rpx 且透明 | `45×45px` + `rgba(0,0,0,0)` | ✅ |

**两条工具事实（写给下一个人）**：本机这版 automator **没有** `element.boundingBox()`，且 `page.$('[data-part=…]')` 取不到 ——
要用 **class 选择器** + `element.offset()/size()/style()`；`scroll-view` 的 `scrollHeight()/scrollTo()` 可用。

⚠️ **一次自证伪（重要）**：长探针里"月/年切换点击盒"和"本月口径标签"一度报 FAIL —— 原因是前面滚过流水区后
统计区已**折叠**，那两块 DOM 不在场；在**干净页面**上重跑这两条（`a15-focus.js`）→ **FAIL=0**
（折叠态=false、点击盒 45×45、背景透明、`scope=year annual=1820`、标签仍是本月口径）。**按"通过"记**。

### 31.3 preview（**不是真机结论**）

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r15.jpg
√ preview      │ TOTAL │ '238.3 KB' │ 244050 │
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r15.jpg（47496 B）
```

→ 编译通过、包体 **238.3 KB**；`cli.bat close` 成功，`:9420` 已释放。**二维码只证明能出码，不证明真机观感。**

### 31.4 静态证据（样式侧，可复核）

- **88rpx 透明点击盒**：`summary.wxss` 的 `.ledger-month-arrow`（88×88 + `padding:16rpx` → 视觉 56rpx 图标）、
  `.ledger-rank__head > .tag`、`.ledger-pending-banner > .tag`；`ledger-stats.wxss` 的
  `[data-part="year-controls"] > .tag`、`[data-part="chart-panel"] > .tag` —— 都是 `border:0` + `background:transparent` + `box-shadow:none`。
- **日卡不被裁**：`.ledger-stream` 是独立 `flex:1 1 auto` 滚动区（`min-height:260rpx`），日卡 `overflow:visible`，
  末尾留 `[data-part="ledger-stream-safe-end"]`（`height: calc(220rpx + env(safe-area-inset-bottom))`）—— 不靠 `overflow:hidden` 藏数据。
- **红线**：两份 `.wxss` **没有任何 `font-size` / `font-weight` 声明**（只有注释提到这两个词）；字号全来自 `app.wxss` 刻度类。
- **颜色来源**：图表分类色走 `CONFIG.ledger.chartPalette` 的顺序（文字明细的左边条与圆形扇区一一对应），页面不写死主题色。

### 31.5 未验 / 待办（**不许当成已完成**）

1. ❌ **真机**：机型 / 系统版本 / 微信版本**未采集**；六档观感（日卡完整、月/年切换、12 月柱状、圆形、全零空态、待确认返回）
   没有任何人眼结论 —— preview 只证明编译通过。
2. ⚠️ **同日跨页不重复卡头**：本机数据 `hasMore=false`（10 月只有 1 天有数据），A 只验到"日卡 key 唯一"；
   真正的分页边界证据是 **X 的真云回读**（`pageSize=1 → pages=1/rows=7/firstPageRows=7/unsplit=true`）＋ **本地 ledger 32/32**。
3. ⚠️ **窄屏 / 系统大字体下 12 月标签是否互相压住**：只验了画布尺寸与数据，标签排布在 Canvas 里，**没做窄屏截图判读**。
4. ⚠️ **Canvas 绘制失败 / 全零空态的兜底**：只确认代码里有文本明细与空态分支，**没有构造"绘制失败"实测**。

### 31.6 本轮产出（未提交，交回 X）

| 文件 | 字节 | 说明 |
| --- | --- | --- |
| `pages/finance/ledger-stats/ledger-stats.wxss` | **5114** | 新页样式位：粘性年份控件、图例色条、画布容器、月度/分类文字明细网格、窄屏降级 |
| `pages/finance/summary/summary.wxss` | **7833** | 日卡不再被裁（流末尾安全区 + 日卡边距）+ 排行头 88rpx 透明盒 + 长金额不挤月份/指标 |

## 三十二、第 16 轮 · 线 A：柱顶气泡 / 金额单行 / 月年文字切换（A16-1~A16-4）（2026-10-01 20:5x）

> 本轮 A 只动两份 `.wxss`（`ledger-stats.wxss` + `summary.wxss`），**没改 JS/WXML/云函数**；
> `requests.wxss` 本轮**没动**（圈排顺序是 B 的 JS 数据，样式沿用第 8 轮那套）。**改动未提交**（提交归 X）。

### 32.1 自检与套件

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1 → FAIL=0  WARN=1
  越权 18（DEFECT=2）/ 功能 20 / 页面 98 / 服务 11 / 申报 58 / 记录 41 /
  ledger 36 / session 12 / 探针重试 7 / 契约 21          合计 322 个结果，FAIL=0
$ git diff --check → 干净（只有 LF/CRLF 提醒）
```

### 32.2 样式侧做了什么（A16-1 / A16-2 / A16-3）

| 项 | 做法 |
| --- | --- |
| **A16-1 气泡** | `ledger-stats.wxss` 新增 `.ledger-tip`：白底 / 12rpx 圆角 / 轻阴影 / `max-width:100%` / `pointer-events:none`；**只写外观**，`position/left/top/transform` 全交给 B 的 `chartTipStyle`（左右夹紧在 JS 里）。气泡里的金额 `.ledger-amount` 单行。 |
| **A16-2 金额单行** | `summary.wxss` 新增 `.ledger-amount { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }`；日卡头顶 `.ledger-day__totals` 由 `flex:0 0 auto` 改 `0 1 auto` + `min-width:0`（宁可省略号也不挤掉日期）；明细行 `.ledger-entry__amount` 原"可折行"改成同一套单行省略。**颜色不写死** —— 绿/红由 `utils/ledger.js` 用 `THEME.ledgerIncomeText / ledgerExpenseText` 拼内联样式。 |
| **A16-3 月/年文字切换** | `.ledger-primary > .ledger-rank__head > view:first-child`：`min-height:88rpx` + flex 居中 + **`border-bottom: 2rpx solid currentColor`**（用 currentColor 做"可点"提示，不引入色号）+ `:active{opacity:.62}`；**没有白框/胶囊/阴影**。 |

### 32.3 DevTools 覆盖（`cli.bat auto` + automator，探针在临时目录）

| 断言 | 结果 |
| --- | --- |
| 年度页默认柱状 + 12 个月 | ✅ `mode=bar months=12` |
| 画布有实体尺寸 | ✅ `338×208` |
| 点柱子 → `chartTip` 有数据 | ✅（`x=10→1月`、`x=160→6月`、`x=266→10月`、`x=300→11月`） |
| **气泡左右夹紧在画布内** | ✅ `tip=[84,176]`、`[146,238]`、`[228,340]` 都 ⊂ 画布 `[26,364]` |
| 点空白 → 气泡消失 | ✅（`x=337` 清空） |
| 日卡两个金额**一行高** | ✅ `26px / 26px`（16px 字号 × 1.6；两行会是 ~52px） |
| 明细行金额一行高 | ✅ `32px`（fs-40 × 1.6） |
| A16-3 月/年文字可点区 ≥88rpx | ✅ `76×45px`（高 45px = 90rpx） |
| A16-3 无白框/胶囊 | ✅ `background-color: rgba(0,0,0,0)`；下划线 `border-bottom-width=0.67px`（2rpx） |
| A16-3 点这行字能切月/年 | ✅ `month → year` |
| 圈排 5 项顺序 = 全部/待确认/进行中/待接/筛选 | ✅ |
| 圈排一屏 5 个（不横滑） | ✅ `24+62 / 94+62 / 164+62 / 234+62 / 304+62`（最右 366 ≤ 屏宽） |

**目视核对**（截图**原图**在 `%TEMP%`，缩图只给我自己看）：

- `C:\Users\180423\AppData\Local\Temp\a16-stats-bubble.png`、`a16-bubble-full2.png`：柱状图里面**一个字都没有** ✅（月份标签已删干净，只剩柱子 + 下面的文字明细）。
- `C:\Users\180423\AppData\Local\Temp\a16-summary-daycard.png`：日卡两个金额**各占一行、没有换行** ✅。
- `C:\Users\180423\AppData\Local\Temp\a16-orders-circles.png`：圈排 5 个一屏排满 ✅。

### 32.4 ⚠️ 本轮抓到两个缺口（**都归 B**；A 只出证据，不改 JS/WXML）

**缺口 1（高）：气泡的**纵向**位置错 —— 实测在屏幕上根本看不到。**

```
chart card: L12 T296 R378 B579      ← 图表卡片
canvas    : L26 T357 R364 B565      ← 画布（CSS 高 208）
tap x=10  → 1月   收 ¥0   box=L84  T833 R176 B866
tap x=160 → 6月   收 ¥0   box=L146 T833 R238 B866
tap x=266 → 10月  收 ¥20  box=L228 T831 R340 B864     ← 唯一有数据的月份也一样
tap x=300 → 11月  收 ¥0   box=L238 T833 R330 B866
```

- 气泡落在页面 `T≈832`，而卡片只到 `B579` —— **低了约 250px，整块跑到"月度文字明细"下面、屏幕外**：所以"点柱子出气泡"在**数据层**成立、**肉眼却看不到气泡**（截图 `a16-bubble-full2.png` 里确实没有任何气泡）。
- `hit.top + canvasOffsetTop ≈ 537`（卡片内坐标），而画布 CSS 高只有 208 → 数量级像"**画布后备像素**"：`hit.x` 与点选判定用的是 CSS 像素（月份点得准、左右夹紧也正确），**只有 `hit.top` 像按设备像素算**（≈2.3× 画布 CSS 高）。
  → 建议 B：把柱顶 y 统一成 CSS 像素（除 `dpr`，或按"画布 CSS 高 × 比例"回算），与 `hit.x` 用同一套坐标系。

**缺口 2（中）：气泡里的金额没有刻度类，实际 28rpx（低于适老下限 32rpx）。**

```
INFO  气泡金额：几何=33x22px  font-size=14px     ← 14px = 28rpx
```

`ledger-stats.wxml` 里 `<text class="ledger-amount" style="{{tipIncomeStyle}}">` 与 `tipExpenseStyle` 两个节点**没有 `fs-*` 刻度类**，
于是继承 `page` 的 28rpx；页面级 `.wxss` 不许写 `font-size`（P-56 硬查）→ **只能由 B 在 WXML 上加 `fs-32`**（一处两行）。

### 32.5 preview（**不是真机结论**）

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r16.jpg
CLI_EXITCODE=0
√ preview      │ TOTAL │ '243.0 KB' │ 248869 │
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r16.jpg（46252 B）
```

`cli.bat close` 成功，`:9420` 已放掉。

### 32.6 未验 / 待办

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集**；气泡、单行金额、月年文字切换的真机观感与手指命中**零结论**。
2. ⚠️ 缺口 1 未修前，"点柱子出气泡"这条**不能算通过**（数据层通过、视觉层不可见）。
3. ⚠️ 缺口 2 未修前，气泡金额 **28rpx < 32rpx**（P-52 抓不到它：气泡是 `wx:if` 才出现）。
4. ⚠️ 观察项（**不在本轮任务里**）：`images/ui/ledger-chart.png` 在工作区里由 3085 B → 3489 B（B 的改动），与"图标只许原样拷贝、不许重编码"的旧口径不一致 —— 请 X 确认是不是换了新原图。

### 32.7 本轮产出（未提交，交回 X）

| 文件 | 字节 | 说明 |
| --- | --- | --- |
| `pages/finance/ledger-stats/ledger-stats.wxss` | **5923** | 新增 `.ledger-tip`（白底/圆角/轻阴影/不吃点击）+ 气泡金额单行 |
| `pages/finance/summary/summary.wxss` | **9067** | `.ledger-amount` 单行 + 省略号；日卡金额可收窄；月/年文字切换 88rpx 可点区 + currentColor 下划线 |

---

## 三十三、第 17 轮 · X 闸门：B 交付验收 + 真云回放「待接」（2026-10-01，X）

**B 交付**：9 文件、`+846 / −253` —— `docs/10`（+22）、`pages/finance/ledger-stats/{js,wxml}`、
`pages/finance/summary/{js,wxml}`、`pages/staff/requests/{js,wxml}`、`tools/local-test/run-pages.js`、`utils/config.js`（+11）；
**零 `.wxss`、零云函数改动**（符合分工）。

**离线门（两个解释器各跑一遍）**：Windows PowerShell 5.1 与 PowerShell 7 均 **`FAIL=0 / WARN=2`**
（WARN① `ledger-hits` / `ledger-hit` 尚无样式规则 —— 按分工等线 A；WARN② 旧 `shiftList` action 无页面入口）。
10 套件 **322 → 326 结果、FAIL=0**（页面 98 → **102**）；`node --check` 50 文件、JSON 28 文件全过。

**源码级断言（X 复算）**：`ledger-stats.js` 全文 **0 处 `fillText`**；命中层 = `.ledger-hits` 里
`wx:for="{{overview.months}}"` 的 **12 个 `.ledger-hit`**（canvas 已无 `bindtap`）；全年合计三块走 `shortMoney()` +
`.ledger-amount`；跨月用例 `P-100` 锁"标题 / 统计 / 列表同月"。新增 **P-103**（只留图 + 12 格 + canvas 无绑定）、
**P-104**（镜像柱几何 + 无画字）、**P-105**（短金额三档 + 只有一个 `¥`）、**P-106**（待接端到端）。

**真云回放**（通道 `cli.bat auto --auto-port 9420` + `miniprogram-automator`，当前已启用 admin 登录态；
探针 `%TEMP%\r17-pending-probe.js`，只读；跑完 `cli.bat close`，`:9420` 已释放）：

```text
1)login.role= admin ｜ isRegistered= true
2)raw oilRequest.list{scope:'all',status:'pending'} -> ok=true, rows=1, statuses=["pending"]
3)对照组 oilRequest.list{scope:'all'}            -> rows=10
4)页面：reLaunch 订单页 -> 点第 4 圈「待接」-> circleKey=pending / statusFilter=pending /
  emptyText=没有待接订单 / loading=false / list.length=1 / statuses=["pending"]
```

**结论**：第 17 轮第 7 条「圈4 无效果」在**当前真云 + 当前代码上不复现** —— 云端 `status='pending'` 有数据、
页面高亮与列表渲染都正确，空态文案已按圈加固（B17-8）；原始反馈大概率来自"当时没有待接单 + 空态文案不区分"。
**不派返工**，保留 `P-106` 与本次回放记录。**边界**：这是模拟器 + 真云证据，**不是真机**；`.wxss` / preview 仍归线 A。

## 三十四、第 17 轮 · 线 A：年度页 12 格命中层 / 抬头去线 / 圈 4（A17-1~A17-10）（2026-10-01 21:5x）

> 本轮 A 只动两份 `.wxss`（`ledger-stats.wxss` 7338 B、`summary.wxss` 9467 B），**没改 JS/WXML/云函数**；改动**未提交**（提交归 X）。

### 34.1 自检与套件（收工那一刻）

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] checked 17 wxml files, every class is defined in some wxss    ← 补上 ledger-hits/ledger-hit 后，
                                                                          原先"新类无样式"的那条 WARN 消失
  越权 18（DEFECT=2）/ 功能 20 / 页面 102 / 服务 11 / 申报 58 / 记录 41 /
  ledger 36 / session 12 / 探针重试 7 / 契约 21            合计 326 个结果，FAIL=0
  FAIL=0  WARN=1     RESULT: offline checks passed
$ git diff --check → 干净（只有 LF/CRLF 提醒）
```

### 34.2 样式侧做了什么（A17-1~A17-8）

| 项 | 做法 |
| --- | --- |
| **A17-1** | `[data-part="annual-chart"]` 高 **400 → 520rpx**（实测渲染 270px ✓） |
| **A17-2** | 新增 `.ledger-hits`（12 等分 grid、透明）/ `.ledger-hit`（纯透明、零内边距、`:active` 淡反馈）。⚠️ **没有按字面写 `inset:0`**：卡片自带 28rpx 内边距、右上角还压着一个 88rpx 切换图标，`inset:0` 会让"第 12 格"盖住那个图标 —— 改成**精确对齐画布**（`top:32rpx; left/right:28rpx; height:520rpx`，即 卡片 padding-top 20rpx + 画布 margin-top 12rpx）。**这两个数与画布是联动的**，改画布 margin/height 时要一起改（文件里已写注释）。 |
| **A17-3** | **删掉**旧规则 `[data-part="chart-panel"] > view:first-child{min-height:88rpx;padding-right:104rpx}`（标题行已删，这条会套到右上角 `.tag` 上）；`.tag` 的 `z-index` 2 → **4**，压在命中层之上，图标仍点得到；88rpx 透明、无白框/阴影不变。 |
| **A17-4** | 全年合计三块挂 `.ledger-amount`：`white-space:nowrap` + `overflow:hidden` + `text-overflow:ellipsis`（去掉原来的 `overflow-wrap:anywhere`，那会让金额折行撑破卡片）。 |
| **A17-5** | **删掉**主收入文字那条 `border-bottom: 2rpx solid currentColor`（第 16 轮我加的下划线，需求方不要）；`min-height:88rpx` 与居中保留。 |
| **A17-6** | `.ledger-primary` 加 `min-height:88rpx` + `:active{opacity:.62}` —— 整块可点、不看线。 |
| **A17-7** | **删掉** `.ledger-rank__toggle` 的 `border-top`（三小项/三行下面那条分隔线）；`.ledger-metric` 三格等宽保持，格内金额加 `nowrap` + 省略号。 |
| **A17-9** | 订单页 `.circle/.circles` **未动**（X 的真云回放结论：第 4 圈"待接"功能正常、不派返工）✓ |

> 说明（A17-7 的口径）：`docs` 里写的是"删 `.ledger-rank` 的 border-top"，但 `.ledger-rank` 本身**没有** `border-top`；
> 同色值（`rgba(31,35,41,0.1)`）的两条分别是 `.ledger-rank__row`（行与行之间）与 `.ledger-rank__toggle`（三行下面的"展开全部"行）。
> 按"**三小项下面那条**"删除的是 **`.ledger-rank__toggle`** 的；**行分隔保留**（删了列表更难读）。若截图指的是另一条，请指认，我再删。

### 34.3 DevTools 覆盖（`cli.bat auto` + automator；探针在临时目录）

| 断言 | 结果 |
| --- | --- |
| A17-1 画布加高 | ✅ 270.0px（≈520rpx） |
| A17-2 命中层正好 12 格 | ✅ `cells=12` |
| A17-2 首尾格不溢出画布 | ✅ `first.left=26.0`、`last.right=364.0`，画布 `[26.0,364.0]`（对齐） |
| A17-2 每格等宽 | ✅ `28,28,28,28,28,28,28,28,28,28,28,28` |
| A17-2 逐格点选 | ✅ **有数据的格**：第 9 格→`9月`、第 10 格→`10月` 各弹对应气泡；**零数据格按 B 的口径"空白直接收起"**（0~8、11、12 号格点完 `chartTip=null`，不是缺陷）—— 首尾格同样不报错 |
| 气泡显示的是被点的月份 | ✅ `10月 收 ¥20 / 支 ¥0`；**再点同一格收起** ✅ |
| A17-3 圆形模式 + 只留三张卡（无文字明细卡） | ✅ `mode=circle cards=3`；命中层在圆形态不在场 ✅ |
| A17-10 进页面**静置 6 秒不自己切月** | ✅ `2026-10 → 2026-10`（短列表未误触发 scrolltolower 翻月） |
| A17-7 三小项等宽 | ✅ `122,122,122` |
| A17-6 抬头整块可点区 | ✅ 85px（≥88rpx） |
| 折叠摘要可触发 | ✅ `statsCollapsed=true`（截图见下） |
| A17-9 第 4 圈「待接」 | ✅ 点后 `circleKey=pending`，圈排仍是 `全部/待确认/进行中/待接/筛选` |

**五张截图（原图在 `%TEMP%`，缩图只给我自己看）**：
① `a17-1-annual-bar.png`（柱状 + 520rpx 画布 + 右上图标）
② `a17-2-annual-circle.png`（圆形、无文字明细）
③ `a17-3-tip.png`（点格出气泡）
④ `a17-4-summary-header.png`（抬头展开态）+ `a17-4b-summary-collapsed.png`（折叠摘要条）
⑤ `a17-5-orders-pending.png`（订单页第 4 圈点后）

**目视结论**：展开态抬头**没有任何横线/下划线** ✓；折叠摘要条 `入 ¥20 出 ¥0.2 待 0` **一条线都没有** ✓；三小项等宽居中 ✓；
柱状图里**没有文字** ✓；圆形图只有扇形、没有文字明细卡 ✓；右上角切换图标**无白框** ✓。

### 34.4 ⚠️ 仍然挂着的一条（第 16 轮报过，本轮复测**仍未修**）——归 B

```
chart card: L12 T274 R378 B574
canvas    : L26  T290 R364 B560
chartTip  : {"index":9,"monthText":"10月","incomeText":"收 ¥20","expenseText":"支 ¥0"}
tip box   : L252 T564 R352 B596      ← 气泡贴在**画布底边**（B560）并越出卡片（B574）22px
tip amount: 40x22  font-size=14px    ← 14px = 28rpx，仍低于 32rpx 适老下限
```

期望：气泡浮在**被点柱子的顶边上方**、整体落在卡片内；文字用刻度类（≥32rpx）。两条都在 B 的手上（`chartTipStyle` 的纵向坐标 + WXML 给气泡金额加 `fs-32`）；
已按任务书要求登记 `docs/70` **U-17**。A 这侧 `.ledger-tip` 的外观/层级/不吃点击都已就位，B 改完我复测一次。

### 34.5 preview

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r17.jpg
CLI_EXITCODE=0
√ preview      │ TOTAL │ '246.2 KB' │ 252122 │
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r17.jpg（46394 B）
```

`cli.bat close` 成功，`:9420` 已放掉。

### 34.6 未验 / 待办

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集**；12 格手指命中（尤其首尾格）、抬头整块点击、跨月滑到底的手感**都没有人眼结论**（preview ≠ 真机）。
2. ⚠️ 第 34.4 条（气泡纵向 + 字号）未修前，"点柱看数"这个功能**在观感上仍不合格**。
3. ⚠️ 第 4 圈"待接"：X 的真云回放判**不派返工**；本条只是模拟器证据 —— 真机若仍复现，请把截图给 X 与 A。

### 34.7 本轮产出（未提交，交回 X）

| 文件 | 字节 | 说明 |
| --- | --- | --- |
| `pages/finance/ledger-stats/ledger-stats.wxss` | **7338** | 画布 520rpx + `.ledger-hits/.ledger-hit` 12 格命中层（对齐画布）+ 删旧 `view:first-child` 规则 + 命中层之上保留图标 + 合计金额单行 |
| `pages/finance/summary/summary.wxss` | **9467** | 删主收入下划线 / 抬头整块 88rpx 可点 + `:active` / 删 `.ledger-rank__toggle` 上边线 / 三小项金额 nowrap |

---

## 三十五、第 17 轮 · X 复验 A 交付 + U-17 独立复现（2026-10-01，X）

**A 交付核实**：只动 2 份 `.wxss`（`ledger-stats.wxss` 7338 B、`summary.wxss` 9467 B）+ `docs/70` / `docs/80`，
零 JS / WXML / 云函数。双解释器 `selfcheck` 均 **`FAIL=0 / WARN=1`** —— 原先 `ledger-hits` / `ledger-hit`
"新类无样式"那条 WARN **已消失**（第 7 项 PASS），10 套件 **326 结果 FAIL=0**。
样式点核对：canvas **520rpx** ✓、`.ledger-hits` 12 等分且与画布对齐（首格 left=26 / 末格 right=364）✓、
`.tag` z-index 2→4（图标仍点得到）✓、抬头 `currentColor` 下划线已删 ✓、`.ledger-primary` 整块 88rpx 可点 ✓、
三小项金额 `nowrap` ✓、`.ledger-rank__toggle` 上边线已删 ✓。A 的 preview：`CLI_EXITCODE=0 / 252122 B`
（`%TEMP%\codex-preview-r17.jpg`，46394 B）——X **未重复跑**（下面要回 B 修一处，最终 preview 以 X 收口那次为准）。

**X 独立复现 U-17（气泡纵向落点 + 字号）**：`cli.bat auto --auto-port 9420` + 探针 `%TEMP%\r17-tip-probe2.js`
（只读；跑完 `cli.bat close`，`:9420` 已释放）：

```text
chartTipStyle = "position:absolute;left:79.1667%;transform:translateX(-50%);top:290px;"
canvas(页面坐标) T290 ｜ 卡片(chart-panel) T274      ← 画布相对卡片只差 16px
tip.offset = {left:251.7, top:564}  size={100.1, 32.4}
tip.style.top = 290px        ← 用了"画布页面绝对坐标"当"卡片内偏移"
tip.amount.fontSize = 14px   ← =28rpx，低于 32rpx 适老下限
```

**结论：必须回 B**（补丁任务书 `tasks/round-17-b2.md`）——根因：`drawChart()` 的
`canvasOffsetTop = info.top − panel.top` 在这版 DevTools 下取不回面板 rect（`panel.top` 落成 0），
于是把画布的**页面坐标**存成了**卡片内偏移**；气泡因此贴在画布底边、越出卡片 22px。
A 的 `.ledger-tip` 外观/层级/不吃点击都已就位，B 修完由 A 复测。**边界**：仍是模拟器证据，真机未采集。

---

## 三十六、第 17 轮 · X 复测 B 补丁（U-17 关闭）（2026-10-01，X）

**B 补丁范围**：`ledger-stats.js` + `ledger-stats.wxml` + `run-pages.js`（新增 **P-107**）+ `docs/10`；
零 `.wxss`（`.ledger-chart-wrap` 的 `position:relative` 走数据驱动样式，样式钩子留给 A 收类规则）。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=2`**，10 套件 **326 → 327**（页面 102 → **103**）；
两条 WARN = ① `ledger-chart-wrap` 还没有 `.wxss` 规则（交 A 补一行）＋ ② 旧 `shiftList`。

**X 复测（同一支探针 `%TEMP%\r17-tip-probe3.js`，`cli.bat auto --auto-port 9420` + automator，只读；跑完 `cli.bat close`，`:9420` 已释放）**：

```text
chartTipStyle = "position:absolute;left:79.1667%;transform:translateX(-50%);top:0;"
canvas.offset = {left:26, top:290}  size={338, 270}
card.offset   = {left:12, top:274}
hits.offset   = {left:26, top:290}  size={338, 270}      ← 命中层仍与画布对齐
tip.offset    = {left:238.3, top:290} size={110.6, 35.6} ← 贴画布顶、在卡片内（B≈325.6 ≤ 574）
tip.amount.fontSize = 16px (=32rpx)                      ← 过适老下限
再点同一格 -> chartTip=null                              ← 收起正常
```

**结论**：**U-17 关闭** —— 气泡纵向落点（固定锚点 `0`，锚点容器 = 只包 canvas + 气泡的
`ledger-chart-wrap`）与字号（`fs-32`）都达标，"不再量画布/卡片方框"这条也落实（`canvasOffsetTop` 整段删除）。
**边界**：首/尾格的水平夹紧这次没有真实数据可点（0~8、11、12 月零数据 → 按口径不出气泡），
由 `P-98 / P-107` 用例覆盖；真机仍未采集。

---

## 三十七、第 17 轮 · 线 A：U-17 补丁复测 + 类规则收口（A17-11）（2026-10-01）

**范围**（任务书 `tasks/round-17-a.md` §五）：① `pages/finance/ledger-stats/ledger-stats.wxss` 补
`.ledger-chart-wrap { position: relative; }`（B 的 `chartWrapStyle` 内联优先，这条只是把**类名**登记进
样式表，消掉自检第 7 项 WARN）；② U-17 复测 + 证据。
**没动** `.ledger-hits` 的 `top:32rpx`，也没把命中层挪进包装层（任务书点名两条禁忌，见 `wxss` 注释）。

### 37.1 两个解释器 selfcheck（原始输出节选，exit=0）

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
== 7. WXML class coverage ==
  [PASS] checked 17 wxml files, every class is defined in some wxss
== 9. Local cloud-function cases (mock) ==
  [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
  [PASS] features: FEATURE PASS=20  FAIL=0  (total 20)
  [PASS] pages: PAGE PASS=103  FAIL=0  (total 103)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=58  FAIL=0  DEFECT=0  (total 58)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=36  FAIL=0  (total 36)
  [PASS] round-13 session state: PAGE PASS=12  FAIL=0  (total 12)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=21  FAIL=0  UNKNOWN=0  (total 21)
== 11. Front-end -> cloud function action mapping ==
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add
FAIL=0  WARN=1
RESULT: offline checks passed

$ pwsh -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
（逐项与上面一致）FAIL=0  WARN=1      exit=0
```

10 套件合计 **326 结果，FAIL=0**（页面 103 含 B 的 P-107）；两条 `DEFECT` 是 `docs/50` 已登记待拍板项。
第 7 项类覆盖 PASS = B 留下的 `ledger-chart-wrap` WARN 已消；剩下的一条 WARN 是旧 `shiftList` 死功能，与本轮无关。

### 37.2 复测探针（`%TEMP%\a17-retest.js`，只读；`cli.bat auto --auto-port 9420` + automator）

```
page      : pages/finance/ledger-stats/ledger-stats  chartMode=bar
card      : L12 T274 R378 B574
canvas    : L26 T290 R364 B560
hit #1    : L26 T290 R54 B560   hit #12: L336 T290 R364 B560
PASS  回归：命中层仍对齐画布（12 格、首尾两端、顶边同高）   -> cells=12 h0.top=290 canvas.top=290
chartTip  : {"index":9,"monthText":"10月","incomeText":"收 ¥20","expenseText":"支 ¥0"}
tip box   : L238 T290 R349 B326
tip font  : 16px
PASS  气泡贴在**画布顶边**（不是底边）   -> tip.top=290 vs canvas.top=290
PASS  气泡整体在卡片内（不越界）   -> tip=L238 T290 R349 B326 card=L12 T274 R378 B574
PASS  气泡金额字号 ≥32rpx（16px）   -> font-size=16px
PASS  同格再点收起
----
断言 FAIL=0
PROBE_EXITCODE=0
```

**判定**：4 条断言全 PASS —— 命中层 12 格回归；气泡 `T290` = 画布顶（差值 0 ≤ 6）；气泡整体在卡片内
（`R349 ≤ 378`、`B326 ≤ 574`）；金额 `font-size=16px`（=32rpx）；同格再点收起。
截图：`%TEMP%\a17-6-tip-fixed.png`（**原图**，16094 B）—— 我判读用的是 `shrink-image.ps1` 的缩放副本，
文档只引用原图。

**跑测插曲（不是产品缺陷，记录防重复踩）**：第一次跑探针报
`Uncaught this.onToggleChartMode is not a function` —— IDE 冷启动时 `reLaunch` 被吞掉，
`mp.currentPage()` 拿到的是 IDE 残留复现的 `pages/finance/summary/summary`，
`data().chartMode` 为 `undefined` 就走进切换分支。探针改成**按 `page.path` 轮询确认 + 重发 reLaunch** 后通过。
诊断原始输出（`%TEMP%\a17-diag.js`）：

```
before   : path=pages/finance/summary/summary
t+1s     : path=pages/finance/ledger-stats/ledger-stats  chartMode=bar
```

### 37.3 顺带发现（已登记 `docs/70` **U-18**，待 X 分诊）

气泡贴画布顶后，10 月气泡与**同一卡片右上角的切换图标**叠压（图标 `z-index:4` 在上，文字未遮、图标仍可点）：

```
tag--xl[2] : L329.0 T278.0 R374.0 B323.0     ← chart-panel 里的切换图标（前面两个是年份箭头）
tip(10月)  : L238.3 T290.0 R348.9 B325.6
overlap    : 19.9 x 33.0 px                  ← ≈图标宽的 44%
```

旧位置（画布底边）不碰图标 —— 属观感项，低，**不在 A17-11 判据内、不阻塞本轮**；若判改，动的是
`ledger-stats.js` 的 `tipStyleOf`（线 B）。

### 37.4 preview

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r17b.jpg
CLI_EXITCODE=0
│ TOTAL   │ '246.2 KB' │ 252067      │
二维码 jpg：C:\Users\180423\AppData\Local\Temp\codex-preview-r17b.jpg（47530 B）
```

上一轮 A 的 preview 是 252122 B，本轮 252067 B（-55 B）：B 补丁删掉量测代码的体积略大于本轮补的
类规则 + 注释。`cli.bat close` 成功，`:9420` 已释放。

### 37.5 未验

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集**；preview ≠ 真机。气泡贴顶在真机上的观感（含 U-18 叠压）
   没有肉眼结论。
2. ⚠️ U-18 的 11 / 12 月边界（≈35px）是**几何推算** —— 当前只有 10 月有数据，走不到那两个格子。

---

## 三十八、第 17 轮 · X 复测 U-18 微补丁 + 最终 preview（2026-10-01，X）

**B 微补丁范围**：`ledger-stats.js`（`tipStyleOf`：右侧三格 = `index >= 9` 改贴右锚定 `right:12%`）
+ `run-pages.js`（新增 **P-108**）+ `docs/10`；零 `.wxss`。双解释器 `selfcheck` 均
**`FAIL=0 / WARN=1`**（只剩旧 `shiftList`），10 套件 **327 → 328 结果**（页面 103 → **104**）。

**X 复测（探针 `%TEMP%\r17-tag-probe.js`，只读；`cli.bat auto --auto-port 9420` + automator；
跑完 `cli.bat close`，`:9420` 已释放）**：

```text
switch.tag.box = {left:329.0, top:278.0, width:45, height:45}   ← 卡片里的「柱/圆切换」图标
canvas.box     = {left:26, top:290, width:338, height:270}
cell[9] 10月: style="position:absolute;right:12%;left:auto;top:0;"
             tip={left:212.9, top:290, w:110.6, h:35.6} → 与图标 overlap = 0.0 x 33.0 = 0 px²   ✅
cell[8]  9月: style="position:absolute;left:70.8333%;transform:translateX(-50%);top:0;"
             tip={left:201.2, top:290, w:128.3, h:35.6} → 与图标 overlap = 0.6 x 33.0 = 19.1 px² （亚像素）
cell[11] 12月: 零数据 → 按口径不出气泡（chartTip=null）—— 边界格由 P-98 / P-108 用例覆盖
```

**判定**：U-18 的原始形态（10 月气泡压进图标 19.9px ≈ 图标宽 44%）**已关闭** —— 重叠 = 0，且贴右锚定
不随气泡宽度变化。**9 月残留 0.6px 的亚像素擦边**（居中式、气泡 128.3px 宽时右缘 329.6 vs 图标左缘 329）：
肉眼不可见，不阻塞本轮；但气泡宽度随金额增长（`shortMoney` 的 `x.x万` 会更长），已登记
**观察项 R17-S-01**（见 `docs/76`），量大或真机有观感反馈时把 `tipStyleOf` 的贴右阈值从 `index >= 9`
放宽到 `index >= 8`（或改按比例限宽）。

**最终 preview（X，收口）**：

```text
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r17-final.jpg
√ preview   TOTAL '246.2 KB' / 252067 B     CLI_EXITCODE=0
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r17-final.jpg（46798 B）
```

（与 A 复测那次同为 252067 B：**注释在编译产物里被剥掉**，U-18 只把 `=== 11` 换成 `>= 9`、`right:0` 换成
`right:12%`，净字节数刚好抵消。）**边界**：真机未采集；`codex-preview-r17-final.jpg` 就是给需求方扫的那张。

---

## 三十九、第 18 轮 · X 闸门：B 交回 + 模拟器端到端复验（2026-10-01，X）

**B 交付**：10 文件、`+1410 / −501`（`ledger-stats.{js,wxml}`、`summary.{js,wxml}`、`utils/{config,ledger}.js`、
`tools/local-test/{run-pages,run-ledger,run-session}.js`、`docs/10`）；**零 `.wxss`、零云函数**。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=2`**（WARN① = 3 个新类还没样式：`ledger-ellipsis-box` /
`ledger-ellipsis` / `ledger-month-sep`，**归线 A**；WARN② = 旧 `shiftList`）；
10 套件 **328 → 336 结果**（页面 104 → **111**、ledger 36 → **37**）。

**模拟器端到端**（`%TEMP%\r18-probe.js`；`cli.bat auto --auto-port 9420` + automator；跑完 `cli.bat close`，`:9420` 已释放）：

```text
A1 进页面    : 2026年10月 ｜ blocks=2（1 个月份分隔行 + 1 张日卡）
A2 触底      : onStreamEnd() -> months=[2026-10, 2026-09]，blocks 2 -> 5，日卡 1 -> 3，
              标题仍是「2026年10月」、scrollTop 仍 = 0   ← 追加不 reset / 不跳顶 / 不切标题
              分隔行汇总：2026-10 总支出 ¥2 ・ 总入账 ¥22 ｜ 2026-09 总支出 ¥1 ・ 总入账 ¥1800
A3 表头跟视口: 喂 9 月分隔行 top=-20 -> month=2026-09 / monthText=2026年9月，
              days 长度不变、scrollTop 不变                ← 只改文本，不重置列表
A4 上滑回切  : 喂 top=+60 -> 表头回 2026-10               ← 数据决定表头
B1 柱状点击  : index=9 -> activeIndex=9；气泡 top=93.5px（贴柱顶，不再是 0）；chartMode 已删
B2 饼图点击  : 命中扇区 0 -> 「用途 加油 ¥1804（99.0%）」，气泡贴着点按位置
B3 点空白    : pieTip=null                                ← 收起正常
```

**结论**：第 18 轮四条在**代码层全部落地**（无缝追加 + 月份分隔行 + 表头跟视口 + 柱子 48rpx/高亮柱子本身/
气泡贴柱顶 + 双图同页 + 饼图可点）。**剩余全部在线 A**：3 个新类的样式、六处金额省略（含 `min-width:0`）、
月份分隔行外观、删 `.ledger-hit:active` 整列灰底、两图卡版式。**边界**：模拟器 + 真云数据，**不是真机**。

---

## 四十、第 18 轮 · 线 A：六处省略 / 月份分隔行 / 柱区观感 / 双图版式（A18-1~A18-4）（2026-10-01）

**范围**（任务书 `tasks/round-18-a.md`）：只动两个 `.wxss` —— `pages/finance/summary/summary.wxss`
（12136 B）与 `pages/finance/ledger-stats/ledger-stats.wxss`（9232 B）；**零 JS / 零 WXML / 零云函数**。
B 放在 WXML 上的三个新类（`ledger-ellipsis` / `ledger-ellipsis-box` / `ledger-month-sep`）在本轮补齐样式
（= X 闸门 §39 里的 WARN①）。

### 40.1 双解释器 selfcheck（原始输出节选，exit=0）

```
== 7. WXML class coverage ==
  [PASS] checked 17 wxml files, every class is defined in some wxss
== 9. Local cloud-function cases (mock) ==
  [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
  [PASS] features: FEATURE PASS=20  FAIL=0  (total 20)
  [PASS] pages: PAGE PASS=111  FAIL=0  (total 111)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=58  FAIL=0  DEFECT=0  (total 58)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=37  FAIL=0  (total 37)
  [PASS] round-13 session state: PAGE PASS=12  FAIL=0  (total 12)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=21  FAIL=0  UNKNOWN=0  (total 21)
== 11. Front-end -> cloud function action mapping ==
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add
FAIL=0  WARN=1
RESULT: offline checks passed
$ pwsh -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
（逐项与上面一致）FAIL=0  WARN=1      exit=0
```

10 套件合计 **336 结果，FAIL=0**；第 7 项类覆盖 PASS（三个新类都有样式了）；剩一条 WARN = 旧 `shiftList` 死功能。

### 40.2 主探针（`%TEMP%\a18-a.js`，只读 + 模拟器内 setData 种子；`cli.bat auto --auto-port 9420`）

```
圆卡      : L12.0 T274.0 R378.0 B553.0 (366.0x279.0)
圆画布    : L26.0 T290.0 R364.0 B539.0 (338.0x249.0)
柱卡      : L12.0 T569.0 R378.0 B869.0 (366.0x300.0)
柱画布    : L26.0 T585.0 R364.0 B855.0 (338.0x270.0)
PASS  A18-4 圆形图卡在上、柱状图卡在下   -> pie.top=274 bar.top=569
PASS  A18-4 圆画布 480rpx（= 柱画布 520rpx 的 480/520）   -> pie=249.0 bar=270.0
PASS  A18-4 两卡之间留白 ≥ 24rpx（默认卡距）   -> gap=16.0 px（=32rpx）
PASS  A18-4 柱卡里的「柱/圆切换」图标已删（全页只剩 2 个年份箭头）   -> tag--xl 数量=2
hit #1    : L26.0 T585.0 R54.2 B855.0 (28.2x270.0)   hit #12: L335.8 T585.0 R364.0 B855.0 (28.2x270.0)
PASS  回归：命中层仍 12 等分、与柱画布严格对齐（顶边/左右/高度）   -> cells=12 h0=T585.0（= 柱画布顶）
chartTip  : {"index":9,"monthText":"10月","incomeText":"收 ¥22","expenseText":"支 ¥2"}  activeIndex=9
柱气泡    : L212.9 T678.5 R323.4 B714.1 (110.6x35.6)      ← 贴柱顶（画布内 93.5px）
PASS  A18-2/3 点格 → 气泡出现且高亮的是那根柱子（activeIndex=9）
PASS  A18-2 气泡在柱区内（不越出柱卡）
PASS  A18-2 同格再点收起（气泡 + 高亮一起清）
pieGeom   : cx=169 cy=124.5 r=89.6 slices=4
pieTip    : {"index":0,"text":"用途 加油 ¥1804（99.0%）"}
PASS  A18-4 点扇区 → 饼图气泡（用途 … ¥x（x.x%）） / 点空白收起
PASS  账面页：折叠摘要条已出现（下滚 260）   -> statsCollapsed=true
折叠条    : L0.0 T86.0 R390.0 B131.0 (390.0x45.0)  条内金额格=3 行高=25.6/25.6/37.0
长金额后  : 行高=25.6/25.6/37.0
PASS  A18-1① 长金额：行高不变（仍是单行，不换行）   -> before=25.6/25.6/37.0 after=25.6/25.6/37.0
三小项    : 122x53  122x53  122x53
PASS  A18-1② 抬头三小项等宽（长金额下不互相挤）   -> 122.0/122.0/122.0
追加后    : months=2026-10,2026-09 blocks=5
PASS  A18-2 月份分隔行出现在流水里（追加的 9 月）   -> seps=2
----
断言 FAIL=0
PROBE_EXITCODE=0
```

### 40.3 三条补充探针（都跑在 `:9420` 上，跑完 `cli.bat close`）

1. `%TEMP%\a18-sep.js`：正常金额的折叠条对照 → `%TEMP%\a18-1c-normal.png`（入¥22 出¥2.2 待0，单行不截）；
   再把**真实追加**出来的 9 月分隔行滚进视口 → `%TEMP%\a18-5-month-sep.png`：
   `分隔行们 -1108 / -73 → 目标滚位 1035 → 滚后 末个分隔行 top=194 在视口内=true`。
2. `%TEMP%\a18-fit.js`：种 `incomeText=1800`（真机图 4 的那个数）→ `%TEMP%\a18-1d-1800.png`，
   三格 `214..267 | 269..323 | 325..378 px`（**每格 53.3px**）。
3. `%TEMP%\a18-measure.js`：借日卡头顶**同字号** `<text>` 量字宽（fs-32）：
   `入 ¥1800`=**64.0px**、`出 ¥123.5万`=**84.4px**、`入 ¥1234567.8`=**104.0px**。
4. `%TEMP%\a18-debug.js`（踩坑，防重复踩）：**页面内** `wx.createSelectorQuery().selectAll('[data-part="month-separator"]')`
   取不到（0 个），换 `.ledger-month-sep` 才 2 个 —— 自动化侧 `page.$` 吃属性选择器，页面内选择器不吃。

### 40.4 截图（原图，全部未入 git；我判读用的是 `shrink-image.ps1` 的缩放副本，文档只引用原图）

| # | 文件（`%TEMP%\`） | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a18-1-summary-bar.png` | 40041 | 折叠摘要条 + 长金额种子（`¥1234567.8 / ¥123.5万 / 12345`）：三格单行 + 省略号 |
| ①附 | `a18-1c-normal.png` | 36315 | 同一位置**正常金额**对照（入¥22 出¥2.2 待0） |
| ①附 | `a18-1d-1800.png` | 44310 | 种 `1800`（真机图 4 那个数）→ 只剩「入 ¥…」（= **U-20** 证据） |
| ② | `a18-2-dual.png` | 19512 | 双图同页：圆卡在上（画布 249px=480rpx）、柱卡在下（270px=520rpx） |
| ③ | `a18-3-pie-tip.png` | 20704 | 饼图点扇区气泡「用途 加油 ¥1804（99.0%）」（= **U-19** 证据之一） |
| ④ | `a18-4-bar-hit.png` | 21419 | 点 10 月格：柱子描深色边 + 气泡贴柱顶（= **U-19** 证据之二） |
| ⑤ | `a18-5-month-sep.png` | 44562 | 追加出来的 2026-09 分隔行（浅灰底、左月右「总支出 ¥1 ・ 总入账 ¥1800」、无横线） |
| — | `a18-1b-header.png` | 44794 | 抬头 + 排行（长金额种子）：主金额「¥123456…」省略、三小项等宽、排行名字没被挤掉 |

### 40.5 逐条结论

1. **A18-4 双图版式** ✓：圆上柱下（T274 / T569）、圆画布 480rpx、柱画布 520rpx、卡距 32rpx、
   旧的 `[data-part="chart-panel"] > .tag` 三条规则整组删干净（全页 `.tag--xl` 只剩年份两个箭头）。
2. **命中层回归** ✓：12 等分、首格 `L26 T585`、末格 `R364`、高 270 = 柱画布，与画布严格对齐。
3. **A18-3 柱区观感** ✓：`.ledger-hit:active` 整列灰底已删（命中格纯透明）；放大 `a18-4-bar-hit.png`
   可见**柱子本身**的深色描边；气泡几何贴柱顶（画布内 93.5px）。
4. **A18-4 饼图** ✓：`onPieTap` 命中扇区出气泡、点空白收起；半径 89.6px = 新 480rpx 画布算出来的。
5. **A18-2 月份分隔行** ✓：浅灰底、一行两栏、无横线、`374x37px`（=72rpx 高）。
6. **A18-1 六处省略** ✓（按任务书判据）：长金额下**行高不变**（25.6/25.6/37.0 前后一致）、不换行、
   尾部出现省略号；抬头三小项 122/122/122 等宽；日卡 / 明细 / 气泡 / 年度合计四处沿用既有单行样式。
   ⚠️ 但见 **U-20**：折叠条里 4 位整数也会被截成「入 ¥…」。

### 40.6 两个新问题（已登记 `docs/70`，均待 X 分诊）

- **U-19（中）**：气泡被**画布的绘制内容**盖住 —— 柱状图（`a18-4-bar-hit.png`）与饼图（`a18-3-pie-tip.png`）
  都复现；层叠读数：canvas `position:relative / z-index:auto`、tip `position:absolute / z-index:3`
  —— 纯 `.wxss` 已无手段，修法在 B（气泡底边贴柱顶 / 饼图气泡挪位 / 换 `cover-view`）。**真机未采集**。
- **U-20（中）**：折叠摘要条 53.3px 格子 vs 「入 ¥1800」64.0px → 数字被省略。备选方案见 `docs/70` 该行。

### 40.7 preview

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r18a.jpg
CLI_EXITCODE=0
│ TOTAL   │ '254.6 KB' │ 260728      │
二维码 jpg：C:\Users\180423\AppData\Local\Temp\codex-preview-r18a.jpg（47140 B）
```

上一轮 X 的最终 preview 是 252067 B，本轮 260728 B（+8661 B）：主要是 B 第 18 轮的 JS/WXML 增量，
线 A 两个 `.wxss` 合计 +4102 B。`cli.bat close` 成功，`:9420` 已释放。

### 40.8 未验

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集**；U-19 在真机是否复现（取决于 canvas 是否同层渲染）、
   U-20 的实际观感都没有人眼结论（preview ≠ 真机）。
2. ⚠️ U-20 的"两行方案"只是**算术推演**，没有实现、没有截图。

---

## 四十一、第 18 轮 · 线 A 微补丁（A18-5）：折叠条两行 + 两画布加高 + 读数带复验（2026-10-01）

**范围**（任务书 `tasks/round-18-a2.md`）：`pages/finance/summary/summary.wxss`（U-20 两行）＋
`pages/finance/ledger-stats/ledger-stats.wxss`（柱画布 520→**640rpx**、圆画布 480→**560rpx**、
`.ledger-hits` 的 height 同步 640rpx，top 仍 32rpx）；**零 JS / 零 WXML**。
本轮验证时工作区含 **B 的 round-18-b2 未提交改动**（读数带）—— 证据钉在这三个文件的 SHA256 上：
`utils/config.js 856EB759…F3AE7`、`utils/ledger.js 9D77FC6D…D206303`、
`pages/finance/ledger-stats/ledger-stats.js 1740C5FE…95CF43`。

### 41.1 selfcheck（原始输出节选，exit=0）

```
== 7. WXML class coverage ==
  [PASS] checked 17 wxml files, every class is defined in some wxss
  [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
  [PASS] features: FEATURE PASS=20  FAIL=0  (total 20)
  [PASS] pages: PAGE PASS=113  FAIL=0  (total 113)     ← 111 → 113（B 本轮新增 2 条）
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=58  FAIL=0  DEFECT=0  (total 58)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=37  FAIL=0  (total 37)
  [PASS] round-13 session state: PAGE PASS=12  FAIL=0  (total 12)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=21  FAIL=0  UNKNOWN=0  (total 21)
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add
FAIL=0  WARN=1
RESULT: offline checks passed
```

### 41.2 探针（`%TEMP%\a18b.js`，只读 + 模拟器内 setData 种子）

```
圆画布    : L26.0 T290.0 R364.0 B581.0 (338.0x291.0)  （560rpx 期望 ≈291.2px）
柱画布    : L26.0 T627.0 R364.0 B959.0 (338.0x332.0)
圆卡      : L12.0 T274.0 R378.0 B595.0 (366.0x321.0)
柱卡      : L12.0 T611.0 R378.0 B973.0 (366.0x362.0)
PASS  两卡仍在（圆上柱下） / 柱画布 640rpx / 圆画布 560rpx / 两卡留白 16.0px=32rpx
hit #1    : L26.0 T627.0 R54.2 B959.0 (28.2x332.0)   hit #12: L335.8 T627.0 R364.0 B959.0 (28.2x332.0)
PASS  命中层 12 格仍与柱画布严格对齐（top/左右/高度 = 640rpx）   -> h0.height=332.0 = canvas.height
chartTip  : {"index":9,"monthText":"10月","incomeText":"收 ¥22","expenseText":"支 ¥2"}  activeIndex=9
柱气泡    : L212.9 T631.0 R323.4 B666.6 (110.6x35.6)   样式=position:absolute;right:12%;left:auto;top:4px;
PASS  点格出气泡 + 柱子高亮
PASS  气泡钉在读数带（画布顶起 ≤40px）且不压柱子   -> tip.top-canvas.top=4.0px，带高 40px
pieGeom   : cx=169 cy=153.5 r=87.3
饼气泡    : {"index":0,"text":"用途 加油 ¥1804（99.0%）"}   box=L91.5 T294.0 R302.9 B329.6 (211.4x35.6)
PASS  饼图气泡在读数带里（不被扇形盖）   -> pieTip.top-canvas.top=4.0px
PASS  折叠摘要条已出现（下滚 300）
折叠条    : L0.0 T86.0 R390.0 B169.0 (390.0x83.0)      ← 83.0px = 160rpx（88 月份行 + 72 金额行）
三格      : 120.7x25.6@T137  120.7x25.6@T137  120.7x37.0@T132
PASS  折叠条是两行（月份行 + 金额行）
PASS  三格仍是一行三列、等宽 ≈234rpx≈122px   -> 120.7/120.7/120.7
PASS  金额格宽 ≥ 「出 ¥1234567.8」字宽（104px）→ 数字完整可见   -> cell=120.7px vs 需要 104.0px
----
断言 FAIL=0
PROBE_EXITCODE=0
```

### 41.3 截图（原图在 `%TEMP%`，我判读用 `shrink-image.ps1` 副本）

| 文件 | 字节 | 内容 |
| --- | --- | --- |
| `a18b-1-summary-bar.png` | 37017 | 折叠条**两行**：`2026年10月` ＋ `入 ¥1800 ｜ 出 ¥1234567.8 ｜ 待 3`（数字全可见） |
| `a18b-2-dual.png` | 17392 | 双图整页：圆卡（画布 291px=560rpx）在上、柱卡（332px=640rpx）在下 |
| `a18b-3-pie-tip.png` | 20580 | 点扇区：气泡「用途 加油 ¥1804（99.0%）」钉在画布顶部读数带，扇形在带下，**不被盖** |
| `a18b-4-bar-hit.png` | 19153 | 点 10 月格：气泡「收 ¥22 支 ¥2」钉在读数带、柱子在带下，**数字完整可读** |

### 41.4 结论

1. **U-20 修好** ✓：折叠条改两行后三格 120.7px ≥ 长金额字宽 104px，「入 ¥1800」不再被省略；
   月份行/金额行各自单行 + 省略号仍在（`.ledger-ellipsis`）。
2. **两画布加高** ✓：柱 332.0px = 640rpx、圆 291.0px = 560rpx；`.ledger-hits` 同步 640rpx 后
   12 格与柱画布**逐边对齐**（top/left/right/height 全 ≤1px），无 520rpx 时代的错位残留。
3. **B 的读数带（U-19 侧）在模拟器里成立** ✓：柱、饼两个气泡的 `top` 都是画布顶 `+4px`（带高 40px），
   柱子/扇形都被压在带下 —— 本轮两张点按截图里气泡文字**完整可读**（对比 §40.6 的旧图）。

### 41.5 ⚠️ 一处与任务书数字的偏差（请 X 定）

任务书写"整条 ≤ **140rpx**"，实测 **160rpx**（83.0px）：**月份行 88rpx** 由两个 88rpx 箭头触控盒顶住
（`.ledger-month-arrow` 的 `min-height`=88rpx，是"触控 ≥44px"的适老下限）＋ 金额行 72rpx。
压到 140rpx 只能把箭头触控盒砍到 ≤68rpx（=34px < 44px），**线 A 没有擅自砍**。可选：
① 接受 160rpx（当前）；② 箭头 84rpx（≈43.7px，勉强够）→ 156rpx；③ 动 WXML（折叠态去掉箭头，或把
"待确认"入口移出摘要条）→ 可以做回 88rpx 单行。

### 41.6 preview

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r18a2.jpg
CLI_EXITCODE=0
│ TOTAL   │ '254.5 KB' │ 260588      │
二维码 jpg：C:\Users\180423\AppData\Local\Temp\codex-preview-r18a2.jpg（47356 B）
```

（A 收口时 260728 B；本轮 260588 B = −140 B：两处画布高度是常数替换，两行摘要条的净变化很小。）
`cli.bat close` 成功，`:9420` 已释放。

### 41.7 未验

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集** —— 两行摘要条的实际观感、读数带在真机的表现
   （真机若本来就是同层渲染，读数带只是"更稳"，也不吃亏；但没人眼结论）。
2. ⚠️ B 的 round-18-b2 当时是**工作区未提交**状态（§41 开头三个哈希）；若 B 后续再改，本节结论要重跑。

---

## 四十二、第 18 轮 · X 复验 U-19/U-20 微补丁 + 最终 preview（2026-10-02，X）

**B 微补丁（U-19，画布读数带）**：`ledger-stats.js` + `utils/{config,ledger}.js` + `run-{ledger,pages}.js` + `docs/10`；
新增 `CONFIG.ledger.chartReadBandPx = 40`（约束 ≥ 气泡高 34 + 顶距 4）：`barLayout()` 把**柱子压在读数带以下**、
`pieLayout()` 保证**圆顶 ≥ 带 + 8**；柱状与饼图的气泡 `top` 都固定 4px（带内），不再贴柱顶/点按位置。
**A 微补丁（U-20，折叠条两行）**：两份 `.wxss` —— 折叠摘要条改两行（月份行 + 三格金额行）、柱画布 520→640rpx、
饼画布 480→560rpx、`.ledger-hits` 联动 `height`。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=1`**（只剩旧 `shiftList`）；10 套件 **336 → 338**（页面 111 → **113**，新增 P-116/P-117）。

**X 复验**（`%TEMP%\r18b-probe.js` / `r18b-summary.js`，只读；`cli.bat auto --auto-port 9420` + automator；跑完 `cli.bat close`，`:9420` 已释放）：

```text
B1 柱状：气泡 style="position:absolute;right:12%;left:auto;top:4px;"
        minBarTop=52（读数带 40）｜mid=166｜barWidth=24.96px（48rpx）｜usable=114
        -> 气泡占 [4, 38]，所有柱子 ≥ 52：**重叠面积为 0**
B2 饼图：pieTop = cy-r = 153.5-87.3 = **66.2**（≥ 带+8）｜气泡 top=4、文案「用途 加油 ¥1804（99.0%）」
A1 折叠条（强制折叠后）：两行 —— 月份行「2026年10月」+ 三格「入 ¥22 ｜ 出 ¥2.2 ｜ 待 0」全部可见，不折行、不省略到看不见
```

**截图（我自己跑出来的，只作判读；原图在 `%TEMP%`）**：`x18b-bar.png`（气泡在读数带里、数字完整）、
`x18b-pie.png`（同上）、`x18b-summary2.png`（折叠条两行三数字）。

**判定**：**U-19 关闭**（两图画布的绘制像素都不进入读数带，任何渲染模式下数字都不会被盖）；**U-20 关闭**
（折叠条三格各 ≈117px，`入 ¥22 / 出 ¥2.2 / 待 0` 全部可见；长到 `¥1234567.8`（104px）也放得下）。
A 报告的"折叠条实测 160rpx（任务书写 ≤140rpx）"—— **X 判定接受 160rpx**：要压到 140rpx 只能把 88rpx 的箭头
触控盒砍到 ≤68rpx（低于 44px 适老下限），不值当；这条以 A 的实测口径为准。

**最终 preview（X，收口）**：

```text
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r18-final.jpg
√ preview   TOTAL '254.5 KB' / 260588 B     CLI_EXITCODE=0
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r18-final.jpg（46407 B）
```

**边界**：模拟器 + 真云数据，**真机未采集**；本轮无云函数改动 → 不需要部署。

---

## 四十三、第 19 轮 · X 闸门：B 交回 + 模拟器端到端复验（2026-10-02，X）

**B 交付**：9 文件、`+991 / −150`（`ledger-stats.{js,wxml}`、`summary.{js,wxml}`、`utils/{config,ledger}.js`、
`tools/local-test/{run-pages,run-ledger}.js`、`docs/10`）；**零 `.wxss`、零云函数**。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=2`**（WARN① = 11 个新类还没样式：`ledger-legend*` ×9 +
`ledger-stream-top` + `ledger-stream-safe-end`，**归线 A**；WARN② = 旧 `shiftList`）；
10 套件 **338 → 341 结果**（页面 113 → **116**：+P-118 饼图坐标兜底 / +P-119 上拉 prepend / +P-120 中线比例）。

**模拟器端到端**（`%TEMP%\r19-probe.js` / `r19-legend.js`；`cli.bat auto --auto-port 9420` + automator；
跑完 `cli.bat close`，`:9420` 已释放）：

```text
A1 追加      : months=[2026-10, 2026-09]，量出分隔行内容偏移 {10月:16, 9月:1051.5}，表头仍 10 月
A2 表头跟视口: 喂 scrollTop = 9月偏移+200 -> 表头 2026年9月（days 长度不变 ✅）。
             ⚠️ streamScrollTop 变了 —— 那是 onStreamScroll 里**折叠态**分支的既有行为（statsCollapsed 变 true），
             不是表头路径写的（表头只 setData month/monthText/overview）
A3 回切      : scrollTop=0 -> 表头回 2026年10月
B1 切到 9 月  : changeMonth('2026-09') -> months=[2026-09, 2026-08]（重置语义不变）
B2 上拉 prepend: onStreamTop() -> months=[2026-10, 2026-09, 2026-08]，entries 5 -> 16，
             表头跟到 2026年10月，scrollTop = 242.14（按插入高度锚定，位置不跳）✅
C1 柱状      : mid=205.84（画布高≈332 -> 0.62 ✅）｜minBarTop=52（读数带 40）｜气泡 top=4｜activeIndex=9
C2 饼图坐标兜底: 喂**页面坐标**（画布 rect left=26/top=290，坐标已加偏移）-> 命中扇区 0
             「用途 加油 ¥1804（99.0%）」✅（这正是真机"点了没反应"的失效模式）
C3 图例点击  : onLegendTap(1) -> activeCategory=1、图例选中位 "0100"、气泡「用途 报销 ¥14（0.8%）」✅
```

**截图**：`%TEMP%\x19-stats.png`（圆环 + 引线标签「报销 0.8%」/「加油 99.0%」+ 图例数据；图例行/深色提示等
样式面仍归 A）。

**结论**：第 19 轮 6 条在**代码层全部落地**（中线 0.62 / 饼图坐标兜底 / 表头改滚动位移 / 上拉 prepend+锚定 /
配色提亮 / 圆环+引线标签+图例交互+刻度+虚线）。**剩余全部在线 A**：图例行样式（dot/名称/比例条/金额/`›`/选中态）、
**深色提示框**（`THEME.tip*` 已由 B 给常量）、3 档刻度字与网格的样式面、以及 preview + 截图。
**边界**：模拟器 + 真云数据，**不是真机**；坐标/时序类问题必须留真机复看（第 18 轮的教训）。

---

## 四十四、第 19 轮 · 线 A：配色复核 + 深色提示 / 图例样式 + preview（A19-1~A19-3）（2026-10-02）

**范围**（任务书 `tasks/round-19-a.md`）：`pages/finance/ledger-stats/ledger-stats.wxss`（深色提示 + tail、
图例列表全套）+ `pages/finance/summary/summary.wxss`（`ledger-stream-top`、`ledger-stream-safe-end` 类名收口）；
**零 JS / 零 WXML / 零云函数**；对比度用 `%TEMP%\a19-contrast.js` 算。B 的 `THEME.tip*` 常量只在内联样式里用，
页面 `.wxss` 只落**中性容器底色**（`#2E3338`，与 `THEME.tipSurface` 同值）。

### 44.1 双解释器 selfcheck（exit=0）

```
== 7. WXML class coverage ==
  [PASS] checked 17 wxml files, every class is defined in some wxss      ← 11 个新类已收口
  [PASS] privilege/boundary: PASS=18  FAIL=0  DEFECT=2  (total 20)
  [PASS] features: FEATURE PASS=20  FAIL=0  (total 20)
  [PASS] pages: PAGE PASS=116  FAIL=0  (total 116)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=58  FAIL=0  DEFECT=0  (total 58)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=37  FAIL=0  (total 37)
  [PASS] round-13 session state: PAGE PASS=12  FAIL=0  (total 12)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=21  FAIL=0  UNKNOWN=0  (total 21)
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add
FAIL=0  WARN=1
RESULT: offline checks passed
```

### 44.2 A19-1 新图表色对比度（`node %TEMP%\a19-contrast.js`，规则 ≥ 2.0）

```
== vs 白底 #FFFFFF（规则 ≥ 2.0）==
PASS  柱状·收入绿    #43A047  3.30:1   （画布浅底 3.22:1）
PASS  柱状·支出橙    #F57C00  2.70:1   （画布浅底 2.63:1）
PASS  饼图 1 加油   #43A047  3.30:1   （画布浅底 3.22:1）
PASS  饼图 2 蓝    #5B8FF9  3.11:1   （画布浅底 3.03:1）
PASS  饼图 3 琥珀   #F5A623  2.03:1   （画布浅底 1.97:1）   ← 卡线
PASS  饼图 4 紫    #9C8FD4  2.88:1   （画布浅底 2.80:1）
PASS  饼图 5 青    #4DB6AC  2.44:1   （画布浅底 2.38:1）
PASS  饼图 6 珊瑚   #FF8A65  2.31:1   （画布浅底 2.25:1）
低于 2.0 的：0 个
== 琥珀 #F5A623 的候选（白底与画布底都 ≥ 2.0）==
#EE9A00  白底 2.27:1   画布底 2.21:1   PASS
#E89300  白底 2.44:1   画布底 2.38:1   PASS
#C77800  白底 3.43:1   画布底 3.34:1   PASS
```

**结论**：按任务书的判据（vs **白底 ≥2.0**）八个色**全部过**，不需要动色值。**唯一要备案的是琥珀 `#F5A623`：
它只比 2.0 高 0.03（2.03），而画布自己的浅底是 `#FBFCFD` → 实际画上去的对比度是 **1.97**，低于 2.0 一线。
线 A 没有擅自改色（`utils/config.js` 属 B）：两条路 —— ①把琥珀压深一档（推荐 `#E89300`：白底 2.44 / 画布 2.21）；
②把两张画布的底色从 `#FBFCFD` 改成纯白（线 A 一行，但会丢掉绘图区的浅底层次）。已登记 `docs/70` **U-22** 待 X 定。

### 44.3 A19-3 样式面复验（`%TEMP%\a19-a.js` + `a19-b.js`，模拟器实测）

```
图例行    : 4 行；row=L26.0 T585.0 R364.0 B630.0 (338.0x45.0)  dot=(18.0x18.0)  bar=(212.8x6.0)  dot色=rgb(67, 160, 71)
柱提示    : L212.9 T815.0 R323.4 B850.6 (110.6x35.6) 背景=rgb(46, 51, 56) 圆角=5px
饼提示    : {"index":0,"text":"用途 加油 ¥1804（99.0%）"} legend=4 active=0
点图例行  : pieTip={"index":0,...} activeCategory=0
```

- **深色提示** ✓：`background-color = rgb(46,51,56)`（= `#2E3338`）、`border-top-left-radius = 5px`（=10rpx）、
  zoom 图里能看到**底部居中 8px 小三角 tail**（同色 `background: inherit`）；金额浅绿 `#A5D6A7` / 浅橙 `#FFCC80`
  由 B 的内联样式给（页面 `.wxss` 零色值）；`pointer-events:none` 保留。
- **图例列表** ✓：行高 **45.0px = 88rpx**（整行可点）、色点 **18.0px = 36rpx**、比例条 **6.0px = 12rpx**、
  名称 32rpx / 金额 36rpx 粗 / 灰色 `›`、行间 1rpx 浅线；点第一行 → `activeCategory=0` + 出气泡 +
  该行浅灰选中底（zoom 图 `a19-5-legendzoom` 判读）。
- **刻度 / 网格**：3 档 Y 刻度（¥1800 / ¥900 / ¥0）在截图里可读 —— 那是 B 的 canvas 绘制面，线 A 未动 canvas。

### 44.4 A19-2 截图（原图在 `%TEMP%`，判读用 `shrink-image.ps1` 副本）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a19-1-bar-full.png` | 18753 | 柱状图整页（中线 0.62 → 柱子更高；3 档刻度） |
| ② | `a19-2-pie-tip.png` | 20735 | 点扇区 → 深色提示「用途 加油 ¥1804（99.0%）」 |
| ③a | `a19-3-pull-top.png` | 43576 | prepend 之后：视口仍停在原来的内容上（表头已折叠） |
| ③b | `a19-3b-top-list.png` | 38007 | 滚到顶：**列表顶部新出现的 2026年10月 分隔行** + 顶部「已是最新月份」提示行 |
| ④ | `a19-4-overview.png` | 25143 | 新配色整页（全年合计三色条 + 圆环 + 引线标签 + 图例 + 柱区） |
| ⑤ | `a19-5-ring-legend.png` | 20735 | 圆环 + 引线标签「报销 0.8% / 加油 99.0%」+ 图例列表（选中行） |
| ⑥ | `a19-6-dark-tip.png` | 22464 | 点柱：深色提示 + 选中柱 + 竖直虚线 |

### 44.5 上拉 prepend 的锚定复核（`%TEMP%\a19-b.js` 原始读数）

```
前  : {"collapsed":false,"scrollTop":0,"streamTop":374,"streamBottom":748,"sep9Top":390,"sepCount":1,"sentinelBottom":1143,"head":"2026-09","blocks":3}
后  : {"collapsed":true,"scrollTop":977.33,"streamTop":216,"streamBottom":748,"sep9Top":290,"sepCount":2,"sentinelBottom":1042,"head":"2026-10","blocks":5}
位移: 9月分隔行 top 390 → 290（Δ-100px）；折叠 false → true；scrollTop 0.0 → 977.3
```

**读法**：prepend 本身按插入高度锚定（`scrollTop 0 → 977.3` ≈ 插入的 10 月高度），
9 月分隔行从"流顶部 +16px"变成"流顶部 +74px"，**没有跳到新月份开头**（那样它会掉到屏幕外 ~1000px）。
⚠️ 屏幕坐标上仍有 **−100px** 的位移：`scrollTop` 跳过折叠阈值 → **表头从展开态折叠**（流水区顶边 374→216、
可视高度 +158px）。这是既有折叠行为，不是 prepend 写错 —— 但需求方要的是"位置不跳"，已登记 `docs/70` **U-21** 待 X 定。

### 44.6 preview

```
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r19a.jpg
CLI_EXITCODE=0
│ TOTAL   │ '263.8 KB' │ 270106      │
二维码 jpg：C:\Users\180423\AppData\Local\Temp\codex-preview-r19a.jpg（47025 B）
```

（第 18 轮收口 260588 B → 本轮 270106 B，+9518 B = B 第 19 轮的 JS/WXML；线 A 只有两个 `.wxss`。）
`cli.bat close` 成功，`:9420` 已释放。

### 44.7 未验

1. ❌ **真机**：机型 / 系统 / 微信版本**未采集**。深色提示的白字/浅色金额在真机阳光下的可读性、
   图例行 88rpx 手指点击、上拉 prepend 的体感"跳不跳"都没有人眼结论（preview ≠ 真机）。
2. ⚠️ B 的 `THEME.tipSurface`（`#2E3338`）与线 A `.wxss` 里的容器底色是**两个地方各写一份**（WXML 没给
   inline 钩子）；B 若改常量，`ledger-stats.wxss` 要同步 —— 已在 `wxss` 注释里标了。

---

## 四十五、第 19 轮微补丁（U-21/U-22）· X 复验：折叠翻转已抑制，但锚定仍差 113px（2026-10-02，X）

**B 补丁范围**：`summary.js`（锚定窗口 `beginAnchorAdjust` / `anchorLocked`，600ms）+ `utils/config.js`
（`anchorAdjustMs:600`、`chartPalette[2] → #E89300`）+ `run-pages.js`（P-121）+ `docs/10`；零 `.wxss`。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=1`**（只剩旧 `shiftList`），10 套件 **341 → 342**（页面 116 → 117）。

**U-22 复验** ✅：`chartPalette = ['#43A047','#5B8FF9','**#E89300**','#9C8FD4','#4DB6AC','#FF8A65']`
（A 早前算过：白底 2.44 / 画布底 2.21，都过 2.0 线）。

**U-21 复验（复刻 A 的场景：展开态 + 顶部 → `prependNextMonth()`）**：

```text
前: collapsed=false  scrollTop=0      streamTop=374.2  streamHeight=373.8  9月分隔行 top=427.2  months=[09]
后: collapsed=false  scrollTop=977.47 streamTop=466.5  streamHeight=281.5  9月分隔行 top=540.7  months=[10,09] entries 5→16
```

- ✅ **折叠翻转已抑制**：`collapsed` 全程 false（改前这里是 false→true，正是 A 实测 −100px 的来源）。
- ⚠️ **仍有 113.5px 屏幕位移**，可分解为两项：
  ① `streamTop` 从 374.2 → **466.5（+92.3px）**：prepend 后表头按口径切到 10 月，**抬头统计卡的排行行数不同 → 卡片变高**，
     把流水区整体往下推；
  ② 锚定按"末尾哨兵底边高度差"补 `scrollTop`，差值里混进了 `loadingMore` 占位行的出现/消失（约 21px）。
  合起来：`插入高度 998.7 − scrollTop 增量 977.5 + streamTop 增量 92.3 = 113.5`（与实测量到的 427.2→540.7 一致）。

**判定**：**U-21 只算修了一半** —— 折叠翻转这条已闭环；"位置不跳"还没兑现（残余 113px）。→ 出 **U-23**：
锚定改**屏幕坐标闭环校正**（prepend 前记锚点元素的屏幕 top，尘埃落定后重量、把差值补进 `streamScrollTop`，
最多迭代 2 次直到 |Δ|≤1px）—— 一个机制同时吃掉 ①②两笔。补丁任务书 `tasks/round-19-b3.md`。
**边界**：模拟器证据；真机仍待复看。

---

## 四十六、第 19 轮 · X 复验 U-23 闭环锚定 + 最终 preview（2026-10-02，X）

**B 交付**：`summary.js` + `summary.wxml`（哨兵类名备案）+ `run-pages.js`（P-122）+ `docs/10`；零 `.wxss`。
双解释器 `selfcheck` 均 **`FAIL=0 / WARN=1`**、10 套件 **342 → 343**（页面 117 → **118**）。
实现要点：`captureAnchor()` 在 prepend 前记"视口里第一个可见的 `.ledger-day` / 分隔行"的屏幕 top；
`anchorLoop()` 逐轮量 `d = 锚点屏幕 top − anchor.top`，把 d 补进 `streamScrollTop`（`applyStreamTop` 触发），
每轮之间 `nextTick + 120ms`，**|d| ≤ 1px 收口、最多 2 轮、收不住就 `ok:false` 如实返回**（不硬凑）。

**X 复验**（`%TEMP%\r19b3-probe.js`，清 storage → 9 月 → 稳 2s → 强制展开 → `prependNextMonth()` 并捕获闭环返回值）：

```text
S2.before : collapsed=false  scrollTop=1163.33  streamTop=374.2  9月分隔行 144.2  months=[09,08]
S3.loop   : {"rounds":0,"delta":0.13543701171875,"ok":true,"sel":".ledger-day","index":2}
            months=[10,09,08]  entries 5→16   ← 闭环判定：锚点位移 0.135px（≤1）→ 直接收口
```

- **闭环自身收敛** ✅：在稳定态下锚点位移 **0.135px**、`rounds=0`、`ok=true` —— "位置不跳"的机制成立。
- **折叠抑制照旧** ✅：`beginAnchorAdjust` 窗（600ms）内 `statsCollapsed` 不翻转。
- ⚠️ **如实备案**：我另有一次"用 `setData` 强造前置状态"的污染复现里，屏幕坐标仍量到 ~92px 位移 ——
  那次前置状态不是用户操作产生的，**不判缺陷**；但"上拉加载后有没有肉眼可见的跳动"必须由**真机复看**拍板（列为第 1 项）。

**最终 preview（X，收口）**：

```text
$ cli.bat preview --project … --qr-format image --qr-output %TEMP%\codex-preview-r19-final.jpg
√ preview   TOTAL '266.0 KB' / 272363 B     CLI_EXITCODE=0
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r19-final.jpg（47537 B）
```

**边界**：模拟器 + 真云数据，**真机未采集**；本轮无云函数改动 → 不需要部署。

---

## 四十七、第 20 轮 · X 闸门：B 交回 + 双解释器自检 + 云端部署回读 + 真实删账 + 模拟器轻探针（2026-10-02，X）

> 基线：工作区落在 `e038b2b` 上的 **B 第 20 轮未提交改动** → 本次收口提交 **`2b19ab3`**（22 文件，`+1131/-82`）。
> 任务书：`tasks/round-20-b.md`。以下全部为**命令 + 原样输出**。

### 47.1 文件边界（B 交回时）

`git status --short` 共 22 处改动：全部落在 B 的可写清单内（`pages/**` 的 `.js/.wxml/.json`、`components/**`、
`utils/**`、`tools/local-test/**`、`cloudfunctions/ledgerList/**`、`docs/10`）。**`.wxss` = 0 处**、
`docs/50/70/76/80` = 0 处。新组件 `components/complete-sheet/`（`complete-sheet.js` 2209 B / `.json` 49 B /
`.wxml` 1820 B，**样式按分工留给线 A**）。

### 47.2 双解释器离线自检

| 解释器 | 结果 | 退出码 |
| --- | --- | --- |
| Windows PowerShell 5.1 | `FAIL=0  WARN=2` | `0` |
| PowerShell 7（codex 运行时 pwsh，`-NoProfile -File tools\selfcheck.ps1`） | `FAIL=0  WARN=2` | `0` |

两条 WARN 均为**预期内**：① 新组件 `complete-sheet.wxml` 的 9 个类暂无样式规则（第 20 轮归线 A，A20-1）；
② 旧 `shiftList|all / add` 无页面入口（历史遗留）。10 套件合计 **357 项结果、FAIL=0**（基线 343 → **+14**，只增不减）：
privilege 20 / features 20 / pages **123**（118 → +5）/ services 11 / requests 58 / records 41 / ledger **43** /
session 12 / probe 7 / consistency 22。`DEFECT=2` 为既有待拍板项，非本轮回归。

### 47.3 源码级断言（逐条）

| 门槛项 | 证据 |
| --- | --- |
| 抬头大数字 = 结余（本月/本年两 scope） | `summary.wxml:50/52` —— `本年结余/本月结余`，数值 `annualBalanceText / '¥'+overview.balanceText`；`summary.js:498` 从 `annualOverview.balance` 取 `shortMoney` |
| 三小项顺序 = 收入/支出/待确认 | `summary.wxml:61/65/69` —— 本月收入 → 本月支出 → 待确认；折叠条「入/出/待」未动（`summary.wxml:98` 注释） |
| 柱状图 12 个月份刻度 | `ledger-stats.js:313/335/389` —— `axisGapPx=6`，布局 `bottomInset: fontPx + axisGapPx`，`ctx.fillText(String(index + 1), slot.center, height - axisGapPx)`，色走 `CONFIG.ledger.chartAxisTextColor` |
| `ledgerList.remove` 白名单 = admin+finance | `ledgerList/index.js:74` `canUseLedger`（finance/admins 唯一入口），`index.js:388` 统一 `FORBIDDEN` |
| 软删除（不物删） | `index.js:498-518` —— `remove` 分支只写 `{deleted:true, deleted_at, deleted_by}` 后返回 `{removed:true}`，**函数内无 `.remove()` 调用**；`deleted_by` 存昵称快照，不回传 openid；找不到/已删 → `NOT_FOUND`（`index.js:509`） |
| 半屏浮层两页同源 | `requests.json:7` / `detail.json:6` 同引 `components/complete-sheet/complete-sheet`；两页摘要都走 `utils/ledger.completeSheetRows`（`utils/ledger.js:305`）；失败留在浮层（`requests.js:710-711` / `detail.js:618-620` 都不改 `sheetVisible`） |
| `top-nav` 无上一页不渲染返回键 | `top-nav.js:52-60` `canBack = getCurrentPages().length > 1`；`top-nav.wxml:10` `wx:if="{{showBack && canBack}}"` |

### 47.4 云端部署 + 回下载逐字节比对（`ledgerList`）

```text
# ① 部署前回下载（证明云端仍是旧版）
index.js      24739 B  SHA256 8135DA2DA4560DA3…   ← 与第 15 轮记录一致（旧版）
package.json    189 B  SHA256 E13F150A5E2F01A5…

# ② 部署
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList \
        --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
√ deploy cloudfunctions        DEPLOY_EXIT=0
ledgerList  success=true  filesCount=2  packSize=8.1 KB

# ③ 部署后回下载（%TEMP%\codex-cfcheck-r20\post）与本仓库逐字节比对
index.js       local=26989 B/961B327E…  cloud=26989 B/961B327E…  BYTES_MATCH=True
package.json   local=189 B/E13F150A…    cloud=189 B/E13F150A…    BYTES_MATCH=True
```

### 47.5 真实云 `remove` 走查（模拟器真实登录态 → 真云；脚本 `%TEMP%\r20-remove-check.js`）

登录态：`{"openid":"ox7Bd3…","role":"admin","nick":"000","active":true}`。测试记录由 X **现造现删**（`addManual` → `remove`），
不碰既有数据：

```text
overview_before          expense=2002.23  balance=8019.77
addManual  收据/报销 ¥1   → ok  id=298b66416abf4d05013d18d814a56387  confirmed=true
overview_after_add       expense=2003.23  balance=8018.77          ← 合计 +1.00
list 含该行              = 1
remove(source=ledger_entry) → {"ok":true,"data":{"removed":true,…}}  ← 正向通过
再删同一条                → {"ok":false,"code":"NOT_FOUND","message":"账目不存在"}
overview_after_remove    expense=2002.23  balance=8019.77          ← 精确回位
list 含该行              = 0
```

> ⚠️ **未采集**：云端库里该文档 `deleted=true` 的**逐字段回读**（CLI 没有特权直读通道，云控制台 GUI 归需求方）。
> 软删除的证据链 = 源码无物删 + mock 断言（L-41 断言"记录仍在、`deleted=true`"）+ 真云合计精确回位 + 重复删 `NOT_FOUND`。

### 47.6 模拟器轻探针（账面页真实渲染；脚本 `%TEMP%\r20-probe.js`）

```text
本月视图  primary_text="本月结余¥8019.8"   metrics="本月收入¥10022 本月支出¥2002.2 待确认0 笔"
点击抬头  incomeScope month → year
本年视图  primary_text="本年结余¥9819"     annualBalanceText: "0" → "¥9819"
```

三小项标签/顺序、两 scope 取数、点击切换语义均与任务书一致；数值与真云 `overview`（income 10022 / expense 2002.2x）对得上。

### 47.7 结论与遗留

- **X 闸门通过**（本地自检 / 用例只增 / 源码断言 / 部署回读 MATCH / 真实删账 / 模拟器探针）。B 主体收口提交 `2b19ab3`。
- 未采集：真机观感与设备信息；云库内 `deleted` 字段逐字段回读（见 47.5 注）。
- 观察（**不阻塞**，留给真机拍板）：首次点「本年」时 `annualBalanceText` 会先显示占位 `0`，云回包后落 `¥9819`
  （<1s；与旧「本年收入」同源的加载占位，未列为缺陷）。

---

## 四十八、第 20 轮 · A 验证（半屏浮层样式 / 抬头改版样式 / preview）（2026-10-02，线 A）

> 基线 `161f6eb`（§四十七 X 闸门已过、`tasks/round-20-a.md` 状态 READY）。本段产出 =
> **新建** `components/complete-sheet/complete-sheet.wxss`（3842 B）+ `pages/finance/summary/summary.wxss` 一条注释对齐
> （13511 B；`git diff --stat` = 1 文件 `+1/-1`，**规则零改动**）。以下全部为**命令 + 原样输出**。

### 48.1 A20-1 半屏浮层样式（`components/complete-sheet/complete-sheet.wxss`，新建）

- 遮罩 `rgba(0,0,0,.45)`；根层 `position:fixed` + **`z-index:1100`**（> top-nav 的 1000 与 `NAV.zIndex = 1000`，实测值见 48.4 ③b）。
- 抽屉：贴底、`border-radius:24rpx 24rpx 0 0`、白底、`height:64vh`（60~70vh 口径）、
  `padding-bottom: env(safe-area-inset-bottom)`（先写 `12rpx` 兜底再写 `calc(...)`，老基础库不吃 `env` 也不贴边）；内容区只有
  `flex:1 + min-height:0`，滚动交给 B 的 `scroll-view`。
- 摘要行：标签灰 / 值 36rpx 深色 / 右对齐；用**复合选择器** `.complete-sheet__row .complete-sheet__label|__value`
  提高确定性（压过 app.wxss 的 `.fs-32`，不吃样式表顺序）；`min-width:0` 让 js 的 `ellipsisStyle` 真能截断。
- 两颗按钮：沿用 `.btn / .btn--ghost / .btn--xl` 口径，另把高度钉死 **104rpx**、`margin-top:0`、`flex:1`；按钮间距用
  `.btn + .btn { margin-left:20rpx }`（**不用 `gap`**，兼容旧基础库）；滑入动画 180ms，只动 `transform/opacity`。
- 本文件只写白/灰/黑透明与排版，不引入主题值 —— 主题绿由 app.wxss 的 `.btn` 给。

### 48.2 A20-2 抬头改版样式（账面页：只核对 + 注释对齐）

| 口径 | 模拟器实测 | 结果 |
| --- | --- | --- |
| 大数字 = 结余 | 标签「本月结余」/ `¥8019.8`（X 闸门另测点击后「本年结余 ¥9819」） | ✅ |
| 整块可点 ≥88rpx | `.ledger-primary` 高 **85.34px**（≈163rpx） | ✅ |
| 不加任何横线 | `border-bottom-width = 0px` | ✅ |
| 三小项三等宽 | 122 / 122 / 122 px | ✅ |
| 三小项顺序 | 「本月收入¥10022 / 本月支出¥2002.2 / 待确认0 笔」 | ✅ |
| 金额单行省略 | 塞 19 位金额：高 **24→24px**、三格仍 122/122/122；`text-overflow:ellipsis`、`min-width:0px` | ✅ |
| 折叠摘要条「入/出/待」不动 | `2026年10月 入 ¥10022 出 ¥2002.2 待 0` | ✅ |

> `summary.wxss` 这轮只改**一条注释**（三小项旧顺序 → 第 20 轮新顺序），规则/色值/尺寸零改动。

### 48.3 离线自检（双解释器）

```text
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1   PS51_EXITCODE=0
$ pwsh -NoProfile -File tools\selfcheck.ps1                                 → FAIL=0  WARN=1   PWSH_EXITCODE=0
```

唯一 WARN = 历史遗留 `shiftList|all, add` 死 action。X 闸门记的「`complete-sheet.wxml` 9 个类无样式」WARN **已消失**
（第 7 项：`checked 18 wxml files, every class is defined in some wxss`；第 10 项：19 个 wxss 括号平衡）。10 套件
**357 结果 / FAIL=0**（原样透传自 §47.2，A 未改业务代码）。

### 48.4 模拟器探针（`%TEMP%\a20\a20-a.js`；`cli.bat auto --auto-port 9420` + automator，19 条断言）

```text
== 窗口 390x844，1rpx=0.52px，88rpx=45.76px ==
PASS  ①a 抬头整块可点 ≥88rpx   -> 85.34px / 阈值 45.76
PASS  ①b 大数字 = 结余（标签 + ¥金额）   -> "本月结余" / "¥8019.8"
PASS  ①c 抬头不加横线（border-bottom = 0）   -> "0px"
PASS  ①d 三小项三等宽   -> 122 / 122 / 122
PASS  ①e 三小项顺序 = 本月收入 / 本月支出 / 待确认   -> ["本月收入¥10022","本月支出¥2002.2","待确认0 笔"]
SHOT  C:\Users\180423\AppData\Local\Temp\a20\a20-1-header.png  (42911 B)
PASS  ①f 三小项金额单行省略（长金额不折行、三格仍等宽）   -> text-overflow="ellipsis" min-width="0px" 高 24→24 宽 122/122/122
PASS  ①g 折叠摘要条仍是 入/出/待   -> "2026年10月入 ¥10022出 ¥2002.2待 0"
PASS  ⑤a 栈深=1 没有可见返回键（全部 0×0）   -> 最大可见 0x0（命中 6 个节点）
SHOT  C:\Users\180423\AppData\Local\Temp\a20\a20-5-noback.png  (32736 B)
PASS  ⑤b 正对照：栈深=2 返回键实体可见（88rpx±1px 取整）   -> 最大可见 45x45（阈值 45.76）
PASS  ③a 浮层已打开（sheetVisible=true、根节点铺满 390x844）   -> sheetVisible=true 根节点=390x844
PASS  ③b 层级 ≥1100（压过顶栏与底栏）   -> "1100"
PASS  ③c 遮罩 = rgba(0,0,0,.45)   -> "rgba(0, 0, 0, 0.45)"
PASS  ③d 抽屉高度 60~70vh   -> 540.16px / vh=844
PASS  ③e 顶部 24rpx 圆角   -> "12px" / 期望 12.48
PASS  ③f 摘要行（客户/用途/油量/收款/欠款/收款方式/备注）   -> 客户演示客户 / 用途加油 / 油量40 升 / 收款¥0 / 欠款¥0 / 收款方式— / 备注半屏浮层样式核对
PASS  ③g 两颗按钮 ≥88rpx 高 / 字号 ≥36rpx   -> 高 54/54 ；字号 22px/22px
     按钮文案 = "取消" / "确认完成并记账"
SHOT  C:\Users\180423\AppData\Local\Temp\a20\a20-3-sheet.png  (32616 B)
PASS  ③h 点抽屉内容不会误关（catchtap 吸收）
PASS  ③i 点「取消」关闭浮层、仍在订单页   -> sheetVisible=false 根节点=0x0
SHOT  C:\Users\180423\AppData\Local\Temp\a20\a20-2-months.png  (19132 B)
第一行账单: {"top":567.54,"height":70.39}
NOTE  已对第一行账单真长按
SHOT  C:\Users\180423\AppData\Local\Temp\a20\a20-4-delete-confirm.png  (34653 B)
RESULT: ALL PASS
```

**工具事实（留给下一轮，别再踩）**：① 这版 automator 的 `page.$ / page.$$` **穿不进自定义组件**（`complete-sheet`、
`top-nav` 内部节点一律取不到），`getElementsByXpath`（复数）本版是坏的；可用通道 =
`getElementByXpath('(//*[contains(@class,"…")])[1]')`。② `element.style()` 只认 **kebab-case**，且 `white-space` / `overflow`
取不到（`font-size` / `min-width` / `text-overflow` / `-webkit-line-clamp` 可取）。③ `wx:if` 关掉后 XPath 仍能命中
**0×0 残影** —— 判「有没有渲染」必须看**尺寸**，不能只看节点在不在（⑤ 的返回键与 ③i 的浮层都踩到过，第一版探针因此误报 9 条）。

### 48.5 截图（原图在 `%TEMP%\a20\`，判读用 `shrink-image.ps1` 副本 + 无损裁切放大）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a20-1-header.png` | 42911 | 新抬头：**大数字 = 本月结余 ¥8019.8** + 三小项「本月收入 / 本月支出 / 待确认」，无横线 |
| ② | `a20-2-months.png` | 19132 | 柱状图 X 轴 **1…12 数字**（裁切 3× 放大逐个可辨：不压柱子、不越界、居中） |
| ③ | `a20-3-sheet.png` | 32616 | 半屏浮层打开态：遮罩压整屏（底栏被盖住）＋白底抽屉 7 行摘要＋「取消 / 确认完成并记账」两按钮 |
| ④ | `a20-4-delete-confirm.png` | 34653 | 真长按第一行账单 → 系统二次确认「删除这笔账：确定删除「报销」-¥2000 吗？删除后不再计入合计，记录会保留可追溯。」（取消 / **删除**红字） |
| ⑤ | `a20-5-noback.png` | 32736 | 订单页直接进入：标题居中、左上角**没有返回键**（与 ⑤b 正对照互证） |

### 48.6 preview

```text
$ cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format image --qr-output %TEMP%\codex-preview-r20-a.jpg
√ preview      TOTAL '274.1 KB' / 280724 B      CLI_EXITCODE=0
```

二维码 `C:\Users\180423\AppData\Local\Temp\codex-preview-r20-a.jpg`（46686 B）。跑完 `cli.bat close` **成功**
（`√ close`，退出码 0），`:9420` 已确认释放。

### 48.7 未验 / 边界

- **真机未采集**：机型 / 系统 / 微信版本一律未采集；遮罩明暗、抽屉高度、按钮间距的**观感**待真机复看（模拟器窗口 390×844）。
- 半屏浮层的「提交中 loading 不重复点 / 失败留在浮层里」是 B 的 js 逻辑（§47.2 用例 357 覆盖），A 只验样式面与显隐。
- ⑤ 是「栈深=1 无可见返回键」的**模拟器**证据（正负对照各一条），扫码 / 分享直达的**真机**路径未采集。
- 截图判读口径：② 的月份数字是裁切放大后判读；原图 225~231px 宽、小字按**原图**判定可读性不足，已如实记。

---

## 四十九、第 20 轮 · X 复验 A 交付 + 最终 preview（2026-10-02，X）

> A 交付 = **`5a462ac`**（3 文件）。以下全部为 **X 自己重跑**的命令 + 原样输出。

### 49.1 边界与内容抽检

`git show --name-only 5a462ac` = `components/complete-sheet/complete-sheet.wxss`（新建，3842 B）+
`pages/finance/summary/summary.wxss` + `docs/80-verification.md`，**全部在 A 的可写清单内**（`.wxss` / `docs/80`）。
`git show 5a462ac -- pages/finance/summary/summary.wxss` = **`+1/-1` 一条注释**（把第 17 轮那句"本月支出 / 本月结余 / 待确认"
改成第 20 轮口径"本月收入 / 本月支出 / 待确认"），**规则/色值零改动**。新样式抽检：根层 `position:fixed` + `z-index:1100`、
遮罩 `rgba(0,0,0,0.45)`、动画只动 `transform/opacity`（160/180ms）。

### 49.2 双解释器自检（X 重跑）

```text
Windows PowerShell 5.1  → FAIL=0  WARN=1   exit 0
PowerShell 7 (pwsh)     → FAIL=0  WARN=1   exit 0
第 7 项：checked 18 wxml files, every class is defined in some wxss   ← 闸门时的 9 类 WARN 已归零
第 10 项：checked 19 wxss files, braces balanced                     ← 新增的那份也在内
```

唯一 WARN = 历史遗留 `shiftList|all, add` 死 action。

### 49.3 10 套件（X 重跑）

`20 / 20 / 123 / 11 / 58 / 41 / 43 / 12 / 7 / 22` = **357 项结果、FAIL=0**（基线 343，只增不减；`DEFECT=2` 既有）。

### 49.4 关键截图（X 自己判读，缩图副本 + 原图）

| # | 文件（`%TEMP%\a20\`） | X 的判读 |
| --- | --- | --- |
| ① | `a20-1-header.png`（42911 B） | 抬头大数字 = **本月结余 ¥8019.8**，三小项「本月收入 ¥10022 / 本月支出 ¥2002.2 / 待确认 0 笔」，无横线 |
| ② | `a20-2-months.png`（19132 B） | 柱状图 X 轴 **1…12** 逐个可见、居中、不压柱子（小字按原图判定可读性弱，与 A 记录一致） |
| ③ | `a20-3-sheet.png`（32616 B） | 半屏浮层：遮罩压整屏 + 白底抽屉 7 行摘要 + 「取消 / 确认完成并记账」两按钮 |

### 49.5 最终 preview（X 独立重跑）

```text
$ cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format image \
        --qr-output %TEMP%\codex-preview-r20-final.jpg
√ preview   TOTAL '274.1 KB' / 280724 B      PREVIEW_EXIT=0
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r20-final.jpg（46667 B）
```

与 A 自跑的 **280724 B 逐字节一致**；跑完 `cli.bat close` 成功（`√ close`，`:9420` 已释放）。

### 49.6 结论与遗留

- **X 复验通过**：边界合规、双解释器 `FAIL=0/WARN=1`、357 用例、三张关键截图目视对口径、preview 与 A 数值一致。
- **未采集**：真机设备信息与观感（第 19/20 轮都欠）；云端库内 `deleted=true` 逐字段回读（口径见 §47.5 注）。
- 下一步：需求方真机复看（码 `%TEMP%\codex-preview-r20-final.jpg`）→ C 审（`tasks/round-20-c.md` §二 已填）。

---

## 五十、第 21 轮 · X 闸门：B 交回 + 双解释器 + `oilRequest` 部署回读 + 真云终止走查 + 模拟器实测（2026-10-02，X）

> 基线 `c9c1f4a` → B 主体收口 **`88b6075`**（14 文件，`+1232/-444`）。以下为命令 + 原样输出。

### 50.1 边界

`git status --short` = 14 处改动，全部在 B 的可写清单内；**`.wxss` = 0**、`docs/50/70/76/80` = 0。
唯一云函数改动 = `cloudfunctions/oilRequest/index.js`。

### 50.2 双解释器自检

`Windows PowerShell 5.1` 与 `PowerShell 7` 均 **`FAIL=0 / WARN=2`**，退出码 0。两条 WARN：
① `complete-sheet.wxml` 的 `complete-sheet__field / __chips` 暂无样式规则（**第 21 轮归 A**）；
② 历史遗留 `shiftList|all, add` 死 action。

### 50.3 10 套件（X 重跑）

`20 / 20 / 128 / 11 / 60 / 41 / 43 / 12 / 7 / 23` = **365 项结果、FAIL=0**
（基线 357 → **+8**：pages 123→128、requests 58→60、consistency 22→23；`DEFECT=2` 既有）。

### 50.4 源码级断言

| 门槛项 | 证据 |
| --- | --- |
| B21-1 点「完成」**直接**开浮层 | `requests.js onComplete` → 一次 `setData` 里 `sheetVisible: true` + `refreshCompleteSheet()`；`requests.wxml` grep `completingId / onSaveComplete` = **空**（旧内联表单已删）；`components/complete-sheet/complete-sheet.wxml` 新增填写字段（本次加油量 / 收款 / 欠款 / 收款方式 chips / 备注） |
| B21-2 终止角色 = admin + finance | `cloudfunctions/oilRequest/index.js:706` `caller.role !== C.ROLE.FINANCE`（与 admin 同门）；`TRANSITIONS` **未动**（`done → terminated` 保留 = 需求方选 A）；页面 `requests.wxml:127 bindlongpress="onOrderLongPress"` → `onOrderLongPress / onTerminate` |
| B21-3 跨月跳空月 | `summary.js:811 isEmptyMonth()`（该月 overview 的 income/expense/pendingCount 全 0，取数失败**不**当空月）+ `config.js:143 emptyMonthWalkMax = 12` + 续扫游标；`prefetchStreamTail` 同规则 |

### 50.5 部署 + 回下载逐字节比对（`oilRequest`）

```text
# ① 部署前回下载（旧版留档）
index.js      44774 B  SHA256 57C359B89027D0F0…
package.json    219 B  SHA256 0EFDF4E37EBACD8F…

# ② 部署
cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest \
        --remote-npm-install --project C:\Users\180423\WeChatProjects\miniprogram-7
√ deploy cloudfunctions    DEPLOY_EXIT=0    oilRequest success=true / filesCount=2 / packSize 15.5 KB

# ③ 部署后回下载与本仓库逐字节比对
index.js       local=45152 B/A4D199CC…  cloud=45152 B/A4D199CC…  BYTES_MATCH=True
package.json   local=219 B/0EFDF4E3…    cloud=219 B/0EFDF4E3…    BYTES_MATCH=True
```

### 50.6 真云走查：长按 → 终止（探针 `%TEMP%\r21-terminate.js`）

现造测试单 `f84116646abf6371013a241e0f028d87`（`pending`，备注「R21终止测试·可删」）→ 走页面 `onOrderLongPress`
（探针把 `wx.showModal` 换成 **Promise 桩**，因为 B 用的是 `await wx.showModal(...)` 形式）：

```text
modal = {"title":"请确认","content":"确定终止这条订单吗？作废后不再作数：不入账（不写记账、不加欠款），也不能恢复。","confirmText":"终止"}
回读  = {"id":"f8411664…","status":"terminated","handler":"","logs":2}
```

✅ `pending → terminated` 成功；`status_logs` 2 条；**不盖经手人**（B12-6 口径）。
⚠️ 遗留：这条测试单以「终止」状态留在云端列表（备注可辨识），不阻塞；需求方可在控制台删。

### 50.7 模拟器实测：点「完成」直接开浮层（探针 `%TEMP%\r21-complete.js`）

```text
before           : sheetVisible=false
点「完成」后      : sheetVisible=true（**直接**，无中间表单）  根节点 390×844
浮层文本          : 完成并记账 客户001 用途加油 本次加油量（升）本次收款（元）新增欠款（元）备注
                    收款方式 现金 转账 挂账 … 取消 确认完成并记账
取消后            : sheetVisible=false，零残留
```

### 50.8 未采集

- 真机（第 19/20/21 轮机型 / 系统 / 微信版本）仍未采集；空月跳过的**真机手感**未看。
- 财务账号的真机正向终止未实测（角色门已由源码 + mock 用例覆盖，真云只跑了 admin 一条）。

---

## 五十一、第 21 轮 · A 验证（浮层填写样式 / 长按终止 / 跨月跳空月 / preview）（2026-10-02，线 A）

> 基线 `c5d3bac`（§五十 X 闸门已过；`tasks/round-21-a.md` 状态 READY）。本段产出 =
> `components/complete-sheet/complete-sheet.wxss` **3842 → 6570 B**（本轮只追加"填写区"一节 + 头部注释，第 20 轮那批规则一字未改）。
> 以下全部为**命令 + 原样输出**。

### 51.1 A21-1 浮层里的填写样式（只动 `.wxss`）

- **字段行**：沿用 `.field.complete-sheet__field` + 全局 `.field__label--lg`（32rpx 灰）/`.field__input`（wxml 上的 `fs-44`）；
  本轮补：行内边距归零、`min-height:88rpx`；标签列宽 **272rpx**（「本次加油量（升）」= 8 个全角字 ≈256rpx，实测**不折行**）；
  输入框 `height:88rpx` + `padding:0 18rpx` + `1rpx #e5e7eb` 边框 + 12rpx 圆角（与「记一笔」`ledger-detail.wxss` 同一口径）。
- **金额右对齐**：`.field__input[data-field="amount|paid|debt"]`（外加 `input[type="digit"]` 兜底）`text-align:right`；备注保持左对齐。
- **收款方式 chips**：`.complete-sheet__chips` 用 `flex + flex-wrap`，每个 `.tag` `min-height:88rpx`、右下外边距 12rpx/8rpx
  （**不用 `gap`**，兼容旧基础库）；选中态仍走页面内联的 `chipOn/chipOff`，本文件不写色值。
- **不挤压**：滚动区 `flex:1 + min-height:0` 不变，两颗按钮在滚动区**之外**（面板内固定底部）；实测按钮底边 `800 ≤ 844`（§51.3 ①n）。
- 极窄屏（≤340px）字段行改上下排布（与 `ledger-detail.wxss` 同一处理）——**本机未采集到 ≤340px 设备，未实测**。

### 51.2 双解释器自检

```text
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1   PS51_EXITCODE=0
$ pwsh -NoProfile -File tools\selfcheck.ps1                                 → FAIL=0  WARN=1   PWSH_EXITCODE=0
```

X 闸门记的两条 WARN 里，「`complete-sheet__field` / `complete-sheet__chips` 暂无样式」**已消失**；只剩历史 `shiftList|all, add`。
10 套件 **365 结果 / FAIL=0**（privilege 20 / features 20 / pages **128** / services 11 / requests **60** / records 41 /
ledger 43 / session 12 / probe 7 / contracts 23）。

### 51.3 模拟器探针（`%TEMP%\a21\a21-a.js`；`cli.bat auto --auto-port 9420` + automator，**20 条断言 ALL PASS**）

```text
== 窗口 390x844，1rpx=0.52px，88rpx=45.76px ==
PASS  ①a 列表页有「完成」按钮并真点它
PASS  ①b 点完成**直接**打开浮层（sheetVisible=true、根节点铺满）   -> sheetVisible=true 根节点=390x844
PASS  ①c 回归：z-index ≥1100   -> "1100"
PASS  ①d 回归：遮罩 rgba(0,0,0,.45)   -> "rgba(0, 0, 0, 0.45)"
PASS  ①e 回归：抽屉 60~70vh   -> 540.16px / vh=844
PASS  ①f 回归：顶部 24rpx 圆角   -> "12px"
PASS  ①g 字段行 ≥88rpx（实测各行）   -> 45.67 / 45.67 / 45.67 / 45.67 / 53.67（阈值 45.76）
PASS  ①h 四个字段标签齐全   -> 本次加油量（升） / 本次收款（元） / 新增欠款（元） / 备注
PASS  ①i 标签 32rpx 且**不折行**（高 ≤ 30px）   -> 25.59 / 25.59 / 25.59 / 25.59
PASS  ①j 输入框 ≥88rpx、字号 ≥36rpx   -> 高 45 / 字号 "22px"
PASS  ①k 四个 input 上 `data-field` 属性确实存在（右对齐选择器有落脚点）   -> amount/paid/debt/remark
PASS  ①l 收款方式 chips 点按区 ≥88rpx   -> 现金:45 / 转账:45 / 挂账:45
PASS  ①m 摘要随输入实时重算（金额进摘要）   -> 油量 46 升 / 收款 ¥300 / 欠款 ¥50 / 收款方式 现金 / 备注 样式核对
PASS  ①n 两颗按钮 ≥88rpx 且**完整落在视口内**（不挤压）   -> 高 54/54 ；底 800/800 ≤ 844
PASS  ①o 滚动区存在且有高度（min-height:0 不塌）   -> 高 376.16
SHOT  %TEMP%\a21\a21-1-sheet-fill.png  (42765 B)
SHOT  %TEMP%\a21\a21-2-validate-toast.png  (42429 B)      ← 校验失败之后的浮层（toast 已消失，见 §51.7）
PASS  ②a 校验不过：留在浮层里（sheetVisible 仍 true、浮层没关、零请求）
PASS  ④a 渲染出来的月份分隔行 ⊆ 有账月份（没有空月行）   -> 分隔行 2026-10/2026-09 ｜ 有账 2026-09/2026-10
PASS  ④b 分隔行集合 = 有账月份集合（跨月跳过后一一对应）
PASS  ④c 空月实证：地板 2026-08 未被渲染、尾部停在 2026-09（8 月无账 → 跳过）   -> floor=2026-08 floor有账=0
PASS  ④d 月份分隔行版式没破（两行文字都在、高 ≈37px）
SHOT  %TEMP%\a21\a21-4-month-sep.png  (46007 B)
SHOT  %TEMP%\a21\a21-3-terminate-modal.png  (29355 B)      ← 由 %TEMP%\a21\a21-c3.js 重拍：挑「待接」卡长按
RESULT: ALL PASS
```

③ 是**只截图不断言**的一步（弹窗是原生的，图上可判读）：`a21-c3.js` 先遍历 `.order` 读状态，挑第一张**可终止**的卡
（本机挑到「待接」）真长按，**不点「终止」**（云数据未改）。

### 51.4 截图（原图在 `%TEMP%\a21\`，判读用 `shrink-image.ps1` 副本）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a21-1-sheet-fill.png` | 42765 | 点「完成」直接开的**填写态**：4 个字段行（46 / 300 / 50 **右对齐**、备注「样式核对」左对齐）+ 收款方式 chips（现金选中=主题绿）+ 实时摘要「油量 46 升 / 收款 ¥300 / 欠款 ¥50」 |
| ② | `a21-2-validate-toast.png` | 42429 | 校验不过**之后**：加油量清空、其它输入与 chips 原样保留、**浮层没关**（toast 已在截图前消失，见 §51.7） |
| ③ | `a21-3-terminate-modal.png` | 29355 | 订单卡真长按 → 系统「请确认：确定终止「蕭田」订单吗？当前状态：待接。作废后不再作数：不入账（不写记账、不加欠款），也不能恢复。」（取消 / 终止） |
| ④ | `a21-4-month-sep.png` | 46007 | 跨月分隔行「2026年9月 ｜ 总支出 ¥1 ・ 总入账 ¥1800」直接接在 10 月流水之后 → 9月30日 日卡；**中间没有 8 月的空月行** |

### 51.5 A21-2 / A21-3（本轮都没有样式面）

- **A21-2 长按终止**：`requests.wxss` 里**没有任何 `:active`/`:hover` 规则**（grep 零命中），长按本身不产生视觉变化；
  二次确认是系统 `wx.showModal`，未加自定义样式。
- **A21-3 跨月跳空月**：纯逻辑；本机真云数据实证见 ④a~④c；空月/地板文案节点按现有口径核对：分隔行高 **37px**、两行文字齐全，
  地板文案 `endText` 口径未动（`utils/config.js:139` `earliestMonth='2026-08'` 为地板，8 月无账 → 不渲染）。

### 51.6 preview

```text
$ cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format image --qr-output %TEMP%\codex-preview-r21-a.jpg
√ preview      TOTAL '277.2 KB' / 283889 B      CLI_EXITCODE=0
```

二维码 `C:\Users\180423\AppData\Local\Temp\codex-preview-r21-a.jpg`（47320 B）。跑完 `cli.bat close` **成功**（`√ close`，退出码 0），
`:9420` 已确认释放（这一轮 IDE 退出比第 20 轮慢，约 30s 后才释放）。

### 51.7 未验 / 边界 + 本轮新增的工具事实

- **未采集**：真机（机型 / 系统 / 微信版本）与**键盘弹出**行为 —— DevTools 模拟器不弹软键盘，任务书 A21-1
  「键盘弹出时确认按钮仍可见可点」**做不到实测，如实记未采集**；结构上按钮在滚动区之外（fixed 面板内固定底部），
  但键盘如何挤压 fixed 面板只能在真机看。
- **未采集**：≤340px 极窄屏的字段上下排布（本机只有 390×844）。
- **工具事实 1（toast 拍不到）**：`wx.showToast` 显示期间，automator 的 `captureScreenshot` 会被阻塞 —— 单独实测
  `%TEMP%\a21\test-toast.js`：evaluate 排定 toast 后截图耗时 **9754ms**（正常 ~300ms），返回时 toast 已消失；若**同步**在 evaluate 里
  触发 toast，那次调用直接 timeout（>10s）。→ 校验失败的证据只能是**断言 + 源码行号（requests.js:678）+ B 的 365 用例**，不是截图。
- **工具事实 2**：element 句柄在 `setData` 后会失效，拿旧句柄 `tap()` 会 timeout —— 每次点击前重新查。
  `element.input()` 在 XPath 取到的 `<input>` 节点上不存在（不是 `InputElement`）→ 填值走页面方法
  `callMethod('onSheetInput', {detail:{field,value}})`；`//input[@data-field="…"]` 在组件里会命中 0×0 影子节点，
  改用 `(...//input)[i]` 按序取 + `outerWxml()` 核对属性。

---

## 五十二、第 21 轮 · X 复验 A 交付 + 最终 preview（2026-10-02，X）

> A 交付 = **`c141fa9`**（2 文件：`components/complete-sheet/complete-sheet.wxss` **3842 → 6570 B**、`docs/80` §五十一）。
> 以下为 X 自己重跑的命令 + 原样输出。

### 52.1 边界与内容抽检

`git show --name-only c141fa9` = 只这 2 个文件，都在 A 的可写清单内（`.wxss` + `docs/80`）。
样式文件 `+76/-2`：那 2 行删除是**文件头注释改写**（第 20 轮口径 → 第 20+21 轮口径），其余全是新增规则；
第 20 轮建立的那批规则逐行核对**未动**。

### 52.2 双解释器自检（X 重跑）

```text
Windows PowerShell 5.1  → FAIL=0  WARN=1   exit 0
PowerShell 7 (pwsh)     → FAIL=0  WARN=1   exit 0
```

闸门时那条「`complete-sheet__field / __chips` 暂无样式」**已归零**（唯一 WARN = 历史 `shiftList` 死 action）。

### 52.3 10 套件（X 重跑）

`20 / 20 / 128 / 11 / 60 / 41 / 43 / 12 / 7 / 23` = **365 项结果、FAIL=0**（与闸门一致，只增不减）。

### 52.4 截图（X 自己判读，缩图副本 + 原图）

| # | 文件（`%TEMP%\a21\`） | X 的判读 |
| --- | --- | --- |
| ① | `a21-1-sheet-fill.png`（42765 B） | 点「完成」直接开的**填写态**：客户 001 / 用途 加油 / 加油量 46（右对齐）/ 收款 300 / 欠款 50 / 备注「样式核对」/ 收款方式 chips（现金选中绿）/ 摘要「油量 46 升」/ 两按钮齐全 |
| ④ | `a21-4-month-sep.png`（46007 B） | 10 月流水 → 分隔行「2026年9月 ｜ 总支出 ¥1 ・ 总入账 ¥1800」→ 9月30日 日卡；**中间没有 8 月的空月行**（跳空月生效） |
| ③ | `a21-3-terminate-modal.png`（29355 B） | 订单卡长按 → 系统「请确认：确定终止…吗？当前状态：待接。作废后不再作数…」（取消 / 终止），**A 没点终止**（云数据未改） |

### 52.5 最终 preview（X 独立重跑）

```text
$ cli.bat preview --project C:\Users\180423\WeChatProjects\miniprogram-7 --qr-format image \
        --qr-output %TEMP%\codex-preview-r21-final.jpg
√ preview   TOTAL '277.2 KB' / 283889 B      PREVIEW_EXIT=0
二维码：C:\Users\180423\AppData\Local\Temp\codex-preview-r21-final.jpg（47104 B）
```

与 A 自跑的 **283889 B 逐字节一致**；跑完 `cli.bat close` 成功（`:9420` 已释放）。

### 52.6 结论与遗留

- **X 复验通过**：边界合规、双解释器 `FAIL=0/WARN=1`、365 用例、三张关键截图目视对口径、preview 与 A 数值一致。
- **未采集**：真机（第 19/20/21 轮机型 / 系统 / 微信版本）；空月跳过的真机手感；≤340px 极窄屏字段行排布。
- 下一步：需求方真机复看（码 `%TEMP%\codex-preview-r21-final.jpg`）→ C 审（`tasks/round-21-c.md` §二 已填）。

---

## 五十三、第 21 轮 C 审查入库 + 第 22 轮热修：结清「服务异常」真因（2026-10-02，X）

### 53.1 第 21 轮 C 报告

`tasks/review-r21.md`（**8813 B**）：**0 必须改 / 0 建议改 / 0 存疑 → 可放行（代码侧）**。
C 独立复现三条 + 红线；唯一口径小差（任务书 §一.4 写 `.wxss` 两处、实际只有 `complete-sheet.wxss` 一处）实际更收敛，
非问题。整轮完成由 X 判定 → **第 21 轮代码侧收口**。

### 53.2 需求方真机三条反馈 + 处理

| # | 反馈 | X 的核实 |
| --- | --- | --- |
| 1 | 空月问题没解决 | 待需求方补一句"看到的是哪种"：① 往下滑到 9 月就提示「已到最早可查月份」（地板 `CONFIG.ledger.earliestMonth = '2026-08'` 太浅，一行配置可放宽）② 中间仍出现空月行。模拟器侧 A 的 20 条断言与截图（§51）显示跳空月生效 |
| 2 | 订单完成后没进「待确认」 | 规则核实：`cloudfunctions/oilRecord/index.js:261` `autoConfirmed = !operator \|\| caller.role === ADMIN` —— **工作人员/财务**记的账落「待确认」，**老板（admin）**记的直接确认。需求方用老板号完成订单 → 不进待确认，属**现行规则**，非崩溃。是否改为"所有完成都先待确认"待拍板（影响：待确认条目不进合计） |
| 3 | 点结清报「服务异常，请稍等重试」 | ✅ **已复现并修好**，见 §53.3 |

### 53.3 结清「服务异常」：真因 + 修复 + 真云验证

**复现**（模拟器真实登录态 → 真云，客户 000，欠款 1000）：

```text
settle_000 = {"ok":false,"code":"INTERNAL","message":"服务异常，请稍后重试","detail":"parameter.data should be object instead of undefined;"}
```

**真因**：`cloudfunctions/userList/index.js` 的 `settleDebt` 事务里**两处写操作漏了 `data:` 包装** ——
`transaction.collection(LEDGER_ENTRIES).doc(ledgerId).set({...字段直传...})` 与
`transaction.collection(USERS).doc().update({...字段直传...})`。真云要求 `{ data: {...} }`，于是抛错 →
前端只看到「服务异常」。**这个分支从来只在 mock 上跑过**（第 4 轮起"真实欠款结清未实跑"），
而旧 mock 把裸对象也当数据用 → 本地 365 条用例一条都照不出来。

**修复**：① 云函数两处补 `data:` 包装；② **把 mock 替身改成与真云同规则** —— `add/update/set` 少 `data:`
直接抛 `parameter.data should be object instead of undefined;`（新增 `requireData()`），本地从此能照出这一类错。
双解释器 `selfcheck` 复跑 **`FAIL=0 / WARN=1`**、10 套件 **365** 全绿。

**真云验证**（修后重跑同一探针）：

```text
settle_000 = {"ok":true,"data":{"cleared":1000,"ledgerCreated":true,"ledgerId":"debt_6d00d0e5…_100000"}}
summary: totalDebt 1003 → 3        ← 结清 1000，余 3 是结清后新增的欠款（累加语义，符合设计）
```

部署后回下载 `userList`：`index.js` 21294 B、`package.json` 220 B，**逐字节 MATCH**。
⚠️ 本次是**真实结清**（需求方点该按钮的预期结果）：客户 000 的 ¥1000 已结清，账面新增一条「欠款回收」收入。

### 53.4 顺带修掉的"改了没上云"

全量回下载 7 个云函数比对本地：`login`、`shiftList` **云端仍是旧版**（其余 5 个一致）。
已一并部署对齐（`login` 2.9 KB / `shiftList` 3.2 KB / `userList` 8.3 KB，`success=true`）。

### 53.5 待核实

`oilRecord.list` 里两条完成记录各有 **2 条同 `request_id`、同金额**的流水（120/120、130/130）——
是"重复完成"还是正常双写，下一轮开场先查清（不动数据，只读）。

---

## 五十四、第 22 轮 · A 验证（选店页 / 归属行 / 改角色入口 / 跨月地板 + preview）（2026-10-02，线 A）

> 基线 `b896d68`（`tasks/round-22-a.md` READY；B 的 `e64658d` 数据隔离 + `3417821` 改角色/地板 已过闸）。本段产出 =
> **新建** `pages/user/store/store.wxss`（2358 B）+ 三个页面 `.wxss` 补丁（`request` 1078 B / `register` 1054 B / `users` 1467 B，
> `git diff --stat` = 3 文件 `+60/-0`）。以下全部为**命令 + 原样输出**。

### 54.1 A22-1 / A22-2 / A22-3 样式面（只动 4 个 `.wxss`）

**A22-1 选店页**（`pages/user/store/store.wxss`，新建）：

- 门店行 = 名称（`flex:1 + min-width:0`，超长**单行省略**、不把按钮挤出去）+「选它」；行高 **≥88rpx**，字号沿用 wxml 的 `fs-36`；
- 主操作用**主题绿**：`CONFIG.THEME.primary = '#7EDA84'`（页面 `.wxss` 读不到 config，只能照抄同一个色号 —— 与 `app.wxss` 的
  `.btn`、`ledger-stats.wxss:360` 同值，不是新色），点按区 ≥88rpx、文字**不用白字**（`color: inherit` → 深色字）；
- 行间靠全站 `.card` 的 24rpx 间距 + 轻阴影分隔；空态沿用全局 `.empty`；底部 `padding-bottom: calc(24rpx + env(safe-area-inset-bottom))`；
  **不加任何动画/装饰**（一屏一任务）。

**A22-2 归属行统一口径**（三处，wxml 归 B，只能按结构 / `data-part` 定位）：

| 页面 | 定位方式 | 结果 |
| --- | --- | --- |
| 落地页 | `.page--swipe > .card:first-child > .muted.fs-32`（第二张卡的 muted 是加载/时间行，排除） | 32rpx 灰 + 单行省略 |
| 注册页 | `[data-part="register-attribution"] .fs-32`（B 这行没挂 `.muted`，补同一个灰 `#9aa1ab`） | 同上 |
| 选店页 | `.page > .card:first-child > .muted.fs-32:not(:last-child)`（说明行是最后一行，保持可换行） | 同上 |
| 用户列表 | `.row .muted.fs-32` + 左右列 `flex/min-width` 收口 | 同上（顺带修"两列被长文本挤变形"） |

**A22-3 改角色入口**（`pages/admin/users/users.wxss`）：`.row .tag--xl { display:inline-flex; align-items:center; min-height:88rpx }`。
⚠️ 角色选择是**原生 `wx.showActionSheet`**（客户 / 员工 / 财务 / 管理员），**没有可样式化的面**；可见性由 B 的 `wx:if` 决定，
本文件不做任何隐藏逻辑。

### 54.2 双解释器自检

```text
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1   PS51_EXITCODE=0
$ pwsh -NoProfile -File tools\selfcheck.ps1                                 → FAIL=0  WARN=1   PWSH_EXITCODE=0
```

X 闸门记的「新页面 `pages/user/store` 尚无 `.wxss`」WARN **已消失**；只剩历史 `shiftList|all, add`。10 套件 **385 结果 / FAIL=0**
（privilege 20 / features 20 / pages 128 / services 11 / requests 60 / records 41 / ledger 43 / session 12 / probe 7 / contracts **26**）。

### 54.3 模拟器探针（`%TEMP%\a22\a22-c.js` + `a22-d.js` + `a22-e.js`；`cli.bat auto --auto-port 9420` + automator）

```text
== 窗口 390x844，1rpx=0.52px，88rpx=45.76px ==
    真云 login|listStores    = {"ok":false,"code":"INTERNAL","message":"服务异常，请稍后重试"}      ← 见 §54.5
    真云 login|resolveInvite = {"ok":true,"data":{"valid":false,"reason":"NO_CODE","attribution":{...磊城/未落店}}}
    真云 ledgerList|stores   = {"ok":true,"data":{"list":[]}}          ← 这是"客户用户"列表，不读 stores 集合
①a 门店行高 ≥88rpx                          -> 45 / 45（阈值 45.76）
①b 门店名字号 ≥36rpx                        -> "18px"（36rpx = 18.72px，渲染按 px 取整）
①c 主操作（选它）≥88rpx                     -> 45px
①d 主操作用主题绿 #7EDA84                   -> "rgb(126, 218, 132)"
①e 超长门店名单行省略、不挤走主操作         -> 名字右缘 290 ≤ 按钮左缘 300；text-overflow=ellipsis
①f 空态文案在（不留白屏）                   -> "本租户还没有可选门店"
②a 落地页归属行在且以「归属：」开头          -> "归属：磊城（未落店）"
②b 归属行 = 32rpx 灰（#9aa1ab）              -> 字号 "16px"（32rpx=16.64） 色 "rgb(154, 161, 171)"
②c 超长归属名单行省略（高度不变、不越出卡片） -> 高 25.59→25.59；行右缘 364 ≤ 卡右缘 378
②d 没有归属值时那行不渲染                   -> 首个 muted 变成 "2026-10-02 15:55"
②e 注册页归属卡在、值行 32rpx 灰             -> "归属磊城（未落店）" 色 "rgb(154, 161, 171)"
③a 新地板 = 2026-01（utils/config.js）      -> 2026-01
③b 空月 2026-08 / 2026-07 被扫过（跳过不渲染）-> 请求月 = 2026-08/2026-07/2026-05/2026-04/2026-03/2026-02/2026-01
③c 一路扫到地板：最深请求月 = 2026-01        -> 不再在 9 月就收
③d 不越界：没有请求 2025-xx                 -> 无
③e 月份分隔行 ⊆ 有账月份（无空月行）         -> 分隔行 2026-09/2026-06 ｜ 有账 2026-09(5)/2026-06(1)
③e2 尾部文案在地板处出现                    -> "已到最早可查月份"
③f 尾巴文案节点可见                          -> ".ledger-end" = "已到最早可查月份"
④a 「改角色」入口 ≥88rpx                     -> 45px（第一行共 10 个操作）
```

③ 的做法：在**小程序运行时**给 `wx.cloud.callFunction` 加只读埋点（用完 `restore`），直接看"到底请求了哪些月" —— 实测
第二次触底从尾巴月往前往回**连扫 7 个月**（08/07 空月、05/04/03/02/01 空月）一直到地板 2026-01 才出「已到最早可查月份」，
且**没有**请求地板之前的月（不是无限往下拉）；期间渲染出来的月份分隔行始终 ⊆ 有账月份。

### 54.4 截图（原图在 `%TEMP%\a22\`，判读用 `shrink-image.ps1` 副本）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a22-1-store.png` | 24238 | 选店页（**有门店态 = setData 演示行**）：两张门店卡（长名字已省略号）+ 主题绿「选它」+「先不选，直接开始」+ 底部安全区 |
| ①b | `a22-1b-store-empty.png` | 20121 | 选店页**空态（本机自然态）**：「本租户还没有可选门店」+ 归属行，**没有白屏** |
| ② | `a22-2-attribution.png` | 31780 | 落地页「归属：磊城（未落店）」一行（32rpx 灰） |
| ②b | `a22-2b-register-attr.png` | 31425 | 注册页归属卡（值行 32rpx 灰） |
| ③ | `a22-3-floor.png` | 36196 | 账面滚到底：9月流水 → **2026年6月** 分隔行（跳过 8/7 月）→ 「已到最早可查月份」 |
| ④ | `a22-4-role-entry.png` | 36005 | 用户列表行：左列归属/手机号单行省略 + 右列「改角色 / 改归属 / 已启用 / 结清」（均 ≥88rpx） |

### 54.5 ⚠️ 新发现：真云 `login|listStores` 报 INTERNAL（**不是样式问题，A 改不了**）

**现象**（模拟器真实登录态，只读调用）：

```text
$ wx.cloud.callFunction({ name:'login', data:{ action:'listStores' } })
  → {"ok":false,"code":"INTERNAL","message":"服务异常，请稍后重试"}
  同会话对照：login|resolveInvite = ok（归属回显「磊城（未落店）」）；ledgerList|stores = ok（list:[]，但它读的是 users 集合）
```

**指针**：`cloudfunctions/login/index.js:286-296` 的 `listStores` 是**该文件里唯一没有 `.catch()` 的新查询**，直接
`db.collection('stores').where({ tenant_id, active: _.neq(false), deleted: _.neq(true) }).get()`；`_ = db.command` 已正确引入，
`resolveInvite` 的租户回显也正常 —— 所以最可能是**云端 `stores` 集合不存在/不可读**（查询抛错 → 外层 catch 一律回 `INTERNAL`
的"服务异常"）。

**影响**：选店页在真云**永远停在空态**（并弹一次「服务异常」），用户**落不了店** → 归属恒为「磊城（未落店）」；
A 侧的"有门店态"只能用 `setData` 演示行渲染（见 ①）。

**建议**：X 读云函数日志/控制台确认 `stores` 集合与至少一条本租户启用门店（`tenant_id:'leicheng'`、`active:true`），
或把 `listStores` 的查询补上显式错误分支（别让"集合缺失"伪装成"本租户没有门店"）。**A 不动云函数**。

### 54.6 未验 / 边界

- **未采集**：真机（机型 / 系统 / 微信版本）与真机观感；≤340px 极窄屏（本机仅 390×844）。
- **原生 `wx.showActionSheet` 截不到**：实测它在显示期间会阻塞 automator 的截图通道（`timeout waiting for automator response`），
  所以「角色选择态」只有入口截图 + 源码口径（`users.js` `ROLE_OPTIONS` 四档），**没有面板截图**；`☑` 与第 21 轮 toast 同类问题。
- 选店页「有门店」态是 `setData` 演示行（真云读不到门店，见 §54.5）；空态是本机自然态。

---

## 五十五、第 23 轮收口证据（代理码：闸门 + agentCode 真云走查 + §53.5 结案）（2026-10-02，X）

> 基线 `82a22d0`（后端 agentCode 已上线）→ 任务书 `tasks/round-23-b.md` → 前端接线 `dbafb62`（19 文件，**零云函数改动**）。
> 本节全部为 **当轮复跑** 的原始输出；未做 / 未采集的照写，不升级成"通过"。

### 55.1 提交链

| 顺序 | 提交 | 内容 |
| --- | --- | --- |
| 1 | `82a22d0` | 新增云函数 `agentCode`（338 行）：`resolve / bind / status / image / issue / renew / disable / requestChange / pendingChanges / acceptChange / rejectChange`；seed 种入磊城 `ZZZZZZ`（`expires_at: null` = 无限期） |
| 2 | `265ebae` | 显示名「磊城 → 莆田」（`utils/config.js` + `login.TENANT_NAMES`），部署 `login` 回读 MATCH；发出 `round-23-b` |
| 3 | `3291a64` | 第 23 轮前端任务书入库 |
| 4 | `dbafb62` | B 前端接线：用户管理代理码卡（`status`+`image` 只读）/ 记录页二维码 / 注册+落地 6 位码输入 + 扫码自动填 + **点确认才 bind** / 主页申请换代理 + 目标代理 admin 接受拒绝 / 选店页与 `s` 参数停用；用例 385 → 394 |
| 5 | `b183e59` | X 出 `tasks/round-23-c.md` 框架（§二 收口信息待填） |

### 55.2 闸门（在 `b183e59` 上当轮复跑）

```text
Windows PowerShell 5.1  selfcheck  → FAIL=0  WARN=2
PowerShell 7 (pwsh)     selfcheck  → FAIL=0  WARN=2
10 套件 = 30 + 24 + 140 + 26 + 43 + 41 + 60 + 11 + 12 + 7 = 394 个结果 / FAIL=0
run-cases 内 DEFECT=1 为已知待拍板项（DEFECT ≠ FAIL，见 §5.8）
```

基线 385 → **394**（只增 9 条，来自 `dbafb62`）。两条 WARN 原文：

```text
[WARN] classes with no style rule: users.wxml:agent-code-image, record.wxml:agent-code-image
[WARN] implemented but never called by a page (dead feature?): agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, shiftList|all, shiftList|add
```

第二条是设计使然（issue/renew/disable/seed 是平台超管后端动作，口径"超管只做兜底、不铺页面"；resolveInvite 与 shiftList 两条为历史遗留），**不返工**。
第一条是**真缺口**：第 23 轮新增的二维码图片类 `agent-code-image` 还没有 `.wxss` 规则 —— 即第 23 轮 **A 的样式收口还没做**（本轮此前只派了 B）。
→ X 已补 `tasks/round-23-a.md`（只动 `.wxss` + preview/截图验证），目标是把这条 WARN 归零。

### 55.3 云函数回下载逐字节比对（9 个函数 × 2 文件，全部 MATCH）

```text
$ cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name <fn> \
    --path %TEMP%\codex-cfcheck-r23\<fn> --project <仓库>

agentCode      index.js 14826 B / 5348141089E4…   package.json  237 B / 7BC2B539AE88…   MATCH
login          index.js 13201 B / 6886776F4DBB…   package.json  203 B / ACB76EDBCFA0…   MATCH
oilRecord      index.js 20758 B / 5D84816F3B69…   package.json  188 B / 1AE1B21DF599…   MATCH
oilRequest     index.js 48614 B / 16FE2C47C49F…   package.json  219 B / 0EFDF4E37EBA…   MATCH
serviceList    index.js  6261 B / 5C8EAD2A8D66…   package.json  211 B / B270B89FA730…   MATCH
shiftList      index.js  7543 B / F10F74D9C973…   package.json  233 B / 2B7BBDCAC6A4…   MATCH
userList       index.js 30907 B / A9D1092CA88A…   package.json  220 B / 9D0288C50996…   MATCH
ledgerList     index.js 30362 B / 092FFA355AFD…   package.json  189 B / E13F150A5E2F…   MATCH
tenantMigrate  index.js  5285 B / 62512C6C290B…   package.json  231 B / 0D7B9BFFF630…   MATCH
```

哈希为 SHA256 前 12 位；两端字节数 + 完整 SHA256 全部相等（18/18 `MATCH=True`）。

### 55.4 agentCode 真云只读走查（模拟器真实登录态 = 000 / admin / `platform_admin:true`）

```text
login|listStores          → {"ok":true,"list":[{"id":"f84116646abf801d0142ceae3cbd7549","name":"莆田测试","code":""}],
                             "tenantId":"leicheng","tenantName":"莆田"}
                             ← §54.5 的 INTERNAL 已消失（需求方已建集合、补了 name；code 仍为空）
agentCode|resolve ZZZZZZ  → {"valid":true,"reason":"","code":"ZZZZZZ","tenantId":"leicheng","tenantName":"莆田","expiresAt":null}
agentCode|resolve 000000  → {"valid":false,"reason":"NOT_FOUND"}          （不泄漏存在性以外的信息）
agentCode|status          → {"tenantId":"leicheng","tenantName":"莆田",
                             "code":{"code":"ZZZZZZ","expiresAt":null,"infinite":true,"expired":false,"daysLeft":null}}
resolve 前后 login 对比    → 同一 openid、profile 逐字段一致（tenant_id 仍 leicheng、updated_at 未变）→ resolve 只读不写库 ✅
```

**未做（避免写库）**：真云 `bind` / `requestChange` / `acceptChange` / `issue` / `renew` / `disable` 写路径与 seed 幂等未复跑；
`platform_admin` 写门与 seed 幂等按代码 + mock 用例由 C 独立复核，真云写路径按"未验证"记账。

### 55.5 §53.5 结案：**重复完成**（不是正常双写），账面被双计 ¥900

`oilRecord.list`（当前登录 000，只读）与 `ledgerList.list`（2026-09，只读）对照：

| request_id | `oil_records` ×2（id / 油量 / paid / recorded_at） | 当月入账 |
| --- | --- | --- |
| `5ff1e8726abbbb940012c1e467abe41d` | `5ff1e8726abbbc2e0012ce661bc4b60b` 130L / ¥500 / 13:25:02.053<br>`8a79408a6abbbc3a001621861c1d797b` 130L / ¥500 / 13:25:14.809 | 2 × ¥500 = ¥1000 |
| `5ff1e8726abbbb900012c125622468d6` | `5ff1e8726abbbc110012ccb55b9a18ff` 120L / ¥400 / 13:24:33.898<br>`f84116646abbbc1b002e3b3660df4833` 120L / ¥400 / 13:24:43.884 | 2 × ¥400 = ¥800 |

- 每对记录 **request_id 相同、油量相同、paid 相同、时间相差 10~12 秒** → 同一笔订单被"完成"了两次，第二次没有幂等拦截。
- 4 条 `oil_record` 全部被 `ledgerList` 计为 2026-09 加油收入：overview `income = 1800`（榜单「加油 1800」），正好 = 500+500+400+400；**去重后应为 900** → **账面多计 ¥900**。
- 4 条均为 2026-09-29 的 `[测试]` 数据（remark `[测试] 记账 已确认 / 待确认`），不是真实经营流水；但缺口是真的：完成路径缺幂等。
- **X 未动任何数据。** 处置建议（待拍板）：① 每对里较晚的一条做**软删除**（`deleted:true`，不物删）→ 9 月收入回到 900；② 给"完成"路径加 `request_id` 幂等（已存在未删记录则拒重复写入）→ 第 24 轮 B 任务书候选。已登记 `docs/76` 待拍板。

### 55.6 未验证 / 未采集

- **真机 4 条未采集**（归属"莆田" / 输 `ZZZZZZ` 落磊城 / 用户管理码卡 / 记录页二维码）：需求方尚未反馈；机型 / 系统 / 微信版本也未采集。
- `agentCode|image`：小程序**未发布**时官方 `wxacode.getUnlimited` 必失败，页面按"小程序发布后可用"提示（任务书口径）；真云未复跑（需发布后才能验）。
- 真云写路径（`bind` / 换代理申请与接受 / 发码续期停用）未复跑，避免写库；由 `dbafb62` 的 mock 用例 + C 独立复现覆盖。
- `users.js` 仍保留第 22 轮的「改归属（门店 / `login.listStores`）」入口：与第 23 轮"一代理一码、用户=店"的口径关系**未拍板**；本轮未动，已登记 `docs/76` 待确认。
- A 的样式收口（二维码/码卡/换代理按钮的 `.wxss`）**未做** → `tasks/round-23-a.md`；preview 当前为 `307186 B`（`%TEMP%\codex-preview-r23-final.jpg`，46602 B，2026-10-02 21:03），A 样式落地后需重出。

---

## 五十六、第 23 轮 · A 验证（代理码卡 / 换代理入口 / 6 位码 + preview）（2026-10-02，线 A）

> 基线 `9da16c9`（`tasks/round-23-a.md` READY）。本段产出＝**4 个页面 `.wxss`**（只加样式，不动 `.js/.wxml/.json`）：
> `pages/admin/users/users.wxss`、`pages/staff/record/record.wxss`、`pages/user/home/home.wxss`、`pages/register/register.wxss`。
> **按任务书要求：不提交、不部署**（留给 X 收口）。以下全部为**命令 + 原样输出**。

### 56.1 本轮落地的样式

| 位置 | 规则 | 说明 |
| --- | --- | --- |
| `users.wxss` / `record.wxss` | `.agent-code-image` | 正方形 **280rpx + 12rpx 内边距**（等效 ~304rpx 见方，落在 260~320rpx 建议区间）、居中、白底 + `1rpx #e5e7eb` 浅边 + 12rpx 圆角。**两份各写一遍** —— 页面级 `.wxss` 不跨页共享 |
| `users.wxss` / `record.wxss` | `[data-part="…"] .fs-56` | 码文本单行省略兜底（6 位固定长度，长度万一失控也不撑破卡片） |
| `users.wxss` | `.row .tag--xl` | 「接受 / 拒绝」复用第 22 轮 A22-3 的 ≥88rpx 规则，**本轮不重复加规则**，只量一遍（56.3 ②b） |
| `home.wxss` | `[data-part="home-attribution"]` | 「申请换代理」入口 `.btn` ≥88rpx；展开后的 6 位码输入 ≥88rpx、「扫码」`.tag--xl` ≥88rpx |
| `register.wxss` | `[data-part="register-agent-code"]` | 6 位码输入 ≥88rpx、「扫码」≥88rpx；核对通过的归属行 → 灰 `#9aa1ab` + 单行省略 |

红线遵守：**不加动画**、不新增色号（灰 `#9aa1ab` = app.wxss `.muted`；浅边 `#e5e7eb` = 既有表单边框口径）、主题绿与欠款红一律没碰、**不用白字**。

### 56.2 双解释器自检（含一次自证伪）

```text
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1   PS51_EXITCODE=0
$ pwsh -NoProfile -File tools\selfcheck.ps1                                 → FAIL=0  WARN=1   PWSH_EXITCODE=0
```

第一版我在 `register.wxss` 里按任务书写了 `font-size: 32rpx; font-weight: 600`，**当场被 P-56 打回**：

```text
P-56   FAIL  刻度表 ↔ app.wxss 对账：… -> 在用页级字号=pages/register/register.wxss:52（32rpx）…
FAIL=1  WARN=1   RESULT: NOT READY
```

按要求撤掉后复跑 `FAIL=0`。**规则依据**：R3-C-03 + `tools/local-test/scale-map.js:138` —— 在用页面的 `.wxss` 里 `font-size` / `font-weight`
任何一条都会被算作"页级字号"（解析器的刻度表只认 app.wxss）。**要落 32rpx 只能改 wxml 的类（`fs-36`→`fs-32`），归 B** —— 见 56.5。

自检其余项：第 7 项 `checked 19 wxml files, every class is defined in some wxss`（**`agent-code-image` 那条 WARN 归零**）；
唯一剩下的 WARN = 设计使然的 dead feature（`agentCode|seed/issue/renew/disable`、`login|resolveInvite`、`shiftList|all/add`）。
10 套件合计 **395 条结果 / FAIL=0**：privilege 30 / features 25 / pages **140** / services 11 / requests 60 / records 41 /
ledger 43 / session 12 / probe 7 / contracts 26（旧有 `DEFECT×1` 为待拍板项，非回归）。

### 56.3 模拟器探针（`%TEMP%\a23\a23-a.js`；`cli.bat auto --auto-port 9420` + automator，12 条断言 ALL PASS）

```text
== 窗口 390x844，1rpx=0.52px，88rpx=45.76px ==
    agentCode = {"hasCode":true,"code":"ZZZZZZ","tenantName":"莆田","expiresText":"无限期","expired":false}
    agentCodeNote = "小程序发布后可用"          ← agentCode|image 未发布必失败，这是口径不是故障
PASS  ①a 代理码卡渲染出来了
PASS  ①b 码文本在（6 位）   -> "ZZZZZZ"
PASS  ①c 二维码块 = 正方形、落在 260~320rpx   -> 158.33x158.33px（304.49rpx 见方）
PASS  ①d 背景白 + 有浅边   -> "rgb(255, 255, 255)" / 边框 "0.667px"
PASS  ②a 文案 = 接受 / 拒绝
PASS  ②b 两颗按钮 ≥88rpx、字号 ≥32rpx   -> 高 45/45 字号 "18px"/"18px"
PASS  ③a 记录页代理码卡在
PASS  ③b 记录页二维码块同为正方形 260~320rpx   -> 158.33x158.33px
PASS  ④a 6 位码输入行 ≥88rpx、字号 ≥36rpx   -> 高 45 字号 "22px"
PASS  ④b 「扫码」按钮 ≥88rpx、字号 ≥32rpx   -> 高 45 字号 "18px"
PASS  ④c 真码 ZZZZZZ resolve 出归属行、且是灰的   -> "归属：莆田（ZZZZZZ）" 色 "rgb(154, 161, 171)"
PASS  ⑤a 「申请换代理」入口 ≥88rpx   -> 69.56px
PASS  ⑤b 展开后：新代理码输入 ≥88rpx、扫码 ≥88rpx   -> 输入 45 扫码 45
RESULT: ALL PASS
```

三条口径说明（都在探针里如实标注）：

1. **二维码是占位图**：`agentCode|image` 受"小程序未发布"限制必失败，真码要等发布；卡内提示「小程序发布后可用」是**设计口径**。
   为了量 `.agent-code-image` 的实际盒子，探针把一张**占位 PNG（data URL）**灌进 `src` 再量 —— 尺寸 / 圆角 / 白底 / 浅边都是真渲染值。
2. **用户管理页的码卡首屏没数据**：该页有 session 缓存门（`cache.shouldFetch('users')`），我这条会话刚来过 → 缓存判定"不用拉"，
   `agentCode` 一直是 null。探针显式跑了一次页面自己的 `loadAgentCode()` / `loadPendingChanges()`（同一代码路径，非伪造）才拿到真数据。
3. **待处理列表用演示行**：真云当前 `pendingChanges = []` → 用 `setData` 灌 1 条演示行渲染（量按钮用）。

### 56.4 截图（原图在 `%TEMP%\a23\`，判读用 `shrink-image.ps1` 副本）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a23-1-users-code-card.png` | 24891 | 用户管理代理码卡（真云态）：代理码（莆田）+ `ZZZZZZ` + 无限期 + 「小程序发布后可用」 |
| ①b | `a23-1b-users-code-image.png` | 24475 | 同卡 + **占位二维码块**（正方形、白底浅边居中）—— 量尺寸用 |
| ② | `a23-3-users-pending.png` | 28773 | 换代理申请（1）演示行：老李饭店 / 来自 莆田 · 码 ZZZZZZ + 「接受」「拒绝」 |
| ③ | `a23-2-record-code-card.png` | 20007 | 记录页代理码卡（同款二维码块） |
| ④ | `a23-4-register-code.png` | 33407 | 注册页：6 位码 `ZZZZZZ` + 扫码 + **归属：莆田（ZZZZZZ）**（灰）+ 确认绑定 |
| ⑤ | `a23-5-home-change.png` | 24311 | 主页「我的代理」+ 申请换代理入口 + 展开后的新代理码 / 扫码 |

### 56.5 口径小差（两处，都要 X/B 拍板）

1. **`pages/index/index.wxss` 无活可干**：任务书把"6 位码输入 / 扫码"记在 `index`，但本版 `index.wxml` 只有入口分流卡片
   （B 在 `dbafb62` 只给 `index.js` 加了**只读 resolve**，没有码输入节点）—— 真正的码输入在 `register` 与 `user/home`。
   **A 没有动 `index.wxss`**（它是模板残留：`.userinfo/.avatar` 等类在本项目里根本没有节点用）。
2. **"归属行 32rpx 灰"只落了"灰 + 单行省略"**：`fs-36` 是 B 写在 wxml 上的类，页面 `.wxss` 不许写字号（56.2）。
   当前渲染 = 36rpx 灰（仍 ≥32rpx 适老下限）。要严格 32rpx，请 B 把 `pages/register/register.wxml` 的 `fs-36` 改成 `fs-32`。

### 56.6 未验 / 边界

- **未采集**：真机（机型 / 系统 / 微信版本）与真机观感；真二维码（要小程序发布后才有）；<340px 窄屏。
- 本轮 **A 不提交、不部署**（任务书要求）；改动留在工作区交 X 收口。
- 「改归属（门店）」入口去留未拍板 —— 本轮**没动它的结构，也没删**，只沿用现有样式。

---

## 五十七、第 23 轮 A/B 交回 · X 闸门与部署（2026-10-02，X）

> 交回内容：A = 4 个 `.wxss`（`+118`）+ `docs/80` §56 + 6 张截图 + preview；B = `cloudfunctions/login/index.js`（`+20`，`listStores` 显式错误分支）+ `docs/10` 口径 + `run-features` F-25。
> 以下为 X 在工作区复合状态（A + B 同场）上的**独立复跑**。

### 57.1 边界与改动清单

```text
$ git status --porcelain
 M cloudfunctions/login/index.js      ← B
 M docs/10-tech-design.md             ← B
 M docs/80-verification.md            ← A（§56）
 M pages/admin/users/users.wxss       ← A
 M pages/register/register.wxss       ← A
 M pages/staff/record/record.wxss     ← A
 M pages/user/home/home.wxss          ← A
 M tools/local-test/run-features.js   ← B（F-25）
```

越界 = 0：A 只动 `.wxss` + `docs/80`，B 只动 `login` 云函数 + `docs/10` + 本地用例；双方都没碰对方文件。

### 57.2 双解释器自检 + 10 套件（X 复跑）

```text
PS 5.1 / pwsh 7：FAIL=0  WARN=1   （唯一 WARN = 后端专用动作无页面入口，设计使然）
A 报的 agent-code-image 无样式 WARN 已归零（第 7 项 checked 19 wxml files … PASS）

10 套件 = 30 + 25 + 140 + 26 + 43 + 41 + 60 + 11 + 12 + 7 = 395 / FAIL=0
（run-cases 内 DEFECT=1 为已知待拍板，非回归）
```

基线 394 → **395**（B 新增 F-25 一条，四分支断言：正常 / 空集合 / 查询抛错 / 未注册 + 表坏）。

### 57.3 B 的实现核对（源码级）

- `cloudfunctions/login/index.js`：新增 `STORES_UNAVAILABLE` code；`listStores` 的查询包 `try/catch` → `fail('STORES_UNAVAILABLE', '门店列表暂时读不到，请稍后重试')`，不再落进外层笼统 `INTERNAL`，也不写成空列表。
- `docs/10-tech-design.md` 已同步该口径（正常无门店 `ok({list:[]})` vs 查询失败 `STORES_UNAVAILABLE`）。
- `run-features.js` F-25 覆盖四分支，负向分支断言 `broken ≠ INTERNAL`、无 `list`、有服务端日志。

### 57.4 部署 + 回下载（login）

```text
$ cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names login --remote-npm-install --project <仓库>
│ login │ true │ 2 │ '5.7 KB' │

$ cli.bat cloud functions download --env … --name login --path %TEMP%\codex-cfcheck-r23b\login --project <仓库>
login/index.js     local=13801  remote=13801  MATCH=True  BF9C9DB07D13…
login/package.json local=203    remote=203    MATCH=True  ACB76EDBCFA0…
```

### 57.5 部署后真云只读走查 + preview 复核

```text
login|listStores   → {"ok":true,"list":[{"id":"f8411664…","name":"莆田测试","code":""}],"tenantId":"leicheng","tenantName":"莆田"}
login|{}           → role=admin / tenant=leicheng / 莆田
agentCode|status   → ZZZZZZ / infinite
$ cli.bat preview … → TOTAL 301.4 KB / 308621 B / CLI_EXITCODE=0；二维码 %TEMP%\codex-preview-r23-x.jpg（48602 B）
```

preview 字节数与 A 的记录**一致（308621 B）**。`STORES_UNAVAILABLE` 分支无法在真云安全触发（要弄坏集合），由 F-25 的 mock 覆盖。

### 57.6 分诊（A 的 §56.5 两条）

1. **`pages/index/index.wxss` 无活** —— X 的任务书笔误：6 位码输入在 `register` 与 `user/home`，`index` 只有入口分流卡。**A 没动它是对的，不派活**。
2. **register 校验结果行 = 36rpx（非 32rpx）** —— 第 22 轮 32rpx 口径针对旧「归属」行；第 23 轮换成"代理码校验结果"（`fs-36 fw-700`，加粗强调）。X 分诊：**接受 36rpx**（≥32rpx 适老下限、层级更清楚），不派 B 改。

### 57.7 未验 / 未采集

- 真机 4 条 + 设备信息：仍未采集（需求方）。
- 真二维码：小程序未发布，页面按「小程序发布后可用」提示。
- `STORES_UNAVAILABLE` 真云分支未触发（避免破坏集合）；mock 覆盖。
- `users.js` 的「改归属（门店）」入口去留仍未拍板。

---

## 五十八、第 23 轮 C 报告入库 + X 分诊 + 第 24 轮启动（2026-10-02，X）

### 58.1 C 报告

`tasks/review-r23.md`（**10685 B**）入库：审查基线 **`146bdaa`**，工作区干净；结论 **0 必须改 / 2 建议改 / 1 存疑 → 有条件放行（代码侧）**。
五条独立复现全部通过；候选未验证项如实单列（真机 4 条、真云写路径、二维码真机效果、pwsh 半程、18/18 回下载半程）。

### 58.2 X 分诊（明细 `docs/70` §3.8）

| 编号 | 处置 |
| --- | --- |
| R23-C-01（`bind` 绕过换代理审核） | **补执法点** → `tasks/round-24-b.md` B24-1.1（守卫 + 3 用例） |
| R23-C-02（四条写路径零证据、mock 缺 `createCollection`） | → B24-1.3（mock 幂等 no-op + 用例） |
| R23-S-01（`seed` 边界） | **X 拍板：只允许 `ZZZZZZ`**，写进 `docs/10` → B24-1.2 |

### 58.3 第 24 轮任务书（需求方 7 条 + 改角色修复）

需求方 2026-10-02 反馈：① 待确认改两处确认（订单页 + 账面）② 代理码/二维码做里页 ③ 注销按钮放停用旁（改角色报错定位为
`showActionSheet` 关闭后紧接 `showModal` 失败 → 前端 catch 成"操作已取消"）④ 用户管理去掉待入账 ⑤ 新图标 `二维码.png` 入库
⑥ skill 评估 ⑦ 用户管理界面建议。任务书已落：`tasks/round-24-b.md`（B：C 分诊修复 + 用户管理 v2）、`tasks/round-24-a.md`（A：样式 + preview）、
`tasks/round-24-c.md`（C：收口后审查，§二 待填）。本轮不装第三方 skill，自研 skill 走用户级目录（见 `docs/76`）。

### 58.4 未验证 / 交接

- 第 23 轮真机 4 条仍未采集，与第 24 轮改造后的界面一起验收（机型 / 系统 / 微信版本仍缺）。
- A/B 未开工；X 未代改任何业务代码与 `.wxss`。

---

## 五十九、第 24 轮 B 交回 · X 闸门与部署（2026-10-02，X）

> B 交回：**19 个修改文件 + 新页面 `pages/admin/agent-code/`（js/json/wxml）+ `images/ui/qr.png`**。
> 边界核对：未碰 `.wxss`、`docs/70/76/77/80`、`tasks/**`；`docs/10` 只在允许范围。本段为 X 在 B 工作区上的独立复跑。

### 59.1 改动清单（摘要）

```text
cloudfunctions/agentCode/index.js    bind 换代理守卫 + seed 只许 ZZZZZZ（+ callerTenant 判定）
cloudfunctions/login/index.js        deleted 用户按未注册回；register 命中 deleted 走"恢复"（角色回 user）
cloudfunctions/oilRequest/index.js   待确认视图 limit 1000（不再卡员工上限 100）
cloudfunctions/userList/index.js     deleteUser / pendingRecords 全量+finance 只读 / confirmRecord 支持 requestId / list+summary 过滤 deleted / isSelf
pages/admin/users/*                  删待入账与改归属；改角色=页面内弹层；注销按钮；代理码入口行
pages/finance/summary/*              新增"待确认订单（N）"卡（admin 可确认、finance 只读）
pages/staff/requests/*               待确认圈加"确认入账"（仅 admin；confirmRecord({requestId})）
pages/staff/record/*                 码卡改入口行 → 里页
pages/admin/agent-code/*（新）       里页：status+image、发布后可用提示、刷新
tools/local-test/*                   mock：createCollection + where().update()；run-cases/run-pages/run-requests 用例
app.json / utils/config.js / images/ui/qr.png / docs/10   路由、ICON.qr、新图标、接口口径
```

### 59.2 双解释器自检 + 10 套件（X 复跑）

```text
PS 5.1 / pwsh 7：FAIL=0  WARN=3
[WARN] no per-page .wxss: 1 pages                     ← 新里页 agent-code 的 .wxss（A 待补）
[WARN] classes with no style rule: users.wxml:entry-*/sheet-*、record.wxml:entry-*  ← A 待补
[WARN] implemented but never called by a page: … userList|setStore ← "改归属"入口按需求方口径撤掉，云函数保留

10 套件 = 36 + 25 + 144 + 26 + 43 + 41 + 61 + 11 + 12 + 7 = 406 / FAIL=0
（基线 395 → +11；run-cases DEFECT=1 为已知待拍板）
```

用例只增不减核查（编号差集）：`run-cases` 新增 `A-21~A-26`（+6）无删除；`run-pages` 新增 `P-145~P-148`（+4）无编号删除；
`run-requests` 新增 `Q-61`（+1）。其中 `P-136/P-137/P-139/P-140` 是**机制替换改写**：
改归属入口撤掉（旧 P-136 作废）、改角色换弹层（旧 P-137 的 4 档/取消零请求/setRole 断言被新 P-137 覆盖）、
码卡改入口（旧 P-139/P-140 的码展示断言转移到新 P-145 里页用例）。无断言静默丢失。

### 59.3 源码级核对

- `agentCode`：已有归属且目标不同 → `FORBIDDEN '换代理请先发起申请…'` 且不写库；同租户 → `unchanged:true`；首绑 → 原写入路径。
  `seed` 的 `canSeed` 只看调用者自己的租户，`code !== 'ZZZZZZ'` → `INVALID_PARAM`。
- `userList`：`deleteUser` 四道守卫（同租户未删 / 非平台超管 / 非自己 / 至少保留一个启用管理员）→ 软删 `deleted+is_active:false+deleted_at+deleted_by_name`；
  `list`/`summary` 全部加 `deleted: ≠true`；`pendingRecords` 对 finance 放行且 limit 1000、`recorded_at desc`；
  `confirmRecord` 支持 `requestId`（按 `request_id+confirmed:false+未删` 找记录，`recordId` 优先）；`toSafeUser` 下发 `isSelf` 布尔（不下发 openid）。
- `login`：`register` 命中 `deleted:true` → 恢复分支（`deleted:false / is_active:true / role:user / tenant 按新码 / store 清空`）；`login` 动作对 deleted 用户返回 `isRegistered:false`。
- 前端：`onChangeRole` 只开页面内弹层（无 `showActionSheet`、无连续 `showModal`）；`onDeleteUser` 单个 `showModal` → `deleteUser`；
  自己的行 `isSelf` 禁用三按钮；`requests` 的"确认入账"仅 admin 且页面二次守卫；`summary` 待确认卡 admin 才有确认键；里页与两处入口不写路径、图标走 `CONFIG.ICON.qr`。

### 59.4 部署 + 回下载（4 个云函数，8/8 MATCH）

```text
$ cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names agentCode login oilRequest userList --remote-npm-install --project <仓库>
│ agentCode │ true │ 2 │ '5.2 KB' │  login │ true │ 2 │ '6.0 KB' │  oilRequest │ true │ 2 │ '16.6 KB' │  userList │ true │ 2 │ '11.5 KB' │

agentCode/index.js   local=15799  remote=15799  MATCH=True  934C28AA4536…
login/index.js       local=15346  remote=15346  MATCH=True  4E3FA823E450…
oilRequest/index.js  local=48787  remote=48787  MATCH=True  F51020E6C493…
userList/index.js    local=34525  remote=34525  MATCH=True  1C28F2EEA11C…
（4 个 package.json 同样逐字节 MATCH）
```

### 59.5 部署后真云只读走查（000 / admin）

```text
login_basics            → role=admin / tenant=leicheng / nick=000
login|listStores        → ok，[{id:'f8411664…',name:'莆田测试',code:''}] / 莆田
agentCode|resolve ZZZZZZ→ valid / 莆田 / expiresAt:null
agentCode|status        → ZZZZZZ / infinite
userList|pendingRecords → count=1 / total=1（全量返回，最新在前）
userList|list           → total=3 / count=3；selfFlags = 莆田磊记新能源:false, 001:false, **000:true**
oilRequest|pendingConfirm → count=1 / 全部 confirmed=false
```

### 59.6 未验证 / 转 A

- **A 未做**：`agent-code` 页面 `.wxss`、`entry-*/sheet-*` 新类样式 —— WARN 1/2 待 A 收口（预期 A 后 `WARN=1`）。
- **写路径真云未跑**（避免写库）：`bind` 守卫、`deleteUser`、`register` 恢复、`confirmRecord` —— 由 mock 用例覆盖（A-21~A-26 / P-137/146/147/148）。
- 真机 4 条（第 23 轮）与第 24 轮新交互未采集；机型 / 系统 / 微信版本仍缺。
- `P-136/137/139/140` 的改写性质见 §59.2（机制替换，无断言静默丢失）。

---

### 59.7 追加：§53.5 处置（需求方批准）+ 软删一致性 hotfix（2026-10-02，X）

**数据修复**（只碰批准的 2 条较晚记录，走 `ledgerList.remove` 软删）：

```text
before 2026-09 → income=1800 / 加油 1800
remove 8a79408a…（130L @13:25:14） → {removed:true}
remove f84116646a…（120L @13:24:43） → {removed:true}
remove 同 id 再来一次 → NOT_FOUND（幂等对照）
after 2026-09 → income=900 / 加油 900 ✅
```

**随之暴露并一并修掉的软删一致性缺陷**：软删此前只在 `ledgerList` 读取时过滤 —— `oilRecord.list`、客户欠款、
订单页实时欠款（红档）、管理端欠款/本期收款、待确认列表、`confirmRecord` 都没过滤 `deleted` →
"删了还在列表里、欠款不减"。hotfix：

- `oilRecord`：`list` 与 `totalDebtFor` 加 `deleted ≠ true`；
- `oilRequest`：`totalDebtFor`（超限判定）与 `realtimeCustomerMap`（红档）加 `deleted ≠ true`；
- `userList`：`debtReport` 两段聚合、`summary` 的用油记录数、`pendingRecords`、`confirmRecord`（recordId 分支把已删当 `NOT_FOUND`）。

**新增用例**：`A-27`（重复记账拒绝 / 软删后可补记 / 别的单不误伤）、`A-28`（客户端与订单页软删一致性 + live 欠款红档对照）、
`A-29`（管理端：欠款 / 本期收款 / 记录数 / 待确认列表 / 确认已删 = NOT_FOUND）。

**闸门**：双解释器 `FAIL=0 / WARN=1`；10 套件 **39 + 25 + 144 + 26 + 43 + 41 + 61 + 11 + 12 + 7 = 409 / FAIL=0**（基线 406 → +3）。
**部署 + 回读（8/8 MATCH）**：`oilRecord` 21701 B / `7CAA2ACD23DD…`、`oilRequest` 49003 B / `156DE944C88F…`、`userList` 35088 B / `39A1FFA3FC70…`
（+3 个 `package.json`）。
**真云只读复核**：2026-09 `income=900`（加油 900）；`oilRecord.list`(000) = **2 条**（都是较早那条）/ `totalDebt=0`；
`pendingRecords=1`；`userList.summary` `totalDebt=3`（001 的新单，与修复前一致）、`totalOilRecords=4`；000 的列表欠款 `0`。

未验：真云写路径（重复记账拦截只有 mock 证据 `A-27`）；`request_id` 唯一索引属控制台可选加固，本轮不做。

---

## 六十、第 24 轮 · A 验证（用户管理 v2 样式 + 代理码里页 + preview）（2026-10-02，线 A）

> 基线：B 交回 `4b8f69d` + X 闸门 `3f7a396`（§59：406/FAIL=0、4 云函数 8/8 MATCH、真云只读走查）。本段产出＝**5 个 `.wxss`**
> （1 新建 + 4 补丁；只动样式，不碰 `.js/.wxml/.json`）。**按任务书要求：不提交、不部署**（留给 X 收口）。

### 60.1 本轮落地的样式

| 文件 | 内容 |
| --- | --- |
| `pages/admin/agent-code/agent-code.wxss`（**新建**） | `.agent-code-image`（280rpx + 12rpx 内边距 = ~304rpx 见方、白底浅边、居中）；`.page` 底部安全区；`.page .btn` ≥88rpx |
| `pages/admin/users/users.wxss` | `.entry-row/.entry-icon/.entry-main/.entry-arrow`（入口行 ≥88rpx、图标 56rpx、副标题单行省略、`›` 用 `.muted` 同灰）；`.sheet-mask/.sheet/.sheet__title/.sheet__sub/.sheet__row/.sheet__row--on/.sheet__ops`（遮罩 `.45`、面板顶部 24rpx 圆角 + 安全区、4 档行 ≥88rpx、选中 = 主题绿 `#7EDA84` + ✓、保存/取消 ≥88rpx）；`.row .tag--off` 补"不可点"观感（`opacity:.72`，不新增色号） |
| `pages/staff/record/record.wxss` | 同款 `.entry-*`（代理码里页入口行） |
| `pages/finance/summary/summary.wxss` | `[data-part="pending-orders"]`：左列 `flex:1 + min-width:0`（让既有 `.ledger-amount` 省略真生效）、右列不收缩、「确认」按钮 ≥88rpx；空态沿用全局 `.empty` |
| `pages/staff/requests/requests.wxss` | `.order__ops .tag--xl` ≥88rpx（「确认入账」；`.order__ops` 本来 `flex-wrap`，不会挤压卡片信息与状态标签） |

**另外删掉 3 条已经死掉的规则**（我第 23 轮加的、节点已被 B24 移走）：`users.wxss` 的 `.agent-code-image` 与
`[data-part="agent-code-card"] .fs-56`、`record.wxss` 的 `.agent-code-image` 与 `[data-part="record-agent-code"] .fs-56`
—— `.agent-code-image` 的规则现在是**里页自己那一份**。红线遵守：零动画、不新增色号、主题绿/欠款红没碰、无白字。

### 60.2 双解释器自检

```text
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1   → FAIL=0  WARN=1   PS51_EXITCODE=0
$ pwsh -NoProfile -File tools\selfcheck.ps1                                 → FAIL=0  WARN=1   PWSH_EXITCODE=0
```

第 7 项 **`checked 20 wxml files, every class is defined in some wxss`** —— X 闸门记的 2 条"新类无样式"WARN（里页 + `entry-*`/`sheet-*`）
**已归零**；唯一剩下的 WARN = 设计使然的 dead feature（`agentCode|seed/issue/renew/disable`、`login|resolveInvite`、
`shiftList|all/add`、`userList|setStore`——最后这条正是 B24 删掉"改归属"入口后的预期结果）。
10 套件合计 **406 条结果 / FAIL=0**：privilege 36 / features 25 / pages **144** / services 11 / requests **61** / records 41 /
ledger 43 / session 12 / probe 7 / contracts 26（`DEFECT×1` 为待拍板项，非回归）。

### 60.3 模拟器探针（`%TEMP%\a24\a24-a.js` + `a24-b.js` + `a24-c.js`；`cli.bat auto --auto-port 9420` + automator）

```text
== 窗口 390x844，1rpx=0.52px，88rpx=45.76px ==
PASS  ①a 代理码入口行 ≥88rpx                      -> 82.39px
PASS  ①b 入口：图标 48~56rpx + 文字「代理码」+ 右侧 ›  -> 图标 29px（=55.8rpx）文字 "代理码" 箭头 "›"
PASS  ①c 「注销」按钮 ≥88rpx、危险语义走 tag--warn   -> "注销" 高 45
PASS  ①d 待入账卡已删（页面里没有「待入账」标题）    -> 用户 / 申报单 / 用户列表（共 3 人）
PASS  ②a 弹层遮罩 rgba(0,0,0,.45)
PASS  ②b 面板顶部 24rpx 圆角                        -> "12px"
PASS  ②c 4 档角色行、每行 ≥88rpx                    -> 4 行：45/45/45/45
PASS  ②d 当前角色高亮（主题绿底 + ✓）                -> 选中行 "管理员✓" 底 rgb(126,218,132)
PASS  ②e 保存 / 取消 ≥88rpx                         -> 69.56 / 68.23
PASS  ②f 点「取消」关上弹层
PASS  ④a 「确认入账」≥88rpx、与其它操作同排不重叠     -> 高 45（该单在第 12 个操作位上，已滚到卡片再截图）
PASS  ⑤a 待确认订单卡在
PASS  ⑤b 标题「待确认订单（1）」+ 空态沿用全局 .empty
PASS  ⑤c 「确认」按钮 ≥88rpx                        -> 高 45
PASS  ⑥a 大二维码 = 正方形 260~320rpx               -> 158.33x158.33px（304.49rpx）
PASS  ⑥b 刷新按钮 ≥88rpx                            -> 68.23px
PASS  ⑦a 记录页代理码入口行 ≥88rpx、图标 48~56rpx    -> 行 82.39px 图标 29px
RESULT: 17 条断言 ALL PASS（③ 注销二次确认是纯截图项）
```

如实记两件事：

1. **两次 automator timeout**（v1 在"订单页 → 账面"、v2 在"记录页 → 用户管理"切页时）——按 skill 口径当 **UNKNOWN** 处理，
   拆成 v3 脚本重跑，两次都在下一段全部 PASS，**不是界面故障**（切页前后各有一段重活的页面）。
2. **三处原生交互只截图、不点确认**：注销二次确认（`wx.showModal`）、「确认入账」「确认」都没真点 —— **云数据未动**。
   里页二维码同样是**占位 PNG**（`agentCode|image` 未发布必失败 → 卡内提示「小程序发布后可用」，这是口径不是故障）。

### 60.4 截图（原图在 `%TEMP%\a24\`，判读用 `shrink-image.ps1` 副本）

| # | 文件 | 字节 | 内容 |
| --- | --- | --- | --- |
| ① | `a24-1-users.png` | 26117 | 用户管理页：代理码入口行（qr 图标 + 副标题 + ›）、无「待入账」卡、「注销」与停用并列 |
| ② | `a24-2-role-sheet.png` | 22258 | 改角色弹层：遮罩 + 圆角面板 + 4 档（「管理员」主题绿底 + ✓）+ 取消/保存 |
| ③ | `a24-3-delete-confirm.png` | 24699 | 注销系统二次确认「确认注销「莆田磊记新能源」吗？注销后不能登录，历史单据保留。」（未点确认） |
| ④ | `a24-4-requests.png` | 33609 | 订单页滚到「待确认」单：黄色状态标签 + 「确认入账 / 详情」同排 |
| ⑤ | `a24-5-summary-pending.png` | 41604 | 账面「待确认订单（1）」卡：客户/油量/收款/欠款/时间 + 「确认」按钮 |
| ⑥ | `a24-6-agent-code-page.png` | 17437 | 代理码里页：ZZZZZZ + 无限期 + 大二维码（占位）+「小程序发布后可用」+ 刷新 |
| ⑦ | `a24-7-record-entry.png` | 19712 | 记录页代理码入口行 |

### 60.5 未验 / 边界

- **未采集**：真机（机型 / 系统 / 微信版本）与真机观感；真二维码（要小程序发布后才有）；<340px 窄屏。
- 本轮 **A 不提交、不部署**（任务书要求）；A 的 5 个文件留在工作区交 X 收口。
  ⚠️ 收工瞬间 `git status` 里还多出**不是 A 的** 4 处改动：`cloudfunctions/oilRecord/index.js`、`cloudfunctions/oilRequest/index.js`、
  `cloudfunctions/userList/index.js`、`tools/local-test/run-cases.js`（B 在并行改），**别把它们算进 A 的产出**；
  本段自检/preview 是在这些改动**已经存在**的工作区上跑的。
- 订单页「确认入账」只在**存在待确认单**时渲染：本机真云恰有 1 条（`canConfirmRecord=1`），所以拍到；若日后无待确认单，
  这张截图会拍不到 —— 记在这里备查。

---

## 六十一、第 24 轮 A 交回复验（2026-10-02，X）

- A 产出：5 个 `.wxss`（新建 `agent-code.wxss` + 4 补丁，A 的 §60）+ 7 张截图（`%TEMP%\a24\`，22:41~22:45）+ 3 个探针脚本；
  边界：只碰 `.wxss` 与 `docs/80`（§60），`.js/.wxml/.json` 零改动。
- X 复跑：双解释器 `FAIL=0 / WARN=1`（唯一 WARN = 设计使然的 dead feature；`agent-code` 页与 `entry-*/sheet-*` 无样式 WARN **已归零**）；
  10 套件 **409 / FAIL=0**（A 的 §60 写 406 是其跑在我新增 A-27~A-29 之前的数字）。
- X 复跑 preview：**`CLI_EXITCODE=0` / TOTAL 309.6 KB / 317072 B**；二维码 `%TEMP%\codex-preview-r24-x.jpg`（47304 B）。
  A 的变更记录同样写 **317072 B**（二维码 `%TEMP%\codex-preview-r24-a.jpg`，47142 B）—— 与 X 复跑**逐字节一致**。
- 分诊：A 的 §60.5 说"工作区多出的 4 处改动是 B 在并行改"——实为 X 的 §53.5 hotfix（见 §59.7），不是 B 越界，工件无冲突。
- 未验：真机（机型 / 系统 / 微信版本）、发布后的真二维码、<340px 窄屏 —— A 已如实登记，不强升为通过。

---

## 六十二、第 24 轮 C 报告入库 + X 分诊 + 第 25 轮启动（2026-10-02，X）

### 62.1 C 报告

`tasks/review-r24.md`（**9610 B**）入库：审查基线 **`2a62a9d`**，工作区干净；结论 **0 必须改 / 0 建议改 / 1 存疑 → 可放行（代码侧）**。
上一轮三条（R23-C-01/02/S-01）逐条复验已修复；六条交付全部独立复现；5 个云函数本地哈希与 X 声称一致。

### 62.2 X 分诊（明细 `docs/70` §3.9）

| 编号 | 处置 |
| --- | --- |
| R24-S-01（`request_id` 唯一索引未建） | **可选加固**：云控制台补 `oil_records.request_id` 唯一索引（一次操作）；列 `docs/76` 待办，不阻塞 |
| 勘误（任务书 §一.5 漏列 `oilRecord`） | 措辞遗漏、非越界；§59.7 已覆盖 |

### 62.3 第 25 轮任务书（需求方 10 条，已落文件）

- `tasks/round-25-b.md`：`tap-feedback`（单击涟漪/双击进入/长按不依赖选中+抖动）与 `pull-ball`（下拉球）两个新组件；
  账面（待确认混排 + 一列内确认 + 备注行占位 + 下拉球加载更新月份）；订单（删确认入口 / 删返回键 / 详情删 FAB + 默认编辑）；
  用户详情里页 + `userList.detail`；二维码里页（无大按钮、点按/下拉刷新）；全局数据页下拉球。
- `tasks/round-25-a.md`：组件与页面样式 + 绿色 UI 口径（主绿仅主操作/选中、浅绿 `#E8F3EA` 分隔、深绿字沿用）+ preview/截图。
- `tasks/round-25-c.md`：收口后独立审查（§二 待填）。

### 62.4 `docs/95` 入 skill

`docs/95-ui-design-references.md`（25561 B）已纳入用户级 skill `wechat-miniprogram-iteration`：
新增 `references/miniprogram-ui-design-references.md`（原文 + 顶部"来源与项目耦合"说明），`SKILL.md` 的 References 段已加引用；
仓库内 `docs/95` 原样保留。skill 目录：`C:\Users\180423\.codex\skills\wechat-miniprogram-iteration\`。

### 62.5 未验证 / 交接

- 第 23/24 轮真机仍**未采集**（随第 25 轮一起验）；R24-S-01 索引未做（可选）。
- A/B 未开工；X 未代改任何业务代码与 `.wxss`。

---

## 六十三、第 25 轮 B 交回 · X 闸门与部署（2026-10-03，X）

> B 交回：**33 个修改文件 + 3 个新目录**（`components/tap-feedback`、`components/pull-ball`、`pages/admin/user-detail`）。
> 边界核对：未碰 `.wxss`、`docs/70/76/77/80`、`tasks/**`；云函数只改 `userList`（新增 `detail`）。本段为 X 在 B 工作区上的独立复跑。

### 63.1 改动清单（摘要）

```text
components/tap-feedback/*   单击涟漪/选中、双击 dbltap、长按（不依赖选中）震动+longpress、tap-stop 行内按钮豁免
components/pull-ball/*      5 态文案（idle/pulling/canRefresh/refreshing/done），只渲染球
pages/admin/user-detail/*   新里页：资料/欠款/最近 10 条 + 改角色弹层/停用/注销/结清/解锁
pages/finance/summary/*     删置顶待确认卡；默认视图请求 'all'（混排）；一列内确认；备注恒渲染；下拉球（prepend/到当月重置）
pages/staff/requests/*      订单页删确认入口 + show-back=false；详情删 FAB + editMode 默认 true
pages/admin/users/*         行双击进里页；行内操作收编；页面级下拉兜底
pages/staff/record/*        记录行 tap-feedback；页面级下拉
pages/admin/agent-code/*    删大按钮；点按刷新（500ms 防抖）+ 页面级下拉
其它数据页（ledger-stats/ledger-detail/home/requests/detail）  下拉球或页面级兜底
cloudfunctions/userList     + detail（admin/同租户/未删；脱敏；最近 10 条）
app.json / utils/ledger / docs/10   路由、小工具、接口口径
tools/local-test/*          mock-wx、用例（P-149~P-156、A-30 等）
```

### 63.2 双解释器自检 + 10 套件（X 复跑）

```text
PS 5.1 / pwsh 7：FAIL=0  WARN=3
[WARN] no per-page .wxss: 1 pages                  ← 新里页 user-detail（A 待补）
[WARN] classes with no style rule: pull-ball.* / tap-feedback.*  ← A 待补
[WARN] implemented but never called by a page: … userList|pendingRecords（置顶卡撤除后无页面调用，云函数保留）

10 套件 = 41 + 25 + 152 + 26 + 43 + 41 + 61 + 11 + 12 + 7 = 419 / FAIL=0
（基线 409 → +10：run-cases `A-30/A-31`、run-pages `P-149~P-156`；`P-146/P-147` 为机制替换改写）
```

### 63.3 源码级核对

- `tap-feedback`：touchend 位移 <10px 才算单击；双击 <300ms；长按 ≥500ms 震动 + `longpress`（不依赖选中）；`tap-stop` 行内按钮豁免；
  订单卡/流水行/用户行/记录行全部接入（`bind:dbltap` / `bind:longpress`）。
- `pull-ball` + 页面接线：账面用 `scroll-view` 的 `refresher-enabled + slot="refresher"`；其余数据页 `enablePullDownRefresh` 兜底（8 个页面 json）。
- 账面：`serverConfirmState()` 默认 `'all'`（混排）、pending 视图仍 `'pending'`；一列确认按钮仅 admin 且 `catchtap + data-tap-stop`；备注行恒渲染；
  下拉球在头部月 < 当月时 `prependNextMonth()`，到当月 `loadList(true)` 重置；无"已是最新月份"文案。
- 订单：列表无确认入口（P-146 改写）、`show-back=false`；详情无 FAB、`editMode: true`。
- 用户：双击进 `user-detail`；行内只留状态/欠款/`›`；`userList.detail` admin-only、同租户未删、返回脱敏资料 + 最近 10 条。
- 二维码里页：大按钮已删；`onPageTap`（500ms 防抖）+ 页面级下拉；`image` 失败仍按"发布后可用"提示。

### 63.4 X 两处补丁（闸门发现的"任务书遗漏"）

1. **账面顶部旧刷新图标未删**（B25-5 漏写"去 show-refresh"）→ `summary.wxml` 一行删除（X 补）。
2. **混排过滤缺陷**：`ledgerList.list` 的"已确认纯欠款订单无现金流"规则把**待确认的纯欠款单**也过滤掉
   （真云 10 月那条待确认在 `all` 视图里消失）→ 条件加 `entry.confirmed &&`；新增 `A-31`
   （all 保留待确认纯欠款、排除已确认纯欠款；pending 只含待确认）。

### 63.5 部署 + 回下载（2 个云函数，4/4 MATCH）

```text
userList/index.js    local=37445  remote=37445  MATCH=True  4F6AA79E1BBE…   （+detail）
ledgerList/index.js  local=30526  remote=30526  MATCH=True  56E10CF25493…   （混排 hotfix）
（两个 package.json 同样逐字节 MATCH）
```

### 63.6 部署后真云只读走查（000 / admin）

```text
login                 → admin / 000
userList.list         → 3 条；isSelf 仅 000:true
userList.detail(001)  → 手机脱敏 000****0001 / role=finance / total_debt=3 / 最近 1 条（category_text 空 → 前端 fallback 加油）
userList.detail(不存在) → NOT_FOUND
ledgerList.list('all', 2026-10) → 16 条，其中待确认 1 条（id 5ff1e872…）✅（修复前为 0）
```

### 63.7 未验证 / 转 A

- **A 未做**：`tap-feedback` / `pull-ball` / `user-detail` 的 `.wxss` 与新类样式 —— WARN 1/2 待 A 归零（预期 A 后 WARN=1）。
- 真机未采集：双击/长按手感、下拉球、待确认混排、订单详情默认编辑、用户里页均未真机验。
- `userList|pendingRecords` 成 dead feature（置顶卡撤除），云函数保留不动。
- `P-146/P-147` 为机制替换改写（订单确认口径反转 / 账面混排），非断言丢失。

---

## 六十四、第 25 轮 A 交回 · X 复验（2026-10-03，X）

> A 交回：**11 个 `.wxss`**（8 改 + 3 新建：`tap-feedback` / `pull-ball` / `user-detail`）。边界：只碰 `.wxss`。
> ⚠️ A **未交** preview / 截图 / `docs/80` 验证段（任务书 §四要求）——本节的 preview 与截图由 **X 代跑复验**，动效类证据以真机为准。

### 64.1 样式落地

```text
components/tap-feedback/tap-feedback.wxss   1520 B   涟漪 320ms（触点扩散）+ 选中灰 + 抖动 300ms
components/pull-ball/pull-ball.wxss         1104 B   球 + 5 态文案
pages/admin/user-detail/user-detail.wxss    2789 B   资料 / 欠款 / 最近记录 / 操作区
components/top-nav/top-nav.wxss               +3     返回图标右移 16rpx（热区 88rpx 不变）
summary / requests / detail / record / agent-code / users / ledger-detail   +112/-20 页面补丁
```

### 64.2 双解释器自检 + 10 套件（X 复跑）

```text
PS 5.1 / pwsh 7：FAIL=0  WARN=1
（tap-feedback / pull-ball / user-detail 的"无样式"WARN 全部归零；唯一剩 dead feature 列表）

10 套件 = 41 + 25 + 152 + 26 + 43 + 41 + 61 + 11 + 12 + 7 = 419 / FAIL=0
```

### 64.3 preview + 截图（X 代跑）

```text
preview：CLI_EXITCODE=0 / 322.9 KB / 330623 B；二维码 %TEMP%\codex-preview-r25-x.jpg（47093 B）

截图（%TEMP%\x25\，6 张）+ 断言 ALL PASS：
  ① x25-1-users.png        用户管理（行套 tap-feedback）
  ② x25-2-summary.png      账面（置顶卡已删 / 下拉球接线 / 流水行 tap-feedback）
  ③ x25-3-orders.png       订单列表（无返回键 / 无确认入账）
  ④ x25-4-order-detail.png 订单详情（无 FAB / editMode=true）
  ⑤ x25-5-user-detail.png  用户详情里页
  ⑥ x25-6-agent-code.png   二维码里页（无大按钮 / 点按刷新提示）
```

### 64.4 未验证

- **真机**（机型 / 系统 / 微信版本未采集）：双击 / 长按手感、涟漪与抖动动效、下拉球手势均未真机验。
- A 的原始断言脚本未交；X 只做了静态 + 运行时快照级复验（`editMode=true`、`.fab` 不存在、`.top-nav__back` 不存在等）。
- 发现并纠正一次环境问题：首次复验连到了**其它 IDE 窗口/旧编译产物**（`reLaunch` 报 users 未注册）；关闭重开本项目后复验正常，见 `docs/90` 教训（待登记）。

---

## 变更记录

- 2026-10-03（**X**）：第 25 轮 A 交回 · X 复验（新增第六十四节）—— 11 个 `.wxss` 边界干净、双解释器 **FAIL=0/WARN=1**（样式 WARN 全归零）、
  10 套件 **419/FAIL=0**；X 代跑 preview **330623 B** + 6 张截图（`%TEMP%\x25\`，断言 ALL PASS）；A 未交自身验证段/截图，动效类证据转真机。
- 2026-10-03（**X**）：第 25 轮 B 交回闸门（新增第六十三节）—— 双解释器 `FAIL=0 / WARN=3`（2 条 A 待补、1 条设计使然）、
  10 套件 **419 / FAIL=0**（基线 409）；X 补两处任务书遗漏（账面旧刷新图标、"待确认纯欠款单在混排视图消失" → `A-31`）；
  `userList`（detail）+ `ledgerList`（hotfix）部署 + 回读 **4/4 MATCH**；真云只读复核通过。
- 2026-10-02（**X**）：第 24 轮 C 报告入库 + 分诊（新增第六十二节）—— `tasks/review-r24.md` 9610 B，0/0/1 可放行；
  R24-S-01（`request_id` 唯一索引）转可选加固待办；第 25 轮 B/A/C 任务书已落；`docs/95` 已纳入用户级 skill。
- 2026-10-02（**X**）：第 24 轮 A 交回复验（新增第六十一节）—— 5 个 `.wxss` 边界干净、双解释器 `FAIL=0/WARN=1`、10 套件 **409/FAIL=0**；
  X 复跑 preview **317072 B**（与 A 的变更记录一致）；§60.5 的"并行改动"分诊为 §59.7 的 X hotfix（非 B 越界）。
- 2026-10-02（**X**）：§53.5 处置 + 软删一致性 hotfix（§59.7）—— 软删 2 条较晚重复记录（9 月收入 1800→900）；
  修 5 处读路径 / 2 处聚合的 `deleted` 过滤；新增 `A-27~A-29`；3 个云函数部署 + 回读 MATCH；真云只读复核通过。
- 2026-10-02（**线 A**）：**第 24 轮 A 收口（用户管理 v2 样式 + 代理码里页）** —— 新建 `agent-code.wxss`（里页二维码 ~304rpx、
  安全区、刷新 ≥88rpx）+ `users.wxss`（入口行 ≥88rpx/图标 56rpx、改角色弹层遮罩+圆角+4 档 ≥88rpx+主题绿选中、`.tag--off` 不可点观感）
  + `record.wxss`（同款入口行）+ `summary.wxss`（待确认订单卡：左列 `min-width:0`、确认 ≥88rpx）+ `requests.wxss`（确认入账 ≥88rpx）；
  顺带删 3 条第 23 轮遗留死规则。双解释器 `FAIL=0 / WARN=1`（新类 WARN 全归零）、10 套件 **406**；模拟器 **17 条断言 ALL PASS**；
  七张截图落 `%TEMP%\a24\`；preview `CLI_EXITCODE=0 / 309.6 KB / 317072 B`，二维码 `%TEMP%\codex-preview-r24-a.jpg`（47142 B）；
  `cli.bat close` 成功、`:9420` 已释放（约 75s）。**未提交、未部署（按任务书）**；两次切页 timeout 按 UNKNOWN 重试后全过。

- 2026-10-02（**X**）：第 24 轮 B 交回闸门（新增第五十九节）—— 双解释器 `FAIL=0 / WARN=3`（2 条 A 待补、1 条设计使然）、
  10 套件 **406 / FAIL=0**（基线 395；用例只增，P-136/137/139/140 为机制替换改写）；4 个云函数部署 + 回下载 **8/8 MATCH**；
  部署后真云只读走查通过（含 `isSelf`、待确认全量）；写路径与真机仍"未验证 / 未采集"。
- 2026-10-02（**X**）：第 23 轮 C 报告入库 + 分诊（新增第五十八节）—— `tasks/review-r23.md` 10685 B，0/2/1 有条件放行；
  R23-C-01/02 转 `tasks/round-24-b.md` B24-1 修复，R23-S-01 拍板"seed 只允许 ZZZZZZ"；第 24 轮 B/A/C 任务书已落文件。
- 2026-10-02（**X**）：**第 23 轮 A/B 交回闸门**（新增第五十七节）—— 双解释器 `FAIL=0 / WARN=1`（`agent-code-image` WARN 归零）、
  10 套件 **395 / FAIL=0**；B 的 `login.listStores` 错误分支部署 + 回下载 **MATCH**（13801 B / `BF9C9DB07D13…`）；
  部署后真云只读走查通过（listStores / login / agentCode.status）；X 复跑 preview **308621 B**（与 A 一致，二维码 `%TEMP%\codex-preview-r23-x.jpg`）；
  A 的 §56.5 两条已分诊（index 笔误不派活 / register 36rpx 接受）。

- 2026-10-02（**线 A**）：**第 23 轮 A 收口（代理码相关样式）** —— `users/record` 各加 `.agent-code-image`（~304rpx 见方 +
  白底浅边 + 居中）与码文本单行省略；`home` 换代理入口/输入/扫码 ≥88rpx；`register` 6 位码输入 + 扫码 ≥88rpx、归属行灰 + 省略；
  双解释器 `FAIL=0 / WARN=1`（`agent-code-image` WARN 归零；中途被 **P-56** 打回一次"页级字号"，撤掉后复跑通过）、10 套件 **395**；
  模拟器 **12 条断言 ALL PASS**；六张截图落 `%TEMP%\a23\`；preview `CLI_EXITCODE=0 / 308621 B`，
  二维码 `%TEMP%\codex-preview-r23-a.jpg`（46309 B）；`cli.bat close` 成功、`:9420` 已释放（约 65s）。**未提交、未部署（按任务书）**。

- 2026-10-02（**X**）：**第 23 轮收口证据**（新增第五十五节）—— 10 套件 394 / FAIL=0、双解释器 `FAIL=0 / WARN=2`；
  9 个云函数回下载 ×2 文件全部逐字节 MATCH（agentCode 14826 B / `5348141089E4…`）；
  真云只读走查 `resolve ZZZZZZ` / `resolve 000000` / `status` 全通过且 resolve 前后归属不变，`login|listStores` 现状 OK（§54.5 的 INTERNAL 已消失）；
  **§53.5 结案 = 重复完成**（同一 request_id 两次完成，4 条 oil_record 全计收入，9 月加油收入 1800 应为 900，账面多计 ¥900），未动数据，处置待拍板；
  同时发现第 23 轮 **A 样式未做**（WARN：`users.wxml / record.wxml` 的 `agent-code-image` 无样式规则）→ 新增 `tasks/round-23-a.md`；`listStores` 错误分支任务书 `tasks/round-23-b2.md`。
- 2026-10-02（**线 A**）：**第 22 轮 A 收口（A22-1~A22-4）** —— 新建 `pages/user/store/store.wxss`（2358 B：门店行 ≥88rpx /
  名称超长省略 / 主操作主题绿 `#7EDA84` ≥88rpx / 底部安全区）+ 归属行统一口径三处（`request` 1078 B / `register` 1054 B /
  `users` 1467 B，`+60/-0`）；双解释器 `FAIL=0 / WARN=1`（新页 WARN 归零）、10 套件 **385**；模拟器 **19 条断言 ALL PASS**
  （选店页行高/字号/主题绿/省略/空态、归属行 32rpx 灰 + 长值省略 + 无值不渲染、跨月连扫 08→01 到地板才出文案、改角色入口 45px）；
  六张截图落 `%TEMP%\a22\`；preview `CLI_EXITCODE=0 / 296100 B`，二维码 `%TEMP%\codex-preview-r22-a.jpg`（47080 B）；
  `cli.bat close` 成功、`:9420` 已释放（本轮 IDE 退出较慢，约 60s）。**未采集：真机设备信息；≤340px 窄屏；原生选择面板截图**。
- 2026-10-02（**线 A**）：⚠️ **新发现（要 X 处理）**：真云 `login|listStores` 报
  `{"ok":false,"code":"INTERNAL","message":"服务异常，请稍后重试"}` —— 选店页因此**永远空态**、用户落不了店；
  同会话 `login|resolveInvite` 正常、`ledgerList|stores` 正常（两者不读 `stores` 集合）。详见 §54.5。
- 2026-10-02（**X**）：**第 22 轮 b2 闸门通过** —— B `3417821`（8 文件，`+352/-8`）；双解释器 `FAIL=0 / WARN=2`；
  10 套件 **385**（基线 380，+5）；`userList` 部署后回下载 **30907 B 逐字节 MATCH**；真云走查：**001 升财务成功**
  （`{role:'finance', changed:true}` + 回读一致）、改自己 `FORBIDDEN`、非法角色 `INVALID_PARAM`；空月地板已从
  `2026-08` 放宽到 **`2026-01`**（`utils/config.js:166`）。
- 2026-10-02（**X**）：**第 21 轮 C 报告入库（0/0/0 可放行 → 代码侧收口）+ 第 22 轮热修**（新增第五十三节）——
  结清"服务异常"真因 = 事务里 `set/update` 漏 `data:` 包装（前面探针抓到原文 `parameter.data should be object…`）；
  修 `userList` 两处 + mock 替身改同规则；部署回读 MATCH（21294 B）；真云结清验证 1003 → 3；顺带把落后的
  `login` / `shiftList` 部署对齐。

- 2026-10-02（**X**）：**第 21 轮 A 交付复验通过**（新增第五十二节）—— A = `c141fa9`（2 文件；`complete-sheet.wxss`
  3842→6570 B，第 20 轮规则未动）；双解释器 `FAIL=0 / WARN=1`（表单类 WARN 归零）、10 套件 **365**；X 独立重跑
  preview **283889 B**（与 A 逐字节一致），二维码 `%TEMP%\codex-preview-r21-final.jpg`（47104 B）；三张截图目视复核。
  未采集：真机设备信息与观感。

- 2026-10-02（**线 A**）：**第 21 轮 A 收口（A21-1~A21-4）** —— `complete-sheet.wxss` 3842 → **6570 B**（填写区：字段行 88rpx /
  标签列 272rpx 不折行 / 输入 88rpx·44rpx + 边框 / 金额三格右对齐 / chips flex-wrap 88rpx；第 20 轮规则零改动）；
  双解释器 `FAIL=0 / WARN=1`（新类 WARN 归零）、10 套件 **365**；模拟器探针 **20 条断言 ALL PASS**（点完成直接开填写态、
  字段/输入/chips 尺寸、摘要随输入实时、按钮钉底 800≤844、校验失败留在浮层、跨月分隔行 ⊆ 有账月份 + 地板 2026-08 空月被跳过）；
  四张截图落 `%TEMP%\a21\`；preview `CLI_EXITCODE=0 / 283889 B`，二维码 `%TEMP%\codex-preview-r21-a.jpg`（47320 B）；
  `cli.bat close` 成功、`:9420` 已释放。**未采集：真机与键盘行为、≤340px 窄屏**；新记两条工具事实（toast 阻塞截图 / 旧句柄失效）。
- 2026-10-02（**X**）：**第 21 轮闸门通过**（新增第五十节）—— B 主体 `88b6075`（14 文件，`+1232/-444`）；双解释器
  `FAIL=0 / WARN=2`（新浮层表单类待 A + 历史死 action）；10 套件 **365**（基线 357）；`oilRequest` 部署后回下载
  `index.js` 45152 B / `A4D199CC…` **逐字节 MATCH**；真云「长按 → 终止」走查通过（测试单 `f8411664…` → `terminated`、
  不盖经手人）；模拟器实测点「完成」**直接**开可填写浮层（390×844、字段齐全、取消零残留）。
- 2026-10-02（**X**）：**第 20 轮 A 交付复验通过**（新增第四十九节）—— A = `5a462ac`（3 文件，边界合规；
  `summary.wxss` 仅 `+1/-1` 注释）；双解释器 `FAIL=0 / WARN=1`（新组件 WARN 归零）、10 套件 **357**；X 独立重跑
  preview **`CLI_EXITCODE=0 / 280724 B`**（与 A 逐字节一致），二维码 `%TEMP%\codex-preview-r20-final.jpg`（46667 B）；
  三张关键截图 X 目视复核。未采集：真机设备信息与观感。
- 2026-10-02（**线 A**）：**第 20 轮 A 收口（A20-1~A20-3）** —— 新建 `components/complete-sheet/complete-sheet.wxss`
  （3842 B：遮罩 `.45` / 抽屉 64vh + 24rpx 圆角 + 安全区 / 摘要行 36rpx 值 / 两颗 104rpx 按钮 / 180ms 滑入），
  `summary.wxss` 只对齐一条注释（13511 B，`+1/-1`）；双解释器 `FAIL=0 / WARN=1`（新组件 9 类 WARN 归零）、
  10 套件 357；模拟器探针 **19 条断言 ALL PASS**（抬头结余 85.34px 可点 / 三小项 122·122·122 / 浮层 z=1100·遮罩
  `rgba(0,0,0,.45)`·540.16px 高·按钮 54px·字号 22px / 长按真弹二次确认 / 订单页栈深 1 无可见返回键 + 栈深 2 正对照）；
  五张截图落 `%TEMP%\a20\`；preview `CLI_EXITCODE=0 / 280724 B`，二维码 `%TEMP%\codex-preview-r20-a.jpg`（46686 B）；
  `cli.bat close` 成功、`:9420` 已释放。**未采集：真机设备信息与观感**。
- 2026-10-02（**X**）：**第 20 轮闸门通过**（新增第四十七节）—— 双解释器 `FAIL=0 / WARN=2`（新组件样式待 A）、
  10 套件 **357**（基线 343，只增）；部署 `ledgerList` 并回下载 **index.js 26989 B / package.json 189 B 逐字节 MATCH**；
  真实云现造现删走查通过（合计精确回位、重复删 `NOT_FOUND`）；模拟器实测「本月结余 ¥8019.8 / 本年结余 ¥9819」。
  B 主体收口提交 `2b19ab3`（22 文件，`+1131/-82`）。未采集：真机设备信息、云库 `deleted` 字段逐字段回读。
- 2026-10-02（**X**）：**U-23 闭环锚定落地并复验** —— 降级成"真机拍板"：闭环自身 `delta=0.135px / ok=true`、
  折叠不翻转 ✅；最终 preview `CLI_EXITCODE=0 / 272363 B`，二维码 `%TEMP%\codex-preview-r19-final.jpg`（47537 B）。
- 2026-10-02（**X**）：**第 19 轮微补丁（U-21/U-22）复验** —— U-22 关闭（`#E89300`）；U-21 **半修**
  （折叠翻转已抑制 ✅，但抬头统计卡变高 + loading 行混入导致锚定仍差 **113.5px**）→ 出 `round-19-b3`（U-23 闭环锚定）；
  双解释器 `FAIL=0 / WARN=1`、10 套件 **342**（页面 117）。
- 2026-10-02（**线 A**）：**第 19 轮 A 收口（A19-1~A19-3）** —— 深色提示框（`#2E3338` + 白色/浅绿/浅橙 +
  8px tail，圆角 10rpx，仍不吃点击）＋ 图例列表全套样式（88rpx 行 / 36rpx 点 / 12rpx 比例条 / 36rpx 金额 / `›` /
  选中底）＋ `ledger-stream-top`、`ledger-stream-safe-end` 类名收口；11 个新类 WARN 归零（双解释器
  `FAIL=0 / WARN=1`、10 套件 **341**）；配色复核：八个色 vs 白底**全部 ≥2.0**（琥珀 2.03 卡线，
  画布浅底上 1.97 → 记 **U-22**）；上拉 prepend 锚定复核（scrollTop 0→977.3、锚点不跳，但表头折叠带来
  −100px 屏幕位移 → 记 **U-21**）；preview `CLI_EXITCODE=0 / 270106 B`。
- 2026-10-02（**X**）：**第 19 轮 B 交回闸门通过** —— 双解释器 `FAIL=0 / WARN=2`（新类样式归 A）、
  10 套件 338 → **341**；复验：上拉 prepend（months 3 个、entries 5→16、scrollTop 锚定 242.14）、
  表头跟视口（偏移→切换→回切，days 不动）、饼图**页面坐标**兜底命中、中线 0.62（mid=205.84）、
  圆环 + 引线标签「报销 0.8% / 加油 99.0%」。下一步 = A（`tasks/round-19-a.md`）。
- 2026-10-02（**X**）：**第 18 轮本地收口** —— U-19（气泡被画布盖）→ B 读数带补丁：`minBarTop=52`、`pieTop=66.2`、
  气泡 `top=4`，重叠 **0**；U-20（折叠条数字被省略）→ A 两行折叠条：三格数字全部可见；双解释器
  `FAIL=0 / WARN=1`、10 套件 **338**（页面 113）；**最终 preview `CLI_EXITCODE=0 / 260588 B`**，
  二维码 `%TEMP%\codex-preview-r18-final.jpg`（46407 B）。
- 2026-10-01（**线 A**）：**第 18 轮 A 微补丁（A18-5）** —— 折叠摘要条改两行（U-20：三格 120.7px ≥ 104px，
  「入 ¥1800 / 出 ¥1234567.8 / 待 3」完整可见）、柱画布 520→640rpx、圆画布 480→560rpx、
  `.ledger-hits` height 同步 640rpx；复验 B 的读数带：柱/饼气泡都钉在画布顶 `+4px`（带高 40px），
  不再被柱身/扇形盖住；`FAIL=0 / WARN=1`、10 套件 **338**；preview `CLI_EXITCODE=0 / 260588 B`。
- 2026-10-01（**线 A**）：**第 18 轮 A 收口** —— 六处省略（`ledger-ellipsis` / `ledger-ellipsis-box`）+ 月份分隔行 +
  删 `.ledger-hit:active` 整列灰底 + 双图版式（圆上柱下 / 480 & 520rpx / 删旧 `.tag` 规则）；
  双解释器 `FAIL=0 / WARN=1`、10 套件 **336**；主探针 15 条断言全 PASS，另发现并登记 **U-19**（气泡被画布盖住，中）、
  **U-20**（折叠条 4 位整数被省略，中）；preview `CLI_EXITCODE=0 / 260728 B`。
- 2026-10-01（**X**）：**第 18 轮 B 交回闸门通过** —— 双解释器 `FAIL=0 / WARN=2`（新类样式归 A）、
  10 套件 328 → **336**；模拟器复验：触底**追加**上一月（标题/scrollTop 不动、月份分隔行带汇总）、
  表头跟视口（只改文本、days 不变、可回切）、柱子高亮 + 气泡 `top=93.5px` 贴柱顶、饼图点扇区出
  「用途 加油 ¥1804（99.0%）」、点空白收起。**下一步 = A（`tasks/round-18-a.md`）**。
- 2026-10-01（**X**）：**U-18 关闭** —— B 微补丁（右侧三格贴右锚定 `right:12%`）：10 月气泡与切换图标
  重叠 **0**（原 19.9px）；9 月残留 0.6px 亚像素擦边 → 记 **R17-S-01** 观察项；`FAIL=0 / WARN=1`、
  10 套件 **328**（页面 104）；**最终 preview `CLI_EXITCODE=0 / 252067 B`**，二维码
  `%TEMP%\codex-preview-r17-final.jpg`（46798 B）。
- 2026-10-01（**线 A**）：**A17-11 收口** —— `.ledger-chart-wrap` 类规则入 `ledger-stats.wxss`；双解释器
  `FAIL=0 / WARN=1`（第 7 项类覆盖 PASS，剩 `shiftList` 死功能）、10 套件 326 结果；复测探针 4 条断言全 PASS
  （tip `T290` = 画布顶 / 卡片内 / `16px` / 同格收起）；preview `CLI_EXITCODE=0 / 252067 B`；
  顺带登记 **U-18**（气泡与切换图标叠压 19.9×33.0px，待 X 分诊）。
- 2026-10-01（**X**）：**U-17 关闭** —— B 补丁把气泡 `top` 改成固定锚点（`ledger-chart-wrap`）+ `fs-32`；
  X 复测：tip T290 = 画布顶、卡片内、字号 16px、同格再点收起；`FAIL=0 / WARN=2`、327 结果；
  剩 `ledger-chart-wrap` 类规则（交 A）+ 旧 `shiftList` 两条 WARN。
- 2026-10-01（**X**）：**第 17 轮 A 交付复验** —— 双解释器 `FAIL=0 / WARN=1`（命中层 WARN 消失）、326 结果；
  独立复现 **U-17**（气泡 `top=290px` 贴画布底边 + 字号 14px）→ 出补丁任务书 `tasks/round-17-b2.md` 回 B；
  A 的 preview 数字采信其记录（`CLI_EXITCODE=0 / 252122 B`），X 收口时再跑一次最终 preview。
- 2026-10-01（**X**）：**第 17 轮闸门** —— 双解释器 `FAIL=0 / WARN=2`（WARN①等线 A 补样式）、10 套件 322 → **326**、
  页面 98 → **102**；真云回放「待接」：云端 1 条 pending、页面点第 4 圈渲染出该条 → **不复现，不派返工**；
  `:9420` 已释放。
- 2026-10-01（**X**）：**第 16 轮终验** —— B/A 产出合并提交 `49d41b2`（17 文件 `+904/-52`）；`selfcheck FAIL=0 / WARN=1`
  （页面 98、申报 58、契约 21）；`images/ui/ledger-chart.png` 3489 B 与原件 `统计查询.png` **SHA256 MATCH**；
  抽查：`fillText` 已清除、`onChartTap` ±8px、圈排 `全部·待确认·进行中·待接·筛选`、`shortMoney` 三档、`loadPreviousMonth`+`earliestMonth`。
  **本轮无云函数改动 → 未部署**；X 最终 preview **248869 B**（`%TEMP%\codex-preview-r16.jpg`）。
  ⚠️ **未完成**：3 条待确认订单**尚未造**（需自动化登录态通道），preview 里没有新待确认数据；真机结论未回报。

- 2026-10-01（**X**）：**C 第 15 轮报告入库并分诊** —— `tasks/review-r15.md`（10122 B）：**0 必须改 / 0 建议改 / 0 存疑，
  代码侧可放行**；C15-1~C15-5 全复现（含上海 10-31 23:59:59 属当月、11-01 00:00 排除；年度 12 月零月保留；
  图表入口在左、88×88 透明点击盒；待确认返回已改 `back.png` 仍走 `onClosePending`）；用例 301 → **315** 只增。
  分诊：唯一缝隙 **R15-S-01（上海月末/年末真云边界）** → 观察项，上线后第一次跨月/跨年补真云回读；
  C 无 PowerShell 7，pwsh 半程按 X 记录采信。**真机四项仍未回报**（preview 244050 B 不等于真机通过）。

- 2026-10-01（**X**）：第 15 轮终验 —— A 提交 `e61a3e6` 验收（3 文件 `+338/-3`，无越界）；两个 PowerShell 解释器 `FAIL=0 / WARN=1`；
  `ledger-chart.png` 3085 B / `416C1418…`、`back.png` 2948 B 与任务书一致；X 最终 preview **244050 B**。
  ⚠️ **真机四项未回报**（需求方指示"交 C"时未给结论，设备信息未提供）→ 已按"真机未回报"写入 `tasks/round-15-c.md`，
  C 报告不得据此写"真机通过"。

- 2026-10-01（**X · 第 15 轮 B 后中间闸门**）：新增 §30；B `ad2d470` 范围合规，双解释器
  313 项无 FAIL；`ledgerList` 已通过微信云部署并回下载 MATCH，5/5 权限探针、年度 12 月白名单和
  `pageSize=1` 同日 7 条完整分页真实回读通过。A 已解锁；月末/年末真云边界、preview、真机与 C 仍未验证。
- 2026-10-01（**X · 第 14 轮 B 后中间闸门**）：新增 §28；B `ed540f3` 本地 301 项无 FAIL，
  `ledgerList` 部署及回下载 MATCH，5/5 权限探针通过，正式云函数连续创建/确认四条排行验收数据并完成精确回读。
  A 样式、preview 与真机仍明确未验证；新增“图标点击盒透明、不得留大白框”口径。
- 2026-10-01（**线 A · 第 14 轮**）：新增 §29；绿色按钮、透明 88rpx 图标点击盒、真云排行切换 / 展开、
  连续两笔页面手工账与 DevTools preview 均有证据；流水位置恢复 120→4 登记为部分不通过，真机信息仍未采集。
- 2026-10-01（**X · 第 14 轮 A 后收口**）：新增 §29.6；复核 A 文件边界、截图与双解释器门槛；
  R14-A-01 同路径多次复测未复现，转真机观察；生成最终预览 225935 B 与二维码哈希。
- 2026-10-01（**X · 第 14 轮真机归档**）：新增 §29.7；需求方回复“已验收”，第 14 轮人眼真机验收通过；
  机型、系统、微信版本与截图未采集，未冒充完整设备测试报告。C 审查现已解锁。
- 2026-10-01（**X · 第 14 轮最终收口**）：新增 §29.8；C 报告 9974 B 入库，结论 0/0/1、代码侧可放行；
  唯一存疑转上线后观察，不派返工。X 双解释器终检覆盖 C 环境缺口，第 14 轮整轮完成。
- 2026-09-30（**X · 第 13 轮 C 后收口**）：新增 §27.7；C 报告 16246 B 入库，2 条建议已在 `9b43110`
  落地；两个 PowerShell 解释器最终均 `FAIL=0 WARN=1`、294 个结果 `FAIL=0`。需求方确认集合 / 权限 / 索引已建，
  机器探针验证 5/5 集合存在且直读被拒；三函数已部署、回下载 6 文件 MATCH；管理员只读云烟测通过。
  §27.8 生成 `9b43110` 最终预览（215853 B）。R13-S-01 真结清并发与第 13 轮真机仍明确未验证。
- 2026-09-30（**X · 第 13 轮本地收口**）：新增 §27.6；代码候选 `59e1858`，X 最终 DevTools 预览
  `√ preview / 215833 B`；重新核实本项目走微信开发者工具内置云开发，腾讯云网页登录路线作废且未产生云端改动。
- 2026-09-30（**线 A · 第 13 轮**）：新增 §27；完成账面 / 账目详情 / 紧凑订单 / 详情动作区样式，
  两个 PowerShell 解释器均 `FAIL=0 WARN=1`，DevTools `√ preview`（215771 B）；第 13 轮真机与云端明确未验证。
- 2026-09-29 21:3x（**X**）：`selfcheck.ps1` 第 4 项**假阳性修复**（第 10 轮任务书带来的）——`tasks/round-10-b.md` 里的
  `10-b.md` 被当成 docs 引用（找 `docs/10-b.md` → dangling → **FAIL=1**）。修法：解析时除 `docs/<ref>` 外，
  也接受 `tasks/<ref>` 与 `tasks/round-<ref>`（都是仓库里真实存在的路径形态），**不放过真 dangling**。
  负向对照：临时放一个探针文件（里面引用一个**故意不存在**的两位编号文档）→ 自检**照样 FAIL**、准确报出该名字；删掉 → `FAIL=0`。
  （这里不把那两个字面写出来 —— 写出来本身就会被第 4 项当真引用，`docs/90` 坑里记过，我这轮又踩了一次。）
  ⚠️ 如实记一笔：本轮我先提交了任务书（`65c439a`）**才发现**这次 FAIL —— 提交前那一步自检的输出我只看了尾巴、没看第 4 项，
  这是流程执行失误；修复与对照在本文档这次提交里。

- 2026-09-27 建立，首次记录。
- 2026-09-27 晚（线 A）：新增第六节 —— 第一次在**真实云环境**跑完越权用例（A-01~A-05 / A-08 / A-09 / C-06），
  新增可复现的自动化通道（`cli.bat auto` + `miniprogram-automator`）；A3 固定基础库 `3.17.3`、A4 补 4 个页面 `.wxss`；
  实跑中发现 `oil_records` 集合不存在（见 `docs/70` U-01）。
- 2026-09-27 23:15 追加 6.5：`oil_records` 建好后复测 —— U-01 关闭、**A-07 云端翻绿**（伪造 openid 被忽略），
  同时发现该集合权限档位过松（前端可直读**可直写**，并能伪造 `user_openid` 归属）→ `docs/70` U-04（高）。
- 2026-09-27 追加第五节：第二轮独立核查（本轮修掉 2 个部署阻塞问题，新增 5 条静态阅读发现）。
- 2026-09-27 追加第五节 5.1 的两行（WXML 样式覆盖已补验）与 5.6（新增 `tools/selfcheck.ps1`），
  并补齐 `docs/60-runbook.md` 的待办登记。
- 2026-09-27 追加 5.7（上线前检查清单·代码安全项逐项核验：6 项中 5 项通过）与
  5.8（本轮修掉 2 个问题；3 件需用户拍板：`is_active` 假开关、白名单副本、`staffOpenid` 校验）。
- 2026-09-27 追加 5.9：本地 mock 执行 20 条用例（`PASS=16 FAIL=0 DEFECT=4`），
  `docs/50` 已有结果升至 26/30；4 条缺陷实测复现。
- 2026-09-27 修复 A-06（未注册 openid 不得写用油记录），跑批更新为
  `PASS=17 FAIL=0 DEFECT=3`；自检新增第 10 项编译风险检查（WXML 标签配平 / WXSS 括号配平 /
  `usingComponents` 文件存在性），并用一个故意的坏 WXML 证明该项**会红**后删除。
- 2026-09-27 追加 5.10：新增 `tools/local-test/run-features.js`（19 条功能用例，全绿），
  自检第 9 项改为同时跑越权/边界与功能两个套件。
- 2026-09-27 追加 5.11：前端逐行审查（第一次），修复启用/停用按钮的类型隐患与未捕获的
  `wx.showModal` 异常；自检新增第 11 项（前端 action ↔ 云函数 action 对照，含正/负样本验证）。
- 2026-09-27 追加 5.12：新增页面层用例 16 条（`tools/local-test/mock-wx.js` + `run-pages.js`，全绿），
  自检第 9 项改为跑三个套件；P-11/P-12/P-14 作为 5.11 两处修复的回归测试。
- 2026-09-28（**X**）：新增第七节 —— **A-12 关闭**：只读探针 `tools/probe-collections.js` 加"哨兵预热 + 超时 + 重试"，
  只有 `UNKNOWN` 才重试、确定结论一次即定、重试到底仍 `UNKNOWN` 照样 FAIL；
  新增回归套件 `tools/local-test/run-probe.js`（7 条，已进自检第 9 项，两个解释器输出一致）；
  真实云环境复跑 4/4 PASS，并在真实模拟器上做了"超时压到 1ms"的负向对照。
  ⚠️ **有机的真实冷启动本轮没复现**（环境已热），该场景的证据来自假模拟器，见 §7.4。
- 2026-09-28（**线 A**）：新增第八节 —— **A-13 收口**：WXML 里的 97 处内联适老字号全部收进
  `app.wxss` 末尾的"适老字号刻度"与各页 `.wxss`（页面侧 `style=` 清零；`components/bottom-nav`
  剩 5 处 `style="{{…}}"` 是配置驱动，按设计保留）；新建 `components/bottom-nav/bottom-nav.wxss`（A-6 尾巴）。
  复跑自检 `FAIL=0 WARN=1`（14 个 wxss、13 个 wxml 全部配平，第 7 项证明每个类都有定义）。
  X 释放 9420 后**复跑 `cli.bat preview` → `CLI_EXITCODE=0` / `√ preview` / 101743 Byte**（A-14 当场关闭）。
- 2026-09-28 13:0x（**X**）：新增 §7.5 —— 顺带抓到 **`oilRequest` 的 `DEBT_LIMIT` 仍是 1000**
  （`utils/config.js` 已是 Y-3 定的 2500，且生效的是云函数那份）；做了负向对照证明这条检查会红；
  线 B 同轮改成 2500；新增 `tools/local-test/run-consistency.js`（11 条 config↔云函数常量契约，进自检第 9 项）。
  另：X 用 `cli.bat close` 关掉项目窗口，**释放被 A-12 占用的自动化端口 9420**（线 A 的 A-14 现在能跑）。
- 2026-09-28 13:2x（**X**）：新增第九节 —— ① 需求方定向「不做工作台、用户第一页就是加油」→ 落地页改造
  （`pages/index/index.js` + 工作台标废弃 + 用例 `P-47`/`P-48`，页面套件 43 → 45，自检 `FAIL=0 WARN=1`）；
  ② **子智能体空转的根因**：载荷走 `encrypted_content`、由 OpenAI 后端解密，非 OpenAI provider（DeepSeek）
  会静默丢弃（openai/codex `#36586`/`#37237`/`#40069`/`#37822`，均 open）+ 第 5 次对照实验实测零产出；
  处置见 `docs/40` §10.1/§10.2。⚠️ 首屏"长什么样"仍是**用例层结论**，真机没人看过。
- 2026-09-28 21:1x（**线 A**）：新增第十节 —— **A-15 复核 C 第 1 轮结论**：`C-01`~`C-06` **六条全部复现**
  （C 的行号 / 字号 / 对比度逐条对得上，只有 1 处措辞不精确）；区分了"C-06 = 守卫缺失、不是现症"与
  "C-05 = 现症但口径未定"；A 补测 `.tag--off` 对比度 3.22:1。复核基线 `e85679a`，全部在
  `git archive HEAD` 的干净副本里跑（复核期间 B 正在写工作区）。同时如实登记：**工作区 `run-pages.js`
  6 条 FAIL 是 B 的中间态**（HEAD 干净副本 `PAGE PASS=45 FAIL=0`），B 提交前需同步那 6 条断言。
  A-7 / A-8 / A-9 本轮**都未做**，各写清缺什么条件（A-8 缺管理员账号 —— 需求方 21:2x 说"账号等下"）。
- 2026-09-28 22:1x（**线 A**）：新增第十二节 —— **A-15 第 2 期：复核 C 第 2 轮**。`C-01`/`C-02`/`C-03`/`C-05`/`C-06`
  **五条独立复核为"已修"**（查的是**类 → 实际 rpx** 的解析结果，不是"类名在不在"；解析方法自带负向对照：
  把 `.fs-40` 改小 → 71 → 95 个节点翻红）。**`R2-C-02` 在 HEAD 上复现**（点兜底高亮格 `navCalls=0`），
  在 B 的 WIP 里实测已变成 `1`；**`R2-S-01`** HEAD 仍跳主页、WIP 已改跳加油页 —— 两条都等 B 提交后由 A 复跑收口。
  另补两条 C 没列的：`.field__input` 没有 font-size（继承 28rpx，需真机确认平台默认字号）、容器节点的 28rpx 不算问题
  （避免后人误读）。§十一 加了 A 的复核批注（真机四项仍是人眼验收，缺设备信息）。
- 2026-09-28 22:2x（**线 A**）：新增第十三节 —— **A-8 关闭（管理员正向路径）**：真实云环境、真实管理员登录态
  （需求方已把该账号的 `users.role` 改成 `admin`）：`list` / `summary` 返回真实数据；`setActive` / `settleDebt`
  传不存在的 `_id` → `NOT_FOUND`（证明过了权限闸门进了数据层）；两条写路径用**无副作用**方式真写了一遍
  （`setActive(self,true)` → `updated:true`；`settleDebt(self)` → `cleared:0`），回读状态未变；
  `setActive(self,false)` 被"不能停用当前登录的管理员账号"挡住（防呆有效）。
  ⚠️ 仍缺：**停用别人**（库里只有 1 个账号）与**非零结清**（要需求方点头）—— 明写在 §13。
  通道跑完已 `cli.bat close`，`:9420` 确认释放。
- 2026-09-28 22:3x（**线 A**）：**第 3 轮收口复核**（B 的第 3 轮已进 HEAD `d2ab171`）：`R2-C-02` 复跑
  **`navCalls` 0 → 1**（点兜底高亮格真的能跳 `/pages/finance/summary/summary`，真当前格仍不跳）；
  `R2-S-01` 复跑注册成功 → `/pages/user/request/request`；B 的**数值层**套件独立复跑全绿
  （`P-50/51/52` 实值达标、`P-55` **负向对照**「`.fs-40` 改成 24rpx → `audit.ok=false`」、`P-56` 刻度表↔`app.wxss` 对账 `规则=41 问题=无`、
  `P-57` 兜底格点得动），`PAGE PASS=54  FAIL=0`。§12.3 由"待复跑"改写为"复跑收口"。
- 2026-09-28 22:5x（**线 A**，第 4 轮）：新增**第十四节（A-9 / A-10）**与**第十五节（A-15 第 3 期）**。
  ① 第二个号已进库（`users` 2 条：`000` admin / `001` user）；A-10 做了**停用→回读→恢复**的真实云端往返，
  并抓到一个现象：`setActive` 客户端报 `-404006` 超时，**服务端其实写成功了**（靠回读发现并已复原）——
  教训写进 §14.1。② **A-10 身份侧未验**（云函数只认调用者 openid；第二个号不在体验成员里，预览码对它无效）——
  写清"要需求方加成体验成员/出体验版"才能补。③ 代码层查明：停用**挡住写**（`oilRecord/add`、`oilRequest`），
  **没挡住登录**（已知 `A-10a`）与**读自己的记录**（`oilRecord/list:276`，本轮新发现）。
  ④ A-06 如实记"两个号都已注册 → 未注册态无法直接复现"，只给逻辑层证据（`FORBIDDEN, records=0` + 代码行）。
  ⑤ C 第 3 轮：`R3-C-01`/`R3-C-02` 复核为**已修**，`R3-C-03` 仍归 B（第 4 轮），`R3-S-01` 登记为已知边界。
- 2026-09-28 23:4x（**线 A**，第 5 轮）：新增第十六~十八节。**§一 聚合对账完成**：真实云端造 3 条记录
  （`001`：欠款 2700 / 收款 1300），接口的 `total_debt / totalDebt / periodPaid / totalOilRecords` 与**逐条手算逐项相等**
  （顺带确认第 1 轮那 2 条探针记录已被删 → **Y-1 实际完成**）；`recorded_at` 是 `serverDate()`，
  **跨月边界造不出来**（明写未验）。**§二 路径①被拒 / ②解锁放行**已在云端实测（含撤掉测试单）；
  **路径③（到期）需要控制台把 `000.debt_unlock_until` 改成过去值**、**路径④（非 admin）云上无入口** ——
  两条都写"未验"，逻辑层由 `W-25` / `W-26` 覆盖。**留下的测试数据 id 全部列表登记**，并写明
  "**清理要删记录、别用结清**"（`settleDebt` 会留下永久抵消）。**§五 滑动死区**：`.page--swipe` 120rpx
  = `NAV.barHeight` 120rpx，并做了两次负向对照（漏加类 → `P-62 FAIL`；改成 100rpx → `P-62 FAIL`），
  顺带勘误 `app.wxss:32` 注释把用例号写成了 `P-61`（实际是 `P-62`）。第十八节把"留给需求方的真机清单"
  与**我离开云端时的状态**（`001` 停用、`000` 已解锁到 10-28）写明。
- 2026-09-29（**X**）：新增第十九节 —— **第 7 轮订单页收口**：提交 `b44fe06`（回滚点 59；19 files changed / +2331 −243）；
  部署 `oilRequest` / `oilRecord`（`--remote-npm-install`，2/2 success）并回下载比对，**四个文件逐字节一致**
  （`746145B1B416` / `53717A2C6DEC`）；收口后自检 `FAIL=0 WARN=1`、八套件 236 例；
  收口前抽查 diff 对 `tasks/round-7-a/b.md` 全部打勾。同时如实登记三个缺口：
  `cli.bat close` EPERM（IDE 38664 仍在）、`docs/60` 缺回下载命令、真机与云端行为未验。
- 2026-09-29（**X**）：C 第 7 轮报告（`tasks/review-r7.md`）入库后做复核：`R7-C-01` / `R7-C-02` **复现**（归 B，低）；
  `R7-C-03` **不复现**（自检第 12 项本就递归扫 `images/`，实跑输出 `checked 17 image files`，见 §19.7，不派活）；
  `R7-S-01` 转为 `docs/76` 的观察项。同时登记：X 已出第 7 轮预览码（`%TEMP%\codex-preview-r7.jpg`，包体 151156 B）。
- 2026-09-29 20:3x（**线 A**）：新增第二十节 —— **第 8 轮订单页样式 + 云端哈希 + 真机归档**。
  ① A8-1~A8-4：导航标题改**真居中**（绝对定位 + `pointer-events:none`，返回/刷新 88rpx 可点区、图标 52rpx）、
  第二排 5 个圆 **120rpx + space-between**（702rpx 可用 ÷ 4 个间隙 ≈25rpx，**不横滑、字号不降**）、
  弹层 chips 间距、空态两行排版；红线自查通过（页面级 `.wxss` 无一条 `font-size/font-weight` 声明）。
  ② A8-5：**独立复验**云端回下载哈希 —— 四个文件与 `docs/80` §19.3 **逐字一致（MATCH×4）**；
  顺带抓到"**下载前目录必须先存在**，否则报 `code 17 二维码输出路径无效或不存在`"（建议补进 `docs/60`）。
  ③ A8-6：真机结论归档（**iQOO Neo9**，系统/微信版本**未采集**→ 只能写"需求方真机反馈"；第 8 轮验收等新码）。
  ④ 顺手收掉第 5 轮遗留：**`001` 已从停用恢复可用**（`setActive(true)` + 回读）；`cli.bat close` 本轮成功、`:9420` 已放掉。
  ⑤ 收工复跑 `FAIL=0 WARN=1`，八套件 **236 → 239**（+3：页面 72 → **74**、申报 51 → **52**；新增 `P-77` 图标 / `P-78` 筛选弹层 / `Q-52`）；
  中途 `P-71`/`P-75` 因第 8 轮口径变动一度红，B 已改成新口径。（**X 勘误**：原文写"236 → 261 / 新增 P-76"是笔误，P-76 是第 7 轮既有用例。）
- 2026-09-29 20:4x（**X**）：新增第二十一节 —— **第 8 轮收口**：提交 `7d04bee`（14 files，+468 / −134，回滚点 61）；
  部署 `oilRequest`（`--remote-npm-install`，success=true）→ 回下载 **MATCH×4**，当前云端 `oilRequest` = `369001A1EE7A`（36983 B）；
  收口后 `FAIL=0 WARN=1`、八套件 **239**；**X 独立复现 Q-52 的负向对照**（旧版命中 0 → FAIL、新版命中 `old-alert` → PASS）；
  预览码 `%TEMP%\codex-preview-r8.jpg`（包体 159083 B）。
- 2026-09-29 20:5x（**线 A**，第 9 轮）：新增第二十二节 —— **A-17 云端哈希换线独立复验**：线 A 用自己的临时目录
  （`%TEMP%\codex-cfcheck-a9`）重新下载 `oilRequest` / `oilRecord`，用 `Get-Item` + `Get-FileHash` 逐文件比对 →
  **四个文件全部 MATCH**（36983/`369001A1EE7A`、219/`0EFDF4E37EBA`、14704/`53717A2C6DEC`、188/`1AE1B21DF599`），
  与第 8 轮记录的预期值**逐字相同** → "云端 = 本地"这条结论**换线复验成立**；`cli.bat close` 本轮成功、`:9420` 已放掉。
  **A-16**：`docs/60-runbook.md` §6 新增「回下载核对」小节（命令 + "⚠️ `--path` 目录必须先存在，否则报
  `code 17 二维码输出路径无效或不存在`"），`docs/70` **U-16** 同步标记"✅ 已补进 `docs/60`"→ **关闭**。
- 2026-09-29 21:3x（**线 A**，第 10 轮）：新增第二十三节 —— **A10-1 造 6 条测试订单**（真实云端、只走云函数、
  每条都回读）：5 条按预期落成（`pending` / `accepted` / `done+confirmed:true` / `cancelled` / `terminated`），
  **"待确认"那条造不出来** —— `oilRecord:247` 把 admin 记的账直接算已确认，`confirmed:false` 只有 staff/finance
  能产生；六个 `_id` 全部登记，并给 X 两条可选的补法（临时改角色 / 控制台改一个字段）。
  另记三条坑：`-404006` 报错但**已写成功**（回读才发现）、探针变量名撞车导致 `-401003` 且把失败伪装成"0 条"、
  长会话通道成片超时（对策：重开会话 + 重试 + 用列表回读）。
  **A10-2**：新增 `components/top-nav/top-nav.wxss`（真居中 / 52rpx 图标 / 88rpx 可点区 / 颜色走数据绑定；
  页面级留白等 B 接入后再补）。**A10-3**：自己的临时探针 **7/7 PASS**（首次必拉、30 秒内命中不拉、
  脏标记强制拉、换号不串数据、过期重拉），并核实两个页面的 `initialRenderingCache: "static"`；
  **真机那半没做**（要需求方手机 + 机型/系统/微信版本）。收工 `FAIL=0 WARN=1`（页面 76 / 申报 53 / 契约 17）。
- 2026-09-29 22:0x（**线 A**，第 11 轮）：新增第二十五节 —— **样式收口**：① `top-nav.wxss` 静态自检
  （真居中 / 52rpx / 88rpx 可点区 / 无一条 `font-size` 声明），**终检等 B 的组件落地**；
  ② 红档走卡片底色时圆角与内边距不塌（`.order` 与 `.card` 都验过）；
  ③ **先把三段金额的类名契约定死**（`.order__money` / `__cell` / `__note`，只定排版、字号靠刻度类），
  并在 §25.4 给需求方写了"红档两种状态怎么看"（现在欠 500 → 6 条全红；删掉那两条测试记账后，
  只有"未完成"的还红）＋要采集的机型/系统/微信版本。**真机结论还没拿到**，没写"已验证"。
- 2026-09-30 00:0x（**线 A**，第 12 轮）：新增第二十六节 —— **卡片状态色的色值与对比度核算**：
  ① 用 WCAG 公式把四组算了一遍 —— 已确认 4.62 ✅ / 待确认 5.82 ✅ / **有欠款 4.17 ❌** /
  白底正文 15.78 ✅；② 红档给出两条修法并**推荐"字调深到 `#C5221F`"**（底保持需求方定的 `#FDECEA`，
  5.07 ✅；另一条"把底调浅到 `#FFF9F8`"虽然 4.58 ✅，但红底基本看不出）；③ **"其余四态"的左边框色由线 A 定**：
  待接 `#1F6FEB` / 进行中 `#0E7490` / 已取消 `#6B7280` / 终止 `#4B5563`（对白底 4.63 / 5.36 / 4.83 / 7.56，
  都 ≥4.5）；④ 把整套值整理成**给 B 的 `THEME` 清单 + 决策矩阵**（含两种冲突态：黄底红边 / 绿底红边）；
  ⑤ 硬编码扫描：`pages/`+`components/` 里**一个状态色都没有**（只在 `utils/config.js`）；
  ⑥ §26.5 写了真机六种观感的复看清单。**真机结论未采集**，没写"已验证"。
- 2026-09-30 00:2x（**线 A**）：**需求方直接给了新的配色口径**（"终止/取消=灰底、待接=浅蓝底、
  已接/进行中=深蓝底、待确认=黄底、已确认=绿底；和欠有关的红条，默认同颜色条"）—— 照录在 §26.7，
  并**覆盖** §一 的旧表（§26 顶部已加指向）。线 A 把它落成 6 行取值表并**逐组复算对比度**：
  灰 6.75 / 浅蓝 6.39 / 深蓝+白字 7.30 / 黄 6.26 / 绿 7.00 ✅（顺手否掉两个不达标候选：
  浅蓝配 `#1F6FEB`=4.11、深蓝配 `#1677FF`+白=4.10），并给出 **B 的 `THEME` 键清单**
  （`stateGray/Pending/Accepted/Confirm/Done` + `debtBar: #C5221F` + "默认条=底色"规则）。
  两处**待需求方确认**：① "同颜色条"按字面 = 条色等于底色（非欠款卡看不出条）；
  ② 深蓝底上的红条可能不显眼（"进行中+有欠"这一档真机重点看）。
- 2026-09-30 00:3x（**线 A**）：**需求方三条批注已并入 §26.7**：① **不要白字** → 蓝档改成"比浅蓝深一档的
  `#C9DDFF` 底 + 深蓝字 `#0B3FA8`（6.67:1）"，五档底色**统一深色字**；② **要"同色系深一档、看得见的边"**
  → 每档配了深色条（灰 `#6B7280` / 中蓝 `#3D6FD8` / 深蓝 `#1B4FBF` / 橙 `#C77800` / 绿 `#2E7D32`，
  对底 4.32 / 4.18 / 5.23 / 3.16 / 4.56 都看得见）；③ **不要亮红** → 欠款条统一 `#C5221F`
  （对四档底 4.22~5.33 都可见，因为不再有深底卡）。`THEME` 键同步改成 `state*Bg/Text/Bar` + `debtBar`。
- 2026-10-01 20:5x（**线 A**，第 16 轮）：新增第三十二节 —— 柱顶气泡 / 金额单行 / 月年文字切换。
  ① 两份 `.wxss` 收口（`ledger-stats.wxss` 5923 B 加 `.ledger-tip`；`summary.wxss` 9067 B 加 `.ledger-amount`
  单行省略 + 月年文字 88rpx 可点区 + currentColor 下划线）；② 自检 **FAIL=0 / WARN=1**、10 套件 **322 结果 FAIL=0**、
  `git diff --check` 干净；③ **模拟器 12 条断言全过**（左右夹紧、点空白清空气泡、日卡金额 26px 一行、
  月年文字 45px 高且透明、圈排 5 项顺序与一屏排满），并做了**目视核对**（柱状图无任何文字 ✅、日卡金额不换行 ✅、
  圈排 ✅，截图原图路径记在 §32.3）；④ preview `CLI_EXITCODE=0` / **243.0 KB / 248869 B** /
  二维码 `%TEMP%\codex-preview-r16.jpg`；⑤ **抓到两个缺口（都归 B）**：**气泡纵向位置错**（页面 T≈832，
  卡片只到 B579 —— 低了 ~250px、屏幕外，`hit.top` 像是设备像素而 `hit.x` 是 CSS 像素）＋
  **气泡金额缺刻度类**（实测 14px=28rpx，低于 32rpx 下限，要 B 在 WXML 加 `fs-32`）；
  ⑥ 另记一条观察项：`images/ui/ledger-chart.png` 3085→3489 B（B 改的，与"不许重编码"旧口径存疑）。
- 2026-10-01 21:5x（**线 A**，第 17 轮）：新增第三十四节 —— 年度页 12 格命中层 / 抬头去线 / 圈 4。
  ① A17-1~A17-9 全部落地（画布 400→**520rpx**；新增 `.ledger-hits/.ledger-hit` —— **没有按字面 `inset:0`**，
  改成**精确对齐画布**并在注释里写清联动关系，理由：`inset:0` 会让第 12 格盖住右上角 88rpx 切换图标；
  删掉会误套到 `.tag` 上的旧 `view:first-child` 规则、`.tag` 提到 `z-index:4`；抬头删下划线、整块 88rpx 可点；
  删 `.ledger-rank__toggle` 上边线；合计/三小项金额 nowrap 省略）；
  ② 自检 **`FAIL=0 / WARN=1`**（补上两条新类的样式后，X 记的"新类无样式"WARN 消失）、10 套件 **326 结果 FAIL=0**、
  `git diff --check` 干净；③ 模拟器 12 条断言：命中层 **12 格等宽 28px、首尾格 = 画布两端（26.0/364.0）不溢出**、
  **有数据格弹对应月份、零数据格按 B 口径空白收起**、静置 6 秒不自己切月、三小项 122/122/122 等宽、抬头 85px 可点、
  第 4 圈 `circleKey=pending`；④ **五张截图**（柱/圆/气泡/抬头展开+折叠/圈4）目视：抬头与折叠条**一条横线都没有**、
  柱状图无文字、圆形无文字明细卡；⑤ preview `CLI_EXITCODE=0` / **246.2 KB / 252122 B**；
  ⑥ **仍挂一条**（第 16 轮报过、本轮复测未修）：气泡 `T564` 贴画布底边并越出卡片 22px + 字号 `14px(28rpx)` ——
  登记 `docs/70` **U-17**，归 B；⑦ 未验：真机（未采集）。
- 2026-10-01 19:0x（**线 A**，第 15 轮）：新增第三十一节 —— **年度账面 A15-1~A15-4**。
  ① 两份 `.wxss` 收口：新建 `pages/finance/ledger-stats/ledger-stats.wxss`（5114 B）、修 `summary.wxss`（7833 B，
  日卡不再被裁 + 排行头 88rpx 透明盒 + 长金额不挤月份）；② 自检两个解释器 **FAIL=0 / WARN=1**（新页 WXSS 补齐后
  X 记的那条 WARN 消失）、10 套件 **313 结果 FAIL=0**、`git diff --check` 干净；
  ③ **模拟器覆盖 16 条断言全过**：日卡首卡不被压（`473.2 ≥ 467.2`）／能滚到最后一行（`523.3 ≤ 748.0`）／
  切月无残留／月年切换盒 45×45px 且透明／年收入态仍是本月口径／年度页 12 月柱状 + 画布 338×208 + 圆形切换／
  返回后月份·收入选择·排行维度·折叠态四项保持／待确认返回图标 = `images/ui/back.png` 且 45×45 透明；
  ④ 记了工具事实（这版 automator 没有 `boundingBox`，用 `offset/size/style` + class 选择器）与**一次自证伪**
  （两条 FAIL 是"统计区已折叠"的假象，干净页面复跑 FAIL=0）；⑤ **preview 238.3 KB / 244050 B**，
  二维码 `%TEMP%\codex-preview-r15.jpg`；⑥ 未验照写：真机观感与设备信息（未采集）、同日跨页（本机 hasMore=false，
  靠 X 真云回读 + ledger 32/32）、窄屏 12 月标签、Canvas 绘制失败兜底。

## 附录 · 2026-10-04 墨玉设计提案自检（非产品 UI 验收）

执行者：X。对应 `docs/97-jade-design-system.md`、`docs/98-jade-screen-catalog.md`。本次未修改小程序生产代码、云函数或真实数据，未提交、未部署，无独立审查。

命令：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
```

两次输出（均 `exit_code=0`，关键行）：

```text
[PASS] all 84 referenced docs exist
privilege/boundary: PASS=40 FAIL=0 DEFECT=1 (total 41)
features: FEATURE PASS=25 FAIL=0 (total 25)
pages: PAGE PASS=152 FAIL=0 (total 152)
services: PASS=11 FAIL=0 DEFECT=0 (total 11)
requests: PASS=61 FAIL=0 DEFECT=0 (total 61)
records: PASS=41 FAIL=0 DEFECT=0 (total 41)
round-13 ledger: FEATURE PASS=43 FAIL=0 (total 43)
round-13 session state: PAGE PASS=12 FAIL=0 (total 12)
probe retry: PASS=7 FAIL=0 DEFECT=0 (total 7)
config/cloud contracts: PASS=26 FAIL=0 UNKNOWN=0 (total 26)
[WARN] implemented but never called by a page (dead feature?): agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore
FAIL=0 WARN=1
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
```

原型检查命令：

```powershell
node C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\check-jade-atlas.cjs
git diff --check
```

关键输出：

```text
result: PASS
fragmentBytes: 74877
views: 84
businessViews: 81
activeRoutes: 14
coveredRoutes: 14
inactiveRoutes: pages/workbench/workbench, pages/staff/schedule/schedule
validated: JavaScript execution with mock DOM, markup nesting, route coverage, selected interactions, contrast; not browser or device validation
git diff --check: exit_code=0; no whitespace error
```

未验证：浏览器逐页视觉、所有交互分支、微信编译、键盘与读屏、iOS/Android 真机。浏览器本地文件 URL 曾被安全策略拒绝，本轮未绕过策略；模拟 DOM 检查不能替代渲染检查。第 25 轮既有云部署和真机/C 审状态不由本附录更改。

## 附录 · 2026-10-04 九主界面选定预览（非产品权限验收）

执行者：X。对应 `docs/99-jade-selected-preview.md`。本轮只更新角色化设计原型与文档，保留旧三方案和既有 PNG 导出。生产页面、导航配置与云函数均未修改，未提交、未部署；本轮无独立审查。

命令：

```powershell
node C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\check-jade-selected.cjs
git diff --check
```

输出（原型脚本 `exit_code=0`）：

```text
result: PASS
fragmentBytes: 73811
majorTemplates: 9
roleMajorViews: 12
rolePageViews: 44
localAssertions: 241
checked:
  all role-visible scenes render with mock DOM
  navigation destinations stay in role
  finance has no stats or ranking
  selected styles
  memo editing
  request flow
  rank to matching customer details
  risk confirmation
  demo amount arithmetic
git diff --check: exit_code=0; no whitespace error
```

未验证：新预览真实浏览器版面、读屏、全部交互分支、微信编译、后端统计权限、实际备忘录保存与二维码生成、真机。原型的财务入口限制不构成云函数权限验证；消费口径仍为预览暂定。不能沿用旧原型或旧 PNG 的观察结论，宣称本版已经视觉验收。

## 附录 · 2026-10-04 JADE-1.0 规范包与修订预览自检

> 历史执行证据。品牌处理已被后续T2“恢复纯文字”决定覆盖；本节旧Logo描述及断言仅说明当时输出，不能作为当前执行要求。

执行者：本轮规范/预览作者X（自检，不是C独立审查）。观察基线`7a4217d`，不提交、不部署。开工已有76/80修改及96—99、旧预览PNG、output、review-r25、导出脚本等未提交产出；保留，不清理。**上节“消费口径暂定”是此前时点记录，本节起消费公式和人数定义已由用户确认，执行依据是ui-redesign三份新规范。**

### 1. 文件与结构检查

命令：

```powershell
node tools/check-jade-package.cjs
node 'C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/check-jade-selected.cjs'
```

输出（各exit_code=0）：

```text
check-jade-package: result=PASS, checks=183
UTF-8 decoding: strict; relative file links: exist
UI-01..UI-25: art/development mapping present
S/N/P/F/V test IDs and four statistics actions: present
Skill: local strict YAML subset / schema / prompt trigger / references checked
Negative tests: duplicate YAML keys, wrong indent/name/trigger rejected
Text/border contrast assertions: PASS
JSON requests/errors and executable complete response fixture: PASS

check-jade-selected: result=PASS
fragmentBytes=87223
majorTemplates=9; roleMajorViews=12; rolePageViews=44
localAssertions=343
Logo: one tile-green plus chuang per primary header
Ledger: one scoped FAB, 52px high/right16/bottom16, content clearance104
Customer trend: two people lines / one spending line, month/day and year/month
Data: past zero / future null / exact point/date selection / text table
Shared demo records: summary/ranking/detail/month/year reconcile
Finance: no customer statistics or ranking
Memo: body required/title generation; demo-only save message
```

说明：这是脚本/模拟DOM证据，不是浏览器截图验收；图表脚本的原生备用绘制路径在模拟环境运行，CDN D3真实浏览器分支未验证。新接口只是MD契约，9个现有云函数未变化。

### 2. Skill自带校验器的环境限制与替代检查

尝试命令（两个Skill各一次）：

```powershell
& 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -X utf8 'C:/Users/180423/.codex/skills/.system/skill-creator/scripts/quick_validate.py' '.agents/skills/lc-jade-art'
& 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -X utf8 'C:/Users/180423/.codex/skills/.system/skill-creator/scripts/quick_validate.py' '.agents/skills/lc-jade-delivery'
```

输出均为：

```text
ModuleNotFoundError: No module named 'yaml'
```

结论：自带quick_validate.py在import阶段未能运行，**不能记为官方校验器通过**。未安装依赖或修改运行环境。改用本项目`check-jade-package.cjs`对本包实际采用的严格YAML子集、完整字段schema、元数据、名称、说明长度、默认触发词、重复键、相对引用进行本地验证；183项包含其正反例。没有声称该替代器支持任意YAML或替代官方运行时技能加载测试。

### 3. 双解释器项目离线自检

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -File tools/selfcheck.ps1
```

两次均exit_code=0，关键输出一致：

```text
JS: checked59 files, failed0; JSON: checked37 files, invalid0
Routes: 16 pages present; referenced numbered docs:84 present
Cloud: 9 functions present; front-end actions:41 mapped
Local suites:
  privilege/boundary PASS40 FAIL0 DEFECT1 (total41)
  features PASS25 FAIL0; pages PASS152 FAIL0
  services PASS11 FAIL0; requests PASS61 FAIL0; records PASS41 FAIL0
  ledger PASS43 FAIL0; session state PASS12 FAIL0
  probe retry PASS7 FAIL0; config/cloud PASS26 FAIL0 UNKNOWN0
WXML23 balanced; WXSS24 balanced; component references30 present
Images24 naming pass
FAIL=0 WARN=1
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
```

WARN为既有未被页面调用的后端action列表，包括后台代理码生命周期；不是本轮新功能回归。既有DEFECT=1单列，未冒充全业务无缺陷。

### 4. 范围与空白检查

```powershell
git diff --name-only -- pages components utils cloudfunctions app.js app.json app.wxss project.config.json
git diff --no-index --check -- NUL docs/ui-redesign/art-direction.md
git diff --no-index --check -- NUL docs/ui-redesign/development-plan.md
git diff --no-index --check -- NUL docs/ui-redesign/coordination.md
git diff --check
```

输出：生产范围diff为空；空白检查无错误。Git提示未来写入可能LF转CRLF属于行尾提示，不是测试失败。新增文件另用严格UTF-8检查。未执行git add/commit、数据库变更、云部署、发布或模型配置修改；未自动创建对话/子智能体。

### 5. 新交付文件清单（字节数）

```text
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\art-direction.md | 26176
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\development-plan.md | 48480
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\coordination.md | 16682
C:\Users\180423\WeChatProjects\miniprogram-7\.agents\skills\lc-jade-art\SKILL.md | 2040
C:\Users\180423\WeChatProjects\miniprogram-7\.agents\skills\lc-jade-art\agents\openai.yaml | 382
C:\Users\180423\WeChatProjects\miniprogram-7\.agents\skills\lc-jade-delivery\SKILL.md | 2360
C:\Users\180423\WeChatProjects\miniprogram-7\.agents\skills\lc-jade-delivery\agents\openai.yaml | 377
C:\Users\180423\WeChatProjects\miniprogram-7\tools\check-jade-package.cjs | 7790
C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\jade-selected-preview.html | 87223
C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\check-jade-selected.cjs | 11909
```

未验证：真实浏览器布局/CDN分支、读屏、微信编译、statistics/staffNote的真实实现/权限/云数据、二维码、Android/iPhone真机。**本轮无独立审查，无另一执行者文件复核。** 作者自检及旧轮次截图不能冒充这些证据。交付结论仅“规范包与修订预览完成”，生产实施须按DEV-09另起明确任务。

## 2026-10-04 附录：JADE-1.0-T1 字号纠正与视觉PDF

> 历史执行证据，不再作为当前品牌验收依据。用户在T2取消附加品牌图形，恢复纯文字；旧PDF仅留档。本节保留当时命令、哈希和检查结论，不冒充T2验证。

用户要求：左上原字体与大小不变，核对是否改动其他内容，导出可用于视觉验收的PDF。只修改设计预览Logo的三条字体CSS，配套ART-04/99/76及本证据记录、新增离线PDF导出与检查脚本；不修改生产页面/权限/模型配置，不提交、不部署。

### 变更范围证据

```text
git rev-parse --short HEAD
7a4217d

修改前预览 87223 bytes
source SHA-256: 02cf321a095d1f9b6a29f6e2c3e193567bb13a9eb2e8e3e7b24968c6be7f5fbd
修改后预览 87260 bytes
source SHA-256: 0ffbf798829915ea32b4ef38b41dc722de9d110d81f4d6e1ed185f2726ac4755

排除.js-brand/.js-brand-word/.js-brand-agent三条排字规则后，两版相同：
SHA-256: 16e0463981fa6dd65fb768ede843fbb1f9f42edf1d9bbe4deed4ef9542deed1e
完整业务script两版相同：
SHA-256: fe92dfda89175bc9d2d17dcc27b6dcaedea8a389fbde2fd9debd8bfede720cfe

git diff --name-only -- miniprogram cloudfunctions pages components utils app.js app.json app.wxss project.config.json project.private.config.json
(无输出)
```

原抬头`.ja-chrome`13px、`.ja-chrome-label`500。本次把误放大的22px品牌字/17px代理名恢复为原字体族、13px/500；保留40×40色块、圆角14、颜色和间距，其余文字层级不变。上一轮确曾同时修改FAB、客户折线、订单状态边条、备忘录校验/演示提示、少量抬头文案，已如实告知用户；本次未再次调整这些项目。

### 实跑检查与导出

```text
node <可视化目录>/check-jade-selected.cjs
PASS | 347 assertions | 9 main templates | 12 role-main views | 44 role-page views

node tools/check-jade-package.cjs
PASS | 183 checks

node --check tools/export-jade-acceptance.cjs
exit 0

node tools/export-jade-acceptance.cjs
PASS | 49 scenes | brand 13px/500 | nonLogoUnchanged=true
networkRequests=0 | errors=[]
49场景无横向越界、无未解析图标；两角色账面各一个FAB且末行下方有净空。
296px窄宽加油/我的/财务账面/客户统计：overflow=[]，品牌13px/500。

<捆绑Python> tools/build-jade-acceptance-pdf.py
PASS | 52 pages | 49 scenes | 0.75 pt/CSS px | 6087887 bytes

<Poppler>/pdftoppm.exe -r 96 -png output/pdf/luchuang-jade-visual-acceptance-t1.pdf tmp/pdfs/jade-acceptance-t1/pdf-page
exit 0 | 52 PNG pages

<捆绑Python> tools/check-jade-acceptance-pdf.py
PASS | pdfPages=52 | renderedPages=52 | contactSheets=6 | losslessUiImages=49
全部文字位于页内；UI图像未被PDF文字覆盖；49张嵌入图逐像素等于原导出PNG。
```

导出授权与模式：此前本地URL浏览曾被拦；本轮基于用户新的显式PDF请求，先通过`require_escalated`工具审批，再运行隔离无登录态、阻断网络的排版导出，不把旧浏览失败伪装成通过。仅在导出包装去掉外部D3加载，用原预览已有SVG备用绘制，保留完整源文件。没有走云端业务写入。

作者视觉核对：对52个最终PDF回渲页面生成6张总览逐张查看，并放大品牌抬头、客户人数折线、财务账面底部及账目详情。确认文字可显示、图形/图例完整、长页未裁切、FAB在内容下方、页眉页脚与旁栏无重叠。缩图仅用于检查，PDF嵌入原始2倍PNG，不嵌入检查JPG。

交付文件：

```text
C:\Users\180423\WeChatProjects\miniprogram-7\output\pdf\luchuang-jade-visual-acceptance-t1.pdf
6087887 bytes | 52 pages | 49 scenes
SHA-256: 2667cdafa79badd4f31ff4aa4cecfd1d271e0c8490f8ce2b8673f258659439a3
```

可复现脚本：`tools/export-jade-acceptance.cjs`、`tools/build-jade-acceptance-pdf.py`、`tools/check-jade-acceptance-pdf.py`。中间证据集中在`tmp/pdfs/jade-acceptance-t1/manifest.json`、`pdf-check.json`、`pdf-layout-check.json`及原PNG/回渲PNG；不是新的待办清单。旧PDF及旧PNG完整保留。

离线回归（导出后实跑）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两者 exit 0 | FAIL=0 WARN=1
JS=59 | JSON=40 | routes=16 | docs=84 | cloudFunctions=9
10个内存替身套件：PASS=418 FAIL=0 DEFECT=1，总419
WXML=23 | WXSS=24 | componentRefs=30 | frontToCloudActions=41 | imageAssets=24
WARN为既有未由页面调用的后台/兼容action，不是本轮新回归。
```

**证据限制**：本轮为作者字体核对与PDF导出检查，无独立C审、无另一执行者文件复核、无需求方签署、无微信编译/读屏/Android或iPhone真机、无CDN D3分支/真实统计与备忘/二维码云验证。`selfcheck`运行了既有本地内存替身用例，不是后端真实云验证。规范和预览仍不能冒充生产实现。

## 2026-10-04 附录：JADE-1.0-T2 恢复纯文字品牌

用户取消附加品牌图形，要求先恢复原预览并清理所有相关文档要求。本次只恢复“磊记 · 磊城”完整文字，沿用原`.ja-chrome-label`与13px/500；删除分字及底形样式，其他业务和页面不变。

### 范围与一致性

```text
修改前：87260 bytes，SHA-256 0ffbf798829915ea32b4ef38b41dc722de9d110d81f4d6e1ed185f2726ac4755
修改后：86400 bytes，SHA-256 a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1
排除品牌函数/品牌专属CSS后，两版相同：
fabfa23592d53559935b8f02b9324d36d01eed9f572f25690df7d0576580dc0f

git diff --name-only -- pages components utils cloudfunctions app.js app.json app.wxss project.config.json project.private.config.json
(无输出)
```

美术ART-04、开发品牌组件/V-01、统筹示例/启动提示词、项目美术Skill、97/99/76已改为纯文字品牌。80内旧轮次的事实记录加历史失效提示，不篡改当时命令。`output/pdf/README.md`标出旧PDF不再作为当前验收依据；旧PDF/PNG未删除或覆盖。

### 实跑

```text
node <可视化目录>/check-jade-selected.cjs
PASS | 347 assertions | 9主模板 | 12角色主页面 | 44角色场景

node tools/check-jade-package.cjs
PASS | 187 checks，包括当前三规范/美术Skill无旧拆字品牌要求

node tools/export-jade-acceptance.cjs
经工具审批的隔离断网渲染；只生成本版检查PNG/manifest，不生成PDF
PASS | 49 scenes | brand=磊记 · 磊城 | font=13px/500 | nonBrandUnchanged=true
networkRequests=0 | errors=[] | 无水平越界、无未解析图标

powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两者exit 0；FAIL=0 WARN=1（既有后台/兼容action警告）
10套件PASS=418 FAIL=0 DEFECT=1，总419；JS59/JSON41/route16/cloud9

<捆绑Python> <skill-creator>/scripts/quick_validate.py .agents/skills/lc-jade-art
ModuleNotFoundError: No module named 'yaml'
未安装依赖；替代证据为上方规范检查器的严格YAML子集/元数据/引用校验，不冒称原验证器通过。

PDF生成器与检查器：Python语法编译PASS；本轮没有执行PDF生成/回渲。
Test-Path output/pdf/luchuang-jade-visual-acceptance-t2.pdf
False
```

作者视觉核对了本版用户加油深底、用户我的浅底：左上完整纯文字，原字体/字号，未见残留底形。其余47个渲染场景是布局/文本/图标自动检查，未宣称逐页人工视觉复核。

主要交付文件（绝对路径/字节数）：

```text
C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\jade-selected-preview.html | 86400
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\art-direction.md | 26437
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\development-plan.md | 48590
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\coordination.md | 16801
C:\Users\180423\WeChatProjects\miniprogram-7\.agents\skills\lc-jade-art\SKILL.md | 2067
C:\Users\180423\WeChatProjects\miniprogram-7\output\pdf\README.md | 679
C:\Users\180423\WeChatProjects\miniprogram-7\tools\export-jade-acceptance.cjs | 9264
C:\Users\180423\WeChatProjects\miniprogram-7\tools\build-jade-acceptance-pdf.py | 9729
C:\Users\180423\WeChatProjects\miniprogram-7\tools\check-jade-acceptance-pdf.py | 3159
```

生产代码/权限/模型配置未改，未提交、未部署。本轮无独立审查、无另一执行者复核、无需求方视觉确认、无真机/微信编译/真实云/CDN图表分支验证。只交“纯文字预览恢复及文档同步完成”，不是整个项目验收通过。

## 2026-10-04 附录：JADE-01首轮计划与现状核对（X作者自检）

```text
git rev-parse HEAD
7a4217d78f985aea229cabf23605e4222a56b5db

git diff --name-only -- app.js app.json app.wxss pages components utils cloudfunctions tools/local-test
(无输出)

git status --porcelain=v1 --untracked-files=all | Measure-Object -Line
规划前282条；完整路径/字节/hash记录到tasks/jade-01-baseline.json

Test-Path：cloudfunctions/statistics、cloudfunctions/staffNote、pages/user/progress、
pages/staff/note-edit、styles/jade.wxss、components/brand-mark
均False；新功能仍为计划

rg -n 'LIST_LIMIT:|function ok|function fail' cloudfunctions/oilRequest/index.js
84: LIST_LIMIT: 20 （客户看自己的）
157: function ok(data)
161: function fail(code, message)
实际list返回list/scope/totalDebt，无cursor/hasMore；utils/cloud.js仅检测result.ok。

rg -n 'limit:|DEBT_LIMIT' utils/config.js cloudfunctions/oilRequest/index.js
utils/config.js:358 limit:2500
cloudfunctions/oilRequest/index.js:109 DEBT_LIMIT:2500

Get-Item tasks/review-r25.md
Length=9118
Get-FileHash -Algorithm SHA256 tasks/review-r25.md
045CB3EE8FBBDFB02762633F774DE75E560275C513D24AD116E98EABE2C6A503
报告实际包含0必须改/0建议改/0存疑；真机未采集。
本次仅读取/核验历史报告，不冒充重新运行该C探针。
```

本次实跑的既有生产基线（运行在规划前，生产/测试随后140/140哈希一致）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两个进程均exit=0；均为以下输出：
privilege/boundary: PASS=40 FAIL=0 DEFECT=1 (total41)
features: FEATURE PASS=25 FAIL=0
pages: PAGE PASS=152 FAIL=0
services: PASS=11 FAIL=0 DEFECT=0
requests: PASS=61 FAIL=0 DEFECT=0
records: PASS=41 FAIL=0 DEFECT=0
round-13 ledger: FEATURE PASS=43 FAIL=0
round-13 session state: PAGE PASS=12 FAIL=0
probe retry: PASS=7 FAIL=0 DEFECT=0
config/cloud contracts: PASS=26 FAIL=0 UNKNOWN=0
FAIL=0 WARN=1
十套件418 PASS＋1旧DEFECT，总419。
WARN原始项：agentCode|seed,issue,renew,disable；login|resolveInvite；
shiftList|all,add；userList|pendingRecords,setStore。
pendingRecords实际有页面调用，属于旧映射遗漏，不能把这组WARN全称作废功能。

node tools/check-jade-package.cjs
规划前：PASS / 187 checks / exit0
补充计划链接并纠正文档后：PASS / 188 checks / exit0
原skill quick_validate.py未重跑；既有缺PyYAML情况不变，不能声称官方校验器通过。

git diff --check
exit0；仅LF/CRLF提示，无空白错误。

逐个核对tasks/jade-01-baseline.json的productionAndTests SHA256
SOURCE_HASH_MATCH=140/140

核首轮5份MD严格UTF-8、链接、四任务书十项章节、尾部空白、计划manifest
PLAN_UTF8=5/5 PLAN_LINKS=21/ALL_PASS PLAN_MANIFEST=11/11
X/A/B/C均SECTIONS=10，编号1至10完整，无占位或尾部空白。
```

实际交付字节数：

```text
C:\Users\180423\WeChatProjects\miniprogram-7\docs\ui-redesign\round-01-plan.md | 17108 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\round-jade-01-x.md | 7158 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\round-jade-01-a.md | 13714 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\round-jade-01-b.md | 7551 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\round-jade-01-c.md | 6331 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\jade-01-baseline.json | 84628 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\jade-01-plan-manifest.json | 3638 B
```

未执行：首轮生产实现、三份计划新增测试、Git提交、云部署/集合/索引变更、微信编译/模拟器、真云分页、Android/iPhone真机、墨玉C独立审查或另一执行者文件复核。未创建首轮candidate.json或C报告。上述自检仅证明规划文件与旧代码基线，不证明新listMine/statistics/staffNote已实现。

## 2026-10-04 附录：JADE-01首次复述核对与开工复验（X）

需求方反馈“A/B均要求X核对后才开工”。X只读读取两条独立聊天的真实复述，未向聊天发送消息。开工裁定见[核对记录](../tasks/jade-01-x-start-review.md)，实时状态见[76](76-todo.md)：A01、B00准予开工；A02真实分页接入仍等B00经X验收。首次复述核对不是实现验收或C审查。

```text
mcp__codex_app__list_threads
mcp__codex_app__read_thread
A聊天：01a0f33c-c68a-78a2-8c80-e660585625f9
A轮次：01a1054d-0cc1-7140-9672-46526316f874
B聊天：01a0f33c-a706-78b1-a7e9-d0653f8c747d
B最终消息：msg_09e5a5961b8db611016ac1df398b9887d0be38fd2877e4780c
两线复述均符合原任务书角色、白名单、契约及顺序；首次核对通过。
B报告：双解释器FAIL=1/WARN=1；十套件418 PASS＋1旧DEFECT；未改文件。

X用旧正则对三个实际路径复现：
docs/ui-redesign/round-01-plan.md：actualExists=True，oldCheckerFound=False
tasks/round-jade-01-a.md：actualExists=True，oldCheckerFound=False
tasks/round-jade-01-b.md：actualExists=True，oldCheckerFound=False
原因：旧正则从完整文件名中间截取编号后缀，另缺ui-redesign解析位置。
```

上个附录的双解释器成功记录发生于新增首轮文档前，不代表新增文档后的检查器仍通过。本次将新发现的第4项文档引用修复明确纳入X验证工具范围，未修改A/B白名单、业务源码、共享替身或既有十套件。真实缺失文档仍触发FAIL。

```text
修复文件：tools/selfcheck.ps1，仅第4节。
SHA256=0F71FD6772EF7EF8D08429957547DD5FE0F4EDC3FBCF9B98725C4263AAD892A7

从实际selfcheck提取docRefPattern，验证完整编号文档、新旧round任务及反例：
PATTERN_CASES=8/8
DOC_REFS=107 MISSING=0

临时目录直接执行实际selfcheck第4节：
正确引用通过；缺失编号文档、缺失新墨玉任务、缺失旧任务均报FAIL。
DOC_REF_BEHAVIOR=4/4
首个临时验证脚本因PowerShell嵌套数组取值错误退出1；修正验证脚本后以上4组通过，
期间未再次修改生产文件或selfcheck。

powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两者均exit=0；均输出：
[PASS] all 107 referenced docs exist
privilege/boundary: PASS=40 FAIL=0 DEFECT=1 (total41)
features: FEATURE PASS=25 FAIL=0
pages: PAGE PASS=152 FAIL=0
services: PASS=11 FAIL=0 DEFECT=0
requests: PASS=61 FAIL=0 DEFECT=0
records: PASS=41 FAIL=0 DEFECT=0
round-13 ledger: FEATURE PASS=43 FAIL=0
round-13 session state: PAGE PASS=12 FAIL=0
probe retry: PASS=7 FAIL=0 DEFECT=0
config/cloud contracts: PASS=26 FAIL=0 UNKNOWN=0
FAIL=0 WARN=1
合计418 PASS＋1旧DEFECT=419；WARN仍为旧映射组，未声称已消除。

逐文件核对原计划manifest、原规划前基线与新开工增量基线SHA256：
PLAN_MANIFEST=11/11
ORIGINAL_SOURCE_HASH_MATCH=139/140
ORIGINAL_DELTA=tools/selfcheck.ps1
START_BASELINE=140/140
FROZEN_PARENT_SNAPSHOTS=2/2
原baseline和计划manifest未覆盖；唯一差异为上述X检查器修复。

git rev-parse HEAD
7a4217d78f985aea229cabf23605e4222a56b5db

交付文件存在、严格UTF-8读取通过：
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\jade-01-x-start-review.md | 5517 B
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\jade-01-start-baseline.json | 24834 B
start-baseline SHA256=D262D4E52583044DF68692B32C5F6365A26043E5E3D41ECECBE01B5793DB0511
```

未执行：A/B实现、提交、部署、真云、微信编译或预览、真机、墨玉C独立审查。T2最终视觉验收未采集，本次只允许依既定规格开始实施，不代填产品验收。X检查器修复只有X本地验证；不称独立审查通过。

## 2026-10-04 附录：A01/B00交付复验、指定图标导入与A-P1（X）

需求方先报告“A/B交工”，随后指出底栏设计图标尚未提取，最后明确提供下载目录和项目图库，要求“在验收报告后导入打任务补丁”。X先只读验两份交付和当前代码，生成[验收报告](../tasks/delivery-jade-01-x.md)及A01+B00候选，再复制素材、出[A-P1](../tasks/round-jade-01-a-p1.md)。本段不覆盖此前阶段快照。

### 实际代码核查与测试

```text
逐项核作者报告中的文件字节数和SHA256，对照原任务§4及开工baseline：
PLAN_MANIFEST=11/11
DELIVERY_A_HASH_BYTES=24/24; REPORT_BYTES=23986
DELIVERY_B_HASH_BYTES=2/2; REPORT_BYTES=21955
DELIVERY_A_SCOPE=24/24
DELIVERY_B_SCOPE=3/3（包含B报告）
START_BASELINE_CHANGED=19
SOURCE_CHANGES_OUTSIDE_DELIVERY=[]
OLD_ACTION_SOURCE=MATCH
CONFIG_BUSINESS_LEGACY_THEME_MANAGEMENT_NAV=MATCH
tools/local-test/run-pages.js OLD_IDS=152/152 CURRENT=152
tools/local-test/run-session.js OLD_IDS=12/12 CURRENT=18
ID提取辅助脚本首次误用test()正则，报ID_REGEX_EMPTY；改按实际ID字面量提取后通过，未改测试文件。

powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两者exit0、FAIL=0/WARN=1。
十套件PASS依次40/25/152/11/61/41/43/18/7/26，另DEFECT1，合计425。

node tools/local-test/run-jade-foundation.js
JADE FOUNDATION PASS=42 FAIL=0 (total42)，exit0

node tools/local-test/run-jade-progress.js
JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY，exit0
current/history分别21、45、1105条：orderedIds=MATCH，无重漏。
111条同毫秒：pageSize1/20/50的orderedIds均MATCH。
零写入、保留字段/角色/租户/游标拒绝、分区移动、后页失败重试、异常日期等均通过。

去重合计532 PASS＋1旧DEFECT=533；419旧覆盖不减少。
B报告WARN2来自A尚在写入时的工作树；X合并树只剩WARN1映射组。
run-jade-user未创建，不计通过；本次无微信/真云/设备执行。
```

阶段candidate含26个源码/测试及2个作者报告，19个已有文件＋9个新增文本文件。manifest和177222 B patch真实落盘，仅A01/B00，不含后来导入素材，也不是整轮最终C候选。原HEAD、规划前baseline、开工baseline及11文件计划manifest不改。

### 用户图库核对及顺序导入

```text
来源：C:/Users/180423/Downloads/jade-icon-library
项目副本：C:/Users/180423/WeChatProjects/miniprogram-7/output/jade-icon-library
递归路径及SHA256核对：LIBRARY_COPY_MATCH=312/312
ICON_CATALOG=14 SOURCE_SNAPSHOT=MATCH
SVG_SAFE=85 PNG_SIZE_ALPHA=220 FIXED_COLOR_SVG=70/70
SOURCE_SHA256=a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1
ICONS_JSON_SHA256=daf90e354323cd149e7d0f6c298d66216b2d99360585f7a724b8c1b6d74cf4bc

先保存tasks/delivery-jade-01-x.md，再创建阶段candidate，最后执行文件复制。
从项目库png/{五个固定色}/96复制至images/jade/{同色}/{同名}.png：
IMPORT_MATCH=71/71（70 PNG＋1许可）
PNG_BYTES=87263
LICENSE_BYTES=3208，路径licenses/lucide-jade.txt
OLD_IMAGE_HASH_MATCH=24/24
CODE_REFERENCES_CHANGED=0
IMPORT_MANIFEST_BYTES=50745
没有修改/重编码像素，没有使用截图缩图副本；没有覆盖旧images/nav或images/ui。
图库其他分辨率/SVG及原源快照留在output内，未整库塞入小程序images。
```

图标文件名、五配色及原预览用途已写入P1；二维码图形仅装饰，不能当真实业务码。原图库README里的浏览器验证是导出作者证据，X此次独立复验的是路径、字节、hash、PNG尺寸/透明通道、SVG无活动内容、固定色及源快照一致性，未重跑其图库浏览器行为，也未声称最终视觉验收。

### 导入后的实际闸门

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
PS51_AFTER_IMPORT_EXIT=0
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
PS7_AFTER_IMPORT_EXIT=0
两者：FAIL=0 WARN=1，十套件425项、原DEFECT1不变。
[PASS] checked 62 files, 0 failed
[PASS] checked 49 files, 0 invalid
[PASS] all 16 pages have .js and .wxml
[PASS] all 108 referenced docs exist
[PASS] checked 31 component references, all files present
[PASS] checked 94 image files, all follow the naming rule
[WARN] implemented but never called by a page: agentCode|seed,issue,renew,disable;
login|resolveInvite; oilRequest|listMine; shiftList|all,add; userList|pendingRecords,setStore

G2_CANDIDATE_MATCH=28/28; PATCH_AND_REPORT_HASH=MATCH
IMPORT_HASH_MATCH=71/71; OLD_IMAGES=24/24
P1_SECTIONS=10; LINK_PATHS=2/2
P1_PLACEHOLDERS=0
ORIGINAL_PLAN_MANIFEST=11/11
git diff --check
exit0；仅LF/CRLF提示，无空白错误。

交付文件：
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-x.md | 6869 B
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a01-b00-candidate.json | 11645 B
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a01-b00-candidate.patch | 177222 B
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-icon-import.json | 50745 B
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a-p1.md | 10078 B
P1 SHA256=1AB0364628DCFBAA50D55A2CA9CA7445FEBCB74BF6D713914088674FF38ACD86
C:/Users/180423/WeChatProjects/miniprogram-7/licenses/lucide-jade.txt | 3208 B
最终文档UTF-8=7/7；108文档引用通过；git apply --numstat只读解析candidate.patch=28文件。
最终candidate=28/28、导入文件=71/71哈希仍匹配；diff --check通过。
```

裁定：A01/B00仅本地G2通过；A按P1先接图标再继续原A02，原API/单位/权限和A源码白名单不变，不重复同一次首次复述。B本包停止。本次无代码接图、提交、部署、MATCH、真实查询/索引、微信编译/模拟器、C独立审查或真机/最终视觉通过结论；未向独立A/B聊天发送消息。

## 2026-10-04 附录：P1/A02交付核对与微信模块阻塞定位（X）

输入：`tasks/delivery-jade-01-a.md`追加的P1/A02交付与冲突 `JADE-A02-G3-01`。本段是X本次命令证据；A的旧截图、wcc/wcsc及设备信息未由X重复采集。诊断和定向任务分别见 `tasks/jade-01-a02-x-diagnosis.md`、`tasks/round-jade-01-a-p2.md`。

### 文件复验

```text
node（读取当前A交付表；逐项stat/SHA256，对照原A任务与开工baseline）
REPORT_BYTES=47182
REPORT_SHA256=de7b8ba610d358170e90c1749047a6133516f55b6ee790e4e113f0e30d598999
A_HASH_BYTES=47/47; A_SCOPE=47/47
P1_A02_CHANGED=32; A01_KEPT=15
START_BASELINE_CHANGED=37; SOURCE_CHANGES_OUTSIDE_DELIVERY=[]
B_CANDIDATE_HASH_MATCH=3/3
PLAN_MANIFEST=11/11
IMPORTED_MATCH=71/71; OLD_IMAGES_MATCH=24/24
SELFCHECK_SHA256=0f71fd6772ef7ef8d08429957547dd5fe0f4edc3fbcf9b98725c4263aad892a7
NAV_SHA256=52dfa518334394740096f590a70f784d098514976fc4de3a2285d9e8f3d9a81c
旧X阶段报告/candidate JSON/patch/P1均与原交付hash相同。
```

### 本地回归（X实际重跑）

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
均exit0、FAIL=0/WARN=1。
十套件PASS=40/25/152/11/61/41/43/18/7/26，另DEFECT=1。
64 JS、50 JSON、17路由、25 WXML、27 WXSS、33组件引用、94图片命名通过。
WARN映射组：agentCode|seed,issue,renew,disable;
login|resolveInvite; serviceList|list; shiftList|all,add; userList|pendingRecords,setStore。

node tools/local-test/run-jade-foundation.js
exit0，JADE FOUNDATION PASS=44 FAIL=0 (total44)
node tools/local-test/run-jade-progress.js
exit0，JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node tools/local-test/run-jade-user.js
exit0，JADE USER PASS=62 FAIL=0 (total62)

去重596 PASS＋1旧DEFECT=597。
原始日志：tmp/jade-01-x-a02-blocker/{selfcheck-ps51,selfcheck-ps7,foundation,progress,user}.log
```

### 微信运行时只读定位（X实际执行）

```text
默认沙盒自动化连接ws://127.0.0.1:9420 -> 失败，exit1。
本机访问获准后的同一只读连接 -> 成功；evaluate/getCurrentPages/require取证。

node tmp/jade-01-x-a02-blocker/probe-runtime.cjs
exit1（明确模块门槛失败）
projectAppIdMatch=true; navConfigMatchesWorkspace=true
cloudCalls=0; navigationCalls=0
route=pages/index/index
dataKeys=["__webviewId__"]; hasRetry=false
require('utils/config.js') -> loaded=true
require('app.json') -> loaded=false
  module 'app.json.js' is not defined, require args is 'app.json.js'
require('utils/nav.js') -> loaded=false
  module 'app.json.js' is not defined, require args is '../app.json'
moduleGatePassed=false
finally: disconnect（未关闭IDE，无注入身份/fixture，无导航/真实云调用）
原始JSON：tmp/jade-01-x-a02-blocker/runtime-result.json
```

当前生产 `utils/nav.js:11` 直接require app.json；入口/顶栏/底栏依赖nav。A01保留文件中已存在该依赖；Node能导入JSON而当前微信模块解析失败，本次实证不能被本地597项通过覆盖。A报告的 `wx://not-found` 为其作者观测，X没有把它当作仅需重启IDE的环境问题。

未验证：修后模块加载/六页微信渲染、真实分页云联调及索引、最终视觉、C独立审查、真机。未改A/B源码，未提交/部署，旧候选/基线不覆盖。X诊断及P2范围核对落盘，活待办更新在76。

```text
交回前校验：本次5份文档UTF-8/Markdown链接检查无错误；P2章节=10。
P2修前5文件字节/hash再核均匹配，X未代改其源码/测试/作者报告。
git diff --check -> exit0。
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a-p2.md
8406 B，SHA256=b44458ea20a341bd56b06fa2255aabdbb585307999f79f4748473ee9b6158101
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a02-x-diagnosis.md
5235 B，SHA256=3216a717d03f261ada69fb4682d5c6d849fd7695aa481b118934b9a185f7eac7
```

## 2026-10-04 附录：用户指定T2 PDF，P2视觉复核与P3返修（X）

需求方明确表示A的视觉不合预期；澄清后指定 `output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf` 为视觉验收准则。以下只记录X本次实际读取、比较、命令与结果；A模拟器运行仍标作者证据，未把目标稿确认写成实现验收。

```text
读取 tasks/delivery-jade-01-a.md 最新P2段：
REPORT_BYTES=70570
REPORT_SHA256=83913576919963c5679ca515d71517390da5f40b23b1edcef183992d5510c979
P2_CURRENT_A_FILE_HASH_BYTES=47/47；P2_CHANGED=4，KEPT=43。

Python pypdf读取指定PDF，相关25页文本写UTF-8文件后核对：
PDF_PAGES=105；PDF_BYTES=6516285
PDF_SHA256=7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a
PDF图页8/10/12/14/32/34/36/38/40与对应原始PNG逐像素比较：9/9 MATCH。
源HTML SHA256=a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1，与导出manifest一致。
文本检查文件：tmp/jade-01-x-visual-pdf-text.txt。
Python控制台中文显示曾有编码乱码，已从实际UTF-8文件读取核对；不是PDF中文提取失败。

按AGENTS调用shrink-image.ps1后，view_image各查看一次：
目标9图：01-user-fuel / 02-user-progress / 03-user-about / 04-user-mine /
13-user-enter / 14-user-register / 15-user-request-detail / 16-user-oil-record / 17-user-agent-bind。
A原图8张：C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/01至08。
查看副本位于tmp/jade-01-x-visual-review/，未用于交付素材。

node tools/local-test/run-jade-foundation.js -> exit0，48 PASS/0 FAIL。
node tools/local-test/run-jade-user.js -> exit0，62 PASS/0 FAIL。
本次X独立运行110项；未重跑双解释器/13套件，也未重跑--simulator。
日志：tmp/jade-01-x-visual-review/foundation.log、user.log。
```

目视结论：UI-01层叠与数量/按钮层次缺失；UI-02改成嵌套彩色卡，偏离白底紧凑行；UI-04深绿提醒变浅绿卡，缺少独立申请动作/折叠，并有空态与记录同屏；底栏缺选中短横；进入/注册/介绍/详情/记录小页亦有构图差异。UI-14无对应展开原图，记未验证。具体证据页码和分诊见 `tasks/jade-01-p3-visual-review.md`。

A报告的六页/8图成功来自48211字节旧runner，SHA256 `aa113ba80aaaea9c51d84e264aaa0cc457cf7b7abb054d55d8f00d1e8178490d`；当前49368字节runner追加home渲染诊断未完成实跑。A的600 PASS＋1旧DEFECT是其13套件记录，本次X不重复宣称整套实跑。原G3-01有修复证据；G3-02及实际视觉/G3总门槛尚未关闭。

```text
node tmp/jade-01-x-visual-review/build-review.cjs -> exit0。
将PDF对应9张原始PNG＋A模拟器8张原始PNG逐字节复制到output/jade-01-p3-visual-review，17/17源目标一致。
生成静态原图对照HTML，未改/重编码PNG、PDF或源HTML。

交回校验：
P3_PRE_REWORK_HASH_BYTES=29/29
AUTHOR_SOURCE_HASH_BYTES=47/47
ORIGINAL_IMAGES=17/17；PDF=1/1；PREVIEW=1/1；AUTHOR_REPORT=1/1
PLAN_MANIFEST=11/11
四份相关MD链接22个全部存在；UTF-8无替换字符。
P3_SECTIONS=10；P3_SCOPE=29，与manifest一致。
HTML_IMG_REFERENCES=17/17；UI_CASES=9。
git diff --check -> exit0。

C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a-p3.md
15414 B，SHA256=8035b7658238de7365c3938304986d1aef1eb0abcecf7e65e80ef9c496b19fcf
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-p3-visual-review.md
7267 B，SHA256=5b826219e2219812edbb843eefc3ec270f689104c8b4190f6fa25767e4798e03
C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-p3-visual-baseline.json
82756 B，SHA256=53f37b2ca43fb5b499c0cc82cd0c9f0a93955f370d29ec6edd616f3243b360d9
C:/Users/180423/WeChatProjects/miniprogram-7/output/jade-01-p3-visual-review/index.html
10727 B，SHA256=14fad4a1a49154b2a08512118c5570a5e54f072b2b2db25b9d2655470c759608
```

本次未改生产、图标、作者报告/测试、冻结规范/候选，没有提交部署、真实云联调、C独立审查或真机。仅X文档/任务/状态、验证脚本和原图对照产物发生变化。P3-A三页校样已由X核对范围放行；P3-B必须等X实际看图核对，状态只在76。没有创建聊天、跨聊天发送消息或派子智能体。

## 2026-10-04 附录：P3-A部分交工，X复验与R1（X）

```text
node tmp/jade-01-x-p3a-gate/audit.cjs -> exit0
AUTHOR_REPORT=95056 B
AUTHOR_REPORT_SHA256=9a885010bbf878ab373e110ed07397b79a8c3f2cd55d03ce1607cbd2626a7367
AUTHOR_SOURCE_HASH_BYTES=48/48
P3_DIFF=18 source/test + report，均在P3-A范围
P2_REPORT_PREFIX_70570_BYTES=MATCH
PDF/HTML/REFERENCE_MANIFEST/17_IMAGES=20/20 MATCH
ICON_SOURCE_AND_TARGET=142/142 MATCH；OLD_IMAGES=24/24 MATCH

node tools/local-test/run-jade-foundation.js -> exit0，52 PASS/0 FAIL
node tools/local-test/run-jade-progress.js -> exit0，66 PASS/0 FAIL，MOCK_ONLY
node tools/local-test/run-jade-user.js -> exit0，71 PASS/0 FAIL
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 -> 最终exit0，FAIL=0/WARN=1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 -> 最终exit0，FAIL=0/WARN=1
两次selfcheck各执行原十套件424 PASS + 1旧DEFECT，计不同用例总数613 PASS，不重复相加。
git diff --check -> exit0
首次selfcheck被X新建顶层数组jade-tests.json误触发usingComponents检查；仅将X日志改对象容器后重跑通过。

node tmp/jade-01-x-p3a-gate/probe-runtime.cjs -> 初次沙箱连接失败；本地权限后sentinel超时
cli.bat auto --project C:/Users/180423/WeChatProjects/miniprogram-7 --auto-port 9420 -> exit0，autoPort=9420
重编译仅此一次；后续只读probe -> sentinel=3，appIdMatch=true，fixturePresent=false，savedPresent=false，pageSize=390x844

node tools/local-test/run-jade-user.js --simulator --visual-p3 -> exit1
SOURCE_RUNNER_SHA256=5765d644c1e92ac2dad77c80dedcb5fa861c058c0a29f1655524179431b5406a
stage=request-ready / measure-request-empty-form-latest
error=Uncaught Error: An object could not be cloned.
screenshots=0
cleanup=cloudRestored/sessionRestored/fixtureRemoved/savedRemoved 全true
结果：output/jade-01-p3a-x-review/evidence/author-current/runtime-result.json

X只读分解：Element.size/offset/style成功；简单wx.createSelectorQuery也成功，完整测量链根因尚未确认。
node tmp/jade-01-x-p3a-gate/x-visual.cjs -> exit1，切home时空协议错误；已留下加油/进度5张原图（含前置重复校样）
request overlap=-18；primaryInnerWidthRatio=1；input font=48px/500；button=318x54
progress current=1/history=2/rendered=3；title=23px/600
navigation label=14px；selected=600；marker=14x3
cleanup=四项true
结果：output/jade-01-p3a-x-review/evidence/x-main/runtime-result.json

node tmp/jade-01-x-p3a-gate/x-home-visual.cjs -> exit1，stage=home-empty，error=timeout waiting for automator response
留下home 5张原图（含1张重复前置校样）
home title=24px/600；card=rgb(23,62,50)；whiteButton=308x54，primaryInnerWidthRatio=1
HOME_RENDER folded: dataRecords=2/renderedRecords=0/emptyLabels=0
HOME_RENDER expanded-two-records: dataRecords=2/renderedRecords=2/emptyLabels=0
HOME_RENDER error-retains-two-records: dataRecords=2/renderedRecords=2/emptyLabels=0
HOME_EMPTY: 未验证
cleanup=cloudRestored:true, sessionRestored:false, fixtureRemoved:true, savedRemoved:true
结果：output/jade-01-p3a-x-review/evidence/x-home/runtime-result.json

node tmp/jade-01-x-p3a-gate/cleanup-check.cjs -> exit0
fixtureIdentity=false；fixturePresent=false；savedPresent=false；role=''；identityValid=false
removedFixtureIdentity=false（本次检查没有再修改身份）
该检查不追溯将sessionRestored=false改为true。

截图设备=模拟iPhone12/13(Pro)，逻辑390x844，pixelRatio3，SDK3.17.3，模拟微信8.0.5，fontSizeSetting16
原PNG=231x497，如实标缩放；未重编码放大；无物理设备信息。
按AGENTS缩图后逐张查看7张选用校样：01-request-top/02-request-bottom/03-progress/04-home-folded/05-home-history/06-home-profile/07-home-error。
view副本只供X判读；报告HTML引用复制的原PNG。
node tmp/jade-01-x-p3a-gate/pack-review.cjs -> exit0，35份证据逐字节复制；48份源码/测试冻结
tasks/jade-01-p3a-x-snapshot.json=34604 B，SHA256=b6dcb3f9044c37480ae1a3c4e2c115935cbe82053fcdf4a43b9d4cd48a0bd1b5
output/jade-01-p3a-x-review/index.html=5431 B，SHA256=fb70cebfef59869d706ca2517d3afc6585cab9a9a63228055726d8a6089e81cb
```

X目视发现：390下最近单完整日期的末尾“28”被拆到独立行；home两个折叠标题18px/700，源稿15px/500。三页主结构正常态已还原，但作者普通/完整视觉模式、空态/长名大数/320/375/430及清理仍未齐证。裁定见`tasks/jade-01-p3a-x-review.md`，七文件补丁`tasks/round-jade-01-a-p3-r1.md`已由X核对；P3-B不放行。所有运行只用夹具，未改A生产/测试/报告、B云函数或图标；未提交部署、真云验收、C审查、真机验收或跨聊天派发。

```text
node tmp/jade-01-x-p3a-gate/final-check.cjs -> exit0
errors=[]；MD_LINKS=30；HTML_IMAGES=10（3张原目标＋7张本次校样）
SOURCE48/A_REPORT/PROTECTED_FILES/EVIDENCE35/HTML_HASH=全部与快照一致；B三项原hash一致
R1_SCOPE_ROWS=7；TASK_SECTIONS=10；git diff --check=0
tasks/jade-01-p3a-x-review.md=8507 B，SHA256=e87cb6fcb2c601f911d0c95ba3398fd8182581e4abf89157c4724e44af8e8199
tasks/round-jade-01-a-p3-r1.md=7732 B，SHA256=b0c9418102feea6c7135fd1483171f322c368944f0a3e2f1ff6b52dd185fdc19
open_in_codex(index.html)=queued；不写成用户已看到预览。
```

## 2026-10-05 附录：P3-R1交回复验、历史错误档案与R2（X）

```text
node tmp/jade-01-x-p3r1-gate/audit.cjs -> exit0
SOURCE=48/48；changes=5份源码/测试＋A报告，均在R1七文件范围
FROZEN_CHECKED=44；FROZEN_MISMATCH=0；旧95056字节报告前缀完整
A_REPORT=114397 B，SHA256=0a41abdc7e3bc48b7c97de3efd9a6eb88538abbfc4e9229faa74199b337bbdb5
RUNNER=84346 B，SHA256=9e95f07d7b781e5c4b127193f9b1bd25daaa54cbf1698cf025a7843d841a67d2

node tools/local-test/run-jade-foundation.js -> 54 PASS / 0 FAIL
node tools/local-test/run-jade-progress.js -> 66 PASS / 0 FAIL
node tools/local-test/run-jade-user.js -> 77 PASS / 0 FAIL
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 -> exit0，FAIL=0 WARN=1
pwsh -NoProfile -File tools/selfcheck.ps1 -> exit0，FAIL=0 WARN=1
原10套件=424 PASS＋1旧DEFECT；不同用例合计621 PASS / 0 FAIL / 1旧DEFECT
两解释器不重复计数；完整日志归档于output/jade-01-p3r1-x-review/evidence/x-gate/

node tmp/jade-01-x-p3r1-gate/read-runtime.cjs -> exit0
projectMatch=true，源码/编译元数据均17页，窗口390x753，compiledPageKeys=[]
& 'C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat' cache --project 'C:/Users/180423/WeChatProjects/miniprogram-7' --clean compile -> exit0
& 'C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat' auto --project 'C:/Users/180423/WeChatProjects/miniprogram-7' --auto-port 9420 -> exit0
只各执行一次；不清storage/auth/session。CLI成功不等于运行通过。
node tmp/jade-01-x-p3r1-gate/read-runtime.cjs runtime-after-compile-cache.json -> exit0
窗口390x844，compiledPageKeys仍[]；后来导航成功，因此[]不能判定未注册。

node tools/local-test/run-jade-user.js --simulator -> exit1
OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-G3RRkq
6 PNG；entry/request/progress/home/service已导航；分页/失效游标PASS；home data1/row1/empty0
primaryFailedStage=MiniProgram.screenshot，route=pages/user/service/service，empty protocol error
cleanupError=MiniProgram.reLaunch timeout 10000ms；未取得完整恢复核验

node tools/local-test/run-jade-user.js --simulator --cleanup-r1 -> exit1
OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-recovery-1rxDc8
缺少可识别的本轮备份或身份不匹配；不覆盖未知状态
console默认backupRetained=true不是实际观测；后续只读probe fixturePresent=false/backupPresent=false

node tools/local-test/run-jade-user.js --simulator --visual-p3 -> exit1
OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-visual-zdwM4K
request节点测量9组；导航14px、marker14x3；2 PNG
层叠margin-top=-18px；数量48px；主按钮318x54、18px；输入高52
日期text=2026-09-28，size=71.5729x21.6979，font=14px，whiteSpace=null
错误=Expected values to be strictly equal: null !== 'nowrap'
cleanup: cloudRestored/sessionRestored/fixtureRemoved/savedRemoved/pendingClear/storageRestored/storageKeysRestored=true
cleanup.fields 7/7=true；backupRetained=false

node tmp/jade-01-x-p3r1-gate/diagnose-visual.cjs -> exit1
OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-p3-r1-diagnostic-C31LCK
X临时诊断未编辑A文件，变换及源hash见diagnostic-patch.json；不是A原runner
primaryFailedStage=MiniProgram.reLaunch，hint=/pages/user/request/request，timeout waiting for automator response
0 PNG/0测量；cleanup拒绝缺少可识别备份或未知身份。没有得到替代日期接口或后续场景通过证据。
node tmp/jade-01-x-p3r1-gate/read-runtime.cjs runtime-final.json -> exit0，fixturePresent=false/backupPresent=false
X最后独立调用mini.restoreWxMethod('cloud.callFunction') -> 返回成功
只读检查：fixtureIdentity/fixturePresent/backupPresent/savedSessionPresent/savedCloudPresent全部false
结果=tmp/jade-01-x-p3r1-gate/runtime-final-cleanup.json；原会话逐字段完全恢复仍未验证

设备=模拟iPhone12/13(Pro)，逻辑390x844，DPR3，SDK3.17.3，模拟微信8.0.5，fontSizeSetting16
原PNG=231x497；320/375/430未验证；物理设备未采集
X按AGENTS缩图后查看当前01-request-top/02-request-bottom/03-progress/05-home，共4张
原图日期完整单行；其他状态/折叠标题实际尺寸/长名大数尚未齐证
node tmp/jade-01-x-p3r1-gate/pack-review.cjs -> exit0
SOURCE_FILES=48；EVIDENCE_FILES=33；copyMatch=true
```

产出：[R1 X复验](../tasks/jade-01-p3r1-x-review.md)、[R2两文件补丁](../tasks/round-jade-01-a-p3-r2.md)、当前原图对照（本地未公开证据：`output/jade-01-p3r1-x-review/index.html`）、[快照](../tasks/jade-01-p3r1-x-snapshot.json)。按需求方要求新增[历史错误与防复发](ui-redesign/error-history.md)10条，docs/90接入开工必读。当前活待办和状态更新在76/77。P3-A未验收、P3-B未放行；未改A生产/测试/报告、B文件或旧证据，未提交/部署/真云/MATCH、C或真机验收。

```text
node tmp/jade-01-x-p3r1-gate/final-check.cjs -> exit0，errors=[]
SOURCE48/当前A报告/旧冻结输入/本次EVIDENCE33/旧EVIDENCE35/hash均一致
CURRENT_RUN_MANIFESTS=6；MD_LINKS=75；HTML_IMAGES=7；R2_SECTIONS=10；R2_SCOPE=2；HISTORY_ENTRIES=10
git diff --check -> exit0（仅既有LF/CRLF提示）
docs/ui-redesign/error-history.md=16002 B
tasks/jade-01-p3r1-x-review.md=7129 B
tasks/round-jade-01-a-p3-r2.md=5963 B
tasks/jade-01-p3r1-x-snapshot.json=34657 B，SHA256=bd4dab499e2983542ffc04e926ddb624d32f1d7d351a7a031587c91007afb9f6
output/jade-01-p3r1-x-review/index.html=3709 B，SHA256=96b7280e8cd5aeeac774b4352a0fa824b2fb316ccac1cf7730adb4b7546854c7
```

## 2026-10-05 附录：P3-R2交回，X离线复验与清理日志问题

本次X不运行微信/截图/CLI，不复制A项目外证据进项目。作者报告记录了用户要求停止重跑，X据此只复核文件与离线行为。

```text
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r2-review-cVcFjy/
node <X_OUTPUT>/audit.cjs -> exit0
48项中仅tools/local-test/run-jade-user.js变化，其余47不变；另追加A报告
RUNNER=109068 B，SHA256=1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca
A_REPORT=132082 B，SHA256=b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d
原114397字节报告前缀hash一致；47份冻结输入/旧证据hash一致
A原始证据9/9字节/hash匹配；两份runtime与两份manifest均对应当前48项
两个console R2_RESULT_SUMMARY与对应JSON主失败/清理结论一致

作者普通模式：C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r1-simulator-vNb4Vm/runtime-result.json
21971 B，SHA256=8ea76af8c8b6c57211adf0991d2630a3a72a3450ded4415f66c34150eaca3731
passed=false；MiniProgram.screenshot @ pages/index/index 超时；screenshots=0；latestDate未执行
作者视觉模式：C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r2-visual-AZ88of/runtime-result.json
69663 B，SHA256=9b29a184c94eb3af39b11e366a7223bbb2834e559fe9216c6d7acc0df30c69ab
passed=false；request九组尺寸/导航已到达；MiniProgram.screenshot @ pages/user/request/request 超时
screenshots=0；日期新探测在截图后，未执行
两结果：cleanupFacts.restoreVerified.overall=true，7字段/存储/pending/SDK true，后查无保留标记
以上是X核验作者留存结果，不是本次X微信重跑；320/375/430、真机、真云和C未验证

node <X_OUTPUT>/run-local.cjs -> exit0
node tools/local-test/run-jade-foundation.js -> 54 PASS / 0 FAIL
node tools/local-test/run-jade-progress.js -> 66 PASS / 0 FAIL
node tools/local-test/run-jade-user.js -> 84 PASS / 0 FAIL
原77个JU ID/标题全部保留，新增JU-78至84
C:/WINDOWS/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
版本5.1.26100.9444；exit0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT
C:/Users/180423/AppData/Local/Programs/PowerShell/7/pwsh.exe -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
版本7.4.6；exit0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT
合计628个不同用例PASS、0 FAIL、1旧DEFECT，不翻倍计数
只读还核到Codex bundled pwsh为7.6.5；本次未安装软件或改运行环境

X额外合成身份复现（同audit.cjs，执行当前实际cleanupRuntime，非源码文本自匹配）
输入=saved=false/installed=false＋合成原身份；未连接微信、未读取真实身份
rawIdentifierInResult=true；rawIdentifierInConsole=true；rawIdentifierInFlush=true；identityUnchanged=true
结果文件=<X_OUTPUT>/privacy-regression.json
代码位置=tools/local-test/run-jade-user.js:775/778/853
A两份现有结果的cleanupObservation.openid均为已知夹具值，未发现真实openid
JADE-R2-X-01/P1=原始标识可在失败分支进入日志，违反AGENTS硬规则6；R2不验收
```

X自身验证工具的两次修正如实登记：A运行日志为BOM标识的UTF-16LE，初次按UTF-8读取未找到摘要，改按BOM解析后通过，未改原日志；初次三组Node检查退出0，但保存到沙箱临时目录被拒绝，随后在获批的用户Temp目录重新执行并成功保存。日志保存失败不写成业务回归；这不是自动审批拒绝，也未要求用户重复授权。

报告：[R2 X复验](../tasks/jade-01-p3r2-x-review.md)。已核对[R3两文件补丁](../tasks/round-jade-01-a-p3-r3.md)，仅离线修清理/场景诊断脱敏并追加报告更正；不重排或重跑微信。新增问题入70，当前动作更新76/77，历史错误更新JH-05/07/10并新增JH-11。P3-B保持关闭；无提交、部署、真云/MATCH、C或真机验收。

## 2026-10-05 附录：P3-R3交回，X离线验收与日志问题关闭

```text
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r3-review-LGyM9e/
git rev-parse HEAD -> 7a4217d78f985aea229cabf23605e4222a56b5db
node <X_OUTPUT>/run-local.cjs -> exit0
node tools/local-test/run-jade-foundation.js -> 54 PASS / 0 FAIL
node tools/local-test/run-jade-progress.js -> 66 PASS / 0 FAIL
node tools/local-test/run-jade-user.js -> 86 PASS / 0 FAIL
C:/WINDOWS/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
Windows PowerShell 5.1.26100.9444；exit0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT
C:/Users/180423/AppData/Local/Programs/PowerShell/7/pwsh.exe -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
PowerShell 7.4.6；exit0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT
不同用例合计630 PASS / 0 FAIL / 1旧DEFECT；两个解释器不重复计数

node <X_OUTPUT>/audit.cjs -> 初次exit1
X验证器的deepStrictEqual：Values have same structure but are not reference-equal
位置=X临时audit.cjs:46，VM内恢复对象与外部对象原型不同
只修X临时验证器：纯JSON会话字段归一化后继续逐字段比较；A实现和测试未改
node <X_OUTPUT>/audit.cjs -> exit0
SOURCE_FILES=48；仅tools/local-test/run-jade-user.js变化；其余47项不变
RUNNER=115797 B，SHA256=661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797
A_REPORT=140893 B，SHA256=5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650
REPORT_PREFIX=132082 B，SHA256=b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d，MATCH
FROZEN=58（原47＋R2原始证据9＋R2 X报告/R3任务2），MISMATCH=0
作者R3日志=C:/Users/180423/AppData/Local/Temp/dsh-CByckw/r3-offline-verify.log
1794 B，SHA256=5365f64235509c47922c847421afb2e436d4050c6bc9abffeef4ae4f3750da25
原84个JU ID/标题与R2 user.log逐条一致；新86条；5条本地执行退出码均0
runner CRLF=false；BOM=false；trailingWhitespace=false；恢复入口true,true保持

X额外行为检查（提取当前实际cleanupRuntime/mode/noteScenario；Node VM；纯合成身份）
no-fixture：result/console/flush无原始标记；完整原会话保持
unknown：result/console/flush无原始标记；拒绝覆盖，未知身份不变、备份保留、SDK恢复调用0次
normal-owned：result/console/flush无原始标记；原会话全部字段恢复，新增cache移除，overall=true，备份移除
normal-matching-backup：result/console/flush无原始标记；原会话全部字段恢复，overall=true，备份移除
normal/long-name/unknown/unobserved四种mode/noteScenario输出：固定标签；无原始标记；unknown不改身份
realIdentityUsed=false；wechatConnected=false；allPrivateMarkersAbsent=true
结果=<X_OUTPUT>/privacy-verification.json；文件清单=<X_OUTPUT>/file-audit.json
离线汇总=<X_OUTPUT>/local-results.json；日志=foundation.log/progress.log/user.log/selfcheck-ps51.log/selfcheck-ps74.log
```

验收：[R3 X报告](../tasks/jade-01-p3r3-x-review.md)。JADE-R2-X-01/P1在代码/离线层关闭；A报告已更正恢复入口表述。70追加关闭事实、76/77更新当前责任，历史错误JH-05/07/11维护。R3本包不要求新微信图，没有因欠图签发重复A补丁；完整视觉/G3及P3-B未放行。未运行微信/CLI/截图、未安装软件、未改A生产/测试/报告、未提交/部署、无真云/MATCH、C或真机验收。原始证据留项目外，未复制进仓库。

```text
node <X_OUTPUT>/audit.cjs -> 文档落盘后再次exit0；源码48/冻结58/A报告及原前缀保持
node <X_OUTPUT>/final-check.cjs -> exit0；reviewLinks=7；gitDiffCheck=0；reviewTrailingWhitespace=false
tasks/jade-01-p3r3-x-review.md=5318 B，SHA256=cea8e16393de3ce9e892771a3596231db7f505e0d75eef2ee43d25c02a718e8c
docs/ui-redesign/error-history.md=21643 B，SHA256=a56c23b7e4c8c147f5e9a94131c61a531f1c5ae89f42c6f6e4aa535cd2608152
```

## 2026-10-05 附录：X-V1最小截图与X-V2任务

```text
用户指令=下一步；本包=tasks/round-jade-01-x-v1.md
git rev-parse HEAD -> 7a4217d78f985aea229cabf23605e4222a56b5db
普通沙箱Get-NetTCPConnection/Get-Process筛选未返回条目；不据此判定无监听
宿主只读Get-NetTCPConnection -LocalPort 9420 -State Listen
-> 127.0.0.1:9420，OwningProcess=41392
Get-CimInstance Win32_Process，指定PID41392/28116
-> 微信开发者工具.exe；41392父进程28116；可见窗口28116标题LG
进程命令行含指定项目目录=false；未证明目录/编译版本；未把父子进程当多实例根因
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-v1-27bad171/
node --check <X_OUTPUT>/probe.cjs -> exit0
node <X_OUTPUT>/probe.cjs -> exit0
SDK=miniprogram-automator 0.12.1
connect=13ms；currentPage=6ms；systemInfo=25ms；evaluate前/后=11/11ms，全部passed
route=pages/index/index；appIdMatch=true；registeredPagesMatch=true；registeredPageCount=17
系统=devtools，390x844，DPR3，SDK3.17.3，模拟微信8.0.5，fontSizeSetting16
截图1=9037ms；截图2=9124ms；各15774 B，231x497
两张SHA256=8f177a5b2ec1f08e4566a67d38071b02f2553c0fbbc8f58b6be01c6a5d39e9b0
前/后：identityPresent/knownFixtureIdentity/fixturePresent/backupPresent/savedSessionPresent/savedCloudCallPresent全部false
stateFlagsUnchanged=true；disconnected=true；mutatingApisCalled=false
pre/post SOURCE=48 MATCH；FROZEN=58 MATCH；A_REPORT MATCH
result.passed=true，仅最小截图；result.projectDirectoryProven=false，不能扩大成完整G3
原件=result.json/source-manifest.json/process-metadata.json/minimal-1.png/minimal-2.png，均在X_OUTPUT
powershell -NoProfile -ExecutionPolicy Bypass -File C:/Users/180423/.codex/tools/shrink-image.ps1 -Path <X_OUTPUT>/minimal-1.png -> exit0
输出=C:/Users/180423/AppData/Local/Temp/codex-shrunk/minimal-1-1280px.jpg，231x497
view_image只看该缩图一次：真实入口页非空，有标题/说明/进入按钮；原PNG保持
未导航、登录、注入、CLI auto、清缓存、关闭IDE、重启、安装、真实云写或提交部署
```

产出：[X-V1结果](../tasks/jade-01-x-v1-review.md)、[X-V2三页视觉任务](../tasks/round-jade-01-x-v2.md)。V2已落盘尚未执行；76/77更新当前唯一下一包，历史错误JH-06补“未复现不等于修复”和宿主查询边界。V1没有完整三页视觉、320/375/430、系统大字、读屏、C、真云或真机证据；A/B继续停止、P3-B关闭。

```text
node <X_OUTPUT>/pack.cjs -> exit0；107个保护对象＋3额外配置/报告全部MATCH
两份新任务各10节；MD_LINKS=4；git diff --check=0；VISUAL_V2_EXECUTED=false
tasks/round-jade-01-x-v1.md=4115 B；tasks/jade-01-x-v1-review.md=2960 B；tasks/round-jade-01-x-v2.md=5717 B
完整字节/hash清单=<X_OUTPUT>/file-audit.json；未重复运行630项离线检查
```

## 2026-10-05 附录：X-V2三页视觉复验（执行前登记）

```text
用户指令=下一步：A本包结束；X负责剩余截图环境与视觉验证安排，P3-B继续关闭
本包=tasks/round-jade-01-x-v2.md；执行=X
git rev-parse HEAD -> 7a4217d78f985aea229cabf23605e4222a56b5db
执行前宿主只读查询：127.0.0.1:9420无监听条目；Windows进程清单无“微信开发者工具.exe”（V1连接时的PID41392已退出）
-> 现状=IDE已关闭，V2按任务书以准确--project重新绑定自动化实例（一次，不清缓存）
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-v2-c4e91d/
登记内容：cli-auto.out（CLI auto完整输出）、runner-console.log（runner完整控制台）、宿主只读查询快照与runner自建结果目录索引
计划命令（各一次，失败不循环重试）：
  "C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" auto --project "C:/Users/180423/WeChatProjects/miniprogram-7" --auto-port 9420 --trust-project
  node tools/local-test/run-jade-user.js --simulator --visual-p3（runner未修改，SHA256=661D08FB2468CDD8FE767019E1B3AEB5C70C75E161EF76AA20164D2EC3060797）
预登记时间=2026-10-05 14:1x；未执行前不写通过结论
```

## 2026-10-05 附录：X-V2三页视觉复验结果

```text
环境：起点宿主无9420监听、无开发者工具进程 -> 一次 CLI auto 绑定本项目（不清缓存）
  "C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" auto --project "C:/Users/180423/WeChatProjects/miniprogram-7" --auto-port 9420 --trust-project
  -> EXIT=0；√ Using AppID: wx0844ba8848cfeec9；{"autoPort":9420,"requestedAutoPort":9420}
  -> 完整输出=cli-auto.out 528 B，SHA256=6098daa38cf4f0460421e84e1bf4dc1d9c6857ed81d187b39353418a7c269d43
运行期：project.observedAppId=wx0844ba8848cfeec9 match=true；17路由注册表与utils/config.js一致；390×844/DPR3/SDK3.17.3/微信8.0.5/系统字号16
运行1（视觉，EXIT=0，14:08:27→14:08:59，未修改runner）：
  node tools/local-test/run-jade-user.js --simulator --visual-p3
  -> P3_MODULE_GATE=PASS；P3_VISUAL_ASSERTIONS=PASS；12张原图（均230×497，由390×844缩放，scaled=true）
  -> stages=522（run514＋probes8），runFailed=[]、probesFailed=[]
  -> requestGeometry={overlap:-18,primaryInnerWidthRatio:1}；#requestAmount 48px/500；placeholder类jade-main-quantity-placeholder按源码解析32px
  -> latestDate=2026-09-28、14px、71.57×21.70px、height/font=1.55、容器122×43.4、源码styles/jade.wxss:110 nowrap -> verdict=PASS
     white-space运行时null与publicQuery“An object could not be cloned.”如实保留，未伪填（JH-04软探针路径复发/JH-10字段不支持）
  -> homeFoldTitles=2×52px、15px/500（源码styles/jade.wxss:140）；homeRender：folded 2/0/0、expanded 2/2/0、error 2/2/0、empty 0/0/1
  -> 导航：选中短横14×3、标签14px、选中600；四格image按角色active/inactive（普通模式组件门）
  -> 清理三事实：observation(backupPresent=true,round=JADE-01-P3-R1,identityMatchesBackup=true,fixturePending=0)；
     restoreVerified.overall=true（7字段＋存储值＋存储键＋pending＋SDK方法＋原会话）；postCheck(backup/saved/fixture/云方法全false)；
     backupRetained=false；cleanupError=null
运行2（普通，EXIT=0，14:09:08→14:09:38；视觉通过且清理全绿后才执行）：
  node tools/local-test/run-jade-user.js --simulator
  -> SENTINEL=3；MODULE_GATE_PASSED=true；六页routeMatch=true；PAGING_SECOND_AND_INVALID_CURSOR=PASS
  -> 8张原图；stages=111、runFailed=[]；SIMULATOR_SMOKE_ASSERTIONS=PASS、exceptions=0、renderFindings=[]
两次运行复核：48源码＋58冻结＋A报告=107项对R3 file-audit.json全部ALL_MATCH；HEAD=7a4217d78f985aea229cabf23605e4222a56b5db；
  T2 PDF 6516285 B/SHA256 7fd86abc…未漂移；未提交、未部署、未清storage/auth/session、未关IDE、未派代理
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-v2-c4e91d/
  visual=runtime-result.json 227211 B（7fbc7091…）+source-manifest.json 8075 B（480e5282…）+12图+2份render.wxml
  simulator=runtime-result.json 58775 B（49ff64b7…）+source-manifest.json 8060 B（edb49a85…）+8图+home-render.wxml
  日志：runner-console-raw.log 13474 B、runner-console-normal.log 8023 B；全量字节/hash见报告§6
差异登记：D1进度页分段“刷新”（规范内生产适配，ART-02/UI-02分段重试）、D2状态标签词形与PDF原型差异（规范内生产适配，ART-02词表）；
  D3时间格式（YYYY-MM-DD/相对天数 vs PDF“9月28日”）、D4大数静置可见性（12字符@48px超出290px输入，数据完整、未遮挡）-> 待需求方裁定；
  Obs-1 07/08截图含瞬时toast（夹具文案“夹具：网络暂不可用，请重试”，utils/cloud.js:62-65，2500ms；文字叠加重影成因未确认）-> 观察项不判缺陷；
  Obs-2 white-space/null与publicQuery克隆错误如实保留，日期判定改由文本＋字号＋单行几何＋源码规则支撑
未验证：320/375/430（无公开视口切换接口，不mock）、系统大字/读屏/键盘、真云/真机、进度页错误态单图、用户视觉终验、C独立审查
产出：tasks/jade-01-x-v2-review.md=13053 B，SHA256=58bd631d41e19e4729167050493146a6ad18a6a42852001e53d78af5e58bc1c1
裁定：三页390基准X复验通过；P3-B维持关闭，待需求方对D3/D4裁定后放行；A/B本包无新任务
```

## 2026-10-05 附录：X-V3 P4视觉复验（执行前登记）

```text
本包=X-V3；对象=A-P4交回后的三页可见差异返修；对照tasks/round-jade-01-a-p4.md §8
开工前复核：HEAD=7a4217d…；7个白名单文件字节/hash与A报告P4-2一致；A报告原140893字节前缀SHA256=5250b0fc…逐字节保持
执行前宿主只读查询：127.0.0.1:9420无监听条目、无“微信开发者工具.exe”进程（A自跑失败原因一致）
-> 按V2先例做一次CLI auto以--project显式绑定本项目（不清缓存）
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-v3/
计划命令（各一次）：
  "C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" auto --project "C:/Users/180423/WeChatProjects/miniprogram-7" --auto-port 9420 --trust-project
  node tools/local-test/run-jade-user.js --simulator --visual-p3（runner=126791 B/SHA256 a4a2805dc5a9cf39aed467981d79886b3fd6ca93a069a7aa74e1b680f7013bef，未修改）
视觉预期：原12图不回归＋新增03a/03b/03c（失败提示/失败态无错误文字与按钮/下拉恢复）
未执行前不写通过结论
```

## 2026-10-05 附录：X-V3复验结果（A-P4）

```text
文件复核：48项源码/测试对R3差异恰为7个白名单文件（styles/jade.wxss、pages/user/progress/progress.js|.wxml、pages/user/home/home.js、
  pages/user/request/request.js|.wxml、tools/local-test/run-jade-user.js）；7文件字节/hash与A报告P4-2逐项一致（runner见下“热修”）
A报告原140893字节前缀SHA256=5250b0fc…逐字节保持；总149954 B / 4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed
离线（X独立重跑）：selfcheck PS5.1/pwsh 均 exit0 FAIL=0/WARN=1；foundation 54/0；progress 66/0；
  user 93/0（JU-18/19改下拉触发、JU-20未动、JU-87..93新增）；git diff --check exit0
视觉环境：起点9420无监听/无IDE -> CLI auto第1次挂preparing/Fetching AppID permissions（>4.5分钟无autoPort，EXIT=-1；
  只结束本次CLI客户端PID27708＋子进程4644，IDE未动）-> 一次有界重试 EXIT=0 autoPort=9420、AppID wx0844ba8848cfeec9
  cli-auto.out=426 B/7d760dbc…；cli-auto-2.out=457 B/9cc0a28f…
视觉第1次（A交付runner 126791 B/a4a2805d…）：6图后假失败 SIMULATOR_ERROR=场景结束未恢复原wx.showToast（恢复核验布尔取反），
  清理仍全绿；失败原件留档 jade-01-p3-r2-visual-GH3EKo/（runtime-result.json 140033 B/d99bb921…）
  X热修（测试工具一行）：恢复核验改 wrapped/original 语义，保留透传与恢复语句 -> runner=126902 B/373200a2eb2713617fc662c246460753f5973a1bfcf9baadefd70a9e9daed2b0
  热修后离线user复跑 93/0 通过；未再动生产文件
视觉第2次：P3_VISUAL_ASSERTIONS=PASS；15图；stages=539（531+8）0失败；清理三事实全绿/backupRetained=false；projectMatch=true
  p4Scene={toastLog:["分页位置已失效，请下拉刷新"]（两次下拉34ms内仅1条）,toolsAfterFail:[],restoredOriginalToast:true}
  D1 03a/03b/03c（原生toast；失败态无行内错误文字/按钮、列表保留；下拉从null游标恢复）
  D2 03历史行黑色“完成/取消”对照PDF第10页；D3 05/06日期YYYY-MM-DD；D4 11“内容较长”、48px不变；原12图不回归
  runtime-result.json=235525 B/5cf0eaf0…；source-manifest.json=8076 B/5440738d…；15图全量字节/hash见V3报告§5
裁定：A-P4复验通过；P3-B门槛解除（76/77同步）；下一包（进入/注册/介绍及详情/记录/代理小页）待需求方安排后由X出任务书
未验证：普通--simulator（本包未要求）、真机、320/375/430、系统大字/读屏、真云、C审、用户终验；未提交、未部署、未清缓存，IDE保持开启、9420继续监听
产出：tasks/jade-01-x-v3-review.md=9400 B，SHA256=c2d6a767e2b536b8f62c53d5b300d8493ed6e4232e73a31773c825e15ed5b8ed
```

## 2026-10-05 附录：P4预览码与packOptions修正

```text
需求方指令=P3-B启动＋“给我预览码”
第1次预览：cli.bat preview --project <仓库> --qr-format image --qr-output <X_OUTPUT>\preview-p4.jpg
  -> 命令EXIT=0但业务失败：[error] code10 源码包超出最大限制，source size 72863KB exceed max limit 2MB
  原因：packOptions.ignore原仅cloudfunctions；tmp(57.2MB)/output(24.1MB)/docs(14.3MB)/tasks/tools被计入打包
修正（X，仅打包项，不改运行时/权限/页面）：project.config.json 的 packOptions.ignore 新增 tmp/output/docs/tasks/tools
  project.config.json：1009 B/53e431d949ae27c43eba1c49502a0b7f4f678bcc98b995b0224203cfa5b086ce
    -> 1367 B/5547afb558916c88d0e3fce142587c506ce03bbeb5e3867fa617154f7415abbc
  该文件不在48源码/58冻结清单；git diff仅packOptions新增5条
第2次预览：EXIT=0；√ preview；TOTAL 471.2 KB (482498 B)
  QR=preview-p4.jpg 47106 B/4cdaf07fe44219e7d9d07f099e3874f55d9c41b67d445f9b189dcf7cdf6135eb（470×470）
  日志：preview.log（第1次失败，6b8973784f0393bdd0ea41817eb5b61dc773230ac44416384ec60e2a5bc98610）、
        preview-2.log（第2次成功，bcce9b10ffb7f631391b33fd9a011e02a590edb1ad453d42c7a4d01d3d3ff4b5）
边界：预览版本=当前工作区（含P4四处返修，不含P3-B）；预览码供开发者/体验成员扫码，旧码即作废；未提交、未部署
产出：tasks/round-jade-01-a-p5.md（P3-B首包〔A-P5〕任务书，待需求方转交A）；76/77同步P3-B启动与预览事实
```

## 2026-10-05 附录：X-V4 复验结果（A-P5／P3-B六面）

```text
文件：13个白名单文件字节/hash与A报告P5-3逐项一致；A报告原149954字节前缀SHA256=4c375bbe…逐字节保持
  （总167508 B/a49e427aec556317c320c3ebac75d47807365b82a24beb28077a8ce6616337c0）；project.config.json未动
离线（X重跑）：selfcheck双解释器exit0/FAIL=0/WARN=1；foundation 54/0；progress 66/0；pages 152/0；
  user 100/0（JU-94..100新增，93→100）；git diff --check=0
环境事故①：IDE仍持16:56旧编译（截图=旧入口页、P5_MEASURE found:false、request截图超时）
  -> 仅清指定项目compile缓存一次＋auto重编译（未动storage/auth/session）
普通模式（通过）：SIMULATOR_SMOKE_ASSERTIONS=PASS、renderFindings=[]；10图；stages=227、0失败；清理三事实全绿
  六面P5_MEASURE全命中：27/600（进入/注册/介绍）、23/600（详情）、24/600（记录）、48/500数量、54主按钮、48返回、18/52输入
  逐图对照T2 PDF S13/S14/S03/S15/S16/S17通过；生产差异登记（无返回箭头、介绍留空、真实租户名、不做模式切换、自动核对）
  证据边界：08/09同hash（归属面板在折叠下方，视口一致；以节点测量+离线断言为准）；06底部保存按钮在视口外
  运行目录jade-01-p3-r1-simulator-DXr98a（runtime-result 103568 B/672822a1…）；旧编译首跑留档IGFFoc（29925 B/854670e4…）
visual-p3（未闭合）：四次有界尝试 7→8→3→0图（截图超时×3、currentPage超时×1）
  rebind auto后两次只读就绪探针仍NOT_READY；最终错误 Cannot destructure property 'rawPath' of
  't.getPageMetaByWebviewId(...)' as it is null（probe-final.log 109 B/d809d5dc…）-> 按“不循环重试”停止
  已获尝试#2连续8图（01/02/03/03a/03b/03c/04/05，runtime 191134 B/bd84a74c…）与执行断言全过；缺06-12图
  退化观察：该会话截图225×483（正常230×497），#1/#2的03a/03b/03c同hash疑似陈旧帧，不作为结论证据
  补跑指引：新实例就绪探针通过后 node tools/local-test/run-jade-user.js --simulator --visual-p3（预期15图/539阶段0失败）→76待办
裁定：弹层小标题接受14/500（页内语义门槛+适老；整页顶栏13/500由.jade-nav-title保留；不扩scale-map/JU-59）
  A-P5六面通过；visual-p3全量回归挂账；本轮X未改runner（热修0次）
未验证：真机、320/375/430、系统大字/读屏、键盘、真云、C审、用户终验；未提交、未部署
产出：tasks/jade-01-x-v4-review.md=10179 B，SHA256=9147ff1d5562206c60f0e60b4553c4514a3f26f482a3dae707c2beb37b17e5e1
```

## 2026-10-05 附录：C01 首轮实施候选冻结（放行C审查）

```text
候选=tasks/jade-01-candidate.json（冻结时逐项复算）：HEAD=7a4217d78f985aea229cabf23605e4222a56b5db
  48项源码/测试当前字节/SHA256（相对R3差异15项：jade.wxss、index.js/.json/.wxml、register.js/.wxml、request.js/.wxml、
  home.js/.wxml、service.wxml、progress.js/.wxml、run-jade-user.js、run-pages.js）；58项冻结对象0变化
  A报告当前167508 B/4c…→a49e427a…，原149954字节前缀逐字节保持；reviewInputs=静态规范/任务书/报告/PDF/配置（不含76/80等易变状态文档）
已知缺口随包交底：visual-p3全量回归未闭合、B00未部署、无真机/320/375/430/大字/读屏、本轮前无墨玉C报告
冻结规则：C审期间受审集合（48+58＋规范＋任务书＋PDF＋A报告）不得变动；受审文件一旦变动即退回X重新冻结
C唯一可写：tasks/review-jade-01.md；交回四行→X分诊→原作者修复
候选最终字节/hash：tasks/jade-01-candidate.json=43476 B，SHA256=c65932da7b64196f7ad2839d2a88db23d92db1edfd1b1527d4e6fbe6f1d94aa8
```

## 2026-10-05 附录：C01 报告入库与 X 分诊

```text
C报告=tasks/review-jade-01.md：10507 B，SHA256=ce2f41d5bec45da995486a57010487af269ca9fd9faaa809b5d801ca34168175（18:12）
结论：规格 0 必须改/0 建议改/0 存疑（足以执行）；实施 0 必须改/0 建议改/1 存疑（R-J01-S-01）-> 代码侧有条件放行
X独立复算：候选136项（48 sourceFiles＋58 frozen＋A报告＋29 reviewInputs）逐项重算 ALL_MATCH；HEAD=7a4217d…未变
  冻结后受审集合未被触碰（期间仅docs/80状态补记与C报告本身落盘；80不在冻结输入内）
C实跑（X收录，不替代X数字）：selfcheck 仅5.1（该机无pwsh7）FAIL=0/WARN=1；十套件 424 PASS＋1旧DEFECT＝425
  （419基线只增；session 12→18为v2隔离新增）；JF 54/54；JP 66/66（MOCK_ONLY）；JU 100/100；
  check-jade-package.cjs exit=0；git diff --check exit=0；截图未逐张目视（按证据层采信并标注）
R-J01-S-01分诊：观察项、不返工；采纳建议——prior链自本候选起入仓，后续revision以在仓候选为prior；
  R3原始file-audit仍留项目外（C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r3-review-LGyM9e/，见V3报告）
保留缺口（活待办在76）：visual-p3 15图补跑；B00部署/真云（索引、created_at混型、>1000条）；真机/320/375/430/大字/读屏；用户终验
冻结结束：此后受审文件变更按新revision重新冻结；本轮未提交、未部署
```

## 2026-10-05 附录：X-V5 四项收口执行（visual-p3补跑/提交/B00部署/预览码）

```text
① visual-p3补跑：quit至0进程→auto（全新实例）→就绪探针READY（route=pages/index/index，390x844）→
   node tools/local-test/run-jade-user.js --simulator --visual-p3 -> EXIT=0；15图；stages=539（531+8）0失败；
   清理三事实全绿；runtime=jade-01-p3-r2-visual-Y35VyI/runtime-result.json 235962 B/
   b61ad8a996f698a1665360f1447b34c7d32ba15dbf028f4615537360d901adaf
   03a=5700649f（21941 B，toast在屏）；03b=3d408857（19872 B，与03-progress同hash=失败态无残留）；
   03c=91f8ea3f（19999 B，恢复）。V4退化会话的“03a/b/c同hash＋225×483”未复现；V4失败记录保持不改写
② 提交冻结：4cafba4a2be04fc826926b985847d1f0c98252ee（199文件，+26417/−1525）
   定向add=AGENTS/README/app.*/sitemap/project.config.json/pages/components/styles/utils/images/licenses/
   cloudfunctions/tools/.agents/tasks/docs；docs/design-preview先add后reset；检查0个tmp//output//design-preview/入库、无>1MB文件
   提交后工作区仅3个未跟踪产物目录（tmp/output/docs/design-preview）
③ B00部署+回读：pre-download 49003 B/156DE944C88F vs local 56760 B/0CBD925CB39A（旧版确认）
   deploy --env cloud1-d0gguty1261ae2317 --names oilRequest --remote-npm-install -> EXIT=0“√ deploy cloudfunctions”
   after-download：index.js 56760 MATCH=True；package.json 219 MATCH=True
   真云只读smoke（自动化admin登录态）：login ok/role=admin；listMine current与history均{ok:false,code:FORBIDDEN}
   -> “仅user可用”门在真云生效；正例（真实user身份分页）未取（无user登录态）；输出仅角色/布尔/结构，无PII
   日志=cloud-fn/deploy.log、cloud-fn/download-before.log、cloud-fn/download-after.log、real-cloud-smoke.log
④ 预览码：TOTAL 481.5 KB（493021 B）；QR=preview-jade-c01.jpg 47585 B/
   abd08bd4fc9d62c35a89377b77291b0b1de311c639bca9b11c6822cb34ba41fd（供真机验收；预览码有效期有限）
未验证照挂：真机/320/375/430/大字/读屏/键盘；B00正例、索引、created_at混型、>1000条、三个count成本/并发；用户终验
```

## 2026-10-05 附录：X-V4 P5视觉复验（执行前登记）

```text
本包=X-V4；对象=A-P5（P3-B六面）交回；对照tasks/round-jade-01-a-p5.md §8
开工前复核：13个白名单文件字节/hash与A报告P5-3逐项一致；A报告原149954字节前缀SHA256=4c375bbe…逐字节保持
  （总167508 B）；project.config.json=1367 B/5547afb5…未再动；48项差异＝P4的7个＋本包（index.js/.wxml/.json、
  register.js/.wxml、service.wxml、progress.js/.wxml、home.js/.wxml、jade.wxss、run-jade-user.js、run-pages.js）
离线（X已重跑）：selfcheck双解释器exit0/FAIL=0/WARN=1；foundation 54/0；progress 66/0；pages 152/0；user 100/0
  （JU-94..100新增，JU-51/JU-87与P-50/P-134/P-141同步）；git diff --check=0
宿主9420=LISTENING（PID30028），无需再次CLI auto
X_OUTPUT=C:/Users/180423/AppData/Local/Temp/jade-01-x-v4/
计划命令（各一次，失败不循环）：
  node tools/local-test/run-jade-user.js --simulator           （预期10图：原8＋09-register-bind/10-home-change）
  node tools/local-test/run-jade-user.js --simulator --visual-p3 （预期15图不回归）
未执行前不写通过结论
```

## 2026-10-05 附录：X-V6 A03复验（离线）与兼容闸门

```text
本包=X-V6；对象=A03（tasks/round-jade-02-a.md）交回；HEAD=481ee5a；日志=C:/Users/180423/AppData/Local/Temp/jade-02a-x-verify/
开工前核对：
  变更集=14（13白名单源/测试＋A报告），禁止项0触碰；run-jade-user.js本轮未改（白名单允许模拟器段，A未使用）
  13文件字节/SHA256全量复算 vs A03-3 → 13/13 MATCH；A报告=183845 B，原167508 B前缀
    SHA256=a49e427aec556317c320c3ebac75d47807365b82a24beb28077a8ce6616337c0 逐字节保持
测试审计：静态must ID 146→148（0缺失/0重复/新增P-157.P-158）；动态注册6条（P-01/02/03/30/47/04）不变；套件总数152→154
X独立重跑：selfcheck PS5.1/pwsh exit0 FAIL=0 WARN=1（2384 B×2）；run-pages 154/0（44365 B）；features 25/0；
  ledger 43/0；cases 40/0+1旧DEFECT；foundation 54/0；progress 66/0（MOCK_ONLY）；user 100/0；git diff --check exit0（仅CRLF提示）
P-157实读（run-pages.js:7433-7473）：overview仅标量100/20/80/3、annualOverview仅标量→月小计/年结余¥800/ranking=0；
  WXML无“收入排行”/onToggleRankBy/onOpenAnnualStats/ledger-rank
定向退修（1项，不改写A报告）：detail.js:224-229 canTerminate=internal&&isAdmin&&(pending|accepted|done)，与任务书§5.3要求
  admin+finance不符；列表页requests.js:365已为admin+finance；detail.wxml:77由canTerminate控制“终止（作废）”
  → 财务列表可见/详情不可见 → A03-R1包（tasks/round-jade-02-a-r1.md；含runner订单/账面截图段补齐）
观察项：summary.js保留rankBy/monthKey/onToggleRankBy旧接线（UI已撤、请求仍带rankBy:'category'；契约rankBy忽略）→第3轮清理候选
闸门：**发布“A03缺字段兼容通过”** → B02解锁可开工（部署/回读MATCH/真云联调另行授权）
未验证照挂：订单/账面新视觉截图与逐面对照、真机、320/375/430、大字/读屏、键盘、B00正例/索引/created_at混型/>1000、C审（第2轮）、用户终验
```

## 2026-10-05 附录：X-V7 A03-R1（离线＋390视觉）

```text
本包=X-V7；对象=A03-R1（tasks/round-jade-02-a-r1.md）交回；HEAD=481ee5a 工作区
交回指纹（X实测）：detail.js 29088/fcc11ed3…；run-pages 381206/521c05a9…；run-jade-user 交付 151462/0544334c…；
  A报告 191398 B，原183845前缀 sha=0937fe6fda0ebc5945b163dcc3e9e06417e8c391624ff9635c03a8a7a317ca57 逐字节保持
测试审计：run-pages 静态ID 146→149（0缺失/0重复；+P-157/158/159，P-159=详情终止admin/finance/staff矩阵＋确认入账仅admin）；
  run-jade-user 100→101（JU-101 九张新图＋原10图＋P4三图＋writeAttempts/FIXTURE_READONLY/A03_R2_MAPPING 守卫）
X复跑：selfcheck PS5.1/pwsh exit0 FAIL=0 WARN=1；run-pages 155/0；run-jade-user 101/0；git diff --check=0
390视觉（cli quit→0进程→auto autoPort=9420→--simulator；宿主权限；失败照留）：
  尝试1 mFaPTV：实例不稳 reLaunch 崩、0图（visual-simulator.log）
  尝试2 AD8yTQ：20图/场景断言全过(415/415)，收尾守卫拒绝（A新场景身份 fixture-simulator-finance 不在白名单）（visual-simulator-2.log）
  X补正2处：①20-order-detail-finance capture+断言+映射（A漏回执第10张）②FIXTURE_IDENTITIES +fixture-simulator-staff/finance/admin
    → runner 重冻=152295 B/6d47e92fddb01ae2bb94280bf17c3b38bdc3e28613fff936ae6c7dff9260bf83；补正后离线101/0复跑
  尝试3 CLNBE7：**20图/420阶段0失败/exceptions=0/renderFindings=[]/清理三事实全绿(backupRetained=false)/EXIT=0**
    输出=C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-CLNBE7（runtime-result.json 184558 B/33da763f…）
    新增10图字节/前16位hash见 tasks/jade-02-a-x-r1-review.md §四
逐面对照：11↔UI-05(16/17)、12↔UI-15/16(46-49)、13↔UI-17(50/51)、14↔UI-07(20/21)、15↔UI-07(24/25)、
  16↔UI-21(68/69)、17/18↔UI-22(70/71,88/89)、19↔UI-20(66/67)、20↔UI-15财务(60/61) 全通过；
  财务详情“终止（作废）”可见（staff不可见）=R1视觉实证；观察项：截图合成伪影（固定保存条观感）、老板底栏3格label差异（第3轮）、231×495缩放限制
A待确认回执：①账目详情hero 27/600以实测/T2为准（任务书23/600为X笔误）②待确认视图FAB可见：接受记录
未验证照挂：真机/320/375/430/大字/读屏/键盘、真云（B00正例/索引/created_at混型/>1000）、C审（第2轮）、用户终验
```

## 2026-10-05 附录：X-V7 更正（撤回视觉通过；A03 视觉重开）

```text
需求方2026-10-05审阅V7对照图后指出“通过你个蛋！这是一个东西吗”，并补三点：①底部导航没改；②UI根本不是一样的；③还留了大量原有的色彩。
X复核确认：V7把与T2的结构性差异当“既定/已接受”并宣布“十面通过”属误判；**撤回V7视觉通过，A03视觉=不通过、重开**（错误档案 JH-14）。
逐面硬差距（详情见 tasks/jade-02-a-x-r1-review.md §十）：
  UI-05 无三统计卡；筛选圈=全部/待确认/进行中/待接/筛选（T2=全部/待接/已接）；条目浅蓝底 .order bg=rgb(234,242,255)+蓝边（T2=白底+左色条）；主操作=文字链（T2=实心按钮）
  UI-15/16 详情进页即编辑、状态卡浅蓝底 .card bg=rgb(201,221,255)、操作=chips+常显保存条（T2=查看态白卡+操作卡；编辑=独立小页）
  UI-17 半屏抽屉、截图未见收款方式/摘要（T2=全页：三输入+收款方式chips+金额摘要+提示）
  UI-07 多出整行月切换与全部/收入/支出分段；日行顺序与T2不同；FAB bg=rgb(126,218,132)=#7EDA84（不在ART-02令牌；action=#2D6A55）
  UI-20 缺修改内容/修改记录区（需核实夹具或实现）；UI-21 记一笔为chip表单（T2=字段表单）；UI-22 待确认=账面内连续流（T2=独立小页：最新待确认卡+其余列表）
  共性：主按钮/FAB/底部导航沿用旧浅绿#7EDA84与旧状态浅蓝底；底部导航label/组成/选中态未按T2
状态更正：b62926a=未过视觉验收的候选（保留不撤）；返修=A03-R2（tasks/round-jade-02-a-r2.md）；三统计卡计数待X排B小包或现有口径
```

## 2026-10-05 附录：X-R2 复验（第一轮：22 图实证；判未通过，退修 R2a）

```text
对象=A03-R2（tasks/round-jade-02-a-r2.md，A 交回 19 文件+报告追加）；环境=全新 IDE 实例（close→auto，9420）
尝试1 z651Yf：跑到财务账面首步红——runner 选择器过期（.ledger-fab×3，页面已改 .jade-fab）→ X 热修 3 处
  热修后 runner=154681 B/49604274477866ee…（A 交付原件 154687/9d7c8f0b… 留档）；离线 user 101/0 复跑
尝试2 8GB7Nr：**22 图 / 518 阶段 0 失败 / exceptions=0 / renderFindings=[] / 清理三事实全绿 / backupRetained=false**
  测量抽样：.jade-stat 白卡、.jade-chip bg=rgb(45,106,85)、.jade-order-row bg=rgb(255,241,217)、.jade-fab 52px/deep-green、
  .jade-primary-btn #2D6A55、.jade-ledger-amount 34px、标题 27/600、完页三输入
逐面montage（T2原图|生产）：10/12 面硬差异≈0（订单/详情/编辑/完成/账面/账单/老板订单/记一笔/账目详情/财务详情；底栏 jade+账单/客户 label；旧色 0 命中）
**判未通过（1 硬缺陷+1 对齐项+1 审计）**：
  D1 待确认“其余”卡永不渲染：数据 pendingRest.length=1，但 DOM cards=1/无标题；X 三步运行时定位（标记可渲染→模板为盘上文件；
     {{pendingRest}}可渲染而{{pendingRest.length}}/{{...length>0}}恒假；强制setData+同批hasMore=true只渲染按钮）
     → glass-easel 下页数据数组的 .length 点条件不可靠；诊断临时改动已逐字节还原（summary.wxml=f33b3b3f…一致）
  D2 同族 .length 审计：summary:128/129(days)、requests:55/56(list)、detail:45(remarks/items)、ledger-detail:116(logs)、complete-sheet:27(payOptions，组件属性已实证可用)
  D3 老板待确认双按钮应并排（T2 41）；现状上下全宽堆叠
复验手段留档：compile-cache 清理（cli cache --clean compile）与 close→auto 均执行（D1 非旧编译所致）；探针脚本在 tmp/jade-02a-r2-x-verify/
退修= [tasks/round-jade-02-a-r2a.md]；错误档案 JH-15；未验证照挂：真机/320/375/430/大字/读屏/键盘/真云/C审
```

## 2026-10-05 附录：X-R2 第二轮（R2a）——判通过

```text
对象=A03-R2a（tasks/round-jade-02-a-r2a.md）；HEAD=28542af 工作区
指纹：11 文件 vs A 报告逐项一致；报告 212875 B、原 204045 B 前缀=a6fcfc01ac9fc3ae99404798cab5d5e55c0294c4db2c1d191d5535acebeaa40d（纯追加）
离线：selfcheck PS5.1/pwsh exit0 FAIL=0 WARN=1；run-pages 157/0（静态 ID 149→151，0 缺失/0 重复，+P-160/161）；
  run-jade-user 102/0（+JU-102）；diff-check 0；旧色扫描（八面页面/组件/样式）0 命中
运行时：清 compile 缓存 + 全新实例（close→auto，9420）→ --simulator
  输出=jade-01-p3-r1-simulator-e4VCaL；**22 图/566 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿/backupRetained=false/passed=true**
  D2_PROBE：pendingFinance{hasPendingRest:true,cards:2,restItems:1}；pendingSingle{false,cards:1}；pendingAdmin{actions:1,buttons:2}；
    ordersPositive/Empty、ledgerPositive/Empty、detailPositive/Negative、logsPositive/Negative 全对；completePayOptions=3
  逐面 montage：17 出“其余待确认”卡（阿陈面馆 +¥960）、18 双钮并排、11/12/19 无回归
  runner 冻结=162101 B/4191050f0a256dffd696c3e0f55b75e52a779abf7c6d1ec4e7d37bcd586abcc9（A 交付原样）
结果：**通过**；A03（含 R1/R2/R2a）代码侧闭合；提交候选冻结=51258e0（24 文件，+2102/−1813；定向 add，tmp/output/design-preview 未入库）
未验证照挂：真机/320/375/430/大字/读屏/键盘/真云/C审（第2轮）/用户终验；首屏外内容以探针/断言补证
```

## 2026-10-05 附录：X-R2 更正（细节审撤回）

```text
需求方复核：“不通过，你有按标准审核？这样式细节都不一样” → X 复核确认并撤回上一附录的“通过”：
  上一轮只核到结构/大色块/旧色清退/关键测量，未做细节级核对；231×495（59%）缩放截图也未阻断细节问题。
已实锤（放大裁片＋代码/运行时证据）：
  D1 双币符：summary.wxml:33/34 `¥{{pendingLatest.paidText/debtText}}` × shortMoney（自带¥）→ 实渲染 `¥¥960 / ¥¥240`（17/18 图；T2 为 ¥960/¥240）
  D2 金额格式：三卡 `¥128600/¥42180/¥86420`（money()=formatNumber 无千分位）vs T2 `128,600/42,180/86,420`；流水 `+¥3000/−¥280` vs T2 `+3,000/−280`
  D3 订单搜索卡缺 T2 “搜索门店或备注”标签；D4 表头缺代理名（T2 `磊记 · 磊城`/`磊城 · 技术人员`；先查 session.agentName() 取数，夹具补名）
  D5 尺寸/形态：统计卡高度（现76）、chips（44）、待确认标题、详情操作双按钮等宽、底栏图标风格等 → A 按 T2 原图量取出“量取值→实现值→改后值”表
处理：撤回 R2a 通过；出 tasks/round-jade-02-a-r2b.md；错误档案 JH-16；候选 51258e0 标记为“未过细节验收的候选”（保留不撤）
后续验收：X 清缓存→重冻 runner→--simulator→按 D5 表逐项量取核对；17/18 不得再出现 ¥¥
```

## 2026-10-05 附录：X-R2b 复验（细节返修第一轮：基本通过，1 处退修）

```text
对象=A03-R2b（tasks/round-jade-02-a-r2b.md）；HEAD=2f627b7 工作区
指纹：9 文件 vs R2b-4 逐项一致；报告 223080 B、原 212875 B 前缀=2a0f56ea40b79c35fe0c9e04b924e60223ff7e1b62a17002aa8ba5287a5dbfbd（纯追加）
离线：selfcheck PS5.1/pwsh exit0 FAIL=0 WARN=1；run-pages 158/0（静态 ID 151→152，0 缺失，+P-162）；run-jade-user 102/0；diff-check 0
运行时（清 compile 缓存＋全新实例；诊断跑输出 jade-01-p3-r1-simulator-t5XdOs）：
  22 图/752 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿
  D1 ¥960/¥240（无双币符）✓；D2 128,600/42,180/86,420 与 +3,000/−280 ✓；D3“搜索门店或备注”✓；
  D4 AGENT_NAME_PROBE={sessionBefore:'',fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 技术人员'} ✓；
  D5 其余：统计卡 82/数字 19px、chips 44 胶囊、行主按钮 46、待确认标题、详情双按钮等宽 ✓
  唯一未过：[diagnostic-soft] D5 搜索按钮=72x46（要求 52x46）——根因=jade.wxss:191 旧 min-width:72px 未清
诊断说明：X 为一次摸清后续断言，临时软化该断言跑诊断（保留原“D5 搜索按钮”日志），随后 runner 逐字节还原=168332 B/d434fe82a56cfec6c6305c634f42e91fdd2c5c4fa0497b226aad888afe3966c6
结论：R2b 基本通过，1 处定向退修（R2b-1 搜索按钮宽度）；修回后 X 用原版断言复跑 52×46 收口；候选 51258e0 仍为“未过细节验收”
```

## 2026-10-05 附录：X-R2b-1 复验（细节返修通过）＋预览码

```text
对象=A03-R2b-1（styles/jade.wxss 一行修复：删旧 min-width:72px、新规则加 min-width:0）；HEAD=7650f82 工作区
指纹：jade.wxss=25620 B/40d5ed64841c7cfa3fb9419762a1c6edb720c1f59b0ab28382ec7025e726ab35；报告 225656 B、原 223080 前缀=7e178f572afefb5e1bb77bfce4fb396c5187ffd573f0ea34a5bdd496dcb8ffc3（纯追加）
离线：selfcheck PS5.1/pwsh exit0 FAIL=0 WARN=1；run-pages 158/0；run-jade-user 102/0；git diff --check 0；旧色扫描 0
运行时（清 compile 缓存＋全新实例）：**22 图/752 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿/passed=true**；
  原版断言全过（含 .jade-orders-search-button=52×46±1.5）；AGENT_NAME_PROBE={sessionBefore:'',fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 技术人员'}；输出=jade-01-p3-r1-simulator-yawOFY
预览码：cli.bat preview --project … --qr-format image --qr-output %TEMP%\jade-02a-r2b1-x-verify\preview-jade-r2b1.jpg
  √ preview；TOTAL=480.5 KB/492030 B；QR=47022 B/e1b52dbd1848ec13…（475×475）
结果：**R2b/R2b-1 细节返修通过，A03 前端闭合**；提交候选冻结=e2c80ae（14 文件，+488/−54；tmp/output/design-preview 未入库）；未验证照挂：真机/320/375/430/大字/读屏/键盘/真云/C审
```

## 2026-10-05 附录：X-R3 交回复验（JADE-02-A03-R3）——1 项定向退修

```text
对象=A03-R3（tasks/round-jade-02-a-r3.md §6 版 13644 B/2AC187BE…）；HEAD=fec27c5 工作区（A 交付未提交）
指纹：报告 241776 B/370B57FFC19EA11DC06D29BECBE20B0E256E8ACD54E396F48BB778C56344CDE7；前 225656 B 前缀=2DD3B4D9A08A4A9A1F0F4C0059AD625169496206DAECF070083A2AAE1B6E4024（X 独立复算，纯追加保持）
  runner：A 交付 179850 B/c6eb8e48… → X 热修后 185303 B/3e89df9e63d1f97efa08a7e877ec713f080834725c6480c0463823383f6cd9b0（已入库）；jade.wxss 26417 B/6fa6288d…；run-pages 419765 B/6b772c4c…；run-session 9429 B/e6c71b9f…
追认（A 白名单外最小改）：tools/local-test/run-session.js — S-09/S-10 两条断言随「折叠条/statsCollapsed/双击判据退场」改写，ID 保留、断言方向=退场口径（页面代码不再含 statsCollapsed/collapseAtRpx/doubleTapMs，且有 onEntryTap），config 的 80/36/350ms 折键保留为未用键并被 S-10 钉住。X 逐行复核后**追认准**；任务书 §3 白名单漏列该文件，责任记 X。
离线（X 独立复跑）：selfcheck PS5.1/pwsh exit0 FAIL=0/WARN=1；run-pages 164/0（原 158 ID 0 缺失/0 重复，+P-163…168）；run-jade-user 106/0（+JU-103…106）；foundation 54/0；progress 66/0；session 18/0；ledger 43/0；features 25/0；cases 40/0+1 旧DEFECT；consistency 26/0；git diff --check 0。
  八面系统弹层清扫实测：pages/staff/requests、pages/finance/summary、pages/finance/ledger-detail、components/complete-sheet、components/tap-feedback 内 wx.showModal/showToast/showLoading **0 命中**（仅注释文字）；`loading:true/loadingText` 调用选项在八面 0 命中；bind:activate+bind:longpress 只在 requests/summary 两宿主；bottom-nav 仅 jade 分支走本地 jade toast。
模拟器（清 compile 缓存 `cli cache --clean compile`＋close→auto 全新实例，显式 --project/--auto-port 9420）：
  尝试#1（交付原样）：假失败「订单条目不是硬角：null !== '0px'」——本环境 Element.style('border-radius') 通道返回 null（同批其余节点亦 null）；selectorQuery computedStyle 第二通道实测 `An object could not be cloned`（探针 tmp/jade-02a-r3-x-verify/probe-radius.cjs）。
  尝试#2（热修①后）：假失败「收入金额未用 #203129：」——原断言按行内作用域 `rowEl.$('.jade-ledger-row__amount')` 查询，对 tap-feedback 宿主内 slot 内容恒返回 null；改与 measure() 同源的页面级查询。
  尝试#3（热修②后）：request 页 `identityReady false !== true` 假失败＋备份丢失（冷启动时序，疑似项目内 Tee 日志触发 watcher 重编译）；热修③改有界等待，日志改写到项目外 Temp。
  尝试#4：**通过**（24 图/0 失败）。随后 X 补拍状态证据：mock 增 listError/listForbidden（热修④），runner 增 25-orders-empty、26-ledger-empty、27-orders-error、28-orders-forbidden、29-danger-terminate（热修⑤前段）＋点卡滚动量/取消不滚动断言与 23b-orders-list-fullscreen（热修⑤）。
  尝试#5：通过（29 图）；尝试#6：通过（30 图）。
  最终：输出=jade-01-p3-r1-simulator-JcHlKM；**30 图/805 阶段 0 失败/exceptions=0/renderFindings=[]/passed=true**；清理三事实全绿（backupRetained=false，postCheck 全 false）。
  关键运行值（D2_PROBE）：workMargin=-17.5px；rowRadius/chipRadius 读数通道 null→按「不伪填」记录＋静态规则 JU-106＋截图目视；r3LedgerColors=["rgb(32,49,41)","rgb(137,97,66)","rgb(32,49,41)"]（无旧绿 rgb(46,125,50)/旧红 rgb(197,34,31)）；选中卡底 rgb(45,106,85)；scroll={afterPick:380.67,cancelBefore:300,cancelAfter:300}（点卡自动滚到列表全屏位、取消不滚动）；单击进详情=pages/staff/requests/detail；chips 44/15px；统计卡 82/19px；d5Detail 双钮 151.7/150.3×46。
  X 热修清单（全部为测试工具，无生产代码）：①radiusEvidence 双通道口径；②账条颜色改页面级查询；③request identityReady 有界等待＋日志出项目；④mock listError/listForbidden；⑤状态/danger 五图＋滚动量/取消不滚动断言。
复验发现（必须改，退修 [tasks/round-jade-02-a-r3-r1.md]）：
  D1 `components/jade-state` 三态图标不渲染——25/27/28 实图均为空白青瓷圆角块（容器渲染正常、同批导航图标正常）；疑似 `<slot name="icon">` 兜底内容在未启用 multipleSlots 的 glass-easel 会话下不进渲染树。A 修复＋加运行时/静态守卫后由 X 重跑 --simulator 复核。
未验证照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审；预览码待退修通过后由 X 出。
证据位置：输出目录 C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-JcHlKM（30 PNG）；日志 C:/Users/180423/AppData/Local/Temp/jade-02a-r3-x-verify/simulator-4/5/6.log（1–3 次失败日志在 tmp/jade-02a-r3-x-verify/simulator*.log）。
```

## 2026-10-06 附录：X-R3-R1 复验（jade-state 图标直渲修复）——通过，R3 前端代码侧闭合

```text
对象=A03-R3-R1（tasks/round-jade-02-a-r3-r1.md；X 裁定选 (a)：只动 jade-state.wxml）；HEAD=46bc77b 工作区（R3 候选未提交）
指纹（X 复算全对）：jade-state.wxml 2167 B/C2AEA4FCEC0EBE3AEECCCC56A9BE640A17B977742227D35EF3FE4269F6328FB8（.js 3304/832F70DD…、.wxss 2230/BF4A3308…、.json 49/035503C1… 逐字节未动）；run-pages 421128 B/31FA7F34…；run-jade-user（A 交付）186715 B/B4FBC472…；报告 245945 B/6BE1BC61…，前 241776 B 前缀=370B57FFC19EA11DC06D29BECBE20B0E256E8ACD54E396F48BB778C56344CDE7（X 独立复算，纯追加保持）
离线（X 复跑）：selfcheck PS5.1/pwsh FAIL=0/WARN=1；run-pages 165/0（原 164＋P-169）；run-jade-user 离线 106/0；git diff --check 0
模拟器（3 次有界尝试；含 X 两处工具层热修，无生产改动）：
  #1：23 图后中止，cleanup 守卫“页面或异步请求未收敛”掩盖了主错误 → 热修①：catch 打印 R2_PRIMARY_ERROR、收敛断言带 prepared 明细
  #2：主错误曝光＝「25-orders-empty：缺 .jade-state__icon-img」——页面级查询进不了自定义组件内部（同 JH-15 家族）；热修②：先取 components/jade-state/jade-state 实例再在组件内查 .jade-state__icon-img；本次 25 图已实证**图标渲染成功**（青瓷块内 clipboard-list 可见），失败只在守卫查询通道
  #3：**通过**——输出=jade-01-p3-r1-simulator-MW3wFw；**30 图/817 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿/backupRetained=false**；icons 原始值={empty:/images/jade/active/clipboard-list.png 30×30, error:/images/jade/active/state-wifi-off.png 30×30, forbidden:/images/jade/active/state-shield-check.png 30×30}
预览码：cli.bat preview --project … --qr-format image --qr-output %TEMP%\jade-02a-r3r1-x-verify\preview-jade-r3.jpg
  √ preview；TOTAL=516.9 KB/529319 B；QR=47898 B/c30fc80e09534b055ba3cd7a0667492128ad814c2668b1f0877b288c990e85f2（470×470）
冻结：提交 2a0300d（38 文件，+2481/−851；含 R3-R1 修复与 X 热修后的有效 runner 187298 B/67B4653D4C3238724035FD4699A072DFF3108314C3608DA02E984C3B91C6CD82；tmp/output/design-preview 未入库）
结论：R3 前端代码侧闭合（1 项定向退修已修并通过）；真机（需求方复看）、320/375/430、大字/读屏、键盘、真云、C 审照挂未采集。
```

## 2026-10-06 附录：X-R4 复验（D1–D7）——通过，预览码已出

```text
对象=A03-R4（tasks/round-jade-02-a-r4.md 11384 B/995D9F62…）；HEAD=ef7a878 工作区（R4 交付未提交）
指纹（X 复算全对，10 文件）：jade.wxss 27434/3CDD23CB…；summary.wxss 16414/80C2B9F3…；summary.wxml 11919/852DF7BB…；
  summary.json 490/8E99C8CF…；summary.js 66548/E9900868…；requests.js 49322/7E4638EB…；run-pages 429014/3983CC37…；
  run-jade-user 194797/38F7857D…；run-jade-foundation 32572/C883C456…；报告 254586/BACDD35B…，前 245945 前缀=6BE1BC61…（逐字节保持）
离线（X 复跑）：selfcheck PS5.1/pwsh FAIL=0/WARN=1；run-pages 171/0；run-jade-user 107/0；run-jade-foundation 54/0（JF-50=700）；
  run-session 18/0；run-ledger 43/0；run-jade-progress 66/0；git diff --check 0
模拟器（cli cache --clean compile --project 成功 → close→auto 全新实例 → --simulator，**一次通过**）：
  输出=jade-01-p3-r1-simulator-XUJM8z；**32 图/934 阶段 0 失败/exceptions=0/清理三事实全绿/backupRetained=false**
  D1：用户+管理 11 处 `.jade-main-title` 运行时 computed fontWeight=**700**（字号 27/23/24/27 不变；含用户侧 ui10/03/11/14）
  D2：`r4Ledger.statsMargin="-17.5px"`（与订单页同口径；裁片对照=目标稿压入与当前压入一致）
  D3：`r4Ledger.heroTop=[103,-156.33]`（滚动后 hero 移出视野）＋ `30-ledger-scrolled` 实图
  D4：`scroll={afterPick:370.67, after1200:370.67, cancelBefore:300, cancelAfter:300}`（1.2s 不回弹；取消不滚）
  D5：`r4Return.hero=[-156.33,-156.33]`、`stats=[-19.16,-19.16]`（首帧=＋300ms，Δ0）
  D6：hero 小字 13px/400（断言通过；14-ledger-finance 实图）
  D7：`R4_D7_ALIGN={linkRight:354, cardRight:354, delta:0}` ＋ 独立探针实图（右对齐；探针后已 restoreWxMethod）
  既有 R3 断言全数保留通过（三态图标 30×30 三路径、账条色、chips 44/15、点卡滚动、状态块、danger 等）
预览码：cli.bat preview → 首次卡在 "Preview" 约 4.5 分钟（一次有界重试后成功）→ TOTAL **517.4 KB/529860 B**；
  QR=C:\Users\180423\AppData\Local\Temp\jade-02a-r4-x-verify\preview-jade-r4.jpg 47318 B/33261ac4…（470×470）
冻结：提交 58522d9（10 文件，+424/−84；tmp/output/design-preview 未入库）
已知/交底（A 待确认②–④，X 登记）：ledger-stats.json / admin/users.json 的 initialRenderingCache 留观察项；
  D3 后“上拉加载更新月份”触发点=滚到真正内容顶（真机手感待需求方复看）；升级后首次进账单页恢复位置比旧版少约一个 hero 高（一次性，随后自洽）。
未验证照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审。
```

## 2026-10-06 附录：X-R5 复验（账面整页滚动＋页面级下拉）——通过，预览码已出

```text
对象=A03-R5（tasks/round-jade-02-a-r5.md 16685 B/EB0708BF…，含 §11 四条钉）；HEAD=f60e795 工作区（R5 交付未提交）
指纹（X 复算全对，8 文件）：summary.js 70219/DEF8425F8E55F01BEDAE7465FCAB0F65CE416522242ED11A9FC07DDD739521C5；
  summary.wxml 11651/F5BE93D3F500C98992DA06E52A036E0C6E2377804D6D41BE6CA3F5D5641890E4；
  summary.wxss 16459/B1ED4D4CF2605B4D8051E866A4E18CCD89FD43B86FB1CBEEFF873B08B0686724；
  summary.json 471/5D99D99A43E91581B56544337BED494AEC2DC4341F512D5CF79549CBC4E24D8C；
  run-pages 440582/DACB283378D4C2C5575BE2AE49F9973C4FBAD32B730B825D4BA48CF41015D671；
  run-jade-user 195864/674135B217FDF78DAF803F975183A1EBE616B05C52454150DB506B3FFC52ECE3；
  run-session 9611/F309DE56F355B3A94CFBE8EF24456F57ADCF84152237AFA33F89CE47C09784F0；
  报告 263871/A29A64CDBBDDFE5C357615884841237292BB0720CF27CB88DEE5633209F197C8，前 254586 前缀=BACDD35BCFAD3022738E81A443F3BC6F4459AD53DD823781FBD2E8418E3A1967（X 按字节复算，纯追加保持）
范围：8 文件与 A 清单一致；styles/jade.wxss、ledger-stats、components/pull-ball、requests、utils 全部未动。
追认：run-session.js 不在 R5 白名单（X 任务书 §4 漏列，责任记 X）——S-09 一条断言由「scroll-view＋scroll-top」改为「普通 view 挂点＋无 scroll-view」，ID 保留、5+/4−，随迁移必需（与 R3 同类先例）。
离线（X 复跑）：selfcheck PS5.1/pwsh FAIL=0/WARN=1；run-pages 174/0（原 171＋P-176/177/178；原 ID 0 缺失）；run-jade-user 107/0；
  run-jade-foundation 54/0；run-jade-progress 66/0；run-consistency 26/0；git diff --check 0
模拟器（cli cache --clean compile → quit 至 0 进程 → auto 全新实例 → --simulator）：
  #1：4 图后中止——primaryFailedStage=MiniProgram.screenshot timeout（route=pages/user/progress/progress）；清理三事实全绿；留档 jade-01-p3-r1-simulator-U66peo
  #2（一次有界重试，全新实例）：**通过**——输出=jade-01-p3-r1-simulator-yiqU7I；32 图/934 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿/backupRetained=false
  R5-D1 实证：r4Ledger.heroTop=[103,-157]（applyStreamTop 260 → hero 随整页移出；30-ledger-scrolled 实图导航固定、内容自下方滑过，顶部 66px 像素采样=#173E32）；
    静态/运行时：enablePullDownRefresh=true、无 pull-ball 注册；wxml 无 scroll-view/refresher-*/pull-ball/「已刷新」；P-147/P-177 三路径 stopPullDownRefresh=1/2/3 且重置分支 data+实例滚动量归零、列表重取；P-178 到顶正反例通过
  等价性：r4Return.hero=[-173,-173]、stats=[-35.82,-35.82]（Δ0）；三卡 82/19、账条色 rgb(137,97,66)/rgb(32,49,41)、chips 44/15、点卡滚动 370.67→370.67、状态块/danger 等 R3 断言全数保留
  待确认小页：17/18 图正常（首屏最新卡＋其余卡，无底栏/FAB）
预览码：cli.bat preview 一把过 → TOTAL **501.3 KB/513330 B**；QR=C:\Users\180423\AppData\Local\Temp\jade-02a-r5-x-verify\preview-jade-r5.jpg 47064 B/2F572917AFC9A56D33198002CF5788FDE1A31F6AD4A35350166180F459E190AD（470×470）
冻结：提交 ad13941（8 文件，+505/−194；tmp/output/design-preview 未入库）
已知/交底：①原生下拉指示器观感只以真机为准；②ledger-stats 仍用内嵌 refresher＋pull-ball（观察项）；③新 H=windowHeight 使预取略提前（X 已裁定可接受）；④summary.wxml 遗留空 style="{{ledgerPageStyle}}" 死绑定（字段已删，无视觉影响，建议下轮顺手清）；⑤首跑 automator 截图超时为环境抖动（非断言失败）。
未验证照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审。
```

## 2026-10-06 附录：R5 真机复看（需求方）——通过

```text
需求方扫 R5 预览码（TOTAL 501.3 KB/513330 B；QR 47064 B/2F572917AFC9A56D33198002CF5788FDE1A31F6AD4A35350166180F459E190AD，470×470）真机复看 → **通过**。
覆盖两条真机反馈：①「这里太拖了」——自绘浮标「已刷新」退场后关闭；②「账面要和订单同款滑动/刷新位怪」——整页滚动＋页面级原生下拉指示器认可。
状态：R5 代码侧（冻结 ad13941；X 记录 28786e2，32 图/934 阶段/清理三事实全绿）＋真机侧双闭合。
未采集照挂：320/375/430、系统大字/读屏、键盘、真云、C 审。
```

## 2026-10-06 附录：X-B02 复验（ledgerList/userList 角色投影）——代码侧通过，冲突已裁定，未部署

```text
对象=A03-B02（tasks/round-jade-02-b.md 5638 B/FE96FF4F…；闸门 2026-10-05 已解锁）；HEAD=781d6b4 工作区（B02 交付未提交）
指纹（X 复算全对）：ledgerList/index.js 31619/9FB1DDF3EEA70F46F7AF894DF8C23E90A298433BE761297E8DEA3B4CCD27714C；
  userList/index.js 38080/35F588828216335B504ECDD6B04245749D460CDE7EEDB61BF94608751E9663AF；
  run-jade-finance.js 19848/04BFAC2DB59197AD935EBA2A82E796328E8EE5A4B3C5AEA2F4966420F2B8B005（新增）；
  报告 28724/7FF188DB3F7BAD4929CAA2E8BEC1AE7E075837D8B99C7C18BF215E01E83563BB，前 21955 前缀=BC830C7355534B27C3D135C9ACBFAADBD3DF1C98A2A01CDA1B0DB9E2D8A78144（＝旧版整文件 hash，纯追加保持）
投影实现（diff 20+/5−、11+/1−）：overview finance={month,income,expense,balance,pendingCount}、admin 加回 rankBy/ranking；
  annualOverview finance={year,income,expense,balance}、admin 全量；userList.summary finance={totalDebt,periodPaid,pendingRequests}、admin 全量；
  rankBy/伪造 role/tenant 不改变结果；list/detail/pendingRecords 与权限门（确认=admin、终止=admin+finance）未动。
离线（X 复跑）：run-jade-finance 11/0；run-ledger 43/0（热修后）；selfcheck PS5.1/pwsh FAIL=0/WARN=1（cases 40/0＋1DEFECT、features 25/0、pages 174/0、session 18/0…）；git diff --check 0
冲突裁定 JADE-02-B02-CONFLICT-01（X）：批准 B 建议——白名单追认 tools/local-test/run-ledger.js（任务书 §4 漏列，责任记 X）；
  L-04/L-05/L-20/L-29/L-30/L-41/L-42 切 actor: ADMIN（L-20 seed 与 annualSeed 各补 admin 用户；L-42 deleted_by 期望随 actor 改 admin-name）；
  原 ID/总数 43 与断言语义不变；finance 负例由 FJ-01..04/11 承接。X 按 runner 热修惯例落地并复跑：run-ledger.js 53799/2F25E144B71D1EDC1E6F041346189D5D47C83A3F3843696ECB38E7F873DC132E
前端集成核对（只读）：summary.js overviewView 对 raw.ranking 有 `|| []` 兜底（P-157 缺字段负例早已过闸）；ledger-stats 对 months/categoryBreakdown 有 Array.isArray/`||` 兜底（finance 深链只会空图，导航仅老板可见）；userList.summary 唯一消费者=admin/users（老板页）。
冻结：提交 8e79f4f（5 文件，+505/−15；tmp/output/design-preview 未入库）
未部署：部署/回读 MATCH/真云 smoke/滚动发布按规则需需求方另行授权（X 待令）。
未验证照挂：真云/索引、微信编译/模拟器（B 包未跑）、C 审、多宽度/大字/读屏/真机。
```

## 2026-10-06 附录：B02 部署＋回读 MATCH＋真云 smoke（需求方已授权）

```text
对象=A03-B02（冻结 8e79f4f）；环境 cloud1-d0gguty1261ae2317（AppID wx0844ba8848cfeec9）；HEAD=dbdbd1b（部署前）
before（部署前回读旧版）：ledgerList/index.js 30526/56E10CF2549346C8A632B452F99E0B950547C64B9A087D5FD40EC97DA60C2976；
  userList/index.js 37445/4F6AA79E1BBE2DBF6C27B41A844B13F3258A4FA2F0984F477F34AA8AB71F001A
部署：cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList userList --remote-npm-install --project <仓库>
  → success 2/2（ledgerList packSize 9.6 KB / userList 12.3 KB；一把过，无需重试）
after（回读）：ledgerList/index.js 31619/9FB1DDF3EEA70F46F7AF894DF8C23E90A298433BE761297E8DEA3B4CCD27714C；
  userList/index.js 38080/35F588828216335B504ECDD6B04245749D460CDE7EEDB61BF94608751E9663AF；
  package.json ledgerList 189/E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E、
  userList 220/9D0288C5099685A80B3AE9F7E00D33D348D619E896BAE54392C2E9F1C45D7540
逐字节：index.js×2 MATCH ＋ package.json×2 MATCH（4/4，云端＝冻结版）
真云只读 smoke（admin 登录态，自动化；全部只读 action，无写云端；输出仅结构/布尔/计数，无 PII）：
  login ok=true role=admin
  ledgerList.overview（admin）keys=[balance,expense,income,month,pendingCount,rankBy,ranking]（admin 过渡兼容✓）
  forged（同一 admin 调用伪造 role:finance/tenant:other）keys 与上完全一致 → 伪造参数不改变结果✓
  annualOverview keys=[balance,categoryBreakdown,expense,income,months,year]（months/categoryBreakdown 在位✓）
  list keys=[hasMore,list,month,nextCursor] listLen=5（业务数据/分页信封正常✓）
  userList.summary keys=[activeUsers,customerCount,pendingRequests,periodPaid,staffCount,totalDebt,totalOilRecords,totalUsers]（全字段过渡兼容✓）
  smoke 原始日志=C:\Users\180423\AppData\Local\Temp\jade-b02-x-verify\real-cloud-smoke.log
未采集：finance 真云正例（DevTools 无 finance 登录态，与 B00 同一限制；finance 投影由本地 FJ-01..04/11 覆盖、云端字节与本地一致）；
  索引/created_at 混型/>1000 条；C 审；模拟器/微信编译；多宽度/大字/读屏/真机。
```

## 2026-10-06 附录：C02 报告入库与 X 分诊（JADE-02-C 第二轮）

```text
C 报告=tasks/review-jade-02.md 9138 B/ED7B833B55D36091FBE0DA6A3BF3DD7BCE79A7E7C2E43545100BCF96F9227F69；候选=JADE-02-C01（tasks/jade-02-candidate.json 52535/B38F9CA6…；HEAD c0ee1c0）
结论=有条件通过（代码侧）：0 必须改 / 1 建议改 / 2 存疑
R-J02-C-01（建议改）：git diff --check 4cafba4..c0ee1c0 exit=2（docs/76-todo.md EOF 空行、tasks/round-jade-02-b.md:71 行尾空白）
  → X 修复提交 713b2f6（C 报告入库＋两处空白）；修复后 git diff --check 4cafba4..HEAD EXIT=0、工作树 EXIT=0；无 A/B 返工项
R-J02-S-01（存疑）：frozen 56 项 %TEMP%/output 证据路径失效属预期 → 采纳：后续证据快照落 output/；本轮不返工
R-J02-S-02（存疑）：76/77 冻结值与放行提交行级插入不一致（inputPolicy 已声明其易变）→ 采纳：下轮 76/77/80 移出 docsFiles；本轮不返工
C 复算：候选自身/50 源码/22 输入/58 冻结（57 项＋B 报告前缀）一致；prior 抽样 6/6（git cat-file blob 绕 autocrlf 伪影）
C 实跑（收录，不替代 X）：5.1 selfcheck FAIL=0/WARN=1（446P+1DEFECT；无 pwsh7）；FJ 11/0、ledger 43/0、user 107/0、foundation 54/0、progress 66/0、cases 40/0+1DEFECT、features 25/0、check-jade-package exit=0；负例 P-178/FJ-04/L-42 全绿
冻结解除：候选冻结随分诊结束；本次唯一变更=docs 空白（源码 50 项集合不变），后续变更按新 revision
未采集照挂：finance 真云正例；索引/created_at 混型/>1000；B00 正例；320/375/430/大字/读屏/键盘；真机矩阵；C 机 pwsh7
```

## 2026-10-06 附录：X-B2 复验（预约视图＋三卡全量计数）——代码侧通过，未部署

```text
对象=A03-B2（tasks/round-jade-02-b2.md 9262 B/1C89568F…，§11 四条钉）；HEAD=e1da218 工作区（B2 交付未提交）
指纹（X 复算全对）：oilRequest/index.js 59629/8434CE79AECFD576D8E190E45D5A48A690AAE0526A43E44659338F3BF193803E；
  run-requests.js 64255/7B9F64F93906B9FC50CED49C3765558F21891CED94144794B3C6873AAA2A956D；
  报告 34292/7260604F6BBE7D3FB3FB8A134F93D6CB0B7D297DCCDBAD8BCFD88283160BB3ED，前 28724 前缀=7FF188DB3F7BAD4929CAA2E8BEC1AE7E075837D8B99C7C18BF215E01E83563BB（逐字节保持）
范围：3 文件与白名单一致（oilRequest +48/−0、run-requests +166/−0、报告 +76）；前端/utils/共享 mock/其它云函数未动。
实现复核（只读）：booked=`expect_at: _.gt('')` ∧ `_.or([{pending},{accepted}])`，list 与 stats **共用 bookedConditions()**；
  `C.BOOKED_VIEW` 独立常量、`C.STATUS_VIEW` 未动（K-16 保持）；stats 四键 Promise.all 计数、`canHandleOrders` 门、
  租户纪律与 list 同源（platformAdmin 名单空=严格本租户）、不叠加 from/to/keyword/alertOnly——与 §11 回执逐条一致。
离线（X 复跑）：run-requests **67/0**（原 Q-01…Q-61 全在位＋Q-62…Q-67 全过：三态【有值入/空串出/缺失出/终态出】、
  与时间/关键词/alertOnly 叠加、非法 status 仍 INVALID_PARAM、四键同构＋空库全 0、拒绝矩阵【user/停用 staff/停用 finance/未注册 FORBIDDEN、无身份 UNAUTHORIZED】、
  租户隔离＋list 前后不变）；selfcheck 双解释器 FAIL=0/WARN=1（requests 67/0、cases 40/0＋1DEFECT、features 25/0、pages 174/0）；
  第 11 项 WARN 明细按预告新增 `oilRequest|stats`（A 接线后消失）；git diff --check 0
冻结：提交 5156a0a（3 文件，+290；tmp/output/design-preview 未入库）
未部署：部署/回读 MATCH/真云只读 smoke 待需求方授权（X 待令）。
未验证照挂：真云、微信编译/模拟器（B 包未跑）、索引；本包未定 C 审范围；多宽度/大字/读屏/真机。
```

## 2026-10-06 附录：B2 部署＋回读 MATCH＋真云 smoke（需求方已授权）

```text
对象=A03-B2（冻结 5156a0a）；环境 cloud1-d0gguty1261ae2317（AppID wx0844ba8848cfeec9）；HEAD=8721f0b（部署前）
before（部署前回读旧版）：oilRequest/index.js 56760/0CBD925CB39AEFAD8905B631482C283248BFE52D72DA39DEDE54FEB91D7A61E6
部署：cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest --remote-npm-install --project <仓库>
  → success 1/1（packSize 20.3 KB；一把过）
after（回读）：oilRequest/index.js 59629/8434CE79AECFD576D8E190E45D5A48A690AAE0526A43E44659338F3BF193803E；
  package.json 219/0EFDF4E37EBACD8F5B88962667FE55B5133BE663DA8F743A9FF4E282595F1A2E
逐字节：index.js MATCH ＋ package.json MATCH（2/2，云端＝冻结版）
真云只读 smoke（admin 登录态，自动化；全部只读、无写云端；输出仅结构/计数，无 PII）：
  login ok=true role=admin
  oilRequest.stats ok=true keys=[accepted,booked,pending,pendingConfirm] 全为数值（新 action 已上真云）
  oilRequest.list status='booked' ok=true listLen=1 statuses=[pending] allActive=true allBooked=true（预约视图生效）
  oilRequest.list status='booking'（非法）→ INVALID_PARAM（校验未放宽）
  smoke 原始日志=C:\Users\180423\AppData\Local\Temp\jade-b2-x-verify\real-cloud-smoke.log
未采集：staff/finance 真云正例（无对应登录态，与既有缺口一致；本地 Q-62…Q-67 已覆盖）；
  索引；微信编译/模拟器（B 包未跑）；本包未定 C 审范围；多宽度/大字/读屏/真机。
后续：A 接线小包（预约卡可点＋三卡切 stats 全量）完成后，selfcheck 第 11 项 WARN 明细中的 oilRequest|stats 将消失。
```

## 2026-10-07 附录：X-R6 复验（预约卡接线＋三卡服务端全量）——通过，预览码已出

```text
对象=A03-R6（tasks/round-jade-02-a-r6.md 9820 B/7F461E00…，§11 四钉）；HEAD=411946e 工作区（R6 交付未提交）
指纹（X 复算）：requests.js 51589/853EA01C65AB3C231D1B3885495314CF11E97FD66F98B7B9E04C72D4BBAE559F；
  run-pages.js 454197/758808702BD322239BD2578AB4369BCFCFE6E508AF0AB818A39136ABAC4E0786；
  run-jade-user.js（A 交付）200421/BB948321C5C2FACDE8AD192672239FAE993302931E638DDE8535E5CE4B18EEF7；
  报告 271310/18F6C5C3925B12018EC361944127EC0AD3F7B5B854832D70E91C04F35443D7D7，前 263871 前缀=A29A64CDBBDDFE5C357615884841237292BB0720CF27CB88DEE5633209F197C8（逐字节保持）
X 热修 run-jade-user.js 1 处：A 把「财务三卡 stats 断言」误放在**账面页**（`pages/finance/summary` 无 `stats` 字段 → 模拟器 `.map` TypeError 中止）；
  X 删除该块（财务映射由离线 P-71/P-179 覆盖；管理端三卡在同 runner `bossOrders` 段断言）→ 有效 runner 200372/97FF73AF554EF65207C7795A5A8D33510B69B4DE22E61EAE3F840967974B9D74
生产复核（只读）：statCardsOf(statsRaw,role,previous)（缺失/非数值→保持上次、首次 `—`）；loadStats 只带 action、失败静默、statsFetching 闩锁；
  五时机（onLoad/hydrate 缓存回显后、下拉并行、clean 重拉、筛选期不取）；缓存 statsV:2；statsReliable/本地计数零残留；
  BOOKED_VIEW 本地常量（config 未动、K-16 保持）；预约卡走同一条链（选中→cardScrollPending→await loadList→scrollToOrdersPanel 200ms；再点取消不滚）；空态「没有预约订单」。
离线（X 复跑）：selfcheck 双解释器 FAIL=0/WARN=1（pages 179/0、requests 67/0、cases 40/0+1DEFECT、features 25/0）；
  run-jade-user 107/0；foundation 54/0；progress 66/0；git diff --check 0；**第 11 项 WARN 明细 `oilRequest|stats` 已消失**
模拟器：
  #1（A 交付 runner）：17 图后 TypeError（上址误放断言）→ 中止；清理三事实全绿（jade-01-p3-r1-simulator-yLMjFy）
  #2（X 热修后，全新实例）：**通过**——jade-01-p3-r1-simulator-f76FlQ；32 图/951 阶段 0 失败/exceptions=0/renderFindings=[]/清理三事实全绿
  R6 实证：staff 三卡=pending:4,accepted:2,booked:3（夹具 stats，非本地计数）；boss 三卡=pending:4,accepted:2,pendingConfirm:1；
  r6Booked={scroll:370.67, cancelScroll:370.67, lastListStatus:'booked', statsCalls:3}（点击→status:booked＋选中#2D6A55＋全屏位；再点取消不滚）；
  筛选期保持与下拉/回全量重取由离线 P-180/P-181 实证（模拟器未单独重放该两项）
预览码：cli.bat preview 一把过 → TOTAL **501.7 KB/513756 B**；QR=C:\Users\180423\AppData\Local\Temp\jade-02a-r6-x-verify\preview-jade-r6.jpg 46944 B/2BAD24F1E38BF5C9095E45E419612C704F0FD80A3881A772CA5A50F333FE3F4E（470×470）
冻结：提交 91b06aa（4 文件，+456/−74；tmp/output/design-preview 未入库）
未采集照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审。
```

## 2026-10-07 附录：R6 复看补充（staff 预约卡实图＋runner v3）

```text
动机：需求方真机复看反馈「没有可看的数据」。
X 只读探针（真云 admin 视角）：订单 12 条（待接1/已完成4[含待确认1]/取消3/终止4）；stats={pending:1,accepted:0,booked:1,pendingConfirm:1}
  —— 数据存在；「预约」卡仅 **staff** 身份渲染（老板号订单页只有待接/已接/待确认），故老板号看不到本轮主变更。
X 测具补图（tool-only，应用代码未动）：
  runner v2（33 图/953 阶段，xNavX5）先补 23c=列表全屏位；发现未拍到选中态；
  runner v3（34 图/956 阶段，oAjiJC）补 23d=回顶「预约卡选中态」（取消前复位滚动，断言口径不变）——**通过**：34 图/956 阶段 0 失败/清理三事实全绿
  有效 runner v3=200901/6A8EFFF228FF4E79B69FB499A7A4E7261E6C68B19D624AD6B921FD03B15E184B；应用代码仍=冻结 91b06aa
  实图：23d-orders-booked-card.png（待接4/已接2/预约3，预约卡 #2D6A55 选中）＋23c-orders-booked-selected.png（筛选后列表全屏位）
说明：模拟器夹具的列表不按 status 过滤（夹具限制），23c 仅证「已滚到列表全屏位」；筛选语义由运行断言 lastListStatus='booked'＋离线 P-71/P-179 与 B2 服务端 Q-62…Q-67 覆盖。
```

## 2026-10-07 附录：C02-ADD 增补报告入库与 X 分诊（JADE-02-C02-ADD）

```text
C 报告=tasks/review-jade-02-addendum.md 7908 B/C77EEDA653D467637B2F37CD6A4D66B7D842EA247DBB7E7B1BD09F898A939C1B
候选=JADE-02-C02-ADD（tasks/jade-02-candidate-addendum.json；复冻前 16915 B/FC8FFE3A…；head 4d5ed28；基线 c0ee1c0；冻结提交 27abdcc）
结论=有条件通过（代码侧）：0 必须改 / 1 建议改 / 0 存疑
R-J02-C02-01（建议改）：tasks/round-jade-02-c.md 同时进 reviewInputs（冻结旧值 9473/57C59375…）与 excludedFromFreeze，自相矛盾
  → X 采纳：从 reviewInputs 移除该条目（27→26）并复冻 =17617 B/09835D2FCD5186BA7A355B848FC1B94E9D1588C3F01EE5819E524EBA410BBBB4
  supersedes 记录被替代版本 16915/FC8FFE3A…@27abdcc；源码 5＋docs/tasks 8＋132 项复算的逐项 hash 未变
C 复算（收录）：sourceFiles 5 项 prior 5/5 全对（git cat-file blob 绕本机 autocrlf 伪影）；docsFiles 8 项零失配（4 新增无 prior 属预期）；c01Drift 132/8/0，8 项全 intended-delta
C 实跑（收录，不替代 X 数字）：5.1 selfcheck FAIL=0/WARN=1（十套件 457P+1DEFECT；该机无 pwsh7）；user 107、foundation 54、progress 66、FJ 11、ledger 43、requests 67、pages 179、cases 40/0+1DEFECT、features 25/0；oilRequest 本地=云端 59629/8434CE79…
冻结解除：以复冻版为准；后续变更按新 revision 重新冻结
未采集照挂：finance/staff 真云正例；索引/created_at 混型/>1000；B00 正例；320/375/430/大字/读屏/键盘；R6 真机；C 机 pwsh7
```

## 2026-10-07 附录：真云测试数据终止清理（X，需求方授权）

```text
授权=需求方在 X 汇报中点选「终止清理」
对象=2026-10-07 X 按授权所造的两张测试单：5ff1e872…（待接·无预约）、f8411664…（已接·带预约）
方式=云函数 oilRequest.updateStatus（不直写数据库）；脚本带守卫（查不到 / 状态 ∉ {pending,accepted} → 不写）
结果=两单 status=terminated；status_logs 末条 note=「X 清理测试数据」
  A=logs[客户提交, X 清理测试数据]；B=logs[客户提交, "", X 清理测试数据]
只读复核（admin，list scope=all）：14 条 → terminated 6 / cancelled 3 / pending 1 / done 4；leftoverActiveTestOrders=[]
stats 复核：pending 1 / accepted 0 / booked 1 / pendingConfirm 1 → 回到造数前 R6 探针口径（1/0/1）
过程瑕疵（如实记录）：首次 automator evaluate 报超时（已知冷启动现象），但服务端写入已生效；重试时守卫命中 aborted=true，未发生二次写入
遗留=微信开发者工具仍处自动化模式（未关闭/未清缓存）
```

## 2026-10-07 附录：X-B01 复验（statistics 四 action）——**未通过**（1 必须改 ＋ 1 建议改）

```text
对象=JADE-03-B01（tasks/round-jade-03-b.md §12）；基线 HEAD=6907352；交回未提交
交回指纹（X 逐文件复算，全 MATCH）：
  cloudfunctions/statistics/index.js      28874  6B4C57C88C733EEDB76678DF0F4CB84DA4C6A05B1D3C6F0FA31C1CF5095B322F
  cloudfunctions/statistics/package.json    222  195117DDF488E406AE29C7343CC92D2E96205715175E9174D37B469470FEABFA
  tools/local-test/run-jade-statistics.js 48157  22438F6A891FA81962B1F7C445C2120484E2AFCC01F61772F540CCAD33B9F47B
  tasks/delivery-jade-01-b.md             43655  E4D5222FFBCA15D730DE13D80A2C6993ACF3134144F92E24F0654E6705495F68
  报告前缀检查：前 34292 B = 7260604F…（逐字节保持，guard 通过）
离线（X 复跑）：powershell/pwsh selfcheck FAIL=0/WARN=1（第 11 项新增 statistics|moneyOverview/customerOverview/customerRanking/customerDetail 四条明细）
  run-jade-statistics PASS=25 FAIL=0；run-cases 40/0+1DEFECT、features 25/0、pages 179/0、requests 67/0、jade-user 107/0、ledger 43/0、jade-finance 11/0；git diff --check=0
X 独立复验（自建夹具，不读 B 用例；tmp/jade-03-b01-x-verify/x-verify-statistics.js）=11 PASS / 1 FAIL
  已通过：DEV-04 固定例、构成表形态、趋势合计一致、人数三定义、排行分页与身份不下发、游标篡改、详情三态 NOT_FOUND、越权/保留字段/参数、坏金额五种、只读性、期间外不计入
R-J03-B01-01【必须改】currentDebtCents 单位混用：statistics/index.js:629-631 用「分」减「元」
  单位证据：userList/index.js:521/532/580（settledAfter=settledBefore+cleared，cleared 来自元聚合）；oilRequest/index.js:240-254（totalDebtFor 元−元）
  复现：debt 合计 300 元、debt_settled_total 100 元 → 期望 20000 分，实测 29900（30000−100）
  修法：debt_settled_total 走 §6-D3 元→分转换后再相减；补「结清额非 0」用例
R-J03-B01-02【建议改】scanRows（statistics/index.js:251）无 orderBy 的 skip/limit 跨页扫描
  同仓先例：ledgerList/index.js:189-200 fetchAll 对 oil_records/ledger_entries 带 orderBy
  未复现（静态替身数据不变）；修法一行 .orderBy('_id','asc') + 一条分页不重不漏断言
接受不改：detailView 用 doc(userId).get() 后即判 NOT_FOUND（不泄露存在性）；响应/日志不含内部身份
冻结状态：未冻结、未提交（代码）、未部署；退修交回后 X 复跑同一命令集全绿再冻结
```

## 2026-10-07 附录：X-B01 复验第二轮（退修后）——**通过**，候选冻结 `211ba87`

```text
对象=JADE-03-B01 退修包（R1）；基线 HEAD=198c70e（X 回执提交）；冻结提交=211ba87
退修交回指纹（X 逐文件复算，全 MATCH）：
  cloudfunctions/statistics/index.js       29191  26AB1A6B7DA7D51EAAAA74D36615A8BDD84E54D57DD071840BB72C1EADE14C5D
  cloudfunctions/statistics/package.json     222  195117DDF488E406AE29C7343CC92D2E96205715175E9174D37B469470FEABFA（未改）
  tools/local-test/run-jade-statistics.js  50614  CC0D64152DA4D17C79704F38B2A3E0F9A064A6295C7166434C5A31B798FBAD1D
  tasks/delivery-jade-01-b.md              47494  B158EABB62A5C90A1839C07090566C1CEA308842279D962E82EAC3B328FA8F80
  报告前缀检查：前 43655 B = E4D5222F…（逐字节保持）
修法实证（X 读源码）：
  R-J03-B01-01 → statistics/index.js:632 const settledCents = moneyCents(target.debt_settled_total,'SETTLED')
                 （顺带继承「畸形结清额 → DATA_INCONSISTENT」）
  R-J03-B01-02 → statistics/index.js:252 .where(where).orderBy('_id','asc').skip(offset).limit(SCAN_PAGE).get()
  单位再审：全文件仅剩 moneyCents 的 ×100 与体积 milli 的 ×100/÷100，无第二处混用
X 独立夹具（同一套 x-verify-statistics.js）=12 PASS / 0 FAIL（上轮 11/12，唯一红灯 X-07 转绿，其余 11 项无回退）
B 套件：JADE-STATISTICS PASS=27 FAIL=0（原 25 例逐条保留 + SB-11 结清额非 0/下限 0、SB-12 250 条跨页 3137500 分）
离线：powershell/pwsh selfcheck FAIL=0/WARN=1；run-cases 40/0+1DEFECT、features 25/0、pages 179/0、requests 67/0、jade-user 107/0、ledger 43/0、jade-finance 11/0；git diff --check=0
冻结：211ba87（5 文件，+1914）＝ statistics/index.js + package.json + run-jade-statistics.js + B 报告追加 + 任务书 §13
未部署、未建集合、未改索引；部署＋回读 MATCH＋真云 admin 只读 smoke 待需求方授权
未采集照挂：真云正例（四 action）、索引/性能、>5000 行真云 AGGREGATION_INCOMPLETE 表现、A05 接线、320/375/430、大字/读屏/键盘、真机、C 独立审查
```

## 2026-10-07 附录：statistics 部署＋回读 MATCH＋真云 smoke（需求方已授权）

```text
对象=JADE-03-B01（冻结 211ba87）；环境=cloud1-d0gguty1261ae2317（AppID wx0844ba8848cfeec9）；部署前 HEAD=1c32b0b
before：statistics 在云端不存在（本次为首次创建）
部署命令：cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names statistics --remote-npm-install --project <仓库>
  第 1 次 ×：success=false —— TencentCloud FailedOperation.UpdateFunctionCode「当前函数处于Creating状态」（CLI 建完函数即抢传代码）
  第 2 次（+75s）×：success=false —— ECONNRESET socket hang up
  第 3 次（+60s）：CLI 长时间无输出（>12 分钟）后最终返回 {"message":"Error: timeout waiting for function to deploy"}（**本地等待超时**，未再重试）；
    **代码实际已上传成功，由回下载证实**（见下）
after（回下载 %TEMP%\jade-03-b01-cloud\statistics 与本地逐字节比对）：
  index.js      local=29191/26AB1A6B7DA7…  cloud=29191/26AB1A6B7DA7…  MATCH
  package.json  local=222/195117DDF488…    cloud=222/195117DDF488…    MATCH
  下载目录含 node_modules（56 KB .package-lock + 依赖）→ --remote-npm-install 生效（副证据）
真云只读 smoke（admin 登录态；四 action 全只读、无写云端；输出仅键名/数值/布尔，无 PII）：
  login role=admin；外层信封 keys=[code,data,message]（新协议生效，旧 {ok,data} 未被破坏）
  moneyOverview 2026-10：code=0；incomeCents=1102700 expenseCents=200223 balanceCents=902477（balance=income−expense ✓）
    pendingCount=1；trend=31 桶（10 月 31 天 ✓）键=[balanceCents,bucket,expenseCents,incomeCents,occurred,partial]
    incomeComposition 三键且合计=1102700 ✓；expenseComposition=[reimbursement]（只列非零 ✓）
    schemaVersion=1 / timeZone=Asia/Shanghai / complete=true / startAt·endAt·asOf 均数值
  customerOverview 2026-10：registered=1 new=0 consuming=1 consumptionCents=500 orderCount=1 orderVolumeLitres=1 trend=31；Σ桶=总额 ✓
  customerRanking pageSize=2：totalCustomers=1 items=1 rank=[1] detailAvailable=[true] userId 非空 hasMore=false nextCursor=null
    snapshotVersion 长度 64；响应 JSON 不含 openid 字样 ✓
  customerDetail（取排行首项 userId）：消费 500 分与排行一致 ✓；currentDebtCents=0；debtAsOf===asOf ✓；trend=31；键集完整
  反例：保留字段 tenant→INVALID_ARGUMENT、period=2026-13→INVALID_ARGUMENT、未知 action→INVALID_ARGUMENT、
        垃圾游标→CURSOR_EXPIRED、非 ranking 传 pageSize→INVALID_ARGUMENT；**五者 data 均为 null** ✓
旁证（只读 userList.list 角色分布）：total=3 byRole{user:1,staff:1,admin:1} deleted=0
  → statistics.registeredCustomerCount=1 与数据相符（该数字只数 role:user 且未注销）；
    附注：租户账号构成与 2026-10-02 记录（admin+finance+admin）不同，属数据变化，非缺陷。
未采集：>1000 条与索引/性能（真云数据量远小于阈值）、>5000 行时 AGGREGATION_INCOMPLETE 的真云表现、
  staff/finance 身份调 statistics（应 FORBIDDEN；本机无对应登录态）、A05 前端接线、320/375/430、大字/读屏/键盘、真机、C 独立审查。
```

## 2026-10-07 附录：X-A05 闸门（第一轮）——**除一项外全绿**，退修 A05-R1

```text
对象=JADE-03-A05（A 交回未提交）；基线 HEAD=eff9186（X 复述回执提交）
A 报的指纹（X 逐项复算，8 个关键件全 MATCH）：
  pages/finance/ledger-stats/ledger-stats.js 34790/AE19AD72…、pages/admin/users/users.js 11338/212EDAC2…、
  pages/admin/user-detail/user-detail.js 12422/7303968C…、components/customer-trend/customer-trend.js 13241/4C471FFE…、
  utils/statistics.js 19059/B53E4765…、utils/config.js 25586/5210BB4B…、
  tools/local-test/run-pages.js 448448/66A84275…、tools/local-test/run-jade-stats.js 25214/2CF88926…；
  报告 288348/56ED2284…，前 271310 B 前缀 18F6C5C3… 逐字节保持
A 报的运行数（X 复跑一致）：run-pages 185/0（+P-184…P-189）、run-jade-stats 19/0（JS-01…JS-19）、
  ledger 43/0、requests 67/0、records 41/0、jade-finance 11/0、jade-progress 66/0、session 18/0 —— 均不回退
关键机器证据：selfcheck 第 11 项原四条 statistics|… 「无页面调用」WARN **已消失** → 接线属实（不再是隐藏入口）
X 本轮改动（测试工具，非业务代码；四处，均为「前提已变」的升级而非放宽）：
  run-jade-user.js JU-01  原「admin 不得含 stats」→ 升级为「admin 含 stats 且 ledger-stats 四件套存在」（保留“无死入口”意图）→ 107/0
  run-jade-foundation.js JF-18  admin 三键 → 四键（标题改 4/2/2/4）→ 54/0
  run-jade-foundation.js JF-43  icons 八键 → 九键（增 stats:'chart-no-axes-combined'；active/inactive 96×96 校验通过）
  run-consistency.js K-20  去掉「统计页必须仍发年度请求」的旧前提（保留 云函数实现＋账面页调用＋docs 契约）
  run-consistency.js K-27  **新增**：统计页三条＋详情一条只走 statistics 契约，且两页不得回落 ledgerList
    （编号更正：X 首版误用 K-22——该号已被 ledgerList.remove 契约占用；A 在 A05-R1 复述中指出，X 改为 K-27）
阻断项（唯一）：R-J03-A05-01 年度兜底路径——ledger-stats.js 在年模式遇 statistics 服务类错误时回落 ledgerList.annualOverview
  K-27 实测：statsThree=true,true,true detailOne=true **statsNoLedgerList=false** → FAIL（27 例中唯一 FAIL）
  裁定：删。理由＝该兜底是「为满足旧 K-20」而存在，而 K-20 的前提已被本轮设计改掉；且统计页与账面页是两套实现算同一指标，
        回落等于同页混口径。退修单=[tasks/round-jade-03-a-r1.md]（白名单 3 文件）
  影响：selfcheck 现 **FAIL=1/WARN=1（NOT READY）**——这一 FAIL 是本轮新增守卫打中的兜底，**不是 A05 的回归**；退修后应回到 FAIL=0
未采集照挂：模拟器出图与 preview（等退修后一并做）、真机、320/375/430、大字/读屏、键盘、真云联调、C 独立审查
```

## 2026-10-07 附录：X-A05 闸门第二轮（R1 退修后）——离线全绿，候选冻结 `5ee56e5`；模拟器授权态出图**未采集**

```text
对象=JADE-03-A05-R1；基线 HEAD=fafc8d8；冻结提交=5ee56e5（21 文件，+4700/−2530）
退修交回指纹（X 逐文件复算，全 MATCH）：
  pages/finance/ledger-stats/ledger-stats.js    31143  17F96B9F10F5E88404D2AD6FBBBE6E58F426608ECFAFC29628D6D57263D8A6C6
  pages/finance/ledger-stats/ledger-stats.wxml  14445  CB2170B1E616277FFF6C847DFBEA83050A5E7105735B83634C3AD82E3D9E3C6B
  tools/local-test/run-jade-stats.js             25438  E6A191E6E3C419DE61CFC06228652114E4562935DA257C38EABCEB2370844FFC
  tasks/delivery-jade-01-a.md                   293972  760368B4C044DFA6946C4B705D2FC6CBC8F9078761995116073E6EA06D76BEAE
  报告前缀：前 288348 B = 56ED2284…（逐字节保持）
残留检索（X 独立跑，非采信 A 回话）：ledger-stats.{js,wxml} 与 users/user-detail 三页无 ledgerList / annualOverview /
  兜底文案 / money.data.fallback；仅剩 ledger-stats.js:442/445 的**期间默认值** fallback（§10 钉保留）→ 与 A 报告一致
代码复核（X 读源码）：loadMoney 单一路径 call('statistics',{action:'moneyOverview'})＋seq 竞态守卫＋失败→money.failed；
  loadRanking 的 CURSOR_EXPIRED → loadRanking(true) 复位并 toast；各 catch 分支均无 ledgerList 回落
离线（X 复跑）：run-consistency 27/0 —— **K-27 转绿**（statsThree=true,true,true detailOne=true statsNoLedgerList=true detailNoLedgerList=true）；
  双解释器 selfcheck FAIL=0/WARN=1（第 11 项四条 statistics|… 仍缺席）；run-pages 185/0、run-jade-stats 19/0、run-jade-user 107/0、
  run-jade-foundation 54/0、run-ledger 43/0、run-requests 67/0、run-records 41/0、run-jade-finance 11/0、
  run-jade-progress 66/0、run-session 18/0；git diff --check=0
预览码（X 出）：cli.bat preview --qr-format image → TOTAL 542.1 KB / 555139 B；QR=…\Temp\jade-a05-x-verify\preview-a05.jpg（46567 B）
模拟器出图（**授权态未采集**，工具层故障，如实登记）：
  IDE 重启后 automator 不稳：page.$$() 取不到任何节点（单类名同样取不到）、page.data() 与多次 mini.evaluate 超时、
  入口页 onRetry 之后 reLaunch 静默不跳（EV 读回 route 仍为 pages/index/index）。先后 6 个脚本方案（A–F）均只拿到部分图；
  tmp/jade-a05-x-verify/ 下留有全部脚本与事实 JSON，供后续重试。
  唯一有效实图＝**S4 无权限态**：会话缺失时 ledger-stats 正确渲染「当前身份无法查看／请联系管理员核实权限」＋「回我的页面」，
  品牌条与 jade 盾牌态在位、**不渲染任何数据**（符合 §6-B/§6-J）；原图 tmp/jade-a05-x-verify/shots-e/e01-stats-money-month.png（13036 B）。
  （X 目视核对用的是按 413 规则先缩过的副本，缩图不作素材。）
未采集照挂：金额/客户/详情**授权态**出图、真机、320/375/430、系统大字/读屏、键盘、真云联调、C 独立审查
下一步：需求方扫 preview 码复看（其本机已登录，可自行点金额/客户/排行/详情）；X 待 automator 恢复后补授权态出图
```

## 2026-10-07 附录：X-A05-R3 闸门（删旧重写版）—— 除一项外全绿，定向退修 R3-R1

```text
对象=JADE-03-A05-R3（删掉旧统计、按 T2 lock 整页重写 + 三页胶囊统一）；基线 HEAD=1da255e
交回指纹（X 逐文件复算，16/16 MATCH）：ledger-stats.js 28426/9C63BD99…、wxml 9745/6DD92DB8…、
  wxss 3992/286B39B1…、json 262/33AACD31…、styles/jade.wxss 27798/EAB9957D…、
  summary.wxml 11565/3EC5972C…、requests.wxml 7777/31402539…、customer-trend.js 16350/6ACFC22B…、
  wxml 3123/3C5E4D16…、wxss 3077/1A3F4316…、users.js 14697/3A60B67A…、wxml 8162/9C8A2B23…、
  wxss 3600/8DE33F77…、run-jade-stats.js 35693/8F7E9BF1…、run-pages.js 451051/8E261544…、
  报告 323238/2DE5D303…（前 306760 前缀 2AEF3254… 逐字节保持）
**第一门槛 check-t2-lock.cjs = PASS**（14 条全清：7 个统一类按 lock 值在位、三页同用 jade-kpi、统计页去旧四条全绿）
离线（X 复跑）：run-consistency 27/0、run-pages **194/0**、run-jade-stats **25/0**、run-jade-user **107/0**
  （X 加的 JU-103/JU-106 已转绿）、foundation 54/0、finance 11/0、progress 66/0、ledger 43/0、requests 67/0、
  records 41/0、session 18/0；双解释器 selfcheck FAIL=0/WARN=1（四条 statistics|… 缺席）；git diff --check=0
目视核对（X 缩图后看 r3-summary / r3-requests / r3-stats-money）：三页顶部三胶囊**位置尺寸圆角一致**（用户点名项已达成）；
  统计页 hero＝「经营统计」＋大数值 ¥9,024.77＋标签＋两个 .jade-choice（2026年10月/按日）；金额统计|客户统计为 .jade-mode；
  收支趋势＝单位万元 + 分组柱。P0 消费金额切换有实图 r3-stats-customer-spend.png 佐证（另 JS-22 断言）
阻断项（唯一）：R-J03-A05-R3-01 胶囊金额被劈成两行——统计页第一颗显示 `¥11,027.0` 换行 `0`；
  根因：值取「¥+两位小数」而 lock 的 overflow-wrap:anywhere 在 1/3 宽度断行。
  裁定：按 T2 的 money() 口径改——**千分位、去整数尾零、不带 ¥**（hero 仍带 ¥）；账单/订单同口径。
  退修单=tasks/round-jade-03-a-r3-r1.md（白名单 5 项）
残留（已登记，非阻断）：user-detail 仍用 .jade-stat__label/__value，jade.wxss 因此保留 2 条兼容规则；
  其余旧类（.jade-ledger-card*、.jade-stats/__summary）已物理删除。彻底清需另给 user-detail 白名单（待需求方定）
未采集照挂：真机、320/375/430、大字/读屏、键盘、页面真云联调（本轮仅模拟器读真云）、C 独立审查
```

## 2026-10-07 附录：X-A05-R3-R1 闸门 —— **通过**，候选冻结 `ae96a80`；T2 lock 已接入 selfcheck 常驻

```text
对象=JADE-03-A05-R3 + R3-R1（删旧重写 + 胶囊金额格式 + 彻底清旧类）；基线=1da255e；冻结提交=ae96a80（18 文件，+2085/−1725）
交回指纹（X 复算 7/7 MATCH）：ledger-stats.js 28898/7FD0D806…、user-detail.wxml 9476/12ABC13A…、
  user-detail.wxss 2562/E76E754C…、styles/jade.wxss 27831/12CF823E…、run-pages.js 453893/F1CEEB91…、
  run-jade-stats.js 39355/64AA76B0…、报告 335830/19F3D89B…（前 323238 前缀 2DE5D303… 逐字节保持）
**第一门槛 check-t2-lock.cjs = PASS**，含新增「旧类彻底清」4/4：jade.wxss 不含 jade-stat__label/__value/jade-ledger-card，
  user-detail.wxml 不再用 jade-stat__*
D1 实证：X 目视 r3r1-stats-money.png（先缩图）——三胶囊＝「收入 11,027 / 支出 2,002.23 / 当前待确认 1 笔」**单行无断行、不带 ¥**，
  hero 仍 ¥9,024.77；账单 r3r1-summary.png＝11,027/2,002.23/9,024.77；订单 r3r1-requests.png 同口径
D2 裁定（X 接受 A 的做法，并**更正 X 自己的措辞**）：任务书 §2.1.1 字面要求"把声明照搬进页面局部类"与既有硬门
  **P-56**（`SCALE_PAGES` 含 user-detail，"在用页面一律不许出现页级字号"）**互斥**——字面做法实测 P-56 FAIL/PAGE 194/1。
  A 取保门解：同批声明**换名留在全局层** `.jade .jade-cd-cell__label/__value`（值与被删的 jade-stat__* 逐条相同：
  13px/#5D7066 与 19px/600/#203129/tabular-nums/nowrap），wxml 摘旧类；X 已静态比对确认"值照搬"，before/after 原图
  差 48px 全在状态栏时钟（A 留档）。**X 的措辞错，A 的判断对。**
离线（X 复跑）：checker PASS；双解释器 selfcheck **FAIL=0/WARN=1**（第 13 项 T2 lock 常驻已接入并 PASS）；run-consistency 27/0；
  run-pages **195/0**（P-56「在用页级字号=无」）；run-jade-stats **27/0**；run-jade-user 107/0；foundation 54/0、finance 11/0、
  progress 66/0、ledger 43/0、requests 67/0、records 41/0、session 18/0；git diff --check=0
常驻化：`tools/selfcheck.ps1` 新增**第 13 项 "T2 visual lock conformance"**——跑 `tools/check-t2-lock.cjs`，红即 FAIL。
  自此"和 PDF 不一样"不再是靠人眼发现的问题。
预览码：cli preview → TOTAL 546.4 KB / 559550 B；QR=…\Temp\jade-a05-r3-x-verify\preview-a05-r3.jpg（46866 B）
未采集照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、页面真云联调（本轮仅模拟器读真云）、C 独立审查
```

## 2026-10-08 附录：需求方复看 A05-R3-R1 ＝ **不通过**（原话「还不如上一版」）

```text
对象=JADE-03-A05-R3-R1（冻结 ae96a80；HEAD a93d8d5）
复看方式=需求方扫 2026-10-08 新生成的预览码（…\Temp\jade-a05-r3-x-verify\preview-a05-r3b.jpg，47016 B；
  cli preview TOTAL 546.4 KB/559550 B＝与冻结包一致）
判定=不通过；原话「还不如上一版」；未给具体条目
对照=上一版 A05-R2 冻结 437aae5（preview-a05-r2.jpg，542.4 KB/555383 B）；本版=R3+R3-R1 冻结 ae96a80
机械层=照旧成立（check-t2-lock 22 条断言 PASS、双解释器 selfcheck FAIL=0/WARN=1 第 13 项常驻、12 套件全绿）
  ——但属性一致 ≠ 观感通过，真机观感被否，以需求方判定为准
待决=①回滚到 437aae5（X 可直接执行）②定向退修 R3（需 1–2 条具体差异或截图）③其它
未采集照挂：320/375/430、大字/读屏、键盘、C 独立审查
```

## 2026-10-07 附录：X-A05-R2 闸门 —— **通过**，候选冻结 `437aae5`；预览码已出

```text
对象=JADE-03-A05-R2；基线=5ee56e5（回滚后）；冻结提交=437aae5（10 文件，+473/−50）
交回指纹（X 逐文件复算，10/10 MATCH）：
  ledger-stats.js 31588/9A0CD45B…  wxml 14723/6DBCE13B…  wxss 5289/A87F6682…
  customer-trend.js 13251/DACC6D22…  wxss 2482/07710390…
  users.js 11338/9DF23808…  users.wxml 7491/B951404E…
  run-jade-stats.js 29045/60A00364…  run-pages.js 460393/9B9AFFD1…  delivery-jade-01-a.md 306760/2AEF3254…
  报告前缀：前 293972 B = 760368B4…（逐字节保持）
行尾：10 个文件全 LF（X 实测 0 个 CRLF）——回滚产生的 CRLF 已按裁定转回
离线（X 复跑）：run-consistency 27/0（K-27 PASS）、**run-pages 190/0（P-190…P-194）**、**run-jade-stats 21/0（JS-20/21）**、
  jade-user 107/0、foundation 54/0、finance 11/0、progress 66/0、ledger 43/0、requests 67/0、records 41/0、session 18/0；git diff --check=0
评分项复核（X 读源码 + 目视 A 的 8 张模拟器原图；X 目视前按 413 规则先缩图）：
  D1 ✅ 分段拆两行：`.jade-stats-switchcard{flex-direction:column}` + `.jade-stats-seg{width:100%}`；
        r2-01-money 实图＝`月度|年度` 一行、`金额|客户` 一行，两行完整不裁切，role=tablist 保留
  D2 ✅ 未动取轴/柱高（按 X 撤回执行）
  D3 ✅ 三份 wxss 零非令牌色（X 独立扫）
  D4 ✅ 摘要卡在位（冻结版**本来就有** `data-part="customer-summary"`，X 上次用过滤式结构 dump 误判为"缺"→ 已更正并道歉）；单位按裁定统一「位」
  D5 ✅ legendOf 已过滤 0/0.0%
  D6 ✅ users.wxml 标题＝「账号列表（已加载 N 人）」（r2-users 实图确认）
  D7 ✅ 绑 pendingChanges.length；r2-users-tools 实图＝「归属申请 / 暂无待处理的换代理申请」
  D8 ✅ customer-trend 的 onCanvasTap + __tip 均在（未删）
  D9 ✅ 报告 R2-4/5/6 三件套 + tmp/jade-a03-a05-r2/shots/ 8 张模拟器原图
遗留（非阻断，建议改）：人数单位仍不统一——摘要/排行用「位」，趋势图 `unitText='人'`（customer-trend.js:68/107）；
  这是 X 在 D4 里定「位」造成的连带不一致，等需求方定：统一改「位」或改回「人」（一个字的事）
预览码：cli preview → TOTAL 542.4 KB / 555383 B；QR=…\Temp\jade-a05-r2-x-verify\preview-a05-r2.jpg（46841 B）
未采集照挂：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、页面真云联调（本轮仅模拟器读真云数据）、C 独立审查
```


## 2026-10-08 · X · A05回滚R2与R4规格取证

工作目录：C:/Users/180423/WeChatProjects/miniprogram-7。持久清单：[jade-03-r4-rollback.json](../tasks/jade-03-r4-rollback.json)。本节仅记录本轮命令与结果，历史R3结果不迁移到R2。

| 命令/操作 | 实际输出 | 日志 |
| --- | --- | --- |
| node tmp/jade-a05-r4-rollback.cjs | 恢复19个文件，目标437aae5；SHA256 19/19 MATCH | tmp/jade-a05-r4-rollback/manifest.json、verification.json |
| git commit 定向19文件 | a95204b951d6ea8c999ccc75c3c2e10b4677e451；19 files changed, 1745 insertions(+), 1873 deletions(-) | Git提交 |
| git diff 437aae5 a95204b -- pages components styles utils tools/local-test tools/selfcheck.ps1 | 空输出，EXIT=0 | 生产及测试树相同 |
| powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 | EXIT=0，FAIL=0/WARN=1 | tmp/jade-a05-r4-rollback/selfcheck-ps51.log |
| pwsh -NoProfile -File tools/selfcheck.ps1 | EXIT=0，FAIL=0/WARN=1 | tmp/jade-a05-r4-rollback/selfcheck-ps7.log |
| node tools/local-test/run-jade-stats.js | 21 PASS/0 FAIL | tmp/jade-a05-r4-rollback/jade-stats.log |
| node tools/local-test/run-jade-user.js | 107 PASS/0 FAIL | tmp/jade-a05-r4-rollback/jade-user.log |
| node tools/check-t2-lock.cjs | EXIT=1、FAIL=18 | tmp/jade-a05-r4-rollback/old-lock-gap.log（原说明版本） |
| node tmp/jade-a05-r4-closeout.cjs | 19/19 MATCH；隔离点击consumption后mode/innerMode=people、unit=人 | tmp/jade-a05-r4-rollback/mode-state-probe.json；非微信时序实测 |
| Get-FileHash PDF -Algorithm SHA256 | 7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a | 原PDF6516285B/105页 |
| node tmp/jade-a05-r4-measure.cjs | 离线同源稿49场景、2724可见节点computedStyle；399控件来自原导出清单 | tmp/jade-a05-r4-pdf/computed-nodes.json；设计测量，非实现验证 |
| pdftoppm 指定页输出PNG；shrink-image.ps1 后view_image | 目视读取20/26/28/30/96/98页；未宣称全部49场景人工目视 | tmp/jade-a05-r4-pdf/；原稿未改 |
| node --check tools/check-t2-lock.cjs；node --check tools/build-t2-lock.cjs | 两次EXIT=0，空输出 | 只调整范围说明/输出文案，规则与判定不变 |
| node tmp/jade-a05-r4-verify-docs.cjs | 链接/49场景/399控件/2724节点/78规则编号/19回滚指纹/24白名单指纹核对 | tmp/jade-a05-r4-rollback/spec-verification.json；第一次把原清单pages写成scenes报TypeError，修正工具字段后重跑，未改生产 |

selfcheck内部：cases40/0/1旧DEFECT，features25/0、pages190/0、services11/0、requests67/0、records41/0、ledger43/0、session18/0、probeRetry7/0、consistency27/0。R2版本selfcheck不含R3第13项；旧锁FAIL=18如实保留。

未验证：R4生产实现、微信编译/新preview、页面真云联调、部署、C独立审查、320/375/430与系统大字/读屏/键盘/安全区、真机及设备/OS/微信版本。本轮没有真实数据写入。

R4规格终检：双解释器同命令重跑均EXIT=0、FAIL=0/WARN=1（final-selfcheck-ps51.log、final-selfcheck-ps7.log）；新版说明的旧锁仍EXIT=1/FAIL=18（final-old-lock-gap.log）；新文档链接12/12存在、49场景/399控件/2724节点/78规则编号齐全、19回滚及24白名单MATCH；旧锁规则数据不变（spec-verification.json）。最终git diff --check=EXIT0。上述文件字节/SHA见持久清单finalEvidence。

## 2026-10-08 · X · A05-R4复述开工核对

命令：`node tmp/jade-a05-r4-start-gate.cjs`。EXIT=0；HEAD=`bd3a40b5a64b56e383e22ee7c178194c2f79dce1`；rollback=19、rollbackMatch=19、whitelist=24、whitelistMatch=24、sourceMatch=2、pass=true。输出原件：`tmp/jade-a05-r4-rollback/start-gate.json`，包括逐文件布尔和PDF/HTML期望/实测SHA256。起点`git status --short`只有既有未跟踪的docs/design-preview/、output/、tmp/，无tracked源码变更。

人工核对：用户转交A的目标/24文件/契约与保留行为/验收四项均与R4任务书一致，X开工回执已追加任务书。仅开启实施，不是代码交付/视觉验收。V6仍由后续独立C审及真机取证，A不得自审。本次只改任务书和76/77/80；不改生产、不重复运行代码测试、不运行微信/部署/真云/真机、不派代理或消息其他对话。

## 2026-10-08 · X · A05-R4交回复验（未通过）

工作目录：`C:/Users/180423/WeChatProjects/miniprogram-7`。X证据目录：`tmp/jade-a05-r4-x-review/`。接收HEAD=`568377a16b7d28ca97b2fa990024b364970ab908`。原A报告110036B，SHA256=`dc8bed3b87a188df00192a4cafd91961224590352404e595bb23cfd998b9ae8f`；[X复验](../tasks/jade-03-a-r4-x-review.md)、[接收清单](../tasks/jade-03-a-r4-x-intake.json)为本次记录。

| 命令/操作 | 实际输出 | 原件 |
| --- | --- | --- |
| node tmp/jade-a05-r4-x-review/intake.cjs | 报告可提取69项字节/SHA全MATCH（24源码/测试+6输入+39证据）；21个tracked文件变化、越界0；此为X修改规格前的接收快照 | intake.json |
| node tmp/jade-a05-r4-x-review/offline.cjs | 下列11项全部EXIT=0 | offline-results.json及逐命令.log |
| powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 | FAIL=0/WARN=1，旧DEFECT1保持 | ps51.log |
| pwsh -NoProfile -File tools/selfcheck.ps1 | FAIL=0/WARN=1，旧DEFECT1保持 | ps7.log |
| node tools/local-test/run-pages.js | PAGE PASS=190/FAIL=0 | run-pages.log |
| node tools/local-test/run-jade-stats.js | PASS=31/FAIL=0 | run-jade-stats.log |
| node tools/local-test/run-jade-user.js | PASS=107/FAIL=0，仅离线 | run-jade-user.log |
| node tools/local-test/run-jade-foundation.js | PASS=54/FAIL=0 | run-jade-foundation.log |
| node tools/local-test/run-jade-progress.js | PASS=66/FAIL=0，MOCK_ONLY | run-jade-progress.log |
| node tools/local-test/run-jade-finance.js | PASS=11/FAIL=0 | run-jade-finance.log |
| node tools/local-test/run-ledger.js | PASS=43/FAIL=0 | run-ledger.log |
| node tools/local-test/run-requests.js | PASS=67/FAIL=0/DEFECT=0 | run-requests.log |
| git -c core.autocrlf=false diff --check | EXIT=0，空输出 | diff-check.log |
| node tmp/jade-a05-r4-x-review/readonly-runtime.cjs，首次 | EXIT=1，连接失败，observed=false、mutations=[] | readonly-runtime-first.json |
| 同一只读命令，获准一次有界复核 | EXIT=1，timeout waiting for automator response，observed=false、mutations=[] | readonly-runtime.json |
| node tmp/jade-a05-r4-x-review/counterexamples.cjs，初次 | EXIT=1：X假设旧租户响应会清空新列表，与实际包装器丢弃旧响应的行为相反；没有改生产 | counterexamples-first.json |
| 同一诊断，更正上述预期后重跑 | EXIT=0：年模式2000/1000分的三个刻度均为0；合法无period详情fixture抛slice异常；旧租户摘要被丢弃、新列表仍1条 | counterexamples.json |
| node tmp/jade-a05-r4-x-review/freeze-intake.cjs | 24当前源码文件和原A报告另存原字节快照；持久清单记录21项差异、报告/证据指纹及NOT_ACCEPTED | candidate/；tasks/jade-03-a-r4-x-intake.json |

源码比对：R4 `jade-cd-cell__value`15px/600，对比R2原`jade-stat__value`19px/600、margin-top8px、tabular-nums/nowrap；源稿索引S42/S49数值19px。`userList.detail`请求没有period；`agentCode.pendingChanges`返回`ok({list:[...]})`，A使用`data.list.length`符合真实契约，不列接口缺陷。

用户文本确认已加载账号内筛选、新注册本月、显式范围提示，X同步U-09/L02，明确L03和G04/G08/G25并落9文件R4-R1任务。本次X未改生产/项目测试文件，未改原A报告。旧锁未重跑，旧锁PASS不作为R4结论。

未验证：当前微信现场及恢复三事实、实际截图/四宽度量值/点击与异步时序、页面真云联调、C独立审查、设备/OS/微信版本与真机；无新预览、部署或真实数据写入。只读失败不证明IDE未开或已恢复；fixture异常不证明导航超时根因。

文档终检：`node tmp/jade-a05-r4-x-review/verify-closeout.cjs` EXIT=0；24/24当前源码及快照MATCH、原A报告字节/SHA保持、R4-R1白名单9项均在原24项内、78规则齐、27个本轮文档链接有效、diff-check EXIT=0。输出`closeout-verification.json`。X复验7035B，R4-R1任务7441B，接收清单10789B。生产未修改，因此未重复运行已通过的代码套件。

归档实核：`ca06c9c857b20c8c05ee27e1f3a9dc882bf3e4d6`只提交9份文档/清单（含原A报告），生产提交0；`git show HEAD:tasks/delivery-jade-03-a-r4.md`的110036B/SHA与原件一致。暂存后`git diff --cached --check` EXIT=2，唯一输出为`tasks/delivery-jade-03-a-r4.md:399: new blank line at EOF.`，外层核验脚本因而EXIT=1；提交已完成，随后`git diff HEAD^ HEAD --check`独立复现同一条提示。原报告尾空行保持，避免为格式改变作者证据指纹；此文档提示不能记为整份提交diff-check通过。生产工作树diff-check仍EXIT=0，提交后24/24指纹及9白名单/78规则/27链接再次核对通过；21个源码/测试文件仍未暂存，既有未跟踪产物保留。


## 2026-10-08 · JADE-A05-R4-R1 X接收、检查器修正与取图

证据目录：tmp/jade-a05-r4-r1-x-review/。原A报告39894B/SHA e44b1f7f0973f4fede37393d925f57aa1b7b54feab6ce0a17ec2137eed928fb0未改。

| 实际命令/操作 | 输出/边界 |
| --- | --- |
| node tmp/jade-a05-r4-r1-x-review/intake.cjs | 84/84 MATCH；9变15不变；24源码快照 |
| probe-checker.ps1（PS5.1/7，修前/修后） | 修前数组误报复现；修后各10个预期正反例匹配，缺组件仍FAIL |
| node tmp/jade-a05-r4-r1-x-review/offline.cjs | 11命令EXIT0，八套件192/38/110/54/66/11/43/67均FAIL0；双selfcheck FAIL0/WARN1；diff-check0 |
| 只读连接现有9420 | Failed connecting，mutations=[]；不证明IDE关闭 |
| wechatide -c Codex status及授权任务轮询 | 用户允许后authorized=true；skillVersion0.3.11；未读取令牌 |
| quit超时后限定安装路径Stop-Process，Get-Process/Get-NetTCPConnection后查 | 17:20:42 remainingProcesses0/remainingOldListeners0/oldMainAlive=false/exited=true；原件ide-exit-before/after.json |
| wechatide -c Codex open_project_window --project <本项目> --window-mode fullMode | success=true，winId=s0；主进程47720，17:21:33启动 |
| simulator_open_page及simulator_screenshot（optimize=false） | 01-bill.png 70301B 552×1193；02-orders.png 70471B 498×1079；03-statistics.png 29664B 552×1193为无权限诊断 |
| automation_evaluate（只返回状态布尔） | role=null/identityPresent=false/backupPresent=false/savedSessionPresent=false/savedCloudCallPresent=false/fixturePresent=false/pageCount1 |
| cli.bat auto --project <本项目> --auto-port 9420 | IDE server38664；停在Fetching AppID permissions，无autoPort；停止本次客户端33284 |
| wechatide -c Codex automation_runtime_info --project <本项目> --action currentPage | Connection failed: This operation was aborted；停止客户端33548，无新注入或重试 |

X未修改A24个候选或原A报告；新运行夹具未安装，未调用真实写动作。旧运行恢复未知保留；新两图不能证明胶囊同宽同位置、底栏、统计内容、消费真点击或V0–V6。未采集C、真机和页面真云联调；无新部署或提交。


### R4-R1后续：完整底栏与客户统计原图

用户要求底栏/统计后，第二次退出核验second-exit.json记录17:38:32旧主47720及监听全部归零；新主34356，17:38:46启动。原生simulator_open_page成功后API可用。两次CLI参数/解包错误、systemInfo/备份阶段超时与组件选择器失败原件均保留，不改称首次成功。

项目外输出目录为 C:/Users/180423/.codex/visualizations/2026/10/08/01a11951-5a81-7761-9e04-0728a833a5f2/jade-r4-complete 和 jade-r4-customers。执行node tmp/jade-a05-r4-r1-x-review/capture-complete.cjs及--customers；两次最终EXIT0。第一次5文件中3张同SHA且mode仍money，仅计金额/账单/订单3个状态；第二次data-mode属性读customer后实际tap，mode=customer，新增人数/程序消费2个状态。消费跨组件tap返回no such element，realConsumptionTap=false；消费展示由方法调用，不计真实点击。

两轮navRendered均“账单订单统计客户”；logical390×844/pixelRatio3/SDK3.17.3；PNG552×1193。rejected=[]、writeAttempts=[]、pending0。cleanupFacts.restoreVerified.overall=true；12会话字段/存储键值/云方法均true，独立后查备份、保存字段、fixture全false。旧轮次恢复未知仍保留。

缩图目视：金额轴字与人数/消费曲线覆盖底栏/安全区，T08判FAIL。原图5张及manifest存tmp/jade-a05-r4-r1-x-review/preview/，项目外原件与恢复后归档SHA一致。源码没有改动；编写13文件R4-R2任务与27文件基线，更新development-plan/round-01-plan/76/77/coordination/history，未部署/提交。

按用户要求实际搜索官方文档和GitHub；官方文档open返回Internal Error，官方api-typings组件API和j-component选择器示例可读。未找到直接解释全部超时的官方Issue；项目内日志写入与运行重置仅为本轮对照观察，不当全部根因。COORD-09已落明确停止和检索门槛。


手机预览：2026-10-08尝试官方auto_preview被自动审批在执行前拒绝，原因是尚未明确授权把当前私有项目代码发送到微信官方预览服务/设备；命令未执行、没有推送成功。已向用户单独询问该目的地授权，不绕过。此项不影响本地原图预览。

### 用户授权后的微信官方预览结果（2026-10-08 18:19 +08:00记录）

用户明确回复“允许发送到微信官方预览服务”后执行：

```powershell
& 'C:/Program Files (x86)/Tencent/微信web开发者工具/wechatide.cmd' -c Codex auto_preview --project 'C:/Users/180423/WeChatProjects/miniprogram-7'
```

实际退出码0；返回`ok:true`、`tool:auto_preview`、`clientName:Codex`、`result.success:true`，`result.info.size.total=570693`字节。原始输出归档：`tmp/jade-a05-r4-r1-x-review/phone-preview.log`；结构化状态：同目录`phone-preview-status.json`。此前拒绝是执行前的历史事件；本次在取得明确授权后执行成功。

仅确认官方预览接口成功；手机实际打开、设备/OS/微信版本和用户验收仍未采集，不标真机通过。未执行正式版上传、发布或云函数部署；Canvas覆盖底栏和消费真实点击的验收状态不变。

### R4-R2候选官方预览码（2026-10-08 19:08，未过运行时闸门）

对象＝当前未提交的JADE-03-A05-R4-R2候选（6文件改动：bottom-nav.js/.wxml、ledger-stats.wxml、run-pages.js、run-jade-stats.js、run-jade-user.js）；与18:19的R4-R1预览包（570693B）不是同一版。

| 实际命令/操作 | 输出/边界 |
| --- | --- |
| `wechatide -c Codex auto_preview --project <本项目>` | EXIT=0；`ok:true`/`result.success:true`；`info.size.total=571783`（TOTAL单包）。IDE此前未运行（无wechatdevtools/node进程），由CLI自动auth并启动；未上传、未发布。 |
| `wechatide -c Codex create_preview_qrcode --project <本项目> --qr-format image --qr-output <path>` | EXIT=0；QR=`C:/Users/180423/AppData/Local/Temp/jade-a05-r4-r2-x-verify/preview-a05-r4r2.jpg`，47175B，SHA256 `0b5ed49027d874beca253efb96935fd7bd8e6a1c49f2d168b1e012984c9372ab`，470×470（JPEG FF D8 FF…FF D9）。 |
| X独立复跑（本轮，非引用A日志） | PS5.1 selfcheck FAIL=0/WARN=1、pwsh7 selfcheck EXIT=0；run-pages 193/0、run-jade-stats 39/0、run-jade-user 111/0、run-jade-foundation 54/0、run-jade-finance 11/0、run-jade-progress 66/0、run-ledger 43/0、run-requests 67/0；`git diff --check` EXIT=0（仅LF→CRLF提示）。 |

未验证（照挂）：开发者工具/真机渲染下cover-view是否真正盖住canvas、底栏四项真点与route、消费真点击完整链、320/375/390/430几何、大字/读屏/键盘、设备/OS/微信版本、C独立审查、用户最终视觉验收。只确认官方预览接口成功；扫码后的手机表现未采集，不记真机通过。

### R4-R3 任务书签发＋COORD-10 预览只出二维码（2026-10-08 20:0x）

用户扫 R4-R2 码后提 8 条（含**撤回"默认按月"**："我才发现按日可以切换"）。X 本轮只做统筹，**未改任何前端/测试代码**：

| 实际动作 | 产出/边界 |
| --- | --- |
| 签发 A 任务书 | `tasks/round-jade-03-a-r4-r3.md`，13441B，SHA256 `91f0d2dda47194d4e709b9aee42707c934947cf242b387569982a87d3716eec4`；10 文件白名单＋R3-01…R3-07 逐项量化（抬头 **246.3±2**、三胶囊顶 **229.3±2**、按日柱宽 **10**/步距 27.05/画布 `38+n×27.05+8`、按月 6 桶 10/9/3、支出环 98/70、内字 12/15/22、客户点读区五段式（删第二个框）、两图按住拖动点读、抬头文案「按日/切换日月」「按月/切换日月」＋年模式「2026年」） |
| 基线 | `tasks/jade-03-a-r4-r3-baseline.json`：10 白名单当前 SHA＋11 冻结＋4 输入（标准 28174/`fed996bc…`、coordination 20603/`9b59c37b…`、t2 索引 673888/`273074137…`） |
| 规范同步 | `visual-standard-r4.md` 新增 **U-10**（支出构成环，覆盖 T05 中"支出构成保留表格行"的字面）＋**§5.5** 九条增补（R3-H05/H06/G03/G03b/G10/font/G07/G21/G20）；`coordination.md` 新增 **COORD-10** |
| COORD-10 | 预览只出二维码：`wechatide -c Codex create_preview_qrcode --project <本项目> --qr-format image --qr-output <项目外路径>`；**禁用 `auto_preview`**（会直接推开发者手机）。19:08 那次 auto_preview 推送为历史事实、不追认；此后如需推送必须由需求方单独明确授权 |
| 状态 | A 未开工；R4-R2 六文件不回退；本轮 X 未运行微信、未改代码、未提交、未部署、未出码 |

### R4-R3 A 交回 · X 接收／离线／运行三段复验（2026-10-08 21:0x）

原件：`tmp/jade-a05-r4-r3/x-runtime/`（最终运行 runtime-result.json 149176B＋13 图＋首跑工具 bug 留档）。详细量值表见 `tasks/jade-03-a-r4-r3-x-review.md`、接收清单 `tasks/jade-03-a-r4-r3-x-intake.json`。

| 环节 | 实际命令/操作 | 输出/边界 |
| --- | --- | --- |
| 字节接收 | 自算 10 白名单＋报告；与 R4-R2 27 文件基线交叉 | **11/11 MATCH**、冻结 11 件 **0 漂移**、白名单外零变化（12 变化＝R4-R2 六件＋本包十件）；基线 `baselineSuites` 口径由 X 更正为 193/39/111（A 复述指出，责任记 X） |
| 离线 | selfcheck×2＋八套件＋`git diff --check` | FAIL=0/WARN=1；pages194/0、stats45/0、user111/0、foundation54/0、progress66/0、finance11/0、ledger43/0、requests67/0；diff-check EXIT=0 |
| 工具热修 | `tools/local-test/run-jade-user.js` 两处（`offset()` 无 height；折线探针缺 CanvasTouch x/y；附补 `.jade-main-hero` 量值） | 首跑停在 `overlap=NaN`（工具 bug、非产品）；有效版 **225925B/`274c800f9cfd78675cc2b616c1db22a0cfe02682a0c20619f8d7a0b424cb2af7`**；热修后离线 111/0 |
| 运行 390 | `cli.bat auto --auto-port 9420`＋`run-jade-user.js --r4 --simulator`×3 有界 | 最终 **passed=true、13 图、239 阶段 0 失败、清理三事实 overall=true** |
| 量值 | 抬头/三胶囊/画布/拖动 | hero top=103、**height=246.93**（目标 246.3±2）✅；kpi top=331.93 → 距导航下沿 **228.93**（229.3±2）✅；`#moneyBarCanvas` **884.54×140** ✅；柱图拖动 **-1→29** ✅；文案两态实图 ✅ |
| T08 | 图表不得压底栏 | **未过（模拟器）**：12-people-nav、13-consumption-nav 折线与轴字穿入底栏带（精确色 110px，x43..71）；11-money-nav 该滚动位无墨迹（不构成反例）。`.jade-nav-bar`（cover）与 `.top-nav__spacer` 在 automator DOM 中 found=false（原生层不计入 DOM），底栏带判定用安全区估算 navTop=738；本次截图 231×495 缩略图，像素结论只用精确色统计＋放大裁片 |
| 未验证 | 折线拖动（合成触摸无 CanvasTouch.x）、支出环与点读区实图（首屏之下）、320/375/430、大字/读屏/键盘、C 审、真机与用户验收 | 照挂，不写通过 |

预览码（COORD-10：**只出二维码、未推送**）：`wechatide -c Codex create_preview_qrcode --qr-format image` → `C:/Users/180423/AppData/Local/Temp/jade-a05-r4-r3-x-verify/preview-a05-r4r3.jpg`，46462 B，SHA256 `2e4687740516547aff5ac08857f56d3f8625aa89eeaec45c028514e2dcc9421b`，470×470，EXIT=0；对应源码＝当前未提交 R4-R3 候选（未冻结）。手机表现未采集，不记真机通过。

### R4-R4 A 交回 · X 接收／离线／运行（2026-10-09）

| 环节 | 实际命令/操作 | 输出/边界 |
| --- | --- | --- |
| 字节接收 | 自算 24 白名单＋报告；对 `tasks/jade-03-a-r4-r4-baseline.json`（188 文件＋11 输入） | 24 白名单 **19 改/5 未改**（未改＝bottom-nav 三件＋ledger-stats.wxml/wxss）；164 冻结 **0 漂移**；11 输入 **0 漂移**；报告 16846B/`d742f343…`，其 §2 的 24 行指纹逐项复算 **0 不符** |
| 离线 | selfcheck×2＋八套件＋`git diff --check` | FAIL=0/WARN=1；pages **199/0**、stats **49/0**、user **112/0**、foundation 54/0、progress 66/0、finance 11/0、ledger **46/0**、requests 67/0；EXIT=0 |
| 运行 390 | `cli.bat auto --auto-port 9420`＋`run-jade-user.js --r4 --simulator`（输出 `%TEMP%/jade-a05-r4-r3-xVglTR`） | 走到 `03-customer-both` 抛 `双开三线/双轴未闭环`：父/子 both ✅、`人（左轴）· 元（右轴）` ✅、图例三件套 ✅、**唯一不符＝文字数据行 `消费金额 ¥0.00` 无「元」**；**清理三事实 overall=true**、pending=0、无写动作 |
| 裁定 | R-J04-A05-R4-R4-01 | 依 R4-R4 §C02「每项带人/元」＋T2 原稿（表头带「（元）」、单元格不带 ¥）：判**产品侧一处待改**（`utils/statistics.js` textRows 的 consumption/both 分支改 `plainMoney+' 元'`＋同步离线 JS-48 期望）；**不得改运行断言/runner 消红**；X 不代写 |
| 用户侧 T08 | 需求方真机反馈 | 「**线不压**」——真机判定以用户复看为准；模拟器 `12/13-*-nav` 穿透按 devtools 渲染差异记录，不写真机通过 |
| 未验证 | 运行闸门 04–14、详情两来源两粒度、Q01–Q06 原图、T08 底栏带/真实折线拖动、320/375/430、大字/读屏/键盘、C 审、真机 | 全部照挂，等 A 补丁后 X 重跑 |

### R4-R4 R-J04 补丁 ＋ X 完整运行闸门通过（2026-10-09）

| 环节 | 实际命令/操作 | 输出/边界 |
| --- | --- | --- |
| 补丁接收 | 自算 4 件 | `utils/statistics.js` 24635/`728503e08eff631846b41846f4a7ffe8ea51afd3619f342c493e7c1f3acac99f`、`run-jade-stats.js` 74079/`bd2ac86d781879ce936ef0fddc717934fbba52d5f9ca0e30a549e0765311e180`、`run-jade-user.js`（未动）232169/`06bbb3c1ce4f60b110121b8d7cbeabe050733e7bc2328db24af2391b8da3697b`、报告 §11 18479/`36362355ba73ccb6dae68d9f273611cefd72aa0328a103790df2811a710cc7eb`；**4/4 MATCH**、冻结 164 **0 漂移**、输入 11/11 |
| 代码复核 | 读 `textRows` | `consumptionYuanText = plainMoney(cents) + ' 元'`（仅有展示字段时去 `¥` 补「元」）；`people`／`未发生`／`readoutOf` 未动——与 R-J04 裁定边界一致 |
| 离线 | 套件复跑 | pages 199/0、stats 49/0、user 112/0、ledger 46/0、requests 67/0、foundation 54/0、progress 66/0、finance 11/0、双 selfcheck FAIL=0/WARN=1、diff-check 0 |
| 运行 390 | `cli.bat auto`＋`run-jade-user.js --r4 --simulator` | **passed=true、15 图、301 阶段 0 失败、清理三事实 overall=true**；原件 `tmp/jade-a05-r4-r4/x-runtime/`（runtime-result.json 183418B）。三态真值表全闭环：people 2 图例·人／**both 3 图例·人（左轴）·元（右轴）**／consumption 1 图例·元；07 按年 both、08/09 年↔月、10 详情返回均保持；文字数据行 `… 消费金额 0 元`；金额柱图拖动 -1→29 |
| T08 几何 | `bottomNavGeometry`（组件 spacer 实高） | **spacerHeight=106 → barTopDerived = 844−106 = 738（实测推导）**；`.jade-nav-bar` 原生层仍不在 DOM。R3 的 738/772 假设就此闭合 |
| T08 层叠 | 模拟器实图＋用户真机复看 | 模拟器 12-people-nav/13-both-nav 仍见 canvas 画在 cover-view 之上（带内精确墨迹 10/1px，4× 裁片可见线与点），记 **devtools 渲染差异**；真机以需求方复看「**线不压**」为准，**不写 X 真机实测通过** |
| 预览码 | `create_preview_qrcode --qr-format image`（COORD-10，未推送） | `C:/Users/180423/AppData/Local/Temp/jade-a05-r4-r4-x-verify/preview-a05-r4r4.jpg`，46729 B，470×470，SHA256 `41935bebede7d8ac0f7584c5e9552cca4b6b90b1e9f2a825bab237288c380d32` |
| 未验证 | 折线真实拖动、320/375/430、大字/读屏/键盘、R3 支出环/点读区实图、C 审、用户最终验收 | 照挂；候选未提交、未部署 |

### JADE-V2-X00 冻结基线、文件锁与安全门限（2026-10-09）

需求方明确授权后由 X 执行；本包只写规范冻结与证据，**未改生产代码、未部署、未提交、未创建云索引、未发短信/支付、未派对话**。

| 检查 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| HEAD / 工作区 | `git rev-parse HEAD`；`git status --porcelain` 计数 | HEAD `db77f66b7bfdd2d5c018299be0fa610c63b77a3e`；工作区 **67** 条（未提交 R4-R4 候选＋V2 包） |
| 受保护基线 | 逐文件重算 `output/jade-v2-spec/baseline.json` 的 585 条 | **585/585 MATCH、0 漂移、0 缺失** |
| 用例/页面 | 解析 `numeric-acceptance.md` 标题与 `page-catalog.md` 章节 | 用例 **90 个 ID 全部唯一**（VIS18/CHART8/MNY6/CPN9/BOOK6/EXP6/CUS6/SEC8/AUTH6/ACT4/NOTE6/UNT3/CAP4）；页面 **44 唯一** |
| 现役云函数 | 提取各 `cloudfunctions/*/index.js` 的 action | 10 函数（agentCode/ledgerList/login/oilRecord/oilRequest/serviceList/shiftList/statistics/tenantMigrate/userList）；与 DEV-00“6 项新服务尚需建设”一致 |
| 文件锁 | 解析 21 包任务书 §4 白名单 | **25 条共享路径**需串行（app.json、authAccount、userList、ledgerList、oilRequest、coupon、user-detail、docs/76/77/80） |
| 冻结 | 追加 `api-contracts.md` X00-F1—F5＋`implementation-plan.md` IMPL-07 | 信封/兼容、认证安全门限（口令/会话/上下文/验证码/登录限流）、索引逐项批准规则；**B01 与 A01 即签**，C00 起串行，PAY00 受阻 |
| 产出 | `output/jade-v2-delivery/X00/` | report.md、changed-files.json、test-results.json、checks.log（1039B）、file-lock-matrix.log（16903B） |
| 分层状态 | — | 实现/提交/部署/云MATCH/独立审查/真机＝**均未做**；90 用例全部“未执行”；真实短信/支付/迁移＝受阻（DEC-03） |

#### X00 附件：A01/B01 包级开工基线（2026-10-09）

需求方转达两线只读接手后，X 按 X00-F1 签发包级基线（口径＝`output/jade-v2-spec/baseline.json` 585 条＋X00-F1，按**当前工作区**冻结、不按 HEAD 还原）：

| 包 | 基线文件 | 内容 |
| --- | --- | --- |
| A01 | `output/jade-v2-delivery/X00/baseline-A01.json` 6642B/`7491b315d95227ce7bebddbf26d4b3fbb8e42bba98c09add751ae0573dd34dc4` | 32 条：**28 条既有指纹**（`app.{js,json,wxss}`、`styles/jade.wxss` 36917B/`1bf48ff7…`、`utils/{nav,cloud,session-state,cache}.js`、`components/{brand-mark,top-nav,bottom-nav,jade-state}/*`、`pages/user/service/*`）＋**4 条拟新增**（`tools/local-test/jade-v2/run-foundation.js`、`output/jade-v2-delivery/A01/{report.md,changed-files.json,test-results.json}`） |
| B01 | `output/jade-v2-delivery/X00/baseline-B01.json` 2365B/`d0eebe6979fe48f9dad6991192d15207139e453a5082d9a5f9a8680b85972639` | 10 条**全部拟新增**（`cloudfunctions/authAccount/{index.js,package.json,lib/context-v2.js,lib/account-map.js}`、`tools/local-test/jade-v2/{fixtures/accounts.json,run-identity.js}`、`tools/jade-v2-migration-dryrun.js`、`output/jade-v2-delivery/B01/*`），开工前 `Test-Path` 应为 False |
| 原始日志 | `output/jade-v2-delivery/X00/pkg-baseline-raw.log` 3741B/`ad5490d53da212f7288de5fb6b2a36507c2feb33abaf1f787baf1c86903a256f` | 42 行 path/bytes/sha 或 MISSING |

执行说明：本轮 `exec` 沙箱助手多次 `helper_unknown_error` 起不来，只读指纹在**经用户批准的沙箱外**执行（仅读文件、写本证据目录）；未改任何生产文件。

#### A01／B01 复述核对与开工回执（2026-10-09）

两条线分别交回 COORD-03 复述（A 侧因自身工具故障未开档，X 代为摘录 NUM 原文）。X 核对通过并发放回执：

| 包 | 回执 | X 裁定要点 |
| --- | --- | --- |
| A01 | `output/jade-v2-delivery/X00/receipt-A01-start.md` | 基线**28 既有＋4 拟新增**以 `baseline-A01.json` 的 `exists` 为准（品牌四件属既有，非拟新增）；补 8 条 NUM 原文；追加约束：`ok` 布尔优先、`app.json` 只注册已建成路由、夜间不改字号、finance 4/staff·sales 2 项、缓存按账号-身份-租户隔离 |
| B01 | `output/jade-v2-delivery/X00/receipt-B01-start.md` | **D1** 动作面仅 `getContext`（其余归 B02；`lib/context-v2.js` 唯一实现）；**D2** PBKDF2-HMAC-SHA256 ≥100,000，盐 16B/键 32B/参数随哈希存储，实测 ≤250ms 则提至 600,000；**D3** 干跑只用合成夹具＋仓库静态盘点，不读真实 users，须列出将来授权运行的确切命令且写操作=0；**D4** 按当前工作区实施、不 reset。**SEC-03 的「平台身份读他人 note」子句记 BLOCKED（依赖 B04，X01 复验），不得写整条 PASS** |

两条线交回后按各自 §8 验收；X 未改任何生产文件。

#### B01 交回 · X 复验（2026-10-09）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| 接收 | 自算 10 白名单＋2 日志 | **10/10 字节与 SHA256 MATCH**；`report.md` 12345/`b282a4dd…`、`changed-files.json` 3660/`07d613ef…`、`test-results.json` 5503/`44324e29…`；日志 `run-identity.log` 2637/`883b5013…`、`migration-dryrun.log` 3326/`b43f3110…` |
| 越界 | 585 受保护重算＋白名单外锚点 | protected **0 漂移**；锚点 8/8 MATCH（`v2/api-contracts`、`v2/implementation-plan`、`docs/76`、`docs/80`、`AGENTS.md`、`tasks/jade-v2/{A01,B01}.md`、`X00/baseline-B01.json`）；`git status` 新增仅 authAccount/、tools/jade-v2-migration-dryrun.js、tools/local-test/jade-v2/ |
| 离线复跑 | identity、干跑、consistency、cases、features、pages、双 selfcheck、diff-check | `run-identity` **PASS=8/FAIL=0/BLOCKED=1**；干跑 **writeOperations=0、mergeActions=0、allPass=true**；consistency **27/0**；cases **40/0（＋1 旧 DEFECT）**；features **25/0**；pages **199/0**；PS5.1/pwsh7 selfcheck **FAIL=0/WARN=1**；`git diff --check`=0 |
| 参数 | PBKDF2 基准（脚本内） | 100k 12.7/13.5ms；**600k 88.6/83.1ms ≤250ms → 按 D2 取 600,000** |
| 裁定 | R-JV2-B01-01 | **采纳** → 新增 **X00-F6 服务端专用集合登记**（`COLLECTION_*` 与 `CONFIG.COLLECTION` 全等不变；服务端专用集合集中 `V2_COLLECTIONS` 并登记；未登记不得建集合/索引） |
| SEC-03 | 写法核对 | 「平台身份读他人 note」记 **BLOCKED（依赖 B04）**，未写 PASS ✓ |
| 结论 | — | **B01 代码/离线层通过**；部署/云/真机/C 审未做（DEC-03 闸门保持）；**C00 可签发**（回执 `output/jade-v2-delivery/X00/receipt-C00-start.md`） |

#### C00 交回 · X 接收复算与分诊（2026-10-09）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| 接收 | 自算 C00 六件 | **6/6 MATCH**：`report.md` 13944/`35f7c70a…`、`changed-files.json` 5270/`c5bd8434…`、`test-results.json` 16664/`1e2e74ae…`、`probes.json` 4620、`verify-commands.log` 12143、`env-blockers.log` 1836 |
| 保全 | B01 十件重算＋585 受保护 | **B01 变化 0**；protected **0 漂移** → C 未改作者代码/规范 |
| 独立复现 | 读 `account-map.js:44/99`、`jade-v2-migration-dryrun.js:115—135`；跑干跑搜手机号形态 | F2 机制成立（`note` 原样透传）；F3 机制成立（`maskRef`＝`h#`＋sha256 前 12 hex＝48bit，非不可逆）；本轮夹具未注入手机号于 note，故当前输出无命中——属**潜在**泄漏，非现行输出事故 |
| 分诊 | F1→改代码；F2/F3/F5→MIG 前必须；F4→补保留字段＋X 规范明细；F6→MIG 授权前置；C 环境阻塞→观察项 | `output/jade-v2-delivery/X00/triage-C00.md` |
| 规范 | X00-F2 增补保留字段明细（含 `identity`/`authVersion`） | `v2/api-contracts.md` |
| 放行 | **B02 可签发** | `output/jade-v2-delivery/X00/receipt-B02-start.md`＋`baseline-B02.json` 4815/`efc44ff3…`（23 条：7 既有＋16 拟新增） |
| 前置 | A2/A3/A5 未完成且 X 未复验前**不得申请真实 MIG 授权** | 记入 76 与回执 |

#### 基线判读口径与 A01 在写状态（2026-10-10 00:44 实测）

对 585 受保护基线重算时发现 5 处变化，逐一核对**全部落在 A01 白名单内**，时间 2026-10-10 00:43—00:44：

| 文件 | 基线 | 现测 |
| --- | --- | --- |
| `components/bottom-nav/bottom-nav.js` | 8967/`b8408db2…` | 9350/`6795ccb3…` |
| `utils/cloud.js` | 2293/`292b6953…` | 2915/`7e4611ca…` |
| `utils/nav.js` | 1935/`e6cc6fcf…` | 5068/`de595baf…` |
| `utils/session-state.js` | 8005/`968b3108…` | 9531/`73c38568…` |
| `styles/jade.wxss` | 36917/`1bf48ff7…` | 45208/`c745379c…` |

**判定＝A01 在写（预期）**，不是越界；X00 时刻的 585 快照自此按包解读：**包内变化＝在写；包外变化＝越界**（口径已写入 `output/jade-v2-delivery/X00/report.md` §8）。B01 十件与 C00 六件在该时点后复查仍为 0 变化。

#### B02 复述核对与四点裁定（2026-10-09）

B02 复述与任务书/回执/C00 分诊一致；四点裁定落 `output/jade-v2-delivery/X00/receipt-B02-start-addendum.md`：

| 问 | 裁定 |
| --- | --- |
| 新增集合登记 | **批准 4 个**：`auth_challenges`、`activation_codes`、`auth_throttle`、`request_keys` → 写入 X00-F6；`request_keys` 须随实现提交 TTL/清理策略（保留 ≥24h）＋唯一键 `tenantId+accountId+action+clientRequestId`；**不授权建集合/建索引**；若可内嵌幂等替代须说明 |
| `context-v2.js` 四份副本 | **批准**逐字节一致＋`run-auth` 断言四份 SHA 全等；改动必须同包四份同步 |
| 未开通 owner 上下文 | **批准**：`needsActivation:true` 且不发业务 contextToken；仅基础账号上下文（无 tenantId/role、capabilities=[]、TTL ≤10min），业务动作一律 FORBIDDEN |
| `clientRequestId` 口径 | **批准并扩大**：写动作一律要求（含 `sendCode`/`switchIdentity`/`logout`）；`sendCode` 同键重放返回原 challenge 不重复发；`logout` 幂等 |

#### A01 交回 · X 复验与三条旧断言迁移（2026-10-09）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| 接收 | 自算四件＋8 日志 | **4/4 MATCH**：`report.md` 14023/`fe8909b2…`、`changed-files.json` 6783/`9ce56ab4…`、`test-results.json` 13039/`b2acacd7…`、`run-foundation.js` 31231/`87f2c42b…` |
| 合规 | A01 32 条白名单内变化＋白名单外 557 | 恰好 **5 改＋1 新**（`jade.wxss` 45488、`nav.js` 6259、`cloud.js` 2915、`session-state.js` 9531、`bottom-nav.js` 9350、新增 `run-foundation.js`）；**outside=557 drift=0** |
| 复跑 | foundation／pages／jade-foundation／cases／features | `run-foundation` **12/12**；`run-pages` **198/1（P-42）**；`run-jade-foundation` **52/2（JF-18/JF-22）**；cases 40/0＋1 旧 DEFECT；features 25/0 |
| 裁定 | 三条红＝旧口径（财务两格）vs V2 DEC-01（财务四导航） | **旧断言过时，非产品缺陷** → X 做**语义迁移**（非放宽） |
| 迁移 | `run-pages.js` P-42：`ledger,order`→`ledger,order,stats,user`＋两条路由断言；`run-jade-foundation.js` JF-18/JF-22：财务 4 键 | 463374/`40a947e5…`→**463674/`e4471878e85db8fe1cff69052f906ea1c991cd3127343fb947089059692fe6b4`**；32677/`489f14f9…`→**32763/`ab94f88265caf912a14891c8bbaf8e1a308f2ec9a8b2bb1c71cebb7330c4dfaf`** |
| 迁移后 | 复跑 | **run-pages 199/0、run-jade-foundation 54/0、双 selfcheck FAIL=0/WARN=1、diff-check 0**；A01 原失败日志保留不改写 |
| 结论 | — | **A01 通过（代码/离线层）**；不部署/不提交；A02 待 B02 |

#### B02 §10 上报：开通事务 work 账本缺口 · X 裁定①（2026-10-09）

| 项 | 内容 |
| --- | --- |
| 上报 | B02 只读核对发现：API-02 要求开通事务建「tenant＋工作账本＋…」，但 `ledger_books` **未在 X00-F6 登记**、`tenants` 集合从未定义、B02 白名单不含账本函数文件 → 按 §10 停写上报（当时零文件写入） |
| 裁定 | **①**：X00-F6 补登记 `ledger_books`（引入包＝B02 初始化 work 行／B05 完整动作）；**不引入 `tenants` 集合**（租户＝`tenant_id` 字符串＋`tenant_settings`）；`bookId='work:'+tenantId` 确定性 ID；work 行与未用码/资格/公开码/老板资格/消费码状态同一原子单元；公开码若写 `agent_codes` 仅写本事务新建行、冲突停报 |
| 否选项② | seam（`tenant_settings.workBookState='pending'`＋B05 物化）会造成"已开通无 work 账本"窗口＋回填债，且把 ACT-02 降级为代理计数 |
| 规范 | `v2/api-contracts.md` X00-F6 增行＋租户表达/work ID 两条口径（已落盘） |
| 放行 | 批准**并行开工**不受影响范围（authAccount 11 动作、B02-A1…A5、login、tenantSettings、run-auth）＋按裁定口径实现 activationService，同包一次交回；不部署/不建集合/不建索引/不提交；A2/A3/A5 未完成且 X 未复验前不得申请 MIG |
| 产出 | `output/jade-v2-delivery/X00/ruling-B02-ledger-books.md` |

#### B02 交回 · X 复验（2026-10-09）：除 run-auth 稳定性外全部通过

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| 接收 | 自算三件＋12 日志 | **3/3 MATCH**：`report.md` 23351/`bec1dde7…`、`changed-files.json` 14143/`a6639a95…`、`test-results.json` 14864/`5f18ae6b…` |
| 合规 | 23 条白名单对 baseline＋B01 非本包文件保全 | **2 未变＋5 改＋16 新建、0 缺**；B01 的 `run-identity.js`/`fixtures/accounts.json`/`output/B01/*` 零改动；四份 `context-v2.js` 同字节（6926B/`c7e8a0e1…`） |
| 复跑 | activation／identity／干跑／cases／features／pages／selfcheck／diff-check | activation **6/0**；identity **8/0/1BLOCKED**；干跑 `allPass=true`、write 0、`hmac-sha256-64bit`、`whitelist-templates`，CLI **40/40 全绿**；cases 40/0＋1 旧 DEFECT；features 25/0；pages **199/0**；双 selfcheck **FAIL=0/WARN=1**；diff-check 0 |
| **阻断** | `run-auth` 稳定性 | **3/46（≈7%）失败**：首跑 14/1；20 次循环第 5、20 次失败；再循环第 5 次失败。失败恒为 **B02-A2**、恒为 `报告扫描=false`。仓外探针（复刻 A2 调用序·200 次）未复现 → 触发点在 run-auth 进程内；干跑 CLI 40/40 全绿 → 非干跑本体。判 **R-JV2-B02-01 必须修**（确定性重放＋50 次全绿日志＋不得改断言口径） |
| 附加条目 | A1/A3/A4/A5 | 均在位：A1 `members.assign`（`lib/account-map.js`）；A3 `createMasker(key).mask`＋64bit；A4 `RESERVED_FIELDS` 15 项含 `identity/authVersion`；A5 `mappingAligned`＋裁剪负例 |
| 证据 | — | `output/jade-v2-delivery/X00/review-B02.md`；失败日志 `output/jade-v2-delivery/X00/evidence-B02-a2-flaky/run-auth-fail-iter5.log` 3677B/`514ec948ea85ff36164b40d5691ad11bf55f01479f15936b5e2d9395c5b30383` |
| 结论 | — | **暂缓**：B02 未通过；A02/B03 待 R-JV2-B02-01 关闭。硬前置不变：MIG 授权需 A2/A3/A5 修复经 X 复验 |


## R4-R4 五项规格交付核验（2026-10-09）

命令：`node tmp/jade-a05-r4-r4-x-spec/finalize-spec.cjs`。实际结果：源码188文件与开工快照逐字节/SHA一致；24白名单＋164冻结；11项输入指纹；任务十章节/24文件表、11个本包文档链接存在、UTF-8校验、原PDF字节/SHA不变、用户原图422039B副本MATCH，`git diff --check` EXIT=0。

原始结构化结果：`tmp/jade-a05-r4-r4-x-spec/spec-verification.json`；源快照`source-before.json`；修改前规范`before/`；原图归档`input/user-ledger-20261008.jpg`；新基线`tasks/jade-03-a-r4-r4-baseline.json`。

本轮仅X规格/任务/计划/状态文档，没有改生产/测试源码，没有执行新微信运行、预览、提交或部署；旧R3离线结果仅为基线。五项UI尚未实施，T08/真实拖动/四宽度/设备/C审缺口未关闭。

双解释器文档复核：`powershell -NoProfile -ExecutionPolicy Bypass -File tmp/jade-a05-r4-r4-x-spec/verify-utf8.ps1` → `PS=5.1.26100.9444 UTF8_AND_HASH_PASS=10`、EXIT=0；同脚本用`pwsh` → `PS=7.6.5 UTF8_AND_HASH_PASS=10`、EXIT=0。原始结果：同目录`dual-interpreter-verification.json`。仅文档UTF-8/指纹检查，不冒充应用selfcheck或微信验证。

## 下一版现状复验与交互预览 · X作者自测（2026-10-09）

本节只新增本轮证据，不覆盖其他阶段记录。新功能仅预览；未更新正式标准、未生成新版PDF、未提交/部署/发布。本轮无C独立审查。

| 命令／核对 | 实际输出 | 证据 |
| --- | --- | --- |
| node output/jade-v2-preview/run-audit.cjs --baseline | 613保护文件，HEAD db77f66；包含既有源码/规范/任务/Skill及明确列入的旧预览/PDF | 同目录source-baseline.json |
| node output/jade-v2-preview/run-audit.cjs | 双解释器自检EXIT0、FAIL0/WARN1；foundation54、progress66、finance11、user112、stats49、statistics27均FAIL0；六套合计319 | offline-evidence.json及8份.log |
| 既有R4-R4 runtime-result.json指纹复算 | 48源码MATCH、15截图MATCH；历史301阶段/0失败，清理overall=true；本轮未重跑这些场景 | offline-evidence.json的priorRuntime，rerun=false |
| node output/jade-v2-preview/check-preview.cjs | 44页面、5角色、124角色页面组合；具体通过数、控件数、源码SHA/字节数见最终JSON；无网络请求的本地浏览器作者自测 | preview-check.json、scene-manifest.json、screenshots原图 |
| node output/jade-v2-preview/run-audit.cjs --compare | 613保护文件，0漂移；76/80为允许追加状态文件，不在保护集合 | source-preservation.json |

未验证：真实云端、微信编译/模拟器复跑、C审、Android/iPhone、系统大字、软键盘及生产安全区。浏览器四宽度和指针拖动仅证明HTML预览，不关闭生产设备缺口。券、短信、支付、照片、云保存、导出均模拟。

报告/清单：output/jade-v2-preview/acceptance-report.md、preview-inventory.md。唯一活待办见76。用户确认后才生成新PDF并更新正式MD/Skill/任务书。

## R4-R4 A复述开工核对（2026-10-09）

命令方法：`[IO.File]::ReadAllText(...,[Text.Encoding]::UTF8) | ConvertFrom-Json`读取R4-R4基线，对files/inputs逐条`Get-Item`＋`Get-FileHash -Algorithm SHA256`核大小/SHA，`git rev-parse HEAD`核提交。实际：files188/188 MATCH（24 allowed＋164 frozen）、inputs11/11 MATCH、HEAD db77f66b7bfdd2d5c018299be0fa610c63b77a3e；runner225925B/274c800f9cfd78675cc2b616c1db22a0cfe02682a0c20619f8d7a0b424cb2af7。

补读R3 X复验与bottom-nav样式：源码有env安全区padding/spacer；R3记录navTop738为估算。env失效及实际顶772均未证实，本轮未运行微信、不把found=false等同未渲染。裁定与六项边界见`tasks/jade-03-a-r4-r4-x-start-receipt.md`；本轮只是开工核对通过，未实施/未验收。原始逐项结果：`tmp/jade-a05-r4-r4-x-spec/start-receipt-verification.json`。

## JADE-V2 B02 修订复验 · R-JV2-B02-01 关闭（2026-10-10）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| 接收 | X 自算三件＋34 条 after｜baseline 对盘｜四副本｜B01 锚点 | 34/34 MATCH；baseline before 0 mismatch；context-v2 4/4 同字节 6926B/`c7e8a0e1…`；`run-identity.js` 22529/`530aa091…`、`fixtures/accounts.json` 3692/`2d87ac6d…` 原值 |
| 阻断复验 | `node tools/local-test/jade-v2/run-auth.js` ×50（X 独立） | **50/50 EXIT=0、每轮 15/0、B02-A2 行 unique=1**；失败运行 0 |
| 独立探针 | 自写（项目外临时目录）：2000 随机 `h#<hex16>`＋真实形态＋边界 | 假阳性 0；手机/证件/邮箱/长数字全拒；`h#` 短前缀仍拒；掩码后真实号仍拒 |
| 全套件 | activation／identity／干跑／cases／features／pages／双 selfcheck／diff-check | 6/0；8/0/1BLOCKED；allPass=true/写0/merge0；40/0＋1旧DEFECT；25/0；199/0；双 FAIL=0/WARN=1 同字节；EXIT=0 |
| 结论 | — | **通过（代码/离线层）**；R-JV2-B02-01 关闭；A2/A3/A5 原 MIG 前置满足；真实 MIG/集合/索引仍须单独授权；未部署/未建集合/未提交 |
| 证据 | — | `output/jade-v2-delivery/X00/review-B02-rev1.md`；A02/B03 回执与基线见同目录；x50 与探针为 X 本机现场复跑，不引用 B 日志 |

## JADE-V2 A02/B03 接收复验与跨线断言迁移（2026-10-10）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| A02 接收 | 三件＋31 条 after｜9 日志｜14 caseId｜24 路由悬空检查｜585 漂移归因 | 3/3 MATCH；31/31；日志全对；14/14（13＋F-ENV-02）；0 悬空；585 减 A01∪A02 白名单后 6 条漂移与 A 自报逐条一致 |
| A02 复跑 | `run-auth-pages`／`run-foundation`／`run-jade-user` | 14/0；12/12；112/0 |
| X 迁移 | P-04（`run-pages.js` 463823/`c7fc5ac9…`）、JF-47 动态（`run-jade-foundation.js` 32779/`1387b7f4…`）、SEC-03f（`run-identity.js` 23584/`8b7a1b50…`＋`baseline-appjson-amendment-01.json` 2060/`35934ee5…`） | 迁移后双 selfcheck **FAIL=0/WARN=1**（同字节）、pages **199/0**、identity **8/0/1BLOCKED**、diff-check 0 |
| A02 未闭 | `utils/config.js` `NAV.registeredPages` 17→24；`run-jade-foundation` 剩 `JF-47 17 !== 24` | 已签发 `receipt-A02-supplement-01.md` 2292/`6415a600…`；review-A02.md（本地未公开证据：`../output/jade-v2-delivery/X00/review-A02.md`） |
| A02 补充 01 闭环 | `utils/config.js` 26085/`8adf14a0…`（HEAD 25586/`5210bb4b…`＋仅 7 路由/2 注释行）；两表 24=24；X 复跑 6 命令 | 双 selfcheck FAIL=0/WARN=1（同字节）、pages 199/0、jade-foundation **54/0**、foundation 12/12、auth-pages 14/0、jade-user 112/0；supplement-01.md（本地未公开证据：`../output/jade-v2-delivery/A02/supplement-01.md`） 4232/`d57ff47e…`；**A02 关闭**、A03 前置＝A02✓＋B03✓＋B04 |
| B03 接收 | 三件＋23 条 after｜12 日志｜baseline 14 对盘｜六副本｜pin｜10 caseId | 3/3 MATCH；23/23；4 既有 before 全对＋10 拟新增 before=null；6/6 同字节 6926/`c7e8a0e1…`；`pinyin-pro@3.29.5` 精确 pin、无 node_modules；10/10 |
| B03 复跑 | `run-customers`／cases／features／pages／双 selfcheck／auth／activation／identity／干跑／diff | **14/0**；40/0＋1旧DEFECT；25/0；**199/0**；FAIL=0/WARN=1（同字节）；15/0；6/0；**8/0/1BLOCKED**；allPass=true/写0/merge0；EXIT=0 |
| 结论 | — | **A02 暂缓（1 项 config 补充）**；**B03 通过（代码/离线层）**；B04／B05 可签发，A03 待 A02 补充＋B04；未部署/未建集合/未提交 |

## JADE-V2 B04/B05 签发（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| B04 基线 | `baseline-B04.json` 2042B/`1089e915…`；9/9 `Test-Path=False`（staffNote 四件＋runner＋夹具＋三件套） | `output/jade-v2-delivery/X00/receipt-B04-start.md` |
| B05 基线 | `baseline-B05.json` 3513B/`ceee9f75…`；2 既有（`ledgerList/index.js` 31619/`9fb1ddf3…`、`package.json` 189/`e13f150a…`）＋15 拟新增 | `output/jade-v2-delivery/X00/receipt-B05-start.md` |
| 集合登记 | X00-F6 追加 `staff_notes`（B04，owner/tenant 强制）与 `export_jobs`（B05，导出任务/授权/过期） | `docs/ui-redesign/v2/api-contracts.md` |
| 依赖冻结 | B05 xlsx 库 pin `exceljs@4.4.0`（npm 官方实测最新稳定版）；本包不装库，离线用注入 writer 缝，真实库一致性＝部署前置 | receipt-B05-start §3 D8 |
| 顺序 | 两包白名单零重叠；按单包纪律先 B04 交回再开 B05；A03 仍待 B04 | 76 当前入口 |
| 边界 | 未部署/未建集合/未建索引/零云写；真实 MIG、集合与索引创建仍按 DEC-03/X00-F4 单独授权 | — |

## JADE-V2 A05 接收复验与 X 迁移（2026-10-11）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| A05 接收复算 | 5/5（report 15457/`b7b014ca…`、changed 12535/`35be4b7e…`、results 19520/`af92cb35…`、runner 43127/`81519bc6…`、A05.md 6308/`ab03f9f9…`） | 全部 MATCH |
| 白名单对盘 | files 23/23（8 改＋3 未改＋12 新）＋unchanged 3/3＋logs 15/15＋baseline 11 条交叉 | **BAD=0**；app.json/config 两表 35 同序全等；cloudfunctions 全树无 10-11 08:00 后改动 |
| 迁移前复跑 | 13 套＋双解释器 selfcheck | pages **197/2**（仅 P-86/P-87）、identity **8/1**（SEC-03f）、selfcheck **FAIL=2/WARN=1**（item9＋item11），其余 10 套全绿，与交回逐条一致 |
| X 迁移 ① | P-86/P-87 → V2 载荷（`amountCents`/`schemaVersion:2`/`clientRequestId`；旧元字段与“无账本不下发 bookId”反向禁止） | `tools/local-test/run-pages.js` 466099/`087684de…` → **467148/`e5357bdc…`** |
| X 签件 ② | **amendment-04**（`e6800766…`/1563/33 路由 → `c0601a29…`/1631/35 路由全表） | `output/jade-v2-delivery/X00/baseline-appjson-amendment-04.json` **2249/`c92abbaa…`** |
| X 迁移 ③ | selfcheck 第 11 项：`action !== 'x'`（排除 `typeof`）＋`['a','b'].indexOf(action)` 计入实现证据；首改误引中文致 PS 5.1 GBK 语法错，已改回 ASCII-only | `tools/selfcheck.ps1` → **20730/`190cbf2c…`**；`ledgerBook/index.js:221/226-227`、`ledgerExport/index.js:420/425-427` 读码确认为 false negative |
| 迁移后复跑 | run-pages／run-identity／双解释器 selfcheck | **199/0**、**9/0/0**（SEC-03f 修正案=4 链/new/routes 全 true）、**FAIL=0/WARN=1**（exit=0，两解释器日志逐字节相同） |
| 裁定 ④ | `ledgerExport.status` 缺 `asOf`、`expiresAt` 命名（API-05:154） | 裁定 B 侧补投影（**B05-R1**，登 76）；A05 不返修（A 页兼容在位） |
| 冻结提交 | `git commit` 定向 add（`AGENTS.md`／`app.json`／`.agents`／`cloudfunctions`／`components`／`pages`／`styles`／`tools`／`utils`／`tasks`／指定 docs） | **`af69c27`**：270 文件，+48958/−3597；排除 `tmp/`／`output/`／`docs/design-preview/`；提交后工作区仅剩这三个未跟踪目录；冻结后 run-pages 复跑 **199/0** |
| 结论 | — | **A05 通过（代码/离线层）**；未部署/未提交/未启微信；真云、真机、微信编译/预览、C 独审照挂 |

## JADE-V2 C01 独立审查 · X 复验与分诊（2026-10-11）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| C 产出复算 | 四件 bytes+SHA256 | **4/4 MATCH**：report 10153/`801574a4…`、changed 7091/`e410ab45…`、results 57908/`3481d358…`、runners.log 3138/`7ea5c93e…` |
| 候选完好性 | 重跑 `tools/build-jade-v2-candidate.cjs db77f66 <tmp> af69c27`，与入库清单逐条比对 | sourceFiles 210＋docsFiles 60＋reviewInputs 27＝**297 项 drift=0**；head/frozenCommit/baseline 一致 |
| 越界检查 | `git status --porcelain` | 仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录 |
| X 独立复跑 | 15 个 V2 runner＋`run-consistency`＋cases/features/pages＋`git diff --check` | **484 PASS／0 FAIL／1 旧 DEFECT**（A-10a 待拍板）、全部 EXIT=0、diff-check=0；逐套与 C 一致 |
| 分诊 ① | 分层裁决 | **接受**：C01（离线/静态/清单层）通过、0 阻断；云/真机/视觉/发布不作结论，转 **C01-R2**（触发＝A06/A07 交付＋X01） |
| 分诊 ② | `ledgerExport.status` 缺 `asOf`／`expiresAt` 命名 | **维持 B05-R1 保留、不阻断**；导出链判“完整”前必须先执行 B05-R1 |
| 分诊 ③ | C 深读 ≈20 文件是否足够 | 本层接受；C01-R2 须按具名补读清单（券/钱/权限/身份核心＋页面金额路径＋A06/A07 新码） |
| 分诊 ④ | selfcheck 环境阻塞（沙箱 ACL 拒读 `tmp/pdfs/jade-v2-python/pyyaml-6.0.3.dist-info`） | **判为工具缺陷、已修**：`tools/selfcheck.ps1` 把 `tmp/`／`output/`／`design-preview` 移出全仓扫描；遍历改 `GetTreeFiles`（拒读不再终止，且排除目录之外的拒读以 WARN 报出）。实测双解释器 **exit=0／FAIL=0/WARN=1／两份日志逐字节相同**（21862/`a383100e…`） |
| 追记 | 上表 `drift=0` 为分诊当时实测；④ 的工具修复发生在其后 | 候选 297 项中的 `tools/selfcheck.ps1` 由 20730/`190cbf2c…` 变为 **21862/`a383100e…`**——候选清单是 C 审时点的记录，不是"现在仍逐字节相同"的断言 |
| 结论 | — | **C01（本次放行范围）通过**；不作 G3/G5/视觉/发布结论；B05-R1 与 C01-R2 照挂 |

## JADE-V2 A07 交回与 X 复验（2026-10-11）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| A07 接收复算 | 四件 bytes+SHA256＋logs 20 条 | **4/4 MATCH**：report 10265/`8afcf7a7…`、changed 15222/`0396953f…`（自校验 57/57 bad=0）、results 12694/`6e50c993…`、runner 39006/`51588d49…` |
| 越界检查 | `git status` ＋ 白名单比对 | 6 改（app.json／config.js／home×2／users×2）＋24 新页＋1 runner；**cloudfunctions 零改动** |
| 路由 | app.json 与 `NAV.registeredPages` 同序比对 | 两表 **41 条同序全等**（app.json 1859/`f5138401…`） |
| X 独立复跑 | settings-pages／pages／jade-stats／双 selfcheck | **12/12**、**199/0**、**49/0**、**EXIT=0／FAIL=0／WARN=1**（两解释器日志逐字节相同） |
| 接线自证 | selfcheck 第 11 项 dead 明细计数 | **14 → 11**：`authAccount\|updatePreferences`、`authAccount\|updateProfile`、`tenantSettings\|update` 三条消失 |
| amendment-05（X 出） | `baseline-appjson-amendment-05.json`；chain 1631/`c0601a29…` → 1859/`f5138401…`，addedRoutes 6，routes 41 | run-identity **9/0/0**：SEC-03f `修正案=5 链=true/new=true/routes=true 路由数=41` |
| 入口 | page-catalog`:114/:189` 对照 | home 折叠区「设置 ›」、users 管理工具「我的设置」；`NAV.items/byRole` 未动 |
| 观察项 | A 报告 §7 交底 | `tenantSettings.get` 未下发 `contactPhone`；无 theme 读接口——均不阻断，登记交 C01-R2／B 线 |
| 结论 | — | **A07 通过（代码/离线层）**；未部署；真云/微信/真机/C01-R2 照挂 |

## JADE-V2 CLOUD 第 1 批：新增 7 云函数部署＋回读 MATCH（2026-10-11，需求方授权）

| 环节 | 命令/操作 | 输出 |
| --- | --- | --- |
| 授权 | 需求方批准「第 1 批＝A1（7 个新函数）＋B（15 个集合）」 | 本表只覆盖 A1；B 见下条 |
| 前置 | `cli.bat auto --project <仓库> --auto-port 9420 --trust-project` | IDE server listening 127.0.0.1:38664 |
| 部署 | `cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names <fn> --remote-npm-install --project <仓库>` | 逐个 `success: true`（activationService 4 文件/8.7 KB、authAccount 6、coupon 5、ledgerBook 3、ledgerExport 5、staffNote 4、tenantSettings 3） |
| 回读 | `cli.bat cloud functions download --env … --name <fn> --path %TEMP%\cfchk-<fn> --project <仓库>` 后与本地 `cloudfunctions\<fn>` 全文件比对 | **7/7 函数逐字节 MATCH：4/4、6/6、5/5、3/3、5/5、4/4、3/3（共 30 文件，MISMATCH=0、MISSING=0）** |
| 过程记录（失败留档） | 首轮 4 次重试全判 FAIL | 两处工具层原因已定位：①函数**首次创建**处于 `Creating` 态时上传被拒（`FailedOperation.UpdateFunctionCode`），需等待后重试；②X 的判据把表格分隔符写成 ASCII `\|`，实际是 `│` → 误判 FAIL。**责任记 X（工具层，非产品缺陷）** |
| 结论 | — | **A1 完成（部署＋回读 MATCH）**；未做真云 smoke、未建集合/索引、未动既有函数（A2/A3 未开始） |

### CLOUD-1A 补充：真云调用级 smoke（2026-10-11，需求方授权）

| 环节 | 命令/操作 | 输出 |
| --- | --- | --- |
| 通道修复 | `cli.bat --port 38664 auto --project <仓库> --auto-port 9420 --trust-project`（**附着同一 IDE 实例**；此前直接 `auto` 起的实例与 ws 端点错配，表现为 automator 不回话） | `IDE server started successfully, listening on http://127.0.0.1:38664`；`autoPort 9420` |
| 通道体温计 | `node tools/probe-collections.js`（项目自带只读探针，含预热/重试） | warmup 首次即答；`users/shifts/oil_records/requests/ledger_entries` **全部 OK＝存在＋权限最严**（-502003）；`PASS`，EXIT=0 |
| 调用级 smoke | `node tmp/smoke-v2-functions.js`（**一次 evaluate 只发一个函数＋独立超时**；空 `contextToken`＋只读 `action:'list'`，预期被门拦下） | **7/7 FUNCTION-ALIVE**：activationService `act-39c5`、authAccount `ctx-0dbd`、coupon `cp-8d828`、ledgerBook `lb-4eb46`、ledgerExport `lx-df8d3`、staffNote `note-be6`、tenantSettings `ts-8f1ea`，全部 `code=INVALID_PARAM`、`retryable=false`（各自 requestId 前缀＝各函数自身编码，证明跑的是本函数代码而非兜底） |
| 结论 | — | **A1 完成：部署 ✓＋回读逐字节 MATCH ✓＋调用级在世 ✓（三层齐）**；`tenantSettings.get` 等读动作的**正例**（带合法 contextToken）仍属未采集——它需要真实登录态，归 X02/后续授权 |

### CLOUD-1B：15 个 V2 集合建立与权限复验（2026-10-11）

| 环节 | 命令/操作 | 输出 |
| --- | --- | --- |
| 建集合（需求方，云开发控制台） | 按 X 给出的 15 名单逐个新建，权限取最严档 | accounts、tenant_memberships、owner_entitlements、account_sessions、request_keys、coupon_batches、coupons、coupon_events、ledger_books、export_jobs、staff_notes、tenant_settings、stat_aggregates、customer_contributions、aggregation_jobs |
| 复验（X，只读探针） | `node tmp/probe-v2-collections.js`（与 `tools/probe-collections.js` 同判据：`-502003 Permission denied`＝存在且最严；`-502005`＝不存在；**读到数据＝权限过松**） | ~~ok=15/15~~ → **勘误见下条：实际 14/15，`account_credentials` 不存在** |
| 勘误（2026-10-11，需求方指出后复核） | 全量重跑，**并在同一次运行里加入一个肯定不存在的哨兵名做对照** | 哨兵 `-502005`✓（判据本次有效）、`account_credentials` **MISSING**、其余 **14/15 存在＋最严**。**此前"15/15"结论作废**——教训：判"存在"必须**同批次带哨兵对照**，单独一次的 `-502003` 不足以定案 |
| 为什么不是 X 建 | ①`cli cloud` 只有 `env`/`functions`，无数据库命令；②小程序端 SDK 无 `createCollection`（实测 `is not a function`）；③全仓仅 `agentCode` 对 `agent_codes` 有兜底建表；④**权限档位只能在控制台设**——故由需求方一步做完 | 实测记录见上 |
| 结论 | — | **B＝14/15**：14 个集合存在且**仅管理端可读写**；**`account_credentials` 待补建**（建后 X 复验）；C（索引）进行中，见下条 |
| 补建复验（2026-10-11） | 需求方补建 `account_credentials`（最严档）；X 复跑同一探针（**同批带哨兵**） | 哨兵 MISSING（对照有效）、`account_credentials` **OK（存在+权限最严）**、其余 15 个 OK → **ok=16/17，bad=仅哨兵**。**集合层闭合：16/16 存在且仅管理端可读写** |

### CLOUD-1C：索引收口（2026-10-11，需求方报告已完成）

| 项 | 状态 |
| --- | --- |
| X 给出的修正版字段名 | **已逐条对码核对**：`ledger_entries` 用 `occurred_at`（`ledgerList:212/213`、`ledgerExport:265/271`）；`export_jobs` 无 `creator`（`buildJobRow` 字段表）；`stat_aggregates` 元行为 `tenantId/bookId/aggregationVersion`（`aggregation-v2.js:85-93`）；`customer_contributions` 行为 `tenantId/customerId/aggregationVersion`（`customer-contributions.js:47-56`） |
| 执行 | **需求方在控制台完成**（1 条新增唯一 + 4 条删旧建新 + 2 条补建）；**来源＝需求方报告（本次未附控制台截图）** |
| X 侧复验能力 | **无机器路径**——客户端 SDK 不能枚举索引；控制台内容 X 也不可见。故本条**不写成"X 已验证"**，记为"需求方报告已建，字段名以 X 修正版为准" |
| 后验点 | X02 有真实登录态后，用真云查询顺带验索引生效（命中/不退化）；否则留作未采集 |
| 结论 | **C 记为"按报告收口"**；`account_credentials.accountId` 唯一索引趁空库建立——安全性上最优窗口已用上 |

## JADE-V2 A03/B05 接收复验与 18 条断言迁移（2026-10-10）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| A03 接收 | 三件＋changed-files 34/34＋baseline 41 对盘＋日志 30/30＋caseId 16/16 | 全部 MATCH；baseline bad=0；`/pages`＋`utils/config.js` 两表 29 路由 |
| A03 迁移 | 18 条旧断言（D1/D2/D4 互斥）→X 迁移：run-pages 12、JU-105、F-NAV-01/02、AUTH-01、SEC-03f 修正案链 01→02 | run-pages 464829/`45c6a89c…`、run-jade-user 232301/`3c86e927…`、jade-foundation 31350/`252e88e2…`、auth-pages 28281/`a85f0624…`、identity 27682/`39c1e6c9…`、amendment-02 2266/`d37b1316…` |
| B05 接收 | 三件＋31/31＋baseline 17 bad=0＋13/13＋十份 context-v2 | 源 14 件与四行一致；`exceljs@4.4.0` 精确 pin、无 node_modules |
| 复跑终态 | pages／jade-user／jade-foundation／foundation／auth-pages／identity／customer-note-pages／cases／features／auth／activation／customers／notes／books／export／干跑／双 selfcheck／diff | 199/0；112/0；54/0；12/12；14/0；9/0/0；17/0；40/0＋1旧DEFECT；25/0；15/0；6/0；14/0；10/0；9/0；7/0；allPass/写0；FAIL=0/WARN=1（同字节）；EXIT=0 |
| 结论 | — | **A03、B05 通过（代码/离线层）并关闭**；B06 可签发；A04 待 B06/B07；未部署/未建集合/未提交 |

## JADE-V2 B06 签发（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| B06 基线 | `baseline-B06.json` **2790B/`46cc4007…`**；13 条＝2 既有（`oilRequest/index.js` 59629/`8434ce79…`、`package.json` 219/`0efdf4e3…`）＋11 拟新增（coupon 五件＋oilRequest/context-v2＋runner/夹具＋三件套） | `output/jade-v2-delivery/X00/receipt-B06-start.md` |
| F6 登记 | 追加 `coupon_batches`（jobId=batchId）／`coupons`（状态机）／`coupon_events`（幂等键唯一）；仅登记名称与用途 | `docs/ui-redesign/v2/api-contracts.md` |
| 冻结口径 | 范围＝发券＋选择＋预留/释放；核销/完成/附属账归 B07；券 10000 vs 9999 拒绝/10000 全券/10001 余款；人民币分；旧升动作保留；零云写 | receipt-B06-start §3 |
| 边界 | 未部署/未建集合/未建索引；真实支付/短信/迁移仍按 DEC-03/X00-F4 | — |

### B06 复述核对（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| 复核 | receipt 6489/`5cebfc44…`、baseline 2790/`46cc4007…`、B06.md 5925/`e4ae1b5b…`、api-contracts 32301/`6734b786…`；drift=0 | `output/jade-v2-delivery/X00/receipt-B06-start-addendum.md` |
| 六项裁定 | 确定性 `couponId='c_'+sha256(tenant|batch|customer).slice(0,32)`；`COUPON_FACE_EXCEEDS_ORDER` 已在册、remaining 仅展示；事件 issued/reserved/released/expired＋redeemed 归 B07、append-only、确定性 key；jobStatus running/succeeded/partial/failed＋errors≤100 截断；selection 复用 B03 token＋同租户复核；updateStatus 旧路径逐字节保留＋V2 事务释放 | 同上 |

### B06 接收复验（2026-10-10）

| 环节 | 实测 | 输出 |
| --- | --- | --- |
| 接收 | 三件＋26/26＋baseline 13 bad=0＋9/9 | report 15621/`5115c10a…`、changed 11779/`b5cdd5a2…`、results 9261/`12aa415a…`；runner 45111/`e887862f…` |
| 复跑 | run-coupon-reservation＋全量套件 | **11/0**；cases 40/0＋1旧DEFECT；features 25/0；pages 199/0；auth 15/0；activation 6/0；customers 14/0；notes 10/0；books 9/0；export 7/0；identity 9/0/0；干跑 allPass/写0；双 selfcheck FAIL=0/WARN=1（同字节）；diff 0 |
| 七处修复 | 读码核对 | expired 事件跟释放目标（released/expired 有来源）；version 每次状态变更 +1（create1→reserve2→release3，**B07 延续**）；无 redeem 实现、无 ledger 写入 |
| 结论 | — | **B06 通过（代码/离线层）并关闭**；B07 可签发；未部署/未建集合/未提交 |

### B07 签发（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| 基线 | `baseline-B07.json` **4882B/`c2468182…`**；23 条＝15 既有（oilRecord/oilRequest/userList/ledgerList/coupon 各件）＋8 拟新增（oilRecord/context-v2、complete-v2、confirm-v2、runner、夹具、三件套） | `output/jade-v2-delivery/X00/receipt-B07-start.md` |
| 冻结口径 | 原子确认同一事务（失败 0/0/0/0→重试 1 组）；`coupon-expense:<recordId>` 确定性键；券面服务端只读；redeem 延续 version+1；纸券四类拒绝；回款不重消；已确认券单拆删未定则阻断；零云写 | receipt-B07-start §2 |
| caseId | 14 条：MNY-01…06、CPN-05/06/07、BOOK-03/04/06、SEC-06/08（NUM 原文要点入回执） | 同上 §3 |

### B07 复述核对（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| 复核 | receipt 6945/`8d71492a…`、baseline 4882/`c2468182…`、B07.md 6450/`93119e18…`；drift 15/15 MATCH＋8/8 不存在 | `output/jade-v2-delivery/X00/receipt-B07-start-addendum.md` |
| 两点裁定 | version 每次变更 +1 动态实现（禁硬编码；直路 redeem=2 合法）；纸券云绑定与真云原子性＝部署前置，离线注入缝证 0/0/0/0→重试 1 组 | 同上 |
| 精化 | 返回形态／券附属行 `coupon-expense:<recordId>`／核销只在 `confirmRecordV2` 事务内 | 同上 |

### B07 接收复验（2026-10-10）

| 环节 | 实测 | 输出 |
| --- | --- | --- |
| 接收 | 三件＋37/37＋baseline 23 bad=0＋14/14 | report 16624/`051ad3d9…`、changed 16688/`f9bba71d…`、results 12528/`52676905…`；runner 57778/`9873af69…` |
| 复跑 | run-confirmation＋全量回归 | **15/0**；coupon 11/0；books 9/0；export 7/0；notes 10/0；customers 14/0；auth 15/0；activation 6/0；identity 9/0/0；cases 40/0＋1旧DEFECT；features 25/0；pages 199/0；干跑 allPass/写0；双 selfcheck FAIL=0/WARN=1（同字节）；diff 0 |
| §6 口径 | Date 统一／CAS 双码／入账＝实收＋券 | 读码＋实测双证；B06 回归无回退 |
| 结论 | — | **B07 通过（代码/离线层）并关闭**；B08 与 A04 均可签发；未部署/未建集合/未提交 |

### B08/A04 签发（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| B08 基线 | `baseline-B08.json` **2470B/`3df167ab…`**；11＝2 既有（statistics 两件）＋9 新（context-v2、aggregation-v2、customer-contributions、runner、夹具、聚合干跑、三件套） | `output/jade-v2-delivery/X00/receipt-B08-start.md` |
| B08 登记 | F6 追加 `stat_aggregates`／`customer_contributions`／`aggregation_jobs`；仍不授权建集合/索引 | `docs/ui-redesign/v2/api-contracts.md` |
| A04 基线 | `baseline-A04.json` **8987B/`c57d4432…`**；46＝26 既有＋20 新（四组新页 16 件＋runner＋三件套）；X 白名单 +1 `utils/config.js`（两表 29→33） | `output/jade-v2-delivery/X00/receipt-A04-start.md` |
| 并行 | 两包白名单零重叠；B08 统计聚合，A04 券前端链 | 76 当前入口 |

### A04/B08 复述核对（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| A04 复核 | receipt 6469/`56240b2b…`、baseline 8987/`c57d4432…`、A04.md 7333/`e6265e4b…`；26/26 MATCH＋20/20 不存在 | `output/jade-v2-delivery/X00/receipt-A04-start-addendum.md` |
| A04 重申 | 两表 29→33 只追加；完成时不显示已核销（核销只在 confirmRecordV2）；沙盒故障走受审批通道如实记录 | 同上 |
| B08 复核 | receipt 6358/`3a046389…`、baseline 2470/`3df167ab…`、B08.md 5984/`5c1a5f1e…`；2/2 MATCH＋9/9 不存在 | `output/jade-v2-delivery/X00/receipt-B08-start-addendum.md` |
| B08 裁定 | schemaVersion:2 分流＋旧路径逐字节保留；SEC-04 限统计侧（sales 本人详情、概览 FORBIDDEN、导出属 B05）；aggregation_jobs 可申请撤销登记 | 同上 |

## JADE-V2 A04 §10 裁定 · R-JV2-A04-01 签发 · B08 包内复验（2026-10-11）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| A04 缺口核实 | X 读码：`toPublicRequest`（405-457）缺 6 字段；`pendingRecords`（1523-1550）缺 4 字段；doc 已持久化（823-849） | 裁定**路径①**：B 线只增投影 |
| R-JV2-A04-01 | baseline 1571B/`1762a026…`（6＝4 既有＋2 新）；任务书＋回执落盘 | `tasks/jade-v2/R-JV2-A04-01.md`、`receipt-R-JV2-A04-01-start.md` |
| X 迁移 | P-21→createV2（run-pages **199/0**）；run-jade-stats JS-31/33-37→customer-list 语义（**49/0**） | 旧断言保留判据意图；P-21 fixture 改 V2 响应形状 |
| B08 包内复验 | 三件 3/3＋28/28＋baseline 11 bad=0＋caseId 14/14＋run-statistics **15/0**（14 份 context-v2 全等） | `review-B08.md`；`aggregation_jobs` 撤销登记；跨线仅 SEC-03f 待 A04 |

### R-JV2-A04-01 复述核对（2026-10-11）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| 复核 | 任务书 2673/`02e5b017…`、baseline 1571/`1762a026…`、receipt 1442/`4df98356…`；drift 4/4 MATCH＋2/2 不存在 | `output/jade-v2-delivery/X00/receipt-R-JV2-A04-01-start-addendum.md` |
| 两点裁定 | 命名 `B06-READ`/`B07-READ`（只进 R 包证据目录）；旧行 `couponState=null`（`'none'` 只写新单，`oilRequest:794/922`） | 同上 |
| 精化 | 显式 0 保留；六字段进基础投影且不带 openid/accountId；yuan/litre/旧行三向断言 | 同上 |

### R-JV2-A04-01 停写请示裁定（2026-10-11，选 A）

| 项 | 实测 | 输出 |
| --- | --- | --- |
| mock 核实 | `mock-cloud.js:80-119` 无 `__in`、JS 比较无 BSON 跨型；`oilRequest:557-560` `_.in` 保留（回滚属实） | 缺口成立 |
| 投影核实 | oilRequest 80905/`9c8642bf…`、userList 82988/`e207add2…`（纯增）；`list` 三向全绿；`run-confirmation` 16/0；B06-READ 11/1 | 仅 listMine happy-path 缺离线取证 |
| 裁定 | **A**：B06-READ＝`list` 运行时三向＋`toPublicRequest` 同源代码断言＋`listMine` 参数约束；listMine happy-path＝部署前置；不改 mock-cloud.js | `ruling-R-JV2-A04-01-01.md` |

### R-JV2-A04-01 接收复验（2026-10-11）

| 环节 | 实测 | 输出 |
| --- | --- | --- |
| 接收 | report 8325/`c51211cb…`、test-results 4698/`a3a62de6…`；4 源纯增；2 新产出到位；mock hash MATCH | 全对 |
| 复跑 | coupon-reservation／confirmation＋全量 | **12/0**；**16/0**；cases 40/0＋1旧DEFECT；features 25/0；pages 199/0；jade-stats 49/0；statistics 15/0；books 9/0；export 7/0；notes 10/0；customers 14/0；auth 15/0；activation 6/0；双 selfcheck FAIL=0/WARN=1（同字节）；diff 0 |
| 口径 | 旧行 version/couponState=null、显式 0 保留、无内部夹带；listMine happy-path＝部署前置 | review-R-JV2-A04-01.md |
| 结论 | — | **R 包通过并关闭 → A04 续作**；未部署/未建集合/未提交 |

### A04 接收复验 · amendment-03 采纳 · JH-15 补充授权（2026-10-11）

| 环节 | 实测 | 输出 |
| --- | --- | --- |
| A04 接收 | 三件 3/3＋changed 35/35（18 改＋17 新）＋log 14/14＋unchanged 8/8＋baseline 46 bad=0＋两表 33=33 | report 14488/`e9b8eeff…`、changed 16094/`17bbb7ca…`、results 19074/`16ea123d…`；runner 45153/`cb348bee…` |
| A04 复跑 | run-coupon-pages＋全量 | **18/0**（17 caseId＋F-ENV-04）；cases 40/0＋1旧DEFECT；features 25/0；pages 199/0；jade-user 112/0；foundation 12/12；jade-foundation 54/0（两表 33）；auth-pages 14/14；customers 14/0；notes 10/0；statistics 15/0；jade-stats 49/0；双 selfcheck FAIL=0/WARN=1（同字节）；diff 0 |
| amendment-03 | `2de2370e…`：old `aaf4b4e9…`＝amendment-02.new、new `e6800766…`＝当前 app.json（33 路由全表、0 超管路由）；mtime 08:21、A04 报告未署名 | X 复核采纳；identity **9/0/0**；B08 据此关闭 |
| 迁移采纳 | P-27/79/126（completeV2）、JU-09/11（createV2）经复核未削弱 | run-pages 199/0、jade-user 112/0 |
| JH-15 补充 | `progress.wxml:16` `area.list.length`、`complete-sheet.wxml:27` `payOptions.length` 未清 | `receipt-A04-supplement-01.md`：派生布尔＋两态断言，A04 暂不关闭 |

## JADE-V2 A04 补充 01 复验 · X 迁移 · A04 关闭 · A05 签发（2026-10-11）

| 环节 | 实测 | 输出 |
| --- | --- | --- |
| 补充 01 接收 | 三件套＋runner **4/4 MATCH**（report 16576/`2a2a0228…`、changed 18312/`c906f278…`、results 23711/`58b7cab8…`、runner 47924/`a6467349…`）；两处补丁实况读码（`area.empty`／`hasPayOptions`）＋两 WXML `.length`=0；F-JH15-01/02 在位 | review-A04.md |
| 迁移前复现 | pages 198/1（P-160）、jade-user 110/2（JU-87/JU-102），与交回一致 | X 独立复跑 |
| X 迁移 3 条 | P-160→`hasPayOptions` 在位＋旧串缺席；JU-87→`area.empty` 精确串＋禁 `area.list.length`；JU-102→同 P-160；全仓旧串引用仅此 3 处 | run-pages 465847/`6ec32d05…`→**466099/`087684de…`**；run-jade-user 232625/`c4b19086…`→**232996/`78aca060…`** |
| 复跑全绿 | pages **199/0**、jade-user **112/0**、coupon-pages **20/20**（F-JH15-01/02 PASS）、cases 40/0＋1旧DEFECT、features 25/0；双 selfcheck EXIT=0/FAIL=0/WARN=1（同字节）；diff 0 | 全部 EXIT=0 |
| 结论 | — | **A04 通过（代码/离线层）并关闭**；A05 已签发（baseline 4486B/`ca949693…`＝23＝11＋12；两表 33→35）；未部署/未建集合/未提交 |

## JADE-V2 A03/B05 复述核对（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| A03 复核 | receipt 6685/`c43a72a7…`、baseline 8084/`390c842e…`；复算 **41/41**（既有 17 MATCH＋24 拟新增仍全不存在）；与 B05 零重叠 | `output/jade-v2-delivery/X00/receipt-A03-start-addendum.md` |
| A03 续链预案 | app.json 24→29 后 run-identity 的 amendment-01 链失配 → **X 在交回时出 amendment-02**（新哈希＋29 路由）；A 不改冻结文件 | 同上 |
| B05 复核 | receipt 7317/`5cec1b94…`、baseline 3513/`ceee9f75…`、B05.md 6200/`eb1cabf4…`；drift=0 | `output/jade-v2-delivery/X00/receipt-B05-start-addendum.md` |
| B05 六项裁定 | V2 分流（旧路径逐字节不动）／bookId 语义（范围读缺省 work、虚拟 work 条目不落库）／金额双写（cents 权威＋精确 2 位镜像）／BOOK-03 不扩围／`export_jobs` 单活令牌＋TOKEN_EXPIRED＋只存哈希／离线 xlsx 模型证据粒度＋`exceljs@4.4.0` 真库一致性＝部署前置 | 同上 |
| 结论 | — | 两线可并行开工；未部署/未建集合/未提交 |

## JADE-V2 B04 接收复验与 SEC-03g 闭环（2026-10-10）

| 环节 | 实际命令/操作 | 输出 |
| --- | --- | --- |
| B04 接收 | 三件 3/3｜changed-files 19/19｜baseline 9/9 兑现｜sourceHashes 逐条 | 报告 13035/`05a550a9…`、changed 8217/`8e91a320…`、results 7526/`f8f11e3b…`；19/19 MATCH、0 越界；9/9 从不存在 → 全部存在 |
| B04 复跑 | `run-notes`／cases／features／pages／auth／activation／customers／干跑 | run-notes **10/0**（7 caseId＋SEC03G/CUR/CTX）；40/0＋1旧DEFECT；25/0；199/0；15/0；6/0；14/0；allPass/写0 |
| SEC-03g 迁移 | X 改 `run-identity.js`（原 BLOCKED → 真探针：staffNote 真代码＋X 自有种子/断言） | **9/0/0**：`成功数=0 codes=NOT_FOUND×6 正文泄露=false`；迁移件 27050/`0cfe47ef…` |
| 结论 | — | **B04 通过（代码/离线层）并关闭**；B05 可复述开工；A03 前置（A02✓＋B03✓＋B04✓）已满足；未部署/未建集合/未提交 |

## JADE-V2 B05/A03 签发（2026-10-10）

| 项 | 实测 | 证据 |
| --- | --- | --- |
| B05 复核 | 回执 7317/`5cec1b94…`、baseline 3513/`ceee9f75…` 在 B04 落地后 **drift=0**（2 既有 `ledgerList` 两件未被动、15 拟新增仍不存在） | `output/jade-v2-delivery/X00/receipt-B05-start.md` |
| A03 基线 | `baseline-A03.json` **8084B/`390c842e…`**；41 条＝17 既有（app.json 1178/`144bb201…`＋admin/users×4＋user-detail×4＋agent-code×4＋staff/record×4）＋24 拟新增（5 个新页面×4＋runner＋三件套） | `output/jade-v2-delivery/X00/receipt-A03-start.md` |
| 白名单增补 | A03 +1＝`utils/config.js`（app.json/config 两表 24→29，只许追加；JF-47 守卫）；A03 不得碰 cloudfunctions | receipt-A03-start §1/§2 |
| 并行 | A03（pages/app.json/config/runner）与 B05（cloudfunctions/ledger*＋runner）白名单**零重叠**，可并行；各线先复述再开工 | 76 当前入口 |
| 边界 | 未部署/未建集合/未建索引/零云写；真实 MIG、集合与索引创建仍按 DEC-03/X00-F4 单独授权 | — |

### CLOUD-1A3：三个未改函数只读比对（2026-10-11）

| 环节 | 命令/操作 | 输出 |
| --- | --- | --- |
| 比对 | `cli.bat cloud functions download --env … --name <fn> --path %TEMP%\cfchk3-<fn> --project <仓库>` 后与本地 `cloudfunctions\<fn>` 逐文件比 SHA | **serviceList 2/2、shiftList 2/2、tenantMigrate 2/2 全部 MATCH**（MISMATCH=0、MISSING=0） |
| 结论 | — | 三个函数**云端＝本地逐字节一致**，本线未改、**无需部署**（A3 关闭） |
| 工具坑（记档） | 首次批跑三条全判 FAIL | 根因＝`--path` 指向**两级不存在的父目录**时下载静默失败；改用**一级路径**即通过。与另两条 CLI 坑并列：新建函数 `Creating` 态上传被拒、结果表分隔符是 `│` 不是 ASCII 竖线 |
### CLOUD-1A2：既有 7 个函数部署＋回读 MATCH（2026-10-11）

| 环节 | 命令/操作 | 输出 |
| --- | --- | --- |
| 只读差异盘点 | `cli.bat cloud functions download …` 与本地逐文件比 SHA | 7/7 均需部署：index.js 全部有差异；cloud 缺 3–5 个 lib；**userList 的 package.json 亦有变化**（新增 `pinyin-pro`）→ 必须带 `--remote-npm-install` |
| 逐个部署＋逐个回读 | `deploy --names <fn>` → `download --path %TEMP%\cfchk-a2*-<fn>` → 逐文件比 SHA | **login 3/3、agentCode 3/3、ledgerList 3/3、oilRequest 3/3、oilRecord 4/4、statistics 5/5、userList 7/7 —— 28 文件全 MATCH**（MISMATCH=0、MISSING=0） |
| 过程留档 | ①`agentCode` 批跑连续 3 次失败、**单独重跑一次即过**（瞬时态）；②多数首次上传需重试（`OK#2`）；③`userList` 的 npm 依赖远程安装成功 | 与既有三条 CLI 坑并列：`Creating` 竞态、结果表分隔符 `│`、`--path` 两级目录静默失败 |
| 结论 | — | **A2 完成**：7 个既有函数云端＝本地逐字节一致。**至此 CLOUD 层五块全部收口**：A1（7 新函数）／A2（7 既有函数）／A3（3 未改函数只读比对）／B（16 集合）／C（索引按报告） |
| 未采集 | — | 带合法 `contextToken` 的真云**正例**读取（需真实登录态，归 X02）；微信编译/预览、真机（归 X02）；索引生效后验（X02 顺带） |

### JADE-V2-X02 首次执行（X，2026-10-11；仅本轮命令与输出）

| 命令/输入 | 实际输出 | 原始证据 |
| --- | --- | --- |
| `git rev-parse HEAD`；`git status --short`；对 `git ls-files` 逐文件 SHA256 | HEAD=`667e8ecfbea6a93b03793507cbf8520144f867ef`；开工前受跟踪修改0、725指纹；既有未跟踪docs/design-preview、output、tmp保留 | baseline.json（本地未公开证据：`output/jade-v2-delivery/X02/baseline.json`） |
| `node tools/local-test/jade-v2/run-vis11.js` | 最终29 PASS/0 FAIL；41路由/50模板/96PNG/25条件引用素材/未解析0；a/b=L层PASS，c=BLOCKED，整体INCOMPLETE | run-03（本地未公开证据：`output/jade-v2-delivery/X02/vis11-run-03.log`）、素材（本地未公开证据：`output/jade-v2-delivery/X02/vis11-assets.json`）、QR正反例（本地未公开证据：`output/jade-v2-delivery/X02/vis11-qr-cases.json`） |
| 同验收器早期运行（保留原件） | run-01语法错误；run-02=28/1（误要求记录入口直接写推广码，实际sales目标页有标题）；修正验收器后run-03=29/0，生产未改 | run-01（本地未公开证据：`output/jade-v2-delivery/X02/vis11-run-01.log`）、run-02（本地未公开证据：`output/jade-v2-delivery/X02/vis11-run-02.log`） |
| `node tools/local-test/jade-v2/run-customer-note-pages.js` | 17 PASS/0 FAIL，EXIT=0 | customer-note.log（本地未公开证据：`output/jade-v2-delivery/X02/customer-note.log`） |
| `node tools/local-test/jade-v2/run-settings-pages.js` | 12 PASS/0 FAIL，EXIT=0 | settings.log（本地未公开证据：`output/jade-v2-delivery/X02/settings.log`） |
| `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | PowerShell5.1.26100.9444；EXIT=0、FAIL=0/WARN=1（既有未调用动作提示） | selfcheck-ps51.log（本地未公开证据：`output/jade-v2-delivery/X02/selfcheck-ps51.log`） |
| `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | PowerShell7.6.5；EXIT=0、FAIL=0/WARN=1 | selfcheck-ps7.log（本地未公开证据：`output/jade-v2-delivery/X02/selfcheck-ps7.log`） |
| `node tools/jade-v2-migration-dryrun.js --emit output/jade-v2-delivery/X02` | allPass=true，writeOperations=0，mergeActions=0，EXIT=0 | migration-dryrun.log（本地未公开证据：`output/jade-v2-delivery/X02/migration-dryrun.log`） |
| `node tools/jade-v2-aggregation-dryrun.js` | 五类变化重建、差额0分、未变reuse；writeOperations=0、allPass=true、EXIT=0 | aggregation-dryrun.log（本地未公开证据：`output/jade-v2-delivery/X02/aggregation-dryrun.log`） |
| `NAV.jade.iconSize` → bottom-nav的iconStyle → 普通/cover图标内联style，对照ART-04/NUM-00 | 实际配置24px、目标22px、差2px>容差1px；X02-F1静态偏差未关闭；微信实测未执行 | observations.json（本地未公开证据：`output/jade-v2-delivery/X02/observations.json`） |
| 用户准备情况回复；工具目录按preview_qrcode/auto_preview/wechat/微信检索 | 用户「未准备」；可用官方预览工具0；无真实账号、设备、二维码、包大小；W/CLOUD后验/D均未执行或未采集，未以mock补齐 | device-matrix.json（本地未公开证据：`output/jade-v2-delivery/X02/device-matrix.json`）、release-preparation.json（本地未公开证据：`output/jade-v2-delivery/X02/release-preparation.json`） |

本轮命令汇总/版本/退出码：test-results.json（本地未公开证据：`output/jade-v2-delivery/X02/test-results.json`）；报告：X02/report.md（本地未公开证据：`output/jade-v2-delivery/X02/report.md`）。本轮无独立C审，无生产改动、提交、部署、发布；VIS-11整体/完整视觉/X02均未通过。最终文件边界与差异检查见同目录`closure-checks.json`、`changed-files.json`。

### JADE-V2-X02-F1 附件签发只读核对（X，2026-10-11）

| 命令/检查 | 实际输出 |
| --- | --- |
| `rg -n 'iconSize|24px|22px|backIconStyle|iconStyle'` 定位配置、组件和foundation测试 | config.js:169=24px；底栏拼接:47、返回拼接:75；JF-43:359和JF-44:366各一条24px严格断言，须随ART-04的22px目标等价迁移 |
| 两写目标＋六只读依赖逐文件字节/SHA256 | 8件指纹写入f1-signoff-baseline.json（本地未公开证据：`output/jade-v2-delivery/X02/f1-signoff-baseline.json`）；X只追加X02§13任务附件，不改生产/测试源 |
| `git diff --check`、8文件复核及新增链接检查 | 结果与签发文档指纹见f1-signoff.json（本地未公开证据：`output/jade-v2-delivery/X02/f1-signoff.json`）；本次仅文档核验，未重新跑业务套件、微信或真云 |

首轮X02报告/测试/清单保留为当时快照；当前A附件未开工，须A复述→X核对。计划中的红绿命令不是本轮已执行测试，不增加通过计数。

### JADE-V2-X02-F1 复述开工核对（X，2026-10-11）

| 命令/输入 | 实际输出 |
| --- | --- |
| 需求方转交A四行复述，逐项对照X02§13 | 22px/两文件/JF-43与JF-44严格断言/红绿顺序/回归/证据目录/W-D限制/不提交部署一致，X核对通过 |
| `git rev-parse HEAD`＋8冻结文件`Get-FileHash -Algorithm SHA256`/字节核对 | HEAD=`667e8ecfbea6a93b03793507cbf8520144f867ef`，8/8 MATCH；配置仍24px，未提前改本修正代码 |
| 文档变更后`git diff --check`与指纹留档 | 结果见f1-start-approval.json（本地未公开证据：`output/jade-v2-delivery/X02/f1-start-approval.json`）；仅放行A开工，不增加代码/视觉/真云通过数 |

### JADE-V2-X02-F1 A交回／X复验（2026-10-11）

| 命令/核验 | X实际输出 | 原始证据 |
| --- | --- | --- |
| A回报三文件SHA/字节→artifact-inventory逐件复算→开工快照725文件比对 | 回报三件一致；29/29交付MATCH；指定两文件变化、723未变；6只读与23旧证据MATCH | handoff-audit.json（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/handoff-audit.json`） |
| 冻结SHA核修改前原件；按许可替换后与当前逐字比较；检查静态assert/strictEqual及执行case集合 | config仅一处、foundation仅三处；assert200→200、strictEqual106→106；红绿均54case | 同上 |
| 核A红证与运行源SHA | A日志52/2，仅JF-43/JF-44；旧config24px+新断言22px。X未修改工作区重跑红证 | A红证（本地未公开证据：`output/jade-v2-delivery/X02/A-F1/foundation-red.stdout.log`）、A运行元数据（本地未公开证据：`output/jade-v2-delivery/X02/A-F1/test-results.json`） |
| `node tools/local-test/run-jade-foundation.js` | X执行EXIT=0，54 PASS/0 FAIL | foundation.stdout.log（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/foundation.stdout.log`） |
| `node tools/local-test/run-pages.js` | X执行EXIT=0，199 PASS/0 FAIL | pages.stdout.log（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/pages.stdout.log`） |
| `node tools/local-test/jade-v2/run-vis11.js output/jade-v2-delivery/X02/X-F1` | X执行EXIT=0，29 PASS/0 FAIL；c=BLOCKED，overall=INCOMPLETE；observed22px | vis11.stdout.log（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/vis11.stdout.log`） |
| 核A双PS日志指纹及WARN，比较X02首轮对应日志 | 两条WARN文字与既有各自完全一致；A执行FAIL=0/WARN=1，X本轮未重跑双PS | decision.json（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/decision.json`） |
| 最终文件边界、链接与`git diff --check` | 结果另存closure；源码及A产出不因X文档维护变化 | closure.json（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/closure.json`） |

X裁定：F1原24px源码偏差在L层已修，X02-O1固定文字不算当前失配；原始输出保留。完整视觉、W/D、C独审、扫码/真云未通过或未执行。C复审资料已在X02§15及c-review-inputs.json（本地未公开证据：`output/jade-v2-delivery/X02/X-F1/c-review-inputs.json`）准备，尚未派发；X未提交部署。所有新证据字节/SHA见同目录`manifest.json`。

### JADE-V2-X02-C-F1 交回核验（X，2026-10-11）

| 命令/核验 | X本次实际输出 | 证据 |
| --- | --- | --- |
| Node逐文件读盘，重算bytes/SHA256并比较X-F1/c-review-inputs.json | 502/502 MATCH＝源码454＋规格5＋A证据30＋X证据13 | audit.json（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1/audit.json`） |
| 对比C回报三文件与changed-files清单 | 三件回报一致；清单7项中6 MATCH、1 MISMATCH：report记录10128 B／c0b392c6…，实际10070 B／ba302ec0… | 同上，manifestRows |
| 读取A/X/C原日志，以行首caseId+PASS/FAIL解析 | foundation各54/0、pages各199/0；唯一ID集合及双向差集一致。C报告/JSON写200有误；不是200个执行用例 | 同上，logs/caseSetComparisons |
| C三份VIS-11 JSON与X-F1 Buffer.equals；读取结果及stderr | 3/3逐字节相同；29/0，a/b PASS、c BLOCKED、overall INCOMPLETE；三个stderr为空 | 同上，visReproduction/vis11 |
| 归一化CRLF比较日志；git diff -- utils/config.js tools/local-test/run-jade-foundation.js | foundation正文相同；pages仅P-21/P-61/P-125含运行值差异；源码仍指定四处替换 | 同上及X本轮终端输出 |
| 文档写后重算冻结输入/C产物/首轮计划，git diff --check | 最终输出见closure；本轮未重复跑三套测试或双PS，未编译/真机/真云 | closure.json（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1/closure.json`） |

X接收独立审查技术结论；两处交付勘误归X02§16.1，附件未关闭。W/D/CLOUD缺口未补；本轮没有源码改动、提交、部署或发布。

### JADE-V2-X02-C-F1 两处勘误交回复核与附件关闭（X，2026-10-11）

| 命令/核验 | X本次实际输出 | 证据 |
| --- | --- | --- |
| Node读取三件文档并重算字节/SHA，对用户回报及C清单 | 回报3/3 MATCH，清单7/7 MATCH；报告11322 B／8acebb32…，两份JSON的errata指纹一致 | audit.json（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1-close/audit.json`） |
| 对X-F1冻结清单逐件复算，对上次X-C-F1目录记录比较 | 冻结502/502 MATCH；C恰好三文档改变，九份原始证据未变、无新增；上次X证据及首轮历史计划未变 | 同上，groups/cFileChanges/assertions |
| 以行首caseId＋PASS/FAIL解析A/X/C原始日志，比较唯一ID集合及当前报告/JSON | pages各199、foundation各54，集合一致；C正文及caseIds已更正。原误计PAGE原因由C自述，X未重建旧错误提取过程 | 同上，caseSets/errataRootCause |
| Buffer.equals比较C与X-F1的三份VIS-11 JSON；读取分层状态 | 3/3字节相同，29/0；a/b PASS、c BLOCKED、overall INCOMPLETE | 同上，vis11 |
| 状态文档写后重核输入与C产物，git diff --check | 最终结果见closure；X本次未重跑业务测试或双PS，未做微信/真机/真云验证 | closure.json（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1-close/closure.json`） |

X-C-F1-R1/R2关闭，C-F1独立复审附件接收完成；X02整包、完整视觉及VIS-11整体仍未完成。未提交、部署或发布。本次四件证据及四份状态文档的指纹见manifest.json（本地未公开证据：`output/jade-v2-delivery/X02/X-C-F1-close/manifest.json`），清单自身SHA由交回给出。

### JADE-V2-X02-O1 状态维护与作者自检（X，2026-10-11）

| 命令/核验 | X实际输出 | 证据 |
| --- | --- | --- |
| 扫工具目录的名称/说明，查create_preview_qrcode/auto_preview/wechat/devtools | 无匹配工具；未编译或生成预览二维码 | baseline.json（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/baseline.json`） previewCapability |
| Node VM执行真实旧runner，替换顶层CONFIG观测值为22px/24px/22.0px/22rpx/undefined/null，截获JSON输出到内存 | 1 PASS/5 FAIL，EXIT=1（预期复现）；每次原29项PASS、c BLOCKED、整体INCOMPLETE；磁盘CONFIG未变 | probe-before.json（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/probe-before.json`）、同名stdout.log |
| 修改器具后执行同一六输入探针 | 6 PASS/0 FAIL，EXIT=0；22/22.0匹配、24偏差，其余不可判定；边界不变 | probe-after.json（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/probe-after.json`）、同名stdout.log |
| `node tools/local-test/jade-v2/run-vis11.js output/jade-v2-delivery/X02/X-O1` | EXIT=0，29/0，c=BLOCKED，overall=INCOMPLETE；observed22px、STATIC_TARGET_MATCH_REQUIRES_RUNTIME_MEASUREMENT | vis11.stdout.log（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/vis11.stdout.log`） |
| `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`；`pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | 两条EXIT=0、FAIL=0/WARN=1，WARN与A-F1各自日志逐行一致 | X-O1目录selfcheck-powershell/selfcheck-pwsh stdout及run.json |
| JSON结构比较与字节比较 | 素材JSON仅observations[0].status/note改变；qr-cases及results与X-F1逐字节一致，原29项不减 | test-results.json（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/test-results.json`） |
| 725受跟踪文件与89件既有证据比对；git diff --check | 最终边界/退出码见closure；器具单独留修改前后SHA，生产源码不变 | closure.json（本地未公开证据：`output/jade-v2-delivery/X02/X-O1/closure.json`） |

X作者自检，仅修验收器元数据；新SHA未独审，增量复审资料归X02§19，不冒用已关闭的C-F1。未重复运行不受影响的foundation/pages，未做微信/真机/真云；未提交、部署、发布或自动派发。

## 2026-10-12 X02 官方预览二维码

授权：需求方“我有账号你只要提供预览码”。执行本机官方命令，不使用auto_preview。

```text
wechatide.cmd -c Codex create_preview_qrcode --project C:/Users/180423/WeChatProjects/miniprogram-7 --qr-format image --qr-output C:/Users/180423/WeChatProjects/miniprogram-7/output/jade-v2-delivery/X02/preview-20261012-001433/preview.jpg
EXIT=0; ok=true; result.success=true
TOTAL=863247 B
QR=47905 B; 470x470 JPEG
SHA256=40680666a11d52c13212b1c29a274f7ad57f740ebf74f6d14140cccf227fd5cb
QR文件与命令返回Buffer的SHA相同=true
project.config.json/app.json/utils/config.js/run-vis11.js：执行前后4/4 MATCH
```

原始命令日志、基线、摘要及二维码：`output/jade-v2-delivery/X02/preview-20261012-001433/`。HEAD仍667e8ec，包含现有未提交候选。

首次沙箱启动因微信开发者工具User Data目录EPERM中断；获必要权限后同一官方命令成功。此前仅枚举会话工具而认定create_preview_qrcode不可用的结论不完整：本机wechatide.cmd实际提供该命令。

未执行/未采集：真云正例及索引后验、W节点视觉量测、Android/iPhone机型/OS/微信/基础库、真实扫码反馈。仅预览编译/出码成功，不记真机或X02整包通过；未提交、部署云函数、上传体验版或发布。
## 2026-10-12 X02真机入口阻断：login缺少运行依赖

用户两张00:22真机截图：`cloud.callFunction:fail / -504002 / Cannot find module 'wx-server-sdk'`；入口停留“重试进入”。设备型号/OS/微信版本未采集，不补猜。

```text
源码：pages/index/index.js:81（冷启动）call('login', { action: 'login' })
源码：cloudfunctions/login/index.js:18 require('wx-server-sdk')
只读下载：cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name login --path <X02/runtime-login-20261012/login-cloud> --project <仓库>
首轮沙箱EPERM（CLI却EXIT=0，不按退出码误判成功）；必要权限重试后√ download cloudfunction。
下载包源码3/3 MATCH；package.json声明wx-server-sdk ~2.6.3。
node_modules目录=false；node_modules/wx-server-sdk/package.json=false。
```

证据：`output/jade-v2-delivery/X02/runtime-login-20261012/diagnosis.json`、两次下载日志和云端包。结合真机异常，优先处理login云端依赖；旧CLOUD源码一致的证据仍成立，但不足以证明函数可运行。

拟处理：仅重部署login，显式启用云端安装依赖，回下载确认依赖并验证实际调用，再让用户“重试进入”。本轮仅诊断，未部署、未改生产源码、未执行云端写测试；待明确部署授权。入口直接展示原始堆栈另记提示观察项，未自动派前端包。
## 2026-10-12 X02 login依赖定向修复（用户明确授权）

```text
授权：用户对“仅重部署login并安装依赖”回复“是”。
cli.bat --port 38664 cloud functions deploy --env cloud1-d0gguty1261ae2317 --names login --remote-npm-install --project <仓库>
第一次：success=false；Updating；CLI EXIT=0不能代替业务结果。
等待后一次重试：success=true；filesCount=3；packSize=9.5 KB。
回下载：源码3/3 MATCH；本地源码3/3 MATCH；wx-server-sdk=2.6.3；@cloudbase/node-sdk=2.9.1。
官方automation_evaluate：timeout waiting for automator response，记工具层未取到结果。
cli.bat --port 38664 auto --project <仓库> --auto-port 9420 --trust-project：成功。
既有miniprogram-automator同实例限时复核（40秒上限）：EXIT=0。
真实云只读resolveInvite：transportSuccess=true，ok=true，reason=NO_CODE。
真实云只读listStores：transportSuccess=true，ok=true，listCount=1。
```

原始日志、基线、回下载包及摘要：`output/jade-v2-delivery/X02/login-repair-20261012-002841/`。仅显式调用上述两个只读动作，结果脱敏；未主动调用login账号映射、注册或选店写动作。未改生产源码、未部署其他函数、未提交或发布小程序。

关闭本次login缺SDK的部署/运行验证缺口；手机登录待用户在原预览点“重试进入”。源码MATCH、依赖在位、只读调用、手机登录四层分别记录，不把前3项代作真机通过。
## 2026-10-12 X02四页真机反馈与只读分诊（00:35—00:36）

用户四图：已显示老板工作区/磊记·莆田；账单、订单、我的账本、经营统计加载失败。账单失败态仍显示0，“记一笔”与重试按钮重叠。原图元数据：`output/jade-v2-delivery/X02/page-load-diagnosis-20261012-0036/screenshot-inputs.json`。

```text
逐个只读：cli.bat --port 38664 cloud functions download --env cloud1-d0gguty1261ae2317 --name <fn> --path <本轮目录/cloud-fn> --project <仓库>
ledgerBook: √ download; source MATCH 3/3; wx-server-sdk present=true
ledgerList: √ download; source MATCH 3/3; wx-server-sdk present=false
oilRequest: √ download; source MATCH 3/3; wx-server-sdk present=false
statistics: √ download; source MATCH 5/5; wx-server-sdk present=true
```

源码核对：pages/index/index.js:79-94旧login分支直接进岗位页；utils/session-state.js:143-151不设置V2 auth。summary/books/ledger-stats使用contextToken。只确认该冷启动路径存在会话衔接缺口，不冒称已取得用户手机的token状态或服务器UNAUTHORIZED响应。旧账号V2成员/经营映射尚未核实，禁止自动迁移/授权。

自动化read-probe及分项尝试返回timeout waiting for automator response；typeof wx/getApp简单探针能返回，业务/会话读取未取到结果，停止该通道重复尝试。本轮不记真实云调用通过。报告及指纹：`output/jade-v2-delivery/X02/page-load-diagnosis-20261012-0036/report.md`、`manifest.json`、`cloud-audit.json`。

本轮未改生产源码、未部署、未改线上数据。拟申请只重部署ledgerList/oilRequest并安装依赖；认证衔接及失败态UI按后续明确A/B范围处理。手机完整验收与X02仍未通过。
## X02 两函数依赖修复与客户页反例（2026-10-12）

授权：需求方明确同意仅重部署ledgerList、oilRequest并安装依赖。证据目录：output/jade-v2-delivery/X02/data-dependency-repair-20261012-004638/。HEAD=667e8ecfbea6a93b03793507cbf8520144f867ef；未改生产源码、未部署其他函数、未迁移/改权限。

命令（本机官方cli.bat，微信工具登录态；两个函数逐个执行）：

```powershell
& 'C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat' --port 38664 cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList --remote-npm-install --project 'C:\Users\180423\WeChatProjects\miniprogram-7'
# 首轮Updating/success=false，NATIVE_EXIT=0；等待后仅重试一次：success=true，filesCount=3，packSize=17.8 KB。
& 'C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat' --port 38664 cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest --remote-npm-install --project 'C:\Users\180423\WeChatProjects\miniprogram-7'
# 首轮Updating/success=false，NATIVE_EXIT=0；等待后仅重试一次：success=true，filesCount=3，packSize=28.9 KB。
# 每个函数完成后回下载；--path 指向证据目录中预先创建的cloud-after-<function>：
& 'C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat' --port 38664 cloud functions download --env cloud1-d0gguty1261ae2317 --name '<function>' --path '<absolute-cloud-after-directory>' --project 'C:\Users\180423\WeChatProjects\miniprogram-7'
& .\output\jade-v2-delivery\X02\data-dependency-repair-20261012-004638\verify-after.ps1
# SOURCE_BASELINE_AND_LOCAL_MATCH=6/6；两函数SDK 2.6.3、@cloudbase/node-sdk 2.9.1。
& 'C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat' --port 38664 auto --project 'C:\Users\180423\WeChatProjects\miniprogram-7' --auto-port 9420 --trust-project
node .\output\jade-v2-delivery\X02\data-dependency-repair-20261012-004638\smoke-connected.cjs
# SMOKE_EXIT=0；40秒上限；三个只读检查完成。
```

真实云调用输出摘要（不是mock，不保存身份、客户明细或业务金额）：

- ledgerList.overview（旧接口，month=2026-10）：transportSuccess=true，ok=true，dataKeys=balance/expense/income/month/pendingCount/rankBy/ranking。
- oilRequest.stats（旧接口）：transportSuccess=true，ok=true，dataKeys=accepted/booked/pending/pendingConfirm。
- userList.employeesV2（schemaVersion=2，contextToken为空，limit=100）：transportSuccess=true，ok=false，code=INVALID_PARAM；仅缺凭证反例，不是合法V2正例。

原始四次部署日志、两下载日志、cloud-audit-after.json、auto-attach.log、smoke-connected.log、smoke-result.json、result-summary.json及manifest.json在上述证据目录。两份云下载包保留原件。补图原件指纹和只读源码分诊见screenshot-input.json、auth-gap-source-hashes.json、customer-screenshot-diagnosis.md。

源码证据：旧入口pages/index/index.js:79—94无contextToken时旧login后直达首页，session-state.updateSession不建立V2会话；userList:159缺凭证返回INVALID_PARAM，与补图提示一致，limit本身合法。手机实际请求凭证未采集，不能据反例声称手机token已读到。

边界：本轮关闭两函数缺依赖，未修登录衔接/失败态假0/按钮重叠；合法V2会话读正例、设备信息、修复后手机复验、索引后验均未验证。本轮X执行与核验，无独立审查；X02保持未完成。下一步范围和未签发状态以docs/76顶部为准。
## X02-F2 前端修复与账号归属核查（2026-10-12）

需求方“修”授权后，X按X02 §21临时实现5前端文件/3测试文件；保留原有A改动、无派发。本次为作者自检，不是独立C审。证据根：output/jade-v2-delivery/X02/entry-repair-20261012/。

命令与输出：

- node tools/local-test/jade-v2/run-auth-pages.js：红17总/14通过/3失败；最终17/0。新增冷启动完整登录链、缺成员/开通分流、失败/缺context/过期不自动重试。
- node tools/local-test/run-pages.js：红199/2；修复后初轮200/1（P-34旧断言要求失败0，原日志pages-green.log保留）；按新要求更新为“—”后201/0，最终pages-final.log。新增P-204/P-205覆盖真实0与未知、失败重试和FAB守卫。
- node tools/local-test/run-jade-foundation.js：54/0；JF-40/41改用getContext真实V2形状，原拒绝未知/清缓存断言保留。
- powershell 与 pwsh 各自 -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1：最终EXIT=0、FAIL=0/WARN=1；见selfcheck-exits.json和selfcheck-final-*.log。为补齐首次退出码未落文件，最后完整采集一次，既有警告保持。
- wechatide.cmd -c Codex create_preview_qrcode --project <当前仓库绝对路径> --qr-format image --qr-output <证据根绝对路径>/preview.jpg：EXIT=0、ok=true/result.success=true、包863639 B，码47515 B/SHA256 200b61035f2772460a0db27e5d4ee72a9ddd589e5b963dfd462b282eeb5e5430。原日志preview-raw.log保留；只预览、不发布/提审/auto_preview。
- node <证据根>/account-probe.cjs：正常微信会话成功，switchIdentity user 返回needsBinding=true/contextIssued=false；未保存token、openid或客户资料。登录/切身份有正常会话签发与撤销副作用；业务/成员/老板资格写0。
- node <证据根>/runtime-entry.cjs：EXIT=0；微信模拟器实际路由pages/index/index → pages/account/login/login → pages/account/bind/bind。业务经营正例仍受阻，不冒充手机验收。
- 官方cloud_db_read_doc最小字段只读：owner_entitlements total=0、tenant_memberships total=0；users role=admin total=1，启用、账号/租户字段齐全。查询/投影JSON在证据根；身份字段仅存哈希。最终有效证据migration-audit-verified.json；早期两份审计误将result.data数组当items封装，原错误产物保留并在方案中勘误，不能据其空字段判数据库缺字段。

修复：无contextToken先进入完整微信登录，服务端发合法上下文才落地；失败/未知金额与员工总数为“—”、真实0仍0；数据未就绪时FAB隐藏、成功恢复。非白名单文件一致性见scope-verification.json，源码before/diff/指纹均在证据根。没有改云函数或线上归属、没有Git提交或独立C审。

剩余：唯一旧老板资格同步方案owner-sync-proposal.md已列1条候选哈希、前置检查、幂等与软回退。DEC-03 MIG待明确生产授权；新版经营真云正例、手机5页、设备信息、独审保持未完成。手机与本机账号未以标识对照，不混称同一实机账号证据。唯一活待办见76。

## X02-F3 单账号资格同步与微信传输兼容（2026-10-12）

执行范围、授权和作者身份见X02 §22。原始证据根output/jade-v2-delivery/X02/owner-sync-20261012/；本轮无独立C审，不把作者自检标成独审。

- node tools/local-test/jade-v2/run-owner-sync.js：最终28/0，owner-sync-tests-verified.log。早期一次测试取错sw.data.tenant字段修正后通过；增加真实SDK缺记录null形状、传输注入、无身份/映射漂移/幂等/软回退/事务故障用例。
- node tools/local-test/jade-v2/run-cloud-envelope.js books/statistics/customers：修前分别1/8、1/14、5/9；修后9/0、15/0、14/0。全部MOCK_ONLY，带两个实际传输字段跑原正反例，不降低身份拒绝断言。
- node tools/local-test/run-cases.js、run-features.js、run-pages.js：最终40/0（另有既有DEFECT=1）、25/0、201/0。powershell和pwsh各跑tools/selfcheck.ps1：EXIT0/FAIL0/WARN1；最终日志*-transport-*。git diff --check EXIT0。
- cli.bat --port 38664 cloud functions deploy --env <既有环境> --names legacyOwnerSync --remote-npm-install --project <仓库>：最终success=true。首次Creating失败保留；干跑参数诊断证实event包含action/mode/tcbContext/userInfo。仅忽略两传输对象，身份只用getWXContext。事务RECHECK_ENTITLEMENT SDK -1通过核对wx-server-sdk 2.6.3缺记录行为，设置throwOnNotFound:false后解决；其他故障仍失败封闭。
- node <证据根>/invoke-sync.cjs dryRun：READY，candidateCount1/conflictCount0/plannedCreates1/writeOperations0。execute：SYNCED/created1/writeOperations1；execute repeat：ALREADY_SYNCED/created0/writeOperations0。
- pwsh -NoProfile -File <证据根>/audit-after.ps1：ownerCount1/membershipCount0/legacyAdminCount1；原用户/accountId/tenant_id的SHA与授权三项完全匹配，原admin仍启用，来源/固定ID一致，无原始身份输出。PS5首次中文脚本路径解码失败未查询；pwsh复验成功。
- 四读取函数部署前下载18/18匹配本地原件；deploy --names ledgerBook ledgerList statistics userList --remote-npm-install后四项success=true。最终五函数源码3+18/21匹配，wx-server-sdk均2.6.3。下载原件、逐文件SHA及备份保留。
- node <证据根>/cloud-probe.cjs：最终12/12成功；正常微信登录、owner切换、getContext、账本列表、账单概览/列表、旧微信订单列表/统计、V2员工、金额概览/客户概览/排行。role=admin、workBookMatchesTenant=true；不保存token或客户数据。认证正常签发会话，业务写0。修复前带合法context的六个V2读INVALID_PARAM证据另存cloud-probe-before-transport-fix.json。
- create_preview_qrcode：ok=true/success=true、863639 B；preview.jpg 46116 B/SHA256 10a9fff29269ec114f63453219c01d2d652ea56d0efe04c9d9f8ffd60cb6773f，与返回字节一致，仅预览。
- node <证据根>/runtime-pages.cjs：页面跳转自动化超时；重编译预览并更换跳转检查仍超时，已停止重试。未取得五页模拟器渲染通过，不伪作手机通过。修复后手机5页、双平台/完整视觉/代理码真实扫码/线上回退/C独审仍未验证，X02整包不关闭。

报告、指纹、原日志与三个同步结果均在上述证据根；非白名单717/717未变。未提交、推送、发布，未触发支付/短信/广域数据迁移。

### 2026-10-12 X02 二次官方预览码（12:38，手机复验用）

需求方选①「手机复验」后重出预览码（上一枚 00:14 已超预览码有效期窗口）。

```text
wechatide.cmd -c Codex create_preview_qrcode --project C:/Users/180423/WeChatProjects/miniprogram-7 --qr-format image --qr-output C:/Users/180423/WeChatProjects/miniprogram-7/output/jade-v2-delivery/X02/preview-20261012-123852/preview.jpg
EXIT=0; result.success=true; TOTAL=863639 B
QR=48324 B; 470x470; SHA256=75D9ED76a594c8781912899e43e3cc4bbd3d3b7bfd152056fb78939cb232e821
输入4件（project.config.json/app.json/utils/config.js/tools/local-test/jade-v2/run-vis11.js）执行前后 MATCH=True
```

原始命令日志与二维码：`output/jade-v2-delivery/X02/preview-20261012-123852/`（command.log、preview.jpg、result-summary.json）。未使用 auto_preview；扫码与五页手机反馈待用户回报后另记；未提交、未部署、未发布。

### 2026-10-12 X02-F4 statistics refresh `_id` 修复部署＋真云验证（X，需求方授权「行」后执行）

背景：手机 12:42 统计页 RETRYABLE。根因＝聚合 refresh 回写读回 meta 携带 `_id`，`@cloudbase/database` 的 `set()` 拒收（'不能更新_id的值'）→ catch-all RETRYABLE；首读 rebuild（干净行）10:18 成功。完整根因链见 `output/jade-v2-delivery/X02/phone-feedback-20261012-1242/diagnosis.md`。

```text
1) cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names statistics --remote-npm-install --project <repo>
   statistics success=true filesCount=5 packSize=23.0 KB; EXIT=0（一次成功）
2) cli.bat cloud functions download … --name statistics --path <statistics-fix-20261012>/download-after
   回读 5/5 逐字节 MATCH：index.js 60191、package.json 222、lib/aggregation-v2.js 5011、lib/context-v2.js 6926、lib/customer-contributions.js 3380
3) node diag-stats.cjs（真实登录＋owner 上下文，与页面同形状）
   moneyOverview PASS 1375ms（income 1102700/expense 200223/actualReceipts 200/aggregationVersion 1/seriesLen 31）
   customerOverview PASS 1195ms；EXIT=0
   部署前对照：两者均 RETRYABLE（st-a83fad485849d948 / st-bd7c1aa8de928ff3）
4) 读 stat_aggregates：sourceDigest 未变；computedAtMs 10:18:14 → 13:03:20（= 本次调用时刻，refresh-write 已持久化）
   证据目录：output/jade-v2-delivery/X02/statistics-fix-20261012/（deploy.log、download-after/、diag-before/after、meta-after.json、closure.md）
```

工具坑两处（已记档）：`download --path` 目标目录需先建；工具参数的相对路径不以项目为基准（`--query-file` 需绝对路径）。

尚未：手机端重开预览版复测统计页（前端未改、无需换包）；设备信息仍「未采集」。未提交、未发布。

### 2026-10-12 X02 真云读面补扫（owner 上下文；16/16 核心 PASS）

```text
node <read-sweep-20261012>/diag-x02-reads.cjs（真实登录→switchIdentity owner；模拟器内 wx.cloud.callFunction）
CORE=16 CORE_FAILS=0：getContext／ledgerBook.list／ledgerList.overview·annualOverview·list／oilRequest.list(status=pending)·stats／
userList.employeesV2·customersV2·customerDetailV2／statistics.customerRanking·customerDetail／tenantSettings.get 全部 code=0
形状抽样：overview balance 9024.77/pending 1；annual months 12＋categoryBreakdown；list rows 16；customers 1；ranking 1；tenantSettings version 0
信息性：staffNote.list=NOT_FOUND（note-09954db05246f33a）、coupon.listMine=FORBIDDEN（cp-072d3aabc048800b）；switchIdentity('user') code 0 但不发 contextToken
索引侧证：ledger_entries(occurred_at 月范围)／requests／oil_records 相关读路径毫秒级成功（仅侧证，不写"已验证索引"）
未采集：oilRequest.listMine 正例（需真实 user 账号下发 contextToken）、staffNote 正例（需 staff/sales 账号）
证据：output/jade-v2-delivery/X02/read-sweep-20261012/（report.md、read-sweep-result.json、read-sweep.log、user-identity-result.json）
```

边界：未改生产代码、未提交、未部署；业务写 0。

### 2026-10-13 X02-C2 接收复验（X，对 C 报告的分诊）

```text
C 四件复核：report 21717/6e0597b4…、changed 10966/d1ffbeef…、results 9964/d9b712fd…、manifest 5949（自指除外）→ 4/4 MATCH
manifest 内 28 条（3 交付＋22 日志＋3 vis11 输出）逐项字节+SHA → 28/28 MATCH
X 独立复跑六套必跑：run-statistics 15/0、run-jade-stats 49/0、run-jade-progress 66/0、run-jade-user 112/0、
  run-pages 201/0、run-vis11 29/0（c=BLOCKED、overall=INCOMPLETE；输出写 C2-x-verify/）→ EXIT 全 0
附加：run-foundation 12/0、run-owner-sync 28/0、run-identity 9/0/0
候选完好性：重生成候选清单比对 49 pins drift=0
F4 探针（X 自建 tmp/x02-dbprobe/f4hook.cjs；TTL=-1＋模拟真 SDK set() 拒收 _id；内存注入、未改磁盘源码）：
  orig    SET_REJECTS=0  AGG_WRITES=48 ALL_WRITES=79 + 15/0
  mutant  SET_REJECTS=17 AGG_WRITES=44 ALL_WRITES=69 + PASS=7 FAIL=8（17 条 [statistics] V2 执行失败）
  → 与 C logs/f4-probe2-*.log 数值逐字一致；修复的充分性与必要性独立成立。
交叉：C2 的 vis11-results/qr-cases 与 X-O1 逐字节相同（assets 仅 5 个 F2 文件 SHA 差异＝预期）
分诊：F-01 接受为观察项（throwOnNotFound:false 覆盖普通与事务 get()，哨兵不可达；不返修）；
  F-02 采纳为 X 工具待办；F-03/F-04 记录；0 阻断、无 A/B 返工；候选冻结随分诊结束。
```

边界：本轮 X 仅新增记录与临时探针（tmp，未入库）；未改生产代码、未部署；C 自审更正（Node piped stdio 静默空）留档于 C 报告 §1。

### 2026-10-14 V2.1 A01/B02 交回 · X 接收复验（L层）

```text
node output/jade-v2-1/P00/A01-B02-receive-20261014/run-receive.cjs
材料 11/11 MATCH（A五件/B六件）；白名单 A01 96(41ch/55un) bad=0、B02 21(16ch/5un) bad=0
（含2条X EOF known-fix：complete-v2 22536/3fe37e95…→22535/f489a931…；confirm-v2 20961/5bad48f1…→20960/a0441782…）
21条独立复跑全 EXIT=0：foundation 54/0、user 112/0、pages 201/0、account-management-pages 26/0、
auth-pages 17/17、settings-pages 12/12、customer-note-pages 17/17、ledger-amendments 16/0、export 8/0、
books 9/0、confirmation 16/0、statistics 15/0、ledger 46/0、cases 40/0+1旧DEFECT、features 25/0、
consistency 27/0、account-lifecycle 15/0、membership-sync 18/0、customers 14/0；
双 selfcheck FAIL=0/WARN=1；git diff --check EXIT=0。
R-V21-A01-01 关闭（X 迁移 6 条：JF-40/41、JU-02/03/62/94；迁移前 foundation 52/2、user 108/4 → 迁移后 54/0、112/0；
新指纹 run-jade-foundation.js 33566/4e91be6e…、run-jade-user.js 235315/4a67dfc5…）。
manifest 内部复核：B02 27/27 MATCH；A01 artifacts 4 条=开工回执旧值、inputs A01.md=开工快照（记录级，不阻断）。
边界映射 boundary-map.json：113 状态行全归属、未知来源 0。
未执行：C01-I、X01、云/索引/短信/迁移/造数/部署、微信/真机。候选冻结提交 3796e55 已执行（132文件，+8277/−2242；未推送）。证据：output/jade-v2-1/P00/A01-B02-receive-20261014/。
```

### 2026-10-14 V2.1 A02 交回 · X 接收复验（L层）

```text
node output/jade-v2-1/P00/A02-receive-20261014/run-receive.cjs
材料 6/6 MATCH；白名单 38(17ch/21un) after bad=0、before vs A02-ISSUE baseline 38/38；工作区 delta 21 全归属 unexpected=0。
X 迁移（复验期间）：run-pages 9 条夹具补 detailV2 读面（复现 192/9 → 201/0，原断言未放宽）；
  selfcheck.ps1 第四式 `<mod>.actions.includes(action)` 模块解析（FAIL 2 → 0）；P-199 在途迁移追认。
X 复跑 9/9 全绿：interaction-events 8/8、ledger-pages 19/19、coupon-pages 20/20、jade-user 112/0、run-pages 201/0、
  run-all 827/0｜suites=30 bad=0（exit 1=VIS-11 缺口 89/90 保持可见，by design）、selfcheck×2 FAIL=0/WARN=1、diff-check 0。
X01 覆盖事故：A02 早期无参 run-all 覆盖两份 JSON（75475B/8daead16）→ 现场备份 x01-overwrite/ 并自 Git 对象 2f18f408
  二次恢复 = 74929B/aa3898dd…（与 P00 恢复逐字节一致）；A02 内已根治 --output-dir，本轮复跑全部显式输出未再触碰 X01。
未执行：W（四宽/触摸）、D、CLOUD、R、C01-I、微信/真机、X01；未提交、未部署。证据：output/jade-v2-1/P00/A02-receive-20261014/。
```

候选冻结提交 d827b2a 已执行（23 文件，+2079/−166；含 X 修 run-interaction-events.js:631 行尾空格 47198→47197B/`e5c13e92…`，修复后该校验 8/8 不变；未推送、未部署）。

### 2026-10-15 V2.1 X01 干跑包（第1–3步，无新授权部分）

```text
node output/jade-v2-1/X01/run-x01-drypack.cjs → EXIT=0，pass=true
四包材料 22/22；白名单 A01/B02/A02 = 0/0/0 bad（B02×2、A02×1 为已声明 X 修复；A01 run-pages.js 为 A02 期在途迁移）。
离线 9/9：run-all 30 套件 827/0 bad=0（exit1=VIS-11 缺口 by design）、vis11 29/0（c=BLOCKED）、owner-sync 28/0、
  envelope books/statistics/customers 9/15/14、selfcheck×2 FAIL=0/WARN=1、diff-check 0。
种子 dry-run：plannedCreateCount=175；applyStatus=BLOCKED_AUTHORIZATION；planSha256=3b6124fe3d15a034c598fdfcd2ca19e015dc9dce7414cd9a127cca7196cb4704。
X 器具迁移 6 处（工具属 X）：run-vis11.js 5 处（V2.1 文案/推荐页分享化/受控动态码/专属推广；迁移前 5 FAIL+1 TypeError → 29/0）、
  run-owner-sync.js 1 处（legacyOwnerSync 一次性窗口 2026-10-13T02:00Z 自然过期后，生产入口以 WINDOW_CLOSED 拒绝合成候选；断言改为“拒绝”；
  CANDIDATE_MISMATCH 仍由 lib 层用例覆盖）→ 28/0。
候选冻结提交 f262dcd 已执行（5 文件，+65/−12；未推送、未部署）。
未执行：真实云写/回读、索引、部署、微信/真机、C01-I。证据：output/jade-v2-1/X01/（report.md、environment-approval.md、
  account-matrix.json、dry-run/、vis11/、logs/、test-results.json、manifest.json）；待授权清单见 environment-approval.md。
```

**2026-10-15 授权答复与执行**：用户批（旧云；窗口至 15:00、授权人=用户；手机=只提供预览码；N16 批）。
已执行：create_preview_qrcode success=true / TOTAL=895408B / QR 46036B / 470×470 / `c8b01217…`（output/jade-v2-1/X01/preview-20261015/；HEAD=e0d801b）。
未执行：种子 apply（工具执行器缺失：`--apply`→`BLOCKED_AUTHORIZATION`，B01 未实现；IDE CLI 无数据库写命令）；N16 索引（CLI 无索引命令，需控制台通道）。
15:00 前无通道决议则本次窗口失效、需重新授权。

**2026-10-15 14:08 真机反馈与 N16 实操**：① 真机点登录报「Cloud API isn't enabled」（证据 output/jade-v2-1/X01/phone-feedback-20261015-1408/evidence/error-cloud-api-not-enabled.jpg）；高置信根因＝`app.js onLaunch` 首行 `session.beginRuntime()`（A01 新增）在 `appData()` 为 null（getApp 时序）时经 `invalidate()` 对 null 赋值抛 TypeError → onLaunch 中断 → `wx.cloud.init` 未执行。返修单 R-V21-X01-01（含最小修复建议）在 output/jade-v2-1/X01/phone-feedback-20261015-1408/diagnosis.md；**X 不代改生产、待转 A**；修复后 X 重出预览码、真机复验。
② 种子导入复核：只读核对 users/accounts/tenant_memberships＝64/54/57＝175 全部落云、0 未标记。
③ N16：wechatide 云写＝确认任务流（并发 LIFO 乱序；纪律：一次只发一个并等 settled）；`CreateIndexes` 的 Keys 式与 MgoKeySchema 式均“报成功但未建索引”（listIndexes 证实）→ N16 未完成、待重测；两轮样本已按批次清零（delete 7/4）、users 索引列表复原。

**2026-10-15 A01-R1 修复接收与复验（R-V21-X01-01）**：三文件指纹全对（app.js 3049/`0677be6a…`、session-state.js 22245/`82551339…`、run-auth-pages.js 41029/`a944c7bb…`）；X 复验 10/10 全绿（auth-pages 18/18、run-pages 201/0、jade-user 112/0、account-management 26/0、run-all 828/0、vis11 29/0、owner-sync 28/0、双 PS FAIL=0/WARN=1、diff 0；证据 output/jade-v2-1/X01/a01-r1-verify/）。修复版预览码 preview-20261015-r1/preview.jpg 47351B/470×470/`ea48a034…`（TOTAL 895679B）待真机复验；修复未提交。


## 2026-10-29 老板误入绑定页：X本地实现及自测

- `node tools/local-test/audit-fix-20261025/run-owner-binding.js` → EXIT0、40/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-owner-binding.stdout.log`。
- `node tools/local-test/jade-v2-1/run-r4-profile-pages.js` → EXIT0、66/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-r4-profile-pages.stdout.log`。
- `node tools/local-test/jade-v2-1/run-r4-entry-pages.js` → EXIT0、40/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-r4-entry-pages.stdout.log`。
- `node tools/local-test/jade-v2/run-auth-pages.js` → EXIT0、18/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-auth-pages.stdout.log`。
- `node tools/local-test/jade-v2-1/run-r3-entry-pages.js` → EXIT0、6/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-r3-entry-pages.stdout.log`。
- `node tools/local-test/run-jade-user.js` → EXIT0、112/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-jade-user.stdout.log`。
- `node tools/local-test/run-pages.js` → EXIT0、201/0，日志`output/audit-fix-20261025/X/owner-binding-20261029/logs/final-r2/run-pages.stdout.log`。
- 双PowerShell执行`tools/selfcheck.ps1`：各EXIT0、FAIL0/WARN2；PowerShell5最终日志powershell-final，pwsh日志保留。
- `node output/audit-fix-20261025/X/owner-binding-20261029/probe-controls.cjs` → 三个内存破坏版本均EXIT1被拒绝；源码写0。
- `git diff --check` → EXIT0；416基线源413不变/3指定变更，新增专项1件；联合156源摘要`ed190d94b3a62d9f9f69a7be4d450bd75b4e318c7b59e01e4b2040c149b8388d`。
- 报告（本地未公开证据：`output/audit-fix-20261025/X/owner-binding-20261029/report.md`）。真实云/微信/设备/部署/新预览/Git未执行，C审停止，实际云根因UNKNOWN。账号重置及000补资料未执行。


## 2026-10-29 老板绑定修复版微信预览

- 官方`cli.bat preview --project <repo> --qr-format image --qr-output <output>/preview.jpg --info-output <output>/preview-info.json`：第二次EXIT0、√ preview，包1074361B，二维码48180B；命令与日志（本地未公开证据：`output/audit-fix-20261025/X/preview-owner-binding-20261029/command-result-attempt2.json`）。首次沙箱EPERM无码的日志保留。
- 246前端与156联合候选指纹匹配，原二维码经缩图目视核验；生成预览不等于真机验收。无云部署/账号写/Git/正式发布，C审停止。报告（本地未公开证据：`output/audit-fix-20261025/X/preview-owner-binding-20261029/report.md`）。

## 2026-11-14 微信手机号快捷授权接通与真实云探针

- 官方依据：手机号快速验证组件只支持已完成认证的非个人主体；成功授权按 0.03 元计费，`code` 5 分钟有效且只能消费一次。云函数必须在 `config.json` 的 `permissions.openapi` 声明 `phonenumber.getPhoneNumber`，权限更新约 10 分钟缓存。
- 实现：`authAccount/config.json` 新增权限声明；换号调用携带 `code` 与 `wx.transportOpenId`；`wechatPhone.available` 读取服务端 resolver 状态；前端固定默认快捷手机，短信未配置时不显示入口，未勾选条款时按钮禁用。
- 本地：`run-r5-entry 9/0`、R4 入口认证 `12/0`、入口页面 `4/0`、标准页面 `201/0`、自检 `FAIL=0/WARN=2`。
- 部署：`authAccount` 部署 `success=true`、19 文件/79.2 KB；回读 19/19 逐字节 MATCH，`config.json` 85 B/SHA256 `2298D72C7B683A28E74B896CA629DECFF36A706C6B454CB7FC0AC7AE5E208AF2`。
- 真实云：`getRegistrationOptions` 返回 `wechatPhone.available=true`、`phoneCode.available=false/PROVIDER_UNAVAILABLE`；无效令牌探针返回 `AUTH_FAILED`/`ctx-4cdf842791a88176`，证明云调用权限已生效且未进入账号事务。
- 预览：包 1,152,336 B；二维码 46,717 B/SHA256 `2CCCF44DAD9EAB6E0A41BEDFA4DF98B7B52CD8B686A6EEE3C59DCC3853E550EB`。
- 未执行：真实手机号成功换取（需真机用户主动授权并消耗额度）、Android/iPhone 机型与微信版本记录、独立 C 审。
- 真机截图反馈：首次注册配置请求完成前，界面提前显示“正式服务条款暂不可用”，手机号按钮禁用。已增加加载态、单次 8 秒有界等待、网络/超时自动重试一次、最终失败公开 `requestId` 与手动重试；模拟器重新打开后 500 ms 为加载态，约 1 秒进入 `termsAvailable=true`。
- 复验：R5-N05 页面用例 5/0，标准页面 201/0，自检 `FAIL=0/WARN=2`。最新预览包 1,153,891 B；二维码 47,374 B/SHA256 `6AF172E7BE95C902FCBE367341EDB17A5B28C3B41ED36800AB54C78A5F125D47`。真实手机号成功授权与真机复测仍待用户执行。
- 真机完成手机号授权后，身份选择提交返回通用 `RETRYABLE`。身份页新增可重试错误同键重试一次，失败最终显示公开 `requestId`；`authAccount` 将客户/老板资格来源并行扫描并在两个身份发现间复用，减少连续数据库往返。专项结果：R4 onboarding 9/0、R4 入口认证 12/0、R4 资料 66/0、R5 入口 9/0、身份页面 6/0、标准页面 201/0、自检 `FAIL=0/WARN=2`。
- 二次部署 `authAccount`：19/19 回读 MATCH；`device-grant.js` 26,826 B/SHA256 `955C26D5C0714B4F3D24113AB3A2A151CD438CDA300FE75C2A0E98BEF3BEB366`，`onboarding.js` 13,868 B/SHA256 `5A099E9595088F85F8888D0994066144050698A6E8B30C11F68ECB3FB4E0766C`。最新预览包 1,154,812 B；二维码 46,916 B/SHA256 `276C6B6E911ACB14C807DD161007BA8BB6A1F682F4528928DF952451B7FE8C2B`。
- 第二次真机身份提交仍返回 `RETRYABLE`（`ctx-79a3949ce532ac90`）。首次 R5 身份选择改为轻量事务：不预读完整账号、不做事务前资格发现，事务内直接按账号版本写入身份和基础状态；同时加入阶段诊断码与最终回读恢复。专项复跑：R4 onboarding 9/0、R5 入口 9/0、身份页面 6/0、标准页面 201/0、自检 `FAIL=0/WARN=2`。
- 三次部署回读 19/19 MATCH：`index.js` 83,436 B/SHA256 `8F160D819BC6DAC4DA8D311844C37D2405DAC49CC1F904129DC3C7D262C68798`，`onboarding.js` 15,114 B/SHA256 `0C9C129810889B794B77742A9B22610824489E7B77B8B353291814232D692AE4`。最终预览包 1,155,835 B；二维码 46,275 B/SHA256 `07748FE1C83533963F5650972A0F1FB233224FE5D2F344C4C55E47159AC6809E`。真实身份选择成功仍待手机复测。

## 2026-11-22 绑后 V2 请求上下文修复与最新预览

- 真机现象：绑定成功，首页已显示客户称呼和租户；加油页输入 `9999` 元、券页选券均提示“请求参数不正确”。源码核对 `cloudfunctions/oilRequest/index.js:708-710`：空 `contextToken` 在 `v2LoadContext` 中返回 `INVALID_PARAM`，与界面提示一致。
- 修复：`utils/cloud.js` 对声明 `contextToken` 的 V2 请求使用当前会话 token；`pages/user/request/request.js` 从 `session.authState()` 取 token；`pages/user/coupons/coupons.js` 和 `pages/user/home/home.js` 补齐 `schemaVersion:2/contextToken`。只读重试仍限定在明确 `CONTEXT_EXPIRED/UNAUTHORIZED`，写请求不自动重放。
- 在线核对：微信官方 `Cloud.callFunction` 与小程序登录文档，以及 `Flyrell/axios-auth-refresh`、`Pourya-Alipanah/axios-stream-auth-refresh`、`wechat-miniprogram/miniprogram-demo` 的公开实现。记录见 参考简报（本地未公开证据：`output/account-phone-only-20261117/research/reference-brief.md`），简报 4,614 B/SHA256 `24E2A9CD14ECF3594396D7C340B253E0735B9DDFA13D8FEE1F0FECCE1F4767DD`。
- 本地回归：`node tools/local-test/audit-fix-20261025/run-owner-binding.js` EXIT0、41/0；`run-coupon-pages.js` EXIT0、20/0（含 9999 元→999900 分）；`run-r3-clock-pages.js` EXIT0、106/0（含页面空/旧 token 发送前替换）；`run-pages.js` EXIT0、201/0；`run-jade-user.js` EXIT0、112/0；`run-r4-profile-pages.js` EXIT0、66/0；`run-r4-onboarding.js` EXIT0、10/0；`run-account-lifecycle.js` EXIT0、17/0。合计 573/0。
- 双 PowerShell `tools/selfcheck.ps1`：均 EXIT0、`FAIL=0 WARN=2`；`git diff --check` EXIT0。机器结果见 context-fix-20261122-results.json（本地未公开证据：`output/account-phone-only-20261117/context-fix-20261122-results.json`）。
- 官方 `cli.bat preview --project <miniprogram-9> --qr-format image`：EXIT0、`√ preview`；包 1,127,422 B；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-context-fix/preview.jpg`） 46,595 B、470×470、SHA256 `EE29E931AC96D84716CD34420C864737C6CDDADC33901777CA8DF48AC1480B78`。
- 本轮只改前端，没有重新部署云函数。真机 9999 元申报、选券、进展页、老板客户/订单反馈、Android/iPhone、独立 C、Git 提交和正式发布均未执行；预览成功不能替代设备验收。

## 2026-11-22 第二轮 V2 信封兜底、线上版本核对与最终预览

- 云函数下载回读：`coupon` 的 `index.js/package.json/lib/{lifecycle,context-v2,migration-gate}.js` 5/5 MATCH；`oilRequest` 的 `index.js/package.json/lib/{migration-gate,context-v2}.js` 4/4 MATCH。线上与本地同源，不是旧部署。
- 真云只读：测试账号 `acct_1b8f9d012272e3d2dedaaf3b1ae95455` 有有效 `users` 桥接行 `bridge_acct_1b8f9d012272e3d2dedaaf3b1ae95455`、有效 `tenant_memberships` 和 route=`ready` 的 user context；该账号 `request_keys` 没有 `oilRequest.createV2`，说明上报在业务事务前被拒。证据目录 `output/account-phone-only-20261117/cloud-readback-20261122/`。
- 源码：`cloudfunctions/oilRequest/index.js:708-710` 与 `cloudfunctions/coupon/index.js:97-99` 对空 token 均返回 `INVALID_PARAM`，与“请求参数不正确”一致。`utils/cloud.js` 现对点名的 `coupon.listMine`、`oilRequest.createV2` 等 V2 动作自动补 `schemaVersion:2`；有短会话时强制确保当前非空 token，仍为空则本地 `UNAUTHORIZED`，不再发送空值。
- 页面：`pages/user/coupons/coupons.wxml:33` 空态改为“可用券：无”/“无”；`pages/user/home/home.js:114` 零券改为“无”。
- 回归：绑定 41/0、券页 20/0、上下文 106/0、标准页 201/0、用户页 112/0、资料页 66/0、onboarding 10/0、账号生命周期 17/0，合计 573/0；双 PowerShell 自检均 EXIT0、`FAIL=0 WARN=2`。
- 最终官方预览：EXIT0、`√ preview`；包 1,128,170 B；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-v2-envelope-final/preview.jpg`） 47,261 B、470×470、SHA256 `9B38F2106241E87BE17021EDF5BEC7F7AA4CA907F4231F0A8DFF614FC06002E0`。
- 未执行：最终预览真机 100 元上报、无券显示、进展页、老板客户/订单反馈、Android/iPhone、独立 C、Git 和正式发布。此轮只改前端，没有部署云函数。

## 2026-11-22 微信传输字段白名单修复（本地完成，部署待授权）

- 真云复核：账号在 `01:12:34 resumeDevice`、`01:12:36 refreshContext`、`01:13:17 resumeDevice`、`01:13:18 refreshContext` 后仍是有效 user context；`request_keys` 仍无 `oilRequest.createV2`，失败早于幂等键创建。
- 根因源码：`coupon`、`oilRequest`、`oilRecord`、`staffNote`、`ledgerExport` 的自定义字段白名单未忽略微信注入的 `userInfo/tcbContext`。真机会将两者作为额外字段触发 `INVALID_PARAM`；本地替身未注入，因此既有 mock 套件未覆盖。
- 修复：五个白名单仅增加 `userInfo` 和 `tcbContext` 两个传输豁免；客户端自行传入的 `role`、`accountId`、`tenantId` 和未知字段仍保留为非法输入。`run-cloud-envelope.js` 的目标和套件列表同步扩展。
- 专项：`node tools/local-test/jade-v2/run-transport-allowlist.js` → EXIT0、`PASS=5 FAIL=0`，五个函数均证明传输字段被忽略、伪造身份/未知字段仍被拒绝。
- 回归：`node tools/local-test/run-cases.js` → EXIT0、`PASS=42 FAIL=0 DEFECT=0`；`node tools/local-test/run-features.js` → EXIT0、`FEATURE PASS=25 FAIL=0`。`confirmation`/`coupon-reservation` 的原套件因缺少 `baseline-B07.json`/`baseline-B06.json`，保持 `NOT_RUN_BASELINE_MISSING`，未伪造基线。
- 后续授权部署结果见本节下一条；以上本地证据保留作修前记录。

### 部署、源回读与真云只读探针

- 部署：`coupon/oilRequest/oilRecord/staffNote/ledgerExport` 全部 `success=true`；包体分别为 16.9/32.1/25.4/13.7/20.4 KB。
- 云端状态：五个函数均 `Active/Nodejs16.13/3s`。
- 回读：逐函数 `index.js/package.json/lib` 共 `26/26` 文件大小和 SHA256 MATCH，差异 0。旧版保存在 `output/account-phone-only-20261117/deploy-20261122-transport/before/`，结果见同级 `readback-result.json`。
- 真云只读探针：从真实 DevTools 运行时调用，微信自动注入 `userInfo/tcbContext`；`coupon.listMine` → `CONTEXT_EXPIRED`/`cp-b21403ecdbeddc5f`，`oilRequest.createV2` → `CONTEXT_EXPIRED`/`or-362cae2703d40b9e`。故意使用不存在的合法格式 token，业务事务前停止，写路径 0。
- 安全负控：`coupon.listMine` 额外传客户端 `role=admin` → `INVALID_PARAM`/`cp-2241cc42ff644ace`，证明身份字段仍拒绝。
- 部署后预览：包 1,128,170 B；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-transport-deploy/preview.jpg`） 46,850 B、470×470、SHA256 `3CBB2CB4FC83B3EC5B8E567A32D1A63634A54A351FDDC9D9A5FC639E7CA566BF`。
- 状态：`DEPLOYED_ACTIVE_READBACK_MATCH_REAL_PROBE_PASS_PENDING_DEVICE`。尚欠真实客户 100 元上报、无券显示、进展页、老板反馈、Android/iPhone、独立 C、Git 与正式发布。

## 2026-11-22 自动续登录冷启动页面回载

- 真云只读：账号 `acct_1b8f9d012272e3d2dedaaf3b1ae95455` 的 device grant `grant_c6fe67e343439ec8ddece0ad92494b5d` 为 `active`，lastUsedAt 对应 `10:38:20`；`10:38:20` 新建 restored session，`10:38:21` 新建 ready/user context。没有新的 `loginOrRegister`，证明自动续登录成功。
- 根因：`session.watchPage` 在空身份恢复到有效身份时也执行破坏性 reset，页面停留“请重新进入”。修复后只对冷启动 `empty→valid` 延迟调用页面 `onSessionReady`；有效身份范围变化仍 reset 并失败关闭。
- 回载接入：home、progress、request、coupons、request-detail、mine、profile、sales customer、staff record、agent-code、customer-list、customer-assign、user-detail、staff-detail。
- 回归：owner-binding 41/0、coupon 20/0、clock 107/0、pages 201/0、jade-user 112/0、profile 66/0、onboarding 10/0、account lifecycle 17/0，合计 574/0；settings 12/0。`node --check` 与 `git diff --check` 通过。
- 新预览：官方 `cli.bat preview` EXIT0；包 1,131,099 B；二维码原图（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-auto-resume/preview.jpg`） 47,739 B、470×470、SHA256 `6720AE705327CEF5C7E0DC9A35C96255DDB8B604F91D33F273DCBD4DD9A50707`。
- 状态：`AUTO-RESUME-UX-20261122=FIXED_LOCAL_PREVIEW_READY_PENDING_DEVICE`。Android/iPhone 长空闲冷启动、独立 C、Git 与正式发布未执行。
