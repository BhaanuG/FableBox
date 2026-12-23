import { useMemo, useState } from "react";
import Search from "lucide-react/icons/search";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Fable Box`);

  const [query, setQuery] = useState("");
  const { movieTitles, seriesTitles } = useBingeo();
  const isSeries = type === "Series";
  const sourceTitles = isSeries ? seriesTitles : movieTitles;
  const filteredTitles = useMemo(
    () => sourceTitles.filter((item) => `${item.title} ${item.genre} ${item.meta}`
      .toLowerCase().includes(query.trim().toLowerCase())),
    [sourceTitles, query],
  );
  const TitleCard = isSeries ? SeriesCard : PosterCard;

  return (
    <div className={`browse-page catalog-page ${isSeries ? "series-catalog" : "movies-catalog"}`}>
      <header className="catalog-intro">
        <div className="browse-head">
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
        {filteredTitles.length ? (
          <div className={`browse-grid ${isSeries ? "series-grid" : "movie-grid"}`}>
            {filteredTitles.map((item) => <TitleCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="browse-empty">
            <h2>{query ? `No ${type} Match This Search` : `No ${type} Yet`}</h2>
            <p>{query ? "Try another title or clear the search." : "Check back soon for new titles."}</p>
            {query && <button onClick={() => setQuery("")}>Clear Search</button>}
          </div>
        )}
      </section>
    </div>
  );
}
