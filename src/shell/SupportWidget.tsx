/**
 * Goldemy — گزارش مشکل / پشتیبانی
 *
 * روی هر صفحه‌ای شناور است. متن گزارش مستقیم ذخیره می‌شود و در پنل ادمین
 * به‌عنوان هشدار دیده می‌شود؛ عکس/فیلم آپلود نمی‌شود — کاربر آن را با کد
 * پیگیری خودش به آیدی تلگرام پشتیبانی می‌فرستد (server/routes/support.js
 * توضیح می‌دهد چرا: راه‌اندازیِ آپلود/بات برای این مرحله زیادی است).
 */

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LifeBuoy, X, Send, Copy, CheckCircle2 } from 'lucide-react';
import { BACKEND_URL } from '../lib/constants';
import { TITLES, type RouteId } from '../router';
import { getCorrelationId } from '../lib/correlationId';
import { APP_RELEASE } from '../lib/release';
import { getLastSentryEventId } from '../lib/sentry';

export function SupportWidget({ token, page }: { token: string; page: RouteId }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ trackingCode: string; telegram: string | null } | null>(null);
  const [copied, setCopied] = useState(false);

  const close = () => {
    setOpen(false);
    // ⚠️ با تأخیر پاک می‌شود تا انیمیشنِ بسته‌شدن، فرمِ خالی‌شده را لحظه‌ای نشان ندهد.
    setTimeout(() => { setMessage(''); setError(''); setResult(null); setCopied(false); }, 200);
  };

  const submit = async () => {
    const trimmed = message.trim();
    if (!trimmed) { setError('توضیح مشکل را بنویس.'); return; }
    setBusy(true); setError('');
    try {
      // ⚠️ correlationId هم در هدر می‌رود (سرور همان را به‌عنوان correlationIdِ
      // همین درخواست می‌پذیرد — server/middleware/correlationId.js) هم در بدنه،
      // تا زنجیره‌ی «گزارش کاربر ← درخواست سرور ← خطای Sentry ← لاگ سرور» با
      // یک شناسه‌ی واحد قابل ردیابی باشد.
      const correlationId = getCorrelationId();
      const res = await fetch(`${BACKEND_URL}/api/support/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Correlation-Id': correlationId,
        },
        body: JSON.stringify({
          page: TITLES[page], message: trimmed, category: 'bug',
          userAgent: navigator.userAgent, appRelease: APP_RELEASE,
          sentryEventId: getLastSentryEventId(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ارسال گزارش ممکن نشد.');
      setResult({ trackingCode: data.trackingCode, telegram: data.telegram });
    } catch (e: any) {
      setError(e.message || 'ارسال گزارش ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = () => {
    if (!result) return;
    navigator.clipboard?.writeText(result.trackingCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="گزارش مشکل"
        className="fixed bottom-5 left-5 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-[#1e222d] border border-[#2a2e39] text-gray-300 hover:text-amber-400 hover:border-amber-500/40 shadow-lg shadow-black/30 transition-colors cursor-pointer"
      >
        <LifeBuoy className="h-4 w-4" />
        <span className="text-[11px] font-bold hidden sm:inline">گزارش مشکل</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-3 pb-3 sm:p-4"
            onClick={close}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-sm bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3"
              dir="rtl"
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-black text-white flex items-center gap-2">
                  <LifeBuoy className="h-4 w-4 text-amber-400" /> گزارش مشکل
                </p>
                <button onClick={close} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
              </div>

              {result ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-emerald-200 leading-relaxed">
                      گزارشت ثبت شد و پشتیبانی می‌بینتش.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3 space-y-1.5">
                    <p className="text-[11px] text-gray-400">کد پیگیری</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[15px] font-black text-amber-300" dir="ltr">{result.trackingCode}</span>
                      <button onClick={copyCode} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white cursor-pointer">
                        {copied ? <><CheckCircle2 className="h-3 w-3 text-emerald-400" /> کپی شد</> : <><Copy className="h-3 w-3" /> کپی</>}
                      </button>
                    </div>
                  </div>

                  {result.telegram && (
                    <p className="text-[11px] text-gray-300 leading-relaxed">
                      اگر عکس یا فیلمی از مشکل داری، همراه با همین کدِ پیگیری به{' '}
                      <span dir="ltr" className="font-mono text-sky-300">{result.telegram}</span> در تلگرام بفرست.
                    </p>
                  )}

                  <button onClick={close} className="w-full py-2.5 rounded-xl bg-[#131722] border border-[#2a2e39] text-gray-300 text-[11px] font-bold cursor-pointer">
                    باشه
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    مشکل را با جزئیات بنویس — چه صفحه‌ای بودی و دقیقاً چه اتفاقی افتاد.
                  </p>
                  <textarea
                    value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={2000}
                    placeholder="مثلاً: توی صفحه‌ی میدان تصمیم، دکمه‌ی ثبت معامله کار نمی‌کرد..."
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 resize-none placeholder:text-gray-600"
                  />
                  {error && <p className="text-[11px] text-red-300">{error}</p>}
                  <button
                    disabled={busy} onClick={submit}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 text-[12px] font-black transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" /> {busy ? 'در حال ارسال…' : 'ارسال گزارش'}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
