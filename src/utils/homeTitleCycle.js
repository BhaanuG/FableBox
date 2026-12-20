const shuffle = (items) => {
  for (let index = items.length - 1; index > 0; index--) {
    const next = Math.floor(Math.random() * (index + 1));
    [items[index], items[next]] = [items[next], items[index]];
  }
  return items;
};

export function nextHomeTitle(titles, userId, cycle = "home") {
  if (!titles.length) return null;
  const byId = new Map(titles.map((item) => [item.id, item]));
  const ids = [...byId.keys()];
  const key = `istrem-${cycle}-cycle:${userId || "guest"}`;
  let state;
  try { state = JSON.parse(localStorage.getItem(key) || "null"); } catch { state = null; }

  const known = new Set((state?.known || []).filter((id) => byId.has(id)));
  let remaining = (state?.remaining || []).filter((id) => byId.has(id));
  remaining = shuffle([...remaining, ...ids.filter((id) => !known.has(id))]);
  if (!remaining.length) {
    remaining = shuffle(ids);
    if (remaining.length > 1 && remaining[0] === state?.last) remaining.push(remaining.shift());
  }

  const id = remaining.shift();
  try { localStorage.setItem(key, JSON.stringify({ known: ids, remaining, last: id })); } catch { /* Continue with this selection if storage is unavailable. */ }
  return byId.get(id);
}
