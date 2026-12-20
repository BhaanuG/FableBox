import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Fable Box`);

  const { movieTitles, seriesTitles } = useBingeo();
  const isSeries = type === "Series";
  const titles = isSeries ? seriesTitles : movieTitles;
  const TitleCard = isSeries ? SeriesCard : PosterCard;

  return (
    <div className={`browse-page catalog-page ${isSeries ? "series-catalog" : "movies-catalog"}`}>
      <header className="catalog-intro">
        <div className="browse-head">
          <h1>{type}</h1>
          <p>
            {isSeries
              ? "Find a series to follow, with every show gathered in one place."
              : "Choose a film for tonight from the collection."}
          </p>
        </div>
      </header>

      <section className="catalog-results" aria-label={`${type} collection`}>
        {titles.length ? (
          <div className={`browse-grid ${isSeries ? "series-grid" : "movie-grid"}`}>
            {titles.map((item) => <TitleCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="browse-empty">
            <h2>No {type} Yet</h2>
            <p>Check back soon for new titles.</p>
          </div>
        )}
      </section>
    </div>
  );
}
