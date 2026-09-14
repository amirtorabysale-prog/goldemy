/**
 * Goldemy — حافظه‌ی معاملاتی
 *
 * الگوهای تکرارشونده را از تاریخچه‌ی واقعی کاربر بیرون می‌کشد، با عدد.
 *
 * چرا این تفاوت «مربی» با «چت‌بات» است: توصیه‌ی «حد ضرر بگذار» را هر کسی
 * می‌تواند بدهد و هیچ‌کس گوش نمی‌دهد. ولی «۷ تا از ۹ زیانت بدون حد ضرر بوده»
 * یک ادعای قابل بررسی درباره‌ی خودِ اوست و نمی‌شود ردش کرد.
 *
 * ⚠️ دو قاعده‌ی سخت‌گیرانه که کل اعتبار این فایل به آن‌هاست:
 *
 * ۱. هیچ الگویی بدون حداقلِ نمونه ادعا نمی‌شود. سه معامله الگو نیست، تصادف
 *    است. مربی‌ای که از دو معامله نتیجه‌گیری کند، بدتر از مربی‌ای است که
 *    ساکت بماند — چون کاربر بر اساسش تصمیم می‌گیرد.
 *
 * ۲. هر ادعا عددِ خودش را همراه دارد. اگر نتوانیم بگوییم «چند از چند»، آن
 *    جمله را اصلاً نمی‌گوییم.
 *
 * محاسبه کاملاً قطعی است و هیچ فراخوانی مدل ندارد؛ خروجی‌اش به‌عنوان زمینه به
 * پرامپت مربی داده می‌شود تا تحلیلش روی داده‌ی واقعی بنشیند نه حدس.
 */

/** کمتر از این تعداد معامله‌ی بسته‌شده، هیچ الگویی ادعا نمی‌شود. */
export const MIN_TRADES_FOR_PATTERNS = 8;

/** حداقل نمونه در هر دسته، تا مقایسه‌ی بین دو دسته معنا داشته باشد. */
const MIN_BUCKET = 3;

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

const isLoss = (t) => (t.pnl ?? 0) < 0;
const isWin = (t) => (t.pnl ?? 0) > 0;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const avg = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0);

/** ساعتِ تهرانِ باز شدن معامله. */
function tehranHour(date) {
  return new Date(new Date(date).getTime() + TEHRAN_OFFSET_MS).getUTCHours();
}

/**
 * الگوها. هرکدام یا یک یافته برمی‌گرداند یا null (یعنی داده کافی نبود یا
 * الگویی در کار نیست).
 *
 * severity بین ۰ و ۱ است و فقط برای مرتب کردن به کار می‌رود — بزرگ‌ترینش
 * می‌شود «قانون این هفته».
 */
