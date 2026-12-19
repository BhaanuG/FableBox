import { RouterProvider } from 'react-router-dom'
import { BingeoProvider } from '../context/BingeoContext'
import { AuthProvider } from '../context/AuthContext'
import { router } from './routes'

export default function App() {
  return (
    <AuthProvider>
      <BingeoProvider>
        <RouterProvider router={router} />
      </BingeoProvider>
    </AuthProvider>
  )
}
