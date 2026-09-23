/**
 * Goldemy — صفحه فرود و ورود
 *
 * تجربه‌ی ورود باید قبل از درخواست شماره موبایل سه چیز را روشن کند: گلدِمی
 * چیست، هوگو چگونه کمک می‌کند و شروع‌کردن چه تعهدی می‌خواهد. منطق OTP عمداً
 * همین‌جا و بدون تغییر قرارداد سرور نگه داشته شده است.
 */

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Bot,
  Brain,
  CheckCircle2,
  Fingerprint,
  GraduationCap,
  Instagram,
  KeyRound,
  LifeBuoy,
  LineChart,
  Lock,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';

import { useSiteContent, pick } from '../lib/useSiteContent';
import { HugoPortrait } from '../hugo/HugoPortrait';
import { ConstellationGrid } from '../marketing/ConstellationGrid';
import { PriceTape } from '../marketing/PriceTape';
import { Reveal } from '../ui/Reveal';
import { LandingHugo } from '../marketing/LandingHugo';

export function LandingPage({ onLoginSuccess, backendUrl }: { onLoginSuccess: (phone: string, token: string) => void; backendUrl: string }) {
  const { items: footerItems } = useSiteContent('footer');
  const { items: landingItems } = useSiteContent('landing');
  const footerText = pick(footerItems, 'text', 'گلدِمی یک محیط تمرینی است. هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود.');
  const footerCtaLabel = pick(footerItems, 'ctaLabel', 'شروع رایگان ←');
  const supportUrl = pick(footerItems, 'supportUrl', '');
  const telegramUrl = pick(footerItems, 'telegramUrl', '');
  const instagramUrl = pick(footerItems, 'instagramUrl', '');
  const headerCta = pick(landingItems, 'headerCta', 'شروع رایگان');

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // هوگو باید بداند کاربر همین حالا داخلِ کدام ورودی است — تنها سیگنالی که از
  // خودِ DOM خوانده نمی‌شود و باید بالا بیاید.
  const [focused, setFocused] = useState(false);

  const phoneValid = /^09\d{9}$/.test(phone);
  const otpValid = /^\d{5}$/.test(otp);

  const handleSendOtp = async () => {
    if (!phoneValid) { setError('شماره باید 11 رقم و با 09 شروع شود'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/send-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
      const data = await res.json();
      if (res.ok) { setStep('otp'); setError(''); } else { setError(data.error || data.message || 'خطا در ارسال کد'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    if (!otpValid) { setError('کد 5 رقمی را وارد کن'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, code: otp }) });
      const data = await res.json();
      if (res.ok && data.accessToken) {
        onLoginSuccess(phone, data.accessToken);
      } else { setError(data.error || data.message || 'کد واردشده درست نیست'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  const resetPhone = () => {
    setStep('phone');
    setOtp('');
    setError('');
  };

  const loginCard = (
    <div className="auth-panel relative -mt-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-caption font-black text-brand">
            {step === 'phone' ? <Phone className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
            {step === 'phone' ? 'ورود یا ساخت حساب' : 'تأیید شماره موبایل'}
          </div>
          <h2 className="text-xl font-black text-ink">{step === 'phone' ? 'زمین تمرینت را بساز' : 'کد را وارد کن'}</h2>
          <p className="mt-1.5 text-caption leading-5 text-muted">
            {step === 'phone' ? 'رایگان، بدون کارت بانکی و بدون پول واقعی' : `کد پنج‌رقمی برای ${phone} ارسال شد`}
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-brand/20 bg-brand/10 text-brand">
          {step === 'phone' ? <Sparkles className="h-4.5 w-4.5" /> : <ShieldCheck className="h-4.5 w-4.5" />}
        </span>
      </div>

      <ol className="auth-steps" aria-label="مراحل ورود">
        <li aria-current={step === 'phone' ? 'step' : undefined} className={step === 'phone' ? 'is-current' : 'is-complete'}><span>01</span> شماره موبایل</li>
        <li aria-current={step === 'otp' ? 'step' : undefined} className={step === 'otp' ? 'is-current' : ''}><span>02</span> تأیید و ورود</li>
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        {step === 'phone' ? (
          <motion.div key="phone" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-3">
            <label htmlFor="landing-phone" className="block text-caption font-bold text-ink-2">شماره موبایل</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="landing-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                dir="ltr"
                value={phone}
                onChange={(event) => { setPhone(event.target.value.replace(/\D/g, '')); if (error) setError(''); }}
                onKeyDown={(event) => { if (event.key === 'Enter' && phoneValid && !loading) handleSendOtp(); }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="09123456789"
                aria-invalid={Boolean(error)}
                className="h-13 w-full rounded-xl border border-line bg-surface-sunken px-11 text-center font-mono text-base text-ink outline-none transition-colors placeholder:text-muted/55 focus:border-brand/60"
                maxLength={11}
              />
              {phoneValid && <CheckCircle2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-up" />}
            </div>
            <button type="button" onClick={handleSendOtp} disabled={!phoneValid || loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-black text-surface transition-all hover:bg-brand-soft active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? 'در حال ارسال…' : <>ارسال کد ورود <ArrowLeft className="h-4 w-4" /></>}
            </button>
          </motion.div>
        ) : (
          <motion.div key="otp" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-3">
            <label htmlFor="landing-otp" className="block text-caption font-bold text-ink-2">کد تأیید پنج‌رقمی</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="landing-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                value={otp}
                onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '')); if (error) setError(''); }}
                onKeyDown={(event) => { if (event.key === 'Enter' && otpValid && !loading) handleVerifyOtp(); }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="12345"
                aria-invalid={Boolean(error)}
                className="h-13 w-full rounded-xl border border-line bg-surface-sunken px-11 text-center font-mono text-xl tracking-[.55em] text-ink outline-none transition-colors placeholder:tracking-[.35em] placeholder:text-muted/45 focus:border-brand/60"
                maxLength={5}
                autoFocus
              />
              {otpValid && <CheckCircle2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-up" />}
            </div>
            <button type="button" onClick={handleVerifyOtp} disabled={!otpValid || loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-black text-surface transition-all hover:bg-brand-soft active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? 'در حال بررسی…' : <>تأیید و ورود <ArrowLeft className="h-4 w-4" /></>}
            </button>
            <button type="button" onClick={resetPhone} className="w-full rounded-lg py-2 text-caption font-bold text-muted transition-colors hover:bg-white/[.03] hover:text-ink">تغییر شماره موبایل</button>
          </motion.div>
        )}
      </AnimatePresence>

      {error && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-3 rounded-xl border border-down/20 bg-down/8 px-3 py-2.5 text-caption leading-5 text-down-text">{error}</motion.p>}

      <div className="mt-5 flex items-start justify-center gap-2 border-t border-line pt-4 text-caption leading-6 text-muted"><Lock className="mt-1.5 h-3 w-3 shrink-0" />شماره فقط برای ورود امن و نگهداری پیشرفت استفاده می‌شود.</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-sunken text-ink-2" dir="rtl">
      <header className="sticky top-0 z-50 border-b border-white/8 bg-surface-sunken/82 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2.5" aria-label="صفحه اصلی گلدِمی">
            <img src="/logo-mark.png" alt="" width={36} height={36} className="h-8 w-8 object-contain" />
            <span className="text-lg font-black tracking-tight text-ink">Gold<span className="text-brand">emy</span></span>
          </a>
          <nav className="hidden items-center gap-6 text-caption font-bold text-muted md:flex" aria-label="ناوبری اصلی">
            <a href="/course" className="transition-colors hover:text-ink">مسیر آموزش</a>
            <a href="/gold-trading-decision-arena" className="transition-colors hover:text-ink">میدان تصمیم</a>
            <a href="/trade-dna-test" className="transition-colors hover:text-ink">Trade DNA</a>
          </nav>
          <a href="#login" className="btn-shine inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-black text-surface transition-colors hover:bg-brand-soft">{headerCta}<ArrowLeft className="h-3.5 w-3.5" /></a>
        </div>
      </header>

      {/* ⚠️ زیرِ هدر و نه داخلش: هدر sticky است و نوارِ متحرکِ چسبان هنگامِ خواندن
          حواس را پرت می‌کند. یک‌بار در بالای صفحه دیده می‌شود و کنار می‌رود. */}
      <PriceTape />

      <main>
        <section className="relative overflow-hidden border-b border-white/8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_77%_20%,rgba(212,166,42,.13),transparent_32%),radial-gradient(circle_at_13%_55%,rgba(168,85,247,.08),transparent_27%)]" />
          <ConstellationGrid />
          <div className="relative mx-auto grid max-w-7xl gap-11 px-4 py-10 sm:px-6 sm:py-14 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-16 lg:py-16">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/8 px-3 py-1.5 text-caption font-black text-brand"><Sparkles className="h-3.5 w-3.5" />هوگو؛ مربی تصمیم‌های معاملاتی تو</div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.32] text-ink sm:text-5xl lg:text-[3.45rem]">
                قبل از اینکه با پول واقعی معامله کنی، <span className="text-brand">تصمیم‌هایت را تمرین کن</span>
              </h1>
              <p className="mt-6 max-w-2xl text-sm leading-8 text-muted sm:text-base">
                گلدِمی یک زمین تمرین برای معامله‌گران طلای ایران است. با 25 میلیون سرمایه مجازی روی قیمت واقعی بازار معامله می‌کنی؛ هوگو هم به‌جای سیگنال‌دادن، رفتار و تصمیم‌های خودت را به تو نشان می‌دهد.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#login" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-black text-surface transition-colors hover:bg-brand-soft">رایگان شروع کن <ArrowLeft className="h-4 w-4" /></a>
                <a href="/gold-trading-decision-arena" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-5 py-3.5 text-sm font-bold text-ink transition-colors hover:bg-white/[.065]"><Target className="h-4 w-4 text-brand" />اول یک سناریو امتحان کن</a>
              </div>

              <div className="landing-benefits mt-8 grid max-w-2xl sm:grid-cols-3">
                {[
                  { icon: Activity, title: 'قیمت واقعی', text: 'مظنه، اونس و دلار بازار' },
                  { icon: ShieldCheck, title: 'ریسک مجازی', text: 'اشتباه بدون زیان واقعی' },
                  { icon: Brain, title: 'رفتار قابل‌اندازه‌گیری', text: 'ترس، طمع، صبر و انضباط' },
                ].map((item) => <div key={item.title} className="landing-benefit py-4 sm:px-4"><item.icon className="h-4 w-4 text-brand" /><p className="mt-3 text-xs font-black text-ink">{item.title}</p><p className="mt-1 text-caption leading-5 text-muted">{item.text}</p></div>)}
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-caption text-muted">
                {['بدون کارت بانکی', 'بدون پول واقعی', 'مخصوص بازار ایران'].map((item) => <span key={item} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand" />{item}</span>)}
              </div>
            </div>

            <div id="login" className="scroll-mt-24">
              <LandingHugo
                step={step}
                loading={loading}
                hasError={Boolean(error)}
                ready={step === 'phone' ? phoneValid : otpValid}
                focused={focused}
              />
              {loginCard}
            </div>
          </div>
        </section>

        <section className="border-b border-white/8 bg-surface py-14 sm:py-20">
          <Reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="text-xs font-black text-brand">گلدِمی چه فرقی دارد؟</span>
              <h2 className="mt-3 text-2xl font-black text-ink sm:text-3xl">فقط نمودار نمی‌بینی؛ خودت را وسط تصمیم می‌بینی</h2>
              <p className="mt-4 text-sm leading-7 text-muted">آموزش، تمرین و بازخورد رفتاری در یک مسیر به هم متصل‌اند تا دانسته‌هایت به مهارت تبدیل شوند.</p>
            </div>

            <div className="landing-features mt-10">
              {[
                { icon: LineChart, number: '01', title: 'بازار را تمرین می‌کنی', text: 'با داده و قیمت واقعی، اما سرمایه مجازی؛ همان فشار تصمیم بدون هزینه مالی.' },
                { icon: Fingerprint, number: '02', title: 'الگوی خودت را می‌بینی', text: 'Trade DNA از تکرار رفتارها می‌فهمد کجا عجله، طمع یا ترس وارد تصمیم می‌شود.' },
                { icon: Bot, number: '03', title: 'بازخورد مرتبط می‌گیری', text: 'هوگو براساس همان کاری که انجام دادی راهنمایی می‌کند، نه توصیه‌های کلی اینترنتی.' },
              ].map((item) => (
                <article key={item.title} className="landing-feature">
                  <div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand"><item.icon className="h-5 w-5" /></span><span className="font-mono text-caption text-muted/55">{item.number}</span></div>
                  <h3 className="mt-5 text-base font-black text-ink">{item.title}</h3><p className="mt-3 text-xs leading-7 text-muted">{item.text}</p>
                </article>
              ))}
            </div>
          </div>
          </Reveal>
        </section>

        <section className="border-b border-white/8 bg-surface-sunken py-14 sm:py-20">
          <Reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-9 lg:grid-cols-[.75fr_1.25fr] lg:items-start">
              <div>
                <span className="text-xs font-black text-brand">مسیر تو در گلدِمی</span>
                <h2 className="mt-3 text-2xl font-black leading-10 text-ink">هر مرحله، جواب یک سؤال واقعی معامله‌گر</h2>
                <p className="mt-4 text-sm leading-7 text-muted">از اولین معامله تا پیدا کردن الگوهای رفتاری، مسیر کوتاه و قابل‌فهم می‌ماند. هوگو در هر مرحله فقط همان چیزی را می‌گوید که همان لحظه لازم داری.</p>
              </div>
              <div className="landing-steps">
                {[
                  { icon: Activity, title: 'معامله کن', text: 'در ترمینال تمرینی و با قیمت بازار.' },
                  { icon: GraduationCap, title: 'دلیل را ثبت کن', text: 'قبل و بعد معامله، منطق و احساست را بنویس.' },
                  { icon: Fingerprint, title: 'الگو را پیدا کن', text: 'تصمیم‌های تکراری به Trade DNA تبدیل می‌شوند.' },
                  { icon: Bot, title: 'تمرین بعدی را بگیر', text: 'هوگو نقطه ضعف را به یک تمرین عملی وصل می‌کند.' },
                ].map((item, index) => <div key={item.title} className="landing-step flex gap-5 py-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/20 bg-brand/8 text-brand"><item.icon className="h-4.5 w-4.5" /></span><div><p className="text-caption font-mono text-muted">مرحله {index + 1}</p><h3 className="mt-1 text-sm font-black text-ink">{item.title}</h3><p className="mt-1.5 text-caption leading-6 text-muted">{item.text}</p></div></div>)}
              </div>
            </div>
          </div>
          </Reveal>
        </section>

        <section className="border-b border-white/8 bg-surface py-14 sm:py-20">
          <Reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-9 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div><span className="text-xs font-black text-brand">قبل از ثبت‌نام امتحان کن</span><h2 className="mt-3 text-2xl font-black text-ink">دو تجربه رایگان برای شناخت گلدِمی</h2></div>
              <p className="max-w-xl text-xs leading-6 text-muted">بدون شماره موبایل وارد یک سناریوی واقعی شو یا تصویر اولیه رفتار معاملاتی خودت را ببین.</p>
            </div>
            <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
              <a href="/gold-trading-decision-arena" className="group grid overflow-hidden rounded-xl border border-brand/20 bg-surface-raised p-6 transition-colors hover:border-brand/50 sm:grid-cols-[1fr_130px] sm:items-center sm:p-8">
                <div><span className="text-caption font-black text-brand">میدان تصمیم</span><h3 className="mt-2 text-xl font-black text-ink">چارت را تحلیل کن؛ بعد آینده را پخش کن</h3><p className="mt-3 text-xs leading-7 text-muted">یک بازه تاریخی واقعی، ابزارهای کامل چارت و تصمیم خرید، فروش یا صبر.</p><span className="mt-5 inline-flex items-center gap-1.5 text-xs font-black text-brand">شروع سناریو <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" /></span></div>
                <HugoPortrait mood="thinking" seed={0} size={128} className="mx-auto mt-4 sm:mt-0" />
              </a>
              <a href="/trade-dna-test" className="group grid border-y border-line py-6 transition-colors hover:border-ai/50 sm:grid-cols-[1fr_130px] sm:items-center sm:py-8">
                <div><span className="text-caption font-black text-ai-text">Trade DNA</span><h3 className="mt-2 text-xl font-black text-ink">بفهم کدام رفتار، نتیجه را تغییر می‌دهد</h3><p className="mt-3 text-xs leading-7 text-muted">هشت سؤال کوتاه و یک نمودار فوری از انضباط، ریسک، هیجان، صبر و ثبات.</p><span className="mt-5 inline-flex items-center gap-1.5 text-xs font-black text-ai-text">شروع تست <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" /></span></div>
                <HugoPortrait mood="confused" seed={1} size={128} className="mx-auto mt-4 sm:mt-0" />
              </a>
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      <nav aria-label="صفحه‌های عمومی" className="border-b border-white/8 bg-surface-sunken">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 text-caption text-muted sm:px-6">
          <span className="font-semibold text-ink-2">بیشتر بخوان:</span>
          <a href="/gold-price" className="transition-colors hover:text-brand">قیمت لحظه‌ای طلای آبشده</a>
          <a href="/learn" className="transition-colors hover:text-brand">واژه‌نامه بازار طلا</a>
          <a href="/course" className="transition-colors hover:text-brand">دوره‌های آموزشی</a>
          <a href="/gold-trading-decision-arena" className="transition-colors hover:text-brand">تمرین رایگان ترید طلا</a>
          <a href="/trade-dna-test" className="transition-colors hover:text-brand">تست رایگان Trade DNA</a>
          <a href="/learn/mazaneh" className="transition-colors hover:text-brand">مظنه چیست؟</a>
          <a href="/learn/abshodeh" className="transition-colors hover:text-brand">طلای آبشده چیست؟</a>
          <a href="/learn/hade-zarar" className="transition-colors hover:text-brand">حد ضرر</a>
        </div>
      </nav>

      <footer className="bg-surface-sunken">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <p className="max-w-3xl text-caption leading-6 text-muted">{footerText}</p>
            {(supportUrl || telegramUrl || instagramUrl) && <div className="flex items-center gap-3">
              {supportUrl && <a href={supportUrl} target="_blank" rel="noopener noreferrer" title="پشتیبانی" className="text-muted transition-colors hover:text-brand"><LifeBuoy className="h-3.5 w-3.5" /></a>}
              {telegramUrl && <a href={telegramUrl} target="_blank" rel="noopener noreferrer" title="تلگرام" className="text-muted transition-colors hover:text-info"><Send className="h-3.5 w-3.5" /></a>}
              {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer" title="اینستاگرام" className="text-muted transition-colors hover:text-brand"><Instagram className="h-3.5 w-3.5" /></a>}
            </div>}
          </div>
          <a href="#login" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand/20 bg-brand/8 px-4 py-2.5 text-xs font-black text-brand transition-colors hover:bg-brand/12">{footerCtaLabel}<ArrowLeft className="h-3.5 w-3.5" /></a>
        </div>
      </footer>
    </div>
  );
}
