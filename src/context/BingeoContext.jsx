import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mediaDetailsPath } from "../utils/mediaRoutes";
import { useAuth } from "./AuthContext";

const BingeoContext = createContext(null);
export function BingeoProvider({ children }) {
  const { session } = useAuth();
  const [playing, setPlaying] = useState(null);
  const [overviewItem, setOverviewItem] = useState(null);
  const overviewReturnUrlRef = useRef(null);
  const [myList, setMyList] = useState([]);
  const [watchProgress, setWatchProgress] = useState({});
  const [watchHistory, setWatchHistory] = useState({});
  const [activityUserId, setActivityUserId] = useState(null);
  const saveChain = useRef(Promise.resolve());
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState(null);
  const [catalog, setCatalog] = useState({ titles: [], featuredId: null, loading: true, error: "" });
  const refreshCatalog = async () => {
    try {
      const response = await fetch("/api/catalog");
      if (!response.ok) throw new Error("Catalog unavailable");
      const data = await response.json();
      setCatalog((current) => JSON.stringify(current.titles) === JSON.stringify(data.titles) &&
        current.featuredId === data.featuredId && !current.loading && !current.error
        ? current : { titles: data.titles, featuredId: data.featuredId, loading: false, error: "" });
    } catch {
      setCatalog((current) => current.error ? current : { ...current, loading: false, error: "Catalog unavailable" });
    }
  };

  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") refreshCatalog(); };
    refreshCatalog();
    const timer = window.setInterval(update, 15000);
    const stream = "EventSource" in window ? new EventSource("/api/catalog/events") : null;
    if (stream) stream.onmessage = update;
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); stream?.close(); window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update); };
  }, []);
  const allTitles = catalog.titles;
  const movieTitles = allTitles.filter((item) => item.type === "Movie");
  const seriesTitles = allTitles.filter((item) => item.type === "Series");
  const heroTitle = allTitles.find((item) => item.id === catalog.featuredId);

  useEffect(() => {
    setMyList(session?.myList || []);
    setWatchProgress(session?.watchProgress || {});
    setWatchHistory(session?.watchHistory || {});
    setActivityUserId(session?.id || null);
  }, [session?.id]);

  useEffect(() => {
    if (!session || activityUserId !== session.id) return;
    const timer = window.setTimeout(() => {
      const body = JSON.stringify({ ownerId: session.id, myList, watchProgress, watchHistory });
      saveChain.current = saveChain.current.then(async () => {
        const response = await fetch("/api/me/activity", {
          method: "PUT", headers: { "Content-Type": "application/json" }, body,
        });
        if (!response.ok) throw new Error("Save failed");
      }).catch(() => showToast("Could not save your viewing activity."));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [session?.id, activityUserId, myList, watchProgress, watchHistory]);

  const searchResults = useMemo(
    () =>
      allTitles.filter((item) =>
        `${item.title} ${item.genre} ${item.meta}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [query, allTitles],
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
        allTitles,
        movieTitles,
        seriesTitles,
        heroTitle,
        catalogLoading: catalog.loading,
        catalogError: catalog.error,
        refreshCatalog,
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
