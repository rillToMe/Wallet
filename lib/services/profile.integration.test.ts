import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

const storage = vi.hoisted(() => {
  const objects = new Map<string, Buffer>();
  return {
    objects,
    putObject: vi.fn(async (key: string, body: Uint8Array) => { objects.set(key, Buffer.from(body)); }),
    getObject: vi.fn(async (key: string) => {
      const body = objects.get(key);
      if (!body) throw new Error("Missing test object");
      return new Uint8Array(body);
    }),
    deleteObject: vi.fn(async (key: string) => { objects.delete(key); }),
  };
});
vi.mock("../storage/r2", () => storage);

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;
const { prisma } = await import("../db/prisma");
const { saveProfile, normalizeProfilePhoto, uploadProfilePhoto, removeProfilePhoto, readProfilePhoto } = await import("./profile");
const { savePreferences, deleteUserData } = await import("./settings");
const { profileSchema, preferencesSchema } = await import("../validation/schemas");
const { profilePhotoVersion, MAX_PROFILE_PHOTO_BYTES } = await import("../profile-photo");
const { cleanupStoredFiles } = await import("../storage/files");

async function photo() {
  const buffer = await sharp({ create: { width: 400, height: 300, channels: 3, background: "white" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  return new File([new Uint8Array(buffer)], "photo.jpg", { type: "image/jpeg" });
}

describe.skipIf(!testUrl)("profile and photo ownership", () => {
  let userId: string;
  let foreignId: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    storage.objects.clear();
    userId = (await prisma.user.create({ data: { name: "Profile", email: `profile-${randomUUID()}@test.dev`, emailVerified: true } })).id;
    foreignId = (await prisma.user.create({ data: { name: "Foreign", email: `profile-foreign-${randomUUID()}@test.dev` } })).id;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await prisma.fileDeletion.deleteMany({ where: { userId: { in: [userId, foreignId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userId, foreignId] } } });
  });

  it("updates only personal details and rechecks email verification", async () => {
    const email = `updated-${randomUUID()}@test.dev`;
    await saveProfile(userId, profileSchema.parse({ name: "  Updated name  ", email: email.toUpperCase(), id: foreignId, image: "https://example.com/photo.jpg", baseCurrency: "USD" }));
    expect(await prisma.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({ name: "Updated name", email, emailVerified: false, image: null, baseCurrency: "IDR" });
    expect(await prisma.user.findUniqueOrThrow({ where: { id: foreignId } })).toMatchObject({ name: "Foreign" });
    const foreign = await prisma.user.findUniqueOrThrow({ where: { id: foreignId } });
    await expect(saveProfile(userId, profileSchema.parse({ name: "Invalid duplicate", email: foreign.email }))).rejects.toMatchObject({ code: "P2002" });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).name).toBe("Updated name");
  });

  it("keeps preferences separate from personal details and photo", async () => {
    const uploaded = await uploadProfilePhoto(userId, await photo());
    const before = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await savePreferences(userId, preferencesSchema.parse({ name: "Injected name", email: "injected@test.dev", image: null, baseCurrency: "USD", locale: "en-US", timezone: "Asia/Jakarta", weekStart: "MONDAY", dateFormat: "yyyy-MM-dd", theme: "DARK", defaultAccountId: "" }));
    expect(await prisma.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({ name: before.name, email: before.email, image: uploaded.image, baseCurrency: "USD" });
  });

  it("decodes and normalizes a photo, strips metadata, and rejects foreign reads", async () => {
    const uploaded = await uploadProfilePhoto(userId, await photo());
    const version = profilePhotoVersion(uploaded.image);
    expect(version).not.toBeNull();
    const buffer = await readProfilePhoto(userId, version ?? "");
    const metadata = await sharp(buffer).metadata();
    expect(metadata).toMatchObject({ format: "webp", width: 256, height: 256 });
    expect(metadata.exif).toBeUndefined();
    expect(metadata.orientation).toBeUndefined();
    storage.getObject.mockClear();
    await expect(readProfilePhoto(foreignId, version ?? "")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(readProfilePhoto(userId, "../../foreign")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(storage.getObject).not.toHaveBeenCalled();
    expect([...storage.objects.keys()]).toEqual([`avatars/${userId}/${version}.webp`]);
  });

  it("rejects empty, oversized, unsupported, spoofed and corrupt uploads before storage", async () => {
    for (const invalid of [
      null,
      new File([], "empty.png", { type: "image/png" }),
      new File([new Uint8Array(MAX_PROFILE_PHOTO_BYTES + 1)], "large.jpg", { type: "image/jpeg" }),
      new File(["<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'/>"], "photo.svg", { type: "image/svg+xml" }),
      new File(["<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'/>"], "photo.png", { type: "image/png" }),
      new File(["not a real photo"], "photo.jpg", { type: "image/jpeg" }),
    ]) await expect(normalizeProfilePhoto(invalid)).rejects.toThrow();
    expect(storage.putObject).not.toHaveBeenCalled();
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBeNull();
  });

  it("rejects images over the pixel limit", async () => {
    const buffer = await sharp({ create: { width: 4096, height: 4096, channels: 3, background: "white" } }).png().toBuffer();
    await expect(normalizeProfilePhoto(new File([new Uint8Array(buffer)], "large.png", { type: "image/png" }))).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it.each(["png", "webp"] as const)("accepts a valid %s photo", async (format) => {
    const input = await sharp({ create: { width: 32, height: 32, channels: 3, background: "white" } }).toFormat(format).toBuffer();
    const output = await normalizeProfilePhoto(new File([new Uint8Array(input)], `photo.${format}`, { type: `image/${format}` }));
    expect(await sharp(output).metadata()).toMatchObject({ format: "webp", width: 256, height: 256 });
  });

  it("replaces and removes only the current user's stored photo", async () => {
    const foreign = await uploadProfilePhoto(foreignId, await photo());
    const foreignKey = `avatars/${foreignId}/${profilePhotoVersion(foreign.image)}.webp`;
    const first = await uploadProfilePhoto(userId, await photo());
    const second = await uploadProfilePhoto(userId, await photo());
    expect(storage.objects.has(`avatars/${userId}/${profilePhotoVersion(first.image)}.webp`)).toBe(false);
    expect(storage.objects.size).toBe(2);
    expect(storage.objects.has(foreignKey)).toBe(true);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: foreignId } })).image).toBe(foreign.image);
    await removeProfilePhoto(userId);
    expect([...storage.objects.keys()]).toEqual([foreignKey]);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBeNull();
    await expect(readProfilePhoto(userId, profilePhotoVersion(second.image) ?? "")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("keeps the previous photo when upload fails", async () => {
    const first = await uploadProfilePhoto(userId, await photo());
    storage.putObject.mockRejectedValueOnce(new Error("Test upload failure"));
    await expect(uploadProfilePhoto(userId, await photo())).rejects.toThrow("Test upload failure");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(first.image);
    expect(storage.objects.size).toBe(1);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("cleans an upload that loses a concurrent update without removing the winning photo", async () => {
    const winner = `/api/profile/photo?v=${randomUUID()}`;
    storage.putObject.mockImplementationOnce(async (key, body) => {
      storage.objects.set(key, Buffer.from(body));
      await prisma.user.update({ where: { id: userId }, data: { image: winner } });
    });
    await expect(uploadProfilePhoto(userId, await photo())).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(winner);
    expect(storage.objects.size).toBe(0);
    expect(storage.deleteObject).toHaveBeenCalledTimes(1);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("limits repeated uploads without changing the last saved photo", async () => {
    const input = await photo();
    for (let attempt = 0; attempt < 5; attempt++) await uploadProfilePhoto(userId, input);
    const saved = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await expect(uploadProfilePhoto(userId, input)).rejects.toThrow("Too many photo uploads");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(saved.image);
    expect(storage.putObject).toHaveBeenCalledTimes(5);
    expect(storage.objects.size).toBe(1);
  });

  it("keeps exactly the winning photo when two replacements upload together", async () => {
    await uploadProfilePhoto(userId, await photo());
    let releaseUploads: () => void = () => {};
    const bothUploaded = new Promise<void>((resolve) => { releaseUploads = resolve; });
    let uploadedCount = 0;
    const concurrentUpload = async (key: string, body: Uint8Array) => {
      storage.objects.set(key, Buffer.from(body));
      uploadedCount++;
      if (uploadedCount === 2) releaseUploads();
      await bothUploaded;
    };
    storage.putObject.mockImplementationOnce(concurrentUpload).mockImplementationOnce(concurrentUpload);
    const input = await photo();
    const results = await Promise.allSettled([uploadProfilePhoto(userId, input), uploadProfilePhoto(userId, input)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const failure = results.find((result) => result.status === "rejected");
    expect(failure?.status === "rejected" ? failure.reason : null).toMatchObject({ code: "CONFLICT" });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect([...storage.objects.keys()]).toEqual([`avatars/${userId}/${profilePhotoVersion(user.image)}.webp`]);
    expect(await prisma.fileDeletion.count({ where: { userId } })).toBe(0);
  });

  it("keeps the saved replacement and retries a failed old-object cleanup from the database", async () => {
    const first = await uploadProfilePhoto(userId, await photo());
    const previousKey = `avatars/${userId}/${profilePhotoVersion(first.image)}.webp`;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      storage.deleteObject.mockRejectedValueOnce(new Error("Test cleanup failure"));
      const replacement = await uploadProfilePhoto(userId, await photo());
      expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(replacement.image);
      expect(log).toHaveBeenCalledWith("[storage] File deletion failed; retry remains queued.");
      expect(storage.objects.size).toBe(2);
      expect(await prisma.fileDeletion.findUniqueOrThrow({ where: { key: previousKey } })).toMatchObject({ userId, attempts: 1 });
      await prisma.fileDeletion.update({ where: { key: previousKey }, data: { availableAt: new Date(0) } });
      expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
      expect(storage.objects.has(previousKey)).toBe(false);
      expect(storage.objects.size).toBe(1);
      expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBe(replacement.image);
    } finally { log.mockRestore(); }
  });

  it("removes the reference and queues the file when deletion fails", async () => {
    const first = await uploadProfilePhoto(userId, await photo());
    const key = `avatars/${userId}/${profilePhotoVersion(first.image)}.webp`;
    vi.spyOn(console, "error").mockImplementation(() => {});
    storage.deleteObject.mockRejectedValueOnce(new Error("Test delete failure"));
    await removeProfilePhoto(userId);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).image).toBeNull();
    expect(storage.objects.has(key)).toBe(true);
    expect(await prisma.fileDeletion.findUniqueOrThrow({ where: { key } })).toMatchObject({ userId, attempts: 1 });
    await prisma.fileDeletion.update({ where: { key }, data: { availableAt: new Date(0) } });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(storage.objects.size).toBe(0);
  });

  it("retains cleanup work after account deletion when R2 is unavailable", async () => {
    await uploadProfilePhoto(userId, await photo());
    vi.spyOn(console, "error").mockImplementation(() => {});
    storage.deleteObject.mockRejectedValueOnce(new Error("Test delete failure"));
    await deleteUserData(userId, "DELETE");
    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    const task = await prisma.fileDeletion.findFirstOrThrow({ where: { userId } });
    expect(task.attempts).toBe(1);
    await prisma.fileDeletion.update({ where: { key: task.key }, data: { availableAt: new Date(0) } });
    expect(await cleanupStoredFiles(userId)).toEqual({ deleted: 1, failed: 0 });
    expect(storage.objects.size).toBe(0);
  });

  it("removes the stored photo when the user deletes their account", async () => {
    await uploadProfilePhoto(userId, await photo());
    await deleteUserData(userId, "DELETE");
    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    expect(storage.objects.size).toBe(0);
    expect(await prisma.user.findUnique({ where: { id: foreignId } })).not.toBeNull();
  });
});
