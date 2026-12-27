import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mediaDetailsPath, mediaOverviewPath } from "../utils/mediaRoutes";
import { abortAccountDownloads } from "../utils/offlineDownloads.js";
import { useAuth } from "./AuthContext";

const BingeoContext = createContext(null);
export function BingeoProvider({ children }) {
  const { session } = useAuth();
  useEffect(() => () => abortAccountDownloads(session?.id), [session?.id]);
  const [playing, setPlaying] = useState(null);
  const [overviewItem, setOverviewItem] = useState(null);
  const overviewReturnUrlRef = useRef(null);
  const [myList, setMyList] = useState([]);
  const [watchProgress, setWatchProgress] = useState({});
  const [watchHistory, setWatchHistory] = useState({});
  const [activityUserId, setActivityUserId] = useState(null);
  const saveChain = useRef(Promise.resolve());
  const saveTimer = useRef(null);
  const pendingActivity = useRef(null);
  const offlineSourceRevoke = useRef(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState(null);
  const [catalog, setCatalog] = useState({ titles: [], loading: true, error: "" });
  const catalogRequest = useRef(null);
  const catalogLoaded = useRef(false);
  const refreshCatalog = () => {
    if (catalogRequest.current) return catalogRequest.current;
    catalogRequest.current = (async () => {
      try {
        const response = await fetch("/api/catalog");
        if (!response.ok) throw new Error("Catalog unavailable");
        const data = await response.json();
        catalogLoaded.current = true;
        setCatalog((current) => {
          const previous = new Map(current.titles.map((item) => [item.id, item]));
          const titles = data.titles.map(({ posterUrl, portraitPosterUrl, ...item }) => {
            const cached = previous.get(item.id);
            const reuse = cached?.posterRef === item.image && cached.posterExpiresAt > Date.now() + 60_000;
            const reusePortrait = cached?.portraitPosterRef === item.portraitImage && cached.posterExpiresAt > Date.now() + 60_000;
            return { ...item, posterRef: item.image, portraitPosterRef: item.portraitImage,
              image: reuse ? cached.image : posterUrl || item.image,
              portraitImage: reusePortrait ? cached.portraitImage : portraitPosterUrl || item.portraitImage,
              posterExpiresAt: reuse ? cached.posterExpiresAt : data.posterExpiresAt };
          });
          return JSON.stringify(current.titles) === JSON.stringify(titles) && !current.loading && !current.error
            ? current : { titles, loading: false, error: "" };
        });
      } catch {
        setCatalog((current) => current.error ? current : { ...current, loading: false, error: "Catalog unavailable" });
      } finally {
        catalogRequest.current = null;
      }
    })();
    return catalogRequest.current;
  };

  useEffect(() => {
    try {
      if (localStorage.getItem("istrem-offline-user")) refreshCatalog();
    } catch { /* The authenticated session effect below still loads the catalog. */ }
  }, []);

  useEffect(() => {
    if (!session?.id || session.offline) return;
    const update = () => { if (document.visibilityState === "visible") refreshCatalog(); };
    if (!catalogLoaded.current) refreshCatalog();
    const timer = window.setInterval(update, 15000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update); };
  }, [session?.id, session?.offline]);
  const allTitles = catalog.titles;
  const movieTitles = allTitles.filter((item) => item.type === "Movie");
  const seriesTitles = allTitles.filter((item) => item.type === "Series");

  useEffect(() => {
    const nextMyList = session?.myList || [];
    const nextWatchProgress = session?.watchProgress || {};
    const nextWatchHistory = session?.watchHistory || {};
    setMyList((current) => JSON.stringify(current) === JSON.stringify(nextMyList) ? current : nextMyList);
    setWatchProgress((current) => JSON.stringify(current) === JSON.stringify(nextWatchProgress) ? current : nextWatchProgress);
    setWatchHistory((current) => JSON.stringify(current) === JSON.stringify(nextWatchHistory) ? current : nextWatchHistory);
    setActivityUserId(session?.id || null);
  }, [session?.id, session?.myList, session?.watchProgress, session?.watchHistory]);

  useEffect(() => {
    pendingActivity.current = { session, activityUserId, myList, watchProgress, watchHistory };
    if (!session || session.offline || activityUserId !== session.id || saveTimer.current) return;
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      const current = pendingActivity.current;
      if (!current?.session || current.session.offline || current.activityUserId !== current.session.id) return;
      const body = JSON.stringify({ ownerId: current.session.id, myList: current.myList,
        watchProgress: current.watchProgress, watchHistory: current.watchHistory });
      saveChain.current = saveChain.current.then(async () => {
        const response = await fetch("/api/me/activity", {
          method: "PUT", headers: { "Content-Type": "application/json" }, body,
        });
        if (!response.ok) throw new Error("Save failed");
      }).catch(() => { if (navigator.onLine) showToast("Could not save your viewing activity."); });
    }, 750);
    return undefined;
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
    if (window.matchMedia("(max-width: 680px)").matches) {
      window.dispatchEvent(new CustomEvent("istrem:open-media-page", { detail: item }));
      return;
    }
    if (!overviewItem) {
      overviewReturnUrlRef.current = `${window.location.pathname}${window.location.search}`;
    }
    setOverviewItem(item);
    const nextUrl = mediaOverviewPath(item);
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
    if (item.localPlaybackSource && (!session?.id || item.ownerId !== session.id)) return;
    setPlaying(item);
    const episodeKey = item.episode ? `${item.episode.season}:${item.episode.number}` : undefined;
    if (episodeKey) setWatchProgress((current) => current[item.id]?.episodeKey === episodeKey ? current : {
      ...current, [item.id]: { currentTime: 0, duration: 0, percent: 0, episodeKey, updatedAt: Date.now() },
    });
    setWatchHistory((current) => ({
      ...current,
      [item.id]: {
        ...(current[item.id] || {}),
        lastWatchedAt: Date.now(),
        percent: current[item.id]?.completed || (episodeKey && current[item.id]?.episodeKey !== episodeKey) ? 0 : current[item.id]?.percent || 0,
        completed: false,
        episodeKey: episodeKey || current[item.id]?.episodeKey,
      },
    }));
  };

  useEffect(() => {
    const source = playing?.localPlaybackSource;
    if (source && offlineSourceRevoke.current?.source === source) {
      window.clearTimeout(offlineSourceRevoke.current.timer);
      offlineSourceRevoke.current = null;
    }
    return () => {
      if (source) {
        const timer = window.setTimeout(() => URL.revokeObjectURL(source), 0);
        offlineSourceRevoke.current = { source, timer };
      }
    };
  }, [playing?.localPlaybackSource]);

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

  const markTitleCompleted = (id, episodeKey, nextEpisodeKey) => {
    setWatchProgress((current) => {
      if (nextEpisodeKey) return { ...current, [id]: { currentTime: 0, duration: 0, percent: 0, episodeKey: nextEpisodeKey, updatedAt: Date.now() } };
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
        percent: nextEpisodeKey ? 0 : 100,
        completed: !nextEpisodeKey,
        episodeKey: nextEpisodeKey || episodeKey,
      },
    }));
  };

  const updateWatchProgress = (id, currentTime, duration, episodeKey) => {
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
      if (previous && previous.episodeKey === episodeKey && Math.abs(previous.percent - percent) < 1 && currentTime - previous.currentTime < 10) return current;
      return { ...current, [id]: { currentTime, duration, percent, episodeKey, updatedAt: Date.now() } };
    });
    setWatchHistory((current) => {
      const previous = current[id] || {};
      const percent = completed ? 100 : Math.min(95, Math.round((currentTime / duration) * 100));
      const now = Date.now();
      if (previous.episodeKey === episodeKey && previous.percent === percent && now - (previous.lastWatchedAt || 0) < 15_000) return current;
      return {
        ...current,
        [id]: {
          ...previous,
          lastWatchedAt: now,
          percent,
          completed: completed || (previous.episodeKey === episodeKey && previous.completed) || false,
          episodeKey,
        },
      };
    });
  };

  return (
    <BingeoContext.Provider
      value={{
        playing,
        ownerId: session?.id,
        allTitles,
        movieTitles,
        seriesTitles,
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
