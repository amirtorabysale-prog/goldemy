/**
 * Goldemy — قدم‌های تورِ راهنمای هوگو
 *
 * داده‌ی خالص — نه رندر، نه فراخوانی سرور. اضافه‌کردنِ یک قدمِ تازه یعنی یک
 * شیء تازه این‌جا، نه دست‌بردن در HugoTourProvider یا App.tsx (به‌جز افزودنِ
 * data-tour روی هدف).
 *
 * ⚠️ ابزارهای مرحله‌ی سوم مستقیماً از CHART_TOOLS (src/chart/tools.tsx)
 * ساخته می‌شوند — نه یک فهرستِ جدا و دستی — تا اگر روزی ابزاری اضافه/حذف شد،
 * این تور خودش را با واقعیتِ چارت هماهنگ نگه دارد و مجبور به تکرار فهرست
 * نباشد.
 */

import { CHART_TOOLS } from '../../chart/tools';
import type { HugoTourStep, TourContext } from './types';

const tradeDnaMessage = (ctx: TourContext) =>
  ctx.totalTrades >= 10
    ? 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هرچی بیشتر معامله کنی، الگوهای رفتاری‌ت رو دقیق‌تر می‌شناسم.'
    : 'اینجا کم‌کم شخصیت معاملاتی تو شکل می‌گیره. هنوز داده‌ی کافی نداری — بعد از چند معامله، این بخش کامل‌تر می‌شود.';

/** مرحله‌ی اول — معرفیِ Sidebar. اشتراک عمداً حذف شده. */
const SIDEBAR_STEPS: HugoTourStep[] = [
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
  {
    id: 'sidebar-ai-mentor', route: 'dashboard', target: '[data-tour="nav-ai-mentor"]',
    mood: 'playful', title: 'مربی هوشمند', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: 'هر وقت چیزی برات مبهم بود، من اینجام! معامله‌هات رو بررسی می‌کنم و کمکت می‌کنم بهتر تصمیم بگیری.',
  },
  {
    id: 'sidebar-trade-dna', route: 'dashboard', target: '[data-tour="nav-profile"]',
    mood: 'thinking', title: 'ترید DNA', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: tradeDnaMessage,
  },
  {
    id: 'sidebar-academy', route: 'dashboard', target: '[data-tour="nav-academy"]',
    mood: 'idle', title: 'مسیر آموزش مهارت', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: 'قرار نیست مطالب رو حفظ کنی. درس می‌گیری، آزمون می‌دی، تمرین می‌کنی و بعد وارد موقعیت واقعی می‌شی.',
  },
  {
    id: 'sidebar-arena', route: 'dashboard', target: '[data-tour="nav-arena"]',
    mood: 'thinking', title: 'میدان تصمیم', pointDirection: 'auto', group: 'sidebar', sideEffectId: 'reveal-nav',
    message: 'اینجا فقط دانش مهم نیست؛ تصمیم تو مهمه. بازار واقعی گذشته رو می‌بینی و باید در لحظه تصمیم بگیری.',
  },
];

const PHASE1_END: HugoTourStep = {
  id: 'interstitial-terminal', route: 'dashboard', target: null, standalone: true,
  mood: 'playful', pointDirection: 'none', group: 'interstitial', sideEffectId: 'hide-nav',
  message: 'حالا بریم مهم‌ترین بخش رو با هم ببینیم؛ ترمینال معاملاتی!',
  cta: 'بریم سراغ ترمینال',
};

