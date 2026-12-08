import { useMemo, useState } from 'react'
import Search from 'lucide-react/icons/search'
import Info from 'lucide-react/icons/info'
import Play from 'lucide-react/icons/play'
import { useLocation, useNavigate } from 'react-router-dom'
import MovieCard from '../components/movie/MovieCard'
import { movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useBingeo } from '../context/BingeoContext'
import { mediaDetailsPath, mediaWatchPath } from '../utils/mediaRoutes'

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Bingeo`)

  const [genre, setGenre] = useState('All')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('Recently Added')
  const { playTitle, setDetail } = useBingeo()
  const navigate = useNavigate()
  const location = useLocation()
  const sourceTitles = type === 'Movies' ? movieTitles : seriesTitles
  const genres = ['All', ...new Set(sourceTitles.flatMap((item) => item.genre.split(/\s+/)))].filter((item) => item === 'All' || item.length > 2)
  const filteredTitles = useMemo(() => sourceTitles
    .filter((item) => (genre === 'All' || item.genre.toLowerCase().includes(genre.toLowerCase()))
      && `${item.title} ${item.genre} ${item.meta}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => {
      if (sort === 'Title A–Z') return a.title.localeCompare(b.title)
      const year = (item) => Number(item.meta.match(/\b(?:19|20)\d{2}\b/)?.[0] || 0)
      return sort === 'Oldest First' ? year(a) - year(b) : year(b) - year(a)
    }), [sourceTitles, genre, query, sort])
  const featured = filteredTitles[0] || sourceTitles[0]
  const routeState = { state: { from: location.pathname } }

  return (
    <div className="browse-page">
      <div className="browse-head">
        <h1>{type}</h1>
        <p>{`Browse Telugu ${type} And Find Your Next Watch.`}</p>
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
        <label className="browse-search"><Search size={15} /><input aria-label={`Search ${type}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${type.toLowerCase()}`} /></label>
        {genres.map((item) => <button className={genre === item ? 'active' : ''} aria-pressed={genre === item} onClick={() => setGenre(item)} key={item}>{item}</button>)}
        <span className="title-count">{filteredTitles.length} Titles</span>
        <label className="sort-filter"><span className="sr-only">Sort titles</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option>Recently Added</option><option>Oldest First</option><option>Title A–Z</option></select></label>
      </div>
      {filteredTitles.length
        ? <div className="browse-grid">{filteredTitles.map((item) => <MovieCard key={item.id} item={item} />)}</div>
        : <div className="browse-empty"><h2>No {type} Match This Search</h2><p>Try another title or clear the current filters.</p><button onClick={() => { setQuery(''); setGenre('All') }}>Clear Search And Filters</button></div>}
    </div>
  )
}
