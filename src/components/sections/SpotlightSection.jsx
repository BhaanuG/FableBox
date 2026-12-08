import Info from 'lucide-react/icons/info'
import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import { titles } from '../../data/catalog'
import { useBingeo } from '../../context/BingeoContext'
import { mediaDetailsPath, mediaWatchPath } from '../../utils/mediaRoutes'

export default function SpotlightSection() {
  const { playTitle } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const item = titles[6]
  return (
    <section className="feature-banner">
      <div className="feature-image" />
      <div className="feature-copy">
        <span>From Your Telugu Collection</span>
        <h2>The World<br />Beneath</h2>
        <div className="feature-meta"><b>Telugu Audio</b><span>5 Episodes</span><span>Uhd</span></div>
        <p>A documentary series from your cloud collection, ready to continue on any of your devices.</p>
        <div className="feature-actions">
          <button className="primary-btn" onClick={() => { playTitle(item); navigate(mediaWatchPath(item), { state: { from: location.pathname } }) }}><Play size={18} fill="currentColor" /> Watch Now</button>
          <button className="icon-circle" aria-label="More information" onClick={() => navigate(mediaDetailsPath(item), { state: { from: location.pathname } })}><Info size={19} /></button>
        </div>
      </div>
    </section>
  )
}
