/**
 * Goldemy — پنل ادمین
 *
 * ⚠️ چند قاعده‌ی امنیتی که کلِ این فایل رویشان بنا شده:
 *
 * ۱. هیچ مسیری بدون requireAdmin نیست، و نقش هر بار از دیتابیس خوانده می‌شود.
 * ۲. هر عملیات تغییردهنده در AuditLog ثبت می‌شود.
 * ۳. ادمین نمی‌تواند نقشِ خودش را عوض کند یا خودش را پاک کند — وگرنه یک اشتباه
 *    ساده می‌تواند آخرین ادمین سامانه را از بین ببرد.
 * ۴. هیچ‌جا کد OTP، توکن یا کلید API برنمی‌گردد.
 */

import express from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireAdmin, requireScope, audit, isBootstrapAdmin } from '../middleware/requireAdmin.js';
import { overview, dailySeries, healthReport, tehranDayStart } from '../services/adminStats.js';
import { INITIAL_RIAL_BALANCE, computePortfolio } from '../services/portfolio.js';
import { detectPatterns } from '../services/patterns.js';
import { evaluateCommitment } from '../services/commitments.js';
import { importHistory, probeSources, assessCandleQuality, INTERVALS, MAX_DATASET_CANDLES, MIN_SCENARIO_CANDLES, SOURCES } from '../services/goldHistory.js';
import { adminTestCleanupEnabled, datasetDeletionDecision, summarizeDatasetDependencies } from '../services/adminDataset.js';
import { normalizeOptions, normalizeQuestionMedia, normalizeQuestionType, BLANK } from '../services/lessonQuiz.js';
import { normalizeCriteria } from '../services/exerciseScore.js';
import { PRACTICE_KINDS } from '../services/practiceRubric.js';
import { duplicateQuestionKeys, parseQuestionCsv, questionQualityFlags } from '../services/questionBank.js';
import { qualityMetrics, versionSnapshot } from '../services/questionAnalytics.js';
import { draftVersionData } from '../services/scenarioVersion.js';
import { publishChecklist, validateScenarioRules } from '../services/scenarioRules.js';
import { backfillMarketHistory, marketHistoryCoverage } from '../services/marketHistory.js';
import { PLAN_IDS } from '../services/plans.js';
import {
  listContentForAdmin, getContentItem, getContentHistory,
  updateContentItem, revertContentToDefault, revertContentToHistory, ContentValidationError,
} from '../services/siteContent.js';
import { NAMESPACES } from '../services/siteContentRegistry.js';
import { reliabilityHealth } from '../services/reliability.js';
import { listIncidents, updateIncidentStatus, INCIDENT_STATUSES } from '../services/incidents.js';
import { SEVERITY_LEVELS } from '../services/severity.js';
import { summarizeTourAnalytics } from '../services/hugoTour.js';
import { PRESETS, SECTIONS, fullScopes, normalizeScopes } from '../services/adminScopes.js';
import { MAX_QUESTIONS, SAMPLE_TEXT, parseQuestionText } from '../services/questionParser.js';
import { BLOCK_TYPES, normalizeContentBlocks } from '../services/lessonBlocks.js';
import { seedMehdiTestCourse } from '../services/seedMehdiCourse.js';

const USER_PAGE_SIZE = 25;
const REPORT_PAGE_SIZE = 25;

