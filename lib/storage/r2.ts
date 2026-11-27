import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";
import { ServiceError } from "../services/errors";

const configSchema = z.object({
  accountId: z.string().regex(/^[a-f0-9]{32}$/),
  accessKeyId: z.string().min(1),
  secretAccessKey: z.string().min(1),
  bucket: z.string().min(3).max(63),
});

function config() {
  return configSchema.safeParse({
    accountId: process.env.R2_ACCOUNT_ID,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET_NAME || process.env.R2_BUCKET,
  });
}

export function isStorageConfigured(): boolean {
  return config().success;
}

let storage: { client: S3Client; bucket: string } | undefined;

function objectStorage() {
  if (storage) return storage;
  const result = config();
  if (!result.success) throw new ServiceError("VALIDATION", "File storage is temporarily unavailable. Please try again later.");
  const settings = result.data;
  storage = {
    bucket: settings.bucket,
    client: new S3Client({
      endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
      region: "auto",
      credentials: { accessKeyId: settings.accessKeyId, secretAccessKey: settings.secretAccessKey },
      maxAttempts: 2,
      requestChecksumCalculation: "WHEN_REQUIRED",
      requestHandler: { connectionTimeout: 3000, requestTimeout: 10000 },
    }),
  };
  return storage;
}

export async function putObject(key: string, body: Uint8Array, contentType: string) {
  const { client, bucket } = objectStorage();
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }), { abortSignal: AbortSignal.timeout(15000) });
}

export async function getObject(key: string): Promise<Uint8Array> {
  const { client, bucket } = objectStorage();
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(15000) });
  if (!object.Body) throw new ServiceError("NOT_FOUND", "File not found.");
  return object.Body.transformToByteArray();
}

export async function deleteObject(key: string) {
  const { client, bucket } = objectStorage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(15000) });
}
