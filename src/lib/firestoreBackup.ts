import {
  Bytes,
  collection,
  doc,
  documentId,
  DocumentReference,
  GeoPoint,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  type Firestore,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'

export const BACKUP_COLLECTIONS = [
  'admission_enquiries',
  'contact_messages',
  'courses',
  'gallery',
  'testimonials',
  'notices',
  'settings',
  'students',
  'study_materials',
] as const

export type BackupCollectionName = (typeof BACKUP_COLLECTIONS)[number] | 'admins'

export interface ExportedDocument {
  id: string
  data: unknown
}

export interface FirestoreJsonBackup {
  schemaVersion: 2
  exportedAt: string
  project: string
  note: string
  collections: Record<BackupCollectionName, ExportedDocument[]>
}

const SENSITIVE_KEY_PATTERN = /(password|secret|token|privatekey|apikey)/i
const DEFAULT_PAGE_SIZE = 500

export interface FirestoreOps {
  collection: typeof collection
  doc: typeof doc
  documentId: typeof documentId
  getDoc: typeof getDoc
  getDocs: typeof getDocs
  limit: typeof limit
  orderBy: typeof orderBy
  query: typeof query
  startAfter: typeof startAfter
}

const DEFAULT_FIRESTORE_OPS: FirestoreOps = {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x4000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function isTimestampLike(value: unknown): value is { seconds: number; nanoseconds: number; toDate: () => Date } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    'nanoseconds' in value &&
    typeof (value as { seconds?: unknown }).seconds === 'number' &&
    typeof (value as { nanoseconds?: unknown }).nanoseconds === 'number' &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  )
}

function isGeoPointLike(value: unknown): value is { latitude: number; longitude: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    value instanceof GeoPoint
  )
}

function isDocumentReferenceLike(value: unknown): value is { path: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    value instanceof DocumentReference
  )
}

function isBytesLike(value: unknown): value is { toUint8Array: () => Uint8Array } {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value instanceof Bytes ||
      (value.constructor?.name === 'Bytes' &&
        typeof (value as { toUint8Array?: unknown }).toUint8Array === 'function'))
  )
}

/**
 * Recursively serializes Firestore values into JSON-safe structures with
 * explicit `__firestoreType` tags so types can be losslessly restored later.
 */
