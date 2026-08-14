ALTER TABLE "QuizAttempt" ADD COLUMN "topicScores" JSONB;
CREATE TABLE "ExerciseProgress" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "exerciseId" TEXT NOT NULL,
  "bestScore" INTEGER NOT NULL DEFAULT 0, "lastScore" INTEGER NOT NULL DEFAULT 0,
  "attempts" INTEGER NOT NULL DEFAULT 0, "passedAt" TIMESTAMP(3), "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExerciseProgress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ExerciseProgress_userId_exerciseId_key" ON "ExerciseProgress"("userId", "exerciseId");
CREATE INDEX "ExerciseProgress_userId_passedAt_idx" ON "ExerciseProgress"("userId", "passedAt");
ALTER TABLE "ExerciseProgress" ADD CONSTRAINT "ExerciseProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExerciseProgress" ADD CONSTRAINT "ExerciseProgress_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;
