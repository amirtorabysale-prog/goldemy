-- QuizQuestion becomes a real bank: decoupled from a single Lesson, linked
-- through LessonQuestion (many-to-many) instead. Existing rows are migrated
-- into the join table before the old column is dropped, so no question loses
-- its lesson attachment.

CREATE TABLE "LessonQuestion" (
  "lessonId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LessonQuestion_pkey" PRIMARY KEY ("lessonId", "questionId")
);

CREATE INDEX "LessonQuestion_questionId_idx" ON "LessonQuestion"("questionId");

ALTER TABLE "LessonQuestion" ADD CONSTRAINT "LessonQuestion_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonQuestion" ADD CONSTRAINT "LessonQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every existing question keeps its current lesson attachment.
INSERT INTO "LessonQuestion" ("lessonId", "questionId", "order")
SELECT "lessonId", "id", "order" FROM "QuizQuestion" WHERE "lessonId" IS NOT NULL;

ALTER TABLE "QuizQuestion" DROP CONSTRAINT "QuizQuestion_lessonId_fkey";
DROP INDEX "QuizQuestion_lessonId_order_idx";
ALTER TABLE "QuizQuestion" DROP COLUMN "lessonId";
