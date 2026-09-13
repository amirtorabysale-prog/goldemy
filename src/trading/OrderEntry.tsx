/**
 * Goldemy — فرم ثبت سفارش
 *
 * ⚠️ هیچ عدد مالی‌ای اینجا تصمیم‌گیر نیست. اعتبارسنجی سمت کلاینت فقط برای
 * بازخورد سریع است؛ قیمت اجرا، کفایت موجودی و وجه تضمین همه سمت سرور دوباره
 * بررسی می‌شوند (server/services/portfolio.js).
 */

import { useState, useEffect } from 'react';

import {
  Shield,
} from 'lucide-react';

import type { OrderType } from '../types';
import type { ChartPreview } from '../chart/MazneChart';
import { priceAtPercent } from './tpSl';
import { formatGram, formatPercent, formatPrice, num } from '../lib/format';
import { useHugo } from '../hugo/HugoProvider';

/** سقفِ مقیاسِ نوار ریسک، برحسب درصدِ سرمایه. */
const RISK_SCALE = 5;
/** از این درصد به بالا، نوار ریسک هشدار می‌شود. */
const RISK_HOT_AT = 3;

const PROFIT_PRESETS = [1, 2, 3, 5];
const LOSS_PRESETS = [0.5, 1, 2, 3];

/**
 * چک‌این احساسی — اختیاری، یک تاچ. هدف این نیست که همه‌جا پرش کنیم؛ هدف این
 * است که بعد از چند ده معامله، هوگو بتواند نشانت بدهد کدام حالت‌ها به ضرر
 * ختم می‌شوند (Trade DNA → «احساس و نتیجه»، server/services/emotionInsight.js).
 */
const EMOTION_OPTIONS: { value: number; emoji: string; label: string }[] = [
  { value: 1, emoji: '😌', label: 'آروم و مطمئن' },
  { value: 2, emoji: '🙂', label: 'نسبتاً آروم' },
  { value: 3, emoji: '😐', label: 'خنثی' },
  { value: 4, emoji: '😟', label: 'کمی مضطرب یا هیجانی' },
  { value: 5, emoji: '😰', label: 'خیلی مضطرب یا هیجانی' },
];

