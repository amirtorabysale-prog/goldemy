import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserState } from '../types.js';
import { 
  Trophy, Crown, Landmark, Coins, TrendingUp, ArrowLeft, Award, 
  Flame, BookOpen, RefreshCw, CheckCircle, Plus, MessageSquare, 
  Send, Copy, CheckCheck, Maximize2, Minimize2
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

// ساختار پیشرفته پیام‌ها
type ChatMessage = {
  id: string;
  sender: 'user' | 'mentor';
  name: string;
  avatar: string;
  time: string;
  text?: string;
  structuredData?: {
    greeting: string;
    shortAnswer: string;
    visualBlocks: Array<{icon: string, title: string, content: string}>;
    psychMetrics?: { emotion: string, score: number, advice: string };
    followUpQuestion: string;
  };
};

export default function UserDashboardComponent({
  userState, onResetAccount, onDeposit, currentPrice = 4250000, onNavigate,
}: UserDashboardComponentProps) {
  
  const getGreetingTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'صبح زیبایت بخیر و نیکی';
    else if (hour >= 12 && hour < 15) return 'ظهرت بخیر و پر از برکت';
    else if (hour >= 15 && hour < 18) return 'عصرت دل‌انگیز و پر از انرژی';
    else return 'شبت آرام و سرشار از فرداهای روشن';
  };

  const [depositAmount, setDepositAmount] = useState<string>('50000000');
  const [onboardingReport] = useState<any>(() => {
    const saved = localStorage.getItem('goldemy_onboarding_report');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [xpPoints, setXpPoints] = useState(() => {
    const saved = localStorage.getItem('goldemy_xp_points');
    return saved ? parseInt(saved, 10) : 1950;
  });
  const [streakDays, setStreakDays] = useState(3);

  // Chat UI States
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'mentor',
      name: 'حاج مرتضی',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
      time: 'همین الان',
      structuredData: {
        greeting: "سلام رفیق، روز جدیدت در آکادمی بخیر.",
        shortAnswer: "من اینجام تا با هم روی انضباط و روانشناسی معاملاتت کار کنیم. بازار امروز پر از فرصته.",
        visualBlocks: [{ icon: "💡", title: "پیشنهاد اول", content: "سعی کن امروز فقط روی پیدا کردن محدوده‌های حمایت تمرکز کنی." }],
        followUpQuestion: "چه چیزی امروز بیشتر ذهنت رو درگیر کرده؟"
      }
    }
  ]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [chatHistory, isTyping]);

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

  const handleCopyMessage = (msg: ChatMessage) => {
    let copyText = msg.text || '';
    if (msg.structuredData) {
      const s = msg.structuredData;
      copyText = `${s.greeting}\n${s.shortAnswer}\n`;
      s.visualBlocks.forEach(b => copyText += `${b.icon} ${b.title}: ${b.content}\n`);
      if (s.psychMetrics) copyText += `\nشاخص ${s.psychMetrics.emotion}: ${s.psychMetrics.score}%\n${s.psychMetrics.advice}\n`;
      copyText += `\n${s.followUpQuestion}`;
    }
    navigator.clipboard.writeText(copyText);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendChatMessage = async (textToSubmit?: string) => {
    const text = (textToSubmit || chatInput).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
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
      // Memory Engine payload
      const historyPayload = chatHistory.slice(-6).map(m => ({
        role: m.sender,
        content: m.text || (m.structuredData ? JSON.stringify(m.structuredData) : '')
      }));

      const response = await fetch('/api/ai-mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reflection: text,
          chatHistory: historyPayload,
          userProfile: { name: 'طلاچی', daysActive: streakDays, level: 'کارآموز' },
          tradeData: userState,
          marketContext: { price: currentPrice }
        })
      });

      if (!response.ok) throw new Error('Network error');

      const data = await response.json();

      setChatHistory(prev => [...prev, {
        id: 'reply_' + Date.now(),
        sender: 'mentor',
        name: data.mentorName || 'حاج مرتضی',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        time: 'همین الان',
        structuredData: data
      }]);
    } catch (error) {
      setChatHistory(prev => [...prev, {
        id: 'reply_' + Date.now(),
        sender: 'mentor',
        name: 'سیستم',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        text: 'ارتباط با مربی قطع شد.',
        time: 'همین الان'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const formatPersian = (num: number, digits = 0) => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(num);

  const getVisualBlockColor = (icon: string) => {
    if (['💡', '🧠', 'ℹ️'].includes(icon)) return 'border-blue-500/30 bg-blue-500/10 text-blue-300';
    if (['⚠️', '🔥', '❗'].includes(icon)) return 'border-orange-500/30 bg-orange-500/10 text-orange-300';
    if (['✅', '🎯', '🏆'].includes(icon)) return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    return 'border-[#2a2e39] bg-[#131722]/50 text-gray-300';
  };

  return (
    <div className="space-y-10 text-right pb-12" dir="rtl">
      
      {/* ① HERO SECTION */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] p-8 sm:p-10 border border-amber-500/25 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-black text-white flex flex-col md:flex-row md:items-center gap-2">
              <span>{getGreetingTimeOfDay()}، رفیق طلایی! 👋</span>
            </h1>
            <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
              به عنوان یک معامله‌گر با تیپ شخصیتی <strong className="text-[#ffd700]">«{onboardingReport?.tradingDNA?.psychologicalType || 'ریسک‌پذیر'}»</strong>، مأموریت امروز را در آکادمی آغاز کنید.
            </p>
          </div>
        </div>
      </div>

      {/* ② ACTIONS */}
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
          <div className="mt-4"><h3 className="text-sm font-black text-white">مربی هوشمند و شخصی</h3></div>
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
              className={`absolute bottom-16 left-0 bg-[#1a1e29] border border-amber-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden text-right transition-all duration-300 ${
                isExpanded ? 'w-[90vw] sm:w-[500px] h-[80vh] max-h-[800px] rounded-3xl' : 'w-[340px] sm:w-[380px] h-[480px] rounded-3xl'
              }`}
              dir="rtl"
            >
              {/* Header */}
              <div className="bg-[#1e222d] border-b border-[#2a2e39] p-4 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" alt="Mentor" className="w-10 h-10 rounded-full object-cover border border-[#ffd700]" />
                  <div>
                    <h5 className="text-xs font-black text-white">مشاوره با حاج مرتضی</h5>
                    <span className="text-[9.5px] text-emerald-400 font-bold block mt-0.5">مجهز به موتور حافظه</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setIsExpanded(!isExpanded)} className="p-1.5 text-gray-400 hover:text-white bg-[#131722] rounded-lg border border-[#2a2e39] transition-colors">
                    {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  <button onClick={() => setIsChatOpen(false)} className="text-gray-400 hover:text-white text-xs font-bold bg-[#131722] px-2 py-1.5 rounded-lg border border-[#2a2e39]">پنهان</button>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-5 bg-[#12141c]">
                {chatHistory.map((msg) => {
                  const isMentor = msg.sender === 'mentor';
                  return (
                    <div key={msg.id} className={`flex gap-3 items-end ${isMentor ? 'justify-start' : 'flex-row-reverse justify-start'}`}>
                      {isMentor && <img src={msg.avatar} alt={msg.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]" />}
                      
                      {/* عرض پیام به 75 درصد محدود شده */}
                      <div className="max-w-[75%] flex flex-col">
                        <div className={`flex items-center gap-1.5 mb-1 ${isMentor ? 'justify-start' : 'justify-end'}`}>
                          <span className={`text-[9px] font-black ${isMentor ? 'text-[#ffd700]' : 'text-indigo-400'}`}>{msg.name}</span>
                        </div>
                        
                        <div className="group relative">
                          <div className={`p-4 rounded-2xl text-[12px] leading-relaxed border shadow-sm ${
                            isMentor ? 'bg-[#1e222d] text-gray-200 border-[#2a2e39] rounded-br-none' : 'bg-indigo-600 text-white border-indigo-500 rounded-bl-none'
                          }`}>
                            
                            {/* پیام کاربر یا پیام ساده سیستمی */}
                            {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                            
                            {/* خروجی ساختاریافته مربی */}
                            {msg.structuredData && (
                              <div className="space-y-4">
                                {msg.structuredData.greeting && <p className="font-bold text-[#ffd700] text-[11px] mb-2">{msg.structuredData.greeting}</p>}
                                <p className="text-gray-200 leading-relaxed font-medium">{msg.structuredData.shortAnswer}</p>
                                
                                {/* بلوک‌های بصری */}
                                {msg.structuredData.visualBlocks?.length > 0 && (
                                  <div className="space-y-2 mt-3">
                                    {msg.structuredData.visualBlocks.map((block, idx) => (
                                      <div key={idx} className={`p-3 rounded-xl border flex items-start gap-2.5 ${getVisualBlockColor(block.icon)}`}>
                                        <span className="text-sm shrink-0">{block.icon}</span>
                                        <div>
                                          <span className="font-black text-[11px] block mb-0.5">{block.title}</span>
                                          <span className="text-[11px] leading-snug block opacity-90">{block.content}</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* نوار پیشرفت روانشناسی */}
                                {msg.structuredData.psychMetrics && (
                                  <div className="bg-[#131722]/80 border border-[#2a2e39] p-3 rounded-xl mt-3">
                                    <div className="flex justify-between items-center text-[10px] mb-1.5">
                                      <span className="text-purple-400 font-bold flex items-center gap-1">
                                        <Flame className="h-3 w-3" /> شاخص {msg.structuredData.psychMetrics.emotion}
                                      </span>
                                      <span className="text-purple-400 font-mono font-bold">{msg.structuredData.psychMetrics.score}٪</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-[#1e222d] rounded-full overflow-hidden mb-2">
                                      <div className="h-full bg-gradient-to-r from-purple-600 to-fuchsia-500 rounded-full" style={{ width: `${msg.structuredData.psychMetrics.score}%` }} />
                                    </div>
                                    <p className="text-[10px] text-gray-400 leading-relaxed">{msg.structuredData.psychMetrics.advice}</p>
                                  </div>
                                )}

                                {/* سؤال تعاملی (برای ادامه گفتگو) */}
                                {msg.structuredData.followUpQuestion && (
                                  <div className="pt-3 mt-3 border-t border-[#2a2e39]/50">
                                    <p className="text-[#00ff88] font-bold text-[11px] flex items-center gap-1.5">
                                      <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-pulse" />
                                      {msg.structuredData.followUpQuestion}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          
                          {isMentor && (
                            <button onClick={() => handleCopyMessage(msg)} className="absolute -right-8 top-2 p-1.5 text-gray-500 hover:text-white bg-[#1a1e29] border border-[#2a2e39] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" title="کپی کردن پیام">
                              {copiedId === msg.id ? <CheckCheck className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex gap-3 items-end justify-start animate-pulse">
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]" alt="" />
                    <div className="bg-[#1e222d] border border-[#2a2e39] p-3 rounded-2xl rounded-br-none text-[10px] text-gray-400 font-bold flex gap-1">
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Actions */}
              <div className="p-2 border-t border-[#2a2e39]/50 bg-[#141822] flex gap-1.5 overflow-x-auto select-none no-scrollbar shrink-0">
                {['تحلیل روانشناسی من', 'روند امروز بازار چیه؟', 'چطور طمعم رو کنترل کنم؟'].map((txt, idx) => (
                  <button key={idx} onClick={() => handleSendChatMessage(txt)} className="shrink-0 px-2.5 py-1.5 bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] rounded-xl text-[10px] text-[#ffd700] font-bold transition-all">{txt}</button>
                ))}
              </div>

              {/* Input Footer */}
              <div className="p-3 bg-[#1e222d] border-t border-[#2a2e39] flex gap-2 shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendChatMessage(); }}
                  placeholder="اینجا بنویس..."
                  className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-amber-500 text-right"
                />
                <button onClick={() => handleSendChatMessage()} className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center shrink-0 shadow-md transition-colors">
                  <Send className="h-4 w-4 transform rotate-180" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}