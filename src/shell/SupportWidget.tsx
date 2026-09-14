/**
 * Goldemy — گزارش مشکل / پشتیبانی
 *
 * روی هر صفحه‌ای شناور است. متن گزارش مستقیم ذخیره می‌شود و در پنل ادمین
 * به‌عنوان هشدار دیده می‌شود؛ عکس/فیلم آپلود نمی‌شود — کاربر آن را با کد
 * پیگیری خودش به آیدی تلگرام پشتیبانی می‌فرستد (server/routes/support.js
 * توضیح می‌دهد چرا: راه‌اندازیِ آپلود/بات برای این مرحله زیادی است).
 */

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LifeBuoy, X, Send, Copy, CheckCircle2 } from 'lucide-react';
import { BACKEND_URL } from '../lib/constants';
import { TITLES, type RouteId } from '../router';
import { getCorrelationId } from '../lib/correlationId';
import { APP_RELEASE } from '../lib/release';
import { getLastSentryEventId } from '../lib/sentry';

/** دکمه‌ی سایدبار با همین رویداد فرمِ گزارش را باز می‌کند. */
export const SUPPORT_OPEN_EVENT = 'goldemy:support-open';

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

  // ⚠️ روی دسکتاپ دکمه در پاییِ سایدبار است، نه شناور (AppShell). آن دکمه
  // مالکِ این مودال نیست، پس با یک رویدادِ پنجره بازش می‌کند — تا دو نسخه‌ی
  // جدا از فرمِ گزارش ساخته نشود.
  useEffect(() => {
    const openFromSidebar = () => setOpen(true);
    window.addEventListener(SUPPORT_OPEN_EVENT, openFromSidebar);
    return () => window.removeEventListener(SUPPORT_OPEN_EVENT, openFromSidebar);
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="گزارش مشکل"
        className="md:hidden fixed bottom-5 left-5 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-surface-raised border border-line text-ink-2 hover:text-brand hover:border-brand/40 shadow-lg shadow-black/30 transition-colors cursor-pointer"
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
              className="w-full sm:max-w-sm bg-surface-raised border border-line rounded-2xl p-4 space-y-3"
              dir="rtl"
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-black text-ink flex items-center gap-2">
                  <LifeBuoy className="h-4 w-4 text-brand" /> گزارش مشکل
                </p>
                <button onClick={close} aria-label="بستن" className="text-muted hover:text-ink cursor-pointer"><X className="h-4 w-4" /></button>
              </div>

              {result ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-brand/30 bg-brand/5 px-3 py-2.5">
                    <CheckCircle2 className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                    <p className="text-[11px] text-brand leading-relaxed">
                      گزارشت ثبت شد و پشتیبانی می‌بینتش.
                    </p>
                  </div>

                  <div className="rounded-xl border border-line bg-surface p-3 space-y-1.5">
                    <p className="text-[11px] text-muted">کد پیگیری</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[15px] font-black text-brand" dir="ltr">{result.trackingCode}</span>
                      <button onClick={copyCode} className="flex items-center gap-1 text-[10px] text-muted hover:text-ink cursor-pointer">
                        {copied ? <><CheckCircle2 className="h-3 w-3 text-brand" /> کپی شد</> : <><Copy className="h-3 w-3" /> کپی</>}
                      </button>
                    </div>
                  </div>

                  {result.telegram && (
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      اگر عکس یا فیلمی از مشکل داری، همراه با همین کدِ پیگیری به{' '}
                      <span dir="ltr" className="font-mono text-info">{result.telegram}</span> در تلگرام بفرست.
                    </p>
                  )}

                  <button onClick={close} className="w-full py-2.5 rounded-xl bg-surface border border-line text-ink-2 text-[11px] font-bold cursor-pointer">
                    باشه
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-muted leading-relaxed">
                    مشکل را با جزئیات بنویس — چه صفحه‌ای بودی و دقیقاً چه اتفاقی افتاد.
                  </p>
                  <textarea
                    value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={2000}
                    placeholder="مثلاً: توی صفحه‌ی میدان تصمیم، دکمه‌ی ثبت معامله کار نمی‌کرد..."
                    className="w-full bg-surface border border-line rounded-lg px-3 py-2 text-[12px] text-ink outline-none focus:border-brand/50 resize-none placeholder:text-line-loud"
                  />
                  {error && <p className="text-[11px] text-alert">{error}</p>}
                  <button
                    disabled={busy} onClick={submit}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand hover:bg-brand disabled:opacity-40 text-surface text-[12px] font-black transition-colors cursor-pointer"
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
