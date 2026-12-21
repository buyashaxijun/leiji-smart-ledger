# 磊记文档深度目录

根 [README](../README.md) 是项目展示和上手入口；本文件是工程文档的导航层。
仓库约有 60,000 行历史文档，不建议按编号从头顺序读完。先明确当前目标，再按
下面的阅读路径进入。

## 先确定你在找什么

| 目标 | 从这里开始 |
| --- | --- |
| 5 分钟了解产品 | [根 README](../README.md) |
| 当前真实状态 | [唯一实时待办](76-todo.md)、[验证记录](80-verification.md) |
| 开发前必须掌握的约束 | [技术设计](10-tech-design.md)、[风险与合规](20-risk-compliance.md) |
| 跑测试或部署 | [运行手册](60-runbook.md)、[验证记录](80-verification.md) |
| 查某次大任务 | [大任务索引](history/README.md)、[完成时间线](../HISTORY.md) |
| 查大补丁 | [补丁索引](../patches/README.md)、Git 提交 |
| 查公开部署证据 | [R7 证据包](../output/public-showcase/r7-membership-payment-20261128/README.md) |
| 接手 X / A / B / C 工作 | [协作流程](40-agent-workflow.md)、[X 交接](77-handover-x.md) |
| 查 UI / JADE 规范 | [UI 统筹](ui-redesign/coordination.md)、[V2.1](ui-redesign/v2.1/README.md) |
| 查迁移 | [AppID 迁移](99-migration-20261108.md)、[R5 企业业务迁移](migration/r5-business-port-20261122.md) |

## 推荐阅读路径

### 新开发者：第一轮

1. [项目总纲](00-plan-overview.md)
2. [技术设计](10-tech-design.md)
3. [风险与合规](20-risk-compliance.md)
4. [测试用例](50-test-cases.md)
5. [运行手册](60-runbook.md)
6. [唯一实时待办](76-todo.md)
7. [最近验证](80-verification.md)
8. [踩坑日志](90-lessons-learned.md)

不要从 `76-todo.md`、`77-handover-x.md` 或 `80-verification.md` 的开头顺序读出
全部历史。先按标题或日期搜索当前问题，再读对应证据。

### 业务/产品评审

1. [根 README](../README.md)
2. [项目总纲](00-plan-overview.md)
3. [大任务历史](history/README.md)
4. [最新完成时间线](../HISTORY.md)
5. [R7 公开证据包](../output/public-showcase/r7-membership-payment-20261128/README.md)
6. 当前范围审计：本地证据路径 `output/scope-audit-20261128/initial-taskbook-vs-current.md`

### 后端与安全评审

1. [技术设计](10-tech-design.md)
2. [风险与合规](20-risk-compliance.md)
3. [测试用例](50-test-cases.md)
4. [验证记录](80-verification.md)
5. [R8 任务书](../tasks/r8-order-ledger-reminder-integrity-20261128.md)
6. [R7 任务书](../tasks/r7-history-retirement-membership-payment-20261128.md)
7. [大任务索引](history/README.md)

### 财务导出与数据口径

1. [技术设计](10-tech-design.md)
2. [R6 导出任务](../tasks/r6-export-range-chart-20261127.md)
3. [验证记录](80-verification.md)
4. [R7 公开测试汇总](../output/public-showcase/r7-membership-payment-20261128/test-results.json)

### 运维与发布

1. [沙箱与运行手册](60-runbook.md) · [六种会员卡、发货与消息配置](migration/r10-payment-checklist.md)
2. [风险与合规](20-risk-compliance.md)
3. [验证记录](80-verification.md)
4. [隐私政策](privacy/privacy-policy-formal-20261104.md)
5. [服务条款](legal/service-terms-formal-20261104.md)
6. [运行配置](migration/runtime-config.md)

### Agent / 多角色接手

1. [代理规则](../AGENTS.md)
2. [协作流程](40-agent-workflow.md)
3. [唯一实时待办](76-todo.md)
4. [X 交接](77-handover-x.md)
5. [A 交接](78-handover-a.md)
6. [B 交接](79-handover-b.md)
7. [C 交接](93-handover-c.md)
8. [大任务归档规则](history/README.md)

## 深度目录

### 1. 产品与当前状态

| 文档 | 用途 |
| --- | --- |
| [00 项目总纲](00-plan-overview.md) | 项目范围、角色和阶段目标 |
| [05 调查结论](05-research-conclusion.md) | 需求调查原始结论 |
| [45 项目准则](45-workplan.md) | 准则、落地方式和工作方法 |
| [70 阶段报告](70-stage-report.md) | 阶段汇报与问题登记历史 |
| [76 唯一实时待办](76-todo.md) | **当前状态唯一准绳** |
| [80 验证记录](80-verification.md) | 命令、输出、证据和未验证项 |
| [94 老板报告](94-boss-report.md) | 非技术管理视角摘要 |

### 2. 技术与安全

| 文档 | 用途 |
| --- | --- |
| [10 技术设计](10-tech-design.md) | 数据模型、权限、接口与业务规则 |
| [20 风险与合规](20-risk-compliance.md) | 上线红线与检查清单 |
| [30 成本与路线图](30-cost-and-roadmap.md) | 成本、工具和阶段安排 |
| [50 测试用例](50-test-cases.md) | 越权、边界和业务用例 |
| [60 运行手册](60-runbook.md) | 编译、建集合、部署和人工步骤 |
| [90 踩坑日志](90-lessons-learned.md) | 历史故障与防复发规则 |

### 3. 交付与验证

