/**
 * Goldemy — قدم‌های تورهای راهنمای هوگو
 *
 * داده‌ی خالص — نه رندر، نه فراخوانی سرور. اضافه‌کردنِ یک قدمِ تازه یعنی یک
 * شیء تازه این‌جا، نه دست‌بردن در HugoTourProvider یا App.tsx (به‌جز افزودنِ
 * data-tour روی هدف).
 *
 * 🐛 دو بار بازچینی شد و دلیلِ هر دو یکی بود: تور نباید کاربر را بکشد.
 *
 *   نسخه‌ی اول یک تورِ واحد و ۲۰+ مرحله‌ای بود — کاربرِ تازه قبل از رسیدن به
 *   «خرید» خسته می‌شد.
 *
 *   نسخه‌ی دوم دو تورِ سراسری داشت (`quickstart` و `advanced`) که هرکدام روی
 *   چند مسیر قدم داشتند، و موتور وسطِ تور کاربر را از داشبورد به ترمینال
 *   *می‌برد*. و اگر کاربر همان‌جا می‌بست، کلِ تور `skipped` می‌شد — یعنی
 *   راهنمای ترمینال هم دفن می‌شد و دیگر هیچ‌وقت اجرا نمی‌شد، حتی وقتی کاربر
 *   بعداً خودش به ترمینال می‌رفت.
 *
 * حالا **یک تور به‌ازای هر بخش**، و هر کدام اولین باری که کاربر واقعاً به آن
 * بخش رفت اجرا می‌شود. هیچ توری navigate نمی‌کند. `route` هم از خودِ قدم
 * برداشته شد و روی تور نشست (`TOUR_ROUTE` در types.ts) — قدمِ بین‌مسیری حالا
 * از نظرِ تایپ هم غیرممکن است.
 *
 * ⚠️ قدم‌هایی که هدفِ DOM ندارند `standalone` اند. برای معرفیِ *یک بخش* این
 * عمدی است: پیام درباره‌ی کلِ صفحه است، نه یک دکمه‌ی مشخص — و ضمناً به markup
 * ی وابسته نمی‌شود که فردا عوض می‌شود و تور را بی‌صدا می‌شکند.
 *
 * ابزارهای رسمِ چارت اصلاً یک «تور» نیستند — CHART_TOOL_HINTS در پایینِ همین
 * فایل، پیامِ هر ابزار را نگه می‌دارد و اولین بار که کاربر همان ابزار را زد،
 * هوگو همان‌جا (نه در یک صفِ ۹تایی) توضیح می‌دهد. src/App.tsx مصرف‌کننده‌ی
 * این جدول است.
 */

import { CHART_TOOLS } from '../../chart/tools';
import type { HugoMood } from '../moods';
import type { HugoTourStep, TourContext, TourId } from './types';

const tradeDnaMessage = (ctx: TourContext) =>
  ctx.totalTrades >= 10
    ? 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هرچی بیشتر معامله کنی، الگوهای رفتاری‌ت رو دقیق‌تر می‌شناسم.'
    : 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هنوز داده‌ی کافی نداری — بعد از چند معامله، این بخش کامل‌تر می‌شود.';

// ══════════════════════════════════════════════
// داشبورد — اولین چیزی که کاربرِ تازه می‌بیند
//
// ⚠️ این تور فقط *نشان می‌دهد* کجاها هست؛ کاربر را جایی نمی‌برد. قدمِ آخر
// عمداً همین قرارداد را با صدای بلند به کاربر می‌گوید، چون رفتارِ محصول از
// این به بعد همان است: هر بخش، سرِ وقتِ خودش.
// ══════════════════════════════════════════════

