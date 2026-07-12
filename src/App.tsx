/**
 * Goldemy v2 — 100% Self-Contained Frontend (Ultimate Bulletproof Edition)
 * Features: Trade DNA UI, Daily Quests, Error Boundary, Safe Data Parsing
 */

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins, CheckCircle2, Info, X, Wifi, WifiOff, Activity, Home, Grid, Award,
  Settings, LogOut, Menu, Lock, Clock, PlayCircle, Crown, TrendingUp,
  ChevronLeft, User, Zap, Bell, Shield, Eye, EyeOff, Target, BarChart3,
  BookOpen, Star, Trophy, ArrowUpRight, ArrowDownRight, RefreshCw, DollarSign, Gift,
  Brain, AlertTriangle, Flame, Bot // آیکون‌های جدید برای هوش مصنوعی و DNA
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
// ERROR BOUNDARY (ضد صفحه سیاه)
// ══════════════════════════════════════════════
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0f14] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="bg-[#1e222d] border border-red-500/30 p-6 rounded-2xl max-w-md shadow-2xl">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4"><X className="h-8 w-8 text-red-400" /></div>
            <h2 className="text-white font-bold mb-2 text-lg">ارتباط با سرور مختل شد</h2>
            <p className="text-gray-400 text-xs mb-6 leading-relaxed">اطلاعات ناقصی از سمت سرور دریافت شد. با پاکسازی حافظه مشکل برطرف می‌شود.</p>
            <div className="bg-black/30 p-3 rounded-lg mb-6 overflow-auto max-h-32 text-left border border-red-500/10" dir="ltr">
              <code className="text-[10px] text-red-300 break-words">{this.state.error?.toString()}</code>
            </div>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl text-sm transition-all cursor-pointer">پاکسازی حافظه و شروع مجدد</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ══════════════════════════════════════════════
// MOCK DATA (VIP & News)
// ══════════════════════════════════════════════
const VIP_CLASSES = [
  { id: 1, category: 'تحلیل تکنیکال', title: 'خواندن نمودار شمعی بازار طلا', description: 'آشنایی با الگوهای شمعی ژاپنی...', lessons: 8, duration: '۲ ساعت', locked: false, level: 'مقدماتی', color: 'emerald', progress: 100, lessonList: ['آشنایی با نمودار شمعی', 'آزمون پایانی'] },
  { id: 2, category: 'فرمول‌های بازار', title: 'محاسبه حباب سکه و طلای آب‌شده', description: 'فرمول دقیق محاسبه حباب...', lessons: 5, duration: '۱.۵ ساعت', locked: false, level: 'مقدماتی', color: 'amber', progress: 60, lessonList: ['اونس چیست؟', 'تمرین عملی'] },
  { id: 3, category: 'مدیریت ریسک', title: 'تعیین حجم معامله و حد ضرر', description: 'چگونه بدون به خطر انداختن کل سرمایه...', lessons: 6, duration: '۲ ساعت', locked: true, level: 'متوسط', color: 'blue', progress: 0, lessonList: [] }
];

