import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import Plus from "lucide-react/icons/plus";
import { useLocation, useNavigate } from "react-router-dom";
import { seriesTitles } from "../../data/catalog";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath } from "../../utils/mediaRoutes";

export default function SpotlightSection() {
  const { myList, toggleList } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const item = seriesTitles[0];
  const listed = myList.includes(item.id);
  return (
    <section className="feature-banner">
      <div className="feature-image" style={{ backgroundImage: `url(${item.image})` }} />
      <div className="feature-copy">
        <span>SERIES SPOTLIGHT</span>
        <h2>{item.title}</h2>
        <div className="feature-meta">
          <span>{item.meta}</span>
        </div>
        <p>{item.genre}</p>
        <div className="feature-actions">
          <button
            className="primary-btn"
            onClick={() => navigate(mediaDetailsPath(item), { state: { from: location.pathname } })}
          >
            <Info size={17} /> View Details
          </button>
          <button
            className="icon-circle"
            aria-label={
              listed ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`
            }
            aria-pressed={listed}
            onClick={() => toggleList(item.id)}
          >
            {listed ? <Check size={19} /> : <Plus size={19} />}
          </button>
        </div>
      </div>
    </section>
  );
}
