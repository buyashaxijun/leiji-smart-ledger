# R12 · 会员名称与沙箱准备

## 1. 基线与负责人
X 按需求方指示维护文档，串行实施本地名称兼容和联调准备。项目 9，基线 `52f07a99ba195d86e2d51698f426debbfe11c1c6`。保留 docs/70、76、80 原有历史段落共 27 行。初始工作区差异 SHA256 为 `b395d40006ef68a37a1b95fc48ed25de90473896821e86c9fa84a47da8c96112`。

## 2. 目标
旧会员数据和旧接口返回时也显示初级会员、高级会员。准备仅针对 test 的本地候选，说明空环境从何开始。

## 3. 必读
[实时待办](../docs/76-todo.md)、[R11](r11-membership-reminders-20261221.md)、[会员接口](../docs/ui-redesign/v2/api-contracts.md)、[配置清单](../docs/migration/r10-payment-checklist.md)和[协作规则](../docs/ui-redesign/coordination.md)。

## 4. 写入范围
生产代码只涉及 cloudfunctions/activationService/index.js、utils/membership-display.js、pages/admin/agent-plan/agent-plan.js、pages/admin/agent-code/agent-code.js。测试为 tools/local-test/jade-v2-1 下 run-r6-agent-plan.js 和 run-r7-plan-page.js。文档为本任务、根 README、START、HISTORY、tasks/README、docs 下 README、10、60、70、76、80、history/README、migration/runtime-config、migration/r10-payment-checklist、ui-redesign/v2/api-contracts。仅本地副本和验证产物放在 output/r12-test-20261221/。不改正式环境指向或部署配置。

## 5. 顺序
核对环境和旧名称来源，补兼容测试，修正显示，更新文档，复跑回归，按本轮代码导出独立副本并核查。联调顺序见[操作手册](../docs/60-runbook.md)。

## 6. 接口
planCode 为 free、premium、supreme 时分别显示免费版、初级会员、高级会员。即便历史 planName 已过时，也按已知代码显示。期限仍为 30、90、365 天，金额仍按分。无新接口或数据库写入。

## 7. 兼容
不改数据库历史名称、支付产品 ID、等级代码、有效期、续费判断、权益额度或自动扣费行为。测试配置不含支付密钥，不打包被 Git 忽略的本地凭据。

## 8. 验收
运行两项专项、run-cases、run-features、run-pages、支付回归、双 PowerShell selfcheck 和 node tools/check-markdown-links.cjs。退出码 0，失败数 0。测试副本须核对项目 AppID、两个 test 指向、源文件差异及未携带密钥文件。

## 9. 产出与停止条件
本地产物清单记录路径、字节和 SHA256。环境标识不一致或混入本地密钥时禁止使用。无云写入、部署、交易、真实通知和发布授权。

## 10. 交回
按完成项、产出、待确认、下一步交回。验证和阻塞分别记入 docs/80、docs/76。独立 C 验收另记。
