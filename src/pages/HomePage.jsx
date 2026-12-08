import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import SpotlightSection from "../components/sections/SpotlightSection";
import { movieTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const selectTitles = (titles) => {
  const selected = new Set(titles);
  return movieTitles.filter((item) => selected.has(item.title));
};

const suspenseTitles = selectTitles(["Virupaksha", "Evaru", "Kshanam", "Mangalavaaram"]);
const speculativeTitles = selectTitles(["Antariksham", "Gaami", "Saindhav"]);
const storyTitles = selectTitles([
  "C/o Kancharapalem",
  "Sita Ramam",
  "Jersey",
  "Hi Nanna",
  "Mathu Vadalara",
  "35 Chinna Katha Kaadu",
  "Balagam",
  "Month Of Madhu",
  "Ustaad",
]);

export default function HomePage() {
  useDocumentTitle("Bingeo");

  return (
    <>
      <HeroSection />
      <div className="home-content">
        <ContentRail
          title="Mysteries After Dark"
          items={suspenseTitles}
          variant="poster"
          viewAllPath="/Movies"
        />
        <SpotlightSection />
        <ContentRail
          title="Big Journeys"
          items={speculativeTitles}
          variant="landscape"
          viewAllPath="/Movies"
        />
        <ContentRail
          title="Stories That Stay"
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
