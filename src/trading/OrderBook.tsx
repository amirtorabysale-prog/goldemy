/**
 * Goldemy — دفتر سفارش
 *
 * عمق بازار سمت خرید و فروش. کلیک روی هر ردیف، قیمت را به فرم سفارش می‌برد.
 */

import { formatPrice, num } from '../lib/format';
import { signTone } from '../lib/tone';
import { FlashNumber } from '../ui/FlashNumber';
import type { OrderBook, MarketTick } from '../types';

/**
 * بلندترین پیشوندِ مشترکِ همه‌ی قیمت‌ها.
 *
 * قیمت‌های یک دفتر سفارش چند رقم اولشان یکی است (۷٬۱۶۹٬۵۵۰ و ۷٬۱۶۷٬۰۰۰).
 * آن رقم‌ها هر ردیف را طولانی می‌کنند بی‌آنکه چیزی بگویند. کم‌رنگ که بشوند،
 * چشم مستقیم می‌رود سراغ همان چند رقمی که واقعاً فرق دارد.
 *
 * ⚠️ مبنای مقایسه کلِ ستون است، نه ردیفِ قبلی. با ردیفِ قبلی، هر تیکِ بازار
 * مرزِ کم‌رنگی را جابه‌جا می‌کرد و ستون می‌لرزید.
 */
function sharedPrefix(values: string[]): string {
  if (values.length < 2) return '';
  // آخرین رقم همیشه پررنگ می‌ماند: اگر همه‌ی قیمت‌ها یکی باشند، کلِ ستون
  // کم‌رنگ می‌شد و دیگر عددی برای خواندن نمی‌ماند.
  const limit = values[0].length - 1;
  let end = 0;
  while (end < limit && values.every((v) => v[end] === values[0][end])) end++;
  // 🐛 مرز روی جداکننده‌ی هزارگان می‌نشیند، نه وسطِ یک گروهِ سه‌رقمی. نسخه‌ی قبل
  // «22,8» را کم‌رنگ و «96,900» را پررنگ می‌کرد — در یک نگاه «96,900» خوانده
  // می‌شد، که عددِ بی‌معنی‌ای است. حالا «22,» کم‌رنگ و «896,900» پررنگ.
  const cut = values[0].lastIndexOf(',', end - 1);
  return cut >= 0 ? values[0].slice(0, cut + 1) : '';
}

function Price({ value, dim }: { value: string; dim: string }) {
  return (
    <span className="relative z-10 tnum">
      {dim && <span className="text-muted/60">{dim}</span>}
      {value.slice(dim.length)}
    </span>
  );
}

