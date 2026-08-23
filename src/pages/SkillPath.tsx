/**
 * Goldemy — مسیر آموزش مهارت
 *
 * تا پیش از این، درس و آزمون فقط در پنل ادمین ساخته می‌شد و هیچ صفحه‌ای برای
 * دیدنش وجود نداشت. این همان صفحه است.
 *
 * ⚠️ این فایل داده‌ی خودش را واکشی می‌کند (مثل پنل ادمین) و نه مثل بقیه‌ی
 * صفحه‌ها از App.tsx پروپ می‌گیرد. دلیلش این است که هیچ‌کدام از این داده‌ها با
 * بقیه‌ی سایت مشترک نیست؛ بردنشان به پوسته فقط پوسته را دوباره بزرگ می‌کرد —
 * همان چیزی که با تفکیک App.tsx از آن فرار کردیم.
 *
 * ⚠️ پاسخِ درست هیچ‌وقت پیش از ارسال در این صفحه وجود ندارد. سرور آن را
 * نمی‌فرستد و اینجا هم جایی برای نگه‌داشتنش نیست — نمره‌دهی کامل سمت سرور است.
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  GraduationCap, CheckCircle2, XCircle, ChevronLeft, Clock, Award,
  RefreshCw, BookOpen, Lightbulb, PenLine, Lock, Swords, Play,
  CalendarCheck, Save, ArrowRight, Flag, X,
} from 'lucide-react';

import { formatPercent, num } from '../lib/format';
import { parseQuizDraft, quizDraftKey, serializeQuizDraft } from '../lib/quizDraft';
import { DrawChart, type Line } from '../practice/DrawChart';
import { useHugo } from '../hugo/HugoProvider';

type Progress = {
  score: number;
  attempts: number;
  passed: boolean;
  lastPracticed: string | null;
  nextReviewAt: string | null;
} | null;

type LessonCard = {
  id: string;
  skill: string;
  title: string;
  summary: string | null;
  questionCount: number;
  progress: Progress;
  estimatedMinutes: number;
  exerciseCount: number;
  scenarioCount: number;
  lessonProgress: any;
  state: any;
};

type Course = { id: string; slug: string; title: string; description: string | null; lessons: LessonCard[] };

type QuizResult = {
  score: number;
  correctCount: number;
  total: number;
  passed: boolean;
  results: { id: string; question: string; chosen: string | null; correct: string; chosenLabel: string | null; correctLabel: string; isCorrect: boolean; explanation: string | null }[];
  weaknesses: { topic: string; skill: string; mistakes: number }[];
  progress: { score: number; bestScore: number; lastScore: number; attempts: number; nextReviewAt: string | null; improved: boolean };
};

const dayLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('fa-IR-u-nu-latn', { month: 'long', day: 'numeric' }) : '—';

/**
 * تمرینِ فعلی از روی چرخه‌ی تلاش‌ها — نه یک فهرست آزاد.
 * قبول‌شدنِ *هر یک* از تمرین‌های درس کافی است (سرور هم همین قانون را دارد،
 * server/routes/education.js). لازم نیست کاربر خودش تمرین را انتخاب کند: تلاش
 * اول تمرینِ اول را می‌بیند؛ هر تلاشِ ناموفق، تمرینِ بعدی (نسخه‌ی دیگر) را
 * می‌آورد؛ با تمام‌شدن لیست دوباره از اول می‌چرخد.
 */
function currentExercise(exercises: any[], lessonProgress: any) {
  if (!exercises.length) return null;
  const sorted = [...exercises].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const attempts = lessonProgress?.practiceAttempts ?? 0;
  return sorted[attempts % sorted.length];
}

