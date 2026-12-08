import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import SpotlightSection from "../components/sections/SpotlightSection";
import { allTitles, movieTitles, seriesTitles } from "../data/catalog";
import { useBingeo } from "../context/BingeoContext";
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
  const { watchProgress } = useBingeo();
  const continueTitles = allTitles
    .filter((item) => watchProgress[item.id]?.percent > 0)
    .sort((a, b) => watchProgress[b.id].updatedAt - watchProgress[a.id].updatedAt);

  return (
    <>
      <HeroSection />
      <div className="home-content">
        {continueTitles.length > 0 && (
          <ContentRail
            title="Continue Watching"
            items={continueTitles}
            variant="landscape"
            cardVariant="continue"
            progressById={watchProgress}
            showViewAll={false}
          />
        )}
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
          variant="poster"
          cardVariant="series"
          viewAllPath="/Series"
        />
      </div>
    </>
  );
}
