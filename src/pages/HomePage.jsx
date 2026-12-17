import { useEffect, useRef, useState } from "react";
import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { continueWatchingTitles } from "../utils/mediaRoutes";
import { nextHomeTitle } from "../utils/homeTitleCycle";

export default function HomePage() {
  useDocumentTitle("iStrem");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading, catalogError } = useBingeo();
  const { session } = useAuth();
  const [heroTitle, setHeroTitle] = useState(null);
  const selectedHero = useRef(false);
  const switchingHero = useRef(false);
  const selectNextHero = () => {
    if (switchingHero.current) return;
    switchingHero.current = true;
    try {
      const next = nextHomeTitle(allTitles, session?.id);
      if (!next) return;
      setHeroTitle(next);
    } finally {
      switchingHero.current = false;
    }
  };
  useEffect(() => {
    if (!catalogLoading && !selectedHero.current && allTitles.length) {
      selectedHero.current = true;
      selectNextHero();
    }
  }, [allTitles, catalogLoading, session?.id]);
  useEffect(() => {
    if (catalogLoading || !heroTitle || allTitles.length < 2) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") selectNextHero();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [heroTitle?.id, allTitles, catalogLoading, session?.id]);
  const continueWatching = continueWatchingTitles(allTitles, watchProgress);
  return (
    <div className="home-page">
      {heroTitle && <section key={heroTitle.id} className="home-feature" aria-label="Featured titles"><HeroSection item={heroTitle} /></section>}
      {!heroTitle && <section className={`home-empty${catalogLoading ? " is-loading" : ""}`} aria-live="polite"><h1>{catalogLoading ? "Getting iStrem ready" : catalogError ? "Catalog unavailable" : "New titles are on the way"}</h1><p>{catalogError || (catalogLoading ? "Your movies and series are loading." : "Check back soon for movies and series.")}</p></section>}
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