export function SkillPath({ token }: { token: string }) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [summary, setSummary] = useState<any>(null);
  const [dueIds, setDueIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('lesson'));
  const [reviewsOpen, setReviewsOpen] = useState(false);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(`/api/education${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `پاسخ نامنتظره از سرور (کد ${res.status}).`);
    return data;
  }, [token]);

  const loadPath = useCallback(async () => {
    try {
      const data = await api('/path');
      // همان نرمال‌سازی که در میدان تصمیم لازم شد: null یعنی «هنوز نیامده».
      // اگر پاسخ بدنه‌ی درستی نداشته باشد، undefined می‌نشیند و چون
      // undefined !== null، حالتِ «در حال بارگذاری» رد می‌شود و کاربر یک‌راست
      // «هنوز درسی نیست» می‌بیند — که دروغ است.
      setCourses(Array.isArray(data?.courses) ? data.courses : []);
      setDueIds(data.dueLessonIds ?? []);
      setSummary(data.summary ?? null);
      setError(null);
    } catch (e: any) { setError(e.message); }
  }, [api]);

  useEffect(() => { loadPath(); }, [loadPath]);

  if (openId) {
    return <LessonView lessonId={openId} api={api} onBack={() => { setOpenId(null); window.history.pushState({}, '', '/academy'); loadPath(); }} />;
  }
  if (reviewsOpen) return <TodayReviews api={api} onBack={() => setReviewsOpen(false)} onOpen={(id) => { setReviewsOpen(false); setOpenId(id); }} />;

  const lessonCount = (courses ?? []).reduce((n, c) => n + c.lessons.length, 0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-sky-400" /> مسیر آموزش مهارت
        </h2>
        <p className="text-sm text-gray-300 mt-2 leading-6">
          هر درس یک مهارت را جدا آموزش می‌دهد و با یک آزمون کوتاه می‌سنجد که واقعاً جا افتاده یا نه.
          نمره‌ات ماندگار است و هر مهارت سررسید مرور خودش را دارد.
        </p>
      </div>

      {summary && (
        <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 to-[#1e222d] p-5 space-y-4">
          {/* یک معیار اصلی، نه چهار تا.
              🐛 پیش‌تر «پیشرفت کلی ٪» و «درس کامل x از y» دو نمایشِ یک عدد
              بودند، «مرحله باقی‌مانده» ربطش به آن دو معلوم نبود، و «مرور
              سررسیدشده» همان عددی بود که روی دکمه‌ی پایین هم نوشته شده.
              حالا یک نوار پیشرفت با عددِ ملموس، و بقیه به‌عنوان زمینه. */}
          {(() => {
            const percent = summary.totalLessons
              ? Math.round(summary.completedLessons / summary.totalLessons * 100)
              : 0;
            return (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <p className="text-sm text-gray-300">
                    <span className="text-2xl font-black text-white tnum" dir="ltr">{num(summary.completedLessons)}</span>
                    <span className="mx-1.5">از</span>
                    <span className="tnum" dir="ltr">{num(summary.totalLessons)}</span>
                    <span className="mr-1.5">درس کامل شده</span>
                  </p>
                  <span className="text-xs text-gray-400 tnum">{formatPercent(percent, 0)}</span>
                </div>
                {/* ⚠️ از راست پر می‌شود — جهت خواندن فارسی. */}
                <div
                  className="h-2 rounded-full bg-black/30 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="پیشرفت مسیر آموزش"
                >
                  <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} />
                </div>
                {summary.remainingStages > 0 && (
                  <p className="text-xs text-gray-400">
                    <span className="tnum" dir="ltr">{num(summary.remainingStages)}</span> مرحله تا پایان مسیر
                  </p>
                )}
              </div>
            );
          })()}
          <div className="flex flex-col sm:flex-row gap-2">
            {summary.continueLessonId && <button onClick={() => { setOpenId(summary.continueLessonId); window.history.pushState({}, '', `/academy?lesson=${summary.continueLessonId}`); }} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-amber-500 text-slate-900 text-sm font-black focus:outline-none focus:ring-2 focus:ring-amber-300">ادامه از آخرین مرحله</button>}
            <button onClick={() => setReviewsOpen(true)} className="w-full sm:w-auto px-5 py-3 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-200 text-sm font-black"><CalendarCheck className="inline h-4 w-4 ml-1" />مرورهای امروز · {num(summary.dueReviews)}</button>
          </div>
        </section>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3">
          <p className="text-[12px] text-red-300">{error}</p>
        </div>
      )}

      {courses === null && !error && (
        <p className="text-[12px] text-gray-400">در حال بارگذاری…</p>
      )}

      {/* حالت خالی باید بگوید «هنوز چیزی منتشر نشده»، نه اینکه فقط جای خالی
          بماند — وگرنه کاربر فکر می‌کند صفحه خراب است. */}
      {courses !== null && lessonCount === 0 && (
        <div className="rounded-2xl border border-[#2a2e39] bg-[#1e222d] p-8 text-center">
          <BookOpen className="h-8 w-8 text-gray-600 mx-auto mb-3" />
          <p className="text-[13px] text-gray-300 font-bold">هنوز درسی منتشر نشده</p>
          <p className="text-[11px] text-gray-400 mt-1.5">به‌زودی اولین درس‌ها اینجا اضافه می‌شوند.</p>
        </div>
      )}

      {(courses ?? []).map((course) => (
        <section key={course.id} className="space-y-3">
          <div>
            <h3 className="text-[15px] font-bold text-white">{course.title}</h3>
            {course.description && <p className="text-[12px] text-gray-400 mt-1 leading-relaxed">{course.description}</p>}
          </div>

          <div className="relative space-y-3 border-r-2 border-amber-500/20 pr-5 mr-2">
            {course.lessons.map((lesson) => (
              <LessonTile key={lesson.id} lesson={lesson} due={dueIds.includes(lesson.id)} onOpen={() => { if (!lesson.state.locked) { setOpenId(lesson.id); window.history.pushState({}, '', `/academy?lesson=${lesson.id}`); } }} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TodayReviews({ api, onBack, onOpen }: { api: (p: string, i?: RequestInit) => Promise<any>; onBack: () => void; onOpen: (id: string) => void }) {
  const [reviews, setReviews] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api('/reviews/today').then((data) => setReviews(data.reviews ?? [])).catch((e) => setError(e.message)); }, [api]);
  const stage = { theory: 'دانش نظری', practice: 'تمرین', arena: 'میدان تصمیم' } as Record<string, string>;
  return <main className="mx-auto max-w-3xl space-y-5">
    <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-400"><ChevronLeft className="h-4 w-4" />بازگشت به مسیر</button>
    <header className="rounded-3xl border border-sky-500/25 bg-gradient-to-bl from-sky-500/15 to-[#1e222d] p-5 sm:p-7"><CalendarCheck className="h-8 w-8 text-sky-300" /><h2 className="mt-3 text-2xl font-black text-white">مرورهای امروز</h2><p className="mt-2 text-sm leading-7 text-gray-300">ضعیف‌ترین بخش‌ها با نمونه‌های تازه برمی‌گردند؛ پاسخ درست فقط بعد از پایان نمایش داده می‌شود.</p></header>
    {error && <p className="rounded-xl border border-red-500/30 p-3 text-sm text-red-300">{error}</p>}
    {reviews === null && !error && <p className="text-sm text-gray-400">در حال آماده‌سازی مرورها…</p>}
    {reviews?.length === 0 && <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-8 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" /><p className="mt-3 font-black text-white">مرور امروز تمام شد</p><p className="mt-1 text-sm text-gray-400">مرحله بعد، ادامه مسیر یادگیری است.</p></div>}
    <div className="space-y-3">{reviews?.map((review, index) => <button key={review.lessonId} onClick={() => onOpen(review.lessonId)} className="flex w-full items-center gap-3 rounded-2xl border border-[#2a2e39] bg-[#1e222d] p-4 text-right hover:border-sky-500/40"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-500/10 font-black text-sky-300">{num(index + 1)}</span><span className="min-w-0 flex-1"><strong className="block text-sm text-white">{review.title}</strong><small className="mt-1 block text-gray-400">تمرکز: {stage[review.weakStage]} · نمره کل {num(review.score ?? 0)}</small></span><ArrowRight className="h-4 w-4 rotate-180 text-sky-300" /></button>)}</div>
  </main>;
}

function LessonTile({ lesson, due, onOpen }: { lesson: LessonCard; due: boolean; onOpen: () => void }) {
  const p = lesson.progress;
  const state = lesson.state.locked ? 'locked' : lesson.state.complete ? 'passed' : lesson.lessonProgress ? 'tried' : 'new';

  const ring = state === 'passed'
    ? 'border-emerald-500/30 hover:border-emerald-500/50'
    : state === 'tried'
      ? 'border-amber-500/30 hover:border-amber-500/50'
      : 'border-[#2a2e39] hover:border-sky-500/40';

  return (
    <motion.button
      whileHover={{ y: -2 }}
      onClick={onOpen}
      disabled={lesson.state.locked}
      className={`relative w-full text-right bg-[#1e222d] border ${ring} rounded-2xl p-4 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer flex flex-col gap-3 focus:outline-none focus:ring-2 focus:ring-amber-400/60`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-bold text-white leading-6">{lesson.title}</span>
        {state === 'passed' ? <Award className="h-4 w-4 text-brand shrink-0 mt-1" /> : state === 'locked' ? <Lock className="h-4 w-4 text-gray-500" /> : null}
      </div>

      {lesson.summary && <p className="text-[11px] text-gray-400 leading-relaxed">{lesson.summary}</p>}

      <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
        <StagePill label="آموزش" done={lesson.state.passed.content} />
        <StagePill label="آزمون" done={lesson.state.passed.theory} />
        <StagePill label="تمرین" done={lesson.state.passed.practice} optional={!lesson.state.available.practice} />
        <StagePill label="میدان" done={lesson.state.passed.arena} optional={!lesson.state.available.arena} />
      </div>
      {/* 🐛 شرط !locked لازم است: درسِ قفل هم می‌تواند رکورد نمره داشته باشد
          (از مهاجرت داده یا محتوای اولیه) و نشان دادنش یعنی «قفل است ولی
          نمره‌ی کامل دارد» — تناقضی که کاربر نمی‌تواند حلش کند.
          ⚠️ نوار نمره طلایی است نه سبز؛ پیشرفت آموزشی جهت بازار نیست. */}
      {!lesson.state.locked && lesson.lessonProgress?.overallScore != null && (
        <div className="flex items-center gap-3">
          <div
            className="h-1.5 flex-1 rounded-full bg-black/30 overflow-hidden"
            role="progressbar"
            aria-valuenow={lesson.lessonProgress.overallScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="نمره کل درس"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${lesson.lessonProgress.overallScore}%` }} />
          </div>
          <span className="text-xs font-black text-white">نمره کل <span className="tnum" dir="ltr">{num(lesson.lessonProgress.overallScore)}</span></span>
        </div>
      )}
      <div className="flex items-center gap-2 flex-wrap mt-auto pt-1">
        <span className="text-[10px] text-gray-500">{num(lesson.questionCount)} سؤال</span>
        <span className="text-[10px] text-gray-500">{num(lesson.estimatedMinutes)} دقیقه</span>

        {p && (
          <span className={`text-[10px] font-bold ${p.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
            بهترین نمره {num(p.score)}
          </span>
        )}

        {due && (
          <span className="flex items-center gap-1 text-[10px] text-sky-300 bg-sky-500/10 border border-sky-500/25 rounded-lg px-1.5 py-0.5">
            <Clock className="h-3 w-3" /> وقت مرور
          </span>
        )}
        <span className={`mr-auto text-xs font-bold ${lesson.state.locked ? 'text-gray-500' : due ? 'text-orange-300' : lesson.state.complete ? 'text-brand' : 'text-amber-300'}`}>
          {lesson.state.locked ? 'بعد از تکمیل درس قبلی' : due ? 'وقت مرور' : lesson.state.nextStage === 'content' ? 'شروع یادگیری' : lesson.state.nextStage === 'quiz' ? 'آزمون باقی مانده' : lesson.state.nextStage === 'practice' ? 'تمرین باقی مانده' : lesson.state.nextStage === 'arena' ? 'میدان تصمیم باقی مانده' : 'تکمیل‌شده'}
        </span>
      </div>
    </motion.button>
  );
}

function LessonView({ lessonId, api, onBack }: { lessonId: string; api: (p: string, i?: RequestInit) => Promise<any>; onBack: () => void }) {
  const hugo = useHugo();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [openExercise, setOpenExercise] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [reportQuestion, setReportQuestion] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('ambiguous');
  const [reportDetail, setReportDetail] = useState('');
  const [reporting, setReporting] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    api(`/lessons/${lessonId}`)
      .then((d) => { if (!cancelled) { setData(d); setAnswers(parseQuizDraft(localStorage.getItem(quizDraftKey(d.quizSessionId)))); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [api, lessonId]);

  useEffect(() => {
    if (!data?.quizSessionId || result) return;
    localStorage.setItem(quizDraftKey(data.quizSessionId), serializeQuizDraft(answers));
  }, [answers, data?.quizSessionId, result]);

  useEffect(() => {
    const question = data?.questions?.[questionIndex];
    if (!question || !data?.quizSessionId || result) return;
    api(`/quiz-sessions/${data.quizSessionId}/questions/${question.id}/view`, { method: 'POST' }).catch(() => {});
  }, [api, data?.quizSessionId, data?.questions, questionIndex, result]);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      // شناسه‌ی جلسه و پاسخ‌ها کافی‌اند؛ وضعیت پیش‌نیاز فقط از دیتابیس سرور
      // خوانده می‌شود و کلاینت اجازه ندارد تکمیل مطالعه را ادعا کند.
      const r = await api(`/lessons/${lessonId}/quiz`, {
        method: 'POST',
        body: JSON.stringify({ answers, quizSessionId: data?.quizSessionId }),
      });
      setResult(r);
      // هوگو نتیجه را همان‌جا می‌بیند — قبولی تبریک دارد و ردی، دلداری.
      hugo.react(r?.passed ? 'quiz_passed' : 'quiz_failed');
      // تورِ پیشرفته (App.tsx) به این رویداد گوش می‌دهد — «اولین درسِ کامل‌شده»
      // یکی از دو شرطِ شروعِ خودکارش است.
      if (r?.passed) window.dispatchEvent(new Event('goldemy-lesson-passed'));
      localStorage.removeItem(quizDraftKey(data?.quizSessionId));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const retry = async () => {
    setBusy(true); setError(null);
    try {
      // جلسهٔ تمام‌شده دوباره مصرف نمی‌شود؛ سرور جلسه‌ای تازه با نمونه‌های
      // متفاوت و تمرکز بیشتر بر ضعف‌های تلاش قبلی می‌سازد.
      setData(await api(`/lessons/${lessonId}`));
      setResult(null); setAnswers({}); setQuestionIndex(0);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  const markRead = async () => {
    setReading(true); setError(null);
    try { await api(`/lessons/${lessonId}/read`, { method: 'POST' }); setData(await api(`/lessons/${lessonId}`)); }
    catch (e: any) { setError(e.message); } finally { setReading(false); }
  };

  const questions = data?.questions ?? [];
  const exercises = data?.exercises ?? [];
  const answeredAll = questions.length > 0 && questions.every((q: any) => answers[q.id] != null);
  const sendReport = async () => {
    if (!reportQuestion) return;
    setReporting(true); setError(null);
    try {
      await api(`/questions/${reportQuestion}/report`, { method: 'POST', body: JSON.stringify({ reason: reportReason, detail: reportDetail }) });
      setReportQuestion(null); setReportDetail('');
    } catch (e: any) { setError(e.message); }
    finally { setReporting(false); }
  };

  if (openExercise) {
    return <ExerciseView exerciseId={openExercise} scenario={data?.scenarios?.[0]} lessonId={lessonId} api={api} onBack={() => setOpenExercise(null)} />;
  }

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-white transition-colors cursor-pointer">
        <ChevronLeft className="h-4 w-4" /> بازگشت به مسیر
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3">
          <p className="text-[12px] text-red-300">{error}</p>
        </div>
      )}

      {!data && !error && <p className="text-[12px] text-gray-400">در حال بارگذاری…</p>}

      {data && (
        <>
          <div>
            <h2 className="text-lg font-bold text-white">{data.lesson.title}</h2>
            {data.lesson.summary && <p className="text-[13px] text-gray-300 mt-2 leading-6">{data.lesson.summary}</p>}
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-400"><span>{num(data.lesson.estimatedMinutes)} دقیقه</span>{data.lessonProgress?.nextReviewAt && <span>مرور بعدی: {dayLabel(data.lessonProgress.nextReviewAt)}</span>}</div>
            {(data.lesson.objectives ?? []).length > 0 && <ul className="mt-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 space-y-1 text-sm text-gray-200">{data.lesson.objectives.map((o: string) => <li key={o}>• {o}</li>)}</ul>}
          </div>

          <LessonStepper state={data.state} />

          {data.state.complete && (
            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
              <div><h3 className="text-lg font-black text-white">جمع‌بندی مهارت</h3><p className="mt-1 text-sm text-emerald-200">همه مرحله‌های الزامی این درس را گذراندی.</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ScoreSummary label="دانش نظری" last={data.lessonProgress?.theoryLast} best={data.lessonProgress?.theoryBest} />
                <ScoreSummary label="اجرای فنی" last={data.lessonProgress?.practiceLast} best={data.lessonProgress?.practiceBest} />
                <ScoreSummary label="تصمیم عملی" last={data.lessonProgress?.arenaLast} best={data.lessonProgress?.arenaBest} />
              </div>
              <div className="flex flex-col sm:flex-row gap-2"><button onClick={onBack} className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-900 text-sm font-black">ادامه مسیر</button><button onClick={() => { window.location.href = '/mentor'; }} className="flex-1 py-3 rounded-xl border border-purple-500/30 text-purple-200 text-sm font-bold">گفتگو با مربی درباره این مهارت</button></div>
            </section>
          )}

          {(data.lesson.contentBlocks?.length || data.lesson.body) && (
            <article className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
              {/* متن درس ساده نگه داشته شده: هر خط یک پاراگراف، و خطی که با «#»
                  شروع شود سرتیتر است. بدون این، متن به یک تودهٔ به‌هم‌چسبیده
                  تبدیل می‌شد؛ و با HTML خام، هر ادمینی می‌توانست اسکریپت تزریق کند. */}
              {data.lesson.contentBlocks?.length ? <LessonBlocks blocks={data.lesson.contentBlocks} /> : <LessonBody text={data.lesson.body} />}
            </article>
          )}
          {data.lesson.videoUrl && <SafeVideo url={data.lesson.videoUrl} />}

          {!data.state.passed.content && (
            <button disabled={reading} onClick={markRead} className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-900 text-sm font-black focus:outline-none focus:ring-2 focus:ring-sky-300">
              {reading ? 'در حال ثبت…' : 'درس را خواندم · شروع آزمون'}
            </button>
          )}

          {data.state.passed.content && (result ? (
            <QuizResultView result={result} onRetry={retry} onContinue={result.passed && exercises[0] ? () => setOpenExercise(currentExercise(exercises, data.lessonProgress)?.id) : undefined} />
          ) : questions.length === 0 ? (
            <p className="rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[12px] leading-relaxed text-sky-200">
              این درس سؤال منتشرشده ندارد؛ مرحله آزمون فعلاً الزامی نیست و بعد از مطالعه می‌توانی وارد تمرین شوی.
            </p>
          ) : (
            <section className="space-y-4">
              <div className="sticky top-2 z-10 rounded-2xl border border-[#2a2e39] bg-[#171b26]/95 p-3 backdrop-blur">
                <div className="flex justify-between text-xs"><span className="font-bold text-white">سؤال {num(questionIndex + 1)} از {num(questions.length)}</span><span className="flex items-center gap-1 text-emerald-300"><Save className="h-3.5 w-3.5" />ذخیره خودکار</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full bg-sky-400 transition-[width] motion-reduce:transition-none" style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div>
                <div className="mt-2 flex gap-1" aria-label="وضعیت پاسخ‌ها">{questions.map((q: any, i: number) => <button key={q.id} aria-label={`سؤال ${i + 1}${answers[q.id] ? ' پاسخ داده شده' : ''}`} onClick={() => setQuestionIndex(i)} className={`h-2 flex-1 rounded-full ${i === questionIndex ? 'bg-sky-300' : answers[q.id] ? 'bg-emerald-500' : 'bg-gray-700'}`} />)}</div>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={questions[questionIndex].id} initial={reduceMotion ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: -18 }} transition={{ duration: 0.16 }} className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 sm:p-6 space-y-4 min-h-[300px]">
                  <p className="text-[13px] text-gray-100 leading-6">
                    <span className="text-gray-500 font-mono ml-1.5">{num(questionIndex + 1)}.</span>{questions[questionIndex].question}
                  </p>
                  <button type="button" onClick={() => setReportQuestion(questions[questionIndex].id)} className="flex items-center gap-1 text-[11px] text-gray-500 hover:text-amber-300">
                    <Flag className="h-3.5 w-3.5" /> گزارش سؤال
                  </button>
                  {reportQuestion === questions[questionIndex].id && <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-2">
                    <div className="flex items-center justify-between"><span className="text-xs font-bold text-amber-200">مشکل این سؤال چیست؟</span><button type="button" onClick={() => setReportQuestion(null)} aria-label="بستن"><X className="h-4 w-4" /></button></div>
                    <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full rounded-lg border border-[#2a2e39] bg-[#131722] px-2 py-2 text-xs">
                      <option value="ambiguous">مبهم است</option><option value="incorrect">پاسخ یا متن اشتباه است</option><option value="outdated">قدیمی است</option><option value="other">مشکل دیگر</option>
                    </select>
                    <textarea maxLength={500} value={reportDetail} onChange={(e) => setReportDetail(e.target.value)} placeholder="توضیح اختیاری…" className="w-full rounded-lg border border-[#2a2e39] bg-[#131722] px-2 py-2 text-xs" />
                    <button type="button" disabled={reporting} onClick={sendReport} className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-slate-900 disabled:opacity-50">{reporting ? 'در حال ارسال…' : 'ارسال گزارش'}</button>
                  </div>}
                  <div className="space-y-1.5">
                    {questions[questionIndex].options.map((o: any) => {
                      const chosen = answers[questions[questionIndex].id] === o.value;
                      return (
                        <button key={o.value}
                          onClick={() => {
                            const id = questions[questionIndex].id;
                            setAnswers((a) => ({ ...a, [id]: o.value }));
                          }}
                          className={`w-full text-right px-3 py-2.5 rounded-xl border text-[12px] leading-6 transition-colors cursor-pointer ${
                            chosen
                              ? 'border-sky-500/50 bg-sky-500/10 text-white'
                              : 'border-[#2a2e39] bg-[#131722] text-gray-300 hover:border-[#3a3f4b]'
                          }`}>
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="grid grid-cols-2 gap-2"><button disabled={questionIndex === 0} onClick={() => setQuestionIndex((i) => i - 1)} className="py-3 rounded-xl border border-[#2a2e39] disabled:opacity-30 text-sm">قبلی</button><button disabled={questionIndex === questions.length - 1} onClick={() => setQuestionIndex((i) => i + 1)} className="py-3 rounded-xl border border-sky-500/30 bg-sky-500/10 disabled:opacity-30 text-sky-200 text-sm">بعدی</button></div>

              <button onClick={submit} disabled={!answeredAll || busy}
                className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
                {busy ? 'در حال بررسی…' : answeredAll ? 'ثبت پاسخ‌ها' : `به همه‌ی ${num(questions.length)} سؤال جواب بده`}
              </button>
            </section>
          ))}

          {exercises.length > 0 && data.state.passed.theory && !data.state.passed.practice && !result && (() => {
            const active = currentExercise(exercises, data.lessonProgress);
            const attempts = data.lessonProgress?.practiceAttempts ?? 0;
            return (
              <section className="space-y-2">
                <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
                  <PenLine className="h-4 w-4 text-sky-400" /> تمرین عملی
                </h3>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  خواندن کافی نیست. اینجا همان چیزی که خواندی را روی نمودار پیاده می‌کنی. لازم نیست همه‌ی تمرین‌ها را
                  پاس کنی — همین که یکی را درست انجام بدهی، این مرحله تمام است. اگر تلاشت غلط بود، نسخه‌ی دیگری از
                  تمرین نشانت داده می‌شود.
                </p>
                {active && (
                  <button onClick={() => setOpenExercise(active.id)}
                    className="w-full text-right bg-[#1e222d] border border-[#2a2e39] hover:border-sky-500/40 rounded-2xl p-4 transition-colors cursor-pointer">
                    <span className="text-[13px] font-bold text-white">{active.title}</span>
                    {attempts > 0 && <span className="mr-2 text-[11px] font-bold text-amber-300">تلاش {num(attempts + 1)} — نسخه‌ی تازه</span>}
                  </button>
                )}
              </section>
            );
          })()}

          {data.state.passed.practice && data.scenarios?.[0] && (
            <button onClick={() => { window.location.href = `/arena?scenario=${encodeURIComponent(data.scenarios[0].id)}&fromLesson=${encodeURIComponent(lessonId)}`; }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-sm font-black focus:outline-none focus:ring-2 focus:ring-amber-300">
              <Swords className="h-4 w-4" /> شروع یا ادامه میدان تصمیم
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════
// تمرین رسم
// ══════════════════════════════════════════════

function ExerciseView({ exerciseId, scenario, lessonId, api, onBack }: { exerciseId: string; scenario?: { id: string; title: string }; lessonId: string; api: (p: string, i?: RequestInit) => Promise<any>; onBack: () => void }) {
  const [data, setData] = useState<any>(null);
  const [line, setLine] = useState<Line | null>(null);
  const [submission, setSubmission] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/exercises/${exerciseId}`)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [api, exerciseId]);

  const ex = data?.exercise;
  // ⚠️ رسم هندسی است یا فرم رقمی؛ سرور همین را با حضور/غیابِ ex.rubric می‌گوید
  // (server/routes/education.js — GET /exercises/:id).
  const isRubric = Array.isArray(ex?.rubric);
  const rubricComplete = isRubric && ex.rubric.every((r: any) => submission[r.key] !== undefined && submission[r.key] !== '' && Number.isFinite(Number(submission[r.key])));

  const submit = async () => {
    if (isRubric ? !rubricComplete : !line) return;
    setBusy(true); setError(null);
    try {
      const body = isRubric
        ? { submission: Object.fromEntries(Object.entries(submission).map(([k, v]) => [k, Number(v)])) }
        : { line };
      setResult(await api(`/exercises/${exerciseId}/submit`, { method: 'POST', body: JSON.stringify(body) }));
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const retry = () => { setResult(null); setLine(null); setSubmission({}); };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-white transition-colors cursor-pointer">
        <ChevronLeft className="h-4 w-4" /> بازگشت به درس
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3">
          <p className="text-[12px] text-red-300 leading-relaxed">{error}</p>
        </div>
      )}

      {!data && !error && <p className="text-[12px] text-gray-400">در حال بارگذاری…</p>}

      {data && (
        <>
          <div>
            <h2 className="text-lg font-bold text-white">{ex.title}</h2>
            {ex.prompt && <p className="text-[13px] text-gray-300 mt-2 leading-6">{ex.prompt}</p>}
            {ex.pivotCount > 0 && (
              <p className="text-[12px] text-sky-300 mt-2">
                خطت باید {num(ex.pivotCount)} نقطه‌ی کلیدی را لمس کند.
              </p>
            )}
            <p className="inline-flex mt-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-200">داده نمونه آموزشی{data.source ? ` · ${data.source}` : ''}</p>
          </div>

          {isRubric ? (
            <div className="space-y-3">
              {data.candles?.length > 0 && <DrawChart candles={data.candles} line={null} onDraw={() => {}} />}
              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
                {ex.rubric.map((r: any) => (
                  <label key={r.key} className="block space-y-1.5">
                    <span className="text-[12px] text-gray-300">{r.labelFa}{r.unit ? ` (${r.unit})` : ''}</span>
                    <input type="number" dir="ltr" value={submission[r.key] ?? ''} disabled={Boolean(result)}
                      onChange={(e) => { setSubmission((s) => ({ ...s, [r.key]: e.target.value })); setResult(null); }}
                      className="w-full rounded-lg border border-[#2a2e39] bg-[#131722] px-3 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-500/50 disabled:opacity-60" />
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <DrawChart
              candles={data.candles}
              line={line}
              onDraw={(l) => { setLine(l); setResult(null); }}
              highlight={result ? { hits: result.breakdown?.hits, misses: result.breakdown?.misses } : undefined}
            />
          )}

          {result ? (
            <div className="space-y-3">
              <div className={`rounded-2xl border p-5 text-center ${
                result.passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'
              }`}>
                <p className={`text-3xl font-black font-mono ${result.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {num(result.score)}
                </p>
                <p className={`text-[12px] font-bold mt-2 ${result.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {result.passed ? 'قابل دفاع است.' : isRubric ? 'هنوز درست نیست — بازخورد را بخوان و دوباره حساب کن.' : 'هنوز درست نیست — بازخورد را بخوان و دوباره بکش.'}
                </p>
                {!isRubric && (
                  <p className="text-[10px] text-gray-400 mt-2">
                    آبی: نقطه‌هایی که خطت گرفت · نارنجی: نقطه‌هایی که جا ماند
                  </p>
                )}
              </div>

              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
                {isRubric
                  ? Object.values(result.breakdown ?? {}).filter((b: any) => typeof b === 'object' && b && 'score' in b).map((b: any, i: number) => (
                    <ScoreBar key={i} label={b.label} value={b.score} />
                  ))
                  : (<>
                    <ScoreBar label="گرفتن نقاط کلیدی" value={result.breakdown?.coverage ?? 0} />
                    <ScoreBar label="رد نشدن از میان قیمت" value={result.breakdown?.cleanliness ?? 0} />
                    <ScoreBar label="جهت درست" value={result.breakdown?.direction ?? 0} />
                  </>)}
              </div>

              {(result.feedback ?? []).map((f: string, i: number) => (
                <div key={i} className="rounded-xl border border-[#2a2e39] bg-[#1e222d] px-4 py-3">
                  <p className="text-[12px] text-gray-200 leading-6">{f}</p>
                </div>
              ))}

              {result.passed ? (
                <button onClick={retry}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#2a2e39] bg-[#1e222d] text-[12px] font-bold text-gray-200 hover:text-white transition-colors cursor-pointer">
                  <RefreshCw className="h-3.5 w-3.5" /> دوباره امتحان کن
                </button>
              ) : (
                // ⚠️ عمداً همان تمرین دوباره باز نمی‌شود — با هر تلاشِ ناموفق
                // practiceAttempts روی سرور بالا رفته، پس بازگشت به درس یعنی
                // نسخه‌ی بعدیِ تمرین آماده‌ی نمایش است (currentExercise بالای همین فایل).
                <button onClick={onBack}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-[12px] font-bold text-amber-200 hover:text-white transition-colors cursor-pointer">
                  <RefreshCw className="h-3.5 w-3.5" /> بازگشت به درس — تمرین بعدی
                </button>
              )}
              {result.passed && (scenario ? (
                  <button onClick={() => { window.location.href = `/arena?scenario=${encodeURIComponent(scenario.id)}&fromLesson=${encodeURIComponent(lessonId)}`; }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-sm font-black focus:outline-none focus:ring-2 focus:ring-amber-300">
                    <Swords className="h-4 w-4" /> ورود به میدان تصمیم
                  </button>
                ) : (
                  <button onClick={() => { window.location.href = '/academy'; }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-sm font-black focus:outline-none focus:ring-2 focus:ring-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> تکمیل درس و ادامه مسیر
                  </button>
                ))}
            </div>
          ) : (
            <button disabled={(isRubric ? !rubricComplete : !line) || busy} onClick={submit}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
              {busy ? 'در حال بررسی…' : isRubric ? (rubricComplete ? 'ثبت پاسخ' : 'همه‌ی مقادیر را وارد کن') : line ? 'ثبت خط' : 'روی چارت دو نقطه بزن'}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-300">{label}</span>
        <span className="font-mono text-white">{num(value)}</span>
      </div>
      <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${value >= 70 ? 'bg-emerald-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

/**
 * متن درس: خط‌های خالی پاراگراف را جدا می‌کنند، «# » سرتیتر است.
 *
 * 🐛 نسخه‌ی اول فقط اول *بلوک* را نگاه می‌کرد. ولی سرتیتر معمولاً با یک خط
 * فاصله به پاراگراف بعدی‌اش می‌چسبد، نه دو خط — پس کل بلوک سرتیتر می‌شد و
 * پاراگراف اول هر بخش با فونت درشت زرد و چسبیده به عنوان نمایش داده می‌شد.
 * حالا خطِ سرتیتر از باقی بلوک جدا می‌شود.
 */
function LessonBody({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        const heading = lines[0].startsWith('# ') ? lines[0].slice(2).trim() : null;
        const rest = (heading ? lines.slice(1) : lines).join('\n').trim();

        return (
          <div key={i} className="space-y-1.5">
            {heading && <h4 className="text-[13px] font-bold text-amber-300 pt-1">{heading}</h4>}
            {rest && <p className="text-[13px] text-gray-300 leading-7">{rest}</p>}
          </div>
        );
      })}
    </div>
  );
}

function LessonBlocks({ blocks }: { blocks: any[] }) {
  return <div className="space-y-4">{blocks.map((block, i) => {
    const text = typeof block?.text === 'string' ? block.text : '';
    if (block?.type === 'heading') return <h3 key={i} className="text-lg font-black text-amber-300">{text}</h3>;
    if (block?.type === 'paragraph') return <p key={i} className="text-sm text-gray-200 leading-7">{text}</p>;
    if (['tip', 'warning', 'example'].includes(block?.type)) return <aside key={i} className={`rounded-xl border p-4 text-sm leading-7 ${block.type === 'warning' ? 'border-orange-500/30 bg-orange-500/5 text-orange-100' : block.type === 'tip' ? 'border-sky-500/30 bg-sky-500/5 text-sky-100' : 'border-purple-500/30 bg-purple-500/5 text-gray-100'}`}>{text}</aside>;
    if (['list', 'checklist'].includes(block?.type) && Array.isArray(block.items)) return <ul key={i} className="space-y-2 text-sm text-gray-200">{block.items.slice(0, 30).map((item: unknown, j: number) => <li key={j}>{block.type === 'checklist' ? '☐' : '•'} {String(item)}</li>)}</ul>;
    if (block?.type === 'image' && typeof block.url === 'string') { try { const u = new URL(block.url); if (u.protocol === 'https:') return <figure key={i}><img src={u.toString()} alt={String(block.alt ?? '')} loading="lazy" className="max-h-[520px] w-full rounded-xl object-contain" /><figcaption className="mt-2 text-xs text-gray-400">{String(block.caption ?? '')}</figcaption></figure>; } catch { return null; } }
    return null;
  })}</div>;
}

function SafeVideo({ url }: { url: string }) {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== 'https:') return null;
  const youtube = parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1) : ['youtube.com', 'www.youtube.com'].includes(parsed.hostname) ? parsed.searchParams.get('v') : null;
  const aparat = ['aparat.com', 'www.aparat.com'].includes(parsed.hostname) ? parsed.pathname.match(/\/v\/([^/]+)/)?.[1] : null;
  const embed = youtube ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}` : aparat ? `https://www.aparat.com/video/video/embed/videohash/${encodeURIComponent(aparat)}/vt/frame` : null;
  return embed ? <div className="aspect-video overflow-hidden rounded-2xl border border-[#2a2e39]"><iframe className="h-full w-full" src={embed} title="ویدئوی درس" loading="lazy" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" /></div>
    : <a href={parsed.toString()} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-sky-500/30 p-3 text-center text-sm font-bold text-sky-300">بازکردن ویدئوی درس</a>;
}

function QuizResultView({ result, onRetry, onContinue }: { result: QuizResult; onRetry: () => void; onContinue?: () => void }) {
  return (
    <section className="space-y-4">
      <div className={`rounded-2xl border p-5 text-center ${
        result.passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'
      }`}>
        <p className={`text-3xl font-black font-mono ${result.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
          {num(result.score)}
        </p>
        <p className="text-[12px] text-gray-300 mt-1.5">
          {num(result.correctCount)} از {num(result.total)} سؤال درست
        </p>
        {/* ⚠️ کلاس رنگ کامل نوشته می‌شود، نه ساخته‌شده با رشته — Tailwind فایل را
            متنی می‌خواند و کلاسی که در کد ساخته شود اصلاً تولید نمی‌شود. */}
        <p className={`text-[12px] font-bold mt-2 ${result.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
          {result.passed ? 'قبول شدی — این مفهوم جا افتاده.' : 'هنوز جا نیفتاده. توضیح‌ها را بخوان و دوباره امتحان کن.'}
        </p>
        {result.progress.nextReviewAt && (
          <p className="text-[11px] text-gray-400 mt-2">
            مرور بعدی: {dayLabel(result.progress.nextReviewAt)} · بهترین نمره‌ات {num(result.progress.score)}
          </p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
          <span>بهترین: {num(result.progress.bestScore)}</span><span>آخرین: {num(result.progress.lastScore)}</span><span>تلاش: {num(result.progress.attempts)}</span>
        </div>
      </div>

      {!result.passed && result.weaknesses?.length > 0 && <aside className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
        <h4 className="text-sm font-black text-amber-300">مرور اشتباه‌ها</h4>
        <p className="mt-1 text-xs leading-6 text-gray-300">آزمون بعدی سؤال‌های متفاوت بیشتری از این بخش‌ها دارد:</p>
        <div className="mt-2 flex flex-wrap gap-2">{result.weaknesses.map((w) => <span key={`${w.topic}-${w.skill}`} className="rounded-lg bg-black/20 px-2 py-1 text-xs text-amber-100">{w.topic} · {w.skill} ({num(w.mistakes)})</span>)}</div>
      </aside>}

      {/* توضیح هر سؤال — مهم‌ترین بخش. نمره بدون توضیح چیزی یاد نمی‌دهد. */}
      <div className="space-y-2.5">
        {result.results.map((r) => (
          <div key={r.id} className={`rounded-2xl border p-4 space-y-2 ${
            r.isCorrect ? 'border-emerald-500/25 bg-[#1e222d]' : 'border-red-500/25 bg-[#1e222d]'
          }`}>
            <div className="flex items-start gap-2">
              {r.isCorrect
                ? <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                : <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />}
              <p className="text-[12px] text-gray-100 leading-6">{r.question}</p>
            </div>
            <div className="pr-6 space-y-1 text-sm leading-6">
              <p className="text-gray-300">پاسخ شما: <span className={r.isCorrect ? 'text-emerald-300' : 'text-red-300'}>{r.chosenLabel ?? 'بدون پاسخ'}</span></p>
              {!r.isCorrect && <p className="text-gray-300">پاسخ درست: <span className="text-emerald-300">{r.correctLabel}</span></p>}
            </div>
            {r.explanation && <p className="text-[11px] text-gray-400 leading-6 pr-6">{r.explanation}</p>}
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <button onClick={onRetry}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#2a2e39] bg-[#1e222d] text-[12px] font-bold text-gray-200 hover:text-white transition-colors cursor-pointer">
          <RefreshCw className="h-3.5 w-3.5" /> دوباره امتحان کن
        </button>
        {onContinue && <button onClick={onContinue} className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-900 text-sm font-black transition-colors cursor-pointer">رفتن به تمرین عملی</button>}
      </div>
    </section>
  );
}

function ScoreSummary({ label, last, best }: { label: string; last?: number | null; best?: number | null }) {
  return <div className="rounded-xl border border-white/10 bg-black/15 p-3"><p className="text-sm font-bold text-white">{label}</p><p className="mt-2 text-xs text-gray-400">آخرین: <span className="text-gray-100">{last == null ? 'هنوز سنجیده نشده' : num(last)}</span></p><p className="mt-1 text-xs text-gray-400">بهترین: <span className="text-emerald-300">{best == null ? 'هنوز سنجیده نشده' : num(best)}</span></p></div>;
}

/**
 * یک مرحله از چهار مرحله‌ی درس: آموزش · آزمون · تمرین · میدان.
 *
 * 🐛 پیش‌تر وضعیت «ناموجود» به‌صورت متن *جلوی* نام مرحله چسبانده می‌شد و
 * «ناموجودمیدان» خوانده می‌شد. حالا وضعیت با آیکون و کم‌رنگی گفته می‌شود و
 * نام مرحله همیشه دست‌نخورده می‌ماند.
 *
 * ⚠️ تیکِ مرحله‌ی تمام‌شده طلایی است نه سبز. سبز فقط برای جهت بازار است؛
 * پیشرفت آموزشی رنگ برند می‌گیرد.
 */
function StagePill({ label, done, optional = false }: { label: string; done: boolean; optional?: boolean }) {
  const status = optional ? 'این درس این مرحله را ندارد' : done ? 'انجام شد' : 'هنوز مانده';
  return (
    <span
      title={`${label} — ${status}`}
      aria-label={`${label}: ${status}`}
      className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 ${
        optional ? 'bg-gray-800/60 text-gray-500'
        : done ? 'bg-brand/15 text-brand'
        : 'bg-gray-800 text-gray-400'
      }`}
    >
      {optional
        ? <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        : done ? <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        : null}
      {label}
    </span>
  );
}

function LessonStepper({ state }: { state: any }) {
  const stages = [
    ['آموزش', 'content'], ['آزمون', 'theory'], ['تمرین', 'practice'], ['میدان تصمیم', 'arena'], ['نتیجه', 'summary'],
  ];
  return <ol className="grid grid-cols-5 gap-1 overflow-hidden" aria-label="مراحل درس">
    {stages.map(([label, key]) => {
      const unavailable = (key === 'practice' && !state.available.practice) || (key === 'arena' && !state.available.arena);
      const done = key === 'summary' ? state.complete : state.passed[key];
      const current = state.nextStage === (key === 'theory' ? 'quiz' : key);
      return <li key={key} className={`rounded-lg border px-1 py-2 text-center text-[11px] sm:text-sm ${unavailable ? 'border-gray-800 text-gray-600' : done ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : current ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-[#2a2e39] text-gray-400'}`}>{label}</li>;
    })}
  </ol>;
}
