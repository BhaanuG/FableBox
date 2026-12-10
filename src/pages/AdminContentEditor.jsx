import { useEffect, useMemo, useState } from "react";
import { useBingeo } from "../context/BingeoContext";
import AdminMediaUpload from "./AdminMediaUpload";

const newTitle = (type = "Movie") => ({ title: "", type, meta: "", description: "", genre: "", image: "", videoSrc: "", episodes: [], published: false, showOnHome: false });

export default function AdminContentEditor() {
  const { refreshCatalog } = useBingeo();
  const [items, setItems] = useState([]);
  const [featuredId, setFeaturedId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(newTitle);
  const [season, setSeason] = useState(1);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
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
  const uploadDisabled = !selected || changed || busy;

  const load = async (preferredId) => {
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load content.");
    setItems(data.titles);
    setFeaturedId(data.featuredId);
    const next = data.titles.find((item) => item.id === preferredId) || data.titles[0];
    setSelectedId(next?.id ?? null);
    setForm(next || newTitle());
    setSeason(Math.min(...(next?.episodes?.length ? next.episodes.map((episode) => episode.season) : [1])));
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
    setSelectedId(item?.id ?? null);
    setForm(item || newTitle(newType));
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
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const data = await request(selected ? `/api/admin/content/${selected.id}` : "/api/admin/content", selected ? "PUT" : "POST", form);
      await load(data.title.id); setSeason(season); await refreshCatalog(); setNotice(`${data.title.title} saved.`);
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
    <div className="admin-cms-actions"><button type="button" onClick={() => choose(null, "Movie")}>Add movie</button><button type="button" onClick={() => choose(null, "Series")}>Add series</button><span>{items.length} titles · {items.filter((item) => item.published).length} published</span></div>
    {error && <p className="admin-error" role="alert">{error}</p>}{notice && <p className="admin-cms-notice" role="status">{notice}</p>}
    <div className="admin-layout admin-cms-layout">
      <section className="admin-users" aria-label="Content catalog">
        <label className="admin-search"><span className="sr-only">Search titles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" /></label>
        <div className="admin-cms-filter" role="group" aria-label="Filter titles">{["All", "Movie", "Series"].map((option) => <button key={option} type="button" className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option === "Movie" ? "Movies" : option}</button>)}</div>
        <div className="admin-user-list admin-cms-list">{loading ? <p className="admin-message">Loading content...</p> : filtered.length ? filtered.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => choose(item)}><span className="admin-cms-thumb">{item.image ? <img src={item.image} alt="" /> : "No image"}</span><span><b>{item.title}{featuredId === item.id ? " · Home feature" : ""}</b><small>{item.type} · {item.published ? "Published" : "Draft"}</small></span></button>) : <p className="admin-message">No titles yet. Add your first movie or series.</p>}</div>
      </section>
      <section className="admin-details" aria-label="Content editor">
        <div className="admin-details-head"><div><span>CONTENT EDITOR</span><h2>{selected ? `Edit ${form.type.toLowerCase()}` : `Add ${form.type.toLowerCase()}`}</h2><p>{selected ? `Title ${selected.id}` : form.type === "Series" ? "Create a series, then add its seasons and episodes" : "Create a movie with one video"}</p></div></div>
        <div className="admin-cms-preview"><div className="admin-cms-poster">{form.image ? <img src={form.image} alt="" /> : <span>Image preview</span>}</div><div><span>{form.type}</span><h3>{form.title || "Untitled"}</h3><p>{form.meta || (form.type === "Series" ? "Release year" : "Release and runtime")}{form.type === "Series" && seasons.length > 0 ? ` · ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"}` : ""}</p><p>{form.description || "Description"}</p></div></div>
        <form className="admin-cms-form" onSubmit={save}>
          <label>Title<input required maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>{form.type === "Series" ? "Release year" : "Release year and runtime"}<input required maxLength={60} placeholder={form.type === "Series" ? "2026" : "2026 • 2h 10m"} value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} /></label>
          <label>Description<textarea rows={4} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label>Poster or backdrop {form.image.startsWith("/api/media/posters/") ? <input value="Stored privately in Blomp" readOnly /> :
            <input type="url" maxLength={2048} placeholder="https://..." value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} />}</label>
          <p className="admin-media-help">Save this title before uploading. Save any edits first.</p>
          {selected && <AdminMediaUpload key={`${selected.id}-poster`} title={selected} kind="poster" latestJob={latestUpload("poster")} disabled={uploadDisabled}
            onReady={async () => { await load(selected.id); await refreshCatalog(); }} />}
          {form.type === "Movie" ? <p className="admin-media-help">{form.videoSrc.startsWith("bingeo:video:") ? "Movie video is stored privately in Blomp." : form.videoSrc ? "This external video must be reuploaded for private playback." : "Upload the movie file after saving this title."}</p> :
          <section className="admin-episodes" aria-labelledby="admin-episodes-title">
            <div className="admin-episodes-head"><div><h3 id="admin-episodes-title">Seasons and episodes</h3><p>Each season has its own episodes. Save the series before uploading video.</p></div><button type="button" onClick={addSeason}>Add season</button></div>
            {seasons.length > 0 && <div className="admin-season-tabs" role="group" aria-label="Choose season">{seasons.map((number) => <button key={number} type="button" className={season === number ? "active" : ""} aria-pressed={season === number} onClick={() => setSeason(number)}>Season {number} <span>{form.episodes.filter((episode) => episode.season === number).length}</span></button>)}</div>}
            {form.episodes.length ? form.episodes.map((episode, index) => episode.season === season && <fieldset className="admin-episode" key={`${episode.season}:${episode.number}`}>
              <legend>Season {episode.season}, episode {episode.number}</legend>
              <div className="admin-episode-fields">
                <label>Season<input type="number" value={episode.season} readOnly /></label>
                <label>Episode number<input type="number" value={episode.number} readOnly /></label>
                <label className="admin-episode-wide">Episode title<input required maxLength={100} value={episode.title} onChange={(event) => updateEpisode(index, "title", event.target.value)} /></label>
                <label className="admin-episode-wide">Description<textarea rows={2} maxLength={1000} value={episode.description} onChange={(event) => updateEpisode(index, "description", event.target.value)} /></label>
                <label className="admin-episode-wide">Episode image URL<input type="url" maxLength={2048} placeholder="https://..." value={episode.image} onChange={(event) => updateEpisode(index, "image", event.target.value)} /></label>
                <p className="admin-media-help">{episode.videoSrc.startsWith("bingeo:video:") ? "Episode video is stored privately in Blomp." : episode.videoSrc ? "This external video must be reuploaded for private playback." : "Upload this episode after saving it."}</p>
                {selected && <AdminMediaUpload key={`${selected.id}-${episode.season}-${episode.number}`} title={selected} kind="video" episode={episode} latestJob={latestUpload("video", episode)} disabled={uploadDisabled}
                  onReady={async () => { await load(selected.id); await refreshCatalog(); }} />}
              </div><button className="admin-episode-remove" type="button" onClick={() => setForm((current) => ({ ...current, episodes: current.episodes.filter((_, position) => position !== index) }))}>Remove episode</button>
            </fieldset>) : <p className="admin-message">Start with season 1.</p>}
            {seasons.length > 0 && <button className="admin-add-episode" type="button" onClick={() => addEpisode()}>Add episode to season {season}</button>}
          </section>}
          {form.type === "Movie" && selected && <AdminMediaUpload key={`${selected.id}-video`} title={selected} kind="video" latestJob={latestUpload("video")} disabled={uploadDisabled}
            onReady={async () => { await load(selected.id); await refreshCatalog(); }} />}
          <label className="admin-cms-check"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /> Publish to viewers</label>
          <label className="admin-cms-check"><input type="checkbox" checked={form.showOnHome} onChange={(event) => setForm({ ...form, showOnHome: event.target.checked })} /> Show in Home rows</label>
          <div className="admin-cms-form-actions"><button type="submit" disabled={busy}>{busy ? "Saving..." : "Save title"}</button>{selected && <button type="button" disabled={busy || !selected.published || !selected.showOnHome || featuredId === selected.id} onClick={feature}>{featuredId === selected.id ? "Featured on Home" : "Set as Home feature"}</button>}{selected && <button type="button" disabled={busy} onClick={remove}>Delete title</button>}</div>
        </form>
      </section>
    </div>
  </>;
}
