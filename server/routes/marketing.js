/**
 * Goldemy — مرکز بازاریابی هوشمند: API ادمین
 *
 * ⚠️ همان قواعدِ امنیتیِ admin.js اینجا هم برقرارند: requireAdmin روی همه‌ی
 * مسیرها، هر عملیاتِ تغییردهنده در AuditLog (از طریق audit())، و هیچ‌جا
 * توکنِ بات تلگرام نه خوانده و نه برگردانده می‌شود (اصلاً در دیتابیس نیست).
 */

import express from 'express';
import prisma from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireAdmin, requireScope, audit } from '../middleware/requireAdmin.js';
import { validateChannelInput } from '../services/marketing/channels.js';
import { CONTENT_TYPES, CONTENT_TYPE_IDS, CONTENT_STATUSES, ALWAYS_REQUIRE_APPROVAL, FULL_AUTO_ELIGIBLE } from '../services/marketing/contentTypes.js';
import { checkContentQuality, QUALITY_THRESHOLD } from '../services/marketing/qualityCheck.js';
import { generateContentVariants } from '../services/marketing/contentGenerator.js';
import { PriceService } from '../services/priceService.js';
import {
  isAutomationEnabled, setAutomationEnabled, publishContentNow, sendTestMessage, retryContent,
} from '../services/marketing/scheduler.js';
import { tehranDayStart, nextTehranClockTime } from '../services/marketing/tehranTime.js';
import { normalizeTime, MAX_SLOTS_PER_DAY, DAY_NAMES } from '../services/marketing/plan.js';

const CONTENT_PAGE_SIZE = 20;

/** نزدیک‌ترین ساعتِ ترجیحیِ آینده‌ی کانال — نه همیشه اولی. */
function nextPreferredTime(preferredTimes) {
  const times = Array.isArray(preferredTimes) && preferredTimes.length ? preferredTimes : ['09:00'];
  return times.map((t) => nextTehranClockTime(t)).reduce((a, b) => (a.getTime() <= b.getTime() ? a : b));
}

