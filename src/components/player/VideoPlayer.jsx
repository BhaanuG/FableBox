import ArrowLeft from "lucide-react/icons/arrow-left";
import CircleAlert from "lucide-react/icons/circle-alert";
import FastForward from "lucide-react/icons/fast-forward";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Maximize from "lucide-react/icons/maximize";
import Minimize from "lucide-react/icons/minimize";
import Pause from "lucide-react/icons/pause";
import Play from "lucide-react/icons/play";
import Rewind from "lucide-react/icons/rewind";
import Settings2 from "lucide-react/icons/settings-2";
import SkipForward from "lucide-react/icons/skip-forward";
import Volume2 from "lucide-react/icons/volume-2";
import VolumeX from "lucide-react/icons/volume-x";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useBingeo } from "../../context/BingeoContext";
import { mediaOverviewPath, startWatch } from "../../utils/mediaRoutes";
import { getOfflineDownload, offlineKey, openOfflineMedia } from "../../utils/offlineDownloads";
import { parseHlsQualities } from "../../utils/hlsQuality";
import { formatLoadPercent, measuredLoadPercent } from "../../utils/videoBufferProgress";

function formatTime(time) {
  if (!Number.isFinite(time) || time < 0) return "--:--";
  const hours = Math.floor(time / 3600);
  const minutes = Math.floor((time % 3600) / 60);
  const seconds = Math.floor(time % 60);
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getBufferedPercent(video) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return null;
  let bufferedSeconds = 0;
  for (let index = 0; index < video.buffered.length; index++) {
    bufferedSeconds += video.buffered.end(index) - video.buffered.start(index);
  }
  return bufferedSeconds > 0 ? (bufferedSeconds / video.duration) * 100 : null;
}