const DASHBOARD_STEPS: HugoTourStep[] = [
  {
    id: 'dashboard-home', target: '[data-tour="nav-dashboard"]',
    mood: 'happy', title: 'داشبورد', pointDirection: 'auto', sideEffectId: 'reveal-nav',
    message: 'اینجا خونه‌ی اصلی توئه! پیشرفت، مأموریت‌ها و قدم بعدیت رو همیشه از اینجا می‌بینی.',
  },
  {
    id: 'dashboard-terminal', target: '[data-tour="nav-terminal"]',
    mood: 'celebrate', title: 'ترمینال معاملاتی', pointDirection: 'auto', sideEffectId: 'reveal-nav',
    message: 'اینجا بازار تمرینی توئه. بدون ریسک واقعی معامله می‌کنی و من رفتارت رو بررسی می‌کنم.',
  },
  {
    // ⚠️ مربی هوشمند ردیفِ سایدبار ندارد — از خودِ هوگو (پایین-چپِ صفحه،
    // همیشه روی صفحه) باز می‌شود، برای همین هدفِ این قدم هم همان‌جاست.
    id: 'dashboard-hugo', target: '[data-tour="hugo-companion"]',
    mood: 'playful', title: 'مربی هوشمند', pointDirection: 'auto', sideEffectId: 'hide-nav',
    message: 'هر وقت چیزی برات مبهم بود، فقط رو خودم کلیک کن! معامله‌هات رو بررسی می‌کنم و کمکت می‌کنم بهتر تصمیم بگیری.',
  },
  {
    id: 'dashboard-finale', target: null, standalone: true,
    mood: 'idle', pointDirection: 'none', sideEffectId: 'hide-nav',
    message: 'بقیه‌ی بخش‌ها رو الان معرفی نمی‌کنم که خسته بشی. هر کدوم رو همون اولین باری که خودت رفتی سراغش، همون‌جا نشونت می‌دم.',
    cta: 'باشه',
  },
];

// ══════════════════════════════════════════════
// ترمینال — همان چیزی که واقعاً برای اولین معامله لازم است
// ══════════════════════════════════════════════

const TERMINAL_STEPS: HugoTourStep[] = [
  {
    id: 'terminal-buy-sell', target: '[data-tour="terminal-buy-sell"]',
    mood: 'thinking', title: 'خرید و فروش', pointDirection: 'auto', sideEffectId: 'show-order-tab',
    message: 'اینجا تصمیم اصلی رو می‌گیری: خرید یا فروش. ولی عجله نکن؛ اول نمودار رو بررسی کن.',
  },
  {
    id: 'terminal-amount', target: '[data-tour="terminal-amount"]',
    mood: 'thinking', title: 'مقدار معامله', pointDirection: 'auto', sideEffectId: 'show-order-tab',
    message: 'حجم معامله خیلی مهمه. معامله بزرگ‌تر همیشه یعنی سود بیشتر نیست؛ ریسک هم بیشتر می‌شه.',
  },
  {
    id: 'terminal-chart', target: '[data-tour="terminal-chart"]',
    mood: 'celebrate', title: 'نمودار', pointDirection: 'auto', sideEffectId: 'show-chart-tab',
    message: 'این قلب ترمیناله. اینجا رفتار قیمت رو می‌بینی و تصمیم‌هات رو روی نمودار می‌سازی.',
  },
  {
    id: 'terminal-stop-loss', target: '[data-tour="terminal-stop-loss"]',
    mood: 'worried', title: 'حد ضرر', pointDirection: 'auto', sideEffectId: 'show-stop-loss',
    message: 'قبل از هر معامله، حد ضررت رو مشخص کن. اینجا خودت تعیین می‌کنی کجا خارج می‌شی — نه احساسِ لحظه‌ای که بازار برخلاف تحلیلت رفت.',
  },
  {
    id: 'terminal-finale', target: null, standalone: true,
    mood: 'celebrate', pointDirection: 'none',
    message: 'همین چهارتا رو بلد باشی، آماده‌ی اولین تمرینتی. بقیه‌ی ابزارها رو همون لحظه‌ای که لازمت شدن نشونت می‌دم.',
  },
];

