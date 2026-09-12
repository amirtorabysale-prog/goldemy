/**
 * Goldemy — خواندنِ سؤال‌های چهارگزینه‌ای از متنِ چسبانده‌شده
 *
 * مدرس متنش را در Word یا تلگرام می‌نویسد و یکجا می‌چسباند. `parseQuestionCsv`
 * برای این کار نیست: آن CSV با هدر می‌خواهد و کسی از Word خروجیِ CSV نمی‌گیرد.
 *
 * قالبی که پشتیبانی می‌شود — همانی که آدم طبیعتاً می‌نویسد:
 *
 *     ۱) مظنه چیست؟
 *     الف) قیمت هر گرم طلای ۱۸ عیار
 *     *ب) قیمت یک مثقال طلای ۱۷ عیار
 *     ج) قیمت انس جهانی
 *     د) نرخ دلار آزاد
 *     توضیح: مظنه همیشه به مثقال ۱۷ عیار اشاره دارد.
 *
 * ستاره پیش از گزینه یعنی جوابِ درست. اگر ستاره نگذاشت، خطِ جدا هم قبول است:
 * «پاسخ: ب» یا «جواب: ب».
 *
 * ⚠️ **این پارسر هیچ‌وقت پرت نمی‌کند.** هر سؤالی که خوانده نشود یک `problem`
 * با شماره‌ی خط می‌شود و بقیه سالم می‌مانند. اگر یک سؤالِ خراب کلِ بارگذاری را
 * می‌انداخت، مدرس با صد سؤال و یک پیام «خطا» تنها می‌ماند و نمی‌فهمید کدام خط
 * مشکل دارد.
 *
 * ⚠️ **هیچ AI ای در کار نیست و عمدی است.** خواندنِ متنِ خودمان باید قطعی،
 * رایگان و بی‌تأخیر باشد؛ همان ورودی همیشه همان خروجی را می‌دهد.
 */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** ارقام فارسی و عربی → لاتین. فقط برای *نشانه‌ها*، نه متنِ گزینه. */
const latinDigits = (s) => String(s).replace(/[۰-۹٠-٩]/g, (d) => {
  const fa = FA_DIGITS.indexOf(d);
  return String(fa >= 0 ? fa : AR_DIGITS.indexOf(d));
});

/**
 * متنی که *نمایش* داده می‌شود: فقط ی و ک عربی درست می‌شوند و فاصله‌های
 * تکراری جمع.
 *
 * ⚠️ نیم‌فاصله و اعراب عمداً دست‌نخورده می‌مانند. نسخه‌ی اول این تابع هر دو را
 * پاک می‌کرد و «می‌شود» را به «می شود» و «سؤالِ بلند» را به «سؤال بلند» تبدیل
 * می‌کرد — یعنی متنِ هر سؤالی که وارد می‌شد بی‌سروصدا خراب می‌شد.
 */
const normalizeText = (s) => String(s ?? '')
  .replace(/[يﻱﻲ]/g, 'ی')
  .replace(/[كﻙﻚ]/g, 'ک')
  .replace(/[ \t ]+/g, ' ')
  .trim();

/**
 * کلیدِ *مقایسه* — فقط برای تشخیصِ گزینه‌ی تکراری و پیدا کردنِ جواب. این‌جا
 * می‌شود سخت‌گیر بود چون خروجی‌اش هیچ‌وقت ذخیره یا نمایش داده نمی‌شود.
 */
const normalizeKey = (s) => normalizeText(s)
  .replace(/‌/g, ' ')
  .replace(/[ً-ْ]/g, '')
  .replace(/\s+/g, ' ')
  .toLocaleLowerCase('fa')
  .trim();

