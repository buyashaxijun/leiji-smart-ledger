# 磊记 Smart Ledger

**让客户、订单、账单、券、用油估算和经营权限落在同一条可审计链路上。**

磊记是一套面向新能源油品代理与配送业务的微信小程序。项目采用微信小程序
原生技术栈和微信云开发，以企业租户为数据边界，为老板、财务、业务员、
技术人员和客户提供不同但相互衔接的工作入口。

[GitHub](https://github.com/buyashaxijun/leiji-smart-ledger) ·
[深度文档目录](docs/README.md) ·
[大任务历史](docs/history/README.md) ·
[公开证据包](output/public-showcase/r7-membership-payment-20261128/README.md)

---

## 项目概览

| 项目 | 当前信息 |
| --- | --- |
| 默认分支 | `main` |
| 开发者工具项目 | `leicheng-ledger-migration` |
| AppID | `wx18411c8100c8cf95` |
| 云环境 | 正式业务库 `cloud1`，独立测试环境 `test` |
| 技术栈 | 原生 WXML / WXSS / JavaScript + CloudBase |
| 数据边界 | 租户隔离、服务端鉴权、软删除、审计与幂等 |
| 公开范围 | 源码展示、保留权利；不是开源项目 |

“磊记”是固定品牌，“磊城”是可替换的区域经营名称。

## 这不是普通的记账页面

项目真正要解决的是经营动作之间的连续性：

- 客户从哪个代理、哪次身份关系进入；
- 订单从申报、接单、完成到更正，是否只有一个合法路径；
- 完成订单如何同时形成主账、券附属账、审计与统计失效；
- 欠款、结清、券和回款如何保持口径一致；
- 会员续费后如何跳过旧订单的到期提醒；
- 财务导出如何保留原单、图片、审计底稿和可阅读的统计图；
- 成员撤权、身份切换和跨岗位访问如何由服务端阻断。

因此，仓库中的测试重点不是“页面能打开”，而是业务状态、权限边界、幂等、
事务和证据链。

---

## 五岗位

| 岗位 | 核心工作 |
| --- | --- |
| 客户 | 注册绑定、补油申报、查看进度/账单/电子券、查看预计用油余量 |
| 技术人员 | 查看并推进本人权限范围内的订单 |
| 业务员 | 客户归属、推广码分享、客户跟进 |
| 财务 | 账单、导出、订单查看与经授权的账务动作 |
| 老板/管理员 | 成员、经营配置、订单、统计、账务复核与权限管理 |

前端隐藏按钮不等于权限控制。所有业务写操作都经云函数完成，关键权限由服务端
根据当前账号、租户、岗位和对象归属重新计算。

---

## 核心能力

### 经营与账务

- 五岗位经营体系与多租户隔离
- 客户归属、代理绑定与成员撤权
- 订单申报、接单、完成、终止和更正状态机
- 完成记账、主账/附属账、审计 revision 与统计失效
- 欠款、结清回款、电子券/纸券与券事件
- 账本更正、待确认改稿与已确认账即时更正
- Excel 财务报表、日期区间、图片附件和原生图表

### 提醒与支付

- 客户用油页按最近 5 个有效完成订单估算余量，微信低油提醒暂不开放
- 初级会员和高级会员各有月卡、季卡、年卡，服务端固定价格和时长
- 到期前可随时手动续费，到期后按新购。用户同意后，最新有效订单在到期前第 3 天可提醒一次
- 支付回调二次查单、幂等发货、续费/升级/降额校验
- 未配置商户参数时固定失败关闭，不伪造会员权益

### 工程与验收

- 云函数独立依赖包与服务端上下文校验
- 版本 CAS、请求幂等键、事务内复核
- 内存数据库/页面替身本地回归
- 双 PowerShell 静态与业务门禁
- 云函数部署后重新下载并逐文件比对字节/SHA256

---

## 当前完成边界

### R10–R12 账务修复、会员与用油估算

[R10 与 R11](HISTORY.md) 已修复结清回款被覆盖、关联主账被单删、结清汇总截断等问题。R12 统一现有会员显示名称，保留原有档位代码。商品对应关系见[六种会员卡](docs/migration/r10-payment-checklist.md)。

当前部署、独立复核及真机状态见[实时待办](docs/76-todo.md)。下列 R7、R8 数据只说明相应历史版本。

### R8：订单账务完整性与提醒批处理

2026-11-28 已完成本地实现和回归：

- 新 V2 禁止 `accepted → done`，完成必须走 `completeV2`
- 所有路径的 `done → terminated` 均拒绝
- 完成单作废只允许 `oilRecord.voidCompletedV2`
- 订单、主账、券附属账、电子券和审计在同一事务内冲账
- 四个 V2 写在事务内复核幂等键
- 油量提醒采用先领取后发送、单实例租约、100 条游标分页和软截止

| R8 检查 | 结果 |
| --- | --- |
| 四套专项 | `37 PASS / 0 FAIL` |
| 12×12 正常业务流 | `180 PASS / 0 BUG` |
| R7 回归 | `12/12` |
| PowerShell 5.1 / 7 selfcheck | 均为 `FAIL=0 / WARN=2` |
| 云部署回读 | 未执行 |
| 真实定时器/订阅消息 | 未执行 |
| Android / iPhone | 未执行 |

### R7：部署与回读证据

2026-11-28 对 R7 版本完成了五个云函数部署与部署后下载比对：

| R7 检查 | 结果 |
| --- | --- |
| 云函数 | `paymentService`、`paymentCallback`、`serviceList`、`shiftList`、`ledgerList` |
| 下载回读 | `19/19 MATCH` |
| 本地回归 | 13 套，`410 PASS / 0 FAIL` |
| PowerShell 5.1 / 7 selfcheck | 均为 `FAIL=0 / WARN=2` |
| 官方预览包 | `1,213,625 B` |

## 公开证据包

精选证据位于：

[`output/public-showcase/r7-membership-payment-20261128/`](output/public-showcase/r7-membership-payment-20261128/README.md)

包含：

- [部署摘要](output/public-showcase/r7-membership-payment-20261128/deploy-summary.json)
- [19/19 部署回读比对](output/public-showcase/r7-membership-payment-20261128/readback-comparison.json)
- [13 套测试汇总](output/public-showcase/r7-membership-payment-20261128/test-results.json)
- [470×470 预览二维码](output/public-showcase/r7-membership-payment-20261128/preview.jpg)
- [预览包体积信息](output/public-showcase/r7-membership-payment-20261128/preview-info.json)
- [证据清单与 SHA256](output/public-showcase/r7-membership-payment-20261128/manifest.json)

> 部署回读 `MATCH` 只证明云端源文件与本地待部署文件一致。它不等于真实支付、
> 真机、审核或正式发布通过。预览二维码是历史证据，可能已经过期。

---

## 架构

```text
微信小程序页面
    │
    ├─ utils/：会话、云调用、格式化、主题
    ├─ components/：登录、确认层、导航、提醒
    │
    └─ wx.cloud.callFunction
            │
            ├─ 认证与账号
            ├─ 客户 / 成员 / 代理
            ├─ 订单 / 账本 / 券
            ├─ 提醒 / 导出
            └─ 会员虚拟支付与回调
                    │
                    └─ CloudBase 集合 + 事务 + 审计
```

关键约束：

- 前端不决定管理员身份、租户或对象归属；
- 密钥、AppSecret、支付密钥、模板 ID 只进入云端环境变量；
- 删除使用 `deleted: true`，不做普通业务物理删除；
- 日志不输出手机号、openid、密钥或客户敏感资料；
- 本项目不做油品在线交易；唯一支付域是会员虚拟商品。

---

## 目录

```text
.
├─ app.js / app.json / app.wxss
├─ pages/                         业务与账号页面
├─ components/                    复用组件
├─ cloudfunctions/                云函数和后端测试
├─ utils/                         前端公共能力
├─ tools/local-test/              本地业务回归
├─ tools/selfcheck.ps1            离线静态与测试门禁
├─ docs/                          技术、验证、迁移和设计文档
├─ tasks/                         各轮任务书原件
├─ patches/                       大补丁索引
├─ output/public-showcase/        唯一公开证据白名单
├─ HISTORY.md                     完成时间线
└─ LICENSE                        源码展示许可
```

`output/` 其余内容默认是本地运行产物，不进入 Git。公开证据只从精选白名单目录读取。

---

## 本地开发

1. 安装微信开发者工具。
2. 导入本仓库目录。
3. 使用项目名 `leicheng-ledger-migration`。
4. 使用 AppID `wx18411c8100c8cf95`。
5. 按[操作手册](docs/60-runbook.md)准备 test 副本。根目录默认连接正式业务库，沙箱调试前必须核对实际连接目标。

敏感配置只在云函数环境变量中设置，不写入前端、Markdown、聊天记录或 Git。

## 验证

```powershell
node tools/local-test/jade-v2-1/run-r8-regression.js
node tools/local-test/jade-v2-1/run-normal-flow-12.js
node tools/local-test/jade-v2-1/run-r7-regression.js
node tools/local-test/run-cases.js
node tools/local-test/run-features.js
node tools/local-test/run-pages.js
node tools/check-markdown-links.cjs
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh.exe -NoProfile -File tools\selfcheck.ps1
```

测试结论要区分：

| 层级 | 能证明什么 |
| --- | --- |
| 本地测试 | 业务逻辑和替身边界符合当前用例 |
| 微信编译/预览 | 当前包能够生成，不等于真机 |
| 云函数部署 | 函数上传命令成功 |
| 部署回读 MATCH | 云端文件与本地待部署文件逐字节/SHA256 一致 |
| 真机 | 指定 Android/iPhone 上的实际交互和业务流程 |
| 正式发布 | 审核、类目、备案、隐私和线上配置均完成 |

---

## 文档怎么读

新读者先读本 README，再进入
[`docs/README.md`](docs/README.md) 深度目录。不要直接按文件编号从头扫 60,000 行
历史文档。

最常用入口：

| 目标 | 文档 |
| --- | --- |
| 当前实时待办 | [docs/76-todo.md](docs/76-todo.md) |
| 技术准绳 | [docs/10-tech-design.md](docs/10-tech-design.md) |
| 风险与合规 | [docs/20-risk-compliance.md](docs/20-risk-compliance.md) |
| 测试用例 | [docs/50-test-cases.md](docs/50-test-cases.md) |
| 运行手册 | [docs/60-runbook.md](docs/60-runbook.md) |
| 验证记录 | [docs/80-verification.md](docs/80-verification.md) |
| 大任务历史 | [docs/history/README.md](docs/history/README.md) |
| 完成时间线 | [HISTORY.md](HISTORY.md) |
| 大补丁索引 | [patches/README.md](patches/README.md) |

历史任务书和验证记录继续保留，只通过深度目录按主题访问。

---

## 发布与验收

[实时待办](docs/76-todo.md)记录支付配置、发货路由、会员到期提醒、隐私与资质核查、独立复核和双端真机验收。支付配置未就绪时不开放新单。[验证记录](docs/80-verification.md)区分本地实现、Git 同步、云端回读与实际到账。

---

## 交付约定

- 默认分支为 `main`。
- 每个用户请求完成并通过相应检查后，提交并推送到 `origin`。
- 推送后核对本地 HEAD、上游和远端 HEAD 一致。
- 大任务同时登记任务书、提交、验证入口和完成状态。
- 可公开证据只进入 `output/public-showcase/`；原始本地输出不搬移、不删除。
- 实现、本地验证、提交、上传、部署、回读、真机和发布分别记录。

## 许可

本仓库为**源码展示、保留权利**，不是开源项目。允许通过 GitHub 浏览，以及为
个人学习、技术评审或合作评估在本地克隆阅读；未经书面许可，不得商用、生产
部署、再分发、再许可或发布衍生版本。

第三方组件、依赖、字体、图标和其他材料继续适用各自许可。完整条款见
[LICENSE](LICENSE)。
