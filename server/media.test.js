import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import { handleMedia } from "./media.js";
import { chunkSize } from "./storage.js";

function uploadHarness(kind) {
  const records = new Map();
  const objects = new Map();
  const parts = new Map();
  const title = { id: 1, type: "Movie", image: "", videoSrc: "", episodes: [] };
  const uploads = {
    find: () => ({ limit: () => ({ toArray: async () => [] }) }),
    insertOne: async (record) => { records.set(record._id, record); },
    findOne: async (query) => [...records.values()].find((record) => Object.entries(query).every(([key, value]) => JSON.stringify(record[key]) === JSON.stringify(value))) || null,
    updateOne: async (query, update) => { Object.assign(records.get(query._id), update.$set); },
  };
  const getStorage = () => ({ send: async (command) => {
    const { Key, Body, PartNumber } = command.input;
    switch (command.constructor.name) {
      case "CreateMultipartUploadCommand": return { UploadId: "test-upload" };
      case "PutObjectCommand": objects.set(Key, Buffer.from(Body)); return {};
      case "GetObjectCommand": return { ContentLength: objects.get(Key)?.length, Body: Readable.from([objects.get(Key)]) };
      case "UploadPartCommand": parts.set(PartNumber, Buffer.from(Body)); return { ETag: `part-${PartNumber}` };
      case "DeleteObjectCommand": objects.delete(Key); return {};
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
      content: { findOne: async () => title, updateOne: async (_, update) => { Object.assign(title, update.$set); } },
      path, method, readBody: async () => body, getStorage,
      send: (_, status, data) => { response.status = status; response.data = data; },
    });
    assert.ok(response.status >= 200 && response.status < 300, JSON.stringify(response));
    return response.data;
  };
  return { call, kind, objects, title };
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
    assert.equal((await call(`/admin/uploads/${started.id}/complete`, "POST")).status, "ready");
    assert.equal((await call(`/admin/uploads/${started.id}/complete`, "POST")).status, "ready");
    const key = kind === "poster" ? `posters/${started.id}.png` : `sources/${started.id}`;
    assert.deepEqual(objects.get(key), bytes);
    assert.equal(objects.size, 1);
    assert.equal(kind === "poster" ? title.image : title.videoSrc, kind === "poster" ? `/api/media/posters/${started.id}` : `bingeo:video:${started.id}`);
  });
}