/** نشانه‌های گزینه‌ای که در متنِ فارسی واقعاً دیده می‌شوند. */
const MARKER = String.raw`(?:الف|[بپتثجچحخدذرزسشصضطظعغفقلمنوهی]|[A-Ha-h]|\d{1,2})`;
/** جداکننده‌ی بعد از نشانه. بدونِ آن، «به» و «در» هم گزینه حساب می‌شدند. */
const SEP = String.raw`[)\]\.:：\-–—،]`;

const OPTION_RE = new RegExp(String.raw`^\s*([*✓✔])?\s*(${MARKER})\s*${SEP}\s*(.+)$`);
const ANSWER_RE = /^\s*(?:پاسخ صحیح|جواب صحیح|پاسخ درست|جواب درست|پاسخ|جواب|answer)\s*[:：]\s*(.+)$/i;
const EXPLAIN_RE = /^\s*(?:پاسخ تشریحی|توضیحات|توضیح|دلیل|explanation)\s*[:：]\s*(.+)$/i;
/**
 * شماره‌ی سؤال در ابتدای صورتِ سؤال — «۱)» یا «۱.» یا «سؤال ۳:»
 *
 * ⚠️ ارقام فارسی و عربی هم باید بیایند. با `\d` تنها، «۱) مظنه چیست؟» شماره‌اش
 * برداشته نمی‌شد و صورتِ سؤال با «۱)» ذخیره می‌شد.
 */
const QUESTION_NUMBER_RE = new RegExp(String.raw`^\s*(?:س(?:ؤ|و)ال\s*)?[\d۰-۹٠-٩]{1,3}\s*${SEP}\s*`);

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 8;
export const MAX_QUESTIONS = 500;

/**
 * جوابِ نوشته‌شده در خطِ «پاسخ: …» را به یکی از گزینه‌ها می‌بندد.
 *
 * سه‌جور نوشته می‌شود و هر سه باید کار کند: نشانه («ب»)، شماره («۲»)، یا
 * خودِ متنِ گزینه.
 */
function resolveAnswer(raw, options) {
  const want = normalizeKey(raw);
  if (!want) return null;

  const byMarker = options.find((o) => normalizeKey(o.marker) === want);
  if (byMarker) return byMarker;

  const asNumber = Number(latinDigits(want));
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= options.length) return options[asNumber - 1];

  const byLabel = options.find((o) => normalizeKey(o.label) === want);
  if (byLabel) return byLabel;

  // «گزینه‌ی ب» هم نوشته می‌شود
  const trailing = want.replace(/^گزینه\s*(?:ی)?\s*/, '');
  return options.find((o) => normalizeKey(o.marker) === trailing) ?? null;
}

/** یک بلوکِ خام → سؤالِ آماده یا مشکل. */
function buildQuestion(block, index) {
  const at = block.line;
  const question = normalizeText(block.questionLines.join(' ').replace(QUESTION_NUMBER_RE, ''));

  if (!question) return { problem: { index, line: at, message: 'صورت سؤال خالی است.' } };
  if (block.options.length < MIN_OPTIONS) {
    return { problem: { index, line: at, message: `فقط ${block.options.length} گزینه پیدا شد؛ دست‌کم ${MIN_OPTIONS} تا لازم است.`, question } };
  }
  if (block.options.length > MAX_OPTIONS) {
    return { problem: { index, line: at, message: `${block.options.length} گزینه پیدا شد؛ بیشتر از ${MAX_OPTIONS} تا پذیرفته نمی‌شود.`, question } };
  }

  const labels = block.options.map((o) => normalizeKey(o.label));
  if (new Set(labels).size !== labels.length) {
    return { problem: { index, line: at, message: 'دو گزینه‌ی هم‌متن دارد.', question } };
  }

  const starred = block.options.filter((o) => o.starred);
  if (starred.length > 1) {
    return { problem: { index, line: at, message: 'بیش از یک گزینه ستاره خورده؛ فقط یکی می‌تواند درست باشد.', question } };
  }

  let correct = starred[0] ?? null;
  if (!correct && block.answer) correct = resolveAnswer(block.answer, block.options);
  if (!correct) {
    return {
      problem: {
        index,
        line: at,
        message: block.answer
          ? `خطِ «پاسخ: ${block.answer}» به هیچ گزینه‌ای نمی‌خورد.`
          : 'جوابِ درست مشخص نیست — یا پیش از گزینه ستاره بگذار، یا خطِ «پاسخ: ب» اضافه کن.',
        question,
      },
    };
  }

  return {
    question: {
      index,
      line: at,
      question,
      // ⚠️ مقدارِ گزینه شماره‌ی ترتیبی است نه نشانه‌ی نوشته‌شده: اگر مدرس بعداً
      // متنِ گزینه را ویرایش کند، جوابِ درست نباید بلغزد.
      options: block.options.map((o, i) => ({ value: String(i + 1), label: normalizeText(o.label) })),
      correct: String(block.options.indexOf(correct) + 1),
      explanation: block.explanation ? normalizeText(block.explanation) : null,
    },
  };
}

