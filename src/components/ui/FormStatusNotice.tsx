import { Database, Mail, MessageCircle, Phone, XCircle } from 'lucide-react'
import { openWhatsAppUrl } from '../../lib/constants'
import type { DeliveryReport } from '../../lib/formSubmit'

interface DeliveryStatusCardsProps {
  report: DeliveryReport
  centered?: boolean
}

export function DeliveryStatusCards({ report, centered = false }: DeliveryStatusCardsProps) {
  return (
    <div className={`space-y-2 text-left ${centered ? 'max-w-md mx-auto' : ''}`}>
      <div
        className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${
          report.db.ok
            ? 'bg-white/90 border-green-200 text-green-900'
            : 'bg-red-50/80 border-red-200 text-red-800'
        }`}
      >
        <Database size={15} className="mt-0.5 flex-shrink-0" />
        <div>
          <div className="font-bold">
            Database Storage:{' '}
            {report.db.ok ? 'Saved' : report.db.status === 'unconfigured' ? 'Not Configured' : 'Failed'}
          </div>
          <div className="opacity-90 mt-0.5">{report.db.detail}</div>
        </div>
      </div>

      <div
        className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${
          report.email.ok
            ? 'bg-white/90 border-green-200 text-green-900'
            : 'bg-amber-50/90 border-amber-200 text-amber-900'
        }`}
      >
        <Mail size={15} className="mt-0.5 flex-shrink-0" />
        <div>
          <div className="font-bold">
            Email Notification:{' '}
            {report.email.ok
              ? 'Delivered'
              : report.email.status === 'unconfigured'
              ? 'Not Configured'
              : 'Failed'}
          </div>
          <div className="opacity-90 mt-0.5">{report.email.detail}</div>
        </div>
      </div>
    </div>
  )
}

interface FormStatusNoticeProps {
  errorMsg: string
  deliveryReport?: DeliveryReport | null
  brandPhone: string
  whatsappUrl: string
}

export default function FormStatusNotice({
  errorMsg,
  deliveryReport,
  brandPhone,
  whatsappUrl,
}: FormStatusNoticeProps) {
  return (
    <div className="p-4 border border-red-200 bg-red-50 text-red-800 rounded-xl text-xs leading-relaxed space-y-3">
      <div className="flex items-start gap-2.5">
        <XCircle size={17} className="text-red-600 flex-shrink-0 mt-0.5" />
        <span className="font-medium">{errorMsg}</span>
      </div>

      {deliveryReport && <DeliveryStatusCards report={deliveryReport} />}

      <div className="flex flex-wrap gap-2 pl-6">
        <a
          href={whatsappUrl}
          onClick={(e) => {
            e.preventDefault()
            openWhatsAppUrl(whatsappUrl)
          }}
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
