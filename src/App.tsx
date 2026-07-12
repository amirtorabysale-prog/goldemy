/**
 * Goldemy v2 — 100% Self-Contained Frontend (Bulletproof Version)
 * ZERO external component imports. All types + components inline.
 * Includes Ultimate Safe Data Parsing to prevent ANY .toFixed errors.
 */

import React, { useEffect, useState, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins, CheckCircle2, Info, X, Wifi, WifiOff, Activity, Home,
  Grid, Award, Settings, LogOut, Menu, Lock, Clock, PlayCircle,
  Crown, TrendingUp, ChevronLeft, User, Zap
} from 'lucide-react';

// ──────────────────────────────────────────────
// Backend URL
// ──────────────────────────────────────────────
const BACKEND_URL = '';

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
interface MarketTick { price: number; change: number; high: number; low: number; open: number; volume: number; timestamp: number; }
interface OrderBookEntry { price: number; amount?: number; volume?: number; }
interface OrderBook { bids: OrderBookEntry[]; asks: OrderBookEntry[]; }
interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number; }
interface Position { id: string; type: string; amount: number; entryPrice: number; pnl: number; }
interface CompletedTrade { id: string; type: string; amount: number; entryPrice: number; exitPrice: number; pnl: number; timestamp: number; }
interface UserState { rialBalance: number; goldBalance: number; positions: Position[]; orders: unknown[]; pnl: number; completedTrades: CompletedTrade[]; pnlHistory: { time: string; pnl: number }[]; }
interface ServerMessage { type: string; data: any; }
type OrderType = 'BUY' | 'SELL';
interface Toast { id: string; message: string; type: 'success' | 'info' | 'error'; }

const VIP_CLASSES = [
  { id: 1, category: 'تحلیل تکنیکال', title: 'خواندن نمودار شمعی بازار طلا', description: 'آشنایی با الگوهای شمعی ژاپنی...', lessons: 8, duration: '۲ ساعت', locked: false, level: 'مقدماتی', color: 'emerald' },
  { id: 2, category: 'فرمول‌های بازار', title: 'محاسبه حباب سکه و طلای آب‌شده', description: 'فرمول دقیق محاسبه حباب...', lessons: 5, duration: '۱.۵ ساعت', locked: false, level: 'مقدماتی', color: 'amber' },
  { id: 3, category: 'مدیریت ریسک', title: 'تعیین حجم معامله و حد ضرر', description: 'چگونه بدون به خطر انداختن کل سرمایه...', lessons: 6, duration: '۲ ساعت', locked: true, level: 'متوسط', color: 'blue' },
  { id: 4, category: 'روانشناسی معاملات', title: 'غلبه بر ترس و طمع در بازار طلا', description: 'شناسایی الگوهای روانی مخرب...', lessons: 7, duration: '۲.۵ ساعت', locked: true, level: 'پیشرفته', color: 'purple' },
  { id: 5, category: 'تحلیل بنیادی', title: 'تاثیر اونس جهانی و دلار بر طلای ایران', description: 'تحلیل زنجیره تاثیر بازارهای جهانی...', lessons: 4, duration: '۱.۵ ساعت', locked: true, level: 'VIP', color: 'amber' },
  { id: 6, category: 'استراتژی معاملاتی', title: 'ساخت سیستم معاملاتی شخصی', description: 'طراحی و تست استراتژی اختصاصی...', lessons: 10, duration: '۳ ساعت', locked: true, level: 'VIP', color: 'emerald' }
];

