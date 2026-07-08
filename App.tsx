/**
 * Goldemy v2 — Clean Minimal Frontend
 * Unified: Frontend + Backend on the same server
 */

import { useEffect, useState, useRef } from 'react';
import {
  MarketTick,
  OrderBook,
  Candle,
  UserState,
  ServerMessage,
  OrderType
} from './types.js';
import TradingChart from './components/TradingChart.js';
import { useLivePrices } from './hooks/useLivePrices.js';
import OrderBookComponent from './components/OrderBookComponent.js';
import OrderEntryPanel from './components/OrderEntryPanel.js';
import UserDashboardComponent from './components/UserDashboardComponent.js';
import LandingPageComponent from './components/LandingPageComponent.js';
import UserProfileComponent from './components/UserProfileComponent.js';
import TradingViewWidget from './components/TradingViewWidget.js';
import TickerTapeWidget from './components/TickerTapeWidget.js';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coins,
  CheckCircle2,
  Info,
  X,
  Wifi,
  WifiOff,
  Activity,
  Bell,
  Home,
  Grid,
  Award,
  Settings,
  LogOut,
  Menu,
  Lock,
  Clock,
  PlayCircle,
  Crown,
  TrendingUp,
  ChevronLeft
} from 'lucide-react';

// ──────────────────────────────────────────────
// Backend URL — same server (unified project)
// ──────────────────────────────────────────────
const BACKEND_URL = '';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

// ──────────────────────────────────────────────
// VIP Classes Data
// ──────────────────────────────────────────────
const VIP_CLASSES = [
  {
    id: 1,
    category: 'تحلیل تکنیکال',
    title: 'خواندن نمودار شمعی بازار طلا',
    description: 'آشنایی با الگوهای شمعی ژاپنی و کاربرد آن‌ها در پیش‌بینی نوسانات مظنه آب‌شده',
    lessons: 8,
    duration: '۲ ساعت',
    locked: false,
    level: 'مقدماتی',
    color: 'emerald'
  },
  {
    id: 2,
    category: 'فرمول‌های بازار',
    title: 'محاسبه حباب سکه و طلای آب‌شده',
    description: 'فرمول دقیق محاسبه حباب بر اساس اونس جهانی، نرخ دلار و مظنه سبزه‌میدان',
    lessons: 5,
    duration: '۱.۵ ساعت',
    locked: false,
    level: 'مقدماتی',
    color: 'amber'
  },
  {
    id: 3,
    category: 'مدیریت ریسک',
    title: 'تعیین حجم معامله و حد ضرر',
    description: 'چگونه بدون به خطر انداختن کل سرمایه، به صورت حرفه‌ای در بازار طلا معامله کنیم',
    lessons: 6,
    duration: '۲ ساعت',
    locked: true,
    level: 'متوسط',
    color: 'blue'
  },
  {
    id: 4,
    category: 'روانشناسی معاملات',
    title: 'غلبه بر ترس و طمع در بازار طلا',
    description: 'شناسایی الگوهای روانی مخرب و تکنیک‌های کنترل احساسات در معاملات',
    lessons: 7,
    duration: '۲.۵ ساعت',
    locked: true,
    level: 'پیشرفته',
    color: 'purple'
  },
  {
    id: 5,
    category: 'تحلیل بنیادی',
    title: 'تاثیر اونس جهانی و دلار بر طلای ایران',
    description: 'تحلیل زنجیره تاثیر بازارهای جهانی بر نرخ مظنه و حباب طلا در بازار تهران',
    lessons: 4,
    duration: '۱.۵ ساعت',
    locked: true,
    level: 'VIP',
    color: 'amber'
  },
  {
    id: 6,
    category: 'استراتژی معاملاتی',
    title: 'ساخت سیستم معاملاتی شخصی',
    description: 'طراحی و تست استراتژی اختصاصی بر اساس شخصیت و سرمایه هر معامله‌گر',
    lessons: 10,
    duration: '۳ ساعت',
    locked: true,
    level: 'VIP',
    color: 'emerald'
  }
];