/** مرحله‌ی دوم — تورِ راهنمای خودِ ترمینال. */
const TERMINAL_STEPS: HugoTourStep[] = [
  {
    id: 'terminal-timeframe', route: 'terminal', target: '[data-tour="terminal-timeframe"]',
    mood: 'idle', title: 'انتخاب تایم‌فریم', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-chart-tab',
    message: 'اول تایم‌فریم رو انتخاب کن. هر تایم‌فریم یعنی داری بازار رو با یک ذره‌بین متفاوت نگاه می‌کنی.',
  },
  {
    id: 'terminal-order-type', route: 'terminal', target: '[data-tour="terminal-order-type"]',
    mood: 'thinking', title: 'نوع سفارش', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-order-tab',
    message: 'اینجا مشخص می‌کنی سفارش همین الان با قیمت بازار انجام بشه یا فقط در قیمت دلخواهت.',
  },
  {
    id: 'terminal-buy-sell', route: 'terminal', target: '[data-tour="terminal-buy-sell"]',
    mood: 'thinking', title: 'خرید و فروش', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-order-tab',
    message: 'اینجا تصمیم اصلی رو می‌گیری: خرید یا فروش. ولی عجله نکن؛ اول نمودار رو بررسی کن.',
  },
  {
    id: 'terminal-amount', route: 'terminal', target: '[data-tour="terminal-amount"]',
    mood: 'worried', title: 'مقدار معامله', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-order-tab',
    message: 'حجم معامله خیلی مهمه. معامله بزرگ‌تر همیشه یعنی سود بیشتر نیست؛ ریسک هم بیشتر می‌شه.',
  },
  {
    id: 'terminal-orderbook', route: 'terminal', target: '[data-tour="terminal-orderbook"]',
    mood: 'thinking', title: 'دفتر سفارشات', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-orderbook',
    message: 'اینجا می‌تونی ببینی سفارش‌های خرید و فروش بازار اطراف چه قیمت‌هایی قرار دارن.',
  },
  {
    id: 'terminal-chart', route: 'terminal', target: '[data-tour="terminal-chart"]',
    mood: 'celebrate', title: 'نمودار', pointDirection: 'auto', group: 'terminal', sideEffectId: 'show-chart-tab',
    message: 'این قلب ترمیناله. اینجا رفتار قیمت رو می‌بینی و تصمیم‌هات رو روی نمودار می‌سازی.',
  },
];

/** مرحله‌ی سوم — ابزارهای نمودار، مستقیماً از CHART_TOOLS ساخته می‌شود. */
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

const CHART_TOOL_STEPS: HugoTourStep[] = CHART_TOOLS.map((tool) => ({
  id: `chart-tool-${tool.id}`, route: 'terminal', target: `[data-tour="chart-tool-${tool.id}"]`,
  mood: 'idle', title: tool.label, pointDirection: 'auto', group: 'chart-tools', sideEffectId: 'show-chart-tab',
  message: TOOL_MESSAGE[tool.id] ?? tool.hint,
}));

const CHART_EXTRA_STEPS: HugoTourStep[] = [
  {
    id: 'chart-tool-magnet', route: 'terminal', target: '[data-tour="chart-tool-magnet"]',
    mood: 'idle', title: 'آهنربا', pointDirection: 'auto', group: 'chart-tools', sideEffectId: 'show-chart-tab',
    message: 'وقتی روشنه، نقطه‌هایی که می‌زنی خودشون به قیمتِ کندل می‌چسبن — رسم دقیق‌تر می‌شه.',
  },
  {
    id: 'chart-tool-reset', route: 'terminal', target: '[data-tour="chart-tool-reset"]',
    mood: 'playful', title: 'بازگشت به نمای اولیه', pointDirection: 'auto', group: 'chart-tools', sideEffectId: 'show-chart-tab',
    message: 'اگر زوم و جابه‌جاییِ چارت به‌هم ریخت، با این دکمه به نمای پیش‌فرض برمی‌گردی.',
  },
];

/** مرحله‌ی چهارم — موقعیت‌ها. هر دو قدم یک هدف را نشانه می‌گیرند، فقط تبِ فعال عوض می‌شود. */
const POSITIONS_STEPS: HugoTourStep[] = [
  {
    id: 'positions-open', route: 'terminal', target: '[data-tour="terminal-positions"]',
    mood: 'idle', title: 'موقعیت‌های باز', pointDirection: 'auto', group: 'positions',
    sideEffectId: 'show-positions-tab',
    message: 'وقتی وارد معامله بشی، موقعیت‌های فعالت رو اینجا می‌بینی.',
  },
  {
    id: 'positions-history', route: 'terminal', target: '[data-tour="terminal-positions"]',
    mood: 'thinking', title: 'تاریخچه معاملات', pointDirection: 'auto', group: 'positions',
    sideEffectId: 'show-history-tab',
    message: 'معامله‌های قبلیت اینجا ذخیره می‌شن. من از همین تاریخچه برای شناخت رفتار معاملاتی تو استفاده می‌کنم.',
  },
];

const FINALE: HugoTourStep = {
  id: 'finale', route: 'terminal', target: null, standalone: true,
  mood: 'celebrate', pointDirection: 'none', group: 'finale',
  message: 'تمام شد! 🎉 حالا تقریباً همه‌چیز رو می‌شناسی. نگران نباش؛ هر جا لازم باشه دوباره راهنماییت می‌کنم.',
};

export const TOUR_STEPS: HugoTourStep[] = [
  ...SIDEBAR_STEPS,
  PHASE1_END,
  ...TERMINAL_STEPS,
  ...CHART_TOOL_STEPS,
  ...CHART_EXTRA_STEPS,
  ...POSITIONS_STEPS,
  FINALE,
];

export const FINALE_STEP_ID = FINALE.id;
