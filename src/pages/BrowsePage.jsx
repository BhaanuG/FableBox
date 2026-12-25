import { useLayoutEffect } from "react";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { PosterCard, SeriesCard } from "../components/library/LibraryCard";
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
  const displayHeroTitle = heroTitle || (!catalogLoading ? titles[0] : null);
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColor);
  }, [heroColor]);
  useLayoutEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
  const TitleCard = isSeries ? SeriesCard : PosterCard;

  return (
    <div className={`browse-page catalog-page ${isSeries ? "series-catalog" : "movies-catalog"}`} style={{ "--home-colors": heroColor }}>
      {displayHeroTitle && <section key={displayHeroTitle.id} className="home-feature" aria-label={`Featured ${type.toLowerCase()}`}><HeroSection item={displayHeroTitle} /></section>}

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
