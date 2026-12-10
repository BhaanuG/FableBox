import ArrowLeft from "lucide-react/icons/arrow-left";
import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useEffect } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ContentRail from "../components/movie/ContentRail";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getMediaBySlug, mediaWatchPath } from "../utils/mediaRoutes";

export default function MediaRoutePage({ mode }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { playTitle, setPlaying, myList, toggleList, watchProgress, allTitles, catalogLoading } = useBingeo();
  const item = getMediaBySlug(slug || "", allTitles);
  const episodes = item?.type === "Series" ? [...(item.episodes || [])].sort((a, b) => a.season - b.season || a.number - b.number) : [];
  const savedEpisode = watchProgress[item?.id]?.episodeKey;
  const requestedEpisode = searchParams.has("season") && searchParams.has("episode")
    ? episodes.find((episode) => episode.season === Number(searchParams.get("season")) && episode.number === Number(searchParams.get("episode")))
    : episodes.find((episode) => `${episode.season}:${episode.number}` === savedEpisode) || episodes[0];

  useDocumentTitle(item ? `${item.title} | Bingeo` : "Movie Not Found | Bingeo");

  useEffect(() => {
    if (catalogLoading) return;
    if (!item) {
      navigate("/Movies", { replace: true });
      return;
    }

    if (mode === "watch") setPlaying(requestedEpisode ? { ...item, episode: requestedEpisode } : item);
    else setPlaying(null);
  }, [item?.id, requestedEpisode?.season, requestedEpisode?.number, catalogLoading, mode, navigate, setPlaying]);

  if (mode === "watch" || !item) return null;

  const metadata = item.meta.split("•").map((part) => part.trim());
  const isSeries = item.type === "Series";
  const listed = myList.includes(item.id);
  const progress = watchProgress[item.id];
  const related = allTitles
    .filter(
      (candidate) =>
        candidate.id !== item.id && candidate.type === item.type,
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
            </div>
            <div className="media-detail-actions">
              <button
                className="primary-btn"
                onClick={() => {
                  playTitle(requestedEpisode ? { ...item, episode: requestedEpisode } : item);
                  navigate(mediaWatchPath(item, requestedEpisode), { state: { from: location.pathname } });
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
              {(isSeries ? episodes.length > 0 : metadata[1]) && (
                <div>
                  <span>{isSeries ? "Episodes" : "Duration"}</span>
                  <b>{isSeries ? episodes.length : metadata[1]}</b>
                </div>
              )}
            </div>
            {item.description && <p className="media-detail-description">{item.description}</p>}
            </div>
          </div>
        </section>

        {isSeries && episodes.length > 0 && <section className="media-episodes" aria-labelledby="media-episodes-title">
          <div className="media-episodes-head"><h2 id="media-episodes-title">Episodes</h2><span>{episodes.length} episodes</span></div>
          {episodes.map((episode) => <button type="button" key={`${episode.season}:${episode.number}`} className="media-episode" onClick={() => {
            playTitle({ ...item, episode });
            navigate(mediaWatchPath(item, episode), { state: { from: location.pathname } });
          }}>
            <img src={episode.image || item.image} alt="" loading="lazy" />
            <span className="media-episode-copy"><small>Season {episode.season} · Episode {episode.number}</small><b>{episode.title}</b>{episode.description && <span>{episode.description}</span>}</span>
            <Play size={20} aria-hidden="true" />
          </button>)}
        </section>}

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
