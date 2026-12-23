import Brand from './Brand'

export default function RouteLoader() {
  return (
    <main className="route-loader" aria-label="Loading page">
      <div className="route-loader-brand"><Brand /></div>
      <span className="route-loader-line" aria-hidden="true" />
      <span className="sr-only">Loading page</span>
    </main>
  )
}
