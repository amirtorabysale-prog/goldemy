/**
 * Goldemy — مسیریاب سبک
 *
 * پیش‌تر جابه‌جایی بین صفحه‌ها با یک متغیر state انجام می‌شد، پس آدرس همیشه روی
 * دامنه‌ی اصلی می‌ماند. سه پیامد داشت: نمی‌شد لینک یک بخش را برای کسی فرستاد،
 * دکمه‌ی بازگشت مرورگر کاربر را کلاً از سایت بیرون می‌انداخت (روی موبایل یک
 * عادت است، نه یک قابلیت)، و رفرش همیشه به داشبورد برمی‌گشت.
 *
 * چرا کتابخانه نیاورد‌یم: این‌جا پنج مسیر ثابت و بدون پارامتر داریم. کل چیزی که
 * لازم است History API و رویداد popstate است — حدود پنجاه خط، بدون افزودن
 * وابستگی به باندلی که همین حالا بزرگ است.
 *
 * سرور از قبل catch-all دارد (هر مسیر ناشناخته index.html را می‌دهد)، پس رفرش
 * روی یک مسیر عمیق مثل /terminal درست کار می‌کند.
 */

import { useCallback, useEffect, useState } from 'react';

export const ROUTES = {
  dashboard: '/',
  'public-arena': '/gold-trading-decision-arena',
  'public-dna': '/trade-dna-test',
  terminal: '/terminal',
  'ai-mentor': '/mentor',
  profile: '/dna',
  academy: '/academy',
  arena: '/arena',
  pricing: '/pricing',
  account: '/account',
  admin: '/admin',
} as const;

export type RouteId = keyof typeof ROUTES;

/** عنوان تب مرورگر برای هر بخش — بخشی از حس «سایت درست‌وحسابی». */
export const TITLES: Record<RouteId, string> = {
  dashboard: 'داشبورد',
  'public-arena': 'تمرین رایگان ترید طلا',
  'public-dna': 'تست رایگان Trade DNA',
  terminal: 'ترمینال معاملاتی',
  'ai-mentor': 'مربی هوشمند',
  profile: 'ترید دی‌ان‌ای',
  academy: 'مسیر آموزش مهارت',
  arena: 'میدان تصمیم',
  pricing: 'اشتراک',
  account: 'حساب کاربری',
  admin: 'پنل مدیریت',
};

const SITE = 'گلدِمی';

const PATH_TO_ID = Object.entries(ROUTES).reduce<Record<string, RouteId>>(
  (acc, [id, path]) => { acc[path] = id as RouteId; return acc; },
  {}
);

/** مسیر فعلی مرورگر را به شناسه‌ی بخش تبدیل می‌کند؛ مسیر ناشناخته → داشبورد. */
export function routeFromPath(pathname: string): RouteId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ID[clean] ?? 'dashboard';
}

export function titleFor(route: RouteId): string {
  if (route === 'public-arena') return 'تمرین ترید طلا رایگان | میدان تصمیم گلدِمی';
  if (route === 'public-dna') return 'تست رایگان Trade DNA | گلدِمی';
  return route === 'dashboard' ? `${SITE} | آکادمی معامله‌گران طلای آبشده` : `${TITLES[route]} | ${SITE}`;
}

/**
 * وضعیت مسیر + تابع جابه‌جایی.
 * navigate آدرس مرورگر را عوض می‌کند تا بازگشت/جلو و اشتراک‌گذاری لینک کار کند.
 */
export function useRoute(): [RouteId, (next: RouteId) => void] {
  const [route, setRoute] = useState<RouteId>(() =>
    typeof window === 'undefined' ? 'dashboard' : routeFromPath(window.location.pathname)
  );

  // دکمه‌ی بازگشت/جلوی مرورگر
  useEffect(() => {
    const onPop = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => { document.title = titleFor(route); }, [route]);

  const navigate = useCallback((next: RouteId) => {
    const path = ROUTES[next];
    // pushState فقط وقتی مسیر واقعاً عوض می‌شود، وگرنه تاریخچه پر از ورودی تکراری
    // می‌شود و کاربر باید چند بار back بزند تا از سایت خارج شود.
    if (window.location.pathname !== path) {
      window.history.pushState({ route: next }, '', path);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return [route, navigate];
}

/**
 * جابه‌جایی از بیرونِ درختِ کامپوننتی که useRoute در آن است.
 *
 * دکمه‌های پیشنهادیِ هوگو (src/hugo/HugoProvider.tsx) در ویجت شناورند و به
 * تابع navigate دسترسی ندارند. به‌جای پاس دادن آن از چند لایه بالاتر، همان
 * کاری را می‌کند که دکمه‌ی بازگشت مرورگر می‌کند: آدرس را عوض می‌کند و یک
 * popstate می‌فرستد — و useRoute که از قبل به popstate گوش می‌دهد، خودش
 * هماهنگ می‌شود.
 */
export function navigateTo(next: RouteId): void {
  const path = ROUTES[next];
  if (window.location.pathname !== path) {
    window.history.pushState({ route: next }, '', path);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}
