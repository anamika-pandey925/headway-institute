import {
  enforceRateLimit,
  getFirestoreDocument,
  getGoogleAdminAccessToken,
  handlePreflight,
  isAuthorizedAdminUser,
  setFirestoreDocument,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function validatePhoneAndCourses(body) {
  let phone = ''
  if (body.phone !== undefined && body.phone !== null && body.phone !== '') {
    if (typeof body.phone !== 'string') {
      return { error: 'Phone number must be a string.' }
    }
    phone = body.phone.trim()
    if (phone && !/^[+\d\s()-]{6,20}$/.test(phone)) {
      return { error: 'Phone number must be 6–20 valid phone characters.' }
    }
  }

  let enrolledCourses = []
  if (body.enrolledCourses !== undefined) {
    if (!Array.isArray(body.enrolledCourses)) {
      return { error: 'enrolledCourses must be an array of course IDs.' }
    }
    if (body.enrolledCourses.length > 50) {
      return { error: 'enrolledCourses cannot exceed 50 items.' }
    }
    for (const item of body.enrolledCourses) {
      if (typeof item !== 'string' || !item.trim() || item.trim().length > 120) {
        return { error: 'Each enrolledCourses entry must be a non-empty string (max 120 chars).' }
      }
      enrolledCourses.push(item.trim())
    }
  }

  return { phone, enrolledCourses }
}

async function identityToolkitCall(endpoint, body) {
  const { accessToken, projectId } = await getGoogleAdminAccessToken()
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/${endpoint}`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = data?.error?.message || `Identity Toolkit error (${res.status})`
    const err = new Error(msg)
    err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 500
    throw err
  }
  return data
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
      return res.status(403).json({ error: 'Forbidden: Only authorized administrators can manage students.' })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const action = typeof body.action === 'string' ? body.action : 'create'

    if (action === 'create') {
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
      const password = typeof body.password === 'string' ? body.password : ''

      if (name.length < 2 || name.length > 120) {
        return res.status(400).json({ error: 'Student name must be between 2 and 120 characters.' })
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'A valid student email address is required.' })
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Initial password must be between 6 and 128 characters.' })
      }
      const validated = validatePhoneAndCourses(body)
      if (validated.error) {
        return res.status(400).json({ error: validated.error })
      }
      const { phone, enrolledCourses } = validated

      const lookup = await identityToolkitCall('accounts:lookup', { email: [email] })
      if (Array.isArray(lookup.users) && lookup.users.length > 0) {
        return res.status(409).json({
          error: 'An account with this email already exists in Firebase Authentication.',
        })
      }

      const created = await identityToolkitCall('accounts', {
        email,
        password,
        displayName: name,
        disabled: false,
      })

      const uid = created.localId
      const now = new Date()
      const studentDoc = {
        uid,
        name,
        email,
        phone,
        enrolledCourses,
        active: true,
        createdBy: decoded.email || decoded.uid,
        createdAt: now,
        updatedAt: now,
      }

      try {
        await setFirestoreDocument('students', uid, studentDoc, false)
      } catch (firestoreErr) {
        await identityToolkitCall('accounts:delete', { localId: uid }).catch((rollbackErr) =>
          console.error('[admin/students] Auth rollback failed:', rollbackErr)
        )
        throw firestoreErr
      }

      return res.status(201).json({
        student: {
          uid,
          name,
          email,
          phone,
          enrolledCourses,
          active: true,
        },
      })
    }

    if (action === 'toggle-active') {
      const uid = typeof body.uid === 'string' ? body.uid.trim() : ''
      if (!uid) return res.status(400).json({ error: 'uid is required.' })
      if (typeof body.active !== 'boolean') {
        return res.status(400).json({ error: 'active must be a boolean.' })
      }
      const active = body.active

      const [lookup, existingDoc] = await Promise.all([
        identityToolkitCall('accounts:lookup', { localId: [uid] }),
        getFirestoreDocument('students', uid),
      ])
      const existingUser = Array.isArray(lookup.users) ? lookup.users[0] : null
      if (!existingUser || !existingDoc) {
        return res.status(404).json({ error: 'Student account not found.' })
      }

      const previousDisabled = Boolean(existingUser.disabled)
      const targetDisabled = !active

      if (previousDisabled !== targetDisabled) {
        await identityToolkitCall('accounts:update', {
          localId: uid,
          disableUser: targetDisabled,
        })
      }

      try {
        await setFirestoreDocument(
          'students',
          uid,
          { active, updatedAt: new Date() },
          true
        )
      } catch (firestoreErr) {
        if (previousDisabled !== targetDisabled) {
          try {
            await identityToolkitCall('accounts:update', {
              localId: uid,
              disableUser: previousDisabled,
            })
          } catch (rollbackErr) {
            console.error('[admin/students] Auth rollback failed during toggle-active:', {
              uid,
              previousDisabled,
              message: rollbackErr?.message || String(rollbackErr),
            })
            return res.status(500).json({
              error: 'Failed to update student status and failed to roll back Auth state.',
            })
          }
        }
        throw firestoreErr
      }

      return res.status(200).json({ uid, active })
    }

    if (action === 'update') {
      const uid = typeof body.uid === 'string' ? body.uid.trim() : ''
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      if (!uid || name.length < 2 || name.length > 120) {
        return res.status(400).json({ error: 'Valid uid and name (2–120 characters) are required.' })
      }
      const validated = validatePhoneAndCourses(body)
      if (validated.error) {
        return res.status(400).json({ error: validated.error })
      }
      const { phone, enrolledCourses } = validated

      const [lookup, existingDoc] = await Promise.all([
        identityToolkitCall('accounts:lookup', { localId: [uid] }),
        getFirestoreDocument('students', uid),
      ])
      const existingUser = Array.isArray(lookup.users) ? lookup.users[0] : null
      if (!existingUser || !existingDoc) {
        return res.status(404).json({ error: 'Student account not found.' })
      }

      const previousDisplayName = typeof existingUser.displayName === 'string' ? existingUser.displayName : ''
      if (previousDisplayName !== name) {
        await identityToolkitCall('accounts:update', {
          localId: uid,
          displayName: name,
        })
      }

      try {
        await setFirestoreDocument(
          'students',
          uid,
          { name, phone, enrolledCourses, updatedAt: new Date() },
          true
        )
      } catch (firestoreErr) {
        if (previousDisplayName !== name) {
          try {
            const rollbackPayload = previousDisplayName
              ? { localId: uid, displayName: previousDisplayName }
              : { localId: uid, deleteAttribute: ['DISPLAY_NAME'] }
            await identityToolkitCall('accounts:update', rollbackPayload)
          } catch (rollbackErr) {
            console.error('[admin/students] Auth rollback failed during update:', {
              uid,
              message: rollbackErr?.message || String(rollbackErr),
            })
            return res.status(500).json({
              error: 'Failed to update student profile and failed to roll back Auth display name.',
            })
          }
        }
        throw firestoreErr
      }

      return res.status(200).json({ uid, name, phone, enrolledCourses })
    }

    return res.status(400).json({ error: 'Unsupported action.' })
  } catch (err) {
    const status = err?.statusCode || 500
    console.error('[admin/students]', status, err?.message || err)
    return res.status(status).json({
      error: status === 500 ? 'Failed to manage student account.' : err.message,
    })
  }
}
