/**
 * Goldemy — تشخیصِ بی‌فعالیتی
 *
 * دو واکنشِ هوگو (`journey_idle` و `idle_nudge`) از روزِ اول متن داشتند و
 * هیچ‌وقت صدا زده نشدند، چون چیزی در پروژه نبود که بفهمد کاربر دست نگه داشته.
 * این همان چیزِ نبوده است.
 *
 * ⚠️ **هیچ state ی به‌ازای هر حرکتِ ماوس عوض نمی‌شود.** آخرین فعالیت در یک
 * `ref` می‌نشیند و فقط یک تایمرِ کم‌تکرار آن را می‌سنجد. اگر هر رویدادِ ورودی
 * باعثِ رندر می‌شد، صرفِ *داشتنِ* این قابلیت کلِ درختِ برنامه را روی هر تکانِ
 * ماوس دوباره رندر می‌کرد — روی صفحه‌ای که یک چارتِ زنده دارد، فاجعه.
 *
 * ⚠️ هر دوره‌ی بی‌فعالیتی فقط *یک بار* خبر می‌دهد. بدونِ این، کاربری که رفته
 * چای بیاورد، برمی‌گشت و ده تا «هنوز این‌جایی؟» روی هم می‌دید.
 *
 * ⚠️ تبِ پنهان فعالیت حساب نمی‌شود ولی خبر هم نمی‌دهد: کسی که به تبِ دیگری
 * رفته، نه بی‌کار است نه حاضر — و حرف زدن با صفحه‌ای که کسی نگاهش نمی‌کند
 * فقط یک جمله‌ی سوخته است. برگشتن به تب، شمارش را از نو شروع می‌کند.
 */

import { useEffect, useRef } from 'react';

/** رویدادهایی که یعنی «کاربر همین‌جاست». */
const SIGNALS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;

/** فاصله‌ی سنجش — نه فاصله‌ی خودِ بی‌فعالیتی. */
const CHECK_MS = 10_000;

/**
 * @param afterMs چند میلی‌ثانیه سکوت یعنی بی‌فعال
 * @param onIdle یک بار در هر دوره‌ی بی‌فعالیتی صدا زده می‌شود
 * @param active وقتی false باشد، نه شنودی هست نه تایمری
 */
export function useIdle(afterMs: number, onIdle: () => void, active = true) {
  const lastActive = useRef(Date.now());
  const fired = useRef(false);
  // ⚠️ در ref، تا عوض شدنِ هویتِ تابع (که در هر رندرِ والد اتفاق می‌افتد)
  // شنودها را برندارد و دوباره نبندد.
  const handler = useRef(onIdle);
  handler.current = onIdle;

  useEffect(() => {
    if (!active) return;

    const touch = () => {
      lastActive.current = Date.now();
      fired.current = false;
    };

    // ⚠️ passive: این شنودها هیچ‌وقت preventDefault نمی‌کنند و مرورگر باید
    // بداند — وگرنه اسکرول پشتِ هر یک از آن‌ها منتظر می‌ماند.
    for (const name of SIGNALS) window.addEventListener(name, touch, { passive: true });

    const onVisible = () => {
      // برگشتن به تب یعنی شمارش از نو، نه ادامه‌ی شمارشِ زمانی که نبود.
      if (document.visibilityState === 'visible') touch();
    };
    document.addEventListener('visibilitychange', onVisible);

    const tick = setInterval(() => {
      if (fired.current || document.visibilityState !== 'visible') return;
      if (Date.now() - lastActive.current < afterMs) return;
      fired.current = true;
      handler.current();
    }, CHECK_MS);

    touch();

    return () => {
      for (const name of SIGNALS) window.removeEventListener(name, touch);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(tick);
    };
  }, [afterMs, active]);
}
