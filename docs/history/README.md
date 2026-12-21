# 大任务与补丁完成史

本索引只登记跨文件、跨角色、契约或数据模型发生实质变化的大任务。小型文案、单点样式和普通缺陷修复仍记录在[验证记录](../80-verification.md)与[唯一待办](../76-todo.md)。

## 状态口径

| 标记 | 含义 |
| --- | --- |
| `LOCAL_DONE` | 本地实现与相应测试完成 |
| `COMMITTED` | 已进入 Git 提交 |
| `UPLOADED` | 已推送到 GitHub |
| `DEPLOYED_MATCH` | 云端部署并回下载字节/SHA匹配 |
| `DEVICE_VERIFIED` | Android/iPhone 真机已取证 |
| `PARTIAL` | 主链完成，仍有明确未执行门 |
| `BLOCKED` | 当前需要外部配置、授权或产品决定 |

## 完成索引

| 日期 | 大任务/大补丁 | 任务书与规范 | 补丁/提交 | 完成证据 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-21 | R12 会员名称兼容与 test 准备 | [R12](../../tasks/r12-test-readiness-20261221.md) | `a6ced7e` | [验证记录](../80-verification.md) | `LOCAL_DONE / COMMITTED / PARTIAL` |
| 2026-12-21 | R11 初级会员、高级会员与到期提醒、用油估算 | [R11](../../tasks/r11-membership-reminders-20261221.md) | `52f07a9` | [验证记录](../80-verification.md) | `LOCAL_DONE / COMMITTED / UPLOADED / PARTIAL` |
| 2026-12-20 | R10 账务修复与会员支付 | [R10](../../tasks/r10-ledger-payment-20261220.md) | `52f07a9` | [验证记录](../80-verification.md) | `LOCAL_DONE / COMMITTED / UPLOADED / PARTIAL` |
| 2026-11-29 | R9 欠款结清并发快照修复 | [R9任务书](../../tasks/r9-debt-settle-race-20261129.md)、[技术设计](../10-tech-design.md) | `d5450c2` | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / COMMITTED / UPLOADED / DEPLOYED_MATCH / REAL_CLOUD_MVCC_NOT_RUN / DEVICE_NOT_RUN / C_NOT_RUN` |
| 2026-11-29 | 公开仓库收口、R7公开证据与文档导航 | [README](../../README.md)、[文档深度目录](../README.md)、[R7证据包](../../output/public-showcase/r7-membership-payment-20261128/README.md)、[LICENSE](../../LICENSE) | `913325f` | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / COMMITTED / UPLOADED` |
| 2026-11-28 | R8 订单账务完整性与提醒批处理 | [R8 任务书](../../tasks/r8-order-ledger-reminder-integrity-20261128.md)、[API-R8](../ui-redesign/v2.1/api-contracts.md) | `f70f6cb` | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / COMMITTED / UPLOADED / PARTIAL` |
| 2026-11-28 | R7 历史功能退役与会员虚拟支付 | [R7 任务书](../../tasks/r7-history-retirement-membership-payment-20261128.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / DEPLOYED_MATCH / PARTIAL` |
| 2026-11-27 | R6 日期区间导出、图片与统计图 | [R6 导出任务](../../tasks/r6-export-range-chart-20261127.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / DEPLOYED_MATCH` |
| 2026-11-24 | R6 客户、账单、主题与用油提醒闭环 | [R6 客户与提醒任务](../../tasks/r6-client-ledger-reminder-20261124.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `PARTIAL` |
| 2026-11-23 | R5 即时账单更正、账本与订单欠款 UI | [更正](../../tasks/r5-instant-ledger-correction-20261123.md)、[账本修复](../../tasks/r5-ledger-fixes-20261123.md)、[订单欠款](../../tasks/r5-orders-debt-ui-20261123.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `LOCAL_DONE / PARTIAL` |
| 2026-11-22 | R5 企业业务迁移与多租户经营系统 | [R5 企业任务](../../tasks/r5-enterprise-business-20261122.md)、[迁移记录](../migration/r5-business-port-20261122.md) | `143b641` 起迁移链、`f70f6cb` 快照 | [验证记录](../80-verification.md)、[HISTORY](../../HISTORY.md) | `PARTIAL` |
| 2026-11-08 | 企业 AppID 与云环境迁移 | [迁移记录](../99-migration-20261108.md)、[运行配置](../migration/runtime-config.md) | `c4f39ad` → `143b641` | [验证记录](../80-verification.md) | `DEPLOYED_MATCH / PARTIAL` |
| 2026-10-29 | 账号入口、账号安全与键盘修复 | [任务索引](../../tasks/account-entry-20261029/README.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md) | `LOCAL_DONE / PARTIAL` |
| 2026-10-25 | 全面审计修复与 A/B/C 分包 | [任务索引](../../tasks/audit-fix-20261025/README.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md) | `LOCAL_DONE / PARTIAL` |
| 2026-10-23 | V2.1 R4 登录浮窗、资料与双身份 | [R4 规格](../ui-redesign/v2.1/r4/README.md)、[任务](../../tasks/jade-v2-1/r4/README.md) | `f70f6cb` 工作树快照 | [验证记录](../80-verification.md) | `PARTIAL` |
| 2026-10-19 | V2.1 R3 自动进入与认证时钟 | [R3 规格](../ui-redesign/v2.1/r3/README.md)、[任务](../../tasks/jade-v2-1/r3/README.md) | `f70f6cb` 工作树快照 | [R3 验收报告](../ui-redesign/v2.1/r3/acceptance-report.md) | `PARTIAL` |
| 2026-10-15 | V2.1 R2 交互、菜单与自动恢复 | [R2 规格](../ui-redesign/v2.1/r2/README.md)、[任务](../../tasks/jade-v2-1/r2/README.md) | `f70f6cb` 工作树快照 | [R2 验收报告](../ui-redesign/v2.1/r2/acceptance-report.md) | `PARTIAL` |
| 2026-10-13 | V2.1 P00 十四项补丁契约 | [任务索引](../../tasks/jade-v2-1/README.md)、[规格入口](../ui-redesign/v2.1/README.md) | [候选](<../../tasks/jade-01-a01-b00-candidate.patch>) | [验证记录](../80-verification.md) | `PARTIAL` |
| 2026-10-09 | JADE V2 五岗位经营系统 | [规格入口](../ui-redesign/v2/README.md)、[任务索引](../../tasks/jade-v2/README.md) | `tasks/jade-v2-candidate*.json` | [数值验收](../ui-redesign/v2/numeric-acceptance.md) | `PARTIAL` |
| 2026-10-04 | JADE 1.0 墨玉全量改版 | [任务](../../tasks/round-jade-01-a.md)、[统筹](../ui-redesign/coordination.md) | [大补丁](../../tasks/jade-01-a01-b00-candidate.patch)、`tasks/jade-01-candidate.json` | [验证记录](../80-verification.md)、[历史](../../HISTORY.md) | `LOCAL_DONE / PARTIAL` |
| 2026-09-27 | MVP 骨架、云函数与离线测试 | [总纲](../00-plan-overview.md)、[技术设计](../10-tech-design.md) | 早期 `round-1`—`round-25` 任务书 | [验证记录](../80-verification.md) | `LOCAL_DONE` |

## 新增归档步骤

1. 在 `tasks/` 保存或链接完整任务书。
2. 大补丁优先用独立 Git 提交；需要离线审阅的 `.patch` 放入 `patches/`。
3. 在本索引新增一行，写明任务、任务书、补丁/提交、验证入口和状态。
4. 在 `HISTORY.md` 追加时间线，说明实现、测试、部署和未验证项。
5. 提交并推送 GitHub；推送后核对远端 HEAD。
