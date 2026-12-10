import { classifyFirestoreError } from './firebase'

export type EmailSubmitResult =
  | { status: 'sent'; provider?: string }
  | { status: 'unconfigured'; message: string }
  | { status: 'activation-required'; message: string }
  | { status: 'error'; message: string }

export interface DeliveryReport {
  db: {
    ok: boolean
    status: 'saved' | 'failed' | 'unconfigured'
    detail: string
  }
  email: {
    ok: boolean
    status: 'sent' | 'unconfigured' | 'failed'
    detail: string
  }
}

export function buildDeliveryReport(params: {
  isFirebaseConfigured: boolean
  dbOutcome: PromiseSettledResult<unknown>
  emailOutcome: PromiseSettledResult<EmailSubmitResult>
  dbSuccessDetail: string
  dbLogLabel: string
}): DeliveryReport {
  const { isFirebaseConfigured, dbOutcome, emailOutcome, dbSuccessDetail, dbLogLabel } = params

  let db: DeliveryReport['db']
  if (!isFirebaseConfigured) {
    db = {
      ok: false,
      status: 'unconfigured',
      detail: 'Database storage is not configured in this environment.',
    }
  } else if (dbOutcome.status === 'fulfilled') {
    db = {
      ok: true,
      status: 'saved',
      detail: dbSuccessDetail,
    }
  } else {
    console.error(`${dbLogLabel}:`, dbOutcome.reason)
    db = {
      ok: false,
      status: 'failed',
      detail: classifyFirestoreError(dbOutcome.reason).message,
    }
  }

  let email: DeliveryReport['email']
  if (emailOutcome.status === 'fulfilled') {
    const val = emailOutcome.value
    if (val.status === 'sent') {
      email = {
        ok: true,
        status: 'sent',
        detail: 'Email notification delivered to institute inbox.',
      }
    } else if (val.status === 'unconfigured') {
      email = {
        ok: false,
        status: 'unconfigured',
        detail: val.message,
      }
    } else {
      email = {
        ok: false,
        status: 'failed',
        detail: val.message || 'Email notification could not be delivered.',
      }
    }
  } else {
    email = {
      ok: false,
      status: 'failed',
      detail: 'Email delivery request failed unexpectedly.',
    }
  }

  return { db, email }
}

interface SubmitEmailOptions {
  recipientEmail?: string
  subject: string
  fields: Record<string, string>
  replyTo?: string
  honeypot?: string
}

/**
 * Delivers form submissions via our same-origin serverless endpoint (/api/send-email),
 * keeping email provider credentials strictly on the server and avoiding browser CORS errors.
 */
export async function submitFormViaEmail({
  subject,
  fields,
  replyTo,
  honeypot,
}: SubmitEmailOptions): Promise<EmailSubmitResult> {
  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        subject,
        fields,
        ...(replyTo?.trim() ? { replyTo: replyTo.trim() } : {}),
        ...(honeypot?.trim() ? { honeypot: honeypot.trim() } : {}),
      }),
    })

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean
      configured?: boolean
      provider?: string
      error?: string
    } | null

    if (response.ok && data?.ok === true) {
      return { status: 'sent', provider: data.provider }
    }

    if (response.status === 503 && data?.configured === false) {
      return {
        status: 'unconfigured',
        message:
          data.error ||
          'Server email delivery is not configured yet.',
      }
    }

    if (response.status === 404) {
      return {
        status: 'error',
        message:
          'Server email endpoint (/api/send-email) is unavailable in this environment.',
      }
    }

    return {
      status: 'error',
      message: data?.error || `Email delivery failed (HTTP ${response.status}).`,
    }
  } catch (err) {
    console.error('Server email delivery request error:', err)
    return {
      status: 'error',
      message: 'Network error while reaching the email delivery endpoint.',
    }
  }
}

export function buildWhatsAppUrl(whatsappNumber: string, text: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`
}
