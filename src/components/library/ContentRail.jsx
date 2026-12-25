import ChevronLeft from "lucide-react/icons/chevron-left";
import ChevronRight from "lucide-react/icons/chevron-right";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ContinueWatchingCard, LandscapeCard, PosterCard, SeriesCard } from "./LibraryCard";

const cardComponents = {
  continue: ContinueWatchingCard,
  landscape: LandscapeCard,
  poster: PosterCard,
  series: SeriesCard,
};

export default function ContentRail({
  title,
  subtitle,
  items,
  variant = "landscape",
  cardVariant = variant,
  progressById,
  viewAllPath = "/Movies",
  showViewAll = true,
}) {
  const trackRef = useRef(null);
  const updateFrameRef = useRef(0);
  const trackId = useId();
  const Card = cardComponents[cardVariant] || PosterCard;
  const [railState, setRailState] = useState({
    overflows: false,
    canScrollLeft: false,
    canScrollRight: false,
  });
  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({
      left: direction * track.clientWidth * 0.78,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const updateRailState = () => {
      const overflows = track.scrollWidth > track.clientWidth + 2;
      const next = {
        overflows,
        canScrollLeft: track.scrollLeft > 2,
        canScrollRight: track.scrollLeft + track.clientWidth < track.scrollWidth - 2,
      };
      setRailState((current) =>
        current.overflows === next.overflows &&
        current.canScrollLeft === next.canScrollLeft &&
        current.canScrollRight === next.canScrollRight
          ? current
          : next,
      );
    };
    const scheduleRailUpdate = () => {
      if (updateFrameRef.current) return;
      updateFrameRef.current = window.requestAnimationFrame(() => {
        updateFrameRef.current = 0;
        updateRailState();
      });
    };
    updateRailState();
    track.addEventListener("scroll", scheduleRailUpdate, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleRailUpdate);
    observer?.observe(track);
    window.addEventListener("resize", scheduleRailUpdate, { passive: true });
    return () => {
      track.removeEventListener("scroll", scheduleRailUpdate);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleRailUpdate);
      if (updateFrameRef.current) window.cancelAnimationFrame(updateFrameRef.current);
      updateFrameRef.current = 0;
    };
  }, [items.length]);

  const handleRailKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scrollTrack(event.key === "ArrowLeft" ? -1 : 1);
  };

  return (
    <section className={`content-rail ${variant}`}>
      <div className="rail-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="rail-heading-actions">
          {showViewAll && (
            <Link className="view-all" to={viewAllPath}>
              View All <ChevronRight size={15} />
            </Link>
          )}
          {railState.overflows && (
            <div className="rail-controls" role="group" aria-label={`${title} controls`}>
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                disabled={!railState.canScrollLeft}
                aria-controls={trackId}
                aria-label={`Scroll ${title} left`}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                disabled={!railState.canScrollRight}
                aria-controls={trackId}
                aria-label={`Scroll ${title} right`}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        id={trackId}
        className="rail-track"
        ref={trackRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${title} titles`}
        tabIndex={0}
        onKeyDown={handleRailKeyDown}
      >
        {items.map((item) => (
          <Card key={item.id} item={item} progress={progressById?.[item.id]?.percent ?? null} progressInfo={progressById?.[item.id]} />
        ))}
      </div>
    </section>
  );
}
