import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, startWatch } from "../../utils/mediaRoutes";
import { normalizeSeriesEpisodes } from "../../utils/seriesEpisodes";

export default function HeroSection({ item: heroTitle }) {
  const [imageReady, setImageReady] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const { showToast } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const openTitlePage = () => navigate(mediaDetailsPath(heroTitle), { state: { from: location.pathname } });
  const year = heroTitle.meta.match(/\b(?:19|20)\d{2}\b/)?.[0];
  const runtime = heroTitle.meta.match(/\b\d+\s*h(?:\s*\d+\s*m)?\b|\b\d+\s*m\b/i)?.[0];
  const episodes = normalizeSeriesEpisodes(heroTitle.episodes);
  const episodeCount = heroTitle.episodeCount ?? heroTitle.episodes?.length ?? episodes.length;
  const seasons = new Set(episodes.map((episode) => episode.season)).size;
  const landscapePoster = heroTitle.image || heroTitle.posterRef;
  const portraitPoster = portraitFailed ? "" : heroTitle.portraitImage || heroTitle.portraitPosterRef;

  return (
    <section className="hero" aria-label={`Featured title: ${heroTitle.title}`}>
      <picture className={portraitPoster ? "has-portrait-art" : ""}>
        {portraitPoster && <source media="(max-width: 680px)" srcSet={portraitPoster} />}
        <img
          className={`hero-backdrop${imageReady ? " is-ready" : ""}`}
          src={landscapePoster}
          alt=""
          fetchPriority="high"
          decoding="async"
          onLoad={(event) => {
            const image = event.currentTarget;
            image.decode().catch(() => {}).finally(() => setImageReady(true));
          }}
          onError={() => {
            if (portraitPoster) setPortraitFailed(true);
            else setImageReady(true);
          }}
        />
      </picture>
      <button className="hero-poster-open" type="button" onClick={openTitlePage} aria-label={`View full details for ${heroTitle.title}`} />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="hero-meta">
          {year && <span>{year}</span>}
          {heroTitle.type === "Series" ? <><span>{seasons} {seasons === 1 ? "Season" : "Seasons"}</span><span>{episodeCount} {episodeCount === 1 ? "Episode" : "Episodes"}</span></> : runtime && <span>{runtime}</span>}
        </div>
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => startWatch(heroTitle, navigate, location.pathname, showToast)}>
            <Play size={19} fill="currentColor" /> Play
          </button>
          <button className="secondary-btn" onClick={openTitlePage}>
            <Info size={18} /> Details
          </button>
        </div>
      </div>
    </section>
  );
}