export function OrderBookPanel({ orderBook, tick, onPriceSelect, compact = false }: {
  orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void;
  /** نسخه‌ی فشرده برای موبایل: چند سطح اول، بدون ارتفاع ثابت. */
  compact?: boolean;
}) {
  const depth = compact ? 5 : Infinity;
  const asks = [...(orderBook?.asks || [])].slice(0, depth).reverse();
  const bids = (orderBook?.bids || []).slice(0, depth);
  const rows = [...asks, ...bids];

  // ⚠️ مقیاسِ نوار عمق از بیشترین حجمِ همین ستون می‌آید، نه از یک عددِ ثابت.
  // پیش‌تر `حجم / 50` بود در حالی که کمترین حجمِ تولیدشده خودش ۵۰ است — یعنی
  // نوارِ *هر* ردیف صددرصد پر بود و کل نمودار عمق هیچ اطلاعاتی نداشت.
  // مبنا مشترک است تا دو سمت با هم قابل مقایسه بمانند.
  const maxVolume = rows.reduce((m, r) => Math.max(m, Number(r?.volume ?? 0)), 0) || 1;
  const dim = sharedPrefix(rows.map((r) => formatPrice(Number(r?.price ?? 0))));

  const bestAsk = Number(orderBook?.asks?.[0]?.price ?? 0);
  const bestBid = Number(orderBook?.bids?.[0]?.price ?? 0);
  const spread = bestAsk > 0 && bestBid > 0 ? bestAsk - bestBid : null;

  // هدف لمسی روی موبایل باید ۴۴ پیکسل باشد؛ روی دسکتاپ چگالی مهم‌تر است.
  const rowPad = compact ? 'py-3' : 'py-1.5';

  // ⚠️ `change` را سرور نمی‌فرستد؛ کلاینت از اختلاف دو تیک می‌سازدش. پیش از
  // اولین اختلاف undefined است و `undefined >= 0` هم false — یعنی قیمت با
  // فلشِ قرمز نشان داده می‌شد بی‌آنکه اصلاً پایین آمده باشد.
  const move = Number.isFinite(tick?.change) ? Number(tick.change) : null;

  // ⚠️ این ارقام با Math.random ساخته می‌شوند و عمق واقعی بازار نیستند.
  // تا وقتی از سفارش‌های واقعی کاربران ساخته نشده، کاربر باید بداند.
  const simulatedChip = (
    <span className="text-caption font-normal text-muted border border-line rounded px-1 py-0.5">شبیه‌سازی</span>
  );
  const moveTone = signTone(move, { flat: 'text-ink' });

  const row = (side: 'ask' | 'bid') => (e: { price: number; volume: number }, i: number) => {
    const amt = Number(e.volume ?? 0); const prc = Number(e.price ?? 0);
    return (
      <button
        key={`${side}-${i}`} type="button" onClick={() => onPriceSelect(prc)}
        aria-label={`${side === 'ask' ? 'فروش' : 'خرید'} ${num(amt, 1)} گرم روی ${formatPrice(prc)} تومان`}
        className={`w-full flex justify-between items-center ${rowPad} px-2 rounded hover:bg-white/5 cursor-pointer relative group focus-visible:outline-2 focus-visible:outline-brand`}
      >
        <span
          aria-hidden="true"
          // عرضِ نوار با هر تیک *می‌لغزد*، نمی‌پرد — مثلِ عمقِ بازارِ صرافی‌ها.
          className={`absolute inset-y-0 right-0 rounded transition-[width] duration-500 ease-out motion-reduce:transition-none ${side === 'ask' ? 'bg-down/15' : 'bg-up/15'}`}
          style={{ width: `${Math.max(2, (amt / maxVolume) * 100)}%` }}
        />
        <span className={`relative z-10 font-bold tnum ${side === 'ask' ? 'text-down-text' : 'text-up'}`}>{num(amt, 1)}</span>
        <Price value={formatPrice(prc)} dim={dim} />
      </button>
    );
  };

  return (
    <div className={`bg-surface-raised border border-line rounded-xl overflow-hidden flex flex-col ${compact ? '' : 'h-[500px] sm:h-[550px]'}`}>
      {/* در حالت فشرده، دکمه‌ی جمع‌شونده‌ی بالای کارت خودش عنوان را می‌گوید؛
          تکرارش دو سرتیترِ پشت سر هم می‌ساخت. */}
      {!compact && (
        <div className="border-b border-line px-3 py-2.5 flex justify-between items-center bg-surface/50">
          <span className="text-caption font-bold text-muted flex items-center gap-1.5 whitespace-nowrap">
            دفتر سفارش
            {simulatedChip}
          </span>
        </div>
      )}

      {/* بدون این سطر، دو ستونِ عدد هیچ برچسبی ندارند و باید حدس زده شوند. */}
      <div className="flex justify-between items-center px-3.5 py-1.5 text-caption text-muted border-b border-line/60">
        <span className="flex items-center gap-1.5">گرم{compact && simulatedChip}</span>
        <span>قیمت · تومان</span>
      </div>

      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px] font-mono">
        {asks.map(row('ask'))}
        <div className="text-center py-2 border-y border-line my-1 bg-surface">
          {/* جهتِ آخرین حرکت اینجا نشان داده می‌شود، نه در سرتیترِ کارت: ستون
              حدود ۱۸۰ پیکسل عرض دارد و عددِ دوم، عنوان را دو خط می‌کرد. */}
          <span className={`font-bold text-sm tnum ${moveTone}`}>
            {move != null && move !== 0 && <span aria-hidden="true">{move > 0 ? '▲' : '▼'} </span>}
            <FlashNumber value={tick.price} format={formatPrice} />
          </span>
          {/* فاصله‌ی بهترین خرید تا بهترین فروش — هزینه‌ی واقعی ورود و خروج. */}
          {spread != null && (
            <span className="block text-caption text-muted tnum">
              اسپرد {formatPrice(spread)} <span className="text-muted">تومان</span>
            </span>
          )}
        </div>
        {bids.map(row('bid'))}
      </div>
    </div>
  );
}
