import BookmarkX from "lucide-react/icons/bookmark-x";
import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, mediaWatchPath } from "../../utils/mediaRoutes";

function getYear(item) {
  return item.meta.match(/\b(?:19|20)\d{2}\b/)?.[0] || "";
}

export default function MovieCard({ item, variant = "poster", progress = null, progressLabel }) {
  const { playTitle, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const listed = myList.includes(item.id);
  const isSeries = variant === "series" || /episodes?|seasons?/i.test(item.meta);
  const year = getYear(item);
  const routeState = { state: { from: location.pathname } };

  const openDetails = () => {
    navigate(mediaDetailsPath(item), routeState);
  };
  const play = () => {
    playTitle(item);
    navigate(mediaWatchPath(item), routeState);
  };
  const toggleSaved = () => toggleList(item.id);
  const image = (
    <img
      src={item.image}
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
            <span>{item.genre}</span>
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
          </div>
        </div>
      </article>
    );
  }

  const isContinue = variant === "continue";
  const isSavedCard = variant === "saved";
  const isLandscape = variant === "landscape" || isContinue;
  const captionMeta = isContinue
    ? progressLabel || item.meta
    : isSeries
      ? item.meta
      : variant === "landscape"
        ? [year, item.genre].filter(Boolean).join(" · ")
        : year || item.genre;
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
    <article className={cardClass}>
      <div className="card-art">
        <button
          className="card-open"
          onClick={openDetails}
          aria-label={`View details for ${item.title}`}
        >
          {image}
          <span className="card-shade" />
        </button>
        {isSeries && variant !== "series" && <span className="card-type">Series</span>}
        {isSavedCard && (
          <span className="card-saved-mark" aria-label="Saved to My List">
            <Check size={13} />
          </span>
        )}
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
        <div className="card-preview">
          <div className="card-preview-copy">
            <div className="card-preview-info">
              <b>{item.title}</b>
              <span>
                {item.genre} <i>·</i> {item.meta}
              </span>
            </div>
            {item.description && <p>{item.description}</p>}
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
            {!isSavedCard && (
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
            )}
          </div>
        </div>
      </div>
      <div className="card-caption">
        <div>
          <b>{item.title}</b>
          <span>{captionMeta}</span>
        </div>
        {isContinue && (
          <button className="resume-action" onClick={play} aria-label={`Resume ${item.title}`}>
            <Play size={13} fill="currentColor" />
          </button>
        )}
        {isSavedCard && (
          <button
            className="saved-remove"
            onClick={toggleSaved}
            aria-label={`Remove ${item.title} from My List`}
            title="Remove from My List"
          >
            <BookmarkX size={16} />
          </button>
        )}
      </div>
      <div className="card-touch-actions" role="group" aria-label={`${item.title} quick actions`}>
        <button
          className="card-touch-play"
          onClick={play}
          aria-label={`${isContinue ? "Resume" : "Play"} ${item.title}`}
        >
          <Play size={13} fill="currentColor" />
          <span>{isContinue ? "Resume" : "Play"}</span>
        </button>
        <button onClick={openDetails} aria-label={`Details for ${item.title}`}>
          <Info size={14} />
          <span>Details</span>
        </button>
        {!isSavedCard && (
          <button
            className={listed ? "is-saved" : ""}
            onClick={toggleSaved}
            aria-label={
              listed ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`
            }
            aria-pressed={listed}
          >
            {listed ? <Check size={14} /> : <Plus size={14} />}
            <span>{listed ? "Saved" : "My List"}</span>
          </button>
        )}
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

export function ContinueWatchingCard({ item, progress, progressLabel }) {
  return (
    <MovieCard item={item} variant="continue" progress={progress} progressLabel={progressLabel} />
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
