/**
 * Goldemy — نمره‌دهی هندسی تمرین رسم
 *
 * کاربر روی چارت یک خط می‌کشد و اینجا سنجیده می‌شود که آیا آن خط واقعاً همان
 * خط روندی است که باید باشد.
 *
 * ⚠️ تعریفِ «درست» عمداً بر اساس *نقاط برخورد* است، نه بر اساس شیب و عرض از
 * مبدأِ یک خط مرجع. اگر خط مرجع مبنا بود، کاربری که خط درستی کشیده ولی از دو
 * کف دیگر رد شده رد می‌شد — در حالی که خط روند یک جواب دقیق ندارد، یک محدوده‌ی
 * قابل دفاع دارد. با نقاط برخورد، هر خطی که همان کف‌ها را محترم بشمارد قبول
 * است، فارغ از اینکه از کدام دو نقطه شروع شده.
 *
 * ⚠️ همه‌ی فاصله‌ها *درصدی* سنجیده می‌شوند، نه مطلق. یک تلورانس ثابت مثل «۵
 * واحد» روی انس (۴۰۰۰) و روی مظنه (۸۰٬۰۰۰٬۰۰۰) دو معنای کاملاً متفاوت دارد.
 */

/** پیش‌فرض‌ها وقتی سازنده‌ی تمرین چیزی مشخص نکرده. */
export const DEFAULTS = {
  tolerancePercent: 0.4,
  weights: { coverage: 0.55, cleanliness: 0.30, direction: 0.15 },
};

/** کف قبولی تمرین رسم. */
export const PASS_THRESHOLD = 70;

/**
 * قیمتِ خط در یک ایندکس مشخص.
 *
 * خط با دو نقطه تعریف می‌شود و تا بی‌نهایت امتداد دارد — پس بیرون از بازه‌ی دو
 * نقطه هم مقدار دارد، که لازم است: کاربر معمولاً خط را روی دو کف اول می‌کشد و
 * ما باید ببینیم همان خط در کندل‌های بعدی چه می‌کند.
 */
export function priceOnLine(line, index) {
  const { a, b } = line;
  if (b.index === a.index) return null;   // خط عمودی خط روند نیست
  return a.price + ((b.price - a.price) * (index - a.index)) / (b.index - a.index);
}

/** فاصله‌ی درصدیِ یک قیمت از خط، در همان ایندکس. */
export function percentAway(line, index, price) {
  const on = priceOnLine(line, index);
  if (on === null || !Number.isFinite(price) || price === 0) return Infinity;
  return (Math.abs(price - on) / Math.abs(price)) * 100;
}

/**
 * ورودی کاربر معتبر است یا نه.
 *
 * ⚠️ این نگهبان لازم است چون مختصات از مرورگر می‌آید. یک ایندکس بیرون از
 * دیتاست یا دو نقطه‌ی یکسان، بعداً به تقسیم بر صفر و NaN در نمره می‌رسید.
 */
export function validateLine(input, candleCount) {
  const pt = (p) => p && Number.isFinite(Number(p.index)) && Number.isFinite(Number(p.price));
  if (!input || !pt(input.a) || !pt(input.b)) return { ok: false, error: 'خط باید دو نقطه‌ی معتبر داشته باشد.' };

  const a = { index: Math.round(Number(input.a.index)), price: Number(input.a.price) };
  const b = { index: Math.round(Number(input.b.index)), price: Number(input.b.price) };

  if (a.index === b.index) return { ok: false, error: 'دو نقطه نباید روی یک کندل باشند.' };
  if (a.price <= 0 || b.price <= 0) return { ok: false, error: 'قیمت نامعتبر است.' };

  const inRange = (i) => i >= 0 && i < candleCount;
  if (!inRange(a.index) || !inRange(b.index)) return { ok: false, error: 'نقطه بیرون از محدوده‌ی چارت است.' };

  // همیشه از چپ به راست، تا محاسبه‌ی شیب یک شکل داشته باشد.
  return { ok: true, line: a.index < b.index ? { a, b } : { a: b, b: a } };
}

/**
 * نقاطی که خط باید محترم بشمارد.
 *
 * در روند صعودی خط زیر قیمت است، پس با *کف* کندل سنجیده می‌شود؛ در نزولی با
 * سقف. همان چیزی که در درس خط روند نوشته شده.
 */
function anchorPrice(candle, direction) {
  return direction === 'down' ? candle.high : candle.low;
}

/**
 * چند نقطه از نقاط لازم را خط لمس کرده.
 *
 * این سنگین‌ترین بخش نمره است: خطی که کف‌های درست را وصل نکند، خط روند نیست
 * حتی اگر زیبا باشد.
 */
export function coverageOf(line, candles, pivots, direction, tolerance) {
  const hits = [];
  const misses = [];

  for (const p of pivots) {
    const candle = candles[p];
    if (!candle) { misses.push({ index: p, away: Infinity }); continue; }
    const away = percentAway(line, p, anchorPrice(candle, direction));
    (away <= tolerance ? hits : misses).push({ index: p, away });
  }

  const score = pivots.length === 0 ? 0 : Math.round((hits.length / pivots.length) * 100);
  return { score, hits, misses };
}

