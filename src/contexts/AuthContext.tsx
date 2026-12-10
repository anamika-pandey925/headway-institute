import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { isAuthorizedAdmin } from '../lib/adminAuth'

interface AuthContextType {
  user: User | null
  isAdmin: boolean
  authError: string
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  logout: () => Promise<void>
  clearAuthError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return

      if (!currentUser) {
        setUser(null)
        setIsAdmin(false)
        setLoading(false)
        return
      }

      setLoading(true)
      const authorized = await isAuthorizedAdmin(currentUser)
      if (!active) return

      if (authorized) {
        setUser(currentUser)
        setIsAdmin(true)
        setAuthError('')
      } else {
        setUser(null)
        setIsAdmin(false)
        setAuthError(
          `Access denied: ${currentUser.email || 'This account'} is not explicitly authorized as an administrator.`
        )
        await signOut(auth).catch(() => {})
      }
      setLoading(false)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const login = async (email: string, password: string) => {
    setAuthError('')
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const authorized = await isAuthorizedAdmin(credential.user)
    if (!authorized) {
      await signOut(auth).catch(() => {})
      setUser(null)
      setIsAdmin(false)
      const unauthorizedError = new Error(
        `Access denied: ${credential.user.email || 'This account'} is not explicitly authorized to access the Admin Portal.`
      ) as Error & { code?: string }
      unauthorizedError.code = 'auth/unauthorized-admin'
      throw unauthorizedError
    }
    setUser(credential.user)
    setIsAdmin(true)
  }

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }

  const logout = async () => {
    setAuthError('')
    setIsAdmin(false)
    setUser(null)
    await signOut(auth)
  }

  const clearAuthError = () => setAuthError('')

  return (
    <AuthContext.Provider
      value={{ user, isAdmin, authError, loading, login, resetPassword, logout, clearAuthError }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
