# 磊记会员虚拟支付｜六种会员卡与沙箱验收

2026-12-21 · 项目 9 · [R12 沙箱操作手册](../60-runbook.md) · [R10 任务书](../../tasks/r10-ledger-payment-20261220.md) · [R11 任务书](../../tasks/r11-membership-reminders-20261221.md)

**已知进度**　需求方已在小程序后台签署虚拟支付协议。2026-12-21 截图显示开发版本已建六个道具，全部未发布，价格与本地一致。需求方确认两张季卡图片已改。基础配置截图的 AppID 与项目一致，已显示 OfferID 和沙箱、现网 AppKey 查看入口，平台路径与苹果 IAP 开关均关闭。R17 在 test 核实两支付函数环境标识为 1，OfferID 为 1450769587，六款道具已按截图配置。新单、长卡、查单、旧支付与提醒开关关闭，两个支付函数均未配置支付密钥及小程序密钥。尚未验收真实发货、退款、密钥、模板和平台审核。

## 一、管理员先做什么

1. 登录[微信公众平台](https://mp.weixin.qq.com/)，选中项目 9 的小程序。确认 AppID 为 `wx18411c8100c8cf95`，进入虚拟支付管理页面，查看功能状态。若显示审核中或待补材料，先按页面提示处理。签约记录本身不能证明已可收款。
2. 发布前核对两张季卡商品图与详情均为 90 天。若换图时重建了商品，同步核对实际 ID。使用普通道具直购，仅手动购买。对照名称、价格、权益说明和启用状态。记录后台实际的商品 ID，不能用会员代码猜测商品 ID。若有审核，等相应商品通过。
3. 在基础配置中找到 OfferID 和对应环境的 AppKey。AppSecret 来自同一小程序的开发配置。只由管理员在云端录入密钥，不发到聊天，不上传截图，不保存到前端、Git 或验收日志。若找不到既有密钥，先联系管理人，避免重置导致其他业务中断。
4. R17 已用官方 CLI 部署并核对 test 函数。项目仍默认连接 cloud1，不能将控制台选择 test 视作前端已切换。
5. 先核实独立测试环境和权限，避免覆盖正式路由。在[云开发控制台的消息推送配置](https://docs.cloudbase.net/practices/use-wechat-message)查看已有规则。测试环境部署和回读完成后，按[虚拟支付事件说明](https://github.com/TencentCloudBase/CloudBase-AI-Toolkit/blob/main/config/source/skills/cloudbase-wechat-integration/references/virtual-payment.md)核对消息类型 event，订阅 `xpay_goods_deliver_notify` 并将受信任路由指向本项目的 `paymentCallback`。核对真实事件格式和应答。若页面只提供 HTTP URL，需要另核对网关验真、解密和转发。不能把函数名填作网址或将未经验证的公网请求直接接入。iOS 另核 Apple IAP、商品和客户端支持情况。

| 会员代码 | 商品名称 | 开发版本道具 ID | 单价 | 天数 | 成员上限 |
|---|---|---|---:|---:|---:|
| premium | 初级会员月卡 | huiyuan1_30 | 50 元 | 30 | 100 |
| premium | 初级会员季卡 | huiyuan1_120 | 135 元 | 90 | 100 |
| premium | 初级会员年卡 | huiyuan1_365 | 480 元 | 365 | 100 |
| supreme | 高级会员月卡 | huiyuan2_30 | 100 元 | 30 | 1000 |
| supreme | 高级会员季卡 | huiyuan2_120 | 270 元 | 90 | 1000 |
| supreme | 高级会员年卡 | huiyuan2_365 | 960 元 | 365 | 1000 |

月卡沿用旧价。季卡为 3 张月卡的九折，年卡为 12 张月卡的八折。需求方已确认两张季卡均为 90 天，售价不变。两张季卡的 ID 仍以 _120 结尾，仅作标识，代码按 quarter 发 90 天。若后台改了 ID，务必同步修改对应映射。表格是 test 关闭态的配置值，最终 ID、审核和发布状态仍需后台复核。使用固定天数，商品说明中写清天数。油品和业务订单不接入支付。旧 0.10 元接口与会员权益无关。

同档未到期随时续费，从原到期时间顺延。服务端发货时若已到期，按新购，从发货确认时间起算。无宽限期或自动扣款。换档沿用原有逻辑，立即切换额度并保留剩余时长，低于已使用额度的方案会被拦截。开放长周期前应确认换档口径，尤其是初级年卡剩余时长能否全部带入高级会员。

## 二、云端需要填写什么

沙箱只在 test 隔离环境联调，核对测试包、云函数、数据库和发货路由均指向 test。正式业务库为 `cloud1-d0g54l5o1508c879f`。由授权管理员在云函数环境变量中分别设置，保存后核对生效版本。下表说明启用条件，R17 仅回读 test 的非敏感配置及密钥是否存在，未读取生产配置。

| 变量 | paymentService | paymentCallback | 填写内容 |
|---|---|---|---|
| MINIPROGRAM_APPID | 必填 | 必填 | 项目 9 的 AppID |
| WX_APP_SECRET | 必填 | 必填 | 当前小程序 AppSecret，仅云端 |
| VIRTUAL_PAY_APP_KEY | 必填 | 必填 | 同一环境的虚拟支付 AppKey，仅云端 |
| VIRTUAL_PAY_ENV | 必填 | 必填 | test 沙箱填 1 并配沙箱 AppKey。正式环境显式填 0，正式业务库拒绝沙箱 1 |
| VIRTUAL_PAY_OFFER_ID | 必填 | — | 后台 OfferID |
| VIRTUAL_PAY_PRODUCT_PREMIUM | 必填 | — | huiyuan1_30（30 天） |
| VIRTUAL_PAY_PRODUCT_SUPREME | 必填 | — | huiyuan2_30（30 天） |
| VIRTUAL_PAY_PRODUCT_PREMIUM_QUARTER | 选填 | — | huiyuan1_120（90 天） |
| VIRTUAL_PAY_PRODUCT_PREMIUM_YEAR | 选填 | — | huiyuan1_365（365 天） |
| VIRTUAL_PAY_PRODUCT_SUPREME_QUARTER | 选填 | — | huiyuan2_120（90 天） |
| VIRTUAL_PAY_PRODUCT_SUPREME_YEAR | 选填 | — | huiyuan2_365（365 天） |
| MEMBERSHIP_LONG_CARDS_ENABLED | 保持 0 | — | 确认价格、时长、换档规则并通过审核后才考虑改 1 |
| VIRTUAL_PAY_QUERY_ENABLED | 当前 0 | — | 准备好后先开查单。存在未决订单时，停开新单仍须保留查单 |
| VIRTUAL_PAY_NOTIFY_SOURCE | — | 暂空 | 先核实微信云推送真实来源值。仅匹配来源且无客户端身份、无 HTTP 包装才进入处理 |
| MEMBERSHIP_PAYMENT_ENABLED | 先填 0 | — | 新单开关。只有具备受控实测条件且获准后才改 1 |
| PAYMENT_ENABLED | 保持 0 | — | 旧测试入口，勿用于开通会员 |

上线前检查 `payment_orders`、`tenant_subscriptions`、`tenant_settings` 和 `owner_entitlements` 的管理端权限、字段和索引。确认两函数可访问微信服务、平台推送能够到达，核对超时设置和实际响应耗时。R7 历史回读曾为 3 秒，当前网络客户端单次超时为 10 秒，多次网络往返需实测。不能用延长函数超时代替平台应答要求。

## 三、开发与验收顺序

1. 离线回归和独立复核后，按[沙箱操作手册](../60-runbook.md)核实 test 环境、权限、集合与登录。仅在获准后部署和回读，先 paymentCallback 后 paymentService。R10 的 userList、ledgerList 和 R8 的 oilRequest、oilReminder 单独处理。
2. 两端都要显式填写 `VIRTUAL_PAY_ENV=1`。先验证初级会员月卡沙箱订单，核对额度、期限和重复通知。测试环境若指向现网支付或消息路由无法隔离，停止联调。正式发布前另核类目、资质、备案和隐私说明。
3. 开发者工具编译、预览。实测使用授权测试账号和代理，避免触碰真实客户账。先在新单关闭时验证无法拉起付款，再检查错误环境、缺配置、商品映射、断网重进和取消路径。确认发布范围能限制到测试对象。**新单开关按整个云函数生效，不是测试人员白名单**，已有可调用版本时不能仅靠隐藏页面控制范围。
4. 确认退款、争议与已付未到账处理人和流程。当前回调主要处理发货，未完成退款通知与权益回收验收。真实付款和正式发布均需单独授权。付款前由付款人确认套餐、金额、账户与实际扣款，不能承诺自动退款。
5. 仅在另行获准的现网实测中，选择初级会员月卡将实际支付 50 元。授权后由付款人亲自完成微信确认。记录支付前的会员等级、有效期、额度和脱敏订单标识。核对微信账单、云端同一订单、发货推送、服务端查单和页面结果。状态 applied、权益仅发一次、额度为 100、有效期按规则增加 30 天才算通过。升级和续费按既有规则复核，不能以客户端 success 判定到账。
6. 支付后断网或中途退出，回到会员页查询原订单。重复查询和重复推送不应二次增加权益。未确认时不要再次付款。Android 与 iPhone 分别留存机型、微信版本和结果，未测项目逐项记录。

## 四、异常处理

- 发生金额不符、重复发货或已付未到账，先停止新单。保持查询、回调、旧订单所需配置和日志可用，按原订单核对。不要清空订单、手工覆盖权益、切换密钥环境或直接再次收款。
- 页面查单只在付款后、重进或用户主动查询时执行。未配置独立的后台定时补偿任务。发生推送丢失且用户未返回时，需要运营侧核查未决订单。
- 发现历史账目差异，先按授权只读核账。确认原始凭据后再制定补账方案。本轮未修写历史数据。

## R11 一次性到期提醒

1. 在微信公众平台「订阅消息 → 我的模板」中查看已选的会员到期模板。使用该模板的模板 ID，不能把场景名或字段占位符填进去。无需提供 AppSecret、AppKey 或任何密钥。
2. 在 paymentService 和 membershipReminder 各配置相同的 `MEMBERSHIP_REMINDER_TEMPLATE_ID`。两处 `MEMBERSHIP_REMINDER_ENABLED` 默认关闭，核对模板、触发器、调用权限和索引后才改为 1。模板有三个字段。short_thing1 填初级会员或高级会员，time2 填北京时间到期时间，thing3 填「会员即将到期，可按需手动续费」。
3. 用油提醒的 oilRecord 和 oilReminder 保持 `OIL_REMINDER_ENABLED` 未设置或为 0。核对云上旧油量定时任务是否仍在运行。本地关闭不影响尚未更新的云端。
4. 核对 payment_orders 为管理端读写，建议联合索引 status、renewalState、membershipEndsAt 升序。membershipReminder 配置 subscribeMessage.send 和 membershipRenewal 定时器，核对云端时区与事件类型。到期日前第三天按北京时间筛选，当日 09:00 到 18:50 每十分钟处理一批，每批最多 50 单，15 秒后不再领下一单。首批后只处理仍等待的订单。超量、发送失败或领取后中断需要查阅状态，不能保证送达。没有每日重复提醒。
5. 每次真实支付成功回调内申请一次授权，用户拒绝不影响查单。微信可能沿用用户之前的选择。确认发货后才有可发送的到期时间。续费或升级后仅最后生效的订单可触发，到期日前第三天之外不补发。定时任务按订单先领取再发送，结果未知不自动重试。测试同意、拒绝、提前续费、角色撤销、重复触发和消息跳转。
6. 邮件仅做备选，未接入或收集邮箱。[腾讯云邮件推送](https://cloud.tencent.com/document/product/1288/47930)每账号共 1000 封免费，用完后按 0.0019 元每封估算，另计发信域名及相关服务费用。

[微信订阅授权](https://developers.weixin.qq.com/miniprogram/dev/api/open-api/subscribe-message/wx.requestSubscribeMessage.html) · [云函数定时触发器](https://cloud.tencent.com/document/product/583/9708)

## R17 只读核账与退款边界

1. 管理员导出相同环境、同一收款时间范围和同一截止时刻的会员支付明细。平台侧取已付订单，含发生退款的原支付单。将未发货的付款也纳入。仅使用脱敏的两个 UTF-8 JSON 数组，文件放在私有目录。不要提供密钥、openid、手机号和完整支付原文。该工具不连接微信，也不自动下载或转换账单。
2. 两份数组共用 outTradeNo、wxOrderId、productId、currency、env。商户单号以 VP 开头，币种 CNY，环境为数字。左侧取本地 payment_orders 的 planCode、term、amountCents、status、appliedAt、membershipEndsAt、deleted。右侧取支付记录的 paidCents、累计确认退款 refundedCents、是否仍有待决退款 refundPending 布尔值。金额均为整数分，时间为毫秒。不得把缺失的退款信息擅自填为零。
3. 运行 `node tools/reconcile-membership.cjs 本地.json 平台.json`。返回码 0 代表快照匹配，1 代表异常，2 代表输入无法读取。输出仅含汇总和从 1 开始的数组序号。发现缺单、重复、超额退款、尚未发货或收据不一致，按序号回查原始记录，禁止据此脚本自动调账。真实对账还须核实平台全量性、退款单、当前权益及前后续费关系。
4. 微信云开发可信推送依赖平台校验。当前函数不接受裸 HTTP，不将出站查询签名当作入站验签。平台[消息推送](https://docs.cloudbase.net/practices/use-wechat-message)中同一类型及事件仅能路由至一个环境，核实隔离前不切换。已确认微信工具支持 xpay_goods_deliver_notify 与 xpay_refund_notify，未见 test 已配置这些事件。
5. [腾讯云开发虚拟支付说明](https://github.com/TencentCloudBase/CloudBase-AI-Toolkit/blob/main/config/source/skills/cloudbase-wechat-integration/references/virtual-payment.md)要求区分退款受理、通知与最终退款。全额、部分、叠加续费和跨档退款仍需确定权益处理方案。尚未实现退款通知与自动回收，已发货单查询本地缓存。禁止把发货通知重放当成退款处理。上线前还需验证待付订单后台补查与平台发货确认，当前以回调及会员页重查为主。

## 参考与边界

[腾讯 CloudBase 虚拟支付接入参考](https://github.com/TencentCloudBase/skills/blob/main/skills/cloudbase-wechat-integration/references/virtual-payment.md)提供道具、通知、查询及平台状态说明。本轮未能直接读取以下微信开放文档，列作实测前核对入口，平台字段、能力与时限以当时官方文档及本账号页面为准。

[企业接入指引](https://developers.weixin.qq.com/miniprogram/dev/platform-capabilities/business-capabilities/virtual-payment) · [客户端支付](https://developers.weixin.qq.com/miniprogram/dev/api/payment/wx.requestVirtualPayment.html) · [查单接口](https://developers.weixin.qq.com/miniprogram/dev/server/API/VirtualPayment/api_query_order) · [云函数回调](https://developers.weixin.qq.com/miniprogram/dev/wxcloudservice/wxcloud/guide/wechatpay/virtual-payment-callback.html)
