import { randomBytes, randomUUID, createHash } from "node:crypto";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { AbortMultipartUploadCommand, CompleteMultipartUploadCommand, CreateMultipartUploadCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, ListPartsCommand, PutObjectCommand, UploadPartCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket, chunkSize, uploadSliceSize, maxPosterSize, maxVideoSize, storage } from "./storage.js";

const mediaRef = (id) => `bingeo:video:${id}`;
const posterPath = (id) => `/api/media/posters/${id}`;
const mediaId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const streamToken = /^[0-9a-f]{64}$/;
const maxDeliveryBytes = 4_000_000;

async function smallObject(object, limit = maxDeliveryBytes) {
  if ((object.ContentLength || 0) > limit) { object.Body.destroy?.(); return null; }
  const chunks = [];
  let length = 0;
  for await (const chunk of object.Body) {
    length += chunk.length;
    if (length > limit) { object.Body.destroy?.(); return null; }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

const tempKey = (id, part) => `temporary/${id}/${part}`;

async function readSlice(req) {
  if (Buffer.isBuffer(req.body)) return req.body.length <= uploadSliceSize ? req.body : null;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > uploadSliceSize) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

export async function clearTemporary(id, getStorage = storage) {
  const client = getStorage();
  let marker;
  do {
    const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: `temporary/${id}/`, ContinuationToken: marker }));
    for (const object of page.Contents || []) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: object.Key }));
    marker = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (marker);
}

export async function clearVideoVariants(id, getStorage = storage) {
  const client = getStorage();
  let marker;
  do {
    const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: id ? `hls/${id}/` : "hls/", ContinuationToken: marker }));
    for (const object of page.Contents || []) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: object.Key }));
    marker = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (marker);
}

async function discardUpload(upload, uploads, getStorage = storage) {
  const client = getStorage();
  if (!upload.completedAt) {
    try { await client.send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId })); }
    catch (error) { if (error.name !== "NoSuchUpload" && error.$metadata?.httpStatusCode !== 404) throw error; }
  }
  await Promise.all([
    client.send(new DeleteObjectCommand({ Bucket: bucket, Key: upload.key })),
    ...(upload.kind === "video" ? [clearVideoVariants(upload._id, getStorage)] : []),
    ...(!upload.completedAt ? [clearTemporary(upload._id, getStorage)] : []),
  ]);
  await uploads.deleteOne({ _id: upload._id, status: "deleting" });
}

async function listUploadParts(upload, client) {
  const parts = [];
  let marker;
  do {
    const page = await client.send(new ListPartsCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId, PartNumberMarker: marker }));
    parts.push(...(page.Parts || []));
    marker = page.IsTruncated ? page.NextPartNumberMarker : undefined;
  } while (marker);
  return parts;
}

// Both the API and worker share the same stale-upload claim. Activity is
// refreshed before any storage mutation, and the final claim is conditional.
export async function markAbandonedUploads(database, { cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000), limit = 5, getStorage = storage } = {}) {
  const uploads = database.collection("uploads");
  const stale = { status: "uploading", createdAt: { $lt: cutoff }, $or: [{ lastActivityAt: { $lt: cutoff } }, { lastActivityAt: { $exists: false } }] };
  const candidates = await uploads.find(stale).limit(limit).toArray();
  let marked = 0;
  for (const upload of candidates) {
    const client = getStorage();
    try {
      const parts = await listUploadParts(upload, client);
      if (parts.some((part) => part.LastModified && new Date(part.LastModified) >= cutoff)) continue;
    } catch (error) { if (error.name !== "NoSuchUpload" && error.$metadata?.httpStatusCode !== 404) throw error; }
    let marker;
    let hasActiveSlice = false;
    do {
      const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: `temporary/${upload._id}/`, ContinuationToken: marker }));
      if (page.Contents?.some((object) => object.LastModified && new Date(object.LastModified) >= cutoff)) { hasActiveSlice = true; break; }
      marker = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (marker);
    if (hasActiveSlice) continue;
    const claim = await uploads.updateOne({ _id: upload._id, ...stale }, { $set: { status: "deleting" } });
    marked += claim.matchedCount;
  }
  return marked;
}

