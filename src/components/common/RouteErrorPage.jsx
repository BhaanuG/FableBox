import { useEffect, useState } from "react";
import { useLocation, useRouteError } from "react-router-dom";

export default function RouteErrorPage() {
  const error = useRouteError();
  const { pathname } = useLocation();
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const message = String(error?.message || error?.statusText || error || "");
    if (!/failed to fetch dynamically imported module|importing a module script failed|failed to load module script|chunkloaderror/i.test(message)) return;
    const key = `route-chunk-retry:${pathname}`;
    try {
      const lastRetry = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - lastRetry < 60_000) return;
      sessionStorage.setItem(key, String(Date.now()));
      setRefreshing(true);
      const timer = window.setTimeout(() => window.location.reload(), 250);
      return () => window.clearTimeout(timer);
    } catch { /* Keep the manual retry available when session storage is blocked. */ }
  }, [error, pathname]);

  if (refreshing) {
    return <main className="route-loader" role="status"><h1>Refreshing iStrem</h1><p>Loading the latest page…</p></main>;
  }

  return (
    <main className="empty-state not-found">
      <h2>Page unavailable</h2>
      <p>This page could not load. Check your connection and try again.</p>
      <button className="primary-btn" onClick={() => window.location.reload()}>Try Again</button>
      <a href="/Home">Return Home</a>
    </main>
  );
}
