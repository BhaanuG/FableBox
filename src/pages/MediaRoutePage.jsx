import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useBingeo } from '../context/BingeoContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getMediaBySlug } from '../utils/mediaRoutes'

export default function MediaRoutePage({ mode }) {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { setDetail, setPlaying } = useBingeo()
  const item = getMediaBySlug(slug || '')

  useDocumentTitle(item ? `${item.title} | Bingeo` : 'Movie Not Found | Bingeo')

  useEffect(() => {
    if (!item) {
      navigate('/Movies', { replace: true })
      return
    }

    if (mode === 'watch') {
      setDetail(null)
      setPlaying(item)
    } else {
      setPlaying(null)
      setDetail(item)
    }
  }, [item, mode, navigate, setDetail, setPlaying])

  return null
}

export function MovieRoutePage() {
  return <MediaRoutePage mode="details" />
}

export function WatchRoutePage() {
  return <MediaRoutePage mode="watch" />
}
