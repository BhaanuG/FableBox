import { readFileSync } from "node:fs";
import { S3Client } from "@aws-sdk/client-s3";

export const bucket = "ultra-stride-power-at-duck.com";
export const chunkSize = 8 * 1024 * 1024;
export const uploadSliceSize = 4 * 1024 * 1024;
export const maxVideoSize = 20 * 1024 * 1024 * 1024;
export const maxPosterSize = 20 * 1024 * 1024;

export function secret(name) {
  if (process.platform === "win32") return process.env[name];
  try { return readFileSync(`/run/secrets/${name}`, "utf8").trim(); }
  catch { return process.env[name]; }
}

let client;
export function storage() {
  const accessKeyId = secret("BLOMP_ACCESS_KEY_ID");
  const secretAccessKey = secret("BLOMP_SECRET_ACCESS_KEY");
  if (!accessKeyId || !secretAccessKey) throw Object.assign(new Error("Blomp storage is not configured"), { status: 503 });
  return client ||= new S3Client({
    endpoint: "https://storage.blomp.com", region: "us-east-1", forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
    credentials: { accessKeyId, secretAccessKey },
  });
}
