import { useMemo, useState } from "react";
import Search from "lucide-react/icons/search";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | iStrem`);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Release Year: Newest");
  const { movieTitles, seriesTitles } = useBingeo();
  const isSeries = type === "Series";
  const sourceTitles = isSeries ? seriesTitles : movieTitles;
  const filteredTitles = useMemo(
    () =>
      sourceTitles
        .filter(
          (item) =>
            `${item.title} ${item.genre} ${item.meta}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        .sort((a, b) => {
          if (sort === "Title A–Z") return a.title.localeCompare(b.title);
          const year = (item) => Number(item.meta.match(/\b(?:19|20)\d{2}\b/)?.[0] || 0);
          return sort === "Release Year: Oldest" ? year(a) - year(b) : year(b) - year(a);
        }),
    [sourceTitles, query, sort],
  );
  const TitleCard = isSeries ? SeriesCard : PosterCard;

  return (
    <div className={`browse-page catalog-page ${isSeries ? "series-catalog" : "movies-catalog"}`}>
      <header className="catalog-intro">
        <div className="browse-head">
          <span>{isSeries ? "STORIES IN EPISODES" : "THE FILM COLLECTION"}</span>
          <h1>{type}</h1>
          <p>
            {isSeries
              ? "Find a series to follow, with every show gathered in one place."
              : "Choose a film for tonight, or search the collection by title."}
          </p>
        </div>
        <label className="browse-search catalog-search">
          <Search size={17} />
          <input
            aria-label={`Search ${type}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${type.toLowerCase()}`}
          />
        </label>
      </header>

      <section className="catalog-results" aria-label={`${type} collection`}>
        <div className="catalog-results-head">
          <div>
            <span>{isSeries ? "BROWSE SERIES" : "BROWSE FILMS"}</span>
            <h2>
              {query ? "Your Matches" : isSeries ? "All Series" : "All Films"}
            </h2>
          </div>
          <span className="catalog-total" aria-live="polite" aria-atomic="true">
            {filteredTitles.length} {filteredTitles.length === 1 ? "title" : "titles"}
          </span>
        </div>
        <div className="filter-row">
          <label className="sort-filter">
            <span className="sr-only">Sort titles</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option>Release Year: Newest</option>
              <option>Release Year: Oldest</option>
              <option>Title A–Z</option>
            </select>
          </label>
        </div>
        {filteredTitles.length ? (
          <div className={`browse-grid ${isSeries ? "series-grid" : "movie-grid"}`}>
            {filteredTitles.map((item) => (
              <TitleCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="browse-empty">
            <h2>{query ? `No ${type} Match This Search` : `No ${type} Yet`}</h2>
            <p>{query ? "Try another title or clear the search." : "Check back soon for new titles."}</p>
            {query && <button
              onClick={() => {
                setQuery("");
              }}
            >
              Clear Search
            </button>}
          </div>
        )}
      </section>
    </div>
  );
}
