import { useNavigate } from 'react-router-dom'
import Brand from '../components/common/Brand'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page Not Found | Fable Box')

  const navigate = useNavigate()
  return (
    <div className="empty-state not-found">
      <Brand compact /><h2>Signal Lost</h2><p>The Page You Requested Is Outside Our Library.</p>
      <button className="primary-btn" onClick={() => navigate('/Home')}>Return Home</button>
    </div>
  )
}
