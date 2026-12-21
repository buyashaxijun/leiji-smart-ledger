# R10 账务修复与微信会员支付联调

## 1. 授权与基线
2026-12-20，需求方指定先写任务书，再由当前对话直接实施本地修复与联调准备。项目 9，main，4bc3ad3，保留 docs/70、76、80 原有修改。A/B 是下文的职责分组，本次同一执行者串行完成。未派独立 C，不自签独审。

## 2. 目标
修复 AUD-01 回款覆盖、AUD-02 已结清订单主账可单删、AUD-03 聚合截断。复用 R7 微信会员道具直购，完成本地异常恢复、查单与推送验证、配置清单和上机计划。

## 3. 依据
[进度](../docs/76-todo.md) · [R8 冲账](r8-order-ledger-reminder-integrity-20261128.md) · [R9 结清](r9-debt-settle-race-20261129.md) · [R7 支付](r7-history-retirement-membership-payment-20261128.md) · [运行配置](../docs/migration/runtime-config.md)。复现原件保留在本地 output/audit-20261220。

## 4. 写集
- B 账务仅 cloudfunctions/userList/index.js、cloudfunctions/ledgerList/index.js。
- B 支付仅 cloudfunctions/paymentService 和 paymentCallback 各自的 index.js、lib/membership.js，以及前者 lib/virtual-pay-client.js、后者 lib/virtual-pay-query.js。
- A 仅 pages/finance/summary/summary.js、pages/admin/agent-plan/agent-plan.js、agent-plan.wxml、agent-plan.wxss。
- 测试仅 tools/local-test/jade-v2-1 下 run-debt-touch-matrix.js、run-r10-ledger.js、run-membership-payment.js、run-r5-entry.js、run-r7-plan-page.js。
- 回归补充写集为 tools/local-test/run-ledger.js 的 L-16。该断言写死原累计金额 ID，改为检查新修订号键格式、返回 ID 与实际流水主键一致，其余金额与幂等检查保留。
- X 仅本任务书、docs/70、76、80、docs/migration/r10-payment-checklist.md、本地 output/r10-20261220。禁止提交、部署、改云配置、真实交易、改历史账或发布。

## 5. 顺序
先记录基线与复现，再修结清标识和聚合、通用删除与页面提示。接着处理支付环境、订单写入、回调查单一致性和页面恢复。最后跑回归并核对文档。

## 6. 契约
- settleDebt 保留 userId 和现有元单位返回，沿用修订号双检、事务累计额比较和 DEBT_SNAPSHOT_STALE。结清收入以租户、客户及欠款修订号隔离；已有流水不得覆盖。单客聚合必须同时限制租户和客户。
- ledgerList.remove 的旧版和 V2 阻止删除关联订单主账和关联回款，返回 LINKED_ENTRY_READ_ONLY。合法手工账和无关联旧记录保留原能力。正确作废走 voidCompletedV2。
- createMembershipOrder / queryMembershipOrder 保持现有字段。premium 5000 分、supreme 10000 分，均 30 天。服务端确认 applied 才展示生效。允许停开新单后查存量订单；缺配置时拒绝下单。禁止油品、订单在线交易或借用 0.10 元测试通道。

## 7. 保护项
保留 R9 并发回滚、租户边界、软删除和用券冲账。支付必须由服务端定价、校验付款人与商品、验证平台订单，回调和查单共用幂等条件。密钥只配在云端，证据不得包含凭证或真实用户资料。

## 8. 验收
- L01 更正后补收保留 500 + 100，L02 作废冲突时两种通用删除均拒绝且新增欠款 200 可见，L03 999/1000 个其他分组及目标已结清情形不漏不重。
- P01 缺配置和错误环境拒绝，P02 金额、推送和状态不符零发货，P03 关新单后可查，P04 重复推送不续两次，P05 断网后按原单恢复。旧 R5 测试限定测试订单资格写入行为。
- node tools/local-test/run-{cases,features,pages,requests,records,ledger}.js 逐条运行，R7/R8/R9、支付后端及页面、R10 专项、双 PowerShell 原版 selfcheck、node tools/check-markdown-links.cjs。旧删除断言按冲账契约替换并保留正向对照。

## 9. 交付
本地 output/r10-20261220 下存改动指纹、原始日志、test-results.json、report.md。云端、审查、设备证据单列。真实测试先核对开发者身份、平台商品和通知配置，按项目约定先备份再部署回读，经明确确认后由付款人操作。

## 10. 停止条件
云权限、企业资质、平台配置、真实付款或回滚范围不清时停在对应环节。待独立 C 按最终哈希复核，不能用本地通过替代发布验收。
