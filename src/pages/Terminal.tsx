/**
 * Goldemy — ترمینال معاملاتی
 *
 * پیش‌تر JSX درون‌خطی داخل MainApp بود. جدا شدنش رفتاری را عوض نکرد.
 *
 * ⚠️ این صفحه هیچ state ی از خودش ندارد — حتی رسم‌های چارت. دلیلش یک اشکال
 * واقعی است که قبلاً پیش آمده: رسم‌ها با یک ref به نام drawingsLoaded از سرور
 * بارگذاری و ذخیره می‌شوند، و آن ref باید بالاتر از جایی زندگی کند که با
 * جابه‌جایی بین بخش‌ها unmount می‌شود. اگر رسم‌ها را به این فایل بیاوری، با
 * هر بار خروج و برگشت به ترمینال پاک می‌شوند.
 *
 * ⚠️ روی موبایل چارت و پنل سفارش دو تب‌اند (mobileTerminalTab)، ولی روی
 * دسکتاپ کنار هم. یعنی هر دو همیشه در DOM هستند و شرط نمایش با کلاس است نه
 * با رندر شرطی — وگرنه چارت با هر تعویض تب از نو ساخته می‌شود.
 */

import type { Dispatch, RefObject, SetStateAction } from 'react';
import { Activity, Clock, Globe2, RefreshCw, Sparkles, Telescope } from 'lucide-react';

import { MazneChart, type ChartPreview, type GhostTrade } from '../chart/MazneChart';
import { TradingViewPanel } from '../chart/TradingViewPanel';
import { TIMEFRAMES, type Timeframe } from '../chart/candles';
import type { Drawing } from '../chart/drawings';
import { ChartToolRail, type ChartTool } from '../chart/tools';
import { AccuracyBadge } from '../coach/Accuracy';
import { PlanStrip } from '../coach/DailyPlan';
import { OrderBookPanel } from '../trading/OrderBook';
import { OrderEntry } from '../trading/OrderEntry';
import { OrderBookSkeleton, OrderEntrySkeleton, ChartSkeleton } from '../ui/Loading';
import { num } from '../lib/format';
import type {
  Candle,
  CompletedTrade,
  DailyPlanState,
  MarketTick,
  OrderBook,
  OrderType,
  UserState,
} from '../types';

export function Terminal({
  tick, orderBook, userState, dailyPlan,
  timeframe, setTimeframe, tfCandles, candles,
  historyState, historyLoading, historyError,
  chartView, setChartView, chartReset, setChartReset,
  chartTool, setChartTool, handleToolDone, hintChartToolOnce,
  drawings, setDrawings, handleAddDrawing, handleRemoveDrawing, handleUpdateDrawing,
  magnet, setMagnet, setVisibleCandles,
  selectedPrice, setSelectedPrice, orderPreview, setOrderPreview,
  openTpSlSignal, revengeGhost,
  handlePlaceOrder, handleClosePosition,
  openAnalysis, openDeepAnalysis, setAccuracyTrade,
  bottomTab, setBottomTab, positionsSectionRef,
  mobileTerminalTab, setMobileTerminalTab, showMobileBook, setShowMobileBook,
  setShowCheckIn, setShowDayReview,
}: {
  tick: MarketTick | null;
  orderBook: OrderBook | null;
  userState: UserState | null;
  dailyPlan: DailyPlanState | null;

  timeframe: Timeframe;
  setTimeframe: (tf: Timeframe) => void;
  /** تاریخچه‌ی سرور + کندل‌های زنده، ادغام‌شده. */
  tfCandles: Candle[];
  candles: Candle[];
  historyState: { timeframe: Timeframe; candles: Candle[]; proxy: boolean; source?: string } | null;
  historyLoading: boolean;
  historyError: string;

  chartView: 'mazne' | 'global';
  setChartView: (view: 'mazne' | 'global') => void;
  chartReset: number;
  setChartReset: Dispatch<SetStateAction<number>>;

  chartTool: ChartTool;
  setChartTool: (tool: ChartTool) => void;
  handleToolDone: () => void;
  hintChartToolOnce: (id: string) => void;

  drawings: Drawing[];
  setDrawings: (drawings: Drawing[]) => void;
  handleAddDrawing: (drawing: Drawing) => void;
  handleRemoveDrawing: (id: string) => void;
  handleUpdateDrawing: (next: Drawing) => void;

  magnet: boolean;
  setMagnet: Dispatch<SetStateAction<boolean>>;
  setVisibleCandles: (n: number) => void;

  selectedPrice: number | null;
  setSelectedPrice: (price: number | null) => void;
  orderPreview: ChartPreview | null;
  setOrderPreview: (preview: ChartPreview | null) => void;
  /** با هر افزایش، پنل سفارش بخش حد سود/ضرر را باز می‌کند. */
  openTpSlSignal: number;
  /** شبح معامله‌ی ضررده‌ی قبلی، وقتی هنوز چند دقیقه نگذشته. */
  revengeGhost: GhostTrade | null;

  handlePlaceOrder: (type: OrderType, amount: number, limitPrice?: number, takeProfit?: number, stopLoss?: number, leverage?: number, emotion?: number) => void;
  handleClosePosition: (id: string) => void;

  openAnalysis: (trade: CompletedTrade) => void;
  openDeepAnalysis: (trade: CompletedTrade) => void;
  setAccuracyTrade: (trade: CompletedTrade | null) => void;

  bottomTab: 'positions' | 'history';
  setBottomTab: (tab: 'positions' | 'history') => void;
  positionsSectionRef: RefObject<HTMLDivElement | null>;

  mobileTerminalTab: 'chart' | 'order';
  setMobileTerminalTab: (tab: 'chart' | 'order') => void;
  showMobileBook: boolean;
  setShowMobileBook: Dispatch<SetStateAction<boolean>>;

  setShowCheckIn: (show: boolean) => void;
  setShowDayReview: (show: boolean) => void;
}) {
  return (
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
  );
}
