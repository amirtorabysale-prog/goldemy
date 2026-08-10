import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import prisma from '../config/db.js';
import {
  pendingOnboarding, pendingDaily, isValidAnswer, profileCompletion, MAX_DAILY_QUESTIONS, isDailyQuestion,
} from '../services/profileQuestions.js';

const router = Router();

router.use(authMiddleware);

/** شروع امروز به وقت محلی — برای شمردن سؤال‌های امروز. */
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * سؤال‌هایی که همین حالا باید پرسیده شوند.
 *
 * اول سؤال‌های شروع (همه با هم، چون بدون آن‌ها مربی کور است)، و پس از تمام شدنشان
 * روزی حداکثر MAX_DAILY_QUESTIONS سؤال — تا کاربر یک‌جا خسته نشود.
 */
router.get('/profile-quiz/next', async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const answers = await prisma.profileAnswer.findMany({
      where: { userId },
      select: { questionId: true, answeredAt: true },
    });
    const answeredIds = answers.map((a) => a.questionId);

    const onboarding = pendingOnboarding(answeredIds);
    if (onboarding.length > 0) {
      return res.json({ stage: 'onboarding', questions: onboarding, progress: profileCompletion(answeredIds) });
    }

    // فقط پاسخ‌های *روزانه‌ی* امروز به سقف روزانه حساب می‌شوند؛ سه سؤال آشنایی
    // نباید سهمیه‌ی روزهای بعد را مصرف کند.
    const today = startOfToday();
    const answeredToday = answers.filter((a) => a.answeredAt >= today && isDailyQuestion(a.questionId)).length;

    // آخرین سؤال آشنایی کِی جواب داده شد — مبنای «از فردا شروع کن»
    const onboardingDates = answers
      .filter((a) => !isDailyQuestion(a.questionId))
      .map((a) => a.answeredAt);
    const onboardingCompletedAt = onboardingDates.length > 0
      ? new Date(Math.max(...onboardingDates.map((d) => d.getTime())))
      : null;

    const daily = pendingDaily(answeredIds, answeredToday, { onboardingCompletedAt });

    res.json({
      stage: daily.length > 0 ? 'daily' : 'done',
      questions: daily,
      progress: profileCompletion(answeredIds),
      askedToday: answeredToday,
      dailyLimit: MAX_DAILY_QUESTIONS,
    });
  } catch (err) {
    next(err);
  }
});

/** ثبت یک پاسخ. سؤال و گزینه هر دو در سرور اعتبارسنجی می‌شوند. */
router.post('/profile-quiz/answer', async (req, res, next) => {
  try {
    const { questionId, value } = req.body || {};
    if (typeof questionId !== 'string' || typeof value !== 'string') {
      return res.status(400).json({ error: 'پاسخ نامعتبر است.' });
    }
    if (!isValidAnswer(questionId, value)) {
      return res.status(400).json({ error: 'این گزینه برای این سؤال معتبر نیست.' });
    }

    const userId = req.user.userId;
    await prisma.profileAnswer.upsert({
      where: { userId_questionId: { userId, questionId } },
      create: { userId, questionId, value },
      update: { value, answeredAt: new Date() },
    });

    const answeredIds = (await prisma.profileAnswer.findMany({
      where: { userId }, select: { questionId: true },
    })).map((a) => a.questionId);

    res.json({ ok: true, progress: profileCompletion(answeredIds) });
  } catch (err) {
    next(err);
  }
});

export default router;
