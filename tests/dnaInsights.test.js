import test from 'node:test';
import assert from 'node:assert/strict';

import { buildDnaInsights, MIN_TRADES_FOR_INSIGHT } from '../server/services/dnaInsights.js';

const metric = (insights, key) => insights.metrics.find((m) => m.key === key);

test('زیر حداقل معامله، تفسیر ارائه نمی‌شود و تعداد باقی‌مانده اعلام می‌شود', () => {
  const insights = buildDnaInsights({ totalTrades: 1, greedLevel: 90 });
  assert.equal(insights.ready, false);
  assert.equal(insights.tradesNeeded, MIN_TRADES_FOR_INSIGHT - 1);
  assert.equal(metric(insights, 'greed').ready, false);
  assert.equal(metric(insights, 'greed').tone, 'neutral');
  // برچسب و توصیه‌ی رفتاری نمی‌دهد، فقط توضیح می‌دهد چرا هنوز نمی‌داند
  assert.equal(metric(insights, 'greed').label, 'هنوز نامشخص');
  assert.equal(metric(insights, 'discipline').advice, null);
});

test('با معامله‌ی کافی و سودده کافی، هر متریک برچسب و توصیه می‌گیرد', () => {
  const insights = buildDnaInsights({ totalTrades: 10, winRate: 60, greedLevel: 50, fearLevel: 20, disciplineScore: 90, avgRiskReward: 0.3 });
  assert.equal(insights.ready, true);
  assert.equal(insights.tradesNeeded, 0);
  for (const m of insights.metrics) {
    assert.ok(m.advice, `${m.key} باید توصیه داشته باشد`);
    assert.notEqual(m.tone, 'neutral');
    assert.equal(m.ready, true);
  }
});

test('ترس بالا لحن بد و ترس پایین لحن خوب می‌گیرد', () => {
  const scared = buildDnaInsights({ totalTrades: 10, winRate: 60, fearLevel: 85 });
  const calm = buildDnaInsights({ totalTrades: 10, winRate: 60, fearLevel: 10 });
  assert.equal(metric(scared, 'fear').tone, 'bad');
  assert.equal(metric(calm, 'fear').tone, 'good');
});

// ⚠️ رگرسیون: ۵۰ مقدار جانشین است وقتی معامله‌ی سودده کافی نیست — نباید «متعادل» برچسب بخورد
test('بدون معامله‌ی سودده کافی، طمع و ترس بدون برچسب می‌مانند حتی اگر کل معاملات زیاد باشد', () => {
  const insights = buildDnaInsights({ totalTrades: 10, winRate: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 20, avgRiskReward: 0.1 });

  assert.equal(metric(insights, 'greed').ready, false);
  assert.equal(metric(insights, 'greed').tone, 'neutral');
  assert.match(metric(insights, 'greed').advice, /سودده/);
  assert.equal(metric(insights, 'fear').ready, false);

  // این دو به معامله‌ی سودده وابسته نیستند و باید تفسیر شوند
  assert.equal(metric(insights, 'discipline').ready, true);
  assert.equal(metric(insights, 'discipline').tone, 'bad');
  assert.equal(metric(insights, 'risk').ready, true);
});

test('جمع‌بندی به ترسِ اندازه‌گیری‌نشده استناد نمی‌کند', () => {
  const insights = buildDnaInsights({ totalTrades: 10, winRate: 0, fearLevel: 90, disciplineScore: 50, fomoTrades: 0, revengeTrades: 0 });
  assert.doesNotMatch(insights.headline, /زود می‌بندی/);
});

test('انضباط پایین لحن بد و انضباط بالا لحن خوب می‌گیرد', () => {
  assert.equal(metric(buildDnaInsights({ totalTrades: 10, disciplineScore: 20 }), 'discipline').tone, 'bad');
  assert.equal(metric(buildDnaInsights({ totalTrades: 10, disciplineScore: 95 }), 'discipline').tone, 'good');
});

test('ریسک به درصد تبدیل و بر اساس همان درصد دسته‌بندی می‌شود', () => {
  const insights = buildDnaInsights({ totalTrades: 10, avgRiskReward: 0.85 });
  const risk = metric(insights, 'risk');
  assert.equal(risk.value, 85);
  assert.equal(risk.display, '85٪');
  assert.equal(risk.tone, 'bad');
});

test('ریسک خیلی بالا (بیش از ۱۰۰٪) هم دسته‌بندی می‌شود، نه اینکه بی‌برچسب بماند', () => {
  const risk = metric(buildDnaInsights({ totalTrades: 10, avgRiskReward: 9 }), 'risk');
  assert.equal(risk.tone, 'bad');
  assert.ok(risk.advice);
});

test('معاملات انتقام‌جویانه بالاترین اولویت جمع‌بندی را دارد', () => {
  const insights = buildDnaInsights({ totalTrades: 8, revengeTrades: 4, fomoTrades: 4, fearLevel: 90 });
  assert.match(insights.headline, /انتقام/);
});

test('وقتی انتقام نیست، FOMO بالا در جمع‌بندی می‌آید', () => {
  const insights = buildDnaInsights({ totalTrades: 10, revengeTrades: 0, fomoTrades: 5 });
  assert.match(insights.headline, /سقف قیمت/);
});

test('انضباط بالا جمع‌بندی تشویقی می‌گیرد', () => {
  const insights = buildDnaInsights({ totalTrades: 10, disciplineScore: 90, fearLevel: 20 });
  assert.match(insights.headline, /انضباط/);
});

test('حساب خالی بدون خطا کار می‌کند و مقادیر خنثی می‌دهد', () => {
  const insights = buildDnaInsights({});
  assert.equal(insights.ready, false);
  assert.equal(insights.metrics.length, 4);
  assert.equal(metric(insights, 'greed').value, 50);
});

test('پوشش داده با تعداد معامله بیشتر می‌شود و هرگز قطعیت صددرصد نشان نمی‌دهد', () => {
  const small = buildDnaInsights({ totalTrades: 3, winRate: 100 });
  const large = buildDnaInsights({ totalTrades: 100, winRate: 100 });
  assert.ok(small.confidence < large.confidence);
  assert.equal(large.confidence, 95);
});
