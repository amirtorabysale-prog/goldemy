/**
 * Goldemy — پوسته‌ی برنامه
 *
 * این فایل دو کار می‌کند و بس: نگه‌داشتن وضعیت مشترک (اتصال WebSocket، وضعیت
 * کاربر، مسیر جاری) و چیدن صفحه‌ها کنار هم. هر تکه‌ی رابط کاربری که منطق خودش
 * را دارد در ماژول خودش زندگی می‌کند:
 *
 *   chart/     — چارت شمعی، ابزار رسم، ویجت تریدینگ‌ویو، نمودار کوچک
 *   trading/   — دفتر سفارش و فرم ثبت سفارش
 *   coach/     — امتیاز دقت، گزارش هفتگی، پیمان روزانه، الگوها، تعهد، پیام مربی
 *   dna/       — پروفایل پویا و نمودار رادار
 *   shell/     — نوار اعلان و تور ایمنی خطا
 *   lib/       — قالب‌بندی عدد و تاریخ، صداها، ثابت‌ها
 *
 * ⚠️ قاعده‌ای که این تفکیک را نگه می‌دارد: ماژول‌ها هیچ‌وقت به App.tsx وابسته
 * نمی‌شوند. جریان وابستگی همیشه یک‌طرفه است — پوسته از ماژول‌ها استفاده می‌کند،
 * نه برعکس. اگر روزی یک ماژول به چیزی از پوسته نیاز داشت، آن چیز باید به
 * صورت prop به آن داده شود یا به lib/ منتقل شود.
 */

import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins,
  CheckCircle2,
  X,
  Wifi,
  WifiOff,
  Activity,
  Home,
  Grid,
  Award,
  Settings,
  LogOut,
  Menu,
  Lock,
  Clock,
  TrendingUp,
  User,
  Shield,
  Target,
  BarChart3,
  Trophy,
  DollarSign,
  MessageCircle,
  Send,
  Brain,
  GraduationCap,
  Swords,
  Volume2,
  VolumeX,
  Globe2,
  Sparkles,
  RefreshCw,
  Gem,
  Compass,
  Telescope,
} from 'lucide-react';

// ══════════════════════════════════════════════
// Types — تعریف‌ها در src/types.ts نگهداری می‌شوند تا با قرارداد سرور یکی بمانند
// ══════════════════════════════════════════════
import type {
  MarketTick,
  OrderBook,
  Candle,
  UserState,
  ServerMessage,
  OrderType,
  Toast,
  AiChatMessage,
  CompletedTrade,
  DnaInsights,
  WeeklyReport,
  DayBias,
  DailyPlanState,
  PatternsState,
  DnaProfileState,
  CommitmentState,
  UserProfile,
  Mission,
  ProfileQuestion,
  ProfileQuizState,
  JourneyState,
} from './types';
import { useRoute, navigateTo, type RouteId } from './router';
import { aggregateCandles, mergeCandles, TIMEFRAMES, type Timeframe } from './chart/candles';
import type { Drawing } from './chart/drawings';
import {
  loadCachedDrawings, cacheDrawings, clearCachedDrawings, fetchDrawings, pushDrawings,
} from './chart/persistence';
import { Avatar } from './ui/Avatar';
import { Shimmer, OrderBookSkeleton, OrderEntrySkeleton, ChartSkeleton, MentorThinking, ButtonSpinner } from './ui/Loading';
import { RouteTransition, PageFade } from './ui/LogoTransition';
import { AdminPanel } from './pages/AdminPanel';
import { AccountPage } from './pages/AccountPage';
import { SkillPath } from './pages/SkillPath';
import { Arena } from './pages/Arena';
import { Pricing } from './pages/Pricing';
import { LandingPage } from './pages/LandingPage';

// ── هوگو: مربی سایت ──
// در همه‌ی بخش‌ها حاضر است و به رفتار کاربر واکنش نشان می‌دهد. جدولِ واکنش‌ها
// در src/hugo/reactions.ts است؛ این‌جا فقط رویدادهای واقعی به آن وصل می‌شوند.
import { HugoProvider, useHugo } from './hugo/HugoProvider';
import { HugoAvatar } from './hugo/HugoAvatar';
import { reactionForClosedTrade } from './hugo/reactions';
import { JourneyCard, WelcomeGate, JourneyFinale } from './onboarding/Journey';
import { HugoTourProvider, type HugoTourApi } from './hugo/tour/HugoTourProvider';
import { CHART_TOOL_HINTS } from './hugo/tour/steps';

// ── ماژول‌های موضوعی ──
import { BACKEND_URL, REPORT_INTERVAL_MS, AI_STARTERS, NEXT_ACTION_TONE } from './lib/constants';
import { num, gatewayErrorMessage } from './lib/format';
import { playSyntheticSound } from './lib/sound';
import { collectPrices, type LivePrices } from './lib/priceReporter';

import { MazneChart, type ChartPreview, type GhostTrade } from './chart/MazneChart';
import { ChartToolRail, type ChartTool } from './chart/tools';
import { TradingViewPanel } from './chart/TradingViewPanel';
import { MiniPnlChart } from './chart/MiniPnlChart';

import { OrderBookPanel } from './trading/OrderBook';
import { OrderEntry } from './trading/OrderEntry';

import { AccuracyBadge, AccuracyDetail } from './coach/Accuracy';
import { WeeklyReportModal } from './coach/WeeklyReport';
import { PlanStrip, DailyCheckIn, DayReviewModal } from './coach/DailyPlan';
import { PatternsPanel } from './coach/Patterns';
import { CommitmentCard } from './coach/Commitment';
import { MentorMessage, AnalysisText } from './coach/MentorMessage';

import { DnaProfilePanel } from './dna/DnaProfile';
import { DnaRadar, TONE_COLORS } from './dna/DnaRadar';

import { AnnouncementBanner, type Announcement } from './shell/AnnouncementBanner';
import { ErrorBoundary } from './shell/ErrorBoundary';
import { SupportWidget } from './shell/SupportWidget';

/** یک دور گفتگو با مربی درباره‌ی یک معامله‌ی مشخص. */
type AnalysisTurn = { question: string | null; content: string };

/** وضعیت پنجره‌ی تحلیل معامله. سهمیه از سرور می‌آید، نه از شمارش سمت کلاینت. */
type AnalysisState = {
  trade: CompletedTrade;
  turns: AnalysisTurn[];
  loading: boolean;
  error: string;
  quota: { remaining: number; limit: number } | null;
};

// ══════════════════════════════════════════════
// ══════════════════════════════════════════════
// 📈 چارت شمعیِ قیمت گرم — روی همان قیمتی که کاربر واقعاً معامله می‌کند رسم می‌شود
// ══════════════════════════════════════════════
// MAIN APP COMPONENT
// ══════════════════════════════════════════════
/**
 * چیدمانِ دسکتاپ فعال است؟ — همان نقطه‌ی شکستِ `md` در تیلویند.
 *
 * تور برای آماده‌کردنِ رابط پیش از هر قدم لازمش دارد: زیر این عرض، ناوبری در
 * کشوی بازشونده است نه سایدبارِ ثابت، پس هدف‌های `nav-*` تا کشو باز نشود
 * اصلاً روی صفحه نیستند.
 */
const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;

