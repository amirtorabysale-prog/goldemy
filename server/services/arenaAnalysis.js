/**
 * Goldemy — پل بین رسم‌های خام میدان تصمیم و سنجشِ تحلیل
 *
 * ورودیِ خام از مرورگر با **زمان** مختصات افقی دارد (src/chart/drawings.ts
 * توضیح می‌دهد چرا: آرایه‌ی کندل مدام هرس/رفرش می‌شود، پس شماره‌ی کندل ماندگار
 * نیست). analysisScore.js اما با **اندیسِ کندلِ سناریو** کار می‌کند — همان
 * مقیاسی که trade.openCursor و scoreAttempt در scenarioScore.js با آن کار
 * می‌کنند. این فایل آن تبدیل را انجام می‌دهد و همان‌جا ورودیِ نامعتبر را
 * پالایش می‌کند، چون از مرورگر می‌آید.
 */

import { scoreAnalysis } from './analysisScore.js';

const MAX_DRAWINGS = 200;
const MAX_POINTS = 10;
const MAX_TEXT = 200;

/** گامِ کندل بر حسب ثانیه — فقط برای برون‌یابیِ نقاطی که به آینده کشیده شده‌اند. */
const stepOf = (dataset) => Math.max(1, Number(dataset?.timeframe) || 1) * 60;

/**
 * زمان → اندیسِ پیوسته در آرایه‌ی کندل‌های *دیتاست* (نه سناریو).
 * می‌تواند اعشاری یا بیرون از بازه باشد؛ همان چیزی که priceOnLine لازم دارد.
 */
function timeToDatasetIndex(time, candles, step) {
  if (!candles.length) return 0;
  const first = candles[0].time;
  const last = candles[candles.length - 1].time;
  if (time <= first) return (time - first) / step;
  if (time >= last) return candles.length - 1 + (time - last) / step;

  let lo = 0;
  let hi = candles.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (candles[mid].time <= time) lo = mid; else hi = mid;
  }
  const span = candles[hi].time - candles[lo].time;
  return span > 0 ? lo + (time - candles[lo].time) / span : lo;
}

/**
 * ورودیِ خام و نامعتبر مرورگر را به فهرستی از رسم‌های قابل‌اعتماد تبدیل می‌کند.
 * ⚠️ فقط شکل را می‌پالاید؛ معنای امنیتی ندارد — رسم‌ها فقط برای بازخورد تحلیل و
 * نمایش بعدی به کار می‌روند، نه برای چیزی که نمره‌ی قابل‌اتکا از آن ساخته شود
 * (آن نمره از scoreAttempt/ScenarioTrade می‌آید که کاملاً سمت سرور است).
 */
export function sanitizeDrawings(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, MAX_DRAWINGS).filter((d) =>
    d && typeof d.id === 'string' && typeof d.kind === 'string' && Array.isArray(d.points)
  ).map((d) => ({
    id: d.id,
    kind: d.kind,
    atCursor: Number.isFinite(d.atCursor) ? d.atCursor : null,
    points: d.points.slice(0, MAX_POINTS)
      .filter((p) => p && Number.isFinite(p.time) && Number.isFinite(p.price))
      .map((p) => ({ time: p.time, price: p.price })),
    ...(typeof d.text === 'string' ? { text: d.text.slice(0, MAX_TEXT) } : {}),
  })).filter((d) => d.points.length > 0);
}

/** جابه‌جاییِ قیمتِ خطِ دومِ کانال، از روی نقطه‌ی سومش — معادلِ چارت/geometry.ts:channelOffset، فقط روی محور قیمت/اندیس به‌جای پیکسل. */
function priceChannelOffset(a, b, c) {
  if (Math.abs(b.index - a.index) < 1e-9) return c.price - a.price;
  const slope = (b.price - a.price) / (b.index - a.index);
  const priceOnBase = a.price + slope * (c.index - a.index);
  return c.price - priceOnBase;
}

