import crypto from 'node:crypto'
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

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
let cachedJwks = { keys: [], expiresAt: 0 }
let cachedServiceToken = { token: '', expiresAt: 0 }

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

function base64UrlDecode(str) {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/')
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4))
  return Buffer.from(normalized + pad, 'base64')
}

function base64UrlEncode(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function getServiceAccountConfig() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (rawJson && rawJson.trim()) {
    const parsed = JSON.parse(rawJson)
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: String(parsed.private_key || '').replace(/\\n/g, '\n'),
    }
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'headway-institute-6b18c'
  ).trim()
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim()
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    const err = new Error('Firebase Admin service account credentials are not configured on the server.')
    err.statusCode = 503
    throw err
  }

  return { projectId, clientEmail, privateKey }
}

export async function getGoogleAdminAccessToken() {
  const nowSec = Math.floor(Date.now() / 1000)
  if (cachedServiceToken.token && cachedServiceToken.expiresAt - 60 > nowSec) {
    return {
      accessToken: cachedServiceToken.token,
      projectId: getServiceAccountConfig().projectId,
    }
  }

  const { projectId, clientEmail, privateKey } = getServiceAccountConfig()
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope:
        'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  )

  const signingInput = `${header}.${claimSet}`
  const signer = crypto.createSign('RSA-SHA256')
  signer.update(signingInput)
  const signature = base64UrlEncode(signer.sign(privateKey))
  const assertion = `${signingInput}.${signature}`

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })

  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => '')
    throw new Error(`Failed to obtain Google OAuth token (${tokenRes.status}): ${text}`)
  }

  const tokenJson = await tokenRes.json()
  cachedServiceToken = {
    token: tokenJson.access_token,
    expiresAt: nowSec + Number(tokenJson.expires_in || 3600),
  }

  return { accessToken: cachedServiceToken.token, projectId }
}

async function getGoogleJwks() {
  if (cachedJwks.keys.length > 0 && Date.now() < cachedJwks.expiresAt) {
    return cachedJwks.keys
  }
  const res = await fetch(GOOGLE_JWKS_URL)
  if (!res.ok) {
    throw new Error(`Failed to fetch Google JWKS (${res.status}).`)
  }
  const cacheControl = res.headers.get('cache-control') || ''
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl)
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000
  const json = await res.json()
  cachedJwks = {
    keys: Array.isArray(json.keys) ? json.keys : [],
    expiresAt: Date.now() + ttlMs,
  }
  return cachedJwks.keys
}

export async function verifyBearerUser(req) {
  const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization : ''
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Missing or invalid Authorization Bearer token.')
    err.statusCode = 401
    throw err
  }

  const idToken = authHeader.slice(7).trim()
  const parts = idToken.split('.')
  if (parts.length !== 3) {
    const err = new Error('Malformed Firebase authentication token.')
    err.statusCode = 401
    throw err
  }

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'))
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8'))
    const signature = base64UrlDecode(parts[2])

    const projectId = (
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      'headway-institute-6b18c'
    ).trim()
    const nowSec = Math.floor(Date.now() / 1000)

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Invalid token algorithm or key ID.')
    }
    if (payload.aud !== projectId) {
      throw new Error('Token audience mismatch.')
    }
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
      throw new Error('Token issuer mismatch.')
    }
    if (!payload.sub || typeof payload.sub !== 'string') {
      throw new Error('Token subject missing.')
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      throw new Error('Token expired.')
    }
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
      throw new Error('Token issued-at invalid.')
    }

    const keys = await getGoogleJwks()
    const jwk = keys.find((k) => k.kid === header.kid)
    if (!jwk) {
      throw new Error('Matching Google public key not found.')
    }

    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' })
    const verified = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${parts[0]}.${parts[1]}`),
      publicKey,
      signature
    )
    if (!verified) {
      throw new Error('Token signature verification failed.')
    }

    return {
      ...payload,
      uid: payload.sub,
    }
  } catch (error) {
    const err = new Error('Invalid or expired Firebase authentication token.')
    err.statusCode = 401
    err.cause = error
    throw err
  }
}

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return undefined
  if ('stringValue' in val) return val.stringValue
  if ('booleanValue' in val) return val.booleanValue
  if ('integerValue' in val) return Number(val.integerValue)
  if ('doubleValue' in val) return Number(val.doubleValue)
  if ('nullValue' in val) return null
  if ('timestampValue' in val) return val.timestampValue
  if ('arrayValue' in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map(decodeFirestoreValue)
      : []
  }
  if ('mapValue' in val) {
    const out = {}
    for (const [k, v] of Object.entries(val.mapValue?.fields || {})) {
      out[k] = decodeFirestoreValue(v)
    }
    return out
  }
  return undefined
}

export function encodeFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null }
  if (typeof val === 'boolean') return { booleanValue: val }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val }
  }
  if (typeof val === 'string') return { stringValue: val }
  if (val instanceof Date) return { timestampValue: val.toISOString() }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(encodeFirestoreValue) } }
  }
  if (typeof val === 'object') {
    const fields = {}
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = encodeFirestoreValue(v)
    }
    return { mapValue: { fields } }
  }
  return { stringValue: String(val) }
}

export async function getFirestoreDocument(collectionName, docId) {
  const { accessToken, projectId } = await getGoogleAdminAccessToken()
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (res.status === 404) return null
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Firestore read failed (${res.status}): ${text}`)
  }
  const docJson = await res.json()
  const out = {}
  for (const [k, v] of Object.entries(docJson.fields || {})) {
    out[k] = decodeFirestoreValue(v)
  }
  return out
}

export async function setFirestoreDocument(collectionName, docId, data, merge = false) {
  const { accessToken, projectId } = await getGoogleAdminAccessToken()
  const fieldPaths = Object.keys(data)
    .filter((k) => data[k] !== undefined)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&')
  const query = merge && fieldPaths ? `?${fieldPaths}` : ''
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}${query}`

  const fields = {}
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) fields[k] = encodeFirestoreValue(v)
  }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Firestore write failed (${res.status}): ${text}`)
  }
  return res.json()
}

export async function deleteFirestoreDocument(collectionName, docId) {
  const { accessToken, projectId } = await getGoogleAdminAccessToken()
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`

  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (res.status === 404) return { deleted: false, notFound: true }
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Firestore delete failed (${res.status}): ${text}`)
  }
  return { deleted: true }
}

export async function isAuthorizedAdminUser(decoded) {
  if (!decoded) return false
  if (decoded.admin === true || decoded.role === 'admin') {
    return true
  }

  const emailLower = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : ''
  const candidateIds = Array.from(new Set([decoded.uid, ...(emailLower ? [emailLower] : [])]))

  for (const id of candidateIds) {
    const data = await getFirestoreDocument('admins', id)
    if (data && data.active !== false && (!data.role || data.role === 'admin')) {
      return true
    }
  }
  return false
}

export async function getAuthorizedStudentRecord(decoded) {
  if (!decoded?.uid) return null
  const data = await getFirestoreDocument('students', decoded.uid)
  if (!data || data.active !== true) return null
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
