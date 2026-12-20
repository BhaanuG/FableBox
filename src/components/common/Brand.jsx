export default function Brand({ compact = false }) {
  return (
    <div className="brand" aria-label="Fable Box">
      <span className="brand-mark"><i /><i /><i /></span>
      {!compact && <img className="brand-wordmark" src="/fable-box-wordmark.svg" alt="Fable Box" />}
    </div>
  )
}
