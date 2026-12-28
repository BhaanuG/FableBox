import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { AbortMultipartUploadCommand, DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import { MongoClient } from "mongodb";
import { exactMediaSize, mediaInputOptions } from "./mediaInput.js";
import { masterPlaylist, renditionPlan, scalingFilter } from "./quality.js";
import { clearTemporary, markAbandonedUploads } from "../server/media.js";
import { bucket, maxVideoSize, secret, storage } from "../server/storage.js";

const uri = secret("MONGODB_URI");
if (!uri) throw new Error("MONGODB_URI is required");
const databaseName = secret("MONGODB_DB") || "bingeo";
const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, maxPoolSize: 5, minPoolSize: 0, maxIdleTimeMS: 60000, waitQueueTimeoutMS: 10000 });
const workerId = randomUUID();
const leaseMs = 5 * 60 * 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function run(command, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], env: {
      PATH: process.env.PATH || "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
      TMPDIR: process.env.TMPDIR || tmpdir(), LANG: "C",
    } });
    let errorText = "";
    let output = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stderr.on("data", (chunk) => { errorText = (errorText + chunk.toString()).slice(-4000); });
    child.stdout.on("data", (chunk) => { output += chunk.toString(); if (output.length > 65536) child.kill("SIGKILL"); });
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.on("close", (code) => { clearTimeout(timer); code === 0 ? resolve(output) : reject(new Error(`${command} failed (${code}): ${errorText}`)); });
  });
}

async function encode(source, directory, profile) {
  const { label, maxrate, bufsize, bandwidth } = profile;
  const target = path.join(directory, label);
  await mkdir(target);
  await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-filter_threads", "1", ...mediaInputOptions(), "-threads", "2", "-i", source,
    "-map", "0:v:0", "-map", "0:a:0?", "-vf", scalingFilter(profile),
    "-c:v", "libx264", "-threads", "2", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-crf", "23", "-maxrate", maxrate,
    "-bufsize", bufsize, "-force_key_frames", "expr:gte(t,n_forced*4)", "-c:a", "aac", "-b:a", "128k", "-ac", "2",
    "-f", "hls", "-hls_time", "4", "-hls_playlist_type", "vod", "-hls_flags", "independent_segments",
    "-hls_segment_filename", path.join(target, "seg_%05d.ts"), path.join(target, "index.m3u8")], 8 * 60 * 60 * 1000);
  const files = await readdir(target);
  const segment = files.sort().find((file) => /^seg_\d{5}\.ts$/.test(file));
  if (!files.includes("index.m3u8") || !segment) throw new Error("No HLS segments were produced");
  for (const file of files) if ((await stat(path.join(target, file))).size > 4_000_000) throw new Error("HLS segment exceeds delivery limit");
  // Report the actual encoded dimensions, never the nominal bounding box.
  const measured = JSON.parse(await run("ffprobe", ["-v", "error", "-protocol_whitelist", "file,pipe", "-format_whitelist", "mpegts",
    "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", path.join(target, segment)], 120000));
  const { width, height } = measured.streams?.[0] || {};
  if (!Number.isSafeInteger(width) || width < 1 || width > profile.width ||
      !Number.isSafeInteger(height) || height < 1 || height > profile.height) throw new Error("Invalid encoded dimensions");
  return { label, width, height, bandwidth };
}

