import Check from "lucide-react/icons/check";
import LogOut from "lucide-react/icons/log-out";
import Pencil from "lucide-react/icons/pencil";
import X from "lucide-react/icons/x";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function nameFromEmail(email) {
  if (!email || email === "Fable Box Member") return "Fable Box Member";
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function ProfilePage() {
  useDocumentTitle("Profile | Fable Box");
  const navigate = useNavigate();
  const { session, signOut, updateDisplayName } = useAuth();
  const email = session?.email || "Fable Box Member";
  const displayName = session?.displayName || nameFromEmail(email);
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  const memberSince = session?.signedInAt
    ? new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(
        session.signedInAt,
      )
    : "—";
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [nameError, setNameError] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  const leave = async () => {
    if (await signOut()) navigate("/Sign-In", { replace: true });
    else setSessionError("Could not sign out. Try again.");
  };

  const saveName = async (event) => {
    event.preventDefault();
    if (!(await updateDisplayName(draftName))) {
      setNameError("Could not save this name. Check it and try again.");
      return;
    }
    setNameError("");
    setEditingName(false);
  };

  const cancelNameEdit = () => {
    setDraftName(displayName);
    setNameError("");
    setEditingName(false);
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError(""); setPasswordNotice("");
    if (passwords.newPassword !== passwords.confirmPassword) { setPasswordError("New passwords do not match."); return; }
    setPasswordBusy(true);
    try {
      const response = await fetch("/api/me/password", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not change your password.");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordNotice("Password changed. Other devices need to sign in again.");
    } catch (reason) { setPasswordError(reason.message); }
    finally { setPasswordBusy(false); }
  };

  return (
    <main className="profile-page">
      <header className="profile-head">
        <span>YOUR ACCOUNT</span>
        <h1>Profile</h1>
        <p>Manage the details connected to your Fable Box profile.</p>
      </header>

      <div className="profile-layout">
        <section className="profile-identity-panel" aria-labelledby="profile-name-heading">
          <div className="profile-identity-topline">
            <span>MEMBER PROFILE</span>
            <span className="profile-status"><i /> Active</span>
          </div>
          <div className="profile-avatar" aria-hidden="true">{initials || "B"}</div>
          {editingName ? (
            <form className="profile-name-form" onSubmit={saveName}>
              <label className="sr-only" htmlFor="profile-display-name">Profile name</label>
              <input
                id="profile-display-name"
                autoFocus
                maxLength={40}
                value={draftName}
                onChange={(event) => { setDraftName(event.target.value); setNameError(""); }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "profile-name-error" : undefined}
              />
              <button type="submit" aria-label="Save profile name"><Check size={17} /></button>
              <button type="button" aria-label="Cancel editing profile name" onClick={cancelNameEdit}><X size={17} /></button>
              {nameError && <small id="profile-name-error" role="alert">{nameError}</small>}
            </form>
          ) : <>
            <h2 id="profile-name-heading">{displayName}</h2>
            <button className="profile-edit-button" onClick={() => { setDraftName(displayName); setEditingName(true); }}>
              <Pencil size={15} aria-hidden="true" /> Edit Name
            </button>
          </>}
          <p className="profile-identity-note">Your Fable Box profile</p>
        </section>

        <section className="profile-information-panel" aria-labelledby="profile-information-title">
          <div className="profile-information-heading">
            <div><span>ACCOUNT DETAILS</span><h2 id="profile-information-title">Account Information</h2></div>
          </div>

          <dl className="profile-details-list">
            <div><dt>Email Address</dt><dd>{email}</dd></div>
            <div><dt>Member Since</dt><dd>{memberSince}</dd></div>
          </dl>
        </section>

        <section className="profile-security-panel" aria-labelledby="profile-security-title">
          <div className="profile-information-heading">
            <div><span>SECURITY</span><h2 id="profile-security-title">Password &amp; access</h2></div>
          </div>
          <form className="profile-password-form" onSubmit={changePassword}>
            <h3>Change password</h3>
            <p>Choose a new password for your Fable Box account.</p>
            <label>Current password<input type="password" required autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} /></label>
            <label>New password<input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} /></label>
            <label>Confirm new password<input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={passwords.confirmPassword} onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })} /></label>
            {passwordError && <p className="signin-error" role="alert">{passwordError}</p>}
            {passwordNotice && <p className="profile-password-notice" role="status">{passwordNotice}</p>}
            <button type="submit" disabled={passwordBusy}>{passwordBusy ? "Saving..." : "Save new password"}</button>
          </form>

          <div className="profile-session-row">
            <div><span>ACCOUNT ACCESS</span><p>Signed in on this device</p></div>
            {session?.role === "admin" && <button className="profile-edit-button" onClick={() => navigate("/Admin")}>Admin Dashboard</button>}
            <button className="profile-signout" onClick={leave}><LogOut size={15} aria-hidden="true" /> Sign Out</button>
          </div>
          {sessionError && <p className="signin-error" role="alert">{sessionError}</p>}
        </section>
      </div>
    </main>
  );
}
