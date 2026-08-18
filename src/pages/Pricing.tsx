/**
 * Goldemy — قیمت‌گذاری و اشتراک
 *
 * هیچ درگاه پرداختی وصل نیست (server/services/plans.js توضیح می‌دهد چرا).
 * دکمه‌ی هر پلن یک گزارشِ category=subscription می‌سازد — همان مسیرِ «گزارش
 * مشکل» (src/shell/SupportWidget.tsx)، فقط با برچسب دیگر — که در پنل ادمین
 * به‌عنوان هشدار دیده می‌شود؛ ادمین بعد از احراز پرداخت پلن را دستی فعال می‌کند.
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Gem, Sparkles, Crown, Send, Copy, CheckCircle2 } from 'lucide-react';
import { BACKEND_URL } from '../lib/constants';

type PlanId = 'free' | 'silver' | 'gold';

const TIERS: {
  id: PlanId; title: string; subtitle: string; price: string; period: string;
  accent: string; ring: string; Icon: typeof Gem; features: string[];
}[] = [
  {
    id: 'free', title: 'رایگان', subtitle: 'برای شروع و آشنایی', price: '۰', period: 'همیشه',
    accent: 'text-gray-300', ring: 'border-[#2a2e39]', Icon: Sparkles,
    features: [
      '۳ بار «تمرین آزاد» در کل حساب',
      '۳ سناریوی آموزشیِ میدان تصمیم در روز',
      'سهمیه‌ی پایه‌ی تحلیل هوش‌مصنوعی (بر اساس سطح شما)',
      'دسترسی کامل به ترمینال معاملاتی و مربی هوشمند',
    ],
  },
  {
    id: 'silver', title: 'نقره‌ای', subtitle: 'برای تمرین جدی‌تر', price: '۱۹۹,۰۰۰', period: 'تومان / ماه',
    accent: 'text-sky-300', ring: 'border-sky-500/40', Icon: Gem,
    features: [
      '۲۰ بار «تمرین آزاد» در کل حساب',
      '۱۵ سناریوی آموزشیِ میدان تصمیم در روز',
      '۵+ تحلیل هوش‌مصنوعیِ اضافه در روز، روی سقفِ سطح شما',
      'همه‌ی قابلیت‌های پلن رایگان',
    ],
  },
  {
    id: 'gold', title: 'طلایی', subtitle: 'برای معامله‌گرِ بی‌محدودیت', price: '۳۹۹,۰۰۰', period: 'تومان / ماه',
    accent: 'text-amber-300', ring: 'border-amber-500/50', Icon: Crown,
    features: [
      '«تمرین آزاد» نامحدود',
      'سناریوی آموزشیِ میدان تصمیم نامحدود',
      'تحلیل هوش‌مصنوعیِ نامحدود',
      'همه‌ی قابلیت‌های پلن نقره‌ای',
    ],
  },
];

function RequestButton({ token, tier, disabled }: { token: string; tier: PlanId; disabled: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | { trackingCode: string; telegram: string | null }>('idle');
  const [copied, setCopied] = useState(false);
  const label = TIERS.find((t) => t.id === tier)!.title;

  const request = async () => {
    setState('busy');
    try {
      const res = await fetch(`${BACKEND_URL}/api/support/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ page: 'قیمت‌گذاری', category: 'subscription', message: `درخواست خرید اشتراک «${label}»` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ارسال درخواست ممکن نشد.');
      setState({ trackingCode: data.trackingCode, telegram: data.telegram });
    } catch {
      setState('idle');
    }
  };

  if (disabled) {
    return <div className="text-center py-2.5 rounded-xl bg-[#131722] border border-[#2a2e39] text-[11px] font-bold text-gray-400">پلن فعلی شما</div>;
  }

  if (typeof state === 'object') {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2.5 space-y-1.5 text-center">
        <p className="text-[10px] text-emerald-200 flex items-center justify-center gap-1"><CheckCircle2 className="h-3 w-3" /> درخواست ثبت شد</p>
        <div className="flex items-center justify-center gap-1.5">
          <span dir="ltr" className="font-mono text-[12px] font-black text-amber-300">{state.trackingCode}</span>
          <button
            onClick={() => { navigator.clipboard?.writeText(state.trackingCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
            className="text-gray-400 hover:text-white cursor-pointer"
          >
            {copied ? <CheckCircle2 className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>
        {state.telegram && (
          <p className="text-[10px] text-gray-400 leading-relaxed">
            برای پرداخت به <span dir="ltr" className="font-mono text-sky-300">{state.telegram}</span> پیام بده و همین کد را بفرست.
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={request} disabled={state === 'busy'}
      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 text-white text-[11px] font-black transition-colors cursor-pointer"
    >
      <Send className="h-3.5 w-3.5" /> {state === 'busy' ? 'در حال ارسال…' : 'درخواست فعال‌سازی'}
    </button>
  );
}

export function Pricing({ token, plan, planExpiresAt }: { token: string; plan?: string; planExpiresAt?: string | null }) {
  const active = plan && plan !== 'free' && (!planExpiresAt || new Date(planExpiresAt) > new Date());
  const currentPlan: PlanId = active ? (plan as PlanId) : 'free';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Gem className="h-6 w-6 text-amber-400" /> اشتراک
        </h2>
        <p className="text-sm text-gray-300 mt-2 leading-6">
          پلن رایگان برای شروع کافی است. وقتی خواستی بیشتر تمرین کنی و سقف‌ها کم آمد، یکی از این دو
          را فعال کن.
        </p>
        <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
          هیچ درگاه پرداخت آنلاینی وصل نیست — «درخواست فعال‌سازی» یک گزارش برای پشتیبانی می‌سازد؛ بعد
          از هماهنگیِ پرداخت در تلگرام، پلن برایت دستی فعال می‌شود.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {TIERS.map((tier, i) => (
          <motion.div
            key={tier.id}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`relative flex flex-col gap-4 rounded-2xl border ${tier.ring} bg-[#1e222d] p-5 ${tier.id === 'gold' ? 'sm:scale-[1.03] shadow-lg shadow-amber-500/5' : ''}`}
          >
            {tier.id === 'gold' && (
              <span className="absolute -top-3 right-5 px-2.5 py-1 rounded-full bg-amber-500 text-slate-900 text-[10px] font-black">پیشنهاد ما</span>
            )}
            <div className="flex items-center gap-2">
              <tier.Icon className={`h-5 w-5 ${tier.accent}`} />
              <div>
                <p className={`text-[14px] font-black ${tier.accent}`}>{tier.title}</p>
                <p className="text-[10px] text-gray-500">{tier.subtitle}</p>
              </div>
            </div>

            <div>
              <span className="text-2xl font-black text-white font-mono">{tier.price}</span>
              <span className="text-[11px] text-gray-400 mr-1.5">{tier.period}</span>
            </div>

            <ul className="space-y-2 flex-1">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[11px] text-gray-300 leading-relaxed">
                  <Check className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${tier.accent}`} /> {f}
                </li>
              ))}
            </ul>

            {tier.id === 'free'
              ? <div className="text-center py-2.5 rounded-xl bg-[#131722] border border-[#2a2e39] text-[11px] font-bold text-gray-400">{currentPlan === 'free' ? 'پلن فعلی شما' : 'همیشه رایگان'}</div>
              : <RequestButton token={token} tier={tier.id} disabled={currentPlan === tier.id} />}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
