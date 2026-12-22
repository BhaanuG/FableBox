import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import RouteLoader from '../components/common/RouteLoader'

export default function ProtectedRoute() {
  const { session, authLoading } = useAuth()
  const location = useLocation()
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  if (authLoading) return <RouteLoader />

  if (!session) {
    return <Navigate to="/Sign-In" replace state={{ from: location.pathname }} />
  }

  if ((!online || session.offline) && location.pathname !== "/Downloads") return <Navigate to="/Downloads" replace />;

  return <Outlet />
}