| 文档 | 用途 |
| --- | --- |
| [40 协作流程](40-agent-workflow.md) | X/A/B/C 职责、任务书和验收规则 |
| [70 阶段报告](70-stage-report.md) | 各阶段问题与结论 |
| [76 实时待办](76-todo.md) | 当前阻塞和需求方待办 |
| [77 X 交接](77-handover-x.md) | 主控、验证、Git、部署与维护 |
| [78 A 交接](78-handover-a.md) | 前端历史责任和当前规则 |
| [79 B 交接](79-handover-b.md) | 后端历史责任和当前规则 |
| [80 验证记录](80-verification.md) | 可复制命令与原始结论 |
| [93 C 交接](93-handover-c.md) | 独立审查边界 |
| [大任务历史](history/README.md) | 跨文件大任务、补丁和完成状态 |
| [历史条目模板](history/template.md) | 新增大任务记录模板 |

### 4. UI / JADE

| 文档 | 用途 |
| --- | --- |
| [UI 统筹](ui-redesign/coordination.md) | 文件所有权、任务书和四线协作 |
| [美术方向](ui-redesign/art-direction.md) | 视觉基调、字号和组件规范 |
| [开发计划](ui-redesign/development-plan.md) | API、页面和实现拆分 |
| [错误历史](ui-redesign/error-history.md) | 已发生视觉/交互问题和防复发 |
| [JADE V2](ui-redesign/v2/README.md) | 五岗位经营系统规范 |
| [JADE V2.1](ui-redesign/v2.1/README.md) | V2 的增量补丁规范 |
| [V2.1 R5](ui-redesign/v2.1/r5/README.md) | 最新公开认证/入口规格 |

历史 R2/R3/R4 继续保留在 `ui-redesign/v2.1/r2`、`r3`、`r4`，只在查对应版本时进入。

### 5. 迁移与运行配置

| 文档 | 用途 |
| --- | --- |
| [AppID 迁移](99-migration-20261108.md) | 从历史项目迁入企业主体 |
| [运行配置](migration/runtime-config.md) | AppID、云环境与部署边界 |
| [R5 业务迁移](migration/r5-business-port-20261122.md) | 历史项目 7 到项目 9 的业务增量 |
| [源清单](migration/source-manifest-20261108.json) | 迁移源文件清单 |
| [目标清单](migration/target-manifest-20261108.json) | 迁移目标文件清单 |
| [云端证据](migration/cloud-evidence-20261108.json) | 迁移期云状态快照 |
| [会员支付联调](migration/r10-payment-checklist.md) | 初级会员、高级会员、商品映射、付款确认和到期提醒 |
| [支付订单索引](migration/payment-orders-index.json) | 支付集合索引配置 |
| [隐私政策](privacy/privacy-policy-formal-20261104.md) | 正式隐私文本 |
| [服务条款](legal/service-terms-formal-20261104.md) | 正式服务条款 |

### 6. 历史设计资料

| 文档 | 用途 |
| --- | --- |
| [91 DSH 快速开始](91-dsh-quickstart.md) | 历史设计系统入口 |
| [92 交接计划](92-handover-plan.md) | 历史交接安排 |
| [95 UI 参考](95-ui-design-references.md) | 参考产品和视觉拆解 |
| [96 改版方向](96-ui-redesign-directions.md) | 墨玉改版候选方向 |
| [97 设计系统](97-jade-design-system.md) | 颜色、字体、组件与状态 |
| [98 页面目录](98-jade-screen-catalog.md) | JADE 页面清单 |
| [99 选定预览](99-jade-selected-preview.md) | 历史选定样稿 |

### 7. 任务书

完整任务书继续保存在 [`tasks/`](../tasks/README.md)。建议先看大任务索引，不要遍历全部
历史轮次。

最近任务：

- [R12 会员名称与沙箱准备](../tasks/r12-test-readiness-20261221.md)
- [R11 会员续费与用油估算](../tasks/r11-membership-reminders-20261221.md)
- [R10 账务修复与支付](../tasks/r10-ledger-payment-20261220.md)
- [R9 欠款结清](../tasks/r9-debt-settle-race-20261129.md)
- [R8 订单账务与提醒完整性](../tasks/r8-order-ledger-reminder-integrity-20261128.md)
- [R7 功能退役与会员虚拟支付](../tasks/r7-history-retirement-membership-payment-20261128.md)
- [R6 导出日期区间与图表](../tasks/r6-export-range-chart-20261127.md)
- [R6 客户、账单与提醒](../tasks/r6-client-ledger-reminder-20261124.md)
- [R5 企业业务迁移](../tasks/r5-enterprise-business-20261122.md)

### 8. 证据与补丁

- [R7 公开证据包](../output/public-showcase/r7-membership-payment-20261128/README.md)
- [大任务完成索引](history/README.md)
- [完成时间线](../HISTORY.md)
- [补丁索引](../patches/README.md)
- [验证记录](80-verification.md)

`output/` 中除 `public-showcase` 外的运行产物是本地证据，不默认公开。文档会保留
这些路径作为可追溯线索，但不会把它们伪装成 GitHub 可下载文件。

## 文档维护规则

1. 根 README 只放产品展示、上手、公开证据和阅读入口。
2. 本文件负责按目标和读者组织全库文档。
3. `docs/76-todo.md` 是唯一实时待办；历史完成记录不能覆盖它。
4. 大任务必须进入 [history/README.md](history/README.md) 和 [HISTORY.md](../HISTORY.md)。
5. 新链接必须能在 GitHub 实际打开；本地未公开证据使用代码路径，不使用失效链接。
6. 修改 Markdown 后运行：

   ```powershell
   node tools/check-markdown-links.cjs
   ```

7. 实现、测试、提交、上传、部署、回读、真机和发布分别记录，不得互相替代。