export function createAdminRoutes({ getTick, getWsClientCount }) {
  const router = express.Router();
  router.use(express.text({ type: ['text/csv', 'application/csv'], limit: '2mb' }));
  router.use(authMiddleware, requireAdmin, requireScope());

  /** قابلیت‌های خطرناک هر بار از محیط سرور خوانده می‌شوند؛ فرانت‌اند مرجع مجوز نیست. */
  const adminCapabilities = () => ({ testCleanup: adminTestCleanupEnabled() });

  /** آیا کاربر جاری ادمین است — فرانت‌اند با این تصمیم می‌گیرد منو را نشان بدهد. */
  router.get('/me', (req, res) => {
    res.json({
      admin: {
        id: req.admin.id,
        phone: req.admin.phone,
        role: 'admin',
        bootstrap: req.admin.bootstrap,
        // ⚠️ رابط با همین تصمیم می‌گیرد کدام تب را نشان بدهد — ولی مرجعِ مجوز
        // نیست. هر درخواست دوباره سمت سرور سنجیده می‌شود؛ دستکاری این مقدار در
        // مرورگر فقط تبی می‌سازد که همه‌ی درخواست‌هایش ۴۰۳ می‌گیرد.
        scopes: req.admin.scopes,
      },
      sections: SECTIONS,
      capabilities: adminCapabilities(),
    });
  });

  /** نقشِ مؤثر — شماره‌های ADMIN_PHONES حتی با role=user در دیتابیس ادمین‌اند. */
  const withEffectiveRole = (u) => (isBootstrapAdmin(u.phone) ? { ...u, role: 'admin' } : u);

  // ── داشبورد ──
  router.get('/overview', async (_req, res, next) => {
    try {
      const [users, trades, analyses] = await Promise.all([
        prisma.user.findMany({ select: { id: true, phone: true, createdAt: true, isVerified: true, role: true } }),
        prisma.trade.findMany({ select: { userId: true, createdAt: true, status: true, leverage: true, stopLoss: true } }),
        prisma.tradeAnalysis.findMany({ select: { userId: true, createdAt: true } }),
      ]);
      const withRoles = users.map(withEffectiveRole);
      res.json({
        overview: overview({ users: withRoles, trades, analyses }),
        series: dailySeries(users, trades, { days: 14 }),
      });
    } catch (err) { next(err); }
  });

  // ── تحلیلِ تورهای راهنمای هوگو ──
  router.get('/hugo-tour-analytics', async (_req, res, next) => {
    try {
      res.json({ tours: await summarizeTourAnalytics() });
    } catch (err) { next(err); }
  });

  // ── سلامت سامانه ──
  router.get('/health', async (_req, res, next) => {
    try {
      const [candles, historyCandles, plans, commitments, logs] = await Promise.all([
        prisma.marketCandle.count(),
        prisma.marketHistoryCandle.count(),
        prisma.dailyPlan.count(),
        prisma.commitment.count(),
        prisma.auditLog.count(),
      ]);
      res.json({
        ...healthReport({ tick: getTick(), wsClients: getWsClientCount(), env: process.env }),
        tables: { candles, historyCandles, plans, commitments, auditLogs: logs },
      });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // 🩺 سلامت سیستم — سنجه‌های واقعی + حوادثِ داخلی
  // این جایگزینِ Sentry نیست؛ فقط لایه‌ی عملیاتیِ گلدمی رویش (server/services/reliability.js).
  // ══════════════════════════════════════════════
  router.get('/reliability/health', async (_req, res, next) => {
    try {
      res.json(await reliabilityHealth({ tick: getTick(), wsClients: getWsClientCount(), env: process.env }));
    } catch (err) { next(err); }
  });

  router.get('/incidents', async (req, res, next) => {
    try {
      const status = INCIDENT_STATUSES.includes(req.query.status) ? req.query.status : undefined;
      const severity = SEVERITY_LEVELS.includes(req.query.severity) ? req.query.severity : undefined;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      res.json(await listIncidents({ status, severity, page }));
    } catch (err) { next(err); }
  });

  router.post('/incidents/:id/status', async (req, res, next) => {
    try {
      const updated = await updateIncidentStatus(req.params.id, {
        status: req.body?.status,
        notes: req.body?.notes,
        actor: req.admin,
      });
      await audit(req.admin, 'incident.status', { targetId: req.params.id, detail: { status: req.body?.status } });
      res.json(updated);
    } catch (err) { next(err); }
  });

  // ── فهرست کاربران ──
  router.get('/users', async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim();
      const page = Math.max(1, parseInt(req.query.page) || 1);

      const where = q
        ? { OR: [{ phone: { contains: q } }, { displayName: { contains: q, mode: 'insensitive' } }] }
        : {};

      const [total, rows] = await Promise.all([
        prisma.user.count({ where }),
        prisma.user.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * USER_PAGE_SIZE,
          take: USER_PAGE_SIZE,
          // 🛡️ فیلدها صریح انتخاب می‌شوند. با select: undefined هر ستون تازه‌ای
          // که بعداً به User اضافه شود خودبه‌خود لو می‌رفت.
          select: {
            id: true, phone: true, displayName: true, role: true, isVerified: true,
            createdAt: true, avatarId: true, plan: true, planExpiresAt: true,
            tradingDNA: { select: { totalTrades: true, winRate: true, disciplineScore: true } },
            _count: { select: { trades: true, aiMessages: true, tradeAnalyses: true } },
          },
        }),
      ]);

      res.json({ total, page, pageSize: USER_PAGE_SIZE, users: rows.map(withEffectiveRole) });
    } catch (err) { next(err); }
  });

  // ── پرونده‌ی یک کاربر ──
  router.get('/users/:id', async (req, res, next) => {
    try {
      const id = req.params.id;
      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true, phone: true, displayName: true, email: true, role: true, isVerified: true,
          createdAt: true, avatarId: true, tradingDNA: true,
          plan: true, planExpiresAt: true, planActivatedAt: true,
        },
      });
      if (!user) return res.status(404).json({ error: 'کاربر یافت نشد.' });
      const bootstrap = isBootstrapAdmin(user.phone);

      const [trades, plans, commitment, analyses, tick] = await Promise.all([
        prisma.trade.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 50 }),
        prisma.dailyPlan.findMany({ where: { userId: id }, orderBy: { date: 'desc' }, take: 10 }),
        prisma.commitment.findFirst({ where: { userId: id, resolvedAt: null }, orderBy: { createdAt: 'desc' } }),
        prisma.tradeAnalysis.count({ where: { userId: id } }),
        getTick(),
      ]);

      const closed = trades.filter((t) => t.status === 'closed');
      const portfolio = await computePortfolio(prisma, id, tick?.price || 0);

      res.json({
        user: { ...withEffectiveRole(user), bootstrap },
        portfolio: { rialBalance: portfolio.rialBalance, goldBalance: portfolio.goldBalance, blockedMargin: portfolio.blockedMargin, openPositions: portfolio.positions.length },
        trades,
        plans,
        commitment: commitment ? { ...commitment, evaluation: evaluateCommitment(commitment, closed, []) } : null,
        patterns: detectPatterns(closed),
        analysesCount: analyses,
      });
    } catch (err) { next(err); }
  });

  // ── تغییر نقش ──
  router.post('/users/:id/role', async (req, res, next) => {
    try {
      const id = req.params.id;
      const role = req.body?.role;
      if (role !== 'admin' && role !== 'user') return res.status(400).json({ error: 'نقش نامعتبر است.' });
      if (id === req.admin.id) return res.status(400).json({ error: 'نقش خودت را نمی‌توانی عوض کنی.' });

      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, role: true } });
      if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });
      // شماره‌های ADMIN_PHONES از طریق API قابل تنزل نیستند؛ آن فهرست فقط با
      // متغیر محیطی عوض می‌شود.
      if (role === 'user' && isBootstrapAdmin(target.phone)) {
        return res.status(400).json({ error: 'این شماره در ADMIN_PHONES تعریف شده و از اینجا قابل تغییر نیست.' });
      }

      // ⚠️ ادمینِ تازه با دستِ خالی وارد می‌شود، نه با همه‌چیز. اگر ارشد
      // دسترسی نداده باشد، پنل را باز می‌کند و هیچ تبی نمی‌بیند — که درست
      // است: دسترسی باید آگاهانه داده شود، نه پیش‌فرض باشد.
      // و با تنزل به کاربر، دسترسی‌ها پاک می‌شوند تا اگر روزی دوباره ادمین شد،
      // دسترسیِ قدیمی‌اش بی‌سروصدا برنگردد.
      const scopes = role === 'admin' ? normalizeScopes(req.body?.scopes) : {};

      await prisma.user.update({ where: { id }, data: { role, adminScopes: scopes } });
      await audit(req.admin, 'role.change', { targetId: id, targetPhone: target.phone, detail: { from: target.role, to: role, scopes } });
      res.json({ ok: true, role, scopes });
    } catch (err) { next(err); }
  });

  /**
   * ── سطح‌بندی دسترسی ادمین‌ها ──
   *
   * ⚠️ هر دو مسیر در `SUPER_ONLY` هستند و `requireScope` پیش از رسیدن به
   * این‌جا هر کسی جز ارشد را رد می‌کند. اگر این‌طور نبود، ادمینِ محدود
   * می‌توانست دسترسیِ خودش را بالا ببرد و کلِ سطح‌بندی بی‌معنی می‌شد.
   */
  router.get('/admins', async (_req, res, next) => {
    try {
      const rows = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true, phone: true, displayName: true, adminScopes: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      });
      res.json({
        // ارشدها از متغیر محیطی می‌آیند و ممکن است اصلاً `role=admin` نباشند،
        // پس جداگانه علامت می‌خورند.
        admins: rows.map((u) => ({
          id: u.id,
          phone: u.phone,
          displayName: u.displayName,
          bootstrap: isBootstrapAdmin(u.phone),
          scopes: isBootstrapAdmin(u.phone) ? fullScopes() : normalizeScopes(u.adminScopes),
          createdAt: u.createdAt,
        })),
        sections: SECTIONS,
        presets: PRESETS,
      });
    } catch (err) { next(err); }
  });

  router.post('/users/:id/scopes', async (req, res, next) => {
    try {
      const id = req.params.id;
      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, role: true, adminScopes: true } });
      if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });
      if (target.role !== 'admin') return res.status(400).json({ error: 'این کاربر ادمین نیست. اول نقشش را ادمین کن.' });
      if (isBootstrapAdmin(target.phone)) {
        return res.status(400).json({ error: 'این شماره مدیر ارشد است و دسترسی‌اش از ADMIN_PHONES می‌آید، نه از اینجا.' });
      }

      const scopes = normalizeScopes(req.body?.scopes);
      await prisma.user.update({ where: { id }, data: { adminScopes: scopes } });
      await audit(req.admin, 'admin.scopes', {
        targetId: id, targetPhone: target.phone,
        detail: { from: normalizeScopes(target.adminScopes), to: scopes },
      });
      res.json({ ok: true, scopes });
    } catch (err) { next(err); }
  });

  /**
   * ── فعال‌سازی دستیِ اشتراک ──
   *
   * هیچ درگاه پرداختی وصل نیست؛ این تنها راهِ فعال‌شدنِ یک پلن است — بعد از
   * احراز پرداخت (بیرون از سایت، معمولاً از روی گزارشِ category=subscription
   * در تب پشتیبانی). expiresAt اختیاری است؛ خالی یعنی همیشگی.
   */
  router.post('/users/:id/plan', async (req, res, next) => {
    try {
      const id = req.params.id;
      const plan = req.body?.plan;
      if (!PLAN_IDS.includes(plan)) return res.status(400).json({ error: 'پلن نامعتبر است.' });

      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, plan: true } });
      if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });

      let planExpiresAt = null;
      if (req.body?.expiresAt) {
        const parsed = new Date(req.body.expiresAt);
        if (Number.isNaN(parsed.getTime())) return res.status(400).json({ error: 'تاریخ انقضا نامعتبر است.' });
        planExpiresAt = parsed;
      }

      await prisma.user.update({
        where: { id },
        data: { plan, planExpiresAt, planActivatedAt: plan === 'free' ? null : new Date() },
      });
      await audit(req.admin, 'plan.change', {
        targetId: id, targetPhone: target.phone,
        detail: { from: target.plan, to: plan, expiresAt: planExpiresAt },
      });
      res.json({ ok: true, plan, planExpiresAt });
    } catch (err) { next(err); }
  });

  // ── ریست حساب کاربر ──
  router.post('/users/:id/reset', async (req, res, next) => {
    try {
      const id = req.params.id;
      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true } });
      if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });

      const removed = await prisma.$transaction(async (tx) => {
        const { count } = await tx.trade.deleteMany({ where: { userId: id } });
        await tx.commitment.deleteMany({ where: { userId: id } });
        await tx.dailyPlan.deleteMany({ where: { userId: id } });
        await tx.tradeAnalysis.deleteMany({ where: { userId: id } });
        await tx.userTradingDNA.deleteMany({ where: { userId: id } });
        return count;
      });

      await audit(req.admin, 'user.reset', { targetId: id, targetPhone: target.phone, detail: { tradesRemoved: removed } });
      res.json({ ok: true, tradesRemoved: removed, balance: INITIAL_RIAL_BALANCE });
    } catch (err) { next(err); }
  });

  // ── حذف کاربر ──
  router.delete('/users/:id', async (req, res, next) => {
    try {
      const id = req.params.id;
      if (id === req.admin.id) return res.status(400).json({ error: 'خودت را نمی‌توانی حذف کنی.' });

      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, role: true } });
      if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });
      if (isBootstrapAdmin(target.phone)) {
        return res.status(400).json({ error: 'این شماره در ADMIN_PHONES تعریف شده و قابل حذف نیست.' });
      }

      // ⚠️ سیاهه *قبل* از حذف نوشته می‌شود: بعدش شماره‌ی کاربر دیگر وجود ندارد
      // و رکورد سیاهه بی‌معنا می‌شد.
      await audit(req.admin, 'user.delete', { targetId: id, targetPhone: target.phone, detail: { role: target.role } });
      await prisma.user.delete({ where: { id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  // ── اعلان سراسری ──
  router.get('/announcements', async (_req, res, next) => {
    try {
      res.json({ announcements: await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }) });
    } catch (err) { next(err); }
  });

  router.post('/announcements', async (req, res, next) => {
    try {
      const title = String(req.body?.title || '').trim();
      const body = String(req.body?.body || '').trim();
      const tone = ['info', 'warning', 'success'].includes(req.body?.tone) ? req.body.tone : 'info';
      if (!title || !body) return res.status(400).json({ error: 'عنوان و متن اعلان لازم است.' });
      if (title.length > 80 || body.length > 400) return res.status(400).json({ error: 'عنوان حداکثر ۸۰ و متن حداکثر ۴۰۰ نویسه.' });

      // فقط یک اعلان فعال: دو نوار روی هم فقط کاربر را گیج می‌کند.
      await prisma.announcement.updateMany({ where: { active: true }, data: { active: false } });
      const created = await prisma.announcement.create({ data: { title, body, tone, createdBy: req.admin.phone } });
      await audit(req.admin, 'announcement.create', { detail: { id: created.id, title, tone } });
      res.json({ announcement: created });
    } catch (err) { next(err); }
  });

  router.post('/announcements/:id/toggle', async (req, res, next) => {
    try {
      const current = await prisma.announcement.findUnique({ where: { id: req.params.id } });
      if (!current) return res.status(404).json({ error: 'اعلان یافت نشد.' });
      if (!current.active) await prisma.announcement.updateMany({ where: { active: true }, data: { active: false } });
      const updated = await prisma.announcement.update({ where: { id: current.id }, data: { active: !current.active } });
      await audit(req.admin, 'announcement.toggle', { detail: { id: current.id, active: updated.active } });
      res.json({ announcement: updated });
    } catch (err) { next(err); }
  });

  router.delete('/announcements/:id', async (req, res, next) => {
    try {
      await audit(req.admin, 'announcement.delete', { detail: { id: req.params.id } });
      await prisma.announcement.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // 🆘 پشتیبانی (گزارش مشکل / درخواست اشتراک)
  // ══════════════════════════════════════════════

  /** فقط برای نشانِ روی تبِ ناوبری — سبک نگه داشته شده تا با هر رفرشِ منو صدا زدنش مشکلی نسازد. */
  router.get('/support/open-count', async (_req, res, next) => {
    try {
      res.json({ count: await prisma.issueReport.count({ where: { status: 'open' } }) });
    } catch (err) { next(err); }
  });

  router.get('/support/reports', async (req, res, next) => {
    try {
      const status = ['open', 'reviewed', 'resolved'].includes(req.query.status) ? req.query.status : undefined;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const where = status ? { status } : {};

      const [total, rows] = await Promise.all([
        prisma.issueReport.count({ where }),
        prisma.issueReport.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * REPORT_PAGE_SIZE,
          take: REPORT_PAGE_SIZE,
          include: { user: { select: { phone: true, displayName: true } } },
        }),
      ]);

      res.json({ total, page, pageSize: REPORT_PAGE_SIZE, reports: rows });
    } catch (err) { next(err); }
  });

  router.post('/support/reports/:id/status', async (req, res, next) => {
    try {
      const status = req.body?.status;
      if (!['open', 'reviewed', 'resolved'].includes(status)) return res.status(400).json({ error: 'وضعیت نامعتبر است.' });

      const current = await prisma.issueReport.findUnique({ where: { id: req.params.id } });
      if (!current) return res.status(404).json({ error: 'گزارش یافت نشد.' });

      const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 500) : undefined;
      const updated = await prisma.issueReport.update({
        where: { id: current.id },
        data: {
          status,
          resolvedAt: status === 'resolved' ? new Date() : null,
          ...(adminNote !== undefined ? { adminNote } : {}),
        },
      });
      await audit(req.admin, 'support.status', { targetId: current.id, detail: { from: current.status, to: status } });
      res.json({ report: updated });
    } catch (err) { next(err); }
  });

  // ── تاریخچهٔ بلندمدت ترمینال ──
  router.get('/market-history/coverage', async (_req, res, next) => {
    try {
      res.json({ coverage: await marketHistoryCoverage(prisma) });
    } catch (err) { next(err); }
  });

  router.post('/market-history/backfill', async (req, res, next) => {
    try {
      const tick = getTick();
      const currentPrice = Number(tick?.price);
      if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
        return res.status(503).json({ error: 'قیمت معتبر بازار هنوز آماده نیست. چند لحظه بعد دوباره امتحان کن.' });
      }
      const days = Math.min(365, Math.max(7, Math.floor(Number(req.body?.days) || 365)));
      const result = await backfillMarketHistory(prisma, { days, currentPrice });
      await audit(req.admin, 'market-history.backfill', {
        detail: { days, saved: result.results.reduce((sum, item) => sum + item.saved, 0) },
      });
      res.status(result.ok ? 200 : 502).json(result.ok ? result : {
        ...result,
        error: 'هیچ منبعی برای ساخت تاریخچهٔ ترمینال دادهٔ قابل استفاده برنگرداند.',
      });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // 🎓 داده و سناریوی آموزشی
  // ══════════════════════════════════════════════
  //
  // ⚠️ این مسیرها فقط برای ادمین‌اند و محتوای آموزشی می‌سازند. سناریوها تا وقتی
  // published نشده‌اند به هیچ کاربری نشان داده نمی‌شوند.

  /** گزینه‌های واردکردن — فرانت‌اند از همین می‌سازد، نه از فهرست هاردکدشده. */
  router.get('/history/options', (_req, res) => {
    res.json({
      intervals: Object.keys(INTERVALS),
      maxCandles: MAX_DATASET_CANDLES,
      // فرم سناریو باید همین عدد را نشان بدهد، نه یک عدد ثابتِ کپی‌شده که
      // روزی با سرور اختلاف پیدا کند.
      minCandles: MIN_SCENARIO_CANDLES,
      sources: SOURCES.map((s) => ({ id: s.id, label: s.label, intervals: Object.keys(s.intervals) })),
    });
  });

  /**
   * آزمایش دسترسی به منابع تاریخچه.
   *
   * ⚠️ بدون این، وقتی واردکردن شکست می‌خورد هیچ راهی نیست بفهمی مشکل از کدام
   * منبع است — شبکه‌ی سرورِ استقرار با شبکه‌ی توسعه فرق دارد و از بیرون قابل
   * حدس زدن نیست. اولین بار که این قابلیت روی سرور واقعی امتحان شد، فقط پیام
   * «خطا در ارتباط با سرور» دیده شد و همین نبودِ تشخیص، عیب‌یابی را کور کرد.
   */
  router.get('/history/probe', async (_req, res) => {
    const results = await probeSources();
    res.json({ sources: results, anyAvailable: results.some((r) => r.ok) });
  });

  /**
   * واردکردن یک بازه‌ی تاریخی به‌عنوان دیتاست تازه.
   *
   * منبع فعلاً انس جهانی است، نه مظنه. بایگانی مظنه از حالا در حال انباشت است
   * (CANDLE_RETENTION_DAYS) ولی تا پر شدنش ماه‌ها طول می‌کشد. رفتار FOMO و شکست
   * کاذب روی هر نمودار قیمتی یکسان است، و منبع در خود دیتاست برچسب می‌خورد تا
   * هیچ‌وقت وانمود نشود مظنه است.
   */
  router.post('/history/import', async (req, res, next) => {
    try {
      const title = String(req.body?.title || '').trim();
      if (!title || title.length > 120) return res.status(400).json({ error: 'عنوان دیتاست لازم است.' });

      const result = await importHistory({
        interval: req.body?.interval,
        startTime: req.body?.startTime,
        endTime: req.body?.endTime,
      });
      if (!result.ok) {
        // ۴۰۰ فقط وقتی ورودی ایراد دارد؛ شکستِ منابع بیرونی ۵۰۲ است تا ادمین
        // بداند مشکل از سایت نیست. جزئیاتِ هر منبع هم برمی‌گردد.
        const upstream = Array.isArray(result.attempts) && result.attempts.length > 0;
        return res.status(upstream ? 502 : 400).json({ error: result.error, attempts: result.attempts });
      }

      const dataset = await prisma.scenarioDataset.create({
        data: { title, ...result.dataset },
      });
      await audit(req.admin, 'dataset.import', {
        detail: { id: dataset.id, title, source: dataset.source, candles: result.dataset.candles.length },
      });

      res.json({ dataset: describeDataset(dataset), source: dataset.source });
    } catch (err) {
      // 🐛 هر خطای پیش‌بینی‌نشده اینجا هم باید JSON بدهد. پیش‌تر به هندلر
      // سراسری می‌رفت و در production فقط «خطای داخلی سرور» می‌گفت — یعنی
      // ادمین هیچ سرنخی از علت نداشت.
      res.status(502).json({
        error: `واردکردن ناموفق بود: ${err?.message || 'خطای نامشخص'}`,
      });
    }
  });

  const datasetRelations = {
    scenarios: {
      select: {
        id: true, title: true, status: true, published: true,
        _count: { select: { attempts: true } },
      },
    },
    _count: { select: { scenarios: true, exercises: true } },
  };

  /** فهرست دیتاست‌ها — همراه وابستگی‌ها، بدون آرایه‌ی سنگین کندل‌ها. */
  router.get('/datasets', async (_req, res, next) => {
    try {
      const rows = await prisma.scenarioDataset.findMany({
        orderBy: { createdAt: 'desc' },
        include: datasetRelations,
      });
      res.json({ datasets: rows.map(describeDataset), capabilities: adminCapabilities() });
    } catch (err) { next(err); }
  });

  /** کندل‌های یک دیتاست — برای پیش‌نمایش روی چارت هنگام برچسب‌گذاری. */
  router.get('/datasets/:id/candles', async (req, res, next) => {
    try {
      const row = await prisma.scenarioDataset.findUnique({
        where: { id: req.params.id },
        include: datasetRelations,
      });
      if (!row) return res.status(404).json({ error: 'دیتاست یافت نشد.' });
      res.json({ candles: row.candles, timeframe: row.timeframe, dataset: describeDataset(row) });
    } catch (err) { next(err); }
  });

  /**
   * حذف دیتاست دو مرحله‌ای است:
   * - بدون cascade فقط وضعیت وابستگی‌ها را برمی‌گرداند.
   * - با cascade، سناریوهای بدون سابقه را همراه دیتاست پاک می‌کند.
   * سوابق واقعی کاربر و دیتاست تمرین هرگز با یک کلیک نابود نمی‌شوند.
   */
  router.delete('/datasets/:id', async (req, res, next) => {
    try {
      const dataset = await prisma.scenarioDataset.findUnique({
        where: { id: req.params.id },
        include: datasetRelations,
      });
      if (!dataset) return res.status(404).json({ error: 'دیتاست یافت نشد.' });

      const dependencies = summarizeDatasetDependencies(dataset);
      const cascade = String(req.query.cascade || '') === 'true';
      const force = String(req.query.force || '') === 'true';
      const testCleanup = adminTestCleanupEnabled();
      if (force && !testCleanup) {
        return res.status(403).json({
          error: 'حذف سابقه‌های کاربر غیرفعال است. این قابلیت فقط با ADMIN_TEST_CLEANUP=true در دوره تست فعال می‌شود.',
          code: 'TEST_CLEANUP_DISABLED',
        });
      }

      const decision = datasetDeletionDecision(dependencies, { cascade, force, testCleanup });
      if (!decision.allowed) {
        return res.status(409).json({
          error: decision.message,
          code: decision.code,
          dependencies,
          canRetryWithCascade: decision.code === 'CONFIRM_CASCADE',
        });
      }

      let removedAttempts = 0;
      try {
        const result = await prisma.$transaction(async (tx) => {
          let attempts = 0;
          if (force && dependencies.attemptCount > 0) {
            const scenarioIds = dataset.scenarios.map((scenario) => scenario.id);
            if (scenarioIds.length > 0) {
              const deleted = await tx.attempt.deleteMany({ where: { scenarioId: { in: scenarioIds } } });
              attempts = deleted.count;
            }
          }
          if (dependencies.scenarioCount > 0) {
            await tx.scenario.deleteMany({ where: { datasetId: dataset.id } });
          }
          await tx.scenarioDataset.delete({ where: { id: dataset.id } });
          return { attempts };
        });
        removedAttempts = result.attempts;
      } catch (error) {
        if (error?.code === 'P2003') {
          return res.status(409).json({
            error: 'در همین لحظه سابقه یا وابستگی تازه‌ای برای این دیتاست ثبت شد. صفحه را تازه کن و دوباره بررسی کن.',
            code: 'DEPENDENCY_CHANGED',
          });
        }
        throw error;
      }

      await audit(req.admin, force ? 'dataset.test_cleanup' : 'dataset.delete', {
        detail: {
          id: dataset.id,
          title: dataset.title,
          scenariosRemoved: dependencies.scenarioCount,
          attemptsRemoved: removedAttempts,
        },
      });
      res.json({
        ok: true,
        forceDeleted: force,
        removedScenarios: dependencies.scenarioCount,
        removedAttempts,
      });
    } catch (err) { next(err); }
  });

  // ── سناریوها ──

  const adminScenarioInclude = {
    dataset: { select: { title: true, timeframe: true, source: true } },
    lesson: { select: { id: true, title: true } },
    _count: { select: { attempts: true } },
  };

  router.get('/scenarios', async (_req, res, next) => {
    try {
      const rows = await prisma.scenario.findMany({
        orderBy: { createdAt: 'desc' },
        include: adminScenarioInclude,
      });
      res.json({ scenarios: rows.map(describeAdminScenario), capabilities: adminCapabilities() });
    } catch (err) { next(err); }
  });

  /** جزئیات کامل یک سناریو برای بازکردن همان Draft در Scenario Studio. */
  router.get('/scenarios/:id', async (req, res, next) => {
    try {
      const scenario = await prisma.scenario.findUnique({
        where: { id: req.params.id },
        include: adminScenarioInclude,
      });
      if (!scenario) return res.status(404).json({ error: 'سناریو یافت نشد.' });
      res.json({ scenario: describeAdminScenario(scenario) });
    } catch (err) { next(err); }
  });

  router.post('/scenarios', async (req, res, next) => {
    try {
      const check = await validateScenarioInput(req.body, { requireLesson: true });
      if (!check.ok) return res.status(400).json({ error: check.error });

      // Scenario Studio only creates drafts. Publishing remains a deliberate,
      // separate workflow and cannot be smuggled into this endpoint.
      const scenario = await prisma.scenario.create({ data: { ...check.data, published: false, status: 'DRAFT', publishedAt: null } });
      await audit(req.admin, 'scenario.create', {
        detail: { id: scenario.id, title: scenario.title, behavior: scenario.testedBehavior },
      });
      res.json({ scenario });
    } catch (err) { next(err); }
  });

  router.post('/scenarios/:id/clone', async (req, res, next) => {
    try {
      const source = await prisma.scenario.findUnique({ where: { id: req.params.id } });
      if (!source) return res.status(404).json({ error: 'سناریو یافت نشد.' });
      const { id, createdAt, updatedAt, publishedAt, archivedAt, ...copy } = source;
      const scenario = await prisma.scenario.create({ data: { ...copy, title: `${source.title} (کپی)`, status: 'DRAFT', published: false, publishedAt: null, archivedAt: null, version: 1 } });
      await audit(req.admin, 'scenario.clone', { detail: { fromId: id, id: scenario.id } });
      res.json({ scenario, clonedFrom: id });
    } catch (err) { next(err); }
  });

  router.post('/scenarios/:id/publish', async (req, res, next) => {
    try {
      const source = await prisma.scenario.findUnique({ where: { id: req.params.id }, include: { dataset: { select: { candles: true } } } });
      if (!source) return res.status(404).json({ error: 'سناریو یافت نشد.' });
      if (source.status !== 'DRAFT') return res.status(400).json({ error: 'فقط پیش‌نویس قابل انتشار است.' });
      const checklist = publishChecklist(source, Array.isArray(source.dataset.candles) ? source.dataset.candles.length : 0);
      if (!checklist.ok) return res.status(400).json({ error: checklist.message, checklist });
      const { id, dataset, createdAt, updatedAt, publishedAt, archivedAt, ...fields } = source;
      const scenario = await prisma.scenario.create({ data: { ...fields, status: 'PUBLISHED', published: true, publishedAt: new Date(), archivedAt: null } });
      await audit(req.admin, 'scenario.publish', { detail: { draftId: source.id, id: scenario.id, version: scenario.version } });
      res.json({ scenario, publishedFrom: source.id, checklist });
    } catch (err) { next(err); }
  });

  router.put('/scenarios/:id', async (req, res, next) => {
    try {
      const existing = await prisma.scenario.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'سناریو یافت نشد.' });

      const check = await validateScenarioInput({ ...existing, ...req.body });
      if (!check.ok) return res.status(400).json({ error: check.error });

      // Published versions are immutable. Any edit forks a new draft so historical
      // attempts keep both their foreign key and their original meaning.
      if (existing.status === 'PUBLISHED') {
        const scenario = await prisma.scenario.create({
          data: draftVersionData(existing, check.data),
        });
        await audit(req.admin, 'scenario.version.create', { detail: { fromId: existing.id, id: scenario.id, version: scenario.version } });
        return res.json({ scenario, versionedFrom: existing.id });
      }

      const publishing = check.data.published === true;
      if (publishing) {
        const dataset = await prisma.scenarioDataset.findUnique({ where: { id: check.data.datasetId }, select: { candles: true } });
        const checklist = publishChecklist(check.data, Array.isArray(dataset?.candles) ? dataset.candles.length : 0);
        if (!checklist.ok) return res.status(400).json({ error: checklist.message, checklist });
      }
      const scenario = await prisma.scenario.update({
        where: { id: existing.id },
        data: { ...check.data, status: publishing ? 'PUBLISHED' : 'DRAFT', publishedAt: publishing ? (existing.publishedAt ?? new Date()) : null, archivedAt: null },
      });
      await audit(req.admin, 'scenario.update', { detail: { id: scenario.id, published: scenario.published } });
      res.json({ scenario });
    } catch (err) { next(err); }
  });

  router.delete('/scenarios/:id', async (req, res, next) => {
    try {
      const existing = await prisma.scenario.findUnique({
        where: { id: req.params.id },
        include: { _count: { select: { attempts: true } } },
      });
      if (!existing) return res.status(404).json({ error: 'سناریو یافت نشد.' });

      const force = String(req.query.force || '') === 'true';
      const testCleanup = adminTestCleanupEnabled();
      if (force && !testCleanup) {
        return res.status(403).json({
          error: 'حذف سابقه‌های کاربر غیرفعال است. این قابلیت فقط با ADMIN_TEST_CLEANUP=true در دوره تست فعال می‌شود.',
          code: 'TEST_CLEANUP_DISABLED',
        });
      }

      if (existing._count.attempts > 0 && force) {
        let removedAttempts = 0;
        try {
          removedAttempts = await prisma.$transaction(async (tx) => {
            const deleted = await tx.attempt.deleteMany({ where: { scenarioId: existing.id } });
            await tx.scenario.delete({ where: { id: existing.id } });
            return deleted.count;
          });
        } catch (error) {
          if (error?.code === 'P2003') {
            return res.status(409).json({
              error: 'در همین لحظه سابقه تازه‌ای برای این سناریو ثبت شد. صفحه را تازه کن و دوباره تلاش کن.',
              code: 'DEPENDENCY_CHANGED',
            });
          }
          throw error;
        }
        await audit(req.admin, 'scenario.test_cleanup', {
          detail: { id: existing.id, title: existing.title, attemptsRemoved: removedAttempts },
        });
        return res.json({
          ok: true,
          archived: false,
          forceDeleted: true,
          removedAttempts,
        });
      }

      if (existing._count.attempts > 0) {
        const scenario = await prisma.scenario.update({
          where: { id: existing.id }, data: { status: 'ARCHIVED', archivedAt: new Date(), published: false },
        });
        await audit(req.admin, 'scenario.archive', { detail: { id: existing.id, attempts: existing._count.attempts } });
        return res.json({ ok: true, archived: true, scenario });
      }

      await audit(req.admin, 'scenario.delete', { detail: { id: req.params.id } });
      await prisma.scenario.delete({ where: { id: req.params.id } });
      res.json({ ok: true, archived: false, forceDeleted: false, removedAttempts: 0 });
    } catch (err) { next(err); }
  });

  // ══════════════════════════════════════════════
  // درس و آزمون
  // ══════════════════════════════════════════════

  /**
   * درخت کامل محتوا برای ادمین — با درس‌های منتشرنشده و با پاسخ‌های درست.
   *
   * ⚠️ این تنها جایی است که `correct` را برمی‌گرداند و پشت requireAdmin است.
   * مسیر کاربر (server/routes/education.js) هیچ‌وقت چنین کاری نمی‌کند.
   */
  router.get('/courses', async (_req, res, next) => {
    try {
      const courses = await prisma.course.findMany({
        orderBy: { order: 'asc' },
        include: {
          lessons: {
            orderBy: { order: 'asc' },
            include: {
              questionLinks: { orderBy: { order: 'asc' }, include: { question: true } },
              exercises: { orderBy: { order: 'asc' } },
              scenarios: { orderBy: { createdAt: 'asc' }, select: { id: true, title: true, published: true } },
            },
          },
        },
      });
      // ⚠️ فرانت‌اند همچنان lesson.questions می‌خواهد — پیوند بانک فقط سمت
      // سرور است، شکل پاسخ برای پنل ادمین همان قبلی می‌ماند.
      const shaped = courses.map((c) => ({
        ...c,
        lessons: c.lessons.map((l) => ({ ...l, questions: l.questionLinks.map((link) => link.question), questionLinks: undefined })),
      }));
      res.json({ courses: shaped });
    } catch (err) { next(err); }
  });

  router.post('/courses', async (req, res, next) => {
    try {
      const title = String(req.body?.title || '').trim();
      const slug = String(req.body?.slug || '').trim().toLowerCase();
      if (!title) return res.status(400).json({ error: 'عنوان دوره لازم است.' });
      // اسلاگ در آدرس می‌نشیند، پس فقط حروف لاتین و خط تیره.
      if (!/^[a-z0-9-]{2,60}$/.test(slug)) {
        return res.status(400).json({ error: 'شناسه‌ی دوره باید با حروف لاتین کوچک، عدد و خط تیره باشد.' });
      }

      const exists = await prisma.course.findUnique({ where: { slug } });
      if (exists) return res.status(400).json({ error: 'دوره‌ای با همین شناسه وجود دارد.' });

      const course = await prisma.course.create({
        data: {
          slug, title,
          description: req.body?.description || null,
          order: Math.floor(Number(req.body?.order) || 0),
          published: Boolean(req.body?.published),
        },
      });
      await audit(req.admin, 'course.create', { detail: { id: course.id, slug } });
      res.json({ course });
    } catch (err) { next(err); }
  });

  /**
   * دوره‌ی آزمایشیِ استاد مهدی — فقط با همین دکمه، نه در بوتِ سرور.
   * همه‌چیز منتشرنشده ساخته می‌شود و اجرای دوباره چیزی را تکرار نمی‌کند.
   */
  router.post('/courses/seed-mehdi-test', async (req, res, next) => {
    try {
      const summary = await seedMehdiTestCourse(prisma);
      await audit(req.admin, 'course.seed-mehdi-test', { detail: summary });
      res.json({ summary });
    } catch (err) { next(err); }
  });

  router.put('/courses/:id', async (req, res, next) => {
    try {
      const course = await prisma.course.update({
        where: { id: req.params.id },
        data: {
          ...(req.body?.title !== undefined ? { title: String(req.body.title).trim() } : {}),
          ...(req.body?.description !== undefined ? { description: req.body.description || null } : {}),
          ...(req.body?.order !== undefined ? { order: Math.floor(Number(req.body.order) || 0) } : {}),
          ...(req.body?.published !== undefined ? { published: Boolean(req.body.published) } : {}),
        },
      });
      await audit(req.admin, 'course.update', { detail: { id: course.id, published: course.published } });
      res.json({ course });
    } catch (err) { next(err); }
  });

  router.delete('/courses/:id', async (req, res, next) => {
    try {
      await audit(req.admin, 'course.delete', { detail: { id: req.params.id } });
      await prisma.course.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  /** مهارت‌هایی که درس می‌تواند به آن‌ها وصل شود — با نقشه‌ی سناریو هم‌راستا. */
  const SKILLS = [
    'market-basics', 'candlestick-basics', 'market-structure', 'trendline', 'support-resistance',
    'channel', 'breakout', 'pullback', 'stop-loss', 'take-profit', 'risk-size', 'leverage',
    'psychology', 'discipline', 'review',
  ];
  // ⚠️ `blockTypes` هم از همین‌جا می‌آید تا پنل فهرست را کپی نکند. بلوکی که
  // سرور نمی‌شناسد ذخیره نمی‌شود؛ اگر پنل فهرستِ خودش را داشت، مدرس بلوکی
  // می‌ساخت که موقعِ ذخیره بی‌صدا می‌افتاد.
  router.get('/skills', (_req, res) => res.json({ skills: SKILLS, blockTypes: BLOCK_TYPES }));

  function validateLessonInput(input = {}, { partial = false } = {}) {
    const out = {};
    /** بلوک‌هایی که کنار گذاشته شدند — همراهِ پاسخ برمی‌گردد، نه بی‌صدا. */
    let blockProblems = [];

    if (input.title !== undefined || !partial) {
      const title = String(input.title || '').trim();
      if (!title || title.length > 160) return { ok: false, error: 'عنوان درس لازم است.' };
      out.title = title;
    }
    if (input.skill !== undefined || !partial) {
      if (!SKILLS.includes(input.skill)) {
        return { ok: false, error: `مهارت نامعتبر. مجاز: ${SKILLS.join('، ')}` };
      }
      out.skill = input.skill;
    }
    if (input.summary !== undefined) out.summary = input.summary || null;
    if (input.body !== undefined) out.body = input.body || null;
    if (input.videoUrl !== undefined) out.videoUrl = input.videoUrl || null;
    if (input.videoUrl) {
      try { if (new URL(input.videoUrl).protocol !== 'https:') return { ok: false, error: 'آدرس ویدئو باید HTTPS باشد.' }; }
      catch { return { ok: false, error: 'آدرس ویدئو معتبر نیست.' }; }
    }
    if (input.objectives !== undefined) out.objectives = Array.isArray(input.objectives) ? input.objectives.map(String).filter(Boolean).slice(0, 12) : [];
    // ⚠️ بلوک‌ها تمیز می‌شوند، نه اینکه خام ذخیره شوند. پیش از این هر چیزی
    // می‌نشست: یک تایپو در `type` یا آدرسِ `http://` ذخیره می‌شد، در پنل دیده
    // می‌شد، و برای کاربر هیچ‌وقت رندر نمی‌شد — خرابیِ بی‌صدا.
    // `blockProblems` بالاتر برمی‌گردد تا پنل بگوید کدام بلوک نیفتاد و چرا.
    if (input.contentBlocks !== undefined) {
      const normalized = normalizeContentBlocks(input.contentBlocks);
      out.contentBlocks = normalized.blocks;
      blockProblems = normalized.problems;
    }
    for (const [key, fallback] of [['estimatedMinutes', 10], ['quizPassScore', 80], ['exercisePassScore', 70], ['arenaPassScore', 70]]) {
      if (input[key] !== undefined) out[key] = Math.max(1, Math.min(key === 'estimatedMinutes' ? 600 : 100, Math.round(Number(input[key]) || fallback)));
    }
    if (input.exerciseRequired !== undefined) out.exerciseRequired = Boolean(input.exerciseRequired);
    if (input.arenaRequired !== undefined) out.arenaRequired = Boolean(input.arenaRequired);
    if (input.order !== undefined) out.order = Math.floor(Number(input.order) || 0);
    if (input.published !== undefined) out.published = Boolean(input.published);

    return { ok: true, data: out, blockProblems };
  }

  router.post('/lessons', async (req, res, next) => {
    try {
      const course = await prisma.course.findUnique({ where: { id: String(req.body?.courseId || '') } });
      if (!course) return res.status(400).json({ error: 'دوره یافت نشد.' });

      const check = validateLessonInput(req.body);
      if (!check.ok) return res.status(400).json({ error: check.error });

      const lesson = await prisma.lesson.create({ data: { courseId: course.id, ...check.data } });
      await audit(req.admin, 'lesson.create', { detail: { id: lesson.id, title: lesson.title } });
      res.json({ lesson });
    } catch (err) { next(err); }
  });

  router.put('/lessons/:id', async (req, res, next) => {
    try {
      const check = validateLessonInput(req.body, { partial: true });
      if (!check.ok) return res.status(400).json({ error: check.error });

      if (req.body?.published === true) {
        const counts = await prisma.lesson.findUnique({ where: { id: req.params.id }, include: { _count: { select: { questionLinks: true, exercises: true, scenarios: true } } } });
        if (!counts?._count.questionLinks) return res.status(400).json({ error: 'درس بدون آزمون قابل انتشار نیست.' });
        if (counts.exerciseRequired && !counts._count.exercises) return res.status(400).json({ error: 'تمرین الزامی است اما تمرینی به درس وصل نشده.' });
        if (counts.arenaRequired && !counts._count.scenarios) return res.status(400).json({ error: 'میدان تصمیم الزامی است اما سناریویی به درس وصل نشده.' });
      }
      const lesson = await prisma.lesson.update({ where: { id: req.params.id }, data: check.data });
      await audit(req.admin, 'lesson.update', { detail: { id: lesson.id, published: lesson.published } });
      // ⚠️ بلوکِ کنارگذاشته‌شده باید گفته شود. «ذخیره شد» در حالی که سه بلوک
      // بی‌صدا افتاده‌اند، بدترین جور دروغ گفتن به مدرس است.
      res.json({ lesson, blockProblems: check.blockProblems ?? [] });
    } catch (err) { next(err); }
  });

  router.delete('/lessons/:id', async (req, res, next) => {
    try {
      await audit(req.admin, 'lesson.delete', { detail: { id: req.params.id } });
      await prisma.lesson.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  /**
   * ⚠️ سؤال باید دست‌کم دو گزینه داشته باشد و پاسخ درست باید *یکی از همان
   * گزینه‌ها* باشد. بدون این بررسی، سؤالی ساخته می‌شد که هیچ جوابش درست نبود و
   * کاربر هرچه می‌زد صفر می‌گرفت — و هیچ پیامی هم توضیحش نمی‌داد.
   */
  function validateQuestionInput(input = {}) {
    const question = String(input.question || '').trim();
    if (!question) return { ok: false, error: 'صورت سؤال لازم است.' };

    const options = normalizeOptions(input.options);
    if (options.length < 2) return { ok: false, error: 'سؤال باید دست‌کم دو گزینه داشته باشد.' };

    const values = options.map((o) => o.value);
    if (new Set(values).size !== values.length) {
      return { ok: false, error: 'گزینه‌ها نباید مقدار تکراری داشته باشند.' };
    }

    const correct = String(input.correct ?? '');
    if (!values.includes(correct)) {
      return { ok: false, error: 'پاسخ درست باید یکی از همین گزینه‌ها باشد.' };
    }

    const type = normalizeQuestionType(input.type);
    if (type === 'true-false' && !(values.length === 2 && values.includes('true') && values.includes('false'))) {
      return { ok: false, error: 'سؤالِ درست/نادرست باید دقیقاً دو گزینه‌ی «درست» و «نادرست» داشته باشد.' };
    }
    // ⚠️ بدونِ جای خالی، سؤالِ جای‌خالی یک چهارگزینه‌ای است که کاربر نمی‌داند
    // گزینه کجای جمله می‌نشیند.
    if (type === 'fill-blank' && question.split(BLANK).length !== 2) {
      return { ok: false, error: `در سؤالِ جای خالی، صورت سؤال باید دقیقاً یک «${BLANK}» داشته باشد.` };
    }
    const media = normalizeQuestionMedia(input.media);
    if (input.media && !media) {
      return { ok: false, error: 'تصویرِ سؤال نامعتبر است — نشانیِ تصویر باید با https:// شروع شود.' };
    }

    return {
      ok: true,
      data: {
        question, options, correct,
        explanation: input.explanation || null,
        skill: input.skill ? String(input.skill).trim() : null,
        topic: input.topic ? String(input.topic).trim() : null,
        difficulty: ['easy', 'medium', 'hard'].includes(input.difficulty) ? input.difficulty : 'medium',
        type,
        // Prisma برای «پاک کردنِ» ستونِ Json مقدارِ خاص می‌خواهد، نه null.
        media: media ?? Prisma.DbNull,
        status: ['draft', 'published', 'archived'].includes(input.status) ? input.status : 'draft',
        source: input.source ? String(input.source).trim() : null,
        reviewedAt: input.reviewedAt ? new Date(input.reviewedAt) : null,
        order: Math.floor(Number(input.order) || 0),
      },
    };
  }

  /**
   * ساخت سؤال *در دلِ* یک درس — برای سازگاری با فرم قدیمی، ولی حالا در واقع
   * دو کار می‌کند: ساختن سؤال در بانک، و وصل کردنش به همین درس. سؤال از اینجا
   * به بعد مال بانک است؛ هر درسِ هم‌مهارتِ دیگری هم می‌تواند بعداً پیشنهادش
   * بگیرد و وصل کند.
   */
  router.post('/lessons/:id/questions', async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id } });
      if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });

      const check = validateQuestionInput({ skill: lesson.skill, ...req.body });
      if (!check.ok) return res.status(400).json({ error: check.error });

      const maxOrder = await prisma.lessonQuestion.aggregate({ where: { lessonId: lesson.id }, _max: { order: true } });
      // Creation is deliberately a draft-only operation. Publishing is a
      // separate, audited admin review step (also applies to AI callers).
      const q = await prisma.quizQuestion.create({
        data: {
          ...check.data, status: 'draft', reviewedAt: null,
          lessonLinks: { create: { lessonId: lesson.id, order: (maxOrder._max.order ?? -1) + 1 } },
        },
      });
      await audit(req.admin, 'question.create', { detail: { id: q.id, lessonId: lesson.id } });
      res.json({ question: q });
    } catch (err) { next(err); }
  });

  /** ساخت سؤالِ بانک بدون وصل‌شدن فوری به هیچ درسی — برای انباشتنِ بانک از پیش. */
  router.post('/questions', async (req, res, next) => {
    try {
      const check = validateQuestionInput(req.body);
      if (!check.ok) return res.status(400).json({ error: check.error });
      const q = await prisma.quizQuestion.create({ data: { ...check.data, status: 'draft', reviewedAt: null } });
      await audit(req.admin, 'question.create', { detail: { id: q.id, lessonId: null } });
      res.json({ question: q });
    } catch (err) { next(err); }
  });

  /**
   * سؤال‌های بانک که با مهارت/موضوعِ این درس هم‌خوان‌اند و هنوز به آن وصل نشده‌اند.
   * پایه‌ی «پیشنهاد از بانک» در پنل ادمین — به‌جای نوشتن سؤال از صفر برای هر درس.
   */
  router.get('/lessons/:id/questions/suggested', async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id }, select: { id: true, skill: true } });
      if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
      const attached = await prisma.lessonQuestion.findMany({ where: { lessonId: lesson.id }, select: { questionId: true } });
      const excludeIds = attached.map((a) => a.questionId);
      const questions = await prisma.quizQuestion.findMany({
        where: {
          status: { not: 'archived' },
          id: { notIn: excludeIds.length ? excludeIds : undefined },
          ...(req.query.topic ? { topic: String(req.query.topic) } : { skill: lesson.skill }),
        },
        orderBy: { id: 'desc' },
        take: 60,
      });
      res.json({ questions });
    } catch (err) { next(err); }
  });

  /** وصل‌کردنِ سؤال‌های موجودِ بانک به این درس — بدون کپی، همان ردیف. */
  router.post('/lessons/:id/questions/attach', async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id }, select: { id: true } });
      if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
      const ids = [...new Set(Array.isArray(req.body?.questionIds) ? req.body.questionIds.map(String) : [])];
      if (!ids.length) return res.status(400).json({ error: 'حداقل یک سؤال را انتخاب کن.' });
      const valid = await prisma.quizQuestion.findMany({ where: { id: { in: ids } }, select: { id: true } });
      const maxOrder = await prisma.lessonQuestion.aggregate({ where: { lessonId: lesson.id }, _max: { order: true } });
      let next = (maxOrder._max.order ?? -1) + 1;
      let attached = 0;
      for (const { id } of valid) {
        try {
          await prisma.lessonQuestion.create({ data: { lessonId: lesson.id, questionId: id, order: next } });
          next++; attached++;
        } catch (error) { if (error?.code !== 'P2002') throw error; /* از قبل وصل بوده */ }
      }
      await audit(req.admin, 'question.attach', { detail: { lessonId: lesson.id, attached, requested: ids.length } });
      res.json({ attached, requested: ids.length });
    } catch (err) { next(err); }
  });

  /** جدا کردن سؤال از این درس — خودِ سؤال در بانک و درس‌های دیگر دست‌نخورده می‌ماند. */
  router.delete('/lessons/:id/questions/:questionId', async (req, res, next) => {
    try {
      await audit(req.admin, 'question.detach', { detail: { lessonId: req.params.id, questionId: req.params.questionId } });
      await prisma.lessonQuestion.delete({ where: { lessonId_questionId: { lessonId: req.params.id, questionId: req.params.questionId } } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/questions', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const where = {
        ...(req.query.status ? { status: String(req.query.status) } : {}),
        ...(req.query.skill ? { skill: String(req.query.skill) } : {}),
        ...(req.query.topic ? { topic: String(req.query.topic) } : {}),
        ...(req.query.q ? { question: { contains: String(req.query.q), mode: 'insensitive' } } : {}),
      };
      const [total, questions, questionTexts] = await Promise.all([
        prisma.quizQuestion.count({ where }),
        prisma.quizQuestion.findMany({ where, orderBy: { id: 'desc' }, skip: (page - 1) * 50, take: 50, include: { lessonLinks: { include: { lesson: { select: { id: true, title: true, skill: true } } } } } }),
        prisma.quizQuestion.findMany({ select: { question: true } }),
      ]);
      const duplicates = duplicateQuestionKeys(questionTexts);
      res.json({
        total, page,
        questions: questions.map(({ lessonLinks, ...q }) => ({
          ...q, lessons: lessonLinks.map((l) => l.lesson), qualityFlags: questionQualityFlags(q, duplicates),
        })),
      });
    } catch (err) { next(err); }
  });

  /** آمار کیفیت فقط برای ردیف‌های همین صفحه aggregate می‌شود؛ نه کل بانک در حافظه. */
  router.get('/questions/quality', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const pageSize = 25;
      const where = req.query.status ? { status: String(req.query.status) } : {};
      const [total, questions] = await Promise.all([
        prisma.quizQuestion.count({ where }),
        prisma.quizQuestion.findMany({ where, orderBy: { id: 'desc' }, skip: (page - 1) * pageSize, take: pageSize, select: { id: true, question: true, status: true, version: true, difficulty: true, lessonLinks: { select: { lesson: { select: { title: true } } } }, reports: { orderBy: { createdAt: 'desc' }, select: { id: true, reason: true, detail: true, createdAt: true } } } }),
      ]);
      const ids = questions.map((q) => q.id);
      const [exposures, reports] = ids.length ? await Promise.all([
        prisma.questionExposure.groupBy({ by: ['questionId'], where: { questionId: { in: ids } }, _count: { _all: true, answeredAt: true }, _sum: { responseMs: true }, }),
        prisma.questionReport.groupBy({ by: ['questionId'], where: { questionId: { in: ids } }, _count: { _all: true } }),
      ]) : [[], []];
      // Prisma groupBy cannot conditionally count booleans; one small indexed query only for this page.
      const correct = ids.length ? await prisma.questionExposure.groupBy({ by: ['questionId'], where: { questionId: { in: ids }, isCorrect: true }, _count: { _all: true } }) : [];
      const byExposure = new Map(exposures.map((x) => [x.questionId, x]));
      const byReport = new Map(reports.map((x) => [x.questionId, x._count._all]));
      const byCorrect = new Map(correct.map((x) => [x.questionId, x._count._all]));
      res.json({ total, page, pageSize, questions: questions.map(({ lessonLinks, ...q }) => { const x = byExposure.get(q.id); return { ...q, lessonTitles: lessonLinks.map((l) => l.lesson.title), metrics: qualityMetrics({ impressions: x?._count._all, answers: x?._count.answeredAt, correct: byCorrect.get(q.id), responseMs: x?._sum.responseMs, reports: byReport.get(q.id) }) }; }) });
    } catch (err) { next(err); }
  });

  router.get('/questions/:id/versions', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1); const pageSize = 20;
      const [total, versions] = await Promise.all([prisma.questionVersion.count({ where: { questionId: req.params.id } }), prisma.questionVersion.findMany({ where: { questionId: req.params.id }, orderBy: { version: 'desc' }, skip: (page - 1) * pageSize, take: pageSize })]);
      res.json({ total, page, pageSize, versions });
    } catch (err) { next(err); }
  });

  router.post('/questions/:id/disable', async (req, res, next) => {
    try {
      const existing = await prisma.quizQuestion.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'سؤال یافت نشد.' });
      const question = await prisma.$transaction(async (tx) => {
        await tx.questionVersion.upsert({ where: { questionId_version: { questionId: existing.id, version: existing.version } }, create: { questionId: existing.id, version: existing.version, snapshot: versionSnapshot(existing), changedBy: req.admin.phone }, update: {} });
        return tx.quizQuestion.update({ where: { id: existing.id }, data: { status: 'archived', version: { increment: 1 } } });
      });
      await audit(req.admin, 'question.disable', { detail: { id: existing.id, fromVersion: existing.version } });
      res.json({ question });
    } catch (err) { next(err); }
  });

  router.put('/questions/:id', async (req, res, next) => {
    try {
      const existing = await prisma.quizQuestion.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'سؤال یافت نشد.' });
      const check = validateQuestionInput({ ...existing, ...req.body });
      if (!check.ok) return res.status(400).json({ error: check.error });
      if (check.data.status === 'published' && (!check.data.source || !check.data.explanation)) return res.status(400).json({ error: 'انتشار نیازمند منبع و توضیح آموزشی پاسخ است.' });
      const question = await prisma.$transaction(async (tx) => {
        await tx.questionVersion.upsert({ where: { questionId_version: { questionId: existing.id, version: existing.version } }, create: { questionId: existing.id, version: existing.version, snapshot: versionSnapshot(existing), changedBy: req.admin.phone }, update: {} });
        return tx.quizQuestion.update({ where: { id: existing.id }, data: { ...check.data, version: existing.version + 1, ...(check.data.status === 'published' ? { reviewedAt: new Date() } : {}) } });
      });
      res.json({ question });
    } catch (err) { next(err); }
  });

  router.post('/questions/:id/copy', async (req, res, next) => {
    try {
      const q = await prisma.quizQuestion.findUnique({ where: { id: req.params.id } });
      if (!q) return res.status(404).json({ error: 'سؤال یافت نشد.' });
      const { id, createdAt, ...data } = q;
      // ⚠️ ستونِ Json ِ خالی از دیتابیس null برمی‌گردد و Prisma همان null را در
      // create رد می‌کند — بی‌این، کپیِ هر سؤالِ بی‌تصویر خطای ۵۰۰ می‌داد.
      const question = await prisma.quizQuestion.create({ data: { ...data, media: data.media ?? Prisma.DbNull, question: `${q.question} (کپی)`, status: 'draft', version: 1 } });
      res.json({ question });
    } catch (err) { next(err); }
  });

  router.post('/questions/bulk-publish', async (req, res, next) => {
    try {
      const ids = [...new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 500) : [])];
      if (ids.length === 0) return res.status(400).json({ error: 'حداقل یک سؤال را انتخاب کن.' });

      const questions = await prisma.quizQuestion.findMany({
        where: { id: { in: ids } },
        select: { id: true, status: true, source: true, explanation: true },
      });
      const skipped = questions.flatMap((question) => {
        const missing = [
          question.status === 'archived' ? 'سؤال آرشیو است' : null,
          !String(question.source || '').trim() ? 'منبع' : null,
          !String(question.explanation || '').trim() ? 'توضیح آموزشی پاسخ' : null,
        ].filter(Boolean);
        return missing.length ? [{ id: question.id, missing }] : [];
      });
      const blocked = new Set(skipped.map((question) => question.id));
      const eligibleIds = questions.filter((question) => !blocked.has(question.id)).map((question) => question.id);
      const result = eligibleIds.length
        ? await prisma.quizQuestion.updateMany({
          where: { id: { in: eligibleIds } },
          data: { status: 'published', reviewedAt: new Date() },
        })
        : { count: 0 };

      await audit(req.admin, 'question.bulk_publish', {
        detail: { requested: ids.length, updated: result.count, skipped: skipped.length },
      });
      res.json({
        requested: ids.length,
        found: questions.length,
        updated: result.count,
        skipped,
        notFound: ids.filter((id) => !questions.some((question) => question.id === id)),
      });
    } catch (err) { next(err); }
  });

  router.get('/questions/export', async (req, res, next) => {
    try {
      const rows = await prisma.quizQuestion.findMany({ orderBy: { id: 'asc' } });
      if (req.query.format !== 'csv') return res.json({ schemaVersion: 1, questions: rows });
      const quote = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
      const headers = ['question','options','correct','explanation','skill','topic','difficulty','type','status','source','reviewedAt','version'];
      res.type('text/csv').send([headers.join(','), ...rows.map((q) => headers.map((h) => quote(['options'].includes(h) ? JSON.stringify(q[h]) : q[h] instanceof Date ? q[h].toISOString() : q[h])).join(','))].join('\n'));
    } catch (err) { next(err); }
  });

  router.post('/questions/import', async (req, res, next) => {
    try {
      let rows;
      try { rows = typeof req.body === 'string' ? parseQuestionCsv(req.body) : Array.isArray(req.body?.questions) ? req.body.questions : []; }
      catch (error) { return res.status(400).json({ error: error.message }); }
      if (!rows.length || rows.length > 1000) return res.status(400).json({ error: 'فایل باید بین ۱ تا ۱۰۰۰ سؤال داشته باشد.' });
      let created = 0; let attached = 0;
      for (const row of rows) {
        const check = validateQuestionInput({ ...row, status: 'draft' });
        if (!check.ok) continue;
        // lessonId اختیاری است — اگر بود و درس واقعی بود، سؤالِ تازه هم به همان
        // درس وصل می‌شود؛ وگرنه فقط در بانک می‌نشیند تا بعداً از پنل وصل شود.
        const lesson = row.lessonId ? await prisma.lesson.findUnique({ where: { id: String(row.lessonId) }, select: { id: true } }) : null;
        await prisma.quizQuestion.create({
          data: {
            ...check.data, status: 'draft', reviewedAt: null, version: 1,
            ...(lesson ? { lessonLinks: { create: { lessonId: lesson.id, order: 0 } } } : {}),
          },
        });
        created++; if (lesson) attached++;
      }
      res.json({ created, attached, status: 'draft' });
    } catch (err) { next(err); }
  });
  /**
   * ساخت تمرین — رسم خط روند/حمایت‌ومقاومت، یا تمرین «رقمی» (فرم عددی، بدون رسم).
   *
   * ⚠️ نقاط کلیدی / مقدارِ درستِ رقمی، جواب تمرین‌اند. اینجا نوشته می‌شوند و
   * هیچ‌وقت کامل به کاربر فرستاده نمی‌شوند — مسیر کاربر فقط شکلِ سؤال را می‌گوید.
   */
  router.post('/lessons/:id/exercises', async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id } });
      if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });

      const title = String(req.body?.title || '').trim();
      if (!title) return res.status(400).json({ error: 'عنوان تمرین لازم است.' });

      const kind = PRACTICE_KINDS.includes(req.body?.kind) ? req.body.kind : 'draw-trendline';

      // «رقمی» چارت اختیاری دارد (فقط برای زمینه‌ی بصری)؛ رسم چارت الزامی دارد
      // چون بدون کندل هیچ خطی معنا ندارد.
      let dataset = null;
      if (req.body?.datasetId || kind === 'draw-trendline') {
        dataset = await prisma.scenarioDataset.findUnique({
          where: { id: String(req.body?.datasetId || '') },
          select: { id: true, candles: true },
        });
        if (!dataset) return res.status(400).json({ error: 'دیتاست تمرین یافت نشد.' });
      }

      let criteria;
      if (kind === 'draw-trendline') {
        const count = Array.isArray(dataset.candles) ? dataset.candles.length : 0;
        criteria = normalizeCriteria(req.body?.criteria);
        if (criteria.pivots.length < 2) {
          return res.status(400).json({ error: 'دست‌کم دو نقطه‌ی کلیدی لازم است — با یک نقطه خط تعریف نمی‌شود.' });
        }
        const outside = criteria.pivots.filter((p) => p >= count);
        if (outside.length > 0) {
          return res.status(400).json({ error: `این نقطه‌ها بیرون از دیتاست‌اند: ${outside.join('، ')}. دیتاست ${count} کندل دارد.` });
        }
      } else {
        const rubric = Array.isArray(req.body?.criteria?.rubric) ? req.body.criteria.rubric : [];
        if (!rubric.length) return res.status(400).json({ error: 'دست‌کم یک ردیفِ معیار لازم است.' });
        criteria = { rubric: [] };
        for (const row of rubric) {
          const key = String(row?.key || '').trim();
          const expected = Number(row?.expected);
          const tolerance = Number(row?.tolerance);
          const labelFa = String(row?.labelFa || '').trim();
          const unit = row?.unit ? String(row.unit).trim() : null;
          if (!key || !labelFa) return res.status(400).json({ error: 'هر ردیفِ معیار به کلید و برچسبِ فارسی نیاز دارد.' });
          if (!Number.isFinite(expected)) return res.status(400).json({ error: `مقدارِ درستِ «${labelFa}» عدد نیست.` });
          if (!(tolerance > 0)) return res.status(400).json({ error: `تلورانسِ «${labelFa}» باید عددی مثبت باشد.` });
          criteria.rubric.push({ key, expected, tolerance, weight: Math.max(0.1, Number(row?.weight) || 1), labelFa, unit });
        }
      }

      const exercise = await prisma.exercise.create({
        data: {
          lessonId: lesson.id,
          kind,
          title,
          prompt: req.body?.prompt || null,
          datasetId: dataset?.id ?? null,
          criteria,
          order: Math.floor(Number(req.body?.order) || 0),
          required: req.body?.required !== false,
          published: req.body?.published !== false,
        },
      });
      await audit(req.admin, 'exercise.create', { detail: { id: exercise.id, lessonId: lesson.id, kind } });
      res.json({ exercise });
    } catch (err) { next(err); }
  });

  router.delete('/exercises/:id', async (req, res, next) => {
    try {
      await audit(req.admin, 'exercise.delete', { detail: { id: req.params.id } });
      await prisma.exercise.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  /**
   * ── بارگذاری انبوهِ سؤال از متنِ چسبانده‌شده ──
   *
   * دو مسیر عمداً جداست. `parse` هیچ‌چیز نمی‌نویسد و فقط می‌گوید «این را
   * این‌طور خواندم»؛ مدرس پیش‌نمایش را می‌بیند و بعد تصمیم می‌گیرد. بدونِ این
   * جدایی، اولین بارگذاریِ اشتباه صد سؤالِ خراب در بانک می‌گذاشت.
   *
   * ⚠️ متن سمت سرور دوباره پارس می‌شود، نه اینکه خروجیِ پیش‌نمایش را از
   * کلاینت قبول کنیم. وگرنه کلاینت می‌توانست هر چیزی بفرستد.
   */
  router.post('/questions/parse', (req, res) => {
    const text = String(req.body?.text ?? '');
    if (text.length > 500_000) return res.status(400).json({ error: 'متن خیلی بلند است.' });
    const result = parseQuestionText(text);
    res.json({ ...result, sample: SAMPLE_TEXT });
  });

  router.post('/lessons/:id/questions/bulk', async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findUnique({
        where: { id: req.params.id },
        select: { id: true, skill: true, title: true },
      });
      if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });

      const { questions, problems } = parseQuestionText(String(req.body?.text ?? ''));
      if (!questions.length) return res.status(400).json({ error: 'هیچ سؤالِ سالمی در متن پیدا نشد.', problems });
      if (questions.length > MAX_QUESTIONS) return res.status(400).json({ error: `بیشتر از ${MAX_QUESTIONS} سؤال در یک بارگذاری پذیرفته نمی‌شود.` });

      // ⚠️ موضوع پیش‌فرض عنوانِ همان درس است، نه خالی. «زیرمجموعه‌ی موضوعِ
      // مشخص» تنها چیزی است که بعداً پیدا کردنِ سؤال در بانک را ممکن می‌کند؛
      // سؤالِ بی‌موضوع عملاً گم است.
      const topic = String(req.body?.topic || lesson.title).trim();
      const difficulty = ['easy', 'medium', 'hard'].includes(req.body?.difficulty) ? req.body.difficulty : 'medium';
      const source = req.body?.source ? String(req.body.source).trim() : null;

      // ⚠️ جای سؤال‌های تازه بعد از *بیشترین* order است، نه تعدادِ لینک‌ها —
      // همان کاری که `POST /lessons/:id/questions` می‌کند. نسخه‌ی اول `count`
      // می‌گرفت، و وقتی سؤالی از درس برداشته شده بود `count` از بیشترین order
      // کمتر می‌شد: سؤال‌های تازه وسطِ سؤال‌های قبلی می‌نشستند، نه تهِ آن‌ها.
      const maxOrder = await prisma.lessonQuestion.aggregate({ where: { lessonId: lesson.id }, _max: { order: true } });
      const base = (maxOrder._max.order ?? -1) + 1;

      // اول همه اعتبارسنجی، بعد همه نوشتن.
      const rejected = [];
      const valid = [];
      for (const parsed of questions) {
        const check = validateQuestionInput({
          ...parsed, skill: lesson.skill, topic, difficulty, source, status: 'draft',
        });
        if (check.ok) valid.push(check.data);
        else rejected.push({ line: parsed.line, message: check.error, question: parsed.question });
      }

      // ⚠️ همه یا هیچ. نسخه‌ی اول سؤال‌ها را یکی‌یکی می‌ساخت؛ اگر دیتابیس وسطِ
      // کار می‌افتاد، نیمی ذخیره شده بود و پنل «خطا» نشان می‌داد — مدرس دوباره
      // می‌زد و نیمه‌ی اول تکراری می‌شد. شکلِ آرایه‌ایِ `$transaction` است نه
      // تابعی، چون تا ۵۰۰ سؤال از پروکسیِ Railway از سقفِ ۵ ثانیه‌ایِ تراکنشِ
      // تعاملی می‌گذرد.
      await prisma.$transaction(valid.map((data, i) => prisma.quizQuestion.create({
        data: {
          ...data, status: 'draft', reviewedAt: null, version: 1,
          lessonLinks: { create: { lessonId: lesson.id, order: base + i } },
        },
      })));
      const created = valid.length;

      await audit(req.admin, 'question.bulk-import', {
        detail: { lessonId: lesson.id, created, problems: problems.length, rejected: rejected.length },
      });
      // ⚠️ همیشه پیش‌نویس. سؤالِ تازه‌بارگذاری‌شده نباید مستقیم به آزمونِ کاربر
      // برود؛ انتشارش گامِ جداگانه و آگاهانه است (bulk-publish که منبع و توضیح
      // را هم لازم دارد).
      res.json({ created, status: 'draft', topic, skill: lesson.skill, problems, rejected });
    } catch (err) { next(err); }
  });

  /**
   * ── حذف و پنهان‌سازیِ گروهی ──
   *
   * ⚠️ سؤالی که کاربران به آن جواب داده‌اند به‌سادگی حذف نمی‌شود: با آن،
   * `QuestionExposure` هم cascade می‌شود و آمارِ کیفیتِ آن سؤال برای همیشه از
   * بین می‌رود. پیش‌فرض این است که چنین سؤالی رد شود و «آرشیو» پیشنهاد گردد؛
   * حذفِ واقعی فقط با `force` صریح.
   */
  router.post('/questions/bulk-delete', async (req, res, next) => {
    try {
      const ids = [...new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 500) : [])];
      if (!ids.length) return res.status(400).json({ error: 'حداقل یک سؤال را انتخاب کن.' });

      const rows = await prisma.quizQuestion.findMany({
        where: { id: { in: ids } },
        select: { id: true, question: true, _count: { select: { exposures: true } } },
      });
      const used = rows.filter((q) => q._count.exposures > 0);
      const force = req.body?.force === true;
      const deletable = force ? rows : rows.filter((q) => q._count.exposures === 0);

      const result = deletable.length
        ? await prisma.quizQuestion.deleteMany({ where: { id: { in: deletable.map((q) => q.id) } } })
        : { count: 0 };

      await audit(req.admin, 'question.bulk-delete', { detail: { requested: ids.length, deleted: result.count, force } });
      res.json({
        deleted: result.count,
        skipped: force ? [] : used.map((q) => ({ id: q.id, question: q.question, answers: q._count.exposures })),
      });
    } catch (err) { next(err); }
  });

  /** پنهان کردنِ گروهی — آرشیو، که برخلافِ حذف برگشت‌پذیر است. */
  router.post('/questions/bulk-archive', async (req, res, next) => {
    try {
      const ids = [...new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 500) : [])];
      if (!ids.length) return res.status(400).json({ error: 'حداقل یک سؤال را انتخاب کن.' });
      const result = await prisma.quizQuestion.updateMany({
        where: { id: { in: ids }, status: { not: 'archived' } },
        data: { status: 'archived' },
      });
      await audit(req.admin, 'question.bulk-archive', { detail: { requested: ids.length, archived: result.count } });
      res.json({ archived: result.count });
    } catch (err) { next(err); }
  });

  router.delete('/questions/:id', async (req, res, next) => {
    try {
      await audit(req.admin, 'question.delete', { detail: { id: req.params.id } });
      await prisma.quizQuestion.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  // ── سیاهه ──
  router.get('/audit', async (req, res, next) => {
    try {
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const [total, logs] = await Promise.all([
        prisma.auditLog.count(),
        prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * 50, take: 50 }),
      ]);
      res.json({ total, page, logs });
    } catch (err) { next(err); }
  });

  // ── مصرف AI به تفکیک روز ──
  router.get('/ai-usage', async (_req, res, next) => {
    try {
      const since = tehranDayStart(29);
      const rows = await prisma.tradeAnalysis.findMany({
        where: { createdAt: { gte: since } },
        select: { userId: true, createdAt: true },
      });
      const top = new Map();
      for (const r of rows) top.set(r.userId, (top.get(r.userId) || 0) + 1);
      const heaviest = [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
      const users = await prisma.user.findMany({
        where: { id: { in: heaviest.map(([id]) => id) } },
        select: { id: true, phone: true, displayName: true },
      });
      res.json({
        total: rows.length,
        heaviest: heaviest.map(([id, count]) => ({ count, user: users.find((u) => u.id === id) ?? { id } })),
      });
    } catch (err) { next(err); }
  });

  // ── مدیریت محتوا و ظاهر ──
  //
  // فقط کلیدهای رجیستری‌شده در siteContentRegistry.js قابل خواندن/نوشتن‌اند —
  // همان چیزی که تضمین می‌کند ادمین از این راه به هیچ تنظیمِ امنیتی، منطق
  // معاملاتی یا داده‌ی کاربر دسترسی پیدا نکند.
  router.get('/content', async (req, res, next) => {
    try {
      const namespace = NAMESPACES.includes(req.query.namespace) ? req.query.namespace : undefined;
      const items = await listContentForAdmin({ namespace, q: req.query.q });
      res.json({ items, namespaces: NAMESPACES });
    } catch (err) { next(err); }
  });

  router.get('/content/:namespace/:key', async (req, res, next) => {
    try {
      const item = await getContentItem(req.params.namespace, req.params.key);
      if (!item) return res.status(404).json({ error: 'یافت نشد.' });
      res.json(item);
    } catch (err) { next(err); }
  });

  router.get('/content/:namespace/:key/history', async (req, res, next) => {
    try {
      const history = await getContentHistory(req.params.namespace, req.params.key);
      if (history === null) return res.status(404).json({ error: 'یافت نشد.' });
      res.json({ history });
    } catch (err) { next(err); }
  });

  router.put('/content/:namespace/:key', async (req, res, next) => {
    try {
      const item = await updateContentItem(req.params.namespace, req.params.key, req.body?.value, req.admin);
      await audit(req.admin, 'content.update', { detail: { namespace: req.params.namespace, key: req.params.key } });
      res.json(item);
    } catch (err) {
      if (err instanceof ContentValidationError) {
        return res.status(err.notFound ? 404 : 400).json({ error: err.message });
      }
      next(err);
    }
  });

  router.post('/content/:namespace/:key/revert', async (req, res, next) => {
    try {
      const item = await revertContentToDefault(req.params.namespace, req.params.key, req.admin);
      if (!item) return res.status(404).json({ error: 'یافت نشد.' });
      await audit(req.admin, 'content.revert-default', { detail: { namespace: req.params.namespace, key: req.params.key } });
      res.json(item);
    } catch (err) { next(err); }
  });

  router.post('/content/:namespace/:key/revert/:historyId', async (req, res, next) => {
    try {
      const item = await revertContentToHistory(req.params.namespace, req.params.key, req.params.historyId, req.admin);
      if (!item) return res.status(404).json({ error: 'یافت نشد.' });
      await audit(req.admin, 'content.revert-history', {
        detail: { namespace: req.params.namespace, key: req.params.key, historyId: req.params.historyId },
      });
      res.json(item);
    } catch (err) {
      if (err instanceof ContentValidationError) return res.status(400).json({ error: err.message });
      next(err);
    }
  });

  return router;
}

/** داده‌ی کامل نویسندگی سناریو، بدون فرستادن آرایه‌ی سنگین کندل‌ها در فهرست. */
function describeAdminScenario(row) {
  const { dataset, ...scenario } = row;
  // دیتاست بعد از ساخت تغییرناپذیر است و بازه هنگام ذخیره با طول واقعی کنترل شده؛
  // برای فهرست، دوباره آرایه سنگین کندل‌ها را از DB نمی‌خوانیم.
  const validatedCandleCount = Math.max(1, Number(scenario.endIndex) + 1);
  return {
    ...scenario,
    dataset,
    checklist: publishChecklist(scenario, validatedCandleCount),
  };
}

/** خلاصه‌ی دیتاست بدون آرایه‌ی کندل — آن چند صد کیلوبایت است و در فهرست لازم نیست. */
function describeDataset(row) {
  const dependencies = summarizeDatasetDependencies(row);
  const quality = assessCandleQuality(row.candles, Math.max(1, Number(row.timeframe) || 1) * 60);
  return {
    id: row.id,
    title: row.title,
    timeframe: row.timeframe,
    startTime: row.startTime,
    endTime: row.endTime,
    source: row.source,
    symbol: row.symbol ?? (String(row.source || '').toLowerCase().includes('gold') ? 'XAUUSD' : 'طلا'),
    quality,
    createdAt: row.createdAt,
    candleCount: Array.isArray(row.candles) ? row.candles.length : null,
    ...dependencies,
    scenarios: (row.scenarios ?? []).map((scenario) => ({
      id: scenario.id,
      title: scenario.title,
      status: scenario.status,
      attempts: scenario._count?.attempts ?? 0,
    })),
  };
}

/** رفتارهایی که سناریو می‌تواند بسنجد — باید با نقشه‌ی مهارت هم‌راستا بماند. */
const TESTED_BEHAVIORS = [
  'fomo', 'revenge', 'stop-move', 'early-exit', 'overtrading',
  'breakout', 'pullback', 'risk-size', 'stay-out',
];

/**
 * اعتبارسنجی سناریو.
 *
 * ⚠️ بازه‌ی startIndex..endIndex در برابر طول واقعی دیتاست بررسی می‌شود. بدون
 * این، سناریویی ساخته می‌شد که وسطش به کندلِ ناموجود می‌رسید و بازپخش می‌ایستاد.
 */
async function validateScenarioInput(input = {}, { requireLesson = false } = {}) {
  const title = String(input.title || '').trim();
  if (!title || title.length > 120) return { ok: false, error: 'عنوان سناریو لازم است.' };

  if (!TESTED_BEHAVIORS.includes(input.testedBehavior)) {
    return { ok: false, error: `رفتار نامعتبر. مجاز: ${TESTED_BEHAVIORS.join('، ')}` };
  }

  const dataset = await prisma.scenarioDataset.findUnique({
    where: { id: String(input.datasetId || '') },
    select: { id: true, candles: true },
  });
  if (!dataset) return { ok: false, error: 'دیتاست یافت نشد.' };
  if (requireLesson && !input.lessonId) return { ok: false, error: 'انتخاب درس مرتبط الزامی است.' };
  if (input.lessonId) {
    const lesson = await prisma.lesson.findUnique({ where: { id: String(input.lessonId) }, select: { id: true } });
    if (!lesson) return { ok: false, error: 'درس انتخاب‌شده یافت نشد.' };
  }

  const total = Array.isArray(dataset.candles) ? dataset.candles.length : 0;
  const startIndex = Math.floor(Number(input.startIndex) || 0);
  const endIndex = Math.floor(Number(input.endIndex));

  if (!Number.isFinite(endIndex)) return { ok: false, error: 'کندل پایان مشخص نشده.' };
  if (startIndex < 0 || endIndex >= total) {
    return { ok: false, error: `بازه باید بین ۰ و ${total - 1} باشد.` };
  }
  if (endIndex <= startIndex) return { ok: false, error: 'کندل پایان باید بعد از کندل شروع باشد.' };

  // 🐛 قبلاً شرط `endIndex - startIndex < 20` بود، یعنی فاصله‌ی ایندکس‌ها؛ ولی
  // پیام می‌گفت «۲۰ کندل». بازه‌ی ۰ تا ۲۰ بیست‌ویک کندل است، پس عملاً یکی
  // بیشتر از چیزی که نوشته بود لازم می‌شد. حالا خودِ تعداد شمرده می‌شود و
  // پیام هم می‌گوید همین حالا چند تا انتخاب شده.
  const selected = endIndex - startIndex + 1;
  if (selected < MIN_SCENARIO_CANDLES) {
    return {
      ok: false,
      error: `این بازه ${selected} کندل است؛ سناریو دست‌کم ${MIN_SCENARIO_CANDLES} کندل لازم دارد تا تصمیم‌گیری معنا پیدا کند.`,
    };
  }
  const contextBars = input.contextBars == null
    ? 60
    : Math.max(0, Math.floor(Number(input.contextBars) || 0));
  const passThreshold = Math.floor(Number(input.passThreshold ?? 70));
  if (passThreshold < 0 || passThreshold > 100) return { ok: false, error: 'حد قبولی باید بین ۰ تا ۱۰۰ باشد.' };
  const difficulty = ['easy', 'medium', 'hard'].includes(input.difficulty) ? input.difficulty : 'medium';
  const maxBars = input.maxBars == null || input.maxBars === '' ? null : Math.floor(Number(input.maxBars));
  if (maxBars != null && (!Number.isFinite(maxBars) || maxBars < 1 || maxBars > selected)) return { ok: false, error: 'حداکثر کندل باید داخل طول بازه سناریو باشد.' };
  const rules = validateScenarioRules(input, total);
  if (!rules.ok) return rules;

  return {
    ok: true,
    data: {
      title,
      description: String(input.description || '').trim() || null,
      difficulty,
      passThreshold,
      maxBars,
      contextBars,
      datasetId: dataset.id,
      lessonId: input.lessonId || null,
      testedBehavior: input.testedBehavior,
      startIndex,
      endIndex,
      criticalPoints: rules.data.criticalPoints,
      acceptableDecisions: rules.data.criticalPoints.flatMap((point) => point.acceptableDecisions),
      violations: rules.data.violations,
      scoringWeights: rules.data.scoringWeights,
      allowEarlyFinish: Boolean(input.allowEarlyFinish),
      published: Boolean(input.published),
      status: input.published ? 'PUBLISHED' : 'DRAFT',
      publishedAt: input.published ? (input.publishedAt ?? new Date()) : null,
    },
  };
}
