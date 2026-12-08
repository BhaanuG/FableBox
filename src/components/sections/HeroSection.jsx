import Info from 'lucide-react/icons/info'
import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import { heroTitle } from '../../data/catalog'
import { useBingeo } from '../../context/BingeoContext'
import { mediaDetailsPath, mediaWatchPath } from '../../utils/mediaRoutes'

export default function HeroSection() {
  const { playTitle, setDetail } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  return (
    <section className="hero">
      <img className="hero-backdrop" src={heroTitle.image} alt="A detective overlooking a harbor at night" fetchPriority="high" decoding="async" />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="original-label"><i /> From Your Cloud Library</div>
        <h1>Raathri Nagara</h1>
        <div className="hero-meta"><b>Telugu</b><span>2025</span><span>2h 14m</span><span className="rating">16+</span><span className="quality">4k</span></div>
        <p className="hero-description">A detective returns to the waterfront she escaped years ago—and finds every clue points back to her own family.</p>
        <div className="hero-tags"><span>Crime</span><span>Mystery</span><span>Thriller</span></div>
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => { playTitle(heroTitle); navigate(mediaWatchPath(heroTitle), { state: { from: location.pathname } }) }}><Play size={19} fill="currentColor" /> Play Movie</button>
          <button className="secondary-btn" onClick={() => { setDetail(heroTitle); navigate(mediaDetailsPath(heroTitle), { state: { from: location.pathname } }) }}><Info size={18} /> Details</button>
        </div>
      </div>
    </section>
  )
}
