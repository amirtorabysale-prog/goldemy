/**
 * Goldemy — قیمت‌گذاری و اشتراک
 *
 * هیچ درگاه پرداختی وصل نیست (server/services/plans.js توضیح می‌دهد چرا).
 * دکمه‌ی هر پلن یک گزارشِ category=subscription می‌سازد — همان مسیرِ «گزارش
 * مشکل» (src/shell/SupportWidget.tsx)، فقط با برچسب دیگر — که در پنل ادمین
 * به‌عنوان هشدار دیده می‌شود؛ ادمین بعد از احراز پرداخت پلن را دستی فعال می‌کند.
 *
 * ⚠️ متنِ این صفحه (عنوان‌ها، قیمت، امکانات، پرسش‌های متداول) از «مدیریت محتوا
 * و ظاهر» می‌آید (src/lib/useSiteContent.ts). مقادیرِ زیر همان چیزی هستند که
 * پیش از آن سیستم این‌جا هاردکد بود — و همچنان فال‌بکِ امنِ هر کلید می‌مانند؛
 * شناسه‌ی پلن (free/silver/gold) و منطقِ خودِ دکمه هیچ‌وقت از CMS نمی‌آید.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Gem, Sparkles, Crown, Send, Copy, CheckCircle2, ChevronDown, HelpCircle } from 'lucide-react';
import { BACKEND_URL } from '../lib/constants';
import { useSiteContent, pick } from '../lib/useSiteContent';
import { formatPrice } from '../lib/format';

type PlanId = 'free' | 'silver' | 'gold';

/** فقط چند لهجه‌ی رنگِ از پیش تعریف‌شده قابل انتخاب از ادمین است — نه CSS دلخواه. */
const ACCENT_STYLES: Record<string, { accent: string; ring: string }> = {
  gray: { accent: 'text-ink-2', ring: 'border-line' },
  sky: { accent: 'text-info', ring: 'border-info/40' },
  amber: { accent: 'text-brand', ring: 'border-brand/50' },
  emerald: { accent: 'text-brand', ring: 'border-brand/40' },
  violet: { accent: 'text-ai-text', ring: 'border-ai/40' },
};

const TIER_META: { id: PlanId; Icon: typeof Gem; defaultAccent: string }[] = [
  { id: 'free', Icon: Sparkles, defaultAccent: 'gray' },
  { id: 'silver', Icon: Gem, defaultAccent: 'sky' },
  { id: 'gold', Icon: Crown, defaultAccent: 'amber' },
];

/** فال‌بکِ هاردکدِ کامل — اگر «مدیریت محتوا و ظاهر» کلاً در دسترس نبود، دقیقاً همین دیده می‌شود. */
const TIER_FALLBACK: Record<PlanId, { title: string; subtitle: string; price: number; period: string; features: string[]; badgeText: string }> = {
  free: {
    title: 'رایگان', subtitle: 'برای شروع و آشنایی', price: 0, period: 'همیشه', badgeText: '',
    features: [
      '3 بار «تمرین آزاد» در کل حساب',
      '3 سناریوی آموزشیِ میدان تصمیم در روز',
      'سهمیه‌ی پایه‌ی تحلیل هوش‌مصنوعی (بر اساس سطح خودت)',
      'دسترسی کامل به ترمینال معاملاتی و مربی هوشمند',
    ],
  },
  silver: {
    title: 'نقره‌ای', subtitle: 'برای تمرین جدی‌تر', price: 199000, period: 'تومان / ماه', badgeText: '',
    features: [
      '20 بار «تمرین آزاد» در کل حساب',
      '15 سناریوی آموزشیِ میدان تصمیم در روز',
      '5+ تحلیل هوش‌مصنوعیِ اضافه در روز، روی سقفِ سطح خودت',
      'همه‌ی قابلیت‌های پلن رایگان',
    ],
  },
  gold: {
    title: 'طلایی', subtitle: 'برای معامله‌گرِ بی‌محدودیت', price: 399000, period: 'تومان / ماه', badgeText: 'پیشنهاد ما',
    features: [
      '«تمرین آزاد» نامحدود',
      'سناریوی آموزشیِ میدان تصمیم نامحدود',
      'تحلیل هوش‌مصنوعیِ نامحدود',
      'همه‌ی قابلیت‌های پلن نقره‌ای',
    ],
  },
};

