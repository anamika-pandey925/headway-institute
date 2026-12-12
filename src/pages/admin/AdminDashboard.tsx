import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { buildWhatsAppUrl, openWhatsApp } from '../../lib/constants'
import {
  Users,
  Mail,
  UserCheck,
  TrendingUp,
  Clock,
  PhoneCall,
  ArrowRight,
  Phone,
  MessageCircle,
  AlertCircle,
  BarChart3,
} from 'lucide-react'
import type { Enquiry, ContactMessage } from '../../lib/types'
import {
  ENQUIRY_STATUS_OPTIONS,
  normalizeEnquiryStatus,
  getStatusMeta,
  toDateObj,
  formatDateShort,
} from '../../lib/adminHelpers'

export default function AdminDashboard() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [contacts, setContacts] = useState<ContactMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [referenceDate] = useState(() => new Date())

  useEffect(() => {
    async function fetchStats() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        setErrorMsg('Firebase credentials are not configured yet. Configure VITE_FIREBASE_* keys in .env.local to load live Firestore records.')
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

        const contactList: ContactMessage[] = []
        contactSnap.forEach((d) => contactList.push({ id: d.id, ...d.data() } as ContactMessage))
        setContacts(contactList)
      } catch (err) {
        console.warn('Could not fetch from Firebase:', err)
        setErrorMsg('Unable to connect to Firestore. Verify Firestore Security Rules and authentication.')
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  const newCount = enquiries.filter((e) => normalizeEnquiryStatus(e.status) === 'new').length
  const pendingCount = enquiries.filter((e) => normalizeEnquiryStatus(e.status) === 'pending').length
  const contactedCount = enquiries.filter((e) => normalizeEnquiryStatus(e.status) === 'contacted').length
  const completedCount = enquiries.filter(
    (e) => normalizeEnquiryStatus(e.status) === 'admission_completed'
  ).length
  const unreadContacts = contacts.filter((c) => !c.isRead).length
  const recentEnquiries = enquiries.slice(0, 6)

  // Monthly enquiry statistics for the last 6 months
  const monthlyStats = useMemo(() => {
    const now = referenceDate
    const months: { key: string; label: string; count: number; completed: number }[] = []
    for (let i = 5; i >= 0; i--) {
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
        if (normalizeEnquiryStatus(e.status) === 'admission_completed') {
          bucket.completed += 1
        }
      }
    })
    return months
  }, [enquiries, referenceDate])

  const maxMonthlyCount = Math.max(1, ...monthlyStats.map((m) => m.count))

  const statusBreakdown = useMemo(() => {
    return ENQUIRY_STATUS_OPTIONS.map((opt) => ({
      ...opt,
      count: enquiries.filter((e) => normalizeEnquiryStatus(e.status) === opt.value).length,
    }))
  }, [enquiries])

  const statCards = [
    {
      title: 'Total Enquiries',
      value: enquiries.length,
      sub: 'Admission enquiries',
      icon: Users,
      iconBg: 'bg-blue-50 dark:bg-blue-950/60 text-[#1E4FD6] dark:text-blue-400',
    },
    {
      title: 'Contact Messages',
      value: contacts.length,
      sub: `${unreadContacts} unread`,
      icon: Mail,
      iconBg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
    },
    {
      title: 'New Enquiries',
      value: newCount,
      sub: 'Needs initial response',
      icon: TrendingUp,
      iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    },
    {
      title: 'Pending Enquiries',
      value: pendingCount,
      sub: 'Awaiting decision',
      icon: Clock,
      iconBg: 'bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400',
    },
    {
      title: 'Contacted Students',
      value: contactedCount,
      sub: 'In counselling pipeline',
      icon: PhoneCall,
      iconBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
    },
    {
      title: 'Completed Admissions',
      value: completedCount,
      sub:
        enquiries.length > 0
          ? `${Math.round((completedCount / enquiries.length) * 100)}% conversion`
          : 'Confirmed admissions',
      icon: UserCheck,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Dashboard Overview
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            Live snapshot of admission enquiries, contact messages, and monthly trends.
          </p>
        </div>
        <Link
          to="/admin/reports"
          className="btn btn-primary text-xs py-2 px-4 self-start inline-flex items-center gap-1.5"
        >
          <BarChart3 size={15} /> View Detailed Reports
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
          <AlertCircle size={20} className="text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">{errorMsg}</div>
        </div>
      )}

      {/* 6 Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm flex items-center justify-between transition-transform hover:-translate-y-0.5"
            >
              <div>
                <div className="text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-wider">
                  {card.title}
                </div>
                <div className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins'] mt-1">
                  {loading ? '...' : card.value}
                </div>
                <div className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-medium">
                  {card.sub}
                </div>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                <Icon size={23} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts Row: Monthly Enquiry Statistics + Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins']">
                Monthly Enquiry Statistics (Last 6 Months)
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Total enquiries vs. completed admissions per month
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1E4FD6]" /> Enquiries
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Admitted
              </span>
            </div>
          </div>

          <div className="h-48 flex items-end justify-between gap-3 pt-4 border-b border-gray-100 dark:border-slate-800 pb-2">
            {monthlyStats.map((m) => {
              const totalHeight = Math.round((m.count / maxMonthlyCount) * 140)
              const completedHeight = Math.round((m.completed / maxMonthlyCount) * 140)
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <div className="text-[11px] font-bold text-[#0B1736] dark:text-slate-200">
                    {m.count}
                  </div>
                  <div className="w-full max-w-[44px] h-[140px] flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${Math.max(m.count > 0 ? 8 : 3, totalHeight)}px` }}
                      className="w-5 rounded-t-md bg-[#1E4FD6] transition-all duration-500 group-hover:bg-blue-500"
                      title={`${m.label}: ${m.count} enquiries`}
                    />
                    <div
                      style={{ height: `${Math.max(m.completed > 0 ? 8 : 3, completedHeight)}px` }}
                      className="w-5 rounded-t-md bg-emerald-500 transition-all duration-500"
                      title={`${m.label}: ${m.completed} admitted`}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex justify-between gap-3 pt-2">
            {monthlyStats.map((m) => (
              <div
                key={m.key}
                className="flex-1 text-center text-[11px] font-medium text-gray-500 dark:text-slate-400"
              >
                {m.label}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
          <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins'] mb-1">
            Enquiry Status Pipeline
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mb-5">
            Distribution across all stages
          </p>
          <div className="space-y-3.5">
            {statusBreakdown.map((item) => {
              const pct = enquiries.length > 0 ? Math.round((item.count / enquiries.length) * 100) : 0
              return (
                <div key={item.value}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-gray-700 dark:text-slate-300">
                      {item.label}
                    </span>
                    <span className="font-bold text-[#0B1736] dark:text-white">
                      {item.count} <span className="text-gray-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: item.barColor }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Recent Enquiries + Quick Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-[#0B1736] dark:text-white text-lg font-['Poppins']">
                Recent Admission Enquiries
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Latest student forms submitted on the website
              </p>
            </div>
            <Link
              to="/admin/enquiries"
              className="text-xs font-semibold text-[#1E4FD6] dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-400 text-sm">Loading enquiries...</div>
          ) : recentEnquiries.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">
              No enquiries recorded yet. Genuine submissions from the Admission Enquiry Form will appear here.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-800">
              {recentEnquiries.map((enq) => {
                const statusMeta = getStatusMeta(enq.status)
                return (
                  <div key={enq.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#0B1736] dark:text-white truncate">
                        {enq.studentName}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[#1E4FD6] dark:text-blue-400 font-medium truncate max-w-[200px]">
                          {enq.course}
                        </span>
                        <span>•</span>
                        <span>{enq.mobile}</span>
                        <span>•</span>
                        <span>{formatDateShort(enq.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      <a
                        href={buildWhatsAppUrl(`91${enq.whatsapp || enq.mobile}`, '')}
                        onClick={(e) => {
                          e.preventDefault()
                          openWhatsApp(`91${enq.whatsapp || enq.mobile}`, '')
                        }}
                        className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 dark:hover:bg-green-950/50"
                        title="WhatsApp Student"
                      >
                        <MessageCircle size={16} />
                      </a>
                      <a
                        href={`tel:${enq.mobile}`}
                        className="p-1.5 rounded-lg text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800"
                        title="Call Student"
                      >
                        <Phone size={16} />
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 space-y-2.5 h-fit">
          <h3 className="font-bold text-[#0B1736] dark:text-white text-base font-['Poppins'] mb-3">
            Quick Shortcuts
          </h3>
          {[
            { label: 'Process Admission Enquiries', to: '/admin/enquiries' },
            { label: `Review Contact Messages (${unreadContacts} unread)`, to: '/admin/messages' },
            { label: 'View Reports & Analytics', to: '/admin/reports' },
            { label: 'Manage Courses & Categories', to: '/admin/courses' },
            { label: 'Update Photo Gallery', to: '/admin/gallery' },
            { label: 'Manage Verified Testimonials', to: '/admin/testimonials' },
            { label: 'Publish Notices & Alerts', to: '/admin/notices' },
            { label: 'Update Website Settings', to: '/admin/settings' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-gray-700 dark:text-slate-200 hover:text-[#1E4FD6] dark:hover:text-blue-400 text-xs font-semibold transition-colors"
            >
              <span>{item.label}</span>
              <ArrowRight size={14} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
