import ArrowLeft from 'lucide-react/icons/arrow-left'
import Expand from 'lucide-react/icons/expand'
import Pause from 'lucide-react/icons/pause'
import Play from 'lucide-react/icons/play'
import Volume2 from 'lucide-react/icons/volume-2'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'

export default function VideoPlayer() {
  const { playing, setPlaying } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const [paused, setPaused] = useState(false)
  if (!playing) return null
  const close = () => {
    setPlaying(null)
    navigate(location.state?.from || '/Home')
  }

  return (
    <div className="player" role="dialog" aria-label={`Playing ${playing.title}`}>
      <img src={playing.image} alt="" /><div className="player-vignette" />
      <div className="player-top">
        <button onClick={close}><ArrowLeft size={26} /></button>
        <span>{playing.title}</span><span className="episode-label">{playing.id === 100 ? 'Feature Film' : 'Now Playing'}</span>
      </div>
      <button className="center-play" onClick={() => setPaused((value) => !value)}>
        {paused ? <Play size={34} fill="currentColor" /> : <Pause size={34} />}
      </button>
      <div className="player-controls">
        <div className="scrub"><span /><i /></div>
        <div className="control-row">
          <button onClick={() => setPaused((value) => !value)}>{paused ? <Play /> : <Pause />}</button>
          <button><Volume2 /></button><span>00:34</span><span className="duration">/ 02:08:12</span>
          <button className="next-episode">Up Next: <b>Behind The Signal</b></button><button><Expand /></button>
        </div>
      </div>
    </div>
  )
}
