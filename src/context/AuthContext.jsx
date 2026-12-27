import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);
const offlineUserKey = "istrem-offline-user";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active) return;
        if (data?.user) { localStorage.setItem(offlineUserKey, JSON.stringify({ ...data.user, role: "user", offline: true })); setSession(data.user); }
        else { localStorage.removeItem(offlineUserKey); setSession(null); }
      })
      .catch(() => {
        if (!active) return;
        try { const cached = JSON.parse(localStorage.getItem(offlineUserKey) || "null"); setSession(cached?.id ? { ...cached, role: "user", offline: true } : null); } catch { setSession(null); }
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
        setSession((current) => JSON.stringify(current) !== JSON.stringify(data.user) ? data.user : current);
        localStorage.setItem(offlineUserKey, JSON.stringify({ ...data.user, role: "user", offline: true }));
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
        setSession(data.user);
        localStorage.setItem(offlineUserKey, JSON.stringify({ ...data.user, role: "user", offline: true }));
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

  const signIn = async (email, password) => {
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) return { ok: false, error: data.error || "Sign in failed." };
      setSession(data.user);
      localStorage.setItem(offlineUserKey, JSON.stringify({ ...data.user, role: "user", offline: true }));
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
      setSession(data.user);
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
