import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { continueWatchingTitles } from "../utils/mediaRoutes";

export default function HomePage() {
  useDocumentTitle("iStrem");
  const { session } = useAuth();
  const { movieTitles, seriesTitles, allTitles, watchProgress, heroTitle, catalogLoading, catalogError } = useBingeo();
  const continueWatching = continueWatchingTitles(allTitles, watchProgress);
  return (
    <>
      {heroTitle && <section className="home-feature" aria-label="Featured titles"><HeroSection item={heroTitle} /></section>}
      {!heroTitle && <section className="home-empty"><h1>{catalogLoading ? "Loading iStrem" : catalogError ? "Catalog unavailable" : "New titles are on the way"}</h1><p>{catalogError || "Check back soon for movies and series."}</p></section>}
      <div className="home-content">
        {continueWatching.length > 0 && <ContentRail
          title={`Continue Watching${session?.displayName ? ` for ${session.displayName.trim().split(/\s+/)[0]}` : ""}`}
          items={continueWatching.slice(0, 10)}
          variant="poster"
          cardVariant="continue"
          progressById={watchProgress}
          viewAllPath="/History"
        />}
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