export function OrderEntry({ currentPrice, rialBalance, goldBalance, onPlaceOrder, selectedPrice, breaches, planHeader, onPreviewChange, openTpSlSignal }: {
  currentPrice: number; rialBalance: number; goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, limitPrice?: number, takeProfit?: number, stopLoss?: number, leverage?: number, emotion?: number) => void;
  selectedPrice: number | null;
  /** دلایلی که این سفارش پیمان امروز را می‌شکند. خالی یعنی مشکلی نیست. */
  breaches: { BUY: string[]; SELL: string[] } | null;
  /** نوار پیمان روز — داخل ناحیه‌ی اسکرول‌شونده‌ی کارت رندر می‌شود. */
  planHeader?: React.ReactNode;
  /** با هر تغییرِ حد سود/ضرر، چارت باید همان‌جا پیش‌نمایشش را نشان بدهد. */
  onPreviewChange?: (preview: ChartPreview | null) => void;
  /** با هر افزایش (نه مقدارش)، بخشِ حد سود/ضرر را باز می‌کند — تورِ راهنما برای رسیدن به قدمِ «حد ضرر» از این استفاده می‌کند. */
  openTpSlSignal?: number;
}) {
  const hugo = useHugo();
  const safeCurrentPrice = Number(currentPrice || 1);
  const [orderSide, setOrderSide] = useState<OrderType>('BUY');
  const [orderMode, setOrderMode] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amount, setAmount] = useState('');
  const [limitPrice, setLimitPrice] = useState(safeCurrentPrice.toString());
  const [showTpSl, setShowTpSl] = useState(false);
  const [takeProfitPercent, setTakeProfitPercent] = useState('');
  const [stopLossPercent, setStopLossPercent] = useState('');
  const [leverage, setLeverage] = useState(1);
  const [emotion, setEmotion] = useState<number | null>(null);
  const [confirmLeverage, setConfirmLeverage] = useState(false);
  const [confirmBreach, setConfirmBreach] = useState(false);

  useEffect(() => { if (orderMode === 'MARKET') setLimitPrice(safeCurrentPrice.toString()); }, [safeCurrentPrice, orderMode]);
  useEffect(() => { if (selectedPrice) { setLimitPrice(selectedPrice.toString()); setOrderMode('LIMIT'); } }, [selectedPrice]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (openTpSlSignal) setShowTpSl(true); }, [openTpSlSignal]);

  // با اهرم، همان موجودی چند برابر پوزیشن باز می‌کند — چون فقط وجه تضمین قفل می‌شود.
  const maxBuy = Math.floor(Number(rialBalance || 0) * leverage / safeCurrentPrice * 10) / 10;
  // فروش تعهدی به موجودی طلا نیاز ندارد؛ سقفش هم همان سقف وجه تضمین است.
  const maxSell = leverage > 1 ? maxBuy : Number(goldBalance || 0);

  const orderAmount = parseFloat(amount) || 0;
  const notional = orderAmount * (parseInt(limitPrice) || safeCurrentPrice);
  const margin = leverage > 1 ? Math.round(notional / leverage) : 0;
  // همان فرمول سرور: ورود × (۱ ∓ ۰٫۹ ÷ اهرم). اینجا فقط برای پیش‌نمایش است.
  const liqPrice = leverage > 1
    ? Math.round(safeCurrentPrice * (orderSide === 'BUY' ? 1 - 0.9 / leverage : 1 + 0.9 / leverage))
    : null;
  // سفارش بازار و سفارش «با سقف قیمت» هر دو همین حالا با قیمت بازار اجرا می‌شوند؛
  // پس مبنای درصدها قیمت زنده است، نه عددِ نگهبانِ سفارش شرطی.
  const tpPercent = parseFloat(takeProfitPercent);
  const slPercent = parseFloat(stopLossPercent);
  const calculatedTakeProfit = priceAtPercent(safeCurrentPrice, tpPercent, orderSide, 'profit');
  const calculatedStopLoss = priceAtPercent(safeCurrentPrice, slPercent, orderSide, 'loss');

  // مبلغِ ریسک و سودِ احتمالی — روی همان مقدارِ گرمی که کاربر همین حالا وارد کرده.
  const previewAmount = orderAmount > 0 ? orderAmount : 1;
  const riskAmount = calculatedStopLoss != null ? Math.abs(safeCurrentPrice - calculatedStopLoss) * previewAmount : null;
  const rewardAmount = calculatedTakeProfit != null ? Math.abs(calculatedTakeProfit - safeCurrentPrice) * previewAmount : null;
  const riskReward = riskAmount && rewardAmount ? rewardAmount / riskAmount : null;

  // ⚠️ مخرج «سرمایه» است، نه «ارزش معامله». درصدِ ریسک نسبت به ارزش معامله
  // همیشه همان درصد حد ضرر است و هیچ چیز تازه‌ای نمی‌گوید؛ چیزی که معامله‌گر
  // باید ببیند این است که این یک معامله چند درصد از کل سرمایه‌اش را می‌برد.
  // آستانه‌ها قرارداد رایج مدیریت سرمایه‌اند: تا 1٪ سالم، تا 3٪ قابل دفاع.
  const capital = Number(rialBalance || 0);
  const riskShare = riskAmount != null && capital > 0 ? (riskAmount / capital) * 100 : null;
  const riskHot = riskShare != null && riskShare > RISK_HOT_AT;

  // چارت باید همان لحظه‌ای که کاربر درصد را عوض می‌کند، ناحیه‌ی ریسک/ریوارد را نشان بدهد.
  useEffect(() => {
    if (!onPreviewChange) return;
    if (!showTpSl || (calculatedStopLoss == null && calculatedTakeProfit == null)) {
      onPreviewChange(null);
      return;
    }
    onPreviewChange({
      side: orderSide, entry: safeCurrentPrice,
      stopLoss: calculatedStopLoss ?? null, takeProfit: calculatedTakeProfit ?? null,
      riskAmount, rewardAmount,
    });
  }, [onPreviewChange, showTpSl, orderSide, safeCurrentPrice, calculatedStopLoss, calculatedTakeProfit, riskAmount, rewardAmount]);
  // با جدا شدن از صفحه (تعویض تب موبایل، خروج از ترمینال)، پیش‌نمایش هم باید پاک شود.
  useEffect(() => () => onPreviewChange?.(null), [onPreviewChange]);

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    // در حالت بازار هیچ قیمتی فرستاده نمی‌شود — سرور با قیمت اوراکل اجرا می‌کند.
    // در حالت شرطی، عدد کاربر فقط «بدترین قیمت قابل قبول» است، نه قیمت اجرا.
    const guard = orderMode === 'LIMIT' ? parseInt(limitPrice) : undefined;
    if (orderMode === 'LIMIT' && (!guard || guard <= 0)) return;
    const tp = showTpSl ? calculatedTakeProfit : undefined;
    const sl = showTpSl ? calculatedStopLoss : undefined;
    onPlaceOrder(orderSide, amt, guard, tp, sl, leverage, emotion ?? undefined);
    setAmount(''); setTakeProfitPercent(''); setStopLossPercent(''); setEmotion(null);
    setConfirmLeverage(false);
    setConfirmBreach(false);
  };

  const activeBreaches = breaches?.[orderSide] ?? [];

  const execute = () => {
    // ⚠️ ترمز پیمان *پیش از* هشدار اهرم می‌آید. اگر کاربر امروز گفته معامله
    // نمی‌کند یا به سقفش رسیده، بحث اهرم اصلاً موضوعیت ندارد.
    //
    // برخلاف هشدار اهرم، این هشدار هر بار تکرار می‌شود و «به خاطر بسپار» ندارد:
    // پیمان هر روز از نو بسته می‌شود، پس اجازه‌ی دیروز به امروز نمی‌رسد.
    if (activeBreaches.length > 0 && !confirmBreach) {
      setConfirmBreach(true);
      return;
    }
    // اولین معامله‌ی اهرمی باید یک‌بار آگاهانه تأیید شود. بعد از آن دیگر سر راه
    // کاربر نمی‌ایستد — هشداری که هر بار تکرار شود، خوانده نمی‌شود.
    if (leverage > 1 && !confirmLeverage && localStorage.getItem('goldemy_leverage_ack') !== '1') {
      setConfirmLeverage(true);
      return;
    }
    submit();
  };

  // ⚠️ این کارت ارتفاع ثابت ندارد و نباید بگیرد — نه اینجا، نه از ستونِ
  // والدش در Terminal.tsx. با ارتفاع ثابت، بخش میانی اسکرول داخلی می‌گرفت
  // و یک فرم سفارش هیچ‌وقت نباید اسکرول داشته باشد: کاربر نمی‌بیند
  // پایین‌تر چه چیزی هست و دکمه‌ی ثبت را گم می‌کند.
  return (
    <div className="bg-surface-raised border border-line rounded-xl flex flex-col overflow-hidden select-none">
      <div data-tour="terminal-order-type" className="flex border-b border-line bg-surface/50">
        <button onClick={() => setOrderMode('MARKET')} className={`flex-1 py-3 text-[12px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'MARKET' ? 'text-brand border-brand bg-white/5' : 'text-muted border-transparent hover:text-ink'}`}>بازار</button>
        <button onClick={() => setOrderMode('LIMIT')} className={`flex-1 py-3 text-[12px] font-bold border-b-2 transition-all cursor-pointer ${orderMode === 'LIMIT' ? 'text-brand border-brand bg-white/5' : 'text-muted border-transparent hover:text-ink'}`}>با سقف قیمت</button>
      </div>

      <div data-tour="terminal-buy-sell" className="flex p-3 gap-2">
        {/* ⚠️ تب انتخابِ سمت *پرشده* نیست — فقط متن و زیرخط رنگ می‌گیرند.
            پیش‌تر تب «خرید» و دکمه‌ی «خرید طلا» هر دو سبزِ پرشده بودند: یک
            رنگ برای دو معنی، و چشم فرق «کدام سمت را انتخاب کرده‌ام» را از
            «دکمه‌ی اجرا کجاست» تشخیص نمی‌داد. حالا فقط دکمه‌ی اجرا پر است. */}
        <button
          onClick={() => setOrderSide('BUY')}
          aria-pressed={orderSide === 'BUY'}
          className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer border-b-2 ${
            orderSide === 'BUY' ? 'bg-up/10 text-up border-up' : 'bg-surface text-muted border-transparent hover:text-ink-2'
          }`}
        >
          خرید
        </button>
        <button
          onClick={() => setOrderSide('SELL')}
          aria-pressed={orderSide === 'SELL'}
          className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer border-b-2 ${
            orderSide === 'SELL' ? 'bg-down/10 text-down-text border-down' : 'bg-surface text-muted border-transparent hover:text-ink-2'
          }`}
        >
          فروش
        </button>
      </div>

      {/* 🐛 اینجا نه flex-1 دارد نه overflow-y-auto — هر دو عمداً حذف شدند.
          با ارتفاع ثابت، این بخش اسکرول داخلی می‌گرفت و کاربر نمی‌دید پایین‌تر
          چه چیزی هست؛ قبل‌تر از آن هم که اسکرول نبود، پاورقی — که دکمه‌ی خرید
          داخلش است — از کادر بیرون می‌زد و overflow-hidden می‌بریدش. حالا کارت
          به اندازه‌ی محتوا رشد می‌کند و هیچ‌کدام پیش نمی‌آید. */}
      <div className="px-3 space-y-3">
        {planHeader}
        {/* نقدی یا تعهدی — تفاوتشان اینجا با یک جمله توضیح داده می‌شود، نه در یک
            صفحه‌ی راهنمای جدا که کسی نمی‌خواندش. */}
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={() => setLeverage(1)} className={`py-2 rounded-lg text-[12px] font-bold border transition-all cursor-pointer ${leverage === 1 ? 'bg-brand/10 border-brand/50 text-brand' : 'bg-surface border-line text-muted hover:text-ink'}`}>نقدی</button>
          <button onClick={() => setLeverage(5)} className={`py-2 rounded-lg text-[12px] font-bold border transition-all cursor-pointer ${leverage === 5 ? 'bg-ai/10 border-ai/50 text-ai-text' : 'bg-surface border-line text-muted hover:text-ink'}`}>تعهدی · اهرم 5</button>
        </div>
        <p className="text-caption text-muted px-1 -mt-1">
          {leverage === 1
            ? 'طلا واقعاً خریده می‌شود؛ بیشتر از چیزی که گذاشتی ضرر نمی‌کنی.'
            : 'طلا جابه‌جا نمی‌شود؛ فقط وجه تضمین قفل می‌شود. سود و ضرر هر دو 5 برابر.'}
        </p>

        <div className={`border rounded-xl flex items-center px-3 py-3 transition-colors ${orderMode === 'MARKET' ? 'bg-surface/50 border-line/50' : 'bg-surface border-line focus-within:border-brand/50'}`}>
          <span className="text-muted text-[12px] w-16">{orderMode === 'MARKET' ? 'قیمت' : (orderSide === 'BUY' ? 'حداکثر' : 'حداقل')}</span>
          {orderMode === 'MARKET' ? (
            <div className="flex-1 text-muted text-xs font-mono text-left">~ قیمت بازار</div>
          ) : (
            <input type="number" lang="en" dir="ltr" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} className="flex-1 w-full bg-transparent text-ink text-sm font-mono text-left outline-none placeholder:text-muted" />
          )}
        </div>

        {orderMode === 'LIMIT' && (
          <p className="text-[12px] text-muted leading-relaxed -mt-2 px-1">
            سفارش همین حالا با قیمت بازار اجرا می‌شود، اما فقط اگر قیمت از عدد بالا
            {orderSide === 'BUY' ? ' بیشتر نباشد' : ' کمتر نباشد'}. سفارش معلق (باقی‌ماندن در صف) هنوز اضافه نشده است.
          </p>
        )}

        {/* موجودی اینجاست نه بالای فرم: عددی است که فقط موقع نوشتن «مقدار»
            به درد می‌خورد، و کادرِ جدا برایش ۴۰ پیکسل می‌گرفت. */}
        <div className="flex justify-between items-baseline px-1 text-caption text-muted">
          <span>موجودی مجاز</span>
          <span className="font-mono text-ink-2 tnum">{orderSide === 'BUY' || leverage > 1 ? `${formatPrice(rialBalance||0)} تومان` : `${formatGram(goldBalance||0)} گرم`}</span>
        </div>

        <div data-tour="terminal-amount" className="bg-surface border border-line rounded-xl flex items-center px-3 py-3 focus-within:border-brand/50 transition-colors -mt-1">
          <span className="text-muted text-[12px] w-16">مقدار</span>
          <input type="number" lang="en" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.0" className="flex-1 w-full bg-transparent text-ink text-sm font-mono text-left outline-none placeholder:text-muted" step="0.1" min="0.1" />
          <span className="text-muted text-[12px] mr-2">گرم</span>
        </div>

        <div className="flex gap-1.5">
          {[25, 50, 75, 100].map(p => (
            /* ⚠️ toFixed اینجا عمدی است و نباید به ماژول قالب‌بندی برود: خروجی
               این خط مقدارِ داخل ورودی است، نه متنِ نمایشی. با جداکننده‌ی
               هزارگان، parseFloat دیگر نمی‌تواند بخواندش. */
            <button key={p} onClick={() => setAmount(orderSide === 'BUY' ? ((maxBuy * p) / 100).toFixed(1) : ((maxSell * p) / 100).toFixed(1))} className="flex-1 bg-surface hover:bg-line border border-line rounded-lg py-1.5 text-[12px] text-muted hover:text-ink transition-colors cursor-pointer">{p}%</button>
          ))}
        </div>

        {/* ⚠️ برچسب پیش‌تر می‌گفت «(اختیاری)» — دقیقاً برخلاف چیزی که محصول
            آموزش می‌دهد. هوگو بابت نبودِ حد ضرر تذکر می‌دهد و امتیاز دقت
            برایش نمره کم می‌کند، ولی خودِ فرم می‌گفت مهم نیست.
            بازِ پیش‌فرض هم راه‌حل نبود: آن پنل ۳۴۹ پیکسل است و برای کسی که
            استفاده نمی‌کند، کل فرم را بلند می‌کند.
            «چرا»یش هم اینجا نوشته نمی‌شود: نوار ریسکِ پایین، چسبیده به دکمه‌ی
            ثبت، همان حرف را در لحظه‌ی تصمیم می‌زند. دو بار گفتنش نویز است. */}
        <button
          onClick={() => setShowTpSl(v => !v)}
          aria-expanded={showTpSl}
          className={`w-full rounded-lg border px-3 py-2 transition-colors cursor-pointer text-right ${
            showTpSl
              ? 'border-line bg-surface text-muted hover:text-ink-2'
              : 'border-brand/30 bg-brand/5 text-brand hover:bg-brand/10'
          }`}
        >
          <span className="block text-caption font-bold">
            {showTpSl ? 'پنهان کردن حد سود و ضرر' : 'حد سود و ضرر بگذار'}
          </span>
        </button>
        {showTpSl && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-surface/70 border border-line/60 px-3 py-2 text-[12px]">
              <span className="text-muted">قیمت پایه (الان)</span>
              <span className="font-mono text-ink">{formatPrice(safeCurrentPrice)}</span>
            </div>

            <div className="space-y-1.5">
              <div className="bg-surface border border-line rounded-xl flex items-center px-3 py-2.5 focus-within:border-up/50 transition-colors">
                <span className="text-up text-[12px] w-16">حد سود</span>
                <input type="number" lang="en" dir="ltr" value={takeProfitPercent} onChange={(e) => setTakeProfitPercent(e.target.value)} placeholder="درصد" min="0.1" step="0.1" className="flex-1 min-w-0 bg-transparent text-ink text-sm font-mono text-left outline-none placeholder:text-muted" />
                <span className="text-muted text-[12px] mr-2">٪</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PROFIT_PRESETS.map((p) => (
                  <button key={p} type="button" onClick={() => setTakeProfitPercent(String(p))} className={`rounded-lg border py-1.5 text-[12px] transition-colors cursor-pointer ${takeProfitPercent === String(p) ? 'border-up/60 bg-up/15 text-up' : 'border-line bg-surface text-muted hover:text-ink'}`}>+{p}٪</button>
                ))}
              </div>
              {calculatedTakeProfit && <p className="text-[12px] text-up px-1">قیمت خروج: <span className="font-mono">{formatPrice(calculatedTakeProfit)}</span></p>}
            </div>

            <div data-tour="terminal-stop-loss" className="space-y-1.5">
              <div className="bg-surface border border-line rounded-xl flex items-center px-3 py-2.5 focus-within:border-down/50 transition-colors">
                <span className="text-down-text text-[12px] w-16">حد ضرر</span>
                <input type="number" lang="en" dir="ltr" value={stopLossPercent} onChange={(e) => setStopLossPercent(e.target.value)} placeholder="درصد" min="0.1" step="0.1" className="flex-1 min-w-0 bg-transparent text-ink text-sm font-mono text-left outline-none placeholder:text-muted" />
                <span className="text-muted text-[12px] mr-2">٪</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {LOSS_PRESETS.map((p) => (
                  <button key={p} type="button" onClick={() => setStopLossPercent(String(p))} className={`rounded-lg border py-1.5 text-[12px] transition-colors cursor-pointer ${stopLossPercent === String(p) ? 'border-down/60 bg-down/15 text-down-text' : 'border-line bg-surface text-muted hover:text-ink'}`}>−{p}٪</button>
                ))}
              </div>
              {calculatedStopLoss && <p className="text-[12px] text-down-text px-1">قیمت خروج: <span className="font-mono">{formatPrice(calculatedStopLoss)}</span></p>}
            </div>

            {/* ⚠️ دو ستون، نه سه. این پنل روی دسکتاپ حدود ۲۰۰ پیکسل عرض
                دارد و «ریسک به ریوارد» در یک‌سومِ آن دو خط می‌شکست. */}
            {(riskAmount != null || rewardAmount != null) && (
              <div className="grid grid-cols-2 gap-x-2 gap-y-2 rounded-xl bg-surface border border-line p-2.5 text-caption text-muted">
                <span className="flex flex-col gap-0.5">ریسک<b className="font-mono text-caption text-down-text tnum">{riskAmount != null ? formatPrice(riskAmount) : '—'}</b></span>
                <span className="flex flex-col gap-0.5">سود احتمالی<b className="font-mono text-caption text-up tnum">{rewardAmount != null ? formatPrice(rewardAmount) : '—'}</b></span>
                <span className="col-span-2 flex items-baseline justify-between gap-2 border-t border-line pt-2">ریسک به ریوارد<b className="font-mono text-caption text-brand tnum">{riskReward != null ? `1 : ${num(riskReward, 2)}` : '—'}</b></span>
              </div>
            )}

            <p className="text-caption text-muted px-1">
              درصدها از قیمت زنده حساب می‌شوند و محدوده‌شان روی چارت دیده می‌شود.
              با رسیدن قیمت به سطح، پوزیشن حتی اگر آفلاین باشی تسویه می‌شود.
            </p>
          </div>
        )}
      </div>

      {/* shrink-0: پاورقی هیچ‌وقت نباید برای جا باز کردن به بقیه، خودش جمع شود */}
      <div className="shrink-0 p-4 bg-surface/80 border-t border-line">
        {/* ⚠️ برچسب بالای عدد است، نه کنارش. کنارِ هم، «۲۸٬۶۷۸٬۲۰۰ تومان»
            به‌علاوه‌ی برچسب از ۱۶۸ پیکسلِ داخل ستون بیشتر می‌شد و truncate
            دقیقاً واحد را می‌برید — عددی بدون واحد. */}
        <div className="mb-1">
          <div className="text-caption text-muted">ارزش معامله</div>
          <div className="text-ink font-mono font-bold text-sm tnum">
            {formatPrice(notional)} <span className="text-caption font-normal text-muted">تومان</span>
          </div>
        </div>

        {/* در حالت تعهدی، عددی که واقعاً از جیب کاربر می‌رود وجه تضمین است، نه
            ارزش پوزیشن. اگر این را نبیند، فکر می‌کند دارد ۹۰ میلیون خرج می‌کند. */}
        {leverage > 1 && (
          <div className="grid grid-cols-2 gap-2 mb-3 pt-1">
            <div>
              <div className="text-caption text-ai-text" title="این مبلغ قفل می‌شود و با بستن پوزیشن آزاد می‌گردد">وجه تضمین</div>
              <div className="text-ai-text font-mono font-bold text-caption tnum">{formatPrice(margin)}</div>
            </div>
            <div>
              <div className="text-caption text-muted">قیمت انحلال</div>
              <div className="text-down-text/90 font-mono text-caption tnum">{liqPrice != null ? formatPrice(liqPrice) : '—'}</div>
            </div>
            <p className="col-span-2 text-caption text-muted">هر دو عدد به تومان است.</p>
          </div>
        )}
        {leverage === 1 && <div className="mb-3" />}

        {/* نوار ریسک — همیشه دیده می‌شود، نه فقط وقتی پنل حد سود/ضرر باز است.
            کل حرف محصول همین یک عدد است: این معامله چند درصد از سرمایه را
            می‌برد. جای درستش هم اینجاست، چسبیده به دکمه‌ی ثبت. */}
        {orderAmount > 0 && (
          riskShare != null ? (
            <div className="mb-3 space-y-1.5">
              <div>
                <div className="text-caption text-muted">ریسک این معامله</div>
                <div className={`font-mono text-sm font-bold tnum ${riskHot ? 'text-alert' : 'text-ink-2'}`}>
                  {formatPercent(riskShare, 1)}{' '}
                  <span className="text-caption font-normal text-muted">از سرمایه</span>
                </div>
              </div>
              {/* ⚠️ مقیاس نوار ۰ تا ۵ درصد است، نه ۰ تا ۱۰۰. با مقیاس صد،
                  یک درصدِ ریسک یک خطِ نامرئی می‌شد و کل نوار بی‌فایده بود؛
                  ریسکِ هر معامله عملاً همیشه زیر ۵ درصد زندگی می‌کند.
                  خودِ عدد بالای نوار نوشته شده، پس نوار فقط تصویری است و
                  aria-hidden می‌گیرد — وگرنه صفحه‌خوان یک بار دیگر تکرارش
                  می‌کند، آن هم روی مقیاسی که توضیحش اینجا نیست. */}
              <div aria-hidden="true" className="relative h-2 rounded-full bg-surface-sunken overflow-hidden">
                {/* از راست پر می‌شود — همه‌ی نوارهای محصول همین‌طورند. */}
                <div
                  className={`h-full rounded-full transition-all ${riskHot ? 'bg-alert' : 'bg-muted'}`}
                  style={{ width: `${Math.min(100, (riskShare / RISK_SCALE) * 100)}%` }}
                />
                {/* خطِ سه درصد: مرزی که رنگ نوار عوض می‌شود، تا معلوم باشد
                    این عدد نسبت به چه چیزی «زیاد» است. */}
                <span
                  className="absolute inset-y-0 w-px bg-line-loud"
                  style={{ right: `${(RISK_HOT_AT / RISK_SCALE) * 100}%` }}
                />
              </div>
              <p className="text-caption text-muted">
                حداکثر {formatPrice(riskAmount ?? 0)} تومان
                {riskHot ? ` — بیش از ${formatPercent(RISK_HOT_AT, 0)} سرمایه در یک معامله.` : ''}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowTpSl(true)}
              className="mb-3 w-full rounded-lg border border-alert/30 bg-alert/5 px-3 py-2 text-right transition-colors cursor-pointer hover:bg-alert/10"
            >
              <span className="block text-caption font-bold text-alert">سقف ضرر این معامله مشخص نیست</span>
              <span className="block text-caption text-muted">حد ضرر بگذار تا ببینی چقدر از سرمایه‌ات را ریسک می‌کنی</span>
            </button>
          )
        )}

        {/* چک‌این احساسی — اختیاری، برای همین بدون هیچ برچسبِ اجباری‌بودن. */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-muted">الان چه حالی داری؟ <span className="text-muted">(اختیاری)</span></span>
            {emotion != null && (
              <button type="button" onClick={() => setEmotion(null)} className="text-[10px] text-muted hover:text-ink-2 cursor-pointer">پاک کردن</button>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {EMOTION_OPTIONS.map((o) => (
              <button
                key={o.value} type="button" onClick={() => setEmotion(o.value)} title={o.label} aria-label={o.label}
                className={`flex items-center justify-center py-1.5 rounded-lg border text-base leading-none transition-colors cursor-pointer ${
                  emotion === o.value ? 'border-brand/60 bg-brand/15' : 'border-line bg-surface hover:border-brand/30'
                }`}
              >
                {o.emoji}
              </button>
            ))}
          </div>
        </div>

        {confirmBreach ? (
          /* ⚠️ چیدمان دکمه‌ها عمداً برعکسِ پنل اهرم است: اینجا دکمه‌ی *امن*
             پررنگ است. کل هدف این پنل ایجاد اصطکاک است، نه گرفتن تأیید. */
          <div className="space-y-2.5 rounded-xl border border-down/40 bg-down/5 p-3">
            <div className="flex items-center gap-2 text-down-text">
              <Shield className="h-3.5 w-3.5" />
              <p className="text-[12px] font-black">این سفارش پیمان امروزت را می‌شکند</p>
            </div>
            <ul className="space-y-1.5">
              {activeBreaches.map((reason, i) => (
                <li key={i} className="text-[12px] text-ink-2 leading-relaxed flex gap-1.5">
                  <span className="text-down-text shrink-0">•</span>{reason}
                </li>
              ))}
            </ul>
            <p className="text-[12px] text-muted leading-relaxed border-r-2 border-down/30 pr-2">
              این حرف ما نیست — چیزی است که خودت امروز صبح نوشتی.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmBreach(false)}
                className="flex-[2] py-2.5 rounded-lg bg-up hover:bg-up text-surface text-[12px] font-black transition-colors cursor-pointer whitespace-nowrap"
              >سر پیمانم می‌مانم</button>
              <button
                // ⚠️ هوگو دقیقاً همین‌جا حرف می‌زند، نه هنگام باز شدنِ همین پنل:
                // خواندنِ هشدار پیمان‌شکنی نیست، *زدن‌اش* است.
                onClick={() => { hugo.react('plan_breach'); submit(); }}
                className="flex-1 py-2.5 rounded-lg bg-transparent border border-line text-muted hover:text-ink-2 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >با این حال ثبت کن</button>
            </div>
          </div>
        ) : confirmLeverage ? (
          <div className="space-y-2.5 rounded-xl border border-ai/40 bg-ai/5 p-3">
            <p className="text-[12px] text-ai-text font-bold">این معامله اهرمی است</p>
            <p className="text-[12px] text-ink-2 leading-relaxed">
              با اهرم 5، هر یک درصد حرکت قیمت روی وجه تضمین تو 5 درصد است — در هر دو جهت.
              اگر قیمت به {liqPrice != null ? formatPrice(liqPrice) : '—'} برسد، پوزیشن به‌اجبار بسته می‌شود و
              بخش عمده‌ی {formatPrice(margin)} تومان وجه تضمین از بین می‌رود.
            </p>
            <p className="text-[12px] text-muted leading-relaxed">
              پیشنهاد: حد ضرر بگذار تا خودت جای خروج را تعیین کنی، نه کال مارجین.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { localStorage.setItem('goldemy_leverage_ack', '1'); submit(); }}
                className="flex-1 py-2.5 rounded-lg bg-ai hover:bg-ai text-ink text-[12px] font-black transition-colors cursor-pointer whitespace-nowrap"
              >متوجه‌ام، ثبت کن</button>
              <button
                onClick={() => setConfirmLeverage(false)}
                className="flex-1 py-2.5 rounded-lg bg-surface border border-line text-muted hover:text-ink text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >بازگشت</button>
            </div>
          </div>
        ) : (
          <button onClick={execute} disabled={!parseFloat(amount)} className={`w-full py-3.5 rounded-xl text-sm font-black transition-all cursor-pointer disabled:opacity-30 ${orderSide === 'BUY' ? 'bg-up hover:bg-up text-surface' : 'bg-down hover:bg-down text-ink'}`}>
            {leverage > 1
              ? (orderSide === 'BUY' ? 'خرید تعهدی' : 'فروش تعهدی')
              : (orderSide === 'BUY' ? 'خرید طلا' : 'فروش طلا')}
          </button>
        )}
      </div>
    </div>
  );
}