export default function App() {
  const { liveMaznePrice, globalGoldSpot, usdIrtPrice, colors: tickColors } = useLivePrices();

  const [tick, setTick] = useState<MarketTick | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [connection, setConnection] = useState<'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'>('CONNECTING');
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [activeTab, setActiveTab] = useState<string>('terminal');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('goldemy_is_logged_in') === 'true';
  });
  const [userPhone, setUserPhone] = useState(() => {
    return localStorage.getItem('goldemy_user_phone') || '';
  });
  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem('goldemy_auth_token') || '';
  });

  const handleLoginSuccess = (phone: string, token: string) => {
    setIsLoggedIn(true);
    setUserPhone(phone);
    setAuthToken(token);
    localStorage.setItem('goldemy_auth_token', token);
    addToast('ورود شما با موفقیت انجام شد.', 'success');
  };

  const [chartTab, setChartTab] = useState<'tradingview' | 'interactive'>('tradingview');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isProfileHovered, setIsProfileHovered] = useState(false);

  // ──────────────────────────────────────────────
  // WebSocket — connected to new backend
  // ──────────────────────────────────────────────
  const connectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setConnection('CONNECTING');

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
    }
    connectTimeoutRef.current = setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN) {
        console.log('WS timeout, falling back to HTTP polling');
        setConnection('DISCONNECTED');
      }
    }, 3000);

    ws.onopen = () => {
      setConnection('CONNECTED');
      addToast('اتصال به سرور Goldemy برقرار شد.', 'success');
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    };

    ws.onmessage = (event) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);
        switch (message.type) {
          case 'INIT': {
            setTick(message.data.tick);
            setOrderBook(message.data.orderBook);
            setCandles(message.data.candles);
            setUserState(message.data.user);
            break;
          }
          case 'TICK': {
            setTick(message.data.tick);
            setOrderBook(message.data.orderBook);
            break;
          }
          case 'CANDLE_UPDATE': {
            const updatedCandle = message.data;
            setCandles(prev => {
              if (prev.length === 0) return [updatedCandle];
              const last = prev[prev.length - 1];
              if (last && last.time === updatedCandle.time) {
                return [...prev.slice(0, -1), updatedCandle];
              } else {
                return [...prev, updatedCandle].slice(-500);
              }
            });
            break;
          }
          case 'USER_UPDATE': {
            setUserState(message.data);
            break;
          }
          case 'NOTIFICATION': {
            addToast(message.data.message, message.data.type);
            break;
          }
        }
      } catch (err) {
        console.error('Error parsing WS message:', err);
      }
    };

    ws.onclose = () => {
      setConnection('DISCONNECTED');
      reconnectTimeoutRef.current = setTimeout(() => {
        connectWebSocket();
      }, 4000);
    };

    ws.onerror = () => {
      setConnection('DISCONNECTED');
    };
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    };
  }, []);

  // ──────────────────────────────────────────────
  // HTTP Polling Fallback (market data only)
  // ──────────────────────────────────────────────
  useEffect(() => {
    if (connection === 'CONNECTED') return;

    let isSubscribed = true;
    const pollData = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/market-data`);
        if (!res.ok) return;
        const data = await res.json();
        if (!isSubscribed) return;
        setTick(data.tick);
        setOrderBook(data.orderBook);
        setCandles(data.candles);
      } catch (err) {
        console.warn('Polling error:', err);
      }
    };

    pollData();
    const interval = setInterval(pollData, 2000);
    return () => { isSubscribed = false; clearInterval(interval); };
  }, [connection]);

  // ──────────────────────────────────────────────
  // Actions via WebSocket
  // ──────────────────────────────────────────────
  const sendAction = async (action: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(action));
    } else {
      addToast('اتصال قطع است. لطفاً صبر کنید...', 'error');
    }
  };

  const handlePlaceOrder = (type: OrderType, amount: number, price: number) => {
    sendAction({ type: 'PLACE_ORDER', data: { type, amount, price } });
  };

  const handleCancelOrder = (id: string) => {
    sendAction({ type: 'CANCEL_ORDER', data: { id } });
  };

  const handleClosePosition = (id: string) => {
    sendAction({ type: 'CLOSE_POSITION', data: { id } });
  };

  const handleResetAccount = () => {
    sendAction({ type: 'RESET_ACCOUNT' });
  };

  const handleDeposit = (amount: number) => {
    sendAction({ type: 'DEPOSIT', data: { amount } });
  };

  // ──────────────────────────────────────────────
  // Toast System
  // ──────────────────────────────────────────────
  const addToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  // ──────────────────────────────────────────────
  // Navigation Items (desktop + mobile)
  // ──────────────────────────────────────────────
  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
    { id: 'vip-classes', label: 'کلاس‌های VIP', icon: Award },
    { id: 'settings', label: 'تنظیمات', icon: Settings },
  ];

  // ══════════════════════════════════════════════
  // LANDING PAGE (not logged in)
  // ══════════════════════════════════════════════
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">
        <LandingPageComponent onLoginSuccess={handleLoginSuccess} backendUrl={BACKEND_URL} />
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div key={toast.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
                <div className={`p-4 rounded-xl flex gap-3 items-start justify-between border-y border-l backdrop-blur-md ${
                  toast.type === 'success' ? 'bg-emerald-900/90 border-emerald-500/30 border-r-4 border-r-emerald-500 text-emerald-100'
                  : toast.type === 'error' ? 'bg-red-900/90 border-red-500/30 border-r-4 border-r-red-500 text-red-100'
                  : 'bg-amber-900/90 border-amber-500/30 border-r-4 border-r-amber-500 text-amber-100'
                }`}>
                  <div className="flex gap-3 items-start">
                    {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 flex-shrink-0" />}
                    {toast.type === 'error' && <X className="h-5 w-5 flex-shrink-0" />}
                    {toast.type === 'info' && <Info className="h-5 w-5 flex-shrink-0" />}
                    <span className="text-xs font-bold leading-relaxed">{toast.message}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════
  // MAIN APP (logged in)
  // ══════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] font-sans flex flex-col select-none relative" dir="rtl">

      {/* ── TOP HEADER ── */}
      <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setIsDrawerOpen(true)} className="md:hidden p-1.5 text-gray-400 hover:text-[#ffd700] rounded-lg transition-all cursor-pointer">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="گلدِمی" className="w-8 h-8 rounded-lg shadow-[0_0_15px_rgba(255,215,0,0.2)] object-cover" />
            <span className="text-lg font-extrabold text-white tracking-tight">
              Gold<span className="text-[#ffd700]">emy</span>
            </span>
          </div>
        </div>

        {/* Live Ticker (desktop) */}
        <div className="hidden lg:flex items-center gap-5 text-xs bg-[#131722] border border-[#2a2e39] rounded-full py-1 px-5">
          <div className="flex items-center gap-1.5">
            <span className="text-[#8e929e]">مظنه:</span>
            <span className="font-bold font-mono" style={{ color: tickColors.mazne }}>{formatPersian(liveMaznePrice)}</span>
          </div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-1.5">
            <span className="text-[#8e929e]">دلار:</span>
            <span className="font-bold font-mono" style={{ color: tickColors.usd }}>{formatPersian(usdIrtPrice)}</span>
          </div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-1.5">
            <span className="text-[#8e929e]">انس:</span>
            <span className="font-bold font-mono" style={{ color: tickColors.goldSpot }}>{globalGoldSpot.toLocaleString('fa-IR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
          </div>
        </div>

        {/* Right side: balance, connection, profile */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-[11px] font-bold">
            <Coins className="h-3.5 w-3.5" />
            <span className="font-mono text-white">{userState ? formatPersian(userState.rialBalance) : '---'}</span>
          </div>

          <div className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-mono font-bold ${
            connection === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          }`}>
            {connection === 'CONNECTED' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span className="hidden sm:inline">{connection === 'CONNECTED' ? 'متصل' : 'قطع'}</span>
          </div>

          <div className="relative" onMouseEnter={() => setIsProfileHovered(true)} onMouseLeave={() => setIsProfileHovered(false)}>
            <button onClick={() => setActiveTab('profile')} className="flex items-center gap-1.5 p-1 rounded-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] transition-all cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white text-xs font-bold">
                {userPhone ? userPhone.slice(-2) : 'GU'}
              </div>
            </button>
            <AnimatePresence>
              {isProfileHovered && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="absolute left-0 top-full mt-2 w-56 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 shadow-2xl z-50 text-right">
                  <div className="border-b border-[#2a2e39] pb-3 mb-3">
                    <p className="text-xs font-bold text-white">پروفایل کاربری</p>
                    <p className="text-[10px] text-gray-400 mt-0.5 font-mono" dir="ltr">{userPhone}</p>
                  </div>
                  <button onClick={() => { setActiveTab('profile'); setIsProfileHovered(false); }} className="w-full bg-gradient-to-r from-[#ffd700] to-[#b8860b] text-[#131722] font-black py-2 rounded-lg text-xs cursor-pointer">مدیریت پروفایل</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <div className="flex flex-1 pt-14">

        {/* ── RIGHT SIDEBAR (desktop) ── */}
        <aside className="hidden md:flex w-[220px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-14 bottom-0 flex-col z-40">
          <div className="py-4 px-3 space-y-1 flex-1">
            <div className="px-3 pb-3 mb-2 border-b border-[#2a2e39]/50 flex items-center justify-between">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Goldemy</span>
              <span className="flex items-center gap-1 text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">
                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                LIVE
              </span>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button key={item.id} onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all text-right border ${
                    isActive
                      ? 'bg-[#131722] border-amber-500/20 text-[#ffd700] font-bold'
                      : 'border-transparent text-gray-400 hover:text-white hover:bg-[#2a2e39]/30'
                  }`}>
                  <Icon className={`h-4 w-4 ${isActive ? 'text-[#ffd700]' : ''}`} />
                  <span>{item.label}</span>
                  {isActive && <span className="mr-auto w-1 h-1 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>

          <div className="p-3 border-t border-[#2a2e39]">
            <button onClick={() => {
              localStorage.removeItem('goldemy_is_logged_in');
              localStorage.removeItem('goldemy_auth_token');
              localStorage.removeItem('goldemy_user_phone');
              setIsLoggedIn(false);
            }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer">
              <LogOut className="h-4 w-4" />
              <span>خروج</span>
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 md:mr-[220px] p-4 sm:p-6 space-y-0 min-h-[calc(100vh-3.5rem)]">

          {/* TERMINAL */}
          {activeTab === 'terminal' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#ffd700]" />
                  ترمینال معاملاتی
                </h2>
                <div className="flex items-center gap-2 bg-[#1e222d] border border-[#2a2e39] py-0.5 px-2.5 rounded-lg text-[10px]">
                  <span className="text-gray-400">عیار مبنا:</span>
                  <span className="text-[#ffd700] font-bold">۱۷ (۷۰۵)</span>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-4 items-start w-full">
                {/* Chart */}
                <div className="w-full lg:w-[70%] flex flex-col h-[500px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden">
                  <div className="border-b border-[#2a2e39] bg-[#1e222d] p-2.5 flex justify-between items-center select-none">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-white">نمودار</span>
                      <div className="flex gap-1 bg-[#121620] p-0.5 rounded border border-[#2a2e39]">
                        <button onClick={() => setChartTab('tradingview')} className={`px-2 py-0.5 text-[10px] rounded transition-colors ${chartTab === 'tradingview' ? 'bg-[#2a2e39] text-[#ffd700] font-bold' : 'text-gray-400'}`}>TradingView</button>
                        <button onClick={() => setChartTab('interactive')} className={`px-2 py-0.5 text-[10px] rounded transition-colors ${chartTab === 'interactive' ? 'bg-[#2a2e39] text-[#ffd700] font-bold' : 'text-gray-400'}`}>شبیه‌ساز</button>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 relative overflow-hidden bg-[#131722]">
                    {chartTab === 'tradingview' ? (
                      <div className="absolute inset-0"><TradingViewWidget /></div>
                    ) : (
                      <div className="absolute inset-0 p-4"><TradingChart candles={candles} /></div>
                    )}
                  </div>
                </div>

                {/* Order Book */}
                <div className="w-full lg:w-[15%]">
                  {orderBook && tick ? (
                    <OrderBookComponent orderBook={orderBook} tick={tick} onPriceSelect={(price) => setSelectedPrice(price)} />
                  ) : (
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">در حال دریافت...</div>
                  )}
                </div>

                {/* Order Entry */}
                <div className="w-full lg:w-[15%]">
                  {userState && tick ? (
                    <OrderEntryPanel currentPrice={tick.price} rialBalance={userState.rialBalance} goldBalance={userState.goldBalance} onPlaceOrder={handlePlaceOrder} selectedPrice={selectedPrice} />
                  ) : (
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[500px] flex items-center justify-center">در حال بارگذاری...</div>
                  )}
                </div>
              </div>

              {/* Bottom Panel: Positions + History */}
              <div className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden">
                <div className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-1 flex justify-between items-center select-none">
                  <div className="flex gap-4">
                    <button onClick={() => setBottomTab('positions')} className={`py-2.5 text-[11px] font-bold transition-all border-b-2 ${bottomTab === 'positions' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>
                      موقعیت‌های باز ({(userState?.positions.length || 0).toLocaleString('fa-IR')})
                    </button>
                    <button onClick={() => setBottomTab('history')} className={`py-2.5 text-[11px] font-bold transition-all border-b-2 ${bottomTab === 'history' ? 'text-[#ffd700] border-[#ffd700]' : 'text-gray-400 border-transparent'}`}>
                      تاریخچه
                    </button>
                  </div>
                  {userState && (
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="text-gray-400">سود کل:</span>
                      <span className={`font-bold ${userState.positions.reduce((s, p) => s + (p.pnl || 0), 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {formatPersian(userState.positions.reduce((s, p) => s + (p.pnl || 0), 0))} ت
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4 bg-[#131722]/40 min-h-[140px]">
                  {bottomTab === 'positions' ? (
                    !userState || userState.positions.length === 0 ? (
                      <div className="py-8 text-center text-gray-500 text-xs space-y-1">
                        <Coins className="h-6 w-6 text-gray-600 mx-auto opacity-40" />
                        <p>موقعیت بازی وجود ندارد.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="text-gray-400 border-b border-[#2a2e39] pb-2">
                              <th className="pb-2 pr-2 font-medium">نوع</th>
                              <th className="pb-2 font-medium">مقدار (گرم)</th>
                              <th className="pb-2 font-medium">ورود</th>
                              <th className="pb-2 font-medium">جاری</th>
                              <th className="pb-2 font-medium">سود/زیان</th>
                              <th className="pb-2 pl-2 text-left font-medium">عملیات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                            {userState.positions.map((pos) => {
                              const isBuy = pos.type === 'BUY';
                              const pnl = pos.pnl || 0;
                              return (
                                <tr key={pos.id} className="hover:bg-white/5 transition-colors">
                                  <td className="py-2.5 pr-2">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${isBuy ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                      {isBuy ? 'خرید' : 'فروش'}
                                    </span>
                                  </td>
                                  <td className="py-2.5 text-white font-semibold">{formatPersian(pos.amount, 2)} گ</td>
                                  <td className="py-2.5 text-gray-300">{formatPersian(pos.entryPrice)} ت</td>
                                  <td className="py-2.5 text-gray-300">{tick ? formatPersian(tick.price) : '---'} ت</td>
                                  <td className={`py-2.5 font-bold ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {pnl >= 0 ? '+' : ''}{formatPersian(pnl)} ت
                                  </td>
                                  <td className="py-2.5 pl-2 text-left">
                                    <button onClick={() => handleClosePosition(pos.id)} className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-400 text-[10px] font-bold py-1 px-2.5 rounded-md transition-all cursor-pointer">تسویه</button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )
                  ) : (
                    !userState || userState.completedTrades.length === 0 ? (
                      <div className="py-8 text-center text-gray-500 text-xs">
                        <p>تاریخچه‌ای وجود ندارد.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="text-gray-400 border-b border-[#2a2e39] pb-2">
                              <th className="pb-2 pr-2 font-medium">نوع</th>
                              <th className="pb-2 font-medium">مقدار</th>
                              <th className="pb-2 font-medium">ورود</th>
                              <th className="pb-2 font-medium">خروج</th>
                              <th className="pb-2 font-medium">سود/زیان</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                            {userState.completedTrades.map((trade, i) => (
                              <tr key={i} className="hover:bg-white/5">
                                <td className="py-2 pr-2">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${trade.type === 'BUY' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {trade.type === 'BUY' ? 'خرید' : 'فروش'}
                                  </span>
                                </td>
                                <td className="py-2">{formatPersian(trade.amount, 2)} گ</td>
                                <td className="py-2">{formatPersian(trade.entryPrice)} ت</td>
                                <td className="py-2">{formatPersian(trade.exitPrice)} ت</td>
                                <td className={`py-2 font-bold ${(trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                  {(trade.pnl || 0) >= 0 ? '+' : ''}{formatPersian(trade.pnl || 0)} ت
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

          ) : activeTab === 'profile' ? (
            userState ? (
              <UserProfileComponent
                userState={userState}
                onCancelOrder={handleCancelOrder}
                onClosePosition={handleClosePosition}
                onResetAccount={handleResetAccount}
                onDeposit={handleDeposit}
                currentPrice={tick?.price}
                onLogout={() => {
                  localStorage.removeItem('goldemy_is_logged_in');
                  localStorage.removeItem('goldemy_auth_token');
                  localStorage.removeItem('goldemy_user_phone');
                  setIsLoggedIn(false);
                }}
                addToast={addToast}
              />
            ) : (
              <div className="text-center p-12 text-gray-500">در حال بارگذاری...</div>
            )

          ) : activeTab === 'dashboard' ? (
            userState ? (
              <UserDashboardComponent
                userState={userState}
                onCancelOrder={handleCancelOrder}
                onClosePosition={handleClosePosition}
                onResetAccount={handleResetAccount}
                onDeposit={handleDeposit}
                currentPrice={tick?.price}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            ) : (
              <div className="text-center p-12 text-gray-500">در حال بارگذاری داشبورد...</div>
            )

          ) : activeTab === 'vip-classes' ? (
            /* ── VIP CLASSES SECTION ── */
            <div className="space-y-6 max-w-5xl">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Crown className="h-5 w-5 text-[#ffd700]" />
                  کلاس‌های آموزشی VIP
                </h2>
                <p className="text-xs text-gray-400 mt-1">مسیر یادگیری تخصصی معاملات طلا — از مبتدی تا حرفه‌ای</p>
              </div>

              {/* Level Progress Bar */}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-gray-400">سطح فعلی شما</span>
                  <span className="text-xs font-bold text-amber-400">مقدماتی</span>
                </div>
                <div className="h-2 bg-[#131722] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-[#ffd700] rounded-full transition-all duration-1000" style={{ width: '15%' }} />
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">۲ از ۱۳ درس تکمیل شده</p>
              </div>

              {/* Classes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {VIP_CLASSES.map((cls) => (
                  <div key={cls.id} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden hover:border-[#ffd700]/30 transition-all group">
                    {/* Card Header */}
                    <div className="p-4 pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          cls.level === 'VIP' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : cls.level === 'پیشرفته' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                          : cls.level === 'متوسط' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {cls.level}
                        </span>
                        {cls.locked ? (
                          <Lock className="h-4 w-4 text-gray-500" />
                        ) : (
                          <PlayCircle className="h-4 w-4 text-emerald-400" />
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500 block mb-1">{cls.category}</span>
                      <h3 className="text-sm font-bold text-white">{cls.title}</h3>
                    </div>

                    {/* Card Body */}
                    <div className="px-4 pb-3">
                      <p className="text-[11px] text-gray-400 leading-relaxed">{cls.description}</p>
                    </div>

                    {/* Card Footer */}
                    <div className="border-t border-[#2a2e39] px-4 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-3 text-[10px] text-gray-500">
                        <span className="flex items-center gap-1"><PlayCircle className="h-3 w-3" />{cls.lessons} درس</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{cls.duration}</span>
                      </div>
                      {cls.locked ? (
                        <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
                          <Crown className="h-3 w-3" /> VIP
                        </span>
                      ) : (
                        <button className="text-[10px] text-emerald-400 font-bold flex items-center gap-0.5 hover:text-emerald-300 transition-colors cursor-pointer">
                          شروع <ChevronLeft className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          ) : activeTab === 'settings' ? (
            /* ── SETTINGS ── */
            <div className="space-y-6 max-w-2xl">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="h-5 w-5 text-gray-400" />
                تنظیمات حساب
              </h2>

              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]/60">
                    <span className="text-[10px] text-gray-500 block">شماره همراه:</span>
                    <span className="text-xs font-bold font-mono text-white">{userPhone || '---'}</span>
                  </div>
                  <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]/60">
                    <span className="text-[10px] text-gray-500 block">وضعیت اتصال:</span>
                    <span className={`text-xs font-bold ${connection === 'CONNECTED' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {connection === 'CONNECTED' ? 'متصل به سرور' : 'قطع'}
                    </span>
                  </div>
                </div>

                <div className="bg-[#131722] p-4 rounded-lg border border-[#2a2e39]/60 space-y-3">
                  <h4 className="text-xs font-bold text-white">مدیریت حساب دمو</h4>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => { handleDeposit(50000000); addToast('۵۰ میلیون تومان واریز شد.', 'success'); }}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] py-2 px-3 rounded-lg cursor-pointer transition-all">
                      شارژ ۵۰ میلیون
                    </button>
                    <button onClick={() => { handleResetAccount(); addToast('حساب ریست شد.', 'info'); }}
                      className="bg-[#1e222d] hover:bg-[#2a2e39] text-gray-300 border border-[#2a2e39] font-bold text-[11px] py-2 px-3 rounded-lg cursor-pointer transition-all">
                      ریست کامل
                    </button>
                  </div>
                </div>

                <div className="bg-red-500/5 border border-red-500/15 p-4 rounded-lg space-y-3">
                  <h4 className="text-xs font-bold text-red-400">خروج از حساب</h4>
                  <button onClick={() => {
                    localStorage.removeItem('goldemy_is_logged_in');
                    localStorage.removeItem('goldemy_auth_token');
                    localStorage.removeItem('goldemy_user_phone');
                    setIsLoggedIn(false);
                  }} className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold text-[11px] py-2 px-4 rounded-lg cursor-pointer transition-all flex items-center gap-1.5">
                    <LogOut className="h-4 w-4" />
                    خروج از حساب
                  </button>
                </div>
              </div>
            </div>

          ) : null}

        </main>
      </div>

      {/* ── MOBILE DRAWER ── */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDrawerOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[280px] bg-[#1e222d] border-l border-[#2a2e39] z-50 p-5 flex flex-col justify-between shadow-2xl md:hidden text-right overflow-y-auto">

              <div>
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#2a2e39]/50">
                  <div className="flex items-center gap-2">
                    <img src="/logo.png" alt="گلدِمی" className="w-7 h-7 rounded-lg object-cover" />
                    <span className="text-sm font-extrabold text-white">Gold<span className="text-[#ffd700]">emy</span></span>
                  </div>
                  <button onClick={() => setIsDrawerOpen(false)} className="p-1 text-gray-400 hover:text-white rounded-lg cursor-pointer"><X className="h-5 w-5" /></button>
                </div>

                <div className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button key={item.id} onClick={() => { setActiveTab(item.id); setIsDrawerOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all text-right border ${
                          isActive ? 'bg-[#131722] border-amber-500/20 text-[#ffd700] font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-[#2a2e39]/30'
                        }`}>
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#2a2e39]">
                <button onClick={() => {
                  localStorage.removeItem('goldemy_is_logged_in');
                  localStorage.removeItem('goldemy_auth_token');
                  localStorage.removeItem('goldemy_user_phone');
                  setIsLoggedIn(false);
                  setIsDrawerOpen(false);
                }} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer">
                  <LogOut className="h-4 w-4" />
                  <span>خروج از حساب</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── TOASTS ── */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div key={toast.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
              <div className={`p-3.5 rounded-xl flex gap-3 items-start justify-between border-y border-l backdrop-blur-md ${
                toast.type === 'success' ? 'bg-emerald-900/90 border-emerald-500/30 border-r-4 border-r-emerald-500 text-emerald-100'
                : toast.type === 'error' ? 'bg-red-900/90 border-red-500/30 border-r-4 border-r-red-500 text-red-100'
                : 'bg-amber-900/90 border-amber-500/30 border-r-4 border-r-amber-500 text-amber-100'
              }`}>
                <div className="flex gap-2.5 items-start">
                  {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 flex-shrink-0" />}
                  {toast.type === 'error' && <X className="h-4 w-4 flex-shrink-0" />}
                  {toast.type === 'info' && <Info className="h-4 w-4 flex-shrink-0" />}
                  <span className="text-xs font-bold leading-relaxed">{toast.message}</span>
                </div>
                <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-white p-0.5 hover:bg-white/10 rounded transition-all flex-shrink-0 cursor-pointer">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}