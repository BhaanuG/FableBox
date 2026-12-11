import assert from "node:assert/strict";
import test from "node:test";
import { localUploadUrl, validUploadGrant } from "./uploadGrant.js";

test("local upload grants expire and bind the upload, part, and size", () => {
  process.env.BLOMP_SECRET_ACCESS_KEY = "test-secret";
  const id = "e0b648d1-05a0-42e4-91d6-0c65d2d81c28";
  const url = new URL(localUploadUrl(id, 2, 8388608));
  const { size, expires, signature } = Object.fromEntries(url.searchParams);
  assert.equal(url.origin, "http://127.0.0.1:8787");
  assert.equal(validUploadGrant(id, 2, Number(size), Number(expires), signature), true);
  assert.equal(validUploadGrant(id, 3, Number(size), Number(expires), signature), false);
  assert.equal(validUploadGrant(id, 2, Number(size) - 1, Number(expires), signature), false);
  assert.equal(validUploadGrant(id, 2, Number(size), 1, signature), false);
});
