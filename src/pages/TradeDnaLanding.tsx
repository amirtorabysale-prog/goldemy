import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BarChart3,
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Fingerprint,
  Flame,
  Gauge,
  HeartPulse,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TimerReset,
  TrendingUp,
} from 'lucide-react';

import { usePublicSeo } from '../lib/seo';
import { trackPublicEvent } from '../lib/analytics';
import { HugoMarketingImage, type HugoMood } from '../marketing/HugoMarketingImage';
import { PublicFooter, PublicHeader } from '../marketing/PublicShell';

type MetricKey = 'discipline' | 'risk' | 'emotion' | 'patience' | 'consistency';
type Scores = Record<MetricKey, number>;
type Option = { label: string; detail: string; effects: Partial<Scores> };
type Question = { id: string; eyebrow: string; question: string; options: Option[] };

const METRIC_META: Record<MetricKey, { label: string; short: string; icon: typeof Gauge; color: string }> = {
  discipline: { label: 'انضباط', short: 'انضباط', icon: ShieldCheck, color: '#f6c453' },
  risk: { label: 'کنترل ریسک', short: 'ریسک', icon: Gauge, color: '#60a5fa' },
  emotion: { label: 'کنترل هیجان', short: 'هیجان', icon: HeartPulse, color: '#c084fc' },
  patience: { label: 'صبر معاملاتی', short: 'صبر', icon: TimerReset, color: '#22c990' },
  consistency: { label: 'ثبات رفتاری', short: 'ثبات', icon: BarChart3, color: '#fb7185' },
};

