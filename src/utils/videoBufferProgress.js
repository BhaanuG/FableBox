export function measuredLoadPercent(loaded, total) {
  if (!Number.isFinite(loaded) || !Number.isFinite(total) || loaded <= 0 || total <= 0) return null;
  return Math.min(100, (loaded / total) * 100);
}

export function formatLoadPercent(percent) {
  if (!Number.isFinite(percent) || percent <= 0) return "Loading";
  percent = Math.min(100, percent);
  return percent < 1 ? "<1%" : `${Math.floor(percent)}%`;
}
