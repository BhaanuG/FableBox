import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { allTitles } from "../data/catalog";

const BingeoContext = createContext(null);
const LIST_KEY = "bingeo-my-list";
const PROGRESS_KEY = "bingeo-watch-progress";

function readSavedTitles() {
  try {
    const saved = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function readWatchProgress() {
  try {
    const progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    return progress && typeof progress === "object" && !Array.isArray(progress) ? progress : {};
  } catch {
    return {};
  }
}

export function BingeoProvider({ children }) {
  const [detail, setDetail] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [myList, setMyList] = useState(readSavedTitles);
  const [watchProgress, setWatchProgress] = useState(readWatchProgress);
  const [query, setQuery] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(LIST_KEY, JSON.stringify(myList));
    } catch {}
  }, [myList]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(watchProgress));
    } catch {}
  }, [watchProgress]);

  const searchResults = useMemo(
    () =>
      allTitles.filter((item) =>
        `${item.title} ${item.genre} ${item.meta}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [query],
  );

  useEffect(() => {
    document.body.style.overflow = playing || detail ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [playing, detail]);

  const toggleList = (id) => {
    setMyList((current) =>
      current.includes(id) ? current.filter((itemId) => itemId !== id) : [...current, id],
    );
  };

  const playTitle = (item) => {
    setDetail(null);
    setPlaying(item);
  };

  const updateWatchProgress = (id, currentTime, duration) => {
    setWatchProgress((current) => {
      if (!duration || currentTime >= duration * 0.96) {
        if (!(id in current)) return current;
        const next = { ...current };
        delete next[id];
        return next;
      }
      if (currentTime <= 0) return current;
      const percent = Math.min(95, Math.round((currentTime / duration) * 100));
      const previous = current[id];
      if (previous && Math.abs(previous.percent - percent) < 1) return current;
      return { ...current, [id]: { currentTime, duration, percent, updatedAt: Date.now() } };
    });
  };

  return (
    <BingeoContext.Provider
      value={{
        detail,
        setDetail,
        playing,
        setPlaying,
        myList,
        toggleList,
        watchProgress,
        updateWatchProgress,
        query,
        setQuery,
        searchResults,
        playTitle,
      }}
    >
      {children}
    </BingeoContext.Provider>
  );
}

export function useBingeo() {
  const context = useContext(BingeoContext);
  if (!context) throw new Error("useBingeo must be used inside BingeoProvider");
  return context;
}
