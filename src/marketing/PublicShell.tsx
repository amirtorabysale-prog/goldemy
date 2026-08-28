import type { ReactNode } from 'react';
import { ArrowLeft, Brain, Swords, Sparkles } from 'lucide-react';

export function PublicHeader({ active }: { active: 'arena' | 'dna' }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#0b0e14]/85 backdrop-blur-xl" dir="rtl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="/" className="flex items-center gap-2.5" aria-label="صفحه اصلی گلدِمی">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10">
            <Sparkles className="h-4.5 w-4.5 text-amber-300" />
          </span>
          <span className="text-lg font-black tracking-tight text-white">Gold<span className="text-amber-400">emy</span></span>
        </a>

        <nav className="hidden items-center gap-1 rounded-xl border border-white/8 bg-white/[0.025] p-1 sm:flex" aria-label="صفحات تعاملی رایگان">
          <a
            href="/gold-trading-decision-arena"
            aria-current={active === 'arena' ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${active === 'arena' ? 'bg-amber-400/12 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            <Swords className="h-3.5 w-3.5" /> میدان تصمیم
          </a>
          <a
            href="/trade-dna-test"
            aria-current={active === 'dna' ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${active === 'dna' ? 'bg-violet-400/12 text-violet-300' : 'text-gray-400 hover:text-white'}`}
          >
            <Brain className="h-3.5 w-3.5" /> تست Trade DNA
          </a>
        </nav>

        <a href="/#login" className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-black text-[#11151f] transition-colors hover:bg-amber-300">
          ورود به گلدمی <ArrowLeft className="h-3.5 w-3.5" />
        </a>
      </div>
    </header>
  );
}

export function PublicFooter({ children }: { children?: ReactNode }) {
  return (
    <footer className="border-t border-white/8 bg-[#090c12]" dir="rtl">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-xs text-gray-500 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
        <div>
          <p className="mb-1 font-bold text-gray-300">گلدِمی؛ محیط تمرین تصمیم‌گیری معامله‌گران طلا</p>
          <p className="max-w-2xl leading-6">این صفحات آموزشی‌اند و توصیه خرید، فروش یا تضمین سود ارائه نمی‌کنند. سناریوها ثابت و شبیه‌سازی‌شده‌اند.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {children}
          <a href="/" className="text-gray-400 hover:text-white">صفحه اصلی</a>
          <a href="/#login" className="font-bold text-amber-400 hover:text-amber-300">شروع رایگان</a>
        </div>
      </div>
    </footer>
  );
}

