import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Brand from "../components/common/Brand";
import { SavedTitleCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function LibraryPage() {
  useDocumentTitle("My List | Fable Box");
  const navigate = useNavigate();
  const { myList, allTitles, catalogLoading } = useBingeo();
  const [activeType, setActiveType] = useState("All");
  const savedIds = useMemo(() => new Set(myList.map(Number)), [myList]);
  const listTitles = useMemo(() => allTitles.filter((item) => savedIds.has(Number(item.id))), [allTitles, savedIds]);
  const displayedTitles = useMemo(() => listTitles.filter((item) =>
    activeType === "All" || (activeType === "Series" ? item.type === "Series" : item.type === "Movie")
  ), [listTitles, activeType]);

  return (
    <div className="library-page my-list-page">
      <header className="my-list-head">
        <div className="library-head">
          <span>YOUR COLLECTION</span>
          <h1>My List</h1>
          <p>Everything you’ve saved, ready when you are.</p>
        </div>
        <div className="my-list-count"><b>{String(listTitles.length).padStart(2, "0")}</b><span>Saved titles</span></div>
      </header>
      <div className="my-list-tools">
        <div className="library-tabs" role="group" aria-label="Filter saved titles">
          {[["All", listTitles.length], ["Movies", listTitles.filter((item) => item.type === "Movie").length], ["Series", listTitles.filter((item) => item.type === "Series").length]].map(([type, count]) => (
            <button key={type} className={activeType === type ? "active" : ""} aria-pressed={activeType === type} onClick={() => setActiveType(type)}>
              {type}<b>{count}</b>
            </button>
          ))}
        </div>
      </div>
      {catalogLoading ? (
        <div className="my-list-empty"><p>Loading your collection…</p></div>
      ) : displayedTitles.length ? (
        <div className="browse-grid saved-grid">
          {displayedTitles.map((item) => <SavedTitleCard key={item.id} item={item} />)}
        </div>
      ) : listTitles.length ? (
        <div className="my-list-empty"><h2>No {activeType.toLowerCase()} saved yet</h2><p>Choose another title type or save something from the catalog.</p></div>
      ) : (
        <div className="empty-state my-list-empty">
          <Brand compact />
          <h2>Your List Is Waiting</h2>
          <p>Save films and series as you explore, then return to them here.</p>
          <button className="primary-btn" onClick={() => navigate("/Movies")}>Browse Movies</button>
        </div>
      )}
    </div>
  );
}