const MARKET_NEWS = [
  { id: 1, title: 'اونس جهانی به بالاترین مقدار خود رسید', time: '۲ ساعت پیش', type: 'up' },
  { id: 2, title: 'تثبیت قیمت دلار در بازار آزاد', time: '۴ ساعت پیش', type: 'neutral' }
];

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
      } else { setError(data.error || data.message || 'کد اشتباه یا منقضی شده'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0d0f14]">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="text-center mb-10 max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_rgba(255,215,0,0.15)]"><Coins className="h-8 w-8 text-white" /></div>
          <h1 className="text-3xl font-black text-white mb-3">Gold<span className="text-[#ffd700]">emy</span></h1>
          <p className="text-sm text-gray-400 leading-relaxed">پلتفرم آموزش معاملات طلا با شبیه‌ساز حرفه‌ای بازار ایران</p>
        </div>
        <div className="w-full max-w-sm bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-2xl">
          {step === 'phone' ? (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-white text-center">ورود به حساب</h2>
              <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} placeholder="09123456789"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white font-mono text-center" maxLength={11} />
              <button onClick={handleSendOtp} disabled={loading || phone.length < 10} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 text-white font-bold py-3 rounded-xl text-sm transition-all disabled:opacity-40 cursor-pointer">
                {loading ? '...' : 'ارسال کد تایید'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-white text-center">تایید کد</h2>
              <p className="text-[11px] text-gray-400 text-center" dir="ltr">کد ارسال شده به {phone}</p>
              <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-lg text-white font-mono text-center tracking-[0.5em]" maxLength={5} />
              <button onClick={handleVerifyOtp} disabled={loading || otp.length !== 5} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 text-white font-bold py-3 rounded-xl text-sm transition-all disabled:opacity-40 cursor-pointer">
                {loading ? '...' : 'تایید و ورود'}
              </button>
              <button onClick={() => { setStep('phone'); setOtp(''); setError(''); }} className="w-full text-xs text-gray-500 cursor-pointer">تغییر شماره</button>
            </div>
          )}
          {error && <p className="text-xs text-red-400 text-center mt-3">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// INLINE: Order Book (SAFE PARSING)
// ══════════════════════════════════════════════
function InlineOrderBook({ orderBook, tick, onPriceSelect }: { orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void }) {
  const tickChange = Number(tick?.change || 0);
  const tickPrice = Number(tick?.price || 0);

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden h-[500px] flex flex-col">
      <div className="border-b border-[#2a2e39] bg-[#1e222d] px-3 py-2 flex items-center justify-between">
        <span className="text-[10px] font-bold text-gray-400">دفتر سفارشات</span>
        <span className={`text-[10px] font-mono font-bold ${tickChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {tickChange >= 0 ? '▲' : '▼'} {Math.abs(tickChange).toLocaleString('fa-IR')}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 text-[10px] font-mono">
        {[...(orderBook?.asks || [])].reverse().map((a, i) => {
          // ایمنی کامل در برابر خطای toFixed
          const amt = Number(a.amount ?? a.volume ?? 0);
          const prc = Number(a.price ?? 0);
          return (
            <div key={`a-${i}`} className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 cursor-pointer relative" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-red-500/5 rounded" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, marginLeft: 'auto', right: 0 }} />
              <span className="text-red-400 relative z-10">{amt.toFixed(1)} گ</span>
              <span className="text-gray-300 relative z-10">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
        <div className="text-center py-1.5 border-y border-[#2a2e39] my-1">
          <span className="text-white font-bold text-xs">{tickPrice.toLocaleString('fa-IR')}</span>
          <span className="text-gray-500 text-[9px] mr-1">تومان</span>
        </div>
        {(orderBook?.bids || []).map((b, i) => {
          const amt = Number(b.amount ?? b.volume ?? 0);
          const prc = Number(b.price ?? 0);
          return (
            <div key={`b-${i}`} className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 cursor-pointer relative" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-emerald-500/5 rounded" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, marginLeft: 'auto', right: 0 }} />
              <span className="text-emerald-400 relative z-10">{amt.toFixed(1)} گ</span>
              <span className="text-gray-300 relative z-10">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// INLINE: Order Entry (SAFE PARSING)
// ══════════════════════════════════════════════
function InlineOrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice }: {
  currentPrice: number; rialBalance: number; goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, price: number) => void; selectedPrice: number | null;
}) {
  const safeCurrentPrice = Number(currentPrice || 1);
  const [orderType, setOrderType] = useState<OrderType>('BUY');
  const [amount, setAmount] = useState('1');
  const [price, setPrice] = useState(safeCurrentPrice.toString());
  
  useEffect(() => { if (!selectedPrice) setPrice(safeCurrentPrice.toString()); }, [safeCurrentPrice, selectedPrice]);
  useEffect(() => { if (selectedPrice) setPrice(selectedPrice.toString()); }, [selectedPrice]);
  
  const maxBuy = Math.floor(Number(rialBalance || 0) / safeCurrentPrice * 10) / 10;
  const maxSell = Number(goldBalance || 0);
  const execute = () => { const amt = parseFloat(amount); const prc = parseInt(price); if (!amt || amt <= 0 || !prc) return; onPlaceOrder(orderType, amt, prc); };

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl h-[500px] flex flex-col overflow-hidden">
      <div className="border-b border-[#2a2e39] px-3 py-2"><span className="text-[10px] font-bold text-gray-400">ثبت سفارش</span></div>
      <div className="flex m-3 rounded-xl overflow-hidden border border-[#2a2e39]">
        <button onClick={() => setOrderType('BUY')} className={`flex-1 py-2.5 text-[11px] font-bold transition-all cursor-pointer ${orderType === 'BUY' ? 'bg-emerald-500 text-white' : 'bg-[#131722] text-gray-400 hover:text-white'}`}>خرید</button>
        <button onClick={() => setOrderType('SELL')} className={`flex-1 py-2.5 text-[11px] font-bold transition-all cursor-pointer ${orderType === 'SELL' ? 'bg-red-500 text-white' : 'bg-[#131722] text-gray-400 hover:text-white'}`}>فروش</button>
      </div>
      <div className="flex-1 px-3 space-y-3">
        <div>
          <label className="text-[10px] text-gray-500 block mb-1">قیمت (تومان/گرم)</label>
          <input dir="ltr" type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500/50" />
        </div>
        <div>
          <label className="text-[10px] text-gray-500 block mb-1">مقدار (گرم)</label>
          <input dir="ltr" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500/50" step="0.1" min="0.1" />
        </div>
        <button onClick={() => setAmount(Number(orderType === 'BUY' ? maxBuy : maxSell).toFixed(1))} className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg py-1.5 text-[10px] text-gray-400 hover:text-white hover:border-amber-500/30 transition-all cursor-pointer">
          حداکثر ({Number(orderType === 'BUY' ? maxBuy : maxSell).toFixed(1)} گ)
        </button>
        <div className="bg-[#131722] rounded-lg p-2.5 border border-[#2a2e39]/60">
          <div className="flex justify-between text-[10px]">
            <span className="text-gray-500">مجموع:</span>
            <span className="text-white font-mono font-bold">{((parseFloat(amount) || 0) * (parseInt(price) || 0)).toLocaleString('fa-IR')} ت</span>
          </div>
        </div>
      </div>
      <div className="p-3 border-t border-[#2a2e39]">
        <button onClick={execute} disabled={!parseFloat(amount) || !parseInt(price)}
          className={`w-full py-3 rounded-xl text-xs font-black transition-all disabled:opacity-30 cursor-pointer ${orderType === 'BUY' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
          {orderType === 'BUY' ? 'خرید' : 'فروش'}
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
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('goldemy_is_logged_in') === 'true');
  const [userPhone, setUserPhone] = useState(() => localStorage.getItem('goldemy_user_phone') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('goldemy_auth_token') || '');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const [selectedVipClass, setSelectedVipClass] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isProfileHovered, setIsProfileHovered] = useState(false);

  // --- MOCK TRADE DNA DATA ---
  // در آینده این دیتا از بک‌اند خوانده می‌شود
  const mockTradeDNA = {
    winRate: 45,
    revengeTrades: 2,
    fomoTrades: 1,
    avgRR: 1.2,
    aiAnalysis: "پسر جان، وین‌ریت تو ۴۵ درصده که یعنی بیشتر داری ضرر می‌دی! اما مشکل اصلیت اون ۲ تا معامله انتقام‌جویانه‌ست که بعد از استاپ خوردن باز کردی. احساساتت رو کنترل کن و به حد ضرر احترام بذار. بازار همیشه هست."
  };

  const handleLoginSuccess = (phone: string, token: string) => {
    setIsLoggedIn(true); setUserPhone(phone); setAuthToken(token);
    localStorage.setItem('goldemy_auth_token', token);
    addToast('ورود شما با موفقیت انجام شد.', 'success');
  };

  const connectWebSocket = () => {
    if (wsRef.current) wsRef.current.close();
    setConnection('CONNECTING');
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`);
    wsRef.current = ws;
    if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    connectTimeoutRef.current = setTimeout(() => { if (ws.readyState !== WebSocket.OPEN) setConnection('DISCONNECTED'); }, 3000);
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
  const handlePlaceOrder = (type: OrderType, amount: number, price: number) => sendAction({ type: 'PLACE_ORDER', data: { type, amount, price } });
  const handleClosePosition = (id: string) => sendAction({ type: 'CLOSE_POSITION', data: { id } });
  const handleResetAccount = () => sendAction({ type: 'RESET_ACCOUNT' });
  const handleDeposit = (amount: number) => sendAction({ type: 'DEPOSIT', data: { amount } });

  const addToast = (message: string, type: 'success' | 'info' | 'error') => { const id = Math.random().toString(36).substr(2, 9); setToasts(p => [...p, { id, message, type }]); setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000); };
  const removeToast = (id: string) => setToasts(p => p.filter(t => t.id !== id));
  const fmt = (n: number, d = 0) => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(n) || 0);

  const totalPnl = useMemo(() => userState?.completedTrades.reduce((s, t) => s + (t.pnl || 0), 0) || 0, [userState]);
  const winRate = useMemo(() => { if (!userState || userState.completedTrades.length === 0) return 0; const wins = userState.completedTrades.filter(t => (t.pnl || 0) > 0).length; return Math.round((wins / userState.completedTrades.length) * 100); }, [userState]);
  const totalTrades = userState?.completedTrades.length || 0;
  const openPnl = useMemo(() => userState?.positions.reduce((s, p) => s + (p.pnl || 0), 0) || 0, [userState]);

  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'vip-classes', label: 'کلاس‌های VIP', icon: Award },
    { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain }, // اضافه شدن منوی DNA
    { id: 'settings', label: 'تنظیمات', icon: Settings },
  ];

  const doLogout = () => { localStorage.removeItem('goldemy_is_logged_in'); setIsLoggedIn(false); };

  if (!isLoggedIn) return <InlineLandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />;

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] font-sans flex flex-col select-none relative" dir="rtl">
      {/* ── TOP HEADER ── */}
      <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setIsDrawerOpen(true)} className="md:hidden p-1.5 text-gray-400 hover:text-[#ffd700] rounded-lg transition-all cursor-pointer"><Menu className="h-5 w-5" /></button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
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
          <div className="relative" onMouseEnter={() => setIsProfileHovered(true)} onMouseLeave={() => setIsProfileHovered(false)}>
            <button onClick={() => setActiveTab('profile')} className="flex items-center gap-1.5 p-1 rounded-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] transition-all cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white text-xs font-bold">{userPhone ? userPhone.slice(-2) : 'GU'}</div>
            </button>
            <AnimatePresence>{isProfileHovered && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="absolute left-0 top-full mt-2 w-56 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 shadow-2xl z-50 text-right">
                <div className="border-b border-[#2a2e39] pb-3 mb-3">
                  <p className="text-xs font-bold text-white">پروفایل کاربری</p>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono" dir="ltr">{userPhone}</p>
                </div>
                <button onClick={() => { setActiveTab('profile'); setIsProfileHovered(false); }} className="w-full bg-gradient-to-r from-[#ffd700] to-[#b8860b] text-[#131722] font-black py-2 rounded-lg text-xs cursor-pointer">آنالیز Trade DNA</button>
              </motion.div>
            )}</AnimatePresence>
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
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all text-right border ${isActive ? 'bg-[#131722] border-amber-500/20 text-[#ffd700] font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-[#2a2e39]/30'}`}>
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#ffd700]' : ''}`} /><span>{item.label}</span>{isActive && <span className="mr-auto w-1 h-1 rounded-full bg-amber-500" />}
              </button>
            ); })}
          </div>
          <div className="p-3 border-t border-[#2a2e39]">
            <button onClick={doLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer"><LogOut className="h-4 w-4" /><span>خروج</span></button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 min-h-[calc(100vh-3.5rem)]">

          {/* ═══════════════════════════════════
              DASHBOARD PAGE
          ═══════════════════════════════════ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              {/* Daily Quest (مأموریت روزانه) */}
              <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-500/20 p-3 rounded-xl"><Target className="h-6 w-6 text-blue-400"/></div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">مأموریت امروز (Daily Quest) <Flame className="h-4 w-4 text-orange-400"/></h3>
                    <p className="text-xs text-gray-400 mt-1">یک معامله مجازی با رعایت حد ضرر ثبت کن و حداقل ۵ دقیقه باز نگه دار.</p>
                  </div>
                </div>
                <button onClick={() => setActiveTab('terminal')} className="bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-2.5 px-6 rounded-xl transition-all cursor-pointer shrink-0">
                  شروع مأموریت
                </button>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 hover:border-emerald-500/20 transition-all group">
                  <div className="flex items-center justify-between mb-2">
                    <DollarSign className="h-4 w-4 text-emerald-400" />
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${totalPnl >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {totalPnl >= 0 ? <ArrowUpRight className="h-3 w-3 inline" /> : <ArrowDownRight className="h-3 w-3 inline" />}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500">موجودی ریالی</p>
                  <p className="text-base font-bold text-white font-mono mt-0.5">{userState ? fmt(userState.rialBalance) : '---'}</p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 hover:border-amber-500/20 transition-all">
                  <div className="flex items-center justify-between mb-2"><Coins className="h-4 w-4 text-[#ffd700]" /></div>
                  <p className="text-[10px] text-gray-500">موجودی طلایی</p>
                  <p className="text-base font-bold text-[#ffd700] font-mono mt-0.5">{userState ? fmt(userState.goldBalance, 2) : '---'} گ</p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 hover:border-blue-500/20 transition-all">
                  <div className="flex items-center justify-between mb-2"><BarChart3 className="h-4 w-4 text-blue-400" /></div>
                  <p className="text-[10px] text-gray-500">تعداد معاملات</p>
                  <p className="text-base font-bold text-white font-mono mt-0.5">{totalTrades.toLocaleString('fa-IR')}</p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 hover:border-purple-500/20 transition-all">
                  <div className="flex items-center justify-between mb-2"><Target className="h-4 w-4 text-purple-400" /></div>
                  <p className="text-[10px] text-gray-500">نرخ برد</p>
                  <p className="text-base font-bold text-white font-mono mt-0.5">%{winRate.toLocaleString('fa-IR')}</p>
                </div>
              </div>

              {/* P&L + Live Market */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden">
                  <div className="border-b border-[#2a2e39] px-4 py-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-400 flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5 text-[#ffd700]" /> نمودار عملکرد</h3>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${totalPnl >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {totalPnl >= 0 ? '+' : ''}{fmt(totalPnl)} تومان
                    </span>
                  </div>
                  <div className="h-[180px] p-2">
                    {userState && userState.pnlHistory.length > 1 ? <MiniPnlChart data={userState.pnlHistory} /> : <div className="h-full flex items-center justify-center text-gray-500 text-xs">چند معامله انجام دهید...</div>}
                  </div>
                </div>

                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden">
                  <div className="border-b border-[#2a2e39] px-4 py-3"><h3 className="text-xs font-bold text-gray-400 flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-emerald-400" /> بازار زنده</h3></div>
                  <div className="p-4 space-y-3">
                    {tick ? (
                      <>
                        <div className="text-center">
                          <p className="text-2xl font-black font-mono text-white">{fmt(tick.price)}</p>
                          <p className="text-[10px] text-gray-500">تومان هر گرم آب‌شده</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-4">
                          <div className="bg-[#131722] rounded-lg p-2.5 text-center"><p className="text-[9px] text-gray-500">بالاترین</p><p className="text-xs font-bold text-emerald-400 font-mono">{fmt(tick.high)}</p></div>
                          <div className="bg-[#131722] rounded-lg p-2.5 text-center"><p className="text-[9px] text-gray-500">پایین‌ترین</p><p className="text-xs font-bold text-red-400 font-mono">{fmt(tick.low)}</p></div>
                        </div>
                      </>
                    ) : (<div className="text-center py-6 text-gray-500 text-xs">در حال دریافت...</div>)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════
              TRADE DNA (PROFILE) PAGE
          ═══════════════════════════════════ */}
          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-5xl">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2"><Brain className="h-5 w-5 text-[#ffd700]" /> ترید دی‌ان‌ای (Trade DNA)</h2>
                <p className="text-xs text-gray-400 mt-1">اثر انگشت روانی و تکنیکال شما در بازار طلا که توسط هوش مصنوعی تحلیل می‌شود.</p>
              </div>

              {/* AI Advice Card */}
              <div className="bg-gradient-to-r from-amber-500/10 to-[#1e222d] border border-amber-500/30 rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute -left-4 -bottom-4 opacity-10"><Bot className="w-32 h-32 text-amber-500" /></div>
                <div className="relative z-10 flex gap-4 items-start">
                  <div className="bg-amber-500/20 p-3 rounded-full shrink-0"><Bot className="h-6 w-6 text-amber-400" /></div>
                  <div>
                    <h3 className="text-sm font-bold text-white mb-2">تحلیلگر هوشمند (حاج مرتضی)</h3>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">"{mockTradeDNA.aiAnalysis}"</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Technical DNA */}
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-5 space-y-5">
                  <h3 className="text-sm font-bold text-white border-b border-[#2a2e39] pb-3 flex items-center gap-2"><Activity className="h-4 w-4 text-emerald-400"/> ژن تکنیکال</h3>
                  
                  <div>
                    <div className="flex justify-between text-xs mb-1.5"><span className="text-gray-400">نرخ برد (Win Rate)</span><span className="text-white font-bold">{mockTradeDNA.winRate}%</span></div>
                    <div className="h-2.5 bg-[#131722] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${mockTradeDNA.winRate >= 50 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${mockTradeDNA.winRate}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-[#131722] p-3 rounded-lg border border-[#2a2e39]/50">
                    <div>
                      <p className="text-xs font-bold text-white">میانگین ریسک به ریوارد</p>
                      <p className="text-[10px] text-gray-500">نسبت سود به ضرر در هر معامله</p>
                    </div>
                    <span className="text-lg font-mono font-bold text-[#ffd700]">{mockTradeDNA.avgRR}</span>
                  </div>
                </div>

                {/* Behavioral DNA */}
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-5 space-y-5">
                  <h3 className="text-sm font-bold text-white border-b border-[#2a2e39] pb-3 flex items-center gap-2"><Brain className="h-4 w-4 text-purple-400"/> ژن رفتاری و روانی</h3>
                  
                  <div className={`flex items-center justify-between p-3 rounded-lg border ${mockTradeDNA.revengeTrades > 0 ? 'bg-red-500/10 border-red-500/20' : 'bg-[#131722] border-[#2a2e39]/50'}`}>
                    <div>
                      <p className={`text-xs font-bold flex items-center gap-1.5 ${mockTradeDNA.revengeTrades > 0 ? 'text-red-400' : 'text-white'}`}>
                        {mockTradeDNA.revengeTrades > 0 && <AlertTriangle className="h-3.5 w-3.5" />} معاملات انتقام‌جویانه
                      </p>
                      <p className="text-[10px] text-gray-500">ورود سریع به بازار بعد از ضرر</p>
                    </div>
                    <span className={`text-lg font-mono font-bold ${mockTradeDNA.revengeTrades > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{mockTradeDNA.revengeTrades}</span>
                  </div>

                  <div className="flex items-center justify-between bg-[#131722] p-3 rounded-lg border border-[#2a2e39]/50">
                    <div>
                      <p className="text-xs font-bold text-white">معاملات از روی ترس (FOMO)</p>
                      <p className="text-[10px] text-gray-500">خرید هیجانی در سقف قیمت</p>
                    </div>
                    <span className="text-lg font-mono font-bold text-amber-400">{mockTradeDNA.fomoTrades}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════
              TERMINAL, VIP CLASSES, SETTINGS
          ═══════════════════════════════════ */}
          {activeTab === 'terminal' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2"><Activity className="h-4 w-4 text-[#ffd700]" /> ترمینال معاملاتی</h2>
              </div>
              <div className="flex flex-col lg:flex-row gap-4 items-start w-full">
                <div className="w-full lg:w-[70%] h-[500px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden relative">
                   <InlineTradingView />
                </div>
                <div className="w-full lg:w-[15%]">
                  {orderBook && tick ? <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={setSelectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">در حال دریافت...</div>}
                </div>
                <div className="w-full lg:w-[15%]">
                  {userState && tick ? <InlineOrderEntry currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance} onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">صبر کنید...</div>}
                </div>
              </div>
              
              {/* Positions/History Container */}
              <div className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden mt-4">
                <div className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-1 flex gap-4">
                   <button onClick={() => setBottomTab('positions')} className={`py-2.5 text-[11px] font-bold border-b-2 ${bottomTab === 'positions' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>موقعیت‌های باز</button>
                   <button onClick={() => setBottomTab('history')} className={`py-2.5 text-[11px] font-bold border-b-2 ${bottomTab === 'history' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>تاریخچه</button>
                </div>
                <div className="p-4 bg-[#131722]/40 min-h-[140px]">
                   {bottomTab === 'positions' && (userState?.positions.length ? 
                     <table className="w-full text-right text-xs text-gray-300"><thead><tr className="border-b border-[#2a2e39]"><th className="pb-2">نوع</th><th className="pb-2">حجم</th><th className="pb-2">سود/زیان</th><th className="pb-2">عملیات</th></tr></thead><tbody>
                       {userState.positions.map(p => <tr key={p.id} className="border-b border-[#2a2e39]/30"><td className="py-2">{p.type==='BUY'?'خرید':'فروش'}</td><td className="py-2">{p.amount}گ</td><td className={`py-2 ${(p.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(p.pnl)}</td><td><button onClick={()=>handleClosePosition(p.id)} className="bg-red-500/20 text-red-400 px-2 py-1 rounded">تسویه</button></td></tr>)}
                     </tbody></table> 
                     : <div className="text-center text-gray-500 text-xs">موقعیتی وجود ندارد</div>
                   )}
                   {bottomTab === 'history' && (userState?.completedTrades.length ? 
                     <table className="w-full text-right text-xs text-gray-300"><thead><tr className="border-b border-[#2a2e39]"><th className="pb-2">نوع</th><th className="pb-2">حجم</th><th className="pb-2">ورود</th><th className="pb-2">سود/زیان</th></tr></thead><tbody>
                       {userState.completedTrades.map(t => <tr key={t.id} className="border-b border-[#2a2e39]/30"><td className="py-2">{t.type==='BUY'?'خرید':'فروش'}</td><td className="py-2">{t.amount}گ</td><td className="py-2">{fmt(t.entryPrice)}</td><td className={`py-2 ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(t.pnl)}</td></tr>)}
                     </tbody></table> 
                     : <div className="text-center text-gray-500 text-xs">تاریخچه‌ای وجود ندارد</div>
                   )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vip-classes' && <div className="text-center py-10 text-gray-400 text-sm">بخش کلاس‌های VIP (طراحی شده و آماده اتصال به محتوا)</div>}
          {activeTab === 'settings' && <div className="text-center py-10 text-gray-400 text-sm">بخش تنظیمات</div>}

        </main>
      </div>

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>{toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
            <div className={`p-3.5 rounded-xl flex gap-3 items-start border-l-4 backdrop-blur-md ${t.type === 'success' ? 'bg-emerald-900/90 border-emerald-500 text-emerald-100' : t.type === 'error' ? 'bg-red-900/90 border-red-500 text-red-100' : 'bg-amber-900/90 border-amber-500 text-amber-100'}`}>
              <span className="text-xs font-bold leading-relaxed">{t.message}</span>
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