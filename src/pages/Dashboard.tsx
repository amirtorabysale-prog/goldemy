/**
 * Goldemy — داشبورد
 *
 * پیش‌تر JSX درون‌خطی داخل MainApp بود. جدا شدنش رفتاری را عوض نکرد.
 *
 * ترتیب بخش‌ها معنا دارد و تصادفی نیست:
 *   مسیر شروع → قدم بعدی → سؤال روز → سطح → مأموریت‌ها → آمار → چارت
 * هرچه بالاتر، «همین الان چه کار کنم» را مستقیم‌تر جواب می‌دهد. مسیر شروع تا
 * وقتی تمام نشده بالاتر از «قدم بعدی» می‌نشیند، چون خودش همان قدم بعدی است.
 *
 * ⚠️ هیچ state ی اینجا نیست و همه‌چیز از بالا می‌آید — عمدی. داشبورد چند
 * عددِ مشترک با ترمینال و پروفایل نشان می‌دهد؛ نسخه‌ی محلی یعنی دو عدد ناهماهنگ.
 */

import type { RefObject } from 'react';
import { BarChart3, Brain, CheckCircle2, Coins, DollarSign, Target, TrendingUp, Trophy } from 'lucide-react';

import { MiniPnlChart } from '../chart/MiniPnlChart';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { NEXT_ACTION_TONE } from '../lib/constants';
import { num } from '../lib/format';
import { JourneyCard } from '../onboarding/Journey';
import { Shimmer } from '../ui/Loading';
import type { RouteId } from '../router';
import type {
  DnaInsights,
  JourneyState,
  LevelProgress,
  Mission,
  NextAction,
  ProfileQuestion,
  ProfileQuizState,
  UserProfile,
  UserState,
} from '../types';

