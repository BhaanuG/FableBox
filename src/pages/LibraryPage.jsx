import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Brand from "../components/common/Brand";
import { SavedTitleCard } from "../components/movie/MovieCard";
import { useBingeo } from "../context/BingeoContext";
import { allTitles, seriesTitles } from "../data/catalog";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function LibraryPage() {
  useDocumentTitle("My List | Bingeo");

  const navigate = useNavigate();
  const { myList } = useBingeo();
  const [activeType, setActiveType] = useState("All");
  const [sort, setSort] = useState("saved");
  const listTitles = useMemo(
    () => allTitles.filter((item) => myList.includes(item.id)),
    [myList],
  );
  const displayedTitles = useMemo(
    () =>
      listTitles
        .filter(
          (item) =>
            activeType === "All" ||
            (activeType === "Series" ? seriesTitles.includes(item) : !seriesTitles.includes(item)),
        )
        .sort((a, b) =>
          sort === "title"
            ? a.title.localeCompare(b.title)
            : myList.indexOf(b.id) - myList.indexOf(a.id),
        ),
    [listTitles, activeType, sort, myList],
  );

  return (
    <div className="library-page">
      <div className="library-head">
        <span>Private Collection</span>
        <h1>My List</h1>
        <p>Your saved films and series, all in one place.</p>
      </div>
      <div className="library-controls">
        <div className="library-tabs" role="group" aria-label="Filter saved titles">
          {["All", "Movies", "Series"].map((type) => (
            <button
              key={type}
              className={activeType === type ? "active" : ""}
              aria-pressed={activeType === type}
              onClick={() => setActiveType(type)}
            >
              {type}
              <b>
                {type === "All"
                  ? listTitles.length
                  : listTitles.filter((item) =>
                      (type === "Series" ? seriesTitles.includes(item) : !seriesTitles.includes(item)),
                    ).length}
              </b>
            </button>
          ))}
        </div>
        {displayedTitles.length > 1 && (
          <label className="library-sort">
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="saved">Recently Saved</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        )}
      </div>
      {displayedTitles.length ? (
        <div className="browse-grid saved-grid">
          {displayedTitles.map((item) => (
            <SavedTitleCard key={item.id} item={item} />
          ))}
        </div>
      ) : listTitles.length ? (
        <div className="empty-state">
          <Brand compact />
          <h2>No {activeType} In Your List</h2>
          <p>Save another title or switch the filter to see your collection.</p>
          <button className="primary-btn" onClick={() => setActiveType("All")}>
            Show All Saved Titles
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <Brand compact />
          <h2>Your List Is Waiting</h2>
          <p>Save films and series as you explore, then return to them here.</p>
          <button className="primary-btn" onClick={() => navigate("/Movies")}>
            Browse Movies
          </button>
        </div>
      )}
    </div>
  );
}
