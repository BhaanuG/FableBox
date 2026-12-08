import ArrowUpRight from 'lucide-react/icons/arrow-up-right'
import { useNavigate } from 'react-router-dom'
import { useBingeo } from '../context/BingeoContext'
import { allTitles, movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const themes = [
  { label: 'Mystery', note: 'Follow the clues', imageId: 6 },
  { label: 'Drama', note: 'Stay with the characters', imageId: 4 },
  { label: 'Thriller', note: 'Keep the tension close', imageId: 14 },
  { label: 'Romance', note: 'Stories about connection', imageId: 7 },
  { label: 'Comedy', note: 'Make room for a lighter watch', imageId: 24 },
  { label: 'Sci-Fi', note: 'Step into another possibility', imageId: 1 },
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
        <div><span>THE BINGEO GUIDE</span><h1>Find Your Next Story</h1></div>
        <p>Start with a feeling, a genre or a longer story. Follow the collection somewhere new.</p>
      </header>

      <section className="discover-feature" aria-label="Explore the Bingeo collection">
        <img src="/assets/neon-harbor.webp" alt="A night-time city beside the water" loading="lazy" decoding="async" />
        <div className="discover-feature-copy">
          <span>A GOOD PLACE TO BEGIN</span>
          <h2>What are you in the mood for?</h2>
          <p>Search across films and series by title, genre or language.</p>
          <button className="secondary-btn" onClick={() => search('Mystery')}>Explore Mystery <ArrowUpRight size={16} /></button>
        </div>
      </section>

      <section className="discover-themes" aria-labelledby="discover-themes-title">
        <div className="rail-heading"><div><h2 id="discover-themes-title">Choose A Direction</h2><p>Browse by genre</p></div><span>{allTitles.length} titles in the collection</span></div>
        <div className="discover-theme-grid">
          {themes.map((theme) => {
            const item = titleById.get(theme.imageId) || movieTitles[0]
            return (
              <button className="discover-theme" key={theme.label} onClick={() => search(theme.label)}>
                <img src={item.image} alt="" loading="lazy" decoding="async" />
                <span className="discover-theme-shade" />
                <span className="discover-theme-copy"><b>{theme.label}</b><small>{theme.note}</small><i>{findCount(theme.label)} titles</i></span>
                <ArrowUpRight className="discover-theme-arrow" size={17} />
              </button>
            )
          })}
        </div>
      </section>

      <section className="discover-formats" aria-labelledby="discover-formats-title">
        <div><span>HOW LONG HAVE YOU GOT?</span><h2 id="discover-formats-title">Choose A Format</h2><p>Move between a single film and a story that unfolds over episodes.</p></div>
        <div className="discover-format-links">
          <button onClick={() => navigate('/Movies')}><span>01</span><b>Films</b><small>{movieTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/Series')}><span>02</span><b>Series</b><small>{seriesTitles.length} titles</small><ArrowUpRight size={17} /></button>
          <button onClick={() => navigate('/My-List')}><span>03</span><b>Your List</b><small>Saved for later</small><ArrowUpRight size={17} /></button>
        </div>
      </section>
    </div>
  )
}
