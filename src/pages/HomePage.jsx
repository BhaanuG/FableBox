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
        let totalWeight = 0;
        for (let index = 0; index < pixels.length; index += 4) {
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          const saturation = (Math.max(red, green, blue) - Math.min(red, green, blue)) / 255;
          const weight = 0.15 + saturation;
          average[0] += red * weight;
          average[1] += green * weight;
          average[2] += blue * weight;
          totalWeight += weight;
        }
        resolve(`rgb(${average.map((value) => Math.round(value / totalWeight)).join(", ")})`);
      } catch { resolve("#302619"); }
    };
    image.onerror = () => resolve("#302619");
    image.src = src;
  });
}

function preloadPoster(src) {
  if (!src) return Promise.resolve();
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
}

function colorSampleSource(...sources) {
  return sources.find((source) => source?.startsWith("/api/media/posters/")) || sources.find(Boolean);
}

export default function HomePage() {
  useDocumentTitle("Fable Box");
  const { movieTitles, seriesTitles, allTitles, watchProgress, catalogLoading } = useBingeo();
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
      const displayPoster = mobile
        ? next.portraitImage || next.portraitPosterRef || next.image || next.posterRef
        : next.image || next.posterRef;
      const colorPoster = mobile
        ? colorSampleSource(next.portraitPosterRef, next.posterRef, next.portraitImage, next.image)
        : colorSampleSource(next.posterRef, next.image);
      const request = ++colorRequest.current;
      const [color] = await Promise.all([loadPosterColor(colorPoster), preloadPoster(displayPoster)]);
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
