import crypto from 'node:crypto'
import { DeleteObjectCommand } from '@aws-sdk/client-s3'
import {
  deleteFirestoreDocument,
  enforceRateLimit,
  getFirestoreDocument,
  getR2Config,
  handlePreflight,
  isAuthorizedAdminUser,
  isSafeObjectKey,
  setFirestoreDocument,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

const MAX_AUTH_AGE_SECONDS = 5 * 60 // 5 minutes
const ALLOWED_DELETE_COLLECTIONS = new Set([
  'admission_enquiries',
  'contact_messages',
  'courses',
  'gallery',
  'testimonials',
  'notices',
  'study_materials',
])

function isValidDocId(docId) {
  return (
    typeof docId === 'string' &&
    docId.length >= 1 &&
    docId.length <= 128 &&
    !docId.includes('/') &&
    !docId.includes('\\') &&
    !docId.includes('..') &&
    !/[\r\n\0]/.test(docId)
  )
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return

  try {
    const decoded = await verifyBearerUser(req)
    if (!enforceRateLimit(decoded.uid)) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' })
    }

    const isAdmin = await isAuthorizedAdminUser(decoded)
    if (!isAdmin) {
      return res.status(403).json({
        error: 'Forbidden: Only active authorized administrators can delete records.',
      })
    }

    const authTimeSec = Number(decoded.auth_time)
    const nowSec = Math.floor(Date.now() / 1000)
    if (!Number.isFinite(authTimeSec) || authTimeSec <= 0 || nowSec - authTimeSec > MAX_AUTH_AGE_SECONDS) {
      return res.status(403).json({
        error: 'Recent authentication required (within 5 minutes). Please re-enter your password and try again.',
        code: 'auth/recent-login-required',
      })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const collectionName = typeof body.collection === 'string' ? body.collection.trim() : ''
    const docId = typeof body.docId === 'string' ? body.docId.trim() : ''
    const confirmationText = typeof body.confirmationText === 'string' ? body.confirmationText.trim() : ''

    if (!ALLOWED_DELETE_COLLECTIONS.has(collectionName)) {
      return res.status(400).json({ error: 'Unsupported or protected collection.' })
    }
    if (!isValidDocId(docId)) {
      return res.status(400).json({ error: 'Valid docId is required.' })
    }
    if (confirmationText !== 'DELETE') {
      return res.status(400).json({ error: 'Final confirmation text "DELETE" is required.' })
    }

    const existingDoc = await getFirestoreDocument(collectionName, docId)
    if (!existingDoc) {
      return res.status(404).json({ error: 'Record not found.' })
    }

    // Check associated R2 media references before deleting Firestore metadata
    const r2Key = typeof existingDoc.r2Key === 'string' ? existingDoc.r2Key.trim() : ''
    if (r2Key && (collectionName === 'gallery' || collectionName === 'study_materials')) {
      const isPublic = collectionName === 'gallery'
      const allowedPrefixes = isPublic ? ['gallery/'] : ['study-notes/']
      if (isSafeObjectKey(r2Key, allowedPrefixes)) {
        const { client, publicBucket, privateBucket } = getR2Config()
        await client.send(
          new DeleteObjectCommand({
            Bucket: isPublic ? publicBucket : privateBucket,
            Key: r2Key,
          })
        )
      }
    }

    const delResult = await deleteFirestoreDocument(collectionName, docId)
    if (delResult.notFound) {
      return res.status(404).json({ error: 'Record not found.' })
    }

    const auditId = `audit-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
    const recordLabel =
      String(
        existingDoc.studentName ||
          existingDoc.name ||
          existingDoc.title ||
          existingDoc.caption ||
          docId
      ).slice(0, 120)

    await setFirestoreDocument(
      'audit_logs',
      auditId,
      {
        action: 'secure_delete',
        collection: collectionName,
        recordId: docId,
        recordLabel,
        adminUid: decoded.uid,
        adminEmail: typeof decoded.email === 'string' ? decoded.email : '',
        authTime: new Date(authTimeSec * 1000),
        timestamp: new Date(),
      },
      false
    )

    return res.status(200).json({
      deleted: true,
      collection: collectionName,
      docId,
      auditId,
    })
  } catch (err) {
    const status = err?.statusCode || 500
    console.error('[admin/secure-delete]', status, err?.message || err)
    return res.status(status).json({
      error: status === 500 ? 'Failed to perform secure deletion.' : err.message,
    })
  }
}
