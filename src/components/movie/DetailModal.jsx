import Check from 'lucide-react/icons/check'
import Play from 'lucide-react/icons/play'
import Plus from 'lucide-react/icons/plus'
import X from 'lucide-react/icons/x'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'
import { mediaWatchPath } from '../../utils/mediaRoutes'

export default function DetailModal() {
  const { detail, setDetail, playTitle, myList, toggleList } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  if (!detail) return null
  const listed = myList.includes(detail.id)
  const close = () => {
    setDetail(null)
    navigate(location.state?.from || '/Movies')
  }
  const play = () => {
    const returnPath = location.state?.from || '/Movies'
    playTitle(detail)
    navigate(mediaWatchPath(detail), { replace: true, state: { from: returnPath } })
  }

  return (
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label={`${detail.title} details`} onMouseDown={close}>
      <div className="detail-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="detail-art" style={{ backgroundImage: `url(${detail.image})` }}>
          <button className="circle-btn detail-close" onClick={close}><X size={20} /></button>
          <div className="detail-overlay" />
          <div className="detail-title"><span>Bingeo Feature</span><h2>{detail.title}</h2></div>
        </div>
        <div className="detail-body">
          <div className="detail-actions">
            <button className="primary-btn" onClick={play}><Play size={19} fill="currentColor" /> Play Now</button>
            <button className="round-action" onClick={() => toggleList(detail.id)}>{listed ? <Check /> : <Plus />}</button>
          </div>
          <div className="detail-grid">
            <div>
              <p className="match">98% Match <span>16+</span> 2025 &nbsp; 2h 08m &nbsp; <b>4k</b></p>
              <p>A fractured transmission from the edge of known space draws a determined signal analyst into a conspiracy that could rewrite humanity's past.</p>
            </div>
            <dl><dt>Cast</dt><dd>Mara Voss, Noah Reed, Imani Cole</dd><dt>Genres</dt><dd>{detail.genre}, Mystery, Drama</dd></dl>
          </div>
        </div>
      </div>
    </div>
  )
}
