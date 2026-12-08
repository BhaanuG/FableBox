import ArrowUpRight from 'lucide-react/icons/arrow-up-right'
import ChevronRight from 'lucide-react/icons/chevron-right'
import { useNavigate } from 'react-router-dom'
import { useBingeo } from '../context/BingeoContext'
import { allTitles, movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const themes = [
  { label: 'Secrets & Shadows', genre: 'Mystery', imageId: 6, size: 'wide' },
  { label: 'Stories That Stay', genre: 'Drama', imageId: 4 },
  { label: 'On The Edge', genre: 'Thriller', imageId: 5 },
  { label: 'Other Worlds', genre: 'Sci-Fi', imageId: 1 },
  { label: 'A Softer Story', genre: 'Romance', imageId: 7 },
  { label: 'Unexpected Laughs', genre: 'Comedy', imageId: 11 },
]

export default function DiscoverPage() {
  useDocumentTitle('Discover | Bingeo')
  const navigate = useNavigate()
  const { setQuery } = useBingeo()
  const titleById = new Map(allTitles.map((item) => [item.id, item]))

  const search = (term) => {
    setQuery(term)
    navigate('/Search')
  }

  const findCount = (term) => allTitles.filter((item) => item.genre.toLowerCase().includes(term.toLowerCase())).length

  return (
    <div className="discover-page">
      <header className="discover-head">
        <div><span>FIND YOUR NEXT STORY</span><h1>Discover</h1></div>
        <p>A feeling, a late-night mystery, a story to share. Start anywhere and follow what catches your eye.</p>
      </header>

      <section className="discover-themes" aria-labelledby="discover-themes-title">
        <div className="rail-heading"><div><h2 id="discover-themes-title">Choose A Direction</h2><p>Collections shaped around the kind of story you want</p></div><span>{allTitles.length} titles in the collection</span></div>
        <div className="discover-theme-grid">
          {themes.map((theme) => {
            const item = titleById.get(theme.imageId) || movieTitles[0]
            return (
              <button className={`discover-theme ${theme.size || ''}`} key={theme.label} onClick={() => search(theme.genre)} aria-label={`Explore ${theme.genre} titles`}>
                <img src={item.image} alt="" loading="lazy" decoding="async" />
                <span className="discover-theme-shade" />
                <span className="discover-theme-copy"><small>{theme.genre} · {findCount(theme.genre)} titles</small><b>{theme.label}</b><i>Explore collection <ChevronRight size={13} /></i></span>
                <ArrowUpRight className="discover-theme-arrow" size={17} />
              </button>
            )
          })}
        </div>
      </section>

      <section className="discover-formats" aria-labelledby="discover-formats-title">
        <div><span>KEEP EXPLORING</span><h2 id="discover-formats-title">Choose Your Format</h2><p>Browse a feature film, find a series to settle into, or return to titles you saved.</p></div>
        <div className="discover-format-links">
          <button onClick={() => navigate('/Movies')}><b>Films</b><small>{movieTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/Series')}><b>Series</b><small>{seriesTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/My-List')}><b>Your List</b><small>Saved for later</small><ArrowUpRight size={17} /></button>
        </div>
      </section>
    </div>
  )
}
