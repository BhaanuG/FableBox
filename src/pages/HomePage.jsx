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
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        const edgeColor = (include, fallback) => {
          const vivid = [];
          const average = [0, 0, 0];
          let count = 0;
          for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (include(x, y)) {
            const index = (y * 24 + x) * 4;
            const red = pixels[index], green = pixels[index + 1], blue = pixels[index + 2];
            average[0] += red; average[1] += green; average[2] += blue;
            const high = Math.max(red, green, blue), low = Math.min(red, green, blue), brightness = (high + low) / 2;
            if (high - low > 24 && brightness > 34 && brightness < 220) vivid.push({ score: (high - low) * (1 - Math.abs(brightness - 128) / 190), red, green, blue });
            count++;
          }
          if (!vivid.length) return fallback || `rgb(${average.map((value) => Math.round(value / count)).join(", ")})`;
          vivid.sort((a, b) => b.score - a.score);
          const chosen = vivid.slice(0, Math.max(1, Math.ceil(vivid.length * .12)));
          return `rgb(${[0, 1, 2].map((channel) => Math.round(chosen.reduce((sum, pixel) => sum + [pixel.red, pixel.green, pixel.blue][channel], 0) / chosen.length)).join(", ")})`;
        };
        const accent = edgeColor(() => true);
        const colors = {
          top: edgeColor((x, y) => y < 4, accent),
          right: edgeColor((x) => x > 19, accent),
          bottom: edgeColor((x, y) => y > 19, accent),
          left: edgeColor((x) => x < 4, accent),
        };
        resolve({ ...colors, all: accent });
      } catch { resolve({ all: "#345255", top: "#345255", right: "#345255", bottom: "#345255", left: "#345255" }); }
    };
    image.onerror = () => resolve({ all: "#345255", top: "#345255", right: "#345255", bottom: "#345255", left: "#345255" });
    image.fetchPriority = "low";
    image.src = src;
  });
}

export default function HomePage() {
  useDocumentTitle("iStrem");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading, catalogError } = useBingeo();
  const { session } = useAuth();
  const [heroTitle, setHeroTitle] = useState(null);
  const [heroRatio, setHeroRatio] = useState(16 / 9);
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [heroColors, setHeroColors] = useState({ all: "#345255", top: "#345255", right: "#345255", bottom: "#345255", left: "#345255" });
  const selectedHero = useRef(false);
  const switchingHero = useRef(false);
  const colorRequest = useRef(0);
  useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", resize, { passive: true });
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--home-colors", heroColors.all);
    for (const edge of ["all", "top", "right", "bottom", "left"]) document.documentElement.style.setProperty(`--home-${edge}`, heroColors[edge]);
  }, [heroColors]);
  useEffect(() => () => {
    document.documentElement.style.removeProperty("--home-colors");
    for (const edge of ["all", "top", "right", "bottom", "left"]) document.documentElement.style.removeProperty(`--home-${edge}`);
  }, []);
  const selectNextHero = () => {
    if (switchingHero.current) return;
    switchingHero.current = true;
    try {
      const next = nextHomeTitle(allTitles, session?.id);
      if (!next) return;
      const mobile = window.matchMedia("(max-width: 680px)").matches;
      const visiblePoster = mobile
        ? next.portraitImage || next.portraitPosterRef || next.image || next.posterRef
        : next.image || next.posterRef;
      const request = ++colorRequest.current;
      setHeroRatio(16 / 9);
      setHeroTitle(next);
      loadPosterColor(visiblePoster).then((color) => {
        if (request === colorRequest.current) setHeroColors(color);
      });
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
  const heroHeight = Math.min(viewport.height * .72, Math.max(280, viewport.height - 142));
  const heroWidth = Math.min(viewport.width * .92, 1760, heroHeight * heroRatio);
  const heroFrameHeight = heroWidth / heroRatio;
  const heroTop = 78 + Math.max(0, (viewport.height - 78 - heroFrameHeight) / 2);
  return (
    <div className="home-page" style={{ "--home-colors": heroColors.all, "--home-top": heroColors.top, "--home-right": heroColors.right, "--home-bottom": heroColors.bottom, "--home-left": heroColors.left, "--home-hero-width": `${heroWidth}px`, "--home-hero-height": `${heroFrameHeight}px`, "--home-hero-top": `${heroTop}px`, ...(heroTitle?.image ? { "--home-poster": `url(${JSON.stringify(heroTitle.image)})` } : {}) }}>
      <div className="home-ambient" aria-hidden="true" />
      {heroTitle && <section key={heroTitle.id} className="home-feature" aria-label="Featured titles"><HeroSection item={heroTitle} onPosterRatio={setHeroRatio} /></section>}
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
