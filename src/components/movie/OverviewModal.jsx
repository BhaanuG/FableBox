import Check from "lucide-react/icons/check";
import ChevronLeft from "lucide-react/icons/chevron-left";
import ChevronRight from "lucide-react/icons/chevron-right";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import Share2 from "lucide-react/icons/share-2";
import X from "lucide-react/icons/x";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { allTitles } from "../../data/catalog";
import { mediaDetailsPath, mediaWatchPath } from "../../utils/mediaRoutes";

export default function OverviewModal() {
  const {
    overviewItem,
    openOverview,
    closeOverview,
    playTitle,
    myList,
    toggleList,
    watchProgress,
    showToast,
  } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const dialogRef = useRef(null);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);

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
      setSelectedSeason(1);
      setSelectedEpisode(1);
    }
  }, [overviewItem]);

  if (!overviewItem) return null;

  const metadata = overviewItem.meta.split("•").map((part) => part.trim());
  const isSeries = /episodes?|seasons?/i.test(overviewItem.meta);
  const listed = myList.includes(overviewItem.id);
  const progress = watchProgress[overviewItem.id];
  const related = allTitles
    .filter(
      (candidate) =>
        candidate.id !== overviewItem.id &&
        candidate.genre
          .toLowerCase()
          .split(/\s+/)
          .some((genre) => overviewItem.genre.toLowerCase().split(/\s+/).includes(genre)),
    )
    .slice(0, 6);

  const seasonCountMatch = overviewItem.meta.match(/(\d+)\s*seasons?/i);
  const seasonCount = isSeries ? Math.max(1, Number(seasonCountMatch?.[1] || 1)) : 0;
  const episodeCountMatch = overviewItem.meta.match(/(\d+)\s*episodes?/i);
  const episodeCount = isSeries ? Math.max(1, Number(episodeCountMatch?.[1] || 8)) : 0;
  const episodes = isSeries
    ? Array.from({ length: episodeCount }, (_, index) => ({
        number: index + 1,
        title: `S${selectedSeason} E${index + 1} · Chapter ${index + 1}`,
        duration: `${40 + ((index * 7 + selectedSeason * 3) % 16)}m`,
        summary: `Season ${selectedSeason}, Episode ${index + 1} of ${overviewItem.title}.`,
      }))
    : [];

  const handlePlay = () => {
    const target = overviewItem;
    closeOverview();
    playTitle(target);
    navigate(mediaWatchPath(target), { state: { from: location.pathname } });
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
          <img
            src={overviewItem.image}
            alt={`${overviewItem.title} backdrop`}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/55 to-black/25" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <div className="mb-2 flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-amber-400/90 uppercase">
              <span>{isSeries ? "SERIES" : "FEATURE FILM"}</span>
              <span className="text-white/30">•</span>
              <span className="text-white/60">BINGEO COLLECTION</span>
            </div>

            <h1
              id="overview-modal-title"
              className="font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl"
            >
              {overviewItem.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" className="primary-btn" onClick={handlePlay}>
                <Play size={18} fill="currentColor" />
                {progress?.percent > 0 ? "Resume Watching" : "Play Now"}
              </button>
              <button
                type="button"
                className={`media-detail-save${listed ? " is-saved" : ""}`}
                onClick={() => toggleList(overviewItem.id)}
                aria-pressed={listed}
              >
                {listed ? <Check size={17} /> : <Plus size={17} />}
                {listed ? "In My List" : "Add To My List"}
              </button>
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
                {overviewItem.description || `${overviewItem.title} is a ${overviewItem.genre.toLowerCase()} ${isSeries ? "series" : "film"}.`}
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
              {metadata[1] && (
                <div>
                  <span className="block text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                    {isSeries ? "Episodes" : "Duration"}
                  </span>
                  <b className="mt-0.5 block font-medium text-white">{metadata[1]}</b>
                </div>
              )}
              <div>
                <span className="block text-[11px] font-semibold tracking-wider text-white/45 uppercase">
                  Genres
                </span>
                <b className="mt-0.5 block font-medium text-white">{overviewItem.genre}</b>
              </div>
            </div>
          </div>

          {isSeries && episodes.length > 0 && (
            <div className="border-t border-white/10 pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">Episodes</h2>
                  <p className="text-xs text-white/55">
                    {seasonCount} {seasonCount === 1 ? "Season" : "Seasons"} • {episodeCount}{" "}
                    {episodeCount === 1 ? "Episode" : "Episodes"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {seasonCount > 1 && (
                    <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
                      {Array.from({ length: seasonCount }, (_, i) => i + 1).map((season) => (
                        <button
                          key={season}
                          type="button"
                          onClick={() => {
                            setSelectedSeason(season);
                            setSelectedEpisode(1);
                          }}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                            selectedSeason === season
                              ? "bg-white text-black"
                              : "text-white/70 hover:text-white"
                          }`}
                        >
                          Season {season}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={selectedEpisode <= 1}
                      onClick={() => setSelectedEpisode((ep) => Math.max(1, ep - 1))}
                      className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={14} /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={selectedEpisode >= episodeCount}
                      onClick={() => setSelectedEpisode((ep) => Math.min(episodeCount, ep + 1))}
                      className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
                {episodes.map((ep) => {
                  const isSelected = ep.number === selectedEpisode;
                  return (
                    <button
                      key={ep.number}
                      type="button"
                      onClick={() => {
                        setSelectedEpisode(ep.number);
                        handlePlay();
                      }}
                      className={`group flex w-full items-center gap-4 px-4 py-3.5 text-left transition ${
                        isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"
                      }`}
                    >
                      <span
                        className={`w-6 text-center text-sm font-semibold ${
                          isSelected ? "text-amber-400" : "text-white/45 group-hover:text-white"
                        }`}
                      >
                        {ep.number}
                      </span>
                      <div className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-black/50 ring-1 ring-white/10">
                        <Play
                          size={14}
                          fill="currentColor"
                          className="text-white/70 transition group-hover:scale-110 group-hover:text-white"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">{ep.title}</div>
                        <div className="truncate text-xs text-white/50">{ep.summary}</div>
                      </div>
                      <span className="text-xs text-white/45">{ep.duration}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