const FAQ_FALLBACK = [
  {
    question: 'آیا اینجا با پول واقعی معامله می‌کنم؟',
    answer: 'نه. گلدمی یک محیط تمرینی است؛ هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود. قیمت‌ها همان قیمت واقعی بازار است، فقط معامله‌ها مجازی‌اند.',
  },
  {
    question: 'فرق پلن رایگان و پلن‌های پولی چیست؟',
    answer: 'پلن رایگان برای شروع کافی است. پلن‌های نقره‌ای و طلایی سقفِ «تمرین آزاد»، سناریوهای میدان تصمیم و تحلیل هوش‌مصنوعیِ روزانه را بالاتر می‌برند.',
  },
  {
    question: 'چطور پلن پولی را فعال کنم؟',
    answer: 'چون درگاه پرداخت آنلاین وصل نیست، دکمه‌ی «درخواست فعال‌سازی» یک گزارش برای پشتیبانی می‌سازد؛ بعد از هماهنگیِ پرداخت در تلگرام، ادمین پلن را برایت دستی فعال می‌کند.',
  },
];

const priceLabel = (n: number) => (n <= 0 ? '0' : formatPrice(n));

function RequestButton({
  token, tier, planTitle, disabled, label, busyLabel,
}: {
  token: string; tier: PlanId; planTitle: string; disabled: boolean; label: string; busyLabel: string;
}) {
  const [state, setState] = useState<'idle' | 'busy' | { trackingCode: string; telegram: string | null }>('idle');
  const [copied, setCopied] = useState(false);

  const request = async () => {
    setState('busy');
    try {
      const res = await fetch(`${BACKEND_URL}/api/support/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ page: 'قیمت‌گذاری', category: 'subscription', message: `درخواست خرید اشتراک «${planTitle}»` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ارسال درخواست ممکن نشد.');
      setState({ trackingCode: data.trackingCode, telegram: data.telegram });
    } catch {
      setState('idle');
    }
  };

  if (disabled) {
    return <div className="text-center py-2.5 rounded-xl bg-surface border border-line text-[11px] font-bold text-muted">پلن فعلی تو</div>;
  }

  if (typeof state === 'object') {
    return (
      <div className="rounded-xl border border-brand/30 bg-brand/5 p-2.5 space-y-1.5 text-center">
        <p className="text-[10px] text-brand flex items-center justify-center gap-1"><CheckCircle2 className="h-3 w-3" /> درخواست ثبت شد</p>
        <div className="flex items-center justify-center gap-1.5">
          <span dir="ltr" className="font-mono text-[12px] font-black text-brand">{state.trackingCode}</span>
          <button
            onClick={() => { navigator.clipboard?.writeText(state.trackingCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
            aria-label={copied ? 'کد پیگیری کپی شد' : 'کپی کد پیگیری'}
            className="text-muted hover:text-ink cursor-pointer"
          >
            {copied ? <CheckCircle2 className="h-3 w-3 text-brand" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>
        {state.telegram && (
          <p className="text-[10px] text-muted leading-relaxed">
            برای پرداخت به <span dir="ltr" className="font-mono text-info">{state.telegram}</span> پیام بده و همین کد را بفرست.
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={request} disabled={state === 'busy'}
      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 text-ink text-[11px] font-black transition-colors cursor-pointer"
    >
      <Send className="h-3.5 w-3.5" /> {state === 'busy' ? busyLabel : label}
    </button>
  );
}

function FaqSection({ items }: { items: { question: string; answer: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (items.length === 0) return null;

  return (
    <div className="pricing-faq">
      <h3 className="text-sm font-black text-ink flex items-center gap-2 mb-3">
        <HelpCircle className="h-4 w-4 text-brand" /> پرسش‌های متداول
      </h3>
      <div className="space-y-2">
        {items.map((f, i) => (
          <div key={f.question} className="pricing-faq-row">
            <button
              aria-expanded={openIndex === i}
              onClick={() => setOpenIndex((cur) => (cur === i ? null : i))}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-right cursor-pointer"
            >
              <span className="text-[12px] font-bold text-ink">{f.question}</span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${openIndex === i ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {openIndex === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <p className="px-4 pb-4 text-sm text-ink-2 leading-7">{f.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pricing({ token, plan, planExpiresAt }: { token: string; plan?: string; planExpiresAt?: string | null }) {
  const active = plan && plan !== 'free' && (!planExpiresAt || new Date(planExpiresAt) > new Date());
  const currentPlan: PlanId = active ? (plan as PlanId) : 'free';
  const { items } = useSiteContent('pricing');
  const faqContent = useSiteContent('faq');

  const introTitle = pick(items, 'intro.title', 'اشتراک');
  const introDescription = pick(items, 'intro.description', 'پلن رایگان برای شروع کافی است. وقتی خواستی بیشتر تمرین کنی و سقف‌ها کم آمد، یکی از این دو را فعال کن.');
  const introNote = pick(items, 'intro.note', 'هیچ درگاه پرداخت آنلاینی وصل نیست — «درخواست فعال‌سازی» یک گزارش برای پشتیبانی می‌سازد؛ بعد از هماهنگیِ پرداخت در تلگرام، پلن برایت دستی فعال می‌شود.');
  const requestLabel = pick(items, 'requestButton.label', 'درخواست فعال‌سازی');
  const requestBusyLabel = pick(items, 'requestButton.busyLabel', 'در حال ارسال…');

  const resolvedTiers = TIER_META.map((meta) => {
    const fb = TIER_FALLBACK[meta.id];
    const p = `tiers.${meta.id}`;
    const accentId = pick(items, `${p}.accent`, meta.defaultAccent);
    const style = ACCENT_STYLES[accentId] ?? ACCENT_STYLES[meta.defaultAccent];
    return {
      id: meta.id,
      Icon: meta.Icon,
      title: pick(items, `${p}.title`, fb.title),
      subtitle: pick(items, `${p}.subtitle`, fb.subtitle),
      price: pick(items, `${p}.price`, fb.price),
      period: pick(items, `${p}.period`, fb.period),
      features: pick(items, `${p}.features`, fb.features),
      badgeText: pick(items, `${p}.badgeText`, fb.badgeText),
      visible: pick(items, `${p}.visible`, true),
      order: pick(items, `${p}.order`, meta.id === 'free' ? 1 : meta.id === 'silver' ? 2 : 3),
      accent: style.accent,
      ring: style.ring,
    };
  })
    .filter((t) => t.visible)
    .sort((a, b) => a.order - b.order);

  const faqVisible = pick(faqContent.items, 'visible', true);
  const faqItems = faqVisible ? pick(faqContent.items, 'items', FAQ_FALLBACK) : [];

  return (
    <div className="workspace-page pricing-page">
      <header className="pricing-heading">
        <p className="workspace-eyebrow">مسیر رشد تو</p>
        <h2 className="text-display font-bold text-ink flex items-center gap-2">
          <Gem className="h-6 w-6 text-brand" /> {introTitle}
        </h2>
        <p className="text-sm text-ink-2 mt-2 leading-6">{introDescription}</p>
      </header>

      <div className="pricing-comparison" style={{ gridTemplateColumns: `repeat(${Math.max(resolvedTiers.length, 1)}, minmax(0, 1fr))` }}>
        {resolvedTiers.map((tier, i) => (
          <motion.div
            key={tier.id}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`pricing-tier ${tier.ring}`}
            data-featured={tier.id === 'gold'}
          >
            <span className="pricing-badge">{tier.badgeText}</span>
            <div className="flex items-center gap-2">
              <tier.Icon className={`h-5 w-5 ${tier.accent}`} />
              <div>
                <p className={`text-[14px] font-black ${tier.accent}`}>{tier.title}</p>
                <p className="text-[10px] text-muted">{tier.subtitle}</p>
              </div>
            </div>

            <div>
              <span dir="ltr" className="pricing-price font-black text-ink font-mono tnum">{priceLabel(tier.price)}</span>
              <span className="text-[11px] text-muted mr-1.5">{tier.period}</span>
            </div>

            <ul className="pricing-features">
              {tier.features.map((f: string) => (
                <li key={f} className="flex items-start gap-2 text-sm text-ink-2 leading-7">
                  <Check className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${tier.accent}`} /> {f}
                </li>
              ))}
            </ul>

            {tier.id === 'free'
              ? <div className="text-center py-2.5 rounded-xl bg-surface border border-line text-[11px] font-bold text-muted">{currentPlan === 'free' ? 'پلن فعلی تو' : 'همیشه رایگان'}</div>
              : (
                <RequestButton
                  token={token} tier={tier.id} planTitle={tier.title} disabled={currentPlan === tier.id}
                  label={requestLabel} busyLabel={requestBusyLabel}
                />
              )}
          </motion.div>
        ))}
      </div>

      <p className="pricing-note text-sm text-ink-2 leading-7">{introNote}</p>
      <FaqSection items={faqItems} />
    </div>
  );
}

