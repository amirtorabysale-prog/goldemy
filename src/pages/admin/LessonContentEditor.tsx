/**
 * Goldemy — نوشتنِ محتوای درس و بارگذاری انبوهِ سؤال
 *
 * تا پیش از این، درس فقط *ساخته* می‌شد: عنوان و متن یک بار در فرمِ ساخت
 * نوشته می‌شد و بعد هیچ راهی برای ویرایششان در پنل نبود. یعنی مدرس برای عوض
 * کردنِ یک جمله باید درس را پاک می‌کرد و از نو می‌ساخت.
 *
 * ⚠️ فهرستِ نوعِ بلوک‌ها از سرور می‌آید (`GET /skills`)، نه از این فایل. سرور
 * بلوکِ ناشناخته را ذخیره نمی‌کند؛ اگر این‌جا فهرستِ خودمان را داشتیم، مدرس
 * بلوکی می‌ساخت که موقعِ ذخیره بی‌صدا می‌افتاد.
 */

import { useState } from 'react';
import {
  ArrowDown, ArrowUp, Check, FileText, Loader2, Plus, Trash2, Upload, X,
} from 'lucide-react';

type Api = (path: string, init?: RequestInit) => Promise<any>;
type BlockType = { type: string; label: string; field: 'text' | 'items' | 'url' };
type Block = Record<string, any> & { type: string };

// ──────────────────────────────────────────────────────────────
// محتوای درس
// ──────────────────────────────────────────────────────────────

