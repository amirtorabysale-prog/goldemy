/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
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
import DashboardJournalComponent from './components/DashboardJournalComponent.js';
import MarketRadarComponent from './components/MarketRadarComponent.js';
import TradersLeagueComponent from './components/TradersLeagueComponent.js';
import LandingPageComponent from './components/LandingPageComponent.js';
import OnboardingWizardComponent from './components/OnboardingWizardComponent.js';
import CommunityForumComponent from './components/CommunityForumComponent.js';
import UserProfileComponent from './components/UserProfileComponent.js';
import { AnimatePresence, motion } from 'motion/react';
import { 
  Coins, 
  Flame, 
  HelpCircle, 
  ShieldAlert, 
  AlertCircle, 
  CheckCircle2, 
  Info, 
  X, 
  Wifi, 
  WifiOff, 
  ArrowLeftRight,
  TrendingUp,
  Activity,
  Bell,
  Home,
  Grid,
  Book,
  Award,
  Settings,
  MessageSquare,
  LogOut,
  User,
  Menu
} from 'lucide-react';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

export default function App() {
  // Connected real-time pricing states with high-frequency stream & local fallback simulation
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
  const [isOnboarded, setIsOnboarded] = useState<boolean>(() => {
    return localStorage.getItem('goldemy_is_onboarded') === 'true';
  });
  const [userPhone, setUserPhone] = useState(() => {
    return localStorage.getItem('goldemy_user_phone') || '';
  });
  const [userEmail, setUserEmail] = useState(() => {
    return localStorage.getItem('goldemy_user_email') || '';
  });

  const handleLoginSuccess = (phone: string, email: string) => {
    setIsLoggedIn(true);
    setUserPhone(phone);
    setUserEmail(email);
    addToast('ورود شما با موفقیت انجام شد و حساب معاملاتی فعال گردید.', 'success');
  };
  const [chartTab, setChartTab] = useState<'tradingview' | 'interactive'>('tradingview');
  const [bottomTab, setBottomTab] = useState<'positions' | 'history'>('positions');
  const [usePolling, setUsePolling] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [isProfileHovered, setIsProfileHovered] = useState(false);
  const [globalXp, setGlobalXp] = useState(() => {
    const saved = localStorage.getItem('goldemy_xp_points');
    return saved ? parseInt(saved, 10) : 1950;
  });

  useEffect(() => {
    localStorage.setItem('goldemy_xp_points', globalXp.toString());
  }, [globalXp]);

  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('goldemy_xp_points');
      if (saved) {
        setGlobalXp(parseInt(saved, 10));
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('xpUpdate', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('xpUpdate', handleStorageChange);
    };
  }, []);

  // Initialize or fetch unique userId
  useEffect(() => {
    let userId = localStorage.getItem('goldemy_user_id');
    if (!userId) {
      userId = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('goldemy_user_id', userId);
    }
  }, []);

  // Connect to backend WebSocket server
  const connectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setConnection('CONNECTING');
    
    // Auto-detect protocol and hostname
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    // Set fallback timeout if connection takes more than 1.5 seconds
    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
    }
    connectTimeoutRef.current = setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN) {
        console.log('WebSocket connection timeout, falling back to HTTP Polling');
        setUsePolling(true);
      }
    }, 1500);

    ws.onopen = () => {
      setConnection('CONNECTED');
      setUsePolling(false); // Disable polling since WS works
      addToast('اتصال به درگاه معاملات طلا برقرار شد.', 'success');
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current);
      }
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
                // Update active candle
                return [...prev.slice(0, -1), updatedCandle];
              } else {
                // Append new candle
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
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onclose = () => {
      setConnection('DISCONNECTED');
      setUsePolling(true); // Fallback to REST polling if WebSocket closes
      // Retry connection every 4 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        connectWebSocket();
      }, 4000);
    };

    ws.onerror = (err) => {
      console.warn('WebSocket connection error (handled gracefully):', err);
      setConnection('DISCONNECTED');
      setUsePolling(true); // Fallback to HTTP Polling on error
    };
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current);
      }
    };
  }, []);

  // Poll server state if WebSocket is down
  useEffect(() => {
    if (!usePolling) return;

    let isSubscribed = true;
    const pollData = async () => {
      try {
        // 1. Fetch market data
        const marketRes = await fetch('/api/market-data');
        if (!marketRes.ok) throw new Error('Failed to fetch market data');
        const marketData = await marketRes.json();
        if (!isSubscribed) return;

        setTick(marketData.tick);
        setOrderBook(marketData.orderBook);
        setCandles(marketData.candles);
        setConnection('CONNECTED'); // Mark as connected since REST is working

        // 2. Fetch user state
        const userId = localStorage.getItem('goldemy_user_id') || 'default_trader';
        const userRes = await fetch(`/api/user-state?userId=${userId}`);
        if (userRes.ok && isSubscribed) {
          const userData = await userRes.json();
          setUserState(userData.state);
          // Show notifications if any
          if (userData.notifications && userData.notifications.length > 0) {
            userData.notifications.forEach((notif: any) => {
              addToast(notif.message, notif.type);
            });
          }
        }
      } catch (err) {
        console.warn('Polling error:', err);
        if (isSubscribed) {
          setConnection('DISCONNECTED');
        }
      }
    };

    pollData(); // run immediately
    const interval = setInterval(pollData, 1000); // Poll every 1s
    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, [usePolling]);

  // Dispatch actions to server
  const sendAction = async (action: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(action));
    } else if (usePolling) {
      // Send action via HTTP REST
      try {
        const userId = localStorage.getItem('goldemy_user_id') || 'default_trader';
        const res = await fetch('/api/action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userId,
            type: action.type,
            data: action.data
          })
        });
        if (res.ok) {
          const result = await res.json();
          setUserState(result.state);
          // Show notifications immediately
          if (result.notifications && result.notifications.length > 0) {
            result.notifications.forEach((notif: any) => {
              addToast(notif.message, notif.type);
            });
          }
        } else {
          addToast('خطا در ارسال درخواست به سرور.', 'error');
        }
      } catch (err) {
        console.error('Error sending REST action:', err);
        addToast('عدم اتصال به سرور! لطفا کمی صبر کنید.', 'error');
      }
    } else {
      addToast('عدم اتصال به سرور! لطفا کمی صبر کنید.', 'error');
    }
  };

  const handlePlaceOrder = (type: OrderType, amount: number, price: number) => {
    sendAction({
      type: 'PLACE_ORDER',
      data: { type, amount, price }
    });
  };

  const handleCancelOrder = (id: string) => {
    sendAction({
      type: 'CANCEL_ORDER',
      data: { id }
    });
  };

  const handleClosePosition = (id: string) => {
    sendAction({
      type: 'CLOSE_POSITION',
      data: { id }
    });
  };

  const handleResetAccount = () => {
    sendAction({ type: 'RESET_ACCOUNT' });
  };

  const handleDeposit = (amount: number) => {
    sendAction({
      type: 'DEPOSIT',
      data: { amount }
    });
  };

  // Toast System Helper
  const addToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Format to Persian digits
  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">
        <LandingPageComponent onLoginSuccess={handleLoginSuccess} />

        {/* TOAST NOTIFICATIONS OVERLAY */}
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 80, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                className="pointer-events-auto"
              >
                <div className={`p-4 rounded-xl flex gap-3.5 items-start justify-between border-y border-l backdrop-blur-md transition-all duration-300 ${
                  toast.type === 'success' 
                    ? 'bg-gradient-to-l from-[#0e211a]/95 to-[#08120e]/95 border-emerald-500/30 border-r-4 border-r-emerald-500 text-emerald-100 shadow-[0_4px_25px_rgba(0,255,136,0.12)]' 
                    : toast.type === 'error'
                    ? 'bg-gradient-to-l from-[#291415]/95 to-[#170a0b]/95 border-red-500/30 border-r-4 border-r-red-500 text-red-100 shadow-[0_4px_25px_rgba(239,68,68,0.12)]'
                    : 'bg-gradient-to-l from-[#1f1b0e]/95 to-[#120f08]/95 border-amber-500/30 border-r-4 border-r-amber-500 text-amber-100 shadow-[0_4px_25px_rgba(255,215,0,0.12)]'
                }`}>
                  <div className="flex gap-3 items-start">
                    {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5 animate-pulse" />}
                    {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5 animate-bounce" />}
                    {toast.type === 'info' && <Info className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />}
                    <span className="text-xs font-bold leading-relaxed">{toast.message}</span>
                  </div>
                  <button 
                    onClick={() => removeToast(toast.id)}
                    className="text-gray-400 hover:text-white p-1 hover:bg-white/10 rounded-lg transition-all flex-shrink-0 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  if (isLoggedIn && !isOnboarded) {
    return (
      <div className="min-h-screen bg-[#0d0f14] text-gray-300 font-sans flex flex-col overflow-x-hidden select-none" dir="rtl">
        <header className="bg-[#1e222d] border-b border-[#2a2e39] h-16 flex items-center justify-between px-6">
          <div className="flex items-center gap-2 mx-auto">
            <div className="w-9 h-9 bg-gradient-to-tr from-[#ffd700] to-[#b8860b] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.25)]">
              <span className="text-[#131722] font-black text-lg">G</span>
            </div>
            <span className="text-xl font-extrabold text-white tracking-tight font-sans">
              Gold<span className="text-[#ffd700]">emy</span>
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 flex items-center justify-center">
          <OnboardingWizardComponent 
            userPhone={userPhone}
            userEmail={userEmail}
            onComplete={(onboardingData) => {
              localStorage.setItem('goldemy_is_onboarded', 'true');
              localStorage.setItem('goldemy_onboarding_report', JSON.stringify(onboardingData));
              setIsOnboarded(true);
              setActiveTab('dashboard'); // Redirect to dashboard immediately after onboarding completes
              addToast('پرونده آموزشی هوشمند شما تشکیل شد. به سیستم‌عامل Goldemy خوش آمدید!', 'success');
            }}
          />
        </main>

        {/* TOAST NOTIFICATIONS OVERLAY */}
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 100, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 100, scale: 0.9 }}
                className="pointer-events-auto"
              >
                <div className={`p-4 rounded-xl shadow-xl flex gap-3 items-start justify-between border ${
                  toast.type === 'success' 
                    ? 'bg-[#131d1a] border-[#00ff88]/30 text-emerald-300' 
                    : toast.type === 'error'
                    ? 'bg-[#221315] border-red-400/30 text-red-300'
                    : 'bg-[#141823] border-[#2a2e39] text-[#ffd700]'
                }`}>
                  <div className="flex gap-2.5 items-start">
                    {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-[#00ff88] flex-shrink-0 mt-0.5" />}
                    {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />}
                    {toast.type === 'info' && <Info className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />}
                    <span className="text-xs font-semibold leading-relaxed">{toast.message}</span>
                  </div>
                  <button 
                    onClick={() => removeToast(toast.id)}
                    className="text-gray-400 hover:text-white p-0.5 hover:bg-white/5 rounded-md transition-colors flex-shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] font-sans flex flex-col select-none relative" dir="rtl">
      
      {/* 1. TOP MENU BAR (Fixed at top) */}
      <header className="bg-[#1e222d] border-b border-[#2a2e39] fixed top-0 left-0 right-0 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
        
        {/* Right side: Logo & Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Hamburger button for mobile */}
          <button 
            onClick={() => setIsDrawerOpen(true)}
            className="md:hidden p-1.5 text-gray-400 hover:text-[#ffd700] hover:bg-[#2a2e39]/50 rounded-lg transition-all duration-200 cursor-pointer"
            aria-label="منوی کاربری"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-tr from-[#ffd700] to-[#b8860b] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.25)]">
              <span className="text-[#131722] font-black text-lg">G</span>
            </div>
            <span className="text-xl font-extrabold text-white tracking-tight font-sans">
              Gold<span className="text-[#ffd700]">emy</span>
            </span>
          </div>
        </div>

        {/* Center: Live Price Ticker displaying requested items (Live Gold Price, Dollar, Global Gold) */}
        <div className="hidden lg:flex items-center gap-6 text-xs bg-[#131722] border border-[#2a2e39] rounded-full py-1.5 px-6">
          <div className="flex items-center gap-2">
            <span className="text-[#8e929e]">مظنه طلا:</span>
            <span 
              className="font-bold font-mono tracking-wider transition-colors duration-200"
              style={{ color: tickColors.mazne }}
            >
              {formatPersian(liveMaznePrice)}
            </span>
            <span className="text-[10px] text-gray-400 font-normal">تومان</span>
          </div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-2">
            <span className="text-[#8e929e]">دلار:</span>
            <span 
              className="font-bold font-mono tracking-wider transition-colors duration-200"
              style={{ color: tickColors.usd }}
            >
              {formatPersian(usdIrtPrice)}
            </span>
            <span className="text-[10px] text-gray-400 font-normal">تومان</span>
          </div>
          <div className="h-3 w-px bg-[#2a2e39]" />
          <div className="flex items-center gap-2">
            <span className="text-[#8e929e]">انس جهانی:</span>
            <span 
              className="font-bold font-mono tracking-wider transition-colors duration-200"
              style={{ color: tickColors.goldSpot }}
            >
              {globalGoldSpot.toLocaleString('fa-IR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-[10px] text-gray-400 font-normal">دلار</span>
          </div>
        </div>

        {/* Left side: Notifications, Profile, Demo Balance */}
        <div className="flex items-center gap-4">
          
          {/* Demo Balance badge */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
            <Coins className="h-4 w-4 text-emerald-400" />
            <span className="hidden sm:inline">سرمایه مجازی:</span>
            <span className="font-mono text-white text-sm">
              {userState ? formatPersian(userState.rialBalance) : "۵۰۰,۰۰۰,۰۰۰"}
            </span>
            <span>تومان</span>
          </div>

          {/* AI Notifications Bell */}
          <button className="relative p-2 text-gray-400 hover:text-[#ffd700] hover:bg-[#2a2e39]/50 rounded-lg transition-all duration-200 group">
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#1e222d] shadow-[0_0_10px_rgba(239,68,68,0.5)] group-hover:scale-110 transition-transform" />
            <div className="absolute right-0 top-full mt-2 w-72 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 shadow-2xl opacity-0 translate-y-2 pointer-events-none group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-300 z-50 text-right">
              <h5 className="text-xs font-bold text-white mb-2">اعلان‌های هوشمند Goldemy</h5>
              <p className="text-[11px] text-gray-400 leading-relaxed">سیگنال هوش مصنوعی: نوسانات شدید در مظنه به دلیل افزایش ۱.۲ درصدی اونس جهانی طلا رصد شد.</p>
            </div>
          </button>

          {/* 3. USER AVATAR WITH HOVER DROPDOWN */}
          <div 
            className="relative"
            onMouseEnter={() => setIsProfileHovered(true)}
            onMouseLeave={() => setIsProfileHovered(false)}
          >
            <button
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 p-1 rounded-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] transition-all duration-200 cursor-pointer"
            >
              <img 
                src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150" 
                alt="کاربر" 
                className="w-7 h-7 rounded-full object-cover border border-[#ffd700]"
              />
              <span className="text-[11px] font-bold text-gray-300 hidden sm:inline px-1">پروفایل</span>
            </button>

            {/* Hover Dropdown */}
            <AnimatePresence>
              {isProfileHovered && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-full mt-2 w-64 bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 shadow-2xl z-50 text-right"
                >
                  <div className="border-b border-[#2a2e39] pb-3 mb-3">
                    <h4 className="text-xs font-black text-white">پروفایل کاربری</h4>
                    <p className="text-[10px] text-gray-400 mt-0.5" dir="ltr">{userPhone || '۰۹۱۲۳۴۵۶۷۸۹'}</p>
                  </div>
                  
                  <div className="space-y-2 mb-3">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-400">سطح شبیه‌ساز:</span>
                      <span className="text-[#ffd700] font-bold">
                        {globalXp >= 3000 ? 'امیر بازار طلا' : globalXp >= 2200 ? 'معامله‌گر مجرب' : globalXp >= 1500 ? 'کارآموز بازار' : 'ترید نوپای حجره'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-400">موجودی کل:</span>
                      <span className="text-emerald-400 font-bold font-mono">
                        {userState ? formatPersian(userState.rialBalance) : "۵۰۰,۰۰۰,۰۰۰"} تومان
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-400">امتیازات:</span>
                      <span className="text-purple-400 font-bold font-mono">{formatPersian(globalXp)} XP</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setIsProfileHovered(false);
                    }}
                    className="w-full bg-gradient-to-r from-[#ffd700] to-[#b8860b] hover:from-yellow-400 hover:to-amber-500 text-[#131722] font-black text-center py-2 rounded-xl text-xs transition-all cursor-pointer block"
                  >
                    ورود به صفحه پروفایل من
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </header>

      <div className="flex flex-1 pt-16">

        {/* 2. RIGHT SIDEBAR (Fixed, 250px width - Styled as a Desktop OS Dock) */}
        <aside className="hidden md:flex w-[250px] bg-[#1e222d] border-l border-[#2a2e39] fixed right-0 top-16 bottom-0 flex-col justify-between z-40 shadow-[2px_0_15px_rgba(0,0,0,0.3)]">
          <div className="py-6 px-3 space-y-4">
            
            {/* System OS Header */}
            <div className="px-3 pb-3 border-b border-[#2a2e39]/50 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">محیط کاری گلدِمی OS</span>
              <span className="flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                ONLINE
              </span>
            </div>

            <div className="space-y-1.5">
              {[
                { id: 'dashboard', label: 'داشبورد کاربری', icon: Home, badge: 'جدید' },
                { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
                { id: 'journal', label: 'ژورنال هوشمند', icon: Book },
                { id: 'forum', label: 'تالار گفتگو', icon: MessageSquare, badge: 'داغ' },
                { id: 'academy', label: 'آکادمی و رادار', icon: Award },
                { id: 'league', label: 'لیگ معامله‌گران', icon: Award },
                { id: 'settings', label: 'تنظیمات دمو', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs transition-all duration-300 text-right group relative overflow-hidden border ${
                      isActive
                        ? 'bg-[#131722] border-amber-500/30 text-[#ffd700] font-black shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]'
                        : 'border-transparent text-[#8e929e] hover:text-white hover:bg-[#2a2e39]/30 hover:border-[#2a2e39]/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-4.5 w-4.5 transition-transform duration-300 group-hover:scale-110 ${
                        isActive ? 'text-[#ffd700]' : 'text-gray-400 group-hover:text-gray-300'
                      }`} />
                      <span>{item.label}</span>
                    </div>

                    {item.badge && !isActive && (
                      <span className="text-[8px] bg-purple-500 text-white font-bold px-1.5 py-0.5 rounded-full animate-pulse">
                        {item.badge}
                      </span>
                    )}

                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_#ffd700]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Daily Workflow Checklist - OS Widgets style */}
            <div className="px-3 pt-3 border-t border-[#2a2e39]/40 space-y-2">
              <span className="text-[9px] font-bold text-gray-500 block">گردش کار امروز معامله‌گر:</span>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-gray-400">۱. بررسی حباب مظنه</span>
                  <span className="text-emerald-400 font-bold">✓ انجام شد</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-gray-400">۲. ثبت ژورنال روانشناسی</span>
                  <span className="text-amber-400 font-bold">● منتظر ثبت</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-gray-400">۳. معما و چالش روزانه</span>
                  <span className="text-gray-500">○ باقی‌مانده</span>
                </div>
              </div>
            </div>

          </div>

          <div className="p-4 border-t border-[#2a2e39] bg-[#171d2b]/30">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#ffd700] shadow-[0_0_8px_rgba(255,215,0,0.5)]" />
              <span className="text-xs font-bold text-white">سیستم‌عامل Goldemy OS</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              اولین محیط شبیه‌ساز معاملاتی و سیستم‌عامل جامع رشد معامله‌گران طلای آب‌شده در ایران.
            </p>
          </div>
        </aside>

        {/* 3. MAIN CONTENT AREA (Left of sidebar, taking remaining width) */}
        <main className="flex-1 mr-0 md:mr-[250px] p-4 md:p-6 min-h-[calc(100vh-64px)] overflow-y-auto bg-[#131722] text-[#d1d4dc]">
          
          {connection === 'DISCONNECTED' && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-200 p-4 rounded-xl mb-6 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-red-400 flex-shrink-0 animate-bounce" />
                <span>اتصال شما با مرکز پردازش معاملات سبزه میدان قطع شده است. سیستم در حال تلاش برای بازنشانی اتصال است...</span>
              </div>
              <button 
                onClick={connectWebSocket}
                className="bg-red-500 hover:bg-red-600 text-white font-bold py-1.5 px-4 rounded-lg"
              >
                اتصال فوری
              </button>
            </div>
          )}

          {/* DYNAMIC VIEW ROUTER */}
          {activeTab === 'terminal' ? (
            /* TERMINAL VIEW: Render our gorgeous functional charts, orderbook, entry panels */
            <div className="space-y-6">
              
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Activity className="h-5 w-5 text-[#ffd700]" />
                    اتاق معاملاتی سبزه میدان (دمو آموزشی)
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">تکنولوژی شبیه‌سازی ثانیه‌ای نرخ مظنه ۱۷ عیار آب‌شده بر اساس اونس جهانی و دلار</p>
                </div>

                <div className="flex items-center gap-2 bg-[#1e222d] border border-[#2a2e39] py-1 px-3 rounded-lg text-xs">
                  <span className="text-gray-400">عیار مبنا:</span>
                  <span className="text-[#ffd700] font-bold">۱۷ عیار (۷۰۵)</span>
                </div>
              </div>

              {/* Premium Flex Layout: Chart 70% width, Order Book 15%, Order Panel 15% */}
              <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
                
                {/* 1. Chart Section (70% width, Left side) */}
                <div id="terminal-chart-section" className="w-full lg:w-[70%] flex flex-col h-[525px] bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden shadow-lg">
                  {/* Chart Header Toggles */}
                  <div className="border-b border-[#2a2e39] bg-[#1e222d] p-3 flex justify-between items-center select-none">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-white">نمودار قیمت طلا</span>
                      <div className="flex gap-1 bg-[#121620] p-0.5 rounded border border-[#2a2e39]">
                        <button
                          onClick={() => setChartTab('tradingview')}
                          className={`px-2 py-1 text-[10px] rounded transition-colors ${
                            chartTab === 'tradingview'
                              ? 'bg-[#2a2e39] text-[#ffd700] font-bold'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          چارت زنده TradingView
                        </button>
                        <button
                          onClick={() => setChartTab('interactive')}
                          className={`px-2 py-1 text-[10px] rounded transition-colors ${
                            chartTab === 'interactive'
                              ? 'bg-[#2a2e39] text-[#ffd700] font-bold'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          نمودار شبیه‌ساز گلدِمی
                        </button>
                      </div>
                    </div>
                    {chartTab === 'tradingview' && (
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-gray-500 bg-[#121620]/60 px-2 py-0.5 rounded border border-[#2a2e39]/50">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>TV-FEED-OK</span>
                      </div>
                    )}
                  </div>

                  {/* Chart Body Canvas */}
                  <div className="flex-1 relative overflow-hidden bg-[#131722]">
                    {chartTab === 'tradingview' ? (
                      /* HIGH-FIDELITY TRADINGVIEW MOCKUP CONTAINER WITH PLACEHOLDER TEXT */
                      <div className="absolute inset-0 flex flex-col justify-between p-4 bg-[#131722]">
                        {/* Fake trading view toolbar */}
                        <div className="flex items-center justify-between text-[11px] text-gray-400 border-b border-[#2a2e39]/40 pb-2 select-none">
                          <div className="flex items-center gap-3">
                            <span className="text-[#ffd700] font-bold">مظنه طلای آب‌شده / IRR</span>
                            <span>1m</span>
                            <span>5m</span>
                            <span className="text-white bg-[#2a2e39] px-1.5 py-0.5 rounded font-bold">15m</span>
                            <span>1h</span>
                            <span>4h</span>
                            <span>D</span>
                            <span className="border-r border-[#2a2e39] h-3 mx-1" />
                            <span>اندیکاتورها</span>
                            <span>الگوها</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span>تنظیمات</span>
                            <span>تمام‌صفحه</span>
                          </div>
                        </div>

                        {/* Fake canvas with centered required text */}
                        <div className="flex-1 relative border border-[#2a2e39]/10 rounded-lg bg-[#141823] flex items-center justify-center select-none overflow-hidden mt-2">
                          <div className="absolute inset-0 grid grid-cols-12 grid-rows-8 opacity-[0.03] pointer-events-none">
                            {Array.from({ length: 96 }).map((_, i) => (
                              <div key={i} className="border-t border-r border-white" />
                            ))}
                          </div>

                          {/* Fake candlesticks visual */}
                          <div className="absolute inset-0 flex items-center justify-around px-8 opacity-[0.08] pointer-events-none">
                            <div className="w-2 h-16 bg-red-500 relative"><div className="absolute left-1/2 -translate-x-1/2 top-[-20px] bottom-[-20px] w-[1px] bg-red-500" /></div>
                            <div className="w-2 h-24 bg-emerald-500 relative"><div className="absolute left-1/2 -translate-x-1/2 top-[-10px] bottom-[-10px] w-[1px] bg-emerald-500" /></div>
                            <div className="w-2 h-12 bg-red-500 relative"><div className="absolute left-1/2 -translate-x-1/2 top-[-15px] bottom-[-15px] w-[1px] bg-red-500" /></div>
                            <div className="w-2 h-32 bg-emerald-500 relative"><div className="absolute left-1/2 -translate-x-1/2 top-[-5px] bottom-[-5px] w-[1px] bg-emerald-500" /></div>
                            <div className="w-2 h-20 bg-emerald-500 relative"><div className="absolute left-1/2 -translate-x-1/2 top-[-30px] bottom-[-15px] w-[1px] bg-emerald-500" /></div>
                          </div>

                          {/* REQUIRED PLACEHOLDER TEXT */}
                          <div className="text-center z-10 space-y-3 bg-[#131722]/90 p-6 rounded-2xl border border-[#2a2e39] max-w-sm shadow-2xl">
                            <h3 className="text-white text-base font-bold tracking-wider font-mono">چارت زنده TradingView</h3>
                            <p className="text-xs text-gray-400 leading-relaxed font-sans">
                              اتصال زنده به چارت طلای آب‌شده ایران مبتنی بر نوسانات دلار سبزه میدان و انس بازار جهانی طلا.
                            </p>
                            <div className="text-[10px] text-amber-500 font-mono flex justify-center gap-2">
                              <span>آخرین مظنه طلا:</span>
                              <strong>{formatPersian(tick ? tick.price : 14250000)} تومان</strong>
                            </div>
                          </div>
                        </div>

                        {/* Fake bottom axis */}
                        <div className="flex justify-between text-[9px] text-gray-500 pt-2 font-mono select-none">
                          <span>۰۹:۰۰</span>
                          <span>۱۰:۰۰</span>
                          <span>۱۱:۰۰</span>
                          <span>۱۲:۰۰</span>
                          <span>۱۳:۰۰</span>
                          <span>۱۴:۰۰</span>
                          <span>۱۵:۰۰</span>
                          <span>۱۶:۰۰</span>
                        </div>
                      </div>
                    ) : (
                      /* REAL WORKING INTERACTIVE LIGHTWEIGHT CANDLE CHART */
                      <div className="absolute inset-0 p-4">
                        <TradingChart candles={candles} />
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Order Book / Depth of Market (15% width, Middle) */}
                <div id="terminal-orderbook-section" className="w-full lg:w-[15%]">
                  {orderBook && tick ? (
                    <OrderBookComponent 
                      orderBook={orderBook}
                      tick={tick}
                      onPriceSelect={(price) => setSelectedPrice(price)}
                    />
                  ) : (
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[525px] flex items-center justify-center">
                      در حال دریافت اطلاعات عمق بازار...
                    </div>
                  )}
                </div>

                {/* 3. Order Entry Panel (15% width, Right side) */}
                <div id="terminal-orderentry-section" className="w-full lg:w-[15%]">
                  {userState && tick ? (
                    <OrderEntryPanel
                      currentPrice={tick.price}
                      rialBalance={userState.rialBalance}
                      goldBalance={userState.goldBalance}
                      onPlaceOrder={handlePlaceOrder}
                      selectedPrice={selectedPrice}
                    />
                  ) : (
                    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center text-gray-500 text-xs h-[525px] flex items-center justify-center">
                      در حال ارتباط با موتور ثبت سفارش...
                    </div>
                  )}
                </div>

              </div>

              {/* 4. Bottom Panel (Full width, bottom 20% of screen): Tabbed container */}
              <div id="terminal-bottom-panel" className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden shadow-lg">
                <div className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-1.5 flex justify-between items-center select-none">
                  <div className="flex gap-4">
                    <button
                      onClick={() => setBottomTab('positions')}
                      className={`py-3 text-xs font-bold transition-all border-b-2 relative ${
                        bottomTab === 'positions'
                          ? 'text-[#ffd700] border-[#ffd700]'
                          : 'text-gray-400 border-transparent hover:text-white'
                      }`}
                    >
                      موقعیت‌های باز تعهدی ({(userState?.positions.length || 0).toLocaleString('fa-IR')})
                    </button>
                    <button
                      onClick={() => setBottomTab('history')}
                      className={`py-3 text-xs font-bold transition-all border-b-2 relative ${
                        bottomTab === 'history'
                          ? 'text-[#ffd700] border-[#ffd700]'
                          : 'text-gray-400 border-transparent hover:text-white'
                      }`}
                    >
                      تاریخچه سفارشات و معاملات
                    </button>
                  </div>
                  
                  {userState && (
                    <div className="flex items-center gap-4 text-xs font-mono">
                      <span className="text-gray-400">سود کل سبد:</span>
                      <span className={`font-bold ${
                        userState.positions.reduce((sum, p) => sum + (p.pnl || 0), 0) >= 0 ? 'text-[#00ff88]' : 'text-red-400'
                      }`}>
                        {formatPersian(userState.positions.reduce((sum, p) => sum + (p.pnl || 0), 0))} تومان
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-[#131722]/40 min-h-[160px]">
                  {bottomTab === 'positions' ? (
                    /* Positions Tab Content */
                    <div className="overflow-x-auto">
                      {!userState || userState.positions.length === 0 ? (
                        <div className="py-12 text-center text-gray-500 text-xs space-y-2">
                          <Coins className="h-8 w-8 text-gray-600 mx-auto opacity-40" />
                          <p>هیچ موقعیت تعهدی بازی در سبد شما وجود ندارد.</p>
                          <p className="text-[10px] text-gray-600">می‌توانید با استفاده از کادر ثبت سفارش در بالا، موقعیت تعهدی جدید باز کنید.</p>
                        </div>
                      ) : (
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="text-gray-400 border-b border-[#2a2e39] pb-2">
                              <th className="pb-3 pr-2 font-medium">نوع موقعیت</th>
                              <th className="pb-3 font-medium">مقدار (گرم)</th>
                              <th className="pb-3 font-medium">قیمت بازکردن</th>
                              <th className="pb-3 font-medium">قیمت جاری</th>
                              <th className="pb-3 font-medium">سود / زیان شناور</th>
                              <th className="pb-3 pl-2 text-left font-medium">عملیات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                            {userState.positions.map((pos) => {
                              const isBuy = pos.type === 'BUY';
                              const pnl = pos.pnl || 0;
                              return (
                                <tr key={pos.id} className="hover:bg-white/5 transition-colors">
                                  <td className="py-3 pr-2">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                      isBuy ? 'bg-[#00ff88]/10 text-[#00ff88]' : 'bg-red-500/10 text-red-400'
                                    }`}>
                                      {isBuy ? 'خرید (تعهدی)' : 'فروش (تعهدی)'}
                                    </span>
                                  </td>
                                  <td className="py-3 text-white font-semibold">{formatPersian(pos.amount, 2)} گرم</td>
                                  <td className="py-3 text-gray-300">{formatPersian(pos.entryPrice)} ت</td>
                                  <td className="py-3 text-gray-300">
                                    {tick ? formatPersian(tick.price) : formatPersian(pos.entryPrice)} ت
                                  </td>
                                  <td className={`py-3 font-bold ${pnl >= 0 ? 'text-[#00ff88]' : 'text-red-400'}`}>
                                    {pnl >= 0 ? '+' : ''}{formatPersian(pnl)} ت
                                  </td>
                                  <td className="py-3 pl-2 text-left">
                                    <button
                                      onClick={() => handleClosePosition(pos.id)}
                                      className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-400 text-[10px] font-bold py-1 px-3 rounded-md transition-all cursor-pointer"
                                    >
                                      تسویه فوری
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  ) : (
                    /* History Tab Content */
                    <div className="space-y-6">
                      {/* Active Pending limit orders */}
                      <div>
                        <h4 className="text-[11px] font-bold text-gray-400 mb-3 select-none flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                          سفارش‌های معلق فعال (لیمیت)
                        </h4>
                        {!userState || userState.orders.length === 0 ? (
                          <div className="py-4 text-center text-gray-600 text-[11px] bg-[#121620]/30 rounded-lg border border-[#2a2e39]/40 select-none">
                            هیچ سفارش شرطی یا معلقی ثبت نشده است.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-right text-xs">
                              <thead>
                                <tr className="text-gray-500 border-b border-[#2a2e39]/40 pb-2">
                                  <th className="pb-2 font-medium">نوع سفارش</th>
                                  <th className="pb-2 font-medium">مقدار (گرم)</th>
                                  <th className="pb-2 font-medium">قیمت هدف</th>
                                  <th className="pb-2 font-medium">قیمت جاری بازار</th>
                                  <th className="pb-2 text-left font-medium">عملیات</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                                {userState.orders.map((order) => {
                                  const isBuy = order.type === 'BUY';
                                  return (
                                    <tr key={order.id} className="hover:bg-white/5 transition-colors">
                                      <td className="py-2.5">
                                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                                          isBuy ? 'text-[#00ff88] bg-[#00ff88]/5' : 'text-red-400'
                                        }`}>
                                          {isBuy ? 'خرید (لیمیت)' : 'فروش (لیمیت)'}
                                        </span>
                                      </td>
                                      <td className="py-2.5 text-white">{formatPersian(order.amount, 2)} گرم</td>
                                      <td className="py-2.5 text-[#ffd700]">{formatPersian(order.price)} ت</td>
                                      <td className="py-2.5 text-gray-400">{tick ? formatPersian(tick.price) : '-'} ت</td>
                                      <td className="py-2.5 text-left">
                                        <button
                                          onClick={() => handleCancelOrder(order.id)}
                                          className="text-gray-400 hover:text-red-400 text-[10px] py-0.5 px-2 rounded border border-gray-600 hover:border-red-500/50 transition-all cursor-pointer"
                                        >
                                          لغو سفارش
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Completed / Closed Trades history */}
                      <div>
                        <h4 className="text-[11px] font-bold text-gray-400 mb-3 select-none flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          تاریخچه معاملات نهایی شده
                        </h4>
                        {!userState || userState.completedTrades.length === 0 ? (
                          <div className="py-4 text-center text-gray-600 text-[11px] bg-[#121620]/30 rounded-lg border border-[#2a2e39]/40 select-none">
                            هنوز معامله تسویه شده‌ای ثبت نشده است.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-right text-xs">
                              <thead>
                                <tr className="text-gray-500 border-b border-[#2a2e39]/40 pb-2">
                                  <th className="pb-2 font-medium">نوع معامله</th>
                                  <th className="pb-2 font-medium">مقدار (گرم)</th>
                                  <th className="pb-2 font-medium">قیمت ورود</th>
                                  <th className="pb-2 font-medium">قیمت تسویه</th>
                                  <th className="pb-2 font-medium text-left">سود و زیان تحقق یافته</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                                {userState.completedTrades.slice(-5).reverse().map((trade) => {
                                  const isBuy = trade.type === 'BUY';
                                  const pnl = trade.pnl;
                                  return (
                                    <tr key={trade.id} className="hover:bg-white/5 transition-colors">
                                      <td className="py-2">
                                        <span className={`text-[10px] ${
                                          isBuy ? 'text-emerald-400' : 'text-red-400'
                                        }`}>
                                          {isBuy ? 'خرید / تسویه فروش' : 'فروش / تسویه خرید'}
                                        </span>
                                      </td>
                                      <td className="py-2 text-white">{formatPersian(trade.amount, 2)} گرم</td>
                                      <td className="py-2 text-gray-400">{formatPersian(trade.entryPrice)} ت</td>
                                      <td className="py-2 text-gray-400">{formatPersian(trade.exitPrice)} ت</td>
                                      <td className={`py-2 text-left font-bold ${pnl >= 0 ? 'text-[#00ff88]' : 'text-red-400'}`}>
                                        {pnl >= 0 ? '+' : ''}{formatPersian(pnl)} ت
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          ) : activeTab === 'profile' ? (
            userState ? (
              <UserProfileComponent 
                userState={userState}
                globalXp={globalXp}
                userPhone={userPhone}
                userEmail={userEmail}
                onResetAccount={handleResetAccount}
                onDeposit={handleDeposit}
                currentPrice={tick?.price}
                onLogout={() => {
                  localStorage.removeItem('goldemy_is_logged_in');
                  setIsLoggedIn(false);
                  addToast('خروج با موفقیت انجام شد.', 'info');
                }}
                addToast={addToast}
              />
            ) : (
              <div className="text-center p-12 text-gray-500">در حال بارگذاری پروفایل...</div>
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
          ) : activeTab === 'journal' ? (
            <DashboardJournalComponent />
          ) : activeTab === 'forum' ? (
            <CommunityForumComponent />
          ) : activeTab === 'academy' ? (
            <MarketRadarComponent userState={userState} sendAction={sendAction} />
          ) : activeTab === 'league' ? (
            <TradersLeagueComponent />
          ) : (
            /* OTHER VIEWS: Render gorgeous custom views centering the exact required placeholder text */
            <div className="space-y-6">
              
              {/* Header section based on tab */}
              <div className="flex items-center justify-between border-b border-[#2a2e39] pb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    {activeTab === 'dashboard' && <Home className="h-6 w-6 text-[#ffd700]" />}
                    {activeTab === 'journal' && <Book className="h-6 w-6 text-[#ffd700]" />}
                    {activeTab === 'academy' && <Award className="h-6 w-6 text-[#ffd700]" />}
                    {activeTab === 'league' && <Award className="h-6 w-6 text-[#ffd700]" />}
                    {activeTab === 'settings' && <Settings className="h-6 w-6 text-[#ffd700]" />}
                    <span>
                      {activeTab === 'dashboard' && 'داشبورد کاربری'}
                      {activeTab === 'journal' && 'ژورنال هوشمند معاملات'}
                      {activeTab === 'academy' && 'آکادمی و رادار بازار طلا'}
                      {activeTab === 'league' && 'لیگ رقابتی معامله‌گران'}
                      {activeTab === 'settings' && 'تنظیمات حساب کاربری'}
                    </span>
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    {activeTab === 'dashboard' && 'نمای کلی دارایی‌ها، سود و زیان تجمیعی و تحلیل هوش مصنوعی از رفتار معاملاتی شما'}
                    {activeTab === 'journal' && 'ثبت یادداشت‌ها، تحلیل روانشناسی معاملات باز و بسته شده و اصلاح استراتژی‌های فردی'}
                    {activeTab === 'academy' && 'آموزش فرمول‌های محاسباتی بازار طلا (مظنه به ۱۸ عیار، حباب طلا و محاسبات اونس جهانی)'}
                    {activeTab === 'league' && 'جایگاه شما در جدول رده‌بندی معامله‌گران آزمایشی گلدِمی و کسب نشان‌های افتخار'}
                    {activeTab === 'settings' && 'تنظیمات شبیه‌ساز، شارژ دلخواه حساب مجازی و ریست استارت‌آپ سبد سرمایه‌گذاری'}
                  </p>
                </div>
              </div>

              {/* Elegant Bento Grid containing placeholder card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1. Primary Big Area containing the EXACT critical placeholder requirement */}
                <div className="md:col-span-2 bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 md:p-8 min-h-[400px] flex flex-col justify-start text-right shadow-lg relative overflow-hidden">
                  {activeTab === 'settings' ? (
                    <div className="w-full text-right space-y-6">
                      <h3 className="text-base font-black text-white border-b border-[#2a2e39] pb-3 flex items-center gap-2">
                        <Settings className="h-5 w-5 text-[#ffd700]" />
                        <span>پیکربندی حساب دمو و مدیریت نشست فعال</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-[#131722] p-4 rounded-xl border border-[#2a2e39]/60 space-y-1">
                          <span className="text-[11px] text-gray-500 block">شماره همراه متصل:</span>
                          <span className="text-xs font-bold font-mono text-white block">{userPhone || '۰۹۱۲۳۴۵۶۷۸۹'}</span>
                        </div>
                        <div className="bg-[#131722] p-4 rounded-xl border border-[#2a2e39]/60 space-y-1">
                          <span className="text-[11px] text-gray-500 block">ایمیل دریافت اعلانات هوشمند:</span>
                          <span className="text-xs font-bold font-mono text-white block">{userEmail || 'user@goldemy.ir'}</span>
                        </div>
                      </div>

                      <div className="bg-[#131722] p-4 rounded-xl border border-[#2a2e39]/60 space-y-3">
                        <h4 className="text-xs font-bold text-white">شارژ سریع موجودی شبیه‌ساز:</h4>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => {
                              handleDeposit(50000000);
                              addToast('۵۰ میلیون تومان به حساب مجازی شما واریز شد.', 'success');
                            }}
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] py-2 px-3.5 rounded-lg cursor-pointer transition-all"
                          >
                            💵 شارژ ۵۰,۰۰۰,۰۰۰ تومان
                          </button>
                          <button
                            onClick={() => {
                              handleResetAccount();
                              addToast('حساب معاملاتی شما به حالت اولیه بازنشانی شد.', 'info');
                            }}
                            className="bg-[#1e222d] hover:bg-[#2a2e39] text-gray-300 border border-[#2a2e39] font-bold text-[11px] py-2 px-3.5 rounded-lg cursor-pointer transition-all"
                          >
                            🔄 ریست کامل دارایی‌ها
                          </button>
                        </div>
                      </div>

                      <div className="bg-red-500/5 border border-red-500/15 p-5 rounded-xl space-y-3">
                        <div className="space-y-1">
                          <h4 className="text-xs font-black text-red-400">خروج از حساب کاربری</h4>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            با خروج از حساب کاربری، مجدداً به صفحه اولیه معرفی سایت منتقل خواهید شد و می‌توانید فرایند عضویت با شماره همراه و دریافت کد را مجدداً آزمایش کنید.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            localStorage.removeItem('goldemy_is_logged_in');
                            setIsLoggedIn(false);
                            addToast('خروج با موفقیت انجام شد.', 'info');
                          }}
                          className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-black text-[11px] py-2 px-4 rounded-lg cursor-pointer transition-all flex items-center gap-1.5"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>خروج و انتقال به صفحه معرفی سایت (Landing)</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center w-full py-12">
                      <div className="w-16 h-16 rounded-full bg-[#2a2e39]/50 flex items-center justify-center mb-6 border border-[#2a2e39]">
                        {activeTab === 'dashboard' && <Home className="h-8 w-8 text-[#ffd700]" />}
                        {activeTab === 'journal' && <Book className="h-8 w-8 text-[#ffd700]" />}
                        {activeTab === 'academy' && <Award className="h-8 w-8 text-[#ffd700]" />}
                        {activeTab === 'league' && <Award className="h-8 w-8 text-[#ffd700]" />}
                        {activeTab === 'settings' && <Settings className="h-8 w-8 text-[#ffd700]" />}
                      </div>

                      <h3 className="text-xl font-bold text-white mb-2">
                        {activeTab === 'dashboard' && 'داشبورد هوشمند Goldemy'}
                        {activeTab === 'journal' && 'ژورنال روانشناسی و یادگیری'}
                        {activeTab === 'academy' && 'رادار و فرمول‌های طلایی'}
                        {activeTab === 'league' && 'رده‌بندی معامله‌گران برتر'}
                      </h3>

                      {/* CRITICAL REQUIRED PLACEHOLDER TEXT */}
                      <p className="text-emerald-400 font-bold text-base bg-emerald-500/10 border border-emerald-500/20 px-6 py-2.5 rounded-xl shadow-inner mt-4 mb-4 tracking-wide">
                        محتوای صفحه اینجا قرار میگیرد
                      </p>

                      <p className="text-xs text-gray-400 max-w-sm mt-3 leading-relaxed">
                        این صفحه به عنوان بخشی از ساختار کلی اپلیکیشن طراحی شده است. در به‌روزرسانی‌های آتی، ماژول‌های تحلیل هوشمند و گزارشات تفصیلی به این کادر اضافه خواهند شد.
                      </p>
                    </div>
                  )}
                </div>

                {/* 2. Secondary Context / Preview Area */}
                <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 flex flex-col justify-between shadow-lg">
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-white pb-3 border-b border-[#2a2e39]">اطلاعات تکمیلی شبیه‌ساز</h4>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-400">سرمایه کل:</span>
                        <span className="font-mono font-semibold text-white">۵۰۰,۰۰۰,۰۰۰ تومان</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-400">موجودی طلا:</span>
                        <span className="font-mono font-semibold text-[#ffd700]">
                          {userState ? formatPersian(userState.goldBalance, 2) : "۱۲۵.۵"} گرم
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-400">وضعیت پیشرفت:</span>
                        <span className="text-emerald-400 font-bold">آماده یادگیری</span>
                      </div>
                    </div>

                    <div className="p-3 bg-[#131722] rounded-xl border border-[#2a2e39] text-xs">
                      <span className="text-[11px] font-bold text-yellow-500 block mb-1">💡 راهنمایی طلایی:</span>
                      <p className="text-[10px] text-gray-400 leading-relaxed">
                        معاملات طلا آب‌شده در ایران بر اساس واحد مثقال (۱۷ عیار) سنجیده می‌شود. برای یادگیری فرمول‌ها، به زودی بخش آکادمی مجهز به ابزار پیشرفته تبدیل مثقال به گرم خواهد شد!
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setActiveTab('terminal')}
                    className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-yellow-500/10"
                  >
                    <span>ورود به ترمینال معاملاتی</span>
                    <ArrowLeftRight className="h-4 w-4" />
                  </button>
                </div>

              </div>

            </div>
          )}

        </main>

      </div>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            {/* Backdrop Overlay with blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
            />
            
            {/* Drawer container sliding from right */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[85%] sm:w-[320px] bg-[#1e222d] border-l border-[#2a2e39] z-50 p-6 flex flex-col justify-between shadow-2xl md:hidden text-right overflow-y-auto"
            >
              <div>
                {/* Drawer Header with logo and Close Button */}
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#2a2e39]/50">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-tr from-[#ffd700] to-[#b8860b] rounded-lg flex items-center justify-center">
                      <span className="text-[#131722] font-black text-sm">G</span>
                    </div>
                    <span className="text-sm font-extrabold text-white">
                      Gold<span className="text-[#ffd700]">emy</span>
                    </span>
                  </div>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 text-gray-400 hover:text-white bg-[#131722]/50 hover:bg-[#131722] rounded-lg border border-[#2a2e39]/30 transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* System OS Header */}
                <div className="pb-3 mb-4 border-b border-[#2a2e39]/30 flex items-center justify-between">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">گلدِمی OS</span>
                  <span className="flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    ONLINE
                  </span>
                </div>

                {/* Navigation Items */}
                <div className="space-y-1.5">
                  {[
                    { id: 'dashboard', label: 'داشبورد کاربری', icon: Home, badge: 'جدید' },
                    { id: 'terminal', label: 'ترمینال معاملاتی', icon: Grid },
                    { id: 'journal', label: 'ژورنال هوشمند', icon: Book },
                    { id: 'forum', label: 'تالار گفتگو', icon: MessageSquare, badge: 'داغ' },
                    { id: 'academy', label: 'آکادمی و رادار', icon: Award },
                    { id: 'league', label: 'لیگ معامله‌گران', icon: Award },
                    { id: 'settings', label: 'تنظیمات دمو', icon: Settings },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setIsDrawerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs transition-all duration-300 text-right group relative overflow-hidden border ${
                          isActive
                            ? 'bg-[#131722] border-amber-500/30 text-[#ffd700] font-black shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]'
                            : 'border-transparent text-[#8e929e] hover:text-white hover:bg-[#2a2e39]/30 hover:border-[#2a2e39]/40'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-[#ffd700]' : 'text-gray-400'}`} />
                          <span>{item.label}</span>
                        </div>

                        {item.badge && !isActive && (
                          <span className="text-[8px] bg-purple-500 text-white font-bold px-1.5 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        )}

                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_#ffd700]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Daily Workflow Checklist */}
                <div className="pt-4 mt-4 border-t border-[#2a2e39]/40 space-y-2">
                  <span className="text-[9px] font-bold text-gray-500 block text-right">گردش کار امروز معامله‌گر:</span>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-gray-400">۱. بررسی حباب مظنه</span>
                      <span className="text-emerald-400 font-bold">✓ انجام شد</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-gray-400">۲. ثبت ژورنال روانشناسی</span>
                      <span className="text-amber-400 font-bold">● منتظر ثبت</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-gray-400">۳. معما و چالش روزانه</span>
                      <span className="text-gray-500">○ باقی‌مانده</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#2a2e39] bg-[#171d2b]/30 mt-6 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#ffd700]" />
                  <span className="text-[11px] font-bold text-white">Goldemy OS Mobile</span>
                </div>
                <p className="text-[9px] text-gray-400 leading-relaxed">
                  سیستم‌عامل جامع رشد معامله‌گران طلای آب‌شده.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 4. TOAST NOTIFICATIONS OVERLAY */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 80, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="pointer-events-auto"
            >
              <div className={`p-4 rounded-xl flex gap-3.5 items-start justify-between border-y border-l backdrop-blur-md transition-all duration-300 ${
                toast.type === 'success' 
                  ? 'bg-gradient-to-l from-[#0e211a]/95 to-[#08120e]/95 border-emerald-500/30 border-r-4 border-r-emerald-500 text-emerald-100 shadow-[0_4px_25px_rgba(0,255,136,0.12)]' 
                  : toast.type === 'error'
                  ? 'bg-gradient-to-l from-[#291415]/95 to-[#170a0b]/95 border-red-500/30 border-r-4 border-r-red-500 text-red-100 shadow-[0_4px_25px_rgba(239,68,68,0.12)]'
                  : 'bg-gradient-to-l from-[#1f1b0e]/95 to-[#120f08]/95 border-amber-500/30 border-r-4 border-r-amber-500 text-amber-100 shadow-[0_4px_25px_rgba(255,215,0,0.12)]'
              }`}>
                <div className="flex gap-3 items-start">
                  {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5 animate-pulse" />}
                  {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5 animate-bounce" />}
                  {toast.type === 'info' && <Info className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />}
                  <span className="text-xs font-bold leading-relaxed">{toast.message}</span>
                </div>
                <button 
                  onClick={() => removeToast(toast.id)}
                  className="text-gray-400 hover:text-white p-1 hover:bg-white/10 rounded-lg transition-all flex-shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