export function createMarketingRoutes() {
  const router = express.Router();
  router.use(authMiddleware, requireAdmin, requireScope('marketing'));

  // ══════════════════════════════════════════════
  // فرادادهٔ ثابت — برای ساختِ فرم‌های فرانت‌اند
  // ══════════════════════════════════════════════
  router.get('/meta', (_req, res) => {
    res.json({
      contentTypes: CONTENT_TYPES,
      contentStatuses: CONTENT_STATUSES,
      alwaysRequireApproval: ALWAYS_REQUIRE_APPROVAL,
      fullAutoEligible: FULL_AUTO_ELIGIBLE,
      qualityThreshold: QUALITY_THRESHOLD,
    });
  });

  // ══════════════════════════════════════════════
  // کلیدِ سراسری
  // ══════════════════════════════════════════════
  router.get('/settings', async (_req, res, next) => {
    try {
      res.json({ automationEnabled: await isAutomationEnabled() });
    } catch (err) { next(err); }
  });

  router.post('/settings', async (req, res, next) => {
    try {
      const enabled = Boolean(req.body?.automationEnabled);
      await setAutomationEnabled(enabled, req.admin);
      res.json({ automationEnabled: enabled });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // داشبورد
  // ══════════════════════════════════════════════
  router.get('/dashboard', async (_req, res, next) => {
    try {
      const since = tehranDayStart();
      const weekAgo = new Date(since.getTime() - 6 * 24 * 60 * 60 * 1000);

      const [drafts, waitingApproval, scheduled, publishedToday, failed, weekPublished, byType] = await Promise.all([
        prisma.marketingContent.count({ where: { status: 'DRAFT' } }),
        prisma.marketingContent.count({ where: { status: 'REVIEW' } }),
        prisma.marketingContent.count({ where: { status: 'SCHEDULED' } }),
        prisma.marketingContent.count({ where: { status: 'PUBLISHED', publishedAt: { gte: since } } }),
        prisma.marketingContent.count({ where: { status: 'FAILED' } }),
        prisma.marketingContent.findMany({
          where: { status: 'PUBLISHED', publishedAt: { gte: weekAgo } },
          select: { channelId: true, type: true },
        }),
        prisma.marketingContent.groupBy({
          by: ['type'],
          where: { status: 'PUBLISHED', publishedAt: { gte: weekAgo } },
          _count: { type: true },
        }),
      ]);

      const perChannel = {};
      for (const row of weekPublished) perChannel[row.channelId] = (perChannel[row.channelId] || 0) + 1;

      res.json({
        automationEnabled: await isAutomationEnabled(),
        today: { drafts, waitingApproval, scheduled, published: publishedToday, failed },
        week: {
          published: weekPublished.length,
          perChannel,
          byType: byType.map((r) => ({ type: r.type, count: r._count.type })),
        },
      });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // کانال‌ها
  // ══════════════════════════════════════════════
  router.get('/channels', async (_req, res, next) => {
    try {
      const channels = await prisma.marketingChannel.findMany({
        orderBy: { createdAt: 'asc' },
        include: { _count: { select: { contents: true } } },
      });
      res.json({ channels });
    } catch (err) { next(err); }
  });

  router.post('/channels', async (req, res, next) => {
    try {
      const check = validateChannelInput(req.body);
      if (!check.ok) return res.status(400).json({ error: check.error });

      const exists = await prisma.marketingChannel.findUnique({ where: { slug: check.data.slug } });
      if (exists) return res.status(400).json({ error: 'کانالی با همین شناسه از قبل وجود دارد.' });

      const channel = await prisma.marketingChannel.create({ data: check.data });
      await audit(req.admin, 'marketing.channel.create', { targetId: channel.id, detail: { name: channel.name } });
      res.json({ channel });
    } catch (err) { next(err); }
  });

  router.put('/channels/:id', async (req, res, next) => {
    try {
      const existing = await prisma.marketingChannel.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'کانال یافت نشد.' });

      const check = validateChannelInput(req.body, { partial: true });
      if (!check.ok) return res.status(400).json({ error: check.error });

      if (check.data.slug && check.data.slug !== existing.slug) {
        const clash = await prisma.marketingChannel.findUnique({ where: { slug: check.data.slug } });
        if (clash) return res.status(400).json({ error: 'کانالی با همین شناسه از قبل وجود دارد.' });
      }

      const channel = await prisma.marketingChannel.update({ where: { id: existing.id }, data: check.data });
      await audit(req.admin, 'marketing.channel.update', { targetId: channel.id, detail: { fields: Object.keys(check.data) } });
      res.json({ channel });
    } catch (err) { next(err); }
  });

  router.post('/channels/:id/disable', async (req, res, next) => {
    try {
      const existing = await prisma.marketingChannel.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'کانال یافت نشد.' });
      const channel = await prisma.marketingChannel.update({ where: { id: existing.id }, data: { isActive: !existing.isActive } });
      await audit(req.admin, 'marketing.channel.toggle', { targetId: channel.id, detail: { isActive: channel.isActive } });
      res.json({ channel });
    } catch (err) { next(err); }
  });

  /** پیامِ تستِ اتصال — فقط بعدِ تأییدِ صریحِ ادمین (دکمه‌ی جدا در فرانت). */
  router.post('/channels/:id/test-connection', async (req, res, next) => {
    try {
      const channel = await prisma.marketingChannel.findUnique({ where: { id: req.params.id } });
      if (!channel) return res.status(404).json({ error: 'کانال یافت نشد.' });

      await sendTestMessage(channel);
      await audit(req.admin, 'marketing.channel.test_connection', { targetId: channel.id });
      res.json({ ok: true, message: 'پیامِ تست فرستاده شد. نتیجه‌ی نهایی چند لحظه‌ی دیگر روی همین کانال به‌روزرسانی می‌شود.' });
    } catch (err) {
      res.status(502).json({ error: 'ارسالِ پیامِ تست ناموفق بود: ' + (err?.message || 'خطای نامشخص') });
    }
  });

  // ══════════════════════════════════════════════
  // برنامه‌ریزیِ هفتگی
  // ══════════════════════════════════════════════
  router.get('/plan', async (req, res, next) => {
    try {
      const channelId = req.query.channelId ? String(req.query.channelId) : undefined;
      const items = await prisma.marketingPlanItem.findMany({
        where: channelId ? { channelId } : {},
        orderBy: [{ channelId: 'asc' }, { dayOfWeek: 'asc' }],
      });
      res.json({ items });
    } catch (err) { next(err); }
  });

  router.put('/plan', async (req, res, next) => {
    try {
      const channelId = String(req.body?.channelId || '');
      const channel = await prisma.marketingChannel.findUnique({ where: { id: channelId } });
      if (!channel) return res.status(400).json({ error: 'کانال یافت نشد.' });

      const items = Array.isArray(req.body?.items) ? req.body.items : [];

      /**
       * ⚠️ اعتبارسنجی *پیش* از تراکنش انجام می‌شود و ساعت هم نرمال می‌شود.
       *
       * 🐛 پیش‌تر کلیدِ یکتا `[channelId, dayOfWeek]` بود، یعنی هر روز دقیقاً
       * یک ردیف. حالا ساعت جزو کلید است و اگر دو اسلاتِ یک روز ساعتِ یکسان
       * داشته باشند، تراکنش وسطِ کار می‌شکست — پس تکراری همین‌جا گرفته
       * می‌شود، با پیامی که می‌گوید کدام ساعت.
       */
      const normalized = [];
      const seen = new Set();
      for (const item of items) {
        const dayOfWeek = Math.floor(Number(item.dayOfWeek));
        if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
          return res.status(400).json({ error: 'روزِ هفته نامعتبر است.' });
        }
        if (!CONTENT_TYPE_IDS.includes(item.contentType)) {
          return res.status(400).json({ error: 'نوعِ محتوا نامعتبر است.' });
        }
        const timeOfDay = normalizeTime(item.timeOfDay);
        if (!timeOfDay) {
          return res.status(400).json({ error: 'ساعت را به شکلِ 09:00 بنویس.' });
        }
        const key = `${dayOfWeek}:${timeOfDay}`;
        if (seen.has(key)) {
          return res.status(400).json({ error: `${DAY_NAMES[dayOfWeek]} دو اسلات سرِ ساعتِ ${timeOfDay} دارد.` });
        }
        seen.add(key);
        normalized.push({ dayOfWeek, timeOfDay, contentType: item.contentType, topic: item.topic || null, isActive: item.isActive !== false });
      }

      const perDay = {};
      for (const item of normalized) perDay[item.dayOfWeek] = (perDay[item.dayOfWeek] || 0) + 1;
      for (const [day, count] of Object.entries(perDay)) {
        if (count > MAX_SLOTS_PER_DAY) {
          return res.status(400).json({ error: `${DAY_NAMES[day]} بیشتر از ${MAX_SLOTS_PER_DAY} اسلات دارد.` });
        }
      }

      /**
       * ⚠️ پنل کلِ برنامه را می‌فرستد، پس این جایگزینیِ کامل است نه افزودن.
       * بدونِ `deleteMany`، اسلاتی که ادمین حذف کرده بود در دیتابیس می‌ماند و
       * فردا محتوا می‌ساخت — در حالی که در پنل دیده نمی‌شد.
       */
      await prisma.$transaction(async (tx) => {
        await tx.marketingPlanItem.deleteMany({ where: { channelId } });
        for (const item of normalized) {
          await tx.marketingPlanItem.create({ data: { channelId, ...item } });
        }
      });

      await audit(req.admin, 'marketing.plan.update', { targetId: channelId, detail: { count: normalized.length } });
      const saved = await prisma.marketingPlanItem.findMany({
        where: { channelId },
        orderBy: [{ dayOfWeek: 'asc' }, { timeOfDay: 'asc' }],
      });
      res.json({ items: saved });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // محتوا — تولید، صف تأیید، زمان‌بندی، انتشار
  // ══════════════════════════════════════════════

  router.post('/content/generate', async (req, res, next) => {
    try {
      const channel = await prisma.marketingChannel.findUnique({ where: { id: String(req.body?.channelId || '') } });
      if (!channel) return res.status(400).json({ error: 'کانال یافت نشد.' });
      if (!CONTENT_TYPE_IDS.includes(req.body?.type)) return res.status(400).json({ error: 'نوعِ محتوا نامعتبر است.' });

      const topic = req.body?.topic ? String(req.body.topic).trim() : undefined;
      const tone = req.body?.tone ? String(req.body.tone).trim() : undefined;
      const length = req.body?.length ? Math.floor(Number(req.body.length)) : undefined;

      const created = await generateDrafts({
        channel, type: req.body.type, topic, tone, length, createdBy: req.admin.id,
      });

      await audit(req.admin, 'marketing.content.generate', {
        targetId: channel.id, detail: { type: req.body.type, count: created.length },
      });
      res.json({ variants: created });
    } catch (err) {
      const status = err?.status || 502;
      res.status(status).json({ error: err?.message || 'تولیدِ محتوا ناموفق بود.' });
    }
  });

  router.post('/content', async (req, res, next) => {
    try {
      const channel = await prisma.marketingChannel.findUnique({ where: { id: String(req.body?.channelId || '') } });
      if (!channel) return res.status(400).json({ error: 'کانال یافت نشد.' });
      if (!CONTENT_TYPE_IDS.includes(req.body?.type)) return res.status(400).json({ error: 'نوعِ محتوا نامعتبر است.' });
      const body = String(req.body?.body || '').trim();
      if (!body) return res.status(400).json({ error: 'متنِ محتوا لازم است.' });

      const quality = checkContentQuality({ title: req.body?.title, body, cta: req.body?.cta, topic: req.body?.topic }, channel, []);
      const content = await prisma.marketingContent.create({
        data: {
          channelId: channel.id, type: req.body.type,
          topic: req.body?.topic ? String(req.body.topic).trim() : null,
          title: req.body?.title ? String(req.body.title).trim() : null,
          body, cta: req.body?.cta ? String(req.body.cta).trim() : null,
          mediaUrl: req.body?.mediaUrl ? String(req.body.mediaUrl).trim() : null,
          status: 'DRAFT', aiGenerated: false,
          qualityScore: quality.score, qualityIssues: quality.issues,
          createdBy: req.admin.id,
        },
      });
      await audit(req.admin, 'marketing.content.create', { targetId: content.id, detail: { channelId: channel.id, type: content.type } });
      res.json({ content });
    } catch (err) { next(err); }
  });

  router.get('/content', async (req, res, next) => {
    try {
      // صفِ انتشار در فرانت با تب‌های ادغام‌شده کار می‌کند (مثلاً «منتظرِ تأیید» هم
      // REVIEW هم APPROVED را نشان می‌دهد) — پس status می‌تواند لیستِ جداشده‌با-کاما باشد.
      const statusList = String(req.query.status || '').split(',').map((s) => s.trim()).filter((s) => CONTENT_STATUSES.includes(s));
      const channelId = req.query.channelId ? String(req.query.channelId) : undefined;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const where = { ...(statusList.length ? { status: { in: statusList } } : {}), ...(channelId ? { channelId } : {}) };

      const [total, rows] = await Promise.all([
        prisma.marketingContent.count({ where }),
        prisma.marketingContent.findMany({
          where, orderBy: { updatedAt: 'desc' },
          skip: (page - 1) * CONTENT_PAGE_SIZE, take: CONTENT_PAGE_SIZE,
          include: { channel: { select: { id: true, name: true, slug: true } } },
        }),
      ]);
      res.json({ total, page, pageSize: CONTENT_PAGE_SIZE, contents: rows });
    } catch (err) { next(err); }
  });

  router.put('/content/:id', async (req, res, next) => {
    try {
      const existing = await prisma.marketingContent.findUnique({ where: { id: req.params.id }, include: { channel: true } });
      if (!existing) return res.status(404).json({ error: 'محتوا یافت نشد.' });
      if (!['DRAFT', 'REVIEW', 'APPROVED'].includes(existing.status)) {
        return res.status(400).json({ error: 'فقط محتوایی که هنوز منتشر یا زمان‌بندی نشده قابلِ ویرایش است.' });
      }

      const data = {};
      if (req.body?.title !== undefined) data.title = req.body.title ? String(req.body.title).trim() : null;
      if (req.body?.body !== undefined) data.body = String(req.body.body || '').trim();
      if (req.body?.cta !== undefined) data.cta = req.body.cta ? String(req.body.cta).trim() : null;
      if (req.body?.topic !== undefined) data.topic = req.body.topic ? String(req.body.topic).trim() : null;
      if (req.body?.mediaUrl !== undefined) data.mediaUrl = req.body.mediaUrl ? String(req.body.mediaUrl).trim() : null;

      const merged = { ...existing, ...data };
      const quality = checkContentQuality(merged, existing.channel, []);
      data.qualityScore = quality.score;
      data.qualityIssues = quality.issues;

      const content = await prisma.marketingContent.update({ where: { id: existing.id }, data });
      await audit(req.admin, 'marketing.content.edit', { targetId: content.id });
      res.json({ content });
    } catch (err) { next(err); }
  });

  router.delete('/content/:id', async (req, res, next) => {
    try {
      const existing = await prisma.marketingContent.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'محتوا یافت نشد.' });
      if (['PUBLISHING', 'PUBLISHED'].includes(existing.status)) {
        return res.status(400).json({ error: 'محتوای منتشرشده یا در حالِ انتشار قابلِ حذف نیست.' });
      }
      await audit(req.admin, 'marketing.content.delete', { targetId: existing.id });
      await prisma.marketingContent.delete({ where: { id: existing.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.post('/content/:id/approve', async (req, res, next) => {
    try {
      const existing = await prisma.marketingContent.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'محتوا یافت نشد.' });
      if (!['DRAFT', 'REVIEW'].includes(existing.status)) return res.status(400).json({ error: 'فقط پیش‌نویس یا منتظرِ تأیید قابلِ تأیید است.' });

      // 🐛 تا امروز این‌جا فقط status = APPROVED می‌شد — ولی زمان‌بند فقط
      // SCHEDULED را برمی‌دارد (scheduler.js). یعنی ادمین «تأیید» می‌زد، ظاهراً
      // کار تمام بود، و محتوا تا ابد منتشر نمی‌شد. تأیید بدونِ زمان، تصمیمی
      // است که هیچ‌وقت اجرا نمی‌شود؛ پس همین‌جا زمانش هم گذاشته می‌شود.
      const channel = await prisma.marketingChannel.findUnique({ where: { id: existing.channelId } });
      const content = await prisma.marketingContent.update({
        where: { id: existing.id },
        data: {
          status: 'SCHEDULED',
          approvedBy: req.admin.id,
          scheduledAt: existing.scheduledAt ?? nextPreferredTime(channel?.preferredTimes),
        },
      });
      await audit(req.admin, 'marketing.content.approve', { targetId: content.id, detail: { scheduledAt: content.scheduledAt } });
      res.json({ content });
    } catch (err) { next(err); }
  });

  router.post('/content/:id/reject', async (req, res, next) => {
    try {
      const existing = await prisma.marketingContent.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'محتوا یافت نشد.' });
      if (['PUBLISHING', 'PUBLISHED'].includes(existing.status)) return res.status(400).json({ error: 'محتوای منتشرشده قابلِ رد کردن نیست.' });

      const content = await prisma.marketingContent.update({ where: { id: existing.id }, data: { status: 'CANCELLED' } });
      await audit(req.admin, 'marketing.content.reject', { targetId: content.id, detail: { note: req.body?.note || null } });
      res.json({ content });
    } catch (err) { next(err); }
  });

  router.post('/content/:id/schedule', async (req, res, next) => {
    try {
      const existing = await prisma.marketingContent.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'محتوا یافت نشد.' });
      if (!['DRAFT', 'REVIEW', 'APPROVED'].includes(existing.status)) {
        return res.status(400).json({ error: 'فقط محتوای تأییدنشده/تأییدشده قابلِ زمان‌بندی است.' });
      }
      const scheduledAt = new Date(req.body?.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime())) return res.status(400).json({ error: 'زمانِ انتشار نامعتبر است.' });
      if (scheduledAt.getTime() < Date.now() - 60000) return res.status(400).json({ error: 'زمانِ انتشار نمی‌تواند در گذشته باشد.' });

      const content = await prisma.marketingContent.update({
        where: { id: existing.id },
        data: { status: 'SCHEDULED', scheduledAt, approvedBy: existing.approvedBy || req.admin.id },
      });
      await audit(req.admin, 'marketing.content.schedule', { targetId: content.id, detail: { scheduledAt } });
      res.json({ content });
    } catch (err) { next(err); }
  });

  /** انتشارِ فوری — عمداً بدونِ چکِ kill switch (اقدامِ صریحِ ادمین با تأییدِ فرانت‌اند). */
  router.post('/content/:id/publish-now', async (req, res, next) => {
    try {
      const result = await publishContentNow(req.params.id, req.admin);
      res.json(result);
    } catch (err) {
      res.status(err?.status || 500).json({ error: err.message });
    }
  });

  router.post('/content/:id/retry', async (req, res, next) => {
    try {
      const content = await retryContent(req.params.id, req.admin);
      res.json({ content });
    } catch (err) {
      res.status(err?.status || 500).json({ error: err.message });
    }
  });

  // ══════════════════════════════════════════════
  // تقویمِ محتوا — لیستِ گروه‌بندی‌شده بر اساسِ تاریخ (نه گریدِ کامل)
  // ══════════════════════════════════════════════
  router.get('/calendar', async (req, res, next) => {
    try {
      const from = req.query.from ? new Date(req.query.from) : new Date();
      const to = req.query.to ? new Date(req.query.to) : new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
      const rows = await prisma.marketingContent.findMany({
        where: {
          OR: [
            { status: 'SCHEDULED', scheduledAt: { gte: from, lte: to } },
            { status: 'PUBLISHED', publishedAt: { gte: from, lte: to } },
          ],
        },
        orderBy: [{ scheduledAt: 'asc' }, { publishedAt: 'asc' }],
        include: { channel: { select: { id: true, name: true, slug: true } } },
      });
      res.json({ items: rows });
    } catch (err) { next(err); }
  });

  return router;
}
