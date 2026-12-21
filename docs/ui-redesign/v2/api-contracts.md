# 接口、数据与兼容契约 · JADE-V2.0

> 受影响账号/成员/资料/更正/导出条款以[V2.1 API](../v2.1/api-contracts.md)为准：设备grant与短会话分离；initialIdentity不授予资格；成员新动作使用targetMemberId/newRole避免保留字段冲突；账单更正先草稿后确认。X00-F3短会话时限保持；普通切身份与安全撤销版本语义按V2.1细化。以下旧动作表是兼容基线，不是继续直接修改已确认账的授权。新集合计划登记见V2.1 API-X，云创建仍需授权。

本文件是 V2 目标契约，不是现有云端能力证明。API-01—09由对应B包实现；X00核对现有代码差异后签发，不允许执行者自改动作名/单位。认证安全与真实支付的未放行部分见DEC-03。

## API-00 通用信封、范围与单位

新V2动作请求带 schemaVersion:2、action、contextToken（匿名认证动作除外）、clientRequestId（写）。上下文在服务端从已验证会话取得accountId、identity、tenantId、memberId、role、authVersion；客户端发送role/tenantId/ownerId不能授权，若伪造保留字段返回INVALID_PARAM。bookId/customerId是目标对象，不是身份声明。
旧动作保持原名与原信封；新动作使用 code:0 为成功。utils/cloud兼容旧 ok 布尔优先，不因 code 类型变化误判；前端业务层只接规范化data。
所有用户输入字符串trim校验，服务端白名单，不接受任意集合名、查询表达式、正则或排序字段。

请求示例：
~~~json
{"action":"customerOverview","schemaVersion":2,"contextToken":"opaque-context","periodType":"month","period":"2026-10"}
~~~
成功：
~~~json
{"code":0,"data":{"schemaVersion":2,"asOf":"2026-10-09T04:00:00+08:00","complete":true,"currency":"CNY","timezone":"Asia/Shanghai"}}
~~~
错误：
~~~json
{"code":"FORBIDDEN","message":"当前身份无权访问","requestId":"trace-public-id","retryable":false}
~~~

| 字段 | 类型/默认/空值 |
| --- | --- |
| *Cents | number安全整数，CNY分；非负，方向用direction；前端不截断小数兜底 |
| 旧paid_amount/debt_amount/amount | 元；保持旧读写契约；十进制精确转换到分；不覆盖旧含义 |
| litres/旧amount升字段 | 最多既有允许精度；维持升，不填申报元 |
| periodType/period | month+YYYY-MM 或 year+YYYY；缺省当前上海月；非法组合拒绝 |
| start/endExclusive | 服务端从period得出ISO+08:00，左闭右开；禁止客户端跨租户自算范围 |
| id/version | 不透明string / 正整数；写需CAS版本，创建从1开始 |
| limit/cursor | 默认20、上限50；cursor默认null；末页nextCursor=null |
| 未知/不适用 | null；数值0只表示真实0；无字符串时""，集合时[] |
| clientRequestId | 16—128 ASCII字符；同操作者同动作唯一；同键同载荷重放返回原结果，改载荷IDEMPOTENCY_CONFLICT |

错误集：UNAUTHORIZED（需登录）、CONTEXT_EXPIRED（切身份/撤权）、FORBIDDEN、NOT_FOUND（对象不存在或不可见不泄露存在性）、INVALID_PARAM、VERSION_CONFLICT、IDEMPOTENCY_CONFLICT、AGGREGATION_INCOMPLETE、RETRYABLE、INTERNAL。业务专用码见下节。错误不携带他人资料、堆栈、openid、手机号、密码、验证码或券私密凭证。
金额上限先沿用原订单/手工账校验，不借V2扩大；新券faceValueCents采用1—100000000（0.01—1000000元）作为工程防溢出上限，50/100快捷值分别5000/10000。超出需X改版本，不自动裁剪。金融汇总使用安全整数或高精度中间值，溢出报错，不能返回近似。
本版没有真实钱包/在线支付/提现能力。

## API-01 身份与账号

拟新增 authAccount、activationService；现有login保留微信旧入口并通过适配层创建/读取账号映射。客户端不直接读取敏感集合。

| 集合 | 主键/关键字段 | 唯一性与隔离 |
| --- | --- | --- |
| accounts | accountId、status、createdAt、authVersion、preferences.theme | 平台账号；不含租户经营角色 |
| account_credentials | accountId、kind、verifiedPhoneE164或wechatOpenId、passwordHash参数、verifiedAt | 已验证电话/微信绑定各唯一；仅服务端 |
| tenant_memberships | memberId、accountId、tenantId、role、isActive、version | 首版一用户归属；role可为user/staff/sales/finance，老板资格另表 |
| owner_entitlements | accountId、tenantId、state、activationId | 首版一自有租户；不能前端创建 |
| account_sessions | tokenHash、accountId、transportOpenId、authVersion、expiresAt、revokedAt | 明文token仅一次下发，不入日志；切身份重发上下文 |
| 客户users兼容 | accountId映射、tenant_id、联系资料、原注册时间 | 联系phone不等于凭证phone；旧OPENID映射干跑核对 |

