/**
 * Goldemy — Trading DNA Insights
 *
 * dnaEngine.js اعداد را از تاریخچه‌ی واقعی معاملات می‌سازد. این فایل آن اعداد را
 * به زبان آدمیزاد ترجمه می‌کند: هر متریک یک برچسب کیفی و یک توصیه‌ی عملی می‌گیرد.
 *
 * چرا اینجا و نه در مدل زبانی؟ چون این تفسیرها باید قطعی، تکرارپذیر و رایگان باشند.
 * کاربر نباید برای فهمیدن «۷۸ یعنی چی» منتظر یک فراخوانی API بماند، و نباید هر بار
 * جواب متفاوتی بگیرد. مدل زبانی برای گفتگوی آزاد است، نه برای خواندن یک عدد.
 *
 * همه‌ی توابع خالص‌اند.
 */

/** زیر این تعداد معامله‌ی بسته‌شده، اعداد روان‌شناختی هنوز معنادار نیستند. */
export const MIN_TRADES_FOR_INSIGHT = 3;

/** آستانه‌ی «سالم» برای هر متریک — مبنای رنگ و برچسب. */
const BANDS = {
  greed: [
    { max: 35, tone: 'good', label: 'سریع‌بند', advice: 'زود از پوزیشن سودده خارج می‌شوی. اگر تحلیلت درست بوده، کمی بیشتر صبر کن تا سود کامل شکل بگیرد.' },
    { max: 65, tone: 'good', label: 'متعادل', advice: 'مدت نگه‌داشتن معاملات سوددهت منطقی است. همین را حفظ کن.' },
    { max: 100, tone: 'warn', label: 'دیربند', advice: 'سودهایت را خیلی طولانی نگه می‌داری. یک حد سود مشخص کن تا سود روی میز نماند.' },
  ],
  fear: [
    { max: 30, tone: 'good', label: 'خونسرد', advice: 'با عجله از معامله بیرون نمی‌آیی. این یکی از سخت‌ترین عادت‌هاست — خوب کار می‌کنی.' },
    { max: 60, tone: 'warn', label: 'کمی عجول', advice: 'گاهی سود را خیلی سریع قفل می‌کنی. قبل از ورود تصمیم بگیر کجا خارج می‌شوی، نه وسط معامله.' },
    { max: 100, tone: 'bad', label: 'عجول', advice: 'بیشتر سودهایت را زیر 30 ثانیه می‌بندی. این ترس است نه استراتژی — از حد سود استفاده کن تا تصمیم از دستت گرفته شود.' },
  ],
  discipline: [
    { max: 40, tone: 'bad', label: 'ضعیف', advice: 'بخش زیادی از معاملاتت احساسی یا انتقام‌جویانه بوده. بعد از هر ضرر، حداقل چند دقیقه صبر کن.' },
    { max: 70, tone: 'warn', label: 'در حال بهبود', advice: 'مسیر درستی داری ولی هنوز معاملات احساسی داری. برای هر معامله دلیلش را در ژورنال بنویس.' },
    { max: 100, tone: 'good', label: 'منضبط', advice: 'کمتر معامله‌ی احساسی داری. این بزرگ‌ترین مزیت یک معامله‌گر بلندمدت است.' },
  ],
  risk: [
    { max: 20, tone: 'good', label: 'حجم کم', advice: 'میانگین حجم معامله‌ات نسبت به سرمایه کم است. این عدد «درصد زیان احتمالی» نیست.' },
    { max: 50, tone: 'good', label: 'حجم متعادل', advice: 'میانگین سهم سرمایه‌ای که وارد هر معامله می‌کنی در محدوده‌ی متعادل است.' },
    { max: 1000, tone: 'bad', label: 'حجم سنگین', advice: 'در هر معامله سهم بزرگی از سرمایه‌ات را درگیر می‌کنی. این با درصد زیان احتمالی تفاوت دارد، اما همچنان فشار حساب را بالا می‌برد.' },
  ],
};

const bandFor = (key, value) => BANDS[key].find((b) => value <= b.max) || BANDS[key][BANDS[key].length - 1];

/**
 * چهار متریک اصلی را با برچسب، لحن و توصیه برمی‌گرداند.
 * اگر هنوز معامله‌ی کافی نباشد، به‌جای تفسیرِ بی‌پایه، صادقانه می‌گوید چقدر مانده.
 */