async function processJob(database, job, leaseId) {
  const uploads = database.collection("uploads");
  const client = storage();
  const directory = path.join(tmpdir(), `bingeo-${job._id}-${leaseId}`);
  const outputPrefix = `hls/${job._id}/${leaseId}`;
  const uploadedKeys = [];
  let published = false;
  const heartbeat = setInterval(() => {
    uploads.updateOne({ _id: job._id, leaseId, status: "processing" }, { $set: { leaseUntil: new Date(Date.now() + leaseMs) } })
      .catch((error) => console.error("Worker heartbeat failed", error.name));
  }, 60000);
  try {
    if (!Number.isSafeInteger(job.size) || job.size < 1 || job.size > maxVideoSize) throw new Error("Invalid source size");
    await mkdir(directory, { recursive: true });
    const source = path.join(directory, "source");
    let input;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try { input = await client.send(new GetObjectCommand({ Bucket: bucket, Key: job.key })); break; }
      catch (error) { if (attempt === 4) throw error; await sleep(2000); }
    }
    if (input.ContentLength !== job.size) throw new Error("Source size changed");
    await pipeline(input.Body, exactMediaSize(job.size), createWriteStream(source));
    const probe = JSON.parse(await run("ffprobe", ["-v", "error", ...mediaInputOptions(), "-show_entries", "format=duration:stream=codec_type,width,height",
      "-of", "json", source], 120000));
    const duration = Number(probe.format?.duration);
    const video = probe.streams?.find((stream) => stream.codec_type === "video");
    if (!Number.isFinite(duration) || duration <= 0 || duration > 8 * 60 * 60 || !video ||
      !Number.isInteger(video.height) || video.height < 1 || video.height > 2160 || !Number.isInteger(video.width) || video.width < 1 || video.width > 4096)
      throw new Error("Unsupported video or duration");
    const renditions = [];
    for (const profile of renditionPlan(video.height)) renditions.push(await encode(source, directory, profile));
    await writeFile(path.join(directory, "index.m3u8"), masterPlaylist(renditions));
    for (const label of ["", ...renditions.map((rendition) => rendition.label)]) {
      const folder = path.join(directory, label);
      for (const file of label ? await readdir(folder) : ["index.m3u8"]) {
        const key = `${outputPrefix}/${label ? `${label}/` : ""}${file}`;
        const body = await readFile(path.join(folder, file));
        await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body,
          ContentType: file.endsWith(".m3u8") ? "application/vnd.apple.mpegurl" : "video/mp2t" }));
        uploadedKeys.push(key);
      }
    }
    const content = database.collection("content");
    const ref = `bingeo:video:${job._id}`;
    const selector = { id: job.contentId };
    const update = job.episode
      ? { $set: { "episodes.$[episode].videoSrc": ref, updatedAt: new Date() } }
      : { $set: { videoSrc: ref, updatedAt: new Date() } };
    if (job.episode) selector.episodes = { $elemMatch: { season: job.episode.season, number: job.episode.number } };
    const options = job.episode ? { arrayFilters: [{ "episode.season": job.episode.season, "episode.number": job.episode.number }] } : {};
    if (!await content.findOne(selector)) throw new Error("Title or episode was removed");
    const transaction = mongo.startSession();
    try {
      await transaction.withTransaction(async () => {
        const claimed = await uploads.updateOne({ _id: job._id, leaseId, status: "processing" },
          { $set: { status: "ready", outputPrefix, renditions, completedAt: new Date() }, $unset: { leaseUntil: "", leaseId: "", error: "", processingError: "", sourceRetention: "" } }, { session: transaction });
        if (!claimed.matchedCount) throw new Error("Worker lease expired");
        const previous = await content.findOne(selector, { session: transaction });
        const oldSource = job.episode
          ? previous?.episodes?.find((entry) => entry.season === job.episode.season && entry.number === job.episode.number)?.videoSrc
          : previous?.videoSrc;
        const applied = await content.updateOne(selector, update, { ...options, session: transaction });
        if (!applied.matchedCount) throw new Error("Title or episode was removed");
        if (oldSource?.startsWith("bingeo:video:") && oldSource !== ref)
          await uploads.updateOne({ _id: oldSource.slice(13), contentId: job.contentId, kind: "video", status: "ready" }, { $set: { status: "deleting" } }, { session: transaction });
      });
      published = true;
    } finally { await transaction.endSession(); }
    console.log("Media ready", job._id);
  } catch (error) {
    console.error("Media processing failed", job._id, error.message);
    if (!published) {
      const keepSource = job.sourceRetention || job.status === "ready";
      const failed = await uploads.updateOne({ _id: job._id, leaseId, status: "processing" },
        { $set: keepSource
          ? { status: "ready", processingError: "Playback conversion failed. The original remains available." }
          : { status: "failed", error: "Processing failed. Upload the file again." },
        $unset: { leaseUntil: "", leaseId: "", sourceRetention: "" } });
      for (const key of uploadedKeys) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })).catch(() => {});
      if (failed.matchedCount && !keepSource) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: job.key })).catch(() => {});
    }
  } finally {
    clearInterval(heartbeat);
    await rm(directory, { recursive: true, force: true });
  }
}

async function deleteMedia(database, job, leaseId) {
  const client = storage();
  const uploads = database.collection("uploads");
  const heartbeat = setInterval(() => uploads.updateOne({ _id: job._id, leaseId, status: "deleting-active" },
    { $set: { leaseUntil: new Date(Date.now() + leaseMs) } }).catch(() => {}), 60000);
  try {
    if (job.multipartId && !job.completedAt) await client.send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: job.key, UploadId: job.multipartId })).catch(() => {});
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: job.key }));
    if (!job.completedAt) await clearTemporary(job._id);
    if (job.kind === "video") {
      let cleared = false;
      for (let pageNumber = 0; pageNumber < 50; pageNumber += 1) {
        const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: `hls/${job._id}/`, MaxKeys: 1000 }));
        if (!page.Contents?.length) { cleared = true; break; }
        for (const object of page.Contents || []) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: object.Key }));
      }
      if (!cleared) throw new Error("Media cleanup needs another pass");
    }
    await uploads.deleteOne({ _id: job._id, leaseId, status: "deleting-active" });
  } finally { clearInterval(heartbeat); }
}

await mongo.connect();
const database = mongo.db(databaseName);
console.log("iStrem media worker ready", workerId);
let lastCleanup = 0;
while (true) {
  try {
    if (Date.now() - lastCleanup > 60 * 60 * 1000) {
      lastCleanup = Date.now();
      await markAbandonedUploads(database, { limit: 100 });
    }
    const deletionLeaseId = randomUUID();
    const now = new Date();
    const deletion = await database.collection("uploads").findOneAndUpdate({ $or: [
      { status: "deleting" }, { status: "deleting-active", leaseUntil: { $lte: now } },
    ] }, { $set: { status: "deleting-active", leaseId: deletionLeaseId, leaseUntil: new Date(now.getTime() + leaseMs) } },
    { sort: { createdAt: 1 }, returnDocument: "after" });
    if (deletion) { await deleteMedia(database, deletion, deletionLeaseId); continue; }
    const leaseId = randomUUID();
    const uploads = database.collection("uploads");
    const lease = { leaseId, leaseUntil: new Date(now.getTime() + leaseMs), startedAt: now };
    const job = await uploads.findOneAndUpdate({ kind: "video", status: "queued" },
      { $set: { ...lease, status: "processing", sourceRetention: false } }, { sort: { createdAt: 1 }, returnDocument: "before" })
      || await uploads.findOneAndUpdate({ kind: "video", status: "processing", leaseUntil: { $lte: now } },
        { $set: lease }, { sort: { createdAt: 1 }, returnDocument: "before" });
    // New uploads are processed; do not silently backfill already-ready originals.
    if (job) await processJob(database, job, leaseId);
    else await sleep(5000);
  } catch (error) { console.error("Worker loop failed", error.name); await sleep(10000); }
}
