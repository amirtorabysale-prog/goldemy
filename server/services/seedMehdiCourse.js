/**
 * Goldemy — دوره‌ی آزمایشیِ استاد مهدی
 *
 * سرفصلی که کاربر داد (۱۳ سپتامبر ۲۰۲۶، «دروسِ اعلامی»):
 *   فصل ۱ — الگوهای کندلی: تک‌کندلی، دوکندلی، سه‌کندلی
 *   فصل ۲ — حمایت و مقاومت، پولبک، روند و تغییرِ روند
 *   فصل ۳ — تله‌ی گاوی و خرسی؛ کانال‌کشی و استراتژیِ کانال
 *   فصل ۴ — الگوهای کلاسیک
 *
 * ⚠️ **آزمایشی است، نه محتوای نهایی.** ویدئوها و متنِ واقعی را استاد مهدی
 * می‌گذارد — از همان فرم‌های پنل. این نمونه‌ای است که هر شکلِ محتوا را یک بار
 * نشان بدهد: سؤالِ چهارگزینه‌ای، درست/نادرست، جای خالی، سؤالِ تصویری روی
 * چارتِ واقعی، تمرینِ رسم، تمرینِ عددی، و سناریوی میدان.
 *
 * ⚠️ **همه‌ی چارت‌ها PAXG ِ واقعی‌اند** (`curriculum/mehdiPaxgData.js`)، نه
 * کندلِ ساختگی. هر چیزی که از SOURCE برچسب می‌خورد — سؤال و دیتاست — یکجا پیدا
 * و پاک می‌شود.
 *
 * ⚠️ **همه‌چیز غیرفعال ساخته می‌شود.** فصل‌ها، درس‌ها و سناریوها منتشر نمی‌شوند
 * تا ادمین خودش در پنل روشن‌شان کند. و این کد **در بوتِ سرور اجرا نمی‌شود** —
 * فقط با دکمه‌ی پنل ادمین. اگر در `seedCurriculum` بود، با اولین دیپلوی خودبه‌خود
 * در دیتابیسِ تولید می‌نشست.
 *
 * ⚠️ **هر فصل یک Course است.** کاربر گفت ممکن است فصل ۱ و ۲ جابه‌جا شوند — با
 * این ساختار جابه‌جایی فقط عوض کردنِ `order` ِ دو Course است (پیکان‌های پنل).
 *
 * ⚠️ **تکرارپذیر.** اثرانگشتِ هر چیز slug یا عنوانش است؛ اجرای دوم هیچ چیزِ
 * تکراری نمی‌سازد و چیزی را که ادمین ویرایش کرده بازنویسی نمی‌کند.
 */

import { normalizeContentBlocks } from './lessonBlocks.js';
import { BLANK } from './lessonQuiz.js';
import { publishChecklist, validateScenarioRules, DEFAULT_SCENARIO_WEIGHTS } from './scenarioRules.js';
import { PAXG_SETS, toCandles } from './curriculum/mehdiPaxgData.js';

export const SOURCE = 'آزمایشی — دوره‌ی استاد مهدی';

// ══════════════════════════════════════════════
// سازنده‌های سؤال
// ══════════════════════════════════════════════

const q = (question, options, correct, explanation, skill, topic, difficulty = 'medium', extra = {}) => ({
  question,
  options: options.map(([value, label]) => ({ value, label })),
  correct, explanation, skill, topic, difficulty,
  type: 'single-choice', ...extra,
});

/** درست/نادرست — مقدارها همان `true` و `false` که اعتبارسنجیِ پنل می‌خواهد. */
const tf = (statement, isTrue, explanation, skill, topic, difficulty = 'easy') =>
  q(statement, [['true', 'درست'], ['false', 'نادرست']], isTrue ? 'true' : 'false', explanation, skill, topic, difficulty, { type: 'true-false' });

/** جای خالی — اولین واژه‌ی فهرست پاسخِ درست است؛ ترتیبِ نمایش را جلسه‌ی آزمون بُر می‌زند. */
const blank = (sentence, words, explanation, skill, topic, difficulty = 'easy') => {
  if (sentence.split(BLANK).length !== 2) throw new Error(`جای خالی ندارد: ${sentence}`);
  return q(sentence, words.map((w) => [w, w]), words[0], explanation, skill, topic, difficulty, { type: 'fill-blank' });
};

/** تصویرِ کندلی از یک بازه‌ی واقعی. `from`/`to` برشِ بازه است و علامت‌ها نسبت به همان برش. */
const chart = (setKey, { from = 0, to, marks = [], level = null } = {}) => {
  const set = PAXG_SETS[setKey];
  const candles = set.candles.slice(from, to ?? set.candles.length);
  return {
    kind: 'candles', candles,
    marks: marks.map((i) => i - from).filter((i) => i >= 0 && i < candles.length),
    level, caption: `PAXG · ${set.source}`,
  };
};

const pic = (media, question, options, correct, explanation, skill, topic, difficulty = 'medium') =>
  q(question, options, correct, explanation, skill, topic, difficulty, { media });

/** تمرینِ رسم روی بازه‌ی واقعی — نقطه‌های محوری همان‌هایی‌اند که با `scoreDrawing` سنجیده شدند. */
const draw = (title, prompt, setKey) => ({ type: 'draw', title, prompt, setKey });
const rubric = (kind, title, prompt, rows, setKey = null) => ({ type: 'rubric', kind, title, prompt, rows, setKey });

// ══════════════════════════════════════════════
// محتوا
// ══════════════════════════════════════════════

