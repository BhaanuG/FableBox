export default function Brand({ compact = false }) {
  return (
    <div className="brand" aria-label="IStrem">
      <span className="brand-mark"><i /><i /><i /></span>
      {!compact && <span>IStrem</span>}
    </div>
  )
}
