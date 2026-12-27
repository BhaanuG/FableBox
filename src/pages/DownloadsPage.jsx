import Download from "lucide-react/icons/download";
import Play from "lucide-react/icons/play";
import Trash2 from "lucide-react/icons/trash-2";
import { useCallback, useEffect, useState } from "react";
import DownloadButton from "../components/library/DownloadButton";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatDownloadSize, formatElapsedTime, formatRemainingTime, listOfflineDownloads, openOfflineMedia, removeOfflineDownload } from "../utils/offlineDownloads";

export default function DownloadsPage() {
  useDocumentTitle("Downloads | Fable Box");
  const { playTitle, ownerId } = useBingeo();
  const [downloads, setDownloads] = useState([]);
  const [progressByKey, setProgressByKey] = useState({});
  const [error, setError] = useState("");
  const refresh = useCallback(() => listOfflineDownloads(ownerId).then(setDownloads).catch(() => setError("Could not read downloads stored on this device.")), [ownerId]);
  useEffect(() => {
    refresh();
    const onProgress = (event) => {
      if (!ownerId || !event.detail.key?.startsWith(`${ownerId}-`)) return;
      setProgressByKey((current) => {
        const next = { ...current };
        if (event.detail.active) next[event.detail.key] = event.detail;
        else delete next[event.detail.key];
        return next;
      });
    };
    window.addEventListener("offline-downloads-change", refresh);
    window.addEventListener("istrem:download-progress", onProgress);
    return () => {
      window.removeEventListener("offline-downloads-change", refresh);
      window.removeEventListener("istrem:download-progress", onProgress);
    };
  }, [refresh, ownerId]);
  const play = async (record) => {
    try { const source = await openOfflineMedia(record, ownerId); playTitle({ ...record, localPlaybackSource: source }); }
    catch { setError("This saved video is missing from device storage. Remove it and download it again."); }
  };
  const remove = async (record) => { try { await removeOfflineDownload(record, ownerId); } catch { setError("Could not remove this device download."); } };
  const ready = downloads.filter((entry) => entry.status === "ready").length;

  return (
    <div className="library-page downloads-page">
      <header className="downloads-head">
        <div className="downloads-heading-copy"><h1>My Downloads</h1></div>
        <div className="downloads-count"><b>{String(ready).padStart(2, "0")}</b><span>Ready offline</span></div>
      </header>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {downloads.length ? (
        <section className="downloads-available" aria-label="Your downloads">
          <div className="downloads-section-heading"><div><span>YOUR DEVICE LIBRARY</span><h2>Saved for offline</h2></div></div>
          <div className="downloads-list">
            {downloads.map((item) => {
              const progress = progressByKey[item.key];
              const isReady = item.status === "ready";
              const percent = progress?.percent ?? Math.floor(100 * item.downloadedBytes / (item.totalBytes || 1));
              return (
                <article className={`download-entry${isReady ? " is-ready" : " is-pending"}`} key={item.key}>
                  <img src={item.portraitImage || item.image} alt={`${item.title} artwork`} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.hidden = true; }} />
                  <div className="download-entry-main">
                    <span className={`download-entry-status${isReady ? " is-ready" : progress ? " is-active" : ""}`}>{isReady ? "Available offline" : progress ? "Downloading" : "Paused · ready to resume"}</span>
                    <h3>{item.title}{item.episode ? ` · S${item.episode.season} E${item.episode.number}${item.episode.title ? ` — ${item.episode.title}` : ""}` : ""}</h3>
                    <p>{item.meta || (item.type === "Series" ? "Series episode" : "Movie")}</p>
                    {!isReady && <div className="download-progress-info">
                      <div className="download-progress-track" role="progressbar" aria-label={`${item.title} download progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, percent)}><span style={{ width: `${Math.min(100, percent)}%` }} /></div>
                      <div className="download-progress-stats">
                        <span className="download-progress-stat"><b>Progress</b><span>{Math.min(100, percent)}%</span></span>
                        <span className="download-progress-stat"><b>Downloaded</b><span>{formatDownloadSize(progress?.done ?? item.downloadedBytes)} / {formatDownloadSize(progress?.total ?? item.totalBytes)}</span></span>
                        <span className="download-progress-stat"><b>Remaining</b><span>{formatDownloadSize(Math.max(0, (progress?.total ?? item.totalBytes) - (progress?.done ?? item.downloadedBytes)))}</span></span>
                        <span className="download-progress-stat"><b>Speed</b><span>{progress ? `${formatDownloadSize(progress.speed)}/s` : "Paused"}</span></span>
                        <span className="download-progress-stat"><b>Time left</b><span>{progress ? formatRemainingTime(progress.remainingSeconds) : "Paused"}</span></span>
                        <span className="download-progress-stat"><b>Elapsed</b><span>{progress ? formatElapsedTime(progress.elapsedSeconds) : "N/A"}</span></span>
                      </div>
                    </div>}
                    {isReady && <span className="download-entry-size">{formatDownloadSize(item.totalBytes)} · On this device</span>}
                    <div className="download-entry-actions">
                      {isReady ? <button type="button" className="primary-btn" onClick={() => play(item)}><Play size={16} fill="currentColor" /> Play</button> : <DownloadButton item={{ ...item, episodes: [] }} episode={item.episode} className="download-resume-btn" label resumeLabel="Resume" progressDetails={false} />}
                      <button type="button" className="download-remove-btn" aria-label={`Remove ${item.title} download`} onClick={() => remove(item)}><Trash2 size={16} /><span>Remove</span></button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="downloads-status" aria-labelledby="downloads-status-title">
          <div className="downloads-status-mark" aria-hidden="true"><Download size={22} strokeWidth={1.6} /></div>
          <div className="downloads-status-copy"><span>OFFLINE LIBRARY</span><h2 id="downloads-status-title">No Downloads Yet</h2><p>Download a movie or series episode while online. It will be saved privately on this device for offline playback.</p></div>
          <a className="downloads-catalog-link" href="/Movies">Browse Movies</a>
        </section>
      )}
    </div>
  );
}
