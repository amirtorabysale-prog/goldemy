import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserState } from '../types.js';
import { 
  Trophy, 
  Crown, 
  Landmark, 
  Coins, 
  TrendingUp, 
  ArrowLeft, 
  Award, 
  Flame, 
  BookOpen, 
  RefreshCw, 
  CheckCircle,
  Plus,
  MessageSquare,
  Send,
  Copy,
  CheckCheck,
  Maximize2,
  Minimize2
} from 'lucide-react';

interface UserDashboardComponentProps {
  userState: UserState;
  onCancelOrder: (id: string) => void;
  onClosePosition: (id: string) => void;
  onResetAccount: () => void;
  onDeposit: (amount: number) => void;
  currentPrice?: number;
  onNavigate?: (tab: string) => void;
}

export default function UserDashboardComponent({
  userState,
  onCancelOrder,
  onClosePosition,
  onResetAccount,
  onDeposit,
  currentPrice = 4250000,
  onNavigate,
}: UserDashboardComponentProps) {
  const getGreetingTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'صبح زیبایت بخیر و نیکی';
    else if (hour >= 12 && hour < 15) return 'ظهرت بخیر و پر از برکت';
    else if (hour >= 15 && hour < 18) return 'عصرت دل‌انگیز و پر از انرژی';
    else return 'شبت آرام و سرشار از فرداهای روشن';
  };

  const [depositAmount, setDepositAmount] = useState<string>('50000000');
  const [showChallenge, setShowChallenge] = useState(false);
  const [challengeSolved, setChallengeSolved] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [onboardingReport] = useState<any>(() => {
    const saved = localStorage.getItem('goldemy_onboarding_report');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [xpPoints, setXpPoints] = useState(() => {
    const saved = localStorage.getItem('goldemy_xp_points');
    return saved ? parseInt(saved, 10) : 1950;
  });
  const [streakDays, setStreakDays] = useState(3);
  const [activeAnalysisTopic, setActiveAnalysisTopic] = useState<'hobbab' | 'spot' | 'psychology'>('hobbab');

  // Sticky AI Coach Chat Widget states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false); // بزرگنمایی چت باکس
  const [copiedId, setCopiedId] = useState<string | null>(null); // مدیریت کپی پیام
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const [chatHistory, setChatHistory] = useState<any[]>([
    {
      id: 'm1',
      sender: 'mentor',
      name: 'مربی طلایی (حاج مرتضی)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
      text: 'سلام رفیق! من حاج مرتضی هستم، مربی تو. بازار امروز پر از فرصته. سوالی داری یا می‌خوای معاملاتت رو تحلیل کنم؟',
      time: 'همین الان'
    }
  ]);

  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('goldemy_xp_points');
      if (saved) setXpPoints(parseInt(saved, 10));
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('xpUpdate', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('xpUpdate', handleStorageChange);
    };
  }, []);

  // تابع کپی کردن پیام
  const handleCopyMessage = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // ارتباط با سرور هوش مصنوعی
  const handleSendChatMessage = async (textToSubmit?: string) => {
    const text = (textToSubmit || chatInput).trim();
    if (!text) return;

    const userMsg = {
      id: 'user_' + Date.now(),
      sender: 'user',
      name: 'شما',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150',
      text: text,
      time: 'همین الان'
    };

    setChatHistory(prev => [...prev, userMsg]);
    if (!textToSubmit) setChatInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/ai-mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reflection: text,
          tradeData: userState,
          marketContext: { price: currentPrice }
        })
      });

      if (!response.ok) throw new Error('Network error');

      const data = await response.json();
      
      const replyText = `${data.harshTruth ? data.harshTruth + '\n\n' : ''}${data.detailedFeedback || data.reply || 'مشکلی در دریافت پاسخ پیش آمد.'}`;

      setChatHistory(prev => [...prev, {
        id: 'reply_' + Date.now(),
        sender: 'mentor',
        name: data.mentorName || 'مربی طلایی (حاج مرتضی)',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        text: replyText.trim(),
        time: 'همین الان'
      }]);
    } catch (error) {
      setChatHistory(prev => [...prev, {
        id: 'reply_' + Date.now(),
        sender: 'mentor',
        name: 'سیستم',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        text: 'ارتباط با مربی قطع شد. لطفاً سرور را بررسی کنید.',
        time: 'همین الان'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const completedTrades = userState.completedTrades || [];
  const totalTradesCount = completedTrades.length;
  const profitableTrades = completedTrades.filter(t => t.pnl > 0);
  const winRate = totalTradesCount > 0 ? Math.round((profitableTrades.length / totalTradesCount) * 100) : 68;

  const grossProfits = profitableTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLosses = Math.abs(completedTrades.filter(t => t.pnl < 0).reduce((sum, t) => sum + t.pnl, 0));
  const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses).toFixed(2) : '2.35';

  const bestTrade = completedTrades.length > 0 ? [...completedTrades].sort((a, b) => b.pnl - a.pnl)[0] : null;
  const worstTrade = completedTrades.length > 0 ? [...completedTrades].sort((a, b) => a.pnl - b.pnl)[0] : null;

  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(num);
  };

  const handleQuickDeposit = () => {
    const val = parseFloat(depositAmount);
    if (val > 0) onDeposit(val);
  };

  const handleAnswerSubmit = (index: number) => {
    setSelectedAnswer(index);
    if (index === 1) {
      setChallengeSolved(true);
      const newXp = xpPoints + 350;
      setXpPoints(newXp);
      localStorage.setItem('goldemy_xp_points', newXp.toString());
      window.dispatchEvent(new Event('storage'));
      setStreakDays(prev => prev + 1);
    } else {
      setChallengeSolved(false);
    }
  };

  return (
    <div className="space-y-10 text-right pb-12" dir="rtl">
      
      {/* ① HERO SECTION */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] p-8 sm:p-10 border border-amber-500/25 shadow-xl">
        <div className="absolute top-0 left-0 w-64 h-64 bg-amber-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight flex flex-col md:flex-row md:items-center gap-2">
              <span>{getGreetingTimeOfDay()}، رفیق طلایی! 👋</span>
            </h1>
            <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
              به عنوان یک معامله‌گر با تیپ شخصیتی <strong className="text-[#ffd700]">«{onboardingReport?.tradingDNA?.psychologicalType || 'ریسک‌پذیر'}»</strong>، مأموریت امروز را در آکادمی آغاز کنید.
            </p>
          </div>
        </div>
      </div>

      {/* ② PRIMARY ACTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div onClick={() => onNavigate && onNavigate('academy')} className="ds-card p-6 flex flex-col justify-between min-h-[180px] hover:border-amber-500/30 cursor-pointer">
          <div className="p-3 bg-amber-500/10 rounded-2xl w-fit text-[#ffd700]"><BookOpen className="h-6 w-6" /></div>
          <div className="mt-4"><h3 className="text-sm font-black text-white">آموزش‌های آکادمی</h3></div>
        </div>
        <div onClick={() => onNavigate && onNavigate('terminal')} className="ds-card p-6 flex flex-col justify-between min-h-[180px] border-emerald-500/20 cursor-pointer">
          <div className="p-3 bg-emerald-500/10 rounded-2xl w-fit text-emerald-400"><TrendingUp className="h-6 w-6" /></div>
          <div className="mt-4"><h3 className="text-sm font-black text-white">معامله‌گری دمو</h3></div>
        </div>
        <div onClick={() => setIsChatOpen(true)} className="ds-card p-6 flex flex-col justify-between min-h-[180px] hover:border-indigo-500/30 cursor-pointer">
          <div className="p-3 bg-indigo-500/10 rounded-2xl w-fit text-indigo-400"><MessageSquare className="h-6 w-6 animate-pulse" /></div>
          <div className="mt-4"><h3 className="text-sm font-black text-white">مربی هوش مصنوعی</h3></div>
        </div>
      </div>

      {/* STICKY ACTIVE AI COACH CHAT WIDGET */}
      <div className="fixed bottom-6 left-6 z-50 select-none">
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 flex items-center justify-center shadow-lg cursor-pointer border border-[#ffd700]"
        >
          {isChatOpen ? <span className="text-xl font-bold font-sans">×</span> : <MessageSquare className="h-6 w-6" />}
        </button>

        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30, x: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30, x: -10 }}
              // کلاس مربوط به سایز داینامیک
              className={`absolute bottom-16 left-0 bg-[#1a1e29] border border-amber-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden text-right transition-all duration-300 ${
                isExpanded 
                  ? 'w-[90vw] sm:w-[600px] h-[80vh] max-h-[800px] rounded-3xl' 
                  : 'w-[340px] sm:w-[380px] h-[480px] rounded-3xl'
              }`}
              dir="rtl"
            >
              {/* Header */}
              <div className="bg-[#1e222d] border-b border-[#2a2e39] p-4 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" alt="Mentor Haji" className="w-10 h-10 rounded-full object-cover border border-[#ffd700]" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-white">مشاوره با حاج مرتضی</h5>
                    <span className="text-[9.5px] text-emerald-400 font-bold block mt-0.5">هوش مصنوعی گلدِمی</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="p-1.5 text-gray-400 hover:text-white bg-[#131722] rounded-lg border border-[#2a2e39] transition-colors"
                    title={isExpanded ? 'کوچک کردن' : 'بزرگ کردن'}
                  >
                    {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setIsChatOpen(false)}
                    className="text-gray-400 hover:text-white text-xs font-sans font-bold bg-[#131722] px-2 py-1.5 rounded-lg border border-[#2a2e39]"
                  >
                    پنهان
                  </button>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#12141c]">
                {chatHistory.map((msg) => {
                  const isMentor = msg.sender === 'mentor';
                  return (
                    <div key={msg.id} className={`flex gap-3 items-start ${isMentor ? 'justify-start' : 'flex-row-reverse justify-start'}`}>
                      <img src={msg.avatar} alt={msg.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]" />
                      <div className="max-w-[85%] flex flex-col">
                        <div className={`flex items-center gap-1.5 mb-1 ${isMentor ? 'justify-start' : 'justify-end'}`}>
                          <span className={`text-[9.5px] font-black ${isMentor ? 'text-[#ffd700]' : 'text-purple-400'}`}>{msg.name}</span>
                          <span className="text-[8px] text-gray-500">{msg.time}</span>
                        </div>
                        
                        <div className="group relative">
                          <div className={`p-3 rounded-2xl text-[12px] leading-relaxed border whitespace-pre-wrap break-words ${
                            isMentor ? 'bg-[#1e222d] text-gray-200 border-[#2a2e39] rounded-tr-none' : 'bg-indigo-600/20 text-indigo-200 border-indigo-500/30 rounded-tl-none'
                          }`}>
                            {msg.text}
                          </div>
                          
                          {/* دکمه کپی فقط برای پیام‌های مربی */}
                          {isMentor && (
                            <button
                              onClick={() => handleCopyMessage(msg.text, msg.id)}
                              className="absolute -left-8 top-2 p-1.5 text-gray-500 hover:text-white bg-[#1a1e29] border border-[#2a2e39] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                              title="کپی کردن پیام"
                            >
                              {copiedId === msg.id ? <CheckCheck className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex gap-3 items-start justify-start animate-pulse">
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]" alt="" />
                    <div className="bg-[#1e222d] border border-[#2a2e39] p-2.5 rounded-2xl rounded-tr-none text-[10px] text-gray-400 font-bold">
                      مربی در حال تایپ...
                    </div>
                  </div>
                )}
              </div>

              {/* Input Footer */}
              <div className="p-3 bg-[#1e222d] border-t border-[#2a2e39] flex gap-2 shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendChatMessage(); }}
                  placeholder="مستقیماً با مربی صحبت کن..."
                  className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500 text-right"
                />
                <button
                  onClick={() => handleSendChatMessage()}
                  className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center shrink-0 shadow-md transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4 shrink-0 transform rotate-180" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}