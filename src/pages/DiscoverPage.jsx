import ArrowUpRight from 'lucide-react/icons/arrow-up-right'
import { useNavigate } from 'react-router-dom'
import { useBingeo } from '../context/BingeoContext'
import { allTitles, movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const themes = [
  { label: 'Mystery', imageId: 6 },
  { label: 'Drama', imageId: 4 },
  { label: 'Thriller', imageId: 14 },
  { label: 'Romance', imageId: 7 },
  { label: 'Comedy', imageId: 24 },
  { label: 'Sci-Fi', imageId: 1 },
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
        <div><h1>Discover</h1></div>
        <p>Explore {allTitles.length} titles by genre, or browse the film and series collections.</p>
      </header>

      <section className="discover-themes" aria-labelledby="discover-themes-title">
        <div className="rail-heading"><div><h2 id="discover-themes-title">Browse By Genre</h2><p>Select a genre to see matching titles</p></div><span>{allTitles.length} titles</span></div>
        <div className="discover-theme-grid">
          {themes.map((theme) => {
            const item = titleById.get(theme.imageId) || movieTitles[0]
            return (
              <button className="discover-theme" key={theme.label} onClick={() => search(theme.label)}>
                <img src={item.image} alt="" loading="lazy" decoding="async" />
                <span className="discover-theme-shade" />
                <span className="discover-theme-copy"><b>{theme.label}</b><i>{findCount(theme.label)} titles</i></span>
                <ArrowUpRight className="discover-theme-arrow" size={17} />
              </button>
            )
          })}
        </div>
      </section>

      <section className="discover-formats" aria-labelledby="discover-formats-title">
        <div><span>COLLECTION</span><h2 id="discover-formats-title">Browse By Format</h2><p>Go directly to films, series or the titles saved to your list.</p></div>
        <div className="discover-format-links">
          <button onClick={() => navigate('/Movies')}><b>Films</b><small>{movieTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/Series')}><b>Series</b><small>{seriesTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/My-List')}><b>Your List</b><small>Saved for later</small><ArrowUpRight size={17} /></button>
        </div>
      </section>
    </div>
  )
}