export function rewritePlaylist(playlist, token, name) {
  const prefix = `/api/streams/${token}/`;
  const folder = name.includes("/") ? name.split("/")[0] + "/" : "";
  return playlist.split(/\r?\n/).map((line) => {
    if (!line) return line;
    if (line.startsWith("#")) { if (/URI\s*=/.test(line)) throw new Error("Invalid stored playlist"); return line; }
    if (name === "index.m3u8" ? !/^(?:v720|v480)\/index\.m3u8$/.test(line) : !/^seg_\d{5}\.ts$/.test(line))
      throw new Error("Invalid stored playlist");
    return prefix + folder + line;
  }).join("\n");
}

export function isMediaRef(value) { return typeof value === "string" && mediaId.test(value.slice(13)) && value.startsWith("bingeo:video:"); }
export function isPosterPath(value) { return typeof value === "string" && value.startsWith("/api/media/posters/") && mediaId.test(value.slice(19)); }
export const catalogReady = (item) => Boolean(isPosterPath(item?.image) && (item.type === "Movie"
  ? isMediaRef(item.videoSrc) : item.type === "Series" && (item.episodes || []).some((episode) => isMediaRef(episode.videoSrc))));
export const isReleased = (item) => item?.published && (!Number.isFinite(item.launchAt) || item.launchAt <= Date.now());

export async function catalogPosterUrls(database, titles, { getStorage = storage, signUrl = getSignedUrl } = {}) {
  const expected = new Map();
  for (const item of titles) {
    for (const ref of [item.image, item.portraitImage].filter(isPosterPath)) {
      const id = ref.slice(19);
      if (!expected.has(id)) expected.set(id, new Set());
      expected.get(id).add(item.id);
    }
  }
  if (!expected.size) return new Map();
  const posters = await database.collection("uploads").find({ _id: { $in: [...expected.keys()] }, kind: { $in: ["poster", "portrait"] }, status: "ready" }, { projection: { key: 1, contentId: 1 } }).toArray();
  const owned = posters.filter((poster) => expected.get(poster._id)?.has(poster.contentId));
  if (!owned.length) return new Map();
  const client = getStorage();
  const urls = new Map();
  // Bound outstanding signer work; never sign a cross-title media reference.
  for (let index = 0; index < owned.length; index += 16) {
    await Promise.all(owned.slice(index, index + 16).map(async (poster) => {
      urls.set(`${poster.contentId}:${poster._id}`, await signUrl(client, new GetObjectCommand({ Bucket: bucket, Key: poster.key }), { expiresIn: 10 * 60 }));
    }));
  }
  return urls;
}

export async function deleteMedia(database, references, contentId, getStorage = storage, onlyReferences = false) {
  const ids = [...references].map((reference) => isMediaRef(reference) ? reference.slice(13) : isPosterPath(reference) ? reference.slice(19) : null).filter(Boolean);
  if (!Number.isSafeInteger(contentId) || contentId < 1 || (onlyReferences && !ids.length)) return;
  const uploads = database.collection("uploads");
  const selector = { contentId, ...(onlyReferences ? { _id: { $in: ids } } : {}) };
  await uploads.updateMany({ ...selector, status: { $in: ["ready", "uploading", "queued", "processing", "failed"] } }, { $set: { status: "deleting" } });
  const pending = await uploads.find({ ...selector, status: "deleting" }).toArray();
  for (let index = 0; index < pending.length; index += 4) {
    await Promise.all(pending.slice(index, index + 4).map(async (upload) => {
      try { await discardUpload(upload, uploads, getStorage); }
      catch (error) { console.error("Media deletion failed", upload._id, error.name); }
    }));
  }
}

export async function createStream(database, user, session, source, contentId, episode) {
  if (!source) return null;
  if (!isMediaRef(source)) return null;
  const upload = await database.collection("uploads").findOne({ _id: source.slice(13), kind: "video", contentId, episode: episode || null,
    $or: [{ status: "ready" }, { status: "processing", sourceRetention: true }] });
  if (!upload) return null;
  const token = randomBytes(32).toString("hex");
  await database.collection("streams").insertOne({
    tokenHash: createHash("sha256").update(token).digest("hex"), userId: user._id, sessionId: session._id,
    uploadId: upload._id, contentId, episode: episode || null, expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
  });
  return { videoSrc: `/api/streams/${token}/${upload.outputPrefix ? "index.m3u8" : "source"}` };
}

