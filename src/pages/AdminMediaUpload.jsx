import { useEffect, useRef, useState } from "react";

async function request(path, method, body) {
  const response = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) { const error = new Error(data.error || "Upload failed."); error.status = response.status; throw error; }
  return data;
}

export default function AdminMediaUpload({ title, ensureSaved, kind, episode, latestJob, disabled, onReady }) {
  const input = useRef(null);
  const controller = useRef(null);
  const targetId = useRef(null);
  const readyCallback = useRef(onReady);
  const notified = useRef(null);
  readyCallback.current = onReady;
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);
  const [fileName, setFileName] = useState("");
  const [finalizeId, setFinalizeId] = useState(null);
  useEffect(() => {
    if (!latestJob || (jobId && latestJob.id !== jobId)) return;
    if (["queued", "processing"].includes(latestJob.status)) setStatus("Processing");
    if (latestJob.status === "failed") { setStatus("Failed"); setError(latestJob.error || "Processing failed."); }
    if (latestJob.status === "ready" && notified.current !== latestJob.id) {
      notified.current = latestJob.id;
      setStatus("Ready");
      Promise.resolve(readyCallback.current(title?.id)).catch(() => setError("Could not refresh the title."));
    }
  }, [latestJob?.id, latestJob?.status, jobId]);

  const finishUpload = async (id) => {
    setError(""); setStatus("Preparing");
    try {
      const completed = await request(`/api/admin/uploads/${id}/complete`, "POST");
      if (completed.status !== "ready") throw new Error("Upload is not ready.");
      setFinalizeId(null); setStatus("Ready"); notified.current = id;
      await onReady(targetId.current || title?.id);
    } catch (cause) { setStatus(""); setError(cause.message); }
  };

  const upload = async (file) => {
    if (!file) return;
    setError(""); setProgress(0); setStatus("Preparing"); setFileName(file.name); setFinalizeId(null);
    const abort = new AbortController();
    controller.current = abort;
    let id;
    let uploadedAll = false;
    try {
      const target = await ensureSaved();
      targetId.current = target.id;
      setStatus("Uploading");
      const mime = file.type || ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4" }[file.name.split(".").pop().toLowerCase()] || "");
      const created = await request("/api/admin/uploads", "POST", {
        kind, contentId: target.id, size: file.size, mime,
        ...(episode ? { episode: { season: episode.season, number: episode.number } } : {}),
      });
      id = created.id;
      for (let offset = 0; offset < file.size; offset += created.partSize) {
        const part = Math.floor(offset / created.partSize) + 1;
        const partLength = Math.min(created.partSize, file.size - offset);
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            for (let piece = 0; piece < Math.ceil(partLength / created.chunkSize); piece++) {
              if (abort.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
              const bytes = file.slice(offset + piece * created.chunkSize, Math.min(offset + (piece + 1) * created.chunkSize, file.size));
              const response = await fetch(`/api/admin/uploads/${id}/parts/${part}/${piece}`, {
                method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes, signal: abort.signal,
              });
              if (!response.ok) {
                const message = (await response.json().catch(() => null))?.error || response.statusText || "Request failed";
                const failure = new Error(`Upload stopped at part ${part} (${response.status}): ${message}`);
                failure.retryable = response.status === 409 || response.status === 429 || response.status >= 500;
                throw failure;
              }
            }
            setProgress(Math.round((offset + partLength) / file.size * 100));
            break;
          } catch (cause) {
            if (abort.signal.aborted || attempt === 2 || (!(cause instanceof TypeError) && !cause.retryable)) throw cause;
            await new Promise((resolve) => window.setTimeout(resolve, 500 * 2 ** attempt));
          }
        }
      }
      uploadedAll = true;
      setFinalizeId(id);
      let completed;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { completed = await request(`/api/admin/uploads/${id}/complete`, "POST"); break; }
        catch (cause) {
          if (attempt === 2 || (cause.status && cause.status < 500 && cause.status !== 429)) throw cause;
          await new Promise((resolve) => window.setTimeout(resolve, 500 * 2 ** attempt));
        }
      }
      if (completed.status === "ready") { notified.current = id; setFinalizeId(null); setStatus("Ready"); Promise.resolve(onReady(target.id)).catch(() => setError("Could not refresh the title.")); }
      else { setJobId(id); setStatus("Processing"); }
    } catch (cause) {
      setStatus(""); setFileName("");
      setError(cause.name === "AbortError" ? "Upload cancelled." : cause instanceof TypeError ? "Network request failed. Check your connection and try again." : cause.message);
      if (id && !uploadedAll) request(`/api/admin/uploads/${id}`, "DELETE").catch(() => {});
    } finally { controller.current = null; if (input.current) input.current.value = ""; }
  };

  return <div className="admin-media-upload">
    <input ref={input} className="sr-only" type="file" accept={kind === "poster" ? "image/jpeg,image/png,image/webp" : "video/mp4"}
      onChange={(event) => upload(event.target.files?.[0])} disabled={disabled || status === "Uploading" || status === "Preparing"} aria-label={kind === "poster" ? "Choose artwork file" : "Choose video file"} />
    <button type="button" className="admin-file-picker" disabled={disabled || status === "Uploading" || status === "Preparing"} onClick={() => input.current?.click()}>{kind === "poster" ? "Choose image" : "Choose MP4 file"}</button>
    <span className="admin-file-name">{fileName || (kind === "poster" ? "JPG, PNG or WebP, up to 20 MB" : "Original quality, up to 20 GB")}</span>
    {status === "Preparing" && <span role="status">Saving title...</span>}
    {status === "Uploading" && <div className="admin-upload-progress"><progress max="100" value={progress} aria-label="Upload progress" /><span>{progress}%</span><button type="button" onClick={() => controller.current?.abort()}>Cancel</button></div>}
    {status === "Processing" && <span role="status">Processing video</span>}
    {status === "Ready" && <span role="status">{kind === "poster" ? "Image ready" : "Video ready"}</span>}
    {!status && (finalizeId || latestJob?.status === "uploading") && <button type="button" className="admin-file-picker" onClick={() => finishUpload(finalizeId || latestJob.id)}>Finish upload</button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
