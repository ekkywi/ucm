-- CreateTable
CREATE TABLE "ComplianceReport" (
    "id" TEXT NOT NULL,
    "documentCode" TEXT NOT NULL,
    "periodLabel" TEXT NOT NULL,
    "sourceFilename" TEXT NOT NULL,
    "sourceServer" TEXT,
    "computerGroup" TEXT,
    "collectedAt" TEXT,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalComputers" INTEGER NOT NULL,
    "compliant" INTEGER NOT NULL,
    "compliantNotes" INTEGER NOT NULL,
    "nonCompliant" INTEGER NOT NULL,
    "exceptionCount" INTEGER NOT NULL,
    "compliancePct" DOUBLE PRECISION NOT NULL,
    "failedComputers" INTEGER NOT NULL,
    "neededComputers" INTEGER NOT NULL,
    "reportPath" TEXT,

    CONSTRAINT "ComplianceReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceItem" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "computerName" TEXT NOT NULL,
    "needed" INTEGER NOT NULL,
    "installed" INTEGER NOT NULL,
    "failed" INTEGER NOT NULL,
    "noStatus" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetDate" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "pic" TEXT NOT NULL DEFAULT 'IT',

    CONSTRAINT "ComplianceItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ComplianceReport_importedAt_idx" ON "ComplianceReport"("importedAt");

-- CreateIndex
CREATE INDEX "ComplianceItem_reportId_idx" ON "ComplianceItem"("reportId");

-- CreateIndex
CREATE INDEX "ComplianceItem_status_idx" ON "ComplianceItem"("status");

-- CreateIndex
CREATE INDEX "ComplianceItem_computerName_idx" ON "ComplianceItem"("computerName");

-- AddForeignKey
ALTER TABLE "ComplianceItem" ADD CONSTRAINT "ComplianceItem_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ComplianceReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
