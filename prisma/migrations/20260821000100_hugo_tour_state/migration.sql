-- تورهای هوگو: وضعیتِ resume به حساب کاربر منتقل می‌شود (نه فقط localStorage)
-- + لاگِ افزوده‌شونده‌ی رویدادها برای تحلیل (کدام قدم رد می‌شود، کجا بسته
-- می‌شود، چند درصد کامل می‌شود). افزایشی و سازگار با گذشته؛ کاربران فعلی با
-- NULL شروع می‌کنند یعنی هنوز هیچ‌کدام از تورها را شروع نکرده‌اند.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hugoQuickTourStatus" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hugoQuickTourStepId" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hugoAdvTourStatus" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hugoAdvTourStepId" TEXT;

CREATE TABLE IF NOT EXISTS "HugoTourEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "stepId" TEXT,
    "stepIndex" INTEGER,
    "totalSteps" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HugoTourEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HugoTourEvent_userId_idx" ON "HugoTourEvent"("userId");
CREATE INDEX IF NOT EXISTS "HugoTourEvent_tourId_eventType_idx" ON "HugoTourEvent"("tourId", "eventType");

DO $$ BEGIN
    ALTER TABLE "HugoTourEvent" ADD CONSTRAINT "HugoTourEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