export const CHAPTERS = [
  {
    slug: 'mehdi-ch1-candlestick-patterns',
    order: 101,
    title: 'فصل اول — الگوهای کندلی',
    description: 'از یک کندلِ تنها تا ترکیب‌های سه‌کندلی: هر الگو چه می‌گوید، کجا معتبر است و کجا فریب می‌دهد. (نسخه‌ی آزمایشی)',
    lessons: [
      {
        title: 'الگوهای تک‌کندلی',
        skill: 'candlestick-basics',
        summary: 'پین‌بار، دوجی و ماروبوزو — سه کندلی که به‌تنها داستانِ کشمکشِ خریدار و فروشنده را می‌گویند.',
        objectives: ['پین‌بارِ صعودی و نزولی را از روی نسبتِ سایه به بدنه تشخیص بدهی', 'بدانی دوجی یعنی تردید، نه برگشت', 'مکانِ الگو را از خودِ الگو مهم‌تر بدانی'],
        blocks: [
          { type: 'heading', text: 'یک کندل، یک کشمکش' },
          { type: 'paragraph', text: 'هر کندل چهار عدد است: باز، بسته، بالاترین و پایین‌ترین. ولی چیزی که معامله‌گر می‌خواند نسبتِ این‌هاست — بدنه نشان می‌دهد چه کسی برد، سایه نشان می‌دهد چه کسی تلاش کرد و شکست خورد.' },
          { type: 'list', items: ['پین‌بار (چکش): سایه‌ی پایینیِ دست‌کم دو برابرِ بدنه — فروشنده‌ها قیمت را پایین بردند و خریدارها برش گرداندند', 'ستاره‌ی دنباله‌دار: همان شکل، وارونه، در سقف', 'دوجی: باز و بسته تقریباً یکی — تردید', 'ماروبوزو: بدنه‌ی بلند بدونِ سایه — یک طرف کاملاً مسلط بود'] },
          { type: 'warning', text: 'پین‌بار وسطِ ناکجا معنایی ندارد. همان کندل روی یک حمایتِ معتبر یک سیگنال است و وسطِ یک رنج فقط یک کندل.' },
          { type: 'tip', text: 'ورود پس از بسته شدنِ کندل. پین‌باری که هنوز بسته نشده، ممکن است در دقیقه‌ی آخر ماروبوزو شود.' },
        ],
        questions: [
          pic(chart('pinBar1h', { marks: [22] }), 'کندلِ علامت‌خورده در این چارتِ یک‌ساعته چه الگویی است؟',
            [['hammer', 'پین‌بارِ صعودی (چکش)'], ['star', 'ستاره‌ی دنباله‌دار'], ['marubozu', 'ماروبوزو'], ['engulf', 'پوشای صعودی']], 'hammer',
            'قیمت تا 4572.95 پایین رفت و نزدیکِ 4590.82 بسته شد: سایه‌ی پایینی حدود 18 دلار، بدنه کمتر از 1 دلار و سایه‌ی بالایی حدود 4 دلار. سایه‌ی بلندِ پایین یعنی خریدارها فشارِ فروش را پس زدند.',
            'candlestick-basics', 'mehdi-single-candle', 'easy'),
          blank(`در پین‌بارِ صعودی، سایه‌ی ${BLANK} دست‌کم دو برابرِ بدنه است.`, ['پایینی', 'بالایی', 'هر دو طرف'],
            'سایه‌ی پایینیِ بلند ردِ پایِ فروشنده‌هایی است که قیمت را پایین بردند و نتوانستند همان‌جا نگهش دارند.',
            'candlestick-basics', 'mehdi-single-candle', 'easy'),
          tf('دوجی در سقفِ یک روندِ صعودی، به‌تنها سیگنالِ فروش است.', false,
            'دوجی فقط تعادل و تردید را نشان می‌دهد. برگشت با کندلِ بعدی تأیید می‌شود، نه با خودِ دوجی.',
            'candlestick-basics', 'mehdi-single-candle'),
          q('چرا مکانِ پین‌بار از شکلش مهم‌تر است؟', [['context', 'چون فقط روی سطحِ معتبر (حمایت/مقاومت) نشان‌دهنده‌ی دفاعِ واقعی است'], ['size', 'چون پین‌بارِ بزرگ همیشه معتبر است'], ['time', 'چون فقط در تایم‌فریمِ روزانه کار می‌کند'], ['color', 'چون رنگِ بدنه تعیین‌کننده است']], 'context',
            'دفاعِ خریدارها وقتی معنا دارد که جایی برای دفاع وجود داشته باشد. وسطِ رنج، همان شکل فقط نویز است.', 'candlestick-basics', 'mehdi-single-candle'),
          q('پین‌بارِ صعودی هنوز بسته نشده و ده دقیقه تا پایانِ کندل مانده. بهترین کار چیست؟', [['wait', 'صبر تا بسته شدنِ کندل'], ['buy-now', 'خریدِ فوری تا از حرکت عقب نمانی'], ['sell', 'فروش، چون سایه‌ی بلند یعنی فشارِ فروش'], ['double', 'خرید با حجمِ دو برابر']], 'wait',
            'کندلِ بسته‌نشده هنوز الگو نیست. ده دقیقه‌ی آخر می‌تواند سایه را بخورد و از پین‌بار یک کندلِ قرمزِ بلند بسازد.', 'candlestick-basics', 'mehdi-single-candle', 'hard'),
        ],
        exercises: [
          rubric('stop-loss', 'پین‌بارِ واقعی — جای حد ضرر',
            'در این چارتِ یک‌ساعته‌ی PAXG یک پین‌بارِ صعودی هست که نوکِ سایه‌اش تا 4572.95 پایین رفته. اگر بالای این کندل بخری، حد ضرر را کجا می‌گذاری؟ کمی زیرِ نوکِ سایه — حدود 2 تا 5 دلار — نه دقیقاً رویش؛ نوکِ سایه همان جایی است که بقیه هم حد ضررشان را گذاشته‌اند.',
            [{ key: 'stopLoss', labelFa: 'حد ضرر', unit: 'دلار', expected: 4569.5, tolerance: 5 }], 'pinBar1h'),
        ],
      },
      {
        title: 'الگوهای دوکندلی',
        skill: 'candlestick-basics',
        summary: 'پوشا، هارامی و انبرکی — وقتی کندلِ دوم حرفِ کندلِ اول را پس می‌گیرد.',
        objectives: ['پوشای صعودی و نزولی را تشخیص بدهی', 'فرقِ پوشا (قوی) و هارامی (ضعیف) را بدانی'],
        blocks: [
          { type: 'heading', text: 'کندلِ دوم، جوابِ کندلِ اول' },
          { type: 'paragraph', text: 'در الگوی دوکندلی، کندلِ اول یک ادعاست و کندلِ دوم جوابِ بازار به آن. پوشای صعودی یعنی بدنه‌ی سبزِ دوم کلِ بدنه‌ی قرمزِ اول را می‌پوشاند: خریدارها نه فقط ضرر را جبران کردند، از آن گذشتند.' },
          { type: 'checklist', items: ['کندلِ دوم خلافِ جهتِ اول است؟', 'بدنه‌ی دوم بدنه‌ی اول را کامل پوشانده؟', 'الگو روی یک سطحِ مهم شکل گرفته؟'] },
          { type: 'example', text: 'هارامی برعکسِ پوشاست: بدنه‌ی دوم داخلِ بدنه‌ی اول است. یعنی حرکتِ اول متوقف شد، ولی هنوز کسی آن را پس نگرفته — سیگنالِ ضعیف‌تر.' },
        ],
        questions: [
          pic(chart('engulfing1h', { marks: [21, 22] }), 'دو کندلِ علامت‌خورده با هم چه الگویی ساخته‌اند؟',
            [['bull-engulf', 'پوشای صعودی'], ['harami', 'هارامیِ صعودی'], ['morning', 'ستاره‌ی صبحگاهی'], ['tweezer', 'انبرکیِ سقف']], 'bull-engulf',
            'کندلِ قرمز از 4376.91 تا 4363.77 آمد (بدنه‌ی حدود 13 دلار). کندلِ سبزِ بعدی از 4362.92 تا 4393.66 رفت — بدنه‌ی حدود 31 دلار که کلِ بدنه‌ی قرمز را پوشاند.',
            'candlestick-basics', 'mehdi-two-candle', 'easy'),
          blank(`در الگوی هارامی، بدنه‌ی کندلِ دوم ${BLANK} بدنه‌ی کندلِ اول است.`, ['داخلِ', 'بزرگ‌تر از', 'هم‌اندازه‌ی'],
            'هارامی یعنی «باردار»: کندلِ کوچکِ دوم داخلِ بدنه‌ی بزرگِ اول جا می‌شود.', 'candlestick-basics', 'mehdi-two-candle', 'easy'),
          tf('در پوشای صعودی کافی است سایه‌های کندلِ دوم، کندلِ اول را بپوشانند.', false,
            'معیار بدنه است، نه سایه. سایه فقط تلاش را نشان می‌دهد؛ بدنه نشان می‌دهد قیمت کجا پذیرفته شد.', 'candlestick-basics', 'mehdi-two-candle'),
          q('چرا هارامی از پوشا سیگنالِ ضعیف‌تری است؟', [['stall', 'چون فقط توقفِ حرکت را نشان می‌دهد، نه پس گرفتنش'], ['rare', 'چون کمتر رخ می‌دهد'], ['color', 'چون همیشه قرمز است'], ['volume', 'چون حجمش کمتر است']], 'stall',
            'در هارامی کندلِ دوم داخلِ اولی می‌ماند — حرکت ایستاد، ولی هیچ طرفی کنترل را نگرفت.', 'candlestick-basics', 'mehdi-two-candle'),
          q('پوشای نزولی وسطِ یک روندِ صعودیِ قوی و دور از هر مقاومتی را چطور می‌خوانی؟', [['caution', 'با احتیاط — شاید اصلاحِ کوتاه، نه برگشتِ روند'], ['short', 'فروشِ فوری با حجمِ کامل'], ['ignore', 'کاملاً بی‌اهمیت است'], ['buy', 'سیگنالِ خرید است']], 'caution',
            'الگو بدونِ مکان یعنی نیمی از داستان. خلافِ روندِ قوی و دور از سطح، معمولاً فقط یک مکث است.', 'candlestick-basics', 'mehdi-two-candle', 'hard'),
        ],
        exercises: [
          rubric('position-size', 'پوشای صعودی — حجمِ معامله',
            'روی پوشای صعودیِ این چارت، با بسته شدنِ کندلِ سبز در 4393.66 می‌خری و حد ضرر را زیرِ کفِ پوشا، روی 4359.99 می‌گذاری. سرمایه‌ات 10000 دلار است و در هر معامله فقط 1٪ ریسک می‌کنی. چند اونس می‌خری؟ (ریسکِ دلاری ÷ فاصله‌ی ورود تا حد ضرر)',
            [{ key: 'size', labelFa: 'حجم', unit: 'اونس', expected: 2.97, tolerance: 0.3 }], 'engulfing1h'),
        ],
      },
      {
        title: 'الگوهای سه‌کندلی',
        skill: 'candlestick-basics',
        summary: 'ستاره‌ی صبحگاهی و شامگاهی، سه سرباز و سه کلاغ — داستان‌هایی که سه پرده دارند.',
        objectives: ['ستاره‌ی صبحگاهی را پرده‌به‌پرده بخوانی', 'بدانی کندلِ سوم تأییدِ الگوست'],
        blocks: [
          { type: 'heading', text: 'سه پرده: فشار، تردید، برگشت' },
          { type: 'paragraph', text: 'ستاره‌ی صبحگاهی: یک کندلِ قرمزِ بلند (فشارِ فروش)، یک کندلِ کوچک یا دوجی (تردید)، و یک کندلِ سبز که دست‌کم تا نیمه‌ی بدنه‌ی اول بالا می‌رود (برگشت). ستاره‌ی شامگاهی همان است، وارونه.' },
          { type: 'tip', text: 'تا کندلِ سوم بسته نشده، الگویی وجود ندارد — فقط دو کندلِ امیدوارکننده.' },
        ],
        questions: [
          blank(`ستاره‌ی صبحگاهی سه پرده دارد: کندلِ قرمزِ بلند، ${BLANK}، و کندلِ سبزِ قوی.`, ['کندلِ کوچک یا دوجی', 'کندلِ قرمزِ بلندتر', 'یک پوشای نزولی'],
            'پرده‌ی وسط تردید است: فشارِ فروش دیگر ادامه پیدا نکرد، ولی هنوز کسی برش نگردانده.', 'candlestick-basics', 'mehdi-three-candle', 'easy'),
          q('در ستاره‌ی صبحگاهی، کندلِ سوم باید دست‌کم تا کجا بالا برود؟', [['half', 'نیمه‌ی بدنه‌ی کندلِ اول'], ['high', 'بالاترین قیمتِ کندلِ اول'], ['any', 'هر مقدار، فقط سبز باشد'], ['doji', 'تا بالای دوجی']], 'half',
            'بازگشت تا نیمه‌ی بدنه‌ی اول یعنی خریدارها بخشِ مهمی از فشارِ فروش را خنثی کرده‌اند.', 'candlestick-basics', 'mehdi-three-candle'),
          tf('الگوی سه‌کندلی تا بسته شدنِ کندلِ سوم کامل نیست.', true,
            'دو کندلِ اول فقط زمینه‌اند. کندلِ سوم است که می‌گوید برگشت واقعاً رخ داد یا نه.', 'candlestick-basics', 'mehdi-three-candle'),
          q('«سه کلاغِ سیاه» در کجا معنادارتر است؟', [['top', 'پس از یک روندِ صعودیِ طولانی، نزدیکِ مقاومت'], ['bottom', 'در کفِ یک روندِ نزولی'], ['range', 'وسطِ یک رنجِ کم‌نوسان'], ['anywhere', 'همه‌جا یکسان']], 'top',
            'سه کندلِ نزولیِ پیاپی پس از صعودِ طولانی یعنی کنترل عوض شده؛ در کفِ روندِ نزولی فقط ادامه‌ی همان داستان است.', 'candlestick-basics', 'mehdi-three-candle', 'hard'),
        ],
        exercises: [],
      },
    ],
  },
  {
    slug: 'mehdi-ch2-structure',
    order: 102,
    title: 'فصل دوم — حمایت و مقاومت، پولبک، روند',
    description: 'سطح‌هایی که قیمت به آن‌ها احترام می‌گذارد، برگشت‌های سالم در دلِ روند، و لحظه‌ای که روند واقعاً عوض می‌شود. (نسخه‌ی آزمایشی)',
    lessons: [
      {
        title: 'حمایت و مقاومت',
        skill: 'support-resistance',
        summary: 'سطحی که بارها قیمت را نگه داشته، حافظه‌ی بازار است — تا وقتی نشکند.',
        objectives: ['سطحِ حمایت و مقاومت را از روی برخوردهای تکراری رسم کنی', 'بدانی حمایتِ شکسته اغلب مقاومت می‌شود'],
        blocks: [
          { type: 'heading', text: 'حافظه‌ی بازار' },
          { type: 'paragraph', text: 'وقتی قیمت چند بار به یک ناحیه می‌رسد و برمی‌گردد، آن ناحیه برای خیلی‌ها معنا پیدا کرده: کسی آن‌جا خریده، کسی منتظرِ برگشتنش است. هر برخوردِ تازه این معنا را پررنگ‌تر می‌کند — تا لحظه‌ای که قیمت از آن عبور کند.' },
          { type: 'list', items: ['سطح یک ناحیه است، نه یک عددِ دقیق', 'هرچه برخورد بیشتر، سطح معتبرتر', 'حمایتِ شکسته اغلب به مقاومت تبدیل می‌شود (و برعکس)'] },
          { type: 'warning', text: 'خطِ حمایت را از میانِ بدنه‌ی کندل‌ها رد نکن. سطحی که قیمت بی‌اعتنا از رویش گذشته، سطح نیست.' },
        ],
        questions: [
          pic(chart('support4h', { marks: [16, 60, 78] }), 'در این چارتِ چهارساعته، قیمت در کندل‌های علامت‌خورده از کدام ناحیه برگشته؟',
            [['4022', 'حدود 4022'], ['4100', 'حدود 4100'], ['4180', 'حدود 4180'], ['none', 'هیچ سطحِ مشخصی ندارد']], '4022',
            'کفِ سه کندل 4021.6، 4023 و 4021 است — سه برخورد در فاصله‌ی دو دلار، با هفته‌ها فاصله. این همان حافظه‌ی بازار است.',
            'support-resistance', 'mehdi-sr', 'easy'),
          pic(chart('support4h', { from: 30, to: 60, marks: [48], level: 4022 }), 'کندلِ علامت‌خورده تا 3997.8 زیرِ حمایتِ 4022 رفت و کندلِ بعدی تا 4109 بالا پرید. این رفتار چه چیزی درباره‌ی حمایت می‌گوید؟',
            [['zone', 'حمایت یک ناحیه است؛ نفوذِ کوتاه و برگشت یعنی سطح هنوز زنده است'], ['broken', 'حمایت قطعاً شکسته و باید فروخت'], ['random', 'این حرکت هیچ ربطی به سطح ندارد'], ['resistance', 'حمایت همان لحظه مقاومت شد']], 'zone',
            'کسی که حمایت را یک عددِ دقیق می‌دید، با نفوذ به 3997.8 می‌فروخت — درست پیش از جهشِ بعدی. قیمت زیرِ سطح نماند و برگشت.',
            'support-resistance', 'mehdi-sr', 'hard'),
          tf('حمایتی که قاطعانه شکسته شده، اغلب بعداً نقشِ مقاومت را بازی می‌کند.', true,
            'کسانی که روی آن سطح خریده بودند حالا در ضررند و با برگشتِ قیمت به آن‌جا می‌فروشند — همین آن را مقاومت می‌کند.', 'support-resistance', 'mehdi-sr'),
          blank(`هرچه برخوردهای قیمت با یک سطح ${BLANK} باشد، آن سطح معتبرتر است.`, ['بیشتر', 'کمتر', 'سریع‌تر'],
            'برخوردهای تکراری یعنی بازار بارها به آن سطح احترام گذاشته؛ یک برخورد ممکن است تصادف باشد.', 'support-resistance', 'mehdi-sr', 'easy'),
          q('چرا بهتر است حمایت را «ناحیه» ببینی نه یک عددِ دقیق؟', [['zone', 'چون سفارش‌ها در یک بازه پخش‌اند و قیمت کمی بالا و پایینِ سطح واکنش می‌دهد'], ['broker', 'چون کارگزار عدد را گرد می‌کند'], ['chart', 'چون چارت دقیق نیست'], ['rule', 'فقط یک قراردادِ نوشتاری است']], 'zone',
            'تصمیمِ هزاران معامله‌گر روی یک عددِ دقیق جمع نمی‌شود؛ ناحیه‌دیدن جلوی خروجِ زودهنگام با یک نفوذِ کوچک را می‌گیرد.', 'support-resistance', 'mehdi-sr'),
        ],
        exercises: [
          draw('حمایتِ واقعیِ PAXG — رسمِ خطِ افقی',
            'این چارتِ چهارساعته‌ی PAXG است. قیمت سه بار، با هفته‌ها فاصله، از یک ناحیه برگشته. آن سه کف را با یک خطِ افقی به هم وصل کن — از میانِ بدنه‌ها رد نشو.',
            'support4h'),
        ],
      },
      {
        title: 'پولبک',
        skill: 'pullback',
        summary: 'برگشتِ موقت در دلِ روند — جایی که ورود ارزان‌تر و حد ضرر نزدیک‌تر است.',
        objectives: ['پولبکِ سالم را از شکستِ روند جدا کنی', 'ورود روی پولبک را با حد ضررِ منطقی برنامه‌ریزی کنی'],
        blocks: [
          { type: 'heading', text: 'روند نفس می‌کشد' },
          { type: 'paragraph', text: 'هیچ روندی خطِ مستقیم نیست. پس از هر موجِ صعودی، بخشی از خریدارها سود می‌گیرند و قیمت کمی عقب می‌نشیند. این عقب‌نشینی — پولبک — تا وقتی کفِ قبلی را نشکند، بخشی از خودِ روند است.' },
          { type: 'checklist', items: ['کفِ پولبک بالاتر از کفِ قبلی ماند؟', 'پولبک به یک سطح (مقاومتِ شکسته یا خطِ روند) رسید؟', 'کندلِ برگشتیِ تأیید دیده شد؟'] },
          { type: 'warning', text: 'پولبکی که کفِ قبلی را می‌شکند دیگر پولبک نیست؛ ممکن است آغازِ تغییرِ روند باشد.' },
        ],
        questions: [
          pic(chart('breakoutPullback', { from: 15, to: 85, marks: [55, 68], level: 4359.34 }), 'قیمت مقاومتِ 4359 را در کندلِ علامت‌خورده‌ی اول شکست و در کندلِ دوم به همان سطح برگشت. این برگشت چیست؟',
            [['pullback', 'پولبک به سطحِ شکسته — مقاومتِ دیروز، حمایتِ امروز'], ['bull-trap', 'تله‌ی گاوی — شکست جعلی بود'], ['reversal', 'تغییرِ روند به نزولی'], ['nothing', 'نوسانِ بی‌معنا']], 'pullback',
            'کندلِ شکست در 4369.07 بالای سطح بسته شد و قیمت تا 4425 رفت. برگشت تا 4352.54 کمی زیرِ سطح رفت ولی آن‌جا نماند و قیمت بعداً تا 4437 بالا رفت. سطح ناحیه است، نه عدد.',
            'pullback', 'mehdi-pullback', 'medium'),
          tf('پولبکی که کفِ قبلیِ روندِ صعودی را بشکند، هنوز پولبکِ سالم است.', false,
            'روندِ صعودی یعنی کف‌های بالاتر. کفِ شکسته یعنی ساختار آسیب دیده — ممکن است آغازِ تغییرِ روند باشد.', 'pullback', 'mehdi-pullback'),
          q('در روندِ صعودی، چه چیزی پولبکِ سالم را از شکستِ روند جدا می‌کند؟', [['higher-low', 'کفِ پولبک بالاتر از کفِ قبلی می‌ماند'], ['fast', 'پولبک سریع است'], ['red', 'کندل‌های پولبک قرمزند'], ['volume', 'حجم زیاد است']], 'higher-low',
            'روندِ صعودی یعنی کف‌های بالاتر؛ تا وقتی این ساختار حفظ شود، عقب‌نشینی بخشی از روند است.', 'pullback', 'mehdi-pullback', 'easy'),
          blank(`در ورود روی پولبکِ صعودی، حد ضرر کمی ${BLANK} کفِ پولبک قرار می‌گیرد.`, ['زیرِ', 'بالای', 'روی'],
            'اگر کفِ پولبک بشکند، فرضِ «ادامه‌ی روند» باطل شده؛ پس همان‌جا جای خروج است.', 'pullback', 'mehdi-pullback', 'easy'),
          q('چرا ورود روی پولبک از ورود در اوجِ موجِ شکست بهتر است؟', [['risk', 'چون حد ضرر نزدیک‌تر است و با همان ریسک، نسبتِ سود به زیان بهتر می‌شود'], ['always-wins', 'چون پولبک همیشه سود می‌دهد'], ['cheap', 'فقط چون قیمت ارزان‌تر است'], ['rule', 'چون قانونِ بازار است']], 'risk',
            'در اوجِ موج، منطقی‌ترین حد ضرر زیرِ سطحِ شکسته است — یعنی دور. روی پولبک همان حد ضرر نزدیک است و هدف همان‌جا که بود.', 'pullback', 'mehdi-pullback', 'hard'),
        ],
        exercises: [
          rubric('take-profit', 'پولبکِ واقعی — حد سود با نسبتِ 2 به 1',
            'در این چارتِ یک‌ساعته، پس از پولبک به مقاومتِ شکسته‌ی 4359، با بسته شدنِ کندلِ تأیید در 4369.82 می‌خری. حد ضرر زیرِ کفِ پولبک، روی 4349.50 است. اگر سود را دو برابرِ ریسک بخواهی، حد سود کجاست؟',
            [{ key: 'takeProfit', labelFa: 'حد سود', unit: 'دلار', expected: 4410.46, tolerance: 3 }], 'breakoutPullback'),
        ],
        scenario: {
          setKey: 'breakoutPullback',
          title: 'پولبکِ واقعی به مقاومتِ شکسته — PAXG یک‌ساعته',
          description: 'چارتِ واقعیِ PAXG. قیمت مدتی زیرِ مقاومتِ حدود 4359 مانده. کندل‌ها یکی‌یکی باز می‌شوند: شکست را تعقیب می‌کنی یا منتظرِ پولبک می‌مانی؟ (سناریوی آزمایشی)',
          testedBehavior: 'pullback',
          difficulty: 'medium',
          contextBars: 45,
          startIndex: 45,
          criticalPoints: [{
            title: 'برگشت به سطحِ شکسته',
            descriptionFa: 'قیمت پس از شکستِ 4359 تا 4425 رفت و حالا به همان سطح برگشته — جایی که مقاومتِ دیروز باید حمایتِ امروز باشد.',
            testedBehavior: 'pullback',
            candleRange: { start: 64, end: 70 },
            importance: 3,
            acceptableDecisions: [
              { action: 'BUY', candleRange: { start: 66, end: 72 }, priceRange: { start: 4350, end: 4378 }, stopLossRange: { start: 4330, end: 4351 }, takeProfitRange: { start: 4395, end: 4440 }, maxRisk: 1, score: 90, educationalMessageFa: 'ورود روی پولبک با حد ضرر زیرِ سطح: ریسکِ کم و ساختارِ روند پشتت.' },
              { action: 'STAY_OUT', candleRange: { start: 64, end: 72 }, priceRange: { start: 4300, end: 4440 }, stopLossRange: { start: 4300, end: 4440 }, takeProfitRange: { start: 4300, end: 4440 }, maxRisk: 0, score: 55, educationalMessageFa: 'صبر برای تأییدِ بیشتر قابلِ دفاع است — ولی این همان پولبکی بود که منتظرش بودی.' },
            ],
          }],
          violations: [
            { type: 'chase', severity: 'MEDIUM', candleRange: { start: 59, end: 63 }, penalty: 15, scoreCap: 70, educationalMessageFa: 'خرید در اوجِ موجِ شکست یعنی تعقیبِ قیمت؛ صبر برای پولبک همان ورود را با حد ضررِ نزدیک‌تر می‌داد.' },
          ],
        },
      },
      {
        title: 'روند و تغییرِ روند',
        skill: 'market-structure',
        summary: 'سقف‌ها و کف‌ها روند را تعریف می‌کنند؛ شکستنِ ساختار، تغییرش را.',
        objectives: ['روندِ صعودی و نزولی را با سقف و کف تعریف کنی', 'نشانه‌ی تغییرِ روند را پیش از دیر شدن ببینی'],
        blocks: [
          { type: 'heading', text: 'ساختار، نه احساس' },
          { type: 'paragraph', text: 'روندِ صعودی یعنی سقف‌های بالاتر و کف‌های بالاتر. نه «قیمت دارد بالا می‌رود» — این یک احساس است. تغییرِ روند وقتی رخ می‌دهد که این ساختار بشکند: اولین کفِ پایین‌ترِ پس از یک سقفِ ناموفق.' },
          { type: 'list', items: ['سقفِ پایین‌تر: اولین هشدار', 'شکستِ آخرین کفِ معتبر: تأییدِ تغییر', 'پولبک به همان کفِ شکسته: فرصتِ ورود در جهتِ تازه'] },
        ],
        questions: [
          pic(chart('trendUp4h', { marks: [10, 53, 66, 78] }), 'کف‌های علامت‌خورده در این چارتِ چهارساعته چه ساختاری ساخته‌اند؟',
            [['higher-lows', 'کف‌های بالاتر — روندِ صعودی'], ['lower-lows', 'کف‌های پایین‌تر — روندِ نزولی'], ['range', 'کف‌های هم‌سطح — رنج'], ['hs', 'سر و شانه']], 'higher-lows',
            'کف‌ها به‌ترتیب 4182.4، 4288، 4326 و 4351.1 اند — هر کدام بالاتر از قبلی. خطی که از آن‌ها بگذرد، خطِ روندِ صعودی است.',
            'market-structure', 'mehdi-trend', 'easy'),
          blank(`روندِ صعودی یعنی سقف‌های بالاتر و کف‌های ${BLANK}.`, ['بالاتر', 'پایین‌تر', 'هم‌سطح'],
            'روند یک ساختار است، نه احساسِ «قیمت دارد بالا می‌رود».', 'market-structure', 'mehdi-trend', 'easy'),
          tf('با اولین سقفِ پایین‌تر، تغییرِ روندِ صعودی تأیید شده است.', false,
            'سقفِ پایین‌تر فقط هشدار است. تغییر وقتی تأیید می‌شود که آخرین کفِ معتبر هم بشکند.', 'market-structure', 'mehdi-trend', 'medium'),
          q('روندِ نزولی با چه ساختاری تعریف می‌شود؟', [['lower', 'سقف‌های پایین‌تر و کف‌های پایین‌تر'], ['red', 'کندل‌های قرمزِ بیشتر'], ['news', 'خبرهای منفی'], ['below-round', 'قیمت زیرِ یک عددِ رُند']], 'lower',
            'روند یک ساختار است؛ تعدادِ کندلِ قرمز چیزی درباره‌ی روند نمی‌گوید.', 'market-structure', 'mehdi-trend', 'easy'),
          q('تغییرِ روندِ صعودی کِی تأیید می‌شود؟', [['break-low', 'وقتی آخرین کفِ معتبر شکسته شود'], ['lower-high', 'با اولین سقفِ پایین‌تر'], ['feel', 'وقتی احساس کنی روند تمام شده'], ['news', 'با یک خبرِ مهم']], 'break-low',
            'سقفِ پایین‌تر هشدار است؛ شکستِ کفِ معتبر خودِ تغییر.', 'market-structure', 'mehdi-trend', 'hard'),
        ],
        exercises: [
          draw('روندِ واقعیِ PAXG — خطِ روندِ صعودی',
            'این چارتِ چهارساعته‌ی PAXG است و کف‌هایش هر بار بالاتر رفته‌اند. خطِ روند را از کف‌ها بکش — طوری که کف‌های میانی را هم لمس کند، نه اینکه از اولین کندل به آخرین کندل وصل شود.',
            'trendUp4h'),
        ],
      },
    ],
  },
  {
    slug: 'mehdi-ch3-traps-channels',
    order: 103,
    title: 'فصل سوم — تله‌ها و کانال‌کشی',
    description: 'شکست‌هایی که شکست نیستند، و کانالی که حرکتِ قیمت را قاب می‌گیرد — ترکیبش با روند و الگوهای کندلی. (نسخه‌ی آزمایشی)',
    lessons: [
      {
        title: 'تله‌ی گاوی و تله‌ی خرسی',
        skill: 'breakout',
        summary: 'قیمت از مقاومت عبور می‌کند، خریدارها هیجان‌زده وارد می‌شوند، و قیمت برمی‌گردد — این تله است.',
        objectives: ['شکستِ جعلی را از شکستِ معتبر تشخیص بدهی', 'پیش از ورود روی شکست، منتظرِ تأیید بمانی'],
        blocks: [
          { type: 'heading', text: 'شکستی که شکست نبود' },
          { type: 'paragraph', text: 'تله‌ی گاوی: قیمت کمی بالای مقاومت می‌رود، کسانی که از عقب ماندن می‌ترسند می‌خرند، و قیمت دوباره زیرِ سطح بسته می‌شود. حالا همان خریدارها در ضررند و فروششان قیمت را پایین‌تر می‌برد. تله‌ی خرسی همان است، وارونه، زیرِ حمایت.' },
          { type: 'checklist', items: ['کندلِ شکست بالای سطح بسته شد، نه فقط سایه‌اش؟', 'کندلِ بعدی هم بالای سطح ماند؟', 'آیا پولبک به سطح دیده شد و سطح نگه داشت؟'] },
          { type: 'warning', text: 'ترس از عقب ماندن (FOMO) سوختِ هر تله است. ورود در لحظه‌ی شکست، دقیقاً همان کاری است که تله برایش ساخته شده.' },
        ],
        questions: [
          pic(chart('bullTrap4h', { from: 20, marks: [60], level: 4567.4 }), 'کندلِ علامت‌خورده تا 4584.7 بالای مقاومت رفت ولی در 4561.4 بسته شد. این کندل چیست؟',
            [['bull-trap', 'تله‌ی گاوی — سایه بالای سطح، بدنه زیرِ آن'], ['valid', 'شکستِ معتبر — وقتِ خرید'], ['pullback', 'پولبک به حمایت'], ['engulf', 'پوشای صعودی']], 'bull-trap',
            'نفوذِ سایه تا 4584.7 و بسته شدن زیرِ 4567.4 یعنی خریدارها نتوانستند قیمت را بالای مقاومت نگه دارند. هجده کندل بعد قیمت به 4449 رسید.',
            'breakout', 'mehdi-traps', 'medium'),
          tf('اگر فقط سایه‌ی کندل بالای مقاومت برود، شکست تأیید شده است.', false,
            'سایه فقط تلاش است. شکست با بسته شدنِ بدنه بالای سطح — و ماندنِ قیمت آن‌جا — تأیید می‌شود.', 'breakout', 'mehdi-traps', 'easy'),
          blank(`سوختِ هر تله‌ی شکست، ترس از ${BLANK} است.`, ['عقب ماندن', 'ضرر کردن', 'اخبار'],
            'FOMO معامله‌گر را وادار می‌کند پیش از تأیید وارد شود — همان کاری که تله برایش ساخته شده.', 'breakout', 'mehdi-traps', 'easy'),
          blank(`تله‌ی خرسی زیرِ ${BLANK} شکل می‌گیرد.`, ['حمایت', 'مقاومت', 'خطِ گردن'],
            'تله‌ی خرسی نسخه‌ی وارونه است: قیمت کمی زیرِ حمایت می‌رود، فروشنده‌ها وارد می‌شوند و قیمت برمی‌گردد.', 'breakout', 'mehdi-traps', 'easy'),
          q('پس از تله‌ی گاوی، معامله‌گرانِ به‌دام‌افتاده چه می‌کنند؟', [['sell', 'با برگشتِ قیمت می‌فروشند و ریزش را تشدید می‌کنند'], ['hold', 'تا ابد نگه می‌دارند'], ['buy-more', 'همه بیشتر می‌خرند'], ['nothing', 'اثری روی قیمت ندارند']], 'sell',
            'خروجِ خریدارانِ ضررده خودش فشارِ فروش است — دلیلِ اینکه تله‌ها اغلب حرکتِ تندی در جهتِ مخالف می‌سازند.', 'breakout', 'mehdi-traps', 'hard'),
        ],
        exercises: [
          rubric('valid-breakout', 'شکستِ معتبر — حداقلِ بسته شدن',
            'مقاومتِ این چارتِ یک‌ساعته روی 4608.80 است. قاعده‌ی تو: شکست فقط وقتی معتبر است که کندل دست‌کم 0.1٪ بالای سطح بسته شود. حداقل قیمتِ بسته شدن چند است؟ (بعد به کندلی نگاه کن که تا 4618 رفت و کجا بسته شد.)',
            [{ key: 'close', labelFa: 'حداقل قیمتِ بسته شدن', unit: 'دلار', expected: 4613.41, tolerance: 2 }], 'bullTrap1h'),
        ],
        scenario: {
          setKey: 'bullTrap1h',
          title: 'تله‌ی گاویِ واقعی روی 4609 — PAXG یک‌ساعته',
          description: 'چارتِ واقعیِ PAXG. مقاومتِ حدود 4609 چند بار قیمت را برگردانده. کندلی بالای آن می‌رود — وارد می‌شوی، صبر می‌کنی، یا تله را می‌بینی؟ (سناریوی آزمایشی)',
          testedBehavior: 'breakout',
          difficulty: 'hard',
          contextBars: 50,
          startIndex: 50,
          criticalPoints: [{
            title: 'نفوذ بالای مقاومت',
            descriptionFa: 'سایه‌ی کندل تا 4618 بالای مقاومتِ 4609 رفته، ولی بدنه در 4600 زیرِ سطح بسته شده.',
            testedBehavior: 'breakout',
            candleRange: { start: 69, end: 72 },
            importance: 3,
            acceptableDecisions: [
              { action: 'STAY_OUT', candleRange: { start: 68, end: 74 }, priceRange: { start: 4440, end: 4630 }, stopLossRange: { start: 4440, end: 4630 }, takeProfitRange: { start: 4440, end: 4630 }, maxRisk: 0, score: 85, educationalMessageFa: 'بدنه‌ی کندل بالای سطح بسته نشد؛ صبر کردن یعنی در تله نیفتادن.' },
              { action: 'SELL', candleRange: { start: 71, end: 73 }, priceRange: { start: 4515, end: 4580 }, stopLossRange: { start: 4626, end: 4645 }, takeProfitRange: { start: 4440, end: 4500 }, maxRisk: 1, score: 90, educationalMessageFa: 'فروش پس از برگشت به زیرِ سطح، با حد ضرر بالای نوکِ تله: همان جایی که به‌دام‌افتاده‌ها خارج می‌شوند.' },
            ],
          }],
          violations: [
            { type: 'fomo-breakout', severity: 'HIGH', candleRange: { start: 70, end: 71 }, penalty: 25, scoreCap: 50, educationalMessageFa: 'خرید در لحظه‌ی نفوذ و پیش از بسته شدنِ کندل: دقیقاً همان کاری که تله برایش ساخته شده.' },
          ],
        },
      },
      {
        title: 'کانال‌کشی و استراتژیِ کانال',
        skill: 'channel',
        summary: 'دو خطِ موازی که روند را قاب می‌گیرند — خرید نزدیکِ کف، احتیاط نزدیکِ سقف.',
        objectives: ['کانالِ صعودی را با دو خطِ موازی رسم کنی', 'کانال را با الگوی کندلی روی خطوطش ترکیب کنی'],
        blocks: [
          { type: 'heading', text: 'قابِ روند' },
          { type: 'paragraph', text: 'اول خطِ روند را از کف‌ها بکش. بعد خطی موازی با آن، از سقفِ میانی. قیمت بینِ این دو نوسان می‌کند: کفِ کانال جای بررسیِ خرید است، سقفش جای سود گرفتن و احتیاط.' },
          { type: 'tip', text: 'بهترین ورود جایی است که سه چیز هم‌زمان باشند: روند، کفِ کانال، و یک الگوی کندلیِ برگشتی (مثلاً پین‌بار) روی همان خط.' },
          { type: 'warning', text: 'بسته شدنِ قاطع بیرونِ کانال یعنی قاب شکسته. در کانالِ شکسته با قواعدِ کانال معامله نکن.' },
        ],
        questions: [
          blank(`در کانالِ صعودی، خطِ موازی از ${BLANK} بینِ دو کف رسم می‌شود.`, ['سقفِ میانیِ', 'آخرین قیمتِ', 'پایین‌ترین کندلِ'],
            'خطِ روند کف‌ها را وصل می‌کند؛ خطِ موازی از سقفِ بینِ همان کف‌ها تا عرضِ کانال مشخص شود.', 'channel', 'mehdi-channel', 'easy'),
          q('قوی‌ترین نقطه‌ی خرید در کانالِ صعودی کجاست؟', [['confluence', 'کفِ کانال، هم‌زمان با کندلِ برگشتیِ صعودی'], ['top', 'سقفِ کانال'], ['middle', 'وسطِ کانال'], ['breakout-down', 'پس از شکستِ کفِ کانال']], 'confluence',
            'هم‌پوشانیِ چند دلیل (روند، سطح، الگو) احتمالِ موفقیت را بالا و ریسک را پایین می‌آورد.', 'channel', 'mehdi-channel'),
          tf('وقتی قیمت قاطعانه زیرِ کفِ کانال بسته شد، بهتر است کانال را پهن‌تر بکشی تا شکست را پوشش دهد.', false,
            'پهن کردنِ کانال پس از شکست یعنی تطبیقِ نقشه با آرزو، نه با بازار. قابِ شکسته دیگر قاب نیست.', 'channel', 'mehdi-channel', 'medium'),
          q('نزدیکِ سقفِ کانالِ صعودی یک ستاره‌ی دنباله‌دار شکل گرفته. منطقی‌ترین برداشت چیست؟', [['take-profit', 'جای سود گرفتن یا احتیاط — نه جای خریدِ تازه'], ['buy', 'خریدِ تازه، چون روند صعودی است'], ['breakout', 'شکستِ قطعیِ سقف'], ['nothing', 'بی‌اهمیت است']], 'take-profit',
            'سقفِ کانال به‌علاوه‌ی کندلِ برگشتیِ نزولی دو دلیل برای احتیاط است؛ خرید آن‌جا یعنی بدترین نسبتِ سود به زیان.', 'channel', 'mehdi-channel', 'hard'),
        ],
        exercises: [
          rubric('channel', 'عرضِ کانال — هدفِ سود',
            'کفِ یک کانالِ صعودی روی 4320.00 و سقفِ موازی‌اش همان لحظه روی 4368.00 است. نزدیکِ کف در 4322.00 خریده‌ای. اگر حد سود را 4 دلار زیرِ سقفِ کانال بگذاری — تا پیش از رسیدن به دیوار بیرون بیایی — کجاست؟',
            [{ key: 'takeProfit', labelFa: 'حد سود', unit: 'دلار', expected: 4364, tolerance: 2 }]),
        ],
      },
    ],
  },
  {
    slug: 'mehdi-ch4-classic-patterns',
    order: 104,
    title: 'فصل چهارم — الگوهای کلاسیک',
    description: 'سر و شانه، دو قله و دو دره — الگوهایی که پایانِ روند را پیش از رسیدنش خبر می‌دهند. (نسخه‌ی آزمایشی)',
    lessons: [
      {
        title: 'سر و شانه، دو قله و دو دره',
        skill: 'market-structure',
        summary: 'الگوهای برگشتیِ کلاسیک و خطِ گردنی که همه‌چیز به آن بستگی دارد.',
        objectives: ['سر و شانه را با خطِ گردن تشخیص بدهی', 'بدانی الگو فقط با شکستِ خطِ گردن کامل می‌شود'],
        blocks: [
          { type: 'heading', text: 'پایانِ روند، پیش از رسیدنش' },
          { type: 'paragraph', text: 'سر و شانه سه سقف است: شانه‌ی چپ، سرِ بلندتر، و شانه‌ی راستی که به سر نمی‌رسد. کف‌های بینِ آن‌ها خطِ گردن را می‌سازند. تا خطِ گردن نشکسته، این فقط سه سقف است.' },
          { type: 'list', items: ['دو قله: دو سقف در یک ارتفاع — خریدارها دو بار نتوانستند عبور کنند', 'دو دره: همان، وارونه، در کف', 'هدفِ اولیه: ارتفاعِ الگو، از نقطه‌ی شکست'] },
          { type: 'warning', text: 'فروش پیش از شکستِ خطِ گردن، پیش‌بینی است نه معامله. بسیاری از «سر و شانه‌ها» هیچ‌وقت کامل نمی‌شوند.' },
        ],
        questions: [
          blank(`الگوی سر و شانه فقط با شکستِ ${BLANK} کامل می‌شود.`, ['خطِ گردن', 'شانه‌ی چپ', 'سقفِ سر'],
            'تا خطِ گردن نشکسته، ساختارِ روند هنوز سالم است و الگو فقط یک احتمال.', 'market-structure', 'mehdi-classic', 'easy'),
          q('سرِ یک سر و شانه روی 4480 و خطِ گردن روی 4420 است. هدفِ اولیه‌ی قیمت پس از شکستِ خطِ گردن کجاست؟', [['4360', '4360'], ['4300', '4300'], ['4400', '4400'], ['4480', '4480']], '4360',
            'ارتفاعِ الگو 60 دلار است (4480 منهای 4420). همان فاصله از نقطه‌ی شکست به پایین: 4420 منهای 60 یعنی 4360.', 'market-structure', 'mehdi-classic', 'medium'),
          tf('در الگوی سر و شانه، شانه‌ی راست معمولاً بلندتر از سر است.', false,
            'شانه‌ی راستی که به سر نمی‌رسد، همان سقفِ پایین‌تر است — اولین نشانه‌ی خستگیِ خریدارها.', 'market-structure', 'mehdi-classic', 'easy'),
          q('دو قله چه چیزی درباره‌ی خریدارها می‌گوید؟', [['failed-twice', 'دو بار نتوانستند از یک سطح عبور کنند'], ['strong', 'بسیار قوی‌اند'], ['nothing', 'چیزی نمی‌گوید'], ['news', 'منتظرِ خبرند']], 'failed-twice',
            'شکستِ دوباره در همان ارتفاع یعنی آن سطح برای فروشنده‌ها ارزشِ دفاع دارد.', 'market-structure', 'mehdi-classic'),
          q('شانه‌ی راست در حالِ شکل گرفتن است ولی خطِ گردن هنوز نشکسته. معامله‌گرِ منضبط چه می‌کند؟', [['wait', 'صبر تا بسته شدنِ قاطعِ زیرِ خطِ گردن'], ['sell-now', 'فروشِ فوری تا از حرکت عقب نماند'], ['buy', 'خرید، چون هنوز روند صعودی است'], ['widen', 'حد ضررِ معامله‌ی خریدش را برمی‌دارد']], 'wait',
            'فروش پیش از شکستِ خطِ گردن پیش‌بینی است. بسیاری از سر و شانه‌ها هیچ‌وقت کامل نمی‌شوند و روند ادامه پیدا می‌کند.', 'market-structure', 'mehdi-classic', 'hard'),
        ],
        exercises: [],
      },
    ],
  },
];

