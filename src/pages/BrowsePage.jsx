import { useState } from 'react'
import ChevronDown from 'lucide-react/icons/chevron-down'
import Info from 'lucide-react/icons/info'
import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import MovieCard from '../components/movie/MovieCard'
import { movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useBingeo } from '../context/BingeoContext'
import { mediaDetailsPath, mediaWatchPath } from '../utils/mediaRoutes'

const genres = ['All', 'Drama', 'Action', 'Thriller', 'Comedy', 'Crime']

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Bingeo`)

  const [genre, setGenre] = useState('All')
  const { playTitle, setDetail } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const sourceTitles = type === 'Movies' ? movieTitles : seriesTitles
  const filteredTitles = sourceTitles.filter((item) => genre === 'All' || item.genre.includes(genre))
  const featured = filteredTitles[0] || sourceTitles[0]
  const routeState = { state: { from: location.pathname } }

  return (
    <div className="browse-page">
      <div className="browse-head">
        <h1>{type}</h1>
        <p>{`Browse Your Telugu ${type} Stored In The Cloud And Stream Them On This Device.`}</p>
      </div>
      <section className="browse-feature">
        <div className="browse-feature-copy">
          <span>Featured {type === 'Movies' ? 'Movie' : 'Series'}</span>
          <h2>{featured.title}</h2>
          <p>{featured.genre} · {featured.meta}</p>
          <div>
            <button className="primary-btn" onClick={() => { playTitle(featured); navigate(mediaWatchPath(featured), routeState) }}><Play size={17} fill="currentColor" /> Play Now</button>
            <button className="secondary-btn" onClick={() => { setDetail(featured); navigate(mediaDetailsPath(featured), routeState) }}><Info size={17} /> Details</button>
          </div>
        </div>
        <img src={featured.image} alt="" fetchPriority="high" />
      </section>
      <div className="filter-row">
        {genres.map((item) => <button className={genre === item ? 'active' : ''} onClick={() => setGenre(item)} key={item}>{item}</button>)}
        <span className="title-count">{filteredTitles.length} Titles</span>
        <button className="sort-button">Recently Added <ChevronDown size={14} /></button>
      </div>
      <div className="browse-grid">{filteredTitles.map((item) => <MovieCard key={item.id} item={item} />)}</div>
    </div>
  )
}
