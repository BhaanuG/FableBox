import { useEffect, useState } from 'react'
import { RouterProvider } from 'react-router-dom'
import { BingeoProvider } from '../context/BingeoContext'
import { AuthProvider } from '../context/AuthContext'
import RouteLoader from '../components/common/RouteLoader'
import { router } from './routes'

export default function App() {
  const [starting, setStarting] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setStarting(false), 1000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <AuthProvider>
      <BingeoProvider>
        <RouterProvider router={router} />
        {starting && <div className="startup-overlay"><RouteLoader /></div>}
      </BingeoProvider>
    </AuthProvider>
  )
}
