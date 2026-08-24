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

import { PnlChart } from '../chart/PnlChart';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { NEXT_ACTION_TONE } from '../lib/constants';
import { formatChange, num } from '../lib/format';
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
  /**
   * ⚠️ موجودی ریالی عمداً اینجا نیست — همان عدد در نوار بالای صفحه هست و
   * دو بار نشان دادنِ یک چیز، جای یک عددِ تازه را می‌گیرد. به‌جایش سود و
   * زیانِ همین هفته می‌آید که هیچ‌جای دیگر دیده نمی‌شود.
   */
  const weekPnl = (userState?.completedTrades ?? [])
    .filter((t) => Date.now() - t.timestamp < 7 * 24 * 60 * 60 * 1000)
    .reduce((sum, t) => sum + (t.pnl || 0), 0);

  const hasGold = (userState?.goldBalance ?? 0) > 0;

  const statCards: { icon: typeof Coins; label: string; value: string; unit?: string; tone?: string; emptyCta?: string }[] = [
    {
      icon: TrendingUp,
      label: 'سود و زیان این هفته',
      value: userState ? formatChange(Math.round(weekPnl)) : '---',
      unit: 'تومان',
      // ⚠️ اینجا سبز و قرمز *درست* است: سود و زیان دقیقاً جهت بازار است.
      tone: weekPnl > 0 ? 'text-up' : weekPnl < 0 ? 'text-down-text' : 'text-ink',
    },
    {
      icon: Coins,
      label: 'موجودی طلا',
      value: userState ? num(userState.goldBalance, 2) : '---',
      unit: 'گرم',
      emptyCta: hasGold ? undefined : 'هنوز طلایی نخریده‌ای',
    },
    { icon: BarChart3, label: 'معاملات بسته‌شده', value: num(totalTrades) },
    { icon: Target, label: 'نرخ برد', value: `${num(winRate)}٪` },
  ];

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
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-2.5">
          <span className="text-[11px] text-muted">
            مسیر شروع را کنار گذاشته‌ای — {journey.doneCount} از {journey.total} قدم رفته.
          </span>
          <button
            onClick={resumeJourney}
            className="text-[11px] font-bold text-brand hover:text-brand-soft transition-colors cursor-pointer shrink-0"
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
              <h2 className="text-lg sm:text-xl font-black text-ink leading-tight">{nextAction.title}</h2>
              <p className="text-xs text-ink-2 mt-2 leading-relaxed max-w-xl">{nextAction.body}</p>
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
        <div className="bg-gradient-to-l from-ai/10 via-surface-raised to-surface-raised border border-ai/25 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-ai/10 flex items-center justify-center shrink-0 overflow-hidden">
                <HugoAvatar mood="idle" size={28} animated={false} />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-widest text-ai-text/80">سؤال امروزِ مربی</p>
                <p className="text-[11px] text-muted">
                  شناخت تو: {num(quiz.progress.done)} از {num(quiz.progress.total)} سؤال
                </p>
              </div>
            </div>
            <button
              onClick={() => setQuizDismissed(true)}
              className="text-[11px] text-muted hover:text-ink-2 transition-colors cursor-pointer shrink-0"
            >
              بعداً
            </button>
          </div>

          <h3 className="text-sm font-bold text-ink leading-snug mb-3">{quiz.questions[quizIndex].question}</h3>

          <div className="grid sm:grid-cols-2 gap-2">
            {quiz.questions[quizIndex].options.map((o) => (
              <button
                key={o.value}
                disabled={quizSaving}
                onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                className="text-right bg-surface border border-line hover:border-ai/60 hover:bg-ai/5 rounded-xl px-3.5 py-2.5 text-[11px] text-ink-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── سطح و مسیر پیشرفت ── */}
      <div className="bg-surface-raised border border-line rounded-2xl p-5">
        {progress ? (
          <>
            {/* نوارِ سطح: عدد سطح، عنوانش، و آنچه سطح بعد باز می‌کند */}
            <div className="flex items-center gap-4 mb-5">
              <div className="relative shrink-0">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand to-brand-deep flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <span className="text-surface text-xl font-black font-mono">{num(progress.level)}</span>
                </div>
                <Trophy className="absolute -bottom-1 -right-1 w-5 h-5 text-brand bg-surface-raised rounded-full p-0.5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="text-sm font-black text-ink truncate">{progress.title}</h3>
                  {/* dir=ltr لازم است: در متن راست‌چین، «۵۰ / ۱۰۰ XP» جابه‌جا
                      رندر می‌شود و خوانده می‌شود «۱۰۰ از ۵۰» — یعنی برعکسِ واقعیت. */}
                  <span className="text-[11px] text-muted font-mono shrink-0" dir="ltr">
                    {progress.nextLevel
                      ? `${num(progress.xpIntoLevel)} / ${num(progress.xpForNextLevel)} XP`
                      : `${num(progress.xp)} XP`}
                  </span>
                </div>

                <div className="h-2 bg-surface-sunken rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-brand to-brand-deep transition-all duration-700"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>

                <p className="text-[11px] text-muted mt-1.5 leading-relaxed">
                  {progress.nextLevel
                    ? <>سطح بعد: <span className="text-brand/90 font-bold">{progress.nextLevel.title}</span> — {num(progress.nextLevel.analyses)} تحلیل مربی در روز به‌جای {num(progress.analysesPerDay)}</>
                    : <>بالاترین سطح. {num(progress.analysesPerDay)} تحلیل مربی در روز.</>}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-ink-2">مأموریت‌های تو</h4>
              <span className="text-[11px] text-muted">با هر مأموریت، امتیاز و سطح می‌گیری</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {missions.map((m) => {
                const percent = m.target ? Math.min(100, Math.round((m.current / m.target) * 100)) : 100;
                return (
                  <div
                    key={m.id}
                    className={`relative rounded-xl border p-3.5 transition-colors ${m.done ? 'bg-brand/5 border-brand/30' : 'bg-surface border-line'}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${m.done ? 'bg-brand text-surface' : 'bg-line text-muted'}`}>
                          {m.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[11px] font-black font-mono">{num(m.tier)}</span>}
                        </div>
                        <p className={`text-xs font-bold leading-snug ${m.done ? 'text-brand' : 'text-ink'}`}>{m.title}</p>
                      </div>
                      {/* «پله‌ی ۲ از ۵» یعنی هنوز راه هست — همان چیزی که نبودش
                          مسیر قبلی را بعد از چهار قدم به بن‌بست می‌رساند. */}
                      <span className="text-[11px] text-muted font-mono shrink-0 mt-0.5">
                        {num(m.tier)}/{num(m.totalTiers)}
                      </span>
                    </div>

                    <p className="text-[11px] text-muted leading-relaxed mb-2.5">{m.hint}</p>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-surface-sunken rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${m.done ? 'bg-brand' : 'bg-brand/50'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-muted shrink-0">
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
        {/* ⚠️ آیکون‌ها هم‌رنگ و خنثی‌اند. پیش‌تر هر کدام رنگ خودش را داشت
            (سفید، طلایی، آبی، بنفش) و نتیجه یک رنگین‌کمان بود که هیچ‌کدامش
            معنایی نداشت — بنفش یعنی «هوگو حرف می‌زند» و آبی یعنی «وضعیت
            ثانویه»، نه «نرخ برد». عدد خودش پررنگ است و کار را می‌کند. */}
        {statCards.map((s) => (
          <div key={s.label} className="bg-surface-raised border border-line rounded-xl p-4 sm:p-5 hover:border-line-loud transition-colors">
            <s.icon className="text-muted w-5 h-5 mb-2.5" aria-hidden="true" />
            <p className="text-[11px] text-muted mb-1">{s.label}</p>
            {/* حالت خالی = دعوت به اقدام، نه اطلاعیه.
                «موجودی طلا: 0.00 گرم» یک آمار نیست؛ یعنی کاربر هنوز شروع
                نکرده — و آنجا جای یک دکمه است، نه یک صفر. */}
            {s.emptyCta && userState ? (
              <button
                onClick={() => navigate('terminal')}
                className="text-right text-[13px] font-bold text-brand hover:text-brand-soft transition-colors cursor-pointer"
              >
                {s.emptyCta} ←
              </button>
            ) : (
              <p className={`text-base sm:text-lg font-bold font-mono truncate ${s.tone ?? 'text-ink'}`}>
                {s.value}{s.unit && <span className="text-[11px] text-muted mr-1">{s.unit}</span>}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* ── نمودار سود و زیان ── */}
        <div className="lg:col-span-3 bg-surface-raised border border-line rounded-2xl p-5">
          <h3 className="text-sm font-bold text-ink-2 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-brand" /> سود و زیان تجمعی</h3>
          {/* ⚠️ ورودی `completedTrades` است نه `pnlHistory`. آن آرایه فقط
              ساعت و دقیقه دارد (server/index.js) و با ساعتِ خالی نه می‌شود
              بازه‌ی روزانه ساخت نه تاریخ نشان داد. همان داده از روی
              معامله‌ها اینجا دوباره ساخته می‌شود، این بار با timestamp. */}
          <div className="h-64 sm:h-56">
            {userState && userState.completedTrades.length > 0
              ? <PnlChart trades={userState.completedTrades} />
              : <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                  <BarChart3 className="w-7 h-7 text-line-loud" />
                  <p className="text-muted text-xs">بعد از چند معامله، مسیر سود و زیانت اینجا رسم می‌شود.</p>
                </div>}
          </div>
        </div>

        {/* ── مهم‌ترین نکته‌ی رفتاری ── */}
        <div className="lg:col-span-2 bg-gradient-to-br from-ai/10 to-surface-raised border border-ai/25 rounded-2xl p-5 flex flex-col">
          <h3 className="text-sm font-bold text-ink mb-3 flex items-center gap-2"><Brain className="w-4 h-4 text-ai-text" /> نکته‌ی رفتاری</h3>
          <p className="text-xs text-ink-2 leading-relaxed flex-1">
            {dnaInsights?.headline || 'در حال خواندن الگوی رفتاری‌ات...'}
          </p>
          <button
            onClick={() => navigate('profile')}
            className="mt-4 w-full text-center bg-ai/15 hover:bg-ai/25 border border-ai/30 text-ai-text text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            دیدن تحلیل کامل
          </button>
        </div>
      </div>
    </div>
  );
}
