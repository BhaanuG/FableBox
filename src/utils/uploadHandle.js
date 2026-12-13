const databaseName = "stremi-upload-handles";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function uploadHandle(key, value) {
  if (!globalThis.indexedDB) return null;
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction("files", value === undefined ? "readonly" : "readwrite");
      const request = value === undefined ? transaction.objectStore("files").get(key)
        : value === null ? transaction.objectStore("files").delete(key)
          : transaction.objectStore("files").put(value, key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { database.close(); }
}
