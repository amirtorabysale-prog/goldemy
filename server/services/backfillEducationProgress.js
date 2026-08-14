/**
 * داده قدیمی فقط یک score مبهم دارد؛ آن را به آزمون/تمرین/میدان نسبت نمی‌دهیم.
 * صرفاً یک خلاصه LessonProgress می‌سازیم تا آخرین فعالیت و مرور از بین نرود.
 */
export async function backfillEducationProgress(prisma, logger = console) {
  const legacy = await prisma.skillProgress.findMany();
  if (!legacy.length) return { created: 0 };
  const skills = [...new Set(legacy.map((row) => row.skill))];
  const lessons = await prisma.lesson.findMany({ where: { skill: { in: skills } }, select: { id: true, skill: true } });
  const lessonBySkill = new Map(lessons.map((lesson) => [lesson.skill, lesson]));
  let created = 0;
  for (const row of legacy) {
    const lesson = lessonBySkill.get(row.skill);
    if (!lesson) continue;
    const exists = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: row.userId, lessonId: lesson.id } }, select: { id: true } });
    if (exists) continue;
    await prisma.lessonProgress.create({
      data: {
        userId: row.userId, lessonId: lesson.id, overallScore: row.score,
        lastActivityAt: row.lastPracticed, nextReviewAt: row.nextReviewAt,
      },
    });
    created += 1;
  }
  if (created) logger.info?.(`📚 ${created} پیشرفت قدیمی آموزش بدون حدس مرحله‌ای منتقل شد.`);
  return { created };
}