const QUESTIONS: Question[] = [
  {
    id: 'plan', eyebrow: 'قبل از ورود', question: 'قبل از بازکردن معامله معمولاً چه چیزی داری؟',
    options: [
      { label: 'برنامه مشخص و مکتوب', detail: 'ورود، خروج و دلیل معامله از قبل روشن است.', effects: { discipline: 100, consistency: 100 } },
      { label: 'یک برنامه ذهنی کلی', detail: 'تقریباً می‌دانم چه می‌خواهم، اما ثبتش نمی‌کنم.', effects: { discipline: 62, consistency: 55 } },
      { label: 'با دیدن حرکت تصمیم می‌گیرم', detail: 'شرایط بازار در همان لحظه تصمیم را می‌سازد.', effects: { discipline: 25, consistency: 30 } },
    ],
  },
  {
    id: 'risk', eyebrow: 'اندازه موقعیت', question: 'ریسک هر معامله را چطور تعیین می‌کنی؟',
    options: [
      { label: 'درصد ثابتی از سرمایه', detail: 'پیش از ورود می‌دانم در بدترین حالت چقدر می‌بازم.', effects: { risk: 100, discipline: 88 } },
      { label: 'براساس اطمینانم تغییر می‌کند', detail: 'هرچه مطمئن‌تر باشم، حجم را بیشتر می‌کنم.', effects: { risk: 48, discipline: 55 } },
      { label: 'عدد مشخصی ندارم', detail: 'بیشتر به حسی که از موقعیت دارم تکیه می‌کنم.', effects: { risk: 20, discipline: 30 } },
    ],
  },
  {
    id: 'loss', eyebrow: 'بعد از ضرر', question: 'وقتی یک معامله با ضرر بسته می‌شود چه می‌کنی؟',
    options: [
      { label: 'مکث می‌کنم و دلیل را بررسی می‌کنم', detail: 'معامله بعدی باید مستقل از ضرر قبلی باشد.', effects: { emotion: 100, patience: 95, discipline: 90 } },
      { label: 'اگر موقعیت خوبی باشد دوباره وارد می‌شوم', detail: 'گاهی فاصله می‌دهم، گاهی نه.', effects: { emotion: 60, patience: 58, discipline: 62 } },
      { label: 'سریع دنبال جبران می‌گردم', detail: 'نمی‌خواهم روز را با ضرر تمام کنم.', effects: { emotion: 18, patience: 22, discipline: 25 } },
    ],
  },
  {
    id: 'fomo', eyebrow: 'حرکت ازدست‌رفته', question: 'اگر طلا بدون تو حرکت بزرگی کند، واکنش معمولت چیست؟',
    options: [
      { label: 'برای موقعیت بعدی صبر می‌کنم', detail: 'هر حرکت بازار قرار نیست معامله من باشد.', effects: { emotion: 95, patience: 100 } },
      { label: 'در تایم پایین‌تر دنبال ورود می‌گردم', detail: 'می‌خواهم وارد شوم، اما دنبال تأیید هم هستم.', effects: { emotion: 58, patience: 55 } },
      { label: 'معمولاً دنبال قیمت وارد می‌شوم', detail: 'ترس جا ماندن از حرکت تصمیم را سریع می‌کند.', effects: { emotion: 20, patience: 18 } },
    ],
  },
  {
    id: 'stop', eyebrow: 'حد ضرر', question: 'وقتی قیمت به حد ضرر نزدیک می‌شود چه رفتاری داری؟',
    options: [
      { label: 'به حدی که تعیین کرده‌ام پایبند می‌مانم', detail: 'ریسک از قبل پذیرفته شده است.', effects: { risk: 100, discipline: 100, emotion: 88 } },
      { label: 'گاهی کمی جابه‌جایش می‌کنم', detail: 'اگر فکر کنم بازار برمی‌گردد، فضای بیشتری می‌دهم.', effects: { risk: 48, discipline: 48, emotion: 55 } },
      { label: 'معمولاً حذفش می‌کنم یا دورتر می‌برم', detail: 'بسته‌شدن با ضرر برایم سخت است.', effects: { risk: 15, discipline: 18, emotion: 22 } },
    ],
  },
  {
    id: 'profit', eyebrow: 'معامله سودده', question: 'وقتی معامله کمی وارد سود می‌شود معمولاً چه می‌کنی؟',
    options: [
      { label: 'طبق برنامه مدیریت می‌کنم', detail: 'خروج من به ساختار و پلن وابسته است.', effects: { discipline: 100, patience: 92, consistency: 90 } },
      { label: 'بخشی را زود می‌بندم', detail: 'سود قطعی آرامم می‌کند، حتی اگر پلن چیز دیگری باشد.', effects: { discipline: 62, patience: 50, consistency: 58 } },
      { label: 'اغلب همه را سریع می‌بندم', detail: 'می‌ترسم سود دوباره از بین برود.', effects: { discipline: 32, patience: 25, emotion: 35, consistency: 32 } },
    ],
  },
  {
    id: 'frequency', eyebrow: 'تعداد معامله', question: 'برای تعداد معاملات روزانه محدودیت داری؟',
    options: [
      { label: 'بله؛ سقف مشخص دارم', detail: 'بعد از رسیدن به سقف، بازار برای امروز تمام است.', effects: { discipline: 100, consistency: 95, emotion: 88 } },
      { label: 'تقریباً؛ اما بعضی روزها بیشتر می‌شود', detail: 'بازار پرحرکت برنامه را تغییر می‌دهد.', effects: { discipline: 58, consistency: 55, emotion: 58 } },
      { label: 'نه؛ تا وقتی موقعیت باشد ادامه می‌دهم', detail: 'تعداد معامله به شرایط و حسم بستگی دارد.', effects: { discipline: 28, consistency: 25, emotion: 32 } },
    ],
  },
  {
    id: 'journal', eyebrow: 'بعد از بازار', question: 'معاملات گذشته‌ات را چقدر مرور می‌کنی؟',
    options: [
      { label: 'منظم و با ژورنال', detail: 'الگوهای تکراری را ثبت و مقایسه می‌کنم.', effects: { consistency: 100, discipline: 92 } },
      { label: 'فقط معاملات مهم را نگاه می‌کنم', detail: 'مرور دارم، ولی ساختار ثابتی ندارد.', effects: { consistency: 55, discipline: 60 } },
      { label: 'به‌ندرت به عقب برمی‌گردم', detail: 'بیشتر تمرکزم روی معامله بعدی است.', effects: { consistency: 20, discipline: 35 } },
    ],
  },
];

const SEO_DATA = [
  {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name: 'تست رایگان Trade DNA گلدِمی',
    description: 'تست اولیه و رایگان برای شناخت انضباط، کنترل ریسک، هیجان، صبر و ثبات رفتاری معامله‌گر طلا.',
    url: 'https://goldemy.org/trade-dna-test',
    image: 'https://goldemy.org/assets/hugo/suspicious-skeptical.png',
    inLanguage: 'fa-IR',
    isAccessibleForFree: true,
    about: ['روانشناسی معامله‌گری', 'مدیریت ریسک', 'رفتار معامله‌گر'],
    provider: { '@type': 'Organization', name: 'Goldemy', url: 'https://goldemy.org' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'گلدِمی', item: 'https://goldemy.org/' },
      { '@type': 'ListItem', position: 2, name: 'تست Trade DNA', item: 'https://goldemy.org/trade-dna-test' },
    ],
  },
];

