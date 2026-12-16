import crypto from 'node:crypto'
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { S3Client } from '@aws-sdk/client-s3'

const ALLOWED_STATIC_ORIGINS = new Set([
  'https://www.headwayinstitute.co.in',
  'https://headwayinstitute.co.in',
  'https://www.headwayinstitute.in',
  'https://headwayinstitute.in',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
])

const RATE_WINDOW_MS = 60_000
const RATE_MAX_REQUESTS = 30
const rateBuckets = new Map()

export function applyCors(req, res) {
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : ''
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : ''
  const isAllowed =
    ALLOWED_STATIC_ORIGINS.has(origin) ||
    (vercelUrl && origin === vercelUrl) ||
    /^https:\/\/headway-institute-[a-z0-9-]+\.vercel\.app$/i.test(origin)

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Cache-Control', 'no-store')
}

export function handlePreflight(req, res) {
  applyCors(req, res)
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return true
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' })
    return true
  }
  return false
}

export function enforceRateLimit(uid) {
  const now = Date.now()
  const entry = rateBuckets.get(uid)
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(uid, { windowStart: now, count: 1 })
    return true
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false
  }
  entry.count += 1
  return true
}

function getFirebaseAdminApp() {
  if (getApps().length > 0) return getApps()[0]

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (rawJson && rawJson.trim()) {
    const parsed = JSON.parse(rawJson)
    if (typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n')
    }
    return initializeApp({ credential: cert(parsed) })
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin credentials are not configured on the server.')
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  })
}

export function getAdminFirestore() {
  return getFirestore(getFirebaseAdminApp())
}

export async function verifyBearerUser(req) {
  const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization : ''
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Missing or invalid Authorization Bearer token.')
    err.statusCode = 401
    throw err
  }

  const idToken = authHeader.slice(7).trim()
  if (!idToken) {
    const err = new Error('Empty Authorization Bearer token.')
    err.statusCode = 401
    throw err
  }

  try {
    const adminAuth = getAuth(getFirebaseAdminApp())
    return await adminAuth.verifyIdToken(idToken, true)
  } catch (error) {
    const err = new Error('Invalid or expired Firebase authentication token.')
    err.statusCode = 401
    err.cause = error
    throw err
  }
}

export async function isAuthorizedAdminUser(decoded) {
  if (!decoded) return false
  if (decoded.admin === true || decoded.role === 'admin') {
    return true
  }

  const db = getAdminFirestore()
  const emailLower = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : ''
  const candidateIds = Array.from(new Set([decoded.uid, ...(emailLower ? [emailLower] : [])]))

  for (const id of candidateIds) {
    const snap = await db.collection('admins').doc(id).get()
    if (snap.exists) {
      const data = snap.data() || {}
      if (data.active !== false && (!data.role || data.role === 'admin')) {
        return true
      }
    }
  }
  return false
}

export async function getAuthorizedStudentRecord(decoded) {
  if (!decoded?.uid) return null
  const db = getAdminFirestore()
  const snap = await db.collection('students').doc(decoded.uid).get()
  if (!snap.exists) return null
  const data = snap.data() || {}
  if (data.active !== true) return null
  return {
    uid: decoded.uid,
    active: true,
    enrolledCourses: Array.isArray(data.enrolledCourses) ? data.enrolledCourses : [],
  }
}

export function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const publicBucket = process.env.R2_PUBLIC_BUCKET_NAME?.trim() || 'headway-public-media'
  const privateBucket = process.env.R2_PRIVATE_BUCKET_NAME?.trim() || 'headway-private-materials'
  const publicBaseUrl = (process.env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '')

  if (!accountId || !accessKeyId || !secretAccessKey) {
    const err = new Error('Cloudflare R2 server credentials are not configured.')
    err.statusCode = 503
    throw err
  }

  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  })

  return {
    client,
    publicBucket,
    privateBucket,
    publicBaseUrl,
  }
}

export function sanitizeFileName(rawName, fallbackExt = '') {
  const base = String(rawName || 'file')
    .replace(/^.*[\\/]/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

  const cleaned = base || `file${fallbackExt}`
  const suffix = crypto.randomBytes(4).toString('hex')
  return `${Date.now()}-${suffix}-${cleaned}`
}

export function isSafeObjectKey(key, allowedPrefixes) {
  if (typeof key !== 'string' || !key.trim()) return false
  if (key.includes('..') || key.startsWith('/') || key.includes('\\') || /[\r\n\0]/.test(key)) {
    return false
  }
  return allowedPrefixes.some((prefix) => key.startsWith(prefix))
}
