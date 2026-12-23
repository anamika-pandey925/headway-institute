import { auth } from './firebase'

export type UploadScope = 'gallery' | 'study-notes'
export type BucketScope = 'public' | 'private'

export interface PresignUploadResult {
  uploadUrl: string
  objectKey: string
  bucketScope: BucketScope
  publicUrl?: string
  expiresIn: number
}

export interface PresignDownloadResult {
  downloadUrl: string
  expiresIn: number
}

async function getIdTokenOrThrow(forceRefresh = false): Promise<string> {
  const user = auth.currentUser
  if (!user) {
    throw new Error('Authentication required. Please sign in and try again.')
  }
  return user.getIdToken(forceRefresh)
}

async function postJson<T>(url: string, body: unknown, forceRefreshToken = false): Promise<T> {
  const token = await getIdTokenOrThrow(forceRefreshToken)
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}.`)
  }
  return data
}

export async function uploadFileToR2(params: {
  file: File
  scope: UploadScope
}): Promise<PresignUploadResult> {
  const { file, scope } = params
  const presigned = await postJson<PresignUploadResult>('/api/r2/presign-upload', {
    scope,
    fileName: file.name,
    contentType: file.type || (scope === 'study-notes' ? 'application/pdf' : 'image/jpeg'),
    fileSize: file.size,
  })

  const putRes = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || (scope === 'study-notes' ? 'application/pdf' : 'image/jpeg'),
    },
    body: file,
  })

  if (!putRes.ok) {
    throw new Error(`Upload to storage failed with status ${putRes.status}.`)
  }

  return presigned
}

export async function getPrivateStudyMaterialUrl(
  materialId: string,
  mode: 'inline' | 'attachment' = 'inline'
): Promise<PresignDownloadResult> {
  return postJson<PresignDownloadResult>('/api/r2/presign-download', {
    materialId,
    mode,
  })
}

export async function deleteR2Object(
  objectKey: string,
  bucketScope: BucketScope
): Promise<void> {
  await postJson<{ deleted: boolean }>('/api/r2/delete-object', {
    objectKey,
    bucketScope,
  })
}

export async function adminManageStudent(payload: Record<string, unknown>): Promise<unknown> {
  return postJson('/api/admin/students', payload)
}

export async function secureDeleteRecord(params: {
  collection: string
  docId: string
  confirmationText: string
}): Promise<{ deleted: boolean; collection: string; docId: string; auditId: string }> {
  return postJson('/api/admin/secure-delete', params, true)
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const value = rawUrl.trim()
  if (!value) return null

  const idOnlyMatch = /^[a-zA-Z0-9_-]{11}$/.exec(value)
  if (idOnlyMatch) return idOnlyMatch[0]

  try {
    const parsed = new URL(value)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] || ''
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v')
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam
      const parts = parsed.pathname.split('/').filter(Boolean)
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live')
      if (embedIdx !== -1 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1]
      }
    }
  } catch {
    return null
  }
  return null
}
