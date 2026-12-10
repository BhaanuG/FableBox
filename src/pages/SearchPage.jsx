import Search from "lucide-react/icons/search";
import X from "lucide-react/icons/x";
import { useState } from "react";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { allTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SearchPage() {
  useDocumentTitle("Search | Bingeo");
  const { query, setQuery, searchResults } = useBingeo();
  const [type, setType] = useState("Movies");
  const activeQuery = query.trim();
  const results = activeQuery ? searchResults : allTitles;
  const visible = results.filter((item) =>
    (type === "Movies" ? !seriesTitles.includes(item) : seriesTitles.includes(item)),
  );

  return (
    <div className="search-page">
      <div className="search-page-head">
        <h1>Find something to watch</h1>
        <label className="search-field">
          <Search size={22} aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}
            placeholder="Search titles, genres, or years"
            aria-label="Search titles, genres, or years"
          />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={19} /></button>}
        </label>
      </div>

      <section className="search-page-results" aria-label="Search results">
        <div className="search-result-heading">
          <h2>{activeQuery ? `Results for "${activeQuery}"` : "Explore titles"}</h2>
          <span aria-live="polite">{visible.length} {visible.length === 1 ? "title" : "titles"}</span>
        </div>
        <div className="search-type-tabs" role="group" aria-label="Filter by type">
          {["Movies", "Series"].map((option) => (
            <button key={option} className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option}</button>
          ))}
        </div>
        {visible.length ? (
          <div className="browse-grid search-grid">
            {visible.map((item) => seriesTitles.includes(item)
              ? <SeriesCard key={item.id} item={item} />
              : <PosterCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="search-empty">
            <h2>No titles found</h2>
            <p>Try a different title, genre, or year.</p>
            <button onClick={() => { setQuery(""); setType("Movies"); }}>Show movies</button>
          </div>
        )}
      </section>
    </div>
  );
}
