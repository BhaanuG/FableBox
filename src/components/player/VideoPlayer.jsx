import ArrowLeft from 'lucide-react/icons/arrow-left'
import CircleAlert from 'lucide-react/icons/circle-alert'
import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'

export default function VideoPlayer() {
  const { playing, setPlaying } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  if (!playing) return null

  const close = () => {
    setPlaying(null)
    navigate(location.state?.from || '/Home')
  }
  const source = playing.videoSrc

  return (
    <div className="player" role="dialog" aria-modal="true" aria-label={`${playing.title} player`}>
      {source ? <video src={source} className="player-video" controls autoPlay playsInline poster={playing.image} /> : <>
        <img src={playing.image} alt="" className="player-art" />
        <div className="player-vignette" />
        <section className="player-unavailable" aria-live="polite">
          <CircleAlert size={23} strokeWidth={1.5} />
          <span>BINGEO PLAYER</span>
          <h1>Playback Is Not Connected</h1>
          <p>There isn’t a video source for <strong>{playing.title}</strong> in this preview.</p>
          <button className="primary-btn" onClick={close}><ArrowLeft size={17} /> Back To Bingeo</button>
        </section>
      </>}
      {source && <div className="player-top"><button onClick={close} aria-label="Back to Bingeo"><ArrowLeft size={24} /></button><span>{playing.title}</span><span className="episode-label">BINGEO</span></div>}
    </div>
  )
}