本版工程安全约束：密码12—64字符、允许粘贴/密码管理器；不强制自造字符组合。口令仅成熟密码哈希算法+随机盐，具体库/参数、运行时兼容、速率限制、会话TTL与恢复吊销方案由B01安全设计交X/C核对后才允许生产接入，禁止自制加密或明文。
验证码绑定用途和手机、单次使用、最多5次错误尝试、有效期5分钟、发送间隔≥60秒；必须服务端执行。供应商/收费未授权时只mock，不发短信。登录失败文案统一不泄露账号存在；连续尝试限流，门限在X00安全附件冻结，不由前端承担。
密码重置成功撤销全部旧会话；切身份撤销旧context，但不未经用户允许永久解绑微信。

| action | 请求必需 | 成功data | 条件/失败 |
| --- | --- | --- | --- |
| sendCode | phoneE164,purpose(register/recover/bind) | challengeId,retryAfterSeconds | 供应商未配SERVICE_UNAVAILABLE；真实调用受AUTH闸门 |
| register | challengeId,code,password,clientRequestId | accountId,sessionToken,identities | 电话验证后注册；已存在ACCOUNT_EXISTS，不自动合并 |
| passwordLogin | phoneE164,password | sessionToken,identities,expiresAt | 统一LOGIN_FAILED；不把当前微信自动永久绑定 |
| wechatLogin | 平台登录上下文，不接客户端openid | 同上或needsProfile | 用可信微信上下文，兼容现有login |
| recoverPassword | challengeId,code,newPassword | reset:true | 一次性验证；撤旧session；不接customerId |
| bindWechat | 已登录会话+一次性所有权challenge | bound:true | WECHAT_BOUND_CONFLICT；不能姓名/手机号猜合并 |
| switchIdentity | identity(user/owner),sessionToken | contextToken,role,tenant,needsBinding,needsActivation,contextVersion | 未开通owner只给开通上下文，没有经营租户权限 |
| logout | sessionToken | revoked:true | 幂等；撤本会话上下文 |
| updatePreferences | theme(light/dark),version | preferences,version | 仅本人；不允许写role/phone凭证 |
| updateProfile | 联系昵称/地址/联系phone白名单,version | profile,version | 联系资料修改不能触及credential |
| getContext | contextToken | role,capabilities,tenant,defaultRequestUnit | 停用/转交/角色变更即时按authVersion拒绝旧上下文 |

绑定代理仍用 agentCode.resolve/bind/requestChange/acceptChange 等现有动作；解析不等于绑定，必须明确确认；财务不能审批变更。新客户推广归属的server-signed referralToken由API-03验证。
迁移必须提供干跑数量、冲突清单、映射哈希、可回退步骤；不得更改既有openid/账号含义或在读请求里自动批量回填。

## API-02 开通服务（真实支付锁定）

activationService.status 返回资格、needsActivation和 purchaseMode:"simulation"|"disabled"，不得返回预设实付价格。
previewPurchase 只存在本地预览，不在生产云暴露一个“模拟成功就发码”接口。
redeemActivation 请求 activationCode、tenantName(1—50码点)、publicAgentCode、clientRequestId；公开码复用agentCode现有格式校验，不能另订冲突正则。成功返回tenantId、entitlement、publicCode、nextIdentity。
正式可用开通码必须来源于经授权的后台/核实付款，不接前端paid:true；code只存安全摘要，有效状态与单次使用。原子检查未用码、账号资格、公开码唯一，再创建租户+工作账本+老板资格+消费码状态，重复请求只一套。
专用错误：ACTIVATION_REQUIRED、ACTIVATION_CODE_INVALID、ACTIVATION_CODE_USED、AGENT_CODE_TAKEN、OWNER_ALREADY_ACTIVE、PAYMENT_NOT_ENABLED。
待确认支付结果不得发码；价格、期限、商户、退款等未定，paymentCreate/notify等真实动作不在本轮可执行包，只有受阻任务PAY00。
平台授权日志独立于经营ledger，不把开通费写入租户账；无新超管页面或全部放行逻辑。

## API-03 客户、员工与分配（userList扩展）

V2动作共享permission resolver，财务权限逐动作白名单，不能把旧isAdmin全部替换为manager。

| action | 请求 | data | 权限 |
| --- | --- | --- | --- |
| customersV2 | query:"",sort(nameAsc/registeredAsc/registeredDesc),filter(all/debt/new),period,limit,cursor | items,total,nextCursor,scopeVersion,asOf | manager当前租户全量；sales强制assignedTo=self |
| employeesV2 | limit,cursor | items,total,nextCursor | manager；返回岗位/启用/姓名，不下发凭证 |
| customerDetailV2 | customerId | profile,internalCode,assignedSalesId,version,capabilities | manager或当前本人业务员；非可见对象NOT_FOUND |
| updateCustomerV2 | customerId,contactFields,internalCode,version,clientRequestId | profile,version | manager；编号0—32码点，空即null，不强制唯一 |
| assignSales | customerIds或selectionId,salesMemberId,clientRequestId | jobId,selectedCount | manager，目标必须当前租户有效sales |
| assignmentStatus | jobId | succeeded,failed,pending,itemsErrors | 仅本租户manager，重试按客户幂等 |
| referralCode | 无owner参数 | publicCode,referralToken,qrFileId或null | sales仅本人，签名token不可伪造 |
| setRole | 既有字段+允许sales | 既有返回 | admin，财务禁止；不自动给admin资格 |
| setActive / setStore | 既有请求 | 既有返回 | manager可经营成员启停，禁止停用自己或更改老板资格/平台账号；改代理仍admin，不得混放 |

