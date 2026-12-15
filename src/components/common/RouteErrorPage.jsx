export default function RouteErrorPage() {
  return (
    <main className="empty-state not-found">
      <h2>Page unavailable</h2>
      <p>This page could not load. Check your connection and try again.</p>
      <button className="primary-btn" onClick={() => window.location.reload()}>Try Again</button>
      <a href="/Home">Return Home</a>
    </main>
  );
}
