const databaseName = "istrem-offline-media";
const storeName = "downloads";
const chunkSize = 8 * 1024 * 1024;
const activeControllers = new Map();

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const validOwner = (ownerId) => typeof ownerId === "string" && /^[0-9a-f]{24}$/i.test(ownerId);
export const offlineTitlePrefix = (ownerId, id) => validOwner(ownerId) && Number.isSafeInteger(id) && id > 0 ? `${ownerId}-${id}-` : null;
export const offlineKey = (id, episode, ownerId) => {
  const prefix = offlineTitlePrefix(ownerId, id);
  if (!prefix || (episode && (!Number.isSafeInteger(episode.season) || episode.season < 1 || !Number.isSafeInteger(episode.number) || episode.number < 1))) return null;
  return `${prefix}${episode ? `s${episode.season}e${episode.number}` : "movie"}`;
};
export const ownsOfflineRecord = (record, ownerId) => Boolean(validOwner(ownerId) && record?.ownerId === ownerId &&
  offlineKey(record.id, record.episode, ownerId) === record.key && record.fileName === `${record.key}.media`);
export function abortAccountDownloads(ownerId) {
  if (!validOwner(ownerId)) return;
  for (const [key, controller] of activeControllers) if (key.startsWith(`${ownerId}-`)) controller.abort();
}
export function registerOfflineDownload(key, controller) { if (key) activeControllers.set(key, controller); }
export function unregisterOfflineDownload(key, controller) {
  if (activeControllers.get(key) === controller) activeControllers.delete(key);
}
export function cancelOfflineDownload(key) { activeControllers.get(key)?.abort(); }
export function cancelOfflineDownloadsForTitle(id, ownerId) {
  for (const [key, controller] of activeControllers) if (offlineTitlePrefix(ownerId, id) && key.startsWith(`${offlineTitlePrefix(ownerId, id)}s`)) controller.abort();
}
export function discardOfflineDownload(key) { activeControllers.get(key)?.abort("discard"); }
export function discardOfflineDownloadsForTitle(id, ownerId) {
  for (const [key, controller] of activeControllers) if (offlineTitlePrefix(ownerId, id) && key.startsWith(`${offlineTitlePrefix(ownerId, id)}s`)) controller.abort("discard");
}
export function formatDownloadSize(bytes = 0) {
  if (bytes < 1_000_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  if (bytes < 1_000_000_000) return `${(bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 3 : 2)} MB`;
  return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
}

export function formatRemainingTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "Estimating time";
  const minutes = Math.ceil(seconds / 60);
  return minutes < 60 ? `${minutes}m left` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m left`;
}

export function formatElapsedTime(seconds = 0) {
  const elapsed = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(elapsed / 3600);
  const minutes = Math.floor((elapsed % 3600) / 60);
  return hours ? `${hours}h ${minutes}m elapsed` : minutes ? `${minutes}m ${elapsed % 60}s elapsed` : `${elapsed}s elapsed`;
}

export async function listOfflineDownloads(ownerId) {
  if (!validOwner(ownerId)) return [];
  const db = await database();
  return (await readRequest(db.transaction(storeName).objectStore(storeName).getAll())).filter((record) => ownsOfflineRecord(record, ownerId));
}

export async function getOfflineDownload(key, ownerId) {
  if (!validOwner(ownerId) || typeof key !== "string" || !key.startsWith(`${ownerId}-`)) return null;
  const db = await database();
  const record = await readRequest(db.transaction(storeName).objectStore(storeName).get(key));
  return ownsOfflineRecord(record, ownerId) ? record : null;
}

async function saveRecord(record) {
  const db = await database();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error("Could not save download."));
  });
  window.dispatchEvent(new Event("offline-downloads-change"));
}

export async function removeOfflineDownload(record, ownerId) {
  if (!ownsOfflineRecord(record, ownerId)) throw new Error("Download does not belong to this account.");
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(record.fileName).catch(() => {});
  const db = await database();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).delete(record.key);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error("Could not remove download."));
  });
  window.dispatchEvent(new Event("offline-downloads-change"));
}

export async function openOfflineMedia(record, ownerId) {
  if (!ownsOfflineRecord(record, ownerId) || record.status !== "ready") throw new Error("Download does not belong to this account or is incomplete.");
  const root = await navigator.storage.getDirectory();
  const handle = await root.getFileHandle(record.fileName);
  const file = await handle.getFile();
  return URL.createObjectURL(file.slice(0, file.size, record.mime || file.type || "video/mp4"));
}

export async function downloadMedia(item, episode, onProgress, signal, ownerId) {
  if (!navigator.storage?.getDirectory) throw new Error("This browser does not support offline video storage.");
  if (signal.aborted) throw new DOMException("Download cancelled", "AbortError");

  const key = offlineKey(item.id, episode, ownerId);
  if (!key) throw new Error("Sign in before downloading.");
  const fileName = `${key}.media`;
  const sourceRef = `${item.id}:${episode ? `${episode.season}:${episode.number}` : "movie"}`;
  const previous = await getOfflineDownload(key, ownerId);
  if (previous?.status === "ready" && previous.sourceRef === sourceRef) return previous;

  const root = await navigator.storage.getDirectory();
  if (previous && previous.sourceRef !== sourceRef) await root.removeEntry(fileName).catch(() => {});
  const handle = await root.getFileHandle(fileName, { create: true });
  const storedFile = await handle.getFile();
  let record = {
    ...(previous?.sourceRef === sourceRef ? previous : {}),
    key, fileName, ownerId, id: item.id, title: item.title, type: item.type, meta: item.meta,
    seriesDownload: Boolean(item.seriesDownload),
    image: item.image, portraitImage: item.portraitImage || "", mime: previous?.mime || "video/mp4",
    sourceRef, episode: episode ? { season: episode.season, number: episode.number, title: episode.title } : null,
    status: "downloading", downloadedBytes: storedFile.size, totalBytes: previous?.totalBytes || 0,
    updatedAt: Date.now(),
  };
  if (storedFile.size && (!previous || previous.sourceRef !== sourceRef)) {
    const writer = await handle.createWritable();
    await writer.truncate(0);
    await writer.close();
    record.downloadedBytes = 0;
  }

  const estimate = await navigator.storage.estimate?.();
  if (estimate?.quota && record.totalBytes && record.totalBytes - record.downloadedBytes > estimate.quota - estimate.usage) {
    throw new Error("There is not enough device storage for this video.");
  }
  await navigator.storage.persist?.();
  await saveRecord(record);

  try {
    while (record.downloadedBytes < record.totalBytes || !record.totalBytes) {
      if (signal.aborted) throw new DOMException("Download cancelled", "AbortError");
      const start = record.downloadedBytes;
      const end = record.totalBytes ? Math.min(start + chunkSize - 1, record.totalBytes - 1) : start;
      const response = await fetch(`/api/downloads/${item.id}${episode ? `?season=${episode.season}&episode=${episode.number}` : ""}`, {
        headers: { Range: `bytes=${start}-${end}` }, signal,
      });
      if (response.status !== 206) {
        if (response.status === 416) throw new Error("The video source changed. Remove this partial download and try again.");
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error || `Could not download this video (server error ${response.status}).`);
      }
      const contentRange = response.headers.get("Content-Range")?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
      if (!contentRange || Number(contentRange[1]) !== start) throw new Error("The video server returned an invalid download range.");
      record.totalBytes = Number(contentRange[3]);
      record.mime = response.headers.get("Content-Type") || record.mime;
      const version = response.headers.get("ETag");
      if (record.sourceVersion && version && record.sourceVersion !== version) {
        await response.body.cancel();
        const reset = await handle.createWritable();
        await reset.truncate(0);
        await reset.close();
        record.downloadedBytes = 0;
        record.totalBytes = 0;
        record.sourceVersion = version;
        await saveRecord(record);
        continue;
      }
      if (!record.sourceVersion) record = { ...record, sourceVersion: version };
      const available = await navigator.storage.estimate?.();
      if (available?.quota && record.totalBytes - record.downloadedBytes > available.quota - available.usage) {
        await response.body.cancel();
        throw new Error("There is not enough device storage for this video.");
      }
      const writer = await handle.createWritable({ keepExistingData: true });
      await writer.seek(start);
      const reader = response.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          await writer.write(value);
          record.downloadedBytes += value.byteLength;
          onProgress?.(record.downloadedBytes, record.totalBytes);
        }
        await writer.close();
      } catch (error) {
        await reader.cancel(error).catch(() => {});
        await writer.abort().catch(() => {});
        record.downloadedBytes = (await handle.getFile()).size;
        throw error;
      }
      record.updatedAt = Date.now();
      await saveRecord(record);
      if (record.downloadedBytes >= record.totalBytes) break;
    }
    if (record.downloadedBytes !== record.totalBytes) throw new Error("The video download ended early. Retry to continue.");
    record.status = "ready";
    record.downloadedAt = Date.now();
    await saveRecord(record);
    return record;
  } catch (error) {
    if (signal.reason === "discard") {
      await removeOfflineDownload(record, ownerId);
      throw error;
    }
    record.status = "paused";
    record.updatedAt = Date.now();
    await saveRecord(record);
    throw error;
  }
}
