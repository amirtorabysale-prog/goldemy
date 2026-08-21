/**
 * Goldemy — تعهد و پیگیری
 *
 * این فایل تفاوت «نصیحت» با «کوچینگ» است.
 *
 * تا حالا سایت به کاربر قانون می‌داد («این هفته بدون حد ضرر وارد نشو») و بعد
 * فراموشش می‌کرد. مربی حتی نمی‌دانست چنین قانونی داده شده، پس هیچ‌وقت نمی‌پرسید
 * «چطور پیش رفت؟».
 *
 * حالا هر قانون یک *تعهد* ثبت‌شده است با زمان شروع، و رفتار کاربر از همان لحظه
 * به بعد نسبت به آن سنجیده می‌شود. مربی در هر گفتگو اول همین را پیگیری می‌کند.
 *
 * ⚠️ سنجش فقط روی معاملاتِ *بعد از* لحظه‌ی تعهد انجام می‌شود. اگر رفتار قبلی را
 * هم بشماریم، کاربری که واقعاً عوض شده باز هم شکست‌خورده به‌نظر می‌رسد — و
 * مربی‌ای که تلاش را نمی‌بیند، دیگر مربی نیست.
 */

/** کمتر از این تعداد معامله پس از تعهد، هنوز قابل قضاوت نیست. */
export const MIN_TRADES_TO_JUDGE = 3;

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;
const tehranHour = (d) => new Date(new Date(d).getTime() + TEHRAN_OFFSET_MS).getUTCHours();

/**
 * برای هر شناسه‌ی الگو، یک سنجه که می‌گوید کاربر از لحظه‌ی تعهد به بعد چطور
 * عمل کرده. خروجی همیشه شامل عدد است — تعهدی که نشود اندازه گرفت، تعهد نیست.
 */
const MEASURES = {
  'stopless-losses': {
    label: 'حد ضرر گذاشتن',
    measure(trades) {
      const withStop = trades.filter((t) => t.stopLoss != null).length;
      const rate = pct(withStop, trades.length);
      return { met: rate >= 90, rate, detail: `${withStop} از ${trades.length} معامله حد ضرر داشت` };
    },
  },
  revenge: {
    label: 'نزدن معامله‌ی انتقامی',
    measure(trades) {
      const n = trades.filter((t) => t.isRevenge).length;
      return { met: n === 0, rate: pct(trades.length - n, trades.length),
        detail: n === 0 ? `در ${trades.length} معامله، هیچ ورودِ شتاب‌زده‌ای بعد از ضرر نداشتی` : `${n} معامله بلافاصله بعد از ضرر` };
    },
  },
  fomo: {
    label: 'نخریدن در اوج',
    measure(trades) {
      const n = trades.filter((t) => t.isFomo).length;
      return { met: n === 0, rate: pct(trades.length - n, trades.length),
        detail: n === 0 ? `در ${trades.length} معامله، هیچ ورودی نزدیک سقف روز نداشتی` : `${n} ورود نزدیک سقف روز` };
    },
  },
  'early-exit': {
    label: 'نگه داشتن سود تا هدف',
    measure(trades) {
      const eligible = trades.filter((t) => t.takeProfit != null && (t.pnl ?? 0) > 0);
      if (eligible.length === 0) return { met: null, rate: 0, detail: 'هنوز معامله‌ی سوددهِ هدف‌داری نبسته‌ای' };
      const held = eligible.filter((t) => t.exitPrice === t.takeProfit).length;
      const rate = pct(held, eligible.length);
      return { met: rate >= 70, rate, detail: `${held} از ${eligible.length} سود را تا هدف نگه داشتی` };
    },
  },
  'size-up-after-loss': {
    label: 'ثابت نگه داشتن حجم بعد از ضرر',
    measure(trades) {
      const ordered = [...trades].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      let afterLoss = 0;
      let bigger = 0;
      for (let i = 1; i < ordered.length; i++) {
        if ((ordered[i - 1].pnl ?? 0) >= 0) continue;
        afterLoss += 1;
        if (ordered[i].goldAmount > ordered[i - 1].goldAmount) bigger += 1;
      }
      if (afterLoss === 0) return { met: null, rate: 100, detail: 'بعد از ضرر دوباره وارد نشدی' };
      return { met: bigger === 0, rate: pct(afterLoss - bigger, afterLoss),
        detail: `در ${bigger} مورد از ${afterLoss} ورودِ بعد از ضرر، حجم را بزرگ کردی` };
    },
  },
  'worst-hour': {
    label: 'دوری از ساعت پرخطر',
    measure(trades, { hour } = {}) {
      if (hour === undefined || hour === null) return { met: null, rate: 0, detail: 'ساعت هدف ثبت نشده' };
      const n = trades.filter((t) => tehranHour(t.createdAt) === hour).length;
      return { met: n === 0, rate: pct(trades.length - n, trades.length),
        detail: n === 0 ? `ساعت ${hour} معامله نکردی` : `${n} معامله در ساعت ${hour}` };
    },
  },
  'emotion-state': {
    label: 'آرام ماندن موقع ثبت سفارش',
    measure(trades) {
      const scored = trades.filter((t) => t.emotionScore != null);
      if (scored.length === 0) return { met: null, rate: 0, detail: 'هنوز معامله‌ای با چک‌این احساسی نبسته‌ای' };
      const anxious = scored.filter((t) => t.emotionScore >= 4).length;
      return { met: anxious === 0, rate: pct(scored.length - anxious, scored.length),
        detail: anxious === 0 ? `در ${scored.length} معامله، هیچ‌کدام را مضطرب/هیجانی ثبت نکردی` : `${anxious} از ${scored.length} معامله را مضطرب/هیجانی ثبت کردی` };
    },
  },
  pact: {
    label: 'بستن پیمان روزانه',
    measure(_trades, { reviews = [] } = {}) {
      if (reviews.length === 0) return { met: null, rate: 0, detail: 'هنوز روزی با پیمان نگذشته' };
      const kept = reviews.filter((r) => r.kept).length;
      const rate = pct(kept, reviews.length);
      return { met: rate >= 80, rate, detail: `${kept} از ${reviews.length} روز سر پیمانت ماندی` };
    },
  },
};

