-- سطح‌بندی دسترسی ادمین — ستونِ adminScopes
--
-- ⚠️ برخلافِ فایلِ قبلی، این یکی برای **دیپلوی** لازم نیست: افزودنِ یک ستونِ
-- nullable هیچ هشداری در `prisma db push` نمی‌سازد، پس Railway خودش سرِ بوت
-- اعمالش می‌کند.
--
-- دلیلِ وجودش فقط این است که `npm test` روی همان دیتابیس اجرا می‌شود و تا این
-- ستون نباشد، هر تستی که `prisma.user.create()` صدا بزند می‌شکند —
-- «The column User.adminScopes does not exist in the current database».

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "adminScopes" JSONB;
