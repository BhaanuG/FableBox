import assert from "node:assert/strict";
import test from "node:test";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket, storage } from "./storage.js";

test("Blomp upload URLs are signed for the fixed bucket and key", async () => {
  process.env.BLOMP_ACCESS_KEY_ID = "test-key";
  process.env.BLOMP_SECRET_ACCESS_KEY = "test-secret";
  const url = new URL(await getSignedUrl(storage(), new PutObjectCommand({ Bucket: bucket, Key: "posters/test.jpg", ContentType: "image/jpeg", ContentLength: 1024 }), { expiresIn: 300 }));
  assert.equal(url.origin, "https://storage.blomp.com");
  assert.equal(url.pathname, `/${bucket}/posters/test.jpg`);
  assert.equal(url.searchParams.get("X-Amz-Expires"), "300");
  assert.match(url.searchParams.get("X-Amz-SignedHeaders"), /content-length/);
});
