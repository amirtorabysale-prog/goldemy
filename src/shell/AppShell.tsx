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
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award, Brain, Coins, Compass, Gem, Grid, GraduationCap, Home, LifeBuoy, Lock, LogOut, Menu,
  Settings, Shield, Swords, TrendingUp, Trophy, Volume2, VolumeX, Wifi, WifiOff, X,
} from 'lucide-react';

import { Avatar } from '../ui/Avatar';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { formatChange, formatPrice, num } from '../lib/format';
import { signTone } from '../lib/tone';
import { SUPPORT_OPEN_EVENT } from './SupportWidget';
import { FlashNumber } from '../ui/FlashNumber';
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
  /**
   * 🐛 صفحه‌ی تازه از بالا شروع شود.
   *
   * ظرفِ اسکرول `<main>` است نه `window` (ارتفاعش ثابت است و خودش
   * `overflow-y-auto` دارد)، پس مرورگر هیچ‌وقت خودش بالا نمی‌برد. نتیجه این بود
   * که با رفتن از پایینِ DNA به «مسیر آموزش»، صفحه‌ی تازه از وسطِ خودش باز
   * می‌شد — ۱۰۸۶ پیکسل پایین‌تر، جایی که کاربر هیچ‌وقت آن‌جا نبوده.
   */
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [route]);

  // ⚠️ select-none فقط روی هدر و سایدبار، نه کلِ پوسته. قبلاً روی ریشه بود و
  // یعنی هیچ متنی در کلِ سایت انتخاب‌شدنی نبود — نه متنِ درس، نه جوابِ مربی، نه
  // یک قیمت. برای یک سایتِ آموزشی، کپی کردنِ یک جمله کارِ عادی است.
  return (
    <div className="min-h-screen bg-surface-sunken text-ink-2 font-sans flex flex-col" dir="rtl">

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
            className="relative w-[270px] bg-surface-raised border-l border-line h-full flex flex-col z-10 mr-0 my-0"
          >
            <div className="p-4 border-b border-line flex items-center justify-between bg-surface">
              <div className="flex items-center gap-2">
                <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-8 h-8 object-contain" />
                <span className="text-lg font-extrabold text-ink">Gold<span className="text-brand">emy</span></span>
              </div>
              <button 
                onClick={() => setIsDrawerOpen(false)} 
                className="p-1.5 text-muted hover:text-ink rounded-lg bg-surface-raised border border-line cursor-pointer"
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
                    data-tour={`nav-${item.id}`} aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      navigate(item.id);
                      setIsDrawerOpen(false);
                    }} 
                    className={`app-workspace-nav w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-xs transition-all text-right border cursor-pointer ${
                      isActive 
                        ? 'bg-surface border-brand/30 text-brand font-bold shadow-lg shadow-amber-500/5' 
                        : 'border-transparent text-muted hover:text-ink hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-brand" />
                    <span>{item.label}</span>
                  </button>
                ); 
              })}
            </div>

            <div className="p-4 border-t border-line bg-surface/50">
              <button 
                onClick={() => {
                  setIsDrawerOpen(false);
                  doLogout();
                }} 
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-down-text bg-down/10 border border-down/20 hover:bg-down hover:text-ink transition-all cursor-pointer"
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
    <header className="app-workspace-header select-none bg-surface-raised border-b border-line fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-3 sm:px-6 z-50">
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button 
          onClick={() => setIsDrawerOpen(true)} 
          className="md:hidden p-1.5 text-muted hover:text-ink rounded-lg cursor-pointer bg-surface border border-line"
        >
          <Menu className="h-5 w-5 text-brand" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('dashboard')}>
          <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-7 h-7 sm:w-8 sm:h-8 object-contain" />
          {/* 🐛 روی موبایل، نوشته‌ی برند کنار همبرگر و قیمت و موجودی و آواتار جا نمی‌شد
              و آواتار از لبه‌ی چپ صفحه بیرون می‌زد. نشانِ G به‌تنهایی کاملاً شناخته
              می‌شود، پس نوشته فقط از sm به بالا نمایش داده می‌شود. */}
          <span className="hidden sm:inline text-base sm:text-lg font-extrabold text-ink">Gold<span className="text-brand">emy</span></span>
        </div>
      </div>

      {/* قیمت کامل در دسکتاپ (با انیمیشن) */}
      <div className={`hidden lg:flex items-center gap-4 text-xs bg-surface border rounded-full py-1 px-4 transition-all duration-300 ${
        priceFlash === 'up' ? 'border-up/50 shadow-[0_0_12px_color-mix(in_srgb,var(--color-up)_25%,transparent)] bg-up/10' : 
        priceFlash === 'down' ? 'border-down/50 shadow-[0_0_12px_color-mix(in_srgb,var(--color-down)_25%,transparent)] bg-down/10' : 'border-line'
      }`}>
        {tick && (<>
          {/* ── قهرمانِ نوار: قیمت گرم ──
              «هر گرم» تنها چیزی است که کاربر با آن معامله می‌کند. پیش‌تر
              هم‌وزنِ اونس و دلار و مظنه بود و معلوم نبود کدام مهم است.

              🐛 و «تغییر» یک عددِ بی‌معنی نشان می‌داد: اختلاف با *تیکِ قبلی*،
              که معمولاً صفر است. عددِ درست از قبل از سرور می‌آمد و هیچ‌جا
              استفاده نمی‌شد — change24h، درصدِ تغییر نسبت به بازگشاییِ جلسه. */}
          <div className="flex items-baseline gap-2">
            <span className="text-muted">هر گرم</span>
            {/* ⚠️ فقط رقم‌های عوض‌شده چشمک می‌زنند، نه کلِ عدد — مثلِ نوارِ قیمتِ
                بایننس. چشم بدونِ خواندنِ هشت رقم می‌فهمد چقدر و به کدام سمت. */}
            <FlashNumber value={tick.price} className="text-heading font-bold font-mono text-ink" />
            <span className="text-[11px] text-muted">تومان</span>
            <span
              className={`text-[11px] font-bold font-mono tnum ${signTone(tick.change24h, { flat: 'text-muted' })}`}
              dir="ltr"
              title="تغییر نسبت به بازگشایی امروز"
            >
              {formatChange(tick.change24h ?? 0, 2)}٪
            </span>
            <span className="text-[10px] text-muted">امروز</span>
          </div>

          <div className="h-4 w-px bg-line" />

          {/* ── مرجع‌های ثانویه ──
              این سه فقط مرجع بازارند و با هیچ‌کدام معامله نمی‌شود، پس کوچک‌تر
              و کم‌رنگ‌تر از قیمت گرم می‌مانند. */}
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1">
              مظنه <FlashNumber value={tick.maznePrice} className="font-mono text-ink-2" />
            </span>
            <span className="flex items-center gap-1">
              اونس <span className="font-mono tnum text-ink-2" dir="ltr">$<FlashNumber value={tick.globalGoldSpot} format={(n) => num(n, 2)} /></span>
            </span>
            <span className="flex items-center gap-1">
              دلار <FlashNumber value={tick.usdIrtPrice} format={formatPrice} className="font-mono text-ink-2" />
            </span>
          </div>
        </>)}
      </div>

      {/* 📱 کپسول فشرده‌ی قیمت گرم مخصوص موبایل */}
      {tick && (
        <div className={`lg:hidden flex items-center gap-1 bg-surface border px-2 py-1 rounded-full text-[11px] font-mono transition-all duration-300 ${
          priceFlash === 'up' ? 'border-up/60 bg-up/10' : 
          priceFlash === 'down' ? 'border-down/60 bg-down/10' : 'border-line'
        }`}>
          <span className="hidden min-[430px]:inline text-muted text-[11px]">هر گرم:</span>
          <span className={`font-bold ${priceFlash === 'up' ? 'text-up' : priceFlash === 'down' ? 'text-down-text' : signTone(tick?.change, { flat: 'text-ink' })}`}>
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
            className="relative flex items-center gap-1 bg-brand/10 border border-brand/25 hover:border-brand/60 px-2 py-1 rounded-full text-[11px] font-bold text-brand transition-colors cursor-pointer"
          >
            <Award className="h-3 w-3" />
            <span className="hidden sm:inline">گزارش هفته</span>
            {reportIsNew && (
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
              </span>
            )}
          </button>
        )}

        {/* وجه تضمینِ قفل‌شده جدا نشان داده می‌شود، چون خرج نشده و برمی‌گردد.
            بدون این، کاربر فکر می‌کند پولش را از دست داده است. */}
        {!!userState?.blockedMargin && (
          <div
            title="وجه تضمین پوزیشن‌های تعهدی — با بستن پوزیشن آزاد می‌شود"
            className="hidden sm:flex items-center gap-1 bg-alert/10 border border-alert/20 px-2 py-1 rounded-full text-[11px] font-bold font-mono text-alert"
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
            className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${accountMenuOpen ? 'ring-2 ring-brand/60' : 'hover:ring-2 hover:ring-brand/30'}`}
            title="حساب کاربری"
          >
            <Avatar id={profile?.avatarId} size={32} />
            {/* نشانِ سطح روی آواتار: کاربر بدون رفتن به هیچ صفحه‌ای می‌بیند کجاست */}
            {progress && (
              <span className="absolute -bottom-1 -left-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-surface-sunken border border-brand/50 text-brand text-[11px] font-black font-mono flex items-center justify-center">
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
                  className="absolute left-0 mt-2 w-60 bg-surface-raised border border-line rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="p-4 bg-gradient-to-l from-brand/10 to-transparent border-b border-line">
                    <div className="flex items-center gap-2.5">
                      <Avatar id={profile?.avatarId} size={36} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-black text-ink truncate">{displayName || 'معامله‌گر بی‌نام'}</p>
                        {progress && (
                          <p className="text-[11px] text-brand/90 font-bold">
                            سطح {num(progress.level)} · {progress.title}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-muted font-mono mt-2" dir="ltr">{profile?.phone || userPhone}</p>
                    <div className="flex gap-3 mt-2.5 text-[11px]">
                      <span className="text-muted">معاملات: <span className="text-ink font-mono font-bold">{num(totalTrades)}</span></span>
                      <span className="text-muted">برد: <span className={`font-mono font-bold ${winRate >= 50 ? 'text-up' : 'text-down-text'}`}>{num(winRate)}٪</span></span>
                    </div>
                  </div>

                  <div className="p-1.5">
                    <button
                      onClick={() => { navigate('account'); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Settings className="w-4 h-4 text-muted" /> تنظیمات حساب
                    </button>
                    <button
                      onClick={() => { navigate('profile'); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Brain className="w-4 h-4 text-ai-text" /> ترید دی‌ان‌ای
                    </button>
                    <button
                      onClick={() => { hugoTourApiRef.current?.replay(); setAccountMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-white/5 transition-colors cursor-pointer text-right"
                    >
                      <Compass className="w-4 h-4 text-brand" /> راهنمای محیط گلدمی
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => { navigate('admin'); setAccountMenuOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-brand hover:bg-brand/10 transition-colors cursor-pointer text-right"
                      >
                        <Shield className="w-4 h-4" /> پنل مدیریت
                      </button>
                    )}
                    <button
                      onClick={toggleMute}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {isMuted ? <VolumeX className="w-4 h-4 text-muted" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-ink-2" aria-hidden="true" />} صدای اعلان‌ها
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${isMuted ? 'bg-line text-muted' : 'bg-white/10 text-ink-2'}`}>
                        {isMuted ? 'خاموش' : 'روشن'}
                      </span>
                    </button>
                  </div>

                  <div className="p-1.5 border-t border-line">
                    <button
                      onClick={doLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-muted hover:text-down-text hover:bg-down/10 transition-colors cursor-pointer text-right"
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
    <aside className="app-workspace-sidebar select-none hidden md:flex w-[220px] bg-surface-raised border-l border-line fixed right-0 top-14 bottom-0 flex-col z-40">
      <div className="py-4 px-3 space-y-1 flex-1">
        {NAV_ITEMS.map(item => { const Icon = item.icon; const isActive = route === item.id; return (
          <button key={item.id} data-tour={`nav-${item.id}`} aria-current={isActive ? 'page' : undefined} onClick={() => navigate(item.id)} className={`app-workspace-nav relative w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs transition-colors text-right border border-transparent cursor-pointer ${isActive ? 'text-brand font-bold' : 'text-muted hover:text-ink hover:bg-white/5'}`}>
            {/* نشانگرِ فعال یک المانِ مشترک است (layoutId) و با عوض شدنِ صفحه از ردیفِ
                قبلی به ردیفِ تازه *می‌لغزد* — مثلِ ناوبریِ صرافی‌ها — به‌جای اینکه یکی
                خاموش و دیگری روشن شود. motion خودش reduced-motion را رعایت می‌کند. */}
            {isActive && <motion.span layoutId="sidebar-active" className="app-workspace-nav-indicator absolute inset-0 rounded-[6px]" transition={{ type: 'spring', stiffness: 420, damping: 36 }} aria-hidden="true" />}
            <Icon className="relative h-4 w-4" /><span className="relative">{item.label}</span>
          </button>
        ); })}
      </div>
      {/* ⚠️ هوگو روی همین ناحیه‌ی خالیِ بالای پایی می‌ایستد (HugoProvider، md+).
          «گزارش مشکل» هم از گوشه‌ی پایین-چپِ صفحه به این‌جا آمد: آن‌جا روی
          ستونِ «عملیات» ِ جدول‌ها و فرمِ سفارش می‌نشست. */}
      <div className="p-3 border-t border-line flex items-center gap-1">
        <button onClick={() => window.dispatchEvent(new Event(SUPPORT_OPEN_EVENT))} className="flex-1 flex items-center gap-2 px-3 py-3 rounded-xl text-xs text-muted hover:text-ink hover:bg-white/5 transition-all cursor-pointer"><LifeBuoy className="h-4 w-4" /><span>گزارش مشکل</span></button>
        <button onClick={doLogout} aria-label="خروج" title="خروج" className="flex items-center gap-2 px-3 py-3 rounded-xl text-xs text-muted hover:text-down-text hover:bg-down/10 transition-all cursor-pointer"><LogOut className="h-4 w-4" /><span>خروج</span></button>
      </div>
    </aside>

        {/* ── MAIN CONTENT ── */}
        <main ref={mainRef} className="app-workspace-content flex-1 md:mr-[220px] p-4 sm:p-6 h-[calc(100vh-3.5rem)] overflow-y-auto">
          {children}
        </main>
      </div>

      {overlays}
    </div>
  );
}

