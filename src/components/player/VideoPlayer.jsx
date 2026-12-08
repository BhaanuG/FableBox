import ArrowLeft from "lucide-react/icons/arrow-left";
import CircleAlert from "lucide-react/icons/circle-alert";
import Maximize from "lucide-react/icons/maximize";
import Pause from "lucide-react/icons/pause";
import Play from "lucide-react/icons/play";
import Settings2 from "lucide-react/icons/settings-2";
import Volume2 from "lucide-react/icons/volume-2";
import VolumeX from "lucide-react/icons/volume-x";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";

function formatTime(time) {
  if (!Number.isFinite(time) || time < 0) return "--:--";
  const hours = Math.floor(time / 3600);
  const minutes = Math.floor((time % 3600) / 60);
  const seconds = Math.floor(time % 60);
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function VideoPlayer() {
  const { playing, setPlaying, watchProgress, updateWatchProgress, markTitleCompleted } =
    useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setPlaying(null);
        navigate(location.state?.from || "/Home");
      }
      if (event.code === "Space" && !["INPUT", "BUTTON"].includes(event.target.tagName)) {
        event.preventDefault();
        const video = videoRef.current;
        if (video?.paused) video.play().catch(() => setPlaybackError(true));
        else video?.pause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playing, location.state, navigate, setPlaying]);

  useEffect(() => {
    setDuration(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setPlaybackError(false);
    setSettingsOpen(false);
  }, [playing?.id]);

  if (!playing) return null;

  const source = playing.videoSrc;
  const close = () => {
    setPlaying(null);
    navigate(location.state?.from || "/Home");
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
  const changeVolume = (event) => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    if (videoRef.current) videoRef.current.volume = nextVolume;
  };
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) playerRef.current?.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  const meta = [playing.genre, playing.meta].filter(Boolean).join(" · ");

  return (
    <div
      className="player"
      ref={playerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${playing.title} player`}
    >
      {source ? (
        <video
          ref={videoRef}
          src={source}
          className="player-video"
          autoPlay
          playsInline
          poster={playing.image}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            setCurrentTime(video.currentTime);
            updateWatchProgress(playing.id, video.currentTime, video.duration);
          }}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            setDuration(video.duration);
            const saved = watchProgress[playing.id];
            if (saved && saved.currentTime < video.duration - 8) {
              video.currentTime = saved.currentTime;
              setCurrentTime(saved.currentTime);
            }
          }}
          onEnded={() => markTitleCompleted(playing.id)}
          onError={() => setPlaybackError(true)}
        />
      ) : (
        <>
          <img src={playing.image} alt="" className="player-art" />
          <div className="player-vignette" />
        </>
      )}

      <header className="player-top">
        <button className="player-back" onClick={close} aria-label="Back to Bingeo">
          <ArrowLeft size={22} />
        </button>
        <div className="player-title-block">
          <span>BINGEO · NOW PLAYING</span>
          <h1>{playing.title}</h1>
          <p>{meta}</p>
        </div>
      </header>

      {!source && (
        <section className="player-unavailable" aria-live="polite">
          <CircleAlert size={24} strokeWidth={1.5} />
          <h2>Playback Is Not Available</h2>
          <p>
            This title has no video source in the current preview. The player controls are ready for
            a connected video source.
          </p>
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
            style={{ "--play-progress": `${duration ? (currentTime / duration) * 100 : 0}%` }}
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
            <span className="player-time">
              {formatTime(currentTime)} <i>/</i> {formatTime(duration)}
            </span>
          </div>
          <div className="player-control-group player-control-end">
            <div className="player-settings-wrap">
              <button
                onClick={() => setSettingsOpen((open) => !open)}
                disabled={!source}
                aria-label="Playback settings"
                aria-expanded={settingsOpen}
              >
                <Settings2 size={19} />
              </button>
              {settingsOpen && (
                <div className="player-settings">
                  <span>Playback Quality</span>
                  <b>Auto</b>
                  <small>Quality options appear when available for the video source.</small>
                </div>
              )}
            </div>
            <button onClick={toggleFullscreen} aria-label="Toggle fullscreen">
              <Maximize size={19} />
            </button>
          </div>
        </div>
        {!source && (
          <p className="player-connection-note">
            Video playback will appear here when a local video source is connected.
          </p>
        )}
      </section>
    </div>
  );
}
