import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bird,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Crosshair,
  Eraser,
  Gauge,
  LineChart,
  Minus,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

import { usePublicSeo } from '../lib/seo';
import { trackPublicEvent } from '../lib/analytics';
import {
  DEMO_CANDLES,
  INITIAL_VISIBLE_CANDLES,
  PublicArenaChart,
  type DemoChartTool,
} from '../marketing/PublicArenaChart';
import { PublicFooter, PublicHeader } from '../marketing/PublicShell';

type Decision = 'buy' | 'sell' | 'wait';

const SEO_DATA = [
  {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: 'تمرین رایگان ترید طلا در میدان تصمیم گلدِمی',
    description: 'یک سناریوی تعاملی رایگان برای تمرین تحلیل چارت طلا، انتخاب خرید یا فروش و مشاهده نتیجه بدون پول واقعی.',
    url: 'https://goldemy.org/gold-trading-decision-arena',
    inLanguage: 'fa-IR',
    isAccessibleForFree: true,
    educationalLevel: 'مبتدی تا متوسط',
    learningResourceType: 'Interactive simulation',
    teaches: ['تحلیل چارت طلا', 'مدیریت ریسک', 'تصمیم‌گیری معاملاتی'],
    provider: { '@type': 'Organization', name: 'Goldemy', url: 'https://goldemy.org' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'گلدِمی', item: 'https://goldemy.org/' },
      { '@type': 'ListItem', position: 2, name: 'میدان تصمیم', item: 'https://goldemy.org/gold-trading-decision-arena' },
    ],
  },
];

