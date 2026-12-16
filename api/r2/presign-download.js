import { GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import {
  enforceRateLimit,
  getAdminFirestore,
  getAuthorizedStudentRecord,
  getR2Config,
  handlePreflight,
  isAuthorizedAdminUser,
  isSafeObjectKey,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

const DOWNLOAD_URL_TTL_SECONDS = 180

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return

  try {
    const decoded = await verifyBearerUser(req)
    if (!enforceRateLimit(decoded.uid)) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' })
    }

    const isAdmin = await isAuthorizedAdminUser(decoded)
    const studentRecord = isAdmin ? null : await getAuthorizedStudentRecord(decoded)

    if (!isAdmin && !studentRecord) {
      return res.status(403).json({
        error: 'Forbidden: Active student or administrator authorization is required.',
      })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const materialId = typeof body.materialId === 'string' ? body.materialId.trim() : ''
    const mode = body.mode === 'attachment' ? 'attachment' : 'inline'

    if (!materialId) {
      return res.status(400).json({ error: 'materialId is required.' })
    }

    const db = getAdminFirestore()
    const matSnap = await db.collection('study_materials').doc(materialId).get()
    if (!matSnap.exists) {
      return res.status(404).json({ error: 'Study material not found.' })
    }

    const material = matSnap.data() || {}
    if (!isAdmin && material.published !== true) {
      return res.status(403).json({ error: 'This study material is not currently published.' })
    }

    if (
      !isAdmin &&
      Array.isArray(studentRecord.enrolledCourses) &&
      studentRecord.enrolledCourses.length > 0 &&
      material.courseId &&
      material.courseId !== 'all' &&
      !studentRecord.enrolledCourses.includes(material.courseId)
    ) {
      return res.status(403).json({
        error: 'You are not enrolled in the course for this study material.',
      })
    }

    const objectKey = typeof material.r2Key === 'string' ? material.r2Key : ''
    if (!isSafeObjectKey(objectKey, ['study-notes/'])) {
      return res.status(400).json({ error: 'Invalid or missing storage key for this study material.' })
    }

    const { client, privateBucket } = getR2Config()
    const safeTitle = String(material.title || 'study-notes')
      .replace(/[^a-zA-Z0-9._ -]/g, '')
      .trim()
      .slice(0, 60) || 'study-notes'

    const command = new GetObjectCommand({
      Bucket: privateBucket,
      Key: objectKey,
      ResponseContentType: 'application/pdf',
      ResponseContentDisposition: `${mode}; filename="${safeTitle}.pdf"`,
    })

    const downloadUrl = await getSignedUrl(client, command, {
      expiresIn: DOWNLOAD_URL_TTL_SECONDS,
    })

    return res.status(200).json({
      downloadUrl,
      expiresIn: DOWNLOAD_URL_TTL_SECONDS,
    })
  } catch (err) {
    const status = err?.statusCode || 500
    console.error('[r2/presign-download]', status, err?.message || err)
    return res.status(status).json({
      error: status === 500 ? 'Failed to generate download URL.' : err.message,
    })
  }
}
