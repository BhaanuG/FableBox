import { useEffect } from "react";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { PosterCard, SeriesCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import useFeaturedTitle from "../hooks/useFeaturedTitle";

export default function BrowsePage({ type }) {
  useDocumentTitle(`${type} | Fable Box`);

  const { movieTitles, seriesTitles, catalogLoading } = useBingeo();
  const { session } = useAuth();
  const isSeries = type === "Series";
  const titles = isSeries ? seriesTitles : movieTitles;
  const [heroTitle, heroColor] = useFeaturedTitle(titles, session?.id, type.toLowerCase(), catalogLoading);
  useEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColor);
  }, [heroColor]);
  useEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
  const TitleCard = isSeries ? SeriesCard : PosterCard;

  return (
    <div className={`browse-page catalog-page ${isSeries ? "series-catalog" : "movies-catalog"}`} style={{ "--home-colors": heroColor }}>
      <header className="catalog-intro">
        <div className="browse-head">
          <h1>{type}</h1>
        </div>
      </header>

      {heroTitle && <section key={heroTitle.id} className="home-feature" aria-label={`Featured ${type.toLowerCase()}`}><HeroSection item={heroTitle} /></section>}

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
