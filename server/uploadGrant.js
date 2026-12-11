import { createHmac, timingSafeEqual } from "node:crypto";
import { secret } from "./storage.js";

const digest = (id, part, size, expires) => createHmac("sha256", secret("BLOMP_SECRET_ACCESS_KEY"))
  .update(`${id}:${part}:${size}:${expires}`).digest("hex");

export function localUploadUrl(id, part, size) {
  const expires = Math.floor(Date.now() / 1000) + 300;
  const url = new URL(`http://127.0.0.1:8787/upload/${id}/${part}`);
  url.searchParams.set("size", size);
  url.searchParams.set("expires", expires);
  url.searchParams.set("signature", digest(id, part, size, expires));
  return url.toString();
}

export function validUploadGrant(id, part, size, expires, supplied) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) || !Number.isSafeInteger(part) || part < 0 ||
    !Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(expires) ||
    expires < Math.floor(Date.now() / 1000) || expires > Math.floor(Date.now() / 1000) + 300 ||
    !/^[0-9a-f]{64}$/.test(supplied || "")) return false;
  return timingSafeEqual(Buffer.from(supplied, "hex"), Buffer.from(digest(id, part, size, expires), "hex"));
}
