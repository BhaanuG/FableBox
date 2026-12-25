import { useLayoutEffect } from "react";
import ContentRail from "../components/library/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { continueWatchingTitles } from "../utils/mediaRoutes";
import useFeaturedTitle from "../hooks/useFeaturedTitle";

export default function HomePage() {
  useDocumentTitle("Fable Box");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading } = useBingeo();
  const { session } = useAuth();
  const [heroTitle, heroColor] = useFeaturedTitle(allTitles, session?.id, "home", catalogLoading);
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColor);
  }, [heroColor]);
  useLayoutEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
  const continueWatching = continueWatchingTitles(allTitles, watchProgress);
  return (
    <div className="home-page" style={{ "--home-colors": heroColor }}>
      {heroTitle && <section key={heroTitle.id} className="home-feature" aria-label="Featured titles"><HeroSection item={heroTitle} /></section>}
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
    </div>
  );
}
