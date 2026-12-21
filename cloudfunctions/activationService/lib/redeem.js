/**
 * redeem —— 开通事务的纯函数部分（JADE-V2 B02，X 裁定①）。
 *
 * 冻结口径：work 行 `{bookId:'work:'+tenantId, tenantId, name:'工作账本', nameNormalized, type:'work',
 * isDefault:true, version:1, createdAt}`，bookId 确定性（天然每 tenant 一个 work）；
 * 公开码沿用 agentCode 既有格式 `^[A-Z0-9]{6}$` 与 agent_codes 字段格式（只写本事务新建那一行）；
 * 开通码只存安全摘要（sha256，前缀区分域）。
 * 本模块纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const PUBLIC_CODE_RE = /^[A-Z0-9]{6}$/;
const ACTIVATION_CODE_RE = /^[A-Za-z0-9_-]{8,64}$/;
const WORK_BOOK_NAME = '工作账本';
const PUBLIC_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const AGENT_PLANS = Object.freeze({
  free: Object.freeze({ planCode: 'free', planName: '免费版', priceCents: 0, durationDays: null, memberLimit: 10 }),
  premium: Object.freeze({ planCode: 'premium', planName: '初级会员', priceCents: 5000, durationDays: 30, memberLimit: 100 }),
  supreme: Object.freeze({ planCode: 'supreme', planName: '高级会员', priceCents: 10000, durationDays: 30, memberLimit: 1000 }),
});

function normalizePublicCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

function generatePublicCode() {
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) out += PUBLIC_CODE_ALPHABET[bytes[i] % PUBLIC_CODE_ALPHABET.length];
  return out;
}

function isValidPublicCode(raw) {
  return PUBLIC_CODE_RE.test(normalizePublicCode(raw));
}

function isValidActivationCode(raw) {
  return typeof raw === 'string' && ACTIVATION_CODE_RE.test(raw);
}

/** 开通码摘要（服务端只存摘要；明文码只在授权后台生成时出现一次，不入本函数日志）。 */
function activationCodeHash(code) {
  return 'acode_' + crypto.createHash('sha256').update('activation-code:' + String(code), 'utf8').digest('hex').slice(0, 40);
}

function normalizeTenantName(raw) {
  const value = String(raw === undefined || raw === null ? '' : raw).trim();
  const points = Array.from(value).length;
  if (points < 1 || points > 50) return null;
  return value;
}

/** API-05 归一（工作账本固定名；手工账本归一化由 B05 复用/扩展）。 */
function normalizeBookName(raw) {
  return String(raw || '').trim().toLowerCase();
}

function buildWorkBookRow(tenantId, createdAt) {
  const t = String(tenantId || '');
  const name = WORK_BOOK_NAME;
  return {
    bookId: 'work:' + t,
    tenantId: t,
    name: name,
    nameNormalized: normalizeBookName(name),
    type: 'work',
    isDefault: true,
    version: 1,
    createdAt: createdAt,
  };
}

function buildTenantSettingsRow(tenantId, createdAt) {
  return {
    tenantId: String(tenantId || ''),
    defaultRequestUnit: 'yuan',
    version: 1,
    createdAt: createdAt,
  };
}

function buildEntitlementRow(accountId, tenantId, activationId, createdAt) {
  return {
    accountId: String(accountId || ''),
    tenantId: String(tenantId || ''),
    state: 'active',
    activationId: String(activationId || ''),
    // API-02「消费码状态」在本包的解释：随开通激活；后续消费码/会员码功能沿用该状态字段。
    consumptionCodeState: 'active',
    createdAt: createdAt,
  };
}

function buildAgentCodeRow(tenantId, publicCode, createdAt) {
  // 沿用 agentCode 既有字段格式（只新增本事务那一行；不改/不复用 agentCode 私有校验）。
  return {
    tenant_id: String(tenantId || ''),
    code: normalizePublicCode(publicCode),
    active: true,
    expires_at: null,
    created_at: createdAt,
    created_by: 'activation',
    generatedAt: createdAt,
    generationSource: 'bootstrap',
    disabled_at: null,
  };
}

function planFor(planCode) {
  return AGENT_PLANS[planCode] || null;
}

function buildSubscriptionRow(tenantId, planCode, createdAt) {
  const plan = planFor(planCode || 'free');
  if (!plan) throw new Error('unknown-agent-plan');
  return {
    tenantId: String(tenantId || ''),
    planCode: plan.planCode,
    planName: plan.planName,
    priceCents: plan.priceCents,
    durationDays: plan.durationDays,
    memberLimit: plan.memberLimit,
    activeMemberCount: 0,
    usageVersion: 1,
    status: 'active',
    periodStartAt: plan.planCode === 'free' ? null : createdAt,
    periodEndAt: plan.planCode === 'free' ? null : createdAt + plan.durationDays * 86400000,
    version: 1,
    createdAt: createdAt,
    updatedAt: createdAt,
  };
}

/** 租户 id：公开码小写 + '-' + 随机短码，避免与既有租户冲突（具体命名由 X 在索引批准时冻结）。 */
function buildTenantId(publicCode) {
  return normalizePublicCode(publicCode).toLowerCase() + '-' + crypto.randomBytes(3).toString('hex');
}

/** One-time migration code can bind the first owner to an existing tenant. */
function existingTenantBootstrap(codeRow, enabled) {
  if (!enabled || !codeRow || codeRow.bootstrapKind !== 'existingTenantOwner') return null;
  const tenantId = String(codeRow.tenantId || '').trim();
  return tenantId || null;
}

module.exports = {
  PUBLIC_CODE_RE: PUBLIC_CODE_RE,
  ACTIVATION_CODE_RE: ACTIVATION_CODE_RE,
  WORK_BOOK_NAME: WORK_BOOK_NAME,
  PUBLIC_CODE_ALPHABET: PUBLIC_CODE_ALPHABET,
  AGENT_PLANS: AGENT_PLANS,
  normalizePublicCode: normalizePublicCode,
  generatePublicCode: generatePublicCode,
  isValidPublicCode: isValidPublicCode,
  isValidActivationCode: isValidActivationCode,
  activationCodeHash: activationCodeHash,
  normalizeTenantName: normalizeTenantName,
  normalizeBookName: normalizeBookName,
  buildWorkBookRow: buildWorkBookRow,
  buildTenantSettingsRow: buildTenantSettingsRow,
  buildEntitlementRow: buildEntitlementRow,
  buildAgentCodeRow: buildAgentCodeRow,
  planFor: planFor,
  buildSubscriptionRow: buildSubscriptionRow,
  buildTenantId: buildTenantId,
  existingTenantBootstrap: existingTenantBootstrap,
};
