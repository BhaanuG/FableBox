import { randomUUID } from "node:crypto";
import { AbortMultipartUploadCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { MongoClient } from "mongodb";
import { clearVideoVariants } from "../server/media.js";
import { bucket, secret, storage } from "../server/storage.js";

const uri = secret("MONGODB_URI");
if (!uri) throw new Error("MONGODB_URI is required");
const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
const databaseName = secret("MONGODB_DB") || "bingeo";
const leaseMs = 5 * 60 * 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function deleteMedia(database, job, leaseId) {
  const uploads = database.collection("uploads");
  if (job.multipartId && !job.completedAt) await storage().send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: job.key, UploadId: job.multipartId })).catch(() => {});
  await storage().send(new DeleteObjectCommand({ Bucket: bucket, Key: job.key }));
  if (job.kind === "video") await clearVideoVariants(job._id);
  await uploads.deleteOne({ _id: job._id, leaseId, status: "deleting-active" });
}

async function publishOriginal(database, upload) {
  const content = database.collection("content");
  const uploads = database.collection("uploads");
  const selector = upload.episode
    ? { id: upload.contentId, episodes: { $elemMatch: { season: upload.episode.season, number: upload.episode.number } } }
    : { id: upload.contentId, type: "Movie" };
  const previous = await content.findOne(selector);
  if (!previous) {
    await uploads.updateOne({ _id: upload._id, status: upload.status }, { $set: { status: "deleting" } });
    return;
  }
  const ref = `bingeo:video:${upload._id}`;
  const oldSource = upload.episode
    ? previous.episodes?.find((entry) => entry.season === upload.episode.season && entry.number === upload.episode.number)?.videoSrc
    : previous.videoSrc;
  const update = upload.episode
    ? { $set: { "episodes.$[episode].videoSrc": ref, updatedAt: new Date() } }
    : { $set: { videoSrc: ref, updatedAt: new Date() } };
  const options = upload.episode
    ? { arrayFilters: [{ "episode.season": upload.episode.season, "episode.number": upload.episode.number }] }
    : {};
  const applied = await content.updateOne(selector, update, options);
  if (!applied.matchedCount) return;
  await uploads.updateOne({ _id: upload._id, status: upload.status }, {
    $set: { status: "ready", completedAt: upload.completedAt || new Date() },
    $unset: { outputPrefix: "", leaseId: "", leaseUntil: "", sourceRetention: "", processingError: "", error: "" },
  });
  if (oldSource?.startsWith("bingeo:video:") && oldSource !== ref) {
    await uploads.updateOne({ _id: oldSource.slice(13), kind: "video", status: "ready" }, { $set: { status: "deleting" } });
  }
}

await mongo.connect();
const database = mongo.db(databaseName);
await clearVideoVariants();
await database.collection("uploads").updateMany({ kind: "video", outputPrefix: { $exists: true } }, { $unset: { outputPrefix: "" } });
console.log("Original-quality media worker ready; legacy HLS copies removed");
let lastCleanup = 0;
while (true) {
  try {
    if (Date.now() - lastCleanup > 60 * 60 * 1000) {
      lastCleanup = Date.now();
      const stale = await database.collection("uploads").find({ status: "uploading", createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } }).limit(100).toArray();
      for (const upload of stale) {
        try {
          if (upload.kind === "video") await storage().send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId }));
          else await storage().send(new DeleteObjectCommand({ Bucket: bucket, Key: upload.key }));
          await database.collection("uploads").deleteOne({ _id: upload._id, status: "uploading" });
        } catch (error) { console.error("Stale upload cleanup failed", upload._id, error.name); }
      }
    }
    const uploads = database.collection("uploads");
    const now = new Date();
    const deletionLeaseId = randomUUID();
    const deletion = await uploads.findOneAndUpdate({ $or: [
      { status: "deleting" }, { status: "deleting-active", leaseUntil: { $lte: now } },
    ] }, { $set: { status: "deleting-active", leaseId: deletionLeaseId, leaseUntil: new Date(now.getTime() + leaseMs) } },
    { sort: { createdAt: 1 }, returnDocument: "after" });
    if (deletion) { await deleteMedia(database, deletion, deletionLeaseId); continue; }
    const queued = await uploads.findOneAndUpdate({ kind: "video", status: "queued" }, { $set: { status: "processing" } },
      { sort: { createdAt: 1 }, returnDocument: "after" });
    const processing = queued || await uploads.findOneAndUpdate({ kind: "video", status: "processing", $or: [{ leaseUntil: { $lte: now } }, { leaseUntil: { $exists: false } }] },
      { $unset: { leaseUntil: "", leaseId: "" } }, { sort: { createdAt: 1 }, returnDocument: "after" });
    if (processing) await publishOriginal(database, processing);
    else await sleep(5000);
  } catch (error) { console.error("Media worker loop failed", error.name); await sleep(10000); }
}
