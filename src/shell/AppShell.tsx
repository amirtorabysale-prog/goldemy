/**
 * Goldemy — پوسته‌ی برنامه
 *
 * هر چیزی که در همه‌ی بخش‌ها ثابت است: کشوی موبایل، نوار بالا، و سایدبار.
 * پیش‌تر JSX درون‌خطی داخل MainApp بود.
 *
 * دو جای محتوا می‌گیرد:
 *   children — محتوای بخش جاری، داخل <main>
 *   overlays — مودال‌ها و لایه‌های شناور، بعد از ناحیه‌ی اصلی ولی داخل ریشه
 *
 * ⚠️ ناوبری روی موبایل در کشوست و روی دسکتاپ در سایدبار — دو رابط برای یک
 * چیز. تور راهنمای هوگو به این وابسته است و برای هدف‌گیریِ آیتم‌های ناوبری
 * روی موبایل، اول کشو را باز می‌کند. اگر ساختار را عوض کردی، sideEffects
 * تور در App.tsx را هم بررسی کن.
 */

import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award, Brain, Coins, Compass, Gem, Grid, GraduationCap, Home, Lock, LogOut, Menu,
  Settings, Shield, Swords, TrendingUp, Trophy, Volume2, VolumeX, Wifi, WifiOff, X,
} from 'lucide-react';

import { Avatar } from '../ui/Avatar';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { formatPrice, num } from '../lib/format';
import type { RouteId } from '../router';
import type { HugoTourApi } from '../hugo/tour/HugoTourProvider';
import type { LevelProgress, MarketTick, UserProfile, UserState, WeeklyReport } from '../types';

/** ترتیب همان ترتیبِ مسیر یادگیری است: اول تمرین، بعد شناخت خود، بعد آموزش. */
const NAV_ITEMS: { id: RouteId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'داشبورد', icon: Home },
  { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
  { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain },
  { id: 'academy', label: 'مسیر آموزش مهارت', icon: GraduationCap },
  { id: 'arena', label: 'میدان تصمیم', icon: Swords },
  { id: 'pricing', label: 'اشتراک', icon: Gem },
];