// ──────────────────────────────────────────────
// Error Boundary
// ──────────────────────────────────────────────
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
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="h-8 w-8 text-red-400" />
            </div>
            <h2 className="text-white font-bold mb-2 text-lg">ارتباط با سرور مختل شد</h2>
            <p className="text-gray-400 text-xs mb-6 leading-relaxed">اطلاعات ناقصی از سمت سرور دریافت شد که باعث توقف سیستم گردید. با پاکسازی حافظه مشکل برطرف می‌شود.</p>
            <div className="bg-black/30 p-3 rounded-lg mb-6 overflow-auto max-h-32 text-left border border-red-500/10" dir="ltr">
              <code className="text-[10px] text-red-300 break-words">{this.state.error?.toString()}</code>
            </div>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl text-sm transition-all cursor-pointer">
              پاکسازی حافظه و شروع مجدد
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ──────────────────────────────────────────────
// Components
// ──────────────────────────────────────────────
function InlineTradingView() {
  return (
    <iframe title="TradingView Chart" style={{ width: '100%', height: '100%', border: 'none' }} allowFullScreen
      src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview&symbol=OANDA:XAUUSD&interval=15&theme=dark&style=1&locale=fa_IR&toolbar_bg=%23131722&enable_publishing=false&hide_top_toolbar=false&hide_side_toolbar=false&allow_symbol_change=false&details=true&withdateranges=true"
    />
  );
}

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
      const res = await fetch(`${backendUrl}/api/auth/send-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone })
      });
      const text = await res.text();
      let data; try { data = JSON.parse(text); } catch(e) { data = { message: text }; }
      
      if (res.ok) { setStep('otp'); setError(''); } 
      else { setError(data.error || data.message || 'خطای اتصال به دیتابیس سرور'); }
    } catch (err: any) { setError('ارتباط با سرور برقرار نشد. اینترنت را بررسی کنید.'); } 
    finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 5) { setError('کد ۵ رقمی وارد کنید'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, code: otp })
      });
      const text = await res.text();
      let data; try { data = JSON.parse(text); } catch(e) { data = { message: text }; }
      
      if (res.ok && data.accessToken) {
        localStorage.setItem('goldemy_is_logged_in', 'true');
        localStorage.setItem('goldemy_user_phone', phone);
        localStorage.setItem('goldemy_auth_token', data.accessToken);
        onLoginSuccess(phone, data.accessToken);
      } else { setError(data.error || data.message || 'کد اشتباه یا منقضی شده است'); }
    } catch (err: any) { setError('ارتباط با سرور برقرار نشد.'); } 
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="text-center mb-10 max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_rgba(255,215,0,0.15)]">
            <Coins className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white mb-3">Gold<span className="text-[#ffd700]">emy</span></h1>
          <p className="text-sm text-gray-400 leading-relaxed">پلتفرم آموزش معاملات طلا با شبیه‌ساز حرفه‌ای بازار ایران</p>
        </div>

        <div className="w-full max-w-sm bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-2xl">
          {step === 'phone' ? (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-white text-center">ورود به حساب</h2>
              <div className="relative">
                <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} placeholder="09123456789" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none focus:border-amber-500/50 transition-all text-center" maxLength={11} />
              </div>
              <button onClick={handleSendOtp} disabled={loading || phone.length < 10} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-white font-bold py-3 rounded-xl text-sm transition-all disabled:opacity-40 cursor-pointer">
                {loading ? 'صبر کنید...' : 'ارسال کد تایید'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-white text-center">تایید کد</h2>
              <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-lg text-white font-mono placeholder:text-gray-600 focus:outline-none focus:border-amber-500/50 transition-all text-center tracking-[0.5em]" maxLength={5} />
              <button onClick={handleVerifyOtp} disabled={loading || otp.length !== 5} className="w-full bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-white font-bold py-3 rounded-xl text-sm transition-all disabled:opacity-40 cursor-pointer">
                {loading ? 'صبر کنید...' : 'تایید و ورود'}
              </button>
              <button onClick={() => { setStep('phone'); setOtp(''); setError(''); }} className="w-full text-xs text-gray-500 hover:text-gray-300 transition-colors cursor-pointer">تغییر شماره</button>
            </div>
          )}
          {error && <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 text-center leading-relaxed">{error}</div>}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// SAFE ORDER BOOK
// ──────────────────────────────────────────────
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
          // جادوی ایمن‌سازی اینجاست: اگر amount نبود، volume رو بگیر، اگر هیچکدوم نبود ۰ بذار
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

// ──────────────────────────────────────────────
// SAFE ORDER ENTRY
// ──────────────────────────────────────────────
function InlineOrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice }: {
  currentPrice: number; rialBalance: number; goldBalance: number; onPlaceOrder: (type: OrderType, amount: number, price: number) => void; selectedPrice: number | null;
}) {
  const [orderType, setOrderType] = useState<OrderType>('BUY');
  const [amount, setAmount] = useState('1');
  const safeCurrentPrice = Number(currentPrice || 1);
  const [price, setPrice] = useState(safeCurrentPrice.toString());

  useEffect(() => { if (!selectedPrice) setPrice(Number(currentPrice || 1).toString()); }, [currentPrice, selectedPrice]);
  useEffect(() => { if (selectedPrice) setPrice(Number(selectedPrice).toString()); }, [selectedPrice]);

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
          <div className="flex gap-1 mt-1.5">
            {[0.1, 0.5, 1, 5, 10].map(v => (
              <button key={v} onClick={() => setAmount(v.toString())} className="flex-1 bg-[#131722] border border-[#2a2e39] rounded py-1 text-[9px] text-gray-400 hover:text-white hover:border-amber-500/30 transition-all cursor-pointer">{v} گ</button>
            ))}
          </div>
        </div>
        <button onClick={() => setAmount(Number(orderType === 'BUY' ? maxBuy : maxSell).toFixed(1))} className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg py-1.5 text-[10px] text-gray-400 hover:text-white hover:border-amber-500/30 transition-all cursor-pointer">
          حداکثر ({Number(orderType === 'BUY' ? maxBuy : maxSell).toFixed(1)} گ)
        </button>
        <div className="bg-[#131722] rounded-lg p-2.5 border border-[#2a2e39]/60">
          <div className="flex justify-between text-[10px]">
            <span className="text-gray-500">ارزش معامله:</span>
            <span className="text-white font-mono font-bold">{((parseFloat(amount) || 0) * (parseInt(price) || 0)).toLocaleString('fa-IR')} ت</span>
          </div>
        </div>
      </div>
      <div className="p-3 pt-0">
        <button onClick={execute} disabled={!parseFloat(amount) || !parseInt(price)} className={`w-full py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${orderType === 'BUY' ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-red-500 hover:bg-red-400 text-white'}`}>
          {orderType === 'BUY' ? 'خرید طلا' : 'فروش طلا'}
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// MAIN APP COMPONENT
// ──────────────────────────────────────────────
function MainApp() {
  const [tick, setTick] = useState<MarketTick | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [connection, setConnection] = useState<'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'>('CONNECTING');
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [activeTab, setActiveTab] = useState<string>('terminal');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('goldemy_is_logged_in') === 'true');
  const [userPhone, setUserPhone] = useState(() => localStorage.getItem('goldemy_user_phone') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('goldemy_auth_token') || '');

  const handleLoginSuccess = (phone: string, token: string) => {
    setIsLoggedIn(true); setUserPhone(phone); setAuthToken(token);
    addToast('ورود شما با موفقیت انجام شد.', 'success');
  };

  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isProfileHovered, setIsProfileHovered] = useState(false);

  const formatPersian = (num: number, digits = 0) => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(num) || 0);
  const addToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };
  const removeToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));

  const connectWebSocket = () => {
    if (wsRef.current) wsRef.current.close();
    setConnection('CONNECTING');
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    connectTimeoutRef.current = setTimeout(() => { if (ws.readyState !== WebSocket.OPEN) setConnection('DISCONNECTED'); }, 3000);

    ws.onopen = () => {
      setConnection('CONNECTED');
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    };

    ws.onmessage = (event) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);
        switch (message.type) {
          case 'INIT':
            setTick(message.data.tick); setOrderBook(message.data.orderBook); setCandles(message.data.candles); setUserState(message.data.user);
            break;
          case 'TICK':
            setTick(message.data.tick); setOrderBook(message.data.orderBook);
            break;
          case 'USER_UPDATE':
            setUserState(message.data);
            break;
          case 'NOTIFICATION':
            addToast(message.data.message, message.data.type);
            break;
        }
      } catch (err) {}
    };

    ws.onclose = () => { setConnection('DISCONNECTED'); reconnectTimeoutRef.current = setTimeout(() => connectWebSocket(), 4000); };
    ws.onerror = () => { setConnection('DISCONNECTED'); };
  };

  useEffect(() => { connectWebSocket(); return () => { if (wsRef.current) wsRef.current.close(); }; }, []);

  useEffect(() => {
    if (connection === 'CONNECTED') return;
    let isSubscribed = true;
    const pollData = async () => {
      try { const res = await fetch(`${BACKEND_URL}/api/market-data`); if (!res.ok) return; const data = await res.json(); if (isSubscribed) { setTick(data.tick); setOrderBook(data.orderBook); setCandles(data.candles); } } catch (err) {}
    };
    pollData(); const interval = setInterval(pollData, 2000);
    return () => { isSubscribed = false; clearInterval(interval); };
  }, [connection]);

  const sendAction = async (action: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) { wsRef.current.send(JSON.stringify(action)); } 
    else { addToast('اتصال قطع است. لطفاً صبر کنید...', 'error'); }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">
        <InlineLandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] font-sans flex flex-col select-none relative" dir="rtl">
      {/* ── TOP HEADER ── */}
      <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setIsDrawerOpen(true)} className="md:hidden p-1.5 text-gray-400 hover:text-[#ffd700] rounded-lg transition-all cursor-pointer"><Menu className="h-5 w-5" /></button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.2)]"><Coins className="h-4 w-4 text-white" /></div>
            <span className="text-lg font-extrabold text-white tracking-tight">Gold<span className="text-[#ffd700]">emy</span></span>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-5 text-xs bg-[#131722] border border-[#2a2e39] rounded-full py-1 px-5">
          {tick && (
            <>
              <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">مظنه:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPersian(tick?.price || 0)}</span></div>
              <div className="h-3 w-px bg-[#2a2e39]" />
              <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">تغییر:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(tick?.change || 0) >= 0 ? '+' : ''}{formatPersian(tick?.change || 0)}</span></div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-[11px] font-bold">
            <Coins className="h-3.5 w-3.5" /><span className="font-mono text-white">{formatPersian(userState?.rialBalance || 0)}</span>
          </div>
          <div className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-mono font-bold ${connection === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
            {connection === 'CONNECTED' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}<span className="hidden sm:inline">{connection === 'CONNECTED' ? 'متصل' : 'قطع'}</span>
          </div>
          <button onClick={() => setActiveTab('profile')} className="flex items-center gap-1.5 p-1 rounded-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] transition-all cursor-pointer">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white text-xs font-bold">{userPhone.slice(-2)}</div>
          </button>
        </div>
      </header>

      <div className="flex flex-1 pt-14">
        {/* ── SIDEBAR ── */}
        <aside className="hidden md:flex w-[220px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-14 bottom-0 flex-col z-40">
          <div className="py-4 px-3 space-y-1 flex-1">
            {[{ id: 'dashboard', label: 'داشبورد', icon: Home }, { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid }, { id: 'vip-classes', label: 'کلاس‌های VIP', icon: Award }, { id: 'settings', label: 'تنظیمات', icon: Settings }].map((item) => (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all text-right border ${activeTab === item.id ? 'bg-[#131722] border-amber-500/20 text-[#ffd700] font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-[#2a2e39]/30'}`}>
                <item.icon className={`h-4 w-4 ${activeTab === item.id ? 'text-[#ffd700]' : ''}`} /><span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="p-3 border-t border-[#2a2e39]">
            <button onClick={() => { localStorage.clear(); setIsLoggedIn(false); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer">
              <LogOut className="h-4 w-4" /><span>خروج</span>
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 min-h-[calc(100vh-3.5rem)]">
          {activeTab === 'terminal' && (
            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row gap-4 items-start w-full">
                <div className="w-full lg:w-[70%] flex flex-col h-[500px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden">
                  <InlineTradingView />
                </div>
                <div className="w-full lg:w-[15%]">
                  {orderBook && tick ? <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={setSelectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">در حال دریافت...</div>}
                </div>
                <div className="w-full lg:w-[15%]">
                  {userState && tick ? <InlineOrderEntry currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance} onPlaceOrder={(type, amount, price) => sendAction({ type: 'PLACE_ORDER', data: { type, amount, price } })} selectedPrice={selectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">صبر کنید...</div>}
                </div>
              </div>

              <div className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden">
                <div className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-1 flex justify-between items-center select-none">
                  <div className="flex gap-4">
                    <button onClick={() => setBottomTab('positions')} className={`py-2.5 text-[11px] font-bold border-b-2 ${bottomTab === 'positions' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>موقعیت‌های باز ({(userState?.positions?.length || 0).toLocaleString('fa-IR')})</button>
                    <button onClick={() => setBottomTab('history')} className={`py-2.5 text-[11px] font-bold border-b-2 ${bottomTab === 'history' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>تاریخچه</button>
                  </div>
                </div>
                <div className="p-4 bg-[#131722]/40 min-h-[140px]">
                  {bottomTab === 'positions' ? (
                    !(userState?.positions?.length) ? <div className="py-8 text-center text-gray-500 text-xs">موقعیت باز وجود ندارد.</div> : (
                      <table className="w-full text-right text-xs">
                        <thead className="text-gray-400 border-b border-[#2a2e39]"><tr className="pb-2"><th className="pb-2">نوع</th><th className="pb-2">مقدار (گرم)</th><th className="pb-2">سود/زیان</th><th className="pb-2">عملیات</th></tr></thead>
                        <tbody className="font-mono">
                          {(userState?.positions || []).map(pos => (
                            <tr key={pos.id} className="border-b border-[#2a2e39]/30"><td className="py-2">{pos.type === 'BUY' ? 'خرید' : 'فروش'}</td><td className="py-2">{formatPersian(pos.amount, 2)}</td><td className={`py-2 ${(pos.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPersian(pos.pnl || 0)}</td><td><button onClick={() => sendAction({ type: 'CLOSE_POSITION', data: { id: pos.id } })} className="bg-red-500/10 text-red-400 text-[10px] px-2 py-1 rounded">تسویه</button></td></tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  ) : (
                    !(userState?.completedTrades?.length) ? <div className="py-8 text-center text-gray-500 text-xs">تاریخچه‌ای وجود ندارد.</div> : (
                      <table className="w-full text-right text-xs">
                        <thead className="text-gray-400 border-b border-[#2a2e39]"><tr className="pb-2"><th className="pb-2">نوع</th><th className="pb-2">مقدار</th><th className="pb-2">سود/زیان</th></tr></thead>
                        <tbody className="font-mono">
                          {(userState?.completedTrades || []).map((trade, i) => (
                            <tr key={i} className="border-b border-[#2a2e39]/30"><td className="py-2">{trade.type === 'BUY' ? 'خرید' : 'فروش'}</td><td className="py-2">{formatPersian(trade.amount, 2)}</td><td className={`py-2 ${(trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPersian(trade.pnl || 0)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'dashboard' && (
             <div className="space-y-6 max-w-4xl">
             <h2 className="text-lg font-bold text-white flex items-center gap-2"><Home className="h-5 w-5 text-[#ffd700]" /> داشبورد</h2>
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
               <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center"><p className="text-[10px] text-gray-500">ریال</p><p className="text-sm font-bold text-white font-mono">{formatPersian(userState?.rialBalance || 0)}</p></div>
               <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center"><p className="text-[10px] text-gray-500">طلا</p><p className="text-sm font-bold text-[#ffd700] font-mono">{formatPersian(userState?.goldBalance || 0, 2)}</p></div>
               <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center"><p className="text-[10px] text-gray-500">معاملات</p><p className="text-sm font-bold text-white font-mono">{(userState?.completedTrades?.length || 0)}</p></div>
               <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center"><p className="text-[10px] text-gray-500">سود/زیان</p><p className={`text-sm font-bold font-mono ${(userState?.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPersian(userState?.pnl || 0)}</p></div>
             </div>
           </div>
          )}

          {activeTab === 'profile' && (
             <div className="space-y-6 max-w-4xl">
               <h2 className="text-lg font-bold text-white flex items-center gap-2"><User className="h-5 w-5 text-[#ffd700]" /> پروفایل</h2>
               <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-6">
                 <p className="text-gray-400 text-sm mb-4">شماره موبایل: <span className="font-mono text-white">{userPhone}</span></p>
                 <button onClick={() => { sendAction({ type: 'RESET_ACCOUNT' }); addToast('حساب ریست شد.', 'info'); }} className="bg-[#131722] border border-[#2a2e39] text-gray-300 py-2 px-4 rounded-lg text-xs hover:text-white transition-all">ریست موجودی حساب (شروع مجدد)</button>
               </div>
             </div>
          )}
        </main>
      </div>

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div key={toast.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
              <div className={`p-3.5 rounded-xl flex items-center justify-between border-y border-l backdrop-blur-md ${toast.type === 'success' ? 'bg-emerald-900/90 border-emerald-500/30 border-r-4 border-r-emerald-500 text-emerald-100' : toast.type === 'error' ? 'bg-red-900/90 border-red-500/30 border-r-4 border-r-red-500 text-red-100' : 'bg-amber-900/90 border-amber-500/30 border-r-4 border-r-amber-500 text-amber-100'}`}>
                <span className="text-xs font-bold">{toast.message}</span>
                <button onClick={() => removeToast(toast.id)} className="p-1"><X className="h-3 w-3" /></button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}