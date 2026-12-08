import MovieCard from '../components/movie/MovieCard'
import { allTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const downloadedTitles = allTitles.filter((item) => [1, 3, 9, 11].includes(item.id))

export default function DownloadsPage() {
  useDocumentTitle('Downloads | Bingeo')

  return (
    <div className="library-page downloads-page">
      <div className="library-head">
        <span>Available Offline</span>
        <h1>Downloads</h1>
        <p>Movies Saved On This Device For Playback Without An Internet Connection.</p>
      </div>
      <div className="browse-grid">
        {downloadedTitles.map((item) => <MovieCard key={item.id} item={item} />)}
      </div>
    </div>
  )
}
