'use strict';

// 旧订阅和旧版本云函数可能保留历史名称。只替换已知档位的展示字段。
const names = Object.freeze({ free: '免费版', premium: '初级会员', supreme: '高级会员' });

function displayPlan(plan, now = Date.now()) {
  if (!plan) return null;
  if (!Object.prototype.hasOwnProperty.call(names, plan.planCode)) return plan;
  const { activeMemberCount: count, memberLimit: limit, periodEndAt: end } = plan;
  let expiryNotice = '', capacityNotice = '';
  // 留意日期按北京时间计算。会员等级和权限以服务端结果为准。
  if (plan.expiredPaidPlan) expiryNotice = '原会员已到期，当前按免费版计算。再次开通按新购计时。';
  else if (plan.planCode !== 'free' && Number.isSafeInteger(end) && end > now) {
    const day = t => Math.floor((t + 28800000) / 86400000);
    const left = day(end) - day(now);
    if (left <= 3) expiryNotice = (left ? '会员还有 ' + left + ' 天到期' : '会员今天到期') + '，同档续费从原到期时间顺延。';
  }
  if (Number.isSafeInteger(count) && Number.isSafeInteger(limit) && limit > 0 && count >= limit) {
    capacityNotice = (count === limit ? '成员额度已满' : '已超出成员额度 ' + (count - limit) + ' 人') +
      '，客户与员工共用额度。已有记录保留，暂不能新增成员。';
  }
  return { ...plan, planName: names[plan.planCode], expiryNotice, capacityNotice };
}

module.exports = { names, displayPlan };
