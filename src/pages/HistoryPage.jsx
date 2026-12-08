import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Check from "lucide-react/icons/check";
import Clock3 from "lucide-react/icons/clock-3";
import Play from "lucide-react/icons/play";
import Trash2 from "lucide-react/icons/trash-2";
import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBingeo } from "../context/BingeoContext";
import { allTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { mediaDetailsPath, mediaWatchPath } from "../utils/mediaRoutes";

const formatViewedAt = (timestamp) => {
  if (!timestamp) return "Recently played";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(timestamp);
};

export default function HistoryPage() {
  useDocumentTitle("Watch History | Bingeo");
  const navigate = useNavigate();
  const location = useLocation();
  const { playTitle, watchHistory, watchProgress, removeFromHistory, clearWatchHistory } =
    useBingeo();
  const [filter, setFilter] = useState("All");
  const [confirmClear, setConfirmClear] = useState(false);

  const history = useMemo(
    () =>
      Object.entries(watchHistory)
        .map(([id, record]) => ({
          item: allTitles.find((title) => String(title.id) === id),
          record,
        }))
        .filter(({ item }) => item)
        .sort((a, b) => (b.record.lastWatchedAt || 0) - (a.record.lastWatchedAt || 0)),
    [watchHistory],
  );
  const shownHistory = history.filter(({ item, record }) => {
    const completed = record.completed;
    if (filter === "Finished") return completed;
    if (filter === "In Progress") return !completed;
    return true;
  });
  const routeState = { state: { from: location.pathname } };
  const startTitle = (item) => {
    playTitle(item);
    navigate(mediaWatchPath(item), routeState);
  };
  const isSeries = (item) => seriesTitles.some((series) => series.id === item.id);

  return (
    <div className="history-page">
      <header className="history-head">
        <div>
          <span>YOUR RECENTLY PLAYED TITLES</span>
          <h1>Watch History</h1>
          <p>Pick up where you left off, or revisit something you finished.</p>
        </div>
        <div className="history-head-count">
          <b>{String(history.length).padStart(2, "0")}</b>
          <span>Titles Played</span>
        </div>
      </header>

      {history.length > 0 && (
        <div className="history-toolbar">
          <div className="history-filters" role="group" aria-label="Filter watch history">
            {["All", "In Progress", "Finished"].map((item) => (
              <button
                key={item}
                className={filter === item ? "active" : ""}
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {item}
                <b>
                  {item === "All"
                    ? history.length
                    : history.filter(
                        ({ record }) => Boolean(record.completed) === (item === "Finished"),
                      ).length}
                </b>
              </button>
            ))}
          </div>
          {confirmClear ? (
            <div className="history-confirm" role="alert">
              <span>Clear all viewing history?</span>
              <button onClick={() => setConfirmClear(false)}>Keep It</button>
              <button
                className="history-confirm-delete"
                onClick={() => {
                  clearWatchHistory();
                  setConfirmClear(false);
                }}
              >
                Clear History
              </button>
            </div>
          ) : (
            <button className="history-clear" onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} /> Clear History
            </button>
          )}
        </div>
      )}

      {shownHistory.length ? (
        <div className="history-list">
          {shownHistory.map(({ item, record }) => {
            const progress = watchProgress[item.id];
            const percent = record.completed ? 100 : progress?.percent || record.percent || 0;
            return (
              <article className="history-entry" key={item.id}>
                <button
                  className="history-art"
                  onClick={() => navigate(mediaDetailsPath(item), routeState)}
                  aria-label={`View ${item.title} details`}
                >
                  <img src={item.image} alt="" loading="lazy" decoding="async" />
                  <span
                    className="history-progress"
                    style={{ "--progress": `${Math.min(100, percent)}%` }}
                  />
                </button>
                <div className="history-entry-copy">
                  <div className="history-entry-kicker">
                    <span>{isSeries(item) ? "SERIES" : "FILM"}</span>
                    <span>
                      {record.completed
                        ? "FINISHED"
                        : percent > 0
                          ? `${Math.round(percent)}% WATCHED`
                          : "STARTED"}
                    </span>
                  </div>
                  <h2>{item.title}</h2>
                  <p>
                    {item.genre} <i>·</i> {item.meta}
                  </p>
                  <span className="history-date">
                    <Clock3 size={13} /> Last played {formatViewedAt(record.lastWatchedAt)}
                  </span>
                </div>
                <div className="history-entry-actions">
                  <button className="history-resume" onClick={() => startTitle(item)}>
                    {record.completed ? (
                      <Check size={15} />
                    ) : (
                      <Play size={14} fill="currentColor" />
                    )}
                    {record.completed ? "Watch Again" : "Resume"}
                  </button>
                  <button
                    className="history-remove"
                    onClick={() => removeFromHistory(item.id)}
                    aria-label={`Remove ${item.title} from watch history`}
                    title="Remove from history"
                  >
                    <Trash2 size={15} />
                  </button>
                  <button
                    className="history-details"
                    onClick={() => navigate(mediaDetailsPath(item), routeState)}
                    aria-label={`More about ${item.title}`}
                  >
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : history.length ? (
        <div className="history-empty-filter">
          <h2>No {filter.toLowerCase()} titles</h2>
          <p>Choose another history filter to see more of your viewing activity.</p>
          <button onClick={() => setFilter("All")}>Show All History</button>
        </div>
      ) : (
        <div className="history-empty">
          <span>
            <Clock3 size={20} />
          </span>
          <small>YOUR VIEWING JOURNEY</small>
          <h2>Your History Starts Here</h2>
          <p>
            Titles you play will appear here, ready to revisit or continue from where you stopped.
          </p>
          <div>
            <button className="history-empty-primary" onClick={() => navigate("/Movies")}>
              Browse Movies <ArrowUpRight size={15} />
            </button>
            <button className="history-empty-secondary" onClick={() => navigate("/Series")}>
              Explore Series
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
