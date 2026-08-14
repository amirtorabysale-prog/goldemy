-- Additive, backward-compatible education progress migration. No existing row is deleted.
ALTER TABLE "Lesson" ADD COLUMN "contentBlocks" JSONB;
ALTER TABLE "Lesson" ADD COLUMN "objectives" JSONB;
ALTER TABLE "Lesson" ADD COLUMN "estimatedMinutes" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "Lesson" ADD COLUMN "quizPassScore" INTEGER NOT NULL DEFAULT 80;
ALTER TABLE "Lesson" ADD COLUMN "exercisePassScore" INTEGER NOT NULL DEFAULT 70;
ALTER TABLE "Lesson" ADD COLUMN "arenaPassScore" INTEGER NOT NULL DEFAULT 70;
ALTER TABLE "Lesson" ADD COLUMN "exerciseRequired" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Lesson" ADD COLUMN "arenaRequired" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Exercise" ADD COLUMN "required" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Exercise" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "QuizAttempt" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "lessonId" TEXT NOT NULL,
  "answers" JSONB NOT NULL, "score" INTEGER NOT NULL, "passed" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LessonProgress" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "lessonId" TEXT NOT NULL,
  "contentCompletedAt" TIMESTAMP(3),
  "theoryBest" INTEGER, "theoryLast" INTEGER, "theoryAttempts" INTEGER NOT NULL DEFAULT 0, "theoryPassedAt" TIMESTAMP(3),
  "practiceBest" INTEGER, "practiceLast" INTEGER, "practiceAttempts" INTEGER NOT NULL DEFAULT 0, "practicePassedAt" TIMESTAMP(3),
  "arenaBest" INTEGER, "arenaLast" INTEGER, "arenaAttempts" INTEGER NOT NULL DEFAULT 0, "arenaPassedAt" TIMESTAMP(3),
  "overallScore" INTEGER, "lastActivityAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "nextReviewAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LessonProgress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LessonProgress_userId_lessonId_key" ON "LessonProgress"("userId", "lessonId");
CREATE INDEX "LessonProgress_userId_nextReviewAt_idx" ON "LessonProgress"("userId", "nextReviewAt");
CREATE INDEX "QuizAttempt_userId_lessonId_createdAt_idx" ON "QuizAttempt"("userId", "lessonId", "createdAt");
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Conservative backfill: old SkillProgress is retained as the compatibility summary.
-- We intentionally do not guess which old score came from quiz/practice/arena.
