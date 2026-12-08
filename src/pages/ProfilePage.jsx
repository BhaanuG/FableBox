import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import LogOut from "lucide-react/icons/log-out";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/common/Brand";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function ProfilePage() {
  useDocumentTitle("Profile | Bingeo");
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const { myList } = useBingeo();
  const email = session?.email || "Bingeo Member";
  const initials = email === "Bingeo Member" ? "B" : email.split("@")[0].slice(0, 2).toUpperCase();

  const leave = () => {
    signOut();
    navigate("/Sign-In", { replace: true });
  };

  return (
    <div className="profile-page">
      <header className="profile-head">
        <span>YOUR BINGEO ACCOUNT</span>
        <h1>Profile</h1>
        <p>Your sign-in and personal collection, saved on this device.</p>
      </header>

      <section className="profile-account" aria-label="Account details">
        <div className="profile-avatar">{initials}</div>
        <div className="profile-account-copy">
          <span>Signed In</span>
          <h2>{email}</h2>
          <p>Local Preview Account</p>
        </div>
        <button className="profile-signout" onClick={leave}>
          <LogOut size={16} /> Sign Out
        </button>
      </section>

      <section className="profile-library" aria-labelledby="profile-library-title">
        <div>
          <span>YOUR COLLECTION</span>
          <h2 id="profile-library-title">A Short Way Back</h2>
          <p>
            {myList.length
              ? `${myList.length} titles saved for later.`
              : "Your list is ready when you find something worth keeping."}
          </p>
        </div>
        <Link to="/My-List" className="profile-library-link">
          Open My List <ArrowUpRight size={16} />
        </Link>
      </section>

      <section className="profile-quick-links" aria-label="Account shortcuts">
        <Link to="/History">
          <span>01 / HISTORY</span>
          <b>Return to what you watched</b>
          <ArrowUpRight size={17} />
        </Link>
        <Link to="/Search">
          <span>02 / SEARCH</span>
          <b>Look for a title or genre</b>
          <ArrowUpRight size={17} />
        </Link>
        <Link to="/Movies">
          <span>03 / FILMS</span>
          <b>Browse the full collection</b>
          <ArrowUpRight size={17} />
        </Link>
        <Link to="/Downloads">
          <span>04 / DOWNLOADS</span>
          <b>Manage offline viewing</b>
          <ArrowUpRight size={17} />
        </Link>
      </section>

      <footer className="profile-local-note">
        <Brand compact />
        <p>
          This preview stores sign-in and My List details in this browser. No account service is
          connected.
        </p>
      </footer>
    </div>
  );
}
