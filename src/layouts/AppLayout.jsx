import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import Footer from "../components/navigation/Footer";
import Header from "../components/navigation/Header";
import MobileNav from "../components/navigation/MobileNav";
import OverviewModal from "../components/movie/OverviewModal";
import VideoPlayer from "../components/player/VideoPlayer";
import { useBingeo } from "../context/BingeoContext";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useBingeo();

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
  return (
    <div className="app">
      <Header />
      <main key={location.pathname} className="route-view">
        <Outlet />
      </main>
      <MobileNav />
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
