/**
 * Goldemy — واکنش‌های هوگو
 *
 * چیزی که یک سایت را «زنده» نشان می‌دهد این نیست که یک شخصیت گوشه‌ی صفحه
 * بایستد؛ این است که آن شخصیت *بفهمد الان چه اتفاقی افتاد* و همان‌طور واکنش
 * نشان دهد. پس این‌جا فهرست رویدادهای واقعیِ سایت است، هرکدام با چند جمله و
 * یک حالت چهره.
 *
 * چرا چند جمله برای هر رویداد: کاربری که سه بار پشت‌سرهم حد ضرر نگذاشته، اگر
 * هر سه بار عیناً همان جمله را بشنود، هوگو از یک مربی به یک پیام خطا تنزل
 * می‌کند. انتخاب تصادفی از میان دو-سه جمله، همان تفاوت است.
 *
 * ⚠️ این فایل عمداً «خالص» است — نه fetch می‌کند، نه به React وصل است. یعنی
 * می‌شود کل جدول واکنش‌ها را در تست سنجید (tests/hugoReactions.test.ts) بدون
 * اینکه چیزی رندر شود.
 *
 * ⚠️ هوگو هیچ‌وقت توهین نمی‌کند و هیچ‌وقت هم تعارف نمی‌کند. وقتی کاربر کار
 * پرریسکی می‌کند باید نگران یا ناراحت به نظر برسد، نه بامزه — این تنها جایی
 * است که لحن، رفتار مالیِ واقعیِ کسی را عوض می‌کند.
 */

import type { HugoMood } from './moods';

/** رویدادهایی که هوگو به آن‌ها واکنش نشان می‌دهد. */
export type HugoEvent =
  // ورود و مسیر شروع
  | 'welcome'
  | 'journey_step_done'
  | 'journey_complete'
  | 'journey_idle'
  // ترمینال
  | 'trade_opened'
  | 'trade_no_stop'
  | 'trade_profit'
  | 'trade_loss'
  | 'trade_big_loss'
  | 'liquidation'
  | 'high_leverage'
  | 'overtrading'
  | 'revenge_trade'
  | 'plan_breach'
  // آموزش
  | 'quiz_passed'
  | 'quiz_failed'
  | 'lesson_completed'
  | 'streak'
  // میدان تصمیم
  | 'arena_started'
  | 'arena_good'
  | 'arena_weak'
  // عمومی
  | 'level_up'
  | 'error'
  | 'idle_nudge';

export interface HugoReaction {
  mood: HugoMood;
  line: string;
  /** چند میلی‌ثانیه روی صفحه بماند. رویدادِ مهم‌تر، ماندگارتر. */
  ttl: number;
  /** پیشنهاد یک اقدام — کلاینت آن را به یک دکمه تبدیل می‌کند. */
  action?: { label: string; route: 'dashboard' | 'terminal' | 'academy' | 'arena' | 'ai-mentor' | 'profile' };
  /** واکنشِ پرفشار: نباید با واکنش‌های کم‌اهمیت‌تر جابه‌جا شود. */
  priority: number;
}

type Variant = Omit<HugoReaction, 'line'> & { lines: string[] };

