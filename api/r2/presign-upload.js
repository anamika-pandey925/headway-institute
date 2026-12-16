import { PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import {
  enforceRateLimit,
  getR2Config,
  handlePreflight,
  isAuthorizedAdminUser,
  sanitizeFileName,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

const GALLERY_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const GALLERY_MAX_BYTES = 5 * 1024 * 1024 // 5 MB

const STUDY_NOTES_MIME_TYPES = new Set(['application/pdf'])
const STUDY_NOTES_MAX_BYTES = 25 * 1024 * 1024 // 25 MB

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return

  try {
    const decoded = await verifyBearerUser(req)
    if (!enforceRateLimit(decoded.uid)) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' })
    }

    const isAdmin = await isAuthorizedAdminUser(decoded)
    if (!isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Only authorized administrators can upload files.' })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const scope = body.scope === 'study-notes' ? 'study-notes' : body.scope === 'gallery' ? 'gallery' : ''
    const fileName = typeof body.fileName === 'string' ? body.fileName : ''
    const contentType = typeof body.contentType === 'string' ? body.contentType.trim().toLowerCase() : ''
    const fileSize = Number(body.fileSize)

    if (!scope) {
      return res.status(400).json({ error: 'Invalid upload scope. Expected "gallery" or "study-notes".' })
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0) {
      return res.status(400).json({ error: 'Invalid file size.' })
    }

    if (scope === 'gallery') {
      if (!GALLERY_MIME_TYPES.has(contentType)) {
        return res.status(400).json({
          error: 'Invalid image type. Only JPEG, PNG, and WebP images are allowed.',
        })
      }
      if (fileSize > GALLERY_MAX_BYTES) {
        return res.status(400).json({
          error: 'Image file is too large. Maximum allowed size is 5 MB.',
        })
      }
    } else {
      if (!STUDY_NOTES_MIME_TYPES.has(contentType)) {
        return res.status(400).json({
          error: 'Invalid document type. Only PDF files (application/pdf) are allowed.',
        })
      }
      if (fileSize > STUDY_NOTES_MAX_BYTES) {
        return res.status(400).json({
          error: 'PDF file is too large. Maximum allowed size is 25 MB.',
        })
      }
    }

    const { client, publicBucket, privateBucket, publicBaseUrl } = getR2Config()
    const isPublic = scope === 'gallery'
    const bucket = isPublic ? publicBucket : privateBucket

    if (isPublic && !publicBaseUrl) {
      return res.status(503).json({
        error: 'R2_PUBLIC_BASE_URL is not configured on the server.',
      })
    }

    const safeName = sanitizeFileName(fileName, isPublic ? '.webp' : '.pdf')
    const objectKey = isPublic ? `gallery/${safeName}` : `study-notes/${safeName}`

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: fileSize,
    })

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 120 })
    const publicUrl = isPublic ? `${publicBaseUrl}/${objectKey}` : undefined

    return res.status(200).json({
      uploadUrl,
      objectKey,
      bucketScope: isPublic ? 'public' : 'private',
      publicUrl,
      expiresIn: 120,
    })
  } catch (err) {
    const status = err?.statusCode || 500
    console.error('[r2/presign-upload]', status, err?.message || err)
    return res.status(status).json({
      error: status === 500 ? 'Failed to generate upload URL.' : err.message,
    })
  }
}
