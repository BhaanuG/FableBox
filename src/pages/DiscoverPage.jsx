import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Compass from "lucide-react/icons/compass";
import { useNavigate } from "react-router-dom";
import { useBingeo } from "../context/BingeoContext";
import { allTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const collections = [
  {
    label: "Stories That Stay",
    genre: "Drama",
    imageId: 4,
    character: "Human, intimate, unforgettable",
  },
  { label: "On The Edge", genre: "Thriller", imageId: 5, character: "Pressure with nowhere to go" },
  { label: "Other Worlds", genre: "Sci-Fi", imageId: 1, character: "Beyond the familiar" },
  { label: "A Softer Story", genre: "Romance", imageId: 7, character: "Close to the heart" },
  { label: "Unexpected Laughs", genre: "Comedy", imageId: 11, character: "A change of pace" },
];

export default function DiscoverPage() {
  useDocumentTitle("Discover | Bingeo");
  const navigate = useNavigate();
  const { setQuery } = useBingeo();
  const titleById = new Map(allTitles.map((item) => [item.id, item]));
  const lead = titleById.get(6) || allTitles[0];
  const collectionCount = (genre) =>
    allTitles.filter((item) => item.genre.toLowerCase().includes(genre.toLowerCase())).length;

  const explore = (genre) => {
    setQuery(genre);
    navigate("/Search");
  };

  return (
    <div className="discover-page">
      <header className="discover-head">
        <div>
          <span>THE BINGEO SELECTION / 01</span>
          <h1>Discover</h1>
        </div>
        <p>
          Start with a feeling, then follow the story. A considered selection for the nights you
          don’t want to spend scrolling.
        </p>
      </header>

      <section className="discovery-journal" aria-labelledby="discovery-journal-title">
        <article className="discovery-lead">
          <img src={lead.image} alt="" fetchPriority="high" decoding="async" />
          <div className="discovery-lead-scrim" />
          <div className="discovery-lead-copy">
            <span>
              <Compass size={13} /> A PLACE TO BEGIN
            </span>
            <h2 id="discovery-journal-title">Secrets &amp; Shadows</h2>
            <p>Uneasy clues, hidden motives and the pleasure of not knowing what comes next.</p>
            <button onClick={() => explore("Mystery")}>
              Explore Mystery <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="discovery-lead-index" aria-hidden="true">
            01
          </div>
        </article>

        <div className="discovery-index-wrap">
          <div className="discovery-index-head">
            <span>FOLLOW ANOTHER THREAD</span>
            <span>{String(collections.length + 1).padStart(2, "0")} COLLECTIONS</span>
          </div>
          <ol className="discovery-index">
            {collections.map((collection, index) => {
              const artwork = titleById.get(collection.imageId) || lead;
              return (
                <li key={collection.label}>
                  <span className="discovery-index-number">
                    {String(index + 2).padStart(2, "0")}
                  </span>
                  <img src={artwork.image} alt="" loading="lazy" decoding="async" />
                  <button onClick={() => explore(collection.genre)}>
                    <b>{collection.label}</b>
                    <small>{collection.character}</small>
                  </button>
                  <span className="discovery-index-count">
                    {String(collectionCount(collection.genre)).padStart(2, "0")}
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </li>
              );
            })}
          </ol>
          <div className="discovery-index-foot">
            <span>Made for curious evenings</span>
            <button onClick={() => navigate("/Movies")}>
              See The Full Collection <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
