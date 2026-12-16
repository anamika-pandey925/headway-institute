import { useState, useEffect, useMemo } from 'react'
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { deleteR2Object, uploadFileToR2 } from '../../lib/r2Client'
import { ACTUAL_GALLERY_IMAGES } from '../../lib/gallery'
import { Plus, Trash2, Edit2, X, Upload, Loader } from 'lucide-react'
import type { GalleryImage } from '../../lib/types'
import { showToast } from '../../lib/toast'

const GALLERY_CATEGORIES: { value: GalleryImage['category']; label: string }[] = [
  { value: 'students', label: 'Student Sessions' },
  { value: 'classroom', label: 'Classrooms' },
  { value: 'counselling', label: 'Counselling Desk' },
  { value: 'campus', label: 'Campus & Facilities' },
  { value: 'brochures', label: 'Program Brochures' },
  { value: 'institute', label: 'Institute' },
]

export default function AdminGallery() {
  const [uploadedImages, setUploadedImages] = useState<GalleryImage[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingImage, setEditingImage] = useState<GalleryImage | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<'all' | GalleryImage['category']>('all')

  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [category, setCategory] = useState<GalleryImage['category']>('campus')
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    async function loadGallery() {
      if (!isFirebaseConfigured) return
      try {
        const snap = await getDocs(collection(db, 'gallery'))
        const list: GalleryImage[] = []
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as GalleryImage))
        setUploadedImages(list)
      } catch (err) {
        console.warn('Could not load gallery from Firestore:', err)
      }
    }
    loadGallery()
  }, [])

  const previewUrl = useMemo(() => {
    if (file) return URL.createObjectURL(file)
    return url.trim() || ''
  }, [file, url])

  useEffect(() => {
    return () => {
      if (file && previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [file, previewUrl])

  const openAddModal = () => {
    setEditingImage(null)
    setUrl('')
    setFile(null)
    setCaption('')
    setCategory('campus')
    setIsModalOpen(true)
  }

  const openEditModal = (img: GalleryImage) => {
    setEditingImage(img)
    setUrl(img.url)
    setFile(null)
    setCaption(img.caption)
    setCategory(img.category)
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!caption.trim()) return

    if (!isFirebaseConfigured) {
      showToast('Configure Firebase credentials first to manage gallery photos.')
      return
    }

    if (editingImage?.id) {
      setUploading(true)
      try {
        await updateDoc(doc(db, 'gallery', editingImage.id), {
          caption: caption.trim(),
          category,
        })
        setUploadedImages((prev) =>
          prev.map((item) =>
            item.id === editingImage.id
              ? { ...item, caption: caption.trim(), category }
              : item
          )
        )
        setIsModalOpen(false)
        showToast('Gallery photo updated.', 'success')
      } catch (err) {
        console.error('Update error:', err)
        showToast('Could not update gallery photo.')
      } finally {
        setUploading(false)
      }
      return
    }

    if (!file && !url.trim()) {
      showToast('Please select an image file or enter an image URL.', 'info')
      return
    }

    setUploading(true)
    let uploadedR2Key: string | undefined
    try {
      let finalUrl = url.trim()
      let storageProvider: 'r2' | 'external' = 'external'

      if (file) {
        const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
        if (!allowedTypes.has(file.type)) {
          showToast('Only JPEG, PNG, and WebP image files are allowed.')
          setUploading(false)
          return
        }
        if (file.size > 5 * 1024 * 1024) {
          showToast('Image file must be 5 MB or smaller.')
          setUploading(false)
          return
        }
        const uploaded = await uploadFileToR2({ file, scope: 'gallery' })
        if (!uploaded.publicUrl) {
          throw new Error('Server did not return a public URL for the uploaded image.')
        }
        finalUrl = uploaded.publicUrl
        uploadedR2Key = uploaded.objectKey
        storageProvider = 'r2'
      }

      const newImg: GalleryImage = {
        id: 'gallery-' + Date.now(),
        url: finalUrl,
        caption: caption.trim(),
        category,
        storageProvider,
        ...(uploadedR2Key ? { r2Key: uploadedR2Key } : {}),
      }

      try {
        await setDoc(doc(db, 'gallery', newImg.id!), newImg)
      } catch (firestoreErr) {
        if (uploadedR2Key) {
          await deleteR2Object(uploadedR2Key, 'public').catch((cleanupErr) =>
            console.error('Orphan R2 cleanup failed:', cleanupErr)
          )
        }
        throw firestoreErr
      }

      setUploadedImages((prev) => [newImg, ...prev])
      setUrl('')
      setFile(null)
      setCaption('')
      setIsModalOpen(false)
      showToast('Photo uploaded to gallery.', 'success')
    } catch (err) {
      console.error('Upload error:', err)
      const msg = err instanceof Error ? err.message : 'Could not upload photo.'
      showToast(msg)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (img: GalleryImage) => {
    if (!img.id || !window.confirm('Delete this uploaded photo from Gallery and storage?')) return
    try {
      if (img.r2Key) {
        await deleteR2Object(img.r2Key, 'public')
      }
      await deleteDoc(doc(db, 'gallery', img.id))
      setUploadedImages((prev) => prev.filter((item) => item.id !== img.id))
      showToast('Photo deleted.', 'success')
    } catch (err) {
      console.error('Delete error:', err)
      const msg = err instanceof Error ? err.message : 'Could not delete photo.'
      showToast(msg)
    }
  }

  const filteredUploaded =
    categoryFilter === 'all'
      ? uploadedImages
      : uploadedImages.filter((img) => img.category === categoryFilter)

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Gallery Management
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Upload new institute photos to Cloudflare R2, edit titles, and organize categories.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn btn-primary text-xs py-2 px-4 gap-1.5 self-start"
        >
          <Plus size={16} /> Upload Photo
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-[#0B1736] dark:bg-[#1E4FD6] text-white'
              : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700'
          }`}
        >
          All ({uploadedImages.length})
        </button>
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            type="button"
            key={cat.value}
            onClick={() => setCategoryFilter(cat.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 ${
              categoryFilter === cat.value
                ? 'bg-[#1E4FD6] text-white'
                : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Firestore Uploaded Images */}
      <div>
        <h3 className="font-bold text-[#0B1736] dark:text-white text-sm font-['Poppins'] mb-3">
          Firestore Uploaded Photos ({filteredUploaded.length})
        </h3>
        {filteredUploaded.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-100 dark:border-slate-800 text-xs text-gray-500 dark:text-slate-400">
            No custom photos found for this category. Click &quot;Upload Photo&quot; to add institute photographs.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredUploaded.map((img) => (
              <div
                key={img.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col"
              >
                <div className="h-44 bg-gray-50 dark:bg-slate-800 relative">
                  <img src={img.url} alt={img.caption} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 badge bg-[#0B1736] text-white text-[10px] uppercase">
                    {img.category}
                  </span>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(img)}
                      className="p-1.5 rounded-lg bg-white/90 text-[#1E4FD6] hover:bg-white shadow-sm"
                      title="Edit Title & Category"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(img)}
                      className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 shadow-sm"
                      title="Delete Photo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="p-3 text-xs text-gray-700 dark:text-slate-200 font-medium truncate">
                  {img.caption}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Built-in Actual Project Images */}
      <div>
        <h3 className="font-bold text-[#0B1736] dark:text-white text-sm font-['Poppins'] mb-3">
          Included Project Institute Images ({ACTUAL_GALLERY_IMAGES.length})
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {ACTUAL_GALLERY_IMAGES.map((img) => (
            <div
              key={img.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col"
            >
              <div className="h-36 bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-2">
                <img src={img.url} alt={img.caption} className="max-h-full max-w-full object-contain" />
              </div>
              <div className="p-2.5 text-[11px] text-gray-700 dark:text-slate-300 font-medium truncate border-t border-gray-100 dark:border-slate-800">
                {img.caption}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
            >
              <X size={20} />
            </button>

            <h3 className="text-lg font-bold text-[#0B1736] dark:text-white font-['Poppins'] mb-4">
              {editingImage ? 'Edit Photo Details' : 'Add Photo to Gallery'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {!editingImage && (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Upload Image File (Cloudflare R2, max 5 MB)
                    </label>
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl p-4 cursor-pointer hover:border-[#1E4FD6] transition-colors">
                      <Upload size={16} className="text-[#1E4FD6]" />
                      <span className="text-gray-600 dark:text-slate-300 truncate">
                        {file ? file.name : 'Choose JPEG, PNG, or WebP image...'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Or Image URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                </>
              )}

              {previewUrl && (
                <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 h-36 bg-gray-50 dark:bg-slate-800">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Image Title / Caption *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Students at Headway Institute Bahadurgarh"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GalleryImage['category'])}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {GALLERY_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button type="submit" disabled={uploading} className="btn btn-primary text-xs px-5 py-2">
                  {uploading ? (
                    <>
                      <Loader size={14} className="animate-spin" /> Saving...
                    </>
                  ) : editingImage ? (
                    'Update Photo'
                  ) : (
                    'Save Photo'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
