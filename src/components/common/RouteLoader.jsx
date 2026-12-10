import Brand from './Brand'

export default function RouteLoader() {
  return (
    <main className="route-loader" aria-label="Loading page">
      <Brand />
      <div className="route-skeleton" aria-hidden="true">
        <div className="route-skeleton-hero" />
        <div className="route-skeleton-row">
          {Array.from({ length: 5 }, (_, index) => <div key={index} />)}
        </div>
      </div>
      <span className="sr-only">Loading page</span>
    </main>
  )
}
