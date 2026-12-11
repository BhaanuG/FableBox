import { useEffect, useRef, useState } from "react";

async function request(path, method, body) {
  const response = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Upload failed.");
  return data;
}

export default function AdminMediaUpload({ title, ensureSaved, kind, episode, latestJob, disabled, onReady }) {
  const input = useRef(null);
  const controller = useRef(null);
  const readyCallback = useRef(onReady);
  const notified = useRef(null);
  readyCallback.current = onReady;
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);
  const [fileName, setFileName] = useState("");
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

  const upload = async (file) => {
    if (!file) return;
    setError(""); setProgress(0); setStatus("Preparing"); setFileName(file.name);
    const abort = new AbortController();
    controller.current = abort;
    let id;
    try {
      const target = await ensureSaved();
      setStatus("Uploading");
      const mime = file.type || ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4" }[file.name.split(".").pop().toLowerCase()] || "");
      const created = await request("/api/admin/uploads", "POST", {
        kind, contentId: target.id, size: file.size, mime,
        ...(episode ? { episode: { season: episode.season, number: episode.number } } : {}),
      });
      id = created.id;
      let sent = 0;
      for (let offset = 0; offset < file.size; offset += created.partSize) {
        const part = Math.floor(offset / created.partSize) + 1;
        const partLength = Math.min(created.partSize, file.size - offset);
        for (let piece = 0; piece < Math.ceil(partLength / created.chunkSize); piece++) {
          if (abort.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
          const bytes = file.slice(offset + piece * created.chunkSize, Math.min(offset + (piece + 1) * created.chunkSize, file.size));
          const response = await fetch(`/api/admin/uploads/${id}/parts/${part}/${piece}`, {
            method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes, signal: abort.signal,
          });
          if (!response.ok) throw new Error(`Upload stopped at part ${part} (${response.status}): ${(await response.json()).error}`);
          sent += bytes.size;
          setProgress(Math.round(sent / file.size * 100));
        }
      }
      const completed = await request(`/api/admin/uploads/${id}/complete`, "POST");
      if (completed.status === "ready") { notified.current = id; setStatus("Ready"); Promise.resolve(onReady(target.id)).catch(() => setError("Could not refresh the title.")); }
      else { setJobId(id); setStatus("Processing"); }
    } catch (cause) {
      setStatus(""); setFileName("");
      setError(cause.name === "AbortError" ? "Upload cancelled." : cause instanceof TypeError ? "Network request failed. Check your connection and try again." : cause.message);
      if (id) request(`/api/admin/uploads/${id}`, "DELETE").catch(() => {});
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
    {error && <span role="alert">{error}</span>}
  </div>;
}
