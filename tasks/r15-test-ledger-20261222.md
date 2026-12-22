# R15 · test 账面与用户首屏

1. X 按需求方的 test 部署授权和独立子代理复核要求推进。项目 9 基线 `aa81282`，初始 git diff --binary SHA256 为 `d2bc43d6854fa83b63e02af9e162bf765a2fabbbe0db6020ba0896abd85899b0`。保留三份文档原有 27 行。
2. 补齐 R14 老板登录后「账面 → 用户」首屏读取依赖，只在 test 验证。
3. 依据[进度](../docs/76-todo.md)、[操作手册前两步](../docs/60-runbook.md)、[运行配置](../docs/migration/runtime-config.md)、[前端修复](r14-owner-landing-20261221.md)和[技术方案](../docs/10-tech-design.md)。
4. 可写本任务、cloudfunctions 下 ledgerBook、ledgerList、userList 各自的 package.json、docs/60-runbook.md、docs/76-todo.md、docs/80-verification.md。本地临时副本和证据限 output/r15-test-20261222/，review.md 只由复核代理写。禁止改动正式配置与已有测试账号。
5. 列出 test 函数与集合，核对身份、签名和运行时依赖，复用 R13 的 sax 兼容配置。独立复核、离线测试、核验独立副本后，按范围配置 test。已有函数须先备份，新增函数先记录不存在。
6. 入口为 ledgerBook.list、ledgerList.overview/list/annualOverview、userList.employeesV2 和已有 agentCode.pendingChanges。前四类账面请求与员工查询沿用 schemaVersion 2 与服务端上下文。缺少身份不得返回业务信息。
7. 不改权限与金额口径，不复制生产数据。只补两个空集合 oil_records、ledger_entries 并验证仅管理端可读写。员工游标签名使用 test 服务端配置。不启用支付、短信、通知或新业务写入测试。
8. 执行三套标准替身用例、双 PowerShell 自检和链接检查。用官方 CLI 对独立副本逐个部署，下载核对源码逐文件字节及 SHA256，核实 Node、依赖、超时、状态和无会话拒绝。
9. 环境指向不一致、权限无法确认、已有同名资源与基线冲突、独立复核有阻断或回读不符时停止对应变更。证据脱敏，不保存凭据。
10. 更新 76 和 80，区分本地、云端与未验的本人登录和真机测试。未验证的操作不得写成通过。
