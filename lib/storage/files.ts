import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { ServiceError } from "../services/errors";
import { deleteObject, putObject } from "./r2";

type FileChange<T> = { previousKey: string | null; value: T };
type DeletionResult = "deleted" | "failed" | "skipped";

async function enqueueDeletion(tx: Prisma.TransactionClient, userId: string, key: string) {
  await tx.fileDeletion.upsert({ where: { key }, create: { key, userId, availableAt: new Date() }, update: {} });
}

async function deletePendingFile(key: string): Promise<DeletionResult> {
  try {
    const task = await prisma.fileDeletion.findUnique({ where: { key } });
    if (!task || task.availableAt > new Date()) return "skipped";
    const attempt = task.attempts + 1;
    const claimed = await prisma.fileDeletion.updateMany({
      where: { key, attempts: task.attempts, availableAt: { lte: new Date() } },
      data: { attempts: attempt, availableAt: new Date(Date.now() + 60000) },
    });
    if (claimed.count !== 1) return "skipped";

    try {
      await deleteObject(key);
    } catch {
      const delay = Math.min(3600000, 60000 * 2 ** Math.min(task.attempts, 6));
      await prisma.fileDeletion.updateMany({
        where: { key, attempts: attempt },
        data: { availableAt: new Date(Date.now() + delay) },
      });
      console.error("[storage] File deletion failed; retry remains queued.");
      return "failed";
    }

    await prisma.fileDeletion.deleteMany({ where: { key, attempts: attempt } });
    return "deleted";
  } catch {
    console.error("[storage] Cleanup unavailable; pending files remain queued.");
    return "failed";
  }
}

export async function cleanupStoredFiles(userId?: string) {
  const tasks = await prisma.fileDeletion.findMany({
    where: { availableAt: { lte: new Date() }, ...(userId ? { userId } : {}) },
    orderBy: [{ availableAt: "asc" }, { key: "asc" }],
    take: 20,
    select: { key: true },
  });
  const results = await Promise.all(tasks.map(({ key }) => deletePendingFile(key)));
  return { deleted: results.filter((result) => result === "deleted").length, failed: results.filter((result) => result === "failed").length };
}

export async function replaceStoredFile<T>(input: {
  userId: string;
  prefix: string;
  extension: string;
  body: Uint8Array;
  contentType: string;
  commit: (tx: Prisma.TransactionClient, file: { key: string; version: string }) => Promise<FileChange<T>>;
}): Promise<T> {
  const version = randomUUID();
  const key = `${input.prefix}/${version}.${input.extension}`;
  await prisma.fileDeletion.create({ data: { key, userId: input.userId, availableAt: new Date(Date.now() + 3600000) } });

  let change: FileChange<T>;
  try {
    await putObject(key, input.body, input.contentType);
    change = await prisma.$transaction(async (tx) => {
      const staged = await tx.fileDeletion.deleteMany({
        where: { key, userId: input.userId, attempts: 0, availableAt: { gt: new Date() } },
      });
      if (staged.count !== 1) throw new ServiceError("CONFLICT", "The file upload expired. Please try again.");
      const result = await input.commit(tx, { key, version });
      if (result.previousKey) await enqueueDeletion(tx, input.userId, result.previousKey);
      return result;
    });
  } catch (error) {
    try {
      await prisma.fileDeletion.updateMany({ where: { key, userId: input.userId, attempts: 0 }, data: { availableAt: new Date() } });
      await deletePendingFile(key);
    } catch {
      console.error("[storage] Upload cleanup deferred; the file remains queued.");
    }
    throw error;
  }

  if (change.previousKey) await deletePendingFile(change.previousKey);
  return change.value;
}

export async function removeStoredFile<T>(userId: string, commit: (tx: Prisma.TransactionClient) => Promise<FileChange<T>>): Promise<T> {
  const change = await prisma.$transaction(async (tx) => {
    const result = await commit(tx);
    if (result.previousKey) await enqueueDeletion(tx, userId, result.previousKey);
    return result;
  });
  if (change.previousKey) await deletePendingFile(change.previousKey);
  return change.value;
}
