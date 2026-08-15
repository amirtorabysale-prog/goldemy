/**
 * سیاست حذف دیتاست‌های سناریو در پنل ادمین.
 *
 * این منطق مستقل از Express و Prisma نگه داشته شده تا تصمیم حذف/عدم حذف
 * قابل تست باشد و رابط کاربری همان وابستگی‌هایی را ببیند که سرور می‌بیند.
 */
export function summarizeDatasetDependencies(row = {}) {
  const scenarios = Array.isArray(row.scenarios) ? row.scenarios : [];
  const scenarioCount = Number(row._count?.scenarios ?? scenarios.length) || 0;
  const exerciseCount = Number(row._count?.exercises ?? 0) || 0;
  const attemptCount = scenarios.reduce((sum, scenario) => sum + (Number(scenario?._count?.attempts) || 0), 0);
  const countStatus = (status) => scenarios.filter((scenario) => scenario?.status === status).length;
  const draftCount = countStatus('DRAFT');
  const publishedCount = countStatus('PUBLISHED');
  const archivedCount = countStatus('ARCHIVED');

  return {
    scenarioCount,
    exerciseCount,
    attemptCount,
    draftCount,
    publishedCount,
    archivedCount,
    archivedOnly: scenarioCount > 0 && archivedCount === scenarioCount,
    canDelete: attemptCount === 0 && exerciseCount === 0,
  };
}

export function datasetDeletionDecision(dependencies, { cascade = false } = {}) {
  if (dependencies.attemptCount > 0) {
    return {
      allowed: false,
      code: 'HAS_ATTEMPTS',
      message: `این دیتاست ${dependencies.attemptCount} سابقه کاربر دارد و برای حفظ نتایج قابل حذف نیست.`,
    };
  }
  if (dependencies.exerciseCount > 0) {
    return {
      allowed: false,
      code: 'USED_BY_EXERCISES',
      message: `این دیتاست در ${dependencies.exerciseCount} تمرین استفاده شده است. ابتدا دیتاست تمرین‌ها را عوض کن.`,
    };
  }
  if (dependencies.scenarioCount > 0 && !cascade) {
    return {
      allowed: false,
      code: 'CONFIRM_CASCADE',
      message: `این دیتاست به ${dependencies.scenarioCount} سناریوی بدون سابقه وصل است. حذف کامل را تأیید کن تا همه با هم پاک شوند.`,
    };
  }
  return { allowed: true, code: 'DELETE_ALLOWED', message: null };
}
