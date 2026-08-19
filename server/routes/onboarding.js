/**
 * Goldemy — API مسیر شروع
 *
 * سه کار و بس: بگو کاربر کجای مسیر است، بگذار کنارش بگذارد، و بگذار برش
 * گرداند. هیچ «قدم را تمام‌شده اعلام کن»ی این‌جا نیست و عمدی است — قدم‌ها با
 * انجام دادنِ کارِ واقعی بسته می‌شوند (server/services/onboardingJourney.js
 * توضیح می‌دهد چرا). اگر کلاینت می‌توانست قدمی را تمام‌شده اعلام کند، کل مسیر
 * به یک دکمه‌ی «رد کن» چهارتایی تبدیل می‌شد.
 */

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import prisma from '../config/db.js';
import { pendingOnboarding } from '../services/profileQuestions.js';
import { journeyState, journeyHeadline } from '../services/onboardingJourney.js';
import { resolvePublicContent } from '../services/siteContent.js';

const router = Router();

router.use(authMiddleware);

/** سیگنال‌های خام مسیر — همه از داده‌ی واقعیِ همین کاربر. */
async function signalsFor(userId) {
  const [user, answers, finishedAttempts, closedTrades, passedLessons] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { journeySkippedAt: true, journeyCompletedAt: true, createdAt: true },
    }),
    prisma.profileAnswer.findMany({ where: { userId }, select: { questionId: true } }),
    prisma.attempt.count({ where: { userId, finishedAt: { not: null } } }),
    prisma.trade.count({ where: { userId, status: 'closed' } }),
    // «قبول شدن» یعنی بخش نظری درس رد شده باشد — همان مرزی که مسیر آموزش
    // برای باز کردن درس بعدی می‌گذارد.
    prisma.lessonProgress.count({ where: { userId, theoryPassedAt: { not: null } } }),
  ]);

  const answeredIds = answers.map((a) => a.questionId);

  return {
    pendingProfileQuestions: pendingOnboarding(answeredIds).length,
    finishedAttempts,
    closedTrades,
    passedLessons,
    skippedAt: user?.journeySkippedAt ?? null,
    completedAt: user?.journeyCompletedAt ?? null,
    memberSince: user?.createdAt ?? null,
  };
}

/**
 * وضعیت مسیر.
 *
 * لحظه‌ی تمام شدن همین‌جا مهر می‌خورد: کلاینت `justCompleted` را یک‌بار می‌بیند
 * و جشن می‌گیرد، و دفعه‌ی بعد دیگر خبری از جشن نیست. اگر این مهر را کلاینت
 * می‌زد، هر رفرش صفحه یک جشن دیگر بود.
 */
router.get('/journey', async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const [signals, contentOverrides] = await Promise.all([signalsFor(userId), resolvePublicContent('onboarding')]);
    const state = journeyState(signals, contentOverrides);

    if (state.justCompleted) {
      const completedAt = new Date();
      await prisma.user.update({ where: { id: userId }, data: { journeyCompletedAt: completedAt } });
      state.completedAt = completedAt.toISOString();
    }

    res.json({ ...state, headline: journeyHeadline(state) });
  } catch (err) {
    next(err);
  }
});

/**
 * «فعلاً نه.»
 *
 * پاک کردن مسیر نیست — فقط پنهان کردنش. کاربری که امروز حوصله ندارد، نباید
 * برای همیشه از مسیر محروم شود، و کاربری که مسیر را دوست ندارد هم نباید هر
 * روز همان نوار را ببیند.
 */
router.post('/journey/skip', async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { journeySkippedAt: new Date() },
    });
    res.json({ ok: true, skipped: true });
  } catch (err) {
    next(err);
  }
});

/** برگرداندن مسیر — از صفحه‌ی حساب کاربری یا نوار داشبورد. */
router.post('/journey/resume', async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { journeySkippedAt: null },
    });
    const [signals, contentOverrides] = await Promise.all([signalsFor(req.user.userId), resolvePublicContent('onboarding')]);
    const state = journeyState(signals, contentOverrides);
    res.json({ ...state, headline: journeyHeadline(state) });
  } catch (err) {
    next(err);
  }
});

export default router;
