import { useEffect, useRef, useState } from "react";
import Search from "lucide-react/icons/search";
import { NavLink, useNavigate } from "react-router-dom";
import Brand from "../common/Brand";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  ["Home", "/Home"],
  ["Movies", "/Movies"],
  ["Series", "/Series"],
  ["My List", "/My-List"],
];

export default function Header() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const profileArea = useRef(null);
  const profileMenu = useRef(null);
  const profileButton = useRef(null);
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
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

  useEffect(() => {
    let previousScrollY = window.scrollY;
    let latestScrollY = previousScrollY;
    let frameId = 0;
    setIsScrolled(previousScrollY > 24);

    const updateHeader = () => {
      const delta = latestScrollY - previousScrollY;
      setIsScrolled(latestScrollY > 24);
      if (latestScrollY <= 24) setHeaderVisible(true);
      else if (delta > 7) setHeaderVisible(true);
      else if (delta < -7) setHeaderVisible(false);
      previousScrollY = latestScrollY;
      frameId = 0;
    };

    const onScroll = () => {
      latestScrollY = window.scrollY;
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateHeader);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    const revealForKeyboard = (event) => {
      if (event.key === "Tab") setHeaderVisible(true);
    };
    window.addEventListener("keydown", revealForKeyboard);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", revealForKeyboard);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <header
      className={`side-rail${headerVisible ? " is-visible" : " is-hidden"}${isScrolled ? " is-scrolled" : ""}`}
      aria-hidden={!headerVisible}
      inert={!headerVisible}
    >
      <div className="rail-brand">
        <Brand />
      </div>
      <nav className="desktop-nav" aria-label="Primary">
        {navigation.map(([label, path]) => (
          <NavLink key={path} to={path} end={path === "/"}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="rail-actions" ref={profileArea}>
        <button
          className="icon-btn search-trigger"
          onClick={() => navigate("/Search")}
          aria-label="Search"
        >
          <Search size={18} />
          <span>Search</span>
        </button>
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
            <b>My Bingeo</b>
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
              onClick={() => {
                setProfileOpen(false);
                signOut();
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
