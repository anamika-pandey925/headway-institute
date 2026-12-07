import { AlertCircle, MessageCircle, Phone } from 'lucide-react'

interface FormStatusNoticeProps {
  status: 'activation' | 'error'
  errorMsg: string
  brandEmail: string
  brandPhone: string
  whatsappUrl: string
}

export default function FormStatusNotice({
  status,
  errorMsg,
  brandEmail,
  brandPhone,
  whatsappUrl,
}: FormStatusNoticeProps) {
  const isActivation = status === 'activation'

  return (
    <div
      className={`p-4 border rounded-xl text-xs leading-relaxed space-y-2 ${
        isActivation
          ? 'bg-amber-50 border-amber-200 text-amber-900'
          : 'bg-red-50 border-red-200 text-red-700'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          size={17}
          className={`flex-shrink-0 mt-0.5 ${isActivation ? 'text-amber-600' : 'text-red-600'}`}
        />
        {isActivation ? (
          <div>
            <strong>One-time email activation required:</strong> FormSubmit sent an{' '}
            <strong>Activate Form</strong> link to <strong>{brandEmail}</strong>. Open that email
            and click the activation link once so future submissions arrive directly in your inbox.
            Meanwhile, send your details via WhatsApp:
          </div>
        ) : (
          <span>{errorMsg}</span>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pl-6">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-700"
        >
          <MessageCircle size={14} /> Send via WhatsApp
        </a>
        <a
          href={`tel:${brandPhone}`}
          className="inline-flex items-center gap-1.5 bg-[#0B1736] text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#1E4FD6]"
        >
          <Phone size={14} /> Call {brandPhone}
        </a>
      </div>
    </div>
  )
}
