import Check from 'lucide-react/icons/check'
import Play from 'lucide-react/icons/play'
import Plus from 'lucide-react/icons/plus'
import X from 'lucide-react/icons/x'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'
import { mediaWatchPath } from '../../utils/mediaRoutes'

export default function DetailModal() {
  const { detail, setDetail, playTitle, myList, toggleList } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const closeButton = useRef(null)

  useEffect(() => {
    if (!detail) return undefined
    const previousFocus = document.activeElement
    closeButton.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDetail(null)
        navigate(location.state?.from || '/Movies')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) previousFocus.focus()
    }
  }, [detail, location.state, navigate, setDetail])

  if (!detail) return null
  const listed = myList.includes(detail.id)
  const metadata = detail.meta.split('•').map((item) => item.trim())
  const isSeries = metadata.some((item) => /episodes?|seasons?/i.test(item))
  const facts = [
    ['Year', metadata[0]],
    [isSeries ? 'Series' : 'Runtime', metadata[1]],
    ['Audio', metadata.at(-1)],
    ['Genres', detail.genre],
  ].filter(([, value]) => Boolean(value))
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
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label={`${detail.title} details`} onClick={(event) => { if (event.target === event.currentTarget) close() }}>
      <div className="detail-modal">
        <div className="detail-art" style={{ backgroundImage: `url(${detail.image})` }}>
          <button ref={closeButton} className="circle-btn detail-close" onClick={close} aria-label="Close title details"><X size={20} /></button>
          <div className="detail-overlay" />
          <div className="detail-title"><span>BINGEO COLLECTION</span><h2>{detail.title}</h2></div>
        </div>
        <div className="detail-body">
          <div className="detail-actions">
            <button className="primary-btn" onClick={play}><Play size={19} fill="currentColor" /> Play Now</button>
            <button className="round-action" onClick={() => toggleList(detail.id)} aria-label={listed ? `Remove ${detail.title} from My List` : `Add ${detail.title} to My List`} aria-pressed={listed}>{listed ? <Check /> : <Plus />}</button>
          </div>
          <div className="detail-grid">
            {detail.description && <div className="detail-overview"><h3>Overview</h3><p>{detail.description}</p></div>}
            <dl className="detail-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </div>
        </div>
      </div>
    </div>
  )
}
