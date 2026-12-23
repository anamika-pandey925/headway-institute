import { useState, useEffect, useMemo } from 'react'
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { useAuth } from '../../contexts/AuthContext'
import SecureDeleteModal from '../../components/admin/SecureDeleteModal'
import { COURSES } from '../../lib/courses'
import { buildWhatsAppUrl, openWhatsApp } from '../../lib/constants'
import {
  Search,
  Filter,
  Phone,
  MessageCircle,
  Trash2,
  Eye,
  Edit2,
  X,
  AlertCircle,
  Download,
  Save,
  Calendar,
  StickyNote,
} from 'lucide-react'
import type { Enquiry, EnquiryStatus } from '../../lib/types'
import { showToast } from '../../lib/toast'
import {
  ENQUIRY_STATUS_OPTIONS,
  normalizeEnquiryStatus,
  getStatusMeta,
  toDateObj,
  formatDateTime,
  formatDateShort,
  exportToCsv,
} from '../../lib/adminHelpers'

export default function AdminAdmissions() {
  const { isAdmin } = useAuth()
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [courseFilter, setCourseFilter] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editForm, setEditForm] = useState({
    studentName: '',
    mobile: '',
    whatsapp: '',
    email: '',
    qualification: '',
    course: '',
    studyMode: '',
    message: '',
    status: 'new' as EnquiryStatus,
    adminNotes: '',
  })
  const [notesDraft, setNotesDraft] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  const loadFromFirestore = async () => {
    const q = query(collection(db, 'admission_enquiries'), orderBy('createdAt', 'desc'))
    const snapshot = await getDocs(q)
    const list: Enquiry[] = []
    snapshot.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as Enquiry)
    })
    return list
  }

  const fetchEnquiries = async () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      setError('Firebase is not configured. Configure environment keys to view Firestore enquiries.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const list = await loadFromFirestore()
      setEnquiries(list)
    } catch (err) {
      console.error('Error fetching enquiries:', err)
      setError('Failed to load enquiries from Firestore. Check your authentication and Firestore security rules.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function init() {
      if (!isFirebaseConfigured) {
        if (active) {
          setLoading(false)
          setError('Firebase is not configured. Configure environment keys to view Firestore enquiries.')
        }
        return
      }
      try {
        const list = await loadFromFirestore()
        if (active) setEnquiries(list)
      } catch (err) {
        console.error('Error fetching enquiries:', err)
        if (active) {
          setError('Failed to load enquiries from Firestore. Check your authentication and Firestore security rules.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const openModal = (enq: Enquiry, editMode = false) => {
    setSelectedEnquiry(enq)
    setIsEditing(editMode)
    setNotesDraft(enq.adminNotes || '')
    setEditForm({
      studentName: enq.studentName || '',
      mobile: enq.mobile || '',
      whatsapp: enq.whatsapp || '',
      email: enq.email || '',
      qualification: enq.qualification || '',
      course: enq.course || '',
      studyMode: enq.studyMode || '',
      message: enq.message || '',
      status: normalizeEnquiryStatus(enq.status),
      adminNotes: enq.adminNotes || '',
    })
  }

  const handleStatusChange = async (id: string, newStatus: EnquiryStatus) => {
    try {
      await updateDoc(doc(db, 'admission_enquiries', id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      })
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status: newStatus } : e)))
      if (selectedEnquiry && selectedEnquiry.id === id) {
        setSelectedEnquiry({ ...selectedEnquiry, status: newStatus })
        setEditForm((prev) => ({ ...prev, status: newStatus }))
      }
      showToast('Enquiry status updated.', 'success')
    } catch (err) {
      console.error('Failed to update status:', err)
      showToast('Could not update status. Verify Firestore permissions.')
    }
  }

  const handleSaveNotes = async () => {
    if (!selectedEnquiry?.id) return
    setSavingNotes(true)
    try {
      await updateDoc(doc(db, 'admission_enquiries', selectedEnquiry.id), {
        adminNotes: notesDraft,
        updatedAt: serverTimestamp(),
      })
      setEnquiries((prev) =>
        prev.map((e) => (e.id === selectedEnquiry.id ? { ...e, adminNotes: notesDraft } : e))
      )
      setSelectedEnquiry({ ...selectedEnquiry, adminNotes: notesDraft })
      showToast('Admin notes saved.', 'success')
    } catch (err) {
      console.error('Failed to save notes:', err)
      showToast('Could not save admin notes.')
    } finally {
      setSavingNotes(false)
    }
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEnquiry?.id) return
    if (!editForm.studentName.trim() || !/^[6-9]\d{9}$/.test(editForm.mobile.trim())) {
      showToast('Please enter a valid student name and 10-digit Indian mobile number.')
      return
    }
    setSaving(true)
    try {
      const updates = {
        studentName: editForm.studentName.trim(),
        mobile: editForm.mobile.trim(),
        whatsapp: editForm.whatsapp.trim() || editForm.mobile.trim(),
        email: editForm.email.trim(),
        qualification: editForm.qualification.trim(),
        course: editForm.course.trim(),
        studyMode: editForm.studyMode.trim(),
        message: editForm.message.trim(),
        status: editForm.status,
        adminNotes: editForm.adminNotes,
        updatedAt: serverTimestamp(),
      }
      await updateDoc(doc(db, 'admission_enquiries', selectedEnquiry.id), updates)
      const updatedRecord: Enquiry = { ...selectedEnquiry, ...updates }
      setEnquiries((prev) => prev.map((item) => (item.id === selectedEnquiry.id ? updatedRecord : item)))
      setSelectedEnquiry(updatedRecord)
      setNotesDraft(updates.adminNotes)
      setIsEditing(false)
      showToast('Enquiry record updated.', 'success')
    } catch (err) {
      console.error('Failed to update enquiry:', err)
      showToast('Could not update enquiry record.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleted = (id: string) => {
    setEnquiries((prev) => prev.filter((e) => e.id !== id))
    if (selectedEnquiry?.id === id) setSelectedEnquiry(null)
  }

  const availableCourses = useMemo(() => {
    const set = new Set<string>(COURSES.map((c) => c.name))
    enquiries.forEach((e) => {
      if (e.course) set.add(e.course)
    })
    return Array.from(set)
  }, [enquiries])

  const filteredEnquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null

    return enquiries.filter((item) => {
      const matchesSearch =
        !q ||
        (item.studentName?.toLowerCase() || '').includes(q) ||
        (item.mobile || '').includes(q) ||
        (item.whatsapp || '').includes(q) ||
        (item.email?.toLowerCase() || '').includes(q) ||
        (item.course?.toLowerCase() || '').includes(q)

      const normStatus = normalizeEnquiryStatus(item.status)
      const matchesStatus = statusFilter === 'all' || normStatus === statusFilter
      const matchesCourse = courseFilter === 'all' || item.course === courseFilter

      let matchesDate = true
      if (fromTime !== null || toTime !== null) {
        const dt = toDateObj(item.createdAt)
        if (!dt) {
          matchesDate = false
        } else {
          const ts = dt.getTime()
          if (fromTime !== null && ts < fromTime) matchesDate = false
          if (toTime !== null && ts > toTime) matchesDate = false
        }
      }

      return matchesSearch && matchesStatus && matchesCourse && matchesDate
    })
  }, [enquiries, searchTerm, statusFilter, courseFilter, dateFrom, dateTo])

  const exportCsv = () => {
    if (filteredEnquiries.length === 0) return
    exportToCsv(
      `headway-enquiries-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Student Name',
        'Mobile',
        'WhatsApp',
        'Email',
        'Current Qualification',
        'Course Interested In',
        'Preferred Study Mode',
        'Status',
        'Submission Date',
        'Student Message',
        'Admin Notes',
      ],
      filteredEnquiries.map((e) => [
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Admission Enquiries
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Review, follow up, edit, and export admission enquiries stored in Firestore.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredEnquiries.length === 0}
            className="btn bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs py-2 px-3 disabled:opacity-50"
          >
            <Download size={14} /> Export CSV ({filteredEnquiries.length})
          </button>
          <button type="button" onClick={fetchEnquiries} className="btn btn-primary text-xs py-2 px-3.5">
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle size={17} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by student name, mobile, WhatsApp, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-9 py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>

          <div>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by course"
              className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              <option value="all">All Courses</option>
              {availableCourses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-gray-400 flex-shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="input-field py-1.5 px-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <span className="text-xs text-gray-400">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="input-field py-1.5 px-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter size={15} className="text-gray-400 flex-shrink-0" />
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex-shrink-0 ${
              statusFilter === 'all'
                ? 'bg-[#0B1736] dark:bg-[#1E4FD6] text-white'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
            }`}
          >
            All ({enquiries.length})
          </button>
          {ENQUIRY_STATUS_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex-shrink-0 ${
                statusFilter === opt.value
                  ? 'bg-[#0B1736] dark:bg-[#1E4FD6] text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
          {(searchTerm || statusFilter !== 'all' || courseFilter !== 'all' || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('')
                setStatusFilter('all')
                setCourseFilter('all')
                setDateFrom('')
                setDateTo('')
              }}
              className="ml-auto text-xs font-semibold text-[#1E4FD6] dark:text-blue-400 hover:underline flex-shrink-0"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-400 text-sm">Loading applications...</div>
        ) : filteredEnquiries.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No admission enquiries found matching current filters.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/70 border-b border-gray-100 dark:border-slate-800 text-gray-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Phone / WhatsApp</th>
                  <th className="py-3 px-4">Course &amp; Qualification</th>
                  <th className="py-3 px-4">Study Mode</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredEnquiries.map((enq) => {
                  const studentName = enq.studentName || 'Unnamed'
                  const mobileNum = enq.mobile || ''
                  const waNum = enq.whatsapp || mobileNum
                  const normStatus = normalizeEnquiryStatus(enq.status)
                  const statusMeta = getStatusMeta(normStatus)
                  return (
                    <tr key={enq.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#0B1736] dark:text-white text-sm flex items-center gap-1.5">
                          <span>{studentName}</span>
                          {enq.adminNotes && (
                            <span title="Has admin notes" className="text-amber-500">
                              <StickyNote size={13} />
                            </span>
                          )}
                        </div>
                        <div className="text-gray-400 text-[11px] truncate max-w-[180px]">
                          {enq.email || 'No email'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-800 dark:text-slate-200">{mobileNum}</div>
                        {waNum && <div className="text-green-700 dark:text-green-400 text-[11px]">WA: {waNum}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-[#1E4FD6] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md inline-block">
                          {enq.course || 'Unassigned'}
                        </span>
                        <div className="text-gray-400 text-[11px] mt-0.5">{enq.qualification || 'N/A'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 dark:text-slate-300 max-w-[160px] truncate">
                        {enq.studyMode || 'Not specified'}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateShort(enq.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={normStatus}
                          onChange={(e) => handleStatusChange(enq.id!, e.target.value as EnquiryStatus)}
                          aria-label={`Status for ${studentName}`}
                          className={`font-semibold rounded-lg px-2.5 py-1 text-xs outline-none border cursor-pointer ${statusMeta.selectClass}`}
                        >
                          {ENQUIRY_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openModal(enq, false)}
                            className="p-1.5 rounded-lg text-gray-500 dark:text-slate-400 hover:text-[#1E4FD6] hover:bg-gray-100 dark:hover:bg-slate-800"
                            title="View Details & Notes"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(enq, true)}
                            className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                            title="Edit Record"
                          >
                            <Edit2 size={15} />
                          </button>
                          {waNum && (
                            <a
                              href={buildWhatsAppUrl(
                                `91${waNum}`,
                                `Hello ${studentName}, greetings from Headway Institute Bahadurgarh regarding your enquiry for ${enq.course}.`
                              )}
                              onClick={(e) => {
                                e.preventDefault()
                                openWhatsApp(
                                  `91${waNum}`,
                                  `Hello ${studentName}, greetings from Headway Institute Bahadurgarh regarding your enquiry for ${enq.course}.`
                                )
                              }}
                              className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 dark:hover:bg-green-950/50"
                              title="WhatsApp"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                          {mobileNum && (
                            <a
                              href={`tel:${mobileNum}`}
                              className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                              title="Call"
                            >
                              <Phone size={15} />
                            </a>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(enq)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                              title="Secure Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View / Edit Modal */}
      {selectedEnquiry && (
        <div className="modal-overlay">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedEnquiry(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
            >
              <X size={20} />
            </button>

            <div className="flex items-center justify-between pr-8 mb-4">
              <div>
                <h3 className="text-xl font-bold text-[#0B1736] dark:text-white font-['Poppins']">
                  {isEditing ? 'Edit Enquiry Record' : selectedEnquiry.studentName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Submitted: {formatDateTime(selectedEnquiry.createdAt)} · ID: {selectedEnquiry.id}
                </p>
              </div>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="btn bg-blue-50 dark:bg-blue-950/60 text-[#1E4FD6] dark:text-blue-300 text-xs px-3 py-1.5"
                >
                  <Edit2 size={13} /> Edit Record
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Student Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.studentName}
                      onChange={(e) => setEditForm({ ...editForm, studentName: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={editForm.mobile}
                      onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={editForm.whatsapp}
                      onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Current Qualification
                    </label>
                    <input
                      type="text"
                      value={editForm.qualification}
                      onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Course Interested In
                    </label>
                    <input
                      type="text"
                      value={editForm.course}
                      onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Preferred Study Mode
                    </label>
                    <input
                      type="text"
                      value={editForm.studyMode}
                      onChange={(e) => setEditForm({ ...editForm, studyMode: e.target.value })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Enquiry Status
                    </label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as EnquiryStatus })}
                      className="input-field py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    >
                      {ENQUIRY_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Student Message
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.message}
                    onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                    className="input-field text-xs resize-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Private Admin Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.adminNotes}
                    onChange={(e) => setEditForm({ ...editForm, adminNotes: e.target.value })}
                    placeholder="Internal counselling remarks, follow-up dates, fee discussion..."
                    className="input-field text-xs resize-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn btn-primary text-xs px-5 py-2">
                    <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="space-y-2.5 border-t border-b border-gray-100 dark:border-slate-800 py-4 text-xs">
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">Mobile:</span>
                    <span className="font-semibold text-gray-800 dark:text-slate-200">{selectedEnquiry.mobile}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">WhatsApp:</span>
                    <span className="font-semibold text-gray-800 dark:text-slate-200">
                      {selectedEnquiry.whatsapp || selectedEnquiry.mobile}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">Email:</span>
                    <span className="font-semibold text-gray-800 dark:text-slate-200">
                      {selectedEnquiry.email || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">Course Interested In:</span>
                    <span className="font-semibold text-[#1E4FD6] dark:text-blue-400 text-right max-w-[260px]">
                      {selectedEnquiry.course}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">Current Qualification:</span>
                    <span className="font-semibold text-gray-800 dark:text-slate-200">
                      {selectedEnquiry.qualification}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 dark:text-slate-400">Preferred Study Mode:</span>
                    <span className="font-semibold text-gray-800 dark:text-slate-200 text-right max-w-[260px]">
                      {selectedEnquiry.studyMode || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-gray-500 dark:text-slate-400">Status:</span>
                    <span className={`px-2.5 py-0.5 rounded-full font-semibold ${getStatusMeta(selectedEnquiry.status).badgeClass}`}>
                      {getStatusMeta(selectedEnquiry.status).label}
                    </span>
                  </div>
                  <div className="py-1">
                    <span className="text-gray-500 dark:text-slate-400 block mb-1">Student Message:</span>
                    <p className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 italic">
                      {selectedEnquiry.message || 'No additional message provided.'}
                    </p>
                  </div>
                </div>

                {/* Private Admin Notes */}
                <div className="mt-4 space-y-2">
                  <label className="block text-xs font-bold text-[#0B1736] dark:text-white">
                    Private Admin Notes (Only visible to admins)
                  </label>
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Add counselling follow-up notes, callback schedule, etc..."
                    className="input-field text-xs resize-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      className="btn bg-[#0B1736] dark:bg-[#1E4FD6] text-white text-xs px-3.5 py-1.5"
                    >
                      <Save size={13} /> {savingNotes ? 'Saving...' : 'Save Notes'}
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppUrl(`91${selectedEnquiry.whatsapp || selectedEnquiry.mobile}`, '')}
                      onClick={(e) => {
                        e.preventDefault()
                        openWhatsApp(`91${selectedEnquiry.whatsapp || selectedEnquiry.mobile}`, '')
                      }}
                      className="btn bg-green-600 text-white text-xs px-3 py-2"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <a
                      href={`tel:${selectedEnquiry.mobile}`}
                      className="btn bg-[#1E4FD6] text-white text-xs px-3 py-2"
                    >
                      <Phone size={14} /> Call
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEnquiry(null)}
                    className="btn bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <SecureDeleteModal
        isOpen={Boolean(deleteTarget?.id)}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
        collectionName="admission_enquiries"
        docId={deleteTarget?.id || ''}
        recordTitle={deleteTarget?.studentName || 'Admission Enquiry'}
        recordSubtitle={
          deleteTarget
            ? `${deleteTarget.email || 'No email'} · ${deleteTarget.mobile || ''} · ${deleteTarget.course || ''}`
            : undefined
        }
        itemTypeLabel="Admission Enquiry"
      />
    </div>
  )
}
