/**
 * Goldemy — نوارِ قیمتِ زنده‌ی صفحه‌ی فرود
 *
 * همان نوارِ متحرکِ بالای بایننس و بینگ‌ایکس: قبل از اینکه بازدیدکننده حتی
 * یک کلمه بخواند، می‌بیند که این‌جا بازارِ *واقعی* جریان دارد. ادعای «قیمت
 * واقعی» ِ صفحه‌ی فرود با این نوار نشان داده می‌شود، نه گفته.
 *
 * ⚠️ از `/api/market-data` می‌خواند (عمومی، بدونِ ورود) و هر ۱۵ ثانیه تازه
 * می‌شود — نه وب‌سوکت. بازدیدکننده‌ی صفحه‌ی فرود هنوز کاربر نیست و یک اتصالِ
 * دائمی به‌ازای هر بازدید، روی سرور هزینه دارد بی‌آنکه چیزی اضافه کند.
 *
 * ⚠️ اگر داده نیامد، نوار **اصلاً نشان داده نمی‌شود** — نه «---» ِ متحرک. نوارِ
 * قیمتِ خالی بدتر از نبودنش است: دقیقاً عکسِ ادعایش را می‌گوید.
 *
 * ⚠️ حرکت با CSS است و با prefers-reduced-motion متوقف می‌شود (در آن حالت
 * آیتم‌ها ثابت و پیچیده کنارِ هم می‌نشینند). با هاور هم می‌ایستد تا بشود خواندش.
 */

import { useEffect, useState } from 'react';

import { formatChange, formatPrice, num } from '../lib/format';
import { signTone } from '../lib/tone';
import { FlashNumber } from '../ui/FlashNumber';
import type { MarketTick } from '../types';

const REFRESH_MS = 15_000;

export function PriceTape() {
  const [tick, setTick] = useState<MarketTick | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => fetch('/api/market-data')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (alive && data?.tick && Number.isFinite(data.tick.price)) setTick(data.tick); })
      .catch(() => {});
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!tick) return null;

  const open = tick.marketOpen !== false;
  const items = (
    <>
      <span className="price-tape-item">
        <span className={`price-tape-dot ${open ? 'is-live' : ''}`} aria-hidden="true" />
        <span className="text-muted">{open ? 'بازار باز' : tick.marketStatus === 'DAILY_BREAK' ? 'وقفه‌ی روزانه' : 'بازار جهانی بسته'}</span>
      </span>
      <span className="price-tape-item">
        <span className="text-muted">هر گرم 18 عیار</span>
        <FlashNumber value={tick.price} format={formatPrice} className="font-mono font-bold text-ink" />
        <span className="text-muted">تومان</span>
        <span className={`font-mono tnum ${signTone(tick.change24h, { flat: 'text-muted' })}`} dir="ltr">{formatChange(tick.change24h ?? 0, 2)}٪</span>
      </span>
      <span className="price-tape-item">
        <span className="text-muted">مظنه</span>
        <FlashNumber value={tick.maznePrice} format={formatPrice} className="font-mono text-ink-2" />
      </span>
      {tick.globalGoldSpot != null && (
        <span className="price-tape-item">
          <span className="text-muted">انس جهانی</span>
          <span className="font-mono tnum text-ink-2" dir="ltr">${num(tick.globalGoldSpot, 2)}</span>
        </span>
      )}
      {tick.usdIrtPrice != null && (
        <span className="price-tape-item">
          <span className="text-muted">دلار</span>
          <FlashNumber value={tick.usdIrtPrice} format={formatPrice} className="font-mono text-ink-2" />
        </span>
      )}
    </>
  );

  return (
    <div className="price-tape" role="region" aria-label="قیمت لحظه‌ای بازار طلا">
      {/* دو نسخه‌ی پشتِ‌سرِهم: وقتی اولی کامل رد شد، دومی دقیقاً جایش است و
          حلقه بی‌درز بسته می‌شود. نسخه‌ی دوم برای صفحه‌خوان پنهان است. */}
      <div className="price-tape-track">
        <div className="price-tape-group">{items}</div>
        <div className="price-tape-group" aria-hidden="true">{items}</div>
      </div>
    </div>
  );
}
