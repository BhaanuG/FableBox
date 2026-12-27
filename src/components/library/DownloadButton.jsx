import Check from "lucide-react/icons/check";
import Download from "lucide-react/icons/download";
import Pause from "lucide-react/icons/pause";
import Play from "lucide-react/icons/play";
import X from "lucide-react/icons/x";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { useBingeo } from "../../context/BingeoContext";
import { cancelOfflineDownload, cancelOfflineDownloadsForTitle, discardOfflineDownload, discardOfflineDownloadsForTitle, downloadMedia, formatDownloadSize, formatElapsedTime, formatRemainingTime, getOfflineDownload, offlineKey, offlineTitlePrefix, registerOfflineDownload, removeOfflineDownload, unregisterOfflineDownload } from "../../utils/offlineDownloads";

export default function DownloadButton({ item, episode, className = "card-action", label = false, resumeLabel = "Resume", pauseLabel = "Pause", progressDetails = true }) {
  const { showToast, ownerId } = useBingeo();
  const key = offlineKey(item.id, episode, ownerId);
  const [record, setRecord] = useState(null);
  const [progress, setProgress] = useState(null);
  const [externalProgress, setExternalProgress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [controller, setController] = useState(null);
  const startedAt = useRef(0);
  const seriesStartedAt = useRef(0);
  const lastProgressAt = useRef(0);

  useEffect(() => {
    if (!progressOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [progressOpen]);

  useEffect(() => {
    const update = async () => {
      try {
        if (item.type === "Series" && !episode) {
          const episodes = (item.episodes || []).filter((entry) => Number.isSafeInteger(entry.season) && Number.isSafeInteger(entry.number));
          const records = await Promise.all(episodes.map((entry) => getOfflineDownload(offlineKey(item.id, entry, ownerId), ownerId)));
          const seriesRecords = records.filter((entry) => entry?.seriesDownload);
          setRecord({ status: episodes.length > 0 && records.every((entry) => entry?.status === "ready") ? "ready" : "partial", downloadedBytes: seriesRecords.reduce((sum, entry) => sum + (entry.downloadedBytes || 0), 0), totalBytes: seriesRecords.reduce((sum, entry) => sum + (entry.totalBytes || 0), 0), episodesCompleted: records.filter((entry) => entry?.status === "ready").length, episodesTotal: episodes.length, currentEpisodeTitle: seriesRecords.find((entry) => entry.status !== "ready")?.episode?.title });
        } else setRecord(await getOfflineDownload(key, ownerId));
      } catch { setRecord(null); }
    };
    update();
    window.addEventListener("offline-downloads-change", update);
    return () => window.removeEventListener("offline-downloads-change", update);
  }, [key, item.id, item.type, item.episodes, episode]);

  useEffect(() => {
    const onProgress = (event) => {
      const matches = event.detail.key === key || (item.type === "Series" && !episode && event.detail.seriesDownload && offlineTitlePrefix(ownerId, item.id) && event.detail.key?.startsWith(offlineTitlePrefix(ownerId, item.id)));
      if (matches) setExternalProgress(event.detail.active ? event.detail : null);
    };
    window.addEventListener("istrem:download-progress", onProgress);
    return () => window.removeEventListener("istrem:download-progress", onProgress);
  }, [key, item.id, item.type, episode]);

  const start = async () => {
    if (!key) return;
    if (busy) {
      controller?.abort();
      return;
    }
    if (externalProgress) {
      if (episode) cancelOfflineDownload(key);
      else cancelOfflineDownloadsForTitle(item.id, ownerId);
      return;
    }
    const episodes = episode ? [episode] : item.type === "Series"
      ? (item.episodes || []).filter((entry) => entry.videoSrc || (Number.isSafeInteger(entry.season) && Number.isSafeInteger(entry.number)))
      : [null];
    if (!episodes.length) {
      showToast("This series has no available episodes to download.");
      return;
    }
    const abort = new AbortController();
    seriesStartedAt.current = performance.now();
    setController(abort);
    setBusy(true);
    episodes.forEach((current) => registerOfflineDownload(offlineKey(item.id, current, ownerId), abort));
    let completedEpisodes = 0;
    try {
      for (let index = 0; index < episodes.length; index++) {
        const current = episodes[index];
        const savedRecord = await getOfflineDownload(offlineKey(item.id, current, ownerId), ownerId);
        const startingBytes = savedRecord?.downloadedBytes || 0;
        startedAt.current = performance.now();
        lastProgressAt.current = 0;
        await downloadMedia(current ? { ...item, videoSrc: "", seriesDownload: item.type === "Series" && !episode } : item, current, (done, total) => {
          const now = performance.now();
          if (now - lastProgressAt.current < 400 && done < total) return;
          lastProgressAt.current = now;
          const elapsed = Math.max((now - startedAt.current) / 1000, 0.1);
          const speed = Math.max(0, done - startingBytes) / elapsed;
          const currentProgress = { key: offlineKey(item.id, current, ownerId), done, total, speed,
            remainingSeconds: speed ? (total - done) / speed : null,
            elapsedSeconds: elapsed, totalElapsedSeconds: (now - seriesStartedAt.current) / 1000,
            index: index + 1, count: episodes.length, episodesCompleted: completedEpisodes, episodesTotal: episodes.length, episodeTitle: current?.title || item.title, percent: Math.floor(done / total * 100) };
          setProgress(currentProgress);
          window.dispatchEvent(new CustomEvent("istrem:download-progress", { detail: { ...currentProgress, seriesDownload: item.type === "Series" && !episode, active: true } }));
        }, abort.signal, ownerId);
        completedEpisodes++;
      }
      showToast(`Downloaded ${episode?.title || item.title}.`);
    } catch (error) {
      if (error.name !== "AbortError") showToast(error.message || "Download failed. Try again.");
    } finally {
      episodes.forEach((current) => window.dispatchEvent(new CustomEvent("istrem:download-progress", {
        detail: { key: offlineKey(item.id, current, ownerId), seriesDownload: item.type === "Series" && !episode, active: false },
      })));
      episodes.forEach((current) => unregisterOfflineDownload(offlineKey(item.id, current, ownerId), abort));
      setBusy(false);
      setController(null);
      setProgress(null);
    }
  };

  const downloaded = record?.status === "ready";
  const isDownloading = busy || Boolean(externalProgress);
  const hasPartialDownload = !downloaded && Boolean(record?.downloadedBytes);
  const showDownloadControls = isDownloading || hasPartialDownload;
  const visibleProgress = progress || externalProgress || (hasPartialDownload ? { done: record.downloadedBytes, total: record.totalBytes, percent: record.totalBytes ? Math.floor(record.downloadedBytes / record.totalBytes * 100) : 0, speed: 0, remainingSeconds: null, elapsedSeconds: 0, episodesCompleted: record.episodesCompleted, episodesTotal: record.episodesTotal, episodeTitle: record.currentEpisodeTitle } : null);
  const isFullyDownloadedSeries = item.type === "Series" && !episode && record?.status === "ready";
  const progressItem = item.type === "Series" && !episode && visibleProgress?.count > 1
    ? `Episode ${visibleProgress.index} of ${visibleProgress.count}`
    : episode ? `S${episode.season} E${episode.number}` : null;
  const progressElapsed = item.type === "Series" && !episode
    ? visibleProgress?.totalElapsedSeconds : visibleProgress?.elapsedSeconds;
  const pause = () => {
    if (busy) controller?.abort();
    else if (item.type === "Series" && !episode) cancelOfflineDownloadsForTitle(item.id, ownerId);
    else cancelOfflineDownload(key);
  };
  const cancel = () => {
    if (isDownloading) {
      if (episode || item.type !== "Series") discardOfflineDownload(key);
      else discardOfflineDownloadsForTitle(item.id, ownerId);
      return;
    }
    const removePartial = item.type === "Series" && !episode
      ? Promise.all((item.episodes || []).map((entry) => getOfflineDownload(offlineKey(item.id, entry, ownerId), ownerId))).then((records) => Promise.all(records.filter((entry) => entry && entry.status !== "ready").map((entry) => removeOfflineDownload(entry, ownerId))))
      : removeOfflineDownload(record, ownerId);
    removePartial.then(() => setRecord(null)).catch(() => showToast("Could not remove this partial download."));
  };
  const progressDetailsContent = label && progressDetails && visibleProgress && <span className="download-button-detail">
    {progressItem && <span className="download-progress-episode">{progressItem}</span>}
    {item.type === "Series" && !episode && visibleProgress.episodesTotal > 0 && <span className="download-progress-stat download-series-count"><b>Episodes completed</b><span>{visibleProgress.episodesCompleted} / {visibleProgress.episodesTotal}</span></span>}
    {item.type === "Series" && !episode && visibleProgress.episodeTitle && <span className="download-progress-stat download-series-count"><b>Currently downloading</b><span>{visibleProgress.episodeTitle}</span></span>}
    <span className="download-button-progress" role="progressbar" aria-label={`${item.title} download progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, visibleProgress.percent)}><span style={{ width: `${Math.min(100, visibleProgress.percent)}%` }} /></span>
    <span className="download-progress-stat"><b>Progress</b><span>{Math.min(100, visibleProgress.percent)}%</span></span>
    <span className="download-progress-stat"><b>Downloaded</b><span>{formatDownloadSize(visibleProgress.done)} / {formatDownloadSize(visibleProgress.total)}</span></span>
    <span className="download-progress-stat"><b>Remaining</b><span>{formatDownloadSize(Math.max(0, visibleProgress.total - visibleProgress.done))}</span></span>
    <span className="download-progress-stat"><b>Speed</b><span>{formatDownloadSize(visibleProgress.speed)}/s</span></span>
    <span className="download-progress-stat"><b>Time left</b><span>{formatRemainingTime(visibleProgress.remainingSeconds)}</span></span>
    <span className="download-progress-stat"><b>Elapsed</b><span>{formatElapsedTime(progressElapsed)}</span></span>
  </span>;
  const useCompactProgressPopup = className === "card-action" || className.includes("media-episode-download") && episode || className.includes("overview-download") && !episode;
  if (useCompactProgressPopup && showDownloadControls) return <>
    <button type="button" className={`${className} media-download-progress-pill${item.type === "Series" && !episode ? " is-whole-series" : ""}${isDownloading ? "" : " is-paused"}`} onClick={() => setProgressOpen(true)} aria-label={`Show ${episode?.title || item.title} download progress`} title={isDownloading ? "Download in progress" : "Resume download"}>{isDownloading ? <span aria-hidden="true"><i>•</i><i>•</i><i>•</i><i>•</i><i>•</i></span> : <Download size={16} aria-hidden="true" />}</button>
    {progressOpen && createPortal(<div className="download-progress-backdrop" onClick={() => setProgressOpen(false)} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setProgressOpen(false); } }}>
      <section className="download-progress-popup" role="dialog" aria-modal="true" aria-label={`${episode?.title || item.title} download progress`} onClick={(event) => event.stopPropagation()}>
        <div className="download-progress-actions">
          {isDownloading
            ? <button type="button" className="download-pause-action" onClick={pause} aria-label={`Pause ${episode?.title || item.title} download`}><Pause size={18} fill="currentColor" /> Pause</button>
            : <button type="button" className="download-pause-action" onClick={start} aria-label={`Resume ${episode?.title || item.title} download`}><Play size={18} fill="currentColor" /> Resume</button>}
          <button type="button" className="download-cancel-action" onClick={cancel} aria-label={`Cancel ${episode?.title || item.title} download`}><X size={18} /> Cancel</button>
        </div>
        {progressDetailsContent}
        <button type="button" className="download-progress-close" onClick={() => setProgressOpen(false)}>Close</button>
      </section>
    </div>, document.body)}
  </>;
  if (showDownloadControls) return (
    <div className={`download-progress-control ${className}${isDownloading ? " is-downloading" : " is-paused"}`}>
      <div className="download-progress-actions">
        {isDownloading
          ? <button type="button" className="download-pause-action" onClick={pause} aria-label={`Pause ${episode?.title || item.title} download`}><Pause size={17} fill="currentColor" /> Pause</button>
          : <button type="button" className="download-pause-action" onClick={start} aria-label={`Resume ${episode?.title || item.title} download`}><Download size={17} /> Resume</button>}
        <button type="button" className="download-cancel-action" onClick={cancel} aria-label={`Cancel ${episode?.title || item.title} download`}><X size={17} /> Cancel</button>
      </div>
        {progressDetailsContent}
    </div>
  );
  return (
    <button
      type="button"
      className={`${className}${isDownloading ? " is-downloading" : ""}`}
      onClick={start}
      aria-label={isDownloading ? `${pauseLabel} ${episode?.title || item.title} download` : downloaded ? `${episode?.title || item.title} downloaded` : `${resumeLabel} ${episode?.title || item.title} download`}
      title={isDownloading ? pauseLabel : downloaded ? "Downloaded" : resumeLabel}
      aria-pressed={downloaded}
      disabled={!isDownloading && (downloaded || isFullyDownloadedSeries)}
    >
      {isDownloading ? <Pause size={16} fill="currentColor" /> : downloaded ? <Check size={16} /> : <Download size={16} />}
      {label && <span className="download-button-label">{isDownloading ? pauseLabel : downloaded ? "Downloaded" : record?.downloadedBytes ? resumeLabel : item.type === "Series" && !episode ? "Download Series" : "Download"}</span>}
    </button>
  );
}
