import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Check from "lucide-react/icons/check";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, mediaWatchPath } from "../../utils/mediaRoutes";

function yearOf(item) {
  return item.meta.match(/\b(?:19|20)\d{2}\b/)?.[0] || "";
}

export default function EditorialSelection({ feature, selections, title, note }) {
  const { playTitle, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const isSaved = myList.includes(feature.id);

  const showDetails = (item) =>
    navigate(mediaDetailsPath(item), { state: { from: location.pathname } });

  return (
    <section className="editorial-selection" aria-labelledby="editorial-selection-title">
      <header className="editorial-selection-head">
        <div>
          <span>THE BINGEO CUT / 01</span>
          <h2 id="editorial-selection-title">{title}</h2>
        </div>
        <p>{note}</p>
      </header>

      <div className="editorial-selection-body">
        <article className="editorial-feature">
          <button
            className="editorial-art-button"
            onClick={() => showDetails(feature)}
            aria-label={`View ${feature.title} details`}
          >
            <img src={feature.image} alt="" loading="lazy" decoding="async" />
            <span>FEATURED STORY</span>
            <ArrowUpRight size={19} aria-hidden="true" />
          </button>
          <div className="editorial-feature-copy">
            <div className="editorial-meta">
              <span>{feature.genre}</span>
              {yearOf(feature) && <span>{yearOf(feature)}</span>}
            </div>
            <h3>{feature.title}</h3>
            <div className="editorial-feature-actions">
              <button
                className="editorial-play"
                onClick={() => {
                  playTitle(feature);
                  navigate(mediaWatchPath(feature), { state: { from: location.pathname } });
                }}
              >
                <Play size={14} fill="currentColor" /> Play
              </button>
              <button
                className={`editorial-save${isSaved ? " is-saved" : ""}`}
                onClick={() => toggleList(feature.id)}
                aria-label={
                  isSaved
                    ? `Remove ${feature.title} from My List`
                    : `Add ${feature.title} to My List`
                }
                aria-pressed={isSaved}
              >
                {isSaved ? <Check size={16} /> : <Plus size={16} />}
                {isSaved ? "Saved" : "My List"}
              </button>
            </div>
          </div>
        </article>

        <ol className="editorial-sequence" aria-label={`${title} selection`}>
          {selections.map((item, index) => (
            <li key={item.id}>
              <span className="editorial-sequence-index">0{index + 2}</span>
              <button className="editorial-sequence-title" onClick={() => showDetails(item)}>
                <span>{item.title}</span>
                <small>
                  {item.genre} <i>·</i> {yearOf(item)}
                </small>
              </button>
              <button
                className="editorial-sequence-open"
                onClick={() => showDetails(item)}
                aria-label={`Explore ${item.title}`}
              >
                <ArrowUpRight size={17} />
              </button>
            </li>
          ))}
          <li className="editorial-sequence-end">
            <span>END OF SELECTION</span>
            <span aria-hidden="true">—</span>
          </li>
        </ol>
      </div>
    </section>
  );
}
