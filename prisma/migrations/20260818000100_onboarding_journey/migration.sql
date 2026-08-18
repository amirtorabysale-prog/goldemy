-- مسیر شروع: فقط تصمیم‌های خودِ کاربر ذخیره می‌شود، نه خودِ قدم‌ها.
-- افزایشی و سازگار با گذشته؛ کاربران فعلی با NULL شروع می‌کنند یعنی مسیر
-- برایشان فعال است و از روی کارهایی که تا حالا کرده‌اند پر شده.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "journeySkippedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "journeyCompletedAt" TIMESTAMP(3);
