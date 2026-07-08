import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Smartphone,
  Key,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Award,
  ShieldCheck,
  Clock,
  Loader2
} from 'lucide-react';

interface LandingPageProps {
  onLoginSuccess: (phone: string, token: string) => void;
  backendUrl: string;
}

export default function LandingPageComponent({ onLoginSuccess, backendUrl }: LandingPageProps) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [isSmsSent, setIsSmsSent] = useState(false);
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [smsError, setSmsError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'landing' | 'login'>('landing');

  // Countdown timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (smsCountdown > 0) {
      interval = setInterval(() => setSmsCountdown(prev => prev - 1), 1000);
    } else {
      setIsSmsSent(false);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [smsCountdown]);

  // ── Step 1: Send OTP via real backend API ──
  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsError('');

    if (!phone.startsWith('09') || phone.length !== 11) {
      setSmsError('شماره باید با ۰۹ شروع شده و ۱۱ رقم باشد.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });

      const data = await res.json();

      if (!res.ok) {
        setSmsError(data.error || 'خطا در ارسال کد. دوباره تلاش کنید.');
        return;
      }

      setIsSmsSent(true);
      setSmsCountdown(120);
    } catch (err) {
      setSmsError('خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step 2: Verify OTP via real backend API ──
  const handleVerifyAndEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsError('');

    if (code.length !== 5) {
      setSmsError('کد تایید باید ۵ رقم باشد.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code })
      });

      const data = await res.json();

      if (!res.ok) {
        setSmsError(data.error || 'کد وارد شده نادرست است.');
        return;
      }

      // Success — store token and login
      const accessToken = data.token?.accessToken || '';
      localStorage.setItem('goldemy_is_logged_in', 'true');
      localStorage.setItem('goldemy_user_phone', phone);
      if (accessToken) {
        localStorage.setItem('goldemy_auth_token', accessToken);
      }

      onLoginSuccess(phone, accessToken);
    } catch (err) {
      setSmsError('خطا در ارتباط با سرور.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">

      {/* Background Accents */}
      <div className="absolute top-[-10%] right-[-10%] w-[400px] h-[400px] bg-amber-500/5 rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] left-[-10%] w-[300px] h-[300px] bg-purple-500/3 rounded-full filter blur-[120px] pointer-events-none" />

      {/* ── HEADER ── */}
      <header className="border-b border-[#1e222d] bg-[#0d0f14]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-tr from-[#ffd700] to-[#b8860b] rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.2)]">
              <span className="text-[#0d0f14] font-black text-lg">G</span>
            </div>
            <div>
              <h1 className="text-lg font-black text-white leading-none">Gold<span className="text-[#ffd700]">emy</span></h1>
              <p className="text-[9px] text-gray-500 font-mono mt-0.5">سیستم‌عامل یادگیری معاملات طلا</p>
            </div>
          </div>

          <button onClick={() => { setAuthMode('login'); document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' }); }}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs px-5 py-2 rounded-lg cursor-pointer shadow-[0_4px_15px_rgba(245,158,11,0.15)] transition-all">
            ورود / عضویت
          </button>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative max-w-6xl mx-auto px-6 pt-16 pb-12 text-center md:text-right">
        <div className="max-w-3xl mx-auto md:mx-0 space-y-5">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full text-[10px] font-bold text-amber-400">
            <Sparkles className="h-3.5 w-3.5 animate-spin text-amber-500" />
            <span>پلتفرم آموزشی معاملات طلا با هوش مصنوعی</span>
          </div>

          <h2 className="text-2xl md:text-4xl font-black text-white leading-tight">
            بدون ریسک، معامله طلا را
            <br />
            <span className="bg-gradient-to-r from-amber-400 to-[#ffd700] bg-clip-text text-transparent">حرفه‌ای یاد بگیرید</span>
          </h2>

          <p className="text-sm text-gray-400 leading-relaxed max-w-2xl">
            شبیه‌ساز معاملات طلا آب‌شده تهران با مربی هوش مصنوعی شخصی‌سازی‌شده.
           Trading DNA شما تحلیل می‌شود و هر روز مسیر یادگیری منحصربه‌فردی دریافت می‌کنید.
          </p>

          <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
            <button onClick={() => { setAuthMode('login'); document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' }); }}
              className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl cursor-pointer shadow-lg flex items-center gap-2 transition-all">
              <span>شروع رایگان</span>
              <ChevronRight className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
        </div>
      </section>

      {/* ── 3 CORE FEATURES ── */}
      <section className="bg-[#121620] py-14 border-t border-b border-[#1e222d]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-5 rounded-2xl space-y-3">
              <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-400 border border-amber-500/20">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-black text-white">ترمینال معاملاتی</h4>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                شبیه‌سازی زنده بازار طلا با نمودار، دفتر مظنه و ثبت سفارشات تعهدی. بدون ریسک واقعی، تجربه واقعی.
              </p>
            </div>

            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-5 rounded-2xl space-y-3">
              <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center text-purple-400 border border-purple-500/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-black text-white">مربی هوش مصنوعی</h4>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                تحلیل Trading DNA شما — طمع، ترس، انضباط — و ارائه نقشه راه شخصی‌سازی‌شده هر روز.
              </p>
            </div>

            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-5 rounded-2xl space-y-3">
              <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                <Award className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-black text-white">کلاس‌های VIP</h4>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                از تحلیل تکنیکال تا روانشناسی معاملات. مسیر آموزشی که با سطح شما تطبیق پیدا می‌کند.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── AUTH SECTION ── */}
      <section id="auth-section" className="py-14 max-w-md mx-auto px-6 w-full relative z-10">
        <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 border border-amber-500/25 mx-auto">
              <Smartphone className="h-5 w-5" />
            </div>
            <h3 className="text-base font-black text-white">ورود با شماره همراه</h3>
            <p className="text-[11px] text-gray-400">کد تایید به شماره شما ارسال می‌شود.</p>
          </div>

          <div className="space-y-3">
            {smsError && (
              <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-lg text-red-400 text-[11px] text-center font-bold">
                {smsError}
              </div>
            )}

            {!isSmsSent ? (
              <form onSubmit={handleSendSms} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-400 block">شماره همراه</label>
                  <div className="relative">
                    <input type="tel" placeholder="09123456789" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} maxLength={11} required
                      className="w-full bg-[#0d0f14] border border-[#2a2e39] focus:border-amber-500 text-white rounded-lg py-2.5 px-3.5 text-sm font-semibold outline-none transition-all text-left font-mono placeholder:text-gray-600" />
                  </div>
                </div>

                <button type="submit" disabled={isLoading}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-lg cursor-pointer shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /><span>در حال ارسال...</span></> : 'ارسال کد تایید'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndEnter} className="space-y-3">
                <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-lg text-[10px] text-amber-400 text-center font-bold">
                  کد ۵ رقمی به شماره <span className="font-mono">{phone}</span> ارسال شد.
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-400 block">کد تایید</label>
                  <div className="relative">
                    <input type="text" placeholder="_____"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                      maxLength={5} required
                      className="w-full bg-[#0d0f14] border border-amber-500/40 focus:border-amber-500 text-white rounded-lg py-2.5 px-3.5 text-center text-lg font-black tracking-[12px] outline-none transition-all font-mono placeholder:text-gray-600" />
                    <Key className="absolute right-3 top-3 h-4 w-4 text-amber-500" />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsSmsSent(false); setSmsCountdown(0); setSmsError(''); }}
                    className="flex-1 py-2.5 bg-[#171d2b] border border-[#2a2e39] text-gray-300 hover:text-white font-bold text-xs rounded-lg cursor-pointer transition-all">
                    اصلاح شماره
                  </button>
                  <button type="submit" disabled={isLoading}
                    className="flex-[2] py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-lg cursor-pointer shadow-lg transition-all flex items-center justify-center gap-1.5 disabled:opacity-50">
                    {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /><span>در حال بررسی...</span></> : <><Sparkles className="h-4 w-4 fill-current" /><span>تایید و ورود</span></>}
                  </button>
                </div>

                {smsCountdown > 0 ? (
                  <div className="text-[10px] text-gray-500 text-center flex items-center justify-center gap-1 font-mono">
                    <Clock className="h-3 w-3" />
                    <span>{smsCountdown} ثانیه تا ارسال مجدد</span>
                  </div>
                ) : (
                  <button type="button" onClick={handleSendSms} disabled={isLoading}
                    className="w-full text-center text-[10px] text-amber-500 hover:text-amber-400 font-bold cursor-pointer disabled:opacity-50">
                    ارسال مجدد کد
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="mt-auto border-t border-[#1e222d] bg-[#0d0f14] py-6 text-center text-[10px] text-gray-600">
        <p>&copy; 2026 Goldemy — سیستم آموزش معاملات طلا</p>
      </footer>
    </div>
  );
}