/**
 * متنِ چسبانده‌شده → سؤال‌ها و مشکل‌ها.
 *
 * @returns {{questions: Array, problems: Array, blocks: number}}
 */
export function parseQuestionText(input) {
  const lines = String(input ?? '').replace(/^﻿/, '').split(/\r?\n/);

  const blocks = [];
  let current = null;
  const flush = () => { if (current) blocks.push(current); current = null; };
  const start = (line) => { current = { line, questionLines: [], options: [], answer: null, explanation: null }; };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    if (!raw.trim()) { flush(); continue; }

    const explain = EXPLAIN_RE.exec(raw);
    if (explain && current) { current.explanation = explain[1]; continue; }

    const answer = ANSWER_RE.exec(raw);
    if (answer && current) { current.answer = answer[1]; continue; }

    const option = OPTION_RE.exec(raw);
    // ⚠️ خطِ *اول* هر بلوک همیشه صورتِ سؤال است، حتی اگر شکلش شبیه گزینه باشد.
    // بدونِ این قاعده «۱) مظنه چیست؟» هم گزینه خوانده می‌شد و هر سؤالی که با
    // شماره شروع شود از دست می‌رفت.
    if (option && current && current.questionLines.length) {
      current.options.push({ starred: Boolean(option[1]), marker: latinDigits(option[2]), label: option[3] });
      continue;
    }

    // خطِ معمولی. اگر بلوکِ جاری گزینه‌هایش را گرفته، این یعنی سؤالِ بعدی شروع
    // شده — بعضی‌ها بینِ سؤال‌ها خطِ خالی نمی‌گذارند.
    if (current && current.options.length >= MIN_OPTIONS) flush();
    if (!current) start(lineNo);
    current.questionLines.push(raw.trim());
  }
  flush();

  const questions = [];
  const problems = [];
  for (const [i, block] of blocks.entries()) {
    const built = buildQuestion(block, i + 1);
    if (built.problem) problems.push(built.problem);
    else questions.push(built.question);
  }

  return { questions, problems, blocks: blocks.length };
}

/** نمونه‌ای که در رابط به مدرس نشان داده می‌شود. */
export const SAMPLE_TEXT = `۱) مظنه در بازار طلای ایران به چه معناست؟
الف) قیمت هر گرم طلای ۱۸ عیار
*ب) قیمت یک مثقال طلای ۱۷ عیار
ج) قیمت انس جهانی به دلار
د) نرخ دلار آزاد
توضیح: مظنه همیشه به مثقال ۱۷ عیار اشاره دارد و مرجع قیمت‌گذاری بازار است.

۲) حد ضرر برای چه گذاشته می‌شود؟
الف) برای اینکه سود بیشتری بگیری
ب) برای اینکه معامله زودتر بسته شود
ج) برای اینکه سقف زیانِ یک معامله از قبل معلوم باشد
د) برای اینکه کارمزد کمتر شود
پاسخ: ج`;
