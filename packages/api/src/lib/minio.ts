import { env } from "@intelligent-doc-qa/env/server";
import { Client } from "minio";

const endpointParts = env.MINIO_ENDPOINT.split(":");
const host = endpointParts[0] ?? env.MINIO_ENDPOINT;
const port = endpointParts[1] ? parseInt(endpointParts[1], 10) : 9000;

export const minioClient = new Client({
  endPoint: host,
  port,
  useSSL: false,
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
});

export const BUCKET_NAME = env.MINIO_BUCKET;

/**
 * 确保 bucket 存在，不存在则创建
 */
export async function ensureBucket(): Promise<void> {
  const exists = await minioClient.bucketExists(BUCKET_NAME);
  if (!exists) {
    await minioClient.makeBucket(BUCKET_NAME);
  }
}
