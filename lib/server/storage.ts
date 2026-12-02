import "server-only";
import { S3Client } from "@aws-sdk/client-s3";
import { ConfigurationError } from "./db";

export const VIDEO_BUCKET = "portfolio-videos";

let client: S3Client | undefined;

export function getStorage() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION;

  if (!accessKeyId || !secretAccessKey || !endpoint || !region) {
    throw new ConfigurationError("Neon Object Storage is not configured. Run neon deploy and load its AWS_* values.");
  }

  client ??= new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}
