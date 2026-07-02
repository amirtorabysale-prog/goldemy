import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  Coins, 
  TrendingUp, 
  Award, 
  MessageSquare, 
  BookOpen, 
  ArrowRightLeft, 
  ShieldCheck, 
  Smartphone, 
  Mail, 
  Key, 
  ChevronRight, 
  Users, 
  Sparkles, 
  Cpu,
  RefreshCw,
  HelpCircle,
  Clock
} from 'lucide-react';

interface LandingPageProps {
  onLoginSuccess: (phone: string, email: string) => void;
}

export default function LandingPageComponent({ onLoginSuccess }: LandingPageProps) {
  // Authentication states
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isSmsSent, setIsSmsSent] = useState(false);
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [smsError, setSmsError] = useState('');
  const [authMode, setAuthMode] = useState<'landing' | 'login'>('landing');

  // Interactive Melting / Karat Calculator (Creative Gold Lab Interactive design tool)
  const [meltWeight, setMeltWeight] = useState(100); // grams
  const [meltKarat, setMeltKarat] = useState(750); // standard 18 Karat is 750/1000
  const [meltResult, setMeltResult] = useState<{ pureWeight: number; mazneEquivalent: number }>({
    pureWeight: 75,
    mazneEquivalent: 16.27
  });

  // Calculate simulated melting
  useEffect(() => {
    // 18 Karat (750) raw gold contains pure gold = weight * (karat/1000)
    const pure = meltWeight * (meltKarat / 1000);
    // 1 مثقال (Melt equivalent in Tehran Mazne) of 17 عیار (705/1000) gold is 4.608 grams
    // Mazne equivalent = pure gold / (4.608 * 0.705)
    const mazne = pure / (4.608 * 0.705);
    setMeltResult({
      pureWeight: Number(pure.toFixed(3)),
      mazneEquivalent: Number(mazne.toFixed(2))
    });
  }, [meltWeight, meltKarat]);

  // Countdown timer for SMS Verification
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (smsCountdown > 0) {
      interval = setInterval(() => {
        setSmsCountdown(prev => prev - 1);
      }, 1000);
    } else {
      setIsSmsSent(false);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [smsCountdown]);

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.startsWith('09') || phone.length < 11) {
      setSmsError('شماره همراه باید با ۰۹ شروع شده و ۱۱ رقم باشد.');
      return;
    }
    setSmsError('');
    setIsSmsSent(true);
    setSmsCountdown(60);
    // Display floating demo code
    alert(`🔑 پیامک شبیه‌ساز گلدِمی: کد فعالسازی شما [۱۲۳۴] است. این کد را در فیلد مربوطه وارد کنید.`);
  };

  const handleVerifyAndEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== '1234') {
      setSmsError('کد وارد شده نادرست است! (کد تست: ۱۲۳۴)');
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      setSmsError('لطفا یک ایمیل معتبر جهت دریافت اعلانات هوشمند بازار طلا وارد کنید.');
      return;
    }
    
    // Success: store credentials locally
    localStorage.setItem('goldemy_is_logged_in', 'true');
    localStorage.setItem('goldemy_user_phone', phone);
    localStorage.setItem('goldemy_user_email', email);
    onLoginSuccess(phone, email);
  };

  return (
    <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">
      
      {/* BACKGROUND GRAPHIC ACCENTS */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-amber-500/5 rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] left-[-10%] w-[400px] h-[400px] bg-purple-500/5 rounded-full filter blur-[120px] pointer-events-none" />

      {/* TOP HEADER */}
      <header className="border-b border-[#1e222d] bg-[#0d0f14]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#ffd700] to-[#b8860b] rounded-xl flex items-center justify-center shadow-[0_0_25px_rgba(255,215,0,0.3)]">
              <span className="text-[#0d0f14] font-black text-xl">G</span>
            </div>
            <div>
              <h1 className="text-xl font-black text-white leading-none">
                Gold<span className="text-[#ffd700]">emy</span>
              </h1>
              <p className="text-[10px] text-amber-500/80 font-mono mt-1 font-semibold">شبیه‌ساز و دانشکده تخصصی معاملات طلا</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setAuthMode('login');
                const target = document.getElementById('auth-section');
                if (target) target.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-[0_4px_15px_rgba(245,158,11,0.2)] transition-all"
            >
              ورود / عضویت سریع
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative max-w-7xl mx-auto px-6 pt-12 pb-16 md:py-24 text-center md:text-right grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
        <div className="md:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full text-[11px] font-bold text-amber-400">
            <Sparkles className="h-4 w-4 animate-spin text-amber-500" />
            <span>پلتفرم شبیه‌سازی زنده و تعاملی بازار طلای تهران</span>
          </div>

          <h2 className="text-3xl md:text-5xl font-black text-white leading-tight">
            بدون ریسک با حساب دمو، <br />
            <span className="bg-gradient-to-r from-amber-400 to-[#ffd700] bg-clip-text text-transparent">اسرار معاملات بنکداری طلا</span> را فتح کنید!
          </h2>

          <p className="text-sm md:text-base text-gray-400 leading-relaxed max-w-2xl">
            ما در <strong className="text-white">گلدِمی (Goldemy)</strong> بستری منحصر‌به‌فرد آماده کرده‌ایم تا نوسانات زنده، صف خرید و فروش بازار تهران (مظنه آبشده ۱۷ عیار) و طلا جهانی را کاملاً شبیه‌سازی کنید. تحلیل کنید، تعهد خرید و فروش ثبت کنید، در کلاس‌های صنف شرکت کنید و تکنیک‌های سنتی را فرابگیرید.
          </p>

          <div className="flex flex-wrap gap-4 justify-center md:justify-start pt-4">
            <button
              onClick={() => {
                setAuthMode('login');
                document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl cursor-pointer shadow-xl flex items-center gap-2 transition-all hover:scale-[1.02]"
            >
              <span>همین حالا رایگان ثبت نام کنید</span>
              <ChevronRight className="h-4 w-4 stroke-[3]" />
            </button>
            <a
              href="#goals-features"
              className="px-6 py-3.5 bg-[#171d2b] border border-[#2a2e39] text-gray-300 hover:text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-all hover:bg-[#1f2638]"
            >
              <span>بررسی اهداف و امکانات</span>
            </a>
          </div>
        </div>

        {/* HERO IMAGE / LIVE TICKER ARTWORK (Creative gold theme) */}
        <div className="md:col-span-5 relative flex justify-center">
          <div className="w-full max-w-[360px] bg-gradient-to-b from-[#171d2b] to-[#121620] border border-[#2a2e39] rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-32 h-32 bg-amber-500/10 rounded-full filter blur-xl pointer-events-none" />
            
            {/* Mock Ticker header */}
            <div className="flex justify-between items-center border-b border-white/5 pb-3 mb-4">
              <span className="text-[10px] text-gray-500 font-bold font-mono">LIVE_PRICE_SIMULATOR</span>
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
            </div>

            <div className="space-y-4">
              {/* Mazne item */}
              <div className="bg-[#0d0f14] p-3 rounded-xl border border-white/5">
                <div className="flex justify-between text-[11px] text-gray-400 mb-1">
                  <span>مظنه بازار بزرگ تهران</span>
                  <span className="text-emerald-400 font-bold font-mono">+۱.۳٪</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-xl font-black text-white font-mono">۱۶,۵۴۰,۰۰۰</span>
                  <span className="text-[9px] text-gray-500">تومان بر مثقال</span>
                </div>
              </div>

              {/* Gold Bar Art */}
              <div className="bg-gradient-to-br from-amber-500/10 to-transparent p-4 rounded-xl border border-amber-500/20 flex items-center gap-4">
                <div className="p-3 bg-amber-500/15 rounded-xl border border-amber-500/30 text-amber-400">
                  <Flame className="h-6 w-6 animate-pulse" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-xs font-black text-[#ffd700]">عیار استاندارد شبیه‌ساز</span>
                  <p className="text-[10px] text-gray-400 leading-normal">طلا ۱۸ عیار (۷۵۰) و آبشده ۱۷ عیار (۷۰۵) در سبزه میدان تهران</p>
                </div>
              </div>

              {/* Dynamic decorative progress bars */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-[10px] text-gray-500">
                  <span>شاخص جوگیری بازار (Fomo)</span>
                  <span className="font-mono text-[#ffd700]">۷۸٪</span>
                </div>
                <div className="h-2 bg-[#0d0f14] rounded-full overflow-hidden border border-white/5">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-[#ffd700] rounded-full" style={{ width: '78%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE GOALS & CONTEXT (اهداف سایت) */}
      <section id="goals-features" className="bg-[#121620] py-16 md:py-20 border-t border-b border-[#1e222d]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center space-y-3 mb-16">
            <h3 className="text-xs font-black uppercase text-amber-500 tracking-wider">اهداف و مأموریت ما</h3>
            <h2 className="text-2xl md:text-4xl font-black text-white">چرا برای معامله طلا به Goldemy نیاز دارید؟</h2>
            <p className="text-xs md:text-sm text-gray-400 max-w-2xl mx-auto">
              سرمایه‌گذاری عجولانه در طلای فیزیکی و آبشده معمولاً به دلیل نوسانات شدید بازار سبزه میدان یا اطلاعات نادرست منجر به زیان‌های هنگفت می‌شود. گلدِمی اینجاست تا راه را هموار کند.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl space-y-4">
              <div className="w-12 h-12 bg-red-500/10 rounded-xl border border-red-500/20 flex items-center justify-center text-red-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h4 className="text-base font-black text-white">۱. حفظ بیعانه و سرمایه واقعی</h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                بسیاری از معامله‌گران به دلیل عدم استفاده از حد ضرر (Stop Loss) و نداشتن تجربه در بازار فردایی، دارایی خود را از دست می‌دهند. در گلدِمی یاد می‌گیرید چگونه قبل از به خطر انداختن ریال‌های خود، استراتژی‌تان را تست کنید.
              </p>
            </div>

            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl space-y-4">
              <div className="w-12 h-12 bg-amber-500/10 rounded-xl border border-amber-500/20 flex items-center justify-center text-amber-400">
                <BookOpen className="h-6 w-6" />
              </div>
              <h4 className="text-base font-black text-white">۲. یادگیری محاسبات فرمولی صنف</h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                تبدیل مظنه تهران به گرم ۱۸ عیار، فرمول حباب‌سنجی انواع سکه امامی ضرب ۸۶ و بهار آزادی بر اساس نرخ ارز و اونس جهانی همیشه پیچیده بوده است. آکادمی گلدِمی این فرمول‌ها را به ساده‌ترین شکل تدریس می‌کند.
              </p>
            </div>

            <div className="bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl space-y-4">
              <div className="w-12 h-12 bg-purple-500/10 rounded-xl border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Users className="h-6 w-6" />
              </div>
              <h4 className="text-base font-black text-white">۳. تبادل نظر و خرد جمعی معامله‌گران</h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                برقراری ارتباط با بنکداران باتجربه در دنیای واقعی سخت است. تالار گفتگوی ما فرصتی ویژه است تا معامله‌گران طلای ایران، تکنیک‌ها، گزارش حباب کف بازار و تجربیات حجره‌های خود را به اشتراک بگذارند.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CREATIVE GOLDLAB DESIGN MODULE (شبیه‌ساز ری‌گیری و ذوب طلا - Creative Interaction) */}
      <section className="py-16 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Text descriptions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-full text-[11px] font-bold text-purple-400">
            <Cpu className="h-4 w-4" />
            <span>ابزار تعاملی و خلاقانه گلدِمی</span>
          </div>

          <h2 className="text-2xl md:text-4xl font-black text-white">
            شبیه‌ساز هوشمند کوره و ذوب طلا
          </h2>

          <p className="text-xs md:text-sm text-gray-400 leading-relaxed">
            بنکداران طلا همیشه شمش‌ها و طلاهای متفرقه با عیارهای مختلف را ذوب کرده و جهت تعیین عیار دقیق به آزمایشگاه ری‌گیری می‌فرستند. در کادر زیر، عیار و وزن ورودی طلا را وارد کنید تا مقدار خالص شمش طلا و معادل مثقال مظنه سنتی را به صورت زنده برآورد کند. این اولین و دقیق‌ترین شبیه‌ساز گرافیکی کوره بازار تهران است!
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#171d2b]/50 p-4 rounded-xl border border-[#2a2e39]/50">
              <span className="text-[11px] text-gray-500 block">طلای ۱۷ عیار (مظنه خام):</span>
              <span className="text-xs font-bold text-white mt-1 block">عیار مرجع ۷۰۵ / ۱۰۰۰</span>
            </div>
            <div className="bg-[#171d2b]/50 p-4 rounded-xl border border-[#2a2e39]/50">
              <span className="text-[11px] text-gray-500 block">طلای ۱۸ عیار استاندارد:</span>
              <span className="text-xs font-bold text-white mt-1 block">عیار مرجع ۷۵۰ / ۱۰۰۰</span>
            </div>
          </div>
        </div>

        {/* Interactive melting widget (Creative UX element) */}
        <div className="lg:col-span-6">
          <div className="bg-gradient-to-b from-[#1c2130] to-[#121622] border border-[#2a2e39] rounded-3xl p-6 shadow-2xl relative">
            <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
              <Flame className="h-5 w-5 text-amber-500 animate-bounce" />
              <h4 className="text-xs font-black text-white">کنترل پنل کوره ذوب و محاسبه عیار ری‌گیری</h4>
            </div>

            <div className="space-y-4">
              {/* Range Weight slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">وزن طلای ورودی به کوره:</span>
                  <span className="font-mono text-[#ffd700] font-bold">{meltWeight} گرم</span>
                </div>
                <input 
                  type="range" 
                  min="5" 
                  max="1000" 
                  step="5"
                  value={meltWeight} 
                  onChange={(e) => setMeltWeight(Number(e.target.value))}
                  className="w-full accent-amber-500 h-1.5 bg-[#0d0f14] rounded-lg cursor-pointer"
                />
              </div>

              {/* Range Karat slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">عیار طلا (شرط ری‌گیری):</span>
                  <span className="font-mono text-purple-400 font-bold">{meltKarat} از ۱۰۰۰ (معادل عیار {Number((meltKarat * 24 / 1000).toFixed(1))})</span>
                </div>
                <input 
                  type="range" 
                  min="375" // 9 Karat
                  max="999" // Pure gold
                  step="5"
                  value={meltKarat} 
                  onChange={(e) => setMeltKarat(Number(e.target.value))}
                  className="w-full accent-purple-500 h-1.5 bg-[#0d0f14] rounded-lg cursor-pointer"
                />
              </div>

              {/* Melting graphics visualizer */}
              <div className="bg-[#0d0f14] p-4 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col items-center justify-center min-h-[100px] text-center">
                <div className="absolute inset-0 bg-gradient-to-t from-orange-500/5 to-transparent pointer-events-none" />
                
                <div className="flex items-center gap-2 text-orange-500 mb-1.5 animate-pulse">
                  <Flame className="h-5 w-5 stroke-[2]" />
                  <span className="text-[10px] font-black uppercase">دمای کوره: ۱,۰۶۴ درجه سانتی‌گراد (نقطه ذوب طلا)</span>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full pt-2 border-t border-white/5">
                  <div>
                    <span className="text-[10px] text-gray-500 block">شمش طلای خالص (۹۹۹) استخراج شده:</span>
                    <strong className="text-sm font-bold text-emerald-400 font-mono">{meltResult.pureWeight} گرم</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">معادل مثقال مظنه تهران (۱۷ عیار):</span>
                    <strong className="text-sm font-bold text-amber-500 font-mono">{meltResult.mazneEquivalent} مثقال</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PLATFORM FEATURES BENTO GRID (امکانات سایت) */}
      <section className="bg-[#121620] py-16 md:py-20 border-t border-[#1e222d]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center space-y-3 mb-16">
            <h3 className="text-xs font-black uppercase text-purple-400 tracking-wider">بخش‌های مختلف Goldemy</h3>
            <h2 className="text-2xl md:text-4xl font-black text-white">امکانات فوق‌تخصصی سیستم‌عامل Goldemy</h2>
            <p className="text-xs md:text-sm text-gray-400 max-w-2xl mx-auto">
              تمام ابزارهای موردنیاز یک بنکدار طلای حرفه‌ای را در قالبی خلاقانه و کاملاً یکپارچه شبیه‌سازی کرده‌ایم.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Terminal Card */}
            <div className="md:col-span-8 bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl flex flex-col justify-between gap-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full filter blur-2xl pointer-events-none" />
              <div className="space-y-2">
                <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-400 border border-amber-500/20">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <h4 className="text-base font-black text-white">ترمینال حرفه‌ای معامله‌گری طلا (تعهد خرید و فروش)</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  دارای نمودارهای شمعی ژاپنی با وضوح بالا، پنل ثبت سفارشات لیمیت و مارکت، مدیریت بیعانه‌ها و مشاهده دقیق سود و زیان محقق شده و شناور به زبان فارسی.
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-semibold text-amber-500">
                <span>نمودار تعاملی</span> • <span>صف سفارشات (دفتر مظنه)</span> • <span>شبیه‌ساز تعهد نوسانی</span>
              </div>
            </div>

            {/* Academy Card */}
            <div className="md:col-span-4 bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center text-purple-400 border border-purple-500/20">
                  <Award className="h-5 w-5" />
                </div>
                <h4 className="text-base font-black text-white">آکادمی اختصاصی صنف</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  دسترسی به ویدیو کلاس درس VIP با سناریوهای متنوع، کوئیزهای صنف و تفاسیر کنایه‌آمیز استاد طلاچی برای فهم بهتر حباب طلا و مثقال تهران.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-purple-400">کسب امتیاز XP و مدارک صنفی</span>
            </div>

            {/* Forum Card */}
            <div className="md:col-span-4 bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-400 border border-blue-500/20">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h4 className="text-base font-black text-white">تالار گفتگو و تبادل نظر معامله‌گران</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  تجربیات، روش‌های تحلیلی، حدس‌های نوسانی و پشت پرده‌های بازار طلا را در محیطی مدرن به بحث بگذارید و اعتبار خود را افزایش دهید.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-blue-400">پشتیبانی کامل از دسته‌بندی و ریپلای</span>
            </div>

            {/* League and Journal */}
            <div className="md:col-span-8 bg-[#0d0f14] border border-[#2a2e39]/60 p-6 rounded-2xl flex flex-col justify-between gap-6 relative overflow-hidden">
              <div className="absolute bottom-0 left-0 w-36 h-36 bg-blue-500/5 rounded-full filter blur-xl pointer-events-none" />
              <div className="space-y-2">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                  <Coins className="h-5 w-5" />
                </div>
                <h4 className="text-base font-black text-white">لیگ رقابتی و ژورنال روانشناسی هوشمند</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  عملکرد خود را ارزیابی کرده و با معامله‌گران طلای سراسر کشور در جدول لیدربورد رقابت کنید. در ژورنال هوشمند، روانشناسی احساسات و خطاهای معاملاتی خود را در همان لحظه یادداشت کنید.
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-semibold text-emerald-400">
                <span>لیدربورد هفتگی</span> • <span>ثبت احوال روانشناسی</span> • <span>چالش‌های روزانه حجره</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SECURE REGISTER / LOGIN WITH PHONE, SMS CODE & EMAIL (بخش ورود و ثبت‌نام با شماره همراه و ایمیل) */}
      <section id="auth-section" className="py-16 max-w-lg mx-auto px-6 w-full relative z-10">
        <div className="bg-[#131722] border border-amber-500/30 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden space-y-6">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full filter blur-xl pointer-events-none" />
          
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 border border-amber-500/25 mx-auto">
              <Smartphone className="h-6 w-6 animate-pulse" />
            </div>
            <h3 className="text-xl font-black text-white">ورود و افتتاح حساب کاربری</h3>
            <p className="text-xs text-gray-400">
              با شماره همراه خود وارد شوید؛ کد پیامکی آزمایشی را ثبت کرده و ایمیل خود را برای دریافت اعلانات سیگنال وارد کنید.
            </p>
          </div>

          <div className="space-y-4">
            {smsError && (
              <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-red-400 text-xs text-center font-bold">
                {smsError}
              </div>
            )}

            {!isSmsSent ? (
              /* Step 1: Send SMS */
              <form onSubmit={handleSendSms} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 block">شماره همراه شما:</label>
                  <div className="relative">
                    <input
                      type="tel"
                      placeholder="مثال: 09123456789"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                      maxLength={11}
                      required
                      className="w-full bg-[#0d0f14] border border-[#2a2e39] focus:border-amber-500 text-white rounded-xl py-3 px-4 text-sm font-semibold outline-none transition-all text-left font-mono placeholder:text-gray-600"
                    />
                    <Smartphone className="absolute right-3.5 top-3.5 h-4.5 w-4.5 text-gray-600" />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl cursor-pointer shadow-lg transition-all"
                >
                  ارسال کد تایید پیامکی (آزمایشی)
                </button>
              </form>
            ) : (
              /* Step 2: Verification, Email, and Finish registration */
              <form onSubmit={handleVerifyAndEnter} className="space-y-4">
                <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-[11px] text-amber-400 text-center font-bold">
                  کد تایید ۴ رقمی به شماره <span className="font-mono">{phone}</span> به صورت فرضی پیامک شد. <br />
                  <span className="text-[10px] font-black opacity-80 mt-1 block">(کد آزمایشی برای ورود: ۱۲۳۴)</span>
                </div>

                {/* Verification code input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 block">کد تایید پیامکی:</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="۱۲۳۴"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                      maxLength={4}
                      required
                      className="w-full bg-[#0d0f14] border border-amber-500/40 focus:border-amber-500 text-white rounded-xl py-3 px-4 text-center text-sm font-black tracking-[8px] outline-none transition-all font-mono placeholder:text-gray-600"
                    />
                    <Key className="absolute right-3.5 top-3.5 h-4.5 w-4.5 text-amber-500" />
                  </div>
                </div>

                {/* Email address input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 block">آدرس ایمیل (جهت اعلانات و سیگنال طلا):</label>
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="yourname@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full bg-[#0d0f14] border border-[#2a2e39] focus:border-amber-500 text-white rounded-xl py-3 px-4 text-sm font-semibold outline-none transition-all text-left font-mono placeholder:text-gray-600"
                    />
                    <Mail className="absolute right-3.5 top-3.5 h-4.5 w-4.5 text-gray-600" />
                  </div>
                  <span className="text-[9px] text-gray-500 block leading-normal">
                    ایمیل شما صرفاً برای ارسال نوتیفیکیشن‌های قیمت طلا و اونس جهانی در این شبیه‌ساز ذخیره می‌شود.
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSmsSent(false);
                      setSmsCountdown(0);
                    }}
                    className="flex-1 py-3 bg-[#171d2b] border border-[#2a2e39] text-gray-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer transition-all"
                  >
                    اصلاح شماره
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl cursor-pointer shadow-lg transition-all flex items-center justify-center gap-1"
                  >
                    <Sparkles className="h-4.5 w-4.5 fill-current" />
                    <span>تایید و ورود به صفحه اصلی</span>
                  </button>
                </div>

                {smsCountdown > 0 ? (
                  <div className="text-[10px] text-gray-500 text-center flex items-center justify-center gap-1 font-mono">
                    <Clock className="h-3 w-3" />
                    <span>{smsCountdown} ثانیه تا امکان ارسال مجدد</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSmsCountdown(60)}
                    className="w-full text-center text-[10px] text-amber-500 hover:text-amber-400 font-bold cursor-pointer"
                  >
                    درخواست ارسال مجدد پیامک
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-[#1e222d] bg-[#0d0f14] py-8 text-center text-xs text-gray-600">
        <div className="max-w-7xl mx-auto px-6 space-y-2">
          <p>
            حقوق معنوی و طراحی‌های شبیه‌ساز محفوظ و متعلق به سامانه آموزش معاملات تعهدی طلا <strong className="text-gray-400">Goldemy</strong> است.
          </p>
          <p className="font-mono text-[10px] text-gray-700">
            © 2026 Goldemy Simulator - Created for educational and demonstration purposes.
          </p>
        </div>
      </footer>

    </div>
  );
}
