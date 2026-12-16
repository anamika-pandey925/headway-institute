import { DeleteObjectCommand } from '@aws-sdk/client-s3'
import {
  enforceRateLimit,
  getR2Config,
  handlePreflight,
  isAuthorizedAdminUser,
  isSafeObjectKey,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return

  try {
    const decoded = await verifyBearerUser(req)
    if (!enforceRateLimit(decoded.uid)) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' })
    }

    const isAdmin = await isAuthorizedAdminUser(decoded)
    if (!isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Only authorized administrators can delete files.' })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const objectKey = typeof body.objectKey === 'string' ? body.objectKey.trim() : ''
    const bucketScope = body.bucketScope === 'private' ? 'private' : body.bucketScope === 'public' ? 'public' : ''

    if (!bucketScope) {
      return res.status(400).json({ error: 'Invalid bucketScope. Expected "public" or "private".' })
    }

    const allowedPrefixes = bucketScope === 'public' ? ['gallery/'] : ['study-notes/']
    if (!isSafeObjectKey(objectKey, allowedPrefixes)) {
      return res.status(400).json({ error: 'Invalid or disallowed objectKey.' })
    }

    const { client, publicBucket, privateBucket } = getR2Config()
    const bucket = bucketScope === 'public' ? publicBucket : privateBucket

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      })
    )

    return res.status(200).json({
      deleted: true,
      objectKey,
      bucketScope,
    })
  } catch (err) {
    const status = err?.statusCode || 500
    console.error('[r2/delete-object]', status, err?.message || err)
    return res.status(status).json({
      error: status === 500 ? 'Failed to delete storage object.' : err.message,
    })
  }
}