function MainApp() {
  const [tick, setTick] = useState<MarketTick | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [historyState, setHistoryState] = useState<{ timeframe: Timeframe; candles: Candle[]; proxy: boolean; source?: string } | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [activeCandle, setActiveCandle] = useState<Candle | null>(null);
  const activeCandleRef = useRef<Candle | null>(null); // مقایسه‌ی سریع و همگام با آخرین کندلِ در حال شکل‌گیری
  // برای تایم‌فریم ۴ساعته باید تاریخچه‌ی کافی حفظ شود: ۳۰۰۰ دقیقه حدود ۱۲ کندل ۴ساعته است.
  const MAX_CANDLES_IN_MEMORY = 3000; // با MAX_CANDLES سرور (server/types.js) هم‌راستا
  const [userState, setUserState] = useState<UserState | null>(null);
  const [connection, setConnection] = useState<'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'>('CONNECTING');
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  // مسیر از آدرس مرورگر می‌آید، نه از state داخلی — تا لینک هر بخش قابل اشتراک باشد
  // و دکمه‌ی بازگشت مرورگر همان کاری را بکند که کاربر انتظار دارد.
  const [route, navigate] = useRoute();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  /**
   * فقط برای نمایش گزینه‌ی پنل مدیریت؛ مجوز واقعی سمت سرور بررسی می‌شود.
   * null یعنی «هنوز نپرسیده‌ایم» — با false یکی نیست: اگر ادمینی مستقیم /admin را
   * رفرش کند، تا رسیدن پاسخ نباید از صفحه بیرون انداخته شود.
   */
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('goldemy_is_logged_in') === 'true');
  const [userPhone, setUserPhone] = useState(() => localStorage.getItem('goldemy_user_phone') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('goldemy_auth_token') || '');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  // ⚠️ Context نمی‌تواند این‌جا مصرف شود: HugoTourProvider خودش داخل همین
  // JSX نصب می‌شود، پس MainApp والدِ آن است، نه فرزندش. کنترلِ replay از
  // طریق onReady به این ref می‌رسد — نگاه کنید به پایینِ فایل.
  const hugoTourApiRef = useRef<HugoTourApi | null>(null);
  // ⚠️ ref برای صدا زدنِ replay کافی است ولی برای *تصمیم‌گیریِ رندر* نه — تغییرِ
  // ref رندر نمی‌سازد. مودال‌های دیگر باید بدانند تور روی صفحه است یا نه، پس
  // وضعیتش جدا در state هم نگه داشته می‌شود.
  const [tourStatus, setTourStatus] = useState<HugoTourApi['status']>('not_started');
  const [mobileTerminalTab, setMobileTerminalTab] = useState<'chart' | 'order'>('chart');
  const [showMobileBook, setShowMobileBook] = useState(false);
  const [timeframe, setTimeframe] = useState<Timeframe>(1);
  const [chartTool, setChartTool] = useState<ChartTool>('none');
  /** با هر افزایش، OrderEntry بخشِ حد سود/ضرر را باز می‌کند — برای قدمِ «حد ضرر»ِ تور. */
  const [openTpSlSignal, setOpenTpSlSignal] = useState(0);
  /**
   * برای شروطِ تورِ پیشرفته: «اولین درسِ کامل‌شده». SkillPath خودش را اینجا
   * گزارش نمی‌دهد (پیشرفتِ آموزش سمتِ همان کامپوننت می‌ماند) — به‌جایش با
   * قبولی در اولین آزمون یک رویدادِ سراسری می‌فرستد و این پرچم را ست می‌کند.
   */
  const [firstLessonDone, setFirstLessonDone] = useState(() => localStorage.getItem('goldemy_first_lesson_done') === '1');
  useEffect(() => {
    const onLessonPassed = () => { localStorage.setItem('goldemy_first_lesson_done', '1'); setFirstLessonDone(true); };
    window.addEventListener('goldemy-lesson-passed', onLessonPassed);
    return () => window.removeEventListener('goldemy-lesson-passed', onLessonPassed);
  }, []);
  /**
   * رسم‌های کاربر روی چارت.
   *
   * 🐛 پیش‌تر فقط در حافظه‌ی صفحه بودند و با هر رفرش کل تحلیل از بین می‌رفت.
   * حالا در localStorage می‌مانند (src/chart/persistence.ts) و چون نقاطشان به
   * زمان لنگر دارند نه شماره‌ی کندل، بعد از بازگشت دقیقاً سرِ جای خودشان‌اند.
   */
  const [drawings, setDrawings] = useState<Drawing[]>(loadCachedDrawings);
  /** آهنربا پیش‌فرض روشن است: تازه‌کار با آن سطح را دقیق روی کندل می‌گذارد. */
  const [magnet, setMagnet] = useState(true);
  /** با هر افزایش، چارت به نمای پیش‌فرض برمی‌گردد. */
  const [chartReset, setChartReset] = useState(0);
  /** تعداد کندلِ جلوی چشم کاربر — بخشی از بافتاری که به مربی داده می‌شود. */
  const [visibleCandles, setVisibleCandles] = useState(0);
  /** پیش‌نمایشِ حد سود/ضررِ فرم سفارش، پیش از ثبت — روی چارت به‌صورت ناحیه‌ی نقطه‌چین دیده می‌شود. */
  const [orderPreview, setOrderPreview] = useState<ChartPreview | null>(null);
  /** پنجره‌ی تحلیل معامله توسط مربی. */
  const [analysis, setAnalysis] = useState<AnalysisState | null>(null);
  const [analysisQuestion, setAnalysisQuestion] = useState('');
  const [chartView, setChartView] = useState<'mazne' | 'global'>('mazne');
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem('goldemy_muted') === 'true');
  const wsRef = useRef<WebSocket | null>(null);
  const appReconnectAttempts = useRef(0);

  // AI State
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiScrollRef = useRef<HTMLDivElement>(null);
  const [dnaInsights, setDnaInsights] = useState<DnaInsights | null>(null);

  // ── حساب کاربری ──
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileNameDraft, setProfileNameDraft] = useState('');
  const [profileEmailDraft, setProfileEmailDraft] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // ── مسیر شناخت کاربر ──
  const [quiz, setQuiz] = useState<ProfileQuizState | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSaving, setQuizSaving] = useState(false);
  /** کاربر می‌تواند سؤال‌های روزانه را فعلاً کنار بگذارد — اجبار، آزاردهنده است. */
  const [quizDismissed, setQuizDismissed] = useState(false);
  const positionsSectionRef = useRef<HTMLDivElement>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // ── مسیر شروع + هوگو ──
  // مسیر، وضعیتش را از سرور می‌گیرد (هیچ قدمی سمت کلاینت «تمام‌شده» نمی‌شود) و
  // هوگو همان API واکنش‌هاست که Provider در پایین همین فایل فراهم می‌کند.
  const hugo = useHugo();
  // هندلر WebSocket یک‌بار ساخته می‌شود و برای همیشه همان می‌ماند؛ اگر مستقیم به
  // hugo بچسبد، بعد از اولین رندر به نسخه‌ی کهنه‌اش گیر می‌کند (مثلاً کاربر
  // هوگو را ساکت کرده ولی هندلر هنوز نسخه‌ی قبل از ساکت شدن را دارد).
  const hugoRef = useRef(hugo);
  hugoRef.current = hugo;
  /**
   * راهنمای لحظه‌ایِ ابزارهای چارت — به‌جای معرفیِ نُه ابزار پشت‌سرِ هم در تور،
   * اولین باری که کاربر خودِ ابزار را انتخاب می‌کند، هوگو همان یک جمله را
   * می‌گوید. seenChartToolsRef با localStorage همگام است تا با رفرشِ صفحه هم
   * دوباره تکرار نشود.
   */
  const seenChartToolsRef = useRef<Set<string> | null>(null);
  const hintChartToolOnce = useCallback((id: string) => {
    if (!seenChartToolsRef.current) {
      let stored: string[] = [];
      try { stored = JSON.parse(localStorage.getItem('goldemy_hugo_seen_chart_tools') || '[]'); } catch { /* نادیده */ }
      seenChartToolsRef.current = new Set(stored);
    }
    const seen = seenChartToolsRef.current;
    if (seen.has(id)) return;
    seen.add(id);
    try { localStorage.setItem('goldemy_hugo_seen_chart_tools', JSON.stringify(Array.from(seen))); } catch { /* نادیده */ }
    const hint = CHART_TOOL_HINTS[id];
    if (hint) hugoRef.current.say({ mood: hint.mood, line: hint.message, ttl: 9000, priority: 4 });
  }, []);
  const [journey, setJourney] = useState<JourneyState | null>(null);
  /** مودال خوش‌آمد فقط یک‌بار روی هر مرورگر باز می‌شود؛ رفرش صفحه دوباره بازش نکند. */
  const [welcomeSeen, setWelcomeSeen] = useState(() => localStorage.getItem('goldemy_hugo_welcomed') === 'true');
  const [showFinale, setShowFinale] = useState(false);

  // 🚀 گاوصندوق قیمت‌های لایو فرانت‌اند (برای بلاک کردن دیتای اشتباه سرور)
  const livePricesRef = useRef<LivePrices>({ usd: null, gold: null });

  // ── Price Flashing Animation ──
  const prevPriceRef = useRef<number | null>(null);
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (!tick?.price) return;
    // ⚠️ باگ قبلی: مرجع فقط وقتی قیمت تغییر نکرده بود به‌روز می‌شد، پس جهت فلش
    // برای همیشه نسبت به اولین قیمت سنجیده می‌شد. حالا همیشه به‌روز می‌شود.
    const previous = prevPriceRef.current;
    prevPriceRef.current = tick.price;
    if (previous === null || previous === tick.price) return;

    setPriceFlash(tick.price > previous ? 'up' : 'down');
    const timer = setTimeout(() => setPriceFlash(null), 600);
    return () => clearTimeout(timer);
  }, [tick?.price]);

  const toggleMute = () => {
    const nextState = !isMuted;
    setIsMuted(nextState);
    localStorage.setItem('goldemy_muted', String(nextState));
  };

  // ── Auth & WS ──
  const handleLoginSuccess = (phone: string, token: string) => {
    localStorage.setItem('goldemy_is_logged_in', 'true');
    localStorage.setItem('goldemy_user_phone', phone);
    localStorage.setItem('goldemy_auth_token', token);
    setIsLoggedIn(true); setUserPhone(phone); setAuthToken(token);
    addToast('ورود با موفقیت انجام شد.', 'success');
    playSyntheticSound('profit', isMuted);
    setTimeout(() => connectWebSocket(token), 300);
  };

  const connectWebSocket = (overrideToken?: string) => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }
    
    setConnection('CONNECTING');
    
    let token = overrideToken || authToken || localStorage.getItem('goldemy_auth_token') || '';
    if (token === 'undefined' || token === 'null') token = '';

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnection('CONNECTED');
      appReconnectAttempts.current = 0;
      // 🛡️ توکن دیگر در Query String آدرس نمی‌رود (نشت در لاگ سرور و پراکسی).
      // بلافاصله پس از برقراری اتصال، در بدنه‌ی پیام AUTH ارسال می‌شود.
      ws.send(JSON.stringify({ type: 'AUTH', data: { token } }));
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        
        // ✅ قیمت سرور تنها منبع حقیقت است.
        // پیش‌تر فرانت‌اند قیمت را محلی بازنویسی می‌کرد؛ نتیجه این بود که کاربر یک قیمت
        // می‌دید ولی معامله‌اش روی قیمت دیگری (قیمت سرور) اجرا می‌شد.
        if (msg.type === 'INIT' || msg.type === 'TICK') {
          const st = msg.data.tick;
          if (st) {
            setTick(prev => ({
              ...st,
              change: prev && prev.price > 0 ? st.price - prev.price : 0,
            }));
          }

          if (msg.data.orderBook) setOrderBook(msg.data.orderBook);
          if (msg.type === 'INIT') {
            if (msg.data.candles) setCandles(msg.data.candles);
            // کندلِ در حال شکل‌گیری در INIT نیست (فقط کندل‌های تمام‌شده) —
            // با اتصال جدید ریست می‌شود تا با کندلِ اتصال قبلی قاطی نشود.
            activeCandleRef.current = null;
            setActiveCandle(null);
            if (msg.data.user) setUserState(msg.data.user);
          }
        }

        // ✅ پیش‌تر این پیام اصلاً پردازش نمی‌شد — چارت هیچ‌وقت زنده آپدیت نمی‌شد.
        if (msg.type === 'CANDLE_UPDATE') {
          const incoming: Candle = msg.data;
          const previous = activeCandleRef.current;
          // اگر زمانِ کندلِ در حال شکل‌گیریِ قبلی با این یکی فرق دارد، یعنی آن
          // کندل تمام شده و باید به تاریخچه اضافه شود.
          if (previous && previous.time !== incoming.time) {
            setCandles((prev) => {
              const next = [...prev, previous];
              return next.length > MAX_CANDLES_IN_MEMORY ? next.slice(next.length - MAX_CANDLES_IN_MEMORY) : next;
            });
          }
          activeCandleRef.current = incoming;
          setActiveCandle(incoming);
        }

        if (msg.type === 'USER_UPDATE') setUserState(msg.data);
        if (msg.type === 'NOTIFICATION') {
          addToast(msg.data.message, msg.data.type);
          if (msg.data.message.includes('تسویه شد')) {
            playSyntheticSound(msg.data.type === 'success' ? 'profit' : 'loss', isMuted);
          }
          // کال مارجین از هر ضرر دیگری جدا است: تحلیل اشتباه نبوده، اندازه‌ی
          // ریسک اشتباه بوده — و هوگو باید همین را بگوید، نه یک دلداریِ کلی.
          if (msg.data.message.includes('کال مارجین')) hugoRef.current.react('liquidation');
        }
      } catch (e) {}
    };
    
    ws.onclose = (event) => {
      setConnection('DISCONNECTED');

      // کد ۴۰۰۱ یعنی سرور توکن را رد کرده. تلاش دوباره بی‌فایده است و فقط
      // باعث حلقه‌ی بی‌پایان اتصال مجدد و فشار روی سرور می‌شود.
      if (event.code === 4001) {
        localStorage.removeItem('goldemy_auth_token');
        localStorage.removeItem('goldemy_is_logged_in');
        setAuthToken('');
        setIsLoggedIn(false);
        return;
      }

      const backoffTime = Math.min(4000 * Math.pow(2, appReconnectAttempts.current), 60000);
      appReconnectAttempts.current += 1;
      setTimeout(() => connectWebSocket(), backoffTime);
    };

    ws.onerror = () => setConnection('DISCONNECTED');
  };

  useEffect(() => { 
    if (isLoggedIn) connectWebSocket(); 
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    }; 
  }, [isLoggedIn]);

  /**
   * گزارش‌گر قیمت — منطق واکشی در src/lib/priceReporter.ts است.
   *
   * اینجا فقط زمان‌بندی و ارسال انجام می‌شود: هر چند ثانیه یک بار قیمت‌ها جمع
   * می‌شوند و اگر اتصال باز بود به سرور گزارش می‌شوند.
   */
  useEffect(() => {
    if (connection !== 'CONNECTED' || !wsRef.current) return;

    let stopped = false;
    const reportOnce = async () => {
      const prices = await collectPrices(livePricesRef.current);
      if (stopped) return;
      livePricesRef.current = prices;
      if (wsRef.current?.readyState === WebSocket.OPEN && (prices.usd || prices.gold)) {
        wsRef.current.send(JSON.stringify({
          type: 'REPORT_PRICES',
          data: { usdIrtPrice: prices.usd, globalGoldSpot: prices.gold },
        }));
      }
    };

    reportOnce();
    const interval = setInterval(reportOnce, REPORT_INTERVAL_MS);
    return () => { stopped = true; clearInterval(interval); };
  }, [connection]);
  // ── Actions ──
  const sendAction = (a: Record<string, unknown>) => { 
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(a)); 
    } else {
      addToast('اتصال با سرور قطع است.', 'error');
      playSyntheticSound('error', isMuted);
    }
  };

  const handlePlaceOrder = (type: OrderType, amount: number, limitPrice?: number, takeProfit?: number, stopLoss?: number, leverage?: number, emotion?: number) => {
    // قیمت اجرا را سرور از اوراکل تعیین می‌کند؛ limitPrice فقط سقف/کف قابل قبول است.
    // اهرم هم مثل قیمت، سمت سرور دوباره اعتبارسنجی می‌شود.
    sendAction({ type: 'PLACE_ORDER', data: { type, amount, limitPrice, takeProfit, stopLoss, leverage, emotion } });
    playSyntheticSound('order', isMuted);

    // ⚠️ هوگو این‌جا حرف می‌زند نه بعد از بسته شدن معامله: نبودِ حد ضرر را باید
    // *الان* گفت که هنوز قابل جبران است. بعد از ضرر، همین جمله فقط سرزنش است.
    if (leverage && leverage >= 10) hugoRef.current.react('high_leverage');
    else if (!stopLoss) hugoRef.current.react('trade_no_stop');
    else hugoRef.current.react('trade_opened');
  };

  const handleClosePosition = (id: string) => {
    sendAction({ type: 'CLOSE_POSITION', data: { id } });
  };

  const addToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  };
  
  const removeToast = (id: string) => {
    setToasts(p => p.filter(t => t.id !== id));
  };
  
  // امتیاز دقت روی خودِ معامله می‌آید، پس نیازی به واکشی جدا نیست — فقط انتخاب.
  const [accuracyTrade, setAccuracyTrade] = useState<CompletedTrade | null>(null);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [dailyPlan, setDailyPlan] = useState<DailyPlanState | null>(null);
  const [patterns, setPatterns] = useState<PatternsState | null>(null);
  const [dnaProfile, setDnaProfile] = useState<DnaProfileState | null>(null);
  const [commitment, setCommitment] = useState<CommitmentState | null>(null);
  const [acceptingRule, setAcceptingRule] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showDayReview, setShowDayReview] = useState(false);
  const [planSaving, setPlanSaving] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [reportIsNew, setReportIsNew] = useState(false);
  const [showReport, setShowReport] = useState(false);

  /** معامله‌هایی که امتیاز دقتشان زیر «خوب» است — همان‌هایی که جا برای یادگیری دارند. */
  const lowAccuracyTrades = useMemo(
    () => (userState?.completedTrades || []).filter((t) => (t.accuracy?.score ?? 100) < 70),
    [userState]
  );
  const accurateCount = useMemo(
    () => (userState?.completedTrades || []).filter((t) => (t.accuracy?.score ?? 0) >= 85).length,
    [userState]
  );


  // کندل‌های تاریخچه + کندلِ در حال شکل‌گیری، برای رسم در چارت قیمت گرم
  const mazneCandles = useMemo(
    () => (activeCandle ? [...candles, activeCandle] : candles),
    [candles, activeCandle]
  );

  // وب‌سوکت فقط پنجرهٔ زنده را می‌دهد؛ تاریخچهٔ بلند با تغییر تایم‌فریم از API
  // خوانده می‌شود. اگر API موقتاً شکست بخورد، چارت زنده همچنان کار می‌کند.
  useEffect(() => {
    if (!isLoggedIn || route !== 'terminal' || chartView !== 'mazne') return;
    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError('');

    fetch(`/api/market/candles?timeframe=${timeframe}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'تاریخچه دریافت نشد.');
        if (!Array.isArray(data.candles)) throw new Error('پاسخ تاریخچه نامعتبر است.');
        setHistoryState({
          timeframe,
          candles: data.candles,
          proxy: Boolean(data.proxy),
          source: data.source,
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setHistoryError(err?.message || 'تاریخچه دریافت نشد.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setHistoryLoading(false);
      });

    return () => controller.abort();
  }, [isLoggedIn, route, chartView, timeframe]);

  const liveTfCandles = useMemo(
    () => aggregateCandles(mazneCandles, timeframe),
    [mazneCandles, timeframe]
  );
  const tfCandles = useMemo(() => {
    const history = historyState?.timeframe === timeframe ? historyState.candles : [];
    return mergeCandles(history, liveTfCandles);
  }, [historyState, liveTfCandles, timeframe]);

  const handleAddDrawing = useCallback((drawing: Drawing) => {
    setDrawings((d) => [...d, drawing]);
  }, []);

  const handleRemoveDrawing = useCallback((id: string) => {
    setDrawings((d) => d.filter((x) => x.id !== id));
  }, []);

  /** جابه‌جایی یا ویرایش یک رسمِ موجود — ترتیب حفظ می‌شود تا شکل جلو و عقب نپرد. */
  const handleUpdateDrawing = useCallback((next: Drawing) => {
    setDrawings((d) => d.map((x) => (x.id === next.id ? next : x)));
  }, []);

  /**
   * رسم‌ها روی سرور می‌مانند، پس با خروج و ورود دوباره برمی‌گردند.
   *
   * ⚠️ ترتیب اهمیت دارد و ظریف است: تا وقتی نسخه‌ی سرور نیامده، هیچ چیزی به
   * سرور نوشته نمی‌شود. بدون این قفل، همان چند صدم ثانیه‌ای که وضعیت هنوز خالی
   * (یا فقط کشِ محلی) است، به‌عنوان «وضعیت نهایی» روی سرور می‌نشست و تحلیل
   * ذخیره‌شده‌ی کاربر را پاک می‌کرد.
   */
  const drawingsLoaded = useRef(false);

  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      const remote = await fetchDrawings(authToken);
      if (cancelled) return;
      // null یعنی سرور در دسترس نبود — کشِ محلی نگه داشته می‌شود، وگرنه یک قطعیِ
      // لحظه‌ای اینترنت تحلیل کاربر را از جلوی چشمش پاک می‌کرد.
      if (remote) { setDrawings(remote); cacheDrawings(remote); }
      drawingsLoaded.current = true;
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken]);

  /**
   * کش بلافاصله نوشته می‌شود تا رفرش آنی باشد؛ سرور کمی بعد و بی‌سروصدا.
   *
   * 🐛 شرط isLoggedIn حیاتی است. بدون آن، خروج از حساب یک نشتِ حریم خصوصی بود:
   * doLogout حافظه را پاک می‌کرد، ولی چون authToken عوض می‌شد این افکت دوباره
   * اجرا می‌شد — و پیش از آنکه صفحه رفرش شود، همان رسم‌هایی که هنوز در state
   * بودند را دوباره در حافظه می‌نوشت. نتیجه: نفر بعدی که روی همان مرورگر وارد
   * می‌شد، تحلیل کاربر قبلی را می‌دید.
   */
  useEffect(() => {
    if (!isLoggedIn) return;
    cacheDrawings(drawings);
    if (!drawingsLoaded.current || !authToken) return;
    const timer = setTimeout(() => { pushDrawings(authToken, drawings); }, 600);
    return () => clearTimeout(timer);
  }, [drawings, authToken, isLoggedIn]);

  // بعد از کامل شدن یک رسم، ابزار به حالت انتخاب برمی‌گردد — وگرنه کلیک بعدیِ
  // کاربر که معمولاً برای جابه‌جایی چارت است، ناخواسته یک رسم دیگر می‌سازد.
  const handleToolDone = useCallback(() => setChartTool('none'), []);

  /**
   * تحلیل یک معامله‌ی بسته‌شده توسط مربی.
   *
   * بافتار چارت — تایم‌فریم، تعداد کندلی که جلوی چشم کاربر بوده، و سطوح و خط‌های
   * روندی که خودش کشیده — همراه درخواست می‌رود. همین چیزی است که تفاوت «نصیحت
   * کلی» با «تحلیل همین معامله» را می‌سازد: مربی می‌بیند کاربر به چه نگاه می‌کرده.
   */
  const requestAnalysis = async (trade: CompletedTrade, question: string | null) => {
    setAnalysis((a) => (a ? { ...a, loading: true, error: '' } : a));
    try {
      const res = await fetch(`${BACKEND_URL}/api/ai-mentor/analyze-trade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          tradeId: trade.id,
          question,
          chartContext: {
            timeframe,
            visibleCandles,
            hlines: drawings.filter((d) => d.kind === 'hline').map((d) => d.points[0].price),
            trendCount: drawings.filter((d) => d.kind === 'trend' || d.kind === 'channel').length,
            tools: drawings.map((d) => d.kind),
            notes: drawings.filter((d) => d.kind === 'text').map((d) => d.text || ''),
          },
        }),
      });
      // 🐛 پیش‌تر اینجا فقط res.json() صدا زده می‌شد و هر پاسخِ غیرJSON به یک پیام
      // مبهم تبدیل می‌شد. هر مسیرِ خودِ سرور با فیلد error جواب می‌دهد، پس نبودنِ
      // آن یعنی خطا اصلاً به اپ نرسیده و از لایه‌ی جلوترِ آن (پراکسی) آمده —
      // دقیقاً همان چیزی که بدون دیدن کد وضعیت قابل تشخیص نیست.
      const raw = await res.text();
      let data: any = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { /* پاسخ JSON نبود */ }

      if (!res.ok || typeof data.content !== 'string') {
        setAnalysis((a) => (a ? {
          ...a, loading: false,
          error: data.error || gatewayErrorMessage(res.status),
          quota: data.quota ?? a.quota,
        } : a));
        return;
      }

      setAnalysisQuestion('');
      setAnalysis((a) => (a ? {
        ...a, loading: false, error: '',
        quota: data.quota ?? a.quota,
        turns: [...a.turns, { question, content: data.content }],
      } : a));
    } catch {
      setAnalysis((a) => (a ? { ...a, loading: false, error: 'ارتباط با سرور برقرار نشد.' } : a));
    }
  };

  const openAnalysis = (trade: CompletedTrade) => {
    setAnalysisQuestion('');
    setAnalysis({ trade, turns: [], loading: true, error: '', quota: null });
    requestAnalysis(trade, null);
  };

  /**
   * تحلیل عمیق — هنوز به API دقیق (نقطه‌ی ورود ایده‌آل، نقاط پیشنهادی) وصل
   * نیست؛ فعلاً فقط با صدای هوگو به کاربر می‌گوید در راه است، به‌جای اینکه
   * دکمه بی‌جواب بماند یا قفل نشان بدهد.
   */
  const openDeepAnalysis = (_trade: CompletedTrade) => {
    hugo.say({
      mood: 'thinking',
      line: 'تحلیل عمیق داره آماده می‌شه — با نقطه‌ی ورود دقیق‌تر و نقاط پیشنهادی. فعلاً از «تحلیل ساده» استفاده کن.',
      ttl: 9000,
      priority: 5,
    });
  };

  const totalPnl = useMemo(() => userState?.pnl || 0, [userState]);
  const winRate = useMemo(() => { if (!userState || userState.completedTrades.length === 0) return 0; const wins = userState.completedTrades.filter(t => (t.pnl || 0) > 0).length; return Math.round((wins / userState.completedTrades.length) * 100); }, [userState]);
  const totalTrades = userState?.completedTrades.length || 0;
  const tDna = userState?.tradingDNA;

  /**
   * شبحِ آخرین معامله‌ی ضررده روی چارت — همان پنجره‌ی ۵ دقیقه‌ای که سرور برای
   * «معامله‌ی انتقامی» تعریف کرده (server/services/dnaEngine.js:
   * REVENGE_WINDOW_MS)، فقط این‌جا *پیش* از معامله‌ی بعدی نشانش می‌دهد، نه
   * postmortemِ بعدش. کاربر می‌بیند دفعه‌ی قبل دقیقاً همین‌جا چه اتفاقی افتاد.
   */
  const REVENGE_GHOST_WINDOW_MS = 5 * 60 * 1000;
  const lastClosedTrade = userState?.completedTrades?.[0] ?? null;
  const revengeGhost: GhostTrade | null = (
    lastClosedTrade && lastClosedTrade.pnl < 0 && lastClosedTrade.exitPrice != null
    && (Date.now() - lastClosedTrade.timestamp) < REVENGE_GHOST_WINDOW_MS
  ) ? { side: lastClosedTrade.type, entryPrice: lastClosedTrade.entryPrice, exitPrice: lastClosedTrade.exitPrice, pnl: lastClosedTrade.pnl } : null;

  /** یک‌بار برای هر معامله هوگو تذکر می‌دهد — نه هر رندر (این مقدار هر تیکِ قیمت دوباره حساب می‌شود). */
  const revengeGhostWarnedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!revengeGhost || !lastClosedTrade) return;
    if (revengeGhostWarnedRef.current === lastClosedTrade.id) return;
    revengeGhostWarnedRef.current = lastClosedTrade.id;
    hugo.say({
      mood: 'worried',
      line: 'معامله‌ی قبلی‌ات ضررده بود و هنوز چند دقیقه نگذشته. شبحش رو روی چارت گذاشتم — قبل از معامله‌ی بعدی، یه نگاه بهش بنداز.',
      ttl: 11000,
      priority: 7,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revengeGhost?.pnl, lastClosedTrade?.id]);

  // تفسیر متریک‌ها سمت سرور ساخته می‌شود (server/services/dnaInsights.js) تا آستانه‌ها
  // در دو جا تعریف نشوند. هر بار که DNA عوض شد (یعنی معامله‌ای تسویه شد) دوباره خوانده می‌شود.
  const dnaSignature = tDna ? `${tDna.totalTrades}:${tDna.greedLevel}:${tDna.fearLevel}:${tDna.disciplineScore}:${tDna.avgRiskReward}` : '';
  useEffect(() => {
    if (!isLoggedIn || !dnaSignature) return;
    let cancelled = false;
    (async () => {
      try {
        const token = authToken || localStorage.getItem('goldemy_auth_token');
        const res = await fetch(`${BACKEND_URL}/api/user/dna`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.insights) setDnaInsights(data.insights);
      } catch { /* تفسیر اختیاری است — نبودش نباید صفحه را بشکند */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, dnaSignature, authToken]);

  // ══════════════════════════════════════════════
  // 🎯 داشبورد: «الان چه کار کنم؟»
  //
  // فلسفه‌ی این بخش از پلتفرم‌های آموزشی خوب گرفته شده: صفحه‌ی خانه نباید فقط
  // آمار نشان دهد، باید در هر لحظه یک کار مشخص جلوی کاربر بگذارد. همه‌ی این
  // محاسبات از داده‌ی واقعی می‌آیند — هیچ شمارنده‌ی ساختگی‌ای در کار نیست.
  // ══════════════════════════════════════════════
  const openPositions = userState?.positions?.length || 0;

  /**
   * مسیر پیشرفت و سطح — از سرور می‌آید، نه از شمارش سمت کلاینت.
   *
   * دلیلش این نیست که کلاینت نمی‌تواند بشمارد؛ این است که سطح، سهمیه‌ی تحلیل و
   * آواتارهای باز‌شده را تعیین می‌کند. هر عددی که پاداش می‌دهد باید سمت سرور
   * محاسبه شود، وگرنه پاداش بی‌معنا می‌شود.
   */
  const progress = profile?.progress ?? null;
  const missions: Mission[] = progress?.missions ?? [];

  /**
   * یک کار مشخص برای همین حالا. ترتیب اهمیت دارد: چیزی که باز و ناتمام است،
   * بر چیزی که فقط «خوب است انجام شود» اولویت دارد.
   */
  const nextAction = useMemo(() => {
    if (!userState) return null;

    if (totalTrades === 0 && openPositions === 0) {
      return {
        tone: 'start' as const,
        title: 'اولین معامله‌ات را انجام بده',
        body: `${num(userState.rialBalance)} تومان سرمایه‌ی تمرینی داری. بدون ریسک واقعی، همان بازار واقعی طلای آبشده.`,
        cta: 'رفتن به ترمینال', go: 'terminal' as const,
      };
    }
    if (openPositions > 0) {
      const pnl = userState.positions.reduce((s, p) => s + (p.pnl || 0), 0);
      const noProtection = userState.positions.filter((p) => !p.stopLoss).length;
      return {
        tone: 'live' as const,
        title: `${num(openPositions)} پوزیشن باز داری`,
        body: noProtection > 0
          ? `${num(noProtection)} پوزیشن بدون حد ضرر است. اگر بازار برخلافت حرکت کند، چیزی جلویش را نمی‌گیرد.`
          : `سود/زیان لحظه‌ای: ${num(Math.round(pnl))} تومان. همه‌ی پوزیشن‌هایت حد ضرر دارند.`,
        cta: 'مدیریت پوزیشن‌ها', go: 'terminal' as const, focus: 'positions' as const,
      };
    }
    if (lowAccuracyTrades.length > 0) {
      const worst = lowAccuracyTrades[0];
      return {
        tone: 'learn' as const,
        title: `${num(lowAccuracyTrades.length)} معامله با دقت پایین`,
        body: worst.accuracy?.biggestMistake
          ? `بیشترین امتیازی که از دست دادی: ${worst.accuracy.biggestMistake.label} — ${worst.accuracy.biggestMistake.verdict}.`
          : 'امتیاز دقت می‌گوید چقدر درست معامله کردی، نه چقدر سود کردی.',
        cta: 'دیدن جزئیات', act: () => setAccuracyTrade(worst),
      };
    }
    if (dnaInsights && !dnaInsights.ready) {
      return {
        tone: 'start' as const,
        title: `${num(dnaInsights.tradesNeeded)} معامله تا تحلیل رفتاری`,
        body: 'با چند معامله‌ی دیگر، الگوی طمع و ترس و انضباطت از روی رفتار واقعی‌ات محاسبه می‌شود.',
        cta: 'ادامه بده', go: 'terminal' as const,
      };
    }
    return {
      tone: 'insight' as const,
      title: 'تحلیل رفتاری‌ات آماده است',
      body: dnaInsights?.headline || 'الگوی معاملاتی‌ات را در صفحه‌ی ترید دی‌ان‌ای ببین.',
      cta: 'دیدن تحلیل', go: 'profile' as const,
    };
  }, [userState, totalTrades, openPositions, lowAccuracyTrades, dnaInsights]);

  /** فرم‌های نام و ایمیل فقط بار اول از سرور پر می‌شوند. */
  const draftsInitialized = useRef(false);

  const loadProfile = useCallback(async () => {
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/user/profile`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      setProfile(data);

      // ⚠️ نوشته‌ی نیمه‌کاره‌ی کاربر بازنویسی نمی‌شود: این تابع حالا با هر معامله
      // دوباره صدا زده می‌شود، و اگر درست وسط تایپ کردنِ نام اجرا شود، حرف‌هایش
      // را پاک می‌کند.
      if (!draftsInitialized.current) {
        draftsInitialized.current = true;
        setProfileNameDraft(data.displayName || '');
        setProfileEmailDraft(data.email || '');
      }
    } catch { /* پروفایل اختیاری است — نبودش نباید صفحه را بشکند */ }
  }, [authToken]);

  // پروفایل حالا سطح و مأموریت‌ها را هم می‌آورد، و آن‌ها با هر معامله عوض
  // می‌شوند — پس دیگر «یک‌بار پس از ورود» کافی نیست.
  useEffect(() => {
    if (!isLoggedIn) return;
    loadProfile();
  }, [isLoggedIn, loadProfile, totalTrades, accurateCount]);

  /**
   * گزارش هفتگی خودش می‌آید.
   *
   * یک‌بار پس از ورود واکشی می‌شود و اگر هفته‌ی تازه‌ای باشد که کاربر ندیده،
   * خودش باز می‌شود. این تفاوت اصلی با یک صفحه‌ی گزارش است: کاربر لازم نیست
   * بداند چنین چیزی وجود دارد تا ببیندش.
   */
  /**
   * آیا این کاربر ادمین است — فقط برای اینکه گزینه‌ی پنل را نشان بدهیم یا نه.
   *
   * ⚠️ این یک تصمیم امنیتی نیست. مجوز واقعی سمت سرور و روی تک‌تکِ درخواست‌های
   * /api/admin بررسی می‌شود؛ اگر کسی این متغیر را در مرورگرش دستکاری کند فقط یک
   * صفحه‌ی خالی می‌بیند که همه‌ی درخواست‌هایش ۴۰۴ می‌گیرد.
   */
  useEffect(() => {
    if (!isLoggedIn || !authToken) { setIsAdmin(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/me`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!cancelled) setIsAdmin(res.ok);
      } catch { if (!cancelled) setIsAdmin(false); }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken]);

  // کاربر عادی روی /admin نمی‌ماند؛ صفحه‌ای که همه‌ی درخواست‌هایش ۴۰۴ می‌گیرد
  // فقط گیج‌کننده است.
  useEffect(() => {
    if (route === 'admin' && isAdmin === false) navigate('dashboard');
  }, [route, isAdmin, navigate]);

  /**
   * اعلان سراسری.
   *
   * بستنِ اعلان با شناسه‌اش ذخیره می‌شود، نه با یک پرچم ساده: اعلان بعدی باید
   * دوباره دیده شود، وگرنه اولین «باشه» کاربر همه‌ی خبرهای آینده را هم می‌بندد.
   */
  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/announcement`);
        if (!res.ok) return;
        const { announcement: a } = await res.json();
        if (cancelled || !a) return;
        if (localStorage.getItem('goldemy_announcement_seen') === a.id) return;
        setAnnouncement(a);
      } catch { /* اعلان جانبی است */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn]);

  const dismissAnnouncement = useCallback(() => {
    setAnnouncement((a) => {
      if (a) localStorage.setItem('goldemy_announcement_seen', a.id);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/user/weekly-report`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setWeeklyReport(data.report);
        setReportIsNew(!!data.isNew);
        // گزارشِ هفته‌ی خالی خودش باز نمی‌شود؛ مزاحمتِ بی‌فایده است.
        if (data.isNew && !data.report?.isEmpty) setShowReport(true);
      } catch { /* گزارش اختیاری است — نبودش نباید صفحه را بشکند */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken]);

  /**
   * پیمان روزانه با هر تغییر در معاملات دوباره خوانده می‌شود، چون سنجه‌های
   * زنده‌اش (ورودِ مصرف‌شده، بودجه‌ی زیان) باید حین معامله به‌روز بمانند.
   */
  const loadDailyPlan = useCallback(async () => {
    if (!authToken) return null;
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/daily-plan`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (!res.ok) return null;
      const data = await res.json();
      setDailyPlan(data);
      return data as DailyPlanState;
    } catch { return null; }
  }, [authToken]);

  useEffect(() => {
    if (!isLoggedIn) return;
    loadDailyPlan();
  }, [isLoggedIn, loadDailyPlan, totalTrades, openPositions]);

  /** پروفایل پویای DNA — ماه جاری با مقایسه‌ی ماه قبل و روند شش ماه. */
  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/user/dna-profile`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setDnaProfile(data);
      } catch { /* اختیاری است */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken, totalTrades]);

  /** تعهد فعال و وضعیت رعایتش — با هر معامله‌ی تازه دوباره سنجیده می‌شود. */
  const loadCommitment = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/commitment`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (res.ok) setCommitment(await res.json());
    } catch { /* اختیاری است */ }
  }, [authToken]);

  useEffect(() => { if (isLoggedIn) loadCommitment(); }, [isLoggedIn, loadCommitment, totalTrades]);

  const acceptRule = useCallback(async (patternId: string) => {
    if (!authToken) return;
    setAcceptingRule(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/commitment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ patternId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ثبت تعهد ناموفق بود.');
      await loadCommitment();
      addToast('تعهدت ثبت شد. از حالا پیگیرش هستم.', 'success');
    } catch (e: any) {
      addToast(e.message || 'ثبت تعهد ناموفق بود.', 'error');
    } finally {
      setAcceptingRule(false);
    }
  }, [authToken, loadCommitment]);

  /** حافظه‌ی معاملاتی؛ با هر معامله‌ی تازه دوباره حساب می‌شود. */
  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/user/patterns`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setPatterns(data);
      } catch { /* اختیاری است */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken, totalTrades]);

  /**
   * مودال خوش‌آمد.
   *
   * فقط برای کسی که واقعاً تازه است: هنوز هیچ قدمی نرفته، مسیر را کنار نگذاشته،
   * و روی این مرورگر یک‌بار هم آن را ندیده. کاربری که از قبل کار کرده، به‌جای
   * مودال، همان کارت مسیر را در داشبورد می‌بیند.
   */
  const showWelcome = !!journey && !welcomeSeen && !journey.skipped && !journey.completed && journey.doneCount === 0;

  const onboardingOpen = quiz?.stage === 'onboarding' && !!quiz.questions[quizIndex];

  /**
   * شرطِ شروعِ خودکارِ تورِ هوگو.
   *
   * ⚠️ «تازه‌وارد» با قدم‌های *واقعیِ* محصول سنجیده می‌شود (میدان تصمیم،
   * ترمینال، آموزش) نه با doneCount.
   *
   * 🐛 پیش‌تر شرط `doneCount === 0` بود و تور هیچ‌وقت اجرا نمی‌شد: جواب دادن
   * به سه سؤالِ آشنایی خودش قدم اولِ مسیر را می‌بندد و doneCount را ۱ می‌کند،
   * پس تنها پنجره‌ای که تور مجاز بود، همان لحظه‌ای بود که مودالِ خوش‌آمد و
   * سؤال‌ها جلویش را گرفته بودند — و تا آن‌ها بسته می‌شدند، شرط برای همیشه از
   * بین رفته بود.
   *
   * ⚠️ این‌جا فقط مودالِ خوش‌آمد مسدودکننده است، نه سؤال‌ها و نه چک‌این: در
   * ترتیبِ تازه آن دو *پشتِ* تور می‌ایستند (tourHoldsScreen پایین‌تر). اگر
   * این‌جا هم به آن‌ها نگاه می‌شد، دو طرف منتظر هم می‌ماندند و هیچ‌کدام باز
   * نمی‌شد.
   */
  const hugoTourEligible = !!journey && !journey.completed && !journey.skipped && !showWelcome
    && journey.steps.every((s) => s.id === 'profile' || s.status !== 'done');

  /** تورِ پیشرفته فقط بعد از اولین معامله یا اولین درسِ کامل‌شده معنا دارد — نه زودتر. */
  const advancedTourTrigger = totalTrades > 0 || firstLessonDone;

  /**
   * تور روی صفحه است یا همین حالا می‌خواهد بیاید؟
   *
   * ترتیبِ اولین ورود: خوش‌آمد ← تور ← سؤال‌های آشنایی ← چک‌این. سؤال‌ها و
   * چک‌این با همین پرچم صبر می‌کنند تا تور تمام (یا رد) شود؛ وگرنه روی
   * اسپاتلایتِ تور می‌نشینند و کاربر دو چیز هم‌زمان جلوی رویش دارد.
   */
  const tourHoldsScreen = tourStatus === 'in_progress' || (tourStatus === 'not_started' && hugoTourEligible);

  /**
   * چک‌این صبح یک‌بار در روز خودش باز می‌شود.
   *
   * «بعداً» فقط تا پایان همان روز اثر دارد — با کلید روزِ تهران ذخیره می‌شود،
   * نه یک پرچم دائمی. وگرنه کاربری که یک‌بار رد کرده، دیگر هیچ‌وقت پیمان
   * نمی‌بندد و کل حلقه برایش خاموش می‌ماند.
   */
  useEffect(() => {
    if (!dailyPlan || dailyPlan.plan) return;
    if (localStorage.getItem('goldemy_checkin_skipped') === dailyPlan.today) return;
    // ⚠️ کاربر تازه، سؤال‌های آشنایی اولیه را هم دارد. اگر هر دو با هم باز
    // شوند، دو مودال روی هم می‌نشینند و اولین برخورد کاربر با سایت یک دیوار
    // پرسش می‌شود. چک‌این صبر می‌کند تا آشنایی اولیه تمام شود.
    if (onboardingOpen || showWelcome || tourHoldsScreen) return;
    setShowCheckIn(true);
  }, [dailyPlan, onboardingOpen, showWelcome, tourHoldsScreen]);

  const submitPlan = useCallback(async (input: { bias: DayBias; maxLoss: number; maxTrades: number; note: string }) => {
    if (!authToken) return;
    setPlanSaving(true);
    setPlanError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/daily-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ثبت پیمان ناموفق بود.');
      await loadDailyPlan();
      setShowCheckIn(false);
      addToast('پیمان امروزت ثبت شد.', 'success');
    } catch (e: any) {
      setPlanError(e.message || 'ثبت پیمان ناموفق بود.');
    } finally {
      setPlanSaving(false);
    }
  }, [authToken, loadDailyPlan]);

  const skipCheckIn = useCallback(() => {
    if (dailyPlan?.today) localStorage.setItem('goldemy_checkin_skipped', dailyPlan.today);
    setShowCheckIn(false);
  }, [dailyPlan]);

  const dismissReport = useCallback(async () => {
    setShowReport(false);
    if (!reportIsNew || !authToken) return;
    setReportIsNew(false);
    try {
      await fetch(`${BACKEND_URL}/api/user/weekly-report/seen`, {
        method: 'POST', headers: { Authorization: `Bearer ${authToken}` },
      });
    } catch { /* اگر ثبت نشود، هفته‌ی بعد دوباره نشان داده می‌شود — بی‌ضرر */ }
  }, [reportIsNew, authToken]);

  // سؤال‌های شناخت کاربر. یک‌بار بعد از ورود خوانده می‌شود؛ سرور تصمیم می‌گیرد
  // امروز چه چیزی (و چند تا) پرسیده شود.
  const loadQuiz = useCallback(async () => {
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/profile-quiz/next`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data: ProfileQuizState = await res.json();
      setQuiz(data);
      setQuizIndex(0);
    } catch { /* اختیاری است — نبودش نباید صفحه را بشکند */ }
  }, [authToken]);

  useEffect(() => { if (isLoggedIn) loadQuiz(); }, [isLoggedIn, loadQuiz]);

  const answerQuiz = async (question: ProfileQuestion, value: string) => {
    setQuizSaving(true);
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/profile-quiz/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ questionId: question.id, value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ثبت پاسخ ناموفق بود.');

      setQuiz((q) => (q ? { ...q, progress: data.progress } : q));
      // هر پاسخ امتیاز دارد، پس سطح ممکن است همین‌جا عوض شده باشد
      loadProfile();

      const isLast = !quiz || quizIndex >= quiz.questions.length - 1;
      if (isLast) {
        // آخرین سؤالِ این دسته — دوباره از سرور بپرس چه چیزی مانده
        await loadQuiz();
        if (quiz?.stage === 'onboarding') addToast('ممنون! حالا مربی بهتر می‌شناسدت.', 'success');
      } else {
        setQuizIndex((i) => i + 1);
      }
    } catch (e: any) {
      addToast(e.message || 'ثبت پاسخ ناموفق بود.', 'error');
    } finally {
      setQuizSaving(false);
    }
  };

  // ══════════════════════════════════════════════
  // مسیر شروع
  //
  // کاربر تازه با هفت بخشِ آماده روبه‌رو است و هیچ‌کدام نمی‌گویند «از کجا شروع
  // کن». مسیر شروع همان چیزی است که دولینگو دارد: چهار قدم مرتب که هرکدام با
  // *انجام دادن* باز می‌شوند. وضعیتش کاملاً سمت سرور محاسبه می‌شود
  // (server/services/onboardingJourney.js) — این‌جا فقط نمایش و واکشی است.
  // ══════════════════════════════════════════════

  const loadJourney = useCallback(async () => {
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      if (!token) return;
      const res = await fetch(`${BACKEND_URL}/api/onboarding/journey`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data: JourneyState = await res.json();
      setJourney(data);
      if (data.justCompleted) setShowFinale(true);
    } catch { /* مسیر شروع اختیاری است — نبودنش نباید داشبورد را بشکند */ }
  }, [authToken]);

  const onDashboard = route === 'dashboard';

  // هر قدم با کارِ واقعی بسته می‌شود، پس مسیر بعد از همان کارها دوباره خوانده
  // می‌شود: معامله‌ی تازه، پاسخ به سؤال آشنایی، و برگشتن به داشبورد (که بعد از
  // میدان تصمیم یا یک درس اتفاق می‌افتد).
  useEffect(() => {
    if (!isLoggedIn) return;
    loadJourney();
  }, [isLoggedIn, loadJourney, totalTrades, quiz?.stage, onDashboard]);

  // هوگو در صفحه‌ی ورود و پنل مدیریت حضور ندارد: آن‌جا حرفی برای گفتن ندارد و
  // فقط جلوی دکمه‌ها را می‌گیرد.
  useEffect(() => {
    hugo.setActive(isLoggedIn && route !== 'admin');
  }, [hugo, isLoggedIn, route]);

  /**
   * تبریکِ بسته شدن یک قدم.
   *
   * ⚠️ عدد قبلی در ref نگه داشته می‌شود نه state: با state، هر تبریک خودش یک
   * رندر می‌سازد و رندر دوباره افکت را می‌دواند — نتیجه‌اش تبریکِ تکراری بود.
   */
  const journeyDoneRef = useRef<number | null>(null);
  useEffect(() => {
    if (!journey) return;
    const previous = journeyDoneRef.current;
    journeyDoneRef.current = journey.doneCount;
    // اولین بار فقط عدد را ثبت کن؛ کارهایی که *قبلاً* انجام شده‌اند تبریک ندارند.
    if (previous === null || journey.doneCount <= previous) return;
    hugo.react(journey.completed ? 'journey_complete' : 'journey_step_done');
  }, [journey, hugo]);

  const startJourney = useCallback(() => {
    localStorage.setItem('goldemy_hugo_welcomed', 'true');
    setWelcomeSeen(true);
    const step = journey?.steps.find((s) => s.status === 'current');
    // قدم اول روی خودِ داشبورد انجام می‌شود (سؤال‌های آشنایی)، پس جابه‌جایی لازم نیست.
    if (step && step.route !== 'dashboard') navigate(step.route);
  }, [journey, navigate]);

  /** «فعلاً نه» — مسیر پنهان می‌شود، پاک نمی‌شود. از حساب کاربری برمی‌گردد. */
  const skipJourney = useCallback(async () => {
    localStorage.setItem('goldemy_hugo_welcomed', 'true');
    setWelcomeSeen(true);
    setJourney((j) => (j ? { ...j, skipped: true, active: false } : j));
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      await fetch(`${BACKEND_URL}/api/onboarding/journey/skip`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
    } catch { /* اگر ثبت نشد، دفعه‌ی بعد دوباره پیشنهاد می‌شود — بی‌ضرر */ }
  }, [authToken]);

  const resumeJourney = useCallback(async () => {
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/onboarding/journey/resume`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setJourney(await res.json());
    } catch { addToast('برگرداندن مسیر ناموفق بود.', 'error'); }
  }, [authToken]);

  /**
   * واکنش هوگو به بسته شدن هر معامله.
   *
   * ⚠️ «ضرر بزرگ» نسبت به دارایی سنجیده می‌شود نه عدد مطلق — منطقش در
   * src/hugo/reactions.ts است تا قابل تست بماند.
   *
   * ⚠️ اولین وضعیتی که از سرور می‌آید، تاریخچه است نه رویداد. اگر برایش واکنش
   * نشان می‌داد، هر بار که کاربر وارد سایت می‌شد، هوگو برای معامله‌ی هفته‌ی
   * پیش ناراحت می‌شد.
   */
  const lastClosedTradeRef = useRef<string | null>(null);
  useEffect(() => {
    const latest = userState?.completedTrades?.[0];
    if (!latest) return;
    if (lastClosedTradeRef.current === null) { lastClosedTradeRef.current = latest.id; return; }
    if (lastClosedTradeRef.current === latest.id) return;
    lastClosedTradeRef.current = latest.id;

    const equity = (userState?.rialBalance ?? 0) + (userState?.blockedMargin ?? 0);
    hugo.react(reactionForClosedTrade({ pnl: latest.pnl, equity }));
  }, [userState, hugo]);

  const saveProfile = async () => {
    setProfileSaving(true);
    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const body: Record<string, string> = { displayName: profileNameDraft.trim() };
      // ایمیل اختیاری است؛ فقط وقتی فرستاده می‌شود که کاربر چیزی نوشته باشد،
      // چون سرور رشته‌ی خالی را ایمیل نامعتبر می‌شمارد.
      if (profileEmailDraft.trim()) body.email = profileEmailDraft.trim();

      const res = await fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ذخیره‌ی پروفایل ناموفق بود.');

      setProfile((p) => (p ? { ...p, displayName: data.user.displayName, email: data.user.email } : p));
      addToast('پروفایل ذخیره شد.', 'success');
    } catch (e: any) {
      addToast(e.message || 'ذخیره‌ی پروفایل ناموفق بود.', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  /**
   * انتخاب آواتار جدا از دکمه‌ی «ذخیره‌ی تغییرات» ذخیره می‌شود.
   * انتخاب آواتار یک تصمیم لحظه‌ای و بازگشت‌پذیر است؛ اگر کاربر مجبور باشد بعدش
   * دکمه‌ی ذخیره را هم پیدا کند، نیمی از مردم انتخابشان را از دست می‌دهند.
   */
  const saveAvatar = async (avatarId: string) => {
    if (avatarSaving || profile?.avatarId === avatarId) return;
    setAvatarSaving(true);
    // خوش‌بینانه عوض می‌شود تا انتخاب آنی حس شود؛ با خطا برمی‌گردد.
    const previous = profile?.avatarId ?? null;
    setProfile((p) => (p ? { ...p, avatarId } : p));
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ avatarId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تغییر آواتار انجام نشد.');
    } catch (e: any) {
      setProfile((p) => (p ? { ...p, avatarId: previous } : p));
      addToast(e.message || 'تغییر آواتار انجام نشد.', 'error');
    } finally {
      setAvatarSaving(false);
    }
  };

  /**
   * خروج از حساب.
   *
   * 🛡️ localStorage.clear() عمدی است و می‌ماند: نفر بعدی که روی همین مرورگر
   * وارد می‌شود نباید هیچ ردی از کاربر قبلی ببیند — نه توکن، نه تحلیل روی چارت.
   *
   * 🐛 پیش‌تر همین پاک‌سازی رسم‌های چارت را هم می‌برد و کاربر بعد از ورود دوباره
   * می‌دید همه‌چیز پریده. حالا رسم‌ها روی سرور و بسته به حساب کاربرند
   * (src/chart/persistence.ts)، پس اینجا فقط کشِ محلی پاک می‌شود و نسخه‌ی اصلی
   * با ورود دوباره برمی‌گردد.
   */
  const doLogout = () => {
    // ترتیب مهم است: اول state خالی می‌شود تا هیچ افکتی نتواند دوباره چیزی را
    // در حافظه بنویسد، بعد حافظه پاک می‌شود.
    setDrawings([]);
    drawingsLoaded.current = false;
    clearCachedDrawings();
    localStorage.clear();

    setIsLoggedIn(false);
    setAuthToken('');
    setUserPhone('');

    window.location.reload();
  };

  useEffect(() => {
    if (route === 'ai-mentor' && aiMessages.length === 0) {
      const fetchHistory = async () => {
        try {
          const token = authToken || localStorage.getItem('goldemy_auth_token');
          const res = await fetch(`${BACKEND_URL}/api/ai-mentor/history`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.history && data.history.length > 0) {
              setAiMessages(data.history);
            }
          }
        } catch (e) {
          console.error("Failed to fetch chat history");
        }
      };
      fetchHistory();
    }
  }, [route, aiMessages.length, authToken]);

  // ── REAL AI FETCH ──
  // با هر پیام جدید تا انتها اسکرول شود، وگرنه پاسخ تازه زیر تای صفحه گم می‌شود.
  useEffect(() => {
    const el = aiScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [aiMessages, aiLoading]);

  const handleAiSend = async (preset?: string) => {
    const raw = preset ?? aiInput;
    if (!raw.trim() || aiLoading) return;
    const text = raw.trim();
    const userMsg: AiChatMessage = { id: 'msg_' + Date.now(), role: 'user', content: text, timestamp: Date.now() };
    setAiMessages(prev => [...prev, userMsg]);
    setAiInput('');
    setAiLoading(true);

    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/ai-mentor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ userMessage: text, userDNA: userState?.tradingDNA || {}, chatHistory: aiMessages.slice(-10) })
      });
      
      if (!res.ok) throw new Error('Network Error');
      const data = await res.json();
      
      const responseContent = data.uiResponse?.shortAnswer || data.shortAnswer || data.message || 'پاسخ هوش مصنوعی دریافت شد.';
      const visuals = data.uiResponse?.visualBlocks || data.visualBlocks || [];
      const psych = data.uiResponse?.psychMetrics || data.psychMetrics || null;
      const followUp = data.uiResponse?.followUpQuestion || null;

      setAiMessages(prev => [...prev, { id: 'msg_' + Date.now() + '_m', role: 'mentor', content: responseContent, visualBlocks: visuals, psychMetrics: psych, followUpQuestion: followUp, timestamp: Date.now() }, ]);
    } catch (err) {
      setAiMessages(prev => [...prev, { id: 'err_' + Date.now(), role: 'mentor', content: 'ارتباط با سرور هوش مصنوعی برقرار نشد. لطفاً اینترنت یا کلید API سرور را بررسی کنید.', timestamp: Date.now() }]);
    } finally {
      setAiLoading(false);
    }
  };

  /**
   * ⚠️ «مربی هوشمند» عمداً این‌جا نیست: به‌جای ردیفِ سایدبار، حالا با کلیک
   * روی خودِ هوگو (گوشه‌ی پایین-چپ، همیشه روی صفحه) باز می‌شود — یک راهِ
   * ورود، نه دو تا برای یک چیز.
   */
  const navItems: { id: RouteId; label: string; icon: typeof Home }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain },
    { id: 'academy', label: 'مسیر آموزش مهارت', icon: GraduationCap },
    { id: 'arena', label: 'میدان تصمیم', icon: Swords },
    { id: 'pricing', label: 'اشتراک', icon: Gem },
  ];

  // نام کوتاه و حرف اول، برای آواتار هدر
  const displayName = profile?.displayName?.trim() || '';

  if (!isLoggedIn) return <LandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />;

  // پنل مدیریت تمام‌صفحه است: هدر، سایدبار و نوار قیمتِ سایت اینجا فقط شلوغی‌اند.
  if (route === 'admin' && isAdmin !== false) {
    if (isAdmin === null) {
      return (
        <div className="min-h-screen bg-[#131722] flex items-center justify-center" dir="rtl">
          <p className="text-[12px] text-gray-400">در حال بررسی دسترسی…</p>
        </div>
      );
    }
    return <AdminPanel token={authToken} onExit={() => navigate('dashboard')} />;
  }

  return (
    <HugoTourProvider
      route={route}
      navigate={navigate}
      eligible={hugoTourEligible}
      advancedTrigger={advancedTourTrigger}
      authToken={authToken}
      context={{ totalTrades }}
      /* ⚠️ چیدمانِ موبایل با دسکتاپ یکی نیست و بیشترِ هدف‌های تور روی موبایل
         *وجود ندارند* مگر اینکه اول رابط آماده شود: ناوبری در کشوست نه سایدبار،
         و ترمینال دو تب دارد. این‌ها همان آماده‌سازی‌اند. روی دسکتاپ بیشترشان
         بی‌اثرند چون همه‌چیز از قبل روی صفحه است. */
      sideEffects={{
        'reveal-nav': () => { if (!isDesktop()) setIsDrawerOpen(true); },
        'hide-nav': () => setIsDrawerOpen(false),
        'show-chart-tab': () => { setIsDrawerOpen(false); setMobileTerminalTab('chart'); },
        'show-order-tab': () => { setIsDrawerOpen(false); setMobileTerminalTab('order'); },
        'show-orderbook': () => { setMobileTerminalTab('order'); setShowMobileBook(true); },
        'show-positions-tab': () => setBottomTab('positions'),
        'show-history-tab': () => setBottomTab('history'),
        'show-stop-loss': () => { setIsDrawerOpen(false); setMobileTerminalTab('order'); setOpenTpSlSignal((n) => n + 1); },
      }}
      onReady={(api) => { hugoTourApiRef.current = api; setTourStatus(api.status); }}
    >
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
                {navItems.map(item => { 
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
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">اونس جهانی:</span><span className="font-bold font-mono text-white">${tick?.globalGoldSpot?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '---'}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">دلار (تتر):</span><span className="font-bold font-mono text-white">{tick?.usdIrtPrice?.toLocaleString('fa-IR-u-nu-latn') || '---'} <span className="text-[11px]">تومان</span></span></div>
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
          <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold font-mono text-emerald-400">
            {userState ? num(userState.rialBalance) : '---'} <span className="text-[11px] text-emerald-500/70">ت</span>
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

          <div className={`hidden sm:flex items-center gap-1 text-[11px] px-2 py-1 rounded-full font-mono font-bold ${connection === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
            {connection === 'CONNECTED' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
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
                          {isMuted ? <VolumeX className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />} صدای اعلان‌ها
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${isMuted ? 'bg-gray-700/50 text-gray-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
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
            {navItems.map(item => { const Icon = item.icon; const isActive = route === item.id; return (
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
          <AnnouncementBanner announcement={announcement} onDismiss={dismissAnnouncement} />
          <PageFade routeKey={route}>

          {/* ════ TERMINAL PAGE ════ */}
          {route === 'terminal' && (
            <div className="space-y-4 flex flex-col max-w-[1600px] mx-auto pb-10">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2"><Activity className="h-4 w-4 text-amber-400" /> ترمینال معاملاتی</h2>
              </div>

              {/* سوئیچر تب در موبایل
                  ⚠️ پیش‌تر سه تب بود و «دفتر سفارشات» یک‌سوم کل ناوبری اصلیِ ترمینال را
                  می‌گرفت — در حالی که ارقامش با Math.random ساخته می‌شوند و عمق واقعی
                  بازار نیستند. حالا دو تب مانده (آنچه واقعاً کار می‌کنی) و دفتر سفارشات
                  به‌صورت یک بخش جمع‌شونده زیر فرم سفارش رفته است. */}
              <div className="flex xl:hidden bg-[#1e222d] border border-[#2a2e39] rounded-xl p-1 gap-1">
                {([['chart', 'نمودار'], ['order', 'معامله']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setMobileTerminalTab(id)}
                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${mobileTerminalTab === id ? 'bg-amber-500 text-slate-900 shadow-md' : 'text-gray-400 hover:text-white'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* چیدمان تطبیق‌پذیر */}
              <div className="flex flex-col xl:flex-row gap-4 items-stretch w-full">
                {/* ۱. چارت */}
                <div className={`w-full xl:w-[65%] flex flex-col gap-2 ${mobileTerminalTab === 'chart' ? 'block' : 'hidden xl:flex'}`}>
                  {/* نوار بالا: تایم‌فریم و سوئیچ نما. ابزارهای رسم عمداً اینجا
                      نیستند — جایشان نوار عمودیِ کنار چارت است، مثل ابزارهای حرفه‌ای. */}
                  <div className="flex flex-wrap items-center gap-2 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-1.5">
                    {chartView === 'mazne' && (
                      <div data-tour="terminal-timeframe" className="flex bg-[#131722] border border-[#2a2e39] rounded-lg p-0.5 gap-0.5">
                        {TIMEFRAMES.map((tf) => (
                          <button
                            key={tf.value}
                            onClick={() => setTimeframe(tf.value)}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer ${timeframe === tf.value ? 'bg-amber-500 text-slate-900' : 'text-gray-400 hover:text-white'}`}
                          >
                            {tf.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {chartView === 'mazne' && historyLoading && (
                      <span className="flex items-center gap-1 text-[10px] text-sky-300">
                        <RefreshCw className="h-3 w-3 animate-spin" /> دریافت تاریخچه…
                      </span>
                    )}
                    {chartView === 'mazne' && !historyLoading && timeframe > 1 && historyState?.timeframe === timeframe && historyState.proxy && (
                      <span className="flex items-center gap-1 text-[10px] text-gray-400" title={historyState.source}>
                        <Globe2 className="h-3 w-3" /> تاریخچهٔ بلندمدت از انس جهانی
                      </span>
                    )}
                    {chartView === 'mazne' && historyError && (
                      <span className="text-[10px] text-red-300" title={historyError}>تاریخچه در دسترس نیست</span>
                    )}

                    {chartView === 'mazne' && tick?.marketOpen === false && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                        <Clock className="h-3.5 w-3.5" />
                        {tick.marketStatus === 'DAILY_BREAK' ? 'وقفه روزانه بازار جهانی' : 'بازار جهانی بسته است'}
                        {candles.length > 0 && (
                          <span className="font-normal text-gray-400">
                            — آخرین کندل واقعی {new Date(candles[candles.length - 1].time * 1000).toLocaleString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex bg-[#131722] border border-[#2a2e39] rounded-lg p-0.5 gap-0.5 mr-auto">
                      <button
                        onClick={() => setChartView('mazne')}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer ${chartView === 'mazne' ? 'bg-amber-500 text-slate-900' : 'text-gray-400 hover:text-white'}`}
                        title="قیمت هر گرم — همان قیمتی که معامله می‌کنید"
                      >
                        هر گرم
                      </button>
                      <button
                        onClick={() => setChartView('global')}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${chartView === 'global' ? 'bg-amber-500 text-slate-900' : 'text-gray-400 hover:text-white'}`}
                        title="اونس جهانی طلا (XAUUSD)"
                      >
                        <Globe2 className="h-3 w-3" /> جهانی
                      </button>
                    </div>
                  </div>

                  {/* نوار ابزار عمودی کنار چارت. در RTL فرزند اول سمت راست می‌نشیند،
                      یعنی همان‌جایی که کاربر در تریدینگ‌ویو انتظارش را دارد. */}
                  <div className="flex flex-col lg:flex-row gap-2">
                    {chartView === 'mazne' && (
                      <ChartToolRail
                        tool={chartTool}
                        onPick={(t) => { setChartTool(t); hintChartToolOnce(t); }}
                        magnet={magnet}
                        onToggleMagnet={() => { setMagnet((m) => !m); hintChartToolOnce('magnet'); }}
                        hasDrawings={drawings.length > 0}
                        onClearAll={() => setDrawings([])}
                        onReset={() => { setChartReset((n) => n + 1); hintChartToolOnce('reset'); }}
                      />
                    )}

                    {/* ⚠️ عمداً flex-1 بدون قید نیست: در چیدمان ستونیِ موبایل،
                        flex-1 یعنی flex-basis صفر روی محور عمودی و ارتفاع ثابت را
                        بی‌اثر می‌کند — چارت تا ضخامت یک خط جمع می‌شود. */}
                    <div data-tour="terminal-chart" className="w-full lg:flex-1 min-w-0 h-[380px] sm:h-[500px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden relative">
                      {chartView === 'mazne' ? (
                        tfCandles.length > 0
                          ? <MazneChart
                              candles={tfCandles}
                              timeframe={timeframe}
                              tool={chartTool}
                              drawings={drawings}
                              magnet={magnet}
                              onAddDrawing={handleAddDrawing}
                              onUpdate={handleUpdateDrawing}
                              onRemove={handleRemoveDrawing}
                              onToolDone={handleToolDone}
                              resetSignal={chartReset}
                              onVisibleCountChange={setVisibleCandles}
                              positions={userState?.positions}
                              preview={orderPreview}
                              ghostTrade={revengeGhost}
                            />
                          : <ChartSkeleton
                              message={candles.length === 0
                                ? 'در حال گرفتن کندل‌های بازار...'
                                : `برای تایم‌فریم ${TIMEFRAMES.find((t) => t.value === timeframe)?.label} هنوز داده‌ی کافی جمع نشده. تایم‌فریم کوتاه‌تر را امتحان کن.`}
                            />
                      ) : (
                        <TradingViewPanel />
                      )}
                    </div>
                  </div>
                </div>

                {/* ۲. دفتر سفارشات — فقط دسکتاپ (نسخه‌ی موبایل زیر فرم سفارش است) */}
                <div data-tour="terminal-orderbook" className="hidden xl:block xl:w-[15%] h-[550px]">
                  {orderBook && tick ? <OrderBookPanel orderBook={orderBook} tick={tick} onPriceSelect={(p) => setSelectedPrice(p)} /> : <OrderBookSkeleton />}
                </div>

                {/* ۳. فرم ثبت سفارش */}
                <div className={`w-full xl:w-[20%] xl:h-[550px] ${mobileTerminalTab === 'order' ? 'block' : 'hidden xl:block'}`}>
                  {userState && tick ? (
                    <OrderEntry
                      currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance}
                      onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice}
                      breaches={dailyPlan?.breaches ?? null}
                      onPreviewChange={setOrderPreview}
                      openTpSlSignal={openTpSlSignal}
                      /* ⚠️ نوار پیمان *داخل* کارت می‌رود، نه بالای آن. بیرونش، ارتفاع
                         ستون از ۵۵۰ پیکسلِ کارت بیشتر می‌شد و دکمه‌ی خرید زیر پنل
                         پایینی می‌رفت — همان دسته باگی که یک‌بار با حد سود/ضرر رخ داد. */
                      planHeader={
                        dailyPlan?.plan && dailyPlan.status ? (
                          <PlanStrip
                            plan={dailyPlan.plan} status={dailyPlan.status} streak={dailyPlan.streak}
                            onOpenReview={() => setShowDayReview(true)} onEdit={() => setShowCheckIn(true)}
                          />
                        ) : dailyPlan ? (
                          <button
                            onClick={() => setShowCheckIn(true)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/60 transition-colors cursor-pointer text-[11px] font-bold"
                          >
                            <Clock className="h-3.5 w-3.5" /> پیمان امروزت را ببند
                          </button>
                        ) : null
                      }
                    />
                  ) : <OrderEntrySkeleton />}

                  {/* دفتر سفارشات فشرده — فقط موبایل، جمع‌شونده و پیش‌فرض بسته.
                      ⚠️ همان data-tour ستونِ دسکتاپ را دارد: تور هدفش را با
                      «اولین نمونه‌ی دیده‌شونده» پیدا می‌کند، پس روی هر اندازه‌ی
                      صفحه خودش نسخه‌ی درست را برمی‌دارد. */}
                  <div data-tour="terminal-orderbook" className="xl:hidden mt-3">
                    <button
                      onClick={() => setShowMobileBook((v) => !v)}
                      className="w-full flex items-center justify-between bg-[#1e222d] border border-[#2a2e39] rounded-xl px-4 py-3 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="font-bold">دفتر سفارشات</span>
                      <span className="text-[11px] text-gray-400">{showMobileBook ? 'بستن −' : 'نمایش +'}</span>
                    </button>
                    {showMobileBook && orderBook && tick && (
                      <div className="mt-2">
                        <OrderBookPanel orderBook={orderBook} tick={tick} onPriceSelect={(p) => setSelectedPrice(p)} compact />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* موقعیت‌های باز و تاریخچه */}
              <div ref={positionsSectionRef} data-tour="terminal-positions" className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden mt-4 scroll-mt-20">
                <div className="border-b border-[#2a2e39] bg-[#131722]/50 px-4 flex gap-4">
                   <button onClick={() => setBottomTab('positions')} className={`py-3 text-[11px] font-bold border-b-2 cursor-pointer transition-colors ${bottomTab === 'positions' ? 'text-amber-400 border-amber-400' : 'text-gray-400 border-transparent hover:text-gray-300'}`}>موقعیت‌های باز</button>
                   <button onClick={() => setBottomTab('history')} className={`py-3 text-[11px] font-bold border-b-2 cursor-pointer transition-colors ${bottomTab === 'history' ? 'text-amber-400 border-amber-400' : 'text-gray-400 border-transparent hover:text-gray-300'}`}>تاریخچه معاملات</button>
                </div>
                <div className="p-4 bg-[#131722]/20 max-h-[300px] overflow-y-auto">
                   {bottomTab === 'positions' && (
                     userState?.positions.length ? (
                       <div className="overflow-x-auto">
                         <table className="w-full text-right text-xs text-gray-300 min-w-[500px]">
                           <thead className="text-gray-400"><tr className="border-b border-[#2a2e39]"><th className="pb-3 font-medium">نوع</th><th className="pb-3 font-medium">حجم (گرم)</th><th className="pb-3 font-medium">قیمت ورود</th><th className="pb-3 font-medium">حد سود/ضرر</th><th className="pb-3 font-medium">انحلال</th><th className="pb-3 font-medium">سود/زیان</th><th className="pb-3 font-medium">عملیات</th></tr></thead>
                           <tbody>
                             {userState.positions.map(p => (
                               <tr key={p.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors">
                                 <td className="py-3">
                                   <div className="flex items-center gap-1.5">
                                     <span className={`px-2 py-1 rounded text-[11px] font-bold ${p.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{p.type==='BUY'?'خرید':'فروش'}</span>
                                     {/* پوزیشن تعهدی باید در یک نگاه از نقدی جدا باشد — ریسکشان یکی نیست */}
                                     {(p.leverage||1) > 1 && <span className="px-1.5 py-0.5 rounded text-[11px] font-black bg-violet-500/15 text-violet-300 border border-violet-500/30">×{p.leverage}</span>}
                                   </div>
                                 </td>
                                 <td className="py-3 font-mono text-white">{p.amount}</td>
                                 <td className="py-3 font-mono">{num(p.entryPrice)}</td>
                                 <td className="py-3 font-mono text-[11px]">
                                   {p.takeProfit ? <span className="text-emerald-400">{num(p.takeProfit)}</span> : <span className="text-gray-400">−</span>}
                                   {' / '}
                                   {p.stopLoss ? <span className="text-red-400">{num(p.stopLoss)}</span> : <span className="text-gray-400">−</span>}
                                 </td>
                                 <td className="py-3 font-mono text-[11px]">
                                   {p.liquidationPrice ? <span className="text-red-400/80">{num(p.liquidationPrice)}</span> : <span className="text-gray-400">−</span>}
                                 </td>
                                 <td className={`py-3 font-mono font-bold ${(p.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>
                                   {num(p.pnl)}
                                   {/* برای پوزیشن اهرمی، عدد خام گمراه‌کننده است: مهم این است که
                                       چند درصدِ وجه تضمین است، چون همان است که می‌سوزد یا چند برابر می‌شود. */}
                                   {(p.margin||0) > 0 && (
                                     <span className="block text-[11px] font-normal opacity-70">
                                       {Math.round(((p.pnl||0) / (p.margin||1)) * 100)}% وجه تضمین
                                     </span>
                                   )}
                                 </td>
                                 <td><button onClick={()=>handleClosePosition(p.id)} className="bg-red-500/10 hover:bg-red-500 hover:text-white transition-colors text-red-400 px-3 py-1.5 rounded font-bold cursor-pointer text-[11px]">تسویه</button></td>
                               </tr>
                             ))}
                           </tbody>
                         </table> 
                       </div>
                     ) : <div className="text-center text-gray-400 text-xs py-10">موقعیت بازی وجود ندارد</div>
                   )}
                   {bottomTab === 'history' && (
                     userState?.completedTrades.length ? (
                       <>
                       {/* ⚠️ موبایل کارت می‌گیرد، نه جدول.
                           جدول min-w-[560px] دارد و داخل overflow-x-auto است، یعنی روی
                           موبایل ستون آخر — دکمه‌های «ساده/عمیق» — بیرون از کادر می‌افتد و
                           کاربر باید افقی اسکرول کند تا پیدایش کند. مهم‌ترین دکمه‌ی این
                           بخش نباید پشت یک اسکرول پنهان باشد. */}
                       <div className="sm:hidden space-y-2.5">
                         {userState.completedTrades.map(t => (
                           <div key={t.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3 space-y-3">
                             <div className="flex items-center justify-between gap-2">
                               <div className="flex items-center gap-2 min-w-0">
                                 <span className={`px-2 py-1 rounded text-[11px] font-bold shrink-0 ${t.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{t.type==='BUY'?'خرید':'فروش'}</span>
                                 <span className="text-[11px] text-gray-300 font-mono truncate">{t.amount} گرم</span>
                               </div>
                               <span className={`font-mono font-bold text-sm shrink-0 ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{num(t.pnl)}</span>
                             </div>

                             <div className="flex items-center justify-between gap-2 text-[11px]">
                               <span className="text-gray-400">ورود ← خروج</span>
                               <span className="font-mono text-gray-300 truncate">{num(t.entryPrice)} ← {num(t.exitPrice)}</span>
                             </div>

                             <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#2a2e39]/60">
                               {t.accuracy
                                 ? <AccuracyBadge accuracy={t.accuracy} onClick={() => setAccuracyTrade(t)} />
                                 : <span className="text-[11px] text-gray-400">بدون امتیاز</span>}
                               <div className="flex items-center gap-1.5 shrink-0">
                                 <button
                                   onClick={() => openAnalysis(t)}
                                   className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-purple-500/40 bg-purple-500/15 text-purple-200 active:bg-purple-500/30 transition-colors cursor-pointer text-[11px] font-bold"
                                 >
                                   <Sparkles className="h-3.5 w-3.5" /> ساده
                                 </button>
                                 <button
                                   onClick={() => openDeepAnalysis(t)}
                                   title="تحلیل عمیق — به‌زودی"
                                   className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-200 active:bg-amber-500/25 transition-colors cursor-pointer text-[11px] font-bold"
                                 >
                                   <Telescope className="h-3.5 w-3.5" /> عمیق
                                 </button>
                               </div>
                             </div>
                           </div>
                         ))}
                       </div>

                       <div className="hidden sm:block overflow-x-auto">
                         <table className="w-full text-right text-xs text-gray-300 min-w-[560px]">
                           <thead className="text-gray-400"><tr className="border-b border-[#2a2e39]"><th className="pb-3 font-medium">نوع</th><th className="pb-3 font-medium">حجم</th><th className="pb-3 font-medium">ورود</th><th className="pb-3 font-medium">خروج</th><th className="pb-3 font-medium">سود/زیان</th><th className="pb-3 font-medium">دقت</th><th className="pb-3 font-medium">تحلیل مربی</th></tr></thead>
                           <tbody>
                             {userState.completedTrades.map(t => {
                               return (
                               <tr key={t.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors">
                                 <td className="py-2.5"><span className={`px-2 py-1 rounded text-[11px] font-bold ${t.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{t.type==='BUY'?'خرید':'فروش'}</span></td>
                                 <td className="py-2.5 font-mono">{t.amount}</td>
                                 <td className="py-2.5 font-mono">{num(t.entryPrice)}</td>
                                 <td className="py-2.5 font-mono">{num(t.exitPrice)}</td>
                                 <td className={`py-2.5 font-mono font-bold ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{num(t.pnl)}</td>
                                 <td className="py-2.5">
                                   {t.accuracy
                                     ? <AccuracyBadge accuracy={t.accuracy} onClick={() => setAccuracyTrade(t)} />
                                     : <span className="text-[11px] text-gray-400">—</span>}
                                 </td>
                                 <td className="py-2.5">
                                   <div className="flex items-center gap-1.5">
                                     <button
                                       onClick={() => openAnalysis(t)}
                                       className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500/60 transition-colors cursor-pointer text-[11px] font-bold"
                                       title="مربی همین معامله را جزئی تحلیل می‌کند"
                                     >
                                       <Sparkles className="h-3 w-3" /> ساده
                                     </button>
                                     <button
                                       onClick={() => openDeepAnalysis(t)}
                                       className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/60 transition-colors cursor-pointer text-[11px] font-bold"
                                       title="تحلیل عمیق — با نقطه‌ی ورود دقیق و نقاط پیشنهادی (به‌زودی)"
                                     >
                                       <Telescope className="h-3 w-3" /> عمیق
                                     </button>
                                   </div>
                                 </td>
                               </tr>
                               );
                             })}
                           </tbody>
                         </table>
                       </div>
                       </>
                     ) : <div className="text-center text-gray-400 text-xs py-10">تاریخچه‌ای وجود ندارد</div>
                   )}
                </div>
              </div>
            </div>
          )}

          {/* ════ DASHBOARD PAGE ════ */}
          {route === 'dashboard' && (
            <div className="space-y-5 max-w-5xl mx-auto">
              {/* ── مسیر شروع ──
                  بالاتر از «قدم بعدی» می‌نشیند و تا وقتی تمام نشده، همان قدم بعدیِ
                  واقعیِ کاربر است. با تمام شدن یا کنار گذاشتنش، خودش از داشبورد
                  می‌رود و جای اصلی را به کارت «الان چه کار کنم؟» می‌دهد. */}
              {journey?.active && (
                <JourneyCard state={journey} onGo={navigate} onSkip={skipJourney} />
              )}

              {/* مسیر کنار گذاشته شده — یک خط، نه یک کارت؛ ولی راه برگشت باز است. */}
              {journey && journey.skipped && !journey.completed && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2a2e39] bg-[#1e222d] px-4 py-2.5">
                  <span className="text-[11px] text-gray-400">
                    مسیر شروع را کنار گذاشته‌ای — {journey.doneCount} از {journey.total} قدم رفته.
                  </span>
                  <button
                    onClick={resumeJourney}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
                  >
                    برگردان
                  </button>
                </div>
              )}

              {/* ── کارت «الان چه کار کنم؟» — قلب داشبورد ── */}
              {nextAction && (
                <div className={`relative overflow-hidden rounded-2xl border p-6 sm:p-7 ${NEXT_ACTION_TONE[nextAction.tone].shell}`}>
                  <div className={`absolute -top-16 -left-16 w-56 h-56 rounded-full blur-3xl opacity-20 ${NEXT_ACTION_TONE[nextAction.tone].glow}`} />
                  <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center ${NEXT_ACTION_TONE[nextAction.tone].badge}`}>
                      {(() => { const I = NEXT_ACTION_TONE[nextAction.tone].icon; return <I className="w-6 h-6" />; })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[11px] font-bold tracking-widest mb-1.5 ${NEXT_ACTION_TONE[nextAction.tone].kicker}`}>قدم بعدی تو</p>
                      <h2 className="text-lg sm:text-xl font-black text-white leading-tight">{nextAction.title}</h2>
                      <p className="text-xs text-gray-300 mt-2 leading-relaxed max-w-xl">{nextAction.body}</p>
                    </div>
                    <button
                      onClick={() => {
                        if ('act' in nextAction && nextAction.act) return nextAction.act();
                        if ('focus' in nextAction && nextAction.focus) {
                          setBottomTab(nextAction.focus);
                          // جدول پوزیشن‌ها زیر چارت است و بدون اسکرول دیده نمی‌شود.
                          setTimeout(() => positionsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
                        }
                        if ('go' in nextAction && nextAction.go) navigate(nextAction.go);
                      }}
                      className={`shrink-0 font-black py-3 px-6 rounded-xl text-sm transition-all cursor-pointer ${NEXT_ACTION_TONE[nextAction.tone].cta}`}
                    >
                      {nextAction.cta}
                    </button>
                  </div>
                </div>
              )}

              {/* ── سؤال امروزِ مربی ──
                  به‌جای پرسیدن پانزده سؤال در ثبت‌نام، روزی یکی دو تا. قابل رد کردن
                  است چون اجبار در یادگیری، نتیجه‌ی معکوس می‌دهد. */}
              {quiz?.stage === 'daily' && quiz.questions[quizIndex] && !quizDismissed && (
                <div className="bg-gradient-to-l from-purple-500/10 via-[#1e222d] to-[#1e222d] border border-purple-500/25 rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 overflow-hidden">
                        <HugoAvatar mood="idle" size={28} animated={false} />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold tracking-widest text-purple-400/80">سؤال امروزِ مربی</p>
                        <p className="text-[11px] text-gray-400">
                          شناخت تو: {num(quiz.progress.done)} از {num(quiz.progress.total)} سؤال
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setQuizDismissed(true)}
                      className="text-[11px] text-gray-400 hover:text-gray-300 transition-colors cursor-pointer shrink-0"
                    >
                      بعداً
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-white leading-snug mb-3">{quiz.questions[quizIndex].question}</h3>

                  <div className="grid sm:grid-cols-2 gap-2">
                    {quiz.questions[quizIndex].options.map((o) => (
                      <button
                        key={o.value}
                        disabled={quizSaving}
                        onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                        className="text-right bg-[#131722] border border-[#2a2e39] hover:border-purple-500/60 hover:bg-purple-500/5 rounded-xl px-3.5 py-2.5 text-[11px] text-gray-200 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── سطح و مسیر پیشرفت ── */}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
                {progress ? (
                  <>
                    {/* نوارِ سطح: عدد سطح، عنوانش، و آنچه سطح بعد باز می‌کند */}
                    <div className="flex items-center gap-4 mb-5">
                      <div className="relative shrink-0">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20">
                          <span className="text-slate-900 text-xl font-black font-mono">{num(progress.level)}</span>
                        </div>
                        <Trophy className="absolute -bottom-1 -right-1 w-5 h-5 text-amber-400 bg-[#1e222d] rounded-full p-0.5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2 mb-1.5">
                          <h3 className="text-sm font-black text-white truncate">{progress.title}</h3>
                          {/* dir=ltr لازم است: در متن راست‌چین، «۵۰ / ۱۰۰ XP» جابه‌جا
                              رندر می‌شود و خوانده می‌شود «۱۰۰ از ۵۰» — یعنی برعکسِ واقعیت. */}
                          <span className="text-[11px] text-gray-400 font-mono shrink-0" dir="ltr">
                            {progress.nextLevel
                              ? `${num(progress.xpIntoLevel)} / ${num(progress.xpForNextLevel)} XP`
                              : `${num(progress.xp)} XP`}
                          </span>
                        </div>

                        <div className="h-2 bg-[#0d0f14] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-amber-400 to-amber-600 transition-all duration-700"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>

                        <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                          {progress.nextLevel
                            ? <>سطح بعد: <span className="text-amber-400/90 font-bold">{progress.nextLevel.title}</span> — {num(progress.nextLevel.analyses)} تحلیل مربی در روز به‌جای {num(progress.analysesPerDay)}</>
                            : <>بالاترین سطح. {num(progress.analysesPerDay)} تحلیل مربی در روز.</>}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold text-gray-300">مأموریت‌های تو</h4>
                      <span className="text-[11px] text-gray-400">با هر مأموریت، امتیاز و سطح می‌گیری</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {missions.map((m) => {
                        const percent = m.target ? Math.min(100, Math.round((m.current / m.target) * 100)) : 100;
                        return (
                          <div
                            key={m.id}
                            className={`relative rounded-xl border p-3.5 transition-colors ${m.done ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-[#131722] border-[#2a2e39]'}`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${m.done ? 'bg-emerald-500 text-slate-900' : 'bg-[#2a2e39] text-gray-400'}`}>
                                  {m.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[11px] font-black font-mono">{num(m.tier)}</span>}
                                </div>
                                <p className={`text-xs font-bold leading-snug ${m.done ? 'text-emerald-300' : 'text-white'}`}>{m.title}</p>
                              </div>
                              {/* «پله‌ی ۲ از ۵» یعنی هنوز راه هست — همان چیزی که نبودش
                                  مسیر قبلی را بعد از چهار قدم به بن‌بست می‌رساند. */}
                              <span className="text-[11px] text-gray-400 font-mono shrink-0 mt-0.5">
                                {num(m.tier)}/{num(m.totalTiers)}
                              </span>
                            </div>

                            <p className="text-[11px] text-gray-400 leading-relaxed mb-2.5">{m.hint}</p>

                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1 bg-[#0d0f14] rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${m.done ? 'bg-emerald-500' : 'bg-amber-500/70'}`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-mono text-gray-400 shrink-0">
                                {m.target ? `${num(m.current)}/${num(m.target)}` : 'کامل'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Shimmer className="w-14 h-14 rounded-2xl" />
                      <div className="flex-1 space-y-2">
                        <Shimmer className="h-3 w-32" />
                        <Shimmer className="h-2 w-full" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {Array.from({ length: 3 }).map((_, i) => <Shimmer key={i} className="h-24 rounded-xl" />)}
                    </div>
                  </div>
                )}
              </div>

              {/* ── آمار ── */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { icon: DollarSign, color: 'text-emerald-400', label: 'موجودی ریالی', value: userState ? num(userState.rialBalance) : '---', unit: 'تومان' },
                  { icon: Coins, color: 'text-amber-400', label: 'موجودی طلا', value: userState ? num(userState.goldBalance, 2) : '---', unit: 'گرم' },
                  { icon: BarChart3, color: 'text-blue-400', label: 'معاملات بسته‌شده', value: num(totalTrades), unit: '' },
                  { icon: Target, color: 'text-purple-400', label: 'نرخ برد', value: `${num(winRate)}٪`, unit: '' },
                ].map((s) => (
                  <div key={s.label} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 sm:p-5 hover:border-[#3a3f4d] transition-colors">
                    <s.icon className={`${s.color} w-5 h-5 mb-2.5`} />
                    <p className="text-[11px] text-gray-400 mb-1">{s.label}</p>
                    <p className="text-base sm:text-lg font-bold text-white font-mono truncate">
                      {s.value}{s.unit && <span className="text-[11px] text-gray-400 mr-1">{s.unit}</span>}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* ── نمودار سود و زیان ── */}
                <div className="lg:col-span-3 bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-amber-400" /> سود و زیان تجمعی</h3>
                  <div className="h-44">
                    {userState && userState.pnlHistory.length > 1
                      ? <MiniPnlChart data={userState.pnlHistory} />
                      : <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                          <BarChart3 className="w-7 h-7 text-gray-700" />
                          <p className="text-gray-400 text-xs">بعد از چند معامله، مسیر سود و زیانت اینجا رسم می‌شود.</p>
                        </div>}
                  </div>
                </div>

                {/* ── مهم‌ترین نکته‌ی رفتاری ── */}
                <div className="lg:col-span-2 bg-gradient-to-br from-purple-500/10 to-[#1e222d] border border-purple-500/25 rounded-2xl p-5 flex flex-col">
                  <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><Brain className="w-4 h-4 text-purple-400" /> نکته‌ی رفتاری</h3>
                  <p className="text-xs text-gray-300 leading-relaxed flex-1">
                    {dnaInsights?.headline || 'در حال خواندن الگوی رفتاری‌ات...'}
                  </p>
                  <button
                    onClick={() => navigate('profile')}
                    className="mt-4 w-full text-center bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    دیدن تحلیل کامل
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ════ ARENA (DECISION FIELD) PAGE ════ */}
          {route === 'arena' && <Arena token={authToken} />}

          {/* ════ ACADEMY (SKILL PATH) PAGE ════ */}
          {route === 'academy' && <SkillPath token={authToken} />}

          {/* ════ PROFILE (DNA) PAGE ════ */}
          {route === 'profile' && (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2"><Brain className="h-6 w-6 text-purple-400" /> ترید دی‌ان‌ای (Trade DNA)</h2>
                <p className="text-sm text-gray-300 mt-2 leading-6">تحلیل رفتار معاملاتی شما، محاسبه‌شده از روی تاریخچه‌ی واقعی معاملاتتان.</p>
              </div>

              {tDna ? (
                <>
                  {/* DNA کلی از همه‌ی معاملات بسته‌شده می‌آید و با DNA ماه جاری
                      یکی نیست. جدا نشان دادن این دو، تناقض «ماه آماده نیست ولی
                      نمودار دارم» را از بین می‌برد. */}
                  <section className="rounded-2xl border border-purple-500/35 bg-gradient-to-l from-purple-500/15 via-[#1e222d] to-[#1e222d] p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-purple-300">DNA کلی شما · براساس {num(tDna.totalTrades)} معامله بسته‌شده</p>
                      {dnaInsights?.confidence != null && (
                        <span className="text-xs text-gray-200 bg-black/20 border border-white/10 rounded-full px-3 py-1.5">
                          پوشش داده: {num(dnaInsights.confidence)}٪
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-gray-300 mb-1">تیپ معاملاتی فعلی شما</p>
                      <h3 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        {tDna.dominantTrait || 'در حال شکل‌گیری'}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-gray-200 leading-7 max-w-3xl">
                      {dnaInsights?.headline || 'با ادامه‌ی معاملات، تصویر دقیق‌تری از رفتار معاملاتی شما ساخته می‌شود.'}
                    </p>
                    <p className="text-xs text-gray-400 leading-5">پوشش داده، میزان کامل بودن نمونه است؛ پیش‌بینی سود یا تضمین صحت تحلیل نیست.</p>
                  </section>

                  {/* وضعیت مستقل DNA ماه جاری و روند ماهانه */}
                  {dnaProfile && <DnaProfilePanel state={dnaProfile} />}

                  <div className="bg-gradient-to-l from-purple-500/10 to-[#1e222d] border border-purple-500/30 rounded-2xl p-5 flex gap-4">
                    <div className="bg-purple-500/10 p-1.5 rounded-full h-fit shrink-0 overflow-hidden"><HugoAvatar mood="idle" size={36} animated={false} /></div>
                    <div className="space-y-3 flex-1">
                      <div>
                        <h3 className="text-base font-bold text-white">مهم‌ترین بینش این هفته</h3>
                        <p className="text-xs text-gray-400 mt-1">تحلیل مربی هوشمند Goldemy</p>
                      </div>
                      <p className="text-sm text-gray-200 leading-7">
                        {dnaInsights?.headline || 'در حال خواندن پروفایل رفتاری شما...'}
                      </p>
                      <details className="text-sm text-gray-300">
                        <summary className="text-purple-300 hover:text-purple-200 font-bold cursor-pointer">این نتیجه چطور محاسبه شده؟</summary>
                        <p className="mt-2 leading-6 text-gray-300 bg-black/15 border border-white/5 rounded-xl p-3">
                          این نتیجه از {num(tDna.totalTrades)} معامله‌ی بسته‌شده ساخته شده است. ورود نزدیک سقف، معامله بعد از ضرر، مدت نگهداری، حد ضرر و اندازه‌ی پوزیشن در محاسبه بررسی می‌شوند؛ سود به‌تنهایی امتیاز نمی‌سازد.
                        </p>
                      </details>
                      <button onClick={() => navigate('ai-mentor')} className="inline-flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-400 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer">
                        <MessageCircle className="h-4 w-4" /> درباره‌ی این نتیجه با مربی صحبت کن
                      </button>
                    </div>
                  </div>

                  {/* رادار + تفسیر هر متریک */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6">
                      <h3 className="text-base font-bold text-white mb-1">پروفایل رفتاری کلی</h3>
                      <p className="text-sm text-gray-300 leading-6 mb-4">عدد هر محور کنار آن نوشته شده است. اگر داده کافی نباشد، به‌جای صفر عبارت «داده ناکافی» می‌بینید.</p>
                      {dnaInsights ? <DnaRadar metrics={dnaInsights.metrics} /> : <div className="h-64 flex items-center justify-center text-gray-400 text-sm">در حال محاسبه...</div>}
                      <div className="mt-4 pt-4 border-t border-[#2a2e39] flex justify-between items-center text-xs">
                        <span className="text-sm text-gray-300">گرایش غالب DNA کلی</span>
                        <span className="text-purple-300 font-bold bg-purple-500/10 border border-purple-500/20 rounded-full px-2.5 py-1">{tDna.dominantTrait}</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {!dnaInsights?.ready && (
                        <div className="bg-amber-500/5 border border-amber-500/25 rounded-xl p-4 text-sm text-amber-100 leading-6">
                          {dnaInsights
                            ? `برای تحلیل معنادار رفتار، حداقل ${dnaInsights.tradesNeeded} معامله‌ی دیگر باز و بسته کن. تا آن موقع این اعداد فقط مقدار خنثی‌اند، نه واقعیت رفتار تو.`
                            : 'در حال خواندن داده‌ها...'}
                        </div>
                      )}
                      {(dnaInsights?.metrics || []).map((m) => {
                        const tone = TONE_COLORS[m.tone] || TONE_COLORS.neutral;
                        return (
                          <div key={m.key} className={`bg-[#1e222d] border rounded-xl p-4 ${tone.ring} ${m.ready ? '' : 'opacity-60'}`}>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-bold text-white">{m.title}</span>
                              <span className="flex items-center gap-2">
                                <span className={`text-xs font-bold ${tone.text}`}>{m.label}</span>
                                {/* عددِ متریکِ بدون حد نصاب یک مقدار جانشین است، نه اندازه‌گیری — نشانش نمی‌دهیم */}
                                {m.ready ? <span className="text-sm font-mono text-white">{m.display}</span> : <span className="text-xs text-gray-300">داده ناکافی</span>}
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
                              <div className={`h-full ${tone.bar} rounded-full transition-all`} style={{ width: m.ready ? `${Math.min(Math.max(m.value, 0), 100)}%` : '0%' }} />
                            </div>
                            {m.advice && <p className="text-sm text-gray-300 leading-6 mt-2.5">{m.advice}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* آمار خام — پشت تفسیر، برای کسی که عدد می‌خواهد */}
                  <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6">
                    <h3 className="text-sm font-bold text-white mb-4">آمار معاملات</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'کل معاملات', value: tDna.totalTrades, tone: 'text-white' },
                        { label: 'نرخ برد', value: `${tDna.winRate}٪`, tone: tDna.winRate > 50 ? 'text-emerald-400' : 'text-red-400' },
                        { label: 'معاملات احساسی', value: tDna.fomoTrades || 0, tone: (tDna.fomoTrades || 0) > 0 ? 'text-amber-400' : 'text-emerald-400' },
                        { label: 'معاملات انتقام‌جویانه', value: tDna.revengeTrades || 0, tone: (tDna.revengeTrades || 0) > 0 ? 'text-red-400' : 'text-emerald-400' },
                      ].map((s) => (
                        <div key={s.label} className="bg-[#131722] border border-[#2a2e39] rounded-lg p-3 text-center">
                          <div className={`text-lg font-black font-mono ${s.tone}`}>{s.value}</div>
                          <div className="text-[11px] text-gray-400 mt-1">{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6 text-center text-gray-400 text-sm">
                  در حال استخراج اطلاعات ژنتیکی شما...
                </div>
              )}
            </div>
          )}

          {/* ════ AI MENTOR PAGE ════ */}
          {route === 'ai-mentor' && (
            <div className="flex flex-col h-full max-w-4xl mx-auto">
              {/* حافظه‌ی معاملاتی *قبل* از پنجره‌ی گفتگو می‌آید: کاربر باید اول
                  ببیند مربی درباره‌ی او چه می‌داند، بعد سؤال بپرسد. */}
              {patterns && (
                <div className="mb-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-purple-400" />
                    <h3 className="text-sm font-bold text-white">مربی درباره‌ی تو چه می‌داند</h3>
                  </div>
                  {/* تعهد فعال بالای همه می‌آید: اولین چیزی که مربی در گفتگو
                      پیش می‌کشد، باید اولین چیزی هم باشد که کاربر می‌بیند. */}
                  {commitment?.evaluation && <CommitmentCard evaluation={commitment.evaluation} />}
                  <PatternsPanel
                    state={patterns}
                    onAccept={commitment?.commitment ? undefined : acceptRule}
                    accepting={acceptingRule}
                    activePattern={commitment?.commitment?.patternId ?? null}
                  />
                </div>
              )}

              <div className="bg-[#1e222d] border border-[#2a2e39] p-4 rounded-t-2xl flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg"><MessageCircle className="text-purple-400 w-5 h-5"/></div>
                <div>
                  <h3 className="text-sm font-bold text-white">گفتگو با مربی هوشمند</h3>
                  <p className="text-[11px] text-gray-400">سوالات معاملاتی خود را بپرسید</p>
                </div>
              </div>
              <div ref={aiScrollRef} className="flex-1 bg-[#131722] border-x border-[#2a2e39] p-4 overflow-y-auto space-y-4">
                {aiMessages.length === 0 ? (
                  <div className="py-8 space-y-5">
                    <div className="text-center space-y-2">
                      {/* همان هوگویی که در کل سایت کنار کاربر است — نه یک آیکن
                          عمومی. اگر چهره‌اش این‌جا فرق می‌کرد، کاربر با دو
                          «مربی» طرف می‌شد. */}
                      <div className="w-20 h-20 mx-auto flex items-center justify-center">
                        <HugoAvatar mood="happy" size={76} />
                      </div>
                      <h4 className="text-sm font-bold text-white">سلام، من هوگوام</h4>
                      <p className="text-[11px] text-gray-400 max-w-sm mx-auto leading-relaxed">
                        رفتار معاملاتی‌ات را می‌بینم و بر اساس همان راهنمایی‌ات می‌کنم. از یکی از این‌ها شروع کن یا خودت بپرس.
                      </p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 max-w-lg mx-auto">
                      {AI_STARTERS.map((s) => (
                        <button
                          key={s}
                          onClick={() => handleAiSend(s)}
                          className="text-right bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] hover:border-purple-500/40 rounded-xl p-3 text-[11px] text-gray-300 hover:text-white transition-colors cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  aiMessages.map(msg => (
                    msg.role === 'user' ? (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[75%] p-3 rounded-2xl rounded-tl-sm text-xs leading-relaxed bg-amber-500/20 text-amber-100 border border-amber-500/30">
                          {msg.content}
                        </div>
                      </div>
                    ) : (
                      <MentorMessage key={msg.id} msg={msg} onFollowUp={handleAiSend} />
                    )
                  ))
                )}
                {aiLoading && (
                  <div className="flex gap-2.5 items-center">
                    <div className="bg-purple-500/10 border border-purple-500/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden">
                      <HugoAvatar mood="thinking" size={28} />
                    </div>
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl rounded-tr-sm px-3.5 py-3 flex gap-1">
                      {[0, 150, 300].map((delay) => (
                        <span key={delay} className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="bg-[#1e222d] border border-[#2a2e39] p-3 rounded-b-2xl flex gap-2">
                <input type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAiSend()} placeholder="مثلاً: چطور ترس از معامله رو کنترل کنم؟" className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-4 text-xs text-white outline-none focus:border-purple-500/50" />
                <button onClick={() => handleAiSend()} disabled={aiLoading || !aiInput.trim()} className="bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white w-12 h-12 flex items-center justify-center rounded-xl transition-colors cursor-pointer"><Send className="w-4 h-4"/></button>
              </div>
            </div>
          )}

          {/* ════ ACCOUNT PAGE ════ */}
          {route === 'account' && (
            <AccountPage
              profile={profile}
              progress={progress}
              userPhone={userPhone}
              totalTrades={totalTrades}
              winRate={winRate}
              totalPnl={userState?.pnl || 0}
              accurateCount={accurateCount}
              nameDraft={profileNameDraft}
              emailDraft={profileEmailDraft}
              onNameChange={setProfileNameDraft}
              onEmailChange={setProfileEmailDraft}
              onSave={saveProfile}
              saving={profileSaving}
              avatarSaving={avatarSaving}
              onChooseAvatar={saveAvatar}
              isMuted={isMuted}
              onToggleMute={toggleMute}
              confirmReset={confirmReset}
              onConfirmReset={() => setConfirmReset(true)}
              onCancelReset={() => setConfirmReset(false)}
              onReset={() => { sendAction({ type: 'RESET_ACCOUNT' }); setConfirmReset(false); }}
              onLogout={doLogout}
            />
          )}

          {/* ════ PRICING PAGE ════ */}
          {route === 'pricing' && (
            <Pricing token={authToken} plan={profile?.plan} planExpiresAt={profile?.planExpiresAt} />
          )}
          </PageFade>
        </main>
      </div>

      <SupportWidget token={authToken} page={route} />

      {/* پرده‌ی جابه‌جایی — با هر تغییر مسیر یک‌بار پخش می‌شود */}
      <RouteTransition routeKey={route} />

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>{toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
            <div className={`p-4 rounded-xl flex items-center justify-between border-l-4 backdrop-blur-md shadow-lg ${t.type === 'success' ? 'bg-emerald-900/90 border-emerald-500 text-emerald-100' : t.type === 'error' ? 'bg-red-900/90 border-red-500 text-red-100' : 'bg-amber-900/90 border-amber-500 text-amber-100'}`}>
              <span className="text-xs font-bold">{t.message}</span>
              <button onClick={() => removeToast(t.id)} className="p-1 hover:bg-white/10 rounded cursor-pointer"><X className="h-4 w-4"/></button>
            </div>
          </motion.div>
        ))}</AnimatePresence>
      </div>

      {/* ── مسیر شناخت کاربر: سؤال‌های شروع ──
          فقط سه سؤال، و همان لحظه‌ی اول. بیشتر از این در ثبت‌نام، کاربر را فراری
          می‌دهد؛ بقیه‌ی سؤال‌ها روزهای بعد و در دل استفاده‌ی عادی پرسیده می‌شوند. */}
      <AnimatePresence>
        {!showWelcome && !tourHoldsScreen && quiz?.stage === 'onboarding' && quiz.questions[quizIndex] && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
            <motion.div
              key={quiz.questions[quizIndex].id}
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 z-10 space-y-5"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold tracking-widest text-amber-400">آشنایی اولیه</span>
                  <span className="text-[11px] text-gray-400 font-mono">{quizIndex + 1} / {quiz.questions.length}</span>
                </div>
                <div className="h-1 bg-[#131722] rounded-full overflow-hidden mb-5">
                  <div className="h-full bg-amber-500 rounded-full transition-all duration-300" style={{ width: `${((quizIndex) / quiz.questions.length) * 100}%` }} />
                </div>
                <h3 className="text-base font-black text-white leading-snug">{quiz.questions[quizIndex].question}</h3>
                {quiz.questions[quizIndex].hint && (
                  <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">{quiz.questions[quizIndex].hint}</p>
                )}
              </div>

              <div className="space-y-2">
                {quiz.questions[quizIndex].options.map((o) => (
                  <button
                    key={o.value}
                    disabled={quizSaving}
                    onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                    className="w-full text-right bg-[#131722] border border-[#2a2e39] hover:border-amber-500/60 hover:bg-amber-500/5 rounded-xl px-4 py-3 text-xs text-gray-200 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {o.label}
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-gray-400 text-center">
                این‌ها فقط برای این است که مربی بداند با چه کسی حرف می‌زند.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── تحلیل معامله توسط مربی ──
          مربی همین معامله را با بافتار چارت می‌بیند، نه به‌طور کلی. سهمیه‌ی روزانه
          دارد چون هر تحلیل یک فراخوانی مدل زبانی است — و همین‌جاست که بعداً به
          پلن اشتراک وصل می‌شود. */}
      <AnimatePresence>
        {analysis && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer" onClick={() => !analysis.loading && setAnalysis(null)} />
            <motion.div
              initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
              className="relative w-full sm:max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-t-2xl sm:rounded-2xl z-10 flex flex-col max-h-[88vh]"
            >
              {/* سرصفحه: هویت مربی + خودِ معامله، تا کاربر بداند درباره‌ی کدام معامله حرف می‌زنیم */}
              <div className="shrink-0 p-5 pb-3.5 border-b border-[#2a2e39]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center overflow-hidden">
                      <HugoAvatar mood={analysis.loading ? 'thinking' : 'idle'} size={30} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white leading-tight">نقدِ هوگو</h3>
                      <p className="text-[11px] text-gray-400">روی همین معامله، نه نصیحت کلی</p>
                    </div>
                  </div>
                  <button onClick={() => !analysis.loading && setAnalysis(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#131722] border border-[#2a2e39]/60 rounded-lg px-3 py-2 text-[11px] font-mono">
                  <span className={analysis.trade.type === 'BUY' ? 'text-emerald-400' : 'text-red-400'}>
                    {analysis.trade.type === 'BUY' ? 'خرید' : 'فروش'} {num(analysis.trade.amount, 2)} گرم
                  </span>
                  <span className="text-gray-400">{num(analysis.trade.entryPrice)} ← {num(analysis.trade.exitPrice ?? 0)}</span>
                  <span className={`font-bold mr-auto ${(analysis.trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {num(analysis.trade.pnl)} ت
                  </span>
                </div>
              </div>

              {/* بدنه: تحلیل و دورهای پرسش‌وپاسخ */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {analysis.turns.map((turn, i) => (
                  <div key={i} className="space-y-2.5">
                    {turn.question && (
                      <div className="flex justify-end">
                        <div className="bg-amber-500/10 border border-amber-500/25 text-amber-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[11px] max-w-[85%] leading-relaxed">
                          {turn.question}
                        </div>
                      </div>
                    )}
                    <AnalysisText text={turn.content} />
                    {i < analysis.turns.length - 1 && <div className="h-px bg-[#2a2e39]" />}
                  </div>
                ))}

                {analysis.loading && <MentorThinking />}

                {analysis.error && (
                  <div className="bg-red-500/10 border border-red-500/25 rounded-xl px-3.5 py-2.5 space-y-2">
                    <p className="text-red-300 text-[11px] leading-relaxed">{analysis.error}</p>
                    {/* بن‌بست نشود: اگر ایراد گذرا بوده، یک دکمه کافی است.
                        وقتی سهمیه تمام شده تلاش دوباره بی‌فایده است، پس نشان داده نمی‌شود. */}
                    {analysis.quota?.remaining !== 0 && (
                      <button
                        onClick={() => requestAnalysis(analysis.trade, null)}
                        disabled={analysis.loading}
                        className="text-[11px] font-bold text-red-200 hover:text-white underline underline-offset-2 cursor-pointer disabled:opacity-50"
                      >
                        دوباره تلاش کن
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* پاورقی: پرسش پیگیری + سهمیه */}
              <div className="shrink-0 border-t border-[#2a2e39] p-4 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={analysisQuestion}
                    onChange={(e) => setAnalysisQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && analysisQuestion.trim() && !analysis.loading) requestAnalysis(analysis.trade, analysisQuestion.trim());
                    }}
                    maxLength={300}
                    disabled={analysis.loading}
                    placeholder="سؤالی درباره‌ی این معامله داری؟"
                    className="flex-1 min-w-0 bg-[#131722] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-[11px] text-white outline-none focus:border-purple-500/50 transition-colors placeholder:text-gray-500 disabled:opacity-50"
                  />
                  <button
                    onClick={() => requestAnalysis(analysis.trade, analysisQuestion.trim())}
                    disabled={analysis.loading || !analysisQuestion.trim()}
                    className="shrink-0 bg-purple-500 hover:bg-purple-600 disabled:opacity-40 disabled:hover:bg-purple-500 text-white w-10 h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>

                {analysis.quota && (
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    {analysis.quota.remaining > 0
                      ? <>امروز {num(analysis.quota.remaining)} تحلیل از {num(analysis.quota.limit)} تحلیلِ رایگانت باقی مانده.</>
                      : <>سهمیه‌ی امروزت تمام شد. فردا {num(analysis.quota.limit)} تحلیل تازه داری.</>}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── جزئیات امتیاز دقت ── */}
      <AnimatePresence>
        {accuracyTrade?.accuracy && (
          <AccuracyDetail
            trade={accuracyTrade}
            onClose={() => setAccuracyTrade(null)}
            onAnalyze={() => { const t = accuracyTrade; setAccuracyTrade(null); openAnalysis(t); }}
          />
        )}
      </AnimatePresence>

      {/* ── گزارش هفتگی ── */}
      <AnimatePresence>
        {showReport && weeklyReport && <WeeklyReportModal report={weeklyReport} onClose={dismissReport} />}
      </AnimatePresence>

      {/* ── چک‌این صبح ── */}
      <AnimatePresence>
        {/* ⚠️ دیده شدنِ چک‌این *مشتق* است، نه فقط یک پرچمِ قفل‌شده.
            🐛 پیش‌تر فقط به showCheckIn نگاه می‌شد و چون پیمانِ روز زودتر از
            وضعیتِ مسیر می‌رسید، چک‌این در همان پنجره‌ی کوتاه باز می‌شد و دیگر
            بسته نمی‌شد — نتیجه‌اش این بود که تور و مودال خوش‌آمد روی یک چک‌این
            بازِ زیرشان می‌نشستند. حالا هر کدام از این‌ها که روی صفحه باشد،
            چک‌این کنار می‌رود و بعدش خودش برمی‌گردد. */}
        {showCheckIn && !showWelcome && !tourHoldsScreen && !onboardingOpen && (
          <DailyCheckIn
            initial={dailyPlan?.plan ?? null}
            onSubmit={submitPlan} onSkip={skipCheckIn}
            saving={planSaving} error={planError}
          />
        )}
      </AnimatePresence>

      {/* ── گزارش پایان روز ── */}
      <AnimatePresence>
        {showDayReview && dailyPlan?.review && (
          <DayReviewModal review={dailyPlan.review} streak={dailyPlan.streak} onClose={() => setShowDayReview(false)} />
        )}
      </AnimatePresence>

      {/* ── اولین برخورد: هوگو خودش را معرفی می‌کند و مسیر را نشان می‌دهد ──
          ⚠️ پیش از سؤال‌های آشنایی می‌آید نه بعدش: اول باید معلوم شود کاربر کجا
          آمده، بعد از او سؤال پرسیده شود. به همین دلیل هم مودال سؤال‌ها تا وقتی
          این باز است، بسته می‌ماند. */}
      <AnimatePresence>
        {showWelcome && journey && (
          <WelcomeGate
            state={journey}
            name={displayName || null}
            onStart={startJourney}
            onSkip={skipJourney}
          />
        )}
      </AnimatePresence>

      {/* ── جشن پایان مسیر — سرور تضمین می‌کند فقط یک‌بار ── */}
      <AnimatePresence>
        {showFinale && <JourneyFinale onClose={() => setShowFinale(false)} />}
      </AnimatePresence>
    </div>
    </HugoTourProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {/* هوگو باید *بالای* پوسته باشد تا هم پوسته و هم صفحه‌های داخلی بتوانند
          واکنش بفرستند. جابه‌جایی‌اش از navigateTo استفاده می‌کند، چون ویجت
          شناور بیرون از دسترسِ navigateِ پوسته است (src/router.ts). */}
      <HugoProvider onNavigate={(route) => navigateTo(route as RouteId)}>
        <MainApp />
      </HugoProvider>
    </ErrorBoundary>
  );
}
