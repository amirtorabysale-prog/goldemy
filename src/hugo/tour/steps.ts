/**
 * Goldemy — قدم‌های تورهای راهنمای هوگو
 *
 * داده‌ی خالص — نه رندر، نه فراخوانی سرور. اضافه‌کردنِ یک قدمِ تازه یعنی یک
 * شیء تازه این‌جا، نه دست‌بردن در HugoTourProvider یا App.tsx (به‌جز افزودنِ
 * data-tour روی هدف).
 *
 * 🐛 پیش‌تر یک تورِ واحد و ۲۰+ مرحله‌ای بود: همه‌چیز از سایدبار تا نُه ابزارِ
 * چارت پشت‌سرِ هم معرفی می‌شد — کاربرِ تازه قبل از رسیدن به «خرید» خسته
 * می‌شد. حالا دو تور مستقل:
 *
 *   QUICKSTART_STEPS — همان چیزی که واقعاً برای اولین معامله لازم است: کجا
 *   برو، بخر/بفروش، چقدر، حد ضررت کجاست. هشت قدم، نه بیشتر.
 *
 *   ADVANCED_STEPS — بخش‌های عمیق‌تر (مربی هوشمند، ترید DNA، تایم‌فریم،
 *   دفتر سفارشات، تاریخچه) که فقط بعد از اولین معامله یا اولین درسِ کامل‌شده
 *   خودش را نشان می‌دهد — دقیقاً وقتی این مفاهیم برای کاربر معنا دارند، نه
 *   قبل از آن.
 *
 * ابزارهای رسمِ چارت اصلاً یک «تور» نیستند — CHART_TOOL_HINTS در پایینِ همین
 * فایل، پیامِ هر ابزار را نگه می‌دارد و اولین بار که کاربر همان ابزار را زد،
 * هوگو همان‌جا (نه در یک صفِ ۹تایی) توضیح می‌دهد. src/App.tsx مصرف‌کننده‌ی
 * این جدول است.
 */

import { CHART_TOOLS } from '../../chart/tools';
import type { HugoMood } from '../moods';
import type { HugoTourStep, TourContext } from './types';

const tradeDnaMessage = (ctx: TourContext) =>
  ctx.totalTrades >= 10
    ? 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هرچی بیشتر معامله کنی، الگوهای رفتاری‌ت رو دقیق‌تر می‌شناسم.'
    : 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هنوز داده‌ی کافی نداری — بعد از چند معامله، این بخش کامل‌تر می‌شود.';

// ══════════════════════════════════════════════
// تورِ شروعِ سریع — ۸ قدم، فقط همان چیزی که برای اولین معامله لازم است
// ══════════════════════════════════════════════

const QUICKSTART_SIDEBAR: HugoTourStep[] = [
  {
    id: 'sidebar-dashboard', route: 'dashboard', target: '[data-tour="nav-dashboard"]',
    mood: 'happy', title: 'داشبورد', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: 'اینجا خونه‌ی اصلی توئه! پیشرفت، مأموریت‌ها و قدم بعدیت رو همیشه از اینجا می‌بینی.',
  },
  {
    id: 'sidebar-terminal', route: 'dashboard', target: '[data-tour="nav-terminal"]',
    mood: 'celebrate', title: 'ترمینال معاملاتی', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: 'اینجا بازار تمرینی توئه. بدون ریسک واقعی معامله می‌کنی و من رفتارت رو بررسی می‌کنم.',
  },
];

const QUICKSTART_INTERSTITIAL: HugoTourStep = {
  id: 'interstitial-terminal', route: 'dashboard', target: null, standalone: true,
  mood: 'playful', pointDirection: 'none', group: 'interstitial', sideEffectId: 'hide-nav',
  message: 'حالا بریم مهم‌ترین بخش رو با هم ببینیم؛ ترمینال معاملاتی!',
  cta: 'بریم سراغ ترمینال',
};

