export type EmailSubmitResult =
  | { status: 'sent' }
  | { status: 'activation-required'; message: string }
  | { status: 'error'; message: string }

interface SubmitEmailOptions {
  recipientEmail: string
  subject: string
  fields: Record<string, string>
  replyTo?: string
}

/**
 * Delivers form submissions directly to the institute email via FormSubmit AJAX
 * when Firebase credentials are not configured.
 */
export async function submitFormViaEmail({
  recipientEmail,
  subject,
  fields,
  replyTo,
}: SubmitEmailOptions): Promise<EmailSubmitResult> {
  const email = recipientEmail.trim()
  if (!email) {
    return { status: 'error', message: 'Institute email address is not configured.' }
  }

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...fields,
        ...(replyTo?.trim() ? { _replyto: replyTo.trim() } : {}),
        _subject: subject,
        _template: 'table',
        _captcha: 'false',
      }),
    })

    const data = (await response.json().catch(() => null)) as {
      success?: string | boolean
      message?: string
    } | null

    const message = typeof data?.message === 'string' ? data.message : ''

    if (response.ok && (data?.success === 'true' || data?.success === true)) {
      return { status: 'sent' }
    }

    if (/activat/i.test(message)) {
      return { status: 'activation-required', message }
    }

    return {
      status: 'error',
      message: message || 'Unable to deliver message right now.',
    }
  } catch (err) {
    console.error('FormSubmit email delivery error:', err)
    return {
      status: 'error',
      message: 'Network error while sending your message.',
    }
  }
}

export function buildWhatsAppUrl(whatsappNumber: string, text: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`
}
