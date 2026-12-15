import Check from "lucide-react/icons/check";
import Download from "lucide-react/icons/download";
import Play from "lucide-react/icons/play";
import Trash2 from "lucide-react/icons/trash-2";
import { useCallback, useEffect, useState } from "react";
import DownloadButton from "../components/movie/DownloadButton";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { listOfflineDownloads, openOfflineMedia, removeOfflineDownload } from "../utils/offlineDownloads";

export default function DownloadsPage() {
  useDocumentTitle("Downloads | IStrem");
  const { playTitle } = useBingeo();
  const [downloads, setDownloads] = useState([]);
  const [error, setError] = useState("");
  const refresh = useCallback(() => listOfflineDownloads().then(setDownloads).catch(() => setError("Could not read downloads stored on this device.")), []);
  useEffect(() => {
    refresh();
    window.addEventListener("offline-downloads-change", refresh);
    return () => window.removeEventListener("offline-downloads-change", refresh);
  }, [refresh]);
  const play = async (record) => {
    try { const source = await openOfflineMedia(record); playTitle({ ...record, localPlaybackSource: source }); }
    catch { setError("This saved video is missing from device storage. Remove it and download it again."); }
  };
  const remove = async (record) => { try { await removeOfflineDownload(record); } catch { setError("Could not remove this device download."); } };
  const ready = downloads.filter((entry) => entry.status === "ready");

  return (
    <div className="library-page downloads-page">
      <header className="downloads-head">
        <div className="downloads-heading-copy">
          <span>OFFLINE VIEWING</span>
          <h1>My Downloads</h1>
          <p>Your offline library, collected in one place.</p>
        </div>
        <div
          className="downloads-count"
          aria-label={`${ready.length} titles available offline`}
        >
          <b>{String(ready.length).padStart(2, "0")}</b>
          <span>Available Offline</span>
        </div>
      </header>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {downloads.length > 0 ? (
        <section className="downloads-available" aria-labelledby="downloads-available-title">
          <div className="downloads-section-heading">
            <div>
              <span>READY WITHOUT A CONNECTION</span>
              <h2 id="downloads-available-title">Available Offline</h2>
            </div>
            <Check size={18} aria-hidden="true" />
          </div>
          <div className="browse-grid downloads-grid">
            {downloads.map((item) => (
              <article className="download-entry" key={item.key}>
                <img src={item.portraitImage || item.image} alt={`${item.title} artwork`} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.hidden = true; }} />
                <div><b>{item.title}{item.episode ? ` · S${item.episode.season} E${item.episode.number}` : ""}</b><span>{item.status === "ready" ? `${item.meta} · Available offline` : `Download paused · ${Math.floor(100 * item.downloadedBytes / (item.totalBytes || 1))}%`}</span></div>
                <div className="download-entry-actions">
                  {item.status === "ready" ? <button type="button" className="primary-btn" onClick={() => play(item)}><Play size={16} fill="currentColor" /> Play</button> : <DownloadButton item={{ ...item, episodes: [] }} episode={item.episode} className="media-detail-save" label />}
                  <button type="button" className="card-action" aria-label={`Remove ${item.title} download`} onClick={() => remove(item)}><Trash2 size={16} /></button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="downloads-status" aria-labelledby="downloads-status-title">
          <div className="downloads-status-mark" aria-hidden="true">
            <Download size={22} strokeWidth={1.6} />
          </div>
          <div className="downloads-status-copy">
            <span>OFFLINE LIBRARY</span>
            <h2 id="downloads-status-title">No Offline Titles Yet</h2>
            <p>
              Download a movie or series episode while online. It will be saved on this device and can be played here without a connection.
            </p>
          </div>
          <span className="downloads-status-label">READY WHEN YOU ARE</span>
        </section>
      )}

    </div>
  );
}
