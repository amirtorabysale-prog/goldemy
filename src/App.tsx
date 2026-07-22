/**
 * Goldemy v2 — Enterprise Frontend (Phase 2 & Audio Enabled)
 * 100% REAL APIs. No Mocks. Real AI Fetch. Real WebSocket Auth.
 * 🚀 ORACLE MODE ENABLED: Zero-latency price sync with TradingView
 * 🔊 AUDIO ENGINE INTEGRATED
 */

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins, CheckCircle2, Info, X, Wifi, WifiOff, Activity, Home, Grid, Award,
  Settings, LogOut, Menu, Lock, Clock, PlayCircle, Crown, TrendingUp,
  ChevronLeft, User, Zap, Bell, Shield, Eye, Target, BarChart3,
  BookOpen, Star, Trophy, ArrowUpRight, ArrowDownRight, RefreshCw, DollarSign, Gift,
  MessageCircle, Send, Brain, Flame, Bot, Volume2, VolumeX
} from 'lucide-react';

// ══════════════════════════════════════════════
// Types & Mock Data
// ══════════════════════════════════════════════
interface MarketTick { 
  price: number; 
  change: number; 
  high: number; 
  low: number; 
  open: number; 
  volume: number; 
  timestamp: number; 
  globalGoldSpot?: number; 
  usdIrtPrice?: number;   
}
interface OrderBookEntry { price: number; amount?: number; volume?: number; }
interface OrderBook { bids: OrderBookEntry[]; asks: OrderBookEntry[]; }
interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number; }
interface Position { id: string; type: string; amount: number; entryPrice: number; pnl: number; }
interface CompletedTrade { id: string; type: string; amount: number; entryPrice: number; exitPrice: number; pnl: number; timestamp: number; }
interface TradingDNA { level: string; daysActive: number; totalTrades: number; winRate: number; totalPnl: number; greedLevel: number; fearLevel: number; disciplineScore: number; dominantTrait: string; aiAnalysis: string; fomoTrades: number; revengeTrades: number; }
interface UserState { rialBalance: number; goldBalance: number; positions: Position[]; orders: unknown[]; pnl: number; completedTrades: CompletedTrade[]; pnlHistory: { time: string; pnl: number }[]; tradingDNA?: TradingDNA; }
interface ServerMessage { type: string; data: any; }
type OrderType = 'BUY' | 'SELL';

const BACKEND_URL = '';
interface Toast { id: string; message: string; type: 'success' | 'info' | 'error'; }
interface AiChatMessage { id: string; role: 'user' | 'mentor'; content: string; visualBlocks?: { icon: string; title: string; content: string }[]; psychMetrics?: { emotion: string; score: number; advice: string }; timestamp: number; }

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
        onLoginSuccess(phone, data.accessToken);
      } else { setError(data.error || data.message || 'کد اشتباه است'); }
    } catch { setError('خطا در ارتباط با سرور'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0d0f14] p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-amber-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="w-full max-w-sm bg-[#1e222d]/80 backdrop-blur-xl border border-[#2a2e39] rounded-2xl p-6 shadow-2xl text-center relative z-10">
        <div className="relative mx-auto mb-6 w-16 h-16 flex items-center justify-center bg-gradient-to-br from-amber-400 to-amber-700 rounded-2xl shadow-[0_0_30px_rgba(255,215,0,0.3)]">
           <Coins className="h-8 w-8 text-slate-900" />
        </div>
        <h1 className="text-2xl font-black text-white mb-6">ورود به گلدِمی <span className="text-xs align-top text-amber-400">فاز ۲</span></h1>
        {step === 'phone' ? (
          <div className="space-y-4">
            <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="09123456789" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-white text-center font-mono outline-none focus:border-amber-500/50 transition-colors" maxLength={11} />
            <button onClick={handleSendOtp} disabled={phone.length < 10 || loading} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-xl disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-amber-500/20">{loading ? 'در حال ارسال...' : 'ارسال کد'}</button>
          </div>
        ) : (
          <div className="space-y-4">
            <input type="text" dir="ltr" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="12345" className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-white text-center font-mono tracking-widest outline-none focus:border-amber-500/50 transition-colors" maxLength={5} />
            <button onClick={handleVerifyOtp} disabled={otp.length !== 5 || loading} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-xl disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-amber-500/20">{loading ? 'در حال بررسی...' : 'تایید و ورود'}</button>
            <button onClick={() => { setStep('phone'); setOtp(''); setError(''); }} className="w-full text-xs text-gray-500 hover:text-white cursor-pointer transition-colors">تغییر شماره</button>
          </div>
        )}
        {error && <p className="text-xs text-red-400 text-center mt-4 bg-red-500/10 py-2 rounded-lg">{error}</p>}
      </div>
    </div>
  );
}

