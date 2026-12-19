import Search from "lucide-react/icons/search";
import Film from "lucide-react/icons/film";
import Tv from "lucide-react/icons/tv";
import Layers from "lucide-react/icons/layers";
import X from "lucide-react/icons/x";
import { useState } from "react";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SearchPage() {
  useDocumentTitle("Search | Fable Box");
  const { query, setQuery, searchResults, allTitles } = useBingeo();
  const [type, setType] = useState("All");
  const [genre, setGenre] = useState("All genres");
  const activeQuery = query.trim();
  const results = activeQuery ? searchResults : allTitles;
  const genres = [...new Set(allTitles.flatMap((item) =>
    String(item.genre || "").split(/[,/|·]+/).map((value) => value.trim()).filter(Boolean),
  ))].sort((left, right) => left.localeCompare(right));
  const visible = results.filter((item) =>
    (type === "All" || (type === "Movies" ? item.type === "Movie" : item.type === "Series"))
    && (genre === "All genres" || String(item.genre || "").toLowerCase().includes(genre.toLowerCase())),
  );
  const counts = {
    All: results.length,
    Movies: results.filter((item) => item.type === "Movie").length,
    Series: results.filter((item) => item.type === "Series").length,
  };
  const clearFilters = () => { setQuery(""); setType("All"); setGenre("All genres"); };

  return (
    <main className="search-page">
      <div className="search-page-head">
        <span>DISCOVER</span>
        <h1>Find your next favorite</h1>
        <p>Search Fable Box by title, genre, or release year.</p>
        <label className="search-field">
          <Search size={22} aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}
            placeholder="What do you want to watch?"
            aria-label="Search titles, genres, or years"
          />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={19} /></button>}
        </label>
        {!activeQuery && genres.length > 0 && <div className="search-quick-genres" aria-label="Browse by genre">
          <span>Explore by genre</span>
          {genres.slice(0, 8).map((itemGenre) => (
            <button key={itemGenre} className={genre === itemGenre ? "active" : ""} onClick={() => setGenre(genre === itemGenre ? "All genres" : itemGenre)}>
              {itemGenre}
            </button>
          ))}
        </div>}
      </div>

      <section className="search-page-results" aria-label="Search results">
        <div className="search-result-heading">
          <div>
            <span className="search-section-kicker">YOUR COLLECTION</span>
            <h2>{activeQuery ? `Results for “${activeQuery}”` : "Explore titles"}</h2>
          </div>
          <span className="search-result-count" aria-live="polite">{visible.length} {visible.length === 1 ? "title" : "titles"}</span>
        </div>
        <div className="search-type-tabs" role="group" aria-label="Filter by type">
          {[{ label: "All", Icon: Layers }, { label: "Movies", Icon: Film }, { label: "Series", Icon: Tv }].map(({ label, Icon }) => (
            <button key={label} className={type === label ? "active" : ""} aria-pressed={type === label} onClick={() => setType(label)}>
              <Icon size={17} aria-hidden="true" /> {label} <span>{counts[label]}</span>
            </button>
          ))}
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
            {(activeQuery || type !== "All" || genre !== "All genres") && <button onClick={clearFilters}>Clear search and filters</button>}
          </div>
        )}
      </section>
    </main>
  );
}
