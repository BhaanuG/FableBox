import { useEffect, useRef, useState } from "react";
import Check from "lucide-react/icons/check";
import Film from "lucide-react/icons/film";
import ImageUp from "lucide-react/icons/image-up";
import { uploadHandle } from "../utils/uploadHandle";

async function request(path, method, body) {
  const response = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) { const error = new Error(data.error || "Upload failed."); error.status = response.status; throw error; }
  return data;
}

function sendSlice(path, bytes, signal, onProgress) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Upload cancelled", "AbortError"));
    const xhr = new XMLHttpRequest();
    const cancel = () => xhr.abort();
    const finish = (error) => {
      signal.removeEventListener("abort", cancel);
      if (error) reject(error);
      else resolve();
    };
    xhr.open("PUT", path);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.timeout = 180_000;
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return finish();
      let message;
      try { message = JSON.parse(xhr.responseText)?.error; } catch { /* The server can return a plain error page. */ }
      const error = new Error(`Upload stopped (${xhr.status}): ${message || xhr.statusText || "Request failed"}`);
      error.retryable = xhr.status === 408 || xhr.status === 409 || xhr.status === 425 || xhr.status === 429 || xhr.status >= 500;
      finish(error);
    };
    xhr.onerror = () => finish(new TypeError("Network request failed"));
    xhr.ontimeout = () => finish(new DOMException("Upload request timed out", "TimeoutError"));
    xhr.onabort = () => finish(new DOMException("Upload cancelled", "AbortError"));
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
    else xhr.send(bytes);
  });
}

