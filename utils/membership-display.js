'use strict';

// 旧订阅和旧版本云函数可能保留历史名称。只替换已知档位的展示字段。
const names = Object.freeze({ free: '免费版', premium: '初级会员', supreme: '高级会员' });

function displayPlan(plan) {
  if (!plan) return null;
  if (!Object.prototype.hasOwnProperty.call(names, plan.planCode)) return plan;
  return { ...plan, planName: names[plan.planCode] };
}

module.exports = { names, displayPlan };
