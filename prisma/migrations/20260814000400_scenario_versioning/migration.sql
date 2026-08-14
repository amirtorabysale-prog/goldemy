-- Additive first: existing application rows remain valid throughout deployment.
CREATE TYPE "ScenarioStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

ALTER TABLE "Scenario"
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "status" "ScenarioStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "publishedAt" TIMESTAMP(3),
  ADD COLUMN "archivedAt" TIMESTAMP(3);

UPDATE "Scenario"
SET "status" = CASE WHEN "published" THEN 'PUBLISHED'::"ScenarioStatus" ELSE 'DRAFT'::"ScenarioStatus" END,
    "publishedAt" = CASE WHEN "published" THEN COALESCE("updatedAt", "createdAt") ELSE NULL END;

ALTER TABLE "Attempt" ADD COLUMN "scenarioSnapshot" JSONB;

-- Preserve a complete baseline for in-flight and completed legacy attempts.
UPDATE "Attempt" a
SET "scenarioSnapshot" = jsonb_build_object(
  'schemaVersion', 1,
  'scenario', jsonb_build_object(
    'id', s."id", 'version', s."version", 'title', s."title", 'lessonId', s."lessonId",
    'testedBehavior', s."testedBehavior", 'startIndex', s."startIndex", 'endIndex', s."endIndex",
    'criticalPoints', s."criticalPoints", 'acceptableDecisions', s."acceptableDecisions",
    'violations', s."violations", 'allowEarlyFinish', s."allowEarlyFinish"
  ),
  'dataset', jsonb_build_object(
    'id', d."id", 'title', d."title", 'candles', d."candles", 'timeframe', d."timeframe",
    'startTime', d."startTime", 'endTime', d."endTime", 'source', d."source"
  ),
  'scoring', jsonb_build_object(
    'weights', jsonb_build_object('discipline', 0.45, 'risk', 0.35, 'outcome', 0.20),
    'rules', jsonb_build_object('fomoRatio', 2, 'fomoLookback', 10, 'revengeWindow', 3),
    'passThreshold', COALESCE(l."arenaPassScore", 70)
  )
)
FROM "Scenario" s
JOIN "ScenarioDataset" d ON d."id" = s."datasetId"
LEFT JOIN "Lesson" l ON l."id" = s."lessonId"
WHERE a."scenarioId" = s."id" AND a."scenarioSnapshot" IS NULL;

-- Database-level protection against accidental destructive deletes.
ALTER TABLE "Attempt" DROP CONSTRAINT "Attempt_scenarioId_fkey";
ALTER TABLE "Attempt" ADD CONSTRAINT "Attempt_scenarioId_fkey"
  FOREIGN KEY ("scenarioId") REFERENCES "Scenario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