export const KNOWN_COMMITMENTS = Object.keys(MEASURES);

export function labelFor(patternId) {
  return MEASURES[patternId]?.label ?? null;
}

/**
 * وضعیت یک تعهد در برابر رفتار بعد از آن.
 *
 * @param commitment تعهد ثبت‌شده ({ patternId, rule, createdAt, meta })
 * @param trades همه‌ی معاملات بسته‌شده‌ی کاربر
 * @param reviews گزارش‌های روزانه (فقط برای تعهدِ پیمان لازم است)
 */
export function evaluateCommitment(commitment, trades = [], reviews = []) {
  const spec = MEASURES[commitment?.patternId];
  if (!spec) return null;

  const since = new Date(commitment.createdAt);
  const after = trades.filter((t) => new Date(t.closedAt ?? t.createdAt) > since);
  const reviewsAfter = reviews.filter((r) => new Date(`${r.date}T23:59:59`) > since);

  const days = Math.max(0, Math.floor((Date.now() - since.getTime()) / 86_400_000));

  if (after.length < MIN_TRADES_TO_JUDGE && commitment.patternId !== 'pact') {
    return {
      patternId: commitment.patternId,
      label: spec.label,
      rule: commitment.rule,
      days,
      tradesSince: after.length,
      status: 'pending',
      detail: `${after.length} معامله از زمان تعهد — هنوز برای قضاوت کافی نیست`,
    };
  }

  const result = spec.measure(after, { ...(commitment.meta || {}), reviews: reviewsAfter });
  return {
    patternId: commitment.patternId,
    label: spec.label,
    rule: commitment.rule,
    days,
    tradesSince: after.length,
    rate: result.rate,
    status: result.met === null ? 'pending' : result.met ? 'kept' : 'broken',
    detail: result.detail,
  };
}

/** متنِ پیگیری برای پرامپت مربی. */
export function describeCommitment(evaluation) {
  if (!evaluation) return 'تعهد فعالی برای این کاربر ثبت نشده. اگر الگوی مشکل‌سازی دیدی، یک قانون مشخص و قابل‌سنجش پیشنهاد بده.';

  const head = `تعهد فعال (${evaluation.days} روز پیش داده شده): «${evaluation.rule}»`;
  if (evaluation.status === 'pending') {
    return `${head}\nوضعیت: هنوز قابل قضاوت نیست — ${evaluation.detail}. درباره‌ی موفقیت یا شکستش حکم نده؛ فقط یادآوری کن.`;
  }
  if (evaluation.status === 'kept') {
    return `${head}\nوضعیت: ✅ رعایت شده — ${evaluation.detail}. اول همین را تأیید کن، بعد سراغ بقیه برو.`;
  }
  return `${head}\nوضعیت: ❌ رعایت نشده — ${evaluation.detail}. اول بی‌تعارف همین را پیش بکش و بپرس چه اتفاقی افتاد، بعد سراغ سؤالش برو.`;
}
