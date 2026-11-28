BEGIN;
ALTER TABLE "User" ADD COLUMN "language" TEXT NOT NULL DEFAULT 'en';
ALTER TABLE "User" ALTER COLUMN "language" SET DEFAULT 'id';
ALTER TABLE "User" ADD CONSTRAINT "User_language_check" CHECK ("language" IN ('id', 'en'));
COMMIT;
