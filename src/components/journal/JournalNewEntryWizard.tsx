import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  ArrowRight, 
  Sparkles, 
  ShieldAlert, 
  HelpCircle, 
  CheckCircle2, 
  Heart, 
  Clock, 
  Sliders, 
  Upload, 
  FileText, 
  Zap, 
  Image,
  X,
  Target
} from 'lucide-react';
import { JournalTrade, TAG_TRANSLATION } from './JournalTypes';

// Farsi Digit Converter
const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

interface JournalNewEntryWizardProps {
  onAddTrade: (trade: JournalTrade) => void;
  onCancel: () => void;
}

export default function JournalNewEntryWizard({ onAddTrade, onCancel }: JournalNewEntryWizardProps) {
  const [step, setStep] = useState(1);
  
  // State for form
  const [type, setType] = useState<'BUY' | 'SELL'>('BUY');
  const [asset, setAsset] = useState('طلای آب‌شده');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [amount, setAmount] = useState('');
  const [leverage, setLeverage] = useState('1');
  const [duration, setDuration] = useState('۱ ساعت');
  
  // Step 2: Strategic Reason
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [mockScreenshot, setMockScreenshot] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Step 3: Psychology Sliders & Yes/No
  const [stressLevel, setStressLevel] = useState(5);
  const [confidenceLevel, setConfidenceLevel] = useState(8);
  const [fearLevel, setFearLevel] = useState(3);
  const [greedLevel, setGreedLevel] = useState(4);
  const [followedPlan, setFollowedPlan] = useState<boolean | null>(null);
  const [respectedRisk, setRespectedRisk] = useState<boolean | null>(null);
  const [takeAgain, setTakeAgain] = useState<boolean | null>(null);

  // Step 4: Notes
  const [biggestMistake, setBiggestMistake] = useState('');
  const [whatLearned, setWhatLearned] = useState('');

  // Form validations for each step
  const canGoToNextStep = () => {
    if (step === 1) {
      return (
        entryPrice !== '' && 
        exitPrice !== '' && 
        amount !== '' && 
        parseFloat(entryPrice) > 0 && 
        parseFloat(exitPrice) > 0 && 
        parseFloat(amount) > 0
      );
    }
    if (step === 2) {
      return selectedTags.length > 0;
    }
    if (step === 3) {
      return followedPlan !== null && respectedRisk !== null && takeAgain !== null;
    }
    if (step === 4) {
      return biggestMistake.trim() !== '' && whatLearned.trim() !== '';
    }
    return true;
  };

  const handleNext = () => {
    if (canGoToNextStep()) {
      setStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setStep(prev => Math.max(1, prev - 1));
  };

  const handleSubmit = () => {
    // Calculate PnL (leveraged / standard)
    const entry = parseFloat(entryPrice);
    const exit = parseFloat(exitPrice);
    const qty = parseFloat(amount);
    const lev = parseInt(leverage) || 1;
    
    // PNL is positive if BUY and exit > entry, or if SELL and entry > exit
    let rawPnl = (exit - entry) * qty;
    if (type === 'SELL') {
      rawPnl = (entry - exit) * qty;
    }
    const finalPnl = rawPnl * lev;

    // Calculate risk reward ratio
    const slDiff = Math.abs(entry - parseFloat(stopLoss || '0'));
    const tpDiff = Math.abs(parseFloat(takeProfit || '0') - entry);
    const riskRewardRatio = slDiff > 0 ? parseFloat((tpDiff / slDiff).toFixed(2)) : 2.0;

    const newTrade: JournalTrade = {
      id: 'jt-' + Date.now(),
      date: new Date().toLocaleDateString('fa-IR'),
      type,
      asset,
      entryPrice: entry,
      exitPrice: exit,
      stopLoss: parseFloat(stopLoss) || 0,
      takeProfit: parseFloat(takeProfit) || 0,
      amount: qty,
      leverage: lev,
      riskReward: riskRewardRatio,
      duration,
      whyEnterTags: selectedTags,
      stressLevel,
      confidenceLevel,
      fearLevel,
      greedLevel,
      followedPlan: !!followedPlan,
      respectedRisk: !!respectedRisk,
      takeAgain: !!takeAgain,
      biggestMistake,
      whatLearned,
      screenshotUrl: mockScreenshot || undefined,
      pnl: finalPnl
    };

    onAddTrade(newTrade);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag) 
        : [...prev, tag]
    );
  };

  // Mock file upload trigger
  const handleFileUploadMock = () => {
    setIsUploading(true);
    setTimeout(() => {
      // Pick a random trading chart thumbnail
      const chartUrls = [
        'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1642390061910-0f7121461f77?auto=format&fit=crop&w=600&q=80'
      ];
      const selected = chartUrls[Math.floor(Math.random() * chartUrls.length)];
      setMockScreenshot(selected);
      setIsUploading(false);
    }, 1200);
  };

  // Render Mascot dialog on top
  const renderMascotDialogue = () => {
    let dialogue = 'خوش آمدید! بیایید معامله اخیرتان را با دقت بنکداری سبزه میدان کالبدشکافی کنیم.';
    if (step === 1) dialogue = 'اول از همه ریز محاسبات عددی معامله شما. حجم، لوریج و تارگت‌ها را دقیق وارد کنید.';
    if (step === 2) dialogue = 'چرا وارد شدید پسر جون؟ هیچ بنکداری بدون دلیل منطقی طلا معامله نمی‌کنه. گزینه‌ها رو مشخص کن.';
    if (step === 3) dialogue = 'حالا بخش بحرانی: در طول معامله چقدر ضربان قلبت بالا رفت؟ آیا ترست غلبه کرد یا طمع کردی؟';
    if (step === 4) dialogue = 'در نهایت، چه درسی گرفتی؟ تریدر حرفه‌ای از بردهایش لذت می‌برد اما از باخت‌هایش عیار می‌گیرد.';
    
    return (
      <div className="flex items-center gap-4 bg-[#1e222d] p-4 rounded-2xl border border-[#2a2e39] relative">
        <div className="relative w-14 h-14 bg-[#121620] border border-amber-500/30 rounded-xl overflow-hidden flex items-center justify-center shrink-0">
          <svg className="w-12 h-12" viewBox="0 0 50 50" fill="none">
            {/* Mascot SVG simplified */}
            <path d="M 12 14 Q 25 2 38 14 C 42 16 42 20 38 22 C 34 23 16 23 12 22 C 8 20 8 16 12 14 Z" fill="#b45309" stroke="#ffd700" strokeWidth="1" />
            <path d="M 14 20 Q 25 24 36 20 L 34 38 Q 25 46 16 38 Z" fill="#fde047" opacity="0.9" />
            <path d="M 12 26 C 10 36 15 48 25 48 C 35 48 40 36 38 26 Z" fill="#ffffff" stroke="#d1d5db" strokeWidth="0.8" />
            <circle cx="20" cy="22" r="2.5" stroke="#4b5563" strokeWidth="1" fill="none" />
            <circle cx="30" cy="22" r="2.5" stroke="#4b5563" strokeWidth="1" fill="none" />
            <circle cx="20" cy="22" r="1" fill="#ffd700" />
            <circle cx="30" cy="22" r="1" fill="#ffd700" />
            <path d="M 24 36 L 36 36" stroke="#1f2937" strokeWidth="1.2" />
          </svg>
          <div className="absolute bottom-0 inset-x-0 bg-amber-500/10 text-[7px] text-[#ffd700] text-center font-bold">طلاچی</div>
        </div>
        <div className="flex-1 text-right">
          <p className="text-xs text-gray-200 font-bold leading-relaxed">{dialogue}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* Duolingo Progress Indicator (Top) */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-[11px] text-gray-400 select-none">
          <span className="font-bold text-[#ffd700]">گام {formatPersian(step)} از ۴: ثبت آگاهانه معامله</span>
          <span>{formatPersian(Math.round(((step - 1) / 4) * 100))}% کامل شده</span>
        </div>
        <div className="h-2 w-full bg-[#121620] rounded-full overflow-hidden border border-[#2a2e39]">
          <div 
            className="h-full bg-gradient-to-l from-yellow-500 via-amber-500 to-amber-600 rounded-full transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
      </div>

      {/* Mascot Speech Bubble */}
      {renderMascotDialogue()}

      {/* Main Container */}
      <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-6 shadow-xl relative overflow-hidden min-h-[350px] flex flex-col justify-between">
        
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 15 }}
            transition={{ duration: 0.2 }}
            className="space-y-5 flex-1"
          >
            
            {/* STEP 1: Specs */}
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-4 md:col-span-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-2 border-r-2 border-[#ffd700] pr-2">
                    مشخصات پایه تراکنش تعهدی
                  </h3>
                </div>

                {/* Position type */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">نوع موقعیت</label>
                  <div className="flex gap-2 p-1 bg-[#121620] rounded-xl border border-[#2a2e39]">
                    <button
                      type="button"
                      onClick={() => setType('BUY')}
                      className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all ${
                        type === 'BUY' 
                          ? 'bg-emerald-500 text-slate-950 shadow-md font-black' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      خرید تعهدی (Long)
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('SELL')}
                      className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all ${
                        type === 'SELL' 
                          ? 'bg-red-500 text-white shadow-md font-black' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      فروش تعهدی (Short)
                    </button>
                  </div>
                </div>

                {/* Asset */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">دارایی معامله شده</label>
                  <select
                    value={asset}
                    onChange={(e) => setAsset(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs font-bold focus:outline-none focus:border-[#ffd700]"
                  >
                    <option value="طلای آب‌شده">طلای آب‌شده (مظنه سبزه میدان)</option>
                    <option value="سکه امامی">سکه امامی طرح جدید</option>
                    <option value="ربع سکه">ربع سکه بهار آزادی</option>
                    <option value="طلای ۱۸ عیار">گرم طلای ۱۸ عیار</option>
                    <option value="اونس جهانی">اونس جهانی طلا (XAU/USD)</option>
                  </select>
                </div>

                {/* Duration */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">مدت زمان باز بودن موقعیت</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs font-bold focus:outline-none focus:border-[#ffd700]"
                  >
                    <option value="۱۵ دقیقه">۱۵ دقیقه</option>
                    <option value="۳۰ دقیقه">۳۰ دقیقه</option>
                    <option value="۱ ساعت">۱ ساعت</option>
                    <option value="۳ ساعت">۳ ساعت</option>
                    <option value="۵ ساعت">۵ ساعت</option>
                    <option value="۱۲ ساعت">۱۲ ساعت</option>
                    <option value="۱ روز">۱ روز</option>
                    <option value="بیشتر از ۲ روز">بیشتر از ۲ روز</option>
                  </select>
                </div>

                {/* Entry Price */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">قیمت ورود (میانگین پله‌ها)</label>
                  <input
                    type="number"
                    placeholder="به تومان یا دلار..."
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700]"
                  />
                </div>

                {/* Exit Price */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">قیمت تسویه نهایی</label>
                  <input
                    type="number"
                    placeholder="به تومان یا دلار..."
                    value={exitPrice}
                    onChange={(e) => setExitPrice(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700]"
                  />
                </div>

                {/* Amount / Qty */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">حجم معامله (گرم، واحد یا لات)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="مثال: ۵.۵ گرم یا ۲ سکه..."
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700]"
                  />
                </div>

                {/* Stop Loss */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">حد ضرر (Stop Loss) - اختیاری</label>
                  <input
                    type="number"
                    placeholder="اگر تنظیم نکرده‌اید خالی بگذارید..."
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700]"
                  />
                </div>

                {/* Take Profit */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">حد سود (Take Profit) - اختیاری</label>
                  <input
                    type="number"
                    placeholder="تارگت فروش شما..."
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700]"
                  />
                </div>

                {/* Leverage */}
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-gray-400">اهرم معامله (Leverage)</label>
                  <select
                    value={leverage}
                    onChange={(e) => setLeverage(e.target.value)}
                    className="w-full h-10 px-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs font-bold focus:outline-none focus:border-[#ffd700]"
                  >
                    <option value="1">بدون اهرم (۱x)</option>
                    <option value="2">اهرم دمو ۲x</option>
                    <option value="5">اهرم ویژه ۵x</option>
                    <option value="10">اهرم ۱۰x</option>
                    <option value="20">اهرم سنگین ۲۰x (پرخطر)</option>
                  </select>
                </div>

              </div>
            )}

            {/* STEP 2: Why Enter */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-white flex items-center gap-2 border-r-2 border-[#ffd700] pr-2">
                    تحلیل فنی و استراتژیک (چرا وارد معامله شدید؟)
                  </h3>
                  <p className="text-[10px] text-gray-400 mr-2">حداقل یک دلیل فنی یا بنیادی را برای تایید ورود علامت بزنید.</p>
                </div>

                {/* Tags grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(TAG_TRANSLATION).map(([key, farsiName]) => {
                    const isSelected = selectedTags.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleTag(key)}
                        className={`py-3 px-4 rounded-xl border text-center font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isSelected 
                            ? 'bg-amber-500/15 border-amber-500 text-[#ffd700] scale-[1.02] shadow-sm' 
                            : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400 hover:border-gray-500'
                        }`}
                      >
                        <span>{farsiName}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Screenshot Upload Mock */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-gray-400">تصویر چارت معاملاتی (Screenshot) - کمک به درک اشتباهات بصری</label>
                  
                  {mockScreenshot ? (
                    <div className="relative w-full max-w-sm h-32 rounded-xl overflow-hidden border border-amber-500/40 bg-[#121620] group">
                      <img src={mockScreenshot} alt="TradingView Chart Mockuped" className="w-full h-full object-cover opacity-80" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => setMockScreenshot(null)}
                          className="bg-red-500 p-2 rounded-full text-white hover:bg-red-600 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFileUploadMock}
                      disabled={isUploading}
                      className="w-full max-w-sm h-28 border-2 border-dashed border-[#2a2e39] hover:border-[#ffd700]/30 rounded-xl flex flex-col items-center justify-center gap-2 bg-[#121620]/40 transition-colors cursor-pointer group"
                    >
                      {isUploading ? (
                        <>
                          <Zap className="h-6 w-6 text-amber-500 animate-spin" />
                          <span className="text-[10px] text-[#ffd700]">در حال بهینه‌سازی سایز عکس...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-6 w-6 text-gray-500 group-hover:text-amber-400 transition-colors" />
                          <span className="text-xs text-gray-300 font-bold">آپلود اسکرین‌شات از تریدینگ‌ویو</span>
                          <span className="text-[10px] text-gray-500">پشتیبانی از drag & drop فایل چارت</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

              </div>
            )}

            {/* STEP 3: Psychology Sliders & Questions */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-white flex items-center gap-2 border-r-2 border-[#ffd700] pr-2">
                    ارزیابی و ضربان‌سنج روانی (Bazaar Psychology Index)
                  </h3>
                  <p className="text-[10px] text-gray-400 mr-2">احوال مغزی و روحی خود را در لحظه ورود به بازار صادقانه ثبت کنید.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-[#121620]/60 p-4 rounded-xl border border-[#2a2e39]/50">
                  
                  {/* Stress Level */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-red-400">میزان استرس (Stress Level)</span>
                      <span className="text-white font-mono">{formatPersian(stressLevel)} از ۱۰</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={stressLevel}
                      onChange={(e) => setStressLevel(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-[#171d2b] rounded-lg appearance-none cursor-pointer accent-red-500"
                    />
                    <p className="text-[9px] text-gray-500">هرچه استرس بالاتر باشد، احتمال بستن عجولانه پله بیشتر است.</p>
                  </div>

                  {/* Confidence Level */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-emerald-400">اعتماد به نفس قبل ورود (Confidence)</span>
                      <span className="text-white font-mono">{formatPersian(confidenceLevel)} از ۱۰</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={confidenceLevel}
                      onChange={(e) => setConfidenceLevel(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-[#171d2b] rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                    <p className="text-[9px] text-gray-500">بیش‌اطمینانی کاذب معمولا تله طمع طلایی ایجاد می‌کند.</p>
                  </div>

                  {/* Fear Level */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-blue-400">میزان ترس از ضرر (Fear Level)</span>
                      <span className="text-white font-mono">{formatPersian(fearLevel)} از ۱۰</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={fearLevel}
                      onChange={(e) => setFearLevel(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-[#171d2b] rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                  </div>

                  {/* Greed Level */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-amber-500">میزان طمع یا طمع سریع (Greed Level)</span>
                      <span className="text-white font-mono">{formatPersian(greedLevel)} از ۱۰</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={greedLevel}
                      onChange={(e) => setGreedLevel(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-[#171d2b] rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>

                </div>

                {/* Yes/No Toggles for discipline */}
                <div className="space-y-3.5 pt-2">
                  <h4 className="text-[11px] font-bold text-gray-400 border-b border-[#2a2e39]/40 pb-2">سؤالات طلایی انضباط فردی:</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Followed Plan */}
                    <div className="space-y-2 text-right">
                      <span className="text-[10px] font-bold text-gray-400 block">آیا طبق استراتژی و برنامه خود پیش رفتید؟</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setFollowedPlan(true)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            followedPlan === true 
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          بله، ۱۰۰٪ طبق برنامه
                        </button>
                        <button
                          type="button"
                          onClick={() => setFollowedPlan(false)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            followedPlan === false 
                              ? 'bg-red-500/10 border-red-500 text-red-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          خیر، احساسی شدم
                        </button>
                      </div>
                    </div>

                    {/* Respected Risk */}
                    <div className="space-y-2 text-right">
                      <span className="text-[10px] font-bold text-gray-400 block">آیا قوانین مدیریت ریسک حساب را رعایت کردید؟</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setRespectedRisk(true)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            respectedRisk === true 
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          بله، حد هرم ریسک
                        </button>
                        <button
                          type="button"
                          onClick={() => setRespectedRisk(false)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            respectedRisk === false 
                              ? 'bg-red-500/10 border-red-500 text-red-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          خیر، لوریج یا حجم بیش‌حد
                        </button>
                      </div>
                    </div>

                    {/* Take Again */}
                    <div className="space-y-2 text-right">
                      <span className="text-[10px] font-bold text-gray-400 block">آیا دوباره در این شرایط این معامله را انجام می‌دهید؟</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setTakeAgain(true)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            takeAgain === true 
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          بله، معامله درستی بود
                        </button>
                        <button
                          type="button"
                          onClick={() => setTakeAgain(false)}
                          className={`flex-1 text-center py-2 rounded-xl text-[11px] font-bold border transition-all ${
                            takeAgain === false 
                              ? 'bg-red-500/10 border-red-500 text-red-400 font-black' 
                              : 'bg-[#121620]/60 border-[#2a2e39] text-gray-400'
                          }`}
                        >
                          خیر، اشتباه محاسباتی
                        </button>
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            )}

            {/* STEP 4: Reflections & Learning */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-white flex items-center gap-2 border-r-2 border-[#ffd700] pr-2">
                    درس‌های آموخته شده و خوداصلاحی (Notion Reflection Guide)
                  </h3>
                  <p className="text-[10px] text-gray-400 mr-2">نوشتن خطاها و درس‌های ترید، کلید خروج از حالت تریدر احساسی و ورود به فاز حرفه‌ای تراز طلا است.</p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1 text-right">
                    <label className="block text-[11px] font-bold text-gray-400">بزرگ‌ترین اشتباه یا غفلت شما در این معامله چه بود؟</label>
                    <textarea
                      placeholder="مثال: عجله در خرید پله اول به خاطر فومو، جابجا کردن حد ضرر بر اثر ترس نوسان..."
                      value={biggestMistake}
                      onChange={(e) => setBiggestMistake(e.target.value)}
                      className="w-full h-20 p-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700] resize-none"
                    />
                  </div>

                  <div className="space-y-1 text-right">
                    <label className="block text-[11px] font-bold text-gray-400">مهم‌ترین درسی که از برنده یا بازنده شدن این معامله آموختید؟</label>
                    <textarea
                      placeholder="مثال: همیشه منتظر بسته شدن کندل ۴ ساعته مقاومت مثقال بمانم..."
                      value={whatLearned}
                      onChange={(e) => setWhatLearned(e.target.value)}
                      className="w-full h-20 p-3 bg-[#131722] border border-[#2a2e39] rounded-xl text-white text-xs focus:outline-none focus:border-[#ffd700] resize-none"
                    />
                  </div>
                </div>

              </div>
            )}

          </motion.div>
        </AnimatePresence>

        {/* Action Buttons (Duolingo Style primary thick bouncy buttons) */}
        <div className="flex justify-between items-center border-t border-[#2a2e39]/50 pt-4 mt-6 gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-gray-400 hover:text-white px-4 py-2 font-bold cursor-pointer"
          >
            انصراف
          </button>

          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                className="bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] text-white text-xs font-black py-2.5 px-4 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
                <span>قبلی</span>
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={!canGoToNextStep()}
                className={`py-2.5 px-6 rounded-xl text-slate-950 text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer border-b-2 active:translate-y-[1px] active:border-b-0 ${
                  canGoToNextStep() 
                    ? 'bg-amber-400 hover:bg-amber-500 border-amber-600' 
                    : 'bg-gray-800 text-gray-500 border-transparent pointer-events-none'
                }`}
              >
                <span>بعدی</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canGoToNextStep()}
                className={`py-3 px-8 rounded-xl text-slate-950 text-xs font-black transition-all flex items-center gap-2 cursor-pointer border-b-2 active:translate-y-[1px] active:border-b-0 ${
                  canGoToNextStep() 
                    ? 'bg-gradient-to-tr from-[#ffd700] to-yellow-500 hover:from-yellow-400 hover:to-amber-500 border-amber-600 shadow-[0_0_15px_rgba(245,158,11,0.2)]' 
                    : 'bg-gray-800 text-gray-500 border-transparent pointer-events-none'
                }`}
              >
                <Zap className="h-4 w-4 fill-slate-950" />
                <span>ثبت نهایی و کسب ۱۵۰+ XP</span>
              </button>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
