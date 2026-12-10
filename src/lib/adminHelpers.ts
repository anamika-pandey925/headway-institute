import type { EnquiryStatus } from './types'

export const ENQUIRY_STATUS_OPTIONS: {
  value: EnquiryStatus
  label: string
  badgeClass: string
  selectClass: string
  barColor: string
}[] = [
  {
    value: 'new',
    label: 'New',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    selectClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    barColor: '#F59E0B',
  },
  {
    value: 'pending',
    label: 'Pending',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
    selectClass: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    barColor: '#F97316',
  },
  {
    value: 'contacted',
    label: 'Contacted',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    selectClass: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    barColor: '#1E4FD6',
  },
  {
    value: 'follow_up_required',
    label: 'Follow-up Required',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
    selectClass: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    barColor: '#7C3AED',
  },
  {
    value: 'admission_completed',
    label: 'Admission Completed',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    selectClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    barColor: '#10B981',
  },
  {
    value: 'rejected',
    label: 'Rejected',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
    selectClass: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    barColor: '#EF4444',
  },
]

export function normalizeEnquiryStatus(status?: string): EnquiryStatus {
  switch (status) {
    case 'new':
    case 'pending':
    case 'contacted':
    case 'follow_up_required':
    case 'admission_completed':
    case 'rejected':
      return status
    case 'admitted':
      return 'admission_completed'
    case 'closed':
      return 'rejected'
    default:
      return 'new'
  }
}

export function getStatusMeta(status?: string) {
  const normalized = normalizeEnquiryStatus(status)
  return ENQUIRY_STATUS_OPTIONS.find((s) => s.value === normalized) || ENQUIRY_STATUS_OPTIONS[0]
}

export function toDateObj(value: unknown): Date | null {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d
  }
  if (typeof value === 'object' && value !== null) {
    const maybeTs = value as { toDate?: () => Date; seconds?: number }
    if (typeof maybeTs.toDate === 'function') {
      const d = maybeTs.toDate()
      return Number.isNaN(d.getTime()) ? null : d
    }
    if (typeof maybeTs.seconds === 'number') {
      return new Date(maybeTs.seconds * 1000)
    }
  }
  return null
}

export function formatDateTime(value: unknown): string {
  const d = toDateObj(value)
  if (!d) return '—'
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateShort(value: unknown): string {
  const d = toDateObj(value)
  if (!d) return '—'
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (cell: string | number) => `"${String(cell ?? '').replace(/"/g, '""')}"`
  const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n')
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
