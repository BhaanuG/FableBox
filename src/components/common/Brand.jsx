export default function Brand({ compact = false }) {
  return (
    <div className="brand" aria-label="Bingeo">
      <span className="brand-mark"><i /><i /><i /></span>
      {!compact && <span>Bingeo</span>}
    </div>
  )
}
