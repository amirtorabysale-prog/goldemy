/**
 * Goldemy — Sentry (بک‌اند)
 *
 * ⚠️ کاملاً اختیاری و مبتنی بر متغیر محیطی است. بدون SENTRY_DSN، این ماژول
 * هیچ کاری نمی‌کند و هیچ درخواستی به بیرون نمی‌رود — محیط توسعه‌ی محلی هیچ‌وقت
 * چیزی به یک پروژه‌ی Sentی واقعی نمی‌فرستد، مگر عمداً پیکربندی شود.
 *
 * ⚠️ حریم خصوصی: sendDefaultPii همیشه false است — کوکی/هدر/آی‌پی خام هیچ‌وقت
 * خودکار فرستاده نمی‌شود. بافتارِ کاربر فقط شناسه‌ی داخلی است (captureServerError)،
 * نه شماره تلفن یا توکن.
 */

import * as Sentry from '@sentry/node';
import { appRelease } from './release.js';

const DSN = process.env.SENTRY_DSN || '';

export const sentryEnabled = Boolean(DSN);

export function initSentry() {
  if (!sentryEnabled) return;
  Sentry.init({
    dsn: DSN,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
    release: appRelease(),
    // نمونه‌برداریِ کم‌هزینه؛ با SENTRY_TRACES_SAMPLE_RATE در Railway قابل تنظیم است.
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    sendDefaultPii: false,
  });
}

/**
 * یک خطای سرور را با بافتارِ امن (بدون توکن/رمز/داده‌ی پرداخت) به Sentry می‌فرستد.
 * همیشه fire-and-forget است — اگر Sentry پیکربندی نشده باشد، بی‌صدا هیچ کاری نمی‌کند.
 */
export function captureServerError(err, context = {}) {
  if (!sentryEnabled) return null;
  return Sentry.withScope((scope) => {
    if (context.severity) scope.setTag('severity', context.severity);
    if (context.route) scope.setTag('route', context.route);
    if (context.feature) scope.setTag('feature', context.feature);
    if (context.correlationId) scope.setTag('correlationId', context.correlationId);
    if (context.userId) scope.setUser({ id: context.userId });
    return Sentry.captureException(err);
  });
}

export function captureServerMessage(message, context = {}) {
  if (!sentryEnabled) return null;
  return Sentry.withScope((scope) => {
    if (context.severity) scope.setTag('severity', context.severity);
    if (context.feature) scope.setTag('feature', context.feature);
    return Sentry.captureMessage(message, context.level || 'info');
  });
}
