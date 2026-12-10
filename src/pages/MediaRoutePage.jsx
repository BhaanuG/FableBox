import ArrowLeft from "lucide-react/icons/arrow-left";
import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ContentRail from "../components/movie/ContentRail";
import { useBingeo } from "../context/BingeoContext";
import { allTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getMediaBySlug, mediaWatchPath } from "../utils/mediaRoutes";

export default function MediaRoutePage({ mode }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { playTitle, setPlaying, myList, toggleList, watchProgress } = useBingeo();
  const item = getMediaBySlug(slug || "");

  useDocumentTitle(item ? `${item.title} | Bingeo` : "Movie Not Found | Bingeo");

  useEffect(() => {
    if (!item) {
      navigate("/Movies", { replace: true });
      return;
    }

    if (mode === "watch") setPlaying(item);
    else setPlaying(null);
  }, [item, mode, navigate, setPlaying]);

  if (mode === "watch" || !item) return null;

  const metadata = item.meta.split("•").map((part) => part.trim());
  const isSeries = /episodes?|seasons?/i.test(item.meta);
  const listed = myList.includes(item.id);
  const progress = watchProgress[item.id];
  const related = allTitles
    .filter(
      (candidate) =>
        candidate.id !== item.id &&
        candidate.genre
          .toLowerCase()
          .split(/\s+/)
          .some((genre) => item.genre.toLowerCase().split(/\s+/).includes(genre)),
    )
    .slice(0, 8);
  const returnTo = location.state?.from || "/Home";

  return (
    <div className={`media-detail-page${isSeries ? " is-series" : ""}`}>
      <div className="media-detail-shell">
        <button className="media-detail-back" onClick={() => navigate(returnTo)}>
          <ArrowLeft size={17} /> Back To Browsing
        </button>

        <section className="media-detail-feature" aria-labelledby="media-detail-title">
          <figure className="media-detail-art-wrap">
            <img
              className="media-detail-art"
              src={item.image}
              alt={`${item.title} artwork`}
              fetchPriority="high"
              decoding="async"
            />
            <figcaption>BINGEO COLLECTION</figcaption>
          </figure>

          <div className="media-detail-copy">
            <span className="media-detail-kicker">{isSeries ? "SERIES" : "FEATURE FILM"}</span>
            <h1 id="media-detail-title">{item.title}</h1>
            <div className="media-detail-meta" aria-label="Title information">
              {metadata.map((part) => (
                <span key={part}>{part}</span>
              ))}
              <span>{item.genre}</span>
            </div>
            <div className="media-detail-actions">
              <button
                className="primary-btn"
                onClick={() => {
                  playTitle(item);
                  navigate(mediaWatchPath(item), { state: { from: location.pathname } });
                }}
              >
                <Play size={18} fill="currentColor" />
                {progress?.percent > 0 ? "Resume Watching" : "Play Now"}
              </button>
              <button
                className={`media-detail-save${listed ? " is-saved" : ""}`}
                onClick={() => toggleList(item.id)}
                aria-pressed={listed}
              >
                {listed ? <Check size={17} /> : <Plus size={17} />}
                {listed ? "In My List" : "Add To My List"}
              </button>
            </div>

            <div className="media-detail-rule" />
            <div className="media-detail-information">
            <div className="media-detail-facts">
              <div>
                <span>Format</span>
                <b>{isSeries ? "Series" : "Film"}</b>
              </div>
              {metadata[0] && (
                <div>
                  <span>Release</span>
                  <b>{metadata[0]}</b>
                </div>
              )}
              {metadata[1] && (
                <div>
                  <span>{isSeries ? "Episodes" : "Duration"}</span>
                  <b>{metadata[1]}</b>
                </div>
              )}
              <div>
                <span>Genres</span>
                <b>{item.genre}</b>
              </div>
            </div>
            {item.description && <p className="media-detail-description">{item.description}</p>}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <div className="media-detail-related">
            <ContentRail
              title="More Like This"
              items={related}
              variant="poster"
              viewAllPath={isSeries ? "/Series" : "/Movies"}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function MovieRoutePage() {
  return <MediaRoutePage mode="details" />;
}

export function WatchRoutePage() {
  return <MediaRoutePage mode="watch" />;
}