客户排序在服务端按持久化namePinyinKey+customerId稳定排序；汉字转拼音库版本、空名/多音字处理需在B03测试冻结，不能浏览器locale临时分页排序。注册时间相同时以customerId稳定。
欠款筛选用当前欠款，新客户按原注册时间，不按迁入时间。total是完整权限过滤集合，不是当前页长度。
批量选择：createCustomerSelection 请求筛选/排序范围，返回selectionId、count、expiresAt；snapshot固定客户ID范围，支持include/exclude的跨页编辑；显式按页选与全部选有清楚文案。发券/分配执行时二次校验对象范围与有效性。工程分块200个，数量N不设“只选20/50”的业务上限，持续分页/任务状态可恢复。
归属转交写version和审计，原sales下一次请求立刻失权，已有页清数据；新sales读当前代理全历史。客户数据不因转交迁移或重算注册日。

## API-04 电子/纸券与订单

| 数据 | 字段/约束 |
| --- | --- |
| coupon_batches | batchId、tenantId、faceValueCents、validFrom、validUntilExclusive、selectionId、count、jobStatus、createdBy |
| coupons | couponId、batchId、tenantId、customerId、faceValueCents、validFrom、validUntilExclusive、status、reservedOrderId、reservedAt、redeemedAt、version |
| coupon_events | tenantId、couponId/orderId、eventType、actorAccountId、at、idempotencyKey |
| oil_requests新增 | requestUnit(yuan/litre)、requestedAmountCents或requestedLitres、couponId或null、couponState、schemaVersion |
| oil_records新增 | couponAmountCents、couponType(electronic/paper/null)、couponId或null、paperEvidence、actualPaymentMethods、bookId、schemaVersion |
| ledger_entries附属 | source_type=coupon、direction=expense、amountCents、recordId、customerId、bookId、tenantId、confirmed=true、occurred_at与主记录同期间 |

电子券状态available→reserved→redeemed；available到expired按时间判断；reserved取消释放后按时间回available或expired。已reserved不因时钟过期中断同订单核对。redeemed不自动恢复。
UI有效期包含用户选择的结束日，服务端存下一日00:00的exclusive，显示时转换回结束日，边界不减秒猜测。
face>0，start<end；纯券订单实收0欠款0也合法，只要有效订单总额=券面。无金额的升申报可选券，但提交前不得假称满足面额：服务器预留可检查有效性，完成时以真实金额强校验，若不足不能完成，需按明确取消/换券流程解除；不得用未知单价换算。这是预留不等于抵扣成功。

| action/函数 | 请求 | 成功 | 拒绝 |
| --- | --- | --- | --- |
| coupon.issue | selectionId或明确customerIds、faceValueCents、validFrom、validUntilExclusive、clientRequestId | batchId,jobId,selectedCount | manager；非法期限/跨租户拒绝 |
| coupon.issueStatus | jobId | issuedCount,failedCount,pendingCount,errors,nextRetryAllowed | 每客户/批次唯一，重复请求不重复发 |
| coupon.listMine | status(usable/reserved/all),limit,cursor | items,total,nextCursor,serverNow | user本人，不接别人customerId |
| coupon.detail | couponId | 脱敏券与关联订单 | 仅本人或manager当前租户 |
| oilRequest.createV2 | requestUnit、requestedAmountCents或requestedLitres、expectAt、remark、couponId或null、clientRequestId | orderId,status,couponState,version | 不改变原申报限额；券无效/已占用拒绝 |
| oilRequest.updateStatus | 沿用cancel/terminate等既有入参；V2新增expectedVersion | 原响应+couponState | cancel仅本人待接；terminate仅admin/finance；同时释放；V2禁止accepted→done；所有路径done→terminated返回CORRECTION_REQUIRED |
| oilRecord.completeV2 | orderId,expectedVersion,paidAmountCents,debtAmountCents,actualLitres,actualPaymentMethods,couponType,paperEvidence,remark,clientRequestId | recordId,confirmed,couponAmountCents,consumptionCents | 电子金额服务端读，不接受改face；数量与原状态校验 |
| oilRecord.voidCompletedV2 | orderId,expectedOrderVersion,expectedRecordVersion,note,clientRequestId | orderId,orderStatus,orderVersion,recordId,recordVersion,accountingVoided,couponState,voidedAt | admin/finance；完成单原子冲账；已结清欠款、版本冲突、跨租户或不一致账单拒绝 |
| userList.confirmRecordV2 | recordId,expectedVersion,paperChecked,clientRequestId | recordId,couponExpenseEntryId或null,confirmed:true,version | manager，纸券缺证据/收回确认拒绝 |

actualPaymentMethods只记录方式集合(cash/wechat/bank/transfer)，不推断每种金额；paidAmountCents是合计，有实收至少选一项。旧cash/transfer/credit兼容显示，credit代表旧欠款，不凭空算现金。没有逐方式金额，禁止生成逐方式收款金额图。
paperEvidence={fileIds:[cloudFileId],faceValueCents,remark}；remark是选填string，默认""，最多200码点；面额与照片必填，不额外强制文字备注。本版1—5张，每张≤10MiB，jpeg/png，验证真实MIME、租户/操作者临时上传绑定，非任意外链。图片上传失败保留输入；预览示意照片不能成为生产凭证。此为工程文件约束，可经X变更，不是自动识券能力。
不提供裸coupon.redeem给前端，核销仅确认流程内部执行。纸券按orderId防重复记账，不能防两笔订单上传同一原纸券，确认文案必须说明人工责任。
原子提交要求：订单确认、电子券状态、主入账、附属支出、幂等结果同时提交。B07先证明当前云SDK事务/唯一索引支持范围；若不能保证需X审议一致性方案，禁止“先核销再尽力记账”。系统确定性键 coupon-expense:<recordId>，租户+record唯一；失败注入后全部0次，重试后各1次。

