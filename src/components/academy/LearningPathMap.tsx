import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  HelpCircle, 
  TrendingUp, 
  Brain, 
  Lock, 
  Check, 
  Flame, 
  Award, 
  Sparkles, 
  ChevronRight, 
  ChevronLeft, 
  X, 
  Play, 
  CheckCircle2, 
  AlertTriangle,
  Info
} from 'lucide-react';

import { LearningNode, NodeStatus, UserNodeProgress } from './AcademyTypes';
import { INITIAL_MODULES, INITIAL_NODES } from './AcademyMockData';

// Farsi Digit Converter
const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export default function LearningPathMap() {
  // Path states
  const [nodes, setNodes] = useState<LearningNode[]>(INITIAL_NODES);
  const [progress, setProgress] = useState<Record<string, UserNodeProgress>>({});
  const [selectedNode, setSelectedNode] = useState<LearningNode | null>(null);

  // Overall User Stats (Synchronized with App/Journal XP if possible)
  const [xp, setXp] = useState(450);
  const [level, setLevel] = useState(2);
  const [streak, setStreak] = useState(5);
  const [showLevelUp, setShowLevelUp] = useState(false);

  // Interactive Quiz State
  const [currentQuizQuestionIdx, setCurrentQuizQuestionIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [showQuizResult, setShowQuizResult] = useState(false);

  // AI Review text input
  const [aiReviewInput, setAiReviewInput] = useState('');
  const [aiCoachFeedback, setAiCoachFeedback] = useState<any | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Demo Trade simulation
  const [demoTradeStatus, setDemoTradeStatus] = useState<'idle' | 'executing' | 'success' | 'failed'>('idle');
  const [demoTradeLog, setDemoTradeLog] = useState<string[]>([]);

  // 1. Initial State Load & Propagation
  useEffect(() => {
    // Load learning progress
    const savedProgress = localStorage.getItem('goldemy_path_progress');
    if (savedProgress) {
      setProgress(JSON.parse(savedProgress));
    } else {
      // Default: Node 1 is AVAILABLE, others are LOCKED
      const initialProg: Record<string, UserNodeProgress> = {
        'n1': { nodeId: 'n1', status: 'AVAILABLE' }
      };
      // Lock the rest
      INITIAL_NODES.forEach(n => {
        if (n.id !== 'n1') {
          initialProg[n.id] = { nodeId: n.id, status: 'LOCKED' };
        }
      });
      setProgress(initialProg);
      localStorage.setItem('goldemy_path_progress', JSON.stringify(initialProg));
    }

    // Load Gamified stats
    const savedXp = localStorage.getItem('goldemy_journal_xp');
    if (savedXp) setXp(parseInt(savedXp));

    const savedLevel = localStorage.getItem('goldemy_journal_level');
    if (savedLevel) setLevel(parseInt(savedLevel));

    const savedStreak = localStorage.getItem('goldemy_journal_streak');
    if (savedStreak) setStreak(parseInt(savedStreak));
  }, []);

  // 2. XP Gain Handler
  const addXpPoints = (amount: number) => {
    const newXp = xp + amount;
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

  // 3. Mark Node Complete & Unlock Next Node
  const completeNode = (nodeId: string, finalScore?: number) => {
    const updatedProgress = { ...progress };
    
    // Mark current node as completed
    updatedProgress[nodeId] = {
      nodeId,
      status: 'COMPLETED',
      score: finalScore,
      completedAt: new Date().toISOString()
    };

    // Find the current node's index
    const currentNode = nodes.find(n => n.id === nodeId);
    if (currentNode) {
      // Add XP Reward
      addXpPoints(currentNode.xpReward);

      // Find the next node in the path (orderIndex + 1)
      const nextNode = nodes.find(n => n.orderIndex === currentNode.orderIndex + 1);
      if (nextNode) {
        // Unlock next node
        updatedProgress[nextNode.id] = {
          nodeId: nextNode.id,
          status: 'AVAILABLE'
        };
      }
    }

    setProgress(updatedProgress);
    localStorage.setItem('goldemy_path_progress', JSON.stringify(updatedProgress));
  };

  // Handler: Node button clicked
  const handleNodeClick = (node: LearningNode) => {
    const nodeProg = progress[node.id];
    if (!nodeProg || nodeProg.status === 'LOCKED') return;

    setSelectedNode(node);
    
    // Reset secondary states
    setCurrentQuizQuestionIdx(0);
    setSelectedOptionIdx(null);
    setIsAnswerSubmitted(false);
    setQuizScore(0);
    setShowQuizResult(false);
    setAiReviewInput('');
    setAiCoachFeedback(null);
    setDemoTradeStatus('idle');
    setDemoTradeLog([]);
  };

  // Handler: Quiz Option Selection
  const handleSelectOption = (idx: number) => {
    if (isAnswerSubmitted) return;
    setSelectedOptionIdx(idx);
  };

  // Handler: Submit Quiz Answer
  const handleSubmitQuizAnswer = () => {
    if (selectedOptionIdx === null || isAnswerSubmitted) return;
    setIsAnswerSubmitted(true);

    const questions = selectedNode?.content?.quizQuestions;
    if (questions) {
      const isCorrect = selectedOptionIdx === questions[currentQuizQuestionIdx].correctIndex;
      if (isCorrect) {
        setQuizScore(prev => prev + 1);
      }
    }
  };

  // Handler: Next Quiz Question
  const handleNextQuizQuestion = () => {
    const questions = selectedNode?.content?.quizQuestions;
    if (!questions) return;

    if (currentQuizQuestionIdx < questions.length - 1) {
      setCurrentQuizQuestionIdx(prev => prev + 1);
      setSelectedOptionIdx(null);
      setIsAnswerSubmitted(false);
    } else {
      // Show final results
      setShowQuizResult(true);
      // Mark node completed
      if (selectedNode) {
        completeNode(selectedNode.id, Math.round((quizScore / questions.length) * 100));
      }
    }
  };

  // Handler: Simulate Demo Trade
  const handleSimulateDemoTrade = () => {
    setDemoTradeStatus('executing');
    setDemoTradeLog(['در حال ارسال سفارش فرضی به تابلوی طلای آبشده...', 'موقعیت خرید پله اول فعال شد.']);

    setTimeout(() => {
      setDemoTradeLog(prev => [...prev, 'تحلیل نوسانات طلا بر اساس بازه حباب طلاچی...', 'ورود شما به درستی در کف قیمتی ثبت شد.']);
    }, 1500);

    setTimeout(() => {
      setDemoTradeLog(prev => [
        ...prev, 
        'قیمت طلا به تارگت پیش‌بینی شده رسید! سود به مانده فرضی بیعانه واریز شد.',
        'تبریک! انضباط معاملاتی شما عالی بود.'
      ]);
      setDemoTradeStatus('success');
      if (selectedNode) {
        completeNode(selectedNode.id);
      }
    }, 3000);
  };

  // Handler: Submit Psychological Reflection (AI Review)
  const handleAiReviewSubmit = async () => {
    if (!aiReviewInput.trim()) return;
    setIsAnalyzing(true);
    setAiCoachFeedback(null);

    try {
      // 1. Fetch real-time market data
      let marketContext = null;
      try {
        const mRes = await fetch('/api/market-data');
        if (mRes.ok) {
          const mData = await mRes.json();
          marketContext = mData.tick;
        }
      } catch (err) {
        console.warn('Could not fetch market-data, using fallback:', err);
      }

      // 2. Fetch real-time user trading state
      let tradeData = null;
      try {
        const uRes = await fetch('/api/user-state?userId=default_trader');
        if (uRes.ok) {
          const uData = await uRes.json();
          tradeData = uData.state;
        }
      } catch (err) {
        console.warn('Could not fetch user-state, using fallback:', err);
      }

      // 3. Send to AI Mentor endpoint with reflection
      const response = await fetch('/api/ai-mentor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tradeData,
          marketContext,
          reflection: aiReviewInput.trim(),
        }),
      });

      if (response.ok) {
        const coachResult = await response.json();
        setAiCoachFeedback(coachResult);
        
        // Complete the node in the academy path
        if (selectedNode) {
          completeNode(selectedNode.id);
        }
      } else {
        throw new Error('AI Mentor endpoint responded with error');
      }
    } catch (err) {
      console.error('Error fetching AI critique:', err);
      // Fallback response for user if network or server error happens
      setAiCoachFeedback({
        mentorName: "حاج مرتضی (مربی بازار طلا)",
        overallRating: 60,
        ratingLabel: "عیار ذهن",
        harshTruth: "ارتباطم با سبزه میدان قطع شده، ولی نصیحتت رو به یاد داشته باش!",
        detailedFeedback: "پسر جان، تحلیل احساساتت به دلیل کندی شبکه بازار به مربی نرسید؛ اما به عنوان نصیحت همیشگی بدان که عجله در طلا خانمان‌سوز است. به انضباط پایبند باش و دوباره امتحان کن.",
        actionableTips: [
          "اتصال اینترنت یا تنظیمات سرور را بررسی کنید.",
          "بازتاب‌های روانی خود را در فایل ژورنال شخصی کپی کنید تا از دست نروند.",
          "دوباره دکمه ارسال بازتاب روانی را بزنید."
        ],
        toneIndicator: "دلسوز و صبور"
      });
      if (selectedNode) {
        completeNode(selectedNode.id);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Helper: Get node visual styling
  const getNodeStyles = (node: LearningNode) => {
    const status = progress[node.id]?.status || 'LOCKED';
    
    switch (status) {
      case 'COMPLETED':
        return {
          bg: 'bg-gradient-to-tr from-[#ffd700] to-[#b89500]',
          border: 'border-b-[5px] border-[#8a6e00] shadow-[0_6px_20px_rgba(255,215,0,0.25)]',
          icon: 'text-slate-950',
          title: 'text-amber-400 font-black',
          pulse: ''
        };
      case 'AVAILABLE':
        return {
          bg: 'bg-[#1e222d] hover:bg-[#252a37]',
          border: 'border-b-[5px] border-amber-500/80 border-r border-l border-t border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]',
          icon: 'text-amber-400',
          title: 'text-white font-bold',
          pulse: 'animate-pulse'
        };
      default: // LOCKED
        return {
          bg: 'bg-[#181c25]/80',
          border: 'border-b-[5px] border-[#252a37] border-slate-800',
          icon: 'text-gray-500',
          title: 'text-gray-500 font-medium',
          pulse: ''
        };
    }
  };

  // Helper: Get Node Icon
  const getNodeIcon = (type: string, status: NodeStatus) => {
    if (status === 'COMPLETED') return <Check className="h-6 w-6 stroke-[3]" />;
    
    switch (type) {
      case 'LESSON':
        return <BookOpen className="h-5 w-5" />;
      case 'QUIZ':
        return <HelpCircle className="h-5 w-5" />;
      case 'DEMO_TRADE':
        return <TrendingUp className="h-5 w-5" />;
      case 'AI_REVIEW':
        return <Brain className="h-5 w-5" />;
      default:
        return <BookOpen className="h-5 w-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#131722] text-[#d1d4dc] pb-16 relative overflow-hidden" dir="rtl">
      
      {/* Background radial grid effect */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#ffd700 1.5px, transparent 1.5px)',
          backgroundSize: '32px 32px'
        }}
      />

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-12 relative z-10">
        
        {/* SECTION 1: HEADER & STATS (Duolingo Style League panel) */}
        <div className="bg-[#1c2030] border border-[#2a2e39]/60 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-right space-y-2">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-500 flex items-center gap-1.5 justify-start">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              مسیر یادگیری تعاملی طلاچی
            </span>
            <h1 className="text-xl font-black text-white">روند عیارگیری معامله‌گر طلا</h1>
            <p className="text-xs text-gray-400">
              با گام‌های کوچک، انضباط صنف بنکداران طلا را به صورت علمی بیاموزید. هر نود را تکمیل کنید تا ترازتان ارتقا یابد.
            </p>
          </div>

          {/* Side panel stats */}
          <div className="flex items-center gap-4 shrink-0">
            {/* Streak count */}
            <div className="flex flex-col items-center bg-[#121620] border border-orange-500/20 px-4 py-2.5 rounded-2xl">
              <Flame className="h-5 w-5 fill-orange-500 text-orange-500 animate-pulse mb-1" />
              <span className="text-xs font-black text-white font-mono">{formatPersian(streak)} روزه</span>
              <span className="text-[9px] text-gray-500">استمرار ترید</span>
            </div>

            {/* Level */}
            <div className="flex flex-col items-center bg-[#121620] border border-blue-500/20 px-4 py-2.5 rounded-2xl">
              <Award className="h-5 w-5 text-blue-400 mb-1" />
              <span className="text-xs font-black text-white font-mono">تراز {formatPersian(level)}</span>
              <span className="text-[9px] text-gray-500">بنکدار کارآموز</span>
            </div>

            {/* Total XP Progress */}
            <div className="flex flex-col items-center bg-[#121620] border border-slate-700/30 px-4 py-2.5 rounded-2xl">
              <div className="flex items-center gap-1">
                <span className="text-xs font-black text-amber-400 font-mono">{formatPersian(xp)}</span>
                <span className="text-[9px] text-gray-500">/ {formatPersian(level * 600)}</span>
              </div>
              <div className="w-16 h-1.5 bg-[#171d2b] rounded-full mt-1.5 overflow-hidden">
                <div 
                  className="h-full bg-amber-400 rounded-full"
                  style={{ width: `${(xp / (level * 600)) * 100}%` }}
                />
              </div>
              <span className="text-[9px] text-gray-500 mt-1">پیشرفت تراز</span>
            </div>
          </div>
        </div>

        {/* SECTION 2: MAP MODULE TITLE CONTAINER */}
        <div className="text-center py-2">
          <div className="inline-block bg-[#1c2030] border border-amber-500/20 px-6 py-3 rounded-full shadow-lg">
            <h2 className="text-sm font-black text-[#ffd700] tracking-wide">
              {INITIAL_MODULES[0].persianTitle}
            </h2>
            <p className="text-[10px] text-gray-400 mt-1">{INITIAL_MODULES[0].persianDescription}</p>
          </div>
        </div>

        {/* SECTION 3: THE MAP WINDING NODES PATH */}
        <div className="relative py-12 flex flex-col items-center gap-16">
          
          {/* Visual curved lines backing */}
          <div className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500/10 via-amber-500/20 to-transparent z-0 rounded-full" />

          {nodes.map((node, idx) => {
            const status = progress[node.id]?.status || 'LOCKED';
            const style = getNodeStyles(node);
            const isFirstNode = idx === 0;

            // Compute alignment offset classes based on gridX
            let alignmentClass = 'justify-center';
            let tiltClass = 'hover:scale-110';
            if (node.gridX === -1) {
              alignmentClass = 'justify-start md:-translate-x-24';
            } else if (node.gridX === 1) {
              alignmentClass = 'justify-end md:translate-x-24';
            }

            return (
              <div 
                key={node.id} 
                className={`w-full flex ${alignmentClass} relative z-10 transition-all`}
                id={`node-container-${node.id}`}
              >
                {/* Winding Connection Line Pointer to next (Optional UI design flair) */}
                
                <div className="flex flex-col items-center gap-2">
                  
                  {/* Glowing halo for AVAILABLE (next) node */}
                  <div className="relative">
                    {status === 'AVAILABLE' && (
                      <span className="absolute -inset-2.5 rounded-full bg-amber-400/20 blur-md animate-ping" />
                    )}

                    {/* Touch responsive Duolingo-style 3D Node Button */}
                    <button
                      type="button"
                      onClick={() => handleNodeClick(node)}
                      disabled={status === 'LOCKED'}
                      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${style.bg} ${style.border} ${style.icon} ${status !== 'LOCKED' ? 'cursor-pointer active:translate-y-1 active:border-b-0' : 'cursor-not-allowed opacity-60'}`}
                    >
                      {getNodeIcon(node.type, status)}
                    </button>
                  </div>

                  {/* Node Label Card */}
                  <div className="bg-[#1c2030]/85 backdrop-blur-sm border border-[#2a2e39]/50 rounded-2xl py-2 px-4 shadow-md max-w-[200px] text-center">
                    <span className="text-[9px] text-gray-500 font-extrabold block">
                      {node.type === 'LESSON' && 'درس تعاملی'}
                      {node.type === 'QUIZ' && 'کوییز سنجش عیار'}
                      {node.type === 'DEMO_TRADE' && 'معامله بیعانه'}
                      {node.type === 'AI_REVIEW' && 'تحلیل مربی طلاچی'}
                    </span>
                    <h3 className={`text-xs mt-0.5 tracking-tight line-clamp-1 ${style.title}`}>
                      {node.persianTitle}
                    </h3>
                  </div>

                </div>
              </div>
            );
          })}

        </div>

      </div>

      {/* DETAILED INTERACTIVE DRAWER / MODAL FOR COMMENCING ACTION */}
      <AnimatePresence>
        {selectedNode && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <div 
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setSelectedNode(null)}
            />

            {/* Notion style sliding drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-[#181c25] border-r border-[#2a2e39] h-full flex flex-col shadow-2xl z-10 overflow-hidden"
            >
              
              {/* Header */}
              <div className="p-6 bg-[#1c2030] border-b border-[#2a2e39]/60 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] text-amber-400 font-black uppercase tracking-wider mb-1">
                    <Award className="h-4 w-4" />
                    <span>کسب {formatPersian(selectedNode.xpReward)} امتیاز تجربه (XP)</span>
                  </div>
                  <h2 className="text-sm font-black text-white">{selectedNode.persianTitle}</h2>
                </div>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="p-2 text-gray-400 hover:text-white bg-slate-900/30 hover:bg-slate-900/60 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Content Container */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* 1. LESSON TYPE COMPONENT VIEW */}
                {selectedNode.type === 'LESSON' && (
                  <div className="space-y-6">
                    <div className="bg-[#121620] border border-[#2a2e39]/50 rounded-2xl p-5 text-right text-xs leading-relaxed text-gray-300 space-y-4 whitespace-pre-line">
                      {selectedNode.content?.lectureText}
                    </div>

                    {progress[selectedNode.id]?.status !== 'COMPLETED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          completeNode(selectedNode.id);
                          setSelectedNode(null);
                        }}
                        className="w-full bg-gradient-to-tr from-[#ffd700] to-yellow-500 text-slate-950 font-black py-3 rounded-2xl text-xs border-b-[3px] border-amber-600 active:translate-y-[1px] active:border-b-0 cursor-pointer shadow-[0_4px_15px_rgba(255,215,0,0.15)] flex items-center justify-center gap-1.5"
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>مطلب را فرا گرفتم (+{formatPersian(selectedNode.xpReward)} XP)</span>
                      </button>
                    ) : (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-center text-xs font-black flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="h-5 w-5" />
                        <span>این درس پیش‌تر با موفقیت گذرانده شده است!</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. QUIZ TYPE COMPONENT VIEW */}
                {selectedNode.type === 'QUIZ' && selectedNode.content?.quizQuestions && (
                  <div className="space-y-6">
                    {!showQuizResult ? (
                      <div className="space-y-5">
                        {/* Quiz Question progress bar */}
                        <div className="flex justify-between items-center text-xs font-bold text-gray-400">
                          <span>سوال {formatPersian(currentQuizQuestionIdx + 1)} از {formatPersian(selectedNode.content.quizQuestions.length)}</span>
                          <span className="text-amber-400">کوییز سنجش عیار</span>
                        </div>
                        <div className="w-full h-1 bg-[#121620] rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-amber-400"
                            style={{ width: `${((currentQuizQuestionIdx + 1) / selectedNode.content.quizQuestions.length) * 100}%` }}
                          />
                        </div>

                        {/* The Question Text */}
                        <div className="bg-[#121620] border border-[#2a2e39] rounded-2xl p-5 text-right text-xs font-black text-white leading-relaxed">
                          {selectedNode.content.quizQuestions[currentQuizQuestionIdx].question}
                        </div>

                        {/* Options */}
                        <div className="space-y-3">
                          {selectedNode.content.quizQuestions[currentQuizQuestionIdx].options.map((option, idx) => {
                            const isSelected = selectedOptionIdx === idx;
                            const isCorrect = idx === selectedNode.content?.quizQuestions?.[currentQuizQuestionIdx].correctIndex;
                            
                            let optionStyle = 'border-[#2a2e39] text-gray-300 hover:bg-[#121620]/30 hover:border-[#3a3f4e]';
                            if (isSelected) {
                              if (isAnswerSubmitted) {
                                optionStyle = isCorrect 
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300' 
                                  : 'border-rose-500 bg-rose-500/10 text-rose-300';
                              } else {
                                optionStyle = 'border-amber-500 bg-amber-500/5 text-[#ffd700]';
                              }
                            } else if (isAnswerSubmitted && isCorrect) {
                              optionStyle = 'border-emerald-500 bg-emerald-500/5 text-emerald-300';
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectOption(idx)}
                                disabled={isAnswerSubmitted}
                                className={`w-full text-right p-4 rounded-2xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${optionStyle}`}
                              >
                                <span>{option}</span>
                                {isAnswerSubmitted && isCorrect && <Check className="h-4.5 w-4.5 text-emerald-400 shrink-0" />}
                                {isAnswerSubmitted && isSelected && !isCorrect && <X className="h-4.5 w-4.5 text-rose-400 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* Feedback & Explanation Block */}
                        {isAnswerSubmitted && (
                          <div className="p-4 rounded-2xl text-xs bg-[#121620] border border-[#2a2e39] space-y-2 animate-in fade-in duration-300">
                            <span className="font-black flex items-center gap-1.5 justify-start text-amber-400">
                              <Info className="h-4 w-4" />
                              تحلیل هوشمند طلاچی:
                            </span>
                            <p className="text-gray-300 leading-relaxed">
                              {selectedNode.content.quizQuestions[currentQuizQuestionIdx].explanation}
                            </p>
                          </div>
                        )}

                        {/* Action buttons */}
                        {!isAnswerSubmitted ? (
                          <button
                            type="button"
                            onClick={handleSubmitQuizAnswer}
                            disabled={selectedOptionIdx === null}
                            className={`w-full font-black py-3 rounded-2xl text-xs border-b-[3px] transition-all flex items-center justify-center gap-1 ${
                              selectedOptionIdx !== null 
                                ? 'bg-gradient-to-tr from-[#ffd700] to-yellow-500 text-slate-950 border-amber-600 shadow-[0_4px_12px_rgba(255,215,0,0.15)] cursor-pointer' 
                                : 'bg-[#1e222d] text-gray-500 border-slate-800 cursor-not-allowed'
                            }`}
                          >
                            <span>ثبت پاسخ</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleNextQuizQuestion}
                            className="w-full bg-[#1e222d] hover:bg-[#252a37] text-white border border-[#2a2e39] font-black py-3 rounded-2xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>{currentQuizQuestionIdx < selectedNode.content.quizQuestions.length - 1 ? 'سوال بعدی' : 'مشاهده نتایج کوییز'}</span>
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ) : (
                      /* Quiz end summary card */
                      <div className="text-center space-y-6 py-8">
                        <div className="relative mx-auto w-20 h-20 flex items-center justify-center bg-gradient-to-tr from-[#ffd700] to-yellow-500 rounded-full shadow-[0_0_20px_rgba(255,215,0,0.3)]">
                          <Check className="h-10 w-10 text-slate-950 stroke-[3]" />
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-base font-black text-white">آفرین طلاچی! کوییز را گذراندید.</h3>
                          <p className="text-xs text-amber-400 font-bold">شما موفق به کسب {formatPersian(selectedNode.xpReward)} XP شدید!</p>
                        </div>

                        <div className="bg-[#121620] border border-[#2a2e39] p-4 rounded-2xl max-w-sm mx-auto text-right space-y-1">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="text-gray-400">تعداد سوالات پاسخ داده شده:</span>
                            <span className="text-white font-mono">{formatPersian(selectedNode.content.quizQuestions.length)}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="text-gray-400">پاسخ‌های صحیح شما:</span>
                            <span className="text-emerald-400 font-mono">{formatPersian(quizScore)}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedNode(null)}
                          className="w-full bg-[#ffd700] hover:bg-yellow-400 text-slate-950 font-black py-3 rounded-2xl text-xs border-b-2 border-amber-600 active:translate-y-[1px] active:border-b-0 cursor-pointer shadow-[0_4px_15px_rgba(255,215,0,0.2)]"
                        >
                          بازگشت به نقشه یادگیری
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. DEMO TRADE VIEW */}
                {selectedNode.type === 'DEMO_TRADE' && selectedNode.content?.demoTradeSpec && (
                  <div className="space-y-6 text-right">
                    <div className="bg-[#121620] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
                      <h4 className="text-xs font-black text-white border-b border-[#2a2e39] pb-2 flex items-center gap-1.5 justify-start">
                        <TrendingUp className="h-4.5 w-4.5 text-[#ffd700]" />
                        مشخصات فنی سفارش دمو طلاچی:
                      </h4>

                      <div className="grid grid-cols-2 gap-4 text-xs font-bold">
                        <div>
                          <span className="text-gray-500 block">نماد معاملاتی:</span>
                          <span className="text-white font-sans">{selectedNode.content.demoTradeSpec.targetSymbol}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">جهت پوزیشن:</span>
                          <span className="text-emerald-400">خرید (Long)</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">محدوده ورود معتبر (تومان):</span>
                          <span className="text-amber-400 font-mono">{selectedNode.content.demoTradeSpec.entryZone}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">حداقل سود هدف:</span>
                          <span className="text-emerald-400 font-mono">{formatPersian(selectedNode.content.demoTradeSpec.targetPips)} ریال</span>
                        </div>
                      </div>
                    </div>

                    {/* Simulation Logs Terminal */}
                    {demoTradeStatus !== 'idle' && (
                      <div className="bg-slate-950 rounded-2xl p-4 font-mono text-[10px] text-emerald-400 space-y-1.5 border border-[#2a2e39] min-h-[100px] select-none">
                        {demoTradeLog.map((log, i) => (
                          <div key={i} className="flex gap-1">
                            <span className="text-gray-600">&gt;</span>
                            <p className="leading-relaxed">{log}</p>
                          </div>
                        ))}
                        {demoTradeStatus === 'executing' && (
                          <span className="inline-block w-2 h-3.5 bg-emerald-400 animate-pulse ml-1" />
                        )}
                      </div>
                    )}

                    {demoTradeStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={handleSimulateDemoTrade}
                        className="w-full bg-gradient-to-tr from-[#ffd700] to-yellow-500 text-slate-950 font-black py-3 rounded-2xl text-xs border-b-[3px] border-amber-600 active:translate-y-[1px] active:border-b-0 cursor-pointer shadow-[0_4px_15px_rgba(255,215,0,0.15)] flex items-center justify-center gap-1.5"
                      >
                        <Play className="h-4.5 w-4.5 fill-slate-950 text-slate-950" />
                        <span>اجرای شبیه‌ساز معامله دمو (+{formatPersian(selectedNode.xpReward)} XP)</span>
                      </button>
                    )}

                    {demoTradeStatus === 'success' && (
                      <button
                        type="button"
                        onClick={() => setSelectedNode(null)}
                        className="w-full bg-[#1e222d] hover:bg-[#252a37] text-white border border-[#2a2e39] font-black py-3 rounded-2xl text-xs cursor-pointer"
                      >
                        با موفقیت انجام شد - بازگشت به نقشه
                      </button>
                    )}
                  </div>
                )}

                {/* 4. AI REVIEW VIEW */}
                {selectedNode.type === 'AI_REVIEW' && selectedNode.content?.aiReviewPrompt && (
                  <div className="space-y-6 text-right">
                    <div className="bg-[#121620] border border-[#2a2e39] rounded-2xl p-5 space-y-3">
                      <p className="text-xs font-black text-white leading-relaxed">
                        {selectedNode.content.aiReviewPrompt}
                      </p>
                      <textarea
                        value={aiReviewInput}
                        onChange={(e) => setAiReviewInput(e.target.value)}
                        placeholder="نظرات عاطفی، ترس‌ها یا تجربیات خود را در اینجا یادداشت کنید..."
                        rows={4}
                        disabled={isAnalyzing || aiCoachFeedback !== null}
                        className="w-full bg-[#181c25] border border-[#2a2e39] rounded-xl p-3 text-xs text-white outline-none focus:border-amber-500 text-right leading-relaxed resize-none mt-2"
                      />
                    </div>

                    {/* Dynamic AI response rendering */}
                    {isAnalyzing && (
                      <div className="bg-[#1c2030]/60 p-5 rounded-2xl border border-[#2a2e39] flex flex-col items-center justify-center text-center space-y-3">
                        <Brain className="h-8 w-8 text-amber-400 animate-bounce" />
                        <span className="text-xs font-bold text-gray-400">مربی هوش مصنوعی طلاچی در حال تحلیل وضعیت روانی شماست...</span>
                      </div>
                    )}

                    {aiCoachFeedback && (
                      <div className="bg-[#121620] border border-[#2a2e39] rounded-2xl p-5 space-y-5 text-right animate-in fade-in duration-300">
                        {/* Coach Meta */}
                        <div className="flex items-center justify-between border-b border-[#2a2e39] pb-3" dir="rtl">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                              <Brain className="h-5 w-5 text-amber-400" />
                            </div>
                            <div className="text-right">
                              <h4 className="text-xs font-black text-white">{aiCoachFeedback.mentorName || "حاج مرتضی"}</h4>
                              <span className="text-[10px] text-gray-400 block mt-0.5">لحن مربی: {aiCoachFeedback.toneIndicator || "دلسوز اما جدی"}</span>
                            </div>
                          </div>
                          
                          {/* Score Badge */}
                          {aiCoachFeedback.overallRating !== undefined && (
                            <div className="text-left">
                              <div className="flex items-center gap-1.5 justify-end">
                                <span className="text-xs font-black text-amber-400 font-mono">{formatPersian(aiCoachFeedback.overallRating)}</span>
                                <span className="text-[9px] text-gray-500">/ ۱۰۰</span>
                              </div>
                              <span className="text-[9px] text-amber-500 font-extrabold block mt-0.5 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                {aiCoachFeedback.ratingLabel || "عیار ذهن"}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Harsh Truth */}
                        {aiCoachFeedback.harshTruth && (
                          <div className="bg-rose-500/5 border border-rose-500/25 p-4 rounded-xl space-y-1">
                            <span className="text-[10px] text-rose-400 font-black flex items-center gap-1.5 justify-start">
                              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                              حقیقت تلخ مربی (چالش اصلی ذهن شما):
                            </span>
                            <p className="text-xs text-rose-200/90 leading-relaxed font-bold">
                              {aiCoachFeedback.harshTruth}
                            </p>
                          </div>
                        )}

                        {/* Detailed Evaluation */}
                        {aiCoachFeedback.detailedFeedback && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-amber-400 font-black block">تحلیل عیارسنجی رفتار معامله‌گری:</span>
                            <p className="text-xs text-gray-300 leading-relaxed">
                              {aiCoachFeedback.detailedFeedback}
                            </p>
                          </div>
                        )}

                        {/* Actionable Tips */}
                        {aiCoachFeedback.actionableTips && aiCoachFeedback.actionableTips.length > 0 && (
                          <div className="bg-[#1c2030]/50 border border-[#2a2e39]/50 p-4 rounded-xl space-y-3">
                            <span className="text-[10px] text-[#ffd700] font-black block border-b border-[#2a2e39]/50 pb-1.5">
                              سه توصیه طلایی مربی برای گام‌های بعدی:
                            </span>
                            <ul className="space-y-2 text-xs text-gray-300">
                              {aiCoachFeedback.actionableTips.map((tip: string, i: number) => (
                                <li key={i} className="flex gap-2 items-start justify-start">
                                  <span className="text-amber-500 font-sans font-black select-none mt-0.5">({formatPersian(i + 1)})</span>
                                  <p className="leading-relaxed text-right">{tip}</p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {!aiCoachFeedback && !isAnalyzing && (
                      <button
                        type="button"
                        onClick={handleAiReviewSubmit}
                        disabled={!aiReviewInput.trim()}
                        className={`w-full font-black py-3 rounded-2xl text-xs border-b-[3px] transition-all flex items-center justify-center gap-1.5 ${
                          aiReviewInput.trim() 
                            ? 'bg-gradient-to-tr from-[#ffd700] to-yellow-500 text-slate-950 border-amber-600 shadow-[0_4px_12px_rgba(255,215,0,0.15)] cursor-pointer' 
                            : 'bg-[#1e222d] text-gray-500 border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        <Brain className="h-4.5 w-4.5 stroke-[2.5]" />
                        <span>ارسال بازتاب روانی برای مربی طلاچی (+{formatPersian(selectedNode.xpReward)} XP)</span>
                      </button>
                    )}

                    {aiCoachFeedback && (
                      <button
                        type="button"
                        onClick={() => setSelectedNode(null)}
                        className="w-full bg-[#ffd700] hover:bg-yellow-400 text-slate-950 font-black py-3 rounded-2xl text-xs border-b-2 border-amber-600 active:translate-y-[1px] active:border-b-0 cursor-pointer shadow-[0_4px_15px_rgba(255,215,0,0.2)]"
                      >
                        پایان تحلیل روانشناسی
                      </button>
                    )}
                  </div>
                )}

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DUOLINGO STYLE LEVEL UP CELEBRATORY MODAL */}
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
                <Award className="h-12 w-12 text-slate-950" />
                <Sparkles className="absolute -top-1 -right-1 h-6 w-6 text-yellow-300 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-black text-white">افزایش عیار و صعود تراز طلاچی! 🏆</h2>
                <p className="text-sm text-amber-400 font-bold font-mono">شما به تراز {formatPersian(level)} صعود کردید!</p>
              </div>

              <p className="text-xs text-gray-300 leading-relaxed">
                انضباط مداوم شما در نوشتن احساسات، محاسبه پله‌ها و تحلیل اشتباهاتتان در تراز بنکداران سبزه میدان، نظر مربی ارشد را جلب کرده است. یک قدم به سمت یک معامله‌گر حرفه‌ای و باانضباط نزدیک‌تر شدید!
              </p>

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
