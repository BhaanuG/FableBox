import { createServer } from "node:http";
import { MongoClient } from "mongodb";
import { AbortMultipartUploadCommand, DeleteObjectCommand, PutObjectCommand, UploadPartCommand } from "@aws-sdk/client-s3";
import { bucket, chunkSize, storage } from "../server/storage.js";
import { validUploadGrant } from "../server/uploadGrant.js";

const origin = "https://istrem.vercel.app";
const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
await mongo.connect();
const uploads = mongo.db("bingeo").collection("uploads");
for (const upload of await uploads.find({ status: "deleting" }).toArray()) {
  try {
    if (upload.multipartId && upload.kind === "video") await storage().send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId })).catch(() => {});
    await storage().send(new DeleteObjectCommand({ Bucket: bucket, Key: upload.key }));
    await uploads.deleteOne({ _id: upload._id, status: "deleting" });
  } catch (error) { console.error("Media cleanup failed", upload._id, error.name); }
}
const server = createServer(async (req, res) => {
  const reply = (code, message) => { res.writeHead(code, { "Content-Type": "text/plain", "Cache-Control": "no-store" }); res.end(message); };
  if (req.headers.origin !== origin) { console.warn("Upload rejected: origin"); return reply(403, "Invalid origin"); }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Methods": "PUT", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Private-Network": "true" });
    return res.end();
  }
  if (req.method !== "PUT") return reply(405, "Method not allowed");
  const url = new URL(req.url, "http://127.0.0.1:8787");
  const match = url.pathname.match(/^\/upload\/([0-9a-f-]{36})\/(\d{1,5})$/i);
  if (!match) { console.warn("Upload rejected: path"); return reply(404, "Not found"); }
  const part = Number(match[2]);
  const size = Number(url.searchParams.get("size"));
  const expires = Number(url.searchParams.get("expires"));
  if (!validUploadGrant(match[1], part, size, expires, url.searchParams.get("signature"))) {
    console.warn("Upload rejected: grant signature or expiry");
    return reply(403, "Invalid upload grant");
  }
  if (Number(req.headers["content-length"]) !== size) {
    console.warn("Upload rejected: content length");
    return reply(400, "Uploaded size does not match");
  }
  try {
    const upload = await uploads.findOne({ _id: match[1], status: "uploading" });
    if (!upload) { console.warn("Upload rejected: record not found"); return reply(404, "Upload not found"); }
    const expected = part === 0 && upload.kind === "poster" ? upload.size :
      part > 0 && upload.kind === "video" && part <= Math.ceil(upload.size / chunkSize) ? Math.min(chunkSize, upload.size - (part - 1) * chunkSize) : 0;
    if (expected !== size) { console.warn("Upload rejected: size"); return reply(403, "Invalid upload size"); }
    const command = part === 0
      ? new PutObjectCommand({ Bucket: bucket, Key: upload.key, Body: req, ContentLength: size, ContentType: upload.mime })
      : new UploadPartCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId, PartNumber: part, Body: req, ContentLength: size });
    await storage().send(command);
    reply(200, "Uploaded");
  } catch (error) { console.error("Local upload failed", error.name); reply(502, "Upload failed"); }
});
server.listen(8787, "127.0.0.1", () => console.log("IStrem local uploader ready on 127.0.0.1:8787"));