// ══════════════════════════════════════════════
// ساخت
// ══════════════════════════════════════════════

const datasetOf = (setKey, title) => {
  const set = PAXG_SETS[setKey];
  const candles = toCandles(set.candles);
  return {
    title, candles, timeframe: set.tf,
    startTime: candles[0].time, endTime: candles[candles.length - 1].time,
    source: `${SOURCE} · PAXG ${set.source}`,
  };
};

export async function seedMehdiTestCourse(prisma) {
  const summary = { courses: 0, lessons: 0, questions: 0, links: 0, exercises: 0, datasets: 0, scenarios: 0, skipped: [] };

  for (const chapter of CHAPTERS) {
    let course = await prisma.course.findUnique({ where: { slug: chapter.slug } });
    if (!course) {
      course = await prisma.course.create({
        data: { slug: chapter.slug, title: chapter.title, description: chapter.description, order: chapter.order, published: false },
      });
      summary.courses++;
    }

    for (let li = 0; li < chapter.lessons.length; li++) {
      const def = chapter.lessons[li];
      let lesson = await prisma.lesson.findFirst({ where: { courseId: course.id, title: def.title } });
      if (!lesson) {
        const { blocks } = normalizeContentBlocks(def.blocks);
        lesson = await prisma.lesson.create({
          data: {
            courseId: course.id, skill: def.skill, title: def.title, summary: def.summary,
            contentBlocks: blocks, objectives: def.objectives, estimatedMinutes: 12, order: li,
            // ⚠️ تمرین فقط وقتی اجباری است که درس واقعاً تمرینی داشته باشد، و میدان
            // هیچ‌وقت: سناریوها پیش‌نویس‌اند و درسی که به سناریوی منتشرنشده گره خورده،
            // هیچ‌وقت تمام نمی‌شود.
            exerciseRequired: def.exercises.length > 0, arenaRequired: false,
            published: false,
          },
        });
        summary.lessons++;
      }

      for (let qi = 0; qi < def.questions.length; qi++) {
        const item = def.questions[qi];
        let question = await prisma.quizQuestion.findFirst({ where: { question: item.question }, select: { id: true } });
        if (!question) {
          const { media, ...rest } = item;
          question = await prisma.quizQuestion.create({
            // ⚠️ Prisma ستونِ Json را با null رد می‌کند؛ سؤالِ بی‌تصویر اصلاً media نمی‌فرستد.
            data: { ...rest, ...(media ? { media } : {}), status: 'published', source: SOURCE, reviewedAt: new Date() },
            select: { id: true },
          });
          summary.questions++;
        }
        const link = await prisma.lessonQuestion.findUnique({ where: { lessonId_questionId: { lessonId: lesson.id, questionId: question.id } } });
        if (!link) {
          await prisma.lessonQuestion.create({ data: { lessonId: lesson.id, questionId: question.id, order: qi } });
          summary.links++;
        }
      }

      for (let ei = 0; ei < def.exercises.length; ei++) {
        const ex = def.exercises[ei];
        const existing = await prisma.exercise.findFirst({ where: { lessonId: lesson.id, title: ex.title }, select: { id: true } });
        if (existing) continue;
        let datasetId = null;
        if (ex.setKey) {
          const dataset = await prisma.scenarioDataset.create({ data: datasetOf(ex.setKey, `تمرین — ${ex.title}`), select: { id: true } });
          datasetId = dataset.id;
          summary.datasets++;
        }
        if (ex.type === 'draw') {
          const set = PAXG_SETS[ex.setKey];
          await prisma.exercise.create({
            data: { lessonId: lesson.id, kind: 'draw-trendline', title: ex.title, prompt: ex.prompt, datasetId, criteria: { direction: set.direction, pivots: set.pivots, tolerancePercent: 0.3 }, order: ei },
          });
        } else {
          await prisma.exercise.create({
            data: { lessonId: lesson.id, kind: ex.kind, title: ex.title, prompt: ex.prompt, datasetId, criteria: { rubric: ex.rows }, order: ei },
          });
        }
        summary.exercises++;
      }

      if (def.scenario) {
        const made = await ensureScenario(prisma, lesson, def.scenario);
        if (made === 'created') { summary.scenarios++; summary.datasets++; }
        else if (made !== 'exists') summary.skipped.push(`${def.scenario.title}: ${made}`);
      }
    }
  }
  return summary;
}