function InlineOrderBook({ orderBook, tick, onPriceSelect }: { orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void }) {
  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden h-[550px] flex flex-col shadow-lg shadow-black/20">
      <div className="border-b border-[#2a2e39] px-3 py-2.5 flex justify-between bg-[#131722]/80 backdrop-blur-sm">
        <span className="text-[10px] font-bold text-gray-400">دفتر سفارشات</span>
        <span className={`text-[10px] font-mono font-bold ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.change >= 0 ? '▲' : '▼'} {Math.abs(tick.change).toLocaleString('fa-IR')}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[10px] font-mono scrollbar-hide">
        {[...(orderBook?.asks || [])].reverse().map((a, i) => {
          const amt = Number(a.amount ?? a.volume ?? 0); const prc = Number(a.price ?? 0);
          return (
            <div key={`a-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group transition-colors" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-red-500/15 rounded opacity-50 transition-all" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-red-400 relative z-10 font-bold drop-shadow-md">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
        <div className="text-center py-3 border-y border-[#2a2e39] my-1 bg-[#131722] shadow-inner">
          <span className={`font-bold text-sm tracking-wider ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.price.toLocaleString('fa-IR')}</span>
        </div>
        {(orderBook?.bids || []).map((b, i) => {
          const amt = Number(b.amount ?? b.volume ?? 0); const prc = Number(b.price ?? 0);
          return (
            <div key={`b-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group transition-colors" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-emerald-500/15 rounded opacity-50 transition-all" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-emerald-400 relative z-10 font-bold drop-shadow-md">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InlineOrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice }: {
  currentPrice: number; rialBalance: number; goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, price: number) => void; selectedPrice: number | null;
}) {
  const safeCurrentPrice = Number(currentPrice || 1);
  const [orderSide, setOrderSide] = useState<OrderType>('BUY');
  const [orderMode, setOrderMode] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amount, setAmount] = useState('');
  const [limitPrice, setLimitPrice] = useState(safeCurrentPrice.toString());
  
  useEffect(() => { if (orderMode === 'MARKET') setLimitPrice(safeCurrentPrice.toString()); }, [safeCurrentPrice, orderMode]);
  useEffect(() => { if (selectedPrice) { setLimitPrice(selectedPrice.toString()); setOrderMode('LIMIT'); } }, [selectedPrice]);

  const maxBuy = Math.floor(Number(rialBalance || 0) / safeCurrentPrice * 10) / 10;
  const maxSell = Number(goldBalance || 0);

  const execute = () => { 
    const amt = parseFloat(amount); 
    const prc = orderMode === 'MARKET' ? safeCurrentPrice : parseInt(limitPrice); 
    if (!amt || amt <= 0 || !prc) return; 
    onPlaceOrder(orderSide, amt, prc); 
    setAmount('');
  };

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl flex flex-col h-[550px] overflow-hidden select-none shadow-lg shadow-black/20 relative">
      {/* Decorative Gradient Background */}
      <div className={`absolute top-0 left-0 right-0 h-32 opacity-10 pointer-events-none transition-colors duration-500 bg-gradient-to-b ${orderSide === 'BUY' ? 'from-emerald-500' : 'from-red-500'} to-transparent`} />
      
      <div className="flex border-b border-[#2a2e39] bg-[#131722]/80 backdrop-blur-md relative z-10">
        <button onClick={() => setOrderMode('MARKET')} className={`flex-1 py-3 text-[11px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'MARKET' ? 'text-amber-400 border-amber-400 bg-white/5' : 'text-gray-500 border-transparent hover:text-white'}`}>بازار (Market)</button>
        <button onClick={() => setOrderMode('LIMIT')} className={`flex-1 py-3 text-[11px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'LIMIT' ? 'text-amber-400 border-amber-400 bg-white/5' : 'text-gray-500 border-transparent hover:text-white'}`}>شرطی (Limit)</button>
      </div>

      <div className="flex p-3 gap-2 relative z-10 mt-2">
        <button onClick={() => setOrderSide('BUY')} className={`flex-1 py-3 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'BUY' ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-[#131722] text-gray-500 hover:text-white border border-[#2a2e39]'}`}>خرید</button>
        <button onClick={() => setOrderSide('SELL')} className={`flex-1 py-3 rounded-lg text-xs font-black transition-all cursor-pointer ${orderSide === 'SELL' ? 'bg-gradient-to-b from-red-400 to-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'bg-[#131722] text-gray-500 hover:text-white border border-[#2a2e39]'}`}>فروش</button>
      </div>

      <div className="px-3 space-y-4 flex-1 relative z-10">
        <div className="flex justify-between text-[10px] text-gray-400 bg-[#131722]/50 p-3 rounded-lg border border-[#2a2e39]/50 backdrop-blur-sm">
          <span>موجودی مجاز:</span>
          <span className="font-mono text-white font-bold">{orderSide === 'BUY' ? `${(rialBalance||0).toLocaleString('fa-IR')} ت` : `${(goldBalance||0).toFixed(1)} گ`}</span>
        </div>

        <div className={`border rounded-xl flex items-center px-3 py-3.5 transition-colors shadow-inner ${orderMode === 'MARKET' ? 'bg-[#131722]/50 border-[#2a2e39]/50' : 'bg-[#131722] border-[#2a2e39] focus-within:border-amber-500/50'}`}>
          <span className="text-gray-500 text-[10px] w-12 font-medium">قیمت</span>
          {orderMode === 'MARKET' ? (
            <div className="flex-1 text-gray-400 text-xs font-mono text-left opacity-70">~ قیمت لحظه‌ای بازار</div>
          ) : (
            <input type="number" dir="ltr" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-600" />
          )}
        </div>

        <div className="bg-[#131722] border border-[#2a2e39] shadow-inner rounded-xl flex items-center px-3 py-3.5 focus-within:border-amber-500/50 transition-colors">
          <span className="text-gray-500 text-[10px] w-12 font-medium">مقدار</span>
          <input type="number" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.0" className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none placeholder:text-gray-600 font-bold" step="0.1" min="0.1" />
          <span className="text-gray-500 text-[10px] ml-2">گرم</span>
        </div>

        <div className="flex gap-1.5 pt-1">
          {[25, 50, 75, 100].map(p => (
            <button key={p} onClick={() => setAmount(orderSide === 'BUY' ? ((maxBuy * p) / 100).toFixed(1) : ((maxSell * p) / 100).toFixed(1))} className="flex-1 bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] rounded-lg py-2 text-[10px] font-mono font-bold text-gray-400 hover:text-white transition-all cursor-pointer hover:border-amber-500/30">{p}%</button>
          ))}
        </div>
      </div>

      <div className="p-4 bg-[#131722]/90 border-t border-[#2a2e39] backdrop-blur-md relative z-10">
        <div className="flex justify-between items-center mb-3 px-1">
          <span className="text-[10px] text-gray-500 font-medium">ارزش کل معامله:</span>
          <span className="text-white font-mono font-bold text-sm">{((parseFloat(amount) || 0) * (parseInt(limitPrice) || safeCurrentPrice)).toLocaleString('fa-IR')} <span className="text-[9px] text-gray-500 font-sans">تومان</span></span>
        </div>
        <button onClick={execute} disabled={!parseFloat(amount)} className={`w-full py-4 rounded-xl text-sm font-black transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${orderSide === 'BUY' ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-900 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-red-500 hover:bg-red-400 text-white shadow-[0_0_15px_rgba(239,68,68,0.2)]'}`}>
          {orderSide === 'BUY' ? 'خرید طلا' : 'فروش طلا'}
        </button>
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

    // Gradient filling for Phase 2 aesthetics
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, isPositive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)');
    gradient.addColorStop(1, 'rgba(19, 23, 34, 0)');

    ctx.beginPath();
    data.forEach((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d.pnl - minV) / range) * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isPositive ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2.5; 
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Fill area
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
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
  const [activeTab, setActiveTab] = useState<string>('terminal');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('goldemy_is_logged_in') === 'true');
  const [userPhone, setUserPhone] = useState(() => localStorage.getItem('goldemy_user_phone') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('goldemy_auth_token') || '');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const wsRef = useRef<WebSocket | null>(null);
  const appReconnectAttempts = useRef(0);

  // AI & Audio States
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem('goldemy_muted') === 'true');

  // Audio Engine Refs
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});
  
  useEffect(() => {
    // Setup Audio Objects (Point these to actual files in public/sounds/)
    audioRefs.current = {
      buy: new Audio('/sounds/buy.mp3'),
      sell: new Audio('/sounds/sell.mp3'),
      success: new Audio('/sounds/success.mp3'),
      error: new Audio('/sounds/error.mp3'),
      close: new Audio('/sounds/close.mp3'),
    };
  }, []);

  const playSound = (type: 'buy' | 'sell' | 'success' | 'error' | 'close') => {
    if (isMuted || !audioRefs.current[type]) return;
    try {
      audioRefs.current[type].currentTime = 0;
      audioRefs.current[type].play().catch(() => { /* Ignore autoplay block errors */ });
    } catch (e) {}
  };

  const toggleMute = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    localStorage.setItem('goldemy_muted', newMutedState.toString());
  };

  // ── Auth & WS ──
  const handleLoginSuccess = (phone: string, token: string) => {
    localStorage.setItem('goldemy_is_logged_in', 'true');
    localStorage.setItem('goldemy_user_phone', phone);
    localStorage.setItem('goldemy_auth_token', token);
    setIsLoggedIn(true); setUserPhone(phone); setAuthToken(token);
    addToast('ورود با موفقیت انجام شد.', 'success');
    playSound('success');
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
    const wsUrl = token ? `${wsProtocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}` : `${wsProtocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    
    ws.onopen = () => {
      setConnection('CONNECTED');
      appReconnectAttempts.current = 0; 
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        if (msg.type === 'INIT') { setTick(msg.data.tick); setOrderBook(msg.data.orderBook); setCandles(msg.data.candles); if(msg.data.user) setUserState(msg.data.user); }
        if (msg.type === 'TICK') { setTick(msg.data.tick); setOrderBook(msg.data.orderBook); }
        if (msg.type === 'USER_UPDATE') setUserState(msg.data);
        if (msg.type === 'NOTIFICATION') {
            addToast(msg.data.message, msg.data.type);
            if(msg.data.type === 'error') playSound('error');
            else playSound('success');
        }
      } catch (e) {}
    };
    
    ws.onclose = () => { 
      setConnection('DISCONNECTED'); 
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
  // 🚀 ORACLE REPORTER
  // =========================================================
  useEffect(() => {
    if (connection !== 'CONNECTED' || !wsRef.current) return;

    const fetchAndReportPrices = async () => {
      try {
        let usdIrtPrice: number | null = null;
        let globalGoldSpot: number | null = null;

        try {
          const usdRes = await fetch('https://api.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls');
          const usdData = await usdRes.json();
          if (usdData?.status === 'ok') {
            usdIrtPrice = Math.floor(Number(usdData.stats['usdt-rls'].latest) / 10);
          }
        } catch(e) {}

        try {
          const tvRes = await fetch('https://scanner.tradingview.com/cfd/scan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: JSON.stringify({ symbols: { tickers: ["OANDA:XAUUSD"] }, columns: ["close"] })
          });
          const tvData = await tvRes.json();
          if (tvData?.data?.[0]?.d?.[0]) {
            globalGoldSpot = Number(tvData.data[0].d[0]);
          }
        } catch(e) {}

        if (wsRef.current?.readyState === WebSocket.OPEN && (usdIrtPrice || globalGoldSpot)) {
          wsRef.current.send(JSON.stringify({
            type: 'REPORT_PRICES',
            data: { usdIrtPrice, globalGoldSpot }
          }));
        }
      } catch (err) {}
    };

    fetchAndReportPrices();
    const interval = setInterval(fetchAndReportPrices, 1500);
    return () => clearInterval(interval);
  }, [connection]);

  // ── Actions ──
  const sendAction = (a: Record<string, unknown>) => { 
      if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify(a)); 
      } else {
          addToast('اتصال با سرور قطع است.', 'error'); 
          playSound('error');
      }
  };

  const handlePlaceOrder = (type: OrderType, amount: number, price: number) => {
      sendAction({ type: 'PLACE_ORDER', data: { type, amount, price } });
      playSound(type === 'BUY' ? 'buy' : 'sell');
  };

  const handleClosePosition = (id: string) => {
      sendAction({ type: 'CLOSE_POSITION', data: { id } });
      playSound('close');
  };

  const addToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  };
  
  const removeToast = (id: string) => {
    setToasts(p => p.filter(t => t.id !== id));
  };
  
  const fmt = (n: number | undefined, d = 0) => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(n) || 0);

  const totalPnl = useMemo(() => userState?.pnl || 0, [userState]);
  const winRate = useMemo(() => { if (!userState || userState.completedTrades.length === 0) return 0; const wins = userState.completedTrades.filter(t => (t.pnl || 0) > 0).length; return Math.round((wins / userState.completedTrades.length) * 100); }, [userState]);
  const totalTrades = userState?.completedTrades.length || 0;
  const tDna = userState?.tradingDNA;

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
    if (activeTab === 'ai-mentor' && aiMessages.length === 0) {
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
  }, [activeTab, aiMessages.length, authToken]);

  // ── REAL AI FETCH ──
  const handleAiSend = async () => {
    if (!aiInput.trim() || aiLoading) return;
    const text = aiInput.trim();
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

      setAiMessages(prev => [...prev, { id: 'msg_' + Date.now() + '_m', role: 'mentor', content: responseContent, visualBlocks: visuals, psychMetrics: psych, timestamp: Date.now() }]);
      playSound('success');
    } catch (err) {
      setAiMessages(prev => [...prev, { id: 'err_' + Date.now(), role: 'mentor', content: 'ارتباط با سرور هوش مصنوعی برقرار نشد. لطفاً اینترنت یا کلید API سرور را بررسی کنید.', timestamp: Date.now() }]);
      playSound('error');
    } finally {
      setAiLoading(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'ai-mentor', label: 'مربی هوشمند', icon: MessageCircle },
    { id: 'profile', label: 'ترید دی‌ان‌ای (DNA)', icon: Brain },
  ];

  if (!isLoggedIn) return <InlineLandingPage onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />;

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
              className="relative w-[270px] bg-[#1e222d] border-l border-[#2a2e39] h-full flex flex-col z-10 mr-0 my-0 shadow-2xl"
            >
              <div className="p-4 border-b border-[#2a2e39] flex items-center justify-between bg-[#131722]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.2)]">
                    <Coins className="h-4 w-4 text-slate-900" />
                  </div>
                  <span className="text-lg font-extrabold text-white">Gold<span className="text-amber-400">emy</span></span>
                </div>
                <button onClick={() => setIsDrawerOpen(false)} className="p-1.5 text-gray-400 hover:text-white rounded-lg bg-[#1e222d] border border-[#2a2e39] cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="py-4 px-3 space-y-2 flex-1 overflow-y-auto">
                {navItems.map(item => { 
                  const Icon = item.icon; 
                  const isActive = activeTab === item.id; 
                  return (
                    <button key={item.id} onClick={() => { setActiveTab(item.id); setIsDrawerOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-xs transition-all text-right border cursor-pointer ${isActive ? 'bg-[#131722] border-amber-500/30 text-amber-400 font-bold shadow-lg shadow-amber-500/5' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
                      <Icon className={`h-4 w-4 ${isActive ? 'text-amber-400' : ''}`} />
                      <span>{item.label}</span>
                    </button>
                  ); 
                })}
              </div>

              <div className="p-4 border-t border-[#2a2e39] bg-[#131722]/50">
                <button onClick={() => { setIsDrawerOpen(false); doLogout(); }} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all cursor-pointer">
                  <LogOut className="h-4 w-4" />
                  <span>خروج از حساب</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── HEADER ── */}
      <header className="bg-[#1e222d]/95 backdrop-blur-md border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setIsDrawerOpen(true)} className="md:hidden p-1.5 text-gray-400 hover:text-white rounded-lg cursor-pointer"><Menu className="h-5 w-5" /></button>
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setActiveTab('dashboard')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.2)] group-hover:shadow-[0_0_25px_rgba(255,215,0,0.4)] transition-shadow">
                <Coins className="h-5 w-5 text-slate-900" />
            </div>
            <div className="flex flex-col">
                <span className="text-lg font-extrabold text-white leading-none">Gold<span className="text-amber-400">emy</span></span>
                <span className="text-[9px] text-amber-500/80 font-bold tracking-widest mt-1">PHASE 2</span>
            </div>
          </div>
        </div>
        
        {/* اطلاعات قیمتی زنده */}
        <div className="hidden lg:flex items-center gap-4 text-xs bg-[#131722] border border-[#2a2e39] rounded-full py-1.5 px-5 shadow-inner">
          {tick && (<>
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">اونس جهانی:</span><span className="font-bold font-mono text-white">${tick?.globalGoldSpot?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '---'}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">دلار:</span><span className="font-bold font-mono text-white">{tick?.usdIrtPrice?.toLocaleString('fa-IR') || '---'} <span className="text-[9px]">تومان</span></span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">مظنه:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(tick?.price)}</span></div>
            <div className="h-3 w-px bg-[#2a2e39]" />
            <div className="flex items-center gap-1.5"><span className="text-[#8e929e]">تغییر:</span><span className={`font-bold font-mono ${(tick?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(tick?.change || 0) >= 0 ? '+' : ''}{fmt(tick?.change)}</span></div>
          </>)}
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <button onClick={toggleMute} className="p-2 rounded-full hover:bg-white/5 transition-colors cursor-pointer" title={isMuted ? "صدا قطع است" : "صدا وصل است"}>
              {isMuted ? <VolumeX className="h-4 w-4 text-gray-500" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
          </button>
          <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-4 py-1.5 rounded-full text-xs font-bold font-mono text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
            {userState ? fmt(userState.rialBalance) : '---'} ت
          </div>
          <div className={`flex items-center gap-1 text-[10px] px-2.5 py-1.5 rounded-full font-mono font-bold ${connection === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'} transition-colors`}>
            {connection === 'CONNECTED' ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          </div>
        </div>
      </header>

      <div className="flex flex-1 pt-16">
        {/* ── SIDEBAR ── */}
        <aside className="hidden md:flex w-[220px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-16 bottom-0 flex-col z-40">
          <div className="py-6 px-3 space-y-1.5 flex-1">
            {navItems.map(item => { const Icon = item.icon; const isActive = activeTab === item.id; return (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs transition-all text-right border cursor-pointer ${isActive ? 'bg-[#131722] border-amber-500/30 text-amber-400 font-bold shadow-sm shadow-amber-500/5' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
                <Icon className={`h-4 w-4 ${isActive ? 'text-amber-400' : ''}`} /><span>{item.label}</span>
              </button>
            ); })}
          </div>
          <div className="p-4 border-t border-[#2a2e39] bg-[#131722]/30">
            <button onClick={doLogout} className="w-full flex items-center gap-2 px-3 py-3 rounded-xl text-xs font-bold text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"><LogOut className="h-4 w-4" /><span>خروج از پلتفرم</span></button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 h-[calc(100vh-4rem)] overflow-y-auto relative">
          {/* Subtle background element */}
          <div className="absolute top-[-20%] left-[-10%] w-[40%] h-[40%] bg-amber-500/5 blur-[150px] rounded-full pointer-events-none" />

          {/* ════ TERMINAL PAGE ════ */}
          {activeTab === 'terminal' && (
            <div className="space-y-4 flex flex-col max-w-[1600px] mx-auto pb-10 relative z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2"><Activity className="h-4 w-4 text-amber-400" /> ترمینال معاملاتی پیشرفته</h2>
              </div>
              <div className="flex flex-col xl:flex-row gap-4 items-stretch w-full">
                <div className="w-full xl:w-[65%] h-[550px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden relative shadow-lg">
                   <InlineTradingView />
                </div>
                <div className="w-full lg:w-[48%] xl:w-[15%] h-[550px]">
                  {orderBook && tick ? <InlineOrderBook orderBook={orderBook} tick={tick} onPriceSelect={setSelectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl h-full flex items-center justify-center text-gray-500 text-xs">در حال اتصال به هسته معاملات...</div>}
                </div>
                <div className="w-full lg:w-[48%] xl:w-[20%] h-[550px]">
                  {userState && tick ? <InlineOrderEntry currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance} onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice} /> : <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl h-full flex items-center justify-center text-gray-500 text-xs">دریافت اطلاعات کاربر...</div>}
                </div>
              </div>
              
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden mt-6 shadow-lg">
                <div className="border-b border-[#2a2e39] bg-[#131722]/50 px-4 flex gap-6">
                   <button onClick={() => setBottomTab('positions')} className={`py-4 text-xs font-bold border-b-2 cursor-pointer transition-colors ${bottomTab === 'positions' ? 'text-amber-400 border-amber-400' : 'text-gray-500 border-transparent hover:text-gray-300'}`}>موقعیت‌های باز <span className="bg-white/10 px-1.5 py-0.5 rounded text-[10px] ml-1">{userState?.positions.length || 0}</span></button>
                   <button onClick={() => setBottomTab('history')} className={`py-4 text-xs font-bold border-b-2 cursor-pointer transition-colors ${bottomTab === 'history' ? 'text-amber-400 border-amber-400' : 'text-gray-500 border-transparent hover:text-gray-300'}`}>تاریخچه معاملات</button>
                </div>
                <div className="p-4 bg-[#131722]/20 max-h-[300px] overflow-y-auto">
                   {bottomTab === 'positions' && (
                     userState?.positions.length ? (
                       <table className="w-full text-right text-xs text-gray-300">
                         <thead className="text-gray-500"><tr className="border-b border-[#2a2e39]"><th className="pb-3 font-medium">نوع</th><th className="pb-3 font-medium">حجم (گرم)</th><th className="pb-3 font-medium">قیمت ورود</th><th className="pb-3 font-medium">سود/زیان</th><th className="pb-3 font-medium text-left">عملیات</th></tr></thead>
                         <tbody>
                           {userState.positions.map(p => (
                             <tr key={p.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors group">
                               <td className="py-3.5"><span className={`px-2 py-1 rounded text-[10px] font-bold ${p.type==='BUY'?'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20':'bg-red-500/10 text-red-400 border border-red-500/20'}`}>{p.type==='BUY'?'خرید':'فروش'}</span></td>
                               <td className="py-3.5 font-mono text-white font-bold">{p.amount}</td>
                               <td className="py-3.5 font-mono">{fmt(p.entryPrice)}</td>
                               <td className={`py-3.5 font-mono font-bold ${(p.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(p.pnl)}</td>
                               <td className="py-3.5 text-left"><button onClick={()=>handleClosePosition(p.id)} className="bg-[#1e222d] border border-[#2a2e39] group-hover:bg-red-500/10 group-hover:border-red-500/30 group-hover:text-red-400 transition-all text-gray-400 px-4 py-1.5 rounded-lg font-bold cursor-pointer text-[10px]">تسویه سریع</button></td>
                             </tr>
                           ))}
                         </tbody>
                       </table> 
                     ) : <div className="text-center text-gray-500 text-xs py-12 flex flex-col items-center"><Target className="w-8 h-8 mb-3 opacity-20"/> موقعیت بازی وجود ندارد</div>
                   )}
                   {bottomTab === 'history' && (
                     userState?.completedTrades.length ? (
                       <table className="w-full text-right text-xs text-gray-300">
                         <thead className="text-gray-500"><tr className="border-b border-[#2a2e39]"><th className="pb-3 font-medium">نوع</th><th className="pb-3 font-medium">حجم</th><th className="pb-3 font-medium">ورود</th><th className="pb-3 font-medium">خروج</th><th className="pb-3 font-medium">سود/زیان خالص</th></tr></thead>
                         <tbody>
                           {userState.completedTrades.map(t => (
                             <tr key={t.id} className="border-b border-[#2a2e39]/30 hover:bg-white/5 transition-colors">
                               <td className="py-3"><span className={`px-2 py-1 rounded text-[10px] font-bold ${t.type==='BUY'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{t.type==='BUY'?'خرید':'فروش'}</span></td>
                               <td className="py-3 font-mono">{t.amount}</td>
                               <td className="py-3 font-mono">{fmt(t.entryPrice)}</td>
                               <td className="py-3 font-mono">{fmt(t.exitPrice)}</td>
                               <td className={`py-3 font-mono font-bold ${(t.pnl||0)>=0?'text-emerald-400':'text-red-400'}`}>{fmt(t.pnl)}</td>
                             </tr>
                           ))}
                         </tbody>
                       </table> 
                     ) : <div className="text-center text-gray-500 text-xs py-12 flex flex-col items-center"><CheckCircle2 className="w-8 h-8 mb-3 opacity-20"/> تاریخچه‌ای وجود ندارد</div>
                   )}
                </div>
              </div>
            </div>
          )}

          {/* ════ DASHBOARD PAGE ════ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 max-w-5xl mx-auto relative z-10">
              <div className="bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] border border-amber-500/20 rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-[0_10px_40px_rgba(245,158,11,0.05)] relative overflow-hidden">
                <div className="absolute -right-10 -top-10 text-amber-500/5 rotate-12 pointer-events-none">
                    <Crown className="w-40 h-40" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-xl md:text-2xl font-black text-white">سلام، وقت ترید است! 🚀</h2>
                  <p className="text-xs md:text-sm text-gray-400 mt-2 max-w-md leading-relaxed">به پلتفرم شبیه‌ساز معاملات طلا (گلدِمی فاز ۲) خوش آمدید. با تمرین و استفاده از امکانات صوتی و تصویری جدید، مهارت خود را بسنجید.</p>
                </div>
                <button onClick={() => setActiveTab('terminal')} className="w-full sm:w-auto bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-900 font-extrabold py-3.5 px-8 rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-amber-500/25 relative z-10">ورود به ترمینال</button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 hover:border-emerald-500/30 transition-colors shadow-sm">
                  <div className="flex justify-between items-center mb-3"><div className="p-2 bg-emerald-500/10 rounded-lg"><DollarSign className="text-emerald-400 w-5 h-5"/></div></div>
                  <p className="text-[11px] font-bold text-gray-500 mb-1">موجودی ریالی</p>
                  <p className="text-xl md:text-2xl font-bold text-white font-mono">{userState ? fmt(userState.rialBalance) : '---'}</p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 hover:border-amber-500/30 transition-colors shadow-sm">
                  <div className="flex justify-between items-center mb-3"><div className="p-2 bg-amber-500/10 rounded-lg"><Coins className="text-amber-400 w-5 h-5"/></div></div>
                  <p className="text-[11px] font-bold text-gray-500 mb-1">موجودی طلا</p>
                  <p className="text-xl md:text-2xl font-bold text-amber-400 font-mono">{userState ? fmt(userState.goldBalance, 2) : '---'} <span className="text-sm text-amber-500/70">گرم</span></p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 hover:border-blue-500/30 transition-colors shadow-sm">
                  <div className="flex justify-between items-center mb-3"><div className="p-2 bg-blue-500/10 rounded-lg"><BarChart3 className="text-blue-400 w-5 h-5"/></div></div>
                  <p className="text-[11px] font-bold text-gray-500 mb-1">تعداد کل معاملات</p>
                  <p className="text-xl md:text-2xl font-bold text-white font-mono">{totalTrades}</p>
                </div>
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 hover:border-purple-500/30 transition-colors shadow-sm">
                  <div className="flex justify-between items-center mb-3"><div className="p-2 bg-purple-500/10 rounded-lg"><Target className="text-purple-400 w-5 h-5"/></div></div>
                  <p className="text-[11px] font-bold text-gray-500 mb-1">نرخ برد (Win Rate)</p>
                  <p className="text-xl md:text-2xl font-bold text-white font-mono">{winRate}%</p>
                </div>
              </div>

              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 h-72 shadow-lg">
                <h3 className="text-sm font-bold text-gray-300 mb-6 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-amber-400"/> نمودار عملکرد (PnL)</h3>
                <div className="h-48">
                  {userState && userState.pnlHistory.length > 1 ? <MiniPnlChart data={userState.pnlHistory} /> : <div className="h-full flex flex-col items-center justify-center text-gray-500 text-xs gap-3"><Activity className="w-8 h-8 opacity-20"/>برای رسم نمودار، چند معامله انجام دهید.</div>}
                </div>
              </div>
            </div>
          )}

          {/* ════ PROFILE (DNA) PAGE ════ */}
          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-4xl mx-auto relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white flex items-center gap-3"><Brain className="h-7 w-7 text-purple-400" /> پروفایل ژنتیک معاملاتی (DNA)</h2>
                  <p className="text-xs text-gray-400 mt-2">تحلیل پیشرفته رفتار شما توسط موتور هوش مصنوعی فاز ۲.</p>
                </div>
              </div>

              {tDna ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5"><Zap className="w-32 h-32" /></div>
                    <h3 className="text-sm font-bold text-white mb-6 flex items-center gap-2 relative z-10"><Zap className="w-4 h-4 text-emerald-400"/> ژن تکنیکال</h3>
                    <div className="space-y-6 relative z-10">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-2"><span className="text-gray-400">نرخ برد (Win Rate)</span><span className="text-white font-mono">{tDna.winRate}%</span></div>
                        <div className="h-2.5 bg-[#131722] rounded-full overflow-hidden shadow-inner"><div className={`h-full transition-all duration-1000 ${tDna.winRate > 50 ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' : 'bg-gradient-to-r from-red-600 to-red-400'}`} style={{width: `${tDna.winRate}%`}}></div></div>
                      </div>
                      <div className="bg-[#131722]/50 p-4 rounded-xl border border-[#2a2e39]/50">
                        <div className="flex justify-between text-xs mb-1.5"><span className="text-gray-400 font-bold">تعداد کل معاملات ثبت شده:</span><span className="text-white font-mono font-bold text-sm">{tDna.totalTrades}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 left-0 p-4 opacity-5"><Flame className="w-32 h-32 text-red-500" /></div>
                    <h3 className="text-sm font-bold text-white mb-6 flex items-center gap-2 relative z-10"><Flame className="w-4 h-4 text-red-400"/> ژن رفتاری و هیجانی</h3>
                    <div className="space-y-3 relative z-10">
                      <div className="bg-[#131722] p-4 rounded-xl border border-[#2a2e39] flex justify-between items-center group hover:border-amber-500/30 transition-colors">
                        <div>
                          <p className="text-xs font-bold text-white mb-1">معاملات احساسی (FOMO)</p>
                          <p className="text-[10px] text-gray-500">خرید در سقف هیجانی قیمت</p>
                        </div>
                        <span className="text-amber-400 font-black font-mono text-lg bg-amber-500/10 px-3 py-1 rounded-lg">{tDna.fomoTrades || 0}</span>
                      </div>
                      <div className="bg-[#131722] p-4 rounded-xl border border-[#2a2e39] flex justify-between items-center group hover:border-red-500/30 transition-colors">
                        <div>
                          <p className="text-xs font-bold text-white mb-1">معاملات انتقام‌جویانه</p>
                          <p className="text-[10px] text-gray-500">معامله سریع پس از ضرر متوالی</p>
                        </div>
                        <span className="text-red-400 font-black font-mono text-lg bg-red-500/10 px-3 py-1 rounded-lg">{tDna.revengeTrades || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-10 text-center text-gray-400 text-sm flex flex-col items-center shadow-lg">
                  <RefreshCw className="w-8 h-8 mb-4 animate-spin text-purple-500/50" />
                  در حال استخراج و تحلیل داده‌های ژنتیکی شما...
                </div>
              )}

              <div className="bg-gradient-to-r from-purple-500/10 via-[#1e222d] to-[#1e222d] border border-purple-500/30 rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row gap-5 items-start sm:items-center shadow-[0_5px_30px_rgba(168,85,247,0.05)]">
                <div className="bg-purple-500/20 p-4 rounded-full h-fit shadow-inner"><Bot className="h-8 w-8 text-purple-400" /></div>
                <div className="flex-1">
                  <h3 className="text-base font-black text-white mb-2">تحلیل مربی خصوصی (حاج مرتضی)</h3>
                  <p className="text-xs text-gray-300 leading-relaxed text-justify">
                    {totalTrades < 5 ? "هنوز دیتای کافی برای تحلیل ندارم رفیق. برو تو ترمینال حداقل ۵ تا معامله باز کن و ببند تا ببینم چکاره‌ای و ژنتیک تریدت چیه!" : "در حال پردازش داده‌های معاملاتی شما در فاز دوم. از طریق تبِ «مربی هوشمند» در سایدبار می‌توانید به صورت مستقیم با من چت کنید و تحلیلم را بپرسید."}
                  </p>
                </div>
                <button onClick={() => setActiveTab('ai-mentor')} className="bg-[#131722] border border-purple-500/30 hover:bg-purple-500/20 text-purple-300 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap">شروع گفتگو</button>
              </div>
            </div>
          )}

          {/* ════ AI MENTOR PAGE ════ */}
          {activeTab === 'ai-mentor' && (
            <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto relative z-10 shadow-2xl rounded-2xl overflow-hidden">
              <div className="bg-[#1e222d] border-b border-[#2a2e39] p-4 flex items-center gap-4">
                <div className="bg-purple-500/20 p-2.5 rounded-xl relative">
                    <Bot className="text-purple-400 w-6 h-6"/>
                    <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">مربی هوشمند (فاز ۲)</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">آماده پاسخگویی بر اساس دیتای زنده و پروفایل شما</p>
                </div>
              </div>
              
              <div className="flex-1 bg-[#131722] p-4 md:p-6 overflow-y-auto space-y-5 scrollbar-hide">
                {aiMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-500 text-xs py-10">
                      <Bot className="w-12 h-12 mb-4 opacity-10" />
                      یک پیام ارسال کنید تا گفتگو با مربی آغاز شود...
                  </div>
                ) : (
                  aiMessages.map(msg => (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] md:max-w-[75%] p-4 rounded-2xl text-xs leading-relaxed shadow-md ${msg.role === 'user' ? 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 text-amber-50 border border-amber-500/30 rounded-tr-sm' : 'bg-[#1e222d] text-gray-200 border border-[#2a2e39] rounded-tl-sm'}`}>
                        {msg.content}
                      </div>
                    </motion.div>
                  ))
                )}
                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl rounded-tl-sm p-4 flex gap-1.5 shadow-md">
                      <span className="w-2 h-2 bg-purple-500/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-purple-500/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-purple-500/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#1e222d] border-t border-[#2a2e39] p-4 flex gap-3">
                <input type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAiSend()} placeholder="مثلاً: با توجه به پروفایل من، چطور ترسم رو کنترل کنم؟" className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-purple-500/50 transition-colors shadow-inner" />
                <button onClick={handleAiSend} disabled={aiLoading || !aiInput.trim()} className="bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white w-12 h-12 flex items-center justify-center rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.3)] disabled:shadow-none"><Send className="w-4 h-4 ml-1"/></button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>{toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 80, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 80, scale: 0.9 }} className="pointer-events-auto">
            <div className={`p-4 rounded-xl flex items-center justify-between border-r-4 backdrop-blur-xl shadow-2xl ${t.type === 'success' ? 'bg-emerald-950/90 border-emerald-500 text-emerald-100' : t.type === 'error' ? 'bg-red-950/90 border-red-500 text-red-100' : 'bg-amber-950/90 border-amber-500 text-amber-100'}`}>
              <span className="text-xs font-bold leading-relaxed ml-4">{t.message}</span>
              <button onClick={() => removeToast(t.id)} className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"><X className="h-4 w-4"/></button>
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