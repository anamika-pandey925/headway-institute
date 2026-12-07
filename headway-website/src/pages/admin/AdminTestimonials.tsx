import { useState, useEffect } from 'react'
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { Plus, Trash2, Edit2, Star, X } from 'lucide-react'
import type { Testimonial } from '../../lib/types'
import { showToast } from '../../lib/toast'

export default function AdminTestimonials() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Testimonial | null>(null)

  const [name, setName] = useState('')
  const [course, setCourse] = useState('')
  const [rating, setRating] = useState(5)
  const [review, setReview] = useState('')
  const [batch, setBatch] = useState('')

  useEffect(() => {
    async function loadTestimonials() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        return
      }
      try {
        const snap = await getDocs(collection(db, 'testimonials'))
        const list: Testimonial[] = []
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as Testimonial))
        setTestimonials(list)
      } catch (err) {
        console.warn('Could not load testimonials:', err)
      } finally {
        setLoading(false)
      }
    }
    loadTestimonials()
  }, [])

  const openModal = (t?: Testimonial) => {
    if (t) {
      setEditingItem(t)
      setName(t.name)
      setCourse(t.course)
      setRating(t.rating)
      setReview(t.review)
      setBatch(t.batch || '')
    } else {
      setEditingItem(null)
      setName('')
      setCourse('')
      setRating(5)
      setReview('')
      setBatch('')
    }
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFirebaseConfigured) {
      showToast('Configure Firebase credentials first to save verified testimonials.')
      return
    }
    const item: Testimonial = {
      id: editingItem?.id || 'test-' + Date.now(),
      name,
      course,
      rating: Number(rating),
      review,
      batch: batch || undefined,
    }

    try {
      await setDoc(doc(db, 'testimonials', item.id!), item)
      setTestimonials((prev) => {
        const idx = prev.findIndex((i) => i.id === item.id)
        if (idx >= 0) {
          const updated = [...prev]
          updated[idx] = item
          return updated
        }
        return [item, ...prev]
      })
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error saving testimonial:', err)
      showToast('Could not save testimonial. Check Firestore rules.')
    }
  }

  const handleDelete = async (id?: string) => {
    if (!id || !window.confirm('Delete this testimonial?')) return
    try {
      await deleteDoc(doc(db, 'testimonials', id))
      setTestimonials((prev) => prev.filter((t) => t.id !== id))
    } catch (err) {
      console.error('Delete error:', err)
      showToast('Failed to delete testimonial.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] font-['Poppins']">Testimonials Management</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Only genuine, verified student feedback saved here appears on the public Student Feedback page.
          </p>
        </div>
        <button type="button" onClick={() => openModal()} className="btn btn-primary text-xs py-2 px-4 gap-1.5 self-start">
          <Plus size={16} /> Add Verified Review
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-400 text-sm">Loading testimonials...</div>
      ) : testimonials.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-sm text-gray-500">
          No verified student reviews in Firestore yet. Click "Add Verified Review" once you collect real student feedback.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={i < t.rating ? 'fill-amber-400' : 'text-gray-200 fill-gray-200'}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => openModal(t)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button type="button" onClick={() => handleDelete(t.id)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-600 italic leading-relaxed mb-4">"{t.review}"</p>
              </div>
              <div className="border-t border-gray-100 pt-3">
                <div className="font-bold text-[#0B1736] text-xs font-['Poppins']">{t.name}</div>
                <div className="text-[#1E4FD6] text-[11px] font-medium">{t.course}</div>
                {t.batch && <div className="text-gray-400 text-[10px]">{t.batch}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button type="button" onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#0B1736] font-['Poppins'] mb-4">
              {editingItem ? 'Edit Review' : 'Add Verified Review'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Student Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="input-field text-xs py-2" />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Course / Class *</label>
                <input type="text" required value={course} onChange={(e) => setCourse(e.target.value)} className="input-field text-xs py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Rating</label>
                  <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="input-field text-xs py-2">
                    <option value={5}>5 Stars</option>
                    <option value={4}>4 Stars</option>
                    <option value={3}>3 Stars</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Batch / Session</label>
                  <input type="text" value={batch} onChange={(e) => setBatch(e.target.value)} className="input-field text-xs py-2" />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Review Text *</label>
                <textarea rows={4} required value={review} onChange={(e) => setReview(e.target.value)} className="input-field text-xs resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn bg-gray-100 text-gray-700 text-xs px-4 py-2">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary text-xs px-5 py-2">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