/**
 * رسم‌های خام (زمان‌محور) را به شکلی که analysisScore.js می‌فهمد برمی‌گرداند.
 *
 * 🐛 قبلاً فقط خط روند (trend) عبور می‌کرد و بقیه‌ی ابزارها — سطح (hline)، ناحیه
 * (rect) و کانال (channel) — نادیده گرفته می‌شدند، یعنی کاربری که با آن‌ها
 * تحلیل می‌کرد هیچ نمره‌ای نمی‌گرفت. حالا هر چهار ابزار به شکلِ متناظرشان در
 * analysisScore.js نگاشت می‌شوند؛ فقط ابزارهایی که ادعای جهت‌دار درباره‌ی قیمت
 * ندارند (فیبوناچی، خط‌کش، یادداشت، خط عمودی) بیرون می‌مانند.
 *
 * ⚠️ atCursor از خودِ مرورگر می‌آید (لحظه‌ای که کاربر رسم را کشید، به روایت
 * آخرین cursor سرور که کلاینت می‌دید). بر خلاف بازپخشِ کندل‌ها، اینجا مرز
 * امنیتیِ سختی لازم نیست — این فقط بازخورد آموزشی است، نه چیزی که جلوی دیدنِ
 * آینده را بگیرد. رسمی که atCursor نداشته باشد به‌عنوان «بعد از همه‌چیز کشیده
 * شده» حساب می‌شود تا به نفع کاربر نمره ندهد.
 */
export function mapDrawingsToLines(drawings, dataset, scenario) {
  const candles = Array.isArray(dataset?.candles) ? dataset.candles : [];
  const startIndex = Math.max(0, scenario?.startIndex ?? 0);
  const step = stepOf(dataset);

  const toScenarioIndex = (time) => timeToDatasetIndex(time, candles, step) - startIndex;

  const out = [];
  for (const d of drawings) {
    const atCursor = d.atCursor ?? Infinity;

    if (d.kind === 'trend' && d.points.length >= 2) {
      out.push({
        id: d.id, kind: 'trendline', atCursor,
        line: {
          a: { index: toScenarioIndex(d.points[0].time), price: d.points[0].price },
          b: { index: toScenarioIndex(d.points[1].time), price: d.points[1].price },
        },
      });
    } else if (d.kind === 'hline' && d.points.length >= 1) {
      out.push({ id: d.id, kind: 'level', atCursor, price: d.points[0].price });
    } else if (d.kind === 'rect' && d.points.length >= 2) {
      out.push({
        id: d.id, kind: 'zone', atCursor,
        min: Math.min(d.points[0].price, d.points[1].price),
        max: Math.max(d.points[0].price, d.points[1].price),
      });
    } else if (d.kind === 'channel' && d.points.length >= 3) {
      const a = { index: toScenarioIndex(d.points[0].time), price: d.points[0].price };
      const b = { index: toScenarioIndex(d.points[1].time), price: d.points[1].price };
      const c = { index: toScenarioIndex(d.points[2].time), price: d.points[2].price };
      out.push({ id: d.id, kind: 'channel', atCursor, line: { a, b }, offset: priceChannelOffset(a, b, c) });
    }
  }
  return out;
}

/**
 * نمره‌ی تحلیلِ یک تلاش، از روی رسم‌های خامِ ثبت‌شده در پایان.
 * candles همان آرایه‌ای است که scoreAttempt هم می‌گیرد (visibleCandles کل
 * سناریو) تا دو سنجش روی یک مبنا کار کنند.
 */
export function scoreArenaAnalysis({ rawDrawings, trades, dataset, scenario, candles }) {
  const drawings = sanitizeDrawings(rawDrawings);
  const trendlines = mapDrawingsToLines(drawings, dataset, scenario);
  const result = scoreAnalysis({ drawings: trendlines, trades, candles });
  return { result, sanitizedDrawings: drawings };
}
