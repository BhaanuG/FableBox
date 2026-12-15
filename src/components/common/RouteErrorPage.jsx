import { useEffect } from "react";
import { useLocation, useRouteError } from "react-router-dom";

export default function RouteErrorPage() {
  const error = useRouteError();
  const { pathname } = useLocation();
  useEffect(() => {
    const message = String(error?.message || error?.statusText || error || "");
    if (!/failed to fetch dynamically imported module|importing a module script failed|failed to load module script|chunkloaderror/i.test(message)) return;
    const key = `route-chunk-retry:${pathname}`;
    try {
      const lastRetry = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - lastRetry < 60_000) return;
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    } catch { /* Keep the manual retry available when session storage is blocked. */ }
  }, [error, pathname]);

  return (
    <main className="empty-state not-found">
      <h2>Page unavailable</h2>
      <p>This page could not load. Check your connection and try again.</p>
      <button className="primary-btn" onClick={() => window.location.reload()}>Try Again</button>
      <a href="/Home">Return Home</a>
    </main>
  );
}