完整成功示例：
~~~json
{"action":"completeV2","schemaVersion":2,"contextToken":"ctx","orderId":"o700","expectedVersion":2,"paidAmountCents":50000,"debtAmountCents":10000,"actualLitres":80,"actualPaymentMethods":["cash"],"couponType":"electronic","clientRequestId":"complete-o700-0001"}
~~~
电子券面额由该order预留的couponId读取10000，不从以上请求推断；消费70000。确认返回：
~~~json
{"code":0,"data":{"recordId":"r700","couponExpenseEntryId":"coupon-expense:r700","confirmed":true,"version":2}}
~~~
专用错误：COUPON_UNAVAILABLE、COUPON_RESERVED、COUPON_FACE_EXCEEDS_ORDER、COUPON_OWNER_MISMATCH、PAPER_EVIDENCE_REQUIRED、PAPER_NOT_CHECKED、ORDER_STATE_CONFLICT、LINKED_ENTRY_READONLY。
若最终消费额小于已预留券面额，禁止核销及完成；返回选择取消/调整合法业务数据，不暗中丢弃券或以负欠款补齐。

R8 完成单作废（2026-11-28）：`voidCompletedV2` 必须在同一事务内把订单写为`terminated`，把关联主账单和券附属账软删除并退出消费、收入、欠款与统计；保留原金额、确认状态和审计版本。电子券未过期恢复`available`、已过期恢复`expired`，纸券不自动恢复。客户已有欠款结清累计时返回`RELATED_DEBT_CONFLICT`并要求人工先处理回款；该接口不执行真实现金或微信退款。

`createV2`、`updateStatus`、`completeV2`、`voidCompletedV2` 的幂等键必须在写事务内再次读取：同键同载荷返回第一次成功`data`，同键异载荷返回`IDEMPOTENCY_CONFLICT`。事务外读取只能作为快速路径，不能作为并发正确性依据。

## API-10 历史功能退役与会员虚拟支付（2026-11-28，已实施）

### 退役口径

`workbench`、`staff/schedule`不再注册到`app.json`，源码保留用于回滚与审计。`serviceList.*`、`shiftList.*`统一返回`{ok:false,code:"FEATURE_RETIRED"}`且不得写库；迁移兼容门禁不在普通业务修复中删除。

`ledgerList`退役`createAmendment/getAmendment/updateAmendment/confirmAmendment/withdrawAmendment`，统一返回`code:"FEATURE_RETIRED"`且不建草稿、不消费幂等键、不改业务集合。继续支持：

- `updatePendingV2`：`{bookId,recordRef,expectedVersion,patch,contextToken,clientRequestId}`，仅未确认记录。
- `correctRecord`：`{bookId,recordRef,expectedVersion,patch,paperChecked?,contextToken,clientRequestId}`，已确认记录保存即生效；版本不符`AMENDMENT_STALE`，同键异载荷`IDEMPOTENCY_CONFLICT`，纸券变更须`paperChecked:true`，写原账并留下前后版本与逐字段审计。

### 会员商品

R11 起两档会员各有三种时长。由服务端按 `planCode` 和 `term` 确定金额、时长与额度。R12 对存量记录按已知等级代码显示现名，不更新历史名称字段。

| 等级代码 | 名称 | month · 30 天 | quarter · 90 天 | year · 365 天 | 活跃成员上限 |
| --- | --- | ---: | ---: | ---: | ---: |
| `premium` | 初级会员 | 5000 分 | 13500 分 | 48000 分 | 100 |
| `supreme` | 高级会员 | 10000 分 | 27000 分 | 96000 分 | 1000 |

免费版代码为 `free`，上限 10 人。道具 ID 仅用于平台匹配，两张季卡的后缀 `_120` 不参与时长计算。完整名称和 ID 见[商品对照表](../../migration/r10-payment-checklist.md)。

### `paymentService`

请求均需 `schemaVersion:2`、动作名和短会话 `sessionToken`。用户、租户与支付身份由服务端核实。客户端不得传入价格、天数、额度或收件人。

- `listMembershipCards` 返回当前可售的 `cards`。开关关闭或商品配置不合格时，对应卡不进入列表。
- `createMembershipOrder` 接收 `planCode, term, loginCode, clientRequestId`，旧请求省略周期时按月卡处理。服务端校验微信登录身份后构造支付参数，返回订单标识、档位、周期、分金额和状态。待付款订单带 `payData` 和可用的 `renewalTemplateId`。同一请求键改档位或周期会触发幂等冲突。配置缺失和容量不足分别返回 `PAYMENT_NOT_ENABLED` 与 `PLAN_CAPACITY_TOO_LOW`。
- `queryMembershipOrder` 接收 `orderId`，已发货订单直接返回。未发货订单先核对付款人、环境、OfferID 和商品。主动查单仅在平台状态为 2，且单号、金额、实付、微信订单号和订单类型校验通过后发货。状态 3、4 不靠主动查单补发。
- `subscribeRenewalReminder` 仅接收本人订单号与模板 ID。可在发货前后登记，登记不授予权益。定时器只领取已发货、仍为最新订阅、老板权限有效且在目标日期内的订单。
- 旧 0.10 元测试接口不授予会员、老板或成员额度。

