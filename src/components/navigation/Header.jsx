import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Search from "lucide-react/icons/search";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useBingeo } from "../../context/BingeoContext";

const navigation = [
  ["Home", "/Home"],
  ["Movies", "/Movies"],
  ["Series", "/Series"],
  ["My List", "/My-List"],
];

export default function Header() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const profileArea = useRef(null);
  const profileMenu = useRef(null);
  const profileButton = useRef(null);
  const { session, signOut } = useAuth();
  const { showToast } = useBingeo();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/Home" || location.pathname === "/";
  const hasFeaturedHero = isHome || location.pathname === "/Movies" || location.pathname === "/Series";
  const initials = (session?.displayName || session?.email?.split("@")[0] || "AK")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!profileOpen) return undefined;
    const focusFrame = window.requestAnimationFrame(() =>
      profileMenu.current?.querySelector("button")?.focus(),
    );
    const closeOnOutside = (event) => {
      if (!profileArea.current?.contains(event.target)) setProfileOpen(false);
    };
    const handleMenuKeys = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileButton.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const actions = profileMenu.current?.querySelectorAll("button");
      if (!actions?.length) return;
      const first = actions[0];
      const last = actions[actions.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        setProfileOpen(false);
      } else if (!event.shiftKey && document.activeElement === last) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    window.addEventListener("keydown", handleMenuKeys);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("pointerdown", closeOnOutside);
      window.removeEventListener("keydown", handleMenuKeys);
    };
  }, [profileOpen]);

  useLayoutEffect(() => {
    let previousY = window.scrollY;
    let idleTimer;
    const updateHeroVisibility = () => {
      const hero = document.querySelector(".home-feature");
      if (!hasFeaturedHero || !hero) {
        setHeroVisible(false);
        return;
      }
      const bounds = hero.getBoundingClientRect();
      setHeroVisible(bounds.bottom > 0 && bounds.top < window.innerHeight);
    };
    const onScroll = () => {
      const currentY = window.scrollY;
      setIsScrolled(currentY > 24);
      if (currentY !== previousY) setIsHidden(currentY > previousY && currentY > 24);
      previousY = currentY;
      updateHeroVisibility();
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => setIsHidden(false), 350);
    };
    const observer = new MutationObserver(updateHeroVisibility);
    observer.observe(document.body, { childList: true, subtree: true });
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(idleTimer);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [hasFeaturedHero]);

  return (
    <header
      className={`side-rail${hasFeaturedHero ? " home-header" : ""}${isScrolled ? " is-scrolled" : ""}${isHidden ? " is-hidden" : ""}${!hasFeaturedHero || !heroVisible ? " is-solid" : ""}`}
    >
      <img className="brand-wordmark" src="/fable-box-wordmark.svg" alt="Fable Box" />
      <nav className="desktop-nav" aria-label="Primary">
        {navigation.map(([label, path]) => (
          <NavLink key={path} to={path} end={path === "/"}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="rail-actions" ref={profileArea}>
        {location.pathname !== "/Search" && <button
          className="icon-btn search-trigger"
          onClick={() => navigate("/Search")}
          aria-label="Search"
        >
          <Search size={18} />
          <span>Search</span>
        </button>}
        <button
          ref={profileButton}
          className="profile"
          onClick={() => setProfileOpen((open) => !open)}
          aria-label="Open profile menu"
          aria-expanded={profileOpen}
          aria-controls="profile-menu"
        >
          <span>{initials}</span>
        </button>
        {profileOpen && (
          <div
            ref={profileMenu}
            className="profile-menu"
            id="profile-menu"
            aria-label="Profile menu"
          >
            <b>My Fable Box</b>
            <span>{session?.email || "Personal Collection"}</span>
            <hr />
            <button
              onClick={() => {
                setProfileOpen(false);
                navigate("/Profile");
              }}
            >
              Profile And Settings
            </button>
            {session?.role === "admin" && <button onClick={() => { setProfileOpen(false); navigate("/Admin"); }}>Admin Dashboard</button>}
            <button
              onClick={() => {
                setProfileOpen(false);
                navigate("/History");
              }}
            >
              Watch History
            </button>
            <button
              onClick={() => {
                setProfileOpen(false);
                navigate("/Downloads");
              }}
            >
              My Downloads
            </button>
            <button
              className="signout-button"
              onClick={async () => {
                if (await signOut()) setProfileOpen(false);
                else showToast("Could not sign out. Try again.");
              }}
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