const QUICKSTART_TERMINAL: HugoTourStep[] = [
  {
    id: 'terminal-buy-sell', route: 'terminal', target: '[data-tour="terminal-buy-sell"]',
    mood: 'thinking', title: 'خرید و فروش', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-order-tab',
    message: 'اینجا تصمیم اصلی رو می‌گیری: خرید یا فروش. ولی عجله نکن؛ اول نمودار رو بررسی کن.',
  },
  {
    id: 'terminal-amount', route: 'terminal', target: '[data-tour="terminal-amount"]',
    mood: 'thinking', title: 'مقدار معامله', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-order-tab',
    message: 'حجم معامله خیلی مهمه. معامله بزرگ‌تر همیشه یعنی سود بیشتر نیست؛ ریسک هم بیشتر می‌شه.',
  },
  {
    id: 'terminal-chart', route: 'terminal', target: '[data-tour="terminal-chart"]',
    mood: 'celebrate', title: 'نمودار', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-chart-tab',
    message: 'این قلب ترمیناله. اینجا رفتار قیمت رو می‌بینی و تصمیم‌هات رو روی نمودار می‌سازی.',
  },
  {
    id: 'terminal-stop-loss', route: 'terminal', target: '[data-tour="terminal-stop-loss"]',
    mood: 'worried', title: 'حد ضرر', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-stop-loss',
    message: 'قبل از هر معامله، حد ضررت رو مشخص کن. اینجا خودت تعیین می‌کنی کجا خارج می‌شی — نه احساسِ لحظه‌ای که بازار برخلاف تحلیلت رفت.',
  },
];

const QUICKSTART_FINALE: HugoTourStep = {
  id: 'finale', route: 'terminal', target: null, standalone: true,
  mood: 'celebrate', pointDirection: 'none', group: 'finale',
  message: 'همین چهارتا رو بلد باشی، آماده‌ی اولین تمرینتی. بقیه‌ی ابزارها رو همون لحظه‌ای که لازمت شدن نشونت می‌دم.',
};

export const QUICKSTART_STEPS: HugoTourStep[] = [
  ...QUICKSTART_SIDEBAR,
  QUICKSTART_INTERSTITIAL,
  ...QUICKSTART_TERMINAL,
  QUICKSTART_FINALE,
];

export const FINALE_STEP_ID = QUICKSTART_FINALE.id;

// ══════════════════════════════════════════════
// تورِ پیشرفته — بعد از اولین معامله یا اولین درسِ کامل‌شده
// ══════════════════════════════════════════════

const ADVANCED_INTRO: HugoTourStep = {
  id: 'advanced-intro', route: 'dashboard', target: null, standalone: true,
  mood: 'playful', pointDirection: 'none', group: 'advanced',
  message: 'حالا که یک قدم جلو رفتی، بیا چندتا بخشِ عمیق‌تر رو هم با هم ببینیم — همون‌هایی که اول از همه معنا پیدا نمی‌کردن.',
  cta: 'بریم ببینیم',
};

const ADVANCED_SIDEBAR: HugoTourStep[] = [
  {
    // ⚠️ مربی هوشمند دیگر ردیفِ سایدبار ندارد — از خودِ هوگو (پایین-چپِ صفحه،
    // همیشه روی صفحه) باز می‌شود، برای همین هدفِ این قدم هم همان‌جاست.
    id: 'sidebar-ai-mentor', route: 'dashboard', target: '[data-tour="hugo-companion"]',
    mood: 'playful', title: 'مربی هوشمند', pointDirection: 'auto', group: 'advanced',
    message: 'هر وقت چیزی برات مبهم بود، فقط رو خودم کلیک کن! معامله‌هات رو بررسی می‌کنم و کمکت می‌کنم بهتر تصمیم بگیری.',
  },
  {
    id: 'sidebar-trade-dna', route: 'dashboard', target: '[data-tour="nav-profile"]',
    mood: 'thinking', title: 'ترید DNA', pointDirection: 'auto', group: 'advanced', sideEffectId: 'reveal-nav',
    message: tradeDnaMessage,
  },
  {
    id: 'sidebar-academy', route: 'dashboard', target: '[data-tour="nav-academy"]',
    mood: 'idle', title: 'مسیر آموزش مهارت', pointDirection: 'auto', group: 'advanced', sideEffectId: 'reveal-nav',
    message: 'قرار نیست مطالب رو حفظ کنی. درس می‌گیری، آزمون می‌دی، تمرین می‌کنی و بعد وارد موقعیت واقعی می‌شی.',
  },
  {
    id: 'sidebar-arena', route: 'dashboard', target: '[data-tour="nav-arena"]',
    mood: 'thinking', title: 'میدان تصمیم', pointDirection: 'auto', group: 'advanced', sideEffectId: 'reveal-nav',
    message: 'اینجا فقط دانش مهم نیست؛ تصمیم تو مهمه. بازار واقعی گذشته رو می‌بینی و باید در لحظه تصمیم بگیری.',
  },
];

