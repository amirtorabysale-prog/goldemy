/**
 * Goldemy — تصویر و جای خالیِ سؤالِ آزمون
 *
 * ⚠️ **چارتِ سؤال SVG ِ DOM است، نه lightweight-charts.** سؤالِ آزمون فقط
 * نگاه کردن می‌خواهد — نه زوم، نه اسکرول — و کشیدنِ یک نمونه‌ی کاملِ کتابخانه‌ی
 * چارت برای هر سؤال یعنی ۵۸ kB و یک بوم که با جابه‌جایی بین سؤال‌ها ساخته و
 * نابود می‌شود. مزیتِ جانبی: متن‌ها HTML/SVG اند و دوجهته‌سازی دارند.
 *
 * ⚠️ ناحیه‌ی چارت فقط سبز، قرمز و خاکستری. علامتِ «این کندل» یک نوارِ خاکستریِ
 * پشتِ کندل است، نه دایره‌ی طلایی — طلایی با رنگِ کندل اشتباه گرفته می‌شود.
 */

import { useId } from 'react';
import { num } from '../lib/format';

export type QuizMediaData =
  | { kind: 'candles'; candles: number[][]; marks: number[]; level: number | null; caption: string }
  | { kind: 'image'; url: string; alt: string }
  | null
  | undefined;

export const BLANK = '____';

const W = 640;
const H = 240;
const PAD_T = 14;
const PAD_B = 14;
const AXIS = 58;

export function QuizMedia({ media, compact = false }: { media: QuizMediaData; compact?: boolean }) {
  if (!media) return null;
  if (media.kind === 'image') {
    return (
      <figure className="overflow-hidden rounded-xl border border-line bg-surface-chart">
        <img src={media.url} alt={media.alt || 'تصویرِ سؤال'} loading="lazy" className={`mx-auto w-full object-contain ${compact ? 'max-h-40' : 'max-h-72'}`} />
      </figure>
    );
  }
  return <CandleFigure media={media} compact={compact} />;
}

function CandleFigure({ media, compact }: { media: Extract<QuizMediaData, { kind: 'candles' }>; compact: boolean }) {
  const clip = useId();
  const rows = media.candles;
  const lows = rows.map((r) => r[3]);
  const highs = rows.map((r) => r[2]);
  let lo = Math.min(...lows, media.level ?? Infinity);
  let hi = Math.max(...highs, media.level ?? -Infinity);
  const padPrice = (hi - lo) * 0.06 || 1;
  lo -= padPrice; hi += padPrice;

  const plotW = W - AXIS;
  const step = plotW / rows.length;
  const bodyW = Math.max(1.5, Math.min(14, step * 0.62));
  const x = (i: number) => (i + 0.5) * step;
  const y = (p: number) => PAD_T + ((hi - p) / (hi - lo)) * (H - PAD_T - PAD_B);

  // سه خطِ راهنمای قیمت، روی عددهای گرد — عددِ ۴۳۵۷٫۲۳ روی محور فقط شلوغ می‌کند.
  const span = hi - lo;
  const unit = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((u) => span / u <= 4) ?? 1000;
  const ticks: number[] = [];
  for (let p = Math.ceil(lo / unit) * unit; p <= hi; p += unit) ticks.push(p);

  const marks = new Set(media.marks);

  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-surface-chart" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full select-none ${compact ? 'max-h-40' : ''}`} role="img"
        aria-label={`نمودارِ کندلی${media.caption ? ` — ${media.caption}` : ''}${marks.size ? '، با کندل‌های علامت‌خورده' : ''}`}>
        <defs><clipPath id={clip}><rect x="0" y="0" width={plotW} height={H} /></clipPath></defs>
        {ticks.map((p) => (
          <g key={p}>
            <line x1="0" x2={plotW} y1={y(p)} y2={y(p)} stroke="var(--color-line)" strokeWidth="1" />
            <text x={plotW + 8} y={y(p) + 4} fontSize="11" fill="var(--color-muted)" className="tnum">{num(p)}</text>
          </g>
        ))}
        <g clipPath={`url(#${clip})`}>
          {[...marks].map((i) => (
            <rect key={`m${i}`} x={x(i) - step / 2 - 1} y="0" width={step + 2} height={H} fill="var(--color-ink)" opacity="0.09" />
          ))}
          {media.level != null && (
            <line x1="0" x2={plotW} y1={y(media.level)} y2={y(media.level)} stroke="var(--color-ink-2)" strokeWidth="1.25" strokeDasharray="6 5" />
          )}
          {rows.map(([, open, high, low, close], i) => {
            const up = close >= open;
            const color = up ? 'var(--color-up)' : 'var(--color-down)';
            const top = y(Math.max(open, close));
            const bottom = y(Math.min(open, close));
            return (
              <g key={i}>
                <line x1={x(i)} x2={x(i)} y1={y(high)} y2={y(low)} stroke={color} strokeWidth="1.2" />
                <rect x={x(i) - bodyW / 2} y={top} width={bodyW} height={Math.max(1, bottom - top)} fill={color} />
              </g>
            );
          })}
          {[...marks].map((i) => (
            <path key={`a${i}`} d={`M ${x(i)} ${Math.min(H - 2, y(rows[i][3]) + 6)} l -5 8 h 10 z`} fill="var(--color-ink-2)" />
          ))}
        </g>
        {media.level != null && (
          <text x={plotW + 8} y={y(media.level) + 4} fontSize="11" fontWeight="700" fill="var(--color-ink)" className="tnum">{num(media.level, 2)}</text>
        )}
      </svg>
      {media.caption && <figcaption className="border-t border-line px-3 py-1.5 text-left text-[11px] text-muted">{media.caption}</figcaption>}
    </figure>
  );
}

/**
 * صورتِ سؤالِ جای خالی. گزینه‌ی انتخاب‌شده *داخلِ* جمله می‌نشیند تا کاربر کلِ
 * جمله را با پاسخش بخواند — همان کاری که ذهن در سؤالِ جای خالی می‌کند.
 */
export function BlankSentence({ text, fill, tone = 'info' }: { text: string; fill?: string | null; tone?: 'info' | 'brand' | 'alert' }) {
  const parts = text.split(BLANK);
  if (parts.length < 2) return <>{text}</>;
  const toneClass = tone === 'brand' ? 'border-brand text-brand' : tone === 'alert' ? 'border-alert text-alert' : 'border-info text-info';
  return (
    <>
      {parts[0]}
      <span className={`mx-1 inline-block min-w-[5rem] border-b-2 border-dashed px-1 text-center font-bold ${fill ? toneClass : 'border-line-loud text-transparent'}`}>
        {fill || ' '}
      </span>
      {parts.slice(1).join(BLANK)}
    </>
  );
}