const DETECTORS = [
  /** زیان‌هایی که اصلاً حد ضرر نداشته‌اند. پرتکرارترین علت ضررِ بزرگ. */
  function stoplessLosses(trades) {
    const losses = trades.filter(isLoss);
    if (losses.length < MIN_BUCKET) return null;
    const without = losses.filter((t) => t.stopLoss == null);
    if (without.length === 0) return null;
    const share = without.length / losses.length;
    if (share < 0.4) return null;
    return {
      id: 'stopless-losses',
      title: 'زیان بدون حد ضرر',
      detail: `${without.length} تا از ${losses.length} معامله‌ی زیان‌دهت اصلاً حد ضرر نداشت.`,
      rule: 'این هفته هیچ سفارشی بدون حد ضرر ثبت نکن — حتی یکی.',
      severity: 0.6 + share * 0.4,
    };
  },

  /** معامله‌ی بلافاصله پس از ضرر. */
  function revenge(trades) {
    const revenges = trades.filter((t) => t.isRevenge);
    if (revenges.length < MIN_BUCKET) return null;
    const others = trades.filter((t) => !t.isRevenge);
    if (others.length < MIN_BUCKET) return null;

    const revengeWin = pct(revenges.filter(isWin).length, revenges.length);
    const otherWin = pct(others.filter(isWin).length, others.length);
    if (revengeWin >= otherWin) return null;

    return {
      id: 'revenge',
      title: 'معامله‌ی انتقامی',
      detail: `در ${revenges.length} معامله‌ای که بلافاصله بعد از یک ضرر باز کردی، نرخ بردت ${revengeWin}٪ بود — در بقیه ${otherWin}٪.`,
      rule: 'بعد از هر ضرر، 30 دقیقه هیچ سفارشی ثبت نکن.',
      severity: 0.5 + Math.min(0.5, (otherWin - revengeWin) / 100),
    };
  },

  /**
   * حالتِ روحیِ لحظه‌ی ثبت سفارش — از چک‌این احساسیِ اختیاری (۱ آروم تا ۵
   * مضطرب/هیجانی) در OrderEntry می‌آید. فقط معاملاتی که کاربر واقعاً پاسخ
   * داده وارد محاسبه می‌شوند؛ بقیه نادیده گرفته می‌شوند نه صفر حساب می‌شوند.
   */
  function emotionState(trades) {
    const scored = trades.filter((t) => t.emotionScore != null);
    const anxious = scored.filter((t) => t.emotionScore >= 4);
    const calm = scored.filter((t) => t.emotionScore <= 2);
    if (anxious.length < MIN_BUCKET || calm.length < MIN_BUCKET) return null;

    const anxiousWin = pct(anxious.filter(isWin).length, anxious.length);
    const calmWin = pct(calm.filter(isWin).length, calm.length);
    if (anxiousWin >= calmWin) return null;

    return {
      id: 'emotion-state',
      title: 'حالت روحی',
      detail: `در ${anxious.length} معامله‌ای که موقعِ ثبتش گفتی مضطرب یا هیجانی بودی، نرخ بردت ${anxiousWin}٪ بود — وقتی آروم بودی (${calm.length} معامله)، ${calmWin}٪.`,
      rule: 'اگر موقع ثبت سفارش مضطرب یا هیجانی حس می‌کنی، چند دقیقه صبر کن و بعد دوباره تصمیم بگیر.',
      severity: 0.5 + Math.min(0.5, (calmWin - anxiousWin) / 100),
    };
  },

  /** ورود نزدیک سقف روز. */
  function fomo(trades) {
    const fomos = trades.filter((t) => t.isFomo);
    if (fomos.length < MIN_BUCKET) return null;
    const others = trades.filter((t) => !t.isFomo);
    if (others.length < MIN_BUCKET) return null;

    const fomoAvg = avg(fomos.map((t) => t.pnl ?? 0));
    const otherAvg = avg(others.map((t) => t.pnl ?? 0));
    if (fomoAvg >= otherAvg) return null;

    return {
      id: 'fomo',
      title: 'ورود در اوج',
      detail: `${fomos.length} معامله را نزدیک سقف روز باز کردی؛ میانگین نتیجه‌شان ${Math.round(fomoAvg).toLocaleString('fa-IR-u-nu-latn')} تومان بود در برابر ${Math.round(otherAvg).toLocaleString('fa-IR-u-nu-latn')} تومان برای بقیه.`,
      rule: 'وقتی قیمت تازه جهیده، قبل از ورود منتظر یک اصلاح بمان.',
      severity: 0.45,
    };
  },

  /** ساعتی از روز که نتیجه‌اش به‌طور مشخص بدتر است. */
  function worstHour(trades) {
    const buckets = new Map();
    for (const t of trades) {
      const hour = tehranHour(t.createdAt);
      const list = buckets.get(hour) ?? [];
      list.push(t.pnl ?? 0);
      buckets.set(hour, list);
    }
    const candidates = [...buckets.entries()]
      .filter(([, list]) => list.length >= MIN_BUCKET)
      .map(([hour, list]) => ({ hour, count: list.length, mean: avg(list) }))
      .sort((a, b) => a.mean - b.mean);

    if (candidates.length < 2) return null;
    const worst = candidates[0];
    if (worst.mean >= 0) return null;

    const rest = trades.filter((t) => tehranHour(t.createdAt) !== worst.hour);
    if (rest.length < MIN_BUCKET) return null;
    const restMean = avg(rest.map((t) => t.pnl ?? 0));
    if (worst.mean >= restMean) return null;

    return {
      id: 'worst-hour',
      title: 'ساعت پرخطر',
      detail: `${worst.count} معامله را ساعت ${worst.hour} باز کردی و میانگینشان ${Math.round(worst.mean).toLocaleString('fa-IR-u-nu-latn')} تومان بود، در حالی که بقیه‌ی ساعت‌ها ${Math.round(restMean).toLocaleString('fa-IR-u-nu-latn')} تومان.`,
      rule: `این هفته ساعت ${worst.hour} معامله نکن و ببین فرقی می‌کند یا نه.`,
      severity: 0.35,
    };
  },

  /** بستن سود پیش از رسیدن به هدف. */
  function earlyExit(trades) {
    const withTarget = trades.filter((t) => t.takeProfit != null && isWin(t));
    if (withTarget.length < MIN_BUCKET) return null;
    const early = withTarget.filter((t) => t.exitPrice !== t.takeProfit);
    if (early.length / withTarget.length < 0.5) return null;

    return {
      id: 'early-exit',
      title: 'بستن زودهنگام سود',
      detail: `از ${withTarget.length} معامله‌ی سودده که هدف مشخص داشتند، ${early.length} تا را قبل از رسیدن به هدف بستی.`,
      rule: 'این هفته حداقل نصف معاملاتت را تا حد سود یا حد ضرر نگه دار.',
      severity: 0.4,
    };
  },

  /** بزرگ کردن حجم بعد از ضرر — الگوی مارتینگل. */
  function sizeUpAfterLoss(trades) {
    const ordered = [...trades].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    let afterLoss = 0;
    let bigger = 0;
    for (let i = 1; i < ordered.length; i++) {
      if (!isLoss(ordered[i - 1])) continue;
      afterLoss += 1;
      if (ordered[i].goldAmount > ordered[i - 1].goldAmount) bigger += 1;
    }
    if (afterLoss < MIN_BUCKET) return null;
    const share = bigger / afterLoss;
    if (share < 0.5) return null;

    return {
      id: 'size-up-after-loss',
      title: 'بزرگ کردن حجم بعد از ضرر',
      detail: `در ${bigger} مورد از ${afterLoss} باری که بعد از یک ضرر دوباره وارد شدی، حجمت را بزرگ‌تر کردی.`,
      rule: 'حجم را از قبل تعیین کن و بعد از ضرر تغییرش نده.',
      severity: 0.75,
    };
  },

  /** یک جهت که به‌طور مشخص بهتر جواب داده — تنها الگوی مثبت این فهرست. */
  function betterSide(trades) {
    const buys = trades.filter((t) => t.type === 'BUY');
    const sells = trades.filter((t) => t.type === 'SELL');
    if (buys.length < MIN_BUCKET || sells.length < MIN_BUCKET) return null;

    const buyWin = pct(buys.filter(isWin).length, buys.length);
    const sellWin = pct(sells.filter(isWin).length, sells.length);
    if (Math.abs(buyWin - sellWin) < 25) return null;

    const better = buyWin > sellWin ? 'خرید' : 'فروش';
    const worse = buyWin > sellWin ? 'فروش' : 'خرید';
    return {
      id: 'better-side',
      title: 'جهتی که برایت کار می‌کند',
      detail: `نرخ بردت در ${better} ${Math.max(buyWin, sellWin)}٪ است و در ${worse} ${Math.min(buyWin, sellWin)}٪.`,
      rule: `تا وقتی دلیل روشنی نداری، وزن بیشتری به ${better} بده.`,
      severity: 0.3,
      positive: true,
    };
  },
];

