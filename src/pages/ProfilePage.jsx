import LogOut from "lucide-react/icons/log-out";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function ProfilePage() {
  useDocumentTitle("Profile | Bingeo");
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const email = session?.email || "Bingeo Member";
  const displayName = email === "Bingeo Member" ? "Bingeo Member" : email.split("@")[0];
  const initials = displayName.slice(0, 2).toUpperCase();
  const memberSince = session?.signedInAt
    ? new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(
        session.signedInAt,
      )
    : "—";

  const leave = () => {
    signOut();
    navigate("/Sign-In", { replace: true });
  };

  return (
    <main className="profile-page">
      <header className="profile-head">
        <span>ACCOUNT</span>
        <h1>My Profile</h1>
        <p>Your personal details.</p>
      </header>

      <section className="profile-details" aria-labelledby="profile-details-title">
        <div className="profile-details-identity">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>
          <div>
            <span>PROFILE</span>
            <h2 id="profile-details-title">{displayName}</h2>
          </div>
        </div>

        <dl className="profile-details-list">
          <div>
            <dt>Name</dt>
            <dd>{displayName}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt>Member Since</dt>
            <dd>{memberSince}</dd>
          </div>
        </dl>

        <div className="profile-details-actions">
          <button className="profile-signout" onClick={leave}>
            <LogOut size={16} aria-hidden="true" /> Sign Out
          </button>
        </div>
      </section>
    </main>
  );
}
