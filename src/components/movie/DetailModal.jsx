import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import X from "lucide-react/icons/x";
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { allTitles } from "../../data/catalog";
import { mediaWatchPath } from "../../utils/mediaRoutes";
import { LandscapeCard } from "./MovieCard";

export default function DetailModal() {
  const { detail, setDetail, playTitle, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const closeButton = useRef(null);

  useEffect(() => {
    if (!detail) return undefined;
    const previousFocus = document.activeElement;
    closeButton.current?.focus();
    const onKeyDown = (event) => {
      if (event.key !== "Tab") return;
      const dialog = closeButton.current?.closest('[role="dialog"]');
      const focusable = dialog
        ? [
            ...dialog.querySelectorAll(
              'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])',
            ),
          ]
        : [];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus))
        previousFocus.focus();
    };
  }, [detail]);

  if (!detail) return null;
  const listed = myList.includes(detail.id);
  const metadata = detail.meta.split("•").map((item) => item.trim());
  const isSeries = metadata.some((item) => /episodes?|seasons?/i.test(item));
  const facts = [
    ["Year", metadata[0]],
    [isSeries ? "Series" : "Runtime", metadata[1]],
    ["Genres", detail.genre],
  ].filter(([, value]) => Boolean(value));
  const matchingGenres = detail.genre.toLowerCase().split(/\s+/);
  const relatedTitles = allTitles
    .filter(
      (item) =>
        item.id !== detail.id &&
        item.genre
          .toLowerCase()
          .split(/\s+/)
          .some((genre) => matchingGenres.includes(genre)),
    )
    .slice(0, 4);
  const close = () => {
    setDetail(null);
    navigate(location.state?.from || "/Movies", { replace: true });
  };
  const play = () => {
    const returnPath = location.state?.from || "/Movies";
    playTitle(detail);
    navigate(mediaWatchPath(detail), { replace: true, state: { from: returnPath } });
  };

  return (
    <div
      className="modal-layer"
      role="dialog"
      aria-modal="true"
      aria-label={`${detail.title} details`}
    >
      <div className="detail-modal">
        <div className="detail-art" style={{ backgroundImage: `url(${detail.image})` }}>
          <button
            type="button"
            ref={closeButton}
            className="detail-close"
            onClick={close}
            aria-label="Close title details"
            title="Close preview"
          >
            <X size={19} strokeWidth={2} />
          </button>
          <div className="detail-overlay" />
          <div className="detail-title">
            <span>BINGEO COLLECTION</span>
            <h2>{detail.title}</h2>
          </div>
        </div>
        <div className="detail-body">
          <div className="detail-actions">
            <button className="primary-btn" onClick={play}>
              <Play size={19} fill="currentColor" /> Play Now
            </button>
            <button
              className="round-action"
              onClick={() => toggleList(detail.id)}
              aria-label={
                listed ? `Remove ${detail.title} from My List` : `Add ${detail.title} to My List`
              }
              aria-pressed={listed}
            >
              {listed ? <Check /> : <Plus />}
            </button>
          </div>
          <div className="detail-grid">
            {detail.description && (
              <div className="detail-overview">
                <h3>Overview</h3>
                <p>{detail.description}</p>
              </div>
            )}
            <dl className="detail-facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {relatedTitles.length > 0 && (
            <section className="detail-related" aria-labelledby="detail-related-title">
              <h3 id="detail-related-title">More Like This</h3>
              <div className="detail-related-grid">
                {relatedTitles.map((item) => (
                  <LandscapeCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
