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
        try { setSession(JSON.parse(localStorage.getItem(offlineUserKey) || "null")); } catch { setSession(null); }
      })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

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
