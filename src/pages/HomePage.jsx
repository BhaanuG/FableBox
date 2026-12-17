import { useEffect, useRef, useState } from "react";
import ContentRail from "../components/movie/ContentRail";
import HeroSection from "../components/sections/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { continueWatchingTitles } from "../utils/mediaRoutes";
import { nextHomeTitle } from "../utils/homeTitleCycle";

function loadPosterImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.fetchPriority = "high";
    image.src = src;
  });
}

function samplePosterColor(item) {
  return new Promise((resolve) => {
    const mobile = window.matchMedia("(max-width: 680px)").matches;
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        const vivid = [];
        for (let index = 0; index < pixels.length; index += 4) {
          const red = pixels[index], green = pixels[index + 1], blue = pixels[index + 2];
          const high = Math.max(red, green, blue), low = Math.min(red, green, blue);
          const brightness = (high + low) / 2;
          if (high - low > 28 && brightness > 38 && brightness < 225) vivid.push({ score: (high - low) * (1 - Math.abs(brightness - 132) / 220), red, green, blue });
        }
        if (!vivid.length) { resolve("#345255"); return; }
        vivid.sort((a, b) => b.score - a.score);
        const chosen = vivid.slice(0, Math.max(1, Math.ceil(vivid.length * 0.08)));
        const average = chosen.reduce((sum, color) => [sum[0] + color.red, sum[1] + color.green, sum[2] + color.blue], [0, 0, 0]);
        resolve(`rgb(${average.map((value) => Math.round(value / chosen.length)).join(", ")})`);
      } catch { resolve("#345255"); }
    };
    image.onerror = () => resolve("#345255");
    image.src = mobile
      ? item.portraitPosterRef || item.posterRef || item.portraitImage || item.image
      : item.posterRef || item.image;
  });
}

export default function HomePage() {
  useDocumentTitle("iStrem");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading, catalogError } = useBingeo();
  const { session } = useAuth();
  const [heroTitle, setHeroTitle] = useState(null);
  const [heroColors, setHeroColors] = useState("#345255");
  const selectedHero = useRef(false);
  const switchingHero = useRef(false);
  useEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColors);
  }, [heroColors]);
  useEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
  const selectNextHero = async () => {
    if (switchingHero.current) return;
    switchingHero.current = true;
    try {
      const next = nextHomeTitle(allTitles, session?.id);
      if (!next) return;
      const mobile = window.matchMedia("(max-width: 680px)").matches;
      const visiblePoster = mobile ? next.portraitImage || next.image : next.image;
      const [color] = await Promise.all([
        samplePosterColor(next),
        loadPosterImage(visiblePoster).catch(() => null),
      ]);
      setHeroColors(color);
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
    <div className="home-page" style={{ "--home-colors": heroColors, ...(heroTitle?.image ? { "--home-poster": `url(${JSON.stringify(heroTitle.image)})` } : {}) }}>
      <div key={heroTitle?.id || "empty"} className="home-ambient" aria-hidden="true" />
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
