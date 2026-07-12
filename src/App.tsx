/**
 * Goldemy v2 — 100% Self-Contained Frontend (Pro Trading Panel Edition)
 * Features: Advanced Order Entry (Market/Limit), TP/SL UI, Percentages, Error Boundary
 */

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins, CheckCircle2, Info, X, Wifi, WifiOff, Activity, Home, Grid, Award,
  Settings, LogOut, Menu, Lock, Clock, PlayCircle, Crown, TrendingUp,
  ChevronLeft, User, Zap, Bell, Shield, Eye, Target, BarChart3,
  BookOpen, Star, Trophy, ArrowUpRight, ArrowDownRight, RefreshCw, DollarSign, Gift,
  Brain, AlertTriangle, Flame, Bot, SlidersHorizontal, Percent
} from 'lucide-react';

// ══════════════════════════════════════════════
// Inline Types
// ══════════════════════════════════════════════
interface MarketTick { price: number; change: number; high: number; low: number; open: number; volume: number; timestamp: number; }
interface OrderBookEntry { price: number; amount?: number; volume?: number; }
interface OrderBook { bids: OrderBookEntry[]; asks: OrderBookEntry[]; }
interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number; }
interface Position { id: string; type: string; amount: number; entryPrice: number; pnl: number; }
interface CompletedTrade { id: string; type: string; amount: number; entryPrice: number; exitPrice: number; pnl: number; timestamp: number; }
interface UserState { rialBalance: number; goldBalance: number; positions: Position[]; orders: unknown[]; pnl: number; completedTrades: CompletedTrade[]; pnlHistory: { time: string; pnl: number }[]; }
interface ServerMessage { type: string; data: any; }
type OrderType = 'BUY' | 'SELL';

const BACKEND_URL = '';
interface Toast { id: string; message: string; type: 'success' | 'info' | 'error'; }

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
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4"><X className="h-8 w-8 text-red-400" /></div>
            <h2 className="text-white font-bold mb-2 text-lg">ارتباط با سرور مختل شد</h2>
            <p className="text-gray-400 text-xs mb-6 leading-relaxed">اطلاعات ناقصی دریافت شد. با پاکسازی حافظه مشکل برطرف می‌شود.</p>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl text-sm transition-all cursor-pointer">پاکسازی حافظه و شروع مجدد</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// MOCK DATA
const VIP_CLASSES = [{ id: 1, category: 'تحلیل تکنیکال', title: 'خواندن نمودار شمعی', description: 'آشنایی با الگوهای شمعی...', lessons: 8, duration: '۲ ساعت', locked: false, level: 'مقدماتی', color: 'emerald', progress: 100, lessonList: ['آشنایی با نمودار شمعی'] }];
const MARKET_NEWS = [{ id: 1, title: 'اونس جهانی به بالاترین مقدار رسید', time: '۲ ساعت پیش', type: 'up' }];

// ══════════════════════════════════════════════
// INLINE: TradingView
// ══════════════════════════════════════════════
function InlineTradingView() {
  return (
    <iframe title="TradingView Chart" style={{ width: '100%', height: '100%', border: 'none' }}
      src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview&symbol=OANDA:XAUUSD&interval=15&theme=dark&style=1&locale=fa_IR&toolbar_bg=%23131722&enable_publishing=false&hide_top_toolbar=false&hide_side_toolbar=false&allow_symbol_change=false&details=true&withdateranges=true"
      allowFullScreen />
  );
}

