CREATE TABLE "QuestionExposure" (
  "id" TEXT NOT NULL, "questionId" TEXT NOT NULL, "sessionId" TEXT NOT NULL,
  "userId" TEXT NOT NULL, "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "answeredAt" TIMESTAMP(3), "responseMs" INTEGER, "isCorrect" BOOLEAN,
  CONSTRAINT "QuestionExposure_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "QuestionExposure_sessionId_questionId_key" ON "QuestionExposure"("sessionId", "questionId");
CREATE INDEX "QuestionExposure_questionId_answeredAt_idx" ON "QuestionExposure"("questionId", "answeredAt");
CREATE INDEX "QuestionExposure_userId_viewedAt_idx" ON "QuestionExposure"("userId", "viewedAt");
ALTER TABLE "QuestionExposure" ADD CONSTRAINT "QuestionExposure_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuestionExposure" ADD CONSTRAINT "QuestionExposure_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "QuestionReport" ("id" TEXT NOT NULL, "questionId" TEXT NOT NULL, "userId" TEXT NOT NULL, "reason" TEXT NOT NULL, "detail" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "QuestionReport_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "QuestionReport_questionId_userId_key" ON "QuestionReport"("questionId", "userId");
CREATE INDEX "QuestionReport_questionId_createdAt_idx" ON "QuestionReport"("questionId", "createdAt");
ALTER TABLE "QuestionReport" ADD CONSTRAINT "QuestionReport_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuestionReport" ADD CONSTRAINT "QuestionReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "QuestionVersion" ("id" TEXT NOT NULL, "questionId" TEXT NOT NULL, "version" INTEGER NOT NULL, "snapshot" JSONB NOT NULL, "changedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "QuestionVersion_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "QuestionVersion_questionId_version_key" ON "QuestionVersion"("questionId", "version");
CREATE INDEX "QuestionVersion_questionId_createdAt_idx" ON "QuestionVersion"("questionId", "createdAt");
ALTER TABLE "QuestionVersion" ADD CONSTRAINT "QuestionVersion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