### 发货与回调

`paymentCallback`处理`xpay_goods_deliver_notify`。回调载荷只用于定位订单和提供商品/数量线索，服务端必须再调`/xpay/query_order`，核对订单号、实付、订单金额、微信订单号和订单类型。发货通知路径允许平台状态 2 或 3，商品 ID、付款人和数量须与原订单匹配。前端success、单独回调和未查单记录均不能授益。

同一订单以`appliedAt`和幂等checkpoint只发一次权益；重复通知成功返回。查单兜底与推送并发只能一次扣加有效期、一次增加usage/scope版本。回调处理失败必须返回非成功，让微信重试。旧CloudPay测试回调缺`returnCode/resultCode`、商户号不匹配、金额/openid不匹配时失败关闭。

### 权益计算

同档会员可在到期前任意时间续费。服务端确认发货时，若原会员仍有效，从原截止时间顺延所购天数。若已到达截止时刻，按新购从确认时间起算。换档当前沿用剩余时长，立即采用目标额度，活跃人数超过目标额度时拒绝降档。到期后有效等级回落免费版，不删除已有成员。前端仅展示云端返回的权益。

### 客户端边界

会员页先读取套餐和等级，用户点击后依次获取登录凭证、建单、核对返回档位和金额、保存待确认订单、发起微信虚拟支付。支付成功回调内可申请一次到期提醒，拒绝或登记失败不影响查单。取消支付清理待确认订单。未确认时先查原订单，避免重复付款。发货后刷新云端等级。到期日前第 3 天按北京时间提醒一次，不自动扣款。

## API-05 账本与导出

ledgerBook新增list/create；list只manager当前租户，返回bookId,name,type(work/manual),version,isDefault。create={name,clientRequestId}，name1—30码点，同租户重名拒绝BOOK_NAME_EXISTS；创建结果所有manager可见，type服务端固定manual。默认工作账本只可由租户初始化创建。
ledgerList现有list/overview/annualOverview/detail/addManual/updateManual/confirmManual/remove扩展schemaVersion2+bookId；旧无bookId只适配work。所有详情依record本身校验bookId，跨账本与跨租户都不能穿透。
手工记账请求direction,category,amountCents,occurredAt,remark,bookId,clientRequestId；server写confirmed，客户端不能指定false/owner。普通手工收入不进客户消费，债务回收专用路径不进手工本。

ledgerExport.create兼容旧`{bookId,periodType:"month"|"year",period,includePending:true,clientRequestId}`；新增`{bookId,periodType:"range",startDate,endDate,includePending:true,includeImages,clientRequestId}`→jobId,status:queued。`startDate/endDate`为上海自然日`YYYY-MM-DD`，结束日含当天，最长366天；`includeImages=true`时导出`remarkFileIds`与纸券`paperEvidence.fileIds`。
ledgerExport.status={jobId}→queued/running/succeeded/failed；成功返回fileName,fileId,downloadToken,expiresAt,rowCounts,totals,asOf,sha256,startDate,endDate,rangeDays。`rowCounts`补`images,imagesEmbedded,imagesMissing`。`totals`保留旧`incomeCents,expenseCents,balanceCents`，另返回`accountingIncomeCents,accountingBalanceCents,receivableCents,receiptCents,couponCents,debtCents,customerCount,operatorCount`供财务摘要和勾稽。
ledgerExport.download={jobId,downloadToken}每次再授权，失权/过期拒绝。工程有效期15分钟，过期重新生成访问令牌；文件保留上限24小时后清理仅生成文件，不删业务账。禁止公开永久链接。
审计底稿列：账本、账目ID、主记录ID、关联附属ID、发生时间、确认时间、确认状态、类型、对象客户、收入分、支出分、实收分、券分、原始欠款分、备注、元数字列、备注图片数；追加客户名称、门店名称、门店地址、业务员/经办人、操作岗位、用途、来源、确认人、本单应收(元)、本单欠款(元)、应收分、欠款分。每一笔订单账/手工账必须独立成行，不允许只导出汇总。
工作簿顺序：`全部账单明细`→`财务摘要`→`月度汇总`→`客户往来`→`业务员业绩`→`用途分类汇总`→`统计图`→`图片附件`→`已确认`→`待确认原单`→`待确认更正`→`数据说明`。`全部账单明细`必须为第一张且打开时激活，列：序号、账单编号、发生/确认时间、确认状态、交易类型、收入、支出、客户、门店名称、门店地址、业务员/经办人、岗位、来源、用途、应收、实收、券、欠款、备注、图片数。财务摘要和全部维度汇总只聚合已确认行；待确认仅进入明细与审计分表。统计图是原生柱状图，日期范围≤62天按自然日、否则按自然月。图片附件逐张列出账目、客户/门店、业务员、备注、序号、嵌入/缺失状态，不返回raw fileId；图片不可读取必须显式标记，不能静默省略。
电脑端使用标准xlsx；逐笔明细启用自动筛选，冻结标题和前3列（序号、账单编号、发生时间），A4横向打印并重复表头。小程序电脑端优先`openDocument`，失败后尝试保存本地文件并提示用Microsoft Excel/WPS打开。
收入/支出不双算主附属，回款有专属类型。文件中的=、+、-、@开头文本按纯文本写，禁止公式注入；除业务明确授权导出的备注图片外，不导出手机号、openid、凭证编号等无必要敏感字段。
全量稳定游标导出，rowCounts与查询快照一致；超大分多个sheet保持总数，不能截断为前5000。导出期间新增数据用asOf快照口径，不能一页新一页旧。

