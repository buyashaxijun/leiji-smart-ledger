# 云函数运行配置与历史迁移说明

当前先读[沙箱手册](../60-runbook.md)和[会员商品与密钥配置](r10-payment-checklist.md)。历史迁移流程已停用。环境 ID 必须与运行环境一致，不能把正式配置整套复制到测试环境。

> **Deprecated for account migration on 2026-11-17.** The legacy data-mapping
> route was abandoned after an explicit full reset. Deployed business functions
> no longer consult `MIGRATION_READ_ONLY`; `migrationAdmin` is fail-closed even
> if its old environment flag remains present. Do not use the phase sequence
> below to reopen migration.

The following values must be configured on the target cloud functions before
real accounts or business writes are enabled. Secret values must not be written
to Git, reports, logs, or the mini program bundle.

| Key | Value source | Required consumers |
| --- | --- | --- |
| `R4_ENTRY_APP_ID` | `wx18411c8100c8cf95` | `authAccount` |
| `R4_ENTRY_ENV_ID` | test 显式配置其完整环境 ID。省略时登录校验使用内置的 cloud1 | `authAccount` |
| 用户协议与隐私文本 | 当前入口读取 lib/legal-docs.js 中的版本和正文，环境变量无法覆盖该文件中的正文 | `authAccount` |
| `AE_REQUEST_HMAC_KEY` | fresh 32-byte random secret, hex encoded | `authAccount` |
| `REFERRAL_TOKEN_SECRET` | fresh 32-byte random secret | `agentCode`, `coupon`, `userList` |
| `MIGRATION_ADMIN_ENABLED` | legacy only; ignored by fail-closed `migrationAdmin` | `migrationAdmin` |
| `MIGRATION_READ_ONLY` | legacy value; ignored by deployed business functions | none |
| `MIGRATION_BOOTSTRAP_ENABLED` | legacy only; not used by fresh owner bootstrap | `activationService` |
| `SMS_PROVIDER` | unset in phase 1 | `authAccount` |
| `OIL_REMINDER_ENABLED` | 关闭，留空或填 0 | `oilRecord`, `oilReminder` |
| `MEMBERSHIP_REMINDER_ENABLED` | 默认 0，模板与发送授权验收后另行启用 | `paymentService`, `membershipReminder` |
| `MEMBERSHIP_REMINDER_TEMPLATE_ID` | 两函数使用相同的一次性模板 | `paymentService`, `membershipReminder` |
| `MEMBERSHIP_LONG_CARDS_ENABLED` | 默认 0，启用前核对两档季卡与年卡商品 ID 和换档规则 | `paymentService` |
| `MEMBERSHIP_PAYMENT_ENABLED` | `1` only after virtual-pay merchant configuration and test order approval | `paymentService` |
| `MINIPROGRAM_APPID` | `wx18411c8100c8cf95` | `paymentService`, `paymentCallback` |
| `WX_APP_SECRET` | mini program AppSecret; secret, cloud environment only | `paymentService`, `paymentCallback` |
| `VIRTUAL_PAY_OFFER_ID` | approved virtual-payment OfferID | `paymentService` |
| `VIRTUAL_PAY_APP_KEY` | virtual-payment AppKey; secret, cloud environment only | `paymentService`, `paymentCallback` |
| `VIRTUAL_PAY_ENV` | `0` production, `1` sandbox | `paymentService`, `paymentCallback` |
| `VIRTUAL_PAY_PRODUCT_PREMIUM` | 初级会员月卡，5000 分 / 30 天 / 100 人 | `paymentService` |
| `VIRTUAL_PAY_PRODUCT_SUPREME` | 高级会员月卡，10000 分 / 30 天 / 1000 人 | `paymentService` |
| 季卡与年卡 ID | 两个月卡变量名分别追加 `_QUARTER` 和 `_YEAR`，详见[六卡配置](r10-payment-checklist.md) | `paymentService` |
| `VIRTUAL_PAY_QUERY_ENABLED` | `1` for query fallback; `0` disables query only for controlled diagnostics | `paymentService` |
| `PAYMENT_ENABLED` | legacy 10-cent owner link-test only; does not enable membership | `paymentService` |
| `WX_PAY_SUB_MCH_ID` | legacy CloudPay sub-merchant id for the 10-cent link test | `paymentService`, `paymentCallback` |
| `WX_PAY_ENV_ID` | `cloud1-d0g54l5o1508c879f` for the legacy 10-cent link test | `paymentService` |

## Phase transitions

The current fresh-start route is:

1. Use the completed local backup under `output/account-reset-20261116/`.
2. Keep old rows soft-deleted; do not restore or map them.
3. Let each user authenticate again and choose customer or owner.
4. Let the owner bootstrap a new tenant and free agent plan.
5. Treat any remaining legacy migration flag as non-authoritative.

`payment_orders` is an admin-only collection. It stores both the legacy fixed
10-cent owner link-test order and server-priced membership virtual-pay orders.
Membership orders contain only order/plan/product/signature metadata and never
store `session_key`, AppSecret, passwords, or member profile data. The legacy
10-cent order never creates `owner_entitlements`; membership rights are applied
only after verified delivery notification or server-side query confirms a paid
order. Required indexes are recorded in `docs/migration/payment-orders-index.json`.

Membership virtual payment remains fail-closed until every required variable is
present and both products are published. Cloud-console steps also include:
enable virtual payment, create/publish the two goods, configure
`xpay_goods_deliver_notify`, and enable iOS IAP before allowing iOS purchases.
Never paste AppSecret or AppKey into source, chat, logs, screenshots, or reports.

Tencent SMS requires `SMS_PROVIDER=tencent`, `SMS_SIGN_NAME`,
`SMS_TEMPLATE_LOGIN`, `TENCENT_SECRET_ID`, `TENCENT_SECRET_KEY`, and
`TENCENT_SMS_SDK_APP_ID`; missing values keep SMS disabled.

`oilReminder` uses a daily 09:00 Asia/Shanghai timer. It remains fail-closed
without `OIL_REMINDER_TEMPLATE_ID`; profile state is stored in the server-only
`oil_reminder_profiles` collection. The approved template is expected to expose
`thing1`, `number2`, and `thing3` fields.

Deployment status on 2026-11-24: `oilReminder` is `Active/Nodejs16.13`, timeout
20 seconds, with trigger `oilReminderDaily` (`0 0 9 * * * *`).
`oil_reminder_profiles` exists with ACL `ADMINONLY` and zero documents. The
approved template ID is not configured on either `oilRecord` or `oilReminder`,
so real subscription delivery remains disabled until the requester supplies it.
