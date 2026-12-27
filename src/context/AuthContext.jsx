import { createContext, useContext, useEffect, useState } from "react";
import { offlineSessionRecord, readOfflineSession } from "../utils/offlineSession.js";

const AuthContext = createContext(null);
const offlineUserKey = "istrem-offline-user";
function onlineSession(data) {
  return data?.user ? { ...data.user, sessionExpiresAt: data.sessionExpiresAt } : null;
}
function cacheOffline(data) {
  const record = offlineSessionRecord(data.user, data.sessionExpiresAt);
  if (record) localStorage.setItem(offlineUserKey, JSON.stringify(record));
  else localStorage.removeItem(offlineUserKey);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active) return;
        if (data?.user) { cacheOffline(data); setSession(onlineSession(data)); }
        else { localStorage.removeItem(offlineUserKey); setSession(null); }
      })
      .catch(() => {
        if (!active) return;
        try { setSession(readOfflineSession(localStorage.getItem(offlineUserKey))); } catch { setSession(null); }
      })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session?.id || session.offline) return;
    let active = true;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/me");
        if (response.status === 401 || response.status === 403) {
          if (active) {
            localStorage.removeItem(offlineUserKey);
            setSession(null);
          }
          return;
        }
        if (!response.ok) return;
        const data = await response.json();
        if (!active || !data.user?.id) return;
        const next = onlineSession(data);
        setSession((current) => JSON.stringify(current) !== JSON.stringify(next) ? next : current);
        cacheOffline(data);
      } catch { /* Keep the current signed-in session during brief network loss. */ }
    };
    const onStorage = (event) => { if (event.key === offlineUserKey) refresh(); };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [session?.id, session?.offline]);

  useEffect(() => {
    if (!session?.offline) return undefined;
    let active = true;
    const reconnect = async () => {
      try {
        const response = await fetch("/api/me");
        if (!active) return;
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem(offlineUserKey);
          setSession(null);
          return;
        }
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;
        setSession(onlineSession(data));
        cacheOffline(data);
      } catch { /* Keep the device library available until the session can reconnect. */ }
    };
    const onStorage = (event) => {
      if (event.key !== offlineUserKey) return;
      try { if (JSON.parse(event.newValue || "null")?.id !== session.id) setSession(null); } catch { setSession(null); }
    };
    window.addEventListener("online", reconnect);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener("online", reconnect);
      window.removeEventListener("storage", onStorage);
    };
  }, [session?.id, session?.offline]);

  useEffect(() => {
    if (!session?.id || !Number.isFinite(session.sessionExpiresAt)) return undefined;
    const expiresAt = session.sessionExpiresAt;
    const expire = () => {
      // Don't erase a different account's cache if another tab signed in meanwhile.
      try {
        const cached = JSON.parse(localStorage.getItem(offlineUserKey) || "null");
        if (cached?.id === session.id && cached.sessionExpiresAt === expiresAt) localStorage.removeItem(offlineUserKey);
      } catch { /* Storage is optional. */ }
      setSession((current) => current?.id === session.id && current.sessionExpiresAt === expiresAt ? null : current);
    };
    const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session?.id, session?.sessionExpiresAt]);

  const signIn = async (email, password) => {
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) return { ok: false, error: data.error || "Sign in failed." };
      setSession(onlineSession(data));
      cacheOffline(data);
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: "Unable to reach the server. Try again." };
    }
  };

  const signOut = async () => {
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      if (!response.ok) return false;
      setSession(null);
      localStorage.removeItem(offlineUserKey);
      return true;
    } catch { return false; }
  };

  const updateDisplayName = async (name) => {
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name }),
      });
      if (!response.ok) return false;
      const data = await response.json();
      setSession((current) => current?.id === data.user?.id ? { ...data.user, sessionExpiresAt: current.sessionExpiresAt } : current);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ session, authLoading, signIn, signOut, updateDisplayName }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
