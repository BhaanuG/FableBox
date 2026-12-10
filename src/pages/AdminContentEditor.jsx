import { useEffect, useMemo, useState } from "react";
import { useBingeo } from "../context/BingeoContext";

const empty = { title: "", type: "Movie", meta: "", description: "", genre: "", image: "", videoSrc: "", published: false, showOnHome: false };

export default function AdminContentEditor() {
  const { refreshCatalog } = useBingeo();
  const [items, setItems] = useState([]);
  const [featuredId, setFeaturedId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(empty);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => items.filter((item) =>
    (type === "All" || item.type === type) && item.title.toLowerCase().includes(query.trim().toLowerCase()),
  ), [items, query, type]);
  const selected = items.find((item) => item.id === selectedId);
  const changed = JSON.stringify(form) !== JSON.stringify(selected || empty);

  const load = async (preferredId) => {
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load content.");
    setItems(data.titles);
    setFeaturedId(data.featuredId);
    const next = data.titles.find((item) => item.id === preferredId) || data.titles[0];
    setSelectedId(next?.id ?? null);
    setForm(next || empty);
  };
  useEffect(() => { load().catch((reason) => setError(reason.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    let active = true;
    const update = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/admin/content");
        if (!response.ok) return;
        const data = await response.json();
        if (active) { setItems(data.titles); setFeaturedId(data.featuredId); }
      } catch { /* The next poll or page visit will retry. */ }
    };
    const timer = window.setInterval(update, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const choose = (item) => {
    if (changed && !window.confirm("Discard unsaved edits?")) return;
    setSelectedId(item?.id ?? null);
    setForm(item || empty);
    setError("");
    setNotice("");
  };
  const request = async (path, method, body) => {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save content.");
    return data;
  };
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const data = await request(selected ? `/api/admin/content/${selected.id}` : "/api/admin/content", selected ? "PUT" : "POST", form);
      await load(data.title.id); await refreshCatalog(); setNotice(`${data.title.title} saved.`);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!selected || !window.confirm(`Delete ${selected.title}? This removes it from the viewer catalog.`)) return;
    setBusy(true); setError("");
    try { await request(`/api/admin/content/${selected.id}`, "DELETE"); await load(); await refreshCatalog(); setNotice("Title deleted."); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const feature = async () => {
    if (!selected || !selected.published || !selected.showOnHome) return;
    setBusy(true); setError("");
    try { const data = await request("/api/admin/featured", "PUT", { id: selected.id }); setFeaturedId(data.featuredId); await refreshCatalog(); setNotice(`${selected.title} is now the Home feature.`); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  return <>
    <div className="admin-cms-actions"><button type="button" onClick={() => choose(null)}>Add title</button><span>{items.length} titles · {items.filter((item) => item.published).length} published</span></div>
    {error && <p className="admin-error" role="alert">{error}</p>}{notice && <p className="admin-cms-notice" role="status">{notice}</p>}
    <div className="admin-layout admin-cms-layout">
      <section className="admin-users" aria-label="Content catalog">
        <label className="admin-search"><span className="sr-only">Search titles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" /></label>
        <div className="admin-cms-filter" role="group" aria-label="Filter titles">{["All", "Movie", "Series"].map((option) => <button key={option} type="button" className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option === "Movie" ? "Movies" : option}</button>)}</div>
        <div className="admin-user-list admin-cms-list">{loading ? <p className="admin-message">Loading content...</p> : filtered.length ? filtered.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => choose(item)}><span className="admin-cms-thumb">{item.image ? <img src={item.image} alt="" /> : "No image"}</span><span><b>{item.title}{featuredId === item.id ? " · Home feature" : ""}</b><small>{item.type} · {item.published ? "Published" : "Draft"}</small></span></button>) : <p className="admin-message">No titles yet. Add your first movie or series.</p>}</div>
      </section>
      <section className="admin-details" aria-label="Content editor">
        <div className="admin-details-head"><div><span>CONTENT EDITOR</span><h2>{selected ? "Edit title" : "Add title"}</h2><p>{selected ? `Title ${selected.id}` : "Create a movie or series"}</p></div></div>
        <div className="admin-cms-preview"><div className="admin-cms-poster">{form.image ? <img src={form.image} alt="" /> : <span>Image preview</span>}</div><div><span>{form.type}</span><h3>{form.title || "Untitled"}</h3><p>{form.meta || "Release and runtime"}</p><p>{form.description || "Description"}</p></div></div>
        <form className="admin-cms-form" onSubmit={save}>
          <label>Title<input required maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option>Movie</option><option>Series</option></select></label>
          <label>Release and runtime<input required maxLength={60} placeholder="2026 • 2h 10m" value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} /></label>
          <label>Description<textarea rows={4} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label>Poster or backdrop URL<input type="url" maxLength={2048} placeholder="https://..." value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} /></label>
          <label>Video URL<input type="url" maxLength={2048} placeholder="https://..." value={form.videoSrc} onChange={(event) => setForm({ ...form, videoSrc: event.target.value })} /></label>
          <label className="admin-cms-check"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /> Publish to viewers</label>
          <label className="admin-cms-check"><input type="checkbox" checked={form.showOnHome} onChange={(event) => setForm({ ...form, showOnHome: event.target.checked })} /> Show in Home rows</label>
          <div className="admin-cms-form-actions"><button type="submit" disabled={busy}>{busy ? "Saving..." : "Save title"}</button>{selected && <button type="button" disabled={busy || !selected.published || !selected.showOnHome || featuredId === selected.id} onClick={feature}>{featuredId === selected.id ? "Featured on Home" : "Set as Home feature"}</button>}{selected && <button type="button" disabled={busy} onClick={remove}>Delete title</button>}</div>
        </form>
      </section>
    </div>
  </>;
}
