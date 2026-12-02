-- CreateTable
CREATE TABLE "ClaimAttempt" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "foundItemId" INTEGER NOT NULL,
    "claimantName" TEXT NOT NULL,
    "claimantContact" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClaimAttempt_foundItemId_fkey" FOREIGN KEY ("foundItemId") REFERENCES "FoundItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ClaimAttempt_foundItemId_claimantContact_idx" ON "ClaimAttempt"("foundItemId", "claimantContact");
