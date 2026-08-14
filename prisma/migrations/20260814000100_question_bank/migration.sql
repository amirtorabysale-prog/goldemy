-- Additive question-bank metadata. Existing questions remain usable and published.
ALTER TABLE "QuizQuestion" ADD COLUMN "skill" TEXT;
ALTER TABLE "QuizQuestion" ADD COLUMN "topic" TEXT;
ALTER TABLE "QuizQuestion" ADD COLUMN "difficulty" TEXT NOT NULL DEFAULT 'medium';
ALTER TABLE "QuizQuestion" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'single-choice';
ALTER TABLE "QuizQuestion" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'published';
ALTER TABLE "QuizQuestion" ADD COLUMN "source" TEXT;
ALTER TABLE "QuizQuestion" ADD COLUMN "reviewedAt" TIMESTAMP(3);
ALTER TABLE "QuizQuestion" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
CREATE INDEX "QuizQuestion_status_skill_topic_idx" ON "QuizQuestion"("status", "skill", "topic");