## API-06 统计V2与容量

statistics动作保留moneyOverview/customerOverview/customerRanking/customerDetail，schemaVersion2接受finance/admin；sales只customerDetail且本人归属，不能借参数调用全租户概览。
moneyOverview需bookId，客户三动作固定经营work范围，忽略自定义book是不安全：传manual应INVALID_PARAM，不能伪装手工账消费。
公共data：schemaVersion:2,currency:"CNY",timezone:"Asia/Shanghai",periodType,period,start,endExclusive,asOf,complete:true,aggregationVersion,series。series每项bucket,label,partial,未来值null；past=0。金额均整数分，纵轴换元仅展示。

moneyOverview：
~~~json
{"code":0,"data":{"schemaVersion":2,"bookId":"work","periodType":"month","period":"2026-10","timezone":"Asia/Shanghai","currency":"CNY","start":"2026-10-01T00:00:00+08:00","endExclusive":"2026-11-01T00:00:00+08:00","asOf":"2026-10-09T12:00:00+08:00","complete":true,"aggregationVersion":2,"incomeCents":60000,"actualReceiptsCents":50000,"couponIncomeCents":10000,"expenseCents":10000,"couponExpenseCents":10000,"balanceCents":50000,"series":[{"bucket":"2026-10-01","label":"1日","incomeCents":0,"expenseCents":0,"balanceCents":0,"partial":false}],"composition":[{"key":"coupon","label":"代金券","direction":"expense","amountCents":10000}]}}
~~~
示例series为单桶示意；真实月响应必须含完整28—31桶，不能照抄仅1桶。year必须12桶。

customerOverview.data 在公共字段外含 registeredCustomerCount、newRegisteredCustomerCount、consumingCustomerCount、consumptionCents、orderCount、series。
series条目={bucket,label,consumingCustomerCount,newRegisteredCustomerCount,consumptionCents,partial}；统计整月去重人数不是逐日人数之和。
customerRanking请求periodType,period,limit,cursor；返回items,total,nextCursor,asOf，每项customerId或null,displayName,internalCode|null,consumptionCents,orderCount,rank,detailAvailable。排序消费降序，同额customerId稳定；同名不合并。
customerDetail请求customerId+period；返回profileSummary（只当前可见）、consumptionCents,actualReceiptsCents,originalDebtCents,couponCents,orderCount,actualLitres,currentDebtCents,debtAsOf,series,recentRecordsCursor。actualReceiptsCents这里指期间有效订单实收，不混回款；全局moneyOverview收款含期间欠款回收。前端标题必须解释不同口径。

服务端全量汇总：保持稳定_id排序；5000护栏不能简单删除并无限扫描。B08建设版本化聚合/可恢复重建和源记录校对；租户+账本+期间+版本隔离，订单确认、软删除、回款、券附属与客户迁入迁出使对应桶失效或更新。人数去重需客户集合/贡献映射，不能把每日人数相加。
容量夹具5001、10001条均须完整；如聚合未就绪返回AGGREGATION_INCOMPLETE/retryable:false或带后台job状态，不返回partial总数，不一直提示“稍后重试”。任何真实云容量/延迟目标须用基准测试量测后X签字，不承诺离线机器毫秒数代表生产SLA。
旧schema1客户端不可收到混单位或新coupon占现金的响应；部署顺序兼容服务器先→客户端→观察→经批准关闭旧入口。财务统计由新权限resolver允许，旧接口禁止绕过对象/租户，但不能再保留已失效的“财务一律不能统计”。

## API-07 私有备忘

staffNote actions=list/detail/create/update/pin/remove。
staff_notes：noteId,tenantId,ownerAccountId,title,body,isPinned,version,deleted,clientRequestId,createdAt,updatedAt。owner/tenant服务端确定；索引tenant+owner+deleted+isPinned+updatedAt+_id，所有动作都校验本人/有效staff或sales。
list={query:"",limit:20,cursor:null}→{items:[{noteId,title,excerpt,isPinned,version,updatedAt}],total,nextCursor}；excerpt最多100码点，search标题/正文按字面匹配，服务端全量权限过滤，正则特殊字不执行。
detail={noteId}→完整body和version。
create={title:"",body,isPinned:false,clientRequestId}→noteId,version:1,savedAt；空标题取首行截至50。
update={noteId,title,body,expectedVersion,clientRequestId}→version+1,savedAt。
pin={noteId,isPinned,expectedVersion,clientRequestId}；remove={noteId,expectedVersion,clientRequestId}软删除。
正文1—5000码点，title≤50；空白正文拒绝。重复create同key同内容仅1条，改内容冲突；CAS失败：
~~~json
{"code":"VERSION_CONFLICT","message":"备忘已在其他设备修改，请选择保留本地或重新载入","requestId":"note-trace","retryable":false}
~~~
仅对象所有者可另取当前版本；错误不能向非所有者暴露正文。冲突保留本地输入，不自动覆盖。切身份后不可跨账号恢复草稿。管理员无特殊通道。