// ══════════════════════════════════════════════
// INLINE: Landing Page
// ══════════════════════════════════════════════
function InlineLandingPage({ onLoginSuccess, backendUrl }: { onLoginSuccess: (phone: string, token: string) => void; backendUrl: string }) {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async () => {
    if (!/^09\d{9}$/.test(phone)) { setError('شماره باید ۱۱ رقم و با ۰۹ شروع شود'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/send-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
      const data = await res.json();
      if (res.ok) { setStep('otp'); setError(''); } else { setError(data.error || data.message || 'خطا در ارسال کد'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 5) { setError('کد ۵ رقمی وارد کنید'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, code: otp }) });
      const data = await res.json();
      if (res.ok && data.accessToken) {
        localStorage.setItem('goldemy_is_logged_in', 'true');
        localStorage.setItem('goldemy_user_phone', phone);
        localStorage.setItem('goldemy_auth_token', data.accessToken);
        onLoginSuccess(phone, data.accessToken);
      } else { setError(data.error || data.message || 'کد اشتباه است'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0d0f14]">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="text-center mb-10 max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_rgba(255,215,0,0.15)]"><Coins className="h-8 w-8 text-white" /></div>
          <h1 className="text-3xl font-black text-white mb-3">Gold<span className="text-[#ffd700]">emy</span></h1>
        </div>
        <div className="w-full max-w-sm bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-2xl">
          {step === 'phone' ? (
            <div className="space-y-4">
              <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} placeholder="09123456789" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white font-mono text-center" maxLength={11} />
              <button onClick={handleSendOtp} disabled={loading || phone.length < 10} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 text-white font-bold py-3 rounded-xl text-sm transition-all cursor-pointer disabled:opacity-40">{loading ? '...' : 'ارسال کد تایید'}</button>
            </div>
          ) : (
            <div className="space-y-4">
              <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-lg text-white font-mono text-center tracking-[0.5em]" maxLength={5} />
              <button onClick={handleVerifyOtp} disabled={loading || otp.length !== 5} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 text-white font-bold py-3 rounded-xl text-sm transition-all cursor-pointer disabled:opacity-40">{loading ? '...' : 'ورود'}</button>
            </div>
          )}
          {error && <p className="text-xs text-red-400 text-center mt-3">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// INLINE: Order Book
// ══════════════════════════════════════════════
function InlineOrderBook({ orderBook, tick, onPriceSelect }: { orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void }) {
  const tickChange = Number(tick?.change || 0);
  const tickPrice = Number(tick?.price || 0);
  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden h-full flex flex-col">
      <div className="border-b border-[#2a2e39] bg-[#1e222d] px-3 py-2 flex items-center justify-between">
        <span className="text-[10px] font-bold text-gray-400">دفتر سفارشات</span>
        <span className={`text-[10px] font-mono font-bold ${tickChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tickChange >= 0 ? '▲' : '▼'} {Math.abs(tickChange).toLocaleString('fa-IR')}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 text-[10px] font-mono">
        {[...(orderBook?.asks || [])].reverse().map((a, i) => {
          const amt = Number(a.amount ?? a.volume ?? 0); const prc = Number(a.price ?? 0);
          return (
            <div key={`a-${i}`} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-red-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, marginLeft: 'auto', right: 0 }} />
              <span className="text-red-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white transition-colors">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
        <div className="text-center py-2 border-y border-[#2a2e39] my-1 bg-[#131722]/50">
          <span className={`font-bold text-sm ${tickChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tickPrice.toLocaleString('fa-IR')}</span>
        </div>
        {(orderBook?.bids || []).map((b, i) => {
          const amt = Number(b.amount ?? b.volume ?? 0); const prc = Number(b.price ?? 0);
          return (
            <div key={`b-${i}`} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-emerald-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, marginLeft: 'auto', right: 0 }} />
              <span className="text-emerald-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white transition-colors">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// INLINE: ADVANCED ORDER ENTRY (NEW!)
// ══════════════════════════════════════════════
function InlineOrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice }: {
  currentPrice: number; rialBalance: number; goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, price: number) => void; selectedPrice: number | null;
}) {
  const safeCurrentPrice = Number(currentPrice || 1);
  const [orderSide, setOrderSide] = useState<OrderType>('BUY');
  const [orderMode, setOrderMode] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amount, setAmount] = useState('');
  const [limitPrice, setLimitPrice] = useState(safeCurrentPrice.toString());
  
  const [showTpSl, setShowTpSl] = useState(false);
  const [tpPrice, setTpPrice] = useState('');
  const [slPrice, setSlPrice] = useState('');

  // فقط وقتی در حالت MARKET هستیم، قیمت زنده آپدیت می‌شود
  // وقتی LIMIT باشد، کاربر می‌تواند با خیال راحت تایپ کند
  useEffect(() => {
    if (orderMode === 'MARKET') setLimitPrice(safeCurrentPrice.toString());
  }, [safeCurrentPrice, orderMode]);

  // اگر کاربر روی دفتر سفارشات کلیک کرد، خودکار برود روی حالت LIMIT
  useEffect(() => { 
    if (selectedPrice) {
      setLimitPrice(selectedPrice.toString());
      setOrderMode('LIMIT');
    }
  }, [selectedPrice]);

  const maxBuy = Math.floor(Number(rialBalance || 0) / safeCurrentPrice * 10) / 10;
  const maxSell = Number(goldBalance || 0);
  const currentMax = orderSide === 'BUY' ? maxBuy : maxSell;

  const handlePercentClick = (pct: number) => {
    const val = (currentMax * pct) / 100;
    setAmount(val > 0 ? val.toFixed(1) : '');
  };

  const execute = () => { 
    const amt = parseFloat(amount); 
    const prc = orderMode === 'MARKET' ? safeCurrentPrice : parseInt(limitPrice); 
    if (!amt || amt <= 0 || !prc) return; 
    onPlaceOrder(orderSide, amt, prc); 
    setAmount(''); // پاک کردن فرم بعد از ثبت موفق
  };

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl flex flex-col h-full overflow-hidden select-none">
      
      {/* ── TABS: Market vs Limit ── */}
      <div className="flex border-b border-[#2a2e39] bg-[#131722]/50">
        <button onClick={() => setOrderMode('MARKET')} className={`flex-1 py-2.5 text-[11px] font-bold transition-all border-b-2 ${orderMode === 'MARKET' ? 'text-[#ffd700] border-[#ffd700] bg-white/5' : 'text-gray-500 border-transparent hover:text-gray-300 cursor-pointer'}`}>بازار (Market)</button>
        <button onClick={() => setOrderMode('LIMIT')} className={`flex-1 py-2.5 text-[11px] font-bold transition-all border-b-2 ${orderMode === 'LIMIT' ? 'text-[#ffd700] border-[#ffd700] bg-white/5' : 'text-gray-500 border-transparent hover:text-gray-300 cursor-pointer'}`}>شرطی (Limit)</button>
      </div>

      {/* ── BUY / SELL TOGGLE ── */}
      <div className="flex p-3 gap-2">
        <button onClick={() => setOrderSide('BUY')} className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'BUY' ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-[#131722] text-gray-500 hover:bg-[#2a2e39] hover:text-white'}`}>خرید</button>
        <button onClick={() => setOrderSide('SELL')} className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'SELL' ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'bg-[#131722] text-gray-500 hover:bg-[#2a2e39] hover:text-white'}`}>فروش</button>
      </div>

      <div className="px-3 space-y-3 flex-1 overflow-y-auto">
        {/* Available Balance */}
        <div className="flex justify-between text-[10px] text-gray-400 bg-[#131722] p-2 rounded border border-[#2a2e39]/50">
          <span>موجودی:</span>
          <span className="font-mono text-white">{orderSide === 'BUY' ? `${(rialBalance||0).toLocaleString('fa-IR')} ت` : `${(goldBalance||0).toFixed(1)} گ`}</span>
        </div>

        {/* Price Input */}
        <div className={`border rounded-lg flex items-center px-3 py-2.5 transition-colors ${orderMode === 'MARKET' ? 'bg-[#131722]/50 border-[#2a2e39]/50' : 'bg-[#131722] border-[#2a2e39] focus-within:border-[#ffd700]/50'}`}>
          <span className="text-gray-500 text-[10px] w-12">قیمت</span>
          {orderMode === 'MARKET' ? (
            <div className="flex-1 text-gray-500 text-xs font-mono text-left select-none">~ قیمت فعلی بازار</div>
          ) : (
            <input type="number" dir="ltr" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} className="flex-1 w-full bg-transparent text-white text-xs font-mono text-left outline-none placeholder:text-gray-600" />
          )}
          <span className="text-gray-500 text-[10px] ml-2">تومان</span>
        </div>

        {/* Amount Input */}
        <div className="bg-[#131722] border border-[#2a2e39] rounded-lg flex items-center px-3 py-2.5 focus-within:border-[#ffd700]/50 transition-colors">
          <span className="text-gray-500 text-[10px] w-12">مقدار</span>
          <input type="number" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="مثلاً 1.5" className="flex-1 w-full bg-transparent text-white text-xs font-mono text-left outline-none placeholder:text-gray-600" step="0.1" min="0.1" />
          <span className="text-gray-500 text-[10px] ml-2">گرم</span>
        </div>

        {/* Percentage Buttons */}
        <div className="flex gap-1.5 pt-1">
          {[25, 50, 75, 100].map(p => (
            <button key={p} onClick={() => handlePercentClick(p)} className="flex-1 bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] rounded py-1.5 text-[10px] text-gray-400 hover:text-white transition-colors cursor-pointer">{p}%</button>
          ))}
        </div>

        {/* TP / SL Toggles (Visual for now) */}
        <div className="pt-3 border-t border-[#2a2e39]/50">
          <label className="flex items-center gap-2 cursor-pointer text-[10px] text-gray-400 hover:text-white transition-colors w-max">
            <input type="checkbox" checked={showTpSl} onChange={(e) => setShowTpSl(e.target.checked)} className="rounded border-gray-600 bg-[#131722] accent-amber-500 cursor-pointer" />
            حد سود و حد ضرر (TP/SL)
          </label>
          
          <AnimatePresence>
            {showTpSl && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-2 flex gap-2">
                <div className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-lg flex flex-col p-1.5 focus-within:border-emerald-500/50 transition-colors">
                  <span className="text-emerald-500 text-[8px] font-bold px-1">Take Profit</span>
                  <input type="number" dir="ltr" value={tpPrice} onChange={e => setTpPrice(e.target.value)} placeholder="قیمت" className="w-full bg-transparent text-white text-[11px] font-mono outline-none px-1 py-0.5" />
                </div>
                <div className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-lg flex flex-col p-1.5 focus-within:border-red-500/50 transition-colors">
                  <span className="text-red-500 text-[8px] font-bold px-1">Stop Loss</span>
                  <input type="number" dir="ltr" value={slPrice} onChange={e => setSlPrice(e.target.value)} placeholder="قیمت" className="w-full bg-transparent text-white text-[11px] font-mono outline-none px-1 py-0.5" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── FOOTER & SUBMIT BUTTON ── */}
      <div className="p-3 bg-[#131722]/80 border-t border-[#2a2e39]">
        <div className="flex justify-between items-center mb-2.5">
          <span className="text-[10px] text-gray-500">ارزش کل سفارش:</span>
          <span className="text-white font-mono font-bold text-sm">{((parseFloat(amount) || 0) * (parseInt(limitPrice) || safeCurrentPrice)).toLocaleString('fa-IR')} <span className="text-[9px] text-gray-500 font-sans">تومان</span></span>
        </div>
        
        <button onClick={execute} disabled={!parseFloat(amount)} className={`w-full py-3.5 rounded-xl text-sm font-black transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${orderSide === 'BUY' ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-900' : 'bg-red-500 hover:bg-red-400 text-white'}`}>
          {orderSide === 'BUY' ? 'خرید آبشده' : 'فروش آبشده'}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// INLINE: Mini P&L Chart (Canvas)
// ══════════════════════════════════════════════
function MiniPnlChart({ data }: { data: { time: string; pnl: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width = canvas.offsetWidth;
    const h = canvas.height = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);
    
    const values = data.map(d => d.pnl);
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const range = maxV - minV || 1;
    const isPositive = values[values.length - 1] >= 0;

    ctx.beginPath();
    data.forEach((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d.pnl - minV) / range) * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isPositive ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();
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
  const [userState, setUserState] = useState<UserState | null>(null);
  const [connection, setConnection] = useState<'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'>('CONNECTING');
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [activeTab, setActiveTab] = useState<string>('terminal'); // تب پیش‌فرض روی ترمینال
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('goldemy_is_logged_in') === 'true');
  const [userPhone, setUserPhone] = useState(() => localStorage.getItem('goldemy_user_phone') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('goldemy_auth_token') || '');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleLoginSuccess = (phone: string, token: string) => {
    setIsLoggedIn(true); setUserPhone(phone); setAuthToken(token);
    localStorage.setItem('goldemy_auth_token', token);
    addToast('ورود موفقیت‌آمیز بود.', 'success');
  };

  const connectWebSocket = () => {
    if (wsRef.current) wsRef.current.close();
    setConnection('CONNECTING');
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`);
    wsRef.current = ws;
    ws.onopen = () => { setConnection('CONNECTED'); if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current); };
    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        switch (msg.type) {
          case 'INIT': setTick(msg.data.tick); setOrderBook(msg.data.orderBook); setCandles(msg.data.candles); setUserState(msg.data.user); break;
          case 'TICK': setTick(msg.data.tick); setOrderBook(msg.data.orderBook); break;
          case 'USER_UPDATE': setUserState(msg.data); break;
          case 'NOTIFICATION': addToast(msg.data.message, msg.data.type); break;
        }
      } catch (e) {}
    };
    ws.onclose = () => { setConnection('DISCONNECTED'); reconnectTimeoutRef.current = setTimeout(() => connectWebSocket(), 4000); };
    ws.onerror = () => { setConnection('DISCONNECTED'); };
  };

  useEffect(() => { connectWebSocket(); return () => { if (wsRef.current) wsRef.current.close(); }; }, []);

  const sendAction = (a: Record<string, unknown>) => { if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(a)); else addToast('اتصال قطع است.', 'error'); };
  
  // ارسال قیمت به سمت سرور در payload
  const handlePlaceOrder = (type: OrderType, amount: number, price: number) => sendAction({ type: 'PLACE_ORDER', data: { type, amount, price } });
  
  const handleClosePosition = (id: string) => sendAction({ type: 'CLOSE_POSITION', data: { id } });

  const addToast = (message: string, type: 'success' | 'info' | 'error') => { const id = Math.random().toString(36).substr(2, 9); setToasts(p => [...p, { id, message, type }]); setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000); };
  const removeToast = (id: string) => setToasts(p => p.filter(t => t.id !== id));
  const fmt = (n: number, d = 0) => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(n) || 0);

  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain },
  ];

  if (!isLoggedIn) return <InlineLandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />;

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] font-sans flex flex-col select-none relative" dir="rtl">
      {/* ── TOP HEADER ── */}
      <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setIsDrawerOpen(true)} className="md:hidden p-1.5 text-gray-400 hover:text-[#ffd700] rounded-lg cursor-pointer"><Menu className="h-5 w-5" /></button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('terminal')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.2)]"><Coins className="h-4 w-4 text-white" /></div>
            <span className="text-lg font-extrabold text-white tracking-tight">Gold<span className="text-[#ffd700]">emy</span></span>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-5 text-xs bg-[#131722] border border-[#2a2e39] rounded-full py-1 px-5">
          {tick && (<>
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">مظنه:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(tick?.price)}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">تغییر:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(tick?.change || 0) >= 0 ? '+' : ''}{fmt(tick?.change)}</span></div>
          </>)}
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-[11px] font-bold">
            <Coins className="h-3.5 w-3.5" /><span className="font-mono text-white">{userState ? fmt(userState.rialBalance) : '---'}</span>
          </div>
          <div className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-mono font-bold ${connection === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
            {connection === 'CONNECTED' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span className="hidden sm:inline">{connection === 'CONNECTED' ? 'متصل' : 'قطع'}</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 pt-14">
        {/* ── SIDEBAR ── */}
        <aside className="hidden md:flex w-[220px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-14 bottom-0 flex-col z-40">
          <div className="py-4 px-3 space-y-1 flex-1">
            <div className="px-3 pb-3 mb-2 border-b border-[#2a2e39]/50 flex items-center justify-between">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Goldemy</span>
              <span className="flex items-center gap-1 text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold"><span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />LIVE</span>
            </div>
            {navItems.map(item => { const Icon = item.icon; const isActive = activeTab === item.id; return (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all text-right border cursor-pointer ${isActive ? 'bg-[#131722] border-amber-500/20 text-[#ffd700] font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-[#2a2e39]/30'}`}>
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#ffd700]' : ''}`} /><span>{item.label}</span>
              </button>
            ); })}
          </div>
          <div className="p-3 border-t border-[#2a2e39]">
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer"><LogOut className="h-4 w-4" /><span>خروج</span></button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 min-h-[calc(100vh-3.5rem)]">
          {/* ════ TERMINAL PAGE ════ */}
          {activeTab === 'terminal' && (
            <div className="space-y-4 h-full flex flex-col">
              <div className="flex flex-col lg:flex-row gap-4 items-stretch w-full h-[550px]">
                {/* Chart Area */}
                <div className="w-full lg:w-[65%] h-full bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden relative">
                   <InlineTradingView />
                </div>
                {/* Order Book */}
                <div className="w-full lg:w-[15%] h-full">
                  {orderBook && tick ? <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={setSelectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-full flex items-center justify-center">صبر کنید...</div>}
                </div>
                {/* Advanced Order Entry */}
                <div className="w-full lg:w-[20%] h-full">
                  {userState && tick ? <InlineOrderEntry currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance} onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-full flex items-center justify-center">صبر کنید...</div>}
                </div>
              </div>
              
              {/* Positions / History Container */}
              <div className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden mt-4 shadow-lg">
                <div className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-1 flex gap-4">
                   <button onClick={() => setBottomTab('positions')} className={`py-2.5 text-[11px] font-bold border-b-2 cursor-pointer ${bottomTab === 'positions' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent hover:text-white'}`}>موقعیت‌های باز</button>
                   <button onClick={() => setBottomTab('history')} className={`py-2.5 text-[11px] font-bold border-b-2 cursor-pointer ${bottomTab === 'history' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent hover:text-white'}`}>تاریخچه معاملات</button>
                </div>
                <div className="p-4 bg-[#131722]/40 min-h-[140px] max-h-[300px] overflow-y-auto">
                   {bottomTab === 'positions' && (userState?.positions.length ? 
                     <table className="w-full text-right text-xs text-gray-300">
                       <thead className="sticky top-0 bg-[#131722]/90 backdrop-blur-sm"><tr className="border-b border-[#2a2e39]"><th className="pb-2">نوع</th><th className="pb-2">حجم (گرم)</th><th className="pb-2">قیمت ورود</th><th className="pb-2">سود/زیان</th><th className="pb-2">عملیات</th></tr></thead>
                       <tbody>
                         {userState.positions.map(p => <tr key={p.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors"><td className="py-3"><span className={`px-2 py-1 rounded-md text-[10px] font-bold ${p.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{p.type==='BUY'?'خرید':'فروش'}</span></td><td className="py-3 font-mono text-white">{p.amount}</td><td className="py-3 font-mono">{fmt(p.entryPrice)}</td><td className={`py-3 font-mono font-bold ${(p.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(p.pnl)}</td><td><button onClick={()=>handleClosePosition(p.id)} className="bg-red-500/10 hover:bg-red-500 hover:text-white transition-colors text-red-400 px-3 py-1.5 rounded-md font-bold cursor-pointer text-[10px]">تسویه معامله</button></td></tr>)}
                       </tbody>
                     </table> 
                     : <div className="text-center text-gray-500 text-xs py-8">موقعیت بازی وجود ندارد</div>
                   )}
                   {bottomTab === 'history' && (userState?.completedTrades.length ? 
                     <table className="w-full text-right text-xs text-gray-300">
                       <thead className="sticky top-0 bg-[#131722]/90 backdrop-blur-sm"><tr className="border-b border-[#2a2e39]"><th className="pb-2">نوع</th><th className="pb-2">حجم</th><th className="pb-2">ورود</th><th className="pb-2">خروج</th><th className="pb-2">سود/زیان</th></tr></thead>
                       <tbody>
                         {userState.completedTrades.map(t => <tr key={t.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors"><td className="py-2.5"><span className={`px-2 py-1 rounded-md text-[10px] font-bold ${t.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{t.type==='BUY'?'خرید':'فروش'}</span></td><td className="py-2.5 font-mono">{t.amount}</td><td className="py-2.5 font-mono">{fmt(t.entryPrice)}</td><td className="py-2.5 font-mono">{fmt(t.exitPrice)}</td><td className={`py-2.5 font-mono font-bold ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(t.pnl)}</td></tr>)}
                       </tbody>
                     </table> 
                     : <div className="text-center text-gray-500 text-xs py-8">تاریخچه‌ای وجود ندارد</div>
                   )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && <div className="text-center py-10 text-gray-400 text-sm">داشبورد کاربری (طراحی شده)</div>}
          {activeTab === 'profile' && <div className="text-center py-10 text-gray-400 text-sm">پروفایل Trade DNA (آماده اتصال به بک‌اند)</div>}
        </main>
      </div>

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>{toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
            <div className={`p-4 rounded-xl flex items-center justify-between border-l-4 backdrop-blur-md shadow-2xl ${t.type === 'success' ? 'bg-emerald-900/90 border-emerald-500 text-emerald-100' : t.type === 'error' ? 'bg-red-900/90 border-red-500 text-red-100' : 'bg-amber-900/90 border-amber-500 text-amber-100'}`}>
              <span className="text-xs font-bold leading-relaxed">{t.message}</span>
              <button onClick={() => removeToast(t.id)} className="p-1 hover:bg-white/10 rounded cursor-pointer"><X className="h-4 w-4"/></button>
            </div>
          </motion.div>
        ))}</AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return <ErrorBoundary><MainApp /></ErrorBoundary>;
}