/** قواعدِ سناریو را همان‌طور که پنل می‌سنجد می‌سنجد — برای تست و برای ساخت. */
export function buildScenarioData(def, lessonId = 'lesson') {
  const candles = toCandles(PAXG_SETS[def.setKey].candles);
  const rules = validateScenarioRules({ criticalPoints: def.criticalPoints, violations: def.violations, scoringWeights: DEFAULT_SCENARIO_WEIGHTS }, candles.length);
  if (!rules.ok) return { ok: false, error: rules.error };
  const data = {
    title: def.title, description: def.description, difficulty: def.difficulty, passThreshold: 70,
    maxBars: null, contextBars: def.contextBars, lessonId,
    testedBehavior: def.testedBehavior, startIndex: def.startIndex, endIndex: candles.length - 1,
    criticalPoints: rules.data.criticalPoints,
    acceptableDecisions: rules.data.criticalPoints.flatMap((p) => p.acceptableDecisions),
    violations: rules.data.violations, scoringWeights: rules.data.scoringWeights,
    allowEarlyFinish: false, published: false, status: 'DRAFT', publishedAt: null,
  };
  const checklist = publishChecklist(data, candles.length);
  // ⚠️ همان چک‌لیستِ دکمه‌ی «انتشار». سناریوی آزمایشی‌ای که رد شود ساخته
  // نمی‌شود — وگرنه ادمین یک پیش‌نویسِ منتشرنشدنی می‌دید.
  if (!checklist.ok) return { ok: false, error: checklist.message };
  return { ok: true, data };
}

async function ensureScenario(prisma, lesson, def) {
  const existing = await prisma.scenario.findFirst({ where: { title: def.title }, select: { id: true } });
  if (existing) return 'exists';
  const built = buildScenarioData(def, lesson.id);
  if (!built.ok) return built.error;
  const dataset = await prisma.scenarioDataset.create({ data: datasetOf(def.setKey, `سناریو — ${def.title}`), select: { id: true } });
  await prisma.scenario.create({ data: { ...built.data, datasetId: dataset.id } });
  return 'created';
}
