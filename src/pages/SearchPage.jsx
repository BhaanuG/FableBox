import Search from "lucide-react/icons/search";
import X from "lucide-react/icons/x";
import { useState } from "react";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SearchPage() {
  useDocumentTitle("Search | Fable Box");
  const { query, setQuery, searchResults, allTitles } = useBingeo();
  const [type, setType] = useState("All");
  const activeQuery = query.trim();
  const results = activeQuery ? searchResults : allTitles;
  const visible = results.filter((item) =>
    type === "All" || (type === "Movies" ? item.type === "Movie" : item.type === "Series"),
  );
  const clearFilters = () => { setQuery(""); setType("All"); };

  return (
    <main className="search-page">
      <div className="search-page-head">
        <h1>Search</h1>
        <p>Find a movie or series by title, genre, or year.</p>
        <label className="search-field">
          <Search size={22} aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}
            placeholder="Search Fable Box"
            aria-label="Search titles, genres, or years"
          />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={19} /></button>}
        </label>
      </div>

      <section className="search-page-results" aria-label="Search results">
        <div className="search-result-heading">
          <h2>{activeQuery ? `Results for "${activeQuery}"` : "Browse titles"}</h2>
          <div className="search-result-tools">
            <span aria-live="polite">{visible.length} {visible.length === 1 ? "title" : "titles"}</span>
            <div className="search-type-tabs" role="group" aria-label="Filter by type">
              {["All", "Movies", "Series"].map((label) => (
                <button key={label} className={type === label ? "active" : ""} aria-pressed={type === label} onClick={() => setType(label)}>{label}</button>
              ))}
            </div>
          </div>
        </div>
        {visible.length ? (
          <div className="browse-grid search-grid">
            {visible.map((item) => item.type === "Series"
              ? <SeriesCard key={item.id} item={item} />
              : <PosterCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="search-empty">
            <div className="search-empty-icon"><Search size={25} aria-hidden="true" /></div>
            <h2>{allTitles.length ? "No titles match those filters" : "Your collection is empty"}</h2>
            <p>{allTitles.length ? "Try another title, genre, or category." : "Movies and series added to Fable Box will appear here."}</p>
            {(activeQuery || type !== "All") && <button onClick={clearFilters}>Clear search</button>}
          </div>
        )}
      </section>
    </main>
  );
}
