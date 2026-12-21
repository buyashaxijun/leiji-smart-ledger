# R11 会员与用油提醒

## 授权与边界
需求方授权任务书后由本对话直接实现本地改动，保留 R10。停止生图。不上传、部署、扣款、推送或收集邮箱。

## 客户端
pages/user/request/request、pages/user/home/home 与 pages/common/profile/profile 的 js 和 wxml 只展示估算及暂不开放。pages/admin/agent-plan/agent-plan 的 js 和 wxml 展示初级会员、高级会员、到期时间和续费规则。pages/admin/agent-code/agent-code.wxml 同步日期。utils/cloud.js 放行本人订单授权登记与可售卡查询。

## 云函数
oilRecord 和 oilReminder 默认关闭订阅写入和发送。agentCode、activationService/lib/redeem、paymentService 和 paymentCallback 的入口或会员库统一名称，保留存量代码。新增 membershipReminder 计时器，在 cloudbaserc.json 登记超时及触发器。

## 接口
创建会员订单返回可用模板 ID。支付成功后请求一次授权，同意时 subscribeRenewalReminder 仅接受订单号、模板 ID 和会话。mySummary 支持可选布尔 includeOilEstimate，仅从本人同租户有效订单返回余量摘要。发货两路径记录到期时间。定时器复核当前订单、权益和身份，按订单事务领取，失败不重复发送。

## 规则
按用户最新要求，同档会员到期前随时续费，从原截止时间顺延。到期时刻及之后按新购，从新权益生效时起算。到期后权益不延期，不自动扣款。到期日前 3 天发一次，字段为 short_thing1、time2、thing3。月卡沿用旧价，季卡和年卡两档均为待确认建议，长周期默认关闭。paymentService 增加 listMembershipCards、建单 term，两个发货库校验档位与周期。

## 自测与交接
tools/local-test 下相关会员、油量、页面和正常流程用例及 R11 专项。docs/76、80 与 migration/r10-payment-checklist 记录配置和验证，证据在 output/r11-20261221。独立 C、真实微信授权与支付需要另验。