export function serializeFirestoreValue(
  value: unknown,
  seen: WeakSet<object> = new WeakSet<object>()
): unknown {
  if (value === null) return null
  if (value === undefined) return { __firestoreType: 'Undefined' }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Unsupported non-finite number in Firestore backup: ${String(value)}`)
    }
    return value
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value
  }
  if (typeof value !== 'object') {
    throw new Error(`Unsupported primitive type in Firestore backup: ${typeof value}`)
  }

  if (seen.has(value)) {
    throw new Error('Circular reference detected while serializing Firestore value.')
  }

  if (value instanceof Timestamp || isTimestampLike(value)) {
    return {
      __firestoreType: 'Timestamp',
      value: value.toDate().toISOString(),
      seconds: value.seconds,
      nanoseconds: value.nanoseconds,
    }
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error('Invalid Date encountered while serializing Firestore value.')
    }
    return {
      __firestoreType: 'Date',
      value: value.toISOString(),
    }
  }

  if (isGeoPointLike(value)) {
    return {
      __firestoreType: 'GeoPoint',
      latitude: value.latitude,
      longitude: value.longitude,
    }
  }

  if (isDocumentReferenceLike(value)) {
    return {
      __firestoreType: 'DocumentReference',
      path: value.path,
    }
  }

  if (isBytesLike(value)) {
    return {
      __firestoreType: 'Bytes',
      base64: uint8ArrayToBase64(value.toUint8Array()),
    }
  }

  if (value instanceof Uint8Array) {
    return {
      __firestoreType: 'Uint8Array',
      base64: uint8ArrayToBase64(value),
    }
  }

  if (Array.isArray(value)) {
    seen.add(value)
    try {
      return value.map((item) => serializeFirestoreValue(item, seen))
    } finally {
      seen.delete(value)
    }
  }

  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) {
    throw new Error(
      `Unsupported Firestore value type: ${value.constructor?.name || 'UnknownObject'}`
    )
  }

  seen.add(value)
  try {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = serializeFirestoreValue(v, seen)
    }
    return out
  } finally {
    seen.delete(value)
  }
}

/**
 * Reconstructs Firestore-native types from JSON serialized with `serializeFirestoreValue`.
 * Note: `undefined` properties inside objects are restored as `undefined`; functions,
 * symbols, and non-finite numbers cannot be stored in JSON and are rejected during export.
 */
export function deserializeFirestoreValue(value: unknown, firestoreDb: Firestore): unknown {
  if (value === null || value === undefined) return value
  if (typeof value !== 'object') return value

  if (Array.isArray(value)) {
    return value.map((item) => deserializeFirestoreValue(item, firestoreDb))
  }

  const record = value as Record<string, unknown>
  if (typeof record.__firestoreType === 'string') {
    switch (record.__firestoreType) {
      case 'Undefined':
        return undefined
      case 'Timestamp': {
        if (typeof record.seconds === 'number' && typeof record.nanoseconds === 'number') {
          return new Timestamp(record.seconds, record.nanoseconds)
        }
        if (typeof record.value === 'string') {
          return Timestamp.fromDate(new Date(record.value))
        }
        throw new Error('Invalid serialized Timestamp payload.')
      }
      case 'Date': {
        if (typeof record.value !== 'string') {
          throw new Error('Invalid serialized Date payload.')
        }
        return new Date(record.value)
      }
      case 'GeoPoint': {
        if (typeof record.latitude !== 'number' || typeof record.longitude !== 'number') {
          throw new Error('Invalid serialized GeoPoint payload.')
        }
        return new GeoPoint(record.latitude, record.longitude)
      }
      case 'DocumentReference': {
        if (typeof record.path !== 'string' || !record.path.trim()) {
          throw new Error('Invalid serialized DocumentReference payload.')
        }
        return doc(firestoreDb, record.path)
      }
      case 'Bytes': {
        if (typeof record.base64 !== 'string') {
          throw new Error('Invalid serialized Bytes payload.')
        }
        return Bytes.fromUint8Array(base64ToUint8Array(record.base64))
      }
      case 'Uint8Array': {
        if (typeof record.base64 !== 'string') {
          throw new Error('Invalid serialized Uint8Array payload.')
        }
        return base64ToUint8Array(record.base64)
      }
      default:
        throw new Error(`Unsupported __firestoreType tag: ${record.__firestoreType}`)
    }
  }

  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(record)) {
    out[k] = deserializeFirestoreValue(v, firestoreDb)
  }
  return out
}

function stripSensitiveFields(data: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(data)) {
    if (!SENSITIVE_KEY_PATTERN.test(key)) {
      safe[key] = val
    }
  }
  return safe
}

async function readCollectionPaginated(
  firestoreDb: Firestore,
  collectionName: string,
  pageSize = DEFAULT_PAGE_SIZE,
  ops: FirestoreOps = DEFAULT_FIRESTORE_OPS
): Promise<ExportedDocument[]> {
  try {
    const colRef = ops.collection(firestoreDb, collectionName)
    const docs: ExportedDocument[] = []
    let lastDoc: QueryDocumentSnapshot | null = null

    while (true) {
      const q: Query = lastDoc
        ? ops.query(colRef, ops.orderBy(ops.documentId()), ops.startAfter(lastDoc), ops.limit(pageSize))
        : ops.query(colRef, ops.orderBy(ops.documentId()), ops.limit(pageSize))
      const snap: QuerySnapshot = await ops.getDocs(q)
      for (const d of snap.docs) {
        docs.push({
          id: d.id,
          data: serializeFirestoreValue(d.data()),
        })
      }
      if (snap.docs.length < pageSize) {
        break
      }
      lastDoc = snap.docs[snap.docs.length - 1]
    }

    return docs
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to export collection "${collectionName}": ${reason}`, { cause: err })
  }
}

export async function exportFirestoreBackup(params: {
  firestoreDb: Firestore
  user: Pick<User, 'uid' | 'email'> | null
  isAdmin: boolean
  pageSize?: number
  ops?: FirestoreOps
}): Promise<FirestoreJsonBackup> {
  const {
    firestoreDb,
    user,
    isAdmin,
    pageSize = DEFAULT_PAGE_SIZE,
    ops = DEFAULT_FIRESTORE_OPS,
  } = params

  if (!user || !isAdmin) {
    throw new Error('Unauthorized: Only an authorized administrator can export a Firestore backup.')
  }

  const [
    admission_enquiries,
    contact_messages,
    courses,
    gallery,
    testimonials,
    notices,
    settings,
    students,
    study_materials,
  ] = await Promise.all(
    BACKUP_COLLECTIONS.map((name) => readCollectionPaginated(firestoreDb, name, pageSize, ops))
  )

  const admins: ExportedDocument[] = []
  const candidateIds = Array.from(
    new Set([user.uid, ...(user.email ? [user.email.trim().toLowerCase()] : [])])
  )

  const adminResults = await Promise.allSettled(
    candidateIds.map((id) => ops.getDoc(ops.doc(firestoreDb, 'admins', id)))
  )

  for (let i = 0; i < adminResults.length; i++) {
    const res = adminResults[i]
    if (res.status === 'rejected') {
      const reason = res.reason instanceof Error ? res.reason.message : String(res.reason)
      throw new Error(`Failed to export collection "admins" (${candidateIds[i]}): ${reason}`, {
        cause: res.reason,
      })
    }
    if (res.value.exists()) {
      const safeData = stripSensitiveFields(res.value.data() as Record<string, unknown>)
      admins.push({
        id: res.value.id,
        data: serializeFirestoreValue(safeData),
      })
    }
  }

  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    project: 'headway-institute-6b18c',
    note: 'Read-only client-side logical Firestore JSON backup. Documents use separate id and data properties with reversible __firestoreType tags. Excludes subcollections, other admin records, and Firebase Storage files.',
    collections: {
      admission_enquiries,
      contact_messages,
      courses,
      gallery,
      testimonials,
      notices,
      settings,
      students,
      study_materials,
      admins,
    },
  }
}
