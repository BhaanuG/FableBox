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
  const [heroColors, setHeroColors] = useState("#345255");
  const selectedHero = useRef(false);
  useEffect(() => {
    if (!catalogLoading && !selectedHero.current && allTitles.length) {
      selectedHero.current = true;
      setHeroTitle(nextHomeTitle(allTitles, session?.id));
    }
  }, [allTitles, catalogLoading, session?.id]);
  useEffect(() => {
    if (catalogLoading || allTitles.length < 2) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setHeroTitle(nextHomeTitle(allTitles, session?.id));
    }, 10000);
    return () => window.clearInterval(timer);
  }, [allTitles, catalogLoading, session?.id]);
  useEffect(() => {
    if (!heroTitle?.image) return;
    setHeroColors("#345255");
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 1, 1);
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
        setHeroColors(`rgb(${Math.round(red * 0.72)}, ${Math.round(green * 0.72)}, ${Math.round(blue * 0.72)})`);
      } catch { setHeroColors("#345255"); }
    };
    image.onerror = () => setHeroColors("#345255");
    image.src = heroTitle.image;
  }, [heroTitle?.image]);
  const continueWatching = continueWatchingTitles(allTitles, watchProgress);
  return (
    <div className="home-page" style={{ "--home-colors": heroColors, ...(heroTitle?.image ? { "--home-poster": `url(${JSON.stringify(heroTitle.image)})` } : {}) }}>
      <div key={heroTitle?.id || "empty"} className="home-ambient" aria-hidden="true" style={heroTitle?.image ? { "--home-poster": `url(${JSON.stringify(heroTitle.image)})` } : undefined} />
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
