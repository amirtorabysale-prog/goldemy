export function orderPreview({ type, entry, stopLoss, takeProfit, balance, marginPercent, leverage = 1 }) {
  const margin = balance * marginPercent / 100;
  const amount = entry > 0 ? margin * leverage / entry : 0;
  const stopDistance = stopLoss == null ? null : Math.abs(entry - stopLoss);
  const riskAmount = stopDistance == null ? null : stopDistance * amount;
  const rewardAmount = takeProfit == null ? null : Math.abs(takeProfit - entry) * amount;
  const riskPercent = riskAmount == null || balance <= 0 ? null : riskAmount / balance * 100;
  return { margin, amount, stopDistance, riskAmount, riskPercent, rewardAmount,
    riskReward: riskAmount > 0 && rewardAmount != null ? rewardAmount / riskAmount : null };
}

export function validateReplayOrder(input, maxRiskPercent) {
  const { type, entry, stopLoss, takeProfit } = input;
  if (!['buy', 'sell'].includes(type)) return 'نوع معامله باید خرید یا فروش باشد.';
  if (!Number.isFinite(entry) || entry <= 0) return 'قیمت ورود معتبر نیست.';
  if (!Number.isFinite(stopLoss)) return 'ثبت حد ضرر الزامی است.';
  if ((type === 'buy' && stopLoss >= entry) || (type === 'sell' && stopLoss <= entry)) return 'حد ضرر باید سمت زیان‌ده قیمت باشد.';
  if (takeProfit != null && (!Number.isFinite(takeProfit) || (type === 'buy' ? takeProfit <= entry : takeProfit >= entry))) return 'حد سود باید سمت سودده قیمت باشد.';
  const preview = orderPreview(input);
  if (preview.riskPercent != null && preview.riskPercent > maxRiskPercent) return `ریسک سفارش از سقف ${maxRiskPercent}٪ برنامه بیشتر است.`;
  return null;
}
