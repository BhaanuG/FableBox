import { useEffect, useRef, useState } from "react";
import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { continueWatchingTitles } from "../utils/mediaRoutes";
import { nextHomeTitle } from "../utils/homeTitleCycle";

function loadPosterColor(src) {
  return new Promise((resolve) => {
    if (!src) return resolve("#302619");
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = async () => {
      try { await image.decode(); } catch { /* onload still means the image data is available */ }
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        const average = [0, 0, 0];
        let samples = 0;
        for (let index = 0; index < pixels.length; index += 4) {
          const x = (index / 4) % 24;
          const y = Math.floor(index / (4 * 24));
          if (x >= 4 && x < 20 && y >= 4 && y < 20) continue;
          average[0] += pixels[index];
          average[1] += pixels[index + 1];
          average[2] += pixels[index + 2];
          samples++;
        }
        resolve(`rgb(${average.map((value) => Math.round(value / samples)).join(", ")})`);
      } catch { resolve("#302619"); }
    };
    image.onerror = () => resolve("#302619");
    image.src = src;
  });
}

export default function HomePage() {
  useDocumentTitle("iStrem");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading, catalogError } = useBingeo();
  const { session } = useAuth();
  const [heroTitle, setHeroTitle] = useState(null);
  const [heroColor, setHeroColor] = useState("#302619");
  const selectedHero = useRef(false);
  const switchingHero = useRef(false);
  const colorRequest = useRef(0);
  useEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColor);
  }, [heroColor]);
  useEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
  const selectNextHero = async () => {
    if (switchingHero.current) return;
    switchingHero.current = true;
    try {
      const next = nextHomeTitle(allTitles, session?.id);
      if (!next) return;
      const mobile = window.matchMedia("(max-width: 680px)").matches;
      const colorPoster = mobile
        ? next.portraitImage || next.portraitPosterRef || next.image || next.posterRef
        : next.image || next.posterRef;
      const request = ++colorRequest.current;
      const color = await loadPosterColor(colorPoster);
      if (request !== colorRequest.current) return;
      setHeroTitle(next);
      setHeroColor(color);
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
    }, 7000);
    return () => window.clearInterval(timer);
  }, [heroTitle?.id, allTitles, catalogLoading, session?.id]);
  const continueWatching = continueWatchingTitles(allTitles, watchProgress);
  return (
    <div className="home-page" style={{ "--home-colors": heroColor }}>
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
