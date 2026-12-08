import Check from 'lucide-react/icons/check'
import Play from 'lucide-react/icons/play'
import Plus from 'lucide-react/icons/plus'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'
import { mediaDetailsPath, mediaWatchPath } from '../../utils/mediaRoutes'

export default function MovieCard({ item, rank }) {
  const { setDetail, playTitle, myList, toggleList } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const listed = myList.includes(item.id)
  const openDetails = () => {
    setDetail(item)
    navigate(mediaDetailsPath(item), { state: { from: location.pathname } })
  }
  const play = () => {
    playTitle(item)
    navigate(mediaWatchPath(item), { state: { from: location.pathname } })
  }

  return (
    <article className={`content-card ${rank ? 'ranked-card' : ''}`}>
      {rank && <span className="rank">{rank}</span>}
      <div className="card-art" onClick={openDetails}>
        <img src={item.image} alt="" loading="lazy" decoding="async" />
        <div className="card-shade" />
        {item.badge && <span className="card-badge">{item.badge}</span>}
        <button className="card-play" onClick={(event) => { event.stopPropagation(); play() }} aria-label={`Play ${item.title}`}>
          <Play size={18} fill="currentColor" />
        </button>
        {item.progress !== undefined && <div className="progress"><span style={{ width: `${item.progress}%` }} /></div>}
      </div>
      <div className="card-copy">
        <button onClick={openDetails} className="card-title">{item.title}</button>
        <button className={`mini-add ${listed ? 'active' : ''}`} onClick={() => toggleList(item.id)} aria-label={listed ? 'Remove from list' : 'Add to list'}>
          {listed ? <Check size={15} /> : <Plus size={15} />}
        </button>
        <p>{item.meta}</p>
      </div>
    </article>
  )
}