export function buildDnaInsights(dna = {}) {
  const totalTrades = dna.totalTrades ?? 0;
  const ready = totalTrades >= MIN_TRADES_FOR_INSIGHT;
  const riskPercent = Math.round((dna.avgRiskReward ?? 0) * 100);

  // ⚠️ طمع و ترس فقط از روی معاملات *سودده* محاسبه می‌شوند (computeGreedFear در
  // dnaEngine.js) و تا وقتی به حد نصاب نرسند، مقدار خنثای ۵۰ برمی‌گردد. اگر اینجا
  // همان ۵۰ را «متعادل» برچسب بزنیم، یک عددِ جانشین را به‌جای اندازه‌گیری واقعی
  // جا زده‌ایم. پس این دو متریک حد نصاب خودشان را دارند.
  const winners = Math.round((totalTrades * (dna.winRate ?? 0)) / 100);
  const winnersReady = winners >= MIN_TRADES_FOR_INSIGHT;

  // short برای برچسب نمودار رادار است — جای کمی دارد و عنوان بلند بریده می‌شود.
  const metrics = [
    { key: 'greed', title: 'طمع', short: 'طمع', value: dna.greedLevel ?? 50, display: String(dna.greedLevel ?? 50), needs: 'winners' },
    { key: 'fear', title: 'ترس', short: 'ترس', value: dna.fearLevel ?? 50, display: String(dna.fearLevel ?? 50), needs: 'winners' },
    { key: 'discipline', title: 'انضباط', short: 'انضباط', value: dna.disciplineScore ?? 50, display: String(dna.disciplineScore ?? 50), needs: 'trades' },
    { key: 'risk', title: 'سهم سرمایه در معامله', short: 'حجم', value: riskPercent, display: `${riskPercent}٪`, needs: 'trades' },
  ].map(({ needs, ...m }) => {
    const metricReady = needs === 'winners' ? winnersReady : ready;
    const band = metricReady ? bandFor(m.key, m.value) : null;
    return {
      ...m,
      ready: metricReady,
      label: band ? band.label : 'هنوز نامشخص',
      tone: band ? band.tone : 'neutral',
      advice: band
        ? band.advice
        : (needs === 'winners'
          ? `این شاخص از روی معاملات سودده سنجیده می‌شود و هنوز ${MIN_TRADES_FOR_INSIGHT - winners} معامله‌ی سودده کم داری.`
          : null),
    };
  });

  return {
    ready,
    tradesNeeded: Math.max(MIN_TRADES_FOR_INSIGHT - totalTrades, 0),
    // پوشش نمونه‌ی تحلیل کلی؛ «احتمال برد» یا تضمین صحت نیست.
    confidence: ready ? Math.min(95, 45 + Math.min(totalTrades, 50)) : null,
    metrics,
    headline: buildHeadline(dna, ready, winnersReady),
  };
}

/** یک جمله‌ی جمع‌بندی — مهم‌ترین چیزی که کاربر باید همین حالا بداند. */
function buildHeadline(dna, ready, winnersReady) {
  if (!ready) {
    return 'هنوز معامله‌ی کافی نداری تا الگوی رفتاری‌ات مشخص شود. چند معامله‌ی دیگر باز و بسته کن.';
  }

  const fomo = dna.fomoTrades ?? 0;
  const revenge = dna.revengeTrades ?? 0;
  const total = dna.totalTrades ?? 0;

  if (revenge > 0 && revenge / total >= 0.25) {
    return `${revenge} معامله‌ی انتقام‌جویانه داشته‌ای — یعنی بلافاصله بعد از ضرر دوباره وارد شده‌ای. این پرهزینه‌ترین الگوی رفتاری در بازار است.`;
  }
  if (fomo > 0 && fomo / total >= 0.3) {
    return `${fomo} بار نزدیک سقف قیمت خرید کرده‌ای. صبر کردن برای اصلاح قیمت، سخت‌ترین و سودآورترین مهارت است.`;
  }
  // ترس فقط وقتی قابل استناد است که معامله‌ی سودده کافی وجود داشته باشد
  if (winnersReady && (dna.fearLevel ?? 50) >= 60) {
    return 'الگوی غالبت این است که سودها را خیلی زود می‌بندی. حد سود مشخص کن تا تصمیم در لحظه‌ی هیجان گرفته نشود.';
  }
  if ((dna.disciplineScore ?? 50) >= 80) {
    return 'انضباط معاملاتی‌ات بالاست — معاملات احساسی کمی داری. این دقیقاً چیزی است که تفاوت بلندمدت را می‌سازد.';
  }
  return 'رفتار معاملاتی‌ات در محدوده‌ی متعادل است. برای پیشرفت، دلیل هر معامله را در ژورنال بنویس.';
}