export function LessonContentEditor({ api, lesson, blockTypes, onDone }: {
  api: Api; lesson: any; blockTypes: BlockType[]; onDone: (m: string) => void;
}) {
  const [title, setTitle] = useState(lesson.title ?? '');
  const [summary, setSummary] = useState(lesson.summary ?? '');
  const [videoUrl, setVideoUrl] = useState(lesson.videoUrl ?? '');
  const [objectives, setObjectives] = useState((lesson.objectives ?? []).join('\n'));
  const [blocks, setBlocks] = useState<Block[]>(Array.isArray(lesson.contentBlocks) ? lesson.contentBlocks : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [problems, setProblems] = useState<{ index: number; message: string }[]>([]);
  const [adding, setAdding] = useState(false);

  const specOf = (type: string) => blockTypes.find((b) => b.type === type);

  const patch = (i: number, next: Partial<Block>) =>
    setBlocks((list) => list.map((b, j) => (j === i ? { ...b, ...next } : b)));

  const move = (i: number, delta: number) => setBlocks((list) => {
    const to = i + delta;
    if (to < 0 || to >= list.length) return list;
    const copy = [...list];
    [copy[i], copy[to]] = [copy[to], copy[i]];
    return copy;
  });

  const add = (spec: BlockType) => {
    setBlocks((list) => [...list, spec.field === 'items' ? { type: spec.type, items: [''] } : { type: spec.type }]);
    setAdding(false);
  };

  const save = async () => {
    setBusy(true); setError(''); setProblems([]);
    try {
      const result = await api(`/lessons/${lesson.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: title.trim(),
          summary: summary.trim(),
          videoUrl: videoUrl.trim(),
          objectives: objectives.split('\n').map((s) => s.trim()).filter(Boolean),
          contentBlocks: blocks,
        }),
      });
      // ⚠️ «ذخیره شد» در حالی که سه بلوک بی‌صدا افتاده‌اند، دروغ است.
      const dropped = result?.blockProblems ?? [];
      setProblems(dropped);
      onDone(dropped.length
        ? `محتوا ذخیره شد، ولی ${dropped.length} بلوک کنار گذاشته شد — پایین را ببین.`
        : 'محتوای درس ذخیره شد.');
    } catch (e: any) {
      setError(e?.message || 'ذخیره نشد.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-line pt-3">
      <Field label="عنوان درس"><input value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT} /></Field>
      <Field label="خلاصه — یک یا دو جمله، بالای صفحه‌ی درس دیده می‌شود">
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} className={INPUT} />
      </Field>
      <Field label="لینک ویدئو — یوتیوب یا آپارات، حتماً https">
        <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} dir="ltr" placeholder="https://www.aparat.com/v/..." className={INPUT} />
      </Field>
      <Field label="اهداف یادگیری — هر خط یک هدف، حداکثر ۱۲ تا">
        <textarea value={objectives} onChange={(e) => setObjectives(e.target.value)} rows={3} className={INPUT} />
      </Field>

      <div>
        <p className="mb-2 text-caption text-muted">
          بدنه‌ی درس — بلوک به بلوک. ترتیبشان همان چیزی است که کاربر می‌بیند.
        </p>

        {blocks.length === 0 && (
          <p className="rounded-lg border border-dashed border-line px-4 py-5 text-center text-caption text-muted">
            هنوز بلوکی اضافه نکرده‌ای.
          </p>
        )}

        <div className="space-y-2">
          {blocks.map((block, i) => {
            const spec = specOf(block.type);
            return (
              <div key={i} className="rounded-lg border border-line bg-surface-sunken p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-caption font-bold text-brand">{spec?.label ?? block.type}</span>
                  <span className="flex-1" />
                  <IconBtn label="بالا" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                  <IconBtn label="پایین" onClick={() => move(i, 1)} disabled={i === blocks.length - 1}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                  <IconBtn label="حذف بلوک" danger onClick={() => setBlocks((l) => l.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
                </div>

                {spec?.field === 'text' && (
                  <textarea value={block.text ?? ''} onChange={(e) => patch(i, { text: e.target.value })} rows={3} className={INPUT} />
                )}

                {spec?.field === 'items' && (
                  <div className="space-y-1.5">
                    {(block.items ?? []).map((item: string, j: number) => (
                      <div key={j} className="flex gap-2">
                        <input
                          value={item}
                          onChange={(e) => patch(i, { items: (block.items ?? []).map((v: string, k: number) => (k === j ? e.target.value : v)) })}
                          className={INPUT}
                        />
                        <IconBtn label="حذف مورد" danger onClick={() => patch(i, { items: (block.items ?? []).filter((_: string, k: number) => k !== j) })}>
                          <X className="h-3.5 w-3.5" />
                        </IconBtn>
                      </div>
                    ))}
                    <button onClick={() => patch(i, { items: [...(block.items ?? []), ''] })} className="text-caption text-brand hover:underline">
                      + مورد تازه
                    </button>
                  </div>
                )}

                {spec?.field === 'url' && (
                  <div className="space-y-1.5">
                    <input value={block.url ?? ''} onChange={(e) => patch(i, { url: e.target.value })} dir="ltr" placeholder="https://…" className={INPUT} />
                    {block.type === 'image' ? (
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        <input value={block.alt ?? ''} onChange={(e) => patch(i, { alt: e.target.value })} placeholder="متن جایگزین (برای نابینایان)" className={INPUT} />
                        <input value={block.caption ?? ''} onChange={(e) => patch(i, { caption: e.target.value })} placeholder="زیرنویس تصویر" className={INPUT} />
                      </div>
                    ) : (
                      <input value={block.label ?? ''} onChange={(e) => patch(i, { label: e.target.value })} placeholder="نام فایل — خالی بگذاری از آدرس برداشته می‌شود" className={INPUT} />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-lg border border-line p-2">
            {blockTypes.map((spec) => (
              <button key={spec.type} onClick={() => add(spec)}
                className="rounded-lg border border-line px-2.5 py-1.5 text-caption text-ink-2 hover:border-brand/40 hover:text-brand">
                {spec.label}
              </button>
            ))}
            <button onClick={() => setAdding(false)} className="px-2 py-1.5 text-caption text-muted hover:text-ink-2">انصراف</button>
          </div>
        ) : (
          <button onClick={() => setAdding(true)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-caption text-ink-2 hover:border-brand/40 hover:text-brand">
            <Plus className="h-3.5 w-3.5" /> افزودن بلوک
          </button>
        )}
      </div>

      {error && <p className="rounded-lg border border-alert/40 bg-alert/10 px-3 py-2 text-caption text-alert" role="alert">{error}</p>}

      {problems.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-alert/40 bg-alert/10 px-3 py-2 text-caption text-alert">
          {problems.map((p) => <li key={p.index}>بلوک {p.index}: {p.message}</li>)}
        </ul>
      )}

      <button onClick={save} disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-caption font-bold text-surface hover:bg-brand-soft disabled:opacity-60">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} ذخیره‌ی محتوا
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// بارگذاری انبوهِ سؤال
// ──────────────────────────────────────────────────────────────

/**
 * ⚠️ دو گام، عمداً. «بررسی کن» هیچ‌چیز نمی‌نویسد و فقط می‌گوید متن را چطور
 * خوانده؛ نوشتن گامِ دوم و آگاهانه است. بدونِ این جدایی، اولین بارگذاریِ
 * اشتباه صد سؤالِ خراب در بانک می‌گذاشت.
 */
export function QuestionBulkImport({ api, lesson, onDone }: { api: Api; lesson: any; onDone: (m: string) => void }) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showSample, setShowSample] = useState(false);

  const check = async () => {
    setBusy(true); setError(''); setPreview(null);
    try { setPreview(await api('/questions/parse', { method: 'POST', body: JSON.stringify({ text }) })); }
    catch (e: any) { setError(e?.message || 'بررسی نشد.'); }
    finally { setBusy(false); }
  };

  const commit = async () => {
    setBusy(true); setError('');
    try {
      const r = await api(`/lessons/${lesson.id}/questions/bulk`, { method: 'POST', body: JSON.stringify({ text }) });
      setText(''); setPreview(null);
      onDone(`${r.created} سؤال به بانک اضافه شد و به این درس وصل شد — همه پیش‌نویس. برای دیده شدن در آزمون باید منتشرشان کنی.`);
    } catch (e: any) {
      setError(e?.message || 'بارگذاری نشد.');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-3 border-t border-line pt-3">
      <div className="rounded-lg border border-info/30 bg-info/5 px-3 py-2.5 text-caption leading-6 text-ink-2">
        متنِ سؤال‌ها را یکجا بچسبان. ستاره پیش از گزینه یعنی جوابِ درست؛ اگر ستاره نگذاشتی،
        خطِ «پاسخ: ب» هم قبول است.{' '}
        <button onClick={() => setShowSample((s) => !s)} className="font-bold text-info hover:underline">
          {showSample ? 'بستن نمونه' : 'نمونه را ببین'}
        </button>
      </div>

      {showSample && preview?.sample && (
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface-sunken p-3 text-caption leading-7 text-muted" dir="rtl">{preview.sample}</pre>
      )}
      {showSample && !preview?.sample && (
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface-sunken p-3 text-caption leading-7 text-muted" dir="rtl">{FALLBACK_SAMPLE}</pre>
      )}

      <textarea
        value={text} onChange={(e) => { setText(e.target.value); setPreview(null); }}
        rows={10} placeholder="سؤال‌ها را اینجا بچسبان…"
        className={`${INPUT} font-mono leading-7`}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={check} disabled={busy || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-caption text-ink-2 hover:border-brand/40 hover:text-brand disabled:opacity-40">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} بررسی کن
        </button>
        {preview?.questions?.length > 0 && (
          <button onClick={commit} disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-caption font-bold text-surface hover:bg-brand-soft disabled:opacity-60">
            <Upload className="h-3.5 w-3.5" /> {preview.questions.length} سؤالِ سالم را وارد کن
          </button>
        )}
      </div>

      {error && <p className="rounded-lg border border-alert/40 bg-alert/10 px-3 py-2 text-caption text-alert" role="alert">{error}</p>}

      {preview && (
        <div className="space-y-2">
          <p className="text-caption text-muted">
            {preview.blocks} بلوک خوانده شد: {preview.questions.length} سالم
            {preview.problems.length > 0 && ` · ${preview.problems.length} مشکل‌دار`}
          </p>

          {preview.problems.map((p: any) => (
            <p key={`${p.line}-${p.index}`} className="rounded-lg border border-alert/40 bg-alert/10 px-3 py-2 text-caption leading-6 text-alert">
              خط {p.line}: {p.message}
              {p.question && <span className="block text-muted">«{p.question}»</span>}
            </p>
          ))}

          {preview.questions.map((q: any) => (
            <div key={q.index} className="rounded-lg border border-line bg-surface-sunken p-3">
              <p className="text-body text-ink">{q.question}</p>
              <ul className="mt-1.5 space-y-0.5">
                {q.options.map((o: any) => (
                  <li key={o.value} className={`text-caption ${o.value === q.correct ? 'font-bold text-brand' : 'text-muted'}`}>
                    {o.value === q.correct ? '✓ ' : '• '}{o.label}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="mt-1.5 text-caption leading-6 text-muted">توضیح: {q.explanation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────

const INPUT = 'w-full rounded-lg border border-line bg-surface-sunken px-3 py-2 text-body text-ink placeholder:text-muted';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-caption text-muted">{label}</span>{children}</label>;
}

function IconBtn({ children, label, onClick, disabled, danger }: {
  children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`inline-target rounded-md border border-line p-1.5 disabled:opacity-30 ${danger ? 'text-down-text hover:border-down/40' : 'text-muted hover:text-ink-2'}`}>
      {children}
    </button>
  );
}

/** اگر هنوز «بررسی کن» نزده باشد، نمونه از سرور نیامده. */
const FALLBACK_SAMPLE = `۱) مظنه در بازار طلای ایران به چه معناست؟
الف) قیمت هر گرم طلای ۱۸ عیار
*ب) قیمت یک مثقال طلای ۱۷ عیار
ج) قیمت انس جهانی به دلار
د) نرخ دلار آزاد
توضیح: مظنه همیشه به مثقال ۱۷ عیار اشاره دارد.`;
