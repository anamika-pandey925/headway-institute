import nodemailer from 'nodemailer'

const DEFAULT_RECIPIENT_EMAIL = 'headywayinstitute@gmail.com'
const MAX_FIELDS = 25
const MAX_SUBJECT_LENGTH = 200
const MAX_FIELD_KEY_LENGTH = 80
const MAX_FIELD_VALUE_LENGTH = 4000
const MAX_MESSAGE_LENGTH = 1000
let hasLoggedMissingConfig = false

function hasNewline(value) {
  return /[\r\n]/.test(value)
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isValidEmail(value) {
  return (
    typeof value === 'string' &&
    value.length >= 5 &&
    value.length <= 160 &&
    !hasNewline(value) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  )
}

function sanitizeFields(rawFields) {
  if (!rawFields || typeof rawFields !== 'object' || Array.isArray(rawFields)) {
    return null
  }
  const entries = Object.entries(rawFields)
  if (entries.length === 0 || entries.length > MAX_FIELDS) {
    return null
  }

  const sanitized = []
  for (const [key, val] of entries) {
    const cleanKey = String(key).trim()
    if (!cleanKey || cleanKey.length > MAX_FIELD_KEY_LENGTH || hasNewline(cleanKey)) {
      return null
    }
    if (typeof val !== 'string') {
      return null
    }
    const cleanVal = val.trim()
    if (cleanVal.length > MAX_FIELD_VALUE_LENGTH) {
      return null
    }
    sanitized.push([cleanKey, cleanVal || '—'])
  }
  return sanitized
}

function parseDirectPayload(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const course = typeof body.course === 'string' ? body.course.trim() : ''
  const mode = typeof body.mode === 'string' ? body.mode.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''

  if (name.length < 2 || name.length > 120 || hasNewline(name)) {
    return { error: 'A valid name (2–120 characters) is required.' }
  }
  if (phone.length < 6 || phone.length > 20 || hasNewline(phone)) {
    return { error: 'A valid phone number is required.' }
  }
  if (email && !isValidEmail(email)) {
    return { error: 'Invalid email address.' }
  }
  if (course.length > 160 || hasNewline(course)) {
    return { error: 'Invalid course value.' }
  }
  if (mode.length > 160 || hasNewline(mode)) {
    return { error: 'Invalid study mode value.' }
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` }
  }

  const subject = `New Admission Enquiry: ${course || 'General'} – ${name}`.slice(0, MAX_SUBJECT_LENGTH)
  const fields = [
    ['Student Name', name],
    ['Phone Number', phone],
    ['Email', email || 'Not provided'],
    ['Course Interested In', course || 'Not specified'],
    ['Preferred Study Mode', mode || 'Not specified'],
    ['Message', message || 'None'],
  ]

  return {
    subject,
    fields,
    replyTo: email || undefined,
  }
}

function buildEmailContent(subject, fields) {
  const rowsHtml = fields
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#0b1736;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#1e293b;white-space:pre-wrap;vertical-align:top;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join('')

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#0b1736;">
      <div style="background:#0b1736;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;">
        <h2 style="margin:0;font-size:18px;">Headway Institute — Website Submission</h2>
        <p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">${escapeHtml(subject)}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;background:#ffffff;">
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="margin:14px 0 0;font-size:12px;color:#64748b;">
        Sent from the official Headway Institute website server.
      </p>
    </div>`

  const text = [
    'Headway Institute — Website Submission',
    subject,
    '',
    ...fields.map(([label, value]) => `${label}: ${value}`),
  ].join('\n')

  return { html, text }
}

function sendJson(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store')
  return res.status(status).json(payload)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' })
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' })
  }

  // Silently drop obvious bot submissions
  if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
    return sendJson(res, 200, { ok: true, ignored: true })
  }

  let subject
  let fields
  let replyTo

  if (body.fields !== undefined) {
    subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    if (!subject || subject.length > MAX_SUBJECT_LENGTH || hasNewline(subject)) {
      return sendJson(res, 400, { ok: false, error: 'A valid email subject is required.' })
    }

    fields = sanitizeFields(body.fields)
    if (!fields) {
      return sendJson(res, 400, { ok: false, error: 'Invalid form fields payload.' })
    }

    if (typeof body.replyTo === 'string' && body.replyTo.trim().length > 0) {
      const candidate = body.replyTo.trim()
      if (!isValidEmail(candidate)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid reply-to email address.' })
      }
      replyTo = candidate
    }
  } else {
    const parsed = parseDirectPayload(body)
    if (parsed.error) {
      return sendJson(res, 400, { ok: false, error: parsed.error })
    }
    subject = parsed.subject
    fields = parsed.fields
    replyTo = parsed.replyTo
  }

  const emailUser = (process.env.EMAIL_USER || '').trim()
  const emailAppPassword = (process.env.EMAIL_APP_PASSWORD || '').trim()
  const emailTo = (process.env.EMAIL_TO || '').trim() || DEFAULT_RECIPIENT_EMAIL

  if (!emailUser || !emailAppPassword) {
    const missing = []
    if (!emailUser) missing.push('EMAIL_USER')
    if (!emailAppPassword) missing.push('EMAIL_APP_PASSWORD')
    const envName = process.env.VERCEL_ENV || 'local'
    if (!hasLoggedMissingConfig) {
      hasLoggedMissingConfig = true
      const guidance =
        envName === 'local'
          ? 'Add them to your gitignored .env.local file (without VITE_ prefix) and restart the dev server.'
          : 'Set them in Vercel Project Settings -> Environment Variables and redeploy.'
      console.warn(
        `Email delivery not configured (env=${envName}, missing=${missing.join(', ')}). ${guidance}`
      )
    }
    return sendJson(res, 503, {
      ok: false,
      configured: false,
      missing,
      error:
        envName === 'local'
          ? 'Local email delivery is not configured. Add EMAIL_USER, EMAIL_APP_PASSWORD, and EMAIL_TO to .env.local (server-only, no VITE_ prefix) and restart `npm run dev`.'
          : 'Server email delivery is not configured yet (set EMAIL_USER, EMAIL_APP_PASSWORD, and EMAIL_TO in Vercel Environment Variables and redeploy).',
    })
  }

  const { html, text } = buildEmailContent(subject, fields)

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: emailUser,
        pass: emailAppPassword,
      },
    })

    await transporter.sendMail({
      from: `"Headway Institute" <${emailUser}>`,
      to: emailTo,
      subject,
      html,
      text,
      ...(replyTo ? { replyTo } : {}),
    })

    return sendJson(res, 200, { ok: true, provider: 'gmail-smtp' })
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown SMTP error'
    console.error('Server Gmail SMTP delivery failed:', errMsg)
    return sendJson(res, 502, {
      ok: false,
      error: 'Email notification service failed to deliver the message.',
    })
  }
}
