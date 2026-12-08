import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { allTitles } from "../data/catalog";
import { mediaDetailsPath } from "../utils/mediaRoutes";

const BingeoContext = createContext(null);
const LIST_KEY = "bingeo-my-list";
const PROGRESS_KEY = "bingeo-watch-progress";
const HISTORY_KEY = "bingeo-watch-history";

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

function readWatchHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
    return history && typeof history === "object" && !Array.isArray(history) ? history : {};
  } catch {
    return {};
  }
}

export function BingeoProvider({ children }) {
  const [playing, setPlaying] = useState(null);
  const [overviewItem, setOverviewItem] = useState(null);
  const overviewReturnUrlRef = useRef(null);
  const [myList, setMyList] = useState(readSavedTitles);
  const [watchProgress, setWatchProgress] = useState(readWatchProgress);
  const [watchHistory, setWatchHistory] = useState(readWatchHistory);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState(null);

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

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(watchHistory));
    } catch {}
  }, [watchHistory]);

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
    document.body.style.overflow = playing || overviewItem ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [playing, overviewItem]);

  const showToast = (message) => {
    setToast({ id: Date.now(), message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const toggleList = (id) => {
    setMyList((current) => {
      const exists = current.includes(id);
      const item = allTitles.find((t) => t.id === id);
      if (item) {
        showToast(exists ? `Removed "${item.title}" from My List` : `Added "${item.title}" to My List`);
      }
      return exists ? current.filter((itemId) => itemId !== id) : [...current, id];
    });
  };

  const openOverview = (item) => {
    if (!overviewItem) {
      overviewReturnUrlRef.current = `${window.location.pathname}${window.location.search}`;
    }
    setOverviewItem(item);
    const nextUrl = mediaDetailsPath(item);
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({ overview: true }, "", nextUrl);
    }
  };

  const closeOverview = () => {
    setOverviewItem(null);
    if (overviewReturnUrlRef.current) {
      window.history.replaceState(null, "", overviewReturnUrlRef.current);
      overviewReturnUrlRef.current = null;
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (overviewItem) {
        overviewReturnUrlRef.current = null;
        setOverviewItem(null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [overviewItem]);

  const playTitle = (item) => {
    setPlaying(item);
    setWatchHistory((current) => ({
      ...current,
      [item.id]: {
        ...(current[item.id] || {}),
        lastWatchedAt: Date.now(),
        percent: current[item.id]?.completed ? 0 : current[item.id]?.percent || 0,
        completed: false,
      },
    }));
  };

  const removeFromHistory = (id) => {
    setWatchHistory((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setWatchProgress((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const clearWatchHistory = () => {
    setWatchHistory({});
    setWatchProgress({});
  };

  const markTitleCompleted = (id) => {
    setWatchProgress((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setWatchHistory((current) => ({
      ...current,
      [id]: {
        ...(current[id] || {}),
        lastWatchedAt: Date.now(),
        percent: 100,
        completed: true,
      },
    }));
  };

  const updateWatchProgress = (id, currentTime, duration) => {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime)) return;
    const completed = currentTime >= duration * 0.96;
    setWatchProgress((current) => {
      if (completed) {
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
    setWatchHistory((current) => ({
      ...current,
      [id]: {
        ...(current[id] || {}),
        lastWatchedAt: Date.now(),
        percent: completed ? 100 : Math.min(95, Math.round((currentTime / duration) * 100)),
        completed: completed || current[id]?.completed || false,
      },
    }));
  };

  return (
    <BingeoContext.Provider
      value={{
        playing,
        setPlaying,
        overviewItem,
        openOverview,
        closeOverview,
        myList,
        toggleList,
        watchProgress,
        watchHistory,
        updateWatchProgress,
        markTitleCompleted,
        removeFromHistory,
        clearWatchHistory,
        query,
        setQuery,
        searchResults,
        playTitle,
        toast,
        showToast,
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
