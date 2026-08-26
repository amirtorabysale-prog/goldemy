/**
 * Goldemy — رکوردهای داخلیِ حادثه
 *
 * ⚠️ این جایگزینِ Sentry نیست — فقط لایه‌ی عملیاتیِ گلدمی روی آن است: «همین حالا
 * چند حادثه‌ی باز داریم و کدام‌ها؟» فقط خطاهای CRITICAL/HIGH این‌جا ردیف
 * می‌گیرند (server/middleware/errorHandler.js و server/services/incidentReporter.js
 * تعیین می‌کنند)؛ MEDIUM/LOW فقط در Sentry/لاگ می‌مانند تا این جدول با نویز پر نشود.
 *
 * ⚠️ fingerprint یعنی «همین خطا، از همین منبع و مسیر» — با هر بار دیدنش فقط
 * occurrences/lastSeenAt به‌روز می‌شود، نه ردیف تازه. یعنی یک باگِ تکرارشونده
 * صد بار در جدول ننشسته، یک بار نشسته با شمارنده‌ی صد.
 */

import prisma from '../config/db.js';
import { createHash } from 'node:crypto';

const MAX_AFFECTED_IDS = 200;
export const INCIDENT_STATUSES = ['NEW', 'INVESTIGATING', 'FIXED', 'IGNORED'];

function fingerprintFor({ source, route, title }) {
  return createHash('sha1').update(`${source}::${route || ''}::${title}`).digest('hex');
}

function withAffectedUsers(row) {
  const ids = Array.isArray(row.affectedUserIds) ? row.affectedUserIds : [];
  return { ...row, affectedUsers: ids.length, affectedUserIds: undefined };
}

/**
 * یک وقوعِ تازه از یک خطا را ثبت می‌کند — یا حادثه‌ی تازه می‌سازد، یا شمارنده‌ی
 * موجود را بالا می‌برد. برگشتِ `isNew` تعیین می‌کند آیا لایه‌ی بالاتر باید
 * هشدار (تلگرام) بفرستد یا نه — فقط برای اولین دیدن.
 */
export async function recordIncident({ severity, source, route, title, release, userId, sentryEventId }) {
  const fingerprint = fingerprintFor({ source, route, title });
  const now = new Date();
  const existing = await prisma.incident.findUnique({ where: { fingerprint } });

  if (!existing) {
    const created = await prisma.incident.create({
      data: {
        fingerprint, title: String(title).slice(0, 300), severity, source, route: route || null,
        release: release || null, sentryEventId: sentryEventId || null,
        affectedUserIds: userId ? [userId] : [],
        firstSeenAt: now, lastSeenAt: now, occurrences: 1,
      },
    });
    // ⚠️ id برمی‌گردد چون اعلانِ تلگرام روی همان پیام دکمه‌ی «حل شد» می‌گذارد و
    // بدونِ شناسه، آن دکمه نمی‌داند کدام حادثه را ببندد.
    return { isNew: true, id: created.id };
  }

  const ids = Array.isArray(existing.affectedUserIds) ? existing.affectedUserIds : [];
  const nextIds = userId && !ids.includes(userId) && ids.length < MAX_AFFECTED_IDS ? [...ids, userId] : ids;
  // اگر قبلاً حل‌شده/نادیده‌گرفته‌شده بود و دوباره رخ داد، یعنی برگشته —
  // به NEW برمی‌گردد تا از چشمِ ادمین نیفتد.
  const reopened = existing.status === 'FIXED' || existing.status === 'IGNORED';

  await prisma.incident.update({
    where: { id: existing.id },
    data: {
      lastSeenAt: now,
      occurrences: { increment: 1 },
      affectedUserIds: nextIds,
      release: release || existing.release,
      sentryEventId: sentryEventId || existing.sentryEventId,
      ...(reopened ? { status: 'NEW', resolvedAt: null, resolvedBy: null } : {}),
    },
  });
  return { isNew: false, reopened };
}

export async function listIncidents({ status, severity, page = 1, pageSize = 25 } = {}) {
  const where = {
    ...(status ? { status } : {}),
    ...(severity ? { severity } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.incident.count({ where }),
    prisma.incident.findMany({ where, orderBy: { lastSeenAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  return { total, page, pageSize, incidents: rows.map(withAffectedUsers) };
}

export async function getIncident(id) {
  const row = await prisma.incident.findUnique({ where: { id } });
  return row ? withAffectedUsers(row) : null;
}

export async function updateIncidentStatus(id, { status, notes, actor }) {
  if (!INCIDENT_STATUSES.includes(status)) {
    const err = new Error(`وضعیت نامعتبر. مجاز: ${INCIDENT_STATUSES.join('، ')}`);
    err.statusCode = 400;
    throw err;
  }
  const resolved = status === 'FIXED' || status === 'IGNORED';
  const row = await prisma.incident.update({
    where: { id },
    data: {
      status,
      ...(notes != null ? { notes: String(notes).slice(0, 2000) } : {}),
      resolvedAt: resolved ? new Date() : null,
      resolvedBy: resolved ? actor.phone : null,
    },
  });
  return withAffectedUsers(row);
}

/** شمارشِ حوادثِ باز — برای تعیینِ وضعیتِ کلیِ سامانه و نشانِ روی تب. */
export async function openIncidentCounts() {
  const [critical, high] = await Promise.all([
    prisma.incident.count({ where: { severity: 'CRITICAL', status: { in: ['NEW', 'INVESTIGATING'] } } }),
    prisma.incident.count({ where: { severity: 'HIGH', status: { in: ['NEW', 'INVESTIGATING'] } } }),
  ]);
  return { critical, high };
}