export default function VideoPlayer() {
  const { ownerId, playing, setPlaying, watchProgress, updateWatchProgress, markTitleCompleted, allTitles, showToast } =
    useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuth();
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const hlsRef = useRef(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [bufferedTime, setBufferedTime] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(null);
  const [segmentLoadPercent, setSegmentLoadPercent] = useState(null);
  const [volume, setVolume] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [playbackError, setPlaybackError] = useState(false);
  const [source, setSource] = useState("");
  const [sourceLoading, setSourceLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quality, setQuality] = useState("auto");
  const [qualityOptions, setQualityOptions] = useState([]);
  const [activeQuality, setActiveQuality] = useState(null);
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const returnPath = location.state?.from || (session?.offline || !navigator.onLine ? "/Downloads" : playing ? mediaOverviewPath(playing) : "/Home");
  const revealControls = useCallback(() => setControlsVisible(true), []);
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        screen.orientation?.unlock?.();
        await playerRef.current?.requestFullscreen?.();
      } else {
        screen.orientation?.unlock?.();
        await document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen may be unavailable in embedded or restricted preview contexts.
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) screen.orientation?.unlock?.();
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    const focusFrame = window.requestAnimationFrame(() => playerRef.current?.focus());
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (document.fullscreenElement) return;
        event.preventDefault();
        setPlaying(null);
        navigate(returnPath);
        return;
      }

      if (event.key === "Tab") {
        const focusable = playerRef.current?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first || !playerRef.current.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last || !playerRef.current.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      const target = event.target;
      const isControl =
        ["INPUT", "BUTTON", "SELECT", "TEXTAREA"].includes(target.tagName) ||
        target.isContentEditable;
      if (event.code === "Space" && !isControl) {
        event.preventDefault();
        const video = videoRef.current;
        if (video?.paused) video.play().catch(() => setPlaybackError(true));
        else video?.pause();
        return;
      }

      const video = videoRef.current;
      if (!video || isControl) return;
      if (["ArrowLeft", "ArrowRight", "m", "M", "f", "F"].includes(event.key)) revealControls();
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const direction = event.key === "ArrowLeft" ? -1 : 1;
        video.currentTime = Math.max(
          0,
          Math.min(video.duration || 0, video.currentTime + direction * 10),
        );
        setCurrentTime(video.currentTime);
      } else if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        const nextVolume = video.volume > 0 ? 0 : 1;
        video.volume = nextVolume;
        setVolume(nextVolume);
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [playing, returnPath, navigate, setPlaying, toggleFullscreen, revealControls]);

  useEffect(() => {
    setDuration(0);
    setCurrentTime(0);
    setBufferedTime(0);
    setBufferedPercent(null);
    setSegmentLoadPercent(null);
    setQuality("auto");
    setQualityOptions([]);
    setActiveQuality(null);
    setQualityMenuOpen(false);
    setIsPlaying(false);
    setBuffering(false);
    setControlsVisible(true);
    setPlaybackError(false);
  }, [playing?.id, playing?.episode?.season, playing?.episode?.number]);

  useEffect(() => {
    const nextSource = playing?.localPlaybackSource || playing?.playbackSource || "";
    setSource(nextSource);
    setSourceLoading(false);
    setBuffering(Boolean(nextSource && !playing?.localPlaybackSource));
  }, [playing?.localPlaybackSource, playing?.playbackSource]);

  const isHls = /\.m3u8(?:\?|$)/i.test(source || "");
  const selectedHeight = qualityOptions.find((option) => option.id === quality)?.height;
  const displayedQuality = isHls
    ? quality !== "auto" && selectedHeight ? `${selectedHeight}p` : activeQuality ? `Auto · ${activeQuality}p` : "Auto"
    : activeQuality ? `Original · ${activeQuality}p` : "Original";
  useEffect(() => {
    if (!source || !isHls || !videoRef.current) return;
    const video = videoRef.current;
    let active = true;
    let hls;
    const nativeManifest = new AbortController();
    import("hls.js").then(({ default: Hls }) => {
      if (!active) return;
      if (Hls.isSupported()) {
        hls = new Hls({ capLevelToPlayerSize: true, startLevel: -1 });
        hlsRef.current = hls;
        hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) setPlaybackError(true); });
        const updateLevels = (_, data) => {
          const levels = data.levels.map((level, index) => ({ id: String(index), level: index, height: level.height }))
            .filter((entry) => Number.isFinite(entry.height) && entry.height > 0)
            .filter((entry, index, entries) => entries.findIndex((candidate) => candidate.height === entry.height) === index)
            .sort((a, b) => b.height - a.height);
          setQualityOptions(levels);
        };
        hls.on(Hls.Events.MANIFEST_PARSED, updateLevels);
        hls.on(Hls.Events.LEVELS_UPDATED, updateLevels);
        hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => setActiveQuality(hls.levels[data.level]?.height || null));
        hls.on(Hls.Events.FRAG_LOADING, () => setSegmentLoadPercent(null));
        hls.on(Hls.Events.FRAG_LOAD_PROGRESS, (_, data) => {
          const percent = measuredLoadPercent(data.stats?.loaded, data.stats?.total);
          if (percent !== null) setSegmentLoadPercent(percent);
        });
        hls.loadSource(source);
        hls.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = source;
        // Native HLS does not expose levels; only this fallback needs a separate manifest read.
        fetch(source, { credentials: "same-origin", signal: nativeManifest.signal })
          .then((response) => response.ok ? response.text() : "")
          .then((playlist) => {
            if (!active) return;
            const levels = parseHlsQualities(playlist);
            if (levels.length) setQualityOptions(levels);
          }).catch(() => {});
      } else setPlaybackError(true);
    }).catch(() => { if (active) setPlaybackError(true); });
    return () => {
      active = false;
      nativeManifest.abort();
      hlsRef.current = null;
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [source, isHls]);

  if (!playing) return null;

  const close = () => {
    setPlaying(null);
    navigate(returnPath);
  };
  const togglePlayback = async () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      try {
        await videoRef.current.play();
        setPlaybackError(false);
      } catch {
        setPlaybackError(true);
      }
    } else videoRef.current.pause();
  };
  const seek = (event) => {
    const time = Number(event.target.value);
    if (videoRef.current) videoRef.current.currentTime = time;
    setCurrentTime(time);
  };
  const skip = (seconds) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
    setCurrentTime(video.currentTime);
    revealControls();
  };
  const changeVolume = (event) => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    if (videoRef.current) videoRef.current.volume = nextVolume;
  };
  const selectQuality = (level) => {
    if (hlsRef.current) hlsRef.current.currentLevel = level === "auto" ? -1 : qualityOptions.find((option) => option.id === String(level))?.level ?? -1;
    else if (isHls && videoRef.current) {
      const video = videoRef.current;
      const option = qualityOptions.find((entry) => entry.id === String(level));
      const time = video.currentTime;
      const resume = !video.paused;
      const restore = () => {
        video.currentTime = time;
        if (resume) video.play().catch(() => setPlaybackError(true));
        video.removeEventListener("loadedmetadata", restore);
      };
      video.addEventListener("loadedmetadata", restore);
      video.src = option?.url || source;
      video.load();
    }
    setQuality(String(level));
    setQualityMenuOpen(false);
    revealControls();
  };
  const meta = [playing.genre, playing.meta].filter(Boolean).join(" · ");
  const episodeKey = playing.episode ? `${playing.episode.season}:${playing.episode.number}` : undefined;
  const episodes = (playing.episodes || allTitles.find((item) => item.id === playing.id)?.episodes || [])
    .slice().sort((a, b) => a.season - b.season || a.number - b.number);
  const currentEpisodeIndex = episodes.findIndex((episode) => `${episode.season}:${episode.number}` === episodeKey);
  const nextEpisode = currentEpisodeIndex >= 0 ? episodes[currentEpisodeIndex + 1] : null;
  const loadingPercent = isHls ? segmentLoadPercent ?? bufferedPercent : bufferedPercent;
  const loadingLabel = formatLoadPercent(loadingPercent);
  const playNextEpisode = async () => {
    if (!nextEpisode) return;
    if (playing.localPlaybackSource) {
      try {
        const record = await getOfflineDownload(offlineKey(playing.id, nextEpisode, ownerId), ownerId);
        if (!record || record.status !== "ready") throw new Error("Next episode is not saved on this device.");
        setPlaying({ ...playing, episode: nextEpisode, localPlaybackSource: await openOfflineMedia(record, ownerId) });
      } catch {
        showToast("Next episode is not available offline.");
      }
      return;
    }
    startWatch({ ...playing, episode: nextEpisode }, navigate, location.state?.from || "/Home", showToast, ownerId);
  };

  return (
    <div
      className={`player${controlsVisible ? " show-controls" : ""}${buffering && !playbackError ? " is-buffering" : ""}`}
      ref={playerRef}
      tabIndex={-1}
      onFocusCapture={revealControls}
      onMouseMove={revealControls}
      onClick={(event) => {
        if (event.target.closest(".player-controls, .player-top")) {
          setControlsVisible(true);
          return;
        }
        setControlsVisible((visible) => !visible);
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-dialog-title"
    >
      {source ? (
        <video
          ref={videoRef}
          src={isHls ? undefined : source}
          className="player-video"
          autoPlay
          preload="auto"
          playsInline
          poster={playing.episode?.image || playing.image}
          onLoadStart={() => setBuffering(!playing.localPlaybackSource)}
          onCanPlay={() => setBuffering(false)}
          onPlay={() => { setIsPlaying(true); setBuffering(false); }}
          onPlaying={() => setBuffering(false)}
          onWaiting={() => { if (!playing.localPlaybackSource) setBuffering(true); }}
          onPause={() => { setIsPlaying(false); setBuffering(false); }}
          onProgress={(event) => {
            const video = event.currentTarget;
            const ranges = video.buffered;
            for (let index = 0; index < ranges.length; index++) {
              if (ranges.start(index) <= video.currentTime && ranges.end(index) >= video.currentTime) {
                setBufferedTime(ranges.end(index));
              }
            }
            setBufferedPercent(getBufferedPercent(video));
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            setCurrentTime(video.currentTime);
            updateWatchProgress(playing.id, video.currentTime, video.duration, episodeKey);
          }}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            if (!hlsRef.current && video.videoHeight) setActiveQuality(video.videoHeight);
            setDuration(video.duration);
            const saved = watchProgress[playing.id];
            if (saved && saved.episodeKey === episodeKey && saved.currentTime < video.duration - 8) {
              video.currentTime = saved.currentTime;
              setCurrentTime(saved.currentTime);
            }
          }}
          onEnded={() => markTitleCompleted(playing.id, episodeKey, nextEpisode ? `${nextEpisode.season}:${nextEpisode.number}` : undefined)}
          onError={() => { setPlaybackError(true); setBuffering(false); setControlsVisible(true); }}
        />
      ) : (
        <>
          <img src={playing.episode?.image || playing.image} alt="" className="player-art" />
          <div className="player-vignette" />
        </>
      )}

      {source && <button type="button" className="player-center-toggle" onClick={togglePlayback} aria-label={isPlaying ? "Pause video" : "Play video"}>
        {isPlaying ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" />}
      </button>}
      {buffering && !playbackError && <div className="player-buffering" role="status" aria-label={`Buffering video, ${loadingLabel}`}><span className={`player-buffering-meter${loadingLabel === "Loading" ? " is-indeterminate" : ""}`}><LoaderCircle size={58} /><b>{loadingLabel}</b></span></div>}

      <header className="player-top">
        <button
          className="player-back"
          onClick={close}
          aria-label="Back to Fable Box"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="player-title-block">
          <h1 id="player-dialog-title">{playing.title}</h1>
          <p>{playing.episode ? `Season ${playing.episode.season} · Episode ${playing.episode.number} · ${playing.episode.title}` : meta}</p>
        </div>
        {nextEpisode && <button type="button" className="player-next-episode" onClick={playNextEpisode} aria-label={`Play next episode: ${nextEpisode.title}`} title="Next episode">
          <SkipForward size={18} />
        </button>}
      </header>

      {!source && !sourceLoading && (
        <section className="player-unavailable" aria-live="polite">
          <CircleAlert size={24} strokeWidth={1.5} />
          <h2>Playback is unavailable</h2>
          <p>This title does not have a video source yet.</p>
        </section>
      )}
      {playbackError && source && (
        <div className="player-error" role="alert">
          This video source could not be played. Try again later.
        </div>
      )}

      <section
        className={`player-controls${source ? "" : " is-disabled"}`}
        aria-label="Video controls"
      >
        <div className="player-time-row" aria-hidden="true">
          <span className="player-time">{formatTime(currentTime)}</span>
          <span className="player-time">{formatTime(duration)}</span>
        </div>
        <label className="player-timeline">
          <span className="sr-only">Playback position</span>
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={Math.min(currentTime, duration || 0)}
            onChange={seek}
            disabled={!source || !duration}
            style={{ "--play-progress": `${duration ? (currentTime / duration) * 100 : 0}%`, "--buffer-progress": `${duration ? (bufferedTime / duration) * 100 : 0}%` }}
          />
        </label>
        <div className="player-control-row">
          <div className="player-control-group">
            <button
              onClick={togglePlayback}
              disabled={!source}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause size={20} fill="currentColor" />
              ) : (
                <Play size={20} fill="currentColor" />
              )}
            </button>
            <button onClick={() => skip(-10)} disabled={!source || !duration} aria-label="Back 10 seconds" title="Back 10 seconds"><Rewind size={19} /></button>
            <button onClick={() => skip(10)} disabled={!source || !duration} aria-label="Forward 10 seconds" title="Forward 10 seconds"><FastForward size={19} /></button>
            <button
              className="player-volume-icon"
              onClick={() => changeVolume({ target: { value: volume ? 0 : 1 } })}
              disabled={!source}
              aria-label={volume ? "Mute" : "Unmute"}
            >
              {volume ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <input
              className="player-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={changeVolume}
              disabled={!source}
              aria-label="Volume"
            />
          </div>
          <div className="player-control-group player-control-end">
            {source && <div className="player-quality">
              <button type="button" className="player-quality-button" aria-label={`Stream quality: ${displayedQuality}`} aria-haspopup="menu" aria-expanded={qualityMenuOpen} onClick={(event) => { event.stopPropagation(); setQualityMenuOpen((open) => !open); }}>
                <Settings2 size={18} />
                <span>{displayedQuality}</span>
              </button>
              {qualityMenuOpen && <div className="player-quality-menu" role="menu" aria-label="Stream quality" onClick={(event) => event.stopPropagation()}>
                {!isHls && <span className="player-quality-loading">Original only · No other qualities available</span>}
                {isHls && <button type="button" role="menuitemradio" aria-checked={quality === "auto"} onClick={(event) => { event.stopPropagation(); selectQuality("auto"); }}>Auto</button>}
                {isHls && qualityOptions.map((option) => <button key={option.id} type="button" role="menuitemradio" aria-checked={quality === option.id} onClick={(event) => { event.stopPropagation(); selectQuality(option.id); }}>{option.height}p</button>)}
                {isHls && !qualityOptions.length && <span className="player-quality-loading">Loading qualities…</span>}
              </div>}
            </div>}
            <button onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"} title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
              {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
            </button>
          </div>
        </div>
        {!source && (
          <p className="player-connection-note">
            Video playback is unavailable for this title.
          </p>
        )}
      </section>
    </div>
  );
}
