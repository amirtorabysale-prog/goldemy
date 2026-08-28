declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** رویدادهای بازاریابی عمومی؛ بدون شماره، نام یا داده‌ی معاملاتی شخصی. */
export function trackPublicEvent(name: string, params: Record<string, string | number | boolean> = {}) {
  try {
    window.gtag?.('event', name, params);
  } catch {
    // تحلیل رفتار بازدیدکننده اختیاری است و هرگز نباید تجربه را متوقف کند.
  }
}

