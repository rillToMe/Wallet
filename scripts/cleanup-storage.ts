import { prisma } from "../lib/db/prisma";
import { cleanupStoredFiles } from "../lib/storage/files";
import { isStorageConfigured } from "../lib/storage/r2";

try {
  if (!isStorageConfigured()) throw new Error("Storage is not configured");
  const result = await cleanupStoredFiles();
  console.log(JSON.stringify(result));
  if (result.failed) process.exitCode = 1;
} catch {
  console.error("[storage] Cleanup could not finish. Check the database and R2 configuration, then retry.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
