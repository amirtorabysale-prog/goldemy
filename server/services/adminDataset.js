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

/**
 * فقط در دوره‌ی تست پیش از انتشار عمومی فعال می‌شود. مقدار پیش‌فرض عمداً false
 * است تا اگر متغیر محیطی حذف یا اشتباه نوشته شد، حفاظت داده‌ها برقرار بماند.
 */
export function adminTestCleanupEnabled(env = process.env) {
  return String(env.ADMIN_TEST_CLEANUP || '').trim().toLowerCase() === 'true';
}

export function datasetDeletionDecision(
  dependencies,
  { cascade = false, force = false, testCleanup = false } = {},
) {
  if (dependencies.exerciseCount > 0) {
    return {
      allowed: false,
      code: 'USED_BY_EXERCISES',
      message: `این دیتاست در ${dependencies.exerciseCount} تمرین استفاده شده است. ابتدا دیتاست تمرین‌ها را عوض کن.`,
    };
  }
  if (dependencies.attemptCount > 0 && !(force && testCleanup)) {
    return {
      allowed: false,
      code: 'HAS_ATTEMPTS',
      message: `این دیتاست ${dependencies.attemptCount} سابقه کاربر دارد و برای حفظ نتایج قابل حذف نیست.`,
    };
  }
  if (dependencies.scenarioCount > 0 && !cascade) {
    return {
      allowed: false,
      code: 'CONFIRM_CASCADE',
      message: `این دیتاست به ${dependencies.scenarioCount} سناریو وصل است. حذف کامل را تأیید کن تا همه با هم پاک شوند.`,
    };
  }
  return {
    allowed: true,
    code: force && testCleanup ? 'TEST_CLEANUP_ALLOWED' : 'DELETE_ALLOWED',
    message: null,
  };
}
