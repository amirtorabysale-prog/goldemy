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
import { ArrowLeft, BarChart3, CheckCircle2, Coins, Target, TrendingUp, Trophy } from 'lucide-react';

import { PnlChart } from '../chart/PnlChart';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { HugoPortrait } from '../hugo/HugoPortrait';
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
    // ⚠️ «۰٪» برای کسی که هنوز معامله‌ای نبسته آمار نیست، قضاوت است — و غلط. همان
    // قاعده‌ی «حالتِ خالی = دعوت» که موجودیِ طلا دارد.
    { icon: Target, label: 'نرخ برد', value: `${num(winRate)}٪`, emptyCta: totalTrades > 0 ? undefined : 'بعد از اولین معامله‌ی بسته' },
  ];

  return (
    <div className="workspace-page dashboard-page">
      <header className="workspace-heading">
        <div>
          <p className="workspace-eyebrow">فضای تمرین تو</p>
          <h1 className="text-display text-ink">داشبورد</h1>
        </div>
        {/* ⚠️ وقتی «قدمِ بعدی» خودش به ترمینال می‌رود، این پیوند پنهان است. دو دعوتِ
            هم‌معنا در یک نگاه («ورود به ترمینال» و «رفتن به ترمینال») یعنی هیچ‌کدام
            اصلی نیست. */}
        {!(nextAction && 'go' in nextAction && nextAction.go === 'terminal') && (
          <button onClick={() => navigate('terminal')} className="workspace-link">
            ورود به ترمینال <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </header>

      {journey?.active && <JourneyCard state={journey} onGo={navigate} onSkip={skipJourney} />}
      {journey && journey.skipped && !journey.completed && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-caption">
          <span className="text-muted">مسیر شروع — {num(journey.doneCount)} از {num(journey.total)} قدم</span>
          <button onClick={resumeJourney} className="workspace-link">ادامه مسیر شروع <ArrowLeft className="h-4 w-4" /></button>
        </div>
      )}

      {nextAction && (
        <section className="dashboard-next" aria-label="قدم بعدی تو">
          <div className="min-w-0 flex-1">
            <p className="workspace-eyebrow">قدم بعدی تو</p>
            <h2 className="text-title sm:text-2xl text-ink font-bold leading-relaxed">{nextAction.title}</h2>
            <p className="mt-3 max-w-2xl text-body text-ink-2">{nextAction.body}</p>
          </div>
          <button
            onClick={() => {
              if ('act' in nextAction && nextAction.act) return nextAction.act();
              if ('focus' in nextAction && nextAction.focus) {
                setBottomTab(nextAction.focus);
                setTimeout(() => positionsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
              }
              if ('go' in nextAction && nextAction.go) navigate(nextAction.go);
            }}
            className={`btn-shine shrink-0 inline-flex min-h-11 items-center justify-center gap-3 rounded-lg px-6 py-3 text-body font-bold transition-colors cursor-pointer ${NEXT_ACTION_TONE[nextAction.tone].cta}`}
          >{nextAction.cta}<ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>
        </section>
      )}

      <section aria-label="خلاصه عملکرد معاملاتی">
        <dl className="workspace-metrics">
          {statCards.map((s) => (
            <div key={s.label} className="workspace-metric">
              <dt className="flex items-center gap-2 text-caption text-muted">
                <s.icon className="h-4 w-4" aria-hidden="true" />{s.label}
              </dt>
              <dd className="mt-3">
                {s.emptyCta && userState ? (
                  <button onClick={() => navigate('terminal')} className="text-right text-body font-semibold text-brand hover:text-brand-soft cursor-pointer min-h-11">
                    {s.emptyCta} ←
                  </button>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span dir="ltr" className={`font-mono tnum font-semibold text-xl sm:text-2xl break-all ${s.tone ?? 'text-ink'}`}>{s.value}</span>
                    {s.unit && <span className="text-caption text-muted">{s.unit}</span>}
                  </div>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="dashboard-analysis">
        <section className="min-w-0">
          <div className="workspace-section-heading">
            <h2 className="text-heading text-ink">مسیر عملکردت</h2>
            <span className="text-caption text-muted">سود و زیان تجمعی</span>
          </div>
          <div className="h-64 sm:h-72">
            {userState && userState.completedTrades.length > 0
              ? <PnlChart trades={userState.completedTrades} />
              : <div className="h-full flex flex-col items-center justify-center text-center gap-3 border-y border-dashed border-line">
                  <BarChart3 className="w-8 h-8 text-muted" aria-hidden="true" />
                  <p className="text-muted text-body max-w-sm">بعد از بستن اولین معامله، مسیر سود و زیانت اینجا رسم می‌شود.</p>
                  <button onClick={() => navigate('terminal')} className="workspace-link">شروع تمرین <ArrowLeft className="h-4 w-4" /></button>
                </div>}
          </div>
        </section>

        <aside className="dashboard-insight">
          <div className="flex items-center gap-3">
            <HugoPortrait mood="thinking" size={64} animated={false} glow={false} />
            <div><p className="text-caption text-ai-text">از نگاه هوگو</p><h2 className="mt-1 text-heading text-ink">نکته رفتاری تو</h2></div>
          </div>
          <p className="my-5 text-body text-ink-2 flex-1">
            {dnaInsights?.headline || 'با ادامه تمرین، الگوهای تصمیم‌گیری‌ات را اینجا می‌بینی.'}
          </p>
          <button onClick={() => navigate('profile')} className="workspace-link text-ai-text">
            دیدن تحلیل کامل <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </aside>
      </div>

      {quiz?.stage === 'daily' && quiz.questions[quizIndex] && !quizDismissed && (
        <section className="dashboard-question" aria-label="سؤال امروز مربی">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <HugoAvatar mood="idle" size={28} animated={false} />
              <div><h2 className="text-heading text-ink">سؤال امروز مربی</h2>
                <p className="text-caption text-muted mt-1">شناخت تو: {num(quiz.progress.done)} از {num(quiz.progress.total)} سؤال</p>
              </div>
            </div>
            <button onClick={() => setQuizDismissed(true)} className="workspace-link text-muted">بعداً</button>
          </div>
          <h3 className="mt-5 mb-4 text-body font-semibold text-ink">{quiz.questions[quizIndex].question}</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {quiz.questions[quizIndex].options.map((o) => (
              <button key={o.value} disabled={quizSaving} onClick={() => answerQuiz(quiz.questions[quizIndex], o.value)}
                className="text-right min-h-11 border border-line hover:border-ai/60 hover:bg-ai/5 rounded-lg px-4 py-3 text-body text-ink-2 transition-colors cursor-pointer disabled:opacity-50">
                {o.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="dashboard-progress" aria-label="سطح و مأموریت‌ها">
        <div className="workspace-section-heading">
          <h2 className="text-heading text-ink">مسیر پیشرفت</h2>
          <span className="text-caption text-muted">هر تمرین، یک قدم جلوتر</span>
        </div>
        {progress ? (
          <>
            <div className="flex items-center gap-4 pb-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-brand/30 rounded-lg text-brand">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h3 className="text-body font-semibold text-ink">سطح {num(progress.level)} · {progress.title}</h3>
                  <span className="text-caption text-muted font-mono tnum" dir="ltr">
                    {progress.nextLevel ? `${num(progress.xpIntoLevel)} / ${num(progress.xpForNextLevel)} XP` : `${num(progress.xp)} XP`}
                  </span>
                </div>
                <div role="progressbar" aria-label="پیشرفت سطح" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="h-1.5 bg-line rounded-full overflow-hidden">
                  <div className="h-full bg-brand rounded-full" style={{ width: `${progress.percent}%` }} />
                </div>
                <p className="text-caption text-muted mt-3">
                  {progress.nextLevel
                    ? <>سطح بعد: <span className="text-ink-2">{progress.nextLevel.title}</span> — {num(progress.nextLevel.analyses)} تحلیل مربی در روز به‌جای {num(progress.analysesPerDay)}</>
                    : <>بالاترین سطح · {num(progress.analysesPerDay)} تحلیل مربی در روز</>}
                </p>
              </div>
            </div>
            <h3 className="text-body font-semibold text-ink mb-2">مأموریت‌های تو</h3>
            <ul className="dashboard-missions">
              {missions.map((m) => {
                const percent = m.target ? Math.min(100, Math.round((m.current / m.target) * 100)) : 100;
                return (
                  <li key={m.id} className="dashboard-mission">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${m.done ? 'border-brand/40 text-brand' : 'border-line text-muted'}`}>
                      {m.done ? <CheckCircle2 className="h-4 w-4" aria-label="تکمیل‌شده" /> : <span className="text-caption font-mono">{num(m.tier)}</span>}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h4 className={`text-body font-semibold ${m.done ? 'text-brand' : 'text-ink'}`}>{m.title}</h4>
                        <span className="text-caption text-muted">پله {num(m.tier)} از {num(m.totalTiers)}</span>
                      </div>
                      <p className="mt-1 text-caption text-muted leading-6">{m.hint}</p>
                    </div>
                    <div className="dashboard-mission-progress">
                      <span className="text-caption font-mono tnum text-muted" dir="ltr">{m.target ? `${num(m.current)}/${num(m.target)}` : 'کامل'}</span>
                      <div role="progressbar" aria-label={m.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1 bg-line rounded-full overflow-hidden mt-2">
                        <div className="h-full bg-brand rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="space-y-4" role="status" aria-label="در حال دریافت پیشرفت">
            <Shimmer className="h-3 w-32" /><Shimmer className="h-2 w-full" />
            {Array.from({ length: 3 }).map((_, i) => <Shimmer key={i} className="h-16 rounded-lg" />)}
          </div>
        )}
      </section>
    </div>
  );
}

