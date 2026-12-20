import Brand from './Brand'

export default function RouteLoader({ wordmark = false }) {
  return (
    <main className="route-loader" aria-label="Loading page">
      <div className="route-loader-brand">
        {wordmark ? <img className="signin-wordmark" src="/fable-box-wordmark.svg" alt="Fable Box" /> : <Brand />}
      </div>
      <span className="route-loader-line" aria-hidden="true" />
      <span className="sr-only">Loading page</span>
    </main>
  )
}
