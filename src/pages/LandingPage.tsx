/**
 * Goldemy — صفحه‌ی معرفی و ورود
 *
 * تنها صفحه‌ای که کاربرِ وارد‌نشده می‌بیند. ورود دو مرحله‌ای است (شماره، بعد کد)
 * و هر دو مرحله در همین کامپوننت‌اند تا کاربر حس «صفحه عوض شد» نگیرد.
 */

import { useState } from 'react';

import {
  CheckCircle2,
  Activity,
  Brain,
  Bot,
  Send,
  Instagram,
  LifeBuoy,
} from 'lucide-react';

import { AnimatedLogoMark } from '../ui/LogoTransition';
import { useSiteContent, pick } from '../lib/useSiteContent';

export function LandingPage({ onLoginSuccess, backendUrl }: { onLoginSuccess: (phone: string, token: string) => void; backendUrl: string }) {
  const { items: footerItems } = useSiteContent('footer');
  const { items: landingItems } = useSiteContent('landing');
  const footerText = pick(footerItems, 'text', 'گلدِمی یک محیط تمرینی است. هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود.');
  const footerCtaLabel = pick(footerItems, 'ctaLabel', 'شروع رایگان ←');
  const supportUrl = pick(footerItems, 'supportUrl', '');
  const telegramUrl = pick(footerItems, 'telegramUrl', '');
  const instagramUrl = pick(footerItems, 'instagramUrl', '');
  const headerCta = pick(landingItems, 'headerCta', 'ورود');

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async () => {
    if (!/^09\d{9}$/.test(phone)) { setError('شماره باید 11 رقم و با 09 شروع شود'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/send-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
      const data = await res.json();
      if (res.ok) { setStep('otp'); setError(''); } else { setError(data.error || data.message || 'خطا در ارسال کد'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 5) { setError('کد 5 رقمی وارد کنید'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, code: otp }) });
      const data = await res.json();
      if (res.ok && data.accessToken) {
        onLoginSuccess(phone, data.accessToken);
      } else { setError(data.error || data.message || 'کد اشتباه است'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  const loginCard = (
    <div id="login" className="w-full max-w-sm bg-surface-raised border border-line rounded-2xl p-6 shadow-2xl text-center scroll-mt-8">
      <h2 className="text-lg font-black text-ink mb-1">{step === 'phone' ? 'رایگان شروع کن' : 'کد را وارد کن'}</h2>
      <p className="text-[11px] text-muted mb-5">
        {step === 'phone' ? 'فقط شماره‌ی موبایل — بدون کارت بانکی، بدون هزینه' : `کد پنج‌رقمی به ${phone} فرستاده شد`}
      </p>
      {step === 'phone' ? (
        <div className="space-y-4">
          <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="09123456789" className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-ink text-center font-mono outline-none focus:border-brand/50" maxLength={11} />
          <button onClick={handleSendOtp} disabled={phone.length < 10 || loading} className="w-full bg-brand hover:bg-brand text-surface font-black py-3 rounded-xl disabled:opacity-50 transition-colors cursor-pointer">{loading ? '...' : 'ارسال کد'}</button>
        </div>
      ) : (
        <div className="space-y-4">
          <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345" className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-ink text-center font-mono tracking-widest outline-none focus:border-brand/50" maxLength={5} />
          <button onClick={handleVerifyOtp} disabled={otp.length !== 5 || loading} className="w-full bg-brand hover:bg-brand text-surface font-black py-3 rounded-xl disabled:opacity-50 transition-colors cursor-pointer">{loading ? '...' : 'تایید و ورود'}</button>
          <button onClick={() => { setStep('phone'); setOtp(''); setError(''); }} className="w-full text-xs text-muted hover:text-ink cursor-pointer">تغییر شماره</button>
        </div>
      )}
      {error && <p className="text-xs text-alert text-center mt-4">{error}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-sunken text-ink-2" dir="rtl">
      <header className="border-b border-line bg-surface-raised/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-7 h-7 object-contain" />
            <span className="text-lg font-extrabold text-ink">Gold<span className="text-brand">emy</span></span>
          </div>
          <a href="#login" className="text-xs font-bold bg-brand hover:bg-brand text-surface px-4 py-2 rounded-lg transition-colors">{headerCta}</a>
        </div>
      </header>

      {/* ── معرفی ──
          پیش‌تر کسی که از گوگل می‌آمد فقط یک فیلد شماره موبایل می‌دید: نه می‌فهمید
          اینجا چیست، نه چرا باید شماره‌اش را بدهد. این بخش قبل از فرم، به همان
          سه سؤال جواب می‌دهد: اینجا چیست، برای کیست، چقدر هزینه دارد. */}
      <section className="max-w-6xl mx-auto px-5 py-12 sm:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <div>
          {/* اولین چیزی که تازه‌وارد می‌بیند، نشان است که خودش را می‌کشد — همان
              انیمیشنی که بعداً موقع جابه‌جایی بین صفحه‌ها هم می‌بیند. */}
          <div className="mb-5"><AnimatedLogoMark size={64} /></div>
          <span className="inline-block text-[11px] font-bold tracking-widest text-brand border border-brand/40 rounded-full px-3 py-1 mb-5">
            شبیه‌ساز معاملات طلای آبشده
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-ink leading-[1.25] mb-5" style={{ textWrap: 'balance' } as React.CSSProperties}>
            با <span className="text-brand">25 میلیون</span> سرمایه‌ی تمرینی،
            معامله‌گری طلا را بدون ریسک واقعی یاد بگیر
          </h1>
          <p className="text-sm text-muted leading-relaxed mb-7 max-w-lg">
            قیمت‌ها همان قیمت واقعی بازار تهران است — مظنه‌ی آبشده، اونس جهانی و دلار، زنده.
            تفاوتش این است که اینجا اشتباه کردن هزینه‌ای ندارد، و بعد از هر معامله یک مربی
            به تو می‌گوید چه اشتباهی کردی.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 mb-8">
            {[
              { icon: Activity, title: 'قیمت زنده', body: 'مظنه‌ی واقعی بازار، نه عدد ساختگی' },
              { icon: Brain, title: 'تحلیل رفتار', body: 'طمع و ترس و انضباطت اندازه‌گیری می‌شود' },
              { icon: Bot, title: 'مربی هوشمند', body: 'بر اساس معاملات خودت راهنمایی می‌کند' },
            ].map((f) => (
              <div key={f.title} className="bg-surface-raised border border-line rounded-xl p-3.5">
                <f.icon className="w-4 h-4 text-brand mb-2" />
                <p className="text-xs font-bold text-ink mb-1">{f.title}</p>
                <p className="text-[11px] text-muted leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-muted">
            {['بدون کارت بانکی', 'بدون پول واقعی', 'مخصوص بازار ایران'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-brand" /> {t}</span>
            ))}
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">{loginCard}</div>
      </section>

      {/* ── این‌جا چه اتفاقی می‌افتد ── */}
      <section className="border-t border-line bg-surface/40">
        <div className="max-w-6xl mx-auto px-5 py-12">
          <h2 className="text-lg font-black text-ink mb-1.5">این‌جا چه اتفاقی می‌افتد؟</h2>
          <p className="text-xs text-muted mb-8">چهار قدم، از اولین معامله تا شناختن الگوی رفتاری خودت.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { t: 'معامله می‌کنی', b: 'با قیمت واقعی بازار، در ترمینالی که مثل ترمینال‌های حرفه‌ای کار می‌کند.' },
              { t: 'می‌نویسی چرا', b: 'برای هر معامله دلیل و احساست را ثبت می‌کنی. یادگیری واقعی همین‌جاست.' },
              { t: 'الگویت پیدا می‌شود', b: 'از روی معاملات واقعی‌ات، طمع و ترس و انضباطت اندازه‌گیری می‌شود.' },
              { t: 'مربی راهنمایی می‌کند', b: 'با تکیه بر همان اعداد، نه توصیه‌های کلی اینترنتی.' },
            ].map((s, i) => (
              <div key={s.t} className="bg-surface-raised border border-line rounded-xl p-4">
                <span className="text-[11px] font-mono font-bold text-brand/70">{i + 1}</span>
                <p className="text-sm font-bold text-ink mt-1.5 mb-1.5">{s.t}</p>
                <p className="text-[11px] text-muted leading-relaxed">{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ⚠️ تنها راهِ *داخلیِ* رسیدن به صفحه‌های عمومی. تا امروز `/gold-price`،
          `/learn` و صفحه‌های دوره فقط از راهِ sitemap شناخته می‌شدند — یعنی
          صفحه‌ی یتیم: گوگل پیدایشان می‌کند ولی چون هیچ صفحه‌ای به آن‌ها لینک
          نداده، اهمیتشان را صفر حساب می‌کند. صفحه‌ی فرود پرقدرت‌ترین صفحه‌ی
          سایت است و اعتبارش فقط از همین لینک‌ها به بقیه می‌رسد.

          ⚠️ و <a> واقعی است نه دکمه‌ی مسیریابِ کلاینت: خزنده جاوااسکریپت را
          اجرا نمی‌کند، href می‌خواند. */}
      <nav aria-label="صفحه‌های عمومی" className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 py-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-muted">
          <span className="text-ink-2 font-semibold">بیشتر بخوان:</span>
          <a href="/gold-price" className="hover:text-brand transition-colors">قیمت لحظه‌ای طلای آبشده</a>
          <a href="/learn" className="hover:text-brand transition-colors">واژه‌نامه‌ی بازار طلا</a>
          <a href="/course" className="hover:text-brand transition-colors">دوره‌های آموزشی</a>
          <a href="/gold-trading-decision-arena" className="hover:text-brand transition-colors">تمرین رایگان ترید طلا</a>
          <a href="/trade-dna-test" className="hover:text-brand transition-colors">تست رایگان Trade DNA</a>
          <a href="/learn/mazaneh" className="hover:text-brand transition-colors">مظنه چیست؟</a>
          <a href="/learn/abshodeh" className="hover:text-brand transition-colors">طلای آبشده چیست؟</a>
          <a href="/learn/hade-zarar" className="hover:text-brand transition-colors">حد ضرر</a>
        </div>
      </nav>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 py-7 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <p className="text-[11px] text-muted">{footerText}</p>
            {(supportUrl || telegramUrl || instagramUrl) && (
              <div className="flex items-center gap-3">
                {supportUrl && (
                  <a href={supportUrl} target="_blank" rel="noopener noreferrer" title="پشتیبانی" className="text-muted hover:text-brand transition-colors">
                    <LifeBuoy className="h-3.5 w-3.5" />
                  </a>
                )}
                {telegramUrl && (
                  <a href={telegramUrl} target="_blank" rel="noopener noreferrer" title="تلگرام" className="text-muted hover:text-info transition-colors">
                    <Send className="h-3.5 w-3.5" />
                  </a>
                )}
                {instagramUrl && (
                  <a href={instagramUrl} target="_blank" rel="noopener noreferrer" title="اینستاگرام" className="text-muted hover:text-brand transition-colors">
                    <Instagram className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
          <a href="#login" className="text-xs font-bold text-brand hover:text-brand">{footerCtaLabel}</a>
        </div>
      </footer>
    </div>
  );
}