export function DecisionArenaLanding() {
  usePublicSeo({
    title: 'تمرین ترید طلا رایگان | میدان تصمیم گلدِمی',
    description: 'در یک سناریوی رایگان، چارت طلا را تحلیل کن، ابزار رسم استفاده کن، تصمیم خرید یا فروش بگیر و نتیجه را بدون ثبت‌نام و پول واقعی ببین.',
    canonicalPath: '/gold-trading-decision-arena',
    keywords: 'آموزش ترید طلا, تمرین ترید طلا, شبیه ساز ترید طلا, تحلیل چارت طلا, میدان تصمیم, معامله طلا',
    jsonLd: SEO_DATA,
  });

  const [tool, setTool] = useState<DemoChartTool>('cursor');
  const [clearNonce, setClearNonce] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_CANDLES);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setVisibleCount((current) => {
        const next = Math.min(current + 1, DEMO_CANDLES.length);
        const last = DEMO_CANDLES[next - 1];
        const resolved = decision === 'wait'
          ? next >= DEMO_CANDLES.length - 1
          : decision === 'buy'
            ? last.high >= 2394
            : last.high >= 2394;
        if (resolved || next >= DEMO_CANDLES.length) {
          window.clearInterval(timer);
          setPlaying(false);
          setFinished(true);
          trackPublicEvent('arena_demo_completed', { decision: decision ?? 'none' });
        }
        return next;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [decision, playing]);

  const startPlayback = () => {
    if (!decision) {
      setNotice('قبل از پخش، تصمیم خودت را مشخص کن: خرید، فروش یا صبر.');
      return;
    }
    if (finished) return;
    setNotice('');
    trackPublicEvent('arena_demo_played', { decision });
    setPlaying(true);
  };

  const reset = () => {
    setPlaying(false);
    setFinished(false);
    setDecision(null);
    setVisibleCount(INITIAL_VISIBLE_CANDLES);
    setClearNonce((value) => value + 1);
    setTool('cursor');
    setNotice('');
  };

  const feedback = getFeedback(decision);

  return (
    <div className="min-h-screen bg-[#090c12] text-[#d8dbe3] selection:bg-amber-400/25" dir="rtl">
      <PublicHeader active="arena" />

      <main>
        <section className="relative overflow-hidden border-b border-white/8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_22%,rgba(245,158,11,0.13),transparent_32%),radial-gradient(circle_at_16%_80%,rgba(59,130,246,0.09),transparent_32%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.05fr_.95fr]">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1.5 text-[11px] font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" /> آموزش ترید طلا با تجربه، نه فقط تماشا
              </div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.35] text-white sm:text-5xl lg:text-[3.6rem]">
                تحلیل را بلدی؛ اما وقتی قیمت حرکت می‌کند <span className="text-amber-400">چه تصمیمی می‌گیری؟</span>
              </h1>
              <p className="mt-6 max-w-2xl text-sm leading-8 text-gray-300 sm:text-base">
                بیشتر آموزش‌های ترید طلا به تو می‌گویند حمایت و مقاومت چیست. مسئله از جایی شروع می‌شود که باید بدون دیدن آینده، با ترس و طمع خودت تصمیم بگیری. میدان تصمیم برای تمرین دقیقاً همین لحظه ساخته شده است.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#free-scenario" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-[#11151f] hover:bg-amber-300">
                  سناریوی رایگان را شروع کن <ArrowLeft className="h-4 w-4" />
                </a>
                <a href="/trade-dna-test" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/8">
                  تست Trade DNA
                </a>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-400">
                {['بدون ثبت‌نام', 'بدون پول واقعی', 'بدون هزینه API'].map((item) => (
                  <span key={item} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />{item}</span>
                ))}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-amber-400/6 blur-2xl" />
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111722] p-5 shadow-2xl shadow-black/40">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-amber-300">مسئله واقعی معامله‌گر</p>
                    <p className="mt-1 text-sm font-black text-white">دانستن با تصمیم‌گرفتن یکی نیست</p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-400/10"><AlertTriangle className="h-5 w-5 text-red-300" /></span>
                </div>
                <div className="space-y-3">
                  {[
                    ['بعد از شکست مقاومت وارد شوم یا صبر کنم؟', 'زمان‌بندی'],
                    ['حد ضرر را کجا بگذارم که احساسی نباشد؟', 'ریسک'],
                    ['اگر حرکت را از دست دادم دنبال قیمت بدوم؟', 'FOMO'],
                  ].map(([question, tag], index) => (
                    <div key={question} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/5 font-mono text-xs font-bold text-gray-400">{index + 1}</span>
                      <p className="flex-1 text-xs leading-6 text-gray-200">{question}</p>
                      <span className="text-[10px] text-gray-500">{tag}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/6 p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                  <p className="text-xs leading-6 text-gray-300"><strong className="text-white">راه‌حل:</strong> آینده را مخفی کن، تصمیم را ثبت کن، بعد بازار را جلو ببر و کیفیت فرایندت را ببین.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/8 bg-[#0c1017]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <span className="text-xs font-black text-amber-400">میدان تصمیم چیست؟</span>
              <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">بازار واقعی، آینده پنهان، تصمیم از خودت</h2>
              <p className="mt-4 text-sm leading-7 text-gray-400">یک بخش از چارت تاریخی جلویت قرار می‌گیرد. با ابزارها تحلیل می‌کنی، برنامه و جهت معامله را مشخص می‌کنی و سپس کندل‌ها یکی‌یکی جلو می‌روند. هدف، پیشگویی بازار نیست؛ تمرین نظم و تصمیم‌گیری است.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              {[
                { icon: LineChart, title: 'چارت را بخوان', text: 'روند، سطح و رفتار قیمت را بدون دیدن آینده بررسی کن.' },
                { icon: Target, title: 'برنامه بساز', text: 'جهت، حد ضرر و حد سود را قبل از حرکت بعدی مشخص کن.' },
                { icon: Play, title: 'بازار را جلو ببر', text: 'کندل‌ها پخش می‌شوند و نتیجه تصمیم تو آشکار می‌شود.' },
                { icon: Gauge, title: 'فرایند را بسنج', text: 'بازخورد روی نظم و منطق تصمیم است، نه فقط سود و زیان.' },
              ].map((item, index) => (
                <div key={item.title} className="rounded-2xl border border-white/8 bg-[#111722] p-5">
                  <div className="mb-5 flex items-center justify-between"><item.icon className="h-5 w-5 text-amber-300" /><span className="font-mono text-[10px] text-gray-600">0{index + 1}</span></div>
                  <h3 className="text-sm font-black text-white">{item.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-gray-400">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="free-scenario" className="scroll-mt-20 border-b border-white/8 py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <span className="inline-flex items-center gap-2 text-xs font-black text-amber-400"><Swords className="h-4 w-4" /> تجربه رایگان میدان تصمیم</span>
                <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">مقاومت شکسته؛ پولبک تمام شده یا شکست جعلی است؟</h2>
                <p className="mt-3 text-sm leading-7 text-gray-400">با ابزارهای زیر روی چارت تحلیل کن. سپس خرید، فروش یا صبر را انتخاب کن و دکمه پخش را بزن. این سناریو ثابت و آموزشی است.</p>
              </div>
              <div className="rounded-xl border border-sky-400/15 bg-sky-400/5 px-4 py-3 text-xs leading-6 text-sky-200">
                سرنخ: ساختار سقف و کف‌ها و ناحیه ۲۳۷۰ را بررسی کن.
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/8 bg-[#111722] p-2" aria-label="ابزارهای تحلیل چارت">
                  {([
                    ['cursor', MousePointer2, 'نشانگر'],
                    ['trend', LineChart, 'خط روند'],
                    ['level', Minus, 'سطح افقی'],
                  ] as const).map(([id, Icon, label]) => (
                    <button key={id} type="button" onClick={() => setTool(id)} aria-pressed={tool === id}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${tool === id ? 'bg-amber-400 text-[#11151f]' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                      <Icon className="h-4 w-4" />{label}
                    </button>
                  ))}
                  <button type="button" onClick={() => setClearNonce((value) => value + 1)} className="mr-auto flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 hover:bg-red-400/8 hover:text-red-300">
                    <Eraser className="h-4 w-4" />پاک‌کردن
                  </button>
                </div>

                <PublicArenaChart visibleCount={visibleCount} tool={tool} clearNonce={clearNonce} decision={decision} />
                <p className="text-[11px] leading-5 text-gray-500">برای خط روند دو نقطه و برای سطح افقی یک نقطه روی نمودار انتخاب کن. اعداد و حرکت سناریو صرفاً آموزشی‌اند.</p>
              </div>

              <aside className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                  <div className="mb-4 flex items-center gap-2"><Crosshair className="h-4 w-4 text-amber-300" /><h3 className="text-sm font-black text-white">تصمیم تو چیست؟</h3></div>
                  <div className="space-y-2">
                    <DecisionButton active={decision === 'buy'} disabled={playing || finished} onClick={() => { setDecision('buy'); trackPublicEvent('arena_decision_selected', { decision: 'buy' }); }} icon={TrendingUp} label="خرید می‌کنم" tone="buy" />
                    <DecisionButton active={decision === 'sell'} disabled={playing || finished} onClick={() => { setDecision('sell'); trackPublicEvent('arena_decision_selected', { decision: 'sell' }); }} icon={TrendingDown} label="فروش می‌کنم" tone="sell" />
                    <DecisionButton active={decision === 'wait'} disabled={playing || finished} onClick={() => { setDecision('wait'); trackPublicEvent('arena_decision_selected', { decision: 'wait' }); }} icon={Pause} label="فعلاً صبر می‌کنم" tone="wait" />
                  </div>

                  {decision && decision !== 'wait' && (
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      {[
                        ['ورود', '2379'],
                        ['حد ضرر', decision === 'buy' ? '2364' : '2394'],
                        ['حد سود', decision === 'buy' ? '2394' : '2364'],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-xl bg-black/20 px-2 py-2.5"><p className="text-[9px] text-gray-500">{label}</p><p className="mt-1 font-mono text-[11px] font-bold text-white">{value}</p></div>
                      ))}
                    </div>
                  )}

                  {notice && <p role="alert" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/6 px-3 py-2.5 text-[11px] leading-5 text-amber-200">{notice}</p>}

                  <button type="button" onClick={playing ? () => setPlaying(false) : startPlayback} disabled={finished}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3.5 text-sm font-black text-[#11151f] transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40">
                    {playing ? <><Pause className="h-4 w-4" />توقف پخش</> : <><Play className="h-4 w-4" />{visibleCount > INITIAL_VISIBLE_CANDLES ? 'ادامه پخش' : 'پخش آینده چارت'}</>}
                  </button>
                  {(visibleCount > INITIAL_VISIBLE_CANDLES || finished) && (
                    <button type="button" onClick={reset} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/8 py-2.5 text-xs font-bold text-gray-400 hover:bg-white/5 hover:text-white"><RotateCcw className="h-3.5 w-3.5" />شروع دوباره</button>
                  )}
                </div>

                {!finished ? (
                  <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-4">
                    <p className="text-xs font-bold text-white">قانون این تمرین</p>
                    <p className="mt-2 text-[11px] leading-6 text-gray-400">بعد از شروع پخش، تصمیمت قفل می‌شود. در بازار واقعی هم نمی‌توانی تصمیم گذشته را بعد از دیدن آینده عوض کنی.</p>
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border p-5 ${feedback.tone}`} aria-live="polite">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10"><Bird className="h-5 w-5 text-amber-300" /></span>
                      <div><p className="text-[10px] font-bold text-amber-300">بازخورد هوگو</p><h3 className="text-sm font-black text-white">{feedback.title}</h3></div>
                    </div>
                    <p className="text-xs leading-7 text-gray-200">{feedback.text}</p>
                    <div className="mt-4 flex items-center gap-2 rounded-xl bg-black/15 px-3 py-2.5 text-[11px] text-gray-300"><Check className="h-3.5 w-3.5 text-emerald-300" />آینده چارت از قبل ثابت بود؛ انتخاب تو هیچ تغییری در نتیجه ایجاد نکرد.</div>
                  </motion.div>
                )}
              </aside>
            </div>
          </div>
        </section>

        <section className="border-b border-white/8 bg-[#0c1017] py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
              <div>
                <span className="text-xs font-black text-amber-400">نسخه کامل چه فرقی دارد؟</span>
                <h2 className="mt-3 text-2xl font-black leading-10 text-white">یک برد آزمایشی چیزی را ثابت نمی‌کند؛ تکرار، الگوی تو را نشان می‌دهد</h2>
                <p className="mt-4 text-sm leading-7 text-gray-400">در گلدمی سناریوهای مختلف طلا را بدون دیدن آینده تمرین می‌کنی. تصمیم‌هایت در طول زمان کنار هم قرار می‌گیرند تا فقط نتیجه یک معامله، معیار قضاوت نباشد.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { icon: BarChart3, title: 'سناریوهای متنوع', text: 'شکست، پولبک، بازار رنج و موقعیت‌هایی که بهترین تصمیم، معامله نکردن است.' },
                  { icon: ShieldCheck, title: 'نمره فرایند', text: 'پایبندی به برنامه، کنترل ریسک و کیفیت تصمیم جدا از سود سنجیده می‌شود.' },
                  { icon: CircleDollarSign, title: 'بدون پول واقعی', text: 'اشتباه‌ها در محیط تمرینی رخ می‌دهند؛ نه جایی که سرمایه‌ات در خطر باشد.' },
                  { icon: Sparkles, title: 'اتصال به Trade DNA', text: 'تکرار تصمیم‌ها به شناخت دقیق‌تر عادت‌های معاملاتی تو کمک می‌کند.' },
                ].map((item) => (
                  <div key={item.title} className="rounded-2xl border border-white/8 bg-[#111722] p-5"><item.icon className="h-5 w-5 text-amber-300" /><h3 className="mt-4 text-sm font-black text-white">{item.title}</h3><p className="mt-2 text-xs leading-6 text-gray-400">{item.text}</p></div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-black text-white">پرسش‌های متداول درباره تمرین ترید طلا</h2>
            <div className="mt-8 space-y-3">
              {[
                ['آیا این سناریو سیگنال خرید طلاست؟', 'خیر. داده‌ها ثابت و برای آموزش طراحی شده‌اند. این صفحه هیچ توصیه خرید یا فروش و هیچ تضمین سودی ارائه نمی‌کند.'],
                ['برای استفاده از تمرین رایگان باید ثبت‌نام کنم؟', 'خیر. سناریوی همین صفحه بدون ثبت‌نام اجرا می‌شود. ثبت‌نام فقط برای سناریوهای بیشتر، ذخیره پیشرفت و تحلیل کامل لازم است.'],
                ['میدان تصمیم چه چیزی را آموزش می‌دهد؟', 'به‌جای حفظ‌کردن تعریف‌ها، تصمیم‌گیری بدون دیدن آینده، تعیین حد ضرر و حد سود و پایبندی به برنامه را تمرین می‌کنی.'],
                ['آیا نتیجه با هوش مصنوعی ساخته می‌شود؟', 'در نمونه رایگان خیر. نتیجه و پیام هوگو از چند پاسخ ثابت و از پیش‌طراحی‌شده انتخاب می‌شود و هیچ API پولی فراخوانی نمی‌شود.'],
              ].map(([question, answer]) => (
                <details key={question} className="group rounded-2xl border border-white/8 bg-[#111722] p-5"><summary className="cursor-pointer list-none text-sm font-bold text-white">{question}</summary><p className="mt-3 border-t border-white/8 pt-3 text-xs leading-7 text-gray-400">{answer}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/8 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_80%_0%,rgba(245,158,11,0.18),transparent_35%),#111722] p-7 sm:p-10">
            <div className="grid gap-7 sm:grid-cols-[1fr_auto] sm:items-center">
              <div><p className="text-xs font-black text-amber-300">قدم بعدی</p><h2 className="mt-2 text-2xl font-black text-white">یک سناریو نتیجه را نشان داد؛ حالا الگوی تصمیم‌هایت را بساز</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-gray-400">با ثبت‌نام رایگان، سناریوهای بیشتر را اجرا کن و تصمیم‌هایت را به Trade DNA متصل کن.</p></div>
              <a href="/#login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-sm font-black text-[#11151f] hover:bg-amber-300">شروع رایگان <ArrowLeft className="h-4 w-4" /></a>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter><a href="/trade-dna-test" className="text-violet-300 hover:text-violet-200">تست رایگان Trade DNA</a></PublicFooter>
    </div>
  );
}

function DecisionButton({ active, disabled, onClick, icon: Icon, label, tone }: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: typeof TrendingUp;
  label: string;
  tone: Decision;
}) {
  const activeClass = tone === 'buy'
    ? 'border-emerald-400/45 bg-emerald-400/10 text-emerald-200'
    : tone === 'sell'
      ? 'border-red-400/45 bg-red-400/10 text-red-200'
      : 'border-sky-400/45 bg-sky-400/10 text-sky-200';
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-pressed={active}
      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-right text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${active ? activeClass : 'border-white/8 bg-black/15 text-gray-300 hover:border-white/20 hover:bg-white/5'}`}>
      <Icon className="h-4 w-4" />{label}{active && <Check className="mr-auto h-3.5 w-3.5" />}
    </button>
  );
}

function getFeedback(decision: Decision | null) {
  if (decision === 'buy') return {
    title: 'حد سود لمس شد؛ اما نکته اصلی جای دیگری است',
    text: 'تو در جهت ساختار صعودی و بعد از برگشت قیمت به ناحیه شکسته‌شده وارد شدی. حد ضرر پایین ساختار و حد سود از قبل مشخص بود. این بار نتیجه هم با فرایند همراه شد؛ ولی یک معامله سودده هنوز استراتژی را اثبات نمی‌کند.',
    tone: 'border-emerald-400/25 bg-emerald-400/7',
  };
  if (decision === 'sell') return {
    title: 'حد ضرر فعال شد؛ فروش برخلاف ساختار بود',
    text: 'شکست مقاومت، پولبک و حفظ کف بالاتر نشانه‌هایی بودند که فروش را پرریسک می‌کردند. نکته مثبت این است که حد ضرر داشتی و اجازه ندادی یک تحلیل اشتباه به زیان کنترل‌نشده تبدیل شود.',
    tone: 'border-red-400/25 bg-red-400/7',
  };
  return {
    title: 'بازار حرکت کرد و تو بیرون ماندی',
    text: 'صبر همیشه اشتباه نیست. اگر تأیید کافی ندیدی، معامله نکردن یک تصمیم معتبر است. اینجا حرکت صعودی ادامه پیدا کرد؛ اما از دست دادن یک فرصت بسیار بهتر از ورود بدون برنامه است.',
    tone: 'border-sky-400/25 bg-sky-400/7',
  };
}