export function Dashboard({
  journey, skipJourney, resumeJourney,
  nextAction, navigate, setBottomTab, positionsSectionRef,
  quiz, quizIndex, quizSaving, quizDismissed, setQuizDismissed, answerQuiz,
  progress, missions, profile, userState, totalTrades, winRate, dnaInsights,
}: {
  journey: JourneyState | null;
  skipJourney: () => void;
  resumeJourney: () => void;
  nextAction: NextAction | null;
  navigate: (route: RouteId) => void;
  setBottomTab: (tab: 'positions' | 'history') => void;
  /** جدول پوزیشن‌ها زیر چارت است؛ «قدم بعدی» با این ref خودش را به آن می‌رساند. */
  positionsSectionRef: RefObject<HTMLDivElement | null>;
  quiz: ProfileQuizState | null;
  quizIndex: number;
  quizSaving: boolean;
  quizDismissed: boolean;
  setQuizDismissed: (dismissed: boolean) => void;
  answerQuiz: (question: ProfileQuestion, value: string) => void;
  progress: LevelProgress | null;
  missions: Mission[];
  profile: UserProfile | null;
  userState: UserState | null;
  totalTrades: number;
  winRate: number;
  dnaInsights: DnaInsights | null;
}) {
  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* ── مسیر شروع ──
          بالاتر از «قدم بعدی» می‌نشیند و تا وقتی تمام نشده، همان قدم بعدیِ
          واقعیِ کاربر است. با تمام شدن یا کنار گذاشتنش، خودش از داشبورد
          می‌رود و جای اصلی را به کارت «الان چه کار کنم؟» می‌دهد. */}
      {journey?.active && (
        <JourneyCard state={journey} onGo={navigate} onSkip={skipJourney} />
      )}

      {/* مسیر کنار گذاشته شده — یک خط، نه یک کارت؛ ولی راه برگشت باز است. */}
      {journey && journey.skipped && !journey.completed && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2a2e39] bg-[#1e222d] px-4 py-2.5">
          <span className="text-[11px] text-gray-400">
            مسیر شروع را کنار گذاشته‌ای — {journey.doneCount} از {journey.total} قدم رفته.
          </span>
          <button
            onClick={resumeJourney}
            className="text-[11px] font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
          >
            برگردان
          </button>
        </div>
      )}

      {/* ── کارت «الان چه کار کنم؟» — قلب داشبورد ── */}
      {nextAction && (
        <div className={`relative overflow-hidden rounded-2xl border p-6 sm:p-7 ${NEXT_ACTION_TONE[nextAction.tone].shell}`}>
          <div className={`absolute -top-16 -left-16 w-56 h-56 rounded-full blur-3xl opacity-20 ${NEXT_ACTION_TONE[nextAction.tone].glow}`} />
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
            <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center ${NEXT_ACTION_TONE[nextAction.tone].badge}`}>
              {(() => { const I = NEXT_ACTION_TONE[nextAction.tone].icon; return <I className="w-6 h-6" />; })()}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[11px] font-bold tracking-widest mb-1.5 ${NEXT_ACTION_TONE[nextAction.tone].kicker}`}>قدم بعدی تو</p>
              <h2 className="text-lg sm:text-xl font-black text-white leading-tight">{nextAction.title}</h2>
              <p className="text-xs text-gray-300 mt-2 leading-relaxed max-w-xl">{nextAction.body}</p>
            </div>
            <button
              onClick={() => {
                if ('act' in nextAction && nextAction.act) return nextAction.act();
                if ('focus' in nextAction && nextAction.focus) {
                  setBottomTab(nextAction.focus);
                  // جدول پوزیشن‌ها زیر چارت است و بدون اسکرول دیده نمی‌شود.
                  setTimeout(() => positionsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
                }
                if ('go' in nextAction && nextAction.go) navigate(nextAction.go);
              }}
              className={`shrink-0 font-black py-3 px-6 rounded-xl text-sm transition-all cursor-pointer ${NEXT_ACTION_TONE[nextAction.tone].cta}`}
            >
              {nextAction.cta}
            </button>
          </div>
        </div>
      )}

      {/* ── سؤال امروزِ مربی ──
          به‌جای پرسیدن پانزده سؤال در ثبت‌نام، روزی یکی دو تا. قابل رد کردن
          است چون اجبار در یادگیری، نتیجه‌ی معکوس می‌دهد. */}
      {quiz?.stage === 'daily' && quiz.questions[quizIndex] && !quizDismissed && (
        <div className="bg-gradient-to-l from-purple-500/10 via-[#1e222d] to-[#1e222d] border border-purple-500/25 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 overflow-hidden">
                <HugoAvatar mood="idle" size={28} animated={false} />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-widest text-purple-400/80">سؤال امروزِ مربی</p>
                <p className="text-[11px] text-gray-400">
                  شناخت تو: {num(quiz.progress.done)} از {num(quiz.progress.total)} سؤال
                </p>
              </div>
            </div>
            <button
              onClick={() => setQuizDismissed(true)}
              className="text-[11px] text-gray-400 hover:text-gray-300 transition-colors cursor-pointer shrink-0"
            >
              بعداً
            </button>
          </div>

          <h3 className="text-sm font-bold text-white leading-snug mb-3">{quiz.questions[quizIndex].question}</h3>

          <div className="grid sm:grid-cols-2 gap-2">
            {quiz.questions[quizIndex].options.map((o) => (
              <button
                key={o.value}
                disabled={quizSaving}
                onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                className="text-right bg-[#131722] border border-[#2a2e39] hover:border-purple-500/60 hover:bg-purple-500/5 rounded-xl px-3.5 py-2.5 text-[11px] text-gray-200 transition-all cursor-pointer disabled:opacity-50"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── سطح و مسیر پیشرفت ── */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
        {progress ? (
          <>
            {/* نوارِ سطح: عدد سطح، عنوانش، و آنچه سطح بعد باز می‌کند */}
            <div className="flex items-center gap-4 mb-5">
              <div className="relative shrink-0">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <span className="text-slate-900 text-xl font-black font-mono">{num(progress.level)}</span>
                </div>
                <Trophy className="absolute -bottom-1 -right-1 w-5 h-5 text-amber-400 bg-[#1e222d] rounded-full p-0.5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="text-sm font-black text-white truncate">{progress.title}</h3>
                  {/* dir=ltr لازم است: در متن راست‌چین، «۵۰ / ۱۰۰ XP» جابه‌جا
                      رندر می‌شود و خوانده می‌شود «۱۰۰ از ۵۰» — یعنی برعکسِ واقعیت. */}
                  <span className="text-[11px] text-gray-400 font-mono shrink-0" dir="ltr">
                    {progress.nextLevel
                      ? `${num(progress.xpIntoLevel)} / ${num(progress.xpForNextLevel)} XP`
                      : `${num(progress.xp)} XP`}
                  </span>
                </div>

                <div className="h-2 bg-[#0d0f14] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-amber-400 to-amber-600 transition-all duration-700"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>

                <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                  {progress.nextLevel
                    ? <>سطح بعد: <span className="text-amber-400/90 font-bold">{progress.nextLevel.title}</span> — {num(progress.nextLevel.analyses)} تحلیل مربی در روز به‌جای {num(progress.analysesPerDay)}</>
                    : <>بالاترین سطح. {num(progress.analysesPerDay)} تحلیل مربی در روز.</>}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-gray-300">مأموریت‌های تو</h4>
              <span className="text-[11px] text-gray-400">با هر مأموریت، امتیاز و سطح می‌گیری</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {missions.map((m) => {
                const percent = m.target ? Math.min(100, Math.round((m.current / m.target) * 100)) : 100;
                return (
                  <div
                    key={m.id}
                    className={`relative rounded-xl border p-3.5 transition-colors ${m.done ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-[#131722] border-[#2a2e39]'}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${m.done ? 'bg-emerald-500 text-slate-900' : 'bg-[#2a2e39] text-gray-400'}`}>
                          {m.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[11px] font-black font-mono">{num(m.tier)}</span>}
                        </div>
                        <p className={`text-xs font-bold leading-snug ${m.done ? 'text-emerald-300' : 'text-white'}`}>{m.title}</p>
                      </div>
                      {/* «پله‌ی ۲ از ۵» یعنی هنوز راه هست — همان چیزی که نبودش
                          مسیر قبلی را بعد از چهار قدم به بن‌بست می‌رساند. */}
                      <span className="text-[11px] text-gray-400 font-mono shrink-0 mt-0.5">
                        {num(m.tier)}/{num(m.totalTiers)}
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-400 leading-relaxed mb-2.5">{m.hint}</p>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-[#0d0f14] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${m.done ? 'bg-emerald-500' : 'bg-amber-500/70'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-gray-400 shrink-0">
                        {m.target ? `${num(m.current)}/${num(m.target)}` : 'کامل'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Shimmer className="w-14 h-14 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <Shimmer className="h-3 w-32" />
                <Shimmer className="h-2 w-full" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => <Shimmer key={i} className="h-24 rounded-xl" />)}
            </div>
          </div>
        )}
      </div>

      {/* ── آمار ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {[
          { icon: DollarSign, color: 'text-emerald-400', label: 'موجودی ریالی', value: userState ? num(userState.rialBalance) : '---', unit: 'تومان' },
          { icon: Coins, color: 'text-amber-400', label: 'موجودی طلا', value: userState ? num(userState.goldBalance, 2) : '---', unit: 'گرم' },
          { icon: BarChart3, color: 'text-blue-400', label: 'معاملات بسته‌شده', value: num(totalTrades), unit: '' },
          { icon: Target, color: 'text-purple-400', label: 'نرخ برد', value: `${num(winRate)}٪`, unit: '' },
        ].map((s) => (
          <div key={s.label} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 sm:p-5 hover:border-[#3a3f4d] transition-colors">
            <s.icon className={`${s.color} w-5 h-5 mb-2.5`} />
            <p className="text-[11px] text-gray-400 mb-1">{s.label}</p>
            <p className="text-base sm:text-lg font-bold text-white font-mono truncate">
              {s.value}{s.unit && <span className="text-[11px] text-gray-400 mr-1">{s.unit}</span>}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* ── نمودار سود و زیان ── */}
        <div className="lg:col-span-3 bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-amber-400" /> سود و زیان تجمعی</h3>
          <div className="h-44">
            {userState && userState.pnlHistory.length > 1
              ? <MiniPnlChart data={userState.pnlHistory} />
              : <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                  <BarChart3 className="w-7 h-7 text-gray-700" />
                  <p className="text-gray-400 text-xs">بعد از چند معامله، مسیر سود و زیانت اینجا رسم می‌شود.</p>
                </div>}
          </div>
        </div>

        {/* ── مهم‌ترین نکته‌ی رفتاری ── */}
        <div className="lg:col-span-2 bg-gradient-to-br from-purple-500/10 to-[#1e222d] border border-purple-500/25 rounded-2xl p-5 flex flex-col">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><Brain className="w-4 h-4 text-purple-400" /> نکته‌ی رفتاری</h3>
          <p className="text-xs text-gray-300 leading-relaxed flex-1">
            {dnaInsights?.headline || 'در حال خواندن الگوی رفتاری‌ات...'}
          </p>
          <button
            onClick={() => navigate('profile')}
            className="mt-4 w-full text-center bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            دیدن تحلیل کامل
          </button>
        </div>
      </div>
    </div>
  );
}