// ══════════════════════════════════════════════
// ترمینالِ پیشرفته — با شرطِ `advancedTrigger`، نه با اولین بازدید
//
// ⚠️ تنها توری که مسیرش با تورِ دیگری یکی است. عمدی است: این‌ها همان صفحه‌اند،
// فقط ارزششان را بعد از چند معامله می‌فهمی.
// ══════════════════════════════════════════════

const TERMINAL_ADVANCED_STEPS: HugoTourStep[] = [
  {
    id: 'advanced-intro', target: null, standalone: true,
    mood: 'playful', pointDirection: 'none',
    message: 'حالا که یک قدم جلو رفتی، بیا چندتا ابزارِ عمیق‌ترِ همین صفحه رو هم با هم ببینیم.',
    cta: 'بریم ببینیم',
  },
  {
    id: 'terminal-timeframe', target: '[data-tour="terminal-timeframe"]',
    mood: 'idle', title: 'انتخاب تایم‌فریم', pointDirection: 'auto', sideEffectId: 'show-chart-tab',
    message: 'تایم‌فریم رو عوض کن. هر تایم‌فریم یعنی داری بازار رو با یک ذره‌بین متفاوت نگاه می‌کنی.',
  },
  {
    id: 'terminal-order-type', target: '[data-tour="terminal-order-type"]',
    mood: 'thinking', title: 'نوع سفارش', pointDirection: 'auto', sideEffectId: 'show-order-tab',
    message: 'اینجا مشخص می‌کنی سفارش همین الان با قیمت بازار انجام بشه یا فقط در قیمت دلخواهت.',
  },
  {
    id: 'terminal-orderbook', target: '[data-tour="terminal-orderbook"]',
    mood: 'thinking', title: 'دفتر سفارشات', pointDirection: 'auto', sideEffectId: 'show-orderbook',
    message: 'اینجا می‌تونی ببینی سفارش‌های خرید و فروش بازار اطراف چه قیمت‌هایی قرار دارن.',
  },
  {
    id: 'positions-open', target: '[data-tour="terminal-positions"]',
    mood: 'idle', title: 'موقعیت‌های باز', pointDirection: 'auto', sideEffectId: 'show-positions-tab',
    message: 'وقتی وارد معامله بشی، موقعیت‌های فعالت رو اینجا می‌بینی.',
  },
  {
    id: 'positions-history', target: '[data-tour="terminal-positions"]',
    mood: 'thinking', title: 'تاریخچه معاملات', pointDirection: 'auto', sideEffectId: 'show-history-tab',
    message: 'معامله‌های قبلیت اینجا ذخیره می‌شن. من از همین تاریخچه برای شناخت رفتار معاملاتی تو استفاده می‌کنم.',
  },
  {
    id: 'advanced-finale', target: null, standalone: true,
    mood: 'celebrate', pointDirection: 'none',
    message: 'همین بود! حالا واقعاً همه‌چیز رو بلدی. هر جا موندی، از منوی کاربر «راهنمای محیط گلدمی» رو دوباره باز کن.',
    cta: 'باشه',
  },
];

// ══════════════════════════════════════════════
// بخش‌های دیگر — هرکدام یک معرفیِ کوتاه، سرِ وقتِ خودش
//
// ⚠️ اینها عمداً تک‌قدمی و standalone اند. پیش‌تر همین جمله‌ها به‌صورت اشاره به
// ردیفِ سایدبار در تورِ داشبورد گفته می‌شدند — یعنی کاربر معرفیِ «میدان تصمیم»
// را می‌شنید در حالی که هرگز داخلش نرفته بود. حالا دقیقاً وقتی گفته می‌شوند که
// کاربر همان صفحه را جلوی چشمش دارد.
// ══════════════════════════════════════════════

const ACADEMY_STEPS: HugoTourStep[] = [
  {
    id: 'academy-intro', target: null, standalone: true,
    mood: 'idle', title: 'مسیر آموزش مهارت', pointDirection: 'none',
    message: 'قرار نیست مطالب رو حفظ کنی. درس می‌گیری، آزمون می‌دی، تمرین می‌کنی و بعد وارد موقعیت واقعی می‌شی.',
    cta: 'باشه',
  },
];

