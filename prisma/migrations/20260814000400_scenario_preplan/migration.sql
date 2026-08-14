ALTER TABLE "Scenario" ADD COLUMN "contextBars" INTEGER NOT NULL DEFAULT 60;
ALTER TABLE "Attempt" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PLANNING';
ALTER TABLE "Attempt" ADD COLUMN "activatedAt" TIMESTAMP(3);
UPDATE "Attempt" SET "status" = 'ACTIVE', "activatedAt" = "startedAt" WHERE "plan" IS NOT NULL AND "finishedAt" IS NULL;
UPDATE "Attempt" SET "status" = 'FINISHED', "activatedAt" = COALESCE("activatedAt", "startedAt") WHERE "finishedAt" IS NOT NULL;
CREATE UNIQUE INDEX "Attempt_one_unfinished_scenario_per_user"
  ON "Attempt" ("userId", "scenarioId") WHERE "finishedAt" IS NULL AND "scenarioId" IS NOT NULL;
