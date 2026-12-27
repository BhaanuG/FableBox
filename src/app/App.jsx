import { RouterProvider } from 'react-router-dom'
import { BingeoProvider } from '../context/BingeoContext'
import { AuthProvider, useAuth } from '../context/AuthContext'
import { router } from './routes'

function AccountWorkspace() {
  const { session } = useAuth();
  return <BingeoProvider key={session?.id || "signed-out"}><RouterProvider router={router} /></BingeoProvider>
}

export default function App() {
  return (
    <AuthProvider>
      <AccountWorkspace />
    </AuthProvider>
  )
}