async function fileFingerprint(file) {
  // shortcut: file edges identify a resume candidate; verify every part if files with matching edges cause trouble.
  const head = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  const tail = new Uint8Array(await file.slice(Math.max(0, file.size - 65536)).arrayBuffer());
  const size = new TextEncoder().encode(`${file.size}:`);
  const bytes = new Uint8Array(size.length + head.length + tail.length);
  bytes.set(size);
  bytes.set(head, size.length);
  bytes.set(tail, size.length + head.length);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function formatDuration(seconds) {
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}m`;
  if (seconds >= 60) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export default function AdminMediaUpload({ title, ensureSaved, kind, episode, latestJob, disabled, onReady, queuedFile, queueToken, onQueueComplete, onQueueError }) {
  const input = useRef(null);
  const controller = useRef(null);
  const targetId = useRef(null);
  const readyCallback = useRef(onReady);
  const notified = useRef(null);
  const restoreAttempted = useRef(null);
  readyCallback.current = onReady;
  const [progress, setProgress] = useState(0);
  const [transferredBytes, setTransferredBytes] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [finalizeId, setFinalizeId] = useState(null);
  const [discardedId, setDiscardedId] = useState(null);
  const [savedHandle, setSavedHandle] = useState(null);
  const busy = disabled || status === "Uploading" || status === "Preparing" || status === "Cancelling";
  const stored = kind === "poster" ? title?.image?.startsWith("/api/media/posters/") : kind === "portrait" ? title?.portraitImage?.startsWith("/api/media/posters/") :
    (episode ? episode.videoSrc : title?.videoSrc)?.startsWith("bingeo:video:");
  const label = kind === "poster" ? "Landscape artwork" : kind === "portrait" ? "Portrait artwork" : episode ? `Season ${episode.season}, episode ${episode.number}` : "Movie file";
  const handleKey = (id) => `${id}:${kind}:${episode ? `${episode.season}:${episode.number}` : "title"}`;
  useEffect(() => {
    if (!title?.id || latestJob?.status !== "uploading" || status) return;
    const key = `${handleKey(title.id)}:${latestJob.id}`;
    if (restoreAttempted.current === key) return;
    restoreAttempted.current = key;
    let active = true;
    uploadHandle(handleKey(title.id)).then(async (saved) => {
      if (!active || !saved) return;
      if (await saved.handle.queryPermission({ mode: "read" }) === "granted") {
        const file = await saved.handle.getFile();
        if (file.size !== saved.size || file.lastModified !== saved.lastModified) throw new Error("The selected file changed. Choose the same file to resume.");
        if (active) upload(file, saved.handle);
      } else if (active) setSavedHandle(saved);
    }).catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [title?.id, latestJob?.id, latestJob?.status, kind, episode?.season, episode?.number, status]);
  useEffect(() => {
    if (status !== "Uploading") return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);
  useEffect(() => {
    if (!latestJob || (jobId && latestJob.id !== jobId)) return;
    if (["queued", "processing"].includes(latestJob.status)) setStatus("Processing");
    if (latestJob.status === "failed" && notified.current !== latestJob.id) {
      notified.current = latestJob.id;
      const message = latestJob.error || "Processing failed.";
      setStatus("Failed"); setError(message);
      if (queuedFile) onQueueError?.(message);
    }
    if (latestJob.status === "ready" && notified.current !== latestJob.id) {
      notified.current = latestJob.id;
      setError("");
      setStatus("Ready");
      if (title?.id) uploadHandle(handleKey(title.id), null).catch(() => {});
      Promise.resolve(readyCallback.current(title?.id)).catch(() => setError("Could not refresh the title."));
      if (queuedFile) onQueueComplete?.();
    }
  }, [latestJob?.id, latestJob?.status, jobId, queuedFile, onQueueComplete, onQueueError]);

  const finishUpload = async (id) => {
    setError(""); setStatus("Preparing");
    try {
      const completed = await request(`/api/admin/uploads/${id}/complete`, "POST");
      setFinalizeId(null);
      if (completed.status === "ready") {
        setStatus("Ready"); notified.current = id;
        if (targetId.current || title?.id) await uploadHandle(handleKey(targetId.current || title.id), null).catch(() => {});
        await onReady(targetId.current || title?.id);
        if (queuedFile) onQueueComplete?.();
      } else if (["queued", "processing"].includes(completed.status)) {
        setJobId(id); setStatus("Processing");
      } else throw new Error("Upload is not ready.");
    } catch (cause) { setStatus(""); setError(cause.message); }
  };

  const upload = async (file, handle) => {
    if (!file || controller.current) return;
    setDiscardedId(null);
    setError(""); setProgress(0); setTransferredBytes(0); setSpeed(0); setRemainingSeconds(null); setElapsedSeconds(0); setStatus("Preparing"); setFileName(file.name); setFileSize(file.size); setFinalizeId(null);
    const abort = new AbortController();
    let cancelledByUser = false;
    controller.current = { abort: () => { cancelledByUser = true; abort.abort(); } };
    let id;
    let progressTimer;
    let queuedUploadComplete = false;
    try {
      const target = await ensureSaved();
      if (abort.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
      targetId.current = target.id;
      if (handle) await uploadHandle(handleKey(target.id), { handle, size: file.size, lastModified: file.lastModified }).catch(() => {});
      setStatus("Uploading");
      const mime = file.type || ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", mp4: "video/mp4" }[file.name.split(".").pop().toLowerCase()] || "");
      const created = await request("/api/admin/uploads", "POST", {
        kind, contentId: target.id, size: file.size, mime, fingerprint: await fileFingerprint(file),
        ...(episode ? { episode: { season: episode.season, number: episode.number } } : {}),
      });
      id = created.id;
      restoreAttempted.current = `${handleKey(target.id)}:${id}`;
      const completedParts = new Set(created.completedParts || []);
      const partCount = Math.ceil(file.size / created.partSize);
      let completedBytes = 0;
      for (const part of completedParts) completedBytes += Math.min(created.partSize, file.size - (part - 1) * created.partSize);
      const stagedBytes = new Map();
      const activeBytes = new Map();
      const samples = [{ time: performance.now(), bytes: completedBytes }];
      const startedAt = samples[0].time;
      const updateProgress = () => {
        const sent = Math.min(file.size, completedBytes + [...stagedBytes.values(), ...activeBytes.values()].reduce((sum, value) => sum + value, 0));
        const now = performance.now();
        samples.push({ time: now, bytes: sent });
        while (samples.length > 2 && now - samples[0].time > 10_000) samples.shift();
        const rate = Math.max(0, (sent - samples[0].bytes) / Math.max(1, now - samples[0].time) * 1000 / 1_000_000);
        setTransferredBytes(sent);
        setProgress(Math.min(99, Math.floor(sent / file.size * 100)));
        setSpeed(rate);
        setRemainingSeconds(rate > 0 ? Math.ceil((file.size - sent) / 1_000_000 / rate) : null);
        setElapsedSeconds(Math.floor((now - startedAt) / 1000));
      };
      updateProgress();
      progressTimer = window.setInterval(updateProgress, 500);
      let nextPart = 1;
      let firstFailure;
      const sendPart = async (part) => {
        const offset = (part - 1) * created.partSize;
        if (completedParts.has(part)) return;
        const partLength = Math.min(created.partSize, file.size - offset);
        for (let attempt = 0; attempt < 6; attempt++) {
          try {
            stagedBytes.delete(part);
            for (let piece = 0; piece < Math.ceil(partLength / created.chunkSize); piece++) {
              if (abort.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
              const bytes = file.slice(offset + piece * created.chunkSize, Math.min(offset + (piece + 1) * created.chunkSize, file.size));
              const key = `${part}:${piece}`;
              try { await sendSlice(`/api/admin/uploads/${id}/parts/${part}/${piece}`, bytes, abort.signal, (loaded) => activeBytes.set(key, loaded)); }
              finally { activeBytes.delete(key); }
              stagedBytes.set(part, (stagedBytes.get(part) || 0) + bytes.size);
            }
            stagedBytes.delete(part);
            completedBytes += partLength;
            break;
          } catch (cause) {
            if (abort.signal.aborted || attempt === 5 || (!(cause instanceof TypeError) && cause.name !== "TimeoutError" && !cause.retryable)) throw cause;
            await new Promise((resolve) => window.setTimeout(resolve, Math.min(1000 * 2 ** attempt, 15000)));
          }
        }
      };
      const worker = async () => {
        while (nextPart <= partCount && !abort.signal.aborted) {
          const part = nextPart++;
          try { await sendPart(part); }
          catch (cause) { firstFailure ||= cause; abort.abort(); throw cause; }
        }
      };
      await Promise.allSettled(Array.from({ length: Math.min(3, partCount) }, worker));
      if (firstFailure) throw firstFailure;
      if (abort.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
      window.clearInterval(progressTimer);
      progressTimer = null;
      setTransferredBytes(file.size);
      setProgress(100);
      setSpeed(0);
      setRemainingSeconds(0);
      setStatus("Processing");
      setFinalizeId(id);
      let completed;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { completed = await request(`/api/admin/uploads/${id}/complete`, "POST"); break; }
        catch (cause) {
          if (attempt === 2 || (cause.status && cause.status < 500 && cause.status !== 429)) throw cause;
          await new Promise((resolve) => window.setTimeout(resolve, 500 * 2 ** attempt));
        }
      }
      if (completed.status === "ready") { notified.current = id; setFinalizeId(null); setStatus("Ready"); await uploadHandle(handleKey(target.id), null).catch(() => {}); setSavedHandle(null); await Promise.resolve(onReady(target.id)).catch(() => setError("Could not refresh the title.")); queuedUploadComplete = Boolean(queuedFile); }
      else { setJobId(id); setStatus("Processing"); }
    } catch (cause) {
      setFileName("");
      const finished = id && targetId.current && (await request(`/api/admin/uploads?contentId=${targetId.current}`, "GET").catch(() => null))?.uploads?.some((job) => job.id === id && job.status === "ready");
      if (finished) {
        setError(""); setStatus("Ready"); setProgress(100); setTransferredBytes(file.size);
        await uploadHandle(handleKey(targetId.current), null).catch(() => {});
        if (notified.current !== id) { notified.current = id; await onReady(targetId.current).catch(() => setError("Could not refresh the title.")); }
        queuedUploadComplete = Boolean(queuedFile);
      } else if (cancelledByUser) {
        setStatus("Cancelling");
        try {
          if (id) await request(`/api/admin/uploads/${id}`, "DELETE");
          if (targetId.current) await uploadHandle(handleKey(targetId.current), null).catch(() => {});
          setDiscardedId(id); setError("Upload cancelled. Temporary storage cleared.");
        } catch { setError("Upload stopped, but storage cleanup failed. Use Retry cleanup to try again."); }
      } else {
        const message = `${cause instanceof TypeError ? "Network request failed." : cause.message} Choose the same file to resume.`;
        setError(message);
        if (queuedFile) onQueueError?.(message);
      }
      setStatus("");
    } finally { window.clearInterval(progressTimer); controller.current = null; if (input.current) input.current.value = ""; if (queuedUploadComplete) onQueueComplete?.(); }
  };

  const discard = async () => {
    if (!latestJob?.id) return;
    setStatus("Cancelling"); setError("");
    try {
      await request(`/api/admin/uploads/${latestJob.id}`, "DELETE");
      if (title?.id) await uploadHandle(handleKey(title.id), null).catch(() => {});
      setSavedHandle(null);
      setDiscardedId(latestJob.id); setError("Incomplete upload discarded. Temporary storage cleared.");
    } catch (cause) { setError(cause.message); }
    finally { setStatus(""); }
  };

  const chooseFile = async () => {
    if (!window.showOpenFilePicker) return input.current?.click();
    try {
      const [handle] = await window.showOpenFilePicker({ multiple: false, types: [{ description: kind !== "video" ? "Artwork" : "MP4 video", accept: kind !== "video" ? { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"], "image/avif": [".avif"] } : { "video/mp4": [".mp4"] } }] });
      if (handle) upload(await handle.getFile(), handle);
    } catch (cause) { if (cause.name !== "AbortError") setError("File picker unavailable. Drag the file here to upload."); }
  };

  const resumeSavedFile = async () => {
    try {
      if (await savedHandle.handle.requestPermission({ mode: "read" }) !== "granted") return;
      const file = await savedHandle.handle.getFile();
      if (file.size !== savedHandle.size || file.lastModified !== savedHandle.lastModified) throw new Error("The selected file changed. Choose the same file to resume.");
      setSavedHandle(null);
      upload(file, savedHandle.handle);
    } catch (cause) { setSavedHandle(null); setError(cause.message || "File access expired. Choose the same file to resume."); }
  };

  useEffect(() => {
    if (!queuedFile || !queueToken || !episode || kind !== "video") return;
    upload(queuedFile);
  }, [queuedFile, queueToken]);

  return <section className={`admin-media-upload${status === "Uploading" ? " is-uploading" : ""}`}
    onDragOver={(event) => event.preventDefault()}
    onDrop={(event) => { event.preventDefault(); if (!busy) upload(event.dataTransfer.files?.[0]); }}>
    <input ref={input} className="sr-only" type="file" accept={kind !== "video" ? "image/jpeg,image/png,image/webp,image/avif,.avif" : "video/mp4"}
      onChange={(event) => upload(event.target.files?.[0])} disabled={busy} aria-label={kind !== "video" ? `Choose ${label.toLowerCase()} file` : "Choose video file"} />
    <span className="admin-upload-icon" aria-hidden="true">{kind !== "video" ? <ImageUp size={27} /> : <Film size={27} />}</span>
    <div className="admin-upload-copy">
      <div className="admin-upload-title"><h4>{label}</h4>{stored && <span className="admin-upload-stored"><Check size={14} /> Stored</span>}</div>
      <p>{kind === "poster" ? "16:9 for desktop and laptop. JPG, PNG, WebP or AVIF, up to 20 MB." : kind === "portrait" ? "2:3 for phones. JPG, PNG, WebP or AVIF, up to 20 MB." : "MP4. Up to 20 GB. Original retained; the media worker prepares adaptive playback."}</p>
      <div className="admin-upload-actions">
        <button type="button" className="admin-file-picker" disabled={busy} onClick={savedHandle ? resumeSavedFile : chooseFile}>{savedHandle ? "Resume upload" : latestJob?.status === "uploading" && latestJob.id !== discardedId ? "Select file to resume" : stored ? "Replace file" : "Choose file"}</button>
        {fileName && <span className="admin-file-name" title={fileName}>{fileName}</span>}
        {!status && finalizeId && <button type="button" className="admin-upload-quiet" onClick={() => finishUpload(finalizeId)}>Finish upload</button>}
        {!busy && ["uploading", "deleting"].includes(latestJob?.status) && latestJob.id !== discardedId && <button type="button" className="admin-upload-quiet" onClick={discard}>{latestJob.status === "deleting" ? "Retry cleanup" : "Discard upload"}</button>}
      </div>
      {!status && !fileName && latestJob?.status === "uploading" && latestJob.id !== discardedId && <p className="admin-upload-note">{savedHandle ? "Grant file access to continue from the last completed part." : "Choose the same file to continue from the last completed part."}</p>}
      {status === "Preparing" && <p className="admin-upload-note" role="status">Preparing upload...</p>}
      {status === "Uploading" && <div className="admin-upload-progress"><div><span>Uploading</span><strong>{progress}%</strong></div><progress max="100" value={progress} aria-label="Upload progress" /><div><small>{(transferredBytes / 1_000_000).toFixed(1)} of {(fileSize / 1_000_000).toFixed(1)} MB sent · {speed > 0 && speed < 0.01 ? `${(speed * 1000).toFixed(1)} KB/s` : `${speed.toFixed(2)} MB/s`} · {formatDuration(elapsedSeconds)} elapsed · {remainingSeconds === null ? "Estimating time left" : `${formatDuration(remainingSeconds)} left`}</small><button type="button" onClick={() => controller.current?.abort()}>Cancel upload</button></div></div>}
      {status === "Cancelling" && <p className="admin-upload-note" role="status">Clearing temporary storage...</p>}
      {status === "Processing" && <p className="admin-upload-note" role="status">{kind === "video" ? "Preparing selectable playback qualities…" : "Finalizing upload…"}</p>}
      {status === "Ready" && <p className="admin-upload-note" role="status">{kind === "video" && latestJob?.playback?.mode === "adaptive"
        ? `Adaptive playback ready${latestJob.playback.qualities?.length ? ` · ${latestJob.playback.qualities.map((height) => `${height}p`).join(" / ")}` : ""}`
        : kind === "video" && latestJob?.playback?.mode === "original" ? "Original playback only · No adaptive qualities"
        : "Upload complete."}</p>}
      {error && <p className="admin-upload-error" role="alert">{error}</p>}
    </div>
  </section>;
}
