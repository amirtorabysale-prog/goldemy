CREATE TABLE "QuizSession" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "lessonId" TEXT NOT NULL,
  "questionIds" JSONB NOT NULL, "optionOrders" JSONB NOT NULL, "seed" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active', "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3), CONSTRAINT "QuizSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizSession_userId_lessonId_status_idx" ON "QuizSession"("userId", "lessonId", "status");
ALTER TABLE "QuizSession" ADD CONSTRAINT "QuizSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizSession" ADD CONSTRAINT "QuizSession_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
