ALTER TABLE "Scenario" ALTER COLUMN "contextBars" SET DEFAULT 60;

ALTER TABLE "Attempt"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PLANNING',
  ADD COLUMN "activatedAt" TIMESTAMP(3);

-- تلاش‌های قدیمی پیش از این جریان، از قبل وارد Replay شده‌اند.
UPDATE "Attempt" SET "status" = 'ACTIVE', "activatedAt" = "startedAt"
WHERE "plan" IS NOT NULL;
