import { useNavigate } from 'react-router-dom'
import { useBingeo } from '../../context/BingeoContext'
import { allTitles, movieTitles, seriesTitles } from '../../data/catalog'

const genres = ['Drama', 'Thriller', 'Comedy', 'Mystery', 'Action', 'Romance', 'Family', 'Sci-Fi']

export default function GenreStrip() {
  const navigate = useNavigate()
  const { setQuery } = useBingeo()
  const explore = (term) => {
    setQuery(term)
    navigate('/Search')
  }
  return (
    <section className="genre-section">
      <div className="rail-heading"><div><h2>Browse By Genre</h2><p>Choose a genre to filter the collection</p></div></div>
      <div className="discovery-groups">
        <div><h3>Genres</h3>{genres.map((label) => <button key={label} onClick={() => explore(label)}>{label}<span>{allTitles.filter((item) => item.genre.toLowerCase().includes(label.toLowerCase())).length}</span></button>)}</div>
        <div><h3>Browse By Format</h3><button onClick={() => navigate('/Movies')}>Films <span>{movieTitles.length}</span></button><button onClick={() => navigate('/Series')}>Series <span>{seriesTitles.length}</span></button><button onClick={() => navigate('/Discover')}>All Collections <span>Explore</span></button></div>
      </div>
    </section>
  )
}
