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
    document.documentElement.style.setProperty("--home-colors", heroColors);
  }, [heroColors]);
  useEffect(() => () => document.documentElement.style.removeProperty("--home-colors"), []);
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
    let active = true;
    const image = new Image();
    const samplePoster = () => {
      const mobile = window.matchMedia("(max-width: 680px)").matches;
      image.src = mobile
        ? heroTitle.portraitPosterRef || heroTitle.posterRef || heroTitle.portraitImage || heroTitle.image
        : heroTitle.posterRef || heroTitle.image;
    };
    image.onload = () => {
      if (!active) return;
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
        if (!vivid.length) { setHeroColors("#345255"); return; }
        vivid.sort((a, b) => b.score - a.score);
        const chosen = vivid.slice(0, Math.max(1, Math.ceil(vivid.length * 0.08)));
        const average = chosen.reduce((sum, color) => [sum[0] + color.red, sum[1] + color.green, sum[2] + color.blue], [0, 0, 0]);
        setHeroColors(`rgb(${average.map((value) => Math.round(value / chosen.length)).join(", ")})`);
      } catch { if (active) setHeroColors("#345255"); }
    };
    image.onerror = () => { if (active) setHeroColors("#345255"); };
    const media = window.matchMedia("(max-width: 680px)");
    media.addEventListener("change", samplePoster);
    samplePoster();
    return () => { active = false; media.removeEventListener("change", samplePoster); };
  }, [heroTitle?.image, heroTitle?.portraitImage]);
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
