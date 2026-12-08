import Search from "lucide-react/icons/search";
import X from "lucide-react/icons/x";
import { SearchResultCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SearchPage() {
  useDocumentTitle("Search | Bingeo");

  const { query, setQuery, searchResults } = useBingeo();
  const activeQuery = query.trim();
  const suggestions = ["Mystery", "Drama", "Thriller", "Adventure", "Romance", "Sci-Fi"];

  return (
    <div className="search-page">
      <div className="search-page-head">
        <span>Search</span>
        <label className="search-field">
          <Search size={22} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles or genres"
            aria-label="Search titles or genres"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear Search">
              <X size={19} />
            </button>
          )}
        </label>
      </div>
      {activeQuery ? (
        <div className="search-page-results">
          <div className="search-result-heading">
            <h1>Results For “{query.trim()}”</h1>
            <span aria-live="polite" aria-atomic="true">
              {searchResults.length} Titles
            </span>
          </div>
          {searchResults.length ? (
            <div className="browse-grid">
              {searchResults.map((item) => (
                <SearchResultCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="search-empty">
              <h2>No Titles Found</h2>
              <p>Try another title, genre or format.</p>
              <button onClick={() => setQuery("")}>Clear Search</button>
            </div>
          )}
        </div>
      ) : (
        <section className="search-suggestions">
          <div>
            <span>QUICK SEARCHES</span>
            <h2>Search by title or genre</h2>
            <p>Choose a genre to see its matches.</p>
          </div>
          <div className="search-suggestion-list">
            {suggestions.map((term) => (
              <button key={term} onClick={() => setQuery(term)}>
                {term}
                <Search size={14} />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
