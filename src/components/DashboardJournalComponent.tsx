import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Brain, 
  Award, 
  Flame, 
  BarChart2, 
  BookOpen, 
  Sparkles, 
  Zap, 
  Trash2, 
  ChevronRight, 
  Trophy, 
  ChevronLeft,
  X,
  Target
} from 'lucide-react';

import { JournalTrade, INITIAL_JOURNAL_TRADES } from './journal/JournalTypes';
import JournalDashboard from './journal/JournalDashboard';
import JournalNewEntryWizard from './journal/JournalNewEntryWizard';
import JournalLogs from './journal/JournalLogs';
import JournalAICoach from './journal/JournalAICoach';

// Farsi Digit Converter
const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export default function DashboardJournalComponent() {
  const [trades, setTrades] = useState<JournalTrade[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'stats' | 'logs' | 'ai_coach'>('stats');
  const [isAddingTrade, setIsAddingTrade] = useState(false);

  // Gamification state
  const [xp, setXp] = useState(450);
  const [level, setLevel] = useState(2);
  const [streak, setStreak] = useState(5);
  const [showLevelUp, setShowLevelUp] = useState(false);

  // 1. Initial State Load
  useEffect(() => {
    const savedTrades = localStorage.getItem('goldemy_journal_trades_v2');
    if (savedTrades) {
      setTrades(JSON.parse(savedTrades));
    } else {
      setTrades(INITIAL_JOURNAL_TRADES);
      localStorage.setItem('goldemy_journal_trades_v2', JSON.stringify(INITIAL_JOURNAL_TRADES));
    }

    const savedXp = localStorage.getItem('goldemy_journal_xp');
    if (savedXp) setXp(parseInt(savedXp));

    const savedLevel = localStorage.getItem('goldemy_journal_level');
    if (savedLevel) setLevel(parseInt(savedLevel));

    const savedStreak = localStorage.getItem('goldemy_journal_streak');
    if (savedStreak) setStreak(parseInt(savedStreak));
  }, []);

  // 2. Persist State Changes
  const saveTradesToStorage = (newTrades: JournalTrade[]) => {
    setTrades(newTrades);
    localStorage.setItem('goldemy_journal_trades_v2', JSON.stringify(newTrades));
  };

  const addXpPoints = (amount: number) => {
    const newXp = xp + amount;
    // Level up thresholds (e.g. 1000 XP per level)
    const threshold = level * 600;
    if (newXp >= threshold) {
      setLevel(prev => {
        const nextLevel = prev + 1;
        localStorage.setItem('goldemy_journal_level', nextLevel.toString());
        return nextLevel;
      });
      setXp(newXp - threshold);
      setShowLevelUp(true);
    } else {
      setXp(newXp);
    }
    localStorage.setItem('goldemy_journal_xp', newXp.toString());
  };

  // Add trade handler
  const handleAddTrade = (newTrade: JournalTrade) => {
    const updatedTrades = [newTrade, ...trades];
    saveTradesToStorage(updatedTrades);
    setIsAddingTrade(false);
    
    // Reward XP + Streak bump
    addXpPoints(150);
    setStreak(prev => {
      const nextStreak = prev + 1;
      localStorage.setItem('goldemy_journal_streak', nextStreak.toString());
      return nextStreak;
    });

    // Automatically switch to logs to review the entry
    setActiveSubTab('logs');
  };

  // Delete trade handler
  const handleDeleteTrade = (id: string) => {
    const updatedTrades = trades.filter(t => t.id !== id);
    saveTradesToStorage(updatedTrades);
  };

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] pb-12" dir="rtl">
      
      {/* Top Header Row (Duolingo Style League Progress Bar + Stats indicators) */}
      <div className="bg-[#1c2030] border-b border-[#2a2e39]/50 py-4 px-6 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-[#ffd700] to-yellow-500 text-slate-950">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">دفترچه روزنامه و روانشناسی معاملات طلاچی</h2>
              <p className="text-[10px] text-gray-400">عیار انضباط شخصی معاملاتی شما در تلاطم بازار طلا</p>
            </div>
          </div>

          {/* Gamified stats bar (XP, Level, Streak) */}
          <div className="flex items-center gap-5">
            
            {/* Streak count */}
            <div className="flex items-center gap-1.5 bg-[#121620] px-3.5 py-1.5 rounded-xl border border-orange-500/30 text-orange-400 font-bold select-none hover:scale-105 transition-all">
              <Flame className="h-4.5 w-4.5 fill-orange-500 text-orange-500 animate-pulse" />
              <span className="text-xs font-mono">{formatPersian(streak)} روزه</span>
            </div>

            {/* Level Badge */}
            <div className="flex items-center gap-1.5 bg-[#121620] px-3.5 py-1.5 rounded-xl border border-blue-500/30 text-blue-400 font-bold select-none hover:scale-105 transition-all">
              <Award className="h-4.5 w-4.5 text-blue-400" />
              <span className="text-xs">تراز {formatPersian(level)}</span>
            </div>

            {/* XP progress bar */}
            <div className="flex items-center gap-3 bg-[#121620] px-4 py-1.5 rounded-xl border border-[#2a2e39] font-mono text-[11px] font-bold">
              <div className="text-right">
                <span className="text-gray-400">پیشرفت تراز: </span>
                <span className="text-amber-400 font-black">{formatPersian(xp)}</span>
                <span className="text-gray-500"> / {formatPersian(level * 600)} XP</span>
              </div>
              <div className="w-16 h-2 bg-[#171d2b] rounded-full overflow-hidden border border-[#2a2e39]/80 hidden sm:block">
                <div 
                  className="h-full bg-amber-400 rounded-full"
                  style={{ width: `${(xp / (level * 600)) * 100}%` }}
                />
              </div>
            </div>

          </div>

        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        
        {/* If user is adding a trade, render the high fidelity wizard */}
        {isAddingTrade ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsAddingTrade(false)}
                className="flex items-center gap-1 text-xs text-[#ffd700] hover:text-white transition-colors border border-[#2a2e39] px-3.5 py-1.5 rounded-xl bg-[#1e222d] font-bold cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
                <span>بازگشت به ژورنال</span>
              </button>
              <h3 className="text-xs font-black text-gray-400">کالبدشکافی ترید دمو یا واقعی طلاچی</h3>
            </div>

            <JournalNewEntryWizard 
              onAddTrade={handleAddTrade}
              onCancel={() => setIsAddingTrade(false)}
            />
          </div>
        ) : (
          /* MAIN JOURNAL VIEW */
          <div className="space-y-6">
            
            {/* Action Bar (Main Tabs Selection + Register Trade Button) */}
            <div className="flex flex-col sm:flex-row justify-between items-center bg-[#171d2b] border border-[#2a2e39] p-2.5 rounded-2xl gap-3">
              
              {/* Inner SubTabs selection (Notion Style Capsule tabs) */}
              <div className="flex gap-1 bg-[#121620] p-1.5 rounded-xl border border-[#2a2e39]/60 w-full sm:w-auto">
                <button
                  onClick={() => setActiveSubTab('stats')}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    activeSubTab === 'stats' 
                      ? 'bg-[#1c2030] border border-[#2a2e39] text-[#ffd700] shadow-sm' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <BarChart2 className="h-4 w-4" />
                  <span>آمار و بینش روانشناسی</span>
                </button>

                <button
                  onClick={() => setActiveSubTab('logs')}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    activeSubTab === 'logs' 
                      ? 'bg-[#1c2030] border border-[#2a2e39] text-[#ffd700] shadow-sm' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>وقایع‌نگاری و تاریخچه (Notion)</span>
                </button>

                <button
                  onClick={() => setActiveSubTab('ai_coach')}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    activeSubTab === 'ai_coach' 
                      ? 'bg-[#1c2030] border border-[#2a2e39] text-[#ffd700] shadow-sm' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Brain className="h-4 w-4" />
                  <span>مربی ارشد هوش مصنوعی (AI Coach)</span>
                </button>
              </div>

              {/* REGISTER NEW COMPLETED TRADE BUTTON */}
              <button
                type="button"
                onClick={() => setIsAddingTrade(true)}
                className="w-full sm:w-auto bg-gradient-to-tr from-[#ffd700] to-yellow-500 hover:from-yellow-400 hover:to-amber-500 text-slate-950 text-xs font-black py-2.5 px-5 rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 border-b-2 border-amber-600 cursor-pointer shadow-[0_4px_12px_rgba(255,215,0,0.15)]"
              >
                <Plus className="h-4.5 w-4.5 stroke-[3]" />
                <span>ثبت معامله جدید و کسب ۱۵۰+ XP</span>
              </button>

            </div>

            {/* Render selected active view */}
            <div className="animate-in fade-in duration-200">
              {activeSubTab === 'stats' && <JournalDashboard trades={trades} />}
              {activeSubTab === 'logs' && <JournalLogs trades={trades} onDeleteTrade={handleDeleteTrade} />}
              {activeSubTab === 'ai_coach' && <JournalAICoach trades={trades} />}
            </div>

          </div>
        )}

      </div>

      {/* 4. DUOLINGO STYLE LEVEL UP CELEBRATORY MODAL */}
      <AnimatePresence>
        {showLevelUp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/85 backdrop-blur-md" onClick={() => setShowLevelUp(false)} />
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="relative w-full max-w-md bg-[#1c2030] border border-amber-500/50 rounded-3xl p-6 text-center space-y-6 z-10 shadow-2xl"
              dir="rtl"
            >
              <div className="absolute top-3 right-3">
                <button
                  onClick={() => setShowLevelUp(false)}
                  className="p-1.5 text-gray-500 hover:text-white hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Glowing animated halo */}
              <div className="relative mx-auto w-24 h-24 flex items-center justify-center bg-gradient-to-tr from-[#ffd700] to-yellow-500 rounded-full shadow-[0_0_30px_rgba(255,215,0,0.4)] animate-bounce">
                <Trophy className="h-12 w-12 text-slate-950" />
                <Sparkles className="absolute -top-1 -right-1 h-6 w-6 text-yellow-300 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-black text-white">افزایش عیار و صعود تراز طلاچی! 🏆</h2>
                <p className="text-sm text-amber-400 font-bold font-mono">شما به تراز {formatPersian(level)} صعود کردید!</p>
              </div>

              <p className="text-xs text-gray-300 leading-relaxed">
                انضباط مداوم شما در نوشتن احساسات، محاسبه پله‌ها و تحلیل اشتباهاتتان در تراز بنکداران سبزه میدان، نظر مربی ارشد را جلب کرده است. یک قدم به سمت یک معامله‌گر حرفه‌ای و باانضباط نزدیک‌تر شدید!
              </p>

              {/* Reward list */}
              <div className="bg-[#121620] p-4 rounded-2xl border border-[#2a2e39] text-right space-y-2">
                <span className="text-[10px] text-gray-500 font-bold block">جوایز دریافتی شما:</span>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-white flex items-center gap-1">🎖 نشان کارآموز باانضباط طلاچی</span>
                  <span className="text-emerald-400">آزاد شد ✔</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-white flex items-center gap-1">💰 افزایش اعتبار فرضی معاملاتی دمو</span>
                  <span className="text-[#ffd700] font-mono">+۵۰۰,۰۰۰ تومان</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLevelUp(false)}
                className="w-full bg-[#ffd700] hover:bg-yellow-400 text-slate-950 font-black py-3 rounded-2xl text-xs border-b-2 border-amber-600 active:translate-y-[1px] active:border-b-0 cursor-pointer shadow-[0_4px_15px_rgba(255,215,0,0.2)]"
              >
                با قدرت ادامه می‌دهم! ⚡
              </button>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
