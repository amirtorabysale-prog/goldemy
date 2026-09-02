-- اسلات‌های چنددرروزِ مارکتینگ — اعمالِ دستیِ یک‌باره
--
-- چرا دستی: `npm start` با `prisma db push` بالا می‌آید، و این اولین تغییرِ
-- اسکیمایی است که فقط افزودن نیست — کلیدِ یکتای `MarketingPlanItem` عوض شده.
-- `db push` سرِ چنین تغییری هشدار می‌دهد و در محیطِ بدونِ ترمینال به‌جای
-- پرسیدن با کد ۱ خارج می‌شود؛ پس `&& node dist/server.cjs` هرگز اجرا نشد و
-- هلث‌چکِ Railway دو دقیقه تمام «service unavailable» گرفت.
--
-- بعد از اجرای این فایل، `db push` دیگر تفاوتی نمی‌بیند و دیپلوی سبز می‌شود —
-- بدون اینکه لازم باشد `--accept-data-loss` برای همیشه روی start بنشیند.
--
-- محتوا عیناً خروجیِ `prisma migrate diff` بین اسکیمای `30e880e^` و `30e880e`
-- است، فقط با IF EXISTS/IF NOT EXISTS تا اجرای دوباره بی‌ضرر باشد.
--
-- هیچ داده‌ای از دست نمی‌رود: هر سه ستون تازه‌اند، و هفت ردیفِ موجودِ
-- MarketingPlanItem همگی timeOfDay = '09:00' می‌گیرند — که با کلیدِ یکتای
-- قدیمی (channelId, dayOfWeek) تضمین شده تکراری نمی‌شود.

BEGIN;

ALTER TABLE "MarketingPlanItem"
  ADD COLUMN IF NOT EXISTS "timeOfDay" TEXT NOT NULL DEFAULT '09:00';

ALTER TABLE "MarketingContent"
  ADD COLUMN IF NOT EXISTS "planItemId" TEXT,
  ADD COLUMN IF NOT EXISTS "batchId" TEXT;

DROP INDEX IF EXISTS "MarketingPlanItem_channelId_dayOfWeek_key";

CREATE UNIQUE INDEX IF NOT EXISTS "MarketingPlanItem_channelId_dayOfWeek_timeOfDay_key"
  ON "MarketingPlanItem" ("channelId", "dayOfWeek", "timeOfDay");

CREATE INDEX IF NOT EXISTS "MarketingPlanItem_dayOfWeek_isActive_idx"
  ON "MarketingPlanItem" ("dayOfWeek", "isActive");

CREATE INDEX IF NOT EXISTS "MarketingContent_batchId_status_idx"
  ON "MarketingContent" ("batchId", "status");

CREATE INDEX IF NOT EXISTS "MarketingContent_planItemId_createdAt_idx"
  ON "MarketingContent" ("planItemId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "MarketingContent"
    ADD CONSTRAINT "MarketingContent_planItemId_fkey"
    FOREIGN KEY ("planItemId") REFERENCES "MarketingPlanItem"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

COMMIT;
