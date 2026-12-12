import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function HomePage() {
  useDocumentTitle("IStrem");
  const { movieTitles, seriesTitles, heroTitle, catalogLoading, catalogError } = useBingeo();
  return (
    <>
      {heroTitle && <section className="home-feature" aria-label="Featured titles"><HeroSection item={heroTitle} /></section>}
      {!heroTitle && <section className="home-empty"><h1>{catalogLoading ? "Loading IStrem" : catalogError ? "Catalog unavailable" : "New titles are on the way"}</h1><p>{catalogError || "Check back soon for movies and series."}</p></section>}
      <div className="home-content">
        {movieTitles.length > 0 && <ContentRail
          title="Movies"
          items={movieTitles.slice(0, 10)}
          variant="poster"
          viewAllPath="/Movies"
        />}
        {seriesTitles.length > 0 && <ContentRail
          title="Series"
          items={seriesTitles.slice(0, 10)}
          variant="poster"
          cardVariant="series"
          viewAllPath="/Series"
        />}
      </div>
    </>
  );
}
