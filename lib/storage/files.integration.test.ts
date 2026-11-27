import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => {
  const objects = new Map<string, Uint8Array>();
  return {
    objects,
    putObject: vi.fn(async (key: string, body: Uint8Array) => { objects.set(key, body); }),
    deleteObject: vi.fn(async (key: string) => { objects.delete(key); }),
  };
});
vi.mock("./r2", () => storage);

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;
const { prisma } = await import("../db/prisma");
const { replaceStoredFile, removeStoredFile, cleanupStoredFiles } = await import("./files");

describe.skipIf(!testUrl)("reusable stored file lifecycle", () => {
  let userId: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    storage.objects.clear();
    userId = (await prisma.user.create({ data: { name: "File owner", email: `files-${randomUUID()}@test.dev` } })).id;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await prisma.fileDeletion.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  async function replace() {
    return replaceStoredFile({
      userId,
      prefix: `documents/${userId}`,
      extension: "pdf",
      body: new Uint8Array([37, 80, 68, 70]),
      contentType: "application/pdf",
      commit: async (tx, file) => {
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { image: true } });
        await tx.user.update({ where: { id: userId }, data: { image: file.key } });
        return { previousKey: user.image, value: file };
      },
    });
  }

  it("handles a non-photo file and deletes the old object only after the replacement commits", async () => {
    const first = await replace();
    storage.deleteObject.mockImplementationOnce(async (key) => {
      const saved = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      expect(saved.image).not.toBe(first.key);
      expect(storage.objects.has(saved.image ?? "")).toBe(true);
      storage.objects.delete(key);
    });
    const second = await replace();
    expect(second.key).toBe(`documents/${userId}/${second.version}.pdf`);
    expect(second.key).not.toBe(first.key);
    expect(storage.putObject).toHaveBeenLastCalledWith(second.key, new Uint8Array([37, 80, 68, 70]), "application/pdf");
    expect([...storage.objects.keys()]).toEqual([second.key]);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(second.key);
  });

  it("cleans an upload even if storage writes bytes before reporting an error", async () => {
    const first = await replace();
    storage.putObject.mockImplementationOnce(async (key, body) => {
      storage.objects.set(key, body);
      throw new Error("Upload response lost");
    });
    await expect(replace()).rejects.toThrow("Upload response lost");
    expect([...storage.objects.keys()]).toEqual([first.key]);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(first.key);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("rolls back database changes and cleans the new upload if persistence fails", async () => {
    const first = await replace();
    await expect(replaceStoredFile({
      userId,
      prefix: `documents/${userId}`,
      extension: "txt",
      body: new Uint8Array([1]),
      contentType: "text/plain",
      commit: async (tx, file) => {
        await tx.user.update({ where: { id: userId }, data: { image: file.key } });
        throw new Error("Persistence failure");
      },
    })).rejects.toThrow("Persistence failure");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(first.key);
    expect([...storage.objects.keys()]).toEqual([first.key]);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("keeps failed upload cleanup in the database until a later retry", async () => {
    const first = await replace();
    vi.spyOn(console, "error").mockImplementation(() => {});
    storage.putObject.mockImplementationOnce(async (key, body) => {
      storage.objects.set(key, body);
      throw new Error("Upload response lost");
    });
    storage.deleteObject.mockRejectedValueOnce(new Error("R2 unavailable"));
    await expect(replace()).rejects.toThrow("Upload response lost");
    const task = await prisma.fileDeletion.findFirstOrThrow({ where: { userId } });
    expect(task).toMatchObject({ userId, attempts: 1 });
    expect(task.key).not.toBe(first.key);
    expect(task.availableAt.getTime()).toBeGreaterThan(Date.now());
    expect(storage.objects.size).toBe(2);
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 0, failed: 0 });
    await prisma.fileDeletion.update({ where: { key: task.key }, data: { availableAt: new Date(0) } });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect([...storage.objects.keys()]).toEqual([first.key]);
  });

  it("recovers an expired upload after a process interruption and keeps active and unexpired uploads", async () => {
    const active = await replace();
    const abandoned = `documents/${userId}/${randomUUID()}.pdf`;
    const inProgress = `documents/${userId}/${randomUUID()}.pdf`;
    storage.objects.set(abandoned, new Uint8Array([1]));
    storage.objects.set(inProgress, new Uint8Array([2]));
    await prisma.fileDeletion.createMany({ data: [
      { userId, key: abandoned, availableAt: new Date(0) },
      { userId, key: inProgress, availableAt: new Date(Date.now() + 3600000) },
    ] });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(storage.objects.has(abandoned)).toBe(false);
    expect(storage.objects.has(active.key)).toBe(true);
    expect(storage.objects.has(inProgress)).toBe(true);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(active.key);
  });

  it("prevents an expired upload from becoming active after cleanup has claimed its object", async () => {
    const first = await replace();
    storage.putObject.mockImplementationOnce(async (key, body) => {
      storage.objects.set(key, body);
      await prisma.fileDeletion.update({ where: { key }, data: { availableAt: new Date(0) } });
      expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    });
    await expect(replace()).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(first.key);
    expect([...storage.objects.keys()]).toEqual([first.key]);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("claims each queued deletion once when workers run together", async () => {
    const key = `documents/${userId}/${randomUUID()}.pdf`;
    storage.objects.set(key, new Uint8Array([1]));
    await prisma.fileDeletion.create({ data: { key, userId, availableAt: new Date(0) } });
    const results = await Promise.all([cleanupStoredFiles(userId), cleanupStoredFiles(userId)]);
    expect(results.reduce((sum, result) => sum + result.deleted, 0)).toBe(1);
    expect(storage.deleteObject).toHaveBeenCalledTimes(1);
    expect(storage.objects.size).toBe(0);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("treats an already absent object as an idempotent deletion", async () => {
    const key = `documents/${userId}/${randomUUID()}.pdf`;
    await prisma.fileDeletion.create({ data: { key, userId, availableAt: new Date(0) } });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 0, failed: 0 });
    expect(storage.deleteObject).toHaveBeenCalledTimes(1);
  });

  it("does not delete a file when removal fails before the transaction commits", async () => {
    const first = await replace();
    await expect(removeStoredFile(userId, async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { image: null } });
      throw new Error("Removal persistence failure");
    })).rejects.toThrow("Removal persistence failure");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(first.key);
    expect(storage.objects.has(first.key)).toBe(true);
    expect(storage.deleteObject).not.toHaveBeenCalled();
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("claims database timestamps with finer precision than JavaScript dates", async () => {
    const key = `documents/${userId}/${randomUUID()}.pdf`;
    await prisma.$executeRaw`INSERT INTO "FileDeletion" ("key", "userId", "availableAt") VALUES (${key}, ${userId}, TIMESTAMPTZ '2000-01-01 00:00:00.123456+00')`;
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(storage.deleteObject).toHaveBeenCalledWith(key);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("bounds retries at one hour and keeps the deletion queued on repeated failure", async () => {
    const key = `documents/${userId}/${randomUUID()}.pdf`;
    await prisma.fileDeletion.create({ data: { key, userId, attempts: 10, availableAt: new Date(0) } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    storage.deleteObject.mockRejectedValueOnce(new Error("R2 still unavailable"));
    const before = Date.now();
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 0, failed: 1 });
    const after = Date.now();
    const task = await prisma.fileDeletion.findUniqueOrThrow({ where: { key } });
    expect(task.attempts).toBe(11);
    expect(task.availableAt.getTime()).toBeGreaterThanOrEqual(before + 3600000);
    expect(task.availableAt.getTime()).toBeLessThanOrEqual(after + 3600000);
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 0, failed: 0 });
    expect(storage.deleteObject).toHaveBeenCalledTimes(1);
  });

  it("processes a bounded batch and leaves remaining jobs for the next run", async () => {
    const keys = Array.from({ length: 21 }, () => `documents/${userId}/${randomUUID()}.pdf`);
    await prisma.fileDeletion.createMany({ data: keys.map((key) => ({ key, userId, availableAt: new Date(0) })) });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 20, failed: 0 });
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(1);
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });
});
