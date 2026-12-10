import { useMemo, useState } from "react";
import { allTitles, seriesTitles } from "../data/catalog";

const original = allTitles.map((item) => ({ ...item, type: seriesTitles.some((series) => series.id === item.id) ? "Series" : "Movie" }));
const empty = { title: "", type: "Movie", meta: "", description: "", image: "" };

export default function AdminContentEditor() {
  const [items, setItems] = useState(original);
  const [selectedId, setSelectedId] = useState(original[0]?.id);
  const [form, setForm] = useState(original[0] || empty);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => items.filter((item) =>
    (type === "All" || item.type === type) && item.title.toLowerCase().includes(query.trim().toLowerCase()),
  ), [items, query, type]);
  const selected = items.find((item) => item.id === selectedId);
  const changed = selected ? JSON.stringify(form) !== JSON.stringify(selected) : Boolean(form.title || form.meta || form.description);

  const choose = (item) => {
    if (changed && !window.confirm("Discard unsaved edits?")) return;
    setSelectedId(item?.id ?? null);
    setForm(item || { ...empty, id: Math.max(100, ...items.map((entry) => entry.id)) + 1 });
    setNotice("");
  };

  const save = (event) => {
    event.preventDefault();
    const next = { ...form, title: form.title.trim(), meta: form.meta.trim(), description: form.description.trim() };
    if (!next.title || !next.meta) return;
    setItems((current) => current.some((item) => item.id === next.id)
      ? current.map((item) => item.id === next.id ? next : item)
      : [...current, next]);
    setSelectedId(next.id);
    setForm(next);
    setNotice("Draft updated for this session. It is not visible to viewers.");
  };

  const remove = () => {
    if (!selected || !window.confirm(`Remove ${selected.title} from this preview?`)) return;
    const next = items.filter((item) => item.id !== selected.id);
    setItems(next);
    setSelectedId(next[0]?.id ?? null);
    setForm(next[0] || empty);
    setNotice("Title removed from this preview. Viewers still see the current catalog.");
  };

  const reset = () => {
    if (!window.confirm("Discard all changes in this preview?")) return;
    setItems(original);
    setSelectedId(original[0]?.id ?? null);
    setForm(original[0] || empty);
    setNotice("Preview reset to the current catalog.");
  };

  return <>
    <div className="admin-cms-note" role="status">
      <strong>Preview only</strong>
      <span>Changes disappear on refresh. Publishing and file uploads will be available after Bloomp is connected.</span>
    </div>
    <div className="admin-cms-actions">
      <button type="button" onClick={() => choose(null)}>Add title</button>
      <button type="button" onClick={reset}>Reset preview</button>
      <span>{items.length} titles in preview</span>
    </div>
    {notice && <p className="admin-cms-notice" role="status">{notice}</p>}
    <div className="admin-layout admin-cms-layout">
      <section className="admin-users" aria-label="Content catalog">
        <label className="admin-search"><span className="sr-only">Search titles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" /></label>
        <div className="admin-cms-filter" role="group" aria-label="Filter titles">
          {["All", "Movie", "Series"].map((option) => <button key={option} type="button" className={type === option ? "active" : ""} aria-pressed={type === option} onClick={() => setType(option)}>{option === "Movie" ? "Movies" : option}</button>)}
        </div>
        <div className="admin-user-list admin-cms-list">
          {filtered.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => choose(item)}>
            <span className="admin-cms-thumb">{item.image ? <img src={item.image} alt="" /> : "No image"}</span>
            <span><b>{item.title}</b><small>{item.type} · {item.meta}</small></span>
          </button>)}
          {!filtered.length && <p className="admin-message">No matching titles.</p>}
        </div>
      </section>
      <section className="admin-details" aria-label="Content editor">
        <div className="admin-details-head"><div><span>CONTENT EDITOR</span><h2>{selected ? "Edit title" : "Add title"}</h2><p>Review the details before saving this preview.</p></div></div>
        <div className="admin-cms-preview">
          <div className="admin-cms-poster">{form.image ? <img src={form.image} alt="" /> : <span>Poster added with Bloomp</span>}</div>
          <div><span>{form.type}</span><h3>{form.title || "Untitled"}</h3><p>{form.meta || "Add release and runtime"}</p><p>{form.description || "Add a description for viewers."}</p></div>
        </div>
        <form className="admin-cms-form" onSubmit={save}>
          <label>Title<input required maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option>Movie</option><option>Series</option></select></label>
          <label>Release and runtime<input required maxLength={60} placeholder="2026 • 2h 10m" value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} /></label>
          <label>Description<textarea rows={4} maxLength={600} value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <div className="admin-cms-form-actions"><button type="submit">Save preview</button>{selected && <button type="button" onClick={remove}>Remove from preview</button>}</div>
        </form>
      </section>
    </div>
  </>;
}
