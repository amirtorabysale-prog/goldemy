/**
 * Goldemy v2 — Enterprise Frontend (Phase 2 & Built-in Audio)
 * 100% REAL APIs. No External Audio Files Required (Web Audio API Synthesizer).
 * 🚀 ORACLE MODE + FRONTEND OVERRIDE + ANTI-VPN/CORS CASCADING REPORTER
 */

import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createChart, CandlestickSeries, ColorType, type IChartApi, type ISeriesApi, type UTCTimestamp, type IPriceLine } from 'lightweight-charts';
import {
  Coins, CheckCircle2, Info, X, Wifi, WifiOff, Activity, Home, Grid, Award,
  Settings, LogOut, Menu, Lock, Clock, PlayCircle, Crown, TrendingUp,
  ChevronLeft, User, Zap, Bell, Shield, Eye, Target, BarChart3, AlertTriangle,
  BookOpen, Star, Trophy, ArrowUpRight, ArrowDownRight, RefreshCw, DollarSign, Gift,
  MessageCircle, Send, Brain, Flame, Bot, Volume2, VolumeX, Globe2, Minus, Sparkles,
  MousePointer2, GitCommitVertical, Spline, Square, AlignJustify, Ruler, Type, Magnet, Trash2,
  type LucideIcon
} from 'lucide-react';

// ══════════════════════════════════════════════
// Types — تعریف‌ها در src/types.ts نگهداری می‌شوند تا با قرارداد سرور یکی بمانند
// ══════════════════════════════════════════════
import type {
  MarketTick, OrderBook, Candle, UserState, ServerMessage,
  OrderType, Toast, AiChatMessage, CompletedTrade, DnaInsights, DnaMetricInsight,
  TradeAccuracy, AccuracyFactor, WeeklyReport, WeeklyReportTrade,
  DayBias, DailyPlan, PlanStatus, DayReview, DailyPlanState, TradePattern, PatternsState,
  DnaProfile, DnaProfileState, DnaScores, Commitment, CommitmentEvaluation, CommitmentState,
  UserProfile, Mission, ProfileQuestion, ProfileQuizState,
} from './types';
import { useRoute, type RouteId } from './router';
import { aggregateCandles, TIMEFRAMES, type Timeframe } from './candles';
import { DrawingsPrimitive, POINTS_NEEDED, type Drawing, type DrawingKind, type ChartPoint } from './chartDrawing';
import { Avatar } from './Avatar';
import { Shimmer, OrderBookSkeleton, OrderEntrySkeleton, ChartSkeleton, MentorThinking, ButtonSpinner } from './Loading';
import { RouteTransition, PageFade, AnimatedLogoMark } from './LogoTransition';
import { AdminPanel } from './Admin';

const BACKEND_URL = '';


/**
 * پیام خطا وقتی پاسخ، بدنه‌ی قابل‌فهمی ندارد.
 *
 * همه‌ی مسیرهای خودِ سرور با فیلد error جواب می‌دهند؛ پس رسیدن به اینجا یعنی
 * پاسخ از خودِ برنامه نیامده. کد وضعیت تنها سرنخِ باقی‌مانده است و پنهان کردنش
 * پشت یک «خطایی رخ داد»، عیب‌یابی را غیرممکن می‌کند.
 */
function gatewayErrorMessage(status: number): string {
  if (status === 502 || status === 504) {
    return `سرور به‌موقع جواب نداد (کد ${status}). معمولاً یعنی تحلیل بیش از حد طول کشیده یا سرویس تازه ری‌استارت شده — چند لحظه صبر کن و دوباره بزن.`;
  }
  if (status === 503) return 'سرویس موقتاً در دسترس نیست (کد 503). چند لحظه بعد دوباره بزن.';
  if (status === 0) return 'پاسخی از سرور نرسید. اتصال اینترنت را بررسی کن.';
  return `پاسخ نامنتظره از سرور (کد ${status}). اگر تکرار شد، همین کد را به پشتیبانی بگو.`;
}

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

/**
 * ظاهر کارت «قدم بعدی» بر اساس نوع کاری که پیش روی کاربر است.
 * رنگ اینجا معنا دارد، نه تزئین: کهربایی = شروع کن، سبز = چیزی در جریان است،
 * آبی = وقتِ یادگیری، بنفش = تحلیل رفتاری.
 */
const NEXT_ACTION_TONE = {
  start: {
    shell: 'bg-gradient-to-l from-amber-500/12 via-[#1e222d] to-[#1e222d] border-amber-500/30',
    glow: 'bg-amber-500', badge: 'bg-amber-500/15 text-amber-400', kicker: 'text-amber-400/80',
    cta: 'bg-amber-500 hover:bg-amber-400 text-slate-900 shadow-lg shadow-amber-500/20', icon: Zap,
  },
  live: {
    shell: 'bg-gradient-to-l from-emerald-500/12 via-[#1e222d] to-[#1e222d] border-emerald-500/30',
    glow: 'bg-emerald-500', badge: 'bg-emerald-500/15 text-emerald-400', kicker: 'text-emerald-400/80',
    cta: 'bg-emerald-500 hover:bg-emerald-400 text-slate-900 shadow-lg shadow-emerald-500/20', icon: Activity,
  },
  learn: {
    shell: 'bg-gradient-to-l from-blue-500/12 via-[#1e222d] to-[#1e222d] border-blue-500/30',
    glow: 'bg-blue-500', badge: 'bg-blue-500/15 text-blue-400', kicker: 'text-blue-400/80',
    cta: 'bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-500/20', icon: BookOpen,
  },
  insight: {
    shell: 'bg-gradient-to-l from-purple-500/12 via-[#1e222d] to-[#1e222d] border-purple-500/30',
    glow: 'bg-purple-500', badge: 'bg-purple-500/15 text-purple-400', kicker: 'text-purple-400/80',
    cta: 'bg-purple-500 hover:bg-purple-400 text-white shadow-lg shadow-purple-500/20', icon: Brain,
  },
} as const;

/** سؤال‌های شروع مکالمه — کاربر تازه‌کار با صفحه‌ی خالی روبه‌رو نشود. */
const AI_STARTERS = [
  'رفتار معاملاتی من چه ایرادی دارد؟',
  'چطور جلوی معامله‌ی انتقام‌جویانه را بگیرم؟',
  'حد ضرر را کجا بگذارم؟',
  'مظنه چیست و چطور محاسبه می‌شود؟',
];
// سرور خودش هر ۱۵ ثانیه قیمت را از منبع اصلی می‌گیرد؛ گزارش کلاینت فقط پشتیبان است،
// پس نیازی به کوبیدن هر ۱٫۵ ثانیه به APIهای شخص ثالث نیست.
const REPORT_INTERVAL_MS = 10000;

// ══════════════════════════════════════════════
// 🎵 ZERO-DEPENDENCY AUDIO SYNTHESIZER (Web Audio API)
// ══════════════════════════════════════════════
const playSyntheticSound = (type: 'order' | 'profit' | 'loss' | 'error', isMuted: boolean) => {
  if (isMuted) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playTone = (freq: number, typeStr: OscillatorType, startTime: number, dur: number, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = typeStr;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
      osc.start(startTime);
      osc.stop(startTime + dur);
    };

    const now = ctx.currentTime;
    if (type === 'order') {
      playTone(600, 'sine', now, 0.06, 0.08);
      playTone(1000, 'sine', now + 0.06, 0.08, 0.08);
    } else if (type === 'profit') {
      playTone(523.25, 'sine', now, 0.1, 0.1);       
      playTone(659.25, 'sine', now + 0.08, 0.1, 0.1); 
      playTone(783.99, 'sine', now + 0.16, 0.1, 0.1); 
      playTone(1046.50, 'sine', now + 0.24, 0.35, 0.1);
    } else if (type === 'loss') {
      playTone(320, 'triangle', now, 0.12, 0.1);
      playTone(220, 'triangle', now + 0.12, 0.35, 0.1);
    } else if (type === 'error') {
      playTone(180, 'sawtooth', now, 0.15, 0.08);
    }
  } catch (e) {}
};

// ══════════════════════════════════════════════
// ERROR BOUNDARY
// ══════════════════════════════════════════════
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: {children: React.ReactNode}) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0f14] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="bg-[#1e222d] border border-red-500/30 p-6 rounded-2xl max-w-md shadow-2xl">
            <X className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-white font-bold mb-2 text-lg">خطای سیستم</h2>
            <p className="text-gray-400 text-xs mb-4">برنامه دچار اختلال شد.</p>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl mt-4 cursor-pointer">پاکسازی و شروع مجدد</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ══════════════════════════════════════════════
// COMPONENTS
// ══════════════════════════════════════════════
function InlineTradingView() {
  return (
    <iframe title="TradingView Chart" style={{ width: '100%', height: '100%', border: 'none' }}
      src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview&symbol=OANDA:XAUUSD&interval=15&theme=dark&style=1&locale=fa_IR&toolbar_bg=%23131722&enable_publishing=false&hide_top_toolbar=false&hide_side_toolbar=false&allow_symbol_change=false&details=true"
      allowFullScreen />
  );
}

// ══════════════════════════════════════════════
// 📈 چارت شمعیِ قیمت گرم — روی همان قیمتی که کاربر واقعاً معامله می‌کند رسم می‌شود
// (برخلاف ویجت تریدینگ‌ویو بالا که اونس جهانی به دلار را نشان می‌دهد).
// کندل‌ها را خودِ سرور می‌سازد (server/services/marketEngine.js) و از طریق
// پیام‌های INIT و CANDLE_UPDATE می‌فرستد.
// ══════════════════════════════════════════════
/**
 * ابزارهای رسم روی چارت.
 * 'none' حالت عادی است: جابه‌جایی، زوم، و انتخابِ رسم‌های موجود.
 */
type ChartTool = 'none' | DrawingKind;

/** فهرست ابزارها برای نوار کناری — ترتیبش ترتیبِ کاربردشان در تحلیل است. */
const CHART_TOOLS: { id: ChartTool; label: string; hint: string; Icon: LucideIcon }[] = [
  { id: 'none', label: 'انتخاب', hint: 'جابه‌جایی و زوم چارت — و انتخاب رسم‌ها برای حذف', Icon: MousePointer2 },
  { id: 'trend', label: 'خط روند', hint: 'دو نقطه بزن — حتی جلوتر از آخرین کندل', Icon: TrendingUp },
  { id: 'hline', label: 'خط افقی', hint: 'سطح حمایت یا مقاومت — یک بار بزن', Icon: Minus },
  { id: 'vline', label: 'خط عمودی', hint: 'نشانه‌گذاری یک زمان مشخص', Icon: GitCommitVertical },
  { id: 'channel', label: 'کانال', hint: 'سه نقطه: دو نقطه‌ی خط پایه، بعد پهنای کانال', Icon: Spline },
  { id: 'rect', label: 'ناحیه', hint: 'ناحیه‌ی عرضه یا تقاضا — دو گوشه را بزن', Icon: Square },
  { id: 'fib', label: 'فیبوناچی', hint: 'از کف تا سقف موج را بزن', Icon: AlignJustify },
  { id: 'measure', label: 'خط‌کش', hint: 'چقدر حرکت، چند درصد، چند کندل', Icon: Ruler },
  { id: 'text', label: 'یادداشت', hint: 'یادداشت روی چارت', Icon: Type },
];

const TOOL_LABEL: Record<ChartTool, string> = CHART_TOOLS.reduce(
  (acc, t) => ({ ...acc, [t.id]: t.label }),
  {} as Record<ChartTool, string>
);

/**
 * نمای پیش‌فرض چارت: چند کندل آخر، نه همه‌ی تاریخچه.
 *
 * سرور تا MAX_CANDLES (سه هزار) کندل نگه می‌دارد. اگر همه‌ی آن‌ها را در عرض
 * صفحه جا بدهیم، هر کندل کسری از یک پیکسل می‌شود و چارت به یک خط ممتد تبدیل
 * می‌شود. این عدد طوری انتخاب شده که هم بدنه و سایه‌ی هر کندل جدا دیده شود، هم
 * روند چند ساعت گذشته در یک نگاه بیاید.
 */
const DEFAULT_VISIBLE_BARS = 90;

/** فضای خالی سمت راست، بر حسب تعداد کندل. */
const RIGHT_OFFSET_BARS = 12;

/** آخرین کندل‌ها را در کادر می‌گذارد، با فضای خالی سمت راست. */
function frameRecent(chart: IChartApi | null, total: number) {
  if (!chart || total === 0) return;
  chart.timeScale().setVisibleLogicalRange({
    from: Math.max(0, total - DEFAULT_VISIBLE_BARS),
    to: total - 1 + RIGHT_OFFSET_BARS,
  });
}

