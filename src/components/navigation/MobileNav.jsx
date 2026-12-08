import Bookmark from "lucide-react/icons/bookmark";
import Clapperboard from "lucide-react/icons/clapperboard";
import History from "lucide-react/icons/history";
import House from "lucide-react/icons/house";
import Tv from "lucide-react/icons/tv";
import { NavLink } from "react-router-dom";

const links = [
  ["Home", "/Home", House],
  ["Movies", "/Movies", Clapperboard],
  ["Series", "/Series", Tv],
  ["My List", "/My-List", Bookmark],
  ["History", "/History", History],
];

export default function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Primary">
      {links.map(([label, path, Icon]) => (
        <NavLink key={path} to={path} end={path === "/Home"}>
          <Icon size={18} strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
