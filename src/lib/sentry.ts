/**
 * Goldemy — Sentry (فرانت‌اند)
 *
 * ⚠️ کاملاً اختیاری: بدون VITE_SENTRY_DSN در زمانِ build، این ماژول هیچ‌کاری
 * نمی‌کند و هیچ درخواستی از مرورگر به بیرون نمی‌رود.
 *
 * ⚠️ حریمِ خصوصیِ Session Replay: به‌طور پیش‌فرض تمامِ متن‌ها masked و تمامِ
 * رسانه‌ها blocked‌اند (maskAllText/blockAllMedia) — این محافظه‌کارترین تنظیم
 * است. هیچ رمز عبوری در گلدمی وجود ندارد (ورود با کد یک‌بارمصرف است)، ولی کد
 * تأیید و شماره‌تلفن هم متن‌اند و با همین پیش‌فرض ماسک می‌شوند.
 */

import * as Sentry from '@sentry/react';
import { APP_RELEASE } from './release';
import { getCorrelationId } from './correlationId';

const DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;

export const sentryEnabled = Boolean(DSN);

export function initSentry() {
  if (!DSN) return;
  Sentry.init({
    dsn: DSN,
    environment: import.meta.env.MODE,
    release: APP_RELEASE,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    ],
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    // پیش‌فرض ۰: هیچ نشستِ عادی‌ای بی‌دلیل ضبط نمی‌شود؛ فقط وقتی خطا رخ دهد
    // (replaysOnErrorSampleRate) ضبط می‌شود — دقیقاً همان لحظه‌ای که ارزش دارد.
    replaysSessionSampleRate: Number(import.meta.env.VITE_SENTRY_REPLAY_SAMPLE_RATE ?? 0),
    replaysOnErrorSampleRate: Number(import.meta.env.VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE ?? 0.1),
    sendDefaultPii: false,
    // ⚠️ TEMP — فقط برای تشخیصِ باگِ CSP که جلوی رسیدنِ رویداد به Sentry را
    // می‌گرفت؛ لاگِ فعالیتِ SDK را در کنسولِ مرورگر نشان می‌دهد. بعد از تأیید حذف شود.
    debug: true,
  });
}

/** آخرین eventId — برای پیوست‌کردن به گزارشِ کاربر (src/shell/SupportWidget.tsx). */
let lastEventId: string | null = null;

export function captureClientError(error: unknown, context: { route?: string; extra?: Record<string, unknown> } = {}): string | null {
  if (!sentryEnabled) return null;
  const eventId = Sentry.captureException(error, {
    tags: { correlationId: getCorrelationId(), route: context.route },
    extra: context.extra,
  });
  lastEventId = eventId;
  return eventId;
}

export function getLastSentryEventId(): string | null {
  return lastEventId;
}
