import ArrowUpRight from 'lucide-react/icons/arrow-up-right'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function DownloadsPage() {
  useDocumentTitle('Downloads | Bingeo')
  const navigate = useNavigate()

  return (
    <div className="library-page downloads-page">
      <div className="library-head">
        <span>On This Device</span>
        <h1>Downloads</h1>
        <p>Offline viewing is not available in this preview.</p>
      </div>
      <div className="empty-state downloads-empty">
        <h2>No Downloads Yet</h2>
        <p>When offline viewing is supported, saved titles will appear here.</p>
        <button className="primary-btn" onClick={() => navigate('/Discover')}>Explore Titles <ArrowUpRight size={16} /></button>
      </div>
    </div>
  )
}