export function AppShell({
  route, navigate,
  isDrawerOpen, setIsDrawerOpen,
  accountMenuOpen, setAccountMenuOpen,
  connection, tick, priceFlash,
  userState, profile, progress, displayName, userPhone,
  totalTrades, winRate,
  isAdmin, isMuted, toggleMute, doLogout,
  weeklyReport, reportIsNew, setShowReport,
  hugoTourApiRef,
  children, overlays,
}: {
  route: RouteId;
  navigate: (route: RouteId) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  accountMenuOpen: boolean;
  setAccountMenuOpen: Dispatch<SetStateAction<boolean>>;
  connection: 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED';
  tick: MarketTick | null;
  /** جهت آخرین تغییر قیمت — فقط برای یک لحظه رنگ می‌گیرد. */
  priceFlash: 'up' | 'down' | null;
  userState: UserState | null;
  profile: UserProfile | null;
  progress: LevelProgress | null;
  displayName: string;
  userPhone: string;
  totalTrades: number;
  winRate: number;
  isAdmin: boolean | null;
  isMuted: boolean;
  toggleMute: () => void;
  doLogout: () => void;
  weeklyReport: WeeklyReport | null;
  reportIsNew: boolean;
  setShowReport: (show: boolean) => void;
  /** تور هوگو از نوار بالا هم قابل شروع است. */
  hugoTourApiRef: RefObject<HugoTourApi | null>;
  children: ReactNode;
  overlays: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0d0f14] text-[#d1d4dc] font-sans flex flex-col select-none" dir="rtl">

    {/* ── MOBILE DRAWER / SIDEBAR ── */}
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] md:hidden flex" dir="rtl">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
          />

          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-[270px] bg-[#1e222d] border-l border-[#2a2e39] h-full flex flex-col z-10 mr-0 my-0"
          >
            <div className="p-4 border-b border-[#2a2e39] flex items-center justify-between bg-[#131722]">
              <div className="flex items-center gap-2">
                <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-8 h-8 object-contain" />
                <span className="text-lg font-extrabold text-white">Gold<span className="text-amber-400">emy</span></span>
              </div>
              <button 
                onClick={() => setIsDrawerOpen(false)} 
                className="p-1.5 text-gray-400 hover:text-white rounded-lg bg-[#1e222d] border border-[#2a2e39] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-4 px-3 space-y-2 flex-1 overflow-y-auto">
              {NAV_ITEMS.map(item => { 
                const Icon = item.icon; 
                const isActive = route === item.id; 
                return (
                  <button 
                    key={item.id} 
                    data-tour={`nav-${item.id}`}
                    onClick={() => {
                      navigate(item.id);
                      setIsDrawerOpen(false);
                    }} 
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-xs transition-all text-right border cursor-pointer ${
                      isActive 
                        ? 'bg-[#131722] border-amber-500/30 text-amber-400 font-bold shadow-lg shadow-amber-500/5' 
                        : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-amber-400" />
                    <span>{item.label}</span>
                  </button>
                ); 
              })}
            </div>

            <div className="p-4 border-t border-[#2a2e39] bg-[#131722]/50">
              <button 
                onClick={() => {
                  setIsDrawerOpen(false);
                  doLogout();
                }} 
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>خروج از حساب</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* ── HEADER (FIXED FOR MOBILE & DESKTOP) ── */}
    <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-3 sm:px-6 z-50">
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button 
          onClick={() => setIsDrawerOpen(true)} 
          className="md:hidden p-1.5 text-gray-400 hover:text-white rounded-lg cursor-pointer bg-[#131722] border border-[#2a2e39]"
        >
          <Menu className="h-5 w-5 text-amber-400" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('dashboard')}>
          <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-7 h-7 sm:w-8 sm:h-8 object-contain" />
          {/* 🐛 روی موبایل، نوشته‌ی برند کنار همبرگر و قیمت و موجودی و آواتار جا نمی‌شد
              و آواتار از لبه‌ی چپ صفحه بیرون می‌زد. نشانِ G به‌تنهایی کاملاً شناخته
              می‌شود، پس نوشته فقط از sm به بالا نمایش داده می‌شود. */}
          <span className="hidden sm:inline text-base sm:text-lg font-extrabold text-white">Gold<span className="text-amber-400">emy</span></span>
        </div>
      </div>

      {/* قیمت کامل در دسکتاپ (با انیمیشن) */}
      <div className={`hidden lg:flex items-center gap-4 text-xs bg-[#131722] border rounded-full py-1 px-4 transition-all duration-300 ${
        priceFlash === 'up' ? 'border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.2)] bg-emerald-950/20' : 
        priceFlash === 'down' ? 'border-red-500/50 shadow-[0_0_12px_rgba(239,68,68,0.2)] bg-red-950/20' : 'border-[#2a2e39]'
      }`}>
        {tick && (<>
          <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">اونس جهانی:</span><span className="font-bold font-mono text-white tnum" dir="ltr">${tick?.globalGoldSpot != null ? num(tick.globalGoldSpot, 2) : '---'}</span></div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">دلار (تتر):</span><span className="font-bold font-mono text-white tnum" dir="ltr">{tick?.usdIrtPrice != null ? formatPrice(tick.usdIrtPrice) : '---'}</span><span className="text-[11px] text-muted">تومان</span></div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          {/* مظنه فقط مرجع بازار است — معامله با قیمت گرم انجام می‌شود */}
          <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">مظنه:</span><span className="font-mono text-gray-300">{num(tick?.maznePrice)}</span></div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">هر گرم:</span><span className={`font-bold font-mono transition-colors ${priceFlash === 'up' ? 'text-emerald-300 scale-105' : priceFlash === 'down' ? 'text-red-300 scale-105' : (tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{num(tick?.price)}</span></div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">تغییر:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(tick?.change || 0) >= 0 ? '+' : ''}{num(tick?.change)}</span></div>
        </>)}
      </div>

      {/* 📱 کپسول فشرده‌ی قیمت گرم مخصوص موبایل */}
      {tick && (
        <div className={`lg:hidden flex items-center gap-1 bg-[#131722] border px-2 py-1 rounded-full text-[11px] font-mono transition-all duration-300 ${
          priceFlash === 'up' ? 'border-emerald-500/60 bg-emerald-950/30' : 
          priceFlash === 'down' ? 'border-red-500/60 bg-red-950/30' : 'border-[#2a2e39]'
        }`}>
          <span className="hidden min-[430px]:inline text-gray-400 text-[11px]">هر گرم:</span>
          <span className={`font-bold ${priceFlash === 'up' ? 'text-emerald-300' : priceFlash === 'down' ? 'text-red-300' : (tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {num(tick?.price)}
          </span>
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-3">
        {/* ⚠️ موجودی خنثی است، نه سبز. سبز یعنی «بالا رفت»؛ موجودی فقط یک
            عدد است و رنگی کردنش، سود را از سرمایه غیرقابل‌تشخیص می‌کند. */}
        <div className="flex items-center gap-1 bg-white/5 border border-line px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold font-mono text-ink-2">
          <span className="tnum" dir="ltr">{userState ? formatPrice(userState.rialBalance) : '---'}</span> <span className="text-[11px] text-muted">تومان</span>
        </div>

        {/* گزارش هفتگی همیشه یک در ورودی دارد، حتی بعد از اینکه خودش باز شد و
            بسته شد — وگرنه کاربر راهی برای برگشتن به آن ندارد. نقطه‌ی نبض‌دار
            فقط وقتی هست که گزارش تازه‌ای دیده نشده باشد. */}
        {weeklyReport && (
          <button
            onClick={() => setShowReport(true)}
            title="گزارش هفتگی"
            className="relative flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 hover:border-amber-500/60 px-2 py-1 rounded-full text-[11px] font-bold text-amber-400 transition-colors cursor-pointer"
          >
            <Award className="h-3 w-3" />
            <span className="hidden sm:inline">گزارش هفته</span>
            {reportIsNew && (
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
              </span>
            )}
          </button>
        )}

        {/* وجه تضمینِ قفل‌شده جدا نشان داده می‌شود، چون خرج نشده و برمی‌گردد.
            بدون این، کاربر فکر می‌کند پولش را از دست داده است. */}
        {!!userState?.blockedMargin && (
          <div
            title="وجه تضمین پوزیشن‌های تعهدی — با بستن پوزیشن آزاد می‌شود"
            className="hidden sm:flex items-center gap-1 bg-violet-500/10 border border-violet-500/20 px-2 py-1 rounded-full text-[11px] font-bold font-mono text-violet-300"
          >
            <Lock className="h-2.5 w-2.5" />
            {num(userState.blockedMargin)}
          </div>
        )}

        {/* ⚠️ وضعیت اتصال سبز/قرمز نیست. آن دو رنگ فقط جهت بازارند و اگر
            اینجا هم خرج شوند، چشم دیگر بین «قطع شدم» و «ضرر کردم» فرق
            نمی‌گذارد. خودِ آیکون تفاوت را می‌رساند؛ قطعی با نارنجیِ هشدار
            برجسته می‌شود که با سود و زیان اشتباه نمی‌شود. */}
        <div
          title={connection === 'CONNECTED' ? 'متصل به بازار' : 'ارتباط قطع است'}
          aria-label={connection === 'CONNECTED' ? 'متصل به بازار' : 'ارتباط قطع است'}
          className={`hidden sm:flex items-center gap-1 text-[11px] px-2 py-1 rounded-full font-mono font-bold ${
            connection === 'CONNECTED' ? 'bg-white/5 text-muted' : 'bg-alert/10 text-alert'
          }`}
        >
          {connection === 'CONNECTED' ? <Wifi className="h-3 w-3" aria-hidden="true" /> : <WifiOff className="h-3 w-3" aria-hidden="true" />}
        </div>

        {/* ── منوی کاربر ──
            حساب کاربری از فهرست اصلی برداشته شد. آن فهرست باید بگوید «چه کاری
            می‌توانی بکنی» (داشبورد، ترمینال، مربی، DNA)؛ هویت و تنظیمات جای
            دیگری دارند — پشت آواتار خودِ کاربر، همان‌جایی که هرکسی اول دنبالش می‌گردد. */}
        <div className="relative">
          <button
            onClick={() => setAccountMenuOpen((v) => !v)}
            className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${accountMenuOpen ? 'ring-2 ring-amber-400/60' : 'hover:ring-2 hover:ring-amber-400/30'}`}
            title="حساب کاربری"
          >
            <Avatar id={profile?.avatarId} size={32} />
            {/* نشانِ سطح روی آواتار: کاربر بدون رفتن به هیچ صفحه‌ای می‌بیند کجاست */}
            {progress && (
              <span className="absolute -bottom-1 -left-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#0d0f14] border border-amber-500/50 text-amber-400 text-[11px] font-black font-mono flex items-center justify-center">
                {num(progress.level)}
              </span>
            )}
          </button>

          <AnimatePresence>
            {accountMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setAccountMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 mt-2 w-60 bg-[#1e222d] border border-[#2a2e39] rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="p-4 bg-gradient-to-l from-amber-500/10 to-transparent border-b border-[#2a2e39]">
                    <div className="flex items-center gap-2.5">
                      <Avatar id={profile?.avatarId} size={36} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-black text-white truncate">{displayName || 'معامله‌گر بی‌نام'}</p>
                        {progress && (
                          <p className="text-[11px] text-amber-400/90 font-bold">
                            سطح {num(progress.level)} · {progress.title}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-400 font-mono mt-2" dir="ltr">{profile?.phone || userPhone}</p>
                    <div className="flex gap-3 mt-2.5 text-[11px]">
                      <span className="text-gray-400">معاملات: <span className="text-white font-mono font-bold">{num(totalTrades)}</span></span>
                      <span className="text-gray-400">برد: <span className={`font-mono font-bold ${winRate >= 50 ? 'text-emerald-400' : 'text-red-400'}`}>{num(winRate)}٪</span></span>
                    </div>
                  </div>

                  <div className="p-1.5">
                    <button
                      onClick={() => { navigate('account'); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Settings className="w-4 h-4 text-gray-400" /> تنظیمات حساب
                    </button>
                    <button
                      onClick={() => { navigate('profile'); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Brain className="w-4 h-4 text-purple-400" /> ترید دی‌ان‌ای
                    </button>
                    <button
                      onClick={() => { hugoTourApiRef.current?.replay(); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Compass className="w-4 h-4 text-amber-400" /> راهنمای محیط گلدمی
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => { navigate('admin'); setAccountMenuOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer text-right"
                      >
                        <Shield className="w-4 h-4" /> پنل مدیریت
                      </button>
                    )}
                    <button
                      onClick={toggleMute}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {isMuted ? <VolumeX className="w-4 h-4 text-muted" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-ink-2" aria-hidden="true" />} صدای اعلان‌ها
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${isMuted ? 'bg-gray-700/50 text-muted' : 'bg-white/10 text-ink-2'}`}>
                        {isMuted ? 'خاموش' : 'روشن'}
                      </span>
                    </button>
                  </div>

                  <div className="p-1.5 border-t border-[#2a2e39]">
                    <button
                      onClick={doLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-right"
                    >
                      <LogOut className="w-4 h-4" /> خروج از حساب
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>

      <div className="flex flex-1 pt-14">
    {/* ── SIDEBAR ── */}
    <aside className="hidden md:flex w-[220px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-14 bottom-0 flex-col z-40">
      <div className="py-4 px-3 space-y-1 flex-1">
        {NAV_ITEMS.map(item => { const Icon = item.icon; const isActive = route === item.id; return (
          <button key={item.id} data-tour={`nav-${item.id}`} onClick={() => navigate(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs transition-all text-right border cursor-pointer ${isActive ? 'bg-[#131722] border-amber-500/30 text-amber-400 font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
            <Icon className="h-4 w-4" /><span>{item.label}</span>
          </button>
        ); })}
      </div>
      <div className="p-3 border-t border-[#2a2e39]">
        <button onClick={doLogout} className="w-full flex items-center gap-2 px-3 py-3 rounded-xl text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"><LogOut className="h-4 w-4" /><span>خروج</span></button>
      </div>
    </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 h-[calc(100vh-3.5rem)] overflow-y-auto">
          {children}
        </main>
      </div>

      {overlays}
    </div>
  );
}
