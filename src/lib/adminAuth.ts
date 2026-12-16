import type { User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'
import type { StudentProfile } from './types'

/**
 * Parses the explicit admin email allowlist from VITE_ADMIN_EMAILS.
 * Accepts comma- or semicolon-separated email addresses.
 */
export function getConfiguredAdminEmails(): string[] {
  const raw = import.meta.env.VITE_ADMIN_EMAILS
  if (typeof raw !== 'string' || !raw.trim()) return []
  return raw
    .split(/[,;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter((email) => Boolean(email) && !email.includes('your_'))
}

/**
 * Verifies whether a signed-in Firebase user is explicitly authorized as an admin via
 * server-enforced mechanisms:
 * 1. Firebase Auth custom claims (`admin: true` or `role: 'admin'`)
 * 2. Firestore `admins/{uid}` or `admins/{email}` document (`active !== false` and `role === 'admin'` if set)
 *
 * Client-side `VITE_ADMIN_EMAILS` alone is never treated as sufficient authorization,
 * because Firestore Security Rules independently enforce `isAdmin()` on the backend.
 */
export async function isAuthorizedAdmin(user: User | null): Promise<boolean> {
  if (!user) return false

  try {
    const tokenResult = await user.getIdTokenResult()
    if (tokenResult.claims.admin === true || tokenResult.claims.role === 'admin') {
      return true
    }
  } catch {
    // Continue to Firestore admins collection check
  }

  const userEmail = user.email?.trim().toLowerCase() || ''

  if (isFirebaseConfigured) {
    const candidateIds = [user.uid, ...(userEmail ? [userEmail] : [])]
    for (const id of candidateIds) {
      try {
        const snap = await getDoc(doc(db, 'admins', id))
        if (snap.exists()) {
          const data = snap.data() as { active?: boolean; role?: string }
          if (data.active !== false && (!data.role || data.role === 'admin')) {
            return true
          }
        }
      } catch (err) {
        const code = (err as { code?: string } | null)?.code
        if (code === 'permission-denied') {
          console.warn(
            `Admin authorization check for admins/${id} was denied by Firestore Security Rules.`
          )
        }
      }
    }
  }

  return false
}

/**
 * Verifies whether a signed-in Firebase user is an active student in Firestore `students/{uid}`.
 */
export async function getActiveStudentProfile(user: User | null): Promise<StudentProfile | null> {
  if (!user || !isFirebaseConfigured) return null
  try {
    const snap = await getDoc(doc(db, 'students', user.uid))
    if (!snap.exists()) return null
    const data = snap.data() as Partial<StudentProfile>
    if (data.active !== true) return null
    return {
      uid: user.uid,
      name: data.name || user.displayName || 'Student',
      email: data.email || user.email || '',
      phone: data.phone || '',
      enrolledCourses: Array.isArray(data.enrolledCourses) ? data.enrolledCourses : [],
      active: true,
    }
  } catch {
    return null
  }
}
