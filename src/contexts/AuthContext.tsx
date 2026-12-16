import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { getActiveStudentProfile, isAuthorizedAdmin } from '../lib/adminAuth'
import type { StudentProfile } from '../lib/types'

interface AuthContextType {
  user: User | null
  isAdmin: boolean
  isStudent: boolean
  studentProfile: StudentProfile | null
  authError: string
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  studentLogin: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  logout: () => Promise<void>
  clearAuthError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isStudent, setIsStudent] = useState(false)
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null)
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return

      if (!currentUser) {
        setUser(null)
        setIsAdmin(false)
        setIsStudent(false)
        setStudentProfile(null)
        setLoading(false)
        return
      }

      setLoading(true)
      const authorizedAdmin = await isAuthorizedAdmin(currentUser)
      if (!active) return

      if (authorizedAdmin) {
        setUser(currentUser)
        setIsAdmin(true)
        setIsStudent(false)
        setStudentProfile(null)
        setAuthError('')
        setLoading(false)
        return
      }

      const student = await getActiveStudentProfile(currentUser)
      if (!active) return

      if (student) {
        setUser(currentUser)
        setIsAdmin(false)
        setIsStudent(true)
        setStudentProfile(student)
        setAuthError('')
      } else {
        setUser(null)
        setIsAdmin(false)
        setIsStudent(false)
        setStudentProfile(null)
        setAuthError(
          `Access denied: ${currentUser.email || 'This account'} is not an active administrator or enrolled student.`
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
      setIsStudent(false)
      setStudentProfile(null)
      const unauthorizedError = new Error(
        `Access denied: ${credential.user.email || 'This account'} is not explicitly authorized to access the Admin Portal.`
      ) as Error & { code?: string }
      unauthorizedError.code = 'auth/unauthorized-admin'
      throw unauthorizedError
    }
    setUser(credential.user)
    setIsAdmin(true)
    setIsStudent(false)
    setStudentProfile(null)
  }

  const studentLogin = async (email: string, password: string) => {
    setAuthError('')
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const [authorizedAdmin, student] = await Promise.all([
      isAuthorizedAdmin(credential.user),
      getActiveStudentProfile(credential.user),
    ])

    if (student) {
      setUser(credential.user)
      setIsAdmin(authorizedAdmin)
      setIsStudent(true)
      setStudentProfile(student)
      return
    }

    if (authorizedAdmin) {
      setUser(credential.user)
      setIsAdmin(true)
      setIsStudent(false)
      setStudentProfile(null)
      return
    }

    await signOut(auth).catch(() => {})
    setUser(null)
    setIsAdmin(false)
    setIsStudent(false)
    setStudentProfile(null)
    const err = new Error(
      `Access denied: ${credential.user.email || 'This account'} is not an active student account. Contact Headway Institute to activate your portal access.`
    ) as Error & { code?: string }
    err.code = 'auth/unauthorized-student'
    throw err
  }

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }

  const logout = async () => {
    setAuthError('')
    setIsAdmin(false)
    setIsStudent(false)
    setStudentProfile(null)
    setUser(null)
    await signOut(auth)
  }

  const clearAuthError = () => setAuthError('')

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isStudent,
        studentProfile,
        authError,
        loading,
        login,
        studentLogin,
        resetPassword,
        logout,
        clearAuthError,
      }}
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
