import { useEffect, useMemo, useState } from "react";
import { useBingeo } from "../context/BingeoContext";
import AdminMediaUpload from "./AdminMediaUpload";

const newTitle = (type = "Movie") => ({ title: "", type, meta: "", description: "", genre: "", image: "", videoSrc: "", episodes: [], published: true });
const isReady = (item) => Boolean(item?.image?.startsWith("/api/media/posters/") && (item.type === "Movie"
  ? item.videoSrc?.startsWith("bingeo:video:") : item.episodes?.some((episode) => episode.videoSrc?.startsWith("bingeo:video:"))));

export default function AdminContentEditor() {
  const { refreshCatalog } = useBingeo();
  const [items, setItems] = useState([]);
  const [featuredId, setFeaturedId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(newTitle);
  const [season, setSeason] = useState(1);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [editorTab, setEditorTab] = useState(() => sessionStorage.getItem("admin-editor-tab") || "Details");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploads, setUploads] = useState([]);
  const filtered = useMemo(() => items.filter((item) =>
    (type === "All" || item.type === type) && item.title.toLowerCase().includes(query.trim().toLowerCase()),
  ), [items, query, type]);
  const selected = items.find((item) => item.id === selectedId);
  const changed = JSON.stringify(form) !== JSON.stringify(selected || newTitle(form.type));
  const seasons = [...new Set(form.episodes.map((episode) => episode.season))].sort((a, b) => a - b);
  const uploadDisabled = busy;

  const load = async (preferredId) => {
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load content.");
    setItems(data.titles);
    setFeaturedId(data.featuredId);
    const next = data.titles.find((item) => item.id === (preferredId ?? Number(sessionStorage.getItem("admin-selected-title")))) || data.titles[0];
    setSelectedId(next?.id ?? null);
    setForm(next || newTitle());
    setSeason(Math.min(...(next?.episodes?.length ? next.episodes.map((episode) => episode.season) : [1])));
  };
  useEffect(() => {
    load().catch((reason) => setError(reason.message)).finally(() => setLoading(false));
    fetch("/api/admin/uploads/cleanup", { method: "POST" }).catch(() => {});
  }, []);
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
  useEffect(() => {
    if (!selectedId) { setUploads([]); return; }
    let active = true;
    const update = async () => {
      try {
        const response = await fetch(`/api/admin/uploads?contentId=${selectedId}`);
        if (response.ok) { const data = await response.json(); if (active) setUploads(data.uploads); }
      } catch { /* The next poll retries. */ }
    };
    update();
    const timer = window.setInterval(update, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selectedId]);
  const latestUpload = (kind, episode) => uploads.find((upload) => upload.kind === kind &&
    (!episode || (upload.episode?.season === episode.season && upload.episode?.number === episode.number)));

  const choose = (item, newType = "Movie") => {
    if (changed && !window.confirm("Discard unsaved edits?")) return;
    if (item?.id) sessionStorage.setItem("admin-selected-title", item.id);
    else sessionStorage.removeItem("admin-selected-title");
    setSelectedId(item?.id ?? null);
    setForm(item || newTitle(newType));
    setEditorTab("Details");
    sessionStorage.setItem("admin-editor-tab", "Details");
    setSeason(Math.min(...(item?.episodes?.length ? item.episodes.map((episode) => episode.season) : [1])));
    setError("");
    setNotice("");
  };
  const request = async (path, method, body) => {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save content.");
    return data;
  };
  const saveTitle = async () => {
    if (!form.title.trim() || !form.meta.trim()) { const reason = new Error("Enter a title and release details before choosing a file."); setError(reason.message); setEditorTab("Details"); throw reason; }
    setBusy(true); setError("");
    try {
      const data = await request(selected ? `/api/admin/content/${selected.id}` : "/api/admin/content", selected ? "PUT" : "POST", form);
      setItems((current) => current.some((item) => item.id === data.title.id)
        ? current.map((item) => item.id === data.title.id ? data.title : item) : [...current, data.title]);
      setSelectedId(data.title.id); setForm(data.title);
      sessionStorage.setItem("admin-selected-title", data.title.id);
      if (!selected) { setEditorTab("Media"); sessionStorage.setItem("admin-editor-tab", "Media"); }
      refreshCatalog(); setNotice(`${data.title.title} saved.`);
      return data.title;
    } catch (reason) { setError(reason.message); throw reason; }
    finally { setBusy(false); }
  };
  const save = async (event) => { event.preventDefault(); try { await saveTitle(); } catch { /* The form displays the error. */ } };
  const remove = async () => {
    if (!selected || !window.confirm(`Delete ${selected.title}? This removes it from the viewer catalog.`)) return;
    setBusy(true); setError("");
    try {
      await request(`/api/admin/content/${selected.id}`, "DELETE");
      const remaining = items.filter((item) => item.id !== selected.id);
      setItems(remaining); setSelectedId(remaining[0]?.id ?? null); setForm(remaining[0] || newTitle());
      if (remaining[0]) sessionStorage.setItem("admin-selected-title", remaining[0].id);
      else sessionStorage.removeItem("admin-selected-title");
      setSeason(Math.min(...(remaining[0]?.episodes?.length ? remaining[0].episodes.map((episode) => episode.season) : [1])));
      if (featuredId === selected.id) setFeaturedId(null);
      setEditorTab("Details"); refreshCatalog(); setNotice("Title deleted.");
    }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const feature = async () => {
    if (!selected?.published || !isReady(selected)) return;
    setBusy(true); setError("");
    try { const data = await request("/api/admin/featured", "PUT", { id: selected.id }); setFeaturedId(data.featuredId); refreshCatalog(); setNotice(`${selected.title} is now the Home feature.`); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const addEpisode = (targetSeason = season) => setForm((current) => {
    const number = Math.max(0, ...current.episodes.filter((episode) => episode.season === targetSeason).map((episode) => episode.number)) + 1;
    return { ...current, episodes: [...current.episodes, { season: targetSeason, number, title: `Episode ${number}`, description: "", image: "", videoSrc: "" }] };
  });
  const updateEpisode = (index, field, value) => setForm((current) => ({ ...current,
    episodes: current.episodes.map((episode, position) => position === index ? { ...episode, [field]: value } : episode),
  }));
  const addSeason = () => {
    const next = Math.max(0, ...seasons) + 1;
    setSeason(next);
    addEpisode(next);
  };

  return <>
    <div className="admin-cms-actions"><div><strong>Content library</strong><span>{items.length} titles · {items.filter((item) => item.published && isReady(item)).length} live</span></div><button type="button" onClick={() => choose(null, "Movie")}>Add movie</button><button type="button" onClick={() => choose(null, "Series")}>Add series</button></div>
    {error && <p className="admin-error" role="alert">{error}</p>}{notice && <p className="admin-cms-notice" role="status">{notice}</p>}
    <div className="admin-layout admin-cms-layout">
      <section className="admin-users" aria-label="Content catalog">
        <div className="admin-panel-heading"><div><span>CATALOG</span><h2>Your titles</h2></div><b>{items.length}</b></div>
        <label className="admin-search"><span className="sr-only">Search titles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" /></label>
        <div className="admin-cms-filter" role="group" aria-label="Filter titles">{["All", "Movie", "Series"].map((option) => <button key={option} type="button" className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option === "Movie" ? "Movies" : option}</button>)}</div>
        <div className="admin-user-list admin-cms-list">{loading ? <p className="admin-message">Loading content...</p> : filtered.length ? filtered.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => choose(item)}><span className="admin-cms-thumb">{item.image ? <img src={item.image} alt="" /> : "No image"}</span><span><b>{item.title}{featuredId === item.id ? " · Home feature" : ""}</b><small>{item.type} · {item.published ? isReady(item) ? "Live" : "Waiting for files" : "Unpublished"}</small></span></button>) : <p className="admin-message">No titles yet. Add your first movie or series.</p>}</div>
      </section>
      <section className="admin-details admin-cms-editor" aria-label="Content editor">
        <div className="admin-details-head"><div><span>{form.type.toUpperCase()} WORKSPACE</span><h2>{form.title || (selected ? `Edit ${form.type.toLowerCase()}` : `New ${form.type.toLowerCase()}`)}</h2><p>{selected ? `Title ${selected.id}` : form.type === "Series" ? "Add the series details, artwork, and episodes" : "Add the movie details, artwork, and video"}</p></div><span className={`admin-title-status ${form.published && isReady(form) ? "is-live" : ""}`}>{form.published && isReady(form) ? "Live" : form.published ? "Waiting for files" : "Unpublished"}</span></div>
        <div className="admin-cms-preview"><div className="admin-cms-poster">{form.image ? <img src={form.image} alt="" /> : <span>Image preview</span>}</div><div><span>{form.type}</span><h3>{form.title || "Untitled"}</h3><p>{form.meta || (form.type === "Series" ? "Release year" : "Release and runtime")}{form.type === "Series" && seasons.length > 0 ? ` · ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"}` : ""}</p><p>{form.description || "Description"}</p></div></div>
        <div className="admin-editor-tabs" role="group" aria-label="Content editor sections">{["Details", "Media", "Publish"].map((tab) => <button type="button" key={tab} aria-pressed={editorTab === tab} onClick={() => { setEditorTab(tab); sessionStorage.setItem("admin-editor-tab", tab); }}>{tab}</button>)}</div>
        <form className="admin-cms-form" onSubmit={save} noValidate>
          <section className="admin-editor-block" aria-labelledby="admin-details-label" hidden={editorTab !== "Details"}>
          <div className="admin-editor-block-head"><h3 id="admin-details-label">Details</h3><p>These details appear beside the artwork.</p></div>
          <label>Title<input required maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>{form.type === "Series" ? "Release year" : "Release year and runtime"}<input required maxLength={60} placeholder={form.type === "Series" ? "2026" : "2026 • 2h 10m"} value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} /></label>
          <label>Description<textarea rows={4} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          </section>
          <section className="admin-editor-block admin-media-panel" aria-labelledby="admin-files-label" hidden={editorTab !== "Media"}>
          <div className="admin-editor-block-head"><h3 id="admin-files-label">Files</h3><p>Published titles appear on Home when their artwork and video are ready.</p></div>
          <div className="admin-media-grid">
          <AdminMediaUpload key="poster" title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="poster" latestJob={latestUpload("poster")} disabled={uploadDisabled}
            onReady={async (id) => { await Promise.all([load(id), refreshCatalog()]); }} />
          {form.type === "Movie" && <AdminMediaUpload key="movie-video" title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="video" latestJob={latestUpload("video")} disabled={uploadDisabled}
            onReady={async (id) => { await Promise.all([load(id), refreshCatalog()]); }} />}
          </div>
          {form.type === "Series" && <section className="admin-episodes" aria-labelledby="admin-episodes-title">
            <div className="admin-episodes-head"><div><h3 id="admin-episodes-title">Seasons and episodes</h3><p>Add an episode, then choose its video file.</p></div><button type="button" onClick={addSeason}>Add season</button></div>
            {seasons.length > 0 && <div className="admin-season-tabs" role="group" aria-label="Choose season">{seasons.map((number) => <button key={number} type="button" className={season === number ? "active" : ""} aria-pressed={season === number} onClick={() => setSeason(number)}>Season {number} <span>{form.episodes.filter((episode) => episode.season === number).length}</span></button>)}</div>}
            {form.episodes.length ? form.episodes.map((episode, index) => episode.season === season && <fieldset className="admin-episode" key={`${episode.season}:${episode.number}`}>
              <legend>Season {episode.season}, episode {episode.number}</legend>
              <div className="admin-episode-fields">
                <label>Season<input type="number" value={episode.season} readOnly /></label>
                <label>Episode number<input type="number" value={episode.number} readOnly /></label>
                <label className="admin-episode-wide">Episode title<input required maxLength={100} value={episode.title} onChange={(event) => updateEpisode(index, "title", event.target.value)} /></label>
                <div className="admin-episode-wide"><AdminMediaUpload key={`${episode.season}-${episode.number}`} title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="video" episode={episode} latestJob={latestUpload("video", episode)} disabled={uploadDisabled}
                  onReady={async (id) => { await Promise.all([load(id), refreshCatalog()]); }} /></div>
              </div><button className="admin-episode-remove" type="button" onClick={() => setForm((current) => ({ ...current, episodes: current.episodes.filter((_, position) => position !== index) }))}>Remove episode</button>
            </fieldset>) : <p className="admin-message">Start with season 1.</p>}
            {seasons.length > 0 && <button className="admin-add-episode" type="button" onClick={() => addEpisode()}>Add episode to season {season}</button>}
          </section>}
          </section>
          <section className="admin-editor-block admin-publish-panel" hidden={editorTab !== "Publish"}>
            <div className="admin-editor-block-head"><h3>Viewer access</h3><p>Control when this title appears on the website.</p></div>
            <label className="admin-cms-check"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /><span><strong>Publish to viewers</strong><small>Shows on Home and in the catalog when the files are ready.</small></span></label>
            <div className="admin-publish-actions">{selected && <button type="button" disabled={busy || changed || !selected.published || !isReady(selected) || featuredId === selected.id} onClick={feature}>{featuredId === selected.id ? "Featured on Home" : "Set as Home feature"}</button>}{selected && <button type="button" disabled={busy} onClick={remove}>Delete title</button>}</div>
          </section>
          <div className="admin-cms-form-actions"><span>{changed ? "Unsaved changes" : selected ? "All changes saved" : "Save to create this title"}</span><button type="submit" disabled={busy}>{busy ? "Saving..." : "Save title"}</button></div>
        </form>
      </section>
    </div>
  </>;
}
