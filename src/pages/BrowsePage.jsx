import { useMemo, useState } from "react";
import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import { useLocation, useNavigate } from "react-router-dom";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { movieTitles, seriesTitles } from "../data/catalog";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { mediaDetailsPath, mediaWatchPath } from "../utils/mediaRoutes";

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Bingeo`);

  const [genre, setGenre] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Release Year: Newest");
  const { playTitle, setDetail, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const isSeries = type === "Series";
  const sourceTitles = isSeries ? seriesTitles : movieTitles;
  const genres = [
    "All",
    ...new Set(sourceTitles.flatMap((item) => item.genre.split(/\s+/))),
  ].filter((item) => item === "All" || item.length > 2);
  const filteredTitles = useMemo(
    () =>
      sourceTitles
        .filter(
          (item) =>
            (genre === "All" || item.genre.toLowerCase().includes(genre.toLowerCase())) &&
            `${item.title} ${item.genre} ${item.meta}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        .sort((a, b) => {
          if (sort === "Title A–Z") return a.title.localeCompare(b.title);
          const year = (item) => Number(item.meta.match(/\b(?:19|20)\d{2}\b/)?.[0] || 0);
          return sort === "Release Year: Oldest" ? year(a) - year(b) : year(b) - year(a);
        }),
    [sourceTitles, genre, query, sort],
  );
  const showFeature = !query.trim() && genre === "All" && sourceTitles.length > 0;
  const featured = sourceTitles[0];
  const visibleTitles = showFeature
    ? filteredTitles.filter((item) => item.id !== featured.id)
    : filteredTitles;
  const featuredIsSaved = myList.includes(featured.id);
  const routeState = { state: { from: location.pathname } };
  const openDetails = (item) => {
    setDetail(item);
    navigate(mediaDetailsPath(item), routeState);
  };
  const startTitle = (item) => {
    playTitle(item);
    navigate(mediaWatchPath(item), routeState);
  };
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
              : "Choose a film for tonight, or browse the collection by genre."}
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

      {showFeature && (
        <section
          className="catalog-feature"
          aria-label={`Featured ${isSeries ? "series" : "movie"}`}
        >
          <img src={featured.image} alt="" fetchPriority="high" />
          <div className="catalog-feature-copy">
            <span>{isSeries ? "SERIES SPOTLIGHT" : "FEATURED FILM"}</span>
            <h2>{featured.title}</h2>
            <p className="catalog-feature-meta">
              {featured.genre}
              <i />
              {featured.meta}
            </p>
            {featured.description && <p className="catalog-feature-note">{featured.description}</p>}
            <div className="catalog-feature-actions">
              <button className="primary-btn" onClick={() => startTitle(featured)}>
                <Play size={17} fill="currentColor" /> Play Now
              </button>
              <button className="secondary-btn" onClick={() => openDetails(featured)}>
                <Info size={17} /> More Info
              </button>
              <button
                className={`catalog-save${featuredIsSaved ? " active" : ""}`}
                onClick={() => toggleList(featured.id)}
                aria-label={
                  featuredIsSaved
                    ? `Remove ${featured.title} from My List`
                    : `Add ${featured.title} to My List`
                }
                aria-pressed={featuredIsSaved}
              >
                {featuredIsSaved ? <Check size={17} /> : <Plus size={17} />}
                <span>{featuredIsSaved ? "In My List" : "My List"}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="catalog-results" aria-label={`${type} collection`}>
        <div className="catalog-results-head">
          <div>
            <span>{isSeries ? "BROWSE SERIES" : "BROWSE FILMS"}</span>
            <h2>
              {query || genre !== "All" ? "Your Matches" : isSeries ? "All Series" : "All Films"}
            </h2>
          </div>
          <span className="catalog-total" aria-live="polite" aria-atomic="true">
            {filteredTitles.length} {filteredTitles.length === 1 ? "title" : "titles"}
          </span>
        </div>
        <div className="filter-row" role="group" aria-label="Filter collection by genre">
          {genres.map((item) => (
            <button
              className={genre === item ? "active" : ""}
              aria-pressed={genre === item}
              onClick={() => setGenre(item)}
              key={item}
            >
              {item}
            </button>
          ))}
          <label className="sort-filter">
            <span className="sr-only">Sort titles</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option>Release Year: Newest</option>
              <option>Release Year: Oldest</option>
              <option>Title A–Z</option>
            </select>
          </label>
        </div>
        {visibleTitles.length ? (
          <div className={`browse-grid ${isSeries ? "series-grid" : "movie-grid"}`}>
            {visibleTitles.map((item) => (
              <TitleCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="browse-empty">
            <h2>No {type} Match This Search</h2>
            <p>Try another title or clear the current filters.</p>
            <button
              onClick={() => {
                setQuery("");
                setGenre("All");
              }}
            >
              Clear Search And Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
