export default function Brand({ compact = false }) {
  return (
    <div className="brand" aria-label="Fable Box">
      <span className="brand-mark"><i /><i /><i /></span>
      {!compact && <span className="brand-wordmark">FABLE BOX</span>}
    </div>
  )
}
