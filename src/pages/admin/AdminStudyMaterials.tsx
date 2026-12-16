import { useState, useEffect } from 'react'
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { COURSES } from '../../lib/courses'
import {
  deleteR2Object,
  extractYouTubeVideoId,
  getPrivateStudyMaterialUrl,
  uploadFileToR2,
} from '../../lib/r2Client'
import type { StudyMaterial, StudyMaterialType } from '../../lib/types'
import {
  FileText,
  Video,
  Plus,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Upload,
  Loader,
  X,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react'
import { showToast } from '../../lib/toast'

export default function AdminStudyMaterials() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<StudyMaterial | null>(null)
  const [saving, setSaving] = useState(false)

  const [type, setType] = useState<StudyMaterialType>('pdf')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [courseId, setCourseId] = useState('all')
  const [file, setFile] = useState<File | null>(null)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [published, setPublished] = useState(true)

  useEffect(() => {
    async function loadMaterials() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        return
      }
      try {
        const snap = await getDocs(collection(db, 'study_materials'))
        const list: StudyMaterial[] = []
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) }))
        setMaterials(list)
      } catch (err) {
        console.warn('Could not load study materials:', err)
      } finally {
        setLoading(false)
      }
    }
    void loadMaterials()
  }, [])

  const openCreateModal = () => {
    setEditingItem(null)
    setType('pdf')
    setTitle('')
    setDescription('')
    setCourseId('all')
    setFile(null)
    setYoutubeUrl('')
    setPublished(true)
    setIsModalOpen(true)
  }

  const openEditModal = (item: StudyMaterial) => {
    setEditingItem(item)
    setType(item.type)
    setTitle(item.title)
    setDescription(item.description || '')
    setCourseId(item.courseId || 'all')
    setFile(null)
    setYoutubeUrl(item.youtubeUrl || '')
    setPublished(item.published)
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    if (editingItem?.id) {
      setSaving(true)
      try {
        let youtubeVideoId = editingItem.youtubeVideoId
        if (editingItem.type === 'youtube') {
          const parsed = extractYouTubeVideoId(youtubeUrl)
          if (!parsed) {
            showToast('Please enter a valid YouTube video URL or 11-character video ID.')
            setSaving(false)
            return
          }
          youtubeVideoId = parsed
        }
        const courseName =
          courseId === 'all' ? 'All Courses' : COURSES.find((c) => c.id === courseId)?.name || courseId

        await updateDoc(doc(db, 'study_materials', editingItem.id), {
          title: title.trim(),
          description: description.trim(),
          courseId,
          courseName,
          published,
          ...(editingItem.type === 'youtube' ? { youtubeUrl: youtubeUrl.trim(), youtubeVideoId } : {}),
          updatedAt: serverTimestamp(),
        })
        setMaterials((prev) =>
          prev.map((m) =>
            m.id === editingItem.id
              ? {
                  ...m,
                  title: title.trim(),
                  description: description.trim(),
                  courseId,
                  courseName,
                  published,
                  ...(editingItem.type === 'youtube'
                    ? { youtubeUrl: youtubeUrl.trim(), youtubeVideoId }
                    : {}),
                }
              : m
          )
        )
        setIsModalOpen(false)
        showToast('Study material updated.', 'success')
      } catch (err) {
        console.error(err)
        showToast('Could not update study material.')
      } finally {
        setSaving(false)
      }
      return
    }

    setSaving(true)
    let uploadedR2Key: string | undefined
    try {
      const courseName =
        courseId === 'all' ? 'All Courses' : COURSES.find((c) => c.id === courseId)?.name || courseId

      const newId = 'mat-' + Date.now()
      let payload: StudyMaterial = {
        id: newId,
        title: title.trim(),
        description: description.trim(),
        courseId,
        courseName,
        type,
        published,
      }

      if (type === 'pdf') {
        if (!file) {
          showToast('Please select a PDF file to upload.')
          setSaving(false)
          return
        }
        if (file.type !== 'application/pdf') {
          showToast('Only PDF files (application/pdf) are allowed.')
          setSaving(false)
          return
        }
        if (file.size > 25 * 1024 * 1024) {
          showToast('PDF file must be 25 MB or smaller.')
          setSaving(false)
          return
        }
        const uploaded = await uploadFileToR2({ file, scope: 'study-notes' })
        uploadedR2Key = uploaded.objectKey
        payload = {
          ...payload,
          r2Key: uploaded.objectKey,
          fileName: file.name,
          fileSizeBytes: file.size,
        }
      } else {
        const videoId = extractYouTubeVideoId(youtubeUrl)
        if (!videoId) {
          showToast('Please enter a valid YouTube link or video ID.')
          setSaving(false)
          return
        }
        payload = {
          ...payload,
          youtubeUrl: youtubeUrl.trim(),
          youtubeVideoId: videoId,
        }
      }

      try {
        await setDoc(doc(db, 'study_materials', newId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } catch (firestoreErr) {
        if (uploadedR2Key) {
          await deleteR2Object(uploadedR2Key, 'private').catch((e) =>
            console.error('Orphan R2 cleanup failed:', e)
          )
        }
        throw firestoreErr
      }

      setMaterials((prev) => [payload, ...prev])
      setIsModalOpen(false)
      showToast('Study material added.', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save study material.'
      showToast(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (item: StudyMaterial) => {
    if (!item.id || !window.confirm(`Delete "${item.title}"?`)) return
    try {
      if (item.type === 'pdf' && item.r2Key) {
        await deleteR2Object(item.r2Key, 'private')
      }
      await deleteDoc(doc(db, 'study_materials', item.id))
      setMaterials((prev) => prev.filter((m) => m.id !== item.id))
      showToast('Study material deleted.', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete study material.'
      showToast(msg)
    }
  }

  const handleTogglePublished = async (item: StudyMaterial) => {
    if (!item.id) return
    const next = !item.published
    try {
      await updateDoc(doc(db, 'study_materials', item.id), {
        published: next,
        updatedAt: serverTimestamp(),
      })
      setMaterials((prev) => prev.map((m) => (m.id === item.id ? { ...m, published: next } : m)))
      showToast(next ? 'Published to Student Portal.' : 'Unpublished from Student Portal.', 'success')
    } catch {
      showToast('Could not update publish status.')
    }
  }

  const handlePreviewPdf = async (item: StudyMaterial) => {
    if (!item.id) return
    try {
      const { downloadUrl } = await getPrivateStudyMaterialUrl(item.id, 'inline')
      window.open(downloadUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not open PDF.'
      showToast(msg)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Study Notes &amp; Videos
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Upload private Study Notes PDFs (Cloudflare R2 private bucket) and manage YouTube lecture links for active students.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary text-xs py-2 px-4 gap-1.5 self-start"
        >
          <Plus size={16} /> Add Study Material
        </button>
      </div>

      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5 text-amber-600" />
        <p>
          <strong>Privacy Notice:</strong> Study Notes PDFs are stored in a private Cloudflare R2 bucket and require active student login + 180s signed URLs. Unlisted YouTube links are gated behind Student Portal login in the UI, but YouTube itself does not enforce per-student access if a URL is shared externally.
        </p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
          <Loader size={16} className="animate-spin" /> Loading study materials...
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
          No study materials added yet. Click &quot;Add Study Material&quot; to upload a PDF or link a YouTube lecture.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      item.type === 'pdf'
                        ? 'bg-blue-100 text-[#1E4FD6]'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.type === 'pdf' ? <FileText size={11} /> : <Video size={11} />}
                    {item.type === 'pdf' ? 'Private PDF' : 'YouTube Video'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.published ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-[#0B1736] dark:text-white">{item.title}</h3>
                <p className="text-[11px] text-[#1E4FD6] font-semibold mt-0.5">
                  {item.courseName || 'All Courses'}
                </p>
                {item.description && (
                  <p className="text-xs text-gray-600 dark:text-slate-400 mt-1.5 line-clamp-2">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-800">
                {item.type === 'pdf' ? (
                  <button
                    type="button"
                    onClick={() => handlePreviewPdf(item)}
                    className="text-xs font-semibold text-[#1E4FD6] hover:underline inline-flex items-center gap-1"
                  >
                    <ExternalLink size={13} /> Open Signed PDF
                  </button>
                ) : (
                  <a
                    href={item.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <ExternalLink size={13} /> Watch on YouTube
                  </a>
                )}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePublished(item)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300"
                    title={item.published ? 'Unpublish' : 'Publish'}
                  >
                    {item.published ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg bg-blue-50 text-[#1E4FD6]"
                    title="Edit"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg bg-red-50 text-red-600"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#0B1736] dark:text-white font-['Poppins'] mb-4">
              {editingItem ? 'Edit Study Material' : 'Add Study Material'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {!editingItem && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('pdf')}
                    className={`py-2 rounded-xl font-bold border ${
                      type === 'pdf'
                        ? 'bg-[#0B1736] text-white border-[#0B1736]'
                        : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    Study Notes PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('youtube')}
                    className={`py-2 rounded-xl font-bold border ${
                      type === 'youtube'
                        ? 'bg-[#0B1736] text-white border-[#0B1736]'
                        : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    YouTube Video
                  </button>
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Class 12 Physics Chapter 1 Notes"
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Course Scope
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  <option value="all">All Enrolled Students</option>
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {type === 'pdf' && !editingItem && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Upload PDF (Private R2 Bucket, max 25 MB) *
                  </label>
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl p-4 cursor-pointer hover:border-[#1E4FD6]">
                    <Upload size={16} className="text-[#1E4FD6]" />
                    <span className="truncate">{file ? file.name : 'Choose PDF file...'}</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              )}

              {type === 'youtube' && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    YouTube Video URL *
                  </label>
                  <input
                    type="text"
                    required
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-gray-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />
                Publish immediately to Student Portal
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary text-xs px-5 py-2">
                  {saving ? 'Saving...' : 'Save Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