function InlineMazneChart({
  candles, timeframe, tool, drawings, magnet, onAddDrawing, onRemove, onToolDone, resetSignal, onVisibleCountChange,
}: {
  candles: Candle[];
  timeframe: Timeframe;
  tool: ChartTool;
  drawings: Drawing[];
  /** آهنربا: نشانگر روی قیمت کندل می‌چسبد. */
  magnet: boolean;
  onAddDrawing: (drawing: Drawing) => void;
  onRemove: (id: string) => void;
  /** بعد از کامل شدن یک رسم، ابزار به حالت انتخاب برمی‌گردد. */
  onToolDone: () => void;
  /** با هر بار افزایش، نمای چارت به حالت پیش‌فرض برمی‌گردد. */
  resetSignal: number;
  /** تعداد کندلی که همین حالا جلوی چشم کاربر است — مربی برای تحلیل لازمش دارد. */
  onVisibleCountChange?: (count: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const primitiveRef = useRef<DrawingsPrimitive | null>(null);
  /** نقاطی که تا حالا برای رسمِ در جریان زده شده‌اند. */
  const pendingRef = useRef<ChartPoint[]>([]);
  /** تعداد کندل‌های بارگذاری‌شده — هم برای تشخیص «کندل تازه» از «آپدیت همان کندل»، هم برای بریدن محدوده‌ی دید. */
  const loadedCountRef = useRef(0);

  // ابزار در ref هم نگه داشته می‌شود چون هندلر کلیک فقط یک‌بار ثبت می‌شود
  const toolRef = useRef<ChartTool>(tool);
  // همین‌طور گزارشِ محدوده‌ی دید — تا تغییرش چارت را از نو نسازد
  const visibleCbRef = useRef(onVisibleCountChange);
  useEffect(() => { visibleCbRef.current = onVisibleCountChange; }, [onVisibleCountChange]);

  /** رسمی که کاربر انتخاب کرده تا حذفش کند. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);
  /** آیا نشانگر روی یک رسم است؟ فقط برای عوض کردن شکل نشانگر. */
  const [hoveringDrawing, setHoveringDrawing] = useState(false);
  /** چند نقطه از رسمِ در جریان زده شده — برای راهنمای پایین چارت. */
  const [pendingCount, setPendingCount] = useState(0);
  /** ابزار متن بعد از کلیک منتظر نوشتنِ کاربر می‌ماند. */
  const [textDraft, setTextDraft] = useState<{ point: ChartPoint; value: string } | null>(null);

  const cancelDrawing = useCallback(() => {
    pendingRef.current = [];
    primitiveRef.current?.setPreview(null);
    setPendingCount(0);
    setTextDraft(null);
  }, []);

  useEffect(() => { toolRef.current = tool; cancelDrawing(); setSelectedId(null); }, [tool, cancelDrawing]);

  // آهنربا بدون بازسازی چارت روشن و خاموش می‌شود
  useEffect(() => {
    chartRef.current?.applyOptions({ crosshair: { mode: magnet ? 1 : 0 } });
  }, [magnet]);

  // انتخاب به primitive هم گفته می‌شود تا رسمِ انتخاب‌شده پررنگ‌تر کشیده شود
  useEffect(() => { primitiveRef.current?.setSelected(selectedId); }, [selectedId]);

  const removeSelected = useCallback(() => {
    const id = selectedIdRef.current;
    if (!id) return;
    onRemove(id);
    setSelectedId(null);
  }, [onRemove]);

  // Escape رسمِ نیمه‌تمام را لغو می‌کند و Delete رسمِ انتخاب‌شده را پاک —
  // میان‌برهای استانداردی که کاربرِ آمده از تریدینگ‌ویو ناخودآگاه امتحان می‌کند.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') { cancelDrawing(); setSelectedId(null); }
      if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cancelDrawing, removeSelected]);

  const [hover, setHover] = useState<Candle | null>(null);

  /** آیا نمای پیش‌فرض یک‌بار تنظیم شده؟ بعد از آن، زوم کاربر محترم است. */
  const hasFramedRef = useRef(false);

  // ساخت چارت فقط یک‌بار — با تغییر داده دوباره ساخته نمی‌شود، فقط آپدیت می‌شود
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      layout: { background: { type: ColorType.Solid, color: '#171d2b' }, textColor: '#8e929e', fontFamily: 'inherit' },
      grid: { vertLines: { color: '#1e222d' }, horzLines: { color: '#1e222d' } },
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: {
        borderColor: '#2a2e39', timeVisible: true, secondsVisible: false,
        // فضای خالی سمت راست: هم چند کندل آخر به لبه نمی‌چسبند، هم جا برای
        // امتداد دادن تحلیل به آینده باز می‌شود.
        rightOffset: RIGHT_OFFSET_BARS,
        // پهنای پیش‌فرض هر کندل. بدون این، مقدار پیش‌فرض کتابخانه (۶ پیکسل)
        // کندل‌ها را باریک‌تر از چیزی می‌کند که بشود بدنه و سایه را از هم تشخیص داد.
        barSpacing: 9,
        // کف زوم: کاربر می‌تواند عقب برود، ولی نه تا جایی که کندل‌ها دوباره
        // به یک خط ممتد تبدیل شوند.
        minBarSpacing: 2,
      },
      crosshair: {
        mode: 1,
        vertLine: { color: '#3a3f4d', labelBackgroundColor: '#2a2e39' },
        horzLine: { color: '#3a3f4d', labelBackgroundColor: '#2a2e39' },
      },
      autoSize: true,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981', downColor: '#ef4444',
      borderUpColor: '#10b981', borderDownColor: '#ef4444',
      wickUpColor: '#10b981', wickDownColor: '#ef4444',
      priceFormat: { type: 'price', precision: 0, minMove: 1000 },
    });

    const primitive = new DrawingsPrimitive();
    series.attachPrimitive(primitive);

    /**
     * مختصات نشانگر → نقطه‌ی چارت.
     * ⚠️ عمداً از param.time استفاده نمی‌شود: آن فقط روی کندل‌های موجود مقدار دارد،
     * پس با آن نمی‌شد در فضای خالیِ سمت راست چیزی کشید. coordinateToLogical از
     * آخرین کندل هم جلوتر می‌رود.
     */
    const pointFrom = (px: { x: number; y: number }): ChartPoint | null => {
      const logical = chart.timeScale().coordinateToLogical(px.x);
      const price = series.coordinateToPrice(px.y);
      if (logical === null || price === null) return null;
      return { logical: logical as number, price: price as number };
    };

    chart.subscribeCrosshairMove((param) => {
      // خواندن OHLC زیر نشانگر — بدون این، کاربر عددِ دقیق کندل را نمی‌بیند
      const bar = param.seriesData.get(series) as any;
      if (!bar || bar.open === undefined) setHover(null);
      else setHover({ time: Number(param.time), open: bar.open, high: bar.high, low: bar.low, close: bar.close });

      const activeTool = toolRef.current;

      // در حالت انتخاب، نشانگر روی رسم‌ها عوض می‌شود تا معلوم شود قابل گرفتن‌اند
      if (activeTool === 'none') {
        setHoveringDrawing(param.point ? primitive.drawingAt(param.point.x, param.point.y) !== null : false);
        return;
      }

      // پیش‌نمایش زنده: بعد از نقطه‌ی اول، شکل با موس حرکت می‌کند
      const pending = pendingRef.current;
      if (pending.length === 0 || !param.point) return;
      const cursor = pointFrom(param.point);
      if (cursor) {
        primitive.setPreview({ id: 'preview', kind: activeTool, points: [...pending, cursor] });
      }
    });

    // چند کندل واقعاً جلوی چشم کاربر است؟ محدوده‌ی منطقی می‌تواند از دو طرف بیرون
    // بزند (فضای خالی سمت راست)، پس به بازه‌ی داده‌ی موجود بریده می‌شود.
    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (!range || !visibleCbRef.current) return;
      const from = Math.max(0, Math.ceil(range.from));
      const to = Math.min(loadedCountRef.current - 1, Math.floor(range.to));
      visibleCbRef.current(Math.max(0, to - from + 1));
    });

    chart.subscribeClick((param) => {
      const activeTool = toolRef.current;
      if (!param.point) return;

      // حالت انتخاب: کلیک روی یک رسم انتخابش می‌کند و کلیک در جای خالی انتخاب را
      // برمی‌دارد — همان رفتاری که در ابزارهای حرفه‌ای عادت شده است.
      if (activeTool === 'none') {
        setSelectedId(primitive.drawingAt(param.point.x, param.point.y));
        return;
      }

      const point = pointFrom(param.point);
      if (!point) return;

      // متن قبل از ثبت به نوشته‌ی کاربر نیاز دارد، پس مسیرش جداست
      if (activeTool === 'text') {
        setTextDraft({ point, value: '' });
        return;
      }

      const points = [...pendingRef.current, point];
      if (points.length < POINTS_NEEDED[activeTool]) {
        pendingRef.current = points;
        setPendingCount(points.length);
        return;
      }

      onAddDrawing({ id: `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, kind: activeTool, points });
      pendingRef.current = [];
      primitive.setPreview(null);
      setPendingCount(0);
      onToolDone();
    });

    chartRef.current = chart;
    seriesRef.current = series;
    primitiveRef.current = primitive;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      primitiveRef.current = null;
    };
  }, [onAddDrawing, onToolDone]);

  // بازگشت به نمای پیش‌فرض بعد از زوم و جابه‌جایی
  useEffect(() => {
    if (!resetSignal) return;
    frameRecent(chartRef.current, loadedCountRef.current);
    chartRef.current?.priceScale('right').applyOptions({ autoScale: true });
  }, [resetSignal]);

  // با عوض شدن تایم‌فریم، شکل کل داده عوض می‌شود و باید کامل جایگزین شود
  const lastTimeframeRef = useRef<Timeframe>(timeframe);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series || candles.length === 0) return;

    // lightweight-charts نیاز دارد داده به‌ترتیب زمان و بدون تکرار باشد
    const sorted = [...candles]
      .sort((a, b) => a.time - b.time)
      .map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close }));

    const timeframeChanged = lastTimeframeRef.current !== timeframe;
    if (timeframeChanged || sorted.length !== loadedCountRef.current) {
      // تعداد عوض شده (بارگذاری اولیه یا کندل تازه) یا تایم‌فریم عوض شده → جایگزینی کامل
      series.setData(sorted);
      loadedCountRef.current = sorted.length;
      lastTimeframeRef.current = timeframe;
      // ⚠️ پیش‌تر اینجا fitContent() بود. با MAX_CANDLES = ۳۰۰۰، آن یعنی جا دادن
      // سه هزار کندل در عرض صفحه — هر کندل کسری از یک پیکسل، یعنی همان «خط ریزی»
      // که فقط با زوم زیاد کندل‌های واقعی از دلش درمی‌آمد.
      if (timeframeChanged || !hasFramedRef.current) {
        hasFramedRef.current = true;
        frameRecent(chartRef.current, sorted.length);
      }
    } else {
      // فقط کندل در حال شکل‌گیری تغییر کرده → آپدیت سبک، نه بازسازی کامل چارت
      series.update(sorted[sorted.length - 1]);
    }
  }, [candles, timeframe]);

  useEffect(() => { primitiveRef.current?.setDrawings(drawings); }, [drawings]);

  // اگر رسمِ انتخاب‌شده دیگر وجود ندارد (حذف شد یا همه پاک شدند)، انتخاب هم برود
  useEffect(() => {
    setSelectedId((id) => (id && drawings.some((d) => d.id === id) ? id : null));
  }, [drawings]);

  const commitText = () => {
    if (!textDraft) return;
    const value = textDraft.value.trim();
    if (value) {
      onAddDrawing({
        id: `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        kind: 'text', points: [textDraft.point], text: value.slice(0, 60),
      });
    }
    setTextDraft(null);
    onToolDone();
  };

  const fmtPrice = (n: number) => Math.round(n).toLocaleString('en-US');
  const hoverUp = hover ? hover.close >= hover.open : true;
  const selected = drawings.find((d) => d.id === selectedId) || null;
  const needed = tool !== 'none' ? POINTS_NEEDED[tool] : 0;

  return (
    <div className={`relative w-full h-full ${tool === 'none' && hoveringDrawing ? '[&_canvas]:cursor-pointer' : ''}`}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* خواندن OHLC — گوشه‌ی بالا-چپ تا با نوار ابزار تداخل نکند */}
      {hover && (
        <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-x-3 gap-y-0.5 bg-[#131722]/90 backdrop-blur border border-[#2a2e39] rounded-lg px-2.5 py-1.5 text-[11px] font-mono pointer-events-none" dir="ltr">
          {([['O', hover.open], ['H', hover.high], ['L', hover.low], ['C', hover.close]] as const).map(([k, v]) => (
            <span key={k} className="text-gray-400">
              {k} <span className={hoverUp ? 'text-emerald-400' : 'text-red-400'}>{fmtPrice(v)}</span>
            </span>
          ))}
        </div>
      )}

      {/* راهنمای گام‌به‌گامِ ابزار فعال. هر دو فاصله عمدی‌اند: از چپ به‌خاطر نشانِ
          کتابخانه‌ی چارت، و از پایین به‌خاطر محور زمان که زیرش می‌ماند. */}
      {tool !== 'none' && !textDraft && (
        <div className="absolute bottom-8 left-12 z-10 bg-amber-500/15 border border-amber-500/40 text-amber-300 rounded-lg px-2.5 py-1 text-[11px] font-bold pointer-events-none">
          {needed === 1
            ? `${TOOL_LABEL[tool]}: روی چارت بزن`
            : `${TOOL_LABEL[tool]}: نقطه‌ی ${pendingCount + 1} از ${needed}${pendingCount > 0 ? ' — Esc برای لغو' : ''}`}
        </div>
      )}

      {/* نوشتنِ یادداشت، همان‌جا که کلیک شد */}
      {textDraft && (
        <div className="absolute bottom-8 left-12 z-20 flex items-center gap-1.5 bg-[#131722] border border-amber-500/50 rounded-lg p-1.5">
          <input
            autoFocus
            value={textDraft.value}
            onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitText();
              if (e.key === 'Escape') { setTextDraft(null); onToolDone(); }
            }}
            maxLength={60}
            placeholder="یادداشتت را بنویس..."
            className="bg-transparent text-[11px] text-white outline-none w-40 placeholder:text-gray-500"
          />
          <button onClick={commitText} className="text-[11px] font-bold text-amber-400 hover:text-amber-300 px-1.5 cursor-pointer">ثبت</button>
        </div>
      )}

      {/* رسمِ انتخاب‌شده: دکمه‌ی حذف کنارِ میان‌بر صفحه‌کلید می‌آید، چون روی موبایل
          کلید Delete وجود ندارد و بدون آن، رسم‌های موبایل غیرقابل حذف می‌شدند. */}
      {tool === 'none' && selected && (
        <div className="absolute bottom-8 left-12 z-10 flex items-center gap-2 bg-[#131722]/95 backdrop-blur border border-amber-500/40 rounded-lg px-2 py-1.5">
          <span className="text-[11px] text-amber-300 font-bold">
            {selected.kind === 'hline'
              ? `سطح ${fmtPrice(selected.points[0].price)}`
              : `${TOOL_LABEL[selected.kind]} انتخاب شد`}
          </span>
          <button
            onClick={removeSelected}
            className="flex items-center gap-1 text-[11px] font-bold text-red-400 hover:text-red-300 border border-red-500/30 hover:border-red-500/60 rounded px-1.5 py-0.5 transition-colors cursor-pointer"
          >
            <X className="h-3 w-3" /> حذف
          </button>
          <span className="text-[11px] text-gray-400 hidden sm:inline">یا کلید Delete</span>
        </div>
      )}
    </div>
  );
}

/**
 * نوار ابزار عمودی، کنار چارت — همان جایی که ابزارهای حرفه‌ای می‌گذارندش.
 * روی موبایل به یک نوار افقیِ قابل اسکرول تبدیل می‌شود تا جای چارت را نخورد.
 */
