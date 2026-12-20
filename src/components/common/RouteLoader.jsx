export default function RouteLoader() {
  return (
    <main className="route-loader" aria-label="Loading page">
      <img className="route-loader-wordmark" src="/fable-box-wordmark.svg" alt="Fable Box" />
      <span className="route-loader-line" aria-hidden="true" />
      <span className="sr-only">Loading page</span>
    </main>
  )
}
