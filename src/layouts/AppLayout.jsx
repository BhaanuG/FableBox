import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import Footer from "../components/navigation/Footer";
import Header from "../components/navigation/Header";
import MobileNav from "../components/navigation/MobileNav";
import OverviewModal from "../components/movie/OverviewModal";
import VideoPlayer from "../components/player/VideoPlayer";
import { useBingeo } from "../context/BingeoContext";
import { mediaDetailsPath } from "../utils/mediaRoutes";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast, overviewItem } = useBingeo();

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
