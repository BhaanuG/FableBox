import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import SpotlightSection from "../components/sections/SpotlightSection";
import { movieTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const suspenseTitles = movieTitles.filter((item) => /crime|mystery|thriller/i.test(item.genre));
const speculativeTitles = movieTitles.filter((item) => /sci-fi|adventure|action/i.test(item.genre));
const storyTitles = movieTitles.filter(
  (item) => !suspenseTitles.includes(item) && !speculativeTitles.includes(item),
);

export default function HomePage() {
  useDocumentTitle("Bingeo");

  return (
    <>
      <HeroSection />
      <div className="home-content">
        <ContentRail
          title="Mystery & Thriller"
          items={suspenseTitles}
          variant="poster"
          viewAllPath="/Movies"
        />
        <SpotlightSection />
        <ContentRail
          title="Action & Other Worlds"
          items={speculativeTitles}
          variant="landscape"
          viewAllPath="/Movies"
        />
        <ContentRail
          title="Drama & Romance"
          items={storyTitles}
          variant="poster"
          viewAllPath="/Movies"
        />
        <ContentRail
          title="More Series"
          items={seriesTitles.slice(1)}
          variant="landscape"
          viewAllPath="/Series"
        />
      </div>
    </>
  );
}
