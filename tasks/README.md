# 任务书目录

本目录保存各轮完整任务书和候选清单。新读者不要按文件名遍历历史；先看
[大任务完成索引](../docs/history/README.md)，再进入对应任务书。

## 最近任务

| 任务 | 任务书 | 完成记录 |
| --- | --- | --- |
| R12 会员名称和测试环境准备 | [任务书](r12-test-readiness-20261221.md) | [验证记录](../docs/80-verification.md) |
| R11 会员续费和用油估算 | [任务书](r11-membership-reminders-20261221.md) | [历史索引](../docs/history/README.md) |
| R10 账务和支付 | [任务书](r10-ledger-payment-20261220.md) | [历史索引](../docs/history/README.md) |
| R9 欠款结清并发快照修复 | [r9-debt-settle-race-20261129.md](r9-debt-settle-race-20261129.md) | [历史索引](../docs/history/README.md) |
| R8 订单账务与提醒完整性 | [r8-order-ledger-reminder-integrity-20261128.md](r8-order-ledger-reminder-integrity-20261128.md) | [历史索引](../docs/history/README.md) |
| R7 历史功能退役与会员虚拟支付 | [r7-history-retirement-membership-payment-20261128.md](r7-history-retirement-membership-payment-20261128.md) | [公开证据](../output/public-showcase/r7-membership-payment-20261128/README.md) |
| R6 导出日期区间与统计图 | [r6-export-range-chart-20261127.md](r6-export-range-chart-20261127.md) | [历史索引](../docs/history/README.md) |
| R6 客户、账单、主题与提醒 | [r6-client-ledger-reminder-20261124.md](r6-client-ledger-reminder-20261124.md) | [历史索引](../docs/history/README.md) |
| R5 即时账单更正 | [r5-instant-ledger-correction-20261123.md](r5-instant-ledger-correction-20261123.md) | [历史索引](../docs/history/README.md) |
| R5 账本修复 | [r5-ledger-fixes-20261123.md](r5-ledger-fixes-20261123.md) | [历史索引](../docs/history/README.md) |
| R5 订单欠款 UI | [r5-orders-debt-ui-20261123.md](r5-orders-debt-ui-20261123.md) | [历史索引](../docs/history/README.md) |
| R5 企业业务迁移 | [r5-enterprise-business-20261122.md](r5-enterprise-business-20261122.md) | [迁移记录](../docs/migration/r5-business-port-20261122.md) |

## 分组任务

| 任务组 | 索引 |
| --- | --- |
| JADE V2.1 | [tasks/jade-v2-1](jade-v2-1/README.md) |
| JADE V2 | [tasks/jade-v2](jade-v2/README.md) |
| 全面审计修复 2026-10-25 | [tasks/audit-fix-20261025](audit-fix-20261025/README.md) |
| 账号入口 2026-10-29 | [tasks/account-entry-20261029](account-entry-20261029/README.md) |

## 历史轮次

`round-*`、`review-*`、`delivery-*` 和 `jade-*` 文件为早期逐轮任务书、审查单与
候选清单。它们保留作审计依据，不再作为当前启动入口。

## 使用规则

1. 当前状态只以 [docs/76-todo.md](../docs/76-todo.md) 为准。
2. 大任务完成必须登记到 [docs/history/README.md](../docs/history/README.md) 和
   [HISTORY.md](../HISTORY.md)。
3. 大补丁以 Git 提交为准；需要独立审阅的补丁登记在
   [patches/README.md](../patches/README.md)。
4. 任务书引用本地未公开证据时保留代码路径，不制造 GitHub 404 链接。
