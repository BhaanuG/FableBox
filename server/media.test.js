import assert from "node:assert/strict";
import { Readable, PassThrough, Writable } from "node:stream";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";
import { catalogPosterUrls, clearVideoVariants, createStream, deleteMedia, handleMedia, markAbandonedUploads, parseVideoRange, streamHlsSegment, uploadSummary } from "./media.js";
import { chunkSize } from "./storage.js";
import { parseHlsQualities } from "../src/utils/hlsQuality.js";

test("video playback ranges support browser open-ended requests within the delivery limit", () => {
  assert.deepEqual(parseVideoRange("bytes=0-", 20 * 1024 * 1024), { start: 0, end: 8 * 1024 * 1024 - 1 });
  assert.deepEqual(parseVideoRange("bytes=120-240", 1000), { start: 120, end: 240 });
  assert.deepEqual(parseVideoRange("bytes=900-", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseVideoRange("bytes=-500", 1000), { start: 500, end: 999 });
  assert.deepEqual(parseVideoRange("bytes=-20000000", 20 * 1024 * 1024), { start: 12 * 1024 * 1024, end: 20 * 1024 * 1024 - 1 });
  assert.equal(parseVideoRange("bytes=-0", 1000), null);
  assert.equal(parseVideoRange("bytes=0-10,20-30", 1000), null);
  assert.equal(parseVideoRange("bytes=1000-", 1000), null);
});

test("player quality options map HLS resolutions to playlist URLs", () => {
  assert.deepEqual(parseHlsQualities("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=3,RESOLUTION=1280x720\n/api/streams/token/v720/index.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=1,RESOLUTION=854x480\n/api/streams/token/v480/index.m3u8"), [
    { id: "0", level: 0, height: 720, url: "/api/streams/token/v720/index.m3u8" },
    { id: "1", level: 1, height: 480, url: "/api/streams/token/v480/index.m3u8" },
  ]);
});

test("admin upload metadata distinguishes actual renditions, original and processing", () => {
  const base = { _id: "test", kind: "video", key: "private/source", status: "ready" };
  assert.deepEqual(uploadSummary(base).playback, { mode: "original", qualities: [] });
  assert.deepEqual(uploadSummary({ ...base, status: "queued" }).playback, { mode: "preparing", qualities: [] });
  const result = uploadSummary({ ...base, outputPrefix: "private/hls", renditions: [{ height: 540 }, { height: 480 }, { height: 480 }, { height: 100000 }] });
  assert.deepEqual(result.playback, { mode: "adaptive", qualities: [540, 480] });
  assert.equal(result.key, undefined);
  assert.equal(result.outputPrefix, undefined);
});

function uploadHarness(kind) {
  const records = new Map();
  const objects = new Map();
  const parts = new Map();
  const title = { id: 1, type: "Movie", image: "", portraitImage: "", videoSrc: "", episodes: [] };
  const uploads = {
    find: (query = {}) => ({ limit: () => ({ toArray: async () => [...records.values()].filter((record) => (!query.status || query.status === record.status) && (!query.contentId || query.contentId === record.contentId) && (!query._id || query._id.$in?.includes(record._id))) }), toArray: async () => [...records.values()].filter((record) => (!query.status || query.status === record.status) && (!query.contentId || query.contentId === record.contentId) && (!query._id || query._id.$in?.includes(record._id))) }),
    insertOne: async (record) => { records.set(record._id, record); },
    findOne: async (query) => [...records.values()].find((record) => Object.entries(query).every(([key, value]) => JSON.stringify(record[key]) === JSON.stringify(value))) || null,
    findOneAndUpdate: async (query, update) => { const record = records.get(query._id); if (!record || record.status !== query.status) return null; const before = { ...record }; Object.assign(record, update.$set); return before; },
    updateOne: async (query, update) => { Object.assign(records.get(query._id), update.$set); return { matchedCount: 1 }; },
    updateMany: async (query, update) => { for (const record of records.values()) if (query.contentId === record.contentId && (!query._id || query._id.$in.includes(record._id)) && query.status.$in.includes(record.status)) Object.assign(record, update.$set); },
    deleteOne: async (query) => { if (records.get(query._id)?.status === query.status) records.delete(query._id); },
  };
  const getStorage = () => ({ send: async (command) => {
    const { Key, Body, PartNumber } = command.input;
    switch (command.constructor.name) {
      case "CreateMultipartUploadCommand": return { UploadId: "test-upload" };
      case "PutObjectCommand": objects.set(Key, Buffer.from(Body)); return {};
      case "GetObjectCommand": return { ContentLength: objects.get(Key)?.length, Body: Readable.from([objects.get(Key)]) };
      case "UploadPartCommand": parts.set(PartNumber, Buffer.from(Body)); return { ETag: `part-${PartNumber}` };
      case "DeleteObjectCommand": objects.delete(Key); return {};
      case "AbortMultipartUploadCommand": parts.clear(); return {};
      case "ListObjectsV2Command": return { Contents: [...objects.keys()].filter((key) => key.startsWith(command.input.Prefix)).map((key) => ({ Key: key })) };
      case "ListPartsCommand": return { Parts: [...parts].sort(([a], [b]) => a - b).map(([number, bytes]) => ({ PartNumber: number, Size: bytes.length, ETag: `part-${number}` })) };
      case "CompleteMultipartUploadCommand": objects.set(Key, Buffer.concat([...parts].sort(([a], [b]) => a - b).map(([, bytes]) => bytes))); return {};
      case "HeadObjectCommand": return { ContentLength: objects.get(Key)?.length };
      default: throw new Error(`Unexpected ${command.constructor.name}`);
    }
  } });
  const call = async (path, method, body) => {
    const response = {};
    await handleMedia({ url: path, method, headers: { "content-type": "application/octet-stream" }, body: Buffer.isBuffer(body) ? body : undefined }, response, {
      database: { collection: () => uploads }, user: { role: "admin" }, session: {},
      content: { findOne: async () => title, updateOne: async (_, update) => { Object.assign(title, update.$set); return { matchedCount: 1 }; } },
      path, method, readBody: async () => body, getStorage,
      send: (_, status, data) => { response.status = status; response.data = data; },
    });
    assert.ok(response.status >= 200 && response.status < 300, JSON.stringify(response));
    return response.data;
  };
  return { call, kind, objects, parts, records, title, uploads, getStorage };
}

for (const [kind, size, mime] of [["poster", 1024, "image/png"], ["video", chunkSize + 7, "video/mp4"]]) {
  test(`${kind} bytes reach one Blomp object through the remote upload route`, async () => {
    const { call, objects, title } = uploadHarness(kind);
    const bytes = Buffer.alloc(size);
    for (let index = 0; index < size; index++) bytes[index] = index % 251;
    const details = { kind, contentId: 1, size, mime, fingerprint: "a".repeat(64) };
    const started = await call("/admin/uploads", "POST", details);
    for (let offset = 0; offset < size; offset += started.partSize) {
      const part = Math.floor(offset / started.partSize) + 1;
      const length = Math.min(started.partSize, size - offset);
      for (let piece = 0; piece < Math.ceil(length / started.chunkSize); piece++) {
        const slice = bytes.subarray(offset + piece * started.chunkSize, Math.min(offset + (piece + 1) * started.chunkSize, size));
        await call(`/admin/uploads/${started.id}/parts/${part}/${piece}`, "PUT", slice);
      }
      if (part === 1 && size > started.partSize) {
        const resumed = await call("/admin/uploads", "POST", details);
        assert.equal(resumed.id, started.id);
        assert.deepEqual(resumed.completedParts, [1]);
      }
    }
    const status = kind === "video" ? "queued" : "ready";
    assert.equal((await call(`/admin/uploads/${started.id}/complete`, "POST")).status, status);
    assert.equal((await call(`/admin/uploads/${started.id}/complete`, "POST")).status, status);
    const key = kind === "poster" ? `posters/${started.id}.png` : `sources/${started.id}`;
    assert.deepEqual(objects.get(key), bytes);
    assert.equal(objects.size, 1);
    assert.equal(kind === "poster" ? title.image : title.videoSrc, kind === "poster" ? `/api/media/posters/${started.id}` : "");
  });
}

test("stream grants use HLS when renditions exist", async () => {
  const upload = { _id: "123e4567-e89b-42d3-a456-426614174000", kind: "video", contentId: 1, status: "ready", outputPrefix: "hls/old-copy" };
  let grant;
  const database = { collection: (name) => name === "uploads"
    ? { findOne: async () => upload }
    : { insertOne: async (value) => { grant = value; } } };
  const result = await createStream(database, { _id: "user" }, { _id: "session" }, `bingeo:video:${upload._id}`, 1);
  assert.match(result.videoSrc, /^\/api\/streams\/[0-9a-f]{64}\/index\.m3u8$/);
  assert.equal(grant.uploadId, upload._id);
});

test("original source remains available when a title has no HLS output", async () => {
  const upload = { _id: "123e4567-e89b-42d3-a456-426614174000", kind: "video", contentId: 1, status: "ready" };
  const database = { collection: (name) => name === "uploads"
    ? { findOne: async () => upload }
    : { insertOne: async () => {} } };
  const result = await createStream(database, { _id: "user" }, { _id: "session" }, `bingeo:video:${upload._id}`, 1);
  assert.match(result.videoSrc, /^\/api\/streams\/[0-9a-f]{64}\/source$/);
});

test("legacy variant cleanup removes HLS copies and preserves uploaded sources", async () => {
  const objects = new Map([["hls/one/segment.ts", Buffer.from("variant")], ["sources/one", Buffer.from("original")]]);
  await clearVideoVariants(undefined, () => ({ send: async (command) => {
    if (command.constructor.name === "ListObjectsV2Command") return { Contents: [...objects.keys()].filter((key) => key.startsWith(command.input.Prefix)).map((Key) => ({ Key })) };
    if (command.constructor.name === "DeleteObjectCommand") { objects.delete(command.input.Key); return {}; }
    throw new Error(`Unexpected ${command.constructor.name}`);
  } }));
  assert.deepEqual([...objects.keys()], ["sources/one"]);
});

test("cancel clears temporary bytes and aborts the multipart upload", async () => {
  const { call, objects, parts, records } = uploadHarness("video");
  const started = await call("/admin/uploads", "POST", { kind: "video", contentId: 1, size: chunkSize + 1, mime: "video/mp4", fingerprint: "b".repeat(64) });
  await call(`/admin/uploads/${started.id}/parts/1/0`, "PUT", Buffer.alloc(started.chunkSize));
  assert.equal(objects.size, 1);
  await call(`/admin/uploads/${started.id}`, "DELETE");
  assert.equal(objects.size, 0);
  assert.equal(parts.size, 0);
  assert.equal(records.size, 0);
});

test("a failed cleanup can be retried", async () => {
  const { call, records } = uploadHarness("video");
  const started = await call("/admin/uploads", "POST", { kind: "video", contentId: 1, size: 1, mime: "video/mp4", fingerprint: "d".repeat(64) });
  records.get(started.id).status = "deleting";
  await call(`/admin/uploads/${started.id}`, "DELETE");
  assert.equal(records.size, 0);
});

test("deleting a title clears completed and unfinished media", async () => {
  const { call, objects, records, uploads, getStorage } = uploadHarness("video");
  const started = await call("/admin/uploads", "POST", { kind: "video", contentId: 1, size: chunkSize + 1, mime: "video/mp4", fingerprint: "c".repeat(64) });
  await call(`/admin/uploads/${started.id}/parts/1/0`, "PUT", Buffer.alloc(started.chunkSize));
  records.set("ready-poster", { _id: "ready-poster", kind: "poster", contentId: 1, key: "posters/ready-poster.png", status: "ready", completedAt: new Date() });
  objects.set("posters/ready-poster.png", Buffer.alloc(7));
  records.set("foreign-poster", { _id: "foreign-poster", kind: "poster", contentId: 2, key: "posters/foreign.png", status: "ready", completedAt: new Date() });
  objects.set("posters/foreign.png", Buffer.alloc(7));
  await deleteMedia({ collection: () => uploads }, [], 1, getStorage);
  assert.equal(objects.size, 1);
  assert.equal(records.size, 1);
  assert.ok(records.has("foreign-poster"));
});

test("cleanup keeps an old upload whose parts are still changing", async () => {
  const record = { _id: "123e4567-e89b-42d3-a456-426614174000", status: "uploading", createdAt: new Date(0), key: "sources/test", multipartId: "test" };
  let marked = false;
  const uploads = {
    find: (query) => ({ limit: () => ({ toArray: async () => query.status === "uploading" ? [record] : [] }) }),
    updateMany: async () => { marked = true; },
  };
  let status;
  await handleMedia({ url: "/admin/uploads/cleanup", method: "POST" }, {}, {
    database: { collection: () => uploads }, user: { role: "admin" }, session: {}, content: {},
    path: "/admin/uploads/cleanup", method: "POST", getStorage: () => ({ send: async () => ({ Parts: [{ PartNumber: 1, LastModified: new Date() }] }) }),
    send: (_, code) => { status = code; },
  });
  assert.equal(status, 200);
  assert.equal(marked, false);
});


test("stale cleanup checks uncommitted slices and atomically claims only unchanged uploads", async () => {
  const cutoff = new Date(Date.now() - 86400000);
  const record = { _id: "123e4567-e89b-42d3-a456-426614174000", status: "uploading", createdAt: new Date(0), key: "sources/synthetic", multipartId: "synthetic" };
  let activeSlice = true;
  let touchedDuringScan = false;
  let claims = 0;
  const uploads = { find: () => ({ limit: () => ({ toArray: async () => [record] }) }), updateOne: async (query, update) => {
    assert.equal(query.status, "uploading");
    assert.ok(query.$or.some((part) => part.lastActivityAt?.$lt === cutoff));
    assert.equal(update.$set.status, "deleting");
    claims++;
    return { matchedCount: touchedDuringScan ? 0 : 1 };
  } };
  const getStorage = () => ({ send: async (command) => command.constructor.name === "ListPartsCommand" ? { Parts: [] } : { Contents: activeSlice ? [{ LastModified: new Date() }] : [] } });
  const database = { collection: () => uploads };
  assert.equal(await markAbandonedUploads(database, { cutoff, getStorage }), 0);
  assert.equal(claims, 0);
  activeSlice = false;
  touchedDuringScan = true;
  assert.equal(await markAbandonedUploads(database, { cutoff, getStorage }), 0);
  touchedDuringScan = false;
  assert.equal(await markAbandonedUploads(database, { cutoff, getStorage }), 1);
});


test("catalog signs only title-owned posters with bounded signer concurrency", async () => {
  const records = Array.from({ length: 40 }, (_, index) => ({ _id: `123e4567-e89b-42d3-a456-${String(index).padStart(12, "0")}`, contentId: index + 1, key: `poster-${index}` }));
  const titles = records.map((record) => ({ id: record.contentId, image: `/api/media/posters/${record._id}` }));
  titles[0].portraitImage = titles[1].image; // foreign reference must not be signed for title 1
  let peak = 0, active = 0, calls = 0;
  const database = { collection: () => ({ find: (query) => { assert.equal(query._id.$in.length, 40); return { toArray: async () => records }; } }) };
  const result = await catalogPosterUrls(database, titles, { getStorage: () => ({}), signUrl: async (_, command, options) => {
    calls++; active++; peak = Math.max(active, peak);
    assert.equal(options.expiresIn, 600);
    await new Promise((resolve) => setImmediate(resolve));
    active--; return `synthetic:${command.input.Key}`;
  } });
  assert.equal(result.size, 40); assert.equal(calls, 40); assert.ok(peak <= 16);
  assert.equal(result.has(`1:${records[1]._id}`), false);
  assert.equal(result.get(`2:${records[1]._id}`), "synthetic:poster-1");
});

// Exercise the real HTTP route with synthetic storage: the second chunk is
// withheld until the client receives the first. Old full-buffer delivery
// cannot complete this test. The grant/session checks must execute first.
test("authorized HLS segment arrives before object download finishes", { timeout: 10000 }, async () => {
  const id = "123e4567-e89b-42d3-a456-426614174000";
  const token = "c".repeat(64);
  const path = `/streams/${token}/v720/seg_00001.ts`;
  const upload = { _id: id, kind: "video", status: "ready", outputPrefix: "synthetic/hls" };
  const title = { id: 1, type: "Movie", published: true, image: `/api/media/posters/${id}`, videoSrc: `bingeo:video:${id}` };
  const body = new PassThrough();
  let storageReads = 0;
  const server = createServer(async (req, res) => {
    const user = { _id: req.headers["x-test-user"] || "owner" };
    try {
      await handleMedia(req, res, { database: { collection: (name) => ({
        findOne: async (query) => name === "streams" ? (query.userId === "owner" && query.sessionId === "session" ? { uploadId: id, contentId: 1 } : null) : upload,
      }) }, user, session: { _id: "session" }, content: { findOne: async () => title }, path, method: "GET",
      send: (_, status, value) => { res.writeHead(status); res.end(JSON.stringify(value)); },
      getStorage: () => ({ send: async (command) => {
        assert.equal(command.input.Key, "synthetic/hls/v720/seg_00001.ts");
        storageReads++;
        return { ContentLength: 6, Body: body };
      } }) });
    } catch (error) { res.destroy(error); }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}${path}`;
  try {
    const denied = await fetch(url, { headers: { "x-test-user": "intruder" } });
    assert.equal(denied.status, 403);
    await denied.text();
    assert.equal(storageReads, 0);
    body.write(Buffer.from("abc"));
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("content-length"), "6");
    const reader = response.body.getReader();
    const first = await reader.read();
    assert.equal(Buffer.from(first.value).toString(), "abc");
    assert.equal(first.done, false);
    body.end(Buffer.from("def"));
    let remaining = "";
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      remaining += Buffer.from(next.value).toString();
    }
    assert.equal(remaining, "def");
    assert.equal(storageReads, 1);
  } finally {
    body.destroy();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("streamed segment cap rejects oversized objects without exposing bytes", async () => {
  const body = Readable.from([Buffer.from("not delivered")]);
  let wroteHeaders = false;
  const response = { writeHead: () => { wroteHeaders = true; } };
  assert.equal(await streamHlsSegment(response, { ContentLength: 4000001, Body: body }), false);
  assert.equal(wroteHeaders, false);
  assert.equal(body.destroyed, true);
});

test("streamed segments terminate on false storage length rather than emitting excess bytes", async () => {
  const chunks = [];
  const response = new Writable({ write: (chunk, _, cb) => { chunks.push(chunk); cb(); } });
  response.writeHead = () => {};
  assert.equal(await streamHlsSegment(response, { ContentLength: 3, Body: Readable.from([Buffer.from("abc"), Buffer.from("extra")]) }), true);
  assert.equal(Buffer.concat(chunks).toString(), "abc");
  assert.equal(response.destroyed, true);
});
