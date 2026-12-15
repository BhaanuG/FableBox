import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import RouteLoader from '../components/common/RouteLoader'

export default function ProtectedRoute() {
  const { session, authLoading } = useAuth()
  const location = useLocation()

  if (authLoading) return <RouteLoader />

  if (!session) {
    return <Navigate to="/Sign-In" replace state={{ from: location.pathname }} />
  }

  if (session.offline && location.pathname !== "/Downloads") return <Navigate to="/Downloads" replace />;

  return <Outlet />
}
