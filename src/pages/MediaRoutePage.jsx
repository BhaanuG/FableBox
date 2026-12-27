import ArrowLeft from "lucide-react/icons/arrow-left";
import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ContentRail from "../components/library/ContentRail";
import DownloadButton from "../components/library/DownloadButton";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getMediaBySlug, startWatch } from "../utils/mediaRoutes";
import { normalizeSeriesEpisodes } from "../utils/seriesEpisodes";

export default function MediaRoutePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [selectedSeason, setSelectedSeason] = useState(null);
  const { ownerId, setPlaying, showToast, myList, toggleList, watchProgress, allTitles, catalogLoading } = useBingeo();
  const item = getMediaBySlug(slug || "", allTitles);
  const episodes = item?.type === "Series" ? normalizeSeriesEpisodes(item.episodes) : [];
  const episodeCount = item?.episodeCount ?? episodes.length;
  const seasons = [...new Set(episodes.map((episode) => episode.season))];
  const activeSeason = seasons.includes(selectedSeason) ? selectedSeason : seasons[0];
  const visibleEpisodes = episodes.filter((episode) => episode.season === activeSeason);
  const savedEpisode = watchProgress[item?.id]?.episodeKey;
  const requestedEpisode = searchParams.has("season") && searchParams.has("episode")
    ? episodes.find((episode) => episode.season === Number(searchParams.get("season")) && episode.number === Number(searchParams.get("episode")))
    : episodes.find((episode) => `${episode.season}:${episode.number}` === savedEpisode) || episodes[0];

  useDocumentTitle(item ? `${item.title} | Fable Box` : "Movie Not Found | Fable Box");

  useEffect(() => {
    if (catalogLoading) return;
    if (!item) {
      navigate("/Movies", { replace: true });
      return;
    }

    setPlaying(null);
  }, [item?.id, catalogLoading, navigate, setPlaying]);

  if (!item) return null;

  const metadata = item.meta.split("•").map((part) => part.trim());
  const isSeries = item.type === "Series";
  const listed = myList.includes(item.id);
  const progress = watchProgress[item.id];
  const canResume = progress?.percent > 0 && (!isSeries || `${requestedEpisode?.season}:${requestedEpisode?.number}` === progress.episodeKey);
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
              src={item.portraitImage || item.image}
              alt={`${item.title} artwork`}
              fetchPriority="high"
              decoding="async"
            />
          </figure>

          <div className="media-detail-copy">
            <h1 id="media-detail-title">{item.title}</h1>
            <div className="media-detail-actions">
              <button
                className="primary-btn"
                onClick={() => {
                  startWatch(requestedEpisode ? { ...item, episode: requestedEpisode } : item, navigate, location.pathname, showToast, ownerId);
                }}
              >
                <Play size={18} fill="currentColor" />
                {canResume ? "Resume Watching" : "Play Now"}
              </button>
              <button
                className={`media-detail-save${listed ? " is-saved" : ""}`}
                onClick={() => toggleList(item.id)}
                aria-pressed={listed}
              >
                {listed ? <Check size={17} /> : <Plus size={17} />}
                {listed ? "In My List" : "Add To My List"}
              </button>
              <DownloadButton item={item} className="media-detail-save overview-download" label />
            </div>

            <div className="media-detail-rule" />
            <div className="media-detail-information">
            <div className="media-detail-facts">
              <div>
                <span>Format</span>
                <b>{isSeries ? "Series" : "Film"}</b>
              </div>
              {isSeries && episodes.length > 0 && (
                <div>
                  <span>Seasons</span>
                  <b>{seasons.length}</b>
                </div>
              )}
              {metadata[0] && (
                <div>
                  <span>Year</span>
                  <b>{metadata[0]}</b>
                </div>
              )}
              {!isSeries && metadata[1] && (
                <div>
                  <span>Duration</span>
                  <b>{metadata[1]}</b>
                </div>
              )}
            </div>
            {item.description && <p className="media-detail-description">{item.description}</p>}
            </div>
          </div>
        </section>

        {isSeries && episodes.length > 0 && <section className="media-episodes" aria-labelledby="media-episodes-title">
          <div className="media-episodes-head"><h2 id="media-episodes-title">Episodes</h2><span>{episodeCount} episodes</span></div>
          <div className="media-season-tabs" role="group" aria-label="Choose season">{seasons.map((number) => <button key={number} type="button" className={activeSeason === number ? "active" : ""} aria-pressed={activeSeason === number} onClick={() => setSelectedSeason(number)}>Season {number}</button>)}</div>
          {visibleEpisodes.map((episode) => <div className="media-episode-row" key={`${episode.season}:${episode.number}`}><button type="button" className="media-episode" onClick={() => {
            startWatch({ ...item, episode }, navigate, location.pathname, showToast, ownerId);
          }}>
            <span className="media-episode-thumbnail"><img src={episode.image || item.image} alt="" loading="lazy" /><span className="media-episode-play"><Play size={19} fill="currentColor" aria-hidden="true" /></span></span>
            <span className="media-episode-copy"><small>Episode {episode.number}</small><b>{episode.title}</b></span>
          </button><DownloadButton item={item} episode={episode} className="media-detail-save media-episode-download" label /></div>)}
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
  return <MediaRoutePage />;
}

export function WatchRoutePage() {
  const { code } = useParams();
  const location = useLocation();
  const { ownerId, allTitles, catalogLoading, playTitle, setPlaying } = useBingeo();
  const redeemed = useRef(null);
  const [error, setError] = useState("");
  const preload = location.state?.playback;
  const offlinePlayback = location.state?.offline;
  useDocumentTitle("Watching | Fable Box");
  useEffect(() => {
    if (code === "offline") {
      if (offlinePlayback?.localPlaybackSource && ownerId && offlinePlayback.ownerId === ownerId && redeemed.current !== offlinePlayback.localPlaybackSource) {
        redeemed.current = offlinePlayback.localPlaybackSource;
        playTitle(offlinePlayback);
      }
      return;
    }
    if (catalogLoading || redeemed.current === code) return;
    redeemed.current = code;
    setPlaying(null);
    if (preload?.code === code && preload.videoSrc) {
      const item = allTitles.find((entry) => entry.id === preload.id);
      if (!item) { setError("This title is no longer available."); return; }
      playTitle({ ...item, episode: preload.episode, playbackSource: preload.videoSrc });
      return;
    }
    fetch(`/api/watch-tickets/${encodeURIComponent(code)}`, { method: "POST" })
      .then((response) => { if (!response.ok) throw new Error("This watch link expired or was already used."); return response.json(); })
      .then((data) => {
        const item = allTitles.find((entry) => entry.id === data.id);
        if (!item) throw new Error("This title is no longer available.");
        playTitle({ ...item, episode: data.episode, playbackSource: data.videoSrc });
      })
      .catch((cause) => setError(cause.message));
  }, [code, preload, offlinePlayback, ownerId, catalogLoading, allTitles, playTitle, setPlaying]);
  return error ? <main className="media-detail-page"><div className="media-detail-shell"><h1>Playback unavailable</h1><p>{error}</p><a href="/Home">Back to Home</a></div></main> : null;
}
