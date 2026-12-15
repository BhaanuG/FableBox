import Check from "lucide-react/icons/check";
import Download from "lucide-react/icons/download";
import LoaderCircle from "lucide-react/icons/loader-circle";
import { useEffect, useState } from "react";
import { useBingeo } from "../../context/BingeoContext";
import { downloadMedia, getOfflineDownload, offlineKey } from "../../utils/offlineDownloads";

export default function DownloadButton({ item, episode, className = "card-action", label = false }) {
  const { showToast } = useBingeo();
  const key = offlineKey(item.id, episode);
  const [record, setRecord] = useState(null);
  const [progress, setProgress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [controller, setController] = useState(null);

  useEffect(() => {
    const update = async () => {
      try {
        if (item.type === "Series" && !episode) {
          const episodes = (item.episodes || []).filter((entry) => Number.isSafeInteger(entry.season) && Number.isSafeInteger(entry.number));
          const records = await Promise.all(episodes.map((entry) => getOfflineDownload(offlineKey(item.id, entry))));
          setRecord({ status: episodes.length > 0 && records.every((entry) => entry?.status === "ready") ? "ready" : "partial" });
      } else setRecord(await getOfflineDownload(key));
      } catch { setRecord(null); }
    };
    update();
    window.addEventListener("offline-downloads-change", update);
    return () => window.removeEventListener("offline-downloads-change", update);
  }, [key, item.id, item.type, item.episodes, episode]);

  const start = async () => {
    if (busy) {
      controller?.abort();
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
    setController(abort);
    setBusy(true);
    try {
      for (let index = 0; index < episodes.length; index++) {
        const current = episodes[index];
          await downloadMedia(current ? { ...item, videoSrc: "" } : item, current, (done, total) => {
          setProgress({ index: index + 1, count: episodes.length, percent: Math.floor(done / total * 100) });
        }, abort.signal);
      }
      showToast(`Downloaded ${episode?.title || item.title}.`);
    } catch (error) {
      if (error.name !== "AbortError") showToast(error.message || "Download failed. Try again.");
    } finally {
      setBusy(false);
      setController(null);
      setProgress(null);
    }
  };

  const downloaded = record?.status === "ready";
  const isFullyDownloadedSeries = item.type === "Series" && !episode && record?.status === "ready";

  return (
    <button
      type="button"
      className={className}
      onClick={start}
      aria-label={busy ? `Cancel download of ${episode?.title || item.title}` : downloaded ? `${episode?.title || item.title} downloaded` : `Download ${episode?.title || item.title}`}
      title={busy ? progress ? `${progress.index}/${progress.count} · ${progress.percent}%` : "Preparing download" : downloaded ? "Downloaded" : "Download"}
      aria-pressed={downloaded}
      disabled={!busy && (downloaded || isFullyDownloadedSeries)}
    >
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : downloaded ? <Check size={16} /> : <Download size={16} />}
      {label && <span>{busy ? progress ? `${progress.index}/${progress.count} · ${progress.percent}%` : "Preparing" : downloaded ? "Downloaded" : item.type === "Series" && !episode ? "Download Series" : "Download"}</span>}
    </button>
  );
}
