/**
 * Goldemy — لایه‌های شناور
 *
 * هر چیزی که *روی* رابط می‌نشیند: تُست‌ها، مودال‌ها، پرده‌ی جابه‌جایی، و ویجت
 * پشتیبانی. پیش‌تر JSX درون‌خطی داخل MainApp بود.
 *
 * ⚠️ ترتیب اینجا ترتیب اولویت است، نه سلیقه. مودال خوشامد پیش از سؤال‌های
 * آشنایی می‌آید و تا وقتی باز است، آن یکی بسته می‌ماند — اول باید معلوم شود
 * کاربر کجا آمده، بعد از او سؤال پرسیده شود. شرط‌های showWelcome و
 * tourHoldsScreen و onboardingOpen همین را نگه می‌دارند؛ جابه‌جایشان نکن.
 */

import { AnimatePresence, motion } from 'motion/react';
import { Send, X } from 'lucide-react';

import { AccuracyDetail } from '../coach/Accuracy';
import { DailyCheckIn, DayReviewModal } from '../coach/DailyPlan';
import { AnalysisText } from '../coach/MentorMessage';
import { WeeklyReportModal } from '../coach/WeeklyReport';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { num } from '../lib/format';
import { JourneyFinale, WelcomeGate } from '../onboarding/Journey';
import { SupportWidget } from './SupportWidget';
import { MentorThinking } from '../ui/Loading';
import { RouteTransition } from '../ui/LogoTransition';
import type { RouteId } from '../router';
import type {
  AnalysisState,
  CompletedTrade,
  DailyPlanState,
  DayBias,
  JourneyState,
  ProfileQuestion,
  ProfileQuizState,
  Toast,
  WeeklyReport,
} from '../types';

