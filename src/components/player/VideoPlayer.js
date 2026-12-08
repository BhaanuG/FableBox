import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Volume2, VolumeX, Maximize, AlertCircle } from 'lucide-react';
import { detailsPath } from '../../utils/mediaRoutes';

const formatTime = seconds => {
  if (!Number.isFinite(seconds)) return '00:00';
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
};

export default function VideoPlayer({ item }) {
  const video = useRef(null);
  const stage = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const qualities = item.qualitySources ? Object.keys(item.qualitySources) : [];
  const [quality, setQuality] = useState('Auto');
  const hasSource = Boolean(item.videoSrc);

  useEffect(() => {
    const element = video.current;
    if (!element) return undefined;
    const updateTime = () => setTime(element.currentTime || 0);
    const updateDuration = () => setDuration(Number.isFinite(element.duration) ? element.duration : 0);
    const updateVolume = () => setVolume(element.muted ? 0 : element.volume);
    element.addEventListener('timeupdate', updateTime);
    element.addEventListener('durationchange', updateDuration);
    element.addEventListener('volumechange', updateVolume);
    return () => {
      element.removeEventListener('timeupdate', updateTime);
      element.removeEventListener('durationchange', updateDuration);
      element.removeEventListener('volumechange', updateVolume);
    };
  }, []);

  const toggle = () => {
    if (!video.current || !hasSource) return;
    if (video.current.paused) video.current.play().catch(() => setPlaying(false));
    else video.current.pause();
  };
  const changeVolume = value => {
    if (!video.current || !hasSource) return;
    video.current.volume = Number(value);
    video.current.muted = Number(value) === 0;
  };
  const toggleMute = () => { if (video.current && hasSource) video.current.muted = !video.current.muted; };
  const changeQuality = value => {
    setQuality(value);
    const source = value === 'Auto' ? item.videoSrc : item.qualitySources?.[value];
    if (video.current && source) { const currentTime = video.current.currentTime; video.current.src = source; video.current.currentTime = currentTime; if (playing) video.current.play().catch(() => setPlaying(false)); }
  };
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (stage.current || video.current)?.requestFullscreen?.();
  };

  return <main className="player-page">
    <header className="player-top"><Link to={detailsPath(item)} className="back-link"><ArrowLeft size={18}/> Back To Details</Link><span>{item.title}</span></header>
    <section className="player-stage" ref={stage} aria-label={`${item.title} player`}>
      <video ref={video} src={item.videoSrc || undefined} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setPlaying(false)} controls={false} playsInline preload="metadata" poster={item.backdrop} aria-label={`${item.title} video`}/>
      {!hasSource && <div className="player-message"><AlertCircle size={22}/><strong>Playback Isn't Available Yet</strong><span>A video source hasn't been connected for this title.</span></div>}
      {hasSource && !playing && <button className="player-center-play" onClick={toggle} aria-label="Play"><Play size={30} fill="currentColor"/></button>}
      <div className="player-controls">
        <input aria-label="Playback progress" type="range" min="0" max={duration || 0} step="0.1" value={Math.min(time, duration || 0)} disabled={!hasSource || !duration} onChange={event => { if (video.current) video.current.currentTime = Number(event.target.value); }}/>
        <div className="controls-row">
          <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} disabled={!hasSource}>{playing ? <Pause/> : <Play/>}</button>
          <span>{formatTime(time)} <i>/ {formatTime(duration)}</i></span>
          <div className="controls-spacer"/>
          <button onClick={toggleMute} aria-label={volume === 0 ? 'Unmute' : 'Mute'} disabled={!hasSource}>{volume === 0 ? <VolumeX/> : <Volume2/>}</button>
          <input className="player-volume" type="range" aria-label="Volume" min="0" max="1" step="0.05" value={volume} disabled={!hasSource} onChange={event => changeVolume(event.target.value)}/>
          {qualities.length > 0 && <label className="player-quality"><span className="sr-only">Quality</span><select aria-label="Quality" value={quality} onChange={event => changeQuality(event.target.value)}><option value="Auto">Auto</option>{qualities.map(option => <option key={option}>{option}</option>)}</select></label>}
          <button aria-label="Fullscreen" onClick={fullscreen}><Maximize/></button>
        </div>
      </div>
    </section>
  </main>;
}
