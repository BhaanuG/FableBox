import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { startWatch } from "../../utils/mediaRoutes";
import DownloadButton from "./DownloadButton";

export default function MovieCard({ item, variant = "poster", progress = null, progressInfo, progressLabel }) {
  const { showToast, openOverview, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const listed = myList.includes(item.id);
  const isSeries = item.type === "Series" || variant === "series";
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!expanded) return undefined;
    const closeOutside = (event) => {
      if (!cardRef.current?.contains(event.target)) setExpanded(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  const openDetails = () => {
    openOverview(item);
  };
  const play = () => {
    startWatch(item, navigate, location.pathname, showToast);
  };
  const toggleSaved = () => toggleList(item.id);
  const portraitCard = variant === "compact";
  const image = (
    <picture>
      {!portraitCard && item.portraitImage && <source media="(max-width: 680px)" srcSet={item.portraitImage} />}
      <img
      src={(portraitCard && item.portraitImage) || item.image}
      alt=""
      loading="lazy"
      decoding="async"
      sizes="(max-width: 680px) 42vw, (max-width: 950px) 32vw, 22vw"
      onError={(event) => {
        event.currentTarget.hidden = true;
        event.currentTarget
          .closest(".card-art, .compact-card-art")
          ?.classList.add("artwork-missing");
      }}
      />
    </picture>
  );

  if (variant === "compact") {
    return (
      <article className="content-card compact-card">
        <button
          className="compact-card-art"
          onClick={openDetails}
          aria-label={`View details for ${item.title}`}
        >
          {image}
        </button>
        <div className="compact-card-copy">
          <div className="compact-card-heading">
            <h2>{item.title}</h2>
            <small>{item.meta}</small>
          </div>
          {item.description && <p>{item.description}</p>}
          <div className="compact-card-actions">
            <button className="primary-btn" onClick={play} aria-label={`Play ${item.title}`}>
              <Play size={15} fill="currentColor" /> Play
            </button>
            <button className="secondary-btn" onClick={openDetails}>
              <Info size={15} /> Details
            </button>
            <button
              className={`card-action${listed ? " active" : ""}`}
              onClick={toggleSaved}
              aria-label={
                listed ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`
              }
              aria-pressed={listed}
            >
              {listed ? <Check size={16} /> : <Plus size={16} />}
            </button>
            <DownloadButton item={item} />
          </div>
        </div>
      </article>
    );
  }

  const isContinue = variant === "continue";
  const isLandscape = variant === "landscape" || isContinue;
  const cardClass = [
    "content-card",
    `card-${variant}`,
    isLandscape ? "card-landscape" : "card-poster",
    isSeries ? "is-series" : "",
    listed ? "is-saved" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article ref={cardRef} className={`${cardClass}${expanded ? " is-expanded" : ""}`}>
      <div className="card-art">
        <button
          className="card-open"
          onClick={() => {
            if (window.matchMedia("(hover: none), (pointer: coarse)").matches && !expanded) {
              setExpanded(true);
            } else {
              openDetails();
            }
          }}
          aria-label={`${expanded ? "View details for" : "Preview"} ${item.title}`}
          aria-expanded={expanded}
        >
          {image}
        </button>
        {isContinue && Number.isFinite(progress) && (
          <div
            className="card-progress"
            role="progressbar"
            aria-label={`${item.title} playback progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, progress))}
            style={{ "--progress": `${Math.min(100, Math.max(0, progress))}%` }}
          />
        )}
        {isContinue && <button type="button" className="card-mobile-play" onClick={play} aria-label={`Resume ${item.title}`}><Play size={22} fill="currentColor" /></button>}
        <div className="card-preview">
          {isContinue && progressInfo?.duration > 0 && <div className="card-preview-progress">
            <span><i style={{ width: `${Math.min(100, Math.max(0, progress || 0))}%` }} /></span>
            <small>{Math.floor((progressInfo.currentTime || 0) / 60)} of {Math.ceil(progressInfo.duration / 60)}m</small>
          </div>}
          <div className="card-preview-copy">
            <div className="card-preview-info">
              <b>{item.title}</b>
              <span>{isContinue ? progressLabel || item.meta : item.meta}</span>
            </div>
          </div>
          <div className="card-actions" role="group" aria-label={`${item.title} actions`}>
            <button
              className="card-action card-action-play"
              onClick={play}
              aria-label={`${isContinue ? "Resume" : "Play"} ${item.title}`}
            >
              <Play size={15} fill="currentColor" />
            </button>
            <button
              className="card-action"
              onClick={openDetails}
              aria-label={`Details for ${item.title}`}
            >
              <Info size={16} />
            </button>
            <button
              className={`card-action${listed ? " active" : ""}`}
              onClick={toggleSaved}
              aria-label={listed ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
              aria-pressed={listed}
            >
              {listed ? <Check size={16} /> : <Plus size={16} />}
            </button>
            <DownloadButton item={item} />
          </div>
        </div>
      </div>
    </article>
  );
}

export function PosterCard({ item }) {
  return <MovieCard item={item} variant="poster" />;
}

export function LandscapeCard({ item }) {
  return <MovieCard item={item} variant="landscape" />;
}

export function ContinueWatchingCard({ item, progress, progressInfo, progressLabel }) {
  return (
    <MovieCard item={item} variant="continue" progress={progress} progressInfo={progressInfo} progressLabel={progressLabel} />
  );
}

export function SeriesCard({ item }) {
  return <MovieCard item={item} variant="series" />;
}

export function SavedTitleCard({ item }) {
  return <MovieCard item={item} variant="saved" />;
}

export function SearchResultCard({ item }) {
  return <MovieCard item={item} variant="compact" />;
}
