import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import Share2 from "lucide-react/icons/share-2";
import X from "lucide-react/icons/x";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, startWatch } from "../../utils/mediaRoutes";
import DownloadButton from "./DownloadButton";

export default function OverviewModal() {
  const {
    overviewItem,
    openOverview,
    closeOverview,
    myList,
    toggleList,
    watchProgress,
    showToast,
    allTitles,
  } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const dialogRef = useRef(null);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [selectedEpisodeKey, setSelectedEpisodeKey] = useState(null);

  useEffect(() => {
    setSelectedSeason(null);
    setSelectedEpisodeKey(null);
  }, [overviewItem?.id]);

  useEffect(() => {
    if (!overviewItem) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeOverview();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [overviewItem, closeOverview]);

  useEffect(() => {
    if (overviewItem && dialogRef.current) {
      dialogRef.current.scrollTop = 0;
    }
  }, [overviewItem]);

  if (!overviewItem) return null;

  const metadata = overviewItem.meta.split("•").map((part) => part.trim());
  const isSeries = overviewItem.type === "Series";
  const listed = myList.includes(overviewItem.id);
  const progress = watchProgress[overviewItem.id];
  const episodes = isSeries ? [...(overviewItem.episodes || [])].sort((a, b) => a.season - b.season || a.number - b.number) : [];
  const seasons = [...new Set(episodes.map((episode) => episode.season))];
  const savedEpisode = episodes.find((episode) => `${episode.season}:${episode.number}` === progress?.episodeKey);
  const activeSeason = seasons.includes(selectedSeason) ? selectedSeason : savedEpisode?.season || seasons[0];
  const visibleEpisodes = episodes.filter((episode) => episode.season === activeSeason);
  const chosenEpisode = visibleEpisodes.find((episode) => `${episode.season}:${episode.number}` === selectedEpisodeKey)
    || visibleEpisodes.find((episode) => `${episode.season}:${episode.number}` === progress?.episodeKey)
    || visibleEpisodes[0];
  const resumesSavedEpisode = chosenEpisode && `${chosenEpisode.season}:${chosenEpisode.number}` === progress?.episodeKey;
  const related = allTitles
    .filter(
      (candidate) =>
        candidate.id !== overviewItem.id && candidate.type === overviewItem.type,
    )
    .slice(0, 6);

  const handlePlay = () => {
    const target = chosenEpisode ? { ...overviewItem, episode: chosenEpisode } : overviewItem;
    closeOverview();
    startWatch(target, navigate, location.pathname, showToast);
  };

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="overview-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeOverview();
      }}
    >
      <div
        ref={dialogRef}
        className="overview-dialog relative max-h-[92vh] w-full max-w-[920px] overflow-y-auto rounded-2xl border border-white/10 bg-[#141414] text-white shadow-2xl"
      >
        <button
          type="button"
          onClick={closeOverview}
          aria-label="Close overview"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white ring-1 ring-white/20 transition hover:bg-black hover:scale-105"
        >
          <X size={20} />
        </button>

        {/* Hero Banner */}
        <div className="relative h-[320px] w-full overflow-hidden sm:h-[420px]">
          <picture className="block h-full w-full">
          {overviewItem.portraitImage && <source media="(max-width: 680px)" srcSet={overviewItem.portraitImage} />}
          <img
            src={overviewItem.image}
            alt={`${overviewItem.title} backdrop`}
            className="h-full w-full object-cover object-center"
          />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/55 to-black/25" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">

            <h1
              id="overview-modal-title"
              className="font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl"
            >
              {overviewItem.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" className="primary-btn" onClick={handlePlay}>
                <Play size={18} fill="currentColor" />
                {progress?.percent > 0 && resumesSavedEpisode ? "Resume Watching" : "Play Now"}
              </button>
              <button
                type="button"
                className={`media-detail-save${listed ? " is-saved" : ""}`}
                onClick={() => toggleList(overviewItem.id)}
                aria-label={listed ? `Remove ${overviewItem.title} from My List` : `Add ${overviewItem.title} to My List`}
                aria-pressed={listed}
              >
                {listed ? <Check size={17} /> : <Plus size={17} />}
                <span>{listed ? "In My List" : "Add To My List"}</span>
              </button>
              <DownloadButton item={overviewItem} className="media-detail-save" label />
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                aria-label={`Share ${overviewItem.title}`}
                onClick={() => {
                  const url = `${window.location.origin}${mediaDetailsPath(overviewItem)}`;
                  navigator.clipboard?.writeText(url);
                  showToast(`Copied link to "${overviewItem.title}"`);
                }}
              >
                <Share2 size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Full Overview Body */}
        <div className="space-y-8 p-6 pt-2 sm:p-8 sm:pt-3">
          <div className="grid gap-6 md:grid-cols-[1.6fr_1fr]">
            <div>
              <p className="max-w-xl text-base leading-relaxed text-white/85">
                {overviewItem.description || "Description coming soon."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <div>
                <span className="block text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                  Format
                </span>
                <b className="mt-0.5 block font-medium text-white">
                  {isSeries ? "Series" : "Film"}
                </b>
              </div>
              {metadata[0] && (
                <div>
                  <span className="block text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                    Release
                  </span>
                  <b className="mt-0.5 block font-medium text-white">{metadata[0]}</b>
                </div>
              )}
              {(isSeries ? overviewItem.episodes?.length : metadata[1]) && (
                <div>
                  <span className="block text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                    {isSeries ? "Seasons" : "Duration"}
                  </span>
                  <b className="mt-0.5 block font-medium text-white">{isSeries ? new Set(overviewItem.episodes.map((episode) => episode.season)).size : metadata[1]}</b>
                </div>
              )}
            </div>
          </div>

          {isSeries && episodes.length > 0 && <section className="media-episodes !my-0" aria-labelledby="overview-episodes-title">
            <div className="media-episodes-head"><h2 id="overview-episodes-title">Seasons &amp; Episodes</h2><span>{episodes.length} episodes</span></div>
            <div className="media-season-tabs" role="group" aria-label="Choose season">{seasons.map((number) => <button key={number} type="button" className={activeSeason === number ? "active" : ""} aria-pressed={activeSeason === number} onClick={() => { setSelectedSeason(number); setSelectedEpisodeKey(null); }}>Season {number}</button>)}</div>
            {chosenEpisode && <p className="overview-start-choice" aria-live="polite">Play Now starts with Season {chosenEpisode.season}, Episode {chosenEpisode.number}: {chosenEpisode.title}</p>}
            {visibleEpisodes.map((episode) => {
              const key = `${episode.season}:${episode.number}`;
              return <button type="button" className="media-episode" key={key} aria-pressed={chosenEpisode === episode} onClick={() => setSelectedEpisodeKey(key)}>
                <img src={episode.image || overviewItem.image} alt="" loading="lazy" />
                <span className="media-episode-copy"><small>Episode {episode.number}</small><b>{episode.title}</b></span>
                <Play size={20} aria-hidden="true" />
              </button>;
            })}
          </section>}


          {related.length > 0 && (
            <div className="border-t border-white/10 pt-6">
              <h2 className="mb-4 text-lg font-semibold text-white">More Like This</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {related.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openOverview(item)}
                    className="group overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] text-left transition hover:border-white/25 hover:bg-white/[0.06]"
                  >
                    <div className="aspect-video w-full overflow-hidden bg-black/40">
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <div className="truncate text-sm font-semibold text-white">{item.title}</div>
                      <div className="mt-0.5 truncate text-xs text-white/55">{item.meta}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
