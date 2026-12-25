import { useEffect, useRef, useState } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import RouteLoader from "../components/common/RouteLoader";
import Footer from "../components/navigation/Footer";
import Header from "../components/navigation/Header";
import MobileNav from "../components/navigation/MobileNav";
import OverviewModal from "../components/library/OverviewModal";
import VideoPlayer from "../components/player/VideoPlayer";
import { useBingeo } from "../context/BingeoContext";
import { useAuth } from "../context/AuthContext";
import { mediaDetailsPath } from "../utils/mediaRoutes";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast, overviewItem, catalogLoading, allTitles } = useBingeo();
  const { session } = useAuth();
  const routeKey = `${location.pathname}${location.search}`;
  const [readyRoute, setReadyRoute] = useState("");
  const readyRoutes = useRef(new Set());
  const pageReady = readyRoute === routeKey || readyRoutes.current.has(routeKey);

  useEffect(() => {
    let active = true;
    const root = document.querySelector(".route-view");
    let heroObserver;
    const waitForHero = () => new Promise((resolve) => {
      if (root.querySelector(".hero-backdrop")) return resolve();
      heroObserver = new MutationObserver(() => {
        if (!root.querySelector(".hero-backdrop")) return;
        heroObserver.disconnect();
        resolve();
      });
      heroObserver.observe(root, { childList: true, subtree: true });
    });
    const loadVisibleImages = async () => {
      if (readyRoutes.current.has(routeKey)) return;
      if (session?.id && catalogLoading) return;
      if (location.pathname === "/Home" && allTitles.length && !root.querySelector(".hero-backdrop")) await waitForHero();
      if (!active) return;
      const images = [...root.querySelectorAll("img")].filter((image) => {
        const bounds = image.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < window.innerHeight && bounds.right > 0 && bounds.left < window.innerWidth;
      });
      await Promise.all(images.map((image) => image.decode().catch(() => {})));
      if (active) {
        readyRoutes.current.add(routeKey);
        setReadyRoute(routeKey);
      }
    };
    void loadVisibleImages();
    return () => { active = false; heroObserver?.disconnect(); };
  }, [routeKey, location.pathname, catalogLoading, allTitles.length, session?.id]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable) {
        return;
      }
      if (event.key === "/" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        navigate("/Search");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);
  useEffect(() => {
    const app = document.querySelector(".app");
    let frame = 0;
    let idleTimer;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        app?.classList.add("is-scrolling");
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => app?.classList.remove("is-scrolling"), 140);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer);
      app?.classList.remove("is-scrolling");
    };
  }, []);
  useEffect(() => {
    const openMediaPage = (event) => {
      navigate(mediaDetailsPath(event.detail), { state: { from: `${location.pathname}${location.search}` } });
    };
    window.addEventListener("istrem:open-media-page", openMediaPage);
    return () => window.removeEventListener("istrem:open-media-page", openMediaPage);
  }, [location.pathname, location.search, navigate]);
  return (
    <div className={`app${/^\/(Movie|Series)\//.test(location.pathname) ? " is-media-overview" : ""}`}>
      <Header />
      <main key={location.pathname} className="route-view">
        <Outlet />
      </main>
      {!overviewItem && <MobileNav />}
      <Footer />
      {!pageReady && <div className="startup-overlay"><RouteLoader /></div>}
      <OverviewModal />
      <VideoPlayer />
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[2100] -translate-x-1/2 rounded-full border border-white/15 bg-[#1a1a1a]/95 px-5 py-2.5 text-sm font-medium text-white shadow-2xl backdrop-blur-md"
        >
          {toast.message}
        </div>
      )}
      <ScrollRestoration />
    </div>
  );
}
