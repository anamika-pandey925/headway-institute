import { useState, useEffect } from 'react'
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { Plus, Trash2, Bell, X } from 'lucide-react'
import type { Notice } from '../../lib/types'
import { showToast } from '../../lib/toast'
import { invalidateNoticesCache } from '../../hooks/useNotices'

const DEFAULT_NOTICES: Notice[] = [
  {
    id: 'notice-admissions',
    title: 'Admissions Open Soon!',
    content: 'Enquiries are open for Classes 6th–12th coaching and higher-education admission guidance.',
    type: 'admission',
    date: 'Current',
    active: true,
  },
]

export default function AdminNotices() {
  const [notices, setNotices] = useState<Notice[]>(DEFAULT_NOTICES)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState<Notice['type']>('admission')

  useEffect(() => {
    async function loadNotices() {
      if (!isFirebaseConfigured) return
      try {
        const snap = await getDocs(collection(db, 'notices'))
        if (!snap.empty) {
          const list: Notice[] = []
          snap.forEach((d) => list.push({ id: d.id, ...d.data() } as Notice))
          setNotices(list)
        }
      } catch (err) {
        console.warn('Could not load notices:', err)
      }
    }
    loadNotices()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFirebaseConfigured) {
      showToast('Configure Firebase credentials first to publish notices.')
      return
    }
    const newNotice: Notice = {
      id: 'notice-' + Date.now(),
      title,
      content,
      type,
      date: new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      active: true,
    }
    try {
      await setDoc(doc(db, 'notices', newNotice.id!), newNotice)
      invalidateNoticesCache()
      setNotices([newNotice, ...notices])
      setTitle('')
      setContent('')
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error saving notice:', err)
      showToast('Failed to publish notice.')
    }
  }

  const toggleActive = async (notice: Notice) => {
    if (!notice.id || !isFirebaseConfigured) return
    try {
      await updateDoc(doc(db, 'notices', notice.id), { active: !notice.active })
      invalidateNoticesCache()
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, active: !n.active } : n))
      )
    } catch (err) {
      console.error('Error toggling notice:', err)
    }
  }

  const handleDelete = async (id?: string) => {
    if (!id || !window.confirm('Delete this notice?')) return
    if (isFirebaseConfigured) {
      try {
        await deleteDoc(doc(db, 'notices', id))
        invalidateNoticesCache()
      } catch (err) {
        console.error('Delete error:', err)
        showToast('Failed to delete notice.')
        return
      }
    }
    setNotices((prev) => prev.filter((n) => n.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] font-['Poppins']">Notices &amp; Alerts</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Publish official admission announcements and exam notices.
          </p>
        </div>
        <button type="button" onClick={() => setIsModalOpen(true)} className="btn btn-primary text-xs py-2 px-4 gap-1.5 self-start">
          <Plus size={16} /> Publish Notice
        </button>
      </div>

      <div className="space-y-3">
        {notices.map((n) => (
          <div key={n.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E4FD6] flex items-center justify-center flex-shrink-0">
                <Bell size={18} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="badge badge-primary text-[10px] uppercase font-bold">{n.type}</span>
                  <span className={`badge text-[10px] font-bold ${n.active ? 'badge-green' : 'bg-gray-100 text-gray-500'}`}>
                    {n.active ? 'Active' : 'Hidden'}
                  </span>
                  <span className="text-[11px] text-gray-400">{n.date}</span>
                </div>
                <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins']">{n.title}</h3>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{n.content}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => toggleActive(n)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                {n.active ? 'Hide' : 'Show'}
              </button>
              <button type="button" onClick={() => handleDelete(n.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" title="Delete">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button type="button" onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#0B1736] font-['Poppins'] mb-4">Publish Notice</h3>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Notice Title *</label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="input-field text-xs py-2" />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Type *</label>
                <select value={type} onChange={(e) => setType(e.target.value as Notice['type'])} className="input-field text-xs py-2">
                  <option value="admission">Admission Update</option>
                  <option value="exam">Exam Schedule</option>
                  <option value="general">General Notice</option>
                  <option value="result">Result Update</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Details *</label>
                <textarea rows={4} required value={content} onChange={(e) => setContent(e.target.value)} className="input-field text-xs resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn bg-gray-100 text-gray-700 text-xs px-4 py-2">Cancel</button>
                <button type="submit" className="btn btn-primary text-xs px-5 py-2">Publish</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
