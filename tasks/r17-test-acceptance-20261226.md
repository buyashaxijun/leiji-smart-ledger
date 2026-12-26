# R17 · 身份切换、编译错误和隔离验收

1. X 按需求方要求推进，基线 b8e37f9，保留 70、76、80 共 27 行既有编辑。由独立子代理复核。
2. 先复现老板暂不填写与重新登录路径，查明编译服务报错所在阶段，分开验证云端与替身。
3. 读[唯一待办](../docs/76-todo.md)、[R16](r16-login-redirect-20261222.md)、[支付清单](../docs/migration/r10-payment-checklist.md)和[运行手册](../docs/60-runbook.md)。
4. 本地写集为本任务、pages/account/activation/activation.js、pages/account/identity/identity.js、同名 wxml、pages/account/onboarding/onboarding.js、同名 wxml、utils/nav.js、utils/session-state.js、components/login-sheet/login-sheet.js、cloudfunctions 下 activationService/index.js、membershipReminder/package.json、paymentCallback 和 paymentService 的 index.js、package.json 与现有 lib、tools/local-test/jade-v2-1 下 run-r4-entry-pages.js、run-r6-agent-plan.js、run-membership-payment.js、run-r7-plan-page.js、docs/76-todo.md、docs/80-verification.md、docs/migration/r10-payment-checklist.md。证据和独立测试副本在 output/r17-test-20261226/。独审只写 review-payment.md 与 review-entry.md。
   追加写集为会员与欠款验收涉及的 utils/membership-display.js、utils/debt-guard.js、components/debt-reminder/debt-reminder.js、pages/account/bind/bind.js、pages/admin/agent-plan 的 js 与 wxml、pages/admin/agent-code/agent-code.wxml、tools/local-test/jade-v2-1/run-r5-pages.js、tools/reconcile-membership.cjs 与同目录的 test-reconcile-membership.cjs。只读对账，不代扣、自动退款或修改权益。数据库仅核实既有状态，新增集合须单独授权。
5. 复现后修复和回归，核对开发者工具实际编译记录。再查 test 设施、支付事件与会员到期、账务和消息。只对 test 按部署前备份、官方 CLI 部署和下载比对流程推进。
6. 只依据当前有效会话决定路由。会员新单默认关闭。服务端认定到账，拒绝前端直接发货。到期时即按免费版，续费只在未到期时顺延。季卡 90 天。
7. 不抹掉诊断，不模拟真实授权、付款或消息，不复制生产数据，不改正式环境或全局推送规则。
8. 用完整页面方法串联老板开通、账面、代理码和重新登录，验证失败、旧响应和重试。标准回归、专项测试、微信编译和日志互相独立。
9. 云环境、权限、密钥、消息路由或商品未确认则停止相关有副作用的动作。只记录非敏感结果。
10. 审核版本与证据分别记录。缺少真人登录、真机、微信沙箱或上线条件须明示。
