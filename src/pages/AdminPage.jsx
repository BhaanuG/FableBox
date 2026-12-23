import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBingeo } from "../context/BingeoContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import Brand from "../components/common/Brand";
import AdminContentEditor from "./AdminContentEditor";

export default function AdminPage() {
  useDocumentTitle("Admin | Fable Box");
  const { session } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const section = location.pathname.endsWith("/Users") ? "Users" : "Content";
  const contentEditorPage = /^\/Admin\/Content\/\d+(?:\/(View|Edit|Upload))?$/.test(location.pathname);
  const { allTitles } = useBingeo();
  const titleById = new Map(allTitles.map((item) => [item.id, item.title]));
  const [users, setUsers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [userTab, setUserTab] = useState("Overview");
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [newAccount, setNewAccount] = useState({ displayName: "", email: "", password: "", confirmPassword: "" });
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const createDialog = useRef(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState("");

  useEffect(() => {
    if (session?.role !== "admin") return;
    let active = true;
    fetch("/api/admin/users")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load accounts.");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        setUsers(data.users);
        setSelectedId(data.users[0]?.id || null);
      })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session?.role]);

  useEffect(() => {
    const dialog = createDialog.current;
    if (createOpen && dialog && !dialog.open) dialog.showModal();
    else if (!createOpen && dialog?.open) dialog.close();
  }, [createOpen]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return users.filter((user) => `${user.displayName} ${user.email} ${user.role}`.toLowerCase().includes(search));
  }, [users, query]);
  const selected = users.find((user) => user.id === selectedId);
  const history = selected ? Object.entries(selected.watchHistory).sort((a, b) =>
    b[1].lastWatchedAt - a[1].lastWatchedAt,
  ) : [];

  if (session?.role !== "admin") return <Navigate to="/Home" replace />;

  const saveName = async (event) => {
    event.preventDefault();
    if (!selected) return;
    try {
      const response = await fetch(`/api/admin/users/${selected.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the name.");
      setUsers((current) => current.map((user) => user.id === selected.id ? data.user : user));
      setEditing(false);
      setError("");
    } catch (reason) { setError(reason.message); }
  };
  const createUser = async (event) => {
    event.preventDefault(); setCreateError("");
    if (newAccount.password !== newAccount.confirmPassword) { setCreateError("Passwords do not match."); return; }
    setCreating(true);
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: newAccount.displayName, email: newAccount.email, password: newAccount.password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create account.");
      setUsers((current) => [data.user, ...current]); setSelectedId(data.user.id);
      setNewAccount({ displayName: "", email: "", password: "", confirmPassword: "" });
      setShowCreatePassword(false);
      setCreateOpen(false);
    } catch (reason) { setCreateError(reason.message); }
    finally { setCreating(false); }
  };
  const resetUserPassword = async (event) => {
    event.preventDefault();
    if (!selected) return;
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setError(""); setPasswordNotice("");
    try {
      const response = await fetch(`/api/admin/users/${selected.id}/password`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not reset the password.");
      setNewPassword(""); setConfirmPassword(""); setResetOpen(false);
      setShowResetPassword(false);
      setPasswordNotice(`${selected.displayName || selected.email} must sign in with the new password.`);
    } catch (reason) { setError(reason.message); }
  };
  const deleteUser = async () => {
    if (!selected || !window.confirm(`Delete ${selected.email} and their viewing data?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${selected.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete account.");
      const next = users.filter((account) => account.id !== selected.id);
      setUsers(next); setSelectedId(next[0]?.id || null); setUserTab("Overview"); setResetOpen(false); setPasswordNotice("");
    } catch (reason) { setError(reason.message); }
  };

  return (
    <div className="admin-page">
      <nav className="admin-topbar" aria-label="Admin navigation">
        <div className="admin-topbar-brand"><Brand compact /><strong>Admin <span>Workspace</span></strong></div>
        <Link to="/Home">Back to Fable Box</Link>
      </nav>
      {!contentEditorPage && <header className="admin-head">
        <div>
          <span>FABLE BOX ADMIN</span>
          <div className="admin-tabs" role="group" aria-label="Admin sections">
            { ["Content", "Users"].map((tab) => <NavLink key={tab} to={`/Admin/${tab}`} className={section === tab ? "active" : ""}>{tab}</NavLink>) }
          </div>
          <h1>{section}</h1><p>{section === "Content" ? "Manage your movies and series" : "Manage accounts and viewing activity"}</p>
        </div>
        {section === "Users" ? <div className="admin-head-actions"><strong>{users.length} accounts</strong><button type="button" onClick={() => { setCreateError(""); setCreateOpen(true); }}>Create user</button></div> : location.pathname === "/Admin/Content" && <div className="admin-head-actions"><button type="button" onClick={() => navigate("/Admin/Content/Add")}>Add Content</button></div>}
      </header>}
      {section === "Content" ? <AdminContentEditor /> : <>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <dialog ref={createDialog} className="admin-create-dialog" aria-labelledby="admin-create-title" onClose={() => { setCreateOpen(false); setCreateError(""); setShowCreatePassword(false); setNewAccount({ displayName: "", email: "", password: "", confirmPassword: "" }); }}>
        <form className="admin-create-user" onSubmit={createUser}>
          <div className="admin-create-head"><div><h2 id="admin-create-title">Create user</h2><p>Only admins can create Fable Box accounts.</p></div><button type="button" className="admin-create-close" aria-label="Close" onClick={() => setCreateOpen(false)}>×</button></div>
          {createError && <p className="admin-error" role="alert">{createError}</p>}
          <div className="admin-create-fields"><label>Name<input required maxLength={40} autoFocus value={newAccount.displayName} onChange={(event) => setNewAccount({ ...newAccount, displayName: event.target.value })} /></label>
          <label>Email<input type="email" required autoComplete="off" value={newAccount.email} onChange={(event) => setNewAccount({ ...newAccount, email: event.target.value })} /></label>
          <label>Password<span className="admin-password-field"><input type={showCreatePassword ? "text" : "password"} required minLength={8} maxLength={128} autoComplete="new-password" value={newAccount.password} onChange={(event) => setNewAccount({ ...newAccount, password: event.target.value })} /><button type="button" aria-label={showCreatePassword ? "Hide passwords" : "Show passwords"} aria-pressed={showCreatePassword} onClick={() => setShowCreatePassword((visible) => !visible)}>{showCreatePassword ? "Hide" : "Show"}</button></span></label>
          <label>Confirm password<input type={showCreatePassword ? "text" : "password"} required minLength={8} maxLength={128} autoComplete="new-password" value={newAccount.confirmPassword} onChange={(event) => setNewAccount({ ...newAccount, confirmPassword: event.target.value })} /></label></div>
          <div className="admin-create-actions"><button type="button" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" disabled={creating}>{creating ? "Creating..." : "Create user"}</button></div>
        </form>
      </dialog>
      <div className="admin-layout admin-accounts-layout">
        <section className="admin-users" aria-label="User accounts">
          <div className="admin-panel-heading"><div><span>ACCOUNTS</span><h2>All users</h2></div><b>{users.length}</b></div>
          <label className="admin-search">
            <span className="sr-only">Search users</span>
            <input type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users" />
          </label>
          {loading ? <p className="admin-message">Loading accounts...</p> : filtered.length ? (
            <div className="admin-user-list">
              {filtered.map((user) => (
                <button key={user.id} className={selectedId === user.id ? "active" : ""} onClick={() => { setSelectedId(user.id); setUserTab("Overview"); setEditing(false); setResetOpen(false); setShowResetPassword(false); setPasswordNotice(""); setNewPassword(""); setConfirmPassword(""); setError(""); }}>
                  <span className="admin-user-avatar">{(user.displayName || user.email).charAt(0).toUpperCase()}</span>
                  <span><b>{user.displayName || user.email}</b><small>{user.email}</small></span>
                  {user.role === "admin" && <em>Admin</em>}
                </button>
              ))}
            </div>
          ) : <p className="admin-message">No matching users.</p>}
        </section>
        <section className="admin-details admin-account-detail" aria-label="Selected account">
          {selected ? <>
            <div className="admin-details-head">
              <div className="admin-account-identity"><span className="admin-user-avatar" aria-hidden="true">{(selected.displayName || selected.email).charAt(0).toUpperCase()}</span><div><span>ACCOUNT</span><h2>{selected.displayName || selected.email}</h2><p>{selected.email}</p></div></div>
              <div className="admin-account-head-actions"><span className="admin-account-role">{selected.role === "admin" ? "Administrator" : "Viewer"}</span><button type="button" onClick={() => { setName(selected.displayName || ""); setEditing(true); setUserTab("Security"); }}>Edit</button></div>
            </div>
            <div className="admin-editor-tabs admin-user-tabs" role="group" aria-label="Account sections">{["Overview", "Activity", "Security"].map((tab) => <button type="button" key={tab} aria-pressed={userTab === tab} onClick={() => setUserTab(tab)}>{tab}</button>)}</div>
            <section className="admin-account-pane" hidden={userTab !== "Overview"}><div className="admin-stats"><div><b>{selected.myList.length}</b><span>Saved titles</span></div><div><b>{history.length}</b><span>Watched titles</span></div><div><b>{Object.keys(selected.watchProgress).length}</b><span>In progress</span></div></div><div className="admin-account-facts"><div><span>Email address</span><strong>{selected.email}</strong></div><div><span>Access</span><strong>{selected.role === "admin" ? "Administrator" : "Viewer"}</strong></div></div></section>
            <section className="admin-account-pane admin-activity-pane" hidden={userTab !== "Activity"}><div className="admin-activity"><h3>My List</h3>{selected.myList.length ? <ul>{selected.myList.map((id) => <li key={id}>{titleById.get(id) || `Title ${id}`}</li>)}</ul> : <p>No saved titles.</p>}</div><div className="admin-activity"><h3>Watch history</h3>{history.length ? <ul>{history.map(([id, item]) => <li key={id}><span>{titleById.get(Number(id)) || `Title ${id}`}</span><small>{item.completed ? "Completed" : `${Math.round(item.percent || 0)}% watched`}</small></li>)}</ul> : <p>No viewing history.</p>}</div></section>
            <section className="admin-account-pane admin-security-pane" hidden={userTab !== "Security"}><div className="admin-security-actions">{selected.id !== session.id && <><button type="button" onClick={() => { setResetOpen((open) => !open); setShowResetPassword(false); setPasswordNotice(""); }}>Reset password</button><button type="button" onClick={deleteUser}>Delete user</button></>}</div>
            {editing && <form className="admin-name-form" onSubmit={saveName}>
              <label htmlFor="admin-name">Display name</label>
              <input id="admin-name" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} required />
              <div><button type="submit">Save</button><button type="button" onClick={() => setEditing(false)}>Cancel</button></div>
            </form>}
            {resetOpen && <form className="admin-password-form" onSubmit={resetUserPassword}>
              <h3>Set a new password</h3><p>The user will be signed out on all devices.</p>
              <label>New password<span className="admin-password-field"><input type={showResetPassword ? "text" : "password"} required minLength={8} maxLength={128} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><button type="button" aria-label={showResetPassword ? "Hide passwords" : "Show passwords"} aria-pressed={showResetPassword} onClick={() => setShowResetPassword((visible) => !visible)}>{showResetPassword ? "Hide" : "Show"}</button></span></label>
              <label>Confirm new password<input type={showResetPassword ? "text" : "password"} required minLength={8} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
              <div><button type="submit">Save new password</button><button type="button" onClick={() => { setResetOpen(false); setShowResetPassword(false); setNewPassword(""); setConfirmPassword(""); }}>Cancel</button></div>
            </form>}
            {passwordNotice && <p className="admin-cms-notice" role="status">{passwordNotice}</p>}
            </section>
          </> : <p className="admin-message">Select a user to view their account.</p>}
        </section>
      </div>
      </>}
    </div>
  );
}