export function GlobalOverlays({
  authToken, route,
  toasts, removeToast,
  quiz, quizIndex, quizSaving, answerQuiz, onboardingOpen,
  analysis, setAnalysis, analysisQuestion, setAnalysisQuestion, requestAnalysis, openAnalysis,
  accuracyTrade, setAccuracyTrade,
  weeklyReport, showReport, dismissReport,
  dailyPlan, showCheckIn, skipCheckIn, submitPlan, planSaving, planError,
  showDayReview, setShowDayReview,
  journey, showWelcome, startJourney, skipJourney, displayName,
  showFinale, setShowFinale,
  tourHoldsScreen,
}: {
  authToken: string;
  route: RouteId;

  toasts: Toast[];
  removeToast: (id: string) => void;

  quiz: ProfileQuizState | null;
  quizIndex: number;
  quizSaving: boolean;
  answerQuiz: (question: ProfileQuestion, value: string) => void;
  /** سؤال‌های آشنایی روی صفحه‌اند — بقیه‌ی لایه‌ها باید کنار بکشند. */
  onboardingOpen: boolean;

  analysis: AnalysisState | null;
  setAnalysis: (state: AnalysisState | null) => void;
  analysisQuestion: string;
  setAnalysisQuestion: (question: string) => void;
  requestAnalysis: (trade: CompletedTrade, question: string | null) => void;
  openAnalysis: (trade: CompletedTrade) => void;

  accuracyTrade: CompletedTrade | null;
  setAccuracyTrade: (trade: CompletedTrade | null) => void;

  weeklyReport: WeeklyReport | null;
  showReport: boolean;
  dismissReport: () => void;

  dailyPlan: DailyPlanState | null;
  showCheckIn: boolean;
  skipCheckIn: () => void;
  submitPlan: (input: { bias: DayBias; maxLoss: number; maxTrades: number; note: string }) => void;
  planSaving: boolean;
  planError: string | null;

  showDayReview: boolean;
  setShowDayReview: (show: boolean) => void;

  journey: JourneyState | null;
  showWelcome: boolean;
  startJourney: () => void;
  skipJourney: () => void;
  displayName: string;

  showFinale: boolean;
  setShowFinale: (show: boolean) => void;

  /** تور راهنما صفحه را گرفته — هیچ مودال دیگری نباید رویش بیاید. */
  tourHoldsScreen: boolean;
}) {
  return (
    <>

    <SupportWidget token={authToken} page={route} />

    {/* پرده‌ی جابه‌جایی — با هر تغییر مسیر یک‌بار پخش می‌شود */}
    <RouteTransition routeKey={route} />

    {/* ── TOASTS ── */}
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <AnimatePresence>{toasts.map(t => (
        <motion.div key={t.id} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="pointer-events-auto">
          <div className={`p-4 rounded-xl flex items-center justify-between border-l-4 backdrop-blur-md shadow-lg ${t.type === 'success' ? 'bg-emerald-900/90 border-emerald-500 text-emerald-100' : t.type === 'error' ? 'bg-red-900/90 border-red-500 text-red-100' : 'bg-amber-900/90 border-amber-500 text-amber-100'}`}>
            <span className="text-xs font-bold">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="p-1 hover:bg-white/10 rounded cursor-pointer"><X className="h-4 w-4"/></button>
          </div>
        </motion.div>
      ))}</AnimatePresence>
    </div>

    {/* ── مسیر شناخت کاربر: سؤال‌های شروع ──
        فقط سه سؤال، و همان لحظه‌ی اول. بیشتر از این در ثبت‌نام، کاربر را فراری
        می‌دهد؛ بقیه‌ی سؤال‌ها روزهای بعد و در دل استفاده‌ی عادی پرسیده می‌شوند. */}
    <AnimatePresence>
      {!showWelcome && !tourHoldsScreen && quiz?.stage === 'onboarding' && quiz.questions[quizIndex] && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" dir="rtl">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <motion.div
            key={quiz.questions[quizIndex].id}
            initial={{ scale: 0.96, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-6 z-10 space-y-5"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold tracking-widest text-amber-400">آشنایی اولیه</span>
                <span className="text-[11px] text-gray-400 font-mono">{quizIndex + 1} / {quiz.questions.length}</span>
              </div>
              <div className="h-1 bg-[#131722] rounded-full overflow-hidden mb-5">
                <div className="h-full bg-amber-500 rounded-full transition-all duration-300" style={{ width: `${((quizIndex) / quiz.questions.length) * 100}%` }} />
              </div>
              <h3 className="text-base font-black text-white leading-snug">{quiz.questions[quizIndex].question}</h3>
              {quiz.questions[quizIndex].hint && (
                <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">{quiz.questions[quizIndex].hint}</p>
              )}
            </div>

            <div className="space-y-2">
              {quiz.questions[quizIndex].options.map((o) => (
                <button
                  key={o.value}
                  disabled={quizSaving}
                  onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                  className="w-full text-right bg-[#131722] border border-[#2a2e39] hover:border-amber-500/60 hover:bg-amber-500/5 rounded-xl px-4 py-3 text-xs text-gray-200 transition-all cursor-pointer disabled:opacity-50"
                >
                  {o.label}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-gray-400 text-center">
              این‌ها فقط برای این است که مربی بداند با چه کسی حرف می‌زند.
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* ── تحلیل معامله توسط مربی ──
        مربی همین معامله را با بافتار چارت می‌بیند، نه به‌طور کلی. سهمیه‌ی روزانه
        دارد چون هر تحلیل یک فراخوانی مدل زبانی است — و همین‌جاست که بعداً به
        پلن اشتراک وصل می‌شود. */}
    <AnimatePresence>
      {analysis && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer" onClick={() => !analysis.loading && setAnalysis(null)} />
          <motion.div
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
            className="relative w-full sm:max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-t-2xl sm:rounded-2xl z-10 flex flex-col max-h-[88vh]"
          >
            {/* سرصفحه: هویت مربی + خودِ معامله، تا کاربر بداند درباره‌ی کدام معامله حرف می‌زنیم */}
            <div className="shrink-0 p-5 pb-3.5 border-b border-[#2a2e39]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center overflow-hidden">
                    <HugoAvatar mood={analysis.loading ? 'thinking' : 'idle'} size={30} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white leading-tight">نقدِ هوگو</h3>
                    <p className="text-[11px] text-gray-400">روی همین معامله، نه نصیحت کلی</p>
                  </div>
                </div>
                <button onClick={() => !analysis.loading && setAnalysis(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#131722] border border-[#2a2e39]/60 rounded-lg px-3 py-2 text-[11px] font-mono">
                <span className={analysis.trade.type === 'BUY' ? 'text-emerald-400' : 'text-red-400'}>
                  {analysis.trade.type === 'BUY' ? 'خرید' : 'فروش'} {num(analysis.trade.amount, 2)} گرم
                </span>
                <span className="text-gray-400">{num(analysis.trade.entryPrice)} ← {num(analysis.trade.exitPrice ?? 0)}</span>
                <span className={`font-bold mr-auto ${(analysis.trade.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {num(analysis.trade.pnl)} ت
                </span>
              </div>
            </div>

            {/* بدنه: تحلیل و دورهای پرسش‌وپاسخ */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {analysis.turns.map((turn, i) => (
                <div key={i} className="space-y-2.5">
                  {turn.question && (
                    <div className="flex justify-end">
                      <div className="bg-amber-500/10 border border-amber-500/25 text-amber-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[11px] max-w-[85%] leading-relaxed">
                        {turn.question}
                      </div>
                    </div>
                  )}
                  <AnalysisText text={turn.content} />
                  {i < analysis.turns.length - 1 && <div className="h-px bg-[#2a2e39]" />}
                </div>
              ))}

              {analysis.loading && <MentorThinking />}

              {analysis.error && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl px-3.5 py-2.5 space-y-2">
                  <p className="text-red-300 text-[11px] leading-relaxed">{analysis.error}</p>
                  {/* بن‌بست نشود: اگر ایراد گذرا بوده، یک دکمه کافی است.
                      وقتی سهمیه تمام شده تلاش دوباره بی‌فایده است، پس نشان داده نمی‌شود. */}
                  {analysis.quota?.remaining !== 0 && (
                    <button
                      onClick={() => requestAnalysis(analysis.trade, null)}
                      disabled={analysis.loading}
                      className="text-[11px] font-bold text-red-200 hover:text-white underline underline-offset-2 cursor-pointer disabled:opacity-50"
                    >
                      دوباره تلاش کن
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* پاورقی: پرسش پیگیری + سهمیه */}
            <div className="shrink-0 border-t border-[#2a2e39] p-4 space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={analysisQuestion}
                  onChange={(e) => setAnalysisQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && analysisQuestion.trim() && !analysis.loading) requestAnalysis(analysis.trade, analysisQuestion.trim());
                  }}
                  maxLength={300}
                  disabled={analysis.loading}
                  placeholder="سؤالی درباره‌ی این معامله داری؟"
                  className="flex-1 min-w-0 bg-[#131722] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-[11px] text-white outline-none focus:border-purple-500/50 transition-colors placeholder:text-gray-500 disabled:opacity-50"
                />
                <button
                  onClick={() => requestAnalysis(analysis.trade, analysisQuestion.trim())}
                  disabled={analysis.loading || !analysisQuestion.trim()}
                  className="shrink-0 bg-purple-500 hover:bg-purple-600 disabled:opacity-40 disabled:hover:bg-purple-500 text-white w-10 h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              {analysis.quota && (
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  {analysis.quota.remaining > 0
                    ? <>امروز {num(analysis.quota.remaining)} تحلیل از {num(analysis.quota.limit)} تحلیلِ رایگانت باقی مانده.</>
                    : <>سهمیه‌ی امروزت تمام شد. فردا {num(analysis.quota.limit)} تحلیل تازه داری.</>}
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* ── جزئیات امتیاز دقت ── */}
    <AnimatePresence>
      {accuracyTrade?.accuracy && (
        <AccuracyDetail
          trade={accuracyTrade}
          onClose={() => setAccuracyTrade(null)}
          onAnalyze={() => { const t = accuracyTrade; setAccuracyTrade(null); openAnalysis(t); }}
        />
      )}
    </AnimatePresence>

    {/* ── گزارش هفتگی ── */}
    <AnimatePresence>
      {showReport && weeklyReport && <WeeklyReportModal report={weeklyReport} onClose={dismissReport} />}
    </AnimatePresence>

    {/* ── چک‌این صبح ── */}
    <AnimatePresence>
      {/* ⚠️ دیده شدنِ چک‌این *مشتق* است، نه فقط یک پرچمِ قفل‌شده.
          🐛 پیش‌تر فقط به showCheckIn نگاه می‌شد و چون پیمانِ روز زودتر از
          وضعیتِ مسیر می‌رسید، چک‌این در همان پنجره‌ی کوتاه باز می‌شد و دیگر
          بسته نمی‌شد — نتیجه‌اش این بود که تور و مودال خوش‌آمد روی یک چک‌این
          بازِ زیرشان می‌نشستند. حالا هر کدام از این‌ها که روی صفحه باشد،
          چک‌این کنار می‌رود و بعدش خودش برمی‌گردد. */}
      {showCheckIn && !showWelcome && !tourHoldsScreen && !onboardingOpen && (
        <DailyCheckIn
          initial={dailyPlan?.plan ?? null}
          onSubmit={submitPlan} onSkip={skipCheckIn}
          saving={planSaving} error={planError}
        />
      )}
    </AnimatePresence>

    {/* ── گزارش پایان روز ── */}
    <AnimatePresence>
      {showDayReview && dailyPlan?.review && (
        <DayReviewModal review={dailyPlan.review} streak={dailyPlan.streak} onClose={() => setShowDayReview(false)} />
      )}
    </AnimatePresence>

    {/* ── اولین برخورد: هوگو خودش را معرفی می‌کند و مسیر را نشان می‌دهد ──
        ⚠️ پیش از سؤال‌های آشنایی می‌آید نه بعدش: اول باید معلوم شود کاربر کجا
        آمده، بعد از او سؤال پرسیده شود. به همین دلیل هم مودال سؤال‌ها تا وقتی
        این باز است، بسته می‌ماند. */}
    <AnimatePresence>
      {showWelcome && journey && (
        <WelcomeGate
          state={journey}
          name={displayName || null}
          onStart={startJourney}
          onSkip={skipJourney}
        />
      )}
    </AnimatePresence>

    {/* ── جشن پایان مسیر — سرور تضمین می‌کند فقط یک‌بار ── */}
    <AnimatePresence>
      {showFinale && <JourneyFinale onClose={() => setShowFinale(false)} />}
    </AnimatePresence>
    </>
  );
}