const ARENA_STEPS: HugoTourStep[] = [
  {
    id: 'arena-intro', target: null, standalone: true,
    mood: 'thinking', title: 'میدان تصمیم', pointDirection: 'none',
    message: 'اینجا فقط دانش مهم نیست؛ تصمیم تو مهمه. بازار واقعی گذشته رو می‌بینی و باید در لحظه تصمیم بگیری.',
    cta: 'باشه',
  },
];

const PROFILE_STEPS: HugoTourStep[] = [
  {
    id: 'profile-intro', target: null, standalone: true,
    mood: 'thinking', title: 'ترید DNA', pointDirection: 'none',
    message: tradeDnaMessage,
    cta: 'باشه',
  },
];

// ══════════════════════════════════════════════

export const STEPS_BY_TOUR: Record<TourId, HugoTourStep[]> = {
  dashboard: DASHBOARD_STEPS,
  terminal: TERMINAL_STEPS,
  'terminal-advanced': TERMINAL_ADVANCED_STEPS,
  academy: ACADEMY_STEPS,
  arena: ARENA_STEPS,
  profile: PROFILE_STEPS,
};

/**
 * قدم‌های پایانی — فقط برای انتخابِ صدا و دکمه‌های «برو به میدان/داشبورد» در
 * حباب. با `Set` نه یک id، چون حالا هر تور پایانِ خودش را دارد.
 */
export const FINALE_STEP_IDS = new Set(
  Object.values(STEPS_BY_TOUR).map((steps) => steps[steps.length - 1].id),
);

// ══════════════════════════════════════════════
// ابزارهای چارت — نه یک تور، یک راهنمای لحظه‌ای. اولین بار که کاربر ابزاری
// را زد، هوگو همین یک جمله را می‌گوید؛ بارهای بعد دیگر چیزی نمی‌گوید.
// ══════════════════════════════════════════════

const TOOL_MESSAGE: Partial<Record<string, string>> = {
  none: 'با این ابزار می‌تونی روی نمودار حرکت کنی، زوم کنی و رسم‌ها رو انتخاب کنی.',
  trend: 'برای مشخص کردن جهت حرکت بازار از خط روند استفاده کن.',
  hline: 'برای مشخص کردن حمایت، مقاومت یا یک قیمت مهم.',
  vline: 'برای نشانه‌گذاریِ یک لحظه‌ی مشخص روی زمان.',
  channel: 'برای رسم یک کانالِ قیمتی — خط پایه، بعد پهنای کانال.',
  rect: 'برای مشخص کردن محدوده‌های عرضه یا تقاضا.',
  fib: 'برای اندازه‌گیریِ فیبوناچیِ یک موج — از کف تا سقف.',
  measure: 'برای اندازه‌گیری حرکت قیمت، درصد و فاصله‌ی کندل‌ها.',
  text: 'اگر خواستی روی نمودار یادداشت بذاری، از این ابزار استفاده کن.',
};

export interface ChartToolHint {
  title: string;
  message: string;
  mood: HugoMood;
}

/** کلید = id ابزار (از CHART_TOOLS) یا 'magnet'/'reset'. */
export const CHART_TOOL_HINTS: Record<string, ChartToolHint> = {
  ...Object.fromEntries(
    CHART_TOOLS.map((tool) => [
      tool.id,
      { title: tool.label, message: TOOL_MESSAGE[tool.id] ?? tool.hint, mood: 'idle' as HugoMood },
    ]),
  ),
  magnet: {
    title: 'آهنربا',
    mood: 'idle',
    message: 'وقتی روشنه، نقطه‌هایی که می‌زنی خودشون به قیمتِ کندل می‌چسبن — رسم دقیق‌تر می‌شه.',
  },
  reset: {
    title: 'بازگشت به نمای اولیه',
    mood: 'playful',
    message: 'اگر زوم و جابه‌جاییِ چارت به‌هم ریخت، با این دکمه به نمای پیش‌فرض برمی‌گردی.',
  },
};
