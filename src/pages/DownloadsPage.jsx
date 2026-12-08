import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Download from "lucide-react/icons/download";
import WifiOff from "lucide-react/icons/wifi-off";
import { Link } from "react-router-dom";
import ContentRail from "../components/movie/ContentRail";
import { useBingeo } from "../context/BingeoContext";
import { allTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function DownloadsPage() {
  useDocumentTitle("Downloads | Bingeo");
  const { myList } = useBingeo();
  const offlineTitles = allTitles.filter((item) => Boolean(item.offlineSrc));
  const savedTitles = allTitles.filter((item) => myList.includes(item.id));
  const availableCount = String(offlineTitles.length).padStart(2, "0");

  return (
    <div className="library-page downloads-page">
      <header className="downloads-head">
        <div className="downloads-heading-copy">
          <span>OFFLINE VIEWING</span>
          <h1>My Downloads</h1>
          <p>Your offline library, collected in one place.</p>
        </div>
        <div
          className="downloads-count"
          aria-label={`${offlineTitles.length} titles available offline`}
        >
          <b>{availableCount}</b>
          <span>Available Offline</span>
        </div>
      </header>

      {offlineTitles.length > 0 ? (
        <section className="downloads-available" aria-labelledby="downloads-available-title">
          <div className="downloads-section-heading">
            <div>
              <span>READY WITHOUT A CONNECTION</span>
              <h2 id="downloads-available-title">Available Offline</h2>
            </div>
            <Download size={18} aria-hidden="true" />
          </div>
          <div className="browse-grid downloads-grid">
            {offlineTitles.map((item) => (
              <article className="download-entry" key={item.id}>
                <img
                  src={item.image}
                  alt={`${item.title} artwork`}
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <b>{item.title}</b>
                  <span>{item.meta}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="downloads-status" aria-labelledby="downloads-status-title">
          <div className="downloads-status-mark" aria-hidden="true">
            <WifiOff size={22} strokeWidth={1.6} />
          </div>
          <div className="downloads-status-copy">
            <span>OFFLINE LIBRARY</span>
            <h2 id="downloads-status-title">No Offline Titles Yet</h2>
            <p>
              Offline playback is not enabled in this preview, so there are no files to show here.
              Your saved titles stay in My List and remain easy to find while online.
            </p>
          </div>
          <span className="downloads-status-label">NOT AVAILABLE</span>
        </section>
      )}

      <section className="downloads-next-steps" aria-labelledby="downloads-next-title">
        <div className="downloads-next-copy">
          <span>KEEP YOUR PLACE</span>
          <h2 id="downloads-next-title">Save A Story For Later</h2>
          <p>
            Build a shortlist in My List. It is separate from offline downloads, so you will always
            know which titles are saved and which are available without a connection.
          </p>
        </div>
        <div className="downloads-next-actions">
          <Link className="downloads-list-link" to="/My-List">
            My List <b>{savedTitles.length}</b> <ArrowUpRight size={16} />
          </Link>
          <Link className="downloads-discover-link" to="/Discover">
            Explore Bingeo <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      {savedTitles.length > 0 && (
        <div className="downloads-saved-rail">
          <ContentRail
            title="Saved For Later"
            items={savedTitles}
            variant="poster"
            viewAllPath="/My-List"
          />
        </div>
      )}
    </div>
  );
}