const ADVANCED_INTERSTITIAL: HugoTourStep = {
  id: 'advanced-interstitial', route: 'dashboard', target: null, standalone: true,
  mood: 'thinking', pointDirection: 'none', group: 'advanced', sideEffectId: 'hide-nav',
  message: 'چندتا ابزارِ دیگه‌ی ترمینال هم هست که ارزششون رو بعد از چند معامله می‌فهمی. بیا نشونت بدم.',
  cta: 'بریم ترمینال',
};

const ADVANCED_TERMINAL: HugoTourStep[] = [
  {
    id: 'terminal-timeframe', route: 'terminal', target: '[data-tour="terminal-timeframe"]',
    mood: 'idle', title: 'انتخاب تایم‌فریم', pointDirection: 'auto', group: 'advanced', sideEffectId: 'show-chart-tab',
    message: 'تایم‌فریم رو عوض کن. هر تایم‌فریم یعنی داری بازار رو با یک ذره‌بین متفاوت نگاه می‌کنی.',
  },
  {
    id: 'terminal-order-type', route: 'terminal', target: '[data-tour="terminal-order-type"]',
    mood: 'thinking', title: 'نوع سفارش', pointDirection: 'auto', group: 'advanced', sideEffectId: 'show-order-tab',
    message: 'اینجا مشخص می‌کنی سفارش همین الان با قیمت بازار انجام بشه یا فقط در قیمت دلخواهت.',
  },
  {
    id: 'terminal-orderbook', route: 'terminal', target: '[data-tour="terminal-orderbook"]',
    mood: 'thinking', title: 'دفتر سفارشات', pointDirection: 'auto', group: 'advanced', sideEffectId: 'show-orderbook',
    message: 'اینجا می‌تونی ببینی سفارش‌های خرید و فروش بازار اطراف چه قیمت‌هایی قرار دارن.',
  },
];

const ADVANCED_POSITIONS: HugoTourStep[] = [
  {
    id: 'positions-open', route: 'terminal', target: '[data-tour="terminal-positions"]',
    mood: 'idle', title: 'موقعیت‌های باز', pointDirection: 'auto', group: 'advanced',
    sideEffectId: 'show-positions-tab',
    message: 'وقتی وارد معامله بشی، موقعیت‌های فعالت رو اینجا می‌بینی.',
  },
  {
    id: 'positions-history', route: 'terminal', target: '[data-tour="terminal-positions"]',
    mood: 'thinking', title: 'تاریخچه معاملات', pointDirection: 'auto', group: 'advanced',
    sideEffectId: 'show-history-tab',
    message: 'معامله‌های قبلیت اینجا ذخیره می‌شن. من از همین تاریخچه برای شناخت رفتار معاملاتی تو استفاده می‌کنم.',
  },
];

const ADVANCED_FINALE: HugoTourStep = {
  id: 'advanced-finale', route: 'terminal', target: null, standalone: true,
  mood: 'celebrate', pointDirection: 'none', group: 'advanced',
  message: 'همین بود! حالا واقعاً همه‌چیز رو بلدی. هر جا موندی، از منوی کاربر «راهنمای محیط گلدمی» رو دوباره باز کن.',
  cta: 'باشه',
};

export const ADVANCED_STEPS: HugoTourStep[] = [
  ADVANCED_INTRO,
  ...ADVANCED_SIDEBAR,
  ADVANCED_INTERSTITIAL,
  ...ADVANCED_TERMINAL,
  ...ADVANCED_POSITIONS,
  ADVANCED_FINALE,
];

export const ADVANCED_FINALE_STEP_ID = ADVANCED_FINALE.id;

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
