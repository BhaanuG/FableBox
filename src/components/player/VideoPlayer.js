import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Volume2, Maximize, AlertCircle } from 'lucide-react';
export default function VideoPlayer({item}) {
  const video=useRef(null), [playing,setPlaying]=useState(false), [time,setTime]=useState(0);
  const hasSource=Boolean(item.videoSrc);
  const toggle=()=>{
    if(!video.current||!hasSource)return;
    if(playing)video.current.pause();
    else video.current.play().catch(()=>setPlaying(false));
  };
  return <div className="player-page">
    <div className="player-top"><Link to={`/Movie/${item.id}`} className="back-link"><ArrowLeft size={18}/> Back To Details</Link><span>{item.title}</span></div>
    <div className="player-stage">
      <video ref={video} src={item.videoSrc||undefined} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onTimeUpdate={()=>setTime(video.current?.currentTime||0)} controls={false} poster={item.backdrop} aria-label={`${item.title} Video`}/>
      {!hasSource&&<div className="player-message"><AlertCircle size={22}/><strong>Playback Isn't Available Yet</strong><span>A video source hasn't been connected for this title.</span></div>}
      <div className="player-controls">
        <input aria-label="Playback progress" type="range" min="0" max={video.current?.duration||0} value={time} disabled={!hasSource} onChange={event=>{if(video.current)video.current.currentTime=Number(event.target.value)}}/>
        <div className="controls-row">
          <button onClick={toggle} aria-label={playing?'Pause':'Play'} disabled={!hasSource}>{playing?<Pause/>:<Play/>}</button>
          <span>{Math.floor(time/60).toString().padStart(2,'0')}:{Math.floor(time%60).toString().padStart(2,'0')} <i>/ --:--</i></span>
          <div className="controls-spacer"/>
          <button aria-label="Volume" disabled={!hasSource}><Volume2/></button>
          <select aria-label="Quality" disabled={!hasSource}><option>Auto</option><option>1080p</option><option>720p</option></select>
          <button aria-label="Fullscreen" onClick={()=>document.documentElement.requestFullscreen?.()}><Maximize/></button>
        </div>
      </div>
    </div>
  </div>;
}
