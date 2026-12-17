import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Film from "lucide-react/icons/film";
import { useBingeo } from "../context/BingeoContext";
import AdminMediaUpload from "./AdminMediaUpload";

const newTitle = (type = "Movie") => ({ title: "", type, meta: "", description: "", genre: "", image: "", portraitImage: "", videoSrc: "", episodes: [], published: true, launchAt: null });
const isReady = (item) => Boolean(item?.image?.startsWith("/api/media/posters/") && (item.type === "Movie"
  ? item.videoSrc?.startsWith("bingeo:video:") : item.episodes?.some((episode) => episode.videoSrc?.startsWith("bingeo:video:"))));
const isScheduled = (item) => Number.isFinite(item?.launchAt) && item.launchAt > Date.now();
const launchTimeLabel = (timestamp) => new Date(timestamp).toLocaleString();
const localDateTimeValue = (timestamp) => {
  if (!Number.isFinite(timestamp)) return "";
  const date = new Date(timestamp - new Date(timestamp).getTimezoneOffset() * 60_000);
  return date.toISOString().slice(0, 16);
};

export default function AdminContentEditor() {
  const { refreshCatalog } = useBingeo();
  const location = useLocation();
  const navigate = useNavigate();
  const { id: routeId, type: routeType } = useParams();
  const isEditView = location.pathname.endsWith("/Edit");
  const addOpen = location.pathname === "/Admin/Content/Add";
  const isUploadView = location.pathname.endsWith("/Upload");
  const isTitleView = location.pathname.endsWith("/View");
  const editorOpen = Boolean(routeType || isEditView || isUploadView);
  const libraryOpen = !editorOpen && !isTitleView;
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const addDialog = useRef(null);
  const [form, setForm] = useState(newTitle);
  const [season, setSeason] = useState(1);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploads, setUploads] = useState([]);
  const [episodeQueue, setEpisodeQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [queueToken, setQueueToken] = useState(0);
  const [queueRunning, setQueueRunning] = useState(false);
  const [queueError, setQueueError] = useState("");
  const [queueMessage, setQueueMessage] = useState("");
  const [queueSavedTitle, setQueueSavedTitle] = useState(null);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => (type === "All" || item.type === type) &&
      [item.title, item.type, item.meta, item.genre, item.description].some((value) => String(value || "").toLowerCase().includes(search)),
    );
  }, [items, query, type]);
  const selected = items.find((item) => item.id === selectedId);
  const changed = JSON.stringify(form) !== JSON.stringify(selected || newTitle(form.type));
  const seasons = [...new Set(form.episodes.map((episode) => episode.season))].sort((a, b) => a - b);
  const uploadDisabled = busy;

  useEffect(() => {
    if (addOpen && !addDialog.current?.open) addDialog.current?.showModal();
    else if (!addOpen && addDialog.current?.open) addDialog.current.close();
  }, [addOpen]);

  const load = async (preferredId) => {
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load content.");
    setItems(data.titles);
    const requestedId = routeId ? Number(routeId) : preferredId ?? Number(sessionStorage.getItem("admin-selected-title"));
    const next = routeType ? null : data.titles.find((item) => item.id === requestedId) || (!routeId && data.titles[0]);
    setSelectedId(next?.id ?? null);
    setForm(next || newTitle(routeType?.toLowerCase() === "series" ? "Series" : "Movie"));
    setSeason(Math.min(...(next?.episodes?.length ? next.episodes.map((episode) => episode.season) : [1])));
  };
  const refreshTitleMedia = async (id) => {
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not refresh the uploaded files.");
    const fresh = data.titles.find((item) => item.id === id);
    if (fresh) {
      setItems(data.titles);
      setForm((current) => ({ ...current, image: fresh.image, portraitImage: fresh.portraitImage, videoSrc: fresh.videoSrc,
        episodes: current.episodes.map((episode) => ({ ...episode, videoSrc: fresh.episodes.find((entry) => entry.season === episode.season && entry.number === episode.number)?.videoSrc || episode.videoSrc })) }));
    }
    await refreshCatalog();
  };
  useEffect(() => {
    load().catch((reason) => setError(reason.message)).finally(() => setLoading(false));
    fetch("/api/admin/uploads/cleanup", { method: "POST" }).catch(() => {});
  }, []);
  useEffect(() => {
    if (loading) return;
    if (routeType) {
      setSelectedId(null);
      setForm(newTitle(routeType.toLowerCase() === "series" ? "Series" : "Movie"));
      setSeason(1);
    } else if (routeId) {
      const item = items.find((entry) => entry.id === Number(routeId));
      if (item) {
        setSelectedId(item.id);
        setForm(item);
        setSeason(Math.min(...(item.episodes?.length ? item.episodes.map((episode) => episode.season) : [1])));
      } else navigate("/Home", { replace: true });
    } else {
      setSelectedId(null);
      setForm(newTitle());
    }
  }, [location.pathname, loading]);
  useEffect(() => {
    let active = true;
    const update = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/admin/content");
        if (!response.ok) return;
        const data = await response.json();
        if (active) setItems(data.titles);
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
    if (editorOpen && changed && !window.confirm("Discard unsaved edits?")) return false;
    if (item?.id) sessionStorage.setItem("admin-selected-title", item.id);
    else sessionStorage.removeItem("admin-selected-title");
    setSelectedId(item?.id ?? null);
    setForm(item || newTitle(newType));
    navigate(item?.id ? `/Admin/Content/${item.id}/Edit` : `/Admin/Content/Add/${newType}`);
    window.scrollTo({ top: 0, behavior: "instant" });
    setSeason(Math.min(...(item?.episodes?.length ? item.episodes.map((episode) => episode.season) : [1])));
    setError("");
    setNotice("");
    return true;
  };
  const request = async (path, method, body) => {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save content.");
    return data;
  };
  const saveTitle = async (stayOnPage = false, payload = form, existingId = selected?.id) => {
    if (!payload.title.trim() || !payload.meta.trim()) { const reason = new Error("Enter a title and release details before choosing a file."); setError(reason.message); throw reason; }
    setBusy(true); setError("");
    try {
      const data = await request(existingId ? `/api/admin/content/${existingId}` : "/api/admin/content", existingId ? "PUT" : "POST", payload);
      setItems((current) => current.some((item) => item.id === data.title.id)
        ? current.map((item) => item.id === data.title.id ? data.title : item) : [...current, data.title]);
      setSelectedId(data.title.id); setForm(data.title);
      sessionStorage.setItem("admin-selected-title", data.title.id);
      refreshCatalog(); setNotice(`${data.title.title} saved.`);
      if (!stayOnPage) navigate(`/Admin/Content/${data.title.id}/Edit`, { replace: true });
      return data.title;
    } catch (reason) { setError(reason.message); throw reason; }
    finally { setBusy(false); }
  };
  const save = async (event) => { event.preventDefault(); try { await saveTitle(); } catch { /* The form displays the error. */ } };
  const remove = async (item = selected) => {
    if (!item || !window.confirm(`Delete ${item.title}? This removes it from the viewer catalog.`)) return;
    setBusy(true); setError("");
    try {
      await request(`/api/admin/content/${item.id}`, "DELETE");
      const remaining = items.filter((entry) => entry.id !== item.id);
      setItems(remaining); setSelectedId(remaining[0]?.id ?? null); setForm(remaining[0] || newTitle());
      navigate("/Admin/Content");
      if (remaining[0]) sessionStorage.setItem("admin-selected-title", remaining[0].id);
      else sessionStorage.removeItem("admin-selected-title");
      setSeason(Math.min(...(remaining[0]?.episodes?.length ? remaining[0].episodes.map((episode) => episode.season) : [1])));
      refreshCatalog(); setNotice("Title deleted.");
    }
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
  const queueEpisodeFiles = async (fileList) => {
    const files = [...fileList];
    if (!files.length) return;
    setQueueRunning(true);
    setQueueMessage("Saving series details before uploading episodes...");
    let savedTitle = selected;
    try { if (!selected || changed) savedTitle = await saveTitle(true); }
    catch { setQueueRunning(false); setQueueMessage("Save the series details before starting the episode queue."); return; }
    const episodes = [...form.episodes];
    const queued = [];
    const reserved = new Set();
    let number = Math.max(0, ...episodes.filter((entry) => entry.season === season).map((entry) => entry.number));
    for (const file of files) {
      let episode = episodes.find((entry) => entry.season === season && !entry.videoSrc && !reserved.has(`${entry.season}:${entry.number}`));
      if (!episode) {
        number += 1;
        episode = { season, number, title: file.name.replace(/\.[^.]+$/, "").slice(0, 100) || `Episode ${number}`, description: "", image: "", videoSrc: "" };
        episodes.push(episode);
      }
      const key = `${episode.season}:${episode.number}`;
      reserved.add(key);
      queued.push({ key, file });
    }
    setForm((current) => ({ ...current, episodes }));
    setQueueMessage("Saving queued episodes before upload...");
    try { savedTitle = await saveTitle(true, { ...form, episodes }, savedTitle.id); }
    catch { setQueueRunning(false); setQueueMessage("Could not save the episode queue. Please try again."); return; }
    setQueueSavedTitle(savedTitle);
    setEpisodeQueue(queued);
    setQueueIndex(0);
    setQueueError("");
    setQueueMessage(`${queued.length} episode${queued.length === 1 ? "" : "s"} queued for Season ${season}.`);
    setQueueToken((current) => current + 1);
    setQueueRunning(true);
  };
  const finishQueuedEpisode = () => {
    const nextIndex = queueIndex + 1;
    setQueueIndex(nextIndex);
    setQueueError("");
    if (nextIndex >= episodeQueue.length) {
      setQueueRunning(false);
      setQueueMessage(`${episodeQueue.length} episode${episodeQueue.length === 1 ? "" : "s"} uploaded and saved.`);
      if (queueSavedTitle?.id) navigate(`/Admin/Content/${queueSavedTitle.id}/Edit`, { replace: true });
    } else setQueueMessage(`Saved ${nextIndex} of ${episodeQueue.length} episodes. Uploading the next episode...`);
  };
  const pauseEpisodeQueue = (message) => { setQueueRunning(false); setQueueError(message); };

  return <>
    <dialog ref={addDialog} className="admin-add-dialog" aria-labelledby="admin-add-title" onClose={() => { if (addOpen) navigate("/Admin/Content"); }}>
      <div className="admin-add-head"><h2 id="admin-add-title">Add content</h2><button type="button" onClick={() => navigate("/Admin/Content")} aria-label="Close">×</button></div>
      <p>Choose what you want to add.</p>
      <div className="admin-add-options">
        <button type="button" onClick={() => choose(null, "Movie")}><strong>Movie</strong><span>Add artwork and one video file</span></button>
        <button type="button" onClick={() => choose(null, "Series")}><strong>Series</strong><span>Add seasons and episode files</span></button>
      </div>
    </dialog>
    {error && <p className="admin-error" role="alert">{error}</p>}{notice && <p className="admin-cms-notice" role="status">{notice}</p>}
    <div className={`admin-layout admin-cms-layout${libraryOpen ? " is-library-view" : ""}`}>
      {libraryOpen && <section className="admin-users" aria-label="Content catalog">
        <label className="admin-search"><span className="sr-only">Search titles as you type</span><input type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" /></label>
        <div className="admin-cms-filter" role="group" aria-label="Filter titles">{["All", "Movie", "Series"].map((option) => <button key={option} type="button" className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option === "Movie" ? "Movies" : option}</button>)}</div>
        <div className="admin-cms-list">{loading ? <p className="admin-message">Loading content...</p> : filtered.length ? filtered.map((item) => <article className="admin-catalog-card" key={item.id}>
          <button type="button" className="admin-catalog-art" onClick={() => navigate(`/Admin/Content/${item.id}/View`)} aria-label={`View ${item.title}`}><picture>{item.portraitImage && <source media="(max-width: 680px)" srcSet={item.portraitImage} />}{(item.image || item.portraitImage) && <img src={item.image || item.portraitImage} alt="" loading="lazy" />}</picture></button>
          <div className="admin-catalog-info"><h3>{item.title}</h3><p>{item.type} · {item.meta}</p><span className={item.published && isReady(item) && !isScheduled(item) ? "is-live" : ""}>{!item.published ? "Unpublished" : isScheduled(item) ? `Scheduled · ${launchTimeLabel(item.launchAt)}` : isReady(item) ? "Live" : "Waiting for files"}</span></div>
          <div className="admin-catalog-operations"><button type="button" onClick={() => navigate(`/Admin/Content/${item.id}/View`)}>View</button><button type="button" disabled={busy} onClick={() => remove(item)}>Delete</button></div>
        </article>) : <p className="admin-message">{query.trim() ? "No matching titles." : "No titles yet. Add your first movie or series."}</p>}</div>
      </section>}
      {isTitleView && (loading ? <p className="admin-message">Loading title...</p> : selected ? <section className="admin-details admin-cms-editor admin-title-view" aria-label="Content details">
        <button type="button" className="admin-editor-back" onClick={() => navigate("/Admin/Content")}>Back to content library</button>
        <div className="admin-title-view-head"><div><span>{selected.type}</span><h2>{selected.title}</h2><p>{selected.meta}{selected.genre ? ` · ${selected.genre}` : ""}</p></div><button type="button" onClick={() => choose(selected)}>Edit</button></div>
        {selected.description && <p className="admin-title-description">{selected.description}</p>}
        <div className="admin-title-artwork">
          {selected.image && <figure><img src={selected.image} alt={`${selected.title} landscape artwork`} /><figcaption>Landscape artwork</figcaption></figure>}
          {selected.portraitImage && <figure><img src={selected.portraitImage} alt={`${selected.title} portrait artwork`} /><figcaption>Portrait artwork</figcaption></figure>}
        </div>
        <section className="admin-title-files"><div className="admin-editor-block-head"><div><h3>{selected.type === "Series" ? "Episodes" : "Video"}</h3><p>{selected.type === "Series" ? `${selected.episodes?.length || 0} episodes` : "Title video"}</p></div><button type="button" onClick={() => navigate(`/Admin/Content/${selected.id}/Upload`)}>Open File Manager</button></div>
          {selected.type === "Movie" ? selected.videoSrc?.startsWith("https://") ? <video controls preload="metadata" src={selected.videoSrc} /> : <div className="admin-video-frame"><Film aria-hidden="true" /><span>Video frame</span><small>Preview this stored video from the player.</small></div> : selected.episodes?.length ? <ul>{selected.episodes.map((episode) => <li key={`${episode.season}:${episode.number}`}><span>Season {episode.season}, episode {episode.number}: {episode.title}</span>{episode.videoSrc?.startsWith("https://") ? <video controls preload="metadata" src={episode.videoSrc} /> : <div className="admin-video-frame"><Film aria-hidden="true" /><span>Video frame</span></div>}</li>)}</ul> : <p>No episodes added.</p>}
        </section>
      </section> : null)}
      {editorOpen && <section className="admin-details admin-cms-editor" aria-label="Content editor">
        <button type="button" className="admin-editor-back" onClick={() => { if (!changed || window.confirm("Discard unsaved edits?")) navigate(isUploadView ? `/Admin/Content/${selectedId}/Edit` : "/Admin/Content"); }}>{isUploadView ? "Back to title details" : "Back to content library"}</button>
        <div className="admin-details-head"><div><span>{form.type.toUpperCase()} WORKSPACE</span><h2>{form.title || (selected ? `Edit ${form.type.toLowerCase()}` : `New ${form.type.toLowerCase()}`)}</h2><p>{selected ? `Title ${selected.id}` : form.type === "Series" ? "Add the series details, artwork, and episodes" : "Add the movie details, artwork, and video"}</p></div><span className={`admin-title-status ${form.published && isReady(form) && !isScheduled(form) ? "is-live" : ""}`}>{!form.published ? "Unpublished" : isScheduled(form) ? "Scheduled" : isReady(form) ? "Live" : "Waiting for files"}</span></div>
        {!isUploadView && <div className="admin-cms-preview"><div className="admin-cms-poster"><picture>{form.portraitImage && <source media="(max-width: 680px)" srcSet={form.portraitImage} />}{form.image ? <img src={form.image} alt="" /> : <span>Image preview</span>}</picture></div><div><span>{form.type}</span><h3>{form.title || "Untitled"}</h3><p>{form.meta || (form.type === "Series" ? "Release year" : "Release and runtime")}{form.type === "Series" && seasons.length > 0 ? ` · ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"}` : ""}</p><p>{form.description || "Description"}</p></div></div>}
        <form className="admin-cms-form" onSubmit={save} noValidate>
          {!isUploadView && <section className="admin-editor-block" aria-labelledby="admin-details-label">
          <div className="admin-editor-block-head"><h3 id="admin-details-label">Details</h3><p>These details appear beside the artwork.</p></div>
          <label>Title<input required maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>{form.type === "Series" ? "Release year" : "Release year and runtime"}<input required maxLength={60} placeholder={form.type === "Series" ? "2026" : "2026 • 2h 10m"} value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} /></label>
          <label>Description<textarea rows={4} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          </section>}
          <section className="admin-editor-block admin-media-panel" aria-labelledby="admin-files-label">
          <div className="admin-editor-block-head"><h3 id="admin-files-label">Files</h3><p>Published titles appear on Home when their artwork and video are ready.</p>{selected && !isUploadView && <button type="button" onClick={() => navigate(`/Admin/Content/${selected.id}/Upload`)}>Open file manager</button>}</div>
          <div className="admin-media-grid">
          <AdminMediaUpload key="poster" title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="poster" latestJob={latestUpload("poster")} disabled={uploadDisabled}
            onReady={refreshTitleMedia} />
          <AdminMediaUpload key="portrait" title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="portrait" latestJob={latestUpload("portrait")} disabled={uploadDisabled}
            onReady={refreshTitleMedia} />
          {form.type === "Movie" && <AdminMediaUpload key="movie-video" title={selected} ensureSaved={changed || !selected ? saveTitle : async () => selected} kind="video" latestJob={latestUpload("video")} disabled={uploadDisabled}
            onReady={refreshTitleMedia} />}
          </div>
          {form.type === "Series" && <section className="admin-episodes" aria-labelledby="admin-episodes-title">
            <div className="admin-episodes-head"><div><h3 id="admin-episodes-title">Seasons and episodes</h3><p>Add episodes individually or queue multiple video files for this season.</p></div><div className="admin-episode-queue-actions"><label className="admin-queue-picker">Queue video files<input type="file" accept="video/mp4,.mp4" multiple disabled={queueRunning} onChange={(event) => { queueEpisodeFiles(event.target.files || []); event.target.value = ""; }} /></label><button type="button" onClick={addSeason} disabled={queueRunning}>Add season</button></div></div>
            {seasons.length > 0 && <div className="admin-season-tabs" role="group" aria-label="Choose season">{seasons.map((number) => <button key={number} type="button" disabled={queueRunning} className={season === number ? "active" : ""} aria-pressed={season === number} onClick={() => setSeason(number)}>Season {number} <span>{form.episodes.filter((episode) => episode.season === number).length}</span></button>)}</div>}
            {(queueMessage || queueError) && <div className={`admin-queue-status${queueError ? " has-error" : ""}`} role="status"><span>{queueError || `${queueMessage}${queueRunning ? ` (${queueIndex + 1}/${episodeQueue.length})` : ""}`}</span>{queueError && <button type="button" onClick={() => { setQueueError(""); setQueueRunning(true); setQueueToken((current) => current + 1); }}>Retry episode</button>}</div>}
            {form.episodes.length ? form.episodes.map((episode, index) => episode.season === season && <fieldset className="admin-episode" key={`${episode.season}:${episode.number}`}>
              <legend>Season {episode.season}, episode {episode.number}</legend>
              <div className="admin-episode-fields">
                <label>Season<input type="number" value={episode.season} readOnly /></label>
                <label>Episode number<input type="number" value={episode.number} readOnly /></label>
                <label className="admin-episode-wide">Episode title<input required maxLength={100} value={episode.title} onChange={(event) => updateEpisode(index, "title", event.target.value)} /></label>
                <div className="admin-episode-wide"><AdminMediaUpload key={`${episode.season}-${episode.number}`} title={selected || queueSavedTitle} ensureSaved={queueSavedTitle ? async () => queueSavedTitle : changed || !selected ? saveTitle : async () => selected} kind="video" episode={episode} latestJob={latestUpload("video", episode)} disabled={uploadDisabled}
                  queuedFile={queueRunning && episodeQueue[queueIndex]?.key === `${episode.season}:${episode.number}` ? episodeQueue[queueIndex].file : undefined} queueToken={queueToken} onQueueComplete={finishQueuedEpisode} onQueueError={pauseEpisodeQueue} onReady={refreshTitleMedia} /></div>
              </div><button className="admin-episode-remove" type="button" disabled={queueRunning} onClick={() => setForm((current) => ({ ...current, episodes: current.episodes.filter((_, position) => position !== index) }))}>Remove episode</button>
            </fieldset>) : <p className="admin-message">Start with season 1.</p>}
            {seasons.length > 0 && <button className="admin-add-episode" type="button" disabled={queueRunning} onClick={() => addEpisode()}>Add episode to season {season}</button>}
          </section>}
          </section>
          {!isUploadView && <section className="admin-editor-block admin-publish-panel">
            <div className="admin-editor-block-head"><h3>Viewer access</h3><p>Control when this title appears on the website.</p></div>
            <label className="admin-launch-time">Launch date and time <span>Uses your device's local time. Leave blank to publish as soon as files are ready.</span><input type="datetime-local" value={localDateTimeValue(form.launchAt)} onChange={(event) => setForm({ ...form, launchAt: event.target.value ? new Date(event.target.value).getTime() : null })} /></label>
            <label className="admin-cms-check"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /><span><strong>Publish to viewers</strong><small>Viewers can see it when its files are ready and the launch time has arrived.</small></span></label>
          </section>}
          {!isUploadView && <div className="admin-cms-form-actions"><span>{changed ? "Unsaved changes" : selected ? "All changes saved" : "Save to create this title"}</span>{selected && <button className="admin-delete-title" type="button" disabled={busy} onClick={() => remove()}>Delete Title</button>}<button type="submit" disabled={busy}>{busy ? "Saving..." : `Save ${form.type}`}</button></div>}
        </form>
      </section>}
    </div>
  </>;
}
