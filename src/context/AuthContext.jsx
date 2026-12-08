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

  return <AuthContext.Provider value={{ session, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