export function TradeDnaLanding() {
  usePublicSeo({
    title: 'تست رایگان Trade DNA | تیپ معامله‌گری خودت را بشناس',
    description: 'با پاسخ به ۸ سؤال، تصویر اولیه‌ای از انضباط، کنترل ریسک، هیجان، صبر و ثبات معاملاتی خودت ببین؛ رایگان و بدون ثبت‌نام.',
    canonicalPath: '/trade-dna-test',
    keywords: 'تست روانشناسی معامله گری, روانشناسی ترید, Trade DNA, تست تیپ معامله گری, کنترل هیجان در ترید, مدیریت ریسک طلا',
    jsonLd: SEO_DATA,
  });

  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const complete = Object.keys(answers).length === QUESTIONS.length;
  const scores = useMemo(() => calculateScores(answers), [answers]);
  const result = useMemo(() => buildResult(scores), [scores]);
  const question = QUESTIONS[index];

  const answer = (optionIndex: number) => {
    const next = { ...answers, [question.id]: optionIndex };
    setAnswers(next);
    if (index < QUESTIONS.length - 1) window.setTimeout(() => setIndex((value) => value + 1), 170);
    else trackPublicEvent('trade_dna_completed');
  };

  const reset = () => {
    setStarted(false);
    setIndex(0);
    setAnswers({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#090c12] text-[#d8dbe3] selection:bg-violet-400/25" dir="rtl">
      <PublicHeader active="dna" />

      <main>
        <section className="relative overflow-hidden border-b border-white/8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_16%,rgba(139,92,246,0.15),transparent_31%),radial-gradient(circle_at_82%_82%,rgba(245,158,11,0.08),transparent_30%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1fr]">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/8 px-3 py-1.5 text-[11px] font-bold text-violet-300"><Fingerprint className="h-3.5 w-3.5" /> تست اولیه رایگان · بدون ثبت‌نام</div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.35] text-white sm:text-5xl lg:text-[3.55rem]">مشکل همیشه تحلیل نیست؛ گاهی <span className="text-violet-400">خودِ معامله‌گر</span> نتیجه را تغییر می‌دهد</h1>
              <p className="mt-6 max-w-2xl text-sm leading-8 text-gray-300 sm:text-base">دو نفر یک چارت یکسان می‌بینند؛ یکی طبق برنامه عمل می‌کند و دیگری حد ضرر را جابه‌جا می‌کند. Trade DNA کمک می‌کند بفهمی الگوی تکراری تصمیم‌های تو چیست.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => { setStarted(true); trackPublicEvent('trade_dna_started', { placement: 'hero' }); document.getElementById('dna-quiz')?.scrollIntoView({ behavior: 'smooth' }); }} className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-black text-white hover:bg-violet-400">شروع تست ۳ دقیقه‌ای <ArrowLeft className="h-4 w-4" /></button>
                <a href="/gold-trading-decision-arena" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/8">تجربه میدان تصمیم</a>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-400">
                {['۸ سؤال رفتاری', 'محاسبه داخل مرورگر', 'نتیجه تصویری فوری'].map((item) => <span key={item} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-violet-300" />{item}</span>)}
              </div>
            </div>

            <div className="mx-auto w-full max-w-lg">
              <div className="relative aspect-square overflow-hidden rounded-[2rem] border border-violet-300/15 bg-[#111722] p-6 shadow-2xl shadow-violet-950/20">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.13),transparent_46%)]" />
                <div className="relative flex h-full flex-col items-center justify-center">
                  <div className="absolute left-4 top-3 rounded-full border border-white/8 bg-black/20 px-3 py-1.5 text-[10px] text-gray-400">نمونه خروجی</div>
                  <Fingerprint className="h-20 w-20 text-violet-300/25" strokeWidth={1} />
                  <div className="absolute inset-y-[18%] left-[2%] right-[28%]"><DnaRadar scores={{ discipline: 84, risk: 68, emotion: 46, patience: 58, consistency: 76 }} compact /></div>
                  <HugoMarketingImage mood="suspicious-skeptical" priority className="pointer-events-none absolute bottom-9 right-0 w-40 sm:w-48" />
                  <div className="absolute bottom-5 right-5 left-5 grid grid-cols-3 gap-2">
                    {[['قوی‌ترین', 'انضباط'], ['ریسک اصلی', 'هیجان'], ['وضعیت', 'در حال رشد']].map(([label, value]) => <div key={label} className="rounded-xl border border-white/8 bg-black/20 p-2.5 text-center backdrop-blur"><p className="text-[9px] text-gray-500">{label}</p><p className="mt-1 text-[10px] font-bold text-white">{value}</p></div>)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/8 bg-[#0c1017] py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto mb-10 max-w-3xl text-center"><span className="text-xs font-black text-violet-400">Trade DNA چیست؟</span><h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">نقشه‌ای از رفتار تو، نه برچسب خوب یا بد</h2><p className="mt-4 text-sm leading-7 text-gray-400">نسخه کامل Trade DNA از روی رفتار واقعی تو در تمرین‌ها و معاملات شبیه‌سازی‌شده ساخته می‌شود. این تست کوتاه فقط یک تصویر اولیه براساس پاسخ‌هایی است که خودت می‌دهی.</p></div>
            <div className="grid gap-4 md:grid-cols-5">
              {(Object.keys(METRIC_META) as MetricKey[]).map((key) => { const item = METRIC_META[key]; return <div key={key} className="rounded-2xl border border-white/8 bg-[#111722] p-5"><item.icon className="h-5 w-5" style={{ color: item.color }} /><h3 className="mt-4 text-sm font-black text-white">{item.label}</h3><p className="mt-2 text-[11px] leading-6 text-gray-400">{metricDescription(key)}</p></div>; })}
            </div>
          </div>
        </section>

        <section id="dna-quiz" className="scroll-mt-20 border-b border-white/8 py-14 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            {!started ? (
              <div className="overflow-hidden rounded-3xl border border-violet-300/20 bg-[radial-gradient(circle_at_85%_0%,rgba(139,92,246,0.18),transparent_36%),#111722] p-7 sm:p-10">
                <div className="grid items-center gap-6 md:grid-cols-[1fr_120px_auto]">
                  <div><p className="text-xs font-black text-violet-300">آماده‌ای صادقانه جواب بدهی؟</p><h2 className="mt-2 text-2xl font-black text-white">اولین پاسخ واقعی‌تر از پاسخ «درست» است</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-gray-400">جواب‌ها در مرورگر خودت محاسبه می‌شوند و برای دیدن نتیجه نیازی به شماره موبایل یا حساب کاربری نداری.</p></div>
                  <HugoMarketingImage mood="focused-attentive" className="mx-auto hidden w-28 md:block" />
                  <button type="button" onClick={() => { setStarted(true); trackPublicEvent('trade_dna_started', { placement: 'quiz' }); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-black text-white hover:bg-violet-400">شروع سؤال اول <ArrowLeft className="h-4 w-4" /></button>
                </div>
              </div>
            ) : !complete ? (
              <div className="mx-auto max-w-3xl">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div><p className="text-xs font-bold text-violet-300">{question.eyebrow}</p><p className="mt-1 text-[11px] text-gray-500">سؤال {index + 1} از {QUESTIONS.length}</p></div>
                  <span className="font-mono text-xs text-gray-500">{Math.round((Object.keys(answers).length / QUESTIONS.length) * 100)}٪</span>
                </div>
                <div className="mb-7 h-1.5 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full rounded-full bg-gradient-to-l from-violet-400 to-fuchsia-400" animate={{ width: `${(Object.keys(answers).length / QUESTIONS.length) * 100}%` }} /></div>

                <motion.div key={question.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="rounded-3xl border border-white/10 bg-[#111722] p-5 sm:p-8">
                  <h2 className="text-xl font-black leading-9 text-white sm:text-2xl">{question.question}</h2>
                  <div className="mt-6 space-y-3">
                    {question.options.map((option, optionIndex) => {
                      const selected = answers[question.id] === optionIndex;
                      return <button key={option.label} type="button" onClick={() => answer(optionIndex)} className={`group flex w-full items-start gap-4 rounded-2xl border p-4 text-right transition-all ${selected ? 'border-violet-400/45 bg-violet-400/10' : 'border-white/8 bg-black/15 hover:border-violet-300/25 hover:bg-violet-400/5'}`}><span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-violet-300 bg-violet-400 text-white' : 'border-white/15 text-transparent'}`}><Check className="h-3.5 w-3.5" /></span><span><span className="block text-sm font-bold text-white">{option.label}</span><span className="mt-1 block text-[11px] leading-6 text-gray-400">{option.detail}</span></span></button>;
                    })}
                  </div>
                </motion.div>

                <div className="mt-4 flex items-center justify-between">
                  <button type="button" disabled={index === 0} onClick={() => setIndex((value) => Math.max(0, value - 1))} className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 hover:bg-white/5 hover:text-white disabled:opacity-25"><ChevronRight className="h-4 w-4" />قبلی</button>
                  {answers[question.id] != null && index < QUESTIONS.length - 1 && <button type="button" onClick={() => setIndex((value) => Math.min(QUESTIONS.length - 1, value + 1))} className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-violet-300 hover:bg-violet-400/8">بعدی<ChevronLeft className="h-4 w-4" /></button>}
                </div>
              </div>
            ) : (
              <ResultPanel scores={scores} result={result} onReset={reset} />
            )}
          </div>
        </section>

        <section className="border-b border-white/8 bg-[#0c1017] py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
            <div><span className="text-xs font-black text-violet-400">چرا تست به‌تنهایی کافی نیست؟</span><h2 className="mt-3 text-2xl font-black leading-10 text-white">چیزی که درباره خودت می‌گویی با کاری که وسط بازار می‌کنی همیشه یکی نیست</h2><p className="mt-4 text-sm leading-7 text-gray-400">در تست ممکن است بگویی همیشه حد ضرر داری؛ اما Trade DNA کامل بررسی می‌کند هنگام حرکت واقعی سناریو چطور رفتار کردی. به همین دلیل تحلیل کامل بعد از ثبت‌نام، با داده رفتاری ساخته می‌شود.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Target, title: 'تصمیم‌های واقعی', text: 'خرید، فروش، صبر، جابه‌جایی حد و خروج در سناریو ثبت می‌شود.' },
                { icon: TrendingUp, title: 'روند تغییر', text: 'به‌جای یک نمره ثابت، تغییر رفتار در طول زمان دیده می‌شود.' },
                { icon: Flame, title: 'محرک‌های هیجانی', text: 'مشخص می‌شود کدام شرایط احتمال FOMO یا انتقام از بازار را بالا می‌برد.' },
                { icon: Sparkles, title: 'تمرین مناسب تو', text: 'براساس ضعف اصلی، سناریو و تمرین بعدی پیشنهاد می‌شود.' },
              ].map((item) => <div key={item.title} className="rounded-2xl border border-white/8 bg-[#111722] p-5"><item.icon className="h-5 w-5 text-violet-300" /><h3 className="mt-4 text-sm font-black text-white">{item.title}</h3><p className="mt-2 text-xs leading-6 text-gray-400">{item.text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-black text-white">پرسش‌های متداول درباره Trade DNA</h2>
            <div className="mt-8 space-y-3">
              {[
                ['Trade DNA چه چیزی را نشان می‌دهد؟', 'تصویری از انضباط، کنترل ریسک، واکنش هیجانی، صبر و ثبات رفتاری معامله‌گر ارائه می‌کند.'],
                ['آیا نتیجه تست یک ارزیابی روان‌شناسی علمی است؟', 'خیر. این نتیجه آموزشی و براساس پاسخ‌های خوداظهاری است و نباید به‌عنوان تشخیص روان‌شناختی یا پیش‌بینی سود استفاده شود.'],
                ['چرا تحلیل کامل به ثبت‌نام نیاز دارد؟', 'چون نسخه کامل از عملکرد تو در چند معامله و سناریو ساخته می‌شود و برای نگهداری تاریخچه و نمایش روند باید به حساب خودت متصل باشد.'],
                ['آیا اجرای تست رایگان هزینه هوش مصنوعی دارد؟', 'خیر. سؤال‌ها، امتیازدهی، نمودار و متن نتیجه همگی داخل مرورگر محاسبه می‌شوند و هیچ API پولی فراخوانی نمی‌شود.'],
              ].map(([questionText, answerText]) => <details key={questionText} className="rounded-2xl border border-white/8 bg-[#111722] p-5"><summary className="cursor-pointer list-none text-sm font-bold text-white">{questionText}</summary><p className="mt-3 border-t border-white/8 pt-3 text-xs leading-7 text-gray-400">{answerText}</p></details>)}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter><a href="/gold-trading-decision-arena" className="text-amber-300 hover:text-amber-200">تمرین رایگان میدان تصمیم</a></PublicFooter>
    </div>
  );
}

function ResultPanel({ scores, result, onReset }: { scores: Scores; result: ReturnType<typeof buildResult>; onReset: () => void }) {
  const strongest = (Object.keys(scores) as MetricKey[]).sort((a, b) => scores[b] - scores[a])[0];
  const weakest = (Object.keys(scores) as MetricKey[]).sort((a, b) => scores[a] - scores[b])[0];
  const hugoMood = dnaMood(scores, weakest);
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5" aria-live="polite">
      <div className="overflow-hidden rounded-3xl border border-violet-300/20 bg-[radial-gradient(circle_at_15%_15%,rgba(139,92,246,0.17),transparent_34%),#111722] p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_.9fr] lg:items-center">
          <div>
            <div className="mb-5 flex items-center gap-3"><HugoMarketingImage mood={hugoMood} className="h-20 w-20 shrink-0" /><div><p className="text-[10px] font-bold text-amber-300">هوگو نتیجه را آماده کرد</p><p className="text-xs text-gray-400">حالت هوگو با مهم‌ترین الگوی پاسخ‌هایت هماهنگ است</p></div></div>
            <p className="text-xs font-black text-violet-300">تیپ فعلی تو</p>
            <h2 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">{result.title}</h2>
            <p className="mt-4 text-sm leading-8 text-gray-300">{result.summary}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px]"><span className="rounded-full border border-emerald-400/20 bg-emerald-400/7 px-3 py-1.5 text-emerald-300">قوت: {METRIC_META[strongest].label}</span><span className="rounded-full border border-amber-400/20 bg-amber-400/7 px-3 py-1.5 text-amber-200">نیاز به تمرین: {METRIC_META[weakest].label}</span></div>
          </div>
          <DnaRadar scores={scores} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        {(Object.keys(scores) as MetricKey[]).map((key) => { const meta = METRIC_META[key]; const Icon = meta.icon; return <div key={key} className="rounded-2xl border border-white/8 bg-[#111722] p-4"><div className="flex items-center justify-between"><Icon className="h-4 w-4" style={{ color: meta.color }} /><span className="font-mono text-sm font-black text-white">{scores[key]}</span></div><p className="mt-3 text-[11px] font-bold text-gray-300">{meta.label}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5"><motion.div initial={{ width: 0 }} animate={{ width: `${scores[key]}%` }} className="h-full rounded-full" style={{ backgroundColor: meta.color }} /></div></div>; })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/6 p-5"><p className="text-xs font-black text-emerald-300">نقطه قوت فعلی</p><h3 className="mt-2 text-base font-black text-white">{result.strength}</h3><p className="mt-2 text-xs leading-7 text-gray-300">{result.strengthText}</p></div>
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/6 p-5"><p className="text-xs font-black text-amber-300">تمرین پیشنهادی این هفته</p><h3 className="mt-2 text-base font-black text-white">{result.challenge}</h3><p className="mt-2 text-xs leading-7 text-gray-300">{result.challengeText}</p></div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-[#111722] p-5 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[1fr_120px_auto] lg:items-center">
          <div><div className="flex items-center gap-2 text-violet-300"><Lock className="h-4 w-4" /><p className="text-xs font-black">تحلیل کامل با رفتار واقعی ساخته می‌شود</p></div><h3 className="mt-2 text-xl font-black text-white">ببین چیزی که گفتی با کاری که روی چارت می‌کنی چقدر هماهنگ است</h3><p className="mt-3 max-w-2xl text-xs leading-7 text-gray-400">پس از ثبت‌نام و فعال‌کردن اشتراک، سناریوهای میدان تصمیم و معاملات تمرینی به DNA متصل می‌شوند تا محرک‌های هیجانی، نشت سرمایه و روند پیشرفت تو مشخص شود.</p></div>
          <HugoMarketingImage mood="waving-greeting" className="mx-auto hidden w-28 lg:block" />
          <a href="/#login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-black text-white hover:bg-violet-400">ثبت‌نام و دیدن اشتراک‌ها <ArrowLeft className="h-4 w-4" /></a>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-3">{['تحلیل محرک‌های FOMO', 'روند ماهانه رفتار', 'سناریوی تمرینی شخصی'].map((item) => <div key={item} className="flex items-center gap-2 rounded-xl border border-white/8 bg-black/15 px-3 py-3 text-[11px] text-gray-400"><Lock className="h-3.5 w-3.5 text-gray-600" />{item}</div>)}</div>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row"><p className="max-w-2xl text-[11px] leading-6 text-gray-500">این نتیجه یک ابزار آموزشی خودارزیابی است؛ تشخیص روان‌شناختی، پیش‌بینی عملکرد یا تضمین سود نیست.</p><button type="button" onClick={onReset} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 hover:bg-white/5 hover:text-white"><RefreshCw className="h-3.5 w-3.5" />تکرار تست</button></div>
    </motion.div>
  );
}

function DnaRadar({ scores, compact = false }: { scores: Scores; compact?: boolean }) {
  const keys = Object.keys(METRIC_META) as MetricKey[];
  const size = 360;
  const center = size / 2;
  const radius = compact ? 105 : 112;
  const point = (index: number, ratio: number) => { const angle = (Math.PI * 2 * index) / keys.length - Math.PI / 2; return [center + Math.cos(angle) * radius * ratio, center + Math.sin(angle) * radius * ratio]; };
  const polygon = keys.map((key, index) => point(index, scores[key] / 100).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[390px]" role="img" aria-label="نمودار پنج‌محوره نتیجه Trade DNA">
      {[0.25, 0.5, 0.75, 1].map((ring) => <polygon key={ring} points={keys.map((_, index) => point(index, ring).join(',')).join(' ')} fill="none" stroke="#303748" strokeWidth="1" />)}
      {keys.map((_, index) => { const [x, y] = point(index, 1); return <line key={index} x1={center} y1={center} x2={x} y2={y} stroke="#303748" strokeWidth="1" />; })}
      <motion.polygon initial={{ opacity: 0 }} animate={{ opacity: 1 }} points={polygon} fill="rgba(139,92,246,.26)" stroke="#a78bfa" strokeWidth="3" strokeLinejoin="round" />
      {keys.map((key, index) => { const [x, y] = point(index, scores[key] / 100); return <circle key={key} cx={x} cy={y} r="4" fill={METRIC_META[key].color} />; })}
      {!compact && keys.map((key, index) => { const [x, y] = point(index, 1.3); return <text key={key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill="#d8dbe3" fontSize="11" fontWeight="700"><tspan x={x}>{METRIC_META[key].short}</tspan><tspan x={x} dy="15" fill={METRIC_META[key].color} fontFamily="monospace">{scores[key]}</tspan></text>; })}
    </svg>
  );
}

function calculateScores(answers: Record<string, number>): Scores {
  const totals: Scores = { discipline: 0, risk: 0, emotion: 0, patience: 0, consistency: 0 };
  const counts: Scores = { discipline: 0, risk: 0, emotion: 0, patience: 0, consistency: 0 };
  for (const question of QUESTIONS) {
    const selected = answers[question.id];
    if (selected == null) continue;
    const effects = question.options[selected]?.effects ?? {};
    for (const key of Object.keys(effects) as MetricKey[]) {
      totals[key] += effects[key] ?? 0;
      counts[key] += 1;
    }
  }
  return Object.fromEntries((Object.keys(totals) as MetricKey[]).map((key) => [key, counts[key] ? Math.round(totals[key] / counts[key]) : 50])) as Scores;
}

function dnaMood(scores: Scores, weakest: MetricKey): HugoMood {
  const average = Object.values(scores).reduce((sum, value) => sum + value, 0) / 5;
  if (average >= 82) return 'victorious-celebrating';
  return ({
    discipline: 'confused-puzzled',
    risk: 'serious-stern',
    emotion: 'frantic-stressed',
    patience: 'thinking-pondering',
    consistency: 'annoyed-distracted',
  } as Record<MetricKey, HugoMood>)[weakest];
}

function buildResult(scores: Scores) {
  const weakest = (Object.keys(scores) as MetricKey[]).sort((a, b) => scores[a] - scores[b])[0];
  const average = Math.round(Object.values(scores).reduce((sum, value) => sum + value, 0) / 5);
  if (average >= 82) return { title: 'معامله‌گر منضبط در حال رشد', summary: 'پاسخ‌هایت نشان می‌دهد بین تحلیل و اجرای تو فاصله زیادی نیست. نقطه مهم بعدی، حفظ همین کیفیت در روزهای پرهیجان و بعد از ضرر است.', strength: 'فرایندت قبل از نتیجه می‌آید', strengthText: 'برنامه، ریسک و مرور معاملات برایت ساختار دارند و تصمیم‌ها کمتر به اتفاق یک لحظه وابسته‌اند.', challenge: 'آزمون ثبات در روز سخت', challengeText: 'در سه سناریوی بعدی، کیفیت اجرای پلن را بعد از اولین ضرر مقایسه کن.' };
  const variants: Record<MetricKey, ReturnType<typeof resultShape>> = {
    discipline: resultShape('تحلیل‌گر خوب با اجرای ناپایدار', 'احتمالاً بازار را بهتر از چیزی که در عمل اجرا می‌کنی می‌فهمی. تصمیم‌های لحظه‌ای گاهی جای برنامه قبلی را می‌گیرند.', 'توان دیدن موقعیت', 'پاسخ‌ها نشان می‌دهد مشکل اصلی کمبود مفهوم نیست؛ تبدیل تحلیل به یک فرایند تکرارپذیر است.', 'پلن یک‌خطی قبل از ورود', 'پیش از هر معامله فقط ورود، ابطال و هدف را در یک خط بنویس و بعد از ورود تغییرش نده.'),
    risk: resultShape('ریسک‌پذیر بدون سپر ثابت', 'اعتماد تو به یک موقعیت می‌تواند اندازه ریسک را تغییر دهد. مسئله این نیست که چندبار درست می‌گویی؛ مسئله هزینه دفعاتی است که بازار خلاف تو حرکت می‌کند.', 'جرئت تصمیم‌گیری', 'برای ورود بیش از حد مردد نیستی؛ اگر این ویژگی با سقف ریسک ثابت همراه شود ارزشمند است.', 'ریسک یکسان برای پنج معامله', 'برای پنج تصمیم بعدی یک درصد ثابت انتخاب کن؛ مستقل از اینکه چقدر به تحلیل مطمئنی.'),
    emotion: resultShape('شکارچی حرکت‌های بازار', 'حرکت سریع قیمت و ضرر قبلی می‌توانند سرعت تصمیم تو را بالا ببرند. در چنین لحظه‌ای ممکن است هدف از «اجرای پلن» به «جا نماندن یا جبران» تغییر کند.', 'انرژی و واکنش سریع', 'فرصت‌ها را زود می‌بینی و منفعل نمی‌مانی؛ نیاز داری بین دیدن فرصت و فشردن دکمه فاصله بسازی.', 'قانون توقف بعد از ضرر', 'بعد از هر ضرر حداقل یک کندل کامل هیچ تصمیم تازه‌ای نگیر و دلیل ورود بعدی را بنویس.'),
    patience: resultShape('تصمیم‌گیر سریع و فرصت‌محور', 'احتمالاً انتظار برای تأیید یا نگه‌داشتن معامله تا هدف برایت دشوارتر از پیدا کردن موقعیت است. سرعت بالا گاهی ورود و خروج را از ساختار جدا می‌کند.', 'تشخیص سریع فرصت', 'برای واکنش‌دادن به بازار آماده‌ای و زمان زیادی در تردید نمی‌مانی.', 'یک تأیید بیشتر', 'در سه موقعیت بعدی، قبل از ورود منتظر بسته‌شدن کندل تأیید بمان؛ حتی اگر بخشی از حرکت را از دست بدهی.'),
    consistency: resultShape('معامله‌گر منعطف اما پراکنده', 'روش تو با شرایط تغییر می‌کند و همین انعطاف می‌تواند مقایسه نتایج را سخت کند. بدون تکرار یک فرایند ثابت، تشخیص اینکه چه چیزی واقعاً کار می‌کند دشوار است.', 'سازگاری با شرایط', 'روی یک الگوی خشک قفل نیستی و می‌توانی تغییر بازار را ببینی.', 'یک ستاپ، یک هفته', 'هفت روز فقط یک نوع موقعیت مشخص را ثبت کن؛ حتی موقعیت‌هایی را که معامله نکردی.'),
  };
  return variants[weakest];
}

function resultShape(title: string, summary: string, strength: string, strengthText: string, challenge: string, challengeText: string) { return { title, summary, strength, strengthText, challenge, challengeText }; }

function metricDescription(key: MetricKey) {
  return ({ discipline: 'فاصله میان برنامه‌ای که داری و کاری که واقعاً انجام می‌دهی.', risk: 'ثبات حجم، حد ضرر و سقف زیانی که پیش از ورود می‌پذیری.', emotion: 'واکنش تو به ترس، طمع، ضرر و حرکت ازدست‌رفته.', patience: 'توان انتظار برای تأیید و خروج مطابق برنامه.', consistency: 'تکرار یک فرایند قابل‌اندازه‌گیری در طول زمان.' } as Record<MetricKey, string>)[key];
}
