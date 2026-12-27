import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, startWatch } from "../../utils/mediaRoutes";

export default function HeroSection({ item: heroTitle }) {
  const [imageReady, setImageReady] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [landscapeFailed, setLandscapeFailed] = useState(false);
  const { ownerId, showToast } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const openTitlePage = () => navigate(mediaDetailsPath(heroTitle), { state: { from: location.pathname } });
  const fallbackPoster = heroTitle.posterRef || heroTitle.image;
  const landscapePoster = landscapeFailed ? fallbackPoster : heroTitle.image || fallbackPoster;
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
          onLoad={() => setImageReady(true)}
          onError={(event) => {
            const currentSource = event.currentTarget.currentSrc;
            if (portraitPoster && currentSource === new URL(portraitPoster, document.baseURI).href) {
              setPortraitFailed(true);
            } else if (!landscapeFailed && fallbackPoster && currentSource !== new URL(fallbackPoster, document.baseURI).href) {
              setLandscapeFailed(true);
            } else {
              setImageReady(true);
            }
          }}
        />
      </picture>
      <button className="hero-poster-open" type="button" onClick={openTitlePage} aria-label={`View full details for ${heroTitle.title}`} />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => startWatch(heroTitle, navigate, location.pathname, showToast, ownerId)}>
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
