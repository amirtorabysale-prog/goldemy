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
import { motion } from 'motion/react';
import {
  GraduationCap, CheckCircle2, XCircle, ChevronLeft, Clock, Award,
  RefreshCw, BookOpen, Lightbulb, PenLine,
} from 'lucide-react';

import { num } from '../lib/format';
import { DrawChart, type Line } from '../practice/DrawChart';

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
};

type Course = { id: string; slug: string; title: string; description: string | null; lessons: LessonCard[] };

type QuizResult = {
  score: number;
  correctCount: number;
  total: number;
  passed: boolean;
  results: { id: string; question: string; chosen: string | null; correct: string; isCorrect: boolean; explanation: string | null }[];
  progress: { score: number; attempts: number; nextReviewAt: string | null; improved: boolean };
};

const dayLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('fa-IR-u-nu-latn', { month: 'long', day: 'numeric' }) : '—';

export function SkillPath({ token }: { token: string }) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [dueIds, setDueIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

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
      setCourses(data.courses);
      setDueIds(data.dueLessonIds ?? []);
      setError(null);
    } catch (e: any) { setError(e.message); }
  }, [api]);

  useEffect(() => { loadPath(); }, [loadPath]);

  if (openId) {
    return <LessonView lessonId={openId} api={api} onBack={() => { setOpenId(null); loadPath(); }} />;
  }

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

          <div className="grid gap-3 sm:grid-cols-2">
            {course.lessons.map((lesson) => (
              <LessonTile key={lesson.id} lesson={lesson} due={dueIds.includes(lesson.id)} onOpen={() => setOpenId(lesson.id)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function LessonTile({ lesson, due, onOpen }: { lesson: LessonCard; due: boolean; onOpen: () => void }) {
  const p = lesson.progress;
  const state = p?.passed ? 'passed' : p ? 'tried' : 'new';

  const ring = state === 'passed'
    ? 'border-emerald-500/30 hover:border-emerald-500/50'
    : state === 'tried'
      ? 'border-amber-500/30 hover:border-amber-500/50'
      : 'border-[#2a2e39] hover:border-sky-500/40';

  return (
    <motion.button
      whileHover={{ y: -2 }}
      onClick={onOpen}
      className={`text-right bg-[#1e222d] border ${ring} rounded-2xl p-4 transition-colors cursor-pointer flex flex-col gap-2`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-bold text-white leading-6">{lesson.title}</span>
        {state === 'passed' && <Award className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />}
      </div>

      {lesson.summary && <p className="text-[11px] text-gray-400 leading-relaxed">{lesson.summary}</p>}

      <div className="flex items-center gap-2 flex-wrap mt-auto pt-1">
        <span className="text-[10px] text-gray-500">{num(lesson.questionCount)} سؤال</span>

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
      </div>
    </motion.button>
  );
}

function LessonView({ lessonId, api, onBack }: { lessonId: string; api: (p: string, i?: RequestInit) => Promise<any>; onBack: () => void }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [openExercise, setOpenExercise] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api(`/lessons/${lessonId}`)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [api, lessonId]);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const r = await api(`/lessons/${lessonId}/quiz`, { method: 'POST', body: JSON.stringify({ answers }) });
      setResult(r);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const retry = () => { setResult(null); setAnswers({}); };

  const questions = data?.questions ?? [];
  const exercises = data?.exercises ?? [];
  const answeredAll = questions.length > 0 && questions.every((q: any) => answers[q.id] != null);

  if (openExercise) {
    return <ExerciseView exerciseId={openExercise} api={api} onBack={() => setOpenExercise(null)} />;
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
          </div>

          {data.lesson.body && (
            <article className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
              {/* متن درس ساده نگه داشته شده: هر خط یک پاراگراف، و خطی که با «#»
                  شروع شود سرتیتر است. بدون این، متن به یک تودهٔ به‌هم‌چسبیده
                  تبدیل می‌شد؛ و با HTML خام، هر ادمینی می‌توانست اسکریپت تزریق کند. */}
              <LessonBody text={data.lesson.body} />
            </article>
          )}

          {result ? (
            <QuizResultView result={result} onRetry={retry} onBack={onBack} />
          ) : questions.length === 0 ? (
            <p className="text-[12px] text-gray-400">این درس هنوز آزمونی ندارد.</p>
          ) : (
            <section className="space-y-4">
              <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-400" /> آزمون کوتاه
              </h3>

              {questions.map((q: any, i: number) => (
                <div key={q.id} className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2.5">
                  <p className="text-[13px] text-gray-100 leading-6">
                    <span className="text-gray-500 font-mono ml-1.5">{num(i + 1)}.</span>{q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((o: any) => {
                      const chosen = answers[q.id] === o.value;
                      return (
                        <button key={o.value}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))}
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
                </div>
              ))}

              <button onClick={submit} disabled={!answeredAll || busy}
                className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
                {busy ? 'در حال بررسی…' : answeredAll ? 'ثبت پاسخ‌ها' : `به همه‌ی ${num(questions.length)} سؤال جواب بده`}
              </button>
            </section>
          )}

          {exercises.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
                <PenLine className="h-4 w-4 text-sky-400" /> تمرین عملی
              </h3>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                خواندن کافی نیست. اینجا همان چیزی که خواندی را روی نمودار رسم می‌کنی و نمره‌ی هندسی می‌گیری.
              </p>
              {exercises.map((ex: any) => (
                <button key={ex.id} onClick={() => setOpenExercise(ex.id)}
                  className="w-full text-right bg-[#1e222d] border border-[#2a2e39] hover:border-sky-500/40 rounded-2xl p-4 transition-colors cursor-pointer">
                  <span className="text-[13px] font-bold text-white">{ex.title}</span>
                </button>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════
// تمرین رسم
// ══════════════════════════════════════════════

function ExerciseView({ exerciseId, api, onBack }: { exerciseId: string; api: (p: string, i?: RequestInit) => Promise<any>; onBack: () => void }) {
  const [data, setData] = useState<any>(null);
  const [line, setLine] = useState<Line | null>(null);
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

  const submit = async () => {
    if (!line) return;
    setBusy(true); setError(null);
    try {
      setResult(await api(`/exercises/${exerciseId}/submit`, { method: 'POST', body: JSON.stringify({ line }) }));
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const retry = () => { setResult(null); setLine(null); };

  const ex = data?.exercise;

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
            {data.source && <p className="text-[10px] text-gray-500 mt-1">منبع داده: {data.source}</p>}
          </div>

          <DrawChart
            candles={data.candles}
            line={line}
            onDraw={(l) => { setLine(l); setResult(null); }}
            highlight={result ? { hits: result.breakdown?.hits, misses: result.breakdown?.misses } : undefined}
          />

          {result ? (
            <div className="space-y-3">
              <div className={`rounded-2xl border p-5 text-center ${
                result.passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'
              }`}>
                <p className={`text-3xl font-black font-mono ${result.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {num(result.score)}
                </p>
                <p className={`text-[12px] font-bold mt-2 ${result.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {result.passed ? 'خط قابل دفاعی است.' : 'هنوز درست نیست — بازخورد را بخوان و دوباره بکش.'}
                </p>
                <p className="text-[10px] text-gray-400 mt-2">
                  آبی: نقطه‌هایی که خطت گرفت · نارنجی: نقطه‌هایی که جا ماند
                </p>
              </div>

              <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
                <ScoreBar label="گرفتن نقاط کلیدی" value={result.breakdown?.coverage ?? 0} />
                <ScoreBar label="رد نشدن از میان قیمت" value={result.breakdown?.cleanliness ?? 0} />
                <ScoreBar label="جهت درست" value={result.breakdown?.direction ?? 0} />
              </div>

              {(result.feedback ?? []).map((f: string, i: number) => (
                <div key={i} className="rounded-xl border border-[#2a2e39] bg-[#1e222d] px-4 py-3">
                  <p className="text-[12px] text-gray-200 leading-6">{f}</p>
                </div>
              ))}

              <button onClick={retry}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#2a2e39] bg-[#1e222d] text-[12px] font-bold text-gray-200 hover:text-white transition-colors cursor-pointer">
                <RefreshCw className="h-3.5 w-3.5" /> دوباره بکش
              </button>
            </div>
          ) : (
            <button disabled={!line || busy} onClick={submit}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
              {busy ? 'در حال بررسی…' : line ? 'ثبت خط' : 'روی چارت دو نقطه بزن'}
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

function QuizResultView({ result, onRetry, onBack }: { result: QuizResult; onRetry: () => void; onBack: () => void }) {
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
      </div>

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
            {r.explanation && <p className="text-[11px] text-gray-400 leading-6 pr-6">{r.explanation}</p>}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button onClick={onRetry}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#2a2e39] bg-[#1e222d] text-[12px] font-bold text-gray-200 hover:text-white transition-colors cursor-pointer">
          <RefreshCw className="h-3.5 w-3.5" /> دوباره امتحان کن
        </button>
        <button onClick={onBack}
          className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
          بازگشت به مسیر
        </button>
      </div>
    </section>
  );
}
