import { createContext, useContext, useState } from 'react'

const SESSION_KEY = 'bingeo-owner-session'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY))
    } catch {
      return null
    }
  })

  const signIn = (email, password) => {
    if (!email.trim() || password.length < 4) return false

    const nextSession = { email: email.trim(), signedInAt: Date.now() }
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
    return true
  }

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }

  const updateDisplayName = (displayName) => {
    const normalizedName = displayName.trim().replace(/\s+/g, " ").slice(0, 40)
    if (!session || !normalizedName) return false

    const nextSession = { ...session, displayName: normalizedName }
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
    return true
  }

  return (
    <AuthContext.Provider value={{ session, signIn, signOut, updateDisplayName }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
