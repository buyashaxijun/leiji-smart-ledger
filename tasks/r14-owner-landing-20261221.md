# R14 · 老板登录进入账面

1. X 依需求方明确选择实施前端修复。基线 a37c133。初始 git diff --binary 的 SHA256 为 9929b05b4724c42af59db5aad0dfe3257684cee4bd6a044557e57ad290d1694e，保留三份文档的 27 行历史编辑。
2. 初次开通、重新登录、开通恢复均进入老板账面。单独打开代理码须能离开。
3. 必读 [待办](../docs/76-todo.md)、[R6 原引导](jade-v2-1/r6-agent-plan-20261116.md)、[R13](r13-test-login-20261221.md)、[协作规则](../docs/ui-redesign/coordination.md)。
4. 仅写本任务、utils/session-state.js、pages/account/activation/activation.js 与同名 wxml、pages/admin/agent-code/agent-code.js 与同名 wxml、tools/local-test/jade-v2-1 下 run-r4-entry-pages.js、run-r5-entry.js、run-account-management-pages.js、docs/60-runbook.md、docs/76-todo.md、docs/80-verification.md。本地证据在 output/r14-owner-20261221/，可同步相同五个前端文件至 R13 测试副本，保留副本历史快照。
5. 先复现原行为，再修复默认路由与独立入口，验证后同步测试副本。无云端改动。
6. 沿用 continueEntry、bootstrapOwner、switchIdentity 和 nav.landingUrl 现有契约。仅有效老板上下文进账面。未就绪不能绕过开通，旧响应不能跳转。
7. 保留自动免费发码、成员额度、登录恢复、客户流程，用户页进入代理码仍正常返回上页。只替换 R6 中开通后展示代理码的要求。
8. 覆盖首次、重复登录、恢复、代理码单层和多层，运行 R4/R5、相关页面回归、双 PowerShell selfcheck 与 Markdown 检查。要求 0 失败，历史失败单独核对。
9. 查收文件字节与 SHA256。副本环境错误或有未知编辑时停止覆盖。禁止推送预览到手机、主动登录、清除会话、写库、部署与发布。
10. 复核发现首次恢复更新身份版本、会话失效时可能一直加载。补充开通页失效提示及返回登录按钮，避免重新发码。状态记入 76，证据记入 80，独立复核只写 output/r14-owner-20261221/review.md。区分替身、开发者工具及真人登录。
