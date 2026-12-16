import { getAuth } from 'firebase-admin/auth'
import { FieldValue } from 'firebase-admin/firestore'
import {
  enforceRateLimit,
  getAdminFirestore,
  handlePreflight,
  isAuthorizedAdminUser,
  verifyBearerUser,
} from '../_lib/authAndR2.js'

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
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
    const db = getAdminFirestore()
    const adminAuth = getAuth()

    if (action === 'create') {
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
      const password = typeof body.password === 'string' ? body.password : ''
      const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
      const enrolledCourses = Array.isArray(body.enrolledCourses)
        ? body.enrolledCourses.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim())
        : []

      if (name.length < 2 || name.length > 120) {
        return res.status(400).json({ error: 'Student name must be between 2 and 120 characters.' })
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'A valid student email address is required.' })
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Initial password must be between 6 and 128 characters.' })
      }

      let userRecord
      try {
        userRecord = await adminAuth.getUserByEmail(email)
        return res.status(409).json({
          error: 'An account with this email already exists in Firebase Authentication.',
        })
      } catch (lookupErr) {
        if (lookupErr?.code !== 'auth/user-not-found') {
          throw lookupErr
        }
      }

      userRecord = await adminAuth.createUser({
        email,
        password,
        displayName: name,
        disabled: false,
      })

      const studentDoc = {
        uid: userRecord.uid,
        name,
        email,
        phone,
        enrolledCourses,
        active: true,
        createdBy: decoded.email || decoded.uid,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }

      await db.collection('students').doc(userRecord.uid).set(studentDoc)

      return res.status(201).json({
        student: {
          uid: userRecord.uid,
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
      const active = Boolean(body.active)
      if (!uid) return res.status(400).json({ error: 'uid is required.' })

      await adminAuth.updateUser(uid, { disabled: !active })
      await db.collection('students').doc(uid).set(
        {
          active,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
      return res.status(200).json({ uid, active })
    }

    if (action === 'update') {
      const uid = typeof body.uid === 'string' ? body.uid.trim() : ''
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
      const enrolledCourses = Array.isArray(body.enrolledCourses)
        ? body.enrolledCourses.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim())
        : []
      if (!uid || name.length < 2) {
        return res.status(400).json({ error: 'Valid uid and name are required.' })
      }
      await adminAuth.updateUser(uid, { displayName: name })
      await db.collection('students').doc(uid).set(
        {
          name,
          phone,
          enrolledCourses,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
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