function ChartToolRail({ tool, onPick, magnet, onToggleMagnet, hasDrawings, onClearAll, onReset }: {
  tool: ChartTool;
  onPick: (tool: ChartTool) => void;
  magnet: boolean;
  onToggleMagnet: () => void;
  hasDrawings: boolean;
  onClearAll: () => void;
  onReset: () => void;
}) {
  const btn = (active: boolean) =>
    `shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
      active ? 'bg-amber-500 text-slate-900' : 'text-gray-400 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div className="flex lg:flex-col gap-1 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-1 overflow-x-auto lg:overflow-visible">
      {CHART_TOOLS.map(({ id, label, hint, Icon }) => (
        <button key={id} onClick={() => onPick(id)} title={`${label} — ${hint}`} aria-label={label} className={btn(tool === id)}>
          <Icon className="h-4 w-4" />
        </button>
      ))}

      <div className="shrink-0 lg:w-full lg:h-px w-px h-9 bg-[#2a2e39] lg:my-1 mx-1 lg:mx-0" />

      <button
        onClick={onToggleMagnet}
        title={magnet ? 'آهنربا روشن است: نقطه‌ها روی قیمت کندل می‌چسبند' : 'آهنربا خاموش است: نقطه‌ها دقیقاً همان‌جا که زدی می‌نشینند'}
        aria-label="آهنربا"
        className={btn(magnet)}
      >
        <Magnet className="h-4 w-4" />
      </button>

      <button onClick={onReset} title="بازگشت به نمای پیش‌فرض (زوم و جابه‌جایی)" aria-label="نمای اولیه" className={btn(false)}>
        <RefreshCw className="h-4 w-4" />
      </button>

      {hasDrawings && (
        <button
          onClick={onClearAll}
          title="پاک کردن همه‌ی رسم‌ها"
          aria-label="پاک کردن"
          className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function InlineLandingPage({ onLoginSuccess, backendUrl }: { onLoginSuccess: (phone: string, token: string) => void; backendUrl: string }) {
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
    <div id="login" className="w-full max-w-sm bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-2xl text-center scroll-mt-8">
      <h2 className="text-lg font-black text-white mb-1">{step === 'phone' ? 'رایگان شروع کن' : 'کد را وارد کن'}</h2>
      <p className="text-[11px] text-gray-400 mb-5">
        {step === 'phone' ? 'فقط شماره‌ی موبایل — بدون کارت بانکی، بدون هزینه' : `کد پنج‌رقمی به ${phone} فرستاده شد`}
      </p>
      {step === 'phone' ? (
        <div className="space-y-4">
          <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="09123456789" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-white text-center font-mono outline-none focus:border-amber-500/50" maxLength={11} />
          <button onClick={handleSendOtp} disabled={phone.length < 10 || loading} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black py-3 rounded-xl disabled:opacity-50 transition-colors cursor-pointer">{loading ? '...' : 'ارسال کد'}</button>
        </div>
      ) : (
        <div className="space-y-4">
          <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-white text-center font-mono tracking-widest outline-none focus:border-amber-500/50" maxLength={5} />
          <button onClick={handleVerifyOtp} disabled={otp.length !== 5 || loading} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black py-3 rounded-xl disabled:opacity-50 transition-colors cursor-pointer">{loading ? '...' : 'تایید و ورود'}</button>
          <button onClick={() => { setStep('phone'); setOtp(''); setError(''); }} className="w-full text-xs text-gray-400 hover:text-white cursor-pointer">تغییر شماره</button>
        </div>
      )}
      {error && <p className="text-xs text-red-400 text-center mt-4">{error}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0d0f14] text-[#d1d4dc]" dir="rtl">
      <header className="border-b border-[#2a2e39] bg-[#1e222d]/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="گلدِمی" width={32} height={32} className="w-7 h-7 object-contain" />
            <span className="text-lg font-extrabold text-white">Gold<span className="text-amber-400">emy</span></span>
          </div>
          <a href="#login" className="text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-900 px-4 py-2 rounded-lg transition-colors">ورود</a>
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
          <span className="inline-block text-[11px] font-bold tracking-widest text-amber-400 border border-amber-500/40 rounded-full px-3 py-1 mb-5">
            شبیه‌ساز معاملات طلای آبشده
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-white leading-[1.25] mb-5" style={{ textWrap: 'balance' } as React.CSSProperties}>
            با <span className="text-amber-400">25 میلیون</span> سرمایه‌ی تمرینی،
            معامله‌گری طلا را بدون ریسک واقعی یاد بگیر
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed mb-7 max-w-lg">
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
              <div key={f.title} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-3.5">
                <f.icon className="w-4 h-4 text-amber-400 mb-2" />
                <p className="text-xs font-bold text-white mb-1">{f.title}</p>
                <p className="text-[11px] text-gray-400 leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-gray-400">
            {['بدون کارت بانکی', 'بدون پول واقعی', 'مخصوص بازار ایران'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {t}</span>
            ))}
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">{loginCard}</div>
      </section>

      {/* ── این‌جا چه اتفاقی می‌افتد ── */}
      <section className="border-t border-[#2a2e39] bg-[#131722]/40">
        <div className="max-w-6xl mx-auto px-5 py-12">
          <h2 className="text-lg font-black text-white mb-1.5">این‌جا چه اتفاقی می‌افتد؟</h2>
          <p className="text-xs text-gray-400 mb-8">چهار قدم، از اولین معامله تا شناختن الگوی رفتاری خودت.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { t: 'معامله می‌کنی', b: 'با قیمت واقعی بازار، در ترمینالی که مثل ترمینال‌های حرفه‌ای کار می‌کند.' },
              { t: 'می‌نویسی چرا', b: 'برای هر معامله دلیل و احساست را ثبت می‌کنی. یادگیری واقعی همین‌جاست.' },
              { t: 'الگویت پیدا می‌شود', b: 'از روی معاملات واقعی‌ات، طمع و ترس و انضباطت اندازه‌گیری می‌شود.' },
              { t: 'مربی راهنمایی می‌کند', b: 'با تکیه بر همان اعداد، نه توصیه‌های کلی اینترنتی.' },
            ].map((s, i) => (
              <div key={s.t} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4">
                <span className="text-[11px] font-mono font-bold text-amber-400/70">{i + 1}</span>
                <p className="text-sm font-bold text-white mt-1.5 mb-1.5">{s.t}</p>
                <p className="text-[11px] text-gray-400 leading-relaxed">{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#2a2e39]">
        <div className="max-w-6xl mx-auto px-5 py-7 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-gray-400">
            گلدِمی یک محیط تمرینی است. هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود.
          </p>
          <a href="#login" className="text-xs font-bold text-amber-400 hover:text-amber-300">شروع رایگان ←</a>
        </div>
      </footer>
    </div>
  );
}

function InlineOrderBook({ orderBook, tick, onPriceSelect, compact = false }: {
  orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void;
  /** نسخه‌ی فشرده برای موبایل: چند سطح اول، بدون ارتفاع ثابت. */
  compact?: boolean;
}) {
  const depth = compact ? 5 : Infinity;
  const asks = [...(orderBook?.asks || [])].slice(0, depth).reverse();
  const bids = (orderBook?.bids || []).slice(0, depth);

  return (
    <div className={`bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden flex flex-col ${compact ? '' : 'h-[500px] sm:h-[550px]'}`}>
      <div className="border-b border-[#2a2e39] px-3 py-2.5 flex justify-between items-center bg-[#131722]/50">
        <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
          دفتر سفارشات
          {/* ⚠️ این ارقام با Math.random ساخته می‌شوند و عمق واقعی بازار نیستند.
              تا وقتی از سفارش‌های واقعی کاربران ساخته نشده، کاربر باید بداند. */}
          <span className="text-[11px] text-gray-400 border border-[#2a2e39] rounded px-1 py-0.5">شبیه‌سازی</span>
        </span>
        <span className={`text-[11px] font-mono font-bold ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.change >= 0 ? '▲' : '▼'} {Math.abs(tick.change).toLocaleString('fa-IR-u-nu-latn')}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px] font-mono">
        {asks.map((a, i) => {
          const amt = Number(a.volume ?? 0); const prc = Number(a.price ?? 0);
          return (
            <div key={`a-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-red-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-red-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
          );
        })}
        <div className="text-center py-2 border-y border-[#2a2e39] my-1 bg-[#131722]">
          <span className={`font-bold text-sm ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.price.toLocaleString('fa-IR-u-nu-latn')}</span>
        </div>
        {bids.map((b, i) => {
          const amt = Number(b.volume ?? 0); const prc = Number(b.price ?? 0);
          return (
            <div key={`b-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-emerald-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-emerald-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InlineOrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice, breaches, planHeader }: {
  currentPrice: number; rialBalance: number; goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, limitPrice?: number, takeProfit?: number, stopLoss?: number, leverage?: number) => void;
  selectedPrice: number | null;
  /** دلایلی که این سفارش پیمان امروز را می‌شکند. خالی یعنی مشکلی نیست. */
  breaches: { BUY: string[]; SELL: string[] } | null;
  /** نوار پیمان روز — داخل ناحیه‌ی اسکرول‌شونده‌ی کارت رندر می‌شود. */
  planHeader?: React.ReactNode;
}) {
  const safeCurrentPrice = Number(currentPrice || 1);
  const [orderSide, setOrderSide] = useState<OrderType>('BUY');
  const [orderMode, setOrderMode] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amount, setAmount] = useState('');
  const [limitPrice, setLimitPrice] = useState(safeCurrentPrice.toString());
  const [showTpSl, setShowTpSl] = useState(false);
  const [takeProfit, setTakeProfit] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [leverage, setLeverage] = useState(1);
  const [confirmLeverage, setConfirmLeverage] = useState(false);
  const [confirmBreach, setConfirmBreach] = useState(false);

  useEffect(() => { if (orderMode === 'MARKET') setLimitPrice(safeCurrentPrice.toString()); }, [safeCurrentPrice, orderMode]);
  useEffect(() => { if (selectedPrice) { setLimitPrice(selectedPrice.toString()); setOrderMode('LIMIT'); } }, [selectedPrice]);

  // با اهرم، همان موجودی چند برابر پوزیشن باز می‌کند — چون فقط وجه تضمین قفل می‌شود.
  const maxBuy = Math.floor(Number(rialBalance || 0) * leverage / safeCurrentPrice * 10) / 10;
  // فروش تعهدی به موجودی طلا نیاز ندارد؛ سقفش هم همان سقف وجه تضمین است.
  const maxSell = leverage > 1 ? maxBuy : Number(goldBalance || 0);

  const orderAmount = parseFloat(amount) || 0;
  const notional = orderAmount * (parseInt(limitPrice) || safeCurrentPrice);
  const margin = leverage > 1 ? Math.round(notional / leverage) : 0;
  // همان فرمول سرور: ورود × (۱ ∓ ۰٫۹ ÷ اهرم). اینجا فقط برای پیش‌نمایش است.
  const liqPrice = leverage > 1
    ? Math.round(safeCurrentPrice * (orderSide === 'BUY' ? 1 - 0.9 / leverage : 1 + 0.9 / leverage))
    : null;

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    // در حالت بازار هیچ قیمتی فرستاده نمی‌شود — سرور با قیمت اوراکل اجرا می‌کند.
    // در حالت شرطی، عدد کاربر فقط «بدترین قیمت قابل قبول» است، نه قیمت اجرا.
    const guard = orderMode === 'LIMIT' ? parseInt(limitPrice) : undefined;
    if (orderMode === 'LIMIT' && (!guard || guard <= 0)) return;
    const tp = showTpSl && takeProfit ? parseInt(takeProfit) : undefined;
    const sl = showTpSl && stopLoss ? parseInt(stopLoss) : undefined;
    onPlaceOrder(orderSide, amt, guard, tp, sl, leverage);
    setAmount(''); setTakeProfit(''); setStopLoss('');
    setConfirmLeverage(false);
    setConfirmBreach(false);
  };

  const activeBreaches = breaches?.[orderSide] ?? [];

  const execute = () => {
    // ⚠️ ترمز پیمان *پیش از* هشدار اهرم می‌آید. اگر کاربر امروز گفته معامله
    // نمی‌کند یا به سقفش رسیده، بحث اهرم اصلاً موضوعیت ندارد.
    //
    // برخلاف هشدار اهرم، این هشدار هر بار تکرار می‌شود و «به خاطر بسپار» ندارد:
    // پیمان هر روز از نو بسته می‌شود، پس اجازه‌ی دیروز به امروز نمی‌رسد.
    if (activeBreaches.length > 0 && !confirmBreach) {
      setConfirmBreach(true);
      return;
    }
    // اولین معامله‌ی اهرمی باید یک‌بار آگاهانه تأیید شود. بعد از آن دیگر سر راه
    // کاربر نمی‌ایستد — هشداری که هر بار تکرار شود، خوانده نمی‌شود.
    if (leverage > 1 && !confirmLeverage && localStorage.getItem('goldemy_leverage_ack') !== '1') {
      setConfirmLeverage(true);
      return;
    }
    submit();
  };

  return (
    // ⚠️ ارتفاع ثابت فقط روی دسکتاپ لازم است تا سه ستون هم‌تراز بمانند. روی موبایل
    // ثابت بودنش یعنی وقتی پنل حد سود/ضرر باز می‌شود، محتوا از کادر بیرون می‌زند و
    // بریده می‌شود — پس آنجا ارتفاع به اندازه‌ی محتوا رشد می‌کند.
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl flex flex-col xl:h-[550px] overflow-hidden select-none">
      <div className="flex border-b border-[#2a2e39] bg-[#131722]/50">
        <button onClick={() => setOrderMode('MARKET')} className={`flex-1 py-3 text-[11px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'MARKET' ? 'text-amber-400 border-amber-400 bg-white/5' : 'text-gray-400 border-transparent hover:text-white'}`}>بازار</button>
        <button onClick={() => setOrderMode('LIMIT')} className={`flex-1 py-3 text-[11px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'LIMIT' ? 'text-amber-400 border-amber-400 bg-white/5' : 'text-gray-400 border-transparent hover:text-white'}`}>با سقف قیمت</button>
      </div>

      <div className="flex p-3 gap-2">
        <button onClick={() => setOrderSide('BUY')} className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'BUY' ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-[#131722] text-gray-400 hover:text-white border border-[#2a2e39]'}`}>خرید</button>
        <button onClick={() => setOrderSide('SELL')} className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'SELL' ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-[#131722] text-gray-400 hover:text-white border border-[#2a2e39]'}`}>فروش</button>
      </div>

      {/* 🐛 این بخش باید خودش اسکرول بخورد، نه اینکه بقیه را بیرون بیندازد.
          پیش‌تر فقط flex-1 بود: با باز شدن حد سود/ضرر محتوا از ۵۵۰ پیکسل بلندتر
          می‌شد، پاورقی — که دکمه‌ی خرید داخلش است — پایین‌تر می‌رفت و
          overflow-hidden می‌بریدش. یعنی دقیقاً وقتی کاربر ریسکش را تعریف کرده
          بود، دکمه‌ی ثبت سفارش ناپدید می‌شد.
          min-h-0 هم لازم است: بدون آن، فرزندِ فلکس کوچک‌تر از محتوایش نمی‌شود و
          overflow-y-auto هیچ اثری ندارد. */}
      <div className="px-3 space-y-4 flex-1 min-h-0 overflow-y-auto">
        {planHeader}
        {/* نقدی یا تعهدی — تفاوتشان اینجا با یک جمله توضیح داده می‌شود، نه در یک
            صفحه‌ی راهنمای جدا که کسی نمی‌خواندش. */}
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={() => setLeverage(1)} className={`py-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${leverage === 1 ? 'bg-amber-500/10 border-amber-500/50 text-amber-400' : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'}`}>نقدی</button>
          <button onClick={() => setLeverage(5)} className={`py-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${leverage === 5 ? 'bg-violet-500/10 border-violet-500/50 text-violet-300' : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'}`}>تعهدی · اهرم 5</button>
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed px-1 -mt-2">
          {leverage === 1
            ? 'طلا واقعاً خریده می‌شود و کل مبلغ از موجودی کم می‌شود. بیشتر از چیزی که گذاشته‌اید ضرر نمی‌کنید.'
            : 'طلایی جابه‌جا نمی‌شود؛ فقط وجه تضمین قفل می‌شود و تفاوت قیمت تسویه می‌گردد. سود و ضرر هر دو 5 برابر می‌شوند.'}
        </p>

        <div className="flex justify-between text-[11px] text-gray-400 bg-[#131722] p-2.5 rounded border border-[#2a2e39]/50">
          <span>موجودی مجاز:</span>
          <span className="font-mono text-white">{orderSide === 'BUY' || leverage > 1 ? `${(rialBalance||0).toLocaleString('fa-IR-u-nu-latn')} ت` : `${(goldBalance||0).toFixed(2)} گرم`}</span>
        </div>

        <div className={`border rounded-xl flex items-center px-3 py-3 transition-colors ${orderMode === 'MARKET' ? 'bg-[#131722]/50 border-[#2a2e39]/50' : 'bg-[#131722] border-[#2a2e39] focus-within:border-amber-500/50'}`}>
          <span className="text-gray-400 text-[11px] w-16">{orderMode === 'MARKET' ? 'قیمت' : (orderSide === 'BUY' ? 'حداکثر' : 'حداقل')}</span>
          {orderMode === 'MARKET' ? (
            <div className="flex-1 text-gray-400 text-xs font-mono text-left">~ قیمت بازار</div>
          ) : (
            <input type="number" dir="ltr" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-500" />
          )}
        </div>

        {orderMode === 'LIMIT' && (
          <p className="text-[11px] text-gray-400 leading-relaxed -mt-2 px-1">
            سفارش همین حالا با قیمت بازار اجرا می‌شود، اما فقط اگر قیمت از عدد بالا
            {orderSide === 'BUY' ? ' بیشتر نباشد' : ' کمتر نباشد'}. سفارش معلق (باقی‌ماندن در صف) هنوز اضافه نشده است.
          </p>
        )}

        <div className="bg-[#131722] border border-[#2a2e39] rounded-xl flex items-center px-3 py-3 focus-within:border-amber-500/50 transition-colors">
          <span className="text-gray-400 text-[11px] w-16">مقدار</span>
          <input type="number" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.0" className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-500" step="0.1" min="0.1" />
          <span className="text-gray-400 text-[11px] mr-2">گرم</span>
        </div>

        <div className="flex gap-1.5">
          {[25, 50, 75, 100].map(p => (
            <button key={p} onClick={() => setAmount(orderSide === 'BUY' ? ((maxBuy * p) / 100).toFixed(1) : ((maxSell * p) / 100).toFixed(1))} className="flex-1 bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] rounded-lg py-1.5 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer">{p}%</button>
          ))}
        </div>

        <button onClick={() => setShowTpSl(v => !v)} className="w-full text-[11px] text-gray-400 hover:text-amber-400 transition-colors cursor-pointer text-right">
          {showTpSl ? '− پنهان کردن حد سود/ضرر' : '+ افزودن حد سود / حد ضرر (اختیاری)'}
        </button>
        {showTpSl && (
          <div className="space-y-2">
            <div className="bg-[#131722] border border-[#2a2e39] rounded-xl flex items-center px-3 py-3 focus-within:border-emerald-500/50 transition-colors">
              <span className="text-emerald-400 text-[11px] w-16">حد سود</span>
              <input type="number" dir="ltr" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} placeholder="اختیاری" className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-500" />
            </div>
            <div className="bg-[#131722] border border-[#2a2e39] rounded-xl flex items-center px-3 py-3 focus-within:border-red-500/50 transition-colors">
              <span className="text-red-400 text-[11px] w-16">حد ضرر</span>
              <input type="number" dir="ltr" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} placeholder="اختیاری" className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-500" />
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed px-1">
              وقتی قیمت به یکی از این سطوح برسد، پوزیشن به‌طور خودکار (حتی اگر آفلاین باشید) تسویه می‌شود.
            </p>
          </div>
        )}
      </div>

      {/* shrink-0: پاورقی هیچ‌وقت نباید برای جا باز کردن به بقیه، خودش جمع شود */}
      <div className="shrink-0 p-4 bg-[#131722]/80 border-t border-[#2a2e39]">
        <div className="flex justify-between items-center gap-2 mb-1">
          <span className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">ارزش معامله</span>
          <span className="text-white font-mono font-bold text-sm truncate">{notional.toLocaleString('fa-IR-u-nu-latn')}</span>
        </div>

        {/* در حالت تعهدی، عددی که واقعاً از جیب کاربر می‌رود وجه تضمین است، نه
            ارزش پوزیشن. اگر این را نبیند، فکر می‌کند دارد ۹۰ میلیون خرج می‌کند. */}
        {leverage > 1 && (
          <div className="space-y-1 mb-3 pt-1">
            <div className="flex justify-between items-center gap-2">
              <span className="text-[11px] text-violet-300 whitespace-nowrap shrink-0" title="این مبلغ قفل می‌شود و با بستن پوزیشن آزاد می‌گردد">وجه تضمین</span>
              <span className="text-violet-300 font-mono font-bold text-sm truncate">{margin.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">قیمت انحلال</span>
              <span className="text-red-400/90 font-mono text-xs truncate">{liqPrice?.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
          </div>
        )}
        {leverage === 1 && <div className="mb-3" />}

        {confirmBreach ? (
          /* ⚠️ چیدمان دکمه‌ها عمداً برعکسِ پنل اهرم است: اینجا دکمه‌ی *امن*
             پررنگ است. کل هدف این پنل ایجاد اصطکاک است، نه گرفتن تأیید. */
          <div className="space-y-2.5 rounded-xl border border-red-500/40 bg-red-500/5 p-3">
            <div className="flex items-center gap-2 text-red-400">
              <Shield className="h-3.5 w-3.5" />
              <p className="text-[11px] font-black">این سفارش پیمان امروزت را می‌شکند</p>
            </div>
            <ul className="space-y-1.5">
              {activeBreaches.map((reason, i) => (
                <li key={i} className="text-[11px] text-gray-300 leading-relaxed flex gap-1.5">
                  <span className="text-red-400 shrink-0">•</span>{reason}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-red-500/30 pr-2">
              این حرف ما نیست — چیزی است که خودت امروز صبح نوشتی.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmBreach(false)}
                className="flex-[2] py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap"
              >سر پیمانم می‌مانم</button>
              <button
                onClick={submit}
                className="flex-1 py-2.5 rounded-lg bg-transparent border border-[#2a2e39] text-gray-400 hover:text-gray-300 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >با این حال ثبت کن</button>
            </div>
          </div>
        ) : confirmLeverage ? (
          <div className="space-y-2.5 rounded-xl border border-violet-500/40 bg-violet-500/5 p-3">
            <p className="text-[11px] text-violet-200 font-bold">این معامله اهرمی است</p>
            <p className="text-[11px] text-gray-300 leading-relaxed">
              با اهرم 5، هر یک درصد حرکت قیمت روی وجه تضمین شما 5 درصد است — در هر دو جهت.
              اگر قیمت به {liqPrice?.toLocaleString('fa-IR-u-nu-latn')} برسد، پوزیشن به‌اجبار بسته می‌شود و
              بخش عمده‌ی {margin.toLocaleString('fa-IR-u-nu-latn')} تومان وجه تضمین از بین می‌رود.
            </p>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              پیشنهاد: حد ضرر بگذارید تا خودتان جای خروج را تعیین کنید، نه کال مارجین.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { localStorage.setItem('goldemy_leverage_ack', '1'); submit(); }}
                className="flex-1 py-2.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap"
              >متوجه‌ام، ثبت کن</button>
              <button
                onClick={() => setConfirmLeverage(false)}
                className="flex-1 py-2.5 rounded-lg bg-[#131722] border border-[#2a2e39] text-gray-400 hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >بازگشت</button>
            </div>
          </div>
        ) : (
          <button onClick={execute} disabled={!parseFloat(amount)} className={`w-full py-3.5 rounded-xl text-sm font-black transition-all cursor-pointer disabled:opacity-30 ${orderSide === 'BUY' ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-900' : 'bg-red-500 hover:bg-red-400 text-white'}`}>
            {leverage > 1
              ? (orderSide === 'BUY' ? 'خرید تعهدی' : 'فروش تعهدی')
              : (orderSide === 'BUY' ? 'خرید طلا' : 'فروش طلا')}
          </button>
        )}
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════
// امتیاز دقت
//
// عددی که می‌گوید چقدر *درست* معامله شد، نه چقدر سود داد. رنگ عمداً از سبز به
// قرمز می‌رود چون این طیف بدون خواندن هیچ متنی خوانده می‌شود.
// ══════════════════════════════════════════════

/** همان قالب‌بندی fmt داخل MainApp، ولی در دسترسِ کامپوننت‌های ماژول‌سطح. */
const num = (n: number | null | undefined, d = 0) =>
  new Intl.NumberFormat('fa-IR-u-nu-latn', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(n) || 0);

const ACCURACY_TONES: Record<string, { ring: string; text: string; bg: string; border: string; glow: string }> = {
  great: { ring: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', glow: 'rgba(16,185,129,0.35)' },
  good:  { ring: '#84cc16', text: 'text-lime-400',    bg: 'bg-lime-500/10',    border: 'border-lime-500/30',    glow: 'rgba(132,204,22,0.30)' },
  ok:    { ring: '#f59e0b', text: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   glow: 'rgba(245,158,11,0.30)' },
  poor:  { ring: '#ef4444', text: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     glow: 'rgba(239,68,68,0.30)' },
};

const toneOf = (tone?: string) => ACCURACY_TONES[tone || 'poor'] || ACCURACY_TONES.poor;

/** حلقه‌ی امتیاز. کمان از بالا شروع می‌شود و با ورود، پر شدنش انیمیت می‌شود. */
function AccuracyRing({ score, tone, size = 32, stroke = 3, showLabel = true }: {
  score: number; tone: string; size?: number; stroke?: number; showLabel?: boolean;
}) {
  const palette = toneOf(tone);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#2a2e39" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={palette.ring} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - Math.max(0, Math.min(100, score)) / 100) }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      {showLabel && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono font-black ${palette.text}`}
          style={{ fontSize: size * 0.34 }}
        >
          {score}
        </span>
      )}
    </div>
  );
}

/** نشانِ فشرده‌ی جدول تاریخچه. */
function AccuracyBadge({ accuracy, onClick }: { accuracy: TradeAccuracy; onClick: () => void }) {
  const palette = toneOf(accuracy.tone);
  return (
    <button
      onClick={onClick}
      title={`${accuracy.grade} — برای دیدن جزئیات کلیک کن`}
      className="flex items-center gap-2 group cursor-pointer"
    >
      <AccuracyRing score={accuracy.score} tone={accuracy.tone} size={30} />
      <span className={`text-[11px] font-bold ${palette.text} opacity-70 group-hover:opacity-100 transition-opacity hidden sm:inline`}>
        {accuracy.grade}
      </span>
    </button>
  );
}

/** یک عامل، به‌صورت نوار پرشده — تا معلوم باشد امتیاز از کجا رفته. */
function FactorBar({ factor }: { factor: AccuracyFactor }) {
  const full = factor.earned >= factor.max;
  const empty = factor.earned === 0;
  const color = full ? '#10b981' : empty ? '#ef4444' : '#f59e0b';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-gray-200">{factor.label}</span>
        <span className="text-[11px] font-mono shrink-0" style={{ color }}>
          {factor.earned}<span className="text-gray-400">/{factor.max}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[#2a2e39] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${(factor.earned / factor.max) * 100}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
      <p className="text-[11px] text-gray-400 leading-relaxed">{factor.verdict}</p>
      {factor.hint && <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-[#2a2e39] pr-2">{factor.hint}</p>}
    </div>
  );
}

/** پنجره‌ی جزئیات امتیاز یک معامله. */
function AccuracyDetail({ trade, onClose, onAnalyze }: {
  trade: CompletedTrade; onClose: () => void; onAnalyze: () => void;
}) {
  const accuracy = trade.accuracy!;
  const palette = toneOf(accuracy.tone);
  const profitable = (trade.pnl || 0) >= 0;

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[88vh] flex flex-col"
      >
        <div
          className={`relative p-5 border-b border-[#2a2e39] ${palette.bg}`}
          style={{ boxShadow: `inset 0 -40px 60px -50px ${palette.glow}` }}
        >
          <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-4">
            <AccuracyRing score={accuracy.score} tone={accuracy.tone} size={72} stroke={5} />
            <div className="min-w-0">
              <p className={`text-lg font-black ${palette.text}`}>{accuracy.grade}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">امتیاز دقتِ این معامله</p>
              {/* ⚠️ این جمله عمداً همیشه هست: بدون آن، کاربر عدد را با سود اشتباه می‌گیرد. */}
              <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                این عدد به سود کاری ندارد — می‌گوید چقدر <span className="text-gray-300">درست</span> معامله کردی.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between text-[11px] bg-[#131722] rounded-lg px-3 py-2 border border-[#2a2e39]/50">
            <span className="text-gray-400">{trade.type === 'BUY' ? 'خرید' : 'فروش'} {trade.amount} گرم</span>
            <span className="font-mono text-gray-400">{num(trade.entryPrice)} ← {num(trade.exitPrice)}</span>
            <span className={`font-mono font-bold ${profitable ? 'text-emerald-400' : 'text-red-400'}`}>{num(trade.pnl)}</span>
          </div>

          <div className="space-y-3.5">
            {accuracy.factors.map((f) => <FactorBar key={f.key} factor={f} />)}
          </div>

          <button
            onClick={onAnalyze}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500/60 transition-colors cursor-pointer text-[11px] font-bold"
          >
            <Sparkles className="h-3.5 w-3.5" /> مربی این معامله را کامل تحلیل کند
          </button>
        </div>
      </motion.div>
    </div>
  );
}


// ══════════════════════════════════════════════
// گزارش هفتگی
//
// «خودش می‌آید» یعنی کاربر برای دیدنش دنبال چیزی نمی‌گردد: هفته که تمام شود،
// گزارش با یک نشان روی صفحه ظاهر می‌شود.
// ══════════════════════════════════════════════

/** روند دقت در طول هفته. یک خط ساده، بدون محور — قرار است حس بدهد نه دقت عددی. */
function AccuracySparkline({ points }: { points: { at: string; score: number }[] }) {
  if (points.length < 2) return null;
  const W = 300, H = 56, PAD = 4;
  const step = (W - PAD * 2) / (points.length - 1);
  const y = (score: number) => H - PAD - (score / 100) * (H - PAD * 2);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${PAD + i * step} ${y(p.score)}`).join(' ');
  const area = `${path} L ${PAD + (points.length - 1) * step} ${H} L ${PAD} ${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-14" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* خط ۸۵: مرز «عالی». بدون یک مرجع، بالا و پایین شدن خط معنایی ندارد. */}
      <line x1={PAD} y1={y(85)} x2={W - PAD} y2={y(85)} stroke="#2a2e39" strokeWidth="1" strokeDasharray="3 3" />
      <path d={area} fill="url(#sparkFill)" />
      <motion.path
        d={path} fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'easeOut' }}
        vectorEffect="non-scaling-stroke"
      />
      {points.map((p, i) => (
        <circle key={i} cx={PAD + i * step} cy={y(p.score)} r="2.5" fill="#f59e0b" />
      ))}
    </svg>
  );
}

function ReportTradeCard({ trade, label }: { trade: WeeklyReportTrade; label: string }) {
  const palette = toneOf(trade.tone);
  return (
    <div className={`rounded-xl border ${palette.border} ${palette.bg} p-3 space-y-2`}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-gray-400">{label}</span>
        <AccuracyRing score={trade.score} tone={trade.tone} size={28} />
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-300">{trade.type === 'BUY' ? 'خرید' : 'فروش'} {trade.amount} گرم</span>
        <span className={`font-mono font-bold ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{num(trade.pnl)}</span>
      </div>
    </div>
  );
}

const REPORT_DATE = (iso: string) =>
  new Date(iso).toLocaleDateString('fa-IR-u-nu-latn', { month: 'long', day: 'numeric' });

function WeeklyReportModal({ report, onClose }: { report: WeeklyReport; onClose: () => void }) {
  const delta = report.accuracyDelta;
  const tone = report.accuracy === null ? 'poor'
    : report.accuracy >= 85 ? 'great' : report.accuracy >= 70 ? 'good' : report.accuracy >= 50 ? 'ok' : 'poor';
  const palette = toneOf(tone);

  return (
    <div className="fixed inset-0 z-[118] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* سرصفحه: تنها جایی از سایت که یک بازه‌ی زمانیِ بسته را گزارش می‌کند */}
        <div className="relative px-5 pt-5 pb-4 border-b border-[#2a2e39] bg-gradient-to-l from-amber-500/10 via-transparent to-transparent">
          <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-2 text-amber-400">
            <Award className="h-4 w-4" />
            <span className="text-[11px] font-black">گزارش هفتگی</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1 font-mono">
            {REPORT_DATE(report.start)} تا {REPORT_DATE(report.end)}
          </p>
          <p className="text-sm text-gray-100 leading-relaxed mt-3 font-bold">{report.headline}</p>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {report.isEmpty ? (
            <div className="text-center py-6 space-y-2">
              <Activity className="h-8 w-8 text-gray-400 mx-auto" />
              <p className="text-[11px] text-gray-400 leading-relaxed">
                هفته‌ی بعد حتی یک معامله هم کافی است تا اولین گزارشت ساخته شود.
              </p>
            </div>
          ) : (
            <>
              {/* قهرمانِ صفحه: دقت، نه سود. ترتیب اینجا خودش یک درس است. */}
              <div className="flex items-center gap-5">
                <AccuracyRing score={report.accuracy ?? 0} tone={tone} size={88} stroke={6} />
                <div className="space-y-1.5 min-w-0">
                  <p className="text-[11px] text-gray-400">میانگین دقتِ هفته</p>
                  {delta !== null && (
                    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold ${delta >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {num(Math.abs(delta))} واحد نسبت به هفته‌ی قبل
                    </div>
                  )}
                  {delta === null && <p className="text-[11px] text-gray-400">اولین هفته‌ای است که گزارش داری.</p>}
                  <p className={`text-[11px] ${palette.text}`}>{num(report.trades)} معامله‌ی بسته‌شده</p>
                </div>
              </div>

              {report.trend.length > 1 && (
                <div className="space-y-1">
                  <p className="text-[11px] text-gray-400">روند دقت در طول هفته</p>
                  <AccuracySparkline points={report.trend} />
                </div>
              )}

              {/* آنچه باید تغییر کند، قبل از آمار عمومی می‌آید */}
              {report.biggestMistake && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Target className="h-3.5 w-3.5" />
                    <span className="text-[11px] font-black">تمرکز هفته‌ی بعد: {report.biggestMistake.label}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    در {num(report.biggestMistake.misses)} معامله از {num(report.biggestMistake.total)} معامله امتیازش را کامل نگرفتی.
                  </p>
                  {report.biggestMistake.hint && (
                    <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-amber-500/30 pr-2 mt-2">
                      {report.biggestMistake.hint}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'با حد ضرر', value: `${num(report.stopLossRate)}٪`, tone: report.stopLossRate >= 80 ? 'text-emerald-400' : report.stopLossRate >= 50 ? 'text-amber-400' : 'text-red-400' },
                  { label: 'نرخ برد', value: `${num(report.winRate)}٪`, tone: 'text-gray-200' },
                  { label: 'سود/زیان', value: num(report.netPnl), tone: report.netPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
                ].map((stat) => (
                  <div key={stat.label} className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3 text-center">
                    <p className={`font-mono font-black text-sm ${stat.tone} truncate`}>{stat.value}</p>
                    <p className="text-[11px] text-gray-400 mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>

              {(report.bestTrade || report.worstTrade) && (
                <div className="grid grid-cols-2 gap-2">
                  {report.bestTrade && <ReportTradeCard trade={report.bestTrade} label="بهترین اجرا" />}
                  {report.worstTrade && <ReportTradeCard trade={report.worstTrade} label="ضعیف‌ترین اجرا" />}
                </div>
              )}
            </>
          )}

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-[12px] font-black transition-colors cursor-pointer"
          >
            دیدم
          </button>
        </div>
      </motion.div>
    </div>
  );
}


// ══════════════════════════════════════════════
// پیمان روزانه
//
// صبح: کاربر چهار چیز را تعیین می‌کند. حین روز: پیمان زنده جلوی چشمش است.
// شب: پیمان صبح با آنچه رخ داد مقایسه می‌شود.
//
// کل ارزش این حلقه در یک چیز است: قضاوتِ شب با معیارِ *خودِ کاربر* انجام
// می‌شود، نه معیار ما. کاربر با حرف صبحِ خودش روبه‌رو می‌شود.
// ══════════════════════════════════════════════

const BIAS_META: Record<DayBias, { label: string; hint: string; Icon: LucideIcon; accent: string; ring: string }> = {
  up:         { label: 'صعودی می‌بینم',       hint: 'انتظار دارم قیمت بالا برود',       Icon: TrendingUp,      accent: 'text-emerald-400', ring: 'border-emerald-500/50 bg-emerald-500/10' },
  down:       { label: 'نزولی می‌بینم',        hint: 'انتظار دارم قیمت پایین بیاید',     Icon: ArrowDownRight,  accent: 'text-red-400',     ring: 'border-red-500/50 bg-red-500/10' },
  neutral:    { label: 'بی‌جهت / رنج',         hint: 'جهت مشخصی ندارم؛ فقط ستاپ خوب',   Icon: Minus,           accent: 'text-sky-400',     ring: 'border-sky-500/50 bg-sky-500/10' },
  'stay-out': { label: 'امروز معامله نمی‌کنم', hint: 'شرایط مناسب نیست',                 Icon: Shield,          accent: 'text-violet-300',  ring: 'border-violet-500/50 bg-violet-500/10' },
};

/** یک سنجه‌ی مصرف — چقدر از بودجه‌ی امروز رفته. */
function BudgetMeter({ label, used, total, breached, format = (n: number) => num(n) }: {
  label: string; used: number; total: number; breached: boolean; format?: (n: number) => string;
}) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  const color = breached ? '#ef4444' : pct > 66 ? '#f59e0b' : '#10b981';
  return (
    <div className="flex-1 min-w-0 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-gray-400 whitespace-nowrap">{label}</span>
        <span className="text-[11px] font-mono truncate" style={{ color }}>
          {format(used)}<span className="text-gray-400">/{format(total)}</span>
        </span>
      </div>
      <div className="h-1 rounded-full bg-[#2a2e39] overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ background: color }}
          initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
      </div>
    </div>
  );
}

/**
 * نوار پیمان — بالای فرم سفارش، همیشه در دید.
 *
 * بدون این، پیمان صبح تا شب فراموش می‌شود و گزارش پایان روز به یک سورپرایز
 * تبدیل می‌شود به‌جای یک یادآوری.
 */
function PlanStrip({ plan, status, streak, onOpenReview, onEdit }: {
  plan: DailyPlan; status: PlanStatus; streak: number; onOpenReview: () => void; onEdit: () => void;
}) {
  const meta = BIAS_META[plan.bias];
  const breached = status.lossBreached || status.tradesBreached || status.offBias > 0;

  return (
    <div className={`rounded-xl border p-3 space-y-2.5 transition-colors ${breached ? 'border-red-500/40 bg-red-500/5' : 'border-[#2a2e39] bg-[#1e222d]'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <meta.Icon className={`h-3.5 w-3.5 shrink-0 ${meta.accent}`} />
          <span className={`text-[11px] font-bold truncate ${meta.accent}`}>{meta.label}</span>
          {streak > 0 && (
            <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full shrink-0" title="روزهای پیاپی که به پیمانت پایبند بودی">
              <Flame className="h-2.5 w-2.5" />{num(streak)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onOpenReview} className="text-[11px] text-gray-400 hover:text-amber-400 transition-colors cursor-pointer">گزارش روز</button>
          <span className="text-gray-700 text-[11px]">·</span>
          <button onClick={onEdit} className="text-[11px] text-gray-400 hover:text-amber-400 transition-colors cursor-pointer">ویرایش</button>
        </div>
      </div>

      {/* ⚠️ کنار هم نه: ستون فرم سفارش باریک است و عددی مثل ۱٬۴۰۰٬۰۰۰/۵۰۰٬۰۰۰
          بریده می‌شد. روی هم، هر دو همیشه کامل خوانده می‌شوند. */}
      <div className="space-y-2">
        <BudgetMeter label="ورود" used={status.tradesUsed} total={plan.maxTrades} breached={status.tradesBreached} />
        <BudgetMeter label="سقف زیان" used={status.lossUsed} total={plan.maxLoss} breached={status.lossBreached} />
      </div>

      {plan.note && <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-[#2a2e39] pr-2">{plan.note}</p>}
    </div>
  );
}

const LOSS_PRESETS = [500_000, 1_000_000, 2_500_000, 5_000_000];
const TRADE_PRESETS = [1, 2, 3, 5];

/** چک‌این صبح — عمداً یک صفحه است، نه ویزارد چندمرحله‌ای. باید ۹۰ ثانیه باشد. */
function DailyCheckIn({ initial, onSubmit, onSkip, saving, error }: {
  initial: DailyPlan | null;
  onSubmit: (plan: { bias: DayBias; maxLoss: number; maxTrades: number; note: string }) => void;
  onSkip: () => void; saving: boolean; error: string | null;
}) {
  const [bias, setBias] = useState<DayBias | null>(initial?.bias ?? null);
  const [maxLoss, setMaxLoss] = useState(initial ? String(initial.maxLoss) : '1000000');
  const [maxTrades, setMaxTrades] = useState(initial ? String(initial.maxTrades) : '3');
  const [note, setNote] = useState(initial?.note ?? '');

  const stayOut = bias === 'stay-out';

  return (
    <div className="fixed inset-0 z-[119] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 pt-5 pb-4 border-b border-[#2a2e39] bg-gradient-to-l from-amber-500/10 via-transparent to-transparent">
          <div className="flex items-center gap-2 text-amber-400">
            <Clock className="h-4 w-4" />
            <span className="text-[11px] font-black">پیش از بازار · 90 ثانیه</span>
          </div>
          <p className="text-sm text-gray-100 font-bold mt-2 leading-relaxed">
            امروز با چه برنامه‌ای وارد می‌شوی؟
          </p>
          <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
            شب، همین حرف‌ها را با کاری که واقعاً کردی مقایسه می‌کنیم — با معیار خودت، نه معیار ما.
          </p>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <p className="text-[11px] text-gray-400 font-bold">سناریوی امروز</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BIAS_META) as DayBias[]).map((key) => {
                const meta = BIAS_META[key];
                const active = bias === key;
                return (
                  <button key={key} onClick={() => setBias(key)}
                    className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${active ? meta.ring : 'border-[#2a2e39] bg-[#131722] hover:border-[#3a3f4d]'}`}>
                    <div className="flex items-center gap-1.5">
                      <meta.Icon className={`h-3.5 w-3.5 ${active ? meta.accent : 'text-gray-400'}`} />
                      <span className={`text-[11px] font-bold ${active ? meta.accent : 'text-gray-300'}`}>{meta.label}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">{meta.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* در روزِ «معامله نمی‌کنم» سقف‌ها بی‌معنا می‌شوند، ولی حذفشان یعنی اگر
              کاربر نظرش عوض شد هیچ محافظی ندارد — پس فقط کم‌رنگ می‌شوند. */}
          <div className={`space-y-4 transition-opacity ${stayOut ? 'opacity-40' : ''}`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-gray-400 font-bold">سقف زیان امروز</p>
                <span className="text-[11px] text-gray-400">وقتی به آن رسیدی، دست نگه دار</span>
              </div>
              <div className="bg-[#131722] border border-[#2a2e39] rounded-xl flex items-center px-3 py-2.5 focus-within:border-amber-500/50 transition-colors">
                <input type="number" dir="ltr" value={maxLoss} onChange={(e) => setMaxLoss(e.target.value)}
                  className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none" />
                <span className="text-gray-400 text-[11px] mr-2">تومان</span>
              </div>
              <div className="flex gap-1.5">
                {LOSS_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxLoss(String(v))}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] border transition-colors cursor-pointer ${String(v) === maxLoss ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] text-gray-400 font-bold">حداکثر تعداد ورود</p>
              <div className="flex gap-1.5">
                {TRADE_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxTrades(String(v))}
                    className={`flex-1 rounded-lg py-2 text-[11px] font-bold border transition-colors cursor-pointer ${String(v) === maxTrades ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-gray-400 font-bold">چه چیزی باعث می‌شود امروز اصلاً معامله نکنی؟</p>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160}
              placeholder="مثلاً: اگر تا ساعت 11 جهت مشخص نشد، بی‌خیال"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-3 py-2.5 text-[11px] text-white outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500" />
          </div>

          {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}

          <div className="flex gap-2">
            <button
              disabled={!bias || saving}
              onClick={() => onSubmit({ bias: bias!, maxLoss: parseInt(maxLoss) || 0, maxTrades: parseInt(maxTrades) || 0, note })}
              className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving ? 'در حال ثبت…' : 'پیمان امروز را ثبت کن'}
            </button>
            <button onClick={onSkip} className="px-4 py-3 rounded-xl bg-[#131722] border border-[#2a2e39] text-gray-400 hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap">
              بعداً
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const VERDICT_META = {
  kept:    { label: 'پایبند ماندی', tone: 'text-emerald-400', bg: 'from-emerald-500/15', Icon: CheckCircle2 },
  slipped: { label: 'انحراف جزئی',  tone: 'text-amber-400',   bg: 'from-amber-500/15',   Icon: Info },
  broken:  { label: 'خارج از برنامه', tone: 'text-red-400',   bg: 'from-red-500/15',     Icon: X },
} as const;

/** گزارش پایان روز. */
function DayReviewModal({ review, streak, onClose }: { review: DayReview; streak: number; onClose: () => void }) {
  const meta = VERDICT_META[review.verdict];

  return (
    <div className="fixed inset-0 z-[118] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className={`relative px-5 pt-5 pb-4 border-b border-[#2a2e39] bg-gradient-to-l ${meta.bg} via-transparent to-transparent`}>
          <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className={`flex items-center gap-2 ${meta.tone}`}>
            <meta.Icon className="h-4 w-4" />
            <span className="text-[11px] font-black">{meta.label}</span>
            {streak > 0 && (
              <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
                <Flame className="h-2.5 w-2.5" />{num(streak)} روز
              </span>
            )}
          </div>
          {/* ⚠️ کلید تاریخ (2026-08-11) در متن راست‌به‌چپ برعکس دیده می‌شود.
              همان قالبی که گزارش هفتگی دارد، هم خواناتر است هم این مشکل را ندارد. */}
          <p className="text-[11px] text-gray-400 mt-1">گزارش پایان روز · {REPORT_DATE(`${review.date}T00:00:00`)}</p>
          <p className="text-sm text-gray-100 leading-relaxed mt-3 font-bold">{review.headline}</p>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* سه چک — همان سه چیزی که صبح تعیین شده بود، به همان ترتیب */}
          <div className="space-y-2">
            {review.checks.map((check) => (
              <div key={check.key}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${check.state === 'pass' ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <div className="flex items-center gap-2 min-w-0">
                  {check.state === 'pass'
                    ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    : <X className="h-3.5 w-3.5 text-red-400 shrink-0" />}
                  <span className="text-[11px] font-bold text-gray-200 whitespace-nowrap">{check.label}</span>
                </div>
                <span className={`text-[11px] font-mono truncate ${check.state === 'pass' ? 'text-gray-400' : 'text-red-400'}`}>{check.detail}</span>
              </div>
            ))}
          </div>

          {review.note && (
            <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3">
              <p className="text-[11px] text-gray-400 mb-1">شرطی که صبح گذاشته بودی</p>
              <p className="text-[11px] text-gray-300 leading-relaxed">{review.note}</p>
            </div>
          )}

          {review.biggestMistake && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400">
                <Target className="h-3.5 w-3.5" />
                <span className="text-[11px] font-black">بزرگ‌ترین خطای امروز: {review.biggestMistake.label}</span>
              </div>
              <p className="text-[11px] text-gray-300">در {num(review.biggestMistake.misses)} معامله امتیازش را کامل نگرفتی.</p>
              {review.biggestMistake.hint && (
                <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-amber-500/30 pr-2">{review.biggestMistake.hint}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'ورود', value: num(review.trades), tone: 'text-gray-200' },
              { label: 'دقت', value: review.accuracy === null ? '—' : num(review.accuracy), tone: review.accuracy === null ? 'text-gray-400' : 'text-amber-400' },
              { label: 'سود/زیان', value: num(review.realized), tone: review.realized >= 0 ? 'text-emerald-400' : 'text-red-400' },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3 text-center">
                <p className={`font-mono font-black text-sm ${stat.tone} truncate`}>{stat.value}</p>
                <p className="text-[11px] text-gray-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          <button onClick={onClose} className="w-full py-3 rounded-xl bg-[#131722] border border-[#2a2e39] text-gray-300 hover:text-white text-[12px] font-bold transition-colors cursor-pointer">
            بستن
          </button>
        </div>
      </motion.div>
    </div>
  );
}


// ══════════════════════════════════════════════
// حافظه‌ی معاملاتی
//
// تفاوت «مربی» با «چت‌بات» در این است که ادعاهایش قابل بررسی‌اند. هر کارت
// یک عدد دارد که کاربر می‌تواند در تاریخچه‌ی خودش راستی‌آزمایی کند.
// ══════════════════════════════════════════════

function PatternCard({ pattern }: { pattern: TradePattern }) {
  const positive = !!pattern.positive;
  // شدت به ضخامت نوار کناری ترجمه می‌شود: چیزی که بیشتر می‌سوزاند، پررنگ‌تر دیده شود.
  const accent = positive ? '#10b981' : pattern.severity >= 0.7 ? '#ef4444' : pattern.severity >= 0.45 ? '#f59e0b' : '#8e929e';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="relative rounded-xl border border-[#2a2e39] bg-[#1e222d] p-3.5 pr-4 overflow-hidden"
    >
      <span className="absolute inset-y-0 right-0 w-1" style={{ background: accent }} />
      <div className="flex items-center gap-2">
        {positive ? <Star className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                  : <Zap className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />}
        <span className="text-[11px] font-black" style={{ color: accent }}>{pattern.title}</span>
      </div>
      <p className="text-[11px] text-gray-200 leading-relaxed mt-2">{pattern.detail}</p>
      <p className="text-[11px] text-gray-400 leading-relaxed mt-2 border-r-2 border-[#2a2e39] pr-2">{pattern.rule}</p>
    </motion.div>
  );
}

function PatternsPanel({ state, onAccept, accepting, activePattern }: {
  state: PatternsState; onAccept?: (patternId: string) => void; accepting?: boolean;
  /** اگر تعهد فعالی روی همین الگو هست، کارت قانون تکراری می‌شود و نشان داده نمی‌شود. */
  activePattern?: string | null;
}) {
  if (!state.ready) {
    return (
      <div className="rounded-xl border border-[#2a2e39] bg-[#1e222d] p-4 text-center space-y-2">
        <Brain className="h-6 w-6 text-gray-400 mx-auto" />
        <p className="text-[11px] text-gray-300 font-bold">حافظه‌ی معاملاتی هنوز خالی است</p>
        {/* ⚠️ صادقانه گفته می‌شود چند معامله لازم است. مربی‌ای که از سه معامله
            نتیجه‌گیری کند بدتر از مربی ساکت است، چون کاربر رویش تصمیم می‌گیرد. */}
        <p className="text-[11px] text-gray-400 leading-relaxed">
          {num(state.needed)} معامله‌ی بسته‌شده‌ی دیگر لازم است تا الگوهای واقعی‌ات پیدا شوند.
          تا آن‌وقت هیچ ادعایی درباره‌ی رفتارت نمی‌کنیم.
        </p>
      </div>
    );
  }

  if (state.patterns.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-center space-y-2">
        <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto" />
        <p className="text-[11px] text-emerald-400 font-bold">الگوی مشکل‌سازی پیدا نشد</p>
        <p className="text-[11px] text-gray-400 leading-relaxed">در معاملات اخیرت هیچ عادت زیان‌بارِ تکرارشونده‌ای نبود.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {state.weeklyRule && state.weeklyRule.from !== activePattern && (
        <div className="rounded-xl border border-amber-500/35 bg-gradient-to-l from-amber-500/10 to-transparent p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Target className="h-3.5 w-3.5" />
            <span className="text-[11px] font-black">قانون این هفته‌ات</span>
          </div>
          <p className="text-sm text-gray-100 font-bold leading-relaxed">{state.weeklyRule.rule}</p>
          <p className="text-[11px] text-gray-400">از روی الگوی «{state.weeklyRule.title}» در تاریخچه‌ی خودت</p>
          {/* پذیرفتن قانون، آن را به تعهدِ سنجیده‌شده تبدیل می‌کند. بدون این دکمه،
              قانون فقط یک جمله‌ی خواندنی است و هیچ‌کس پیگیرش نمی‌شود. */}
          {onAccept && (
            <button
              onClick={() => onAccept(state.weeklyRule!.from)}
              disabled={accepting}
              className="w-full mt-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 text-[11px] font-black transition-colors cursor-pointer"
            >
              {accepting ? 'در حال ثبت…' : 'قبول می‌کنم — پیگیرم باش'}
            </button>
          )}
        </div>
      )}
      <div className="space-y-2">
        {state.patterns.map((p) => <PatternCard key={p.id} pattern={p} />)}
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════
// پروفایل پویای DNA
//
// تفاوتش با یک تست شخصیت: تست می‌گوید «تو محافظه‌کاری» و تمام. اینجا عدد
// می‌گوید و عدد ماه قبل را کنارش می‌گذارد — یعنی چیزی که ارزش دارد ماه بعد
// دوباره ببینی‌اش.
// ══════════════════════════════════════════════

const SCORE_META: { key: keyof DnaScores; label: string; hint: string; color: string }[] = [
  { key: 'execution',  label: 'اجرا',    hint: 'چقدر معاملاتت با فرآیند درست انجام شده',        color: '#f59e0b' },
  { key: 'discipline', label: 'انضباط',  hint: 'حد ضرر گذاشتن، و سر پیمان روزانه ماندن',        color: '#10b981' },
  { key: 'risk',       label: 'ریسک',    hint: 'اندازه‌ی پوزیشن‌ها نسبت به سرمایه — بالاتر یعنی کنترل‌شده‌تر', color: '#60a5fa' },
];

const MONTH_LABEL = (period: string) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('fa-IR-u-nu-latn', { month: 'long' });
};

/** یک نمره با حلقه و اختلافش نسبت به ماه قبل. */
function ScoreDial({ label, hint, value, delta, color }: {
  label: string; hint: string; value: number | null; delta: number | null | undefined; color: string;
}) {
  const size = 76, stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = value ?? 0;

  return (
    <div className="flex-1 min-w-0 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 flex flex-col items-center gap-2 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#2a2e39" strokeWidth={stroke} />
          <motion.circle
            cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - shown / 100) }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono font-black text-lg" style={{ color }}>
          {value === null ? '—' : num(value)}
        </span>
      </div>
      <div>
        <p className="text-[12px] font-black text-gray-100">{label}</p>
        {/* اختلاف با ماه قبل، همان چیزی است که «پویا» را از «ثابت» جدا می‌کند */}
        {delta !== null && delta !== undefined && Math.abs(delta) >= 1 ? (
          <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-1 ${delta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {num(Math.abs(delta))}
          </span>
        ) : <span className="block text-[11px] text-gray-400 mt-1">بدون تغییر</span>}
      </div>
      <p className="text-[11px] text-gray-400 leading-relaxed">{hint}</p>
    </div>
  );
}

/** روند نمره‌ها در ماه‌های گذشته — تکاملِ DNA. */
function DnaTrend({ history }: { history: DnaProfileState['history'] }) {
  const points = history.filter((h) => h.ready && h.scores);
  if (points.length < 2) return null;

  const W = 320, H = 90, PAD = 6;
  const step = (W - PAD * 2) / (points.length - 1);
  const y = (v: number) => H - PAD - (v / 100) * (H - PAD * 2);

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-black text-gray-100">تکامل DNA</p>
        <div className="flex items-center gap-3">
          {SCORE_META.map((m) => (
            <span key={m.key} className="flex items-center gap-1 text-[11px] text-gray-400">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />{m.label}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" preserveAspectRatio="none">
        {SCORE_META.map((m) => {
          const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${PAD + i * step} ${y(p.scores![m.key] ?? 0)}`).join(' ');
          return (
            // ⚠️ اینجا عمداً انیمیشن pathLength نیست: با preserveAspectRatio="none"
            // مسیر به‌صورت غیریکنواخت کشیده می‌شود و dasharray که pathLength
            // می‌سازد، خط را تکه‌تکه نشان می‌دهد. محو شدن ساده همان کار را می‌کند
            // بدون آن عارضه.
            <motion.path key={m.key} d={d} fill="none" stroke={m.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}
              vectorEffect="non-scaling-stroke" />
          );
        })}
      </svg>
      <div className="flex justify-between text-[11px] text-gray-400">
        {points.map((p) => <span key={p.period}>{MONTH_LABEL(p.period)}</span>)}
      </div>
    </div>
  );
}

function DnaProfilePanel({ state }: { state: DnaProfileState }) {
  const p = state.profile;

  if (!p.ready) {
    return (
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6 text-center space-y-2">
        <Sparkles className="h-7 w-7 text-gray-500 mx-auto" />
        <p className="text-[12px] font-bold text-gray-200">DNA این ماه هنوز ساخته نشده</p>
        {/* ⚠️ صادقانه: DNA از رفتار واقعی می‌آید، پس تا رفتار کافی نباشد عددی
            هم وجود ندارد. عددِ بی‌پشتوانه بدتر از نبودِ عدد است. */}
        <p className="text-[11px] text-gray-400 leading-relaxed max-w-sm mx-auto">
          {num(p.needed)} معامله‌ی بسته‌شده‌ی دیگر در این ماه لازم است.
          DNA از رفتار واقعی‌ات ساخته می‌شود، نه از یک آزمون — پس تا داده‌ی کافی نباشد، عددی هم نمی‌سازیم.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* عنوان سبک — یک خط که کل پروفایل را می‌گوید */}
      <div className="rounded-xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 to-transparent p-5 space-y-2">
        <p className="text-[11px] text-amber-400 font-bold">سبک واقعی تو در {MONTH_LABEL(p.period!)}</p>
        <h3 className="text-lg font-black text-white leading-tight">{p.styleTitle}</h3>
        <p className="text-[12px] text-gray-300 leading-relaxed">{p.narrative}</p>
      </div>

      <div className="flex gap-3">
        {SCORE_META.map((m) => (
          <ScoreDial key={m.key} label={m.label} hint={m.hint} color={m.color}
            value={p.scores![m.key]} delta={p.delta?.[m.key]} />
        ))}
      </div>

      <DnaTrend history={state.history} />

      {/* ترکیب سبک — نشان می‌دهد رفتار واقعی چقدر با یک برچسب ساده فرق دارد */}
      {p.style?.dominant && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-2.5">
          <p className="text-[12px] font-black text-gray-100">ترکیب سبک</p>
          <div className="flex h-2.5 rounded-full overflow-hidden bg-[#2a2e39]">
            {([['scalp','#f472b6'],['intraday','#f59e0b'],['swing','#60a5fa']] as const).map(([k, c]) => (
              <motion.div key={k} style={{ background: c }} initial={{ width: 0 }}
                animate={{ width: `${p.style![k]}%` }} transition={{ duration: 0.8 }} />
            ))}
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-pink-400">اسکالپ {num(p.style.scalp)}٪</span>
            <span className="text-amber-400">روزانه {num(p.style.intraday)}٪</span>
            <span className="text-blue-400">چندروزه {num(p.style.swing)}٪</span>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-[#1e222d] border border-emerald-500/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Star className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نقاط قوت</p>
          </div>
          {p.strengths!.length === 0
            ? <p className="text-[11px] text-gray-400">هنوز الگوی قوی و پایداری شکل نگرفته.</p>
            : p.strengths!.map((s) => (
                <p key={s.id} className="text-[11px] text-gray-200 leading-relaxed flex gap-1.5">
                  <span className="text-emerald-400 shrink-0">•</span>{s.text}
                </p>
              ))}
        </div>

        <div className="bg-[#1e222d] border border-red-500/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-red-400">
            <Zap className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نشت سرمایه</p>
          </div>
          {p.leaks!.length === 0
            ? <p className="text-[11px] text-gray-400">نشت مشخصی پیدا نشد.</p>
            : p.leaks!.map((l) => (
                <p key={l.id} className="text-[11px] text-gray-200 leading-relaxed flex gap-1.5">
                  <span className="text-red-400 shrink-0">•</span>{l.text}
                </p>
              ))}
        </div>
      </div>

      {p.rules!.length > 0 && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-gray-100">
            <Shield className="h-3.5 w-3.5 text-amber-400" /><p className="text-[12px] font-black">قوانین شخصی این ماه</p>
          </div>
          {p.rules!.map((rule, i) => (
            <p key={i} className="text-[12px] text-gray-200 leading-relaxed flex gap-2">
              <span className="font-mono text-amber-400 shrink-0">{num(i + 1)}.</span>{rule}
            </p>
          ))}
        </div>
      )}

      {p.challenge && (
        <div className="rounded-xl border border-violet-500/35 bg-gradient-to-l from-violet-500/10 to-transparent p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-violet-300">
            <Trophy className="h-3.5 w-3.5" /><p className="text-[12px] font-black">چالش هفت‌روزه</p>
          </div>
          <p className="text-[13px] text-gray-100 font-bold leading-relaxed">{p.challenge}</p>
          <p className="text-[11px] text-gray-400">فقط یک عادت. اگر همه‌چیز را هم‌زمان عوض کنی، هیچ‌کدام نمی‌ماند.</p>
        </div>
      )}
    </div>
  );
}


// ══════════════════════════════════════════════
// تعهد فعال
//
// این کارت چیزی است که «نصیحت» را به «کوچینگ» تبدیل می‌کند: کاربر می‌بیند که
// قانونی که پذیرفته، دارد شمرده می‌شود — و مربی در گفتگوی بعدی همین را
// اول از همه پیش می‌کشد.
// ══════════════════════════════════════════════

/**
 * نوار اعلان سراسری — تنها راهی که صاحب سایت با همه‌ی کاربران حرف می‌زند.
 *
 * عمداً بسته‌شدنی است و روی چیدمان صفحه نمی‌نشیند: اعلانی که نشود بستش، خیلی زود
 * تبدیل به چیزی می‌شود که کاربر یاد می‌گیرد نبیندش.
 */
type Announcement = { id: string; title: string; body: string; tone: string };

const ANNOUNCE_TONE: Record<string, { border: string; bg: string; text: string; Icon: LucideIcon }> = {
  info:    { border: 'border-sky-500/40',     bg: 'from-sky-500/10',     text: 'text-sky-300',     Icon: Info },
  warning: { border: 'border-amber-500/40',   bg: 'from-amber-500/10',   text: 'text-amber-300',   Icon: AlertTriangle },
  success: { border: 'border-emerald-500/40', bg: 'from-emerald-500/10', text: 'text-emerald-300', Icon: Sparkles },
};

function AnnouncementBanner({ announcement, onDismiss }: { announcement: Announcement | null; onDismiss: () => void }) {
  if (!announcement) return null;
  const tone = ANNOUNCE_TONE[announcement.tone] ?? ANNOUNCE_TONE.info;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`mb-4 rounded-xl border ${tone.border} bg-gradient-to-l ${tone.bg} to-transparent px-4 py-3 flex items-start gap-3`}
    >
      <tone.Icon className={`h-4 w-4 shrink-0 mt-0.5 ${tone.text}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-[12px] font-black ${tone.text}`}>{announcement.title}</p>
        <p className="text-[12px] text-gray-300 leading-relaxed mt-0.5">{announcement.body}</p>
      </div>
      <button onClick={onDismiss} aria-label="بستن اعلان"
        className="text-gray-400 hover:text-white transition-colors cursor-pointer shrink-0">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

const COMMITMENT_TONE = {
  pending: { border: 'border-amber-500/35',   bg: 'from-amber-500/10',   text: 'text-amber-400',   Icon: Clock,        label: 'در حال سنجش' },
  kept:    { border: 'border-emerald-500/35', bg: 'from-emerald-500/10', text: 'text-emerald-400', Icon: CheckCircle2, label: 'داری رعایتش می‌کنی' },
  broken:  { border: 'border-red-500/40',     bg: 'from-red-500/10',     text: 'text-red-400',     Icon: X,            label: 'رعایت نشده' },
} as const;

function CommitmentCard({ evaluation }: { evaluation: CommitmentEvaluation }) {
  const tone = COMMITMENT_TONE[evaluation.status];
  return (
    <div className={`rounded-xl border ${tone.border} bg-gradient-to-l ${tone.bg} to-transparent p-4 space-y-2`}>
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center gap-2 ${tone.text}`}>
          <tone.Icon className="h-3.5 w-3.5" />
          <span className="text-[11px] font-black">تعهد فعال · {tone.label}</span>
        </div>
        <span className="text-[11px] text-gray-400 shrink-0">{num(evaluation.days)} روز پیش</span>
      </div>
      <p className="text-[13px] text-gray-100 font-bold leading-relaxed">{evaluation.rule}</p>
      <p className={`text-[11px] leading-relaxed ${evaluation.status === 'broken' ? 'text-red-300' : 'text-gray-300'}`}>
        {evaluation.detail}
      </p>
      {typeof evaluation.rate === 'number' && (
        <div className="h-1.5 rounded-full bg-[#2a2e39] overflow-hidden">
          <motion.div className="h-full rounded-full"
            style={{ background: evaluation.status === 'kept' ? '#10b981' : evaluation.status === 'broken' ? '#ef4444' : '#f59e0b' }}
            initial={{ width: 0 }} animate={{ width: `${evaluation.rate}%` }} transition={{ duration: 0.7 }} />
        </div>
      )}
    </div>
  );
}

const TONE_COLORS: Record<string, { text: string; bar: string; ring: string }> = {
  good:    { text: 'text-emerald-400', bar: 'bg-emerald-500', ring: 'border-emerald-500/30' },
  warn:    { text: 'text-amber-400',   bar: 'bg-amber-500',   ring: 'border-amber-500/30' },
  bad:     { text: 'text-red-400',     bar: 'bg-red-500',     ring: 'border-red-500/30' },
  neutral: { text: 'text-gray-400',    bar: 'bg-gray-600',    ring: 'border-[#2a2e39]' },
};

/**
 * نمودار رادار چهار متریک رفتاری — یک نگاه واحد به کل پروفایل، به‌جای چهار نوار جدا.
 * ریسک می‌تواند بالای ۱۰۰٪ باشد، پس برای رسم کراندار می‌شود (عدد واقعی جدا نمایش داده می‌شود).
 */
function DnaRadar({ metrics }: { metrics: DnaMetricInsight[] }) {
  const size = 240;
  const center = size / 2;
  const maxRadius = 82;
  const rings = [0.25, 0.5, 0.75, 1];

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / metrics.length - Math.PI / 2;
    return [center + Math.cos(angle) * maxRadius * ratio, center + Math.sin(angle) * maxRadius * ratio];
  };

  // متریکی که به حد نصاب نرسیده عددش جانشین است — رسمش، یک اندازه‌گیریِ ناموجود را واقعی جلوه می‌دهد.
  const ratioOf = (m: DnaMetricInsight) => (m.ready ? Math.min(Math.max(m.value, 0), 100) / 100 : 0);
  const polygon = metrics.map((m, i) => pointAt(i, ratioOf(m)).join(',')).join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[240px] mx-auto" role="img" aria-label="نمودار رادار پروفایل رفتاری">
      {rings.map((r) => (
        <polygon
          key={r}
          points={metrics.map((_, i) => pointAt(i, r).join(',')).join(' ')}
          fill="none" stroke="#2a2e39" strokeWidth="1"
        />
      ))}
      {metrics.map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="#2a2e39" strokeWidth="1" />;
      })}

      <polygon points={polygon} fill="rgba(168,85,247,0.22)" stroke="#a855f7" strokeWidth="2" strokeLinejoin="round" />
      {metrics.map((m, i) => {
        const [x, y] = pointAt(i, ratioOf(m));
        return <circle key={m.key} cx={x} cy={y} r="3.5" fill={m.ready ? '#a855f7' : '#4b5563'} />;
      })}

      {metrics.map((m, i) => {
        const [x, y] = pointAt(i, 1.32);
        return (
          <text key={m.key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill="#9ba3b2" fontSize="10" fontWeight="700">
            {m.short || m.title}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * پیام مربی — علاوه بر متن، کارت‌های بینش و وضعیت روانی و سؤال پیشنهادی را نشان می‌دهد.
 * ⚠️ این سه بخش از قبل توسط مدل تولید و در دیتابیس ذخیره می‌شدند، ولی هیچ‌وقت رسم نمی‌شدند.
 */
/**
 * متن تحلیل مربی — تیترهای بخش‌ها با **ستاره** می‌آیند.
 * عمداً یک کتابخانه‌ی مارک‌داون اضافه نشده: تنها چیزی که مدل تولید می‌کند همین
 * پررنگ‌کردنِ تیتر است، و یک وابستگی جدید برای این کار توجیهی ندارد.
 */
function AnalysisText({ text }: { text: string }) {
  return (
    <div className="text-xs leading-loose text-gray-200 space-y-2">
      {text.split('\n').filter((l) => l.trim()).map((line, i) => (
        <p key={i}>
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**')
              ? <span key={j} className="font-black text-purple-300">{part.slice(2, -2)}</span>
              : <span key={j}>{part}</span>
          )}
        </p>
      ))}
    </div>
  );
}

function MentorMessage({ msg, onFollowUp }: { msg: AiChatMessage; onFollowUp: (q: string) => void }) {
  const psych = msg.psychMetrics;
  const blocks = msg.visualBlocks || [];

  return (
    <div className="flex gap-2.5 justify-start">
      <div className="bg-purple-500/20 border border-purple-500/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0 mt-0.5">
        <Bot className="w-4 h-4 text-purple-400" />
      </div>
      <div className="max-w-[85%] space-y-2">
        <div className="bg-[#1e222d] text-gray-200 border border-[#2a2e39] p-3.5 rounded-2xl rounded-tr-sm text-xs leading-loose whitespace-pre-wrap">
          {msg.content}
        </div>

        {blocks.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {blocks.map((b, i) => (
              <div key={i} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-sm">{b.icon}</span>
                  <span className="text-[11px] font-bold text-white">{b.title}</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{b.content}</p>
              </div>
            ))}
          </div>
        )}

        {psych?.advice && (
          <div className="bg-purple-500/5 border border-purple-500/25 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5"><Brain className="h-3.5 w-3.5" /> وضعیت روانی: {psych.emotion}</span>
              <span className="text-[11px] font-mono text-purple-300">{psych.score}</span>
            </div>
            <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
              <div className="h-full bg-purple-400 rounded-full transition-all" style={{ width: `${Math.min(Math.max(psych.score, 0), 100)}%` }} />
            </div>
            <p className="text-[11px] text-gray-300 leading-relaxed">{psych.advice}</p>
          </div>
        )}

        {msg.followUpQuestion && (
          <button
            onClick={() => onFollowUp(msg.followUpQuestion!)}
            className="text-right w-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] hover:border-purple-500/40 rounded-xl p-2.5 text-[11px] text-gray-400 hover:text-purple-300 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <MessageCircle className="h-3 w-3 shrink-0" />
            <span>{msg.followUpQuestion}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function MiniPnlChart({ data }: { data: { time: string; pnl: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas || data.length < 2) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const w = canvas.width = canvas.offsetWidth; const h = canvas.height = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);
    const values = data.map(d => d.pnl);
    const minV = Math.min(...values); const maxV = Math.max(...values);
    const range = maxV - minV || 1;
    const isPositive = values[values.length - 1] >= 0;

    ctx.beginPath();
    data.forEach((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d.pnl - minV) / range) * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isPositive ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2; ctx.stroke();
  }, [data]);
  return <canvas ref={canvasRef} className="w-full h-full" />;
}

// ══════════════════════════════════════════════
// MAIN APP COMPONENT
// ══════════════════════════════════════════════
function MainApp() {
  const [tick, setTick] = useState<MarketTick | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [activeCandle, setActiveCandle] = useState<Candle | null>(null);
  const activeCandleRef = useRef<Candle | null>(null); // مقایسه‌ی سریع و همگام با آخرین کندلِ در حال شکل‌گیری
  const MAX_CANDLES_IN_MEMORY = 500; // با MAX_CANDLES سرور (server/types.js) هم‌راستا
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
  const [mobileTerminalTab, setMobileTerminalTab] = useState<'chart' | 'order'>('chart');
  const [showMobileBook, setShowMobileBook] = useState(false);
  const [timeframe, setTimeframe] = useState<Timeframe>(1);
  const [chartTool, setChartTool] = useState<ChartTool>('none');
  // رسم‌های کاربر روی چارت. عمداً در حافظه‌ی صفحه می‌مانند، نه دیتابیس —
  // خط روند یک یادداشت لحظه‌ای هنگام تحلیل است، نه دارایی حساب.
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  /** آهنربا پیش‌فرض روشن است: تازه‌کار با آن سطح را دقیق روی کندل می‌گذارد. */
  const [magnet, setMagnet] = useState(true);
  /** با هر افزایش، چارت به نمای پیش‌فرض برمی‌گردد. */
  const [chartReset, setChartReset] = useState(0);
  /** تعداد کندلِ جلوی چشم کاربر — بخشی از بافتاری که به مربی داده می‌شود. */
  const [visibleCandles, setVisibleCandles] = useState(0);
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

  // 🚀 گاوصندوق قیمت‌های لایو فرانت‌اند (برای بلاک کردن دیتای اشتباه سرور)
  const livePricesRef = useRef<{ usd: number | null, gold: number | null }>({ usd: null, gold: null });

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

  // =========================================================
  // 🚀 ORACLE REPORTER (Live Fetch & Local State Override)
  // =========================================================
  useEffect(() => {
    if (connection !== 'CONNECTED' || !wsRef.current) return;

    const fetchAndReportPrices = async () => {
      try {
        let usdPrice: number | null = null;
        let goldPrice: number | null = null;
        const timestamp = Date.now(); // کش‌باستر قدرتمند

        // ۱. نوبیتکس (سریع‌ترین و بدون محدودیت برای IP ایران)
        try {
          const res = await fetch('https://api.nobitex.ir/v2/orderbook/USDTIRT');
          const data = await res.json();
          if (data?.status === 'ok' && data.asks?.length > 0) {
            usdPrice = Math.floor(Number(data.asks[0][0]) / 10);
          }
        } catch(e) {}

        // ۲. تبدیل (اگر نوبیتکس قطع بود)
        if (!usdPrice) {
          try {
            const res = await fetch('https://api1.tabdeal.org/api/v1/ticker/price?symbol=USDTIRT');
            const data = await res.json();
            if (data?.price) usdPrice = Math.floor(Number(data.price));
          } catch(e) {}
        }

        // ۳. پراکسی با دور زدن کش (اگر VPN روشن بود)
        if (!usdPrice) {
          try {
            const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent('https://api.nobitex.ir/v2/orderbook/USDTIRT?t=' + timestamp)}`);
            const data = await res.json();
            if (data?.status === 'ok' && data.asks?.length > 0) {
              usdPrice = Math.floor(Number(data.asks[0][0]) / 10);
            }
          } catch(e) {}
        }

        // 🌍 دریافت اونس جهانی
        try {
          const tvRes = await fetch('https://scanner.tradingview.com/cfd/scan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: JSON.stringify({ symbols: { tickers: ["OANDA:XAUUSD"] }, columns: ["close"] })
          });
          const tvData = await tvRes.json();
          if (tvData?.data?.[0]?.d?.[0]) goldPrice = Number(tvData.data[0].d[0]);
        } catch(e) {}

        if (usdPrice && usdPrice > 50000) livePricesRef.current.usd = usdPrice;
        if (goldPrice && goldPrice > 2000) livePricesRef.current.gold = goldPrice;

        const finalUsd = livePricesRef.current.usd;
        const finalGold = livePricesRef.current.gold;

        // گزارش به سرور. سرور این داده را فقط به‌عنوان منبع پشتیبان و از طریق
        // اجماع بین چند گزارش‌دهنده استفاده می‌کند — نه مستقیم و نه به‌تنهایی.
        if (wsRef.current?.readyState === WebSocket.OPEN && (finalUsd || finalGold)) {
          wsRef.current.send(JSON.stringify({
            type: 'REPORT_PRICES',
            data: { usdIrtPrice: finalUsd, globalGoldSpot: finalGold }
          }));
        }
      } catch (err) {}
    };

    fetchAndReportPrices();
    const interval = setInterval(fetchAndReportPrices, REPORT_INTERVAL_MS);
    return () => clearInterval(interval);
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

  const handlePlaceOrder = (type: OrderType, amount: number, limitPrice?: number, takeProfit?: number, stopLoss?: number, leverage?: number) => {
    // قیمت اجرا را سرور از اوراکل تعیین می‌کند؛ limitPrice فقط سقف/کف قابل قبول است.
    // اهرم هم مثل قیمت، سمت سرور دوباره اعتبارسنجی می‌شود.
    sendAction({ type: 'PLACE_ORDER', data: { type, amount, limitPrice, takeProfit, stopLoss, leverage } });
    playSyntheticSound('order', isMuted);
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

  const fmt = (n: number | undefined, d = 0) => new Intl.NumberFormat('fa-IR-u-nu-latn', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(n) || 0);

  // کندل‌های تاریخچه + کندلِ در حال شکل‌گیری، برای رسم در چارت قیمت گرم
  const mazneCandles = useMemo(
    () => (activeCandle ? [...candles, activeCandle] : candles),
    [candles, activeCandle]
  );

  // کندل پایه یک‌دقیقه‌ای است؛ تایم‌فریم‌های بلندتر همین‌جا تجمیع می‌شوند
  // تا تعویض تایم‌فریم بدون رفت‌وبرگشت به سرور و آنی باشد.
  const tfCandles = useMemo(() => aggregateCandles(mazneCandles, timeframe), [mazneCandles, timeframe]);

  const handleAddDrawing = useCallback((drawing: Drawing) => {
    setDrawings((d) => [...d, drawing]);
  }, []);

  const handleRemoveDrawing = useCallback((id: string) => {
    setDrawings((d) => d.filter((x) => x.id !== id));
  }, []);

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

  const totalPnl = useMemo(() => userState?.pnl || 0, [userState]);
  const winRate = useMemo(() => { if (!userState || userState.completedTrades.length === 0) return 0; const wins = userState.completedTrades.filter(t => (t.pnl || 0) > 0).length; return Math.round((wins / userState.completedTrades.length) * 100); }, [userState]);
  const totalTrades = userState?.completedTrades.length || 0;
  const tDna = userState?.tradingDNA;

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
        body: `${fmt(userState.rialBalance)} تومان سرمایه‌ی تمرینی داری. بدون ریسک واقعی، همان بازار واقعی طلای آبشده.`,
        cta: 'رفتن به ترمینال', go: 'terminal' as const,
      };
    }
    if (openPositions > 0) {
      const pnl = userState.positions.reduce((s, p) => s + (p.pnl || 0), 0);
      const noProtection = userState.positions.filter((p) => !p.stopLoss).length;
      return {
        tone: 'live' as const,
        title: `${fmt(openPositions)} پوزیشن باز داری`,
        body: noProtection > 0
          ? `${fmt(noProtection)} پوزیشن بدون حد ضرر است. اگر بازار برخلافت حرکت کند، چیزی جلویش را نمی‌گیرد.`
          : `سود/زیان لحظه‌ای: ${fmt(Math.round(pnl))} تومان. همه‌ی پوزیشن‌هایت حد ضرر دارند.`,
        cta: 'مدیریت پوزیشن‌ها', go: 'terminal' as const, focus: 'positions' as const,
      };
    }
    if (lowAccuracyTrades.length > 0) {
      const worst = lowAccuracyTrades[0];
      return {
        tone: 'learn' as const,
        title: `${fmt(lowAccuracyTrades.length)} معامله با دقت پایین`,
        body: worst.accuracy?.biggestMistake
          ? `بیشترین امتیازی که از دست دادی: ${worst.accuracy.biggestMistake.label} — ${worst.accuracy.biggestMistake.verdict}.`
          : 'امتیاز دقت می‌گوید چقدر درست معامله کردی، نه چقدر سود کردی.',
        cta: 'دیدن جزئیات', act: () => setAccuracyTrade(worst),
      };
    }
    if (dnaInsights && !dnaInsights.ready) {
      return {
        tone: 'start' as const,
        title: `${fmt(dnaInsights.tradesNeeded)} معامله تا تحلیل رفتاری`,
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
   * چک‌این صبح یک‌بار در روز خودش باز می‌شود.
   *
   * «بعداً» فقط تا پایان همان روز اثر دارد — با کلید روزِ تهران ذخیره می‌شود،
   * نه یک پرچم دائمی. وگرنه کاربری که یک‌بار رد کرده، دیگر هیچ‌وقت پیمان
   * نمی‌بندد و کل حلقه برایش خاموش می‌ماند.
   */
  const onboardingOpen = quiz?.stage === 'onboarding' && !!quiz.questions[quizIndex];

  useEffect(() => {
    if (!dailyPlan || dailyPlan.plan) return;
    if (localStorage.getItem('goldemy_checkin_skipped') === dailyPlan.today) return;
    // ⚠️ کاربر تازه، سؤال‌های آشنایی اولیه را هم دارد. اگر هر دو با هم باز
    // شوند، دو مودال روی هم می‌نشینند و اولین برخورد کاربر با سایت یک دیوار
    // پرسش می‌شود. چک‌این صبر می‌کند تا آشنایی اولیه تمام شود.
    if (onboardingOpen) return;
    setShowCheckIn(true);
  }, [dailyPlan, onboardingOpen]);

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

  const doLogout = () => {
    localStorage.removeItem('goldemy_auth_token');
    localStorage.removeItem('goldemy_user_phone');
    localStorage.removeItem('goldemy_is_logged_in');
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

  const navItems: { id: RouteId; label: string; icon: typeof Home }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'ai-mentor', label: 'مربی هوشمند', icon: MessageCircle },
    { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain },
  ];

  // نام کوتاه و حرف اول، برای آواتار هدر
  const displayName = profile?.displayName?.trim() || '';

  if (!isLoggedIn) return <InlineLandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />;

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
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">مظنه:</span><span className="font-mono text-gray-300">{fmt(tick?.maznePrice)}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">هر گرم:</span><span className={`font-bold font-mono transition-colors ${priceFlash === 'up' ? 'text-emerald-300 scale-105' : priceFlash === 'down' ? 'text-red-300 scale-105' : (tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(tick?.price)}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">تغییر:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(tick?.change || 0) >= 0 ? '+' : ''}{fmt(tick?.change)}</span></div>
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
              {fmt(tick?.price)}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-3">
          <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold font-mono text-emerald-400">
            {userState ? fmt(userState.rialBalance) : '---'} <span className="text-[11px] text-emerald-500/70">ت</span>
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
              {fmt(userState.blockedMargin)}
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
                  {fmt(progress.level)}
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
                              سطح {fmt(progress.level)} · {progress.title}
                            </p>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-400 font-mono mt-2" dir="ltr">{profile?.phone || userPhone}</p>
                      <div className="flex gap-3 mt-2.5 text-[11px]">
                        <span className="text-gray-400">معاملات: <span className="text-white font-mono font-bold">{fmt(totalTrades)}</span></span>
                        <span className="text-gray-400">برد: <span className={`font-mono font-bold ${winRate >= 50 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(winRate)}٪</span></span>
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
              <button key={item.id} onClick={() => navigate(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs transition-all text-right border cursor-pointer ${isActive ? 'bg-[#131722] border-amber-500/30 text-amber-400 font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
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
                      <div className="flex bg-[#131722] border border-[#2a2e39] rounded-lg p-0.5 gap-0.5">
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
                        onPick={setChartTool}
                        magnet={magnet}
                        onToggleMagnet={() => setMagnet((m) => !m)}
                        hasDrawings={drawings.length > 0}
                        onClearAll={() => setDrawings([])}
                        onReset={() => setChartReset((n) => n + 1)}
                      />
                    )}

                    {/* ⚠️ عمداً flex-1 بدون قید نیست: در چیدمان ستونیِ موبایل،
                        flex-1 یعنی flex-basis صفر روی محور عمودی و ارتفاع ثابت را
                        بی‌اثر می‌کند — چارت تا ضخامت یک خط جمع می‌شود. */}
                    <div className="w-full lg:flex-1 min-w-0 h-[380px] sm:h-[500px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden relative">
                      {chartView === 'mazne' ? (
                        tfCandles.length > 0
                          ? <InlineMazneChart
                              candles={tfCandles}
                              timeframe={timeframe}
                              tool={chartTool}
                              drawings={drawings}
                              magnet={magnet}
                              onAddDrawing={handleAddDrawing}
                              onRemove={handleRemoveDrawing}
                              onToolDone={handleToolDone}
                              resetSignal={chartReset}
                              onVisibleCountChange={setVisibleCandles}
                            />
                          : <ChartSkeleton
                              message={candles.length === 0
                                ? 'در حال گرفتن کندل‌های بازار...'
                                : `برای تایم‌فریم ${TIMEFRAMES.find((t) => t.value === timeframe)?.label} هنوز داده‌ی کافی جمع نشده. تایم‌فریم کوتاه‌تر را امتحان کن.`}
                            />
                      ) : (
                        <InlineTradingView />
                      )}
                    </div>
                  </div>
                </div>

                {/* ۲. دفتر سفارشات — فقط دسکتاپ (نسخه‌ی موبایل زیر فرم سفارش است) */}
                <div className="hidden xl:block xl:w-[15%] h-[550px]">
                  {orderBook && tick ? <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={(p) => setSelectedPrice(p)} /> : <OrderBookSkeleton />}
                </div>

                {/* ۳. فرم ثبت سفارش */}
                <div className={`w-full xl:w-[20%] xl:h-[550px] ${mobileTerminalTab === 'order' ? 'block' : 'hidden xl:block'}`}>
                  {userState && tick ? (
                    <InlineOrderEntry
                      currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance}
                      onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice}
                      breaches={dailyPlan?.breaches ?? null}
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

                  {/* دفتر سفارشات فشرده — فقط موبایل، جمع‌شونده و پیش‌فرض بسته */}
                  <div className="xl:hidden mt-3">
                    <button
                      onClick={() => setShowMobileBook((v) => !v)}
                      className="w-full flex items-center justify-between bg-[#1e222d] border border-[#2a2e39] rounded-xl px-4 py-3 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="font-bold">دفتر سفارشات</span>
                      <span className="text-[11px] text-gray-400">{showMobileBook ? 'بستن −' : 'نمایش +'}</span>
                    </button>
                    {showMobileBook && orderBook && tick && (
                      <div className="mt-2">
                        <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={(p) => setSelectedPrice(p)} compact />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* موقعیت‌های باز و تاریخچه */}
              <div ref={positionsSectionRef} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden mt-4 scroll-mt-20">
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
                                 <td className="py-3 font-mono">{fmt(p.entryPrice)}</td>
                                 <td className="py-3 font-mono text-[11px]">
                                   {p.takeProfit ? <span className="text-emerald-400">{fmt(p.takeProfit)}</span> : <span className="text-gray-400">−</span>}
                                   {' / '}
                                   {p.stopLoss ? <span className="text-red-400">{fmt(p.stopLoss)}</span> : <span className="text-gray-400">−</span>}
                                 </td>
                                 <td className="py-3 font-mono text-[11px]">
                                   {p.liquidationPrice ? <span className="text-red-400/80">{fmt(p.liquidationPrice)}</span> : <span className="text-gray-400">−</span>}
                                 </td>
                                 <td className={`py-3 font-mono font-bold ${(p.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>
                                   {fmt(p.pnl)}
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
                           موبایل ستون آخر — دکمه‌ی «تحلیل کن» — بیرون از کادر می‌افتد و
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
                               <span className={`font-mono font-bold text-sm shrink-0 ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(t.pnl)}</span>
                             </div>

                             <div className="flex items-center justify-between gap-2 text-[11px]">
                               <span className="text-gray-400">ورود ← خروج</span>
                               <span className="font-mono text-gray-300 truncate">{fmt(t.entryPrice)} ← {fmt(t.exitPrice)}</span>
                             </div>

                             <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#2a2e39]/60">
                               {t.accuracy
                                 ? <AccuracyBadge accuracy={t.accuracy} onClick={() => setAccuracyTrade(t)} />
                                 : <span className="text-[11px] text-gray-400">بدون امتیاز</span>}
                               <button
                                 onClick={() => openAnalysis(t)}
                                 className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-purple-500/40 bg-purple-500/15 text-purple-200 active:bg-purple-500/30 transition-colors cursor-pointer text-[11px] font-bold shrink-0"
                               >
                                 <Sparkles className="h-3.5 w-3.5" /> تحلیل کن
                               </button>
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
                                 <td className="py-2.5 font-mono">{fmt(t.entryPrice)}</td>
                                 <td className="py-2.5 font-mono">{fmt(t.exitPrice)}</td>
                                 <td className={`py-2.5 font-mono font-bold ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(t.pnl)}</td>
                                 <td className="py-2.5">
                                   {t.accuracy
                                     ? <AccuracyBadge accuracy={t.accuracy} onClick={() => setAccuracyTrade(t)} />
                                     : <span className="text-[11px] text-gray-400">—</span>}
                                 </td>
                                 <td className="py-2.5">
                                   <button
                                     onClick={() => openAnalysis(t)}
                                     className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500/60 transition-colors cursor-pointer text-[11px] font-bold"
                                     title="مربی همین معامله را جزئی تحلیل می‌کند"
                                   >
                                     <Sparkles className="h-3 w-3" /> تحلیل کن
                                   </button>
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
                      <div className="w-8 h-8 rounded-xl bg-purple-500/15 flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold tracking-widest text-purple-400/80">سؤال امروزِ مربی</p>
                        <p className="text-[11px] text-gray-400">
                          شناخت تو: {fmt(quiz.progress.done)} از {fmt(quiz.progress.total)} سؤال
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
                          <span className="text-slate-900 text-xl font-black font-mono">{fmt(progress.level)}</span>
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
                              ? `${fmt(progress.xpIntoLevel)} / ${fmt(progress.xpForNextLevel)} XP`
                              : `${fmt(progress.xp)} XP`}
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
                            ? <>سطح بعد: <span className="text-amber-400/90 font-bold">{progress.nextLevel.title}</span> — {fmt(progress.nextLevel.analyses)} تحلیل مربی در روز به‌جای {fmt(progress.analysesPerDay)}</>
                            : <>بالاترین سطح. {fmt(progress.analysesPerDay)} تحلیل مربی در روز.</>}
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
                                  {m.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[11px] font-black font-mono">{fmt(m.tier)}</span>}
                                </div>
                                <p className={`text-xs font-bold leading-snug ${m.done ? 'text-emerald-300' : 'text-white'}`}>{m.title}</p>
                              </div>
                              {/* «پله‌ی ۲ از ۵» یعنی هنوز راه هست — همان چیزی که نبودش
                                  مسیر قبلی را بعد از چهار قدم به بن‌بست می‌رساند. */}
                              <span className="text-[11px] text-gray-400 font-mono shrink-0 mt-0.5">
                                {fmt(m.tier)}/{fmt(m.totalTiers)}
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
                                {m.target ? `${fmt(m.current)}/${fmt(m.target)}` : 'کامل'}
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
                  { icon: DollarSign, color: 'text-emerald-400', label: 'موجودی ریالی', value: userState ? fmt(userState.rialBalance) : '---', unit: 'تومان' },
                  { icon: Coins, color: 'text-amber-400', label: 'موجودی طلا', value: userState ? fmt(userState.goldBalance, 2) : '---', unit: 'گرم' },
                  { icon: BarChart3, color: 'text-blue-400', label: 'معاملات بسته‌شده', value: fmt(totalTrades), unit: '' },
                  { icon: Target, color: 'text-purple-400', label: 'نرخ برد', value: `${fmt(winRate)}٪`, unit: '' },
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

          {/* ════ PROFILE (DNA) PAGE ════ */}
          {route === 'profile' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2"><Brain className="h-6 w-6 text-purple-400" /> ترید دی‌ان‌ای (Trade DNA)</h2>
                <p className="text-xs text-gray-400 mt-2">تحلیل رفتار معاملاتی شما، محاسبه‌شده از روی تاریخچه‌ی واقعی معاملاتتان.</p>
              </div>

              {tDna ? (
                <>
                  {/* جمع‌بندی — مهم‌ترین چیزی که کاربر باید همین حالا بداند */}
                  {/* پروفایل پویا اول می‌آید: عددهایی که ماه به ماه عوض می‌شوند
                      و دلیل برگشتن کاربرند. رادار و متریک‌های ثابت پایین‌ترند. */}
                  {dnaProfile && <DnaProfilePanel state={dnaProfile} />}

                  <div className="bg-gradient-to-l from-purple-500/10 to-[#1e222d] border border-purple-500/30 rounded-2xl p-5 flex gap-4">
                    <div className="bg-purple-500/20 p-3 rounded-full h-fit shrink-0"><Bot className="h-5 w-5 text-purple-400" /></div>
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-white">تحلیل حاج مهدی</h3>
                      <p className="text-xs text-gray-300 leading-relaxed">
                        {dnaInsights?.headline || 'در حال خواندن پروفایل رفتاری شما...'}
                      </p>
                      <button onClick={() => navigate('ai-mentor')} className="text-[11px] text-purple-300 hover:text-purple-200 font-bold cursor-pointer flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" /> درباره‌ی این تحلیل با من حرف بزن
                      </button>
                    </div>
                  </div>

                  {/* رادار + تفسیر هر متریک */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6">
                      <h3 className="text-sm font-bold text-white mb-1">پروفایل رفتاری</h3>
                      <p className="text-[11px] text-gray-400 mb-4">هرچه شکل به بیرون نزدیک‌تر باشد، آن ویژگی در شما قوی‌تر است.</p>
                      {dnaInsights ? <DnaRadar metrics={dnaInsights.metrics} /> : <div className="h-56 flex items-center justify-center text-gray-400 text-xs">در حال محاسبه...</div>}
                      <div className="mt-4 pt-4 border-t border-[#2a2e39] flex justify-between items-center text-xs">
                        <span className="text-gray-400">گرایش غالب</span>
                        <span className="text-purple-300 font-bold bg-purple-500/10 border border-purple-500/20 rounded-full px-2.5 py-1">{tDna.dominantTrait}</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {!dnaInsights?.ready && (
                        <div className="bg-amber-500/5 border border-amber-500/25 rounded-xl p-4 text-[11px] text-amber-200/90 leading-relaxed">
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
                              <span className="text-xs font-bold text-white">{m.title}</span>
                              <span className="flex items-center gap-2">
                                <span className={`text-[11px] font-bold ${tone.text}`}>{m.label}</span>
                                {/* عددِ متریکِ بدون حد نصاب یک مقدار جانشین است، نه اندازه‌گیری — نشانش نمی‌دهیم */}
                                {m.ready && <span className="text-xs font-mono text-white">{m.display}</span>}
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
                              <div className={`h-full ${tone.bar} rounded-full transition-all`} style={{ width: m.ready ? `${Math.min(Math.max(m.value, 0), 100)}%` : '0%' }} />
                            </div>
                            {m.advice && <p className="text-[11px] text-gray-400 leading-relaxed mt-2.5">{m.advice}</p>}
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
                      <div className="bg-purple-500/15 border border-purple-500/30 rounded-full w-14 h-14 flex items-center justify-center mx-auto">
                        <Bot className="w-7 h-7 text-purple-400" />
                      </div>
                      <h4 className="text-sm font-bold text-white">سلام، من حاج مهدی‌ام</h4>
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
                    <div className="bg-purple-500/20 border border-purple-500/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-purple-400" />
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
            <div className="space-y-5 max-w-3xl mx-auto">
              {/* ── سربرگ هویت ── */}
              <div className="relative overflow-hidden bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] border border-amber-500/20 rounded-2xl p-6">
                <div className="absolute -top-20 -left-10 w-56 h-56 bg-amber-500 rounded-full blur-3xl opacity-10" />
                <div className="relative flex items-center gap-4">
                  <div className="relative shrink-0">
                    <Avatar id={profile?.avatarId} size={64} className="rounded-2xl shadow-lg shadow-amber-500/20" />
                    {progress && (
                      <span className="absolute -bottom-1.5 -left-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-[#0d0f14] border-2 border-amber-500/60 text-amber-400 text-[11px] font-black font-mono flex items-center justify-center">
                        {fmt(progress.level)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-black text-white truncate">
                      {profile?.displayName?.trim() || 'معامله‌گر بی‌نام'}
                    </h2>
                    {progress && (
                      <p className="text-xs text-amber-400 font-bold mt-0.5">{progress.title}</p>
                    )}
                    <p className="text-xs text-gray-400 font-mono mt-0.5" dir="ltr">{profile?.phone || userPhone}</p>
                    {profile?.createdAt && (
                      <p className="text-[11px] text-gray-400 mt-1.5">
                        عضو گلدِمی از {new Date(profile.createdAt).toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}
                        {' · '}{fmt(Math.max(1, Math.ceil((Date.now() - new Date(profile.createdAt).getTime()) / 86400000)))} روز
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── انتخاب آواتار ── */}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" /> آواتار
                  </h3>
                  {progress && (
                    <span className="text-[11px] text-gray-400">
                      {fmt((profile?.avatars || []).filter((a) => a.unlocked).length)} از {fmt((profile?.avatars || []).length)} باز شده
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">
                  با بالا رفتن سطح، آواتارهای تازه باز می‌شوند.
                </p>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {(profile?.avatars || []).map((a) => {
                    const selected = (profile?.avatarId || 'ingot') === a.id;
                    return (
                      <button
                        key={a.id}
                        disabled={!a.unlocked || avatarSaving}
                        onClick={() => saveAvatar(a.id)}
                        title={a.unlocked ? a.label : `با رسیدن به سطح ${a.minLevel} باز می‌شود`}
                        className={`relative aspect-square rounded-2xl flex items-center justify-center transition-all ${
                          selected
                            ? 'ring-2 ring-amber-400 bg-amber-500/10 scale-105'
                            : a.unlocked
                              ? 'ring-1 ring-[#2a2e39] hover:ring-amber-500/50 hover:scale-105 cursor-pointer'
                              : 'ring-1 ring-[#2a2e39] cursor-not-allowed'
                        }`}
                      >
                        {/* آواتار قفل‌شده کم‌رنگ می‌شود ولی محو نه: کاربر باید ببیند
                            دارد برای چه چیزی تلاش می‌کند، وگرنه قفل انگیزه نمی‌سازد. */}
                        <Avatar id={a.id} size={44} className={a.unlocked ? '' : 'opacity-70'} />
                        {!a.unlocked && (
                          <span className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d0f14]/60 rounded-2xl gap-0.5">
                            <Lock className="w-3.5 h-3.5 text-gray-300" />
                            <span className="text-[11px] font-mono font-bold text-gray-300">سطح {fmt(a.minLevel)}</span>
                          </span>
                        )}
                        {selected && (
                          <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-slate-900" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {!profile?.avatars && Array.from({ length: 12 }).map((_, i) => (
                    <Shimmer key={i} className="aspect-square rounded-2xl" />
                  ))}
                </div>
              </div>

              {/* ── خلاصه‌ی عملکرد ── */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'معاملات', value: fmt(totalTrades), color: 'text-white' },
                  { label: 'نرخ برد', value: `${fmt(winRate)}٪`, color: winRate >= 50 ? 'text-emerald-400' : 'text-red-400' },
                  { label: 'سود/زیان کل', value: fmt(userState?.pnl || 0), color: (userState?.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400' },
                  { label: 'معامله‌ی دقیق', value: `${fmt(accurateCount)}/${fmt(totalTrades)}`, color: 'text-amber-400' },
                ].map((s) => (
                  <div key={s.label} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center">
                    <p className={`text-base font-black font-mono ${s.color}`}>{s.value}</p>
                    <p className="text-[11px] text-gray-400 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* ── ویرایش اطلاعات ── */}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2"><User className="w-4 h-4 text-amber-400" /> اطلاعات شخصی</h3>

                <div>
                  <label className="text-[11px] text-gray-400 block mb-1.5">نام نمایشی</label>
                  <input
                    type="text" value={profileNameDraft} maxLength={60}
                    onChange={(e) => setProfileNameDraft(e.target.value)}
                    placeholder="مثلاً: امیر"
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-gray-400 block mb-1.5">ایمیل (اختیاری)</label>
                  <input
                    type="email" dir="ltr" value={profileEmailDraft} maxLength={200}
                    onChange={(e) => setProfileEmailDraft(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white text-left outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-gray-400 block mb-1.5">شماره موبایل</label>
                  <div className="w-full bg-[#131722]/60 border border-[#2a2e39]/60 rounded-xl px-4 py-3 flex items-center justify-between">
                    <span className="text-sm text-gray-400 font-mono" dir="ltr">{profile?.phone || userPhone}</span>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1"><Lock className="w-3 h-3" /> قابل تغییر نیست</span>
                  </div>
                </div>

                <button
                  onClick={saveProfile} disabled={profileSaving}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black py-3 rounded-xl text-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {profileSaving
                    ? <span className="flex items-center justify-center gap-2"><ButtonSpinner /> در حال ذخیره...</span>
                    : 'ذخیره‌ی تغییرات'}
                </button>
              </div>

              {/* ── تنظیمات ── */}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2"><Settings className="w-4 h-4 text-gray-400" /> تنظیمات</h3>

                <button
                  onClick={toggleMute}
                  className="w-full flex items-center justify-between bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 hover:border-[#3a3f4d] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs text-gray-300">
                    {isMuted ? <VolumeX className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                    صدای اعلان‌ها
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isMuted ? 'bg-gray-700/50 text-gray-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                    {isMuted ? 'خاموش' : 'روشن'}
                  </span>
                </button>
              </div>

              {/* ── ناحیه‌ی خطر ── */}
              <div className="bg-red-500/[0.04] border border-red-500/25 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-red-400 flex items-center gap-2"><Shield className="w-4 h-4" /> ناحیه‌ی حساس</h3>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  ریست حساب، همه‌ی معاملات، ژورنال‌ها و تحلیل رفتاری‌ات را برای همیشه پاک می‌کند و موجودی را به حالت اول برمی‌گرداند. این کار برگشت‌پذیر نیست.
                </p>

                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    ریست کردن حساب
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => { sendAction({ type: 'RESET_ACCOUNT' }); setConfirmReset(false); }}
                      className="flex-1 bg-red-500 hover:bg-red-400 text-white text-xs font-black py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      بله، همه‌چیز پاک شود
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 bg-[#131722] border border-[#2a2e39] text-gray-300 text-xs font-bold py-2.5 rounded-xl hover:text-white transition-colors cursor-pointer"
                    >
                      انصراف
                    </button>
                  </div>
                )}

                <button
                  onClick={doLogout}
                  className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-red-400 py-2.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> خروج از حساب
                </button>
              </div>
            </div>
          )}
          </PageFade>
        </main>
      </div>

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
        {quiz?.stage === 'onboarding' && quiz.questions[quizIndex] && (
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
                    <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                      <Bot className="h-4.5 w-4.5 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white leading-tight">نقدِ حاج مهدی</h3>
                      <p className="text-[11px] text-gray-400">روی همین معامله، نه نصیحت کلی</p>
                    </div>
                  </div>
                  <button onClick={() => !analysis.loading && setAnalysis(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#131722] border border-[#2a2e39]/60 rounded-lg px-3 py-2 text-[11px] font-mono">
                  <span className={analysis.trade.type === 'BUY' ? 'text-emerald-400' : 'text-red-400'}>
                    {analysis.trade.type === 'BUY' ? 'خرید' : 'فروش'} {fmt(analysis.trade.amount, 2)} گرم
                  </span>
                  <span className="text-gray-400">{fmt(analysis.trade.entryPrice)} ← {fmt(analysis.trade.exitPrice ?? 0)}</span>
                  <span className={`font-bold mr-auto ${(analysis.trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {fmt(analysis.trade.pnl)} ت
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
                      ? <>امروز {fmt(analysis.quota.remaining)} تحلیل از {fmt(analysis.quota.limit)} تحلیلِ رایگانت باقی مانده.</>
                      : <>سهمیه‌ی امروزت تمام شد. فردا {fmt(analysis.quota.limit)} تحلیل تازه داری.</>}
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
        {showCheckIn && (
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
    </div>
  );
}

export default function App() {
  return <ErrorBoundary><MainApp /></ErrorBoundary>;
}