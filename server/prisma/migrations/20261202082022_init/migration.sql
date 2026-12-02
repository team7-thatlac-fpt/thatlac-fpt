-- CreateTable
CREATE TABLE "FoundItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "foundLocation" TEXT NOT NULL,
    "foundDate" TEXT NOT NULL,
    "keptAt" TEXT NOT NULL,
    "finderName" TEXT NOT NULL,
    "finderContact" TEXT NOT NULL,
    "verificationQuestion" TEXT NOT NULL,
    "answerHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "returnedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
