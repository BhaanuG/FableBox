// Offline convenience is device-local, not DRM. Never grant admin UI from cache.
export function readOfflineSession(raw, now = Date.now()) {
  try {
    const cached = JSON.parse(raw || "null");
    if (!cached?.id || !Number.isFinite(cached.sessionExpiresAt) || cached.sessionExpiresAt <= now) return null;
    return { ...cached, role: "user", offline: true };
  } catch { return null; }
}

export function offlineSessionRecord(user, sessionExpiresAt, now = Date.now()) {
  if (!user?.id || !Number.isFinite(sessionExpiresAt) || sessionExpiresAt <= now) return null;
  return { ...user, sessionExpiresAt, role: "user", offline: true };
}
