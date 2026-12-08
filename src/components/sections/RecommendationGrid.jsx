import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'
import { titles } from '../../data/catalog'
import { mediaDetailsPath, mediaWatchPath } from '../../utils/mediaRoutes'

export default function RecommendationGrid() {
  const { setDetail, playTitle } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const [featured, ...recommendations] = [...titles].reverse().slice(0, 5)
  const openDetails = (item) => {
    setDetail(item)
    navigate(mediaDetailsPath(item), { state: { from: location.pathname } })
  }

  return (
    <section className="recommendations">
      <div className="rail-heading">
        <div><h2>More From Your Library</h2><p>Unwatched Telugu Movies Already Stored In Your Cloud</p></div>
      </div>
      <div className="recommendation-layout">
        <button className="recommendation-feature" onClick={() => openDetails(featured)}>
          <img src={featured.image} alt="" loading="lazy" decoding="async" />
          <span><small>98% Match</small><b>{featured.title}</b><em>{featured.genre} · {featured.meta}</em></span>
        </button>
        <div className="recommendation-list">
          {recommendations.map((item) => (
            <article key={item.id}>
              <button className="recommendation-art" onClick={() => openDetails(item)}><img src={item.image} alt="" loading="lazy" decoding="async" /></button>
              <div><button onClick={() => openDetails(item)}>{item.title}</button><span>{item.genre} · {item.meta}</span></div>
              <button className="recommendation-play" onClick={() => { playTitle(item); navigate(mediaWatchPath(item), { state: { from: location.pathname } }) }} aria-label={`Play ${item.title}`}><Play size={15} fill="currentColor" /></button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