const TABLE: Record<HugoEvent, Variant> = {
  welcome: {
    mood: 'playful', ttl: 9000, priority: 5,
    lines: [
      'سلام! من هوگوام، مربی این‌جا. نگران نباش، تنهایت نمی‌گذارم.',
      'خوش آمدی! من هوگوام. یک مسیر چهارقدمی برایت چیده‌ام — با هم می‌رویم.',
    ],
  },
  journey_step_done: {
    mood: 'proud', ttl: 7000, priority: 6,
    lines: ['یک قدم دیگر رفت. همین‌طور جلو.', 'آفرین — این قدم بسته شد.'],
  },
  journey_complete: {
    mood: 'celebrate', ttl: 12000, priority: 9,
    lines: ['مسیر شروع تمام شد! حالا کلِ سایت را بلدی — بقیه‌اش انتخاب خودت است.'],
  },
  journey_idle: {
    mood: 'thinking', ttl: 8000, priority: 3,
    lines: ['قدم بعدی‌ات منتظر است. پنج دقیقه وقت می‌خواهد، نه بیشتر.'],
  },

  trade_opened: {
    mood: 'thinking', ttl: 6000, priority: 3,
    lines: ['پوزیشن باز شد. حالا مهم‌ترین کار، دست نزدن به آن است.', 'باشد، وارد شدی. برنامه‌ات را یادت نرود.'],
  },
  trade_no_stop: {
    mood: 'worried', ttl: 11000, priority: 8,
    lines: [
      'بدون حد ضرر رفتی تو. یعنی تصمیمِ خروج را به احساس آن لحظه سپرده‌ای — و آن لحظه هیچ‌وقت طرف تو نیست.',
      'حد ضرر نگذاشتی. الان که آرامی تعیینش کن، نه وقتی ضرر روی صفحه است.',
    ],
    action: { label: 'حد ضرر را تنظیم کن', route: 'terminal' },
  },
  trade_profit: {
    mood: 'happy', ttl: 7000, priority: 5,
    lines: ['سود بستی. مهم‌تر از عددش این است که طبق برنامه بود یا شانسی.', 'خوب بود! امتیاز دقتش را ببین تا بدانی چرا خوب بود.'],
  },
  trade_loss: {
    mood: 'sad', ttl: 8000, priority: 6,
    lines: [
      'ضرر کردی. اشکالی ندارد — بخشی از کار است. فقط الان معامله‌ی بعدی را نزن.',
      'این یکی نشد. بیا امتیاز دقتش را نگاه کنیم؛ ضررِ درست از سودِ شانسی بهتر است.',
    ],
    action: { label: 'ببین کجا اشتباه شد', route: 'ai-mentor' },
  },
  trade_big_loss: {
    mood: 'worried', ttl: 12000, priority: 9,
    lines: [
      'این ضرر بزرگ بود. جدی می‌گویم: امروز دیگر معامله نکن. فردا بازار سر جایش است.',
      'ضرر سنگینی خوردی. الان بدترین لحظه‌ی ممکن برای تصمیم بعدی است.',
    ],
    action: { label: 'با من حرف بزن', route: 'ai-mentor' },
  },
  liquidation: {
    mood: 'sad', ttl: 13000, priority: 10,
    lines: ['پوزیشنت لیکویید شد. این یعنی اندازه‌ی ریسک، نه تحلیل، اشتباه بوده. برویم همین را درست کنیم.'],
    action: { label: 'درس مدیریت ریسک', route: 'academy' },
  },
  high_leverage: {
    mood: 'worried', ttl: 11000, priority: 9,
    lines: [
      'این اهرم برای حسابِ تو زیاد است. با این عدد، یک نوسان عادیِ بازار هم کافی است که کارت تمام شود.',
      'نگرانِ این اهرمم. پایین‌ترش بیاور — همین‌طوری بازار لازم نیست خلافِ تو باشد، فقط باید یک‌ذره تکان بخورد.',
      'با این اهرم، فاصله‌ی «معامله‌ی معمولی» تا «لیکویید» خیلی کم شده. بیا احتیاط کنیم.',
    ],
  },
  overtrading: {
    mood: 'worried', ttl: 11000, priority: 8,
    lines: [
      'امروز معامله‌هات زیاد شده. بد نیست یک لحظه مکث کنی و از خودت بپرسی هر کدام واقعاً تحلیلِ تازه داشت یا نه.',
      'چند معامله پشتِ‌سرهم زدی. هر کدام کارمزد دارد — بیا مطمئن شویم پشتِ همه‌شان یک دلیل واقعی است.',
      'این تعداد معامله در این بازه‌ی زمانی زیاد است. یک نفس بکش، بعد تصمیمِ بعدی را بگیر.',
    ],
  },
  revenge_trade: {
    mood: 'worried', ttl: 12000, priority: 9,
    lines: [
      'این شبیه معامله‌ی انتقامی است — بعد از ضرر، بلافاصله و بزرگ‌تر. این الگو معمولاً ضرر را جبران نمی‌کند، دو برابرش می‌کند.',
      'داری ضررت را پس می‌گیری، نه معامله می‌کنی. بلند شو یک لیوان آب بخور، بعد برگرد.',
      'می‌دانم ضررِ قبلی اذیت می‌کند. ولی معامله‌ی بعدی نباید جوابِ احساسی به آن باشد.',
    ],
  },
  plan_breach: {
    mood: 'worried', ttl: 10000, priority: 7,
    lines: [
      'از پیمان امروزت زدی بیرون. خودت صبح نوشتی‌اش، یادت هست؟',
      'این خلافِ چیزی است که امروز صبح تعهد کردی. برنامه وقتی ارزش دارد که سختش هم اجرا شود.',
    ],
    action: { label: 'پیمان امروز', route: 'dashboard' },
  },

  quiz_passed: {
    mood: 'proud', ttl: 8000, priority: 6,
    lines: ['قبول شدی! این یکی را دیگر بلدی.', 'آفرین — نمره‌ات از حد قبولی رد شد.'],
  },
  quiz_failed: {
    mood: 'confused', ttl: 9000, priority: 6,
    lines: [
      'این بار نشد. اشکالی ندارد؛ خطاها را نگاه کن، بعد دوباره بزن.',
      'حد قبولی را رد نکردی. یک بار دیگر درس را بخوان — سؤال‌ها همان‌ها نیستند.',
    ],
  },
  lesson_completed: {
    mood: 'celebrate', ttl: 9000, priority: 7,
    lines: ['درس تمام شد! درس بعدی باز شد.'],
    action: { label: 'درس بعدی', route: 'academy' },
  },
  streak: {
    mood: 'happy', ttl: 7000, priority: 4,
    lines: ['چند روز پشت سر هم آمده‌ای. همین ثبات است که فرق می‌گذارد.'],
  },

  arena_started: {
    mood: 'thinking', ttl: 7000, priority: 4,
    lines: ['اول برنامه، بعد کندل. عمداً همین ترتیب است — تا نتوانی بعداً تحلیلت را بازنویسی کنی.'],
  },
  arena_good: {
    mood: 'proud', ttl: 9000, priority: 6,
    lines: ['تلاش خوبی بود. تفکیک نمره را ببین تا بدانی کدام بخشش تصادفی نبود.'],
  },
  arena_weak: {
    mood: 'sad', ttl: 10000, priority: 6,
    lines: [
      'نمره‌ات پایین بود، ولی این خبر خوبی است: حالا دقیقاً می‌دانیم روی چه چیزی کار کنیم.',
      'این تلاش خوب پیش نرفت. بیا درسِ مربوطش را با هم برویم، بعد دوباره امتحان کن.',
    ],
    action: { label: 'برو سراغ درسش', route: 'academy' },
  },

  level_up: {
    mood: 'celebrate', ttl: 9000, priority: 8,
    lines: ['سطحت بالا رفت! چیزهای تازه‌ای برایت باز شد.'],
  },
  error: {
    mood: 'confused', ttl: 7000, priority: 5,
    lines: ['یک جای کار گیر کرد. تقصیر تو نیست — دوباره بزن.'],
  },
  idle_nudge: {
    mood: 'playful', ttl: 7000, priority: 2,
    lines: ['هنوز این‌جایی؟ اگر نمی‌دانی چه کار کنی، از من بپرس.'],
    action: { label: 'یک سؤال بپرس', route: 'ai-mentor' },
  },
};