## API-08 设置、单位与平台预留

tenantSettings.get/update（拟新云函数）：仅manager更新defaultRequestUnit(yuan/litre)，version CAS；请求不含tenantId，由context确定。get当前用户可读默认值和对外已配置联系信息，不能下发平台私密参数。
账号theme存accounts.preferences，租户unit存租户设置，切账号/租户不串。联系未配返回null，前端不编电话号码。
新请求二选一：yuan用requestedAmountCents；litre用requestedLitres。二者同传INVALID_PARAM，旧amount只有无schemaVersion旧动作按升。结果保留requestUnit和原输入，不依当前默认重新解释历史。

平台独立边界：租户管理、代理码治理、平台授权、审计后续再设。users.platform_admin/旧名单并存要核对，禁止借admin或前端platform:true全部放行。已有后台超管操作保留，不自动升级成跨租户通用读写。

## API-09 索引、发布与审计

必须提交的索引清单（名称可在X00按平台限制冻结，字段语义不可漏）：
- coupons tenantId+customerId+status+validUntilExclusive；批次+customerId唯一；reservedOrderId条件唯一或事务保证。
- coupon_events tenantId+couponId+at；核销事件idempotencyKey唯一。
- ledger_books tenantId+nameNormalized唯一；每tenant仅一个work。
- ledger_entries tenantId+bookId+occurred_at+_id；tenantId+recordId+source_type=coupon唯一（平台不支持条件唯一用确定性ID）。
- users tenant_id+role+is_active+namePinyinKey+_id；assignedSalesId需进入业务员索引；registeredAt和欠款物化字段的筛选索引。
- notes私有复合索引；account凭证验证后唯一；session tokenHash唯一；导出tenant+creator+createdAt。
- 聚合tenant+book+period+version+bucket；客户贡献tenant+customer+bucket+version。

缺失字段参与唯一索引问题必须用无字段的旧记录测试，不能重演历史坑12。
审计记录操作人内部ID、租户、对象、动作、前后版本和关联键，不记密码、验证码、token明文或完整手机号。日志脱敏；图片/导出文件访问需对象校验。敏感集合仅管理端读写。
所有真实数据迁移/集合索引创建/部署/云验证需单独授权。上线包提交：接口差异、兼容开关、干跑结果、回退步骤、备份验证、实际上传版本、云回下载SHA、可停止条件。

## X00 冻结附件（2026-10-09，X 签发）

本附件冻结以下工程边界。改变任一条须由 X 升版本、标注受影响 caseId（NUM 组）并通知持有包的 A/B/C；未升版本前执行者不得自行解释。本附件不授权真实支付、短信、生产迁移、云写、部署与提交。

### X00-F1 基线与指纹

- 规格版本 JADE-V2.0；代码基线 HEAD `db77f66b7bfdd2d5c018299be0fa610c63b77a3e`；未提交 R4-R4 候选保留，不得按 HEAD 还原工作区。
- 受保护基线 585 文件（`output/jade-v2-spec/baseline.json`）本次逐文件复核 **585/585 MATCH、0 漂移、0 缺失**；证据 `output/jade-v2-delivery/X00/checks.log`。
- 视觉基准 JADE-V2-PREVIEW-01（114155 B / `32327147d362f6d06ee03e014433aca547c3a97d04331d73c9c9798e22492e5e`）；本包复核 90 用例 ID 唯一、44 页唯一。

### X00-F2 信封与兼容（冻结）

- 新 V2 动作请求＝`schemaVersion:2`＋`action`＋`contextToken`（匿名认证动作除外）＋`clientRequestId`（写）；成功 `code:0`；错误＝字符串码＋`requestId`＋`retryable`。
- 旧动作保持原名与原信封；`utils/cloud` 兼容层按“**旧 `ok` 布尔优先**”判定，不因 `code` 出现而误判；前端业务层只接规范化 `data`。
- 客户端传 `role/tenantId/ownerId/platform` 等身份声明一律 `INVALID_PARAM`；身份只从已验证会话取。
- **保留字段清单（X00-F2 明细，伪造即 `INVALID_PARAM`）**：`role`、`tenantId`、`tenant_id`、`ownerId`、`owner`、`platform`、`platform_admin`、`openid`、`accountId`、`memberId`、`userId`、`scope`、`isAdmin`、**`identity`**、**`authVersion`**（`identity`/`authVersion` 由 B02 按 C00-F4 补齐；清单变化须 X 升版本）。
- 未知/不适用＝`null`；数值 `0` 只表示真实 0；旧 `paid_amount/debt_amount` 仍元，新 `*Cents` 整数分，转换用十进制精确（禁止 100 倍浮点混乱）。

### X00-F3 认证安全附件（B01 实现、C00 独立核对；工程约束，不是业务决策）

