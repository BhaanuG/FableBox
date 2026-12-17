import { useRouteError } from "react-router-dom";

export default function RouteErrorPage() {
  const error = useRouteError();
  const message = error?.statusText || error?.message;

  return (
    <main className="empty-state not-found">
      <h2>Something went wrong</h2>
      <p>{message || "This page could not be opened."}</p>
      <a href="/Home">Return Home</a>
    </main>
  );
}
