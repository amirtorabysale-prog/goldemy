/**
 * Goldemy — تحلیلِ تورهای راهنمای هوگو (پنل ادمین)
 *
 * فقط خواندنی: شمارشِ شروع/پایان/ردشدن هر تور، به‌علاوه‌ی این‌که کاربرها روی
 * کدام قدم بیشتر دیده‌اند یا آن‌جا تور را بسته‌اند. داده از
 * server/services/hugoTour.js (رویدادهای HugoTourEvent) می‌آید.
 *
 * ⚠️ شمارشِ قدم‌ها بر اساسِ ردیف است نه کاربرِ یکتا — برای «کجا بیشتر گیر
 * می‌کنند» همین کافی است؛ جزئیاتش در توضیحِ hugoTour.js هست.
 */

import { useCallback, useEffect, useState } from 'react';
import { Compass, RefreshCw, AlertTriangle } from 'lucide-react';
import { STEPS_BY_TOUR } from '../../hugo/tour/steps';
import { formatPercent, num } from '../../lib/format';

type Api = (path: string, init?: RequestInit) => Promise<any>;

interface StepRow { stepId: string; viewed: number; closedHere: number }
interface TourSummary { tourId: string; started: number; completed: number; skipped: number; completionRate: number | null; steps: StepRow[] }

/** ⚠️ تورِ قدیمی هم می‌ماند: ردیف‌های ثبت‌شده‌ی کاربرانِ قبلی هنوز در جدولِ رویدادها هستند. */
const TOUR_LABEL: Record<string, string> = {
  dashboard: 'داشبورد',
  terminal: 'ترمینال',
  'terminal-advanced': 'ترمینالِ پیشرفته',
  academy: 'مسیر آموزش',
  arena: 'میدان تصمیم',
  profile: 'ترید DNA',
  quickstart: 'شروعِ سریع (قدیمی)',
  advanced: 'پیشرفته (قدیمی)',
};

const STEP_TITLE: Record<string, string> = Object.fromEntries(
  Object.values(STEPS_BY_TOUR).flat().map((s) => [s.id, s.title ?? s.id]),
);

const pct = (n: number | null) => (n == null ? '—' : formatPercent(n * 100, 0));

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-3">
      <h3 className="text-[12px] font-black text-gray-100">{title}</h3>
      {children}
    </section>
  );
}

function StatTile({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3">
      <p className="text-[10px] text-gray-500">{label}</p>
      <p className={`text-lg font-black font-mono mt-0.5 ${tone ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

function TourCard({ summary }: { summary: TourSummary }) {
  const topSteps = summary.steps.slice(0, 12);
  return (
    <Panel title={`تورِ ${TOUR_LABEL[summary.tourId] ?? summary.tourId}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatTile label="شروع‌شده" value={num(summary.started)} />
        <StatTile label="تمام‌شده" value={num(summary.completed)} tone="text-emerald-400" />
        <StatTile label="رد‌شده" value={num(summary.skipped)} tone="text-amber-400" />
        <StatTile label="نرخِ تکمیل" value={pct(summary.completionRate)} />
      </div>

      {topSteps.length === 0 ? (
        <p className="text-[11px] text-gray-500 py-3 text-center">هنوز رویدادی برای این تور ثبت نشده.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-gray-500 text-right">
                <th className="font-normal pb-1.5 pr-1">قدم</th>
                <th className="font-normal pb-1.5">دیده‌شده</th>
                <th className="font-normal pb-1.5">همین‌جا رد کرده‌اند</th>
              </tr>
            </thead>
            <tbody>
              {topSteps.map((s) => (
                <tr key={s.stepId} className="border-t border-[#2a2e39]/60">
                  <td className="py-1.5 pr-1 text-gray-200 truncate max-w-[220px]">{STEP_TITLE[s.stepId] ?? s.stepId}</td>
                  <td className="py-1.5 font-mono text-gray-300">{num(s.viewed)}</td>
                  <td className={`py-1.5 font-mono ${s.closedHere > 0 ? 'text-amber-400' : 'text-gray-500'}`}>{num(s.closedHere)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

export function HugoTourAnalytics({ api }: { api: Api }) {
  const [tours, setTours] = useState<TourSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(() => {
    api('/hugo-tour-analytics').then((d) => setTours(d.tours)).catch((e) => setError(e.message));
  }, [api]);

  useEffect(() => { load(); }, [load, tick]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <p className="flex items-center gap-1.5 text-[11px] text-gray-400">
          <Compass className="h-3.5 w-3.5" /> از رویدادهایی که خودِ تور هنگام شروع، هر قدم، و پایان ثبت می‌کند.
        </p>
        <button onClick={() => setTick((n) => n + 1)} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white cursor-pointer">
          <RefreshCw className="h-3 w-3" /> تازه‌سازی
        </button>
      </div>

      {error ? (
        <p className="text-[11px] text-red-400 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> {error}</p>
      ) : !tours ? (
        <p className="text-[11px] text-gray-400 py-8 text-center">در حال بارگذاری…</p>
      ) : (
        tours.map((t) => <TourCard key={t.tourId} summary={t} />)
      )}
    </div>
  );
}
