import Search from 'lucide-react/icons/search'
import X from 'lucide-react/icons/x'
import MovieCard from '../components/movie/MovieCard'
import { useBingeo } from '../context/BingeoContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function SearchPage() {
  useDocumentTitle('Search | Bingeo')

  const { query, setQuery, searchResults } = useBingeo()

  return (
    <div className="search-page">
      <div className="search-page-head">
        <span>Search</span>
        <div className="search-field">
          <Search size={22} />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Movies And Series" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear Search"><X size={19} /></button>}
        </div>
      </div>
      <div className="search-page-results">
        <div className="search-result-heading">
          <h1>{query ? `Results For “${query}”` : 'Your Telugu Library'}</h1>
          <span>{searchResults.length} Titles</span>
        </div>
        {searchResults.length ? (
          <div className="browse-grid">
            {searchResults.map((item) => <MovieCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="search-empty"><h2>No Titles Found</h2><p>Try A Different Movie, Series Or Genre.</p></div>
        )}
      </div>
    </div>
  )
}
