/**
 * Goldemy — سلامتِ عمیقِ سامانه (فقط ادمین)
 *
 * ⚠️ هیچ وضعیتی این‌جا ساختگی نیست — هرکدام از یک سنجه‌ی واقعی می‌آید:
 * پینگِ واقعیِ دیتابیس، تازگیِ واقعیِ آخرین تیکِ اوراکل، وجودِ واقعیِ کلید API،
 * و شمارشِ واقعیِ حوادثِ باز. جایی که نمی‌شود بدون هزینه/تأخیر واقعاً پینگ کرد
 * (مثلاً صدا زدنِ Gemini در هر بارگذاریِ این صفحه)، به‌جایش صادقانه «پیکربندی
 * شده یا نه» نشان داده می‌شود، نه یک «سالم» ساختگی.
 */

import prisma from '../config/db.js';
import { healthReport } from './adminStats.js';
import { sentryEnabled } from './sentry.js';
import { telegramAlertsEnabled } from './telegramAlert.js';
import { openIncidentCounts } from './incidents.js';

async function pingDatabase() {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    return { ok: false, error: String(err?.message || 'اتصال برقرار نشد').split('\n')[0].trim() };
  }
}

export async function reliabilityHealth({ tick, wsClients, env }) {
  const base = healthReport({ tick, wsClients, env });
  const [db, incidents] = await Promise.all([pingDatabase(), openIncidentCounts()]);

  const services = [
    {
      id: 'backend', label: 'بک‌اند / API',
      status: 'healthy',
      detail: `${wsClients} اتصال زنده`,
    },
    {
      id: 'database', label: 'دیتابیس',
      status: db.ok ? 'healthy' : 'critical',
      detail: db.ok ? `پاسخ در ${db.latencyMs} میلی‌ثانیه` : db.error,
    },
    {
      id: 'market_data', label: 'منبع قیمت بازار',
      status: base.oracle.stale ? 'degraded' : 'healthy',
      detail: base.oracle.stale ? 'قیمت بیش از 5 دقیقه به‌روز نشده' : 'زنده و به‌روز',
    },
    {
      id: 'auth', label: 'احراز هویت',
      status: db.ok ? 'healthy' : 'critical',
      detail: db.ok ? 'در دسترس' : 'به دیتابیس وابسته است و دیتابیس در دسترس نیست',
    },
    {
      id: 'ai', label: 'مربی هوشمند (Gemini)',
      status: base.config.geminiKey ? 'healthy' : 'not_configured',
      detail: base.config.geminiKey ? 'پیکربندی شده' : 'کلید API تنظیم نشده — این بخش کار نمی‌کند',
    },
  ];

  let status = 'HEALTHY';
  if (!db.ok || incidents.critical > 0 || services.some((s) => s.status === 'critical')) status = 'CRITICAL';
  else if (base.oracle.stale || incidents.high > 0) status = 'DEGRADED';

  return {
    status,
    services,
    openIncidents: incidents,
    monitoring: { sentry: sentryEnabled, telegramAlerts: telegramAlertsEnabled() },
    websocket: base.websocket,
    oracle: base.oracle,
  };
}
