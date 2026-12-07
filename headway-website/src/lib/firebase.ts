// Firebase configuration
// Environment variables must be configured in .env.local (local) or Vercel Dashboard (production).
// Never commit real credentials or service account keys to public repositories.

import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

const ENV_KEY_MAP: [keyof typeof firebaseConfig, string][] = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
]

function isPlaceholder(value: string): boolean {
  const v = value.trim()
  return (
    !v ||
    v.includes('YOUR_') ||
    v.includes('YourFirebase') ||
    v === '123456789012' ||
    v.endsWith('abcdef1234567890')
  )
}

export const missingFirebaseEnvKeys: string[] = ENV_KEY_MAP.filter(([field]) =>
  isPlaceholder(firebaseConfig[field])
).map(([, envName]) => envName)

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0

// Initialize with fallback strings only so Firebase SDK doesn't crash on boot when unconfigured;
// actual read/write operations check `isFirebaseConfigured` before claiming success.
const safeConfig = isFirebaseConfigured
  ? firebaseConfig
  : {
      apiKey: 'demo-unconfigured-api-key',
      authDomain: 'unconfigured.firebaseapp.com',
      projectId: 'unconfigured-project',
      storageBucket: 'unconfigured.appspot.com',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:000000000000',
    }

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(safeConfig)

function createFirestoreInstance(firebaseApp: FirebaseApp): Firestore {
  try {
    // Auto-detect long-polling avoids stalled WebChannel streams on restrictive networks/proxies
    return initializeFirestore(firebaseApp, {
      experimentalAutoDetectLongPolling: true,
    })
  } catch {
    return getFirestore(firebaseApp)
  }
}

export const auth = getAuth(app)
export const db: Firestore = createFirestoreInstance(app)
export const storage = getStorage(app)
export default app

export type FirestoreErrorCategory =
  | 'unconfigured'
  | 'offline'
  | 'permission-denied'
  | 'unauthenticated'
  | 'timeout'
  | 'not-found'
  | 'network'
  | 'unknown'

export interface ClassifiedFirestoreError {
  category: FirestoreErrorCategory
  code: string
  message: string
}

/**
 * Wraps a Firestore promise with a timeout so pending writes/reads never hang
 * indefinitely (e.g., when offline or when WebChannel stalls).
 */
export function withFirestoreTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 15000,
  actionLabel = 'Firestore request'
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const offlineErr = new Error(
      'You appear to be offline. Please check your internet connection and try again.'
    ) as Error & { code: string }
    offlineErr.code = 'unavailable'
    return Promise.reject(offlineErr)
  }

  let timerId: ReturnType<typeof setTimeout> | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      const timeoutErr = new Error(
        `${actionLabel} timed out after ${Math.round(timeoutMs / 1000)}s. Cloud Firestore may be unreachable or blocked by a network/firewall.`
      ) as Error & { code: string }
      timeoutErr.code = 'deadline-exceeded'
      reject(timeoutErr)
    }, timeoutMs)
  })

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) clearTimeout(timerId)
  })
}

/**
 * Classifies Firestore errors into offline, permission-denied, timeout, and network categories
 * so UI components can display actionable messages without exposing secrets.
 */
export function classifyFirestoreError(err: unknown): ClassifiedFirestoreError {
  const raw = err as { code?: string; message?: string } | null
  const code = (raw?.code || '').toLowerCase()
  const msg = raw?.message || ''
  const lowerMsg = msg.toLowerCase()

  if (!isFirebaseConfigured) {
    return {
      category: 'unconfigured',
      code: 'app/not-configured',
      message: 'Firebase environment variables are not configured.',
    }
  }

  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    code === 'unavailable' ||
    lowerMsg.includes('client is offline') ||
    lowerMsg.includes('failed to get document because the client is offline')
  ) {
    return {
      category: 'offline',
      code: code || 'unavailable',
      message:
        'Cloud Firestore is currently offline or unreachable. Check your internet connection, firewall, or ad-blocker and try again.',
    }
  }

  if (code === 'permission-denied' || lowerMsg.includes('missing or insufficient permissions')) {
    return {
      category: 'permission-denied',
      code: 'permission-denied',
      message:
        'Permission denied by Firestore security rules. Ensure your account is authorized in the admins collection and the latest rules are deployed.',
    }
  }

  if (code === 'unauthenticated') {
    return {
      category: 'unauthenticated',
      code: 'unauthenticated',
      message: 'Your admin session is not authenticated. Please sign out and sign in again.',
    }
  }

  if (code === 'deadline-exceeded' || lowerMsg.includes('timed out')) {
    return {
      category: 'timeout',
      code: 'deadline-exceeded',
      message:
        'Request timed out waiting for Cloud Firestore. Please check your connection and try again.',
    }
  }

  if (code === 'not-found') {
    return {
      category: 'not-found',
      code: 'not-found',
      message: 'Requested Firestore database or document was not found.',
    }
  }

  if (lowerMsg.includes('network') || lowerMsg.includes('fetch') || code === 'failed-precondition') {
    return {
      category: 'network',
      code: code || 'network-error',
      message: msg || 'Network error communicating with Cloud Firestore.',
    }
  }

  return {
    category: 'unknown',
    code: code || 'unknown',
    message: msg || 'An unexpected Firestore error occurred.',
  }
}
