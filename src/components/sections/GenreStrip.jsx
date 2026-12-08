import { useNavigate } from 'react-router-dom'

const genres = ['Action', 'Drama', 'Comedy', 'Thriller', 'Family', 'Devotional']
const collections = ['Recently Added', 'Not Watched', 'Favorites', '4k Movies', 'Downloaded']

export default function GenreStrip() {
  const navigate = useNavigate()
  return (
    <section className="genre-section">
      <div className="rail-heading"><div><h2>Browse Your Library</h2><p>All Titles Are In Telugu</p></div></div>
      <div className="discovery-groups">
        <div><h3>Genres</h3>{genres.map((label) => <button key={label} onClick={() => navigate('/Movies')}>{label}</button>)}</div>
        <div><h3>Collections</h3>{collections.map((label) => <button key={label} onClick={() => navigate(label === 'Downloaded' ? '/Downloads' : '/Movies')}>{label}</button>)}</div>
      </div>
    </section>
  )
}