/**
 * بازنویسیِ یک رویداد از «مدیریت محتوا و ظاهر» — هر فیلد جداگانه اختیاری
 * است: هرچه ادمین دست نزده، از TABLE می‌آید. `action: null` عمداً از
 * «ادمین دکمه را حذف کرده» جدا شده — نبودِ کلید یعنی «دست‌نخورده».
 */
export interface HugoReactionOverride {
  lines?: string[];
  mood?: HugoMood;
  priority?: number;
  ttl?: number;
  action?: HugoReaction['action'] | null;
}

/**
 * واکنشِ نهاییِ یک رویداد — پیش‌فرض از TABLE، هر فیلدی که override دارد از آن.
 *
 * `seed` برای تست است: با seed مشخص، خروجی قطعی می‌شود. بدون آن، تصادفی —
 * که همان چیزی است که هوگو را از یک ضبط‌صوت جدا می‌کند.
 *
 * `override` از «مدیریت محتوا و ظاهر» می‌آید (HugoProvider آن را از
 * /api/content/hugo می‌خواند و اینجا پاس می‌دهد) — این فایل عمداً خودش fetch
 * نمی‌کند تا خالص و قابل‌تستِ بدون رندر بماند.
 */
export function hugoReaction(event: HugoEvent, seed?: number, override?: HugoReactionOverride): HugoReaction {
  const variant = TABLE[event];
  if (!variant) {
    return { mood: 'idle', line: '', ttl: 0, priority: 0 };
  }
  const lines = Array.isArray(override?.lines) && override.lines.length > 0 ? override.lines : variant.lines;
  const index = seed === undefined
    ? Math.floor(Math.random() * lines.length)
    : Math.abs(Math.floor(seed)) % lines.length;

  const action = override && 'action' in override ? override.action ?? undefined : variant.action;

  return {
    mood: override?.mood ?? variant.mood,
    line: lines[index],
    ttl: override?.ttl ?? variant.ttl,
    priority: override?.priority ?? variant.priority,
    ...(action ? { action } : {}),
  };
}

/** فهرست رویدادها — برای تست و برای اطمینان از اینکه هیچ رویدادی جا نمانده. */
export const HUGO_EVENTS = Object.keys(TABLE) as HugoEvent[];

/**
 * از روی نتیجه‌ی یک معامله‌ی بسته‌شده، رویداد مناسب را انتخاب می‌کند.
 *
 * ⚠️ «ضرر بزرگ» نسبت به دارایی سنجیده می‌شود نه عدد مطلق: پنج میلیون تومان
 * ضرر برای دو حساب مختلف، دو اتفاق کاملاً متفاوت است.
 */
export function reactionForClosedTrade(input: {
  pnl: number;
  equity: number;
  isRevenge?: boolean;
  liquidated?: boolean;
}): HugoEvent {
  if (input.liquidated) return 'liquidation';
  if (input.isRevenge) return 'revenge_trade';
  if (input.pnl >= 0) return 'trade_profit';

  const equity = input.equity > 0 ? input.equity : 0;
  const share = equity > 0 ? Math.abs(input.pnl) / equity : 0;
  return share >= 0.05 ? 'trade_big_loss' : 'trade_loss';
}