/**
 * الگوهای کاربر، مرتب‌شده از مهم‌ترین به کم‌اهمیت‌ترین.
 *
 * @param trades معاملات بسته‌شده‌ی کاربر
 */
export function detectPatterns(trades) {
  const closed = trades.filter((t) => t.status === undefined || t.status === 'closed');

  if (closed.length < MIN_TRADES_FOR_PATTERNS) {
    return {
      ready: false,
      needed: MIN_TRADES_FOR_PATTERNS - closed.length,
      patterns: [],
      weeklyRule: null,
    };
  }

  const patterns = DETECTORS
    .map((detect) => detect(closed))
    .filter(Boolean)
    .sort((a, b) => b.severity - a.severity);

  // قانون هفته از مهم‌ترین الگوی *منفی* می‌آید. اگر همه‌چیز خوب بود، قانونی
  // تحمیل نمی‌کنیم — تراشیدنِ مشکل برای کاربری که مشکلی ندارد، اعتماد را می‌برد.
  const worst = patterns.find((p) => !p.positive);

  return {
    ready: true,
    needed: 0,
    patterns,
    weeklyRule: worst ? { from: worst.id, title: worst.title, rule: worst.rule } : null,
  };
}

/** همان الگوها، به‌صورت متنی برای پرامپت مربی. */
export function describePatterns(result) {
  if (!result.ready) {
    return `هنوز الگوی معناداری در کار نیست (${result.needed} معامله‌ی بسته‌شده‌ی دیگر لازم است). درباره‌ی الگوهای رفتاری او هیچ ادعایی نکن.`;
  }
  if (result.patterns.length === 0) {
    return 'در تاریخچه‌ی این کاربر هیچ الگوی مشکل‌سازِ تکرارشونده‌ای پیدا نشد. الگوی ساختگی برایش نتراش.';
  }
  return [
    'الگوهایی که از تاریخچه‌ی واقعی این کاربر استخراج شده‌اند:',
    ...result.patterns.map((p) => `- ${p.title}: ${p.detail}`),
  ].join('\n');
}
