import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { movieTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function HomePage() {
  useDocumentTitle("Bingeo");
  return (
    <>
      <section className="home-feature" aria-label="Featured titles">
        <HeroSection />
      </section>
      <div className="home-content">
        <ContentRail
          title="Movies"
          items={movieTitles.slice(0, 10)}
          variant="poster"
          viewAllPath="/Movies"
        />
        <ContentRail
          title="Series"
          items={seriesTitles.slice(0, 10)}
          variant="poster"
          cardVariant="series"
          viewAllPath="/Series"
        />
      </div>
    </>
  );
}