/**
 * خط از میان قیمت رد نشده باشد.
 *
 * ⚠️ فقط بازه‌ی بین اولین و آخرین نقطه‌ی لازم بررسی می‌شود. بیرون از آن بازه،
 * قیمت طبیعتاً خط را می‌شکند — و اتفاقاً شکستنش همان چیزی است که درس درباره‌اش
 * حرف می‌زند، پس جریمه کردنش غلط بود.
 */
export function cleanlinessOf(line, candles, pivots, direction, tolerance) {
  if (pivots.length < 2) return { score: 100, breaches: [] };

  const from = Math.min(...pivots);
  const to = Math.max(...pivots);
  const breaches = [];

  for (let i = from; i <= to; i++) {
    const candle = candles[i];
    if (!candle) continue;
    const on = priceOnLine(line, i);
    if (on === null) continue;

    const price = anchorPrice(candle, direction);
    // در روند صعودی، قیمت نباید *زیر* خط برود؛ در نزولی نباید بالای آن.
    const beyond = direction === 'down' ? price - on : on - price;
    const percent = (beyond / Math.abs(on)) * 100;
    if (percent > tolerance) breaches.push({ index: i, percent: +percent.toFixed(3) });
  }

  const span = to - from + 1;
  const ratio = span === 0 ? 0 : breaches.length / span;
  return { score: Math.max(0, Math.round(100 - ratio * 300)), breaches };
}

/**
 * جهت خط با جهت خواسته‌شده می‌خواند یا نه.
 *
 * صفر یا صد است و چیزی میان آن‌ها نیست: خطی که در تمرینِ روند صعودی شیب نزولی
 * دارد، «کمی درست» نیست — اشتباه است.
 */
export function directionOf(line, direction) {
  const slope = line.b.price - line.a.price;
  if (direction === 'up') return slope > 0 ? 100 : 0;
  if (direction === 'down') return slope < 0 ? 100 : 0;
  return 100;   // جهت مشخص نشده — سنجیده نمی‌شود
}

/** معیارهای تمرین را با پیش‌فرض‌ها کامل می‌کند. */
export function normalizeCriteria(raw = {}) {
  const pivots = Array.isArray(raw.pivots)
    ? raw.pivots.map((p) => Math.round(Number(p))).filter((p) => Number.isInteger(p) && p >= 0)
    : [];

  const tolerance = Number(raw.tolerancePercent);
  return {
    direction: raw.direction === 'down' ? 'down' : raw.direction === 'up' ? 'up' : 'any',
    pivots: [...new Set(pivots)].sort((x, y) => x - y),
    tolerancePercent: Number.isFinite(tolerance) && tolerance > 0 ? tolerance : DEFAULTS.tolerancePercent,
    weights: raw.weights ?? DEFAULTS.weights,
  };
}

/**
 * نمره‌ی نهایی یک رسم.
 *
 * بازخورد جدا از نمره برمی‌گردد و به فارسی نوشته می‌شود — یک عدد بدون توضیح
 * هیچ چیزی یاد نمی‌دهد، همان درسی که در آزمون مفهومی هم گرفتیم.
 */
export function scoreDrawing({ line, candles, criteria }) {
  const c = normalizeCriteria(criteria);
  const w = c.weights;

  const coverage = coverageOf(line, candles, c.pivots, c.direction, c.tolerancePercent);
  const cleanliness = cleanlinessOf(line, candles, c.pivots, c.direction, c.tolerancePercent);
  const direction = directionOf(line, c.direction);

  const score = Math.max(0, Math.min(100, Math.round(
    coverage.score * w.coverage + cleanliness.score * w.cleanliness + direction * w.direction,
  )));

  const feedback = [];

  if (direction === 0) {
    feedback.push(c.direction === 'up'
      ? 'شیب خطت نزولی است، ولی این تمرین یک روند صعودی است. خط روند صعودی باید بالا برود.'
      : 'شیب خطت صعودی است، ولی این تمرین یک روند نزولی است.');
  }

  if (coverage.misses.length > 0 && coverage.hits.length > 0) {
    feedback.push(`خطت ${coverage.hits.length} نقطه از ${c.pivots.length} نقطه‌ی کلیدی را گرفت. نقطه‌های جامانده را پیدا کن و خط را طوری بکش که از کنارشان بگذرد.`);
  } else if (coverage.hits.length === 0 && c.pivots.length > 0) {
    feedback.push(c.direction === 'down'
      ? 'خطت هیچ‌کدام از سقف‌های کلیدی را لمس نکرد. خط روند نزولی باید سقف‌ها را به هم وصل کند.'
      : 'خطت هیچ‌کدام از کف‌های کلیدی را لمس نکرد. خط روند صعودی باید کف‌ها را به هم وصل کند.');
  }

  if (cleanliness.breaches.length > 0) {
    feedback.push(`قیمت در ${cleanliness.breaches.length} کندل از خطت رد شده. خط روندی که از وسط کندل‌ها بگذرد، زور شده است.`);
  }

  if (score >= PASS_THRESHOLD && feedback.length === 0) {
    feedback.push('خط تمیزی است — نقاط کلیدی را گرفته و قیمت از آن رد نشده.');
  }

  return {
    score,
    passed: score >= PASS_THRESHOLD,
    breakdown: {
      coverage: coverage.score,
      cleanliness: cleanliness.score,
      direction,
      weights: w,
      hits: coverage.hits.map((h) => h.index),
      misses: coverage.misses.map((m) => m.index),
      breaches: cleanliness.breaches.map((b) => b.index),
    },
    feedback,
  };
}
