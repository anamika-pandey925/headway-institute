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
import { buildWhatsAppUrl, openWhatsApp } from '../../lib/constants'
import {
  Search,
  Mail,
  MailOpen,
  Trash2,
  Eye,
  X,
  AlertCircle,
  Download,
  Phone,
  MessageCircle,
  Save,
  StickyNote,
} from 'lucide-react'
import type { ContactMessage } from '../../lib/types'
import { showToast } from '../../lib/toast'
import { formatDateTime, formatDateShort, exportToCsv } from '../../lib/adminHelpers'

export default function AdminContacts() {
  const { isAdmin } = useAuth()
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null)
  const [notesDraft, setNotesDraft] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  const fetchMessages = async () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      setError('Firebase is not configured. Configure VITE_FIREBASE_* keys to view Firestore contact messages.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const snap = await getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc')))
      const list: ContactMessage[] = []
      snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ContactMessage))
      setMessages(list)
    } catch (err) {
      console.error('Error fetching contact messages:', err)
      setError('Failed to load contact messages from Firestore. Check authentication and security rules.')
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
          setError('Firebase is not configured. Configure VITE_FIREBASE_* keys to view Firestore contact messages.')
        }
        return
      }
      try {
        const snap = await getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc')))
        const list: ContactMessage[] = []
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ContactMessage))
        if (active) setMessages(list)
      } catch (err) {
        console.error('Error fetching contact messages:', err)
        if (active) {
          setError('Failed to load contact messages from Firestore. Check authentication and security rules.')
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

  const toggleReadStatus = async (msg: ContactMessage, targetRead?: boolean) => {
    if (!msg.id) return
    const nextRead = typeof targetRead === 'boolean' ? targetRead : !msg.isRead
    try {
      await updateDoc(doc(db, 'contact_messages', msg.id), {
        isRead: nextRead,
        updatedAt: serverTimestamp(),
      })
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: nextRead } : m)))
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage({ ...selectedMessage, isRead: nextRead })
      }
      showToast(nextRead ? 'Marked as read.' : 'Marked as unread.', 'success')
    } catch (err) {
      console.error('Failed to update read status:', err)
      showToast('Could not update message status.')
    }
  }

  const openMessageModal = async (msg: ContactMessage) => {
    setSelectedMessage(msg)
    setNotesDraft(msg.adminNotes || '')
    if (!msg.isRead && msg.id) {
      try {
        await updateDoc(doc(db, 'contact_messages', msg.id), {
          isRead: true,
          updatedAt: serverTimestamp(),
        })
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m)))
        setSelectedMessage({ ...msg, isRead: true })
      } catch {
        // non-blocking
      }
    }
  }

  const handleSaveNotes = async () => {
    if (!selectedMessage?.id) return
    setSavingNotes(true)
    try {
      await updateDoc(doc(db, 'contact_messages', selectedMessage.id), {
        adminNotes: notesDraft,
        updatedAt: serverTimestamp(),
      })
      setMessages((prev) =>
        prev.map((m) => (m.id === selectedMessage.id ? { ...m, adminNotes: notesDraft } : m))
      )
      setSelectedMessage({ ...selectedMessage, adminNotes: notesDraft })
      showToast('Internal notes saved.', 'success')
    } catch (err) {
      console.error('Failed to save notes:', err)
      showToast('Could not save internal notes.')
    } finally {
      setSavingNotes(false)
    }
  }

  const handleDeleted = (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
    if (selectedMessage?.id === id) setSelectedMessage(null)
  }

  const filteredMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return messages.filter((m) => {
      const matchesSearch =
        !q ||
        (m.name?.toLowerCase() || '').includes(q) ||
        (m.email?.toLowerCase() || '').includes(q) ||
        (m.phone || '').includes(q) ||
        (m.subject?.toLowerCase() || '').includes(q) ||
        (m.message?.toLowerCase() || '').includes(q)
      const matchesRead =
        readFilter === 'all' ||
        (readFilter === 'unread' && !m.isRead) ||
        (readFilter === 'read' && m.isRead)
      return matchesSearch && matchesRead
    })
  }, [messages, searchTerm, readFilter])

  const unreadCount = messages.filter((m) => !m.isRead).length

  const exportCsv = () => {
    if (filteredMessages.length === 0) return
    exportToCsv(
      `headway-contact-messages-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Sender Name', 'Email', 'Phone', 'Subject', 'Message', 'Status', 'Submitted At', 'Internal Notes'],
      filteredMessages.map((m) => [
        m.name || '',
        m.email || '',
        m.phone || '',
        m.subject || 'General Enquiry',
        m.message || '',
        m.isRead ? 'Read' : 'Unread',
        formatDateTime(m.createdAt),
        m.adminNotes || '',
      ])
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Contact Messages
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Manage messages submitted via the website Contact Form ({unreadCount} unread).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredMessages.length === 0}
            className="btn bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs py-2 px-3 disabled:opacity-50"
          >
            <Download size={14} /> Export CSV
          </button>
          <button type="button" onClick={fetchMessages} className="btn btn-primary text-xs py-2 px-3.5">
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

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by sender name, email, subject, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-9 py-2 text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {(['all', 'unread', 'read'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setReadFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                readFilter === tab
                  ? 'bg-[#0B1736] dark:bg-[#1E4FD6] text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab} {tab === 'unread' ? `(${unreadCount})` : tab === 'all' ? `(${messages.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-400 text-sm">Loading contact messages...</div>
        ) : filteredMessages.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No contact messages found matching current filters.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/70 border-b border-gray-100 dark:border-slate-800 text-gray-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Sender</th>
                  <th className="py-3 px-4">Subject &amp; Message</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredMessages.map((msg) => (
                  <tr
                    key={msg.id}
                    className={`transition-colors ${
                      !msg.isRead
                        ? 'bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/70 dark:hover:bg-blue-950/40'
                        : 'hover:bg-gray-50/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0B1736] dark:text-white text-sm flex items-center gap-1.5">
                        {!msg.isRead && <span className="w-2 h-2 rounded-full bg-[#1E4FD6]" />}
                        <span>{msg.name}</span>
                        {msg.adminNotes && (
                          <span title="Has internal notes" className="text-amber-500">
                            <StickyNote size={13} />
                          </span>
                        )}
                      </div>
                      <div className="text-gray-500 dark:text-slate-400 text-[11px]">{msg.email}</div>
                      {msg.phone && (
                        <div className="text-gray-400 text-[11px]">{msg.phone}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-[#0B1736] dark:text-slate-200 truncate">
                        {msg.subject || 'General Enquiry'}
                      </div>
                      <div className="text-gray-500 dark:text-slate-400 truncate mt-0.5">
                        {msg.message}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateShort(msg.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          msg.isRead
                            ? 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-blue-100 text-[#1E4FD6] dark:bg-blue-900/50 dark:text-blue-300'
                        }`}
                      >
                        {msg.isRead ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openMessageModal(msg)}
                          className="p-1.5 rounded-lg text-gray-500 dark:text-slate-400 hover:text-[#1E4FD6] hover:bg-gray-100 dark:hover:bg-slate-800"
                          title="View Message"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleReadStatus(msg)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                          title={msg.isRead ? 'Mark as Unread' : 'Mark as Read'}
                        >
                          {msg.isRead ? <Mail size={15} /> : <MailOpen size={15} />}
                        </button>
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(
                            `Re: ${msg.subject || 'Your message to Headway Institute'}`
                          )}&body=${encodeURIComponent(`Hello ${msg.name},\n\nThank you for contacting Headway Institute, Bahadurgarh.\n\n`)}`}
                          className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                          title="Reply via Email"
                        >
                          <Mail size={15} />
                        </a>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(msg)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                            title="Secure Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div className="modal-overlay">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedMessage(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-bold text-[#0B1736] dark:text-white font-['Poppins'] mb-1">
              {selectedMessage.name}
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">
              {formatDateTime(selectedMessage.createdAt)} · {selectedMessage.email}
            </p>

            <div className="space-y-2.5 border-t border-b border-gray-100 dark:border-slate-800 py-4 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-slate-400">Subject:</span>
                <span className="font-semibold text-[#0B1736] dark:text-white">
                  {selectedMessage.subject || 'General Enquiry'}
                </span>
              </div>
              {selectedMessage.phone && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-slate-400">Mobile:</span>
                  <span className="font-semibold text-gray-800 dark:text-slate-200">
                    {selectedMessage.phone}
                  </span>
                </div>
              )}
              <div className="pt-1">
                <span className="text-gray-500 dark:text-slate-400 block mb-1">Message:</span>
                <p className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {selectedMessage.message}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="block text-xs font-bold text-[#0B1736] dark:text-white">
                Internal Admin Notes
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add internal notes about this message or follow-up..."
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
                  href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                    `Re: ${selectedMessage.subject || 'Your message to Headway Institute'}`
                  )}&body=${encodeURIComponent(
                    `Hello ${selectedMessage.name},\n\nThank you for contacting Headway Institute, Bahadurgarh.\n\n`
                  )}`}
                  className="btn bg-[#1E4FD6] text-white text-xs px-3 py-2"
                >
                  <Mail size={14} /> Reply Email
                </a>
                {selectedMessage.phone && (
                  <>
                    <a
                      href={buildWhatsAppUrl(`91${selectedMessage.phone}`, '')}
                      onClick={(e) => {
                        e.preventDefault()
                        openWhatsApp(`91${selectedMessage.phone}`, '')
                      }}
                      className="btn bg-green-600 text-white text-xs px-3 py-2"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <a
                      href={`tel:${selectedMessage.phone}`}
                      className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs px-3 py-2"
                    >
                      <Phone size={14} /> Call
                    </a>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleReadStatus(selectedMessage)}
                className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs px-3 py-2"
              >
                {selectedMessage.isRead ? 'Mark Unread' : 'Mark Read'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SecureDeleteModal
        isOpen={Boolean(deleteTarget?.id)}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
        collectionName="contact_messages"
        docId={deleteTarget?.id || ''}
        recordTitle={deleteTarget?.name || 'Contact Message'}
        recordSubtitle={deleteTarget?.email || deleteTarget?.subject || undefined}
        itemTypeLabel="Contact Message"
      />
    </div>
  )
}
