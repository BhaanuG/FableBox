import test from "node:test";
import assert from "node:assert/strict";
import { abortAccountDownloads, getOfflineDownload, listOfflineDownloads, offlineKey, ownsOfflineRecord, openOfflineMedia, registerOfflineDownload, removeOfflineDownload, unregisterOfflineDownload } from "./offlineDownloads.js";
const alice = "a".repeat(24), bob = "b".repeat(24);
const record = (ownerId, id = 7) => { const key = offlineKey(id, null, ownerId); return { ownerId, id, key, fileName: `${key}.media`, status: "ready" }; };
test("offline downloads are keyed and filtered by account, and legacy records stay unassigned", async () => {
  const a = record(alice), b = record(bob), legacy = { id: 7, key: "7-movie", fileName: "7-movie.media", status: "ready" };
  assert.notEqual(a.key, b.key);
  assert.equal(offlineKey(7, null, undefined), null);
  assert.equal(ownsOfflineRecord(a, alice), true);
  assert.equal(ownsOfflineRecord(a, bob), false);
  assert.equal(ownsOfflineRecord(legacy, alice), false);
  assert.equal(ownsOfflineRecord({ ...a, fileName: b.fileName }, alice), false);
  const request = (result) => { const req = { result }; queueMicrotask(() => req.onsuccess()); return req; };
  const data = [a, b, legacy];
  const store = { getAll: () => request(data), get: (key) => request(data.find((entry) => entry.key === key)) };
  globalThis.indexedDB = { open: () => request({ transaction: () => ({ objectStore: () => store }) }) };
  try {
    assert.deepEqual(await listOfflineDownloads(alice), [a]);
    assert.deepEqual(await listOfflineDownloads(bob), [b]);
    assert.deepEqual(await listOfflineDownloads(), []);
    assert.equal(await getOfflineDownload(a.key, bob), null);
    assert.deepEqual(await getOfflineDownload(b.key, bob), b);
    assert.equal(await getOfflineDownload(legacy.key, alice), null);
    await assert.rejects(openOfflineMedia(a, bob), /does not belong/);
    await assert.rejects(removeOfflineDownload(a, bob), /does not belong/);
  } finally { delete globalThis.indexedDB; }
});
test("account switches cancel only the previous account's active downloads", () => {
  const a = new AbortController(), b = new AbortController();
  const aKey = offlineKey(7, { season: 1, number: 1 }, alice), bKey = offlineKey(7, { season: 1, number: 1 }, bob);
  registerOfflineDownload(aKey, a); registerOfflineDownload(bKey, b);
  try { abortAccountDownloads(alice); assert.equal(a.signal.aborted, true); assert.equal(b.signal.aborted, false); }
  finally { unregisterOfflineDownload(aKey, a); unregisterOfflineDownload(bKey, b); }
});
