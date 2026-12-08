import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import Plus from "lucide-react/icons/plus";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, mediaWatchPath } from "../../utils/mediaRoutes";

export default function MovieCard({ item }) {
  const { setDetail, playTitle, myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const listed = myList.includes(item.id);
  const openDetails = () => {
    setDetail(item);
    navigate(mediaDetailsPath(item), { state: { from: location.pathname } });
  };
  const play = () => {
    playTitle(item);
    navigate(mediaWatchPath(item), { state: { from: location.pathname } });
  };

  return (
    <article className="content-card">
      <div className="card-art">
        <button
          className="card-open"
          onClick={openDetails}
          aria-label={`View details for ${item.title}`}
        >
          <img
            src={item.image}
            alt=""
            loading="lazy"
            decoding="async"
            sizes="(max-width: 680px) 78vw, (max-width: 950px) 32vw, 22vw"
            onError={(event) => {
              event.currentTarget.hidden = true;
              event.currentTarget.closest(".card-art")?.classList.add("artwork-missing");
            }}
          />
          <span className="card-shade" />
        </button>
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
              aria-label={`Play ${item.title}`}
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
              onClick={() => toggleList(item.id)}
              aria-label={
                listed ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`
              }
              aria-pressed={listed}
            >
              {listed ? <Check size={16} /> : <Plus size={16} />}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
