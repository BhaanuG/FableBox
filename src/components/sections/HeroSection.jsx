import Info from "lucide-react/icons/info";
import Play from "lucide-react/icons/play";
import { useLocation, useNavigate } from "react-router-dom";
import { heroTitle } from "../../data/catalog";
import { useBingeo } from "../../context/BingeoContext";
import { mediaDetailsPath, mediaWatchPath } from "../../utils/mediaRoutes";

export default function HeroSection() {
  const { playTitle, setDetail } = useBingeo();
  const navigate = useNavigate();
  const location = useLocation();
  const metadata = heroTitle.meta.split("•").map((item) => item.trim());
  return (
    <section className="hero">
      <img
        className="hero-backdrop"
        src={heroTitle.image}
        alt="A detective overlooking a harbor at night"
        fetchPriority="high"
        decoding="async"
      />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="original-label">
          <i /> Bingeo Spotlight
        </div>
        <h1>{heroTitle.title}</h1>
        <div className="hero-meta">
          {metadata.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <p className="hero-description">{heroTitle.description}</p>
        <div className="hero-tags">
          {heroTitle.genre.split(" ").map((genre) => (
            <span key={genre}>{genre}</span>
          ))}
        </div>
        <div className="hero-actions">
          <button
            className="primary-btn"
            onClick={() => {
              playTitle(heroTitle);
              navigate(mediaWatchPath(heroTitle), { state: { from: location.pathname } });
            }}
          >
            <Play size={19} fill="currentColor" /> Play Now
          </button>
          <button
            className="secondary-btn"
            onClick={() => {
              setDetail(heroTitle);
              navigate(mediaDetailsPath(heroTitle), { state: { from: location.pathname } });
            }}
          >
            <Info size={18} /> Details
          </button>
        </div>
      </div>
    </section>
  );
}
