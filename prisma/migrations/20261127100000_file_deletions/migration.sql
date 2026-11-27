CREATE TABLE "FileDeletion" (
    "key" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "availableAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FileDeletion_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "FileDeletion_availableAt_idx" ON "FileDeletion"("availableAt");
CREATE INDEX "FileDeletion_userId_idx" ON "FileDeletion"("userId");
