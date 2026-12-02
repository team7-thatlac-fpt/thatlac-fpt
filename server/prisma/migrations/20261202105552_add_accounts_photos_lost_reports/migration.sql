-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ItemPhoto" (
    "foundItemId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dataUrl" TEXT NOT NULL,
    CONSTRAINT "ItemPhoto_foundItemId_fkey" FOREIGN KEY ("foundItemId") REFERENCES "FoundItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LostReport" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "lostLocation" TEXT NOT NULL,
    "lostDate" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerId" INTEGER NOT NULL,
    CONSTRAINT "LostReport_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FoundItem" (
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
    "updatedAt" DATETIME NOT NULL,
    "ownerId" INTEGER,
    CONSTRAINT "FoundItem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_FoundItem" ("answerHash", "category", "createdAt", "description", "finderContact", "finderName", "foundDate", "foundLocation", "id", "keptAt", "returnedAt", "status", "title", "updatedAt", "verificationQuestion") SELECT "answerHash", "category", "createdAt", "description", "finderContact", "finderName", "foundDate", "foundLocation", "id", "keptAt", "returnedAt", "status", "title", "updatedAt", "verificationQuestion" FROM "FoundItem";
DROP TABLE "FoundItem";
ALTER TABLE "new_FoundItem" RENAME TO "FoundItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
