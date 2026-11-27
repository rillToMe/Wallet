import sharp from "sharp";
import type { z } from "zod";
import { prisma } from "../db/prisma";
import { profileSchema, profilePhotoSchema } from "../validation/schemas";
import { profilePhotoVersion } from "../profile-photo";
import { getObject } from "../storage/r2";
import { replaceStoredFile, removeStoredFile } from "../storage/files";
import { ServiceError } from "./errors";

export async function saveProfile(userId: string, input: z.infer<typeof profileSchema>) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
  await prisma.user.update({ where: { id: userId }, data: { ...input, ...(input.email !== user.email ? { emailVerified: false } : {}) } });
}

export async function normalizeProfilePhoto(input: unknown): Promise<Buffer> {
  const file = profilePhotoSchema.parse(input);
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000, failOn: "warning" });
    const metadata = await image.metadata();
    if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages ?? 1) > 1) throw new Error("INVALID_PHOTO");
    return await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 85 }).timeout({ seconds: 5 }).toBuffer();
  } catch {
    throw new ServiceError("VALIDATION", "Choose a valid JPG, PNG or WebP image, up to 2 MB and 16 megapixels. Animated images are not supported.");
  }
}

function photoKey(userId: string, version: string) {
  return `avatars/${userId}/${version}.webp`;
}

export function profilePhotoKey(userId: string, image: string | null) {
  const version = profilePhotoVersion(image);
  return version ? photoKey(userId, version) : null;
}

const uploadAttempts = new Map<string, { count: number; until: number }>();

export async function uploadProfilePhoto(userId: string, input: unknown) {
  const now = Date.now();
  for (const [id, attempt] of uploadAttempts) if (attempt.until <= now) uploadAttempts.delete(id);
  const attempt = uploadAttempts.get(userId) ?? { count: 0, until: now + 60000 };
  if (attempt.count >= 5) throw new ServiceError("VALIDATION", "Too many photo uploads. Please wait one minute.");
  uploadAttempts.set(userId, { ...attempt, count: attempt.count + 1 });

  const body = await normalizeProfilePhoto(input);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { image: true } });
  return replaceStoredFile({
    userId,
    prefix: `avatars/${userId}`,
    extension: "webp",
    body,
    contentType: "image/webp",
    commit: async (tx, { version }) => {
      const image = `/api/profile/photo?v=${version}`;
      const result = await tx.user.updateMany({ where: { id: userId, image: user.image }, data: { image } });
      if (result.count !== 1) throw new ServiceError("CONFLICT", "Your photo changed in another tab. Reload your profile and try again.");
      return { previousKey: profilePhotoKey(userId, user.image), value: { image } };
    },
  });
}

export async function removeProfilePhoto(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { image: true } });
  await removeStoredFile(userId, async (tx) => {
    const result = await tx.user.updateMany({ where: { id: userId, image: user.image }, data: { image: null } });
    if (result.count !== 1) throw new ServiceError("CONFLICT", "Your photo changed in another tab. Reload your profile and try again.");
    return { previousKey: profilePhotoKey(userId, user.image), value: undefined };
  });
}

export async function readProfilePhoto(userId: string, version: string): Promise<Uint8Array> {
  const image = `/api/profile/photo?v=${version}`;
  if (profilePhotoVersion(image) !== version) throw new ServiceError("NOT_FOUND", "Profile photo not found.");
  const user = await prisma.user.findFirst({ where: { id: userId, image }, select: { id: true } });
  if (!user) throw new ServiceError("NOT_FOUND", "Profile photo not found.");
  return getObject(photoKey(userId, version));
}