| 项 | 冻结门限 |
| --- | --- |
| 口令 | 12—64 字符；仅成熟库（bcrypt / scrypt / PBKDF2-HMAC-SHA256，库内随机盐 ≥16B），成本不低于 PBKDF2-SHA256 100,000 次或等价；禁止自制、可逆、明文；口令/验证码永不入日志 |
| 会话 | token ≥256bit 不透明随机，服务端只存摘要；TTL ≤2h、滑动续期上限 12h；改密/停用/切身份 → `authVersion+1`，旧会话与旧 context 立即失效 |
| 上下文 | `contextToken` TTL ≤10min；每次请求服务端复核 `authVersion/tenant/role/成员资格` |
| 验证码 | 单次使用、5 分钟有效、最多 5 次错误、重发间隔 ≥60s、同手机号 24h ≤10 条；必须服务端执行；供应商未授权时只 mock |
| 登录限流 | 同账号 15 分钟 ≥10 次失败 → 锁 15 分钟；同来源 IP 15 分钟 ≥30 次 → 锁 15 分钟；统一 `LOGIN_FAILED`＋`retryAfterSeconds`，不泄露账号是否存在 |
| AUTH 闸门 | DEC-03 未授权前不得生产发短信、不得上线密码凭证功能；收费供应商不由模型选 |

### X00-F4 索引冻结

- 索引语义清单按 API-09 不变。**创建/变更云索引属真实云写操作**，须逐索引提交（名称、字段、顺序、唯一性、条件唯一或“确定性 ID”兜底）经 X 批准后执行；本附件不授权任何云创建。
- 缺失字段参与唯一索引必须用旧无字段记录实测（历史坑 12）；索引名在批准记录中随批次冻结。

### X00-F5 签发与复审

- 本包签发矩阵见 [IMPL-07 签发矩阵](implementation-plan.md#impl-07-x00-签发矩阵2026-10-09)：**B01 与 A01 即签**；C00 起按依赖串行；PAY00 受阻。
- 任一冻结项变化＝X 升版本＋影响面 caseId 更新＋任务书重发；执行者不得用“同义实现”绕过。

### X00-F6 集合登记与命名归属（2026-10-09 追加，采纳 B01 的 R-JV2-B01-01）

- **客户端集合常量**（云函数内的 `COLLECTION_*`）必须与 `utils/config.js` 的 `CONFIG.COLLECTION` 全等——`run-consistency` K-11 覆盖这一族，**不得**为绕过 K-11 把服务端专用集合塞进客户端 config。
- **服务端专用集合**（不进入客户端 config、K-11 不覆盖）集中在云函数内的独立常量块（现为 `V2_COLLECTIONS`）并在此登记。当前已登记：

| 集合 | 归属 | 引入包 |
| --- | --- | --- |
| `accounts` | 平台账号（不含租户经营角色） | B01 |
| `account_credentials` | 凭证（密码哈希参数/已验证电话或微信） | B01（设计）／B02（动作） |
| `tenant_memberships` | 账号在租户内的岗位与启停 | B01 |
| `owner_entitlements` | 老板开通资格 | B01 |
| `account_sessions` | 会话（仅存 tokenHash） | B01 |
| `tenant_settings` | 租户设置（`defaultRequestUnit` 等） | B01（登记）／B02/A07（动作） |
| `auth_challenges` | 验证码挑战（摘要/用途/目标/过期/尝试数） | B02 |
| `activation_codes` | 开通码（只存安全摘要/状态/单次使用/关联资格） | B02 |
| `auth_throttle` | 登录限流窗口计数（账号/IP） | B02 |
| `request_keys` | 写动作幂等键与结果（`clientRequestId`） | B02（须随实现提交 TTL/清理策略，保留 ≥24h；唯一键 `tenantId+accountId+action+clientRequestId`） |
| `ledger_books` | 账本行（`type:work/manual`，每 tenant 仅一个 work） | **B02（开通事务内初始化 work 行）／B05（完整 list/create 与共享动作）** |
| `staff_notes` | 私有备忘（owner/tenant 强制；索引语义见 API-07） | B04 |
| `export_jobs` | 导出任务（jobId/状态/asOf/rowCounts/sha256/授权与过期；文件保留上限 24h） | B05 |
| `coupon_batches` | 发券批次（selectionId/面额/有效期/jobStatus；`jobId=batchId`） | B06 |
| `coupons` | 电子券（状态机 available→reserved→redeemed；reservedOrderId；version） | B06 |
| `coupon_events` | 券状态事件（`idempotencyKey` 唯一；状态事件单一来源） | B06 |
| `stat_aggregates` | 统计聚合桶（tenant+book+period+version+bucket；版本化重建与失效） | B08 |
| `customer_contributions` | 客户去重贡献映射（tenant+customer+bucket+version） | B08 |
| `aggregation_jobs` | ~~聚合重建任务~~ **B08 未使用（重建进度存 `stat_aggregates` meta 行）→ 撤销登记** | B08（撤销） |

- 后续 B 包（B02—B08）新增服务端专用集合时：**先在此表登记**（X 在批准索引时同步），再实现；未登记者不得建集合、不得建索引。新增集合的创建/索引仍属真实云写，须逐项授权（X00-F4）。
- **租户表达（2026-10-09 裁定，答 B02 §10 上报）**：**不引入独立 `tenants` 集合**——租户＝记录上的 `tenant_id` 字符串，租户级设置落 `tenant_settings`；开通事务创建的是「租户标识＋该租户的 work 账本行＋老板资格＋公开码状态」，不是"tenants 表的一行"。
- **work 账本确定性 ID**：`bookId = 'work:' + tenantId`（API-09「平台不支持条件唯一用确定性 ID」），保证「每 tenant 仅一个 work」不需要条件唯一索引；B05 的 list/create 必须沿用该 ID 生成规则。
