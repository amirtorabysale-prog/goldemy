/**
 * Goldemy — ترید دی‌ان‌ای
 *
 * پیش‌تر این صفحه JSX درون‌خطی داخل MainApp بود. جدا شدنش هیچ رفتاری را عوض
 * نکرد؛ فقط حالا می‌شود بدون باز کردن یک فایل ۲۹۰۰ خطی رویش کار کرد.
 *
 * همه‌ی داده از بالا می‌آید و این صفحه هیچ state ی ندارد — عمدی است. تحلیل
 * DNA از سرور می‌آید و چند جای دیگر سایت هم همان را نشان می‌دهند؛ اگر اینجا
 * نسخه‌ی خودش را نگه می‌داشت، دو عدد ناهماهنگ پیدا می‌شد.
 */

import { Brain, MessageCircle } from 'lucide-react';

import { DnaProfilePanel } from '../dna/DnaProfile';
import { DnaRadar, TONE_COLORS } from '../dna/DnaRadar';
import { HugoPortrait } from '../hugo/HugoPortrait';
import { formatPercent, num } from '../lib/format';
import type { RouteId } from '../router';
import type { DnaInsights, DnaProfileState, TradingDNA } from '../types';

export function Dna({
  tDna,
  dnaInsights,
  dnaProfile,
  onNavigate,
}: {
  /** DNA کلی، از همه‌ی معاملات بسته‌شده. تا اولین معامله بسته نشود null است. */
  tDna: TradingDNA | undefined;
  dnaInsights: DnaInsights | null;
  dnaProfile: DnaProfileState | null;
  onNavigate: (route: RouteId) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-ink flex items-center gap-2"><Brain className="h-6 w-6 text-ai-text" /> ترید دی‌ان‌ای (Trade DNA)</h2>
        <p className="text-sm text-ink-2 mt-2 leading-6">تحلیل رفتار معاملاتی تو، محاسبه‌شده از روی تاریخچه‌ی واقعی معامله‌هایت.</p>
      </div>

      {tDna ? (
        <>
          {/* DNA کلی از همه‌ی معاملات بسته‌شده می‌آید و با DNA ماه جاری
              یکی نیست. جدا نشان دادن این دو، تناقض «ماه آماده نیست ولی
              نمودار دارم» را از بین می‌برد. */}
          <section className="rounded-2xl border border-ai/35 bg-gradient-to-l from-ai/15 via-surface-raised to-surface-raised p-6 space-y-3">
            <p className="text-sm font-bold text-ai-text">DNA کلی تو · براساس {num(tDna.totalTrades)} معامله بسته‌شده</p>

            {/* ── آرکی‌تایپ: قهرمانِ صفحه ──
                این تک‌کلمه مهم‌ترین چیزی است که محصول درباره‌ی کاربر می‌گوید و
                پیش‌تر در اندازه‌ی یک عنوان معمولی می‌نشست.

                «پوشش داده» هم کنارش آمد نه در یک تراشه‌ی گوشه: آن عدد اعتبارِ
                همین کلمه را تعیین می‌کند، پس باید همان‌جا خوانده شود که کلمه
                خوانده می‌شود. */}
            <div className="space-y-1.5">
              <p className="text-sm text-ink-2">تیپ معاملاتی فعلی تو</p>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <h3 className="text-display sm:text-[3.25rem] font-black text-ink leading-none">
                  {tDna.dominantTrait || 'در حال شکل‌گیری'}
                </h3>
                {dnaInsights?.confidence != null && (
                  <span className="flex items-baseline gap-1.5 text-xs text-muted">
                    بر پایه‌ی
                    <span className="font-mono tnum text-brand font-bold" dir="ltr">{formatPercent(dnaInsights.confidence, 0)}</span>
                    از داده‌ی لازم
                  </span>
                )}
              </div>
            </div>
            <p className="text-sm sm:text-base text-ink-2 leading-7 max-w-3xl">
              {dnaInsights?.headline || 'با ادامه‌ی معامله‌ها، تصویر دقیق‌تری از رفتار معاملاتی‌ات ساخته می‌شود.'}
            </p>
            <p className="text-xs text-muted leading-5">پوشش داده، میزان کامل بودن نمونه است؛ پیش‌بینی سود یا تضمین صحت تحلیل نیست.</p>
          </section>

          {/* وضعیت مستقل DNA ماه جاری و روند ماهانه */}
          {dnaProfile && <DnaProfilePanel state={dnaProfile} />}

          <div className="bg-gradient-to-l from-ai/10 to-surface-raised border border-ai/30 rounded-2xl p-5 flex gap-4">
            <div className="bg-ai/10 p-1.5 rounded-full h-fit shrink-0 overflow-hidden"><HugoPortrait mood="idle" size={36} animated={false} glow={false} /></div>
            <div className="space-y-3 flex-1">
              <div>
                <h3 className="text-base font-bold text-ink">مهم‌ترین بینش این هفته</h3>
                <p className="text-xs text-muted mt-1">تحلیل مربی هوشمند Goldemy</p>
              </div>
              <p className="text-sm text-ink-2 leading-7">
                {dnaInsights?.headline || 'در حال خواندن پروفایل رفتاری‌ات…'}
              </p>
              <details className="text-sm text-ink-2">
                <summary className="text-ai-text hover:text-ai-text font-bold cursor-pointer">این نتیجه چطور محاسبه شده؟</summary>
                <p className="mt-2 leading-6 text-ink-2 bg-black/15 border border-white/5 rounded-xl p-3">
                  این نتیجه از {num(tDna.totalTrades)} معامله‌ی بسته‌شده ساخته شده است. ورود نزدیک سقف، معامله بعد از ضرر، مدت نگهداری، حد ضرر و اندازه‌ی پوزیشن در محاسبه بررسی می‌شوند؛ سود به‌تنهایی امتیاز نمی‌سازد.
                </p>
              </details>
              <button onClick={() => onNavigate('ai-mentor')} className="inline-flex items-center justify-center gap-2 bg-ai hover:bg-ai text-ink text-sm font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer">
                <MessageCircle className="h-4 w-4" /> درباره‌ی این نتیجه با مربی صحبت کن
              </button>
            </div>
          </div>

          {/* رادار + تفسیر هر متریک */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-raised border border-line rounded-xl p-6">
              <h3 className="text-base font-bold text-ink mb-1">پروفایل رفتاری کلی</h3>
              <p className="text-sm text-ink-2 leading-6 mb-4">عدد هر محور کنار آن نوشته شده است. اگر داده کافی نباشد، به‌جای صفر عبارت «داده ناکافی» می‌بینید.</p>
              {dnaInsights ? <DnaRadar metrics={dnaInsights.metrics} /> : <div className="h-64 flex items-center justify-center text-muted text-sm">در حال محاسبه...</div>}
              <div className="mt-4 pt-4 border-t border-line flex justify-between items-center text-xs">
                <span className="text-sm text-ink-2">گرایش غالب DNA کلی</span>
                <span className="text-ai-text font-bold bg-ai/10 border border-ai/20 rounded-full px-2.5 py-1">{tDna.dominantTrait}</span>
              </div>
            </div>

            <div className="space-y-3">
              {!dnaInsights?.ready && (
                <div className="bg-alert/5 border border-alert/25 rounded-xl p-4 text-sm text-ink-2 leading-6">
                  {dnaInsights
                    ? `برای تحلیل معنادار رفتار، حداقل ${dnaInsights.tradesNeeded} معامله‌ی دیگر باز و بسته کن. تا آن موقع این اعداد فقط مقدار خنثی‌اند، نه واقعیت رفتار تو.`
                    : 'در حال خواندن داده‌ها...'}
                </div>
              )}
              {(dnaInsights?.metrics || []).map((m) => {
                const tone = TONE_COLORS[m.tone] || TONE_COLORS.neutral;
                return (
                  <div key={m.key} className={`bg-surface-raised border rounded-xl p-4 ${tone.ring} ${m.ready ? '' : 'opacity-60'}`}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-bold text-ink">{m.title}</span>
                      <span className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${tone.text}`}>{m.label}</span>
                        {/* عددِ متریکِ بدون حد نصاب یک مقدار جانشین است، نه اندازه‌گیری — نشانش نمی‌دهیم */}
                        {m.ready ? <span className="text-sm font-mono text-ink">{m.display}</span> : <span className="text-xs text-ink-2">داده ناکافی</span>}
                      </span>
                    </div>
                    <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                      <div className={`h-full ${tone.bar} rounded-full transition-all`} style={{ width: m.ready ? `${Math.min(Math.max(m.value, 0), 100)}%` : '0%' }} />
                    </div>
                    {m.advice && <p className="text-sm text-ink-2 leading-6 mt-2.5">{m.advice}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* آمار خام — پشت تفسیر، برای کسی که عدد می‌خواهد */}
          <div className="bg-surface-raised border border-line rounded-xl p-6">
            <h3 className="text-sm font-bold text-ink mb-4">آمار معاملات</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'کل معاملات', value: tDna.totalTrades, tone: 'text-ink' },
                /* ⚠️ اینجا عمداً سبز و قرمز نیست. این اعداد رفتار را می‌سنجند نه جهت
                   بازار را؛ اگر آن‌ها هم سبز و قرمز باشند، چشم دیگر «ضرر کردم» را از
                   «بد رفتار کردم» تشخیص نمی‌دهد. دستاورد طلایی، هشدار رفتاری نارنجی،
                   و عددِ خنثی خاکستری. */
                { label: 'نرخ برد', value: `${tDna.winRate}٪`, tone: tDna.winRate > 50 ? 'text-brand' : 'text-muted' },
                { label: 'معاملات احساسی', value: tDna.fomoTrades || 0, tone: (tDna.fomoTrades || 0) > 0 ? 'text-alert' : 'text-muted' },
                { label: 'معاملات انتقام‌جویانه', value: tDna.revengeTrades || 0, tone: (tDna.revengeTrades || 0) > 0 ? 'text-alert' : 'text-muted' },
              ].map((s) => (
                <div key={s.label} className="bg-surface border border-line rounded-lg p-3 text-center">
                  <div className={`text-lg font-black font-mono ${s.tone}`}>{s.value}</div>
                  <div className="text-[11px] text-muted mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-surface-raised border border-line rounded-xl p-6 text-center text-muted text-sm">
          در حال استخراج پروفایل رفتاری‌ات…
        </div>
      )}
    </div>
  );
}
