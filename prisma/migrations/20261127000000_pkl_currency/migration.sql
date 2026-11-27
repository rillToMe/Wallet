ALTER TABLE "User" ADD COLUMN "pklCurrency" TEXT NOT NULL DEFAULT 'IDR';
UPDATE "User" SET "pklCurrency" = "baseCurrency";