export function parseVideoRange(header, size) {
  if (typeof header !== "string" || !Number.isSafeInteger(size) || size < 1) return null;
  // Some browsers seek to the end of an MP4 for its metadata via a suffix range.
  const suffix = header.match(/^bytes=-(\d+)$/);
  if (suffix) {
    const length = Number(suffix[1]);
    if (!Number.isSafeInteger(length) || length < 1) return null;
    return { start: Math.max(0, size - Math.min(length, chunkSize)), end: size - 1 };
  }
  const match = header.match(/^bytes=(\d+)-(\d*)$/);
  if (!match) return null;
  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start < 0 || start >= size || requestedEnd < start) return null;
  return { start, end: Math.min(requestedEnd, size - 1, start + chunkSize - 1) };
}

// Stream bounded HLS segments immediately instead of waiting for the entire
// object. Keep the existing size cap, session authorization and private cache policy.
export async function streamHlsSegment(res, object) {
  const size = object.ContentLength;
  const headers = { "Content-Type": "video/mp2t", "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
  if (size == null) {
    const bytes = await smallObject(object);
    if (!bytes) return false;
    res.writeHead(200, { ...headers, "Content-Length": bytes.length });
    res.end(bytes);
    return true;
  }
  if (!Number.isSafeInteger(size) || size < 1 || size > maxDeliveryBytes) {
    object.Body.destroy?.();
    return false;
  }
  let received = 0;
  const guard = new Transform({
    transform(chunk, _, callback) {
      received += chunk.length;
      if (received > size) return callback(new Error("Media segment length exceeded"));
      callback(null, chunk);
    },
    flush(callback) { callback(received === size ? null : new Error("Media segment truncated")); },
  });
  if (res.destroyed) { object.Body.destroy?.(); return true; }
  res.writeHead(200, { ...headers, "Content-Length": size });
  // pipeline propagates backpressure and closes the storage body on disconnect.
  try { await pipeline(object.Body, guard, res); }
  catch { if (!res.destroyed) res.destroy(); }
  return true;
}

export async function streamSource(res, upload, range, getStorage = storage) {
  const object = await getStorage().send(new GetObjectCommand({ Bucket: bucket, Key: upload.key,
    ...(range ? { Range: `bytes=${range.start}-${range.end}` } : {}) }));
  const status = range ? 206 : 200;
  res.writeHead(status, {
    "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "Content-Length": range ? range.end - range.start + 1 : upload.size,
    ...(range ? { "Content-Range": `bytes ${range.start}-${range.end}/${upload.size}` } : {}),
    "Content-Type": upload.mime || "application/octet-stream", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
  });
  res.on("close", () => { if (!res.writableEnded) object.Body.destroy(); });
  object.Body.on("error", () => res.destroy());
  object.Body.pipe(res);
}

export async function streamDownload(res, upload, start, end, getStorage = storage) {
  const length = end - start + 1;
  const object = await getStorage().send(new GetObjectCommand({
    Bucket: bucket, Key: upload.key, Range: `bytes=${start}-${end}`,
  }));
  res.writeHead(206, {
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Content-Length": length,
    "Content-Range": `bytes ${start}-${end}/${upload.size}`,
    "Content-Type": upload.mime || "application/octet-stream",
    ETag: upload._id,
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  });
  res.on("close", () => { if (!res.writableEnded) object.Body.destroy(); });
  object.Body.on("error", () => res.destroy());
  object.Body.pipe(res);
}

export function uploadSummary(upload) {
  const { _id, kind, episode, status, error, createdAt } = upload;
  const result = { id: _id, kind, episode, status, error, createdAt };
  if (kind === "video") {
    result.playback = {
      mode: status === "ready" ? (upload.outputPrefix ? "adaptive" : "original") : (["queued", "processing"].includes(status) ? "preparing" : "unavailable"),
      qualities: upload.outputPrefix && Array.isArray(upload.renditions)
        ? [...new Set(upload.renditions.map((entry) => entry?.height).filter((height) => Number.isInteger(height) && height > 0 && height <= 720))].sort((a, b) => b - a)
        : [],
    };
  }
  return result;
}

export async function handleMedia(req, res, { database, user, session, content, path, method, send, readBody, getStorage = storage }) {
  const uploads = database.collection("uploads");
  if (path === "/admin/uploads" && method === "GET") {
    const contentId = Number(new URL(req.url, "http://localhost").searchParams.get("contentId"));
    if (!Number.isSafeInteger(contentId) || contentId < 1) return send(res, 400, { error: "Invalid title" });
    const jobs = await uploads.find({ contentId }).sort({ createdAt: -1 }).limit(30).toArray();
    return send(res, 200, { uploads: jobs.map(uploadSummary) });
  }
  if (path === "/admin/uploads/cleanup" && method === "POST") {
    await markAbandonedUploads(database, { getStorage });
    const pending = await uploads.find({ status: "deleting" }).limit(5).toArray();
    await Promise.all(pending.map(async (upload) => {
      try { await discardUpload(upload, uploads, getStorage); }
      catch (error) { console.error("Upload cleanup failed", upload._id, error.name); }
    }));
    return send(res, 200, { checked: pending.length });
  }
  if (path === "/admin/uploads" && method === "POST") {
    const body = await readBody(req);
    const { kind, contentId, size, mime, fingerprint } = body || {};
    if (!Number.isSafeInteger(contentId) || contentId < 1 || !Number.isSafeInteger(size) || size < 1 ||
      !["poster", "portrait", "video"].includes(kind) || size > (kind !== "video" ? maxPosterSize : maxVideoSize) ||
      !/^[0-9a-f]{64}$/.test(fingerprint || "")) return send(res, 400, { error: "Invalid upload" });
    const allowedPosters = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
    if (kind !== "video" ? !Object.hasOwn(allowedPosters, mime) : !["video/mp4", "video/quicktime", "video/x-matroska"].includes(mime)) return send(res, 400, { error: "Unsupported file type" });
    const title = await content.findOne({ id: contentId });
    if (!title) return send(res, 404, { error: "Title not found" });
    let episode = null;
    if (kind === "video" && title.type === "Series") {
      const { season, number } = body.episode || {};
      if (!Number.isSafeInteger(season) || !Number.isSafeInteger(number)) return send(res, 400, { error: "Choose an episode" });
      episode = title.episodes?.find((entry) => entry.season === season && entry.number === number);
      if (!episode) return send(res, 404, { error: "Episode not found" });
      episode = { season, number };
    } else if (body.episode !== undefined) return send(res, 400, { error: "Invalid episode" });
    const previous = await uploads.findOne({ kind, contentId, episode, size, mime, fingerprint, status: "uploading" });
    if (previous) {
      const touched = await uploads.updateOne({ _id: previous._id, status: "uploading" }, { $set: { lastActivityAt: new Date() } });
      if (!touched.matchedCount) return send(res, 409, { error: "Upload unavailable" });
      const parts = await listUploadParts(previous, getStorage());
      return send(res, 200, { id: previous._id, chunkSize: uploadSliceSize, partSize: chunkSize,
        completedParts: parts.filter((part) => part.Size === Math.min(chunkSize, size - (part.PartNumber - 1) * chunkSize)).map((part) => part.PartNumber) });
    }
    const id = randomUUID();
    const key = kind !== "video" ? `posters/${id}.${allowedPosters[mime]}` : `sources/${id}`;
    const client = getStorage();
    const record = { _id: id, kind, contentId, episode, size, mime, fingerprint, key, status: "uploading", createdAt: new Date(), lastActivityAt: new Date() };
    const started = await client.send(new CreateMultipartUploadCommand({ Bucket: bucket, Key: key, ContentType: mime }));
    record.multipartId = started.UploadId;
    try { await uploads.insertOne(record); }
    catch (error) { await client.send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: key, UploadId: started.UploadId })); throw error; }
    return send(res, 201, { id, chunkSize: uploadSliceSize, partSize: chunkSize, completedParts: [] });
  }
  const sliceMatch = path.match(/^\/admin\/uploads\/([0-9a-f-]{36})\/parts\/(\d{1,4})\/(0|1)$/i);
  if (sliceMatch && method === "PUT" && mediaId.test(sliceMatch[1])) {
    const upload = await uploads.findOne({ _id: sliceMatch[1], status: "uploading" });
    if (!upload) return send(res, 404, { error: "Upload not found" });
    const part = Number(sliceMatch[2]);
    const piece = Number(sliceMatch[3]);
    const partLength = Math.min(chunkSize, upload.size - (part - 1) * chunkSize);
    const expected = piece === 0 ? Math.min(uploadSliceSize, partLength) : partLength - uploadSliceSize;
    if (part < 1 || partLength < 1 || expected < 1 || expected > uploadSliceSize || req.headers["content-type"] !== "application/octet-stream")
      return send(res, 400, { error: "Invalid upload part" });
    const bytes = await readSlice(req);
    if (!bytes || bytes.length !== expected) return send(res, 400, { error: "Upload part size does not match" });
    const touched = await uploads.updateOne({ _id: upload._id, status: "uploading" }, { $set: { lastActivityAt: new Date() } });
    if (!touched.matchedCount) return send(res, 409, { error: "Upload unavailable" });
    const client = getStorage();
    if (piece === 0 && partLength > uploadSliceSize) {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: tempKey(upload._id, part), Body: bytes, ContentLength: bytes.length }));
      return send(res, 200, { stored: true });
    }
    let body = bytes;
    if (piece === 1) {
      let first;
      try { first = await client.send(new GetObjectCommand({ Bucket: bucket, Key: tempKey(upload._id, part) })); }
      catch (error) { if (error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) return send(res, 409, { error: "Retry this upload part" }); throw error; }
      const firstBytes = await smallObject(first, uploadSliceSize);
      if (!firstBytes || firstBytes.length !== uploadSliceSize) return send(res, 409, { error: "Retry this upload part" });
      body = Buffer.concat([firstBytes, bytes], partLength);
    }
    await client.send(new UploadPartCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId, PartNumber: part, Body: body, ContentLength: partLength }));
    if (piece === 1) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: tempKey(upload._id, part) }));
    return send(res, 200, { stored: true });
  }
  const cancelMatch = path.match(/^\/admin\/uploads\/([0-9a-f-]{36})$/i);
  if (cancelMatch && method === "DELETE" && mediaId.test(cancelMatch[1])) {
    const upload = await uploads.findOneAndUpdate({ _id: cancelMatch[1], status: "uploading" }, { $set: { status: "deleting" } }, { returnDocument: "before" })
      || await uploads.findOne({ _id: cancelMatch[1], status: "deleting" });
    if (!upload) return send(res, 404, { error: "Upload not found" });
    await discardUpload(upload, uploads, getStorage);
    return send(res, 200, { ok: true });
  }
  const completeMatch = path.match(/^\/admin\/uploads\/([0-9a-f-]{36})\/complete$/i);
  if (completeMatch && method === "POST" && mediaId.test(completeMatch[1])) {
    const upload = await uploads.findOne({ _id: completeMatch[1] });
    if (!upload) return send(res, 404, { error: "Upload not found" });
    if (["queued", "processing", "ready"].includes(upload.status)) return send(res, 200, { status: upload.status });
    if (upload.status !== "uploading") return send(res, 409, { error: "Upload unavailable" });
    const touched = await uploads.updateOne({ _id: upload._id, status: "uploading" }, { $set: { lastActivityAt: new Date() } });
    if (!touched.matchedCount) return send(res, 409, { error: "Upload unavailable" });
    const client = getStorage();
    let parts;
    let completed = false;
    try {
      parts = await listUploadParts(upload, client);
    } catch (error) {
      if (error.name !== "NoSuchUpload" && error.$metadata?.httpStatusCode !== 404) throw error;
      const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: upload.key }));
      completed = object.ContentLength === upload.size;
      if (!completed) return send(res, 400, { error: "Uploaded size does not match" });
    }
    if (!completed) {
      if (parts.length !== Math.ceil(upload.size / chunkSize) || parts.some((part, index) => part.PartNumber !== index + 1) ||
        parts.reduce((total, part) => total + (part.Size || 0), 0) !== upload.size) return send(res, 400, { error: "Upload is incomplete" });
      await client.send(new CompleteMultipartUploadCommand({ Bucket: bucket, Key: upload.key, UploadId: upload.multipartId,
        MultipartUpload: { Parts: parts.map(({ PartNumber, ETag }) => ({ PartNumber, ETag })) } }));
    }
    if (upload.kind !== "video") {
      const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: upload.key }));
      if (object.ContentLength !== upload.size) return send(res, 400, { error: "Uploaded size does not match" });
      const previous = await content.findOne({ id: upload.contentId });
      if (!previous) { await deleteMedia(database, [posterPath(upload._id)], upload.contentId, getStorage, true); return send(res, 404, { error: "Title not found" }); }
      const field = upload.kind === "portrait" ? "portraitImage" : "image";
      await content.updateOne({ id: upload.contentId }, { $set: { [field]: posterPath(upload._id), updatedAt: new Date() } });
      await uploads.updateOne({ _id: upload._id }, { $set: { status: "ready", completedAt: new Date() } });
      if (isPosterPath(previous[field]) && previous[field] !== posterPath(upload._id)) await deleteMedia(database, [previous[field]], upload.contentId, getStorage, true);
      return send(res, 200, { [field]: posterPath(upload._id), status: "ready" });
    }
    const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: upload.key }));
    if (object.ContentLength !== upload.size) return send(res, 400, { error: "Uploaded size does not match" });
    const selector = upload.episode
      ? { id: upload.contentId, episodes: { $elemMatch: { season: upload.episode.season, number: upload.episode.number } } }
      : { id: upload.contentId, type: "Movie" };
    if (!await content.findOne(selector)) {
      await uploads.updateOne({ _id: upload._id }, { $set: { status: "deleting" } });
      await deleteMedia(database, [mediaRef(upload._id)], upload.contentId, getStorage, true);
      return send(res, 404, { error: "Title or episode not found" });
    }
    await uploads.updateOne({ _id: upload._id, status: "uploading" }, { $set: { status: "queued", completedAt: new Date() } });
    return send(res, 200, { status: "queued" });
  }
  const posterMatch = path.match(/^\/media\/posters\/([0-9a-f-]{36})$/i);
  if (posterMatch && method === "GET" && mediaId.test(posterMatch[1])) {
    const upload = await uploads.findOne({ _id: posterMatch[1], kind: { $in: ["poster", "portrait"] }, status: "ready" });
    const title = upload && await content.findOne({ id: upload.contentId, $or: [{ image: posterPath(upload._id) }, { portraitImage: posterPath(upload._id) }] });
    if (!title || (user.role !== "admin" && (!isReleased(title) || !catalogReady(title)))) return send(res, 404, { error: "Poster not found" });
    const object = await storage().send(new GetObjectCommand({ Bucket: bucket, Key: upload.key }));
    res.writeHead(200, { "Content-Type": upload.mime || object.ContentType || "image/jpeg", ...(object.ContentLength ? { "Content-Length": object.ContentLength } : {}), "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" });
    object.Body.pipe(res);
    return;
  }
  const streamMatch = path.match(/^\/streams\/([0-9a-f]{64})\/(source|index\.m3u8|(?:v720|v480)\/(?:index\.m3u8|seg_\d{5}\.ts))$/);
  if (streamMatch && method === "GET" && streamToken.test(streamMatch[1])) {
    const grant = await database.collection("streams").findOne({ tokenHash: createHash("sha256").update(streamMatch[1]).digest("hex"),
      userId: user._id, sessionId: session._id, expiresAt: { $gt: new Date() } });
    if (!grant) return send(res, 403, { error: "Stream unavailable" });
    const name = streamMatch[2];
    const upload = await uploads.findOne({ _id: grant.uploadId, kind: "video",
      $or: [{ status: "ready" }, { status: "processing", sourceRetention: true }] });
    const title = await content.findOne({ id: grant.contentId });
    if (!isReleased(title) || !catalogReady(title)) return send(res, 404, { error: "Stream unavailable" });
    const source = grant.episode ? title?.episodes?.find((entry) => entry.season === grant.episode.season && entry.number === grant.episode.number)?.videoSrc : title?.videoSrc;
    if (!upload || source !== mediaRef(upload._id)) return send(res, 404, { error: "Stream unavailable" });
    if (name === "source") {
      const rangeHeader = req.headers.range;
      const range = parseVideoRange(rangeHeader, upload.size);
      if (rangeHeader && !range) {
        res.writeHead(416, { "Content-Range": `bytes */${upload.size}`, "Cache-Control": "private, no-store" });
        return res.end();
      }
      return streamSource(res, upload, range, getStorage);
    }
    if (!upload.outputPrefix || upload.status !== "ready") return send(res, 404, { error: "Stream unavailable" });
    const object = await getStorage().send(new GetObjectCommand({ Bucket: bucket, Key: `${upload.outputPrefix}/${name}` }));
    if (name.endsWith(".m3u8")) {
      const bytes = await smallObject(object);
      if (!bytes) return send(res, 502, { error: "Media playlist exceeds delivery limit" });
      const playlist = rewritePlaylist(bytes.toString("utf8"), streamMatch[1], name);
      res.writeHead(200, { "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" });
      res.end(playlist);
      return;
    }
    if (!await streamHlsSegment(res, object)) return send(res, 502, { error: "Media segment exceeds delivery limit" });
    return;
  }
  return false;
}
