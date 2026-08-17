-- AlterTable
ALTER TABLE "Scenario" ADD COLUMN "createdByUserId" TEXT;

-- CreateIndex
CREATE INDEX "Scenario_createdByUserId_idx" ON "Scenario"("createdByUserId");
