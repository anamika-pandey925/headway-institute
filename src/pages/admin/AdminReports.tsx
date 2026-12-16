import { useState, useEffect, useMemo } from 'react'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { isAuthorizedAdmin } from '../../lib/adminAuth'
import { exportFirestoreBackup } from '../../lib/firestoreBackup'
import { useAuth } from '../../contexts/AuthContext'
import { Download, Database, AlertCircle, BarChart3, TrendingUp, Users, CheckCircle2 } from 'lucide-react'
import type { Enquiry, ContactMessage } from '../../lib/types'
import {
  ENQUIRY_STATUS_OPTIONS,
  normalizeEnquiryStatus,
  getStatusMeta,
  toDateObj,
  formatDateTime,
  exportToCsv,
} from '../../lib/adminHelpers'

export default function AdminReports() {
  const { user, isAdmin } = useAuth()
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [contacts, setContacts] = useState<ContactMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [exportingBackup, setExportingBackup] = useState(false)
  const [error, setError] = useState('')
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  const [referenceDate] = useState(() => new Date())

  useEffect(() => {
    async function loadData() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        setError('Firebase is not configured. Configure VITE_FIREBASE_* keys to view live analytics.')
        return
      }
      try {
        const [enqSnap, contactSnap] = await Promise.all([
          getDocs(query(collection(db, 'admission_enquiries'), orderBy('createdAt', 'desc'))),
          getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'))),
        ])
        const enqList: Enquiry[] = []
        enqSnap.forEach((d) => enqList.push({ id: d.id, ...d.data() } as Enquiry))
        setEnquiries(enqList)

        const cList: ContactMessage[] = []
        contactSnap.forEach((d) => cList.push({ id: d.id, ...d.data() } as ContactMessage))
        setContacts(cList)
      } catch (err) {
        console.error('Reports load error:', err)
        setError('Unable to load analytics from Firestore. Verify permissions and connection.')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const totalEnquiries = enquiries.length
  const completedCount = enquiries.filter(
    (e) => normalizeEnquiryStatus(e.status) === 'admission_completed'
  ).length
  const conversionRate = totalEnquiries > 0 ? ((completedCount / totalEnquiries) * 100).toFixed(1) : '0.0'

  const timeSeries = useMemo(() => {
    const now = referenceDate
    if (granularity === 'daily') {
      const days: { key: string; label: string; count: number; completed: number }[] = []
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
        const key = d.toISOString().slice(0, 10)
        const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
        days.push({ key, label, count: 0, completed: 0 })
      }
      enquiries.forEach((e) => {
        const dt = toDateObj(e.createdAt)
        if (!dt) return
        const key = dt.toISOString().slice(0, 10)
        const bucket = days.find((b) => b.key === key)
        if (bucket) {
          bucket.count += 1
          if (normalizeEnquiryStatus(e.status) === 'admission_completed') bucket.completed += 1
        }
      })
      return days
    }

    if (granularity === 'weekly') {
      const weeks: { key: string; label: string; start: Date; end: Date; count: number; completed: number }[] = []
      for (let i = 7; i >= 0; i--) {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7, 23, 59, 59)
        const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6, 0, 0, 0)
        const label = `${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
        weeks.push({ key: `w-${i}`, label, start, end, count: 0, completed: 0 })
      }
      enquiries.forEach((e) => {
        const dt = toDateObj(e.createdAt)
        if (!dt) return
        const bucket = weeks.find((w) => dt >= w.start && dt <= w.end)
        if (bucket) {
          bucket.count += 1
          if (normalizeEnquiryStatus(e.status) === 'admission_completed') bucket.completed += 1
        }
      })
      return weeks
    }

    const months: { key: string; label: string; count: number; completed: number }[] = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
      months.push({ key, label, count: 0, completed: 0 })
    }
    enquiries.forEach((e) => {
      const dt = toDateObj(e.createdAt)
      if (!dt) return
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      const bucket = months.find((m) => m.key === key)
      if (bucket) {
        bucket.count += 1
        if (normalizeEnquiryStatus(e.status) === 'admission_completed') bucket.completed += 1
      }
    })
    return months
  }, [enquiries, granularity, referenceDate])

  const maxSeriesCount = Math.max(1, ...timeSeries.map((t) => t.count))

  const courseBreakdown = useMemo(() => {
    const map = new Map<string, number>()
    enquiries.forEach((e) => {
      const key = e.course?.trim() || 'Unspecified'
      map.set(key, (map.get(key) || 0) + 1)
    })
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [enquiries])

  const studyModeBreakdown = useMemo(() => {
    const map = new Map<string, number>()
    enquiries.forEach((e) => {
      const key = e.studyMode?.trim() || 'Not specified'
      map.set(key, (map.get(key) || 0) + 1)
    })
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [enquiries])

  const exportDetailedCsv = () => {
    if (enquiries.length === 0) return
    exportToCsv(
      `headway-enquiries-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Student Name',
        'Mobile',
        'WhatsApp',
        'Email',
        'Qualification',
        'Course',
        'Study Mode',
        'Status',
        'Submission Date',
        'Message',
        'Admin Notes',
      ],
      enquiries.map((e) => [
        e.studentName || '',
        e.mobile || '',
        e.whatsapp || '',
        e.email || '',
        e.qualification || '',
        e.course || '',
        e.studyMode || '',
        getStatusMeta(e.status).label,
        formatDateTime(e.createdAt),
        e.message || '',
        e.adminNotes || '',
      ])
    )
  }

  const exportSummaryCsv = () => {
    const rows: (string | number)[][] = [
      ['Metric', 'Value'],
      ['Total Admission Enquiries', totalEnquiries],
      ['Total Contact Messages', contacts.length],
      ['Completed Admissions', completedCount],
      ['Conversion Rate (%)', `${conversionRate}%`],
      ['', ''],
      ['--- Time Period Breakdown ---', granularity.toUpperCase()],
      ...timeSeries.map((t) => [t.label, `${t.count} enquiries (${t.completed} admitted)`]),
      ['', ''],
      ['--- Course-wise Enquiries ---', 'Count'],
      ...courseBreakdown.map((c) => [c.name, c.count]),
      ['', ''],
      ['--- Study-mode-wise Enquiries ---', 'Count'],
      ...studyModeBreakdown.map((s) => [s.name, s.count]),
    ]
    exportToCsv(
      `headway-analytics-summary-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Category / Label', 'Count / Value'],
      rows.slice(1)
    )
  }

  const exportFullJsonBackup = async () => {
    if (!isFirebaseConfigured || exportingBackup) return
    setExportingBackup(true)
    setError('')
    try {
      const authorized = Boolean(user && isAdmin && (await isAuthorizedAdmin(user)))
      const payload = await exportFirestoreBackup({
        firestoreDb: db,
        user,
        isAdmin: authorized,
      })

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const url = URL.createObjectURL(blob)
      const now = new Date()
      const pad = (n: number) => String(n).padStart(2, '0')
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
      const link = document.createElement('a')
      link.href = url
      link.download = `headway-firestore-backup-${stamp}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      console.error('Full JSON backup export error:', err)
      setError('Unable to export the Firestore JSON backup right now. Please verify your admin permissions and try again.')
    } finally {
      setExportingBackup(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Reports &amp; Analytics
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Daily, weekly, monthly, course-wise, and conversion statistics from Firestore.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportFullJsonBackup}
            disabled={loading || exportingBackup || !isFirebaseConfigured}
            className="btn bg-emerald-600 text-white hover:bg-emerald-700 text-xs py-2 px-3.5 disabled:opacity-50"
          >
            <Database size={14} /> {exportingBackup ? 'Exporting Backup...' : 'Export Full JSON Backup'}
          </button>
          <button
            type="button"
            onClick={exportSummaryCsv}
            disabled={loading}
            className="btn bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs py-2 px-3.5"
          >
            <Download size={14} /> Export Summary CSV
          </button>
          <button
            type="button"
            onClick={exportDetailedCsv}
            disabled={enquiries.length === 0}
            className="btn btn-primary text-xs py-2 px-3.5 disabled:opacity-50"
          >
            <Download size={14} /> Export All Enquiries CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle size={17} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Conversion KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase">
            <span>Total Enquiries</span>
            <Users size={18} className="text-[#1E4FD6]" />
          </div>
          <div className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins'] mt-2">
            {loading ? '...' : totalEnquiries}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase">
            <span>Admissions Completed</span>
            <CheckCircle2 size={18} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins'] mt-2">
            {loading ? '...' : completedCount}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase">
            <span>Conversion Rate</span>
            <TrendingUp size={18} className="text-amber-500" />
          </div>
          <div className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins'] mt-2">
            {loading ? '...' : `${conversionRate}%`}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase">
            <span>Contact Messages</span>
            <BarChart3 size={18} className="text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins'] mt-2">
            {loading ? '...' : contacts.length}
          </div>
        </div>
      </div>

      {/* Daily / Weekly / Monthly Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins']">
              Enquiry Volume Over Time
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Switch between daily (14 days), weekly (8 weeks), and monthly (12 months) views
            </p>
          </div>
          <div className="inline-flex bg-gray-100 dark:bg-slate-800 p-1 rounded-xl self-start">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  granularity === g
                    ? 'bg-[#0B1736] text-white dark:bg-[#1E4FD6]'
                    : 'text-gray-600 dark:text-slate-300 hover:text-[#0B1736]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[540px]">
            <div className="h-52 flex items-end justify-between gap-2 pt-4 border-b border-gray-100 dark:border-slate-800 pb-2">
              {timeSeries.map((item) => {
                const barH = Math.round((item.count / maxSeriesCount) * 150)
                return (
                  <div key={item.key} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#0B1736] dark:text-slate-200">
                      {item.count}
                    </span>
                    <div className="w-full flex items-end justify-center h-[150px]">
                      <div
                        style={{ height: `${Math.max(item.count > 0 ? 8 : 3, barH)}px` }}
                        className="w-full max-w-[28px] rounded-t-md bg-[#1E4FD6] hover:bg-blue-500 transition-all duration-300"
                        title={`${item.label}: ${item.count} enquiries (${item.completed} admitted)`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between gap-2 pt-2">
              {timeSeries.map((item) => (
                <div
                  key={item.key}
                  className="flex-1 text-center text-[10px] font-medium text-gray-500 dark:text-slate-400 truncate"
                >
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Course-wise & Study-mode-wise Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
          <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins'] mb-4">
            Course-wise Enquiries
          </h3>
          {courseBreakdown.length === 0 ? (
            <p className="text-xs text-gray-400 py-8 text-center">No enquiry data available yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {courseBreakdown.map((c) => {
                const pct = totalEnquiries > 0 ? Math.round((c.count / totalEnquiries) * 100) : 0
                return (
                  <div key={c.name}>
                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                      <span className="font-medium text-gray-700 dark:text-slate-200 truncate">
                        {c.name}
                      </span>
                      <span className="font-bold text-[#0B1736] dark:text-white flex-shrink-0">
                        {c.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-[#1E4FD6] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
          <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins'] mb-4">
            Study-Mode-wise &amp; Conversion Breakdown
          </h3>
          {studyModeBreakdown.length === 0 ? (
            <p className="text-xs text-gray-400 py-8 text-center">No study mode data available yet.</p>
          ) : (
            <div className="space-y-3 mb-6">
              {studyModeBreakdown.map((s) => {
                const pct = totalEnquiries > 0 ? Math.round((s.count / totalEnquiries) * 100) : 0
                return (
                  <div key={s.name}>
                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                      <span className="font-medium text-gray-700 dark:text-slate-200 truncate">
                        {s.name}
                      </span>
                      <span className="font-bold text-[#0B1736] dark:text-white flex-shrink-0">
                        {s.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3">
              Stage-wise Conversion Summary
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ENQUIRY_STATUS_OPTIONS.map((opt) => {
                const count = enquiries.filter((e) => normalizeEnquiryStatus(e.status) === opt.value).length
                return (
                  <div
                    key={opt.value}
                    className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700"
                  >
                    <div className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{opt.label}</div>
                    <div className="text-base font-black text-[#0B1736] dark:text-white">{count}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
