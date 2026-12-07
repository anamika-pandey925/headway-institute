import { useState, useEffect } from 'react'
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { COURSES as DEFAULT_COURSES, COURSE_CATEGORIES } from '../../lib/courses'
import { Plus, Search, Edit2, Trash2, X, ExternalLink, UploadCloud, Eye, EyeOff } from 'lucide-react'
import type { Course, CourseCategory, ProgramType } from '../../lib/types'
import { Link } from 'react-router-dom'
import { showToast } from '../../lib/toast'
import { invalidateCoursesCache } from '../../hooks/useCourses'

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)

  // Form states
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState<CourseCategory>('school')
  const [programType, setProgramType] = useState<ProgramType>('coaching')
  const [duration, setDuration] = useState('')
  const [eligibility, setEligibility] = useState('')
  const [image, setImage] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [description, setDescription] = useState('')
  const [subjects, setSubjects] = useState('')
  const [highlights, setHighlights] = useState('')
  const [guidanceNote, setGuidanceNote] = useState('')
  const [published, setPublished] = useState(true)

  useEffect(() => {
    async function load() {
      if (!isFirebaseConfigured) return
      try {
        const snap = await getDocs(collection(db, 'courses'))
        if (!snap.empty) {
          const list: Course[] = []
          snap.forEach((d) => list.push({ id: d.id, ...d.data() } as Course))
          setCourses(list)
        }
      } catch (err) {
        console.warn('Using default catalogue:', err)
      }
    }
    load()
  }, [])

  const syncDefaultsToFirestore = async () => {
    if (!isFirebaseConfigured) {
      showToast('Configure Firebase credentials first to sync courses to Firestore.')
      return
    }
    setSyncing(true)
    try {
      await Promise.all(DEFAULT_COURSES.map((c) => setDoc(doc(db, 'courses', c.id), c)))
      invalidateCoursesCache()
      setCourses(DEFAULT_COURSES)
      showToast('Default course catalogue synced to Firestore.', 'success')
    } catch (err) {
      console.error('Sync failed:', err)
      showToast('Failed to sync courses. Check Firestore rules and authentication.')
    } finally {
      setSyncing(false)
    }
  }

  const openCreateModal = () => {
    setEditingCourse(null)
    setName('')
    setSlug('')
    setCategory('school')
    setProgramType('coaching')
    setDuration('')
    setEligibility('')
    setImage('https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80')
    setShortDesc('')
    setDescription('')
    setSubjects('')
    setHighlights('')
    setGuidanceNote(
      'Delivered as classroom academic coaching or admission guidance for partner institution programs.'
    )
    setPublished(true)
    setIsModalOpen(true)
  }

  const openEditModal = (c: Course) => {
    setEditingCourse(c)
    setName(c.name)
    setSlug(c.slug)
    setCategory(c.category)
    setProgramType(c.programType)
    setDuration(c.duration || '')
    setEligibility(c.eligibility || '')
    setImage(c.image)
    setShortDesc(c.shortDesc)
    setDescription(c.description)
    setSubjects(c.subjects ? c.subjects.join('\n') : '')
    setHighlights(c.highlights ? c.highlights.join('\n') : '')
    setGuidanceNote(c.guidanceNote || '')
    setPublished(c.published !== false)
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const autoSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

    const courseData: Course = {
      id: editingCourse?.id || 'course-' + Date.now(),
      name,
      slug: autoSlug,
      category,
      programType,
      duration: duration.trim() || undefined,
      eligibility: eligibility.trim() || undefined,
      image,
      shortDesc,
      description,
      subjects: subjects.split('\n').filter(Boolean),
      highlights: highlights.split('\n').filter(Boolean),
      guidanceNote,
      published,
    }

    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'courses', courseData.id), courseData)
        invalidateCoursesCache()
      } catch (err) {
        console.error('Firestore save error:', err)
        showToast('Could not save to Firestore. Check permissions.')
        return
      }
    }

    setCourses((prev) => {
      const idx = prev.findIndex((item) => item.id === courseData.id)
      if (idx >= 0) {
        const updated = [...prev]
        updated[idx] = courseData
        return updated
      }
      return [courseData, ...prev]
    })
    setIsModalOpen(false)
  }

  const togglePublished = async (course: Course) => {
    const nextPublished = course.published === false
    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'courses', course.id), { published: nextPublished })
        invalidateCoursesCache()
      } catch (err) {
        console.error('Failed to toggle publish state:', err)
        showToast('Could not update course publish status in Firestore.')
        return
      }
    }
    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, published: nextPublished } : c))
    )
    showToast(nextPublished ? 'Course published.' : 'Course unpublished.', 'success')
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return
    if (isFirebaseConfigured) {
      try {
        await deleteDoc(doc(db, 'courses', id))
        invalidateCoursesCache()
      } catch (err) {
        console.error('Firestore delete error:', err)
        showToast('Failed to delete from Firestore.')
        return
      }
    }
    setCourses((prev) => prev.filter((c) => c.id !== id))
  }

  const filtered = courses.filter((c) => {
    const matchCat = activeCategory === 'all' || c.category === activeCategory
    const matchSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.shortDesc.toLowerCase().includes(searchTerm.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] font-['Poppins']">Course Management</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Add, edit, or organize Headway Institute courses across all 10 categories.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={syncDefaultsToFirestore}
            disabled={syncing}
            className="btn bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs py-2 px-3.5"
          >
            <UploadCloud size={15} /> {syncing ? 'Syncing...' : 'Sync Catalogue to Firestore'}
          </button>
          <button type="button" onClick={openCreateModal} className="btn btn-primary text-xs py-2 px-4">
            <Plus size={16} /> Add Course
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-9 py-2 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 ${
              activeCategory === 'all' ? 'bg-[#0B1736] text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            All ({courses.length})
          </button>
          {COURSE_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 ${
                activeCategory === cat.id ? 'bg-[#1E4FD6] text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((course) => (
          <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="relative h-36 bg-gray-100">
              <img src={course.image} alt={course.name} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 badge bg-[#0B1736] text-white text-[10px] uppercase">
                {course.category}
              </span>
              <span className="absolute top-3 right-3 badge bg-amber-400 text-[#0B1736] text-[10px] uppercase">
                {course.programType}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1 line-clamp-1">
                {course.name}
              </h3>
              <p className="text-gray-500 text-xs line-clamp-2 mb-4">{course.shortDesc}</p>
              <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/courses/${course.slug}`}
                    target="_blank"
                    className="text-xs font-semibold text-[#1E4FD6] flex items-center gap-1"
                  >
                    <ExternalLink size={13} /> View
                  </Link>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      course.published === false
                        ? 'bg-gray-100 text-gray-500'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {course.published === false ? 'Unpublished' : 'Published'}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => togglePublished(course)}
                    className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                    title={course.published === false ? 'Publish Course' : 'Unpublish Course'}
                  >
                    {course.published === false ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(course)}
                    className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                    title="Edit"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(course.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-4">
              {editingCourse ? 'Edit Course' : 'Add Course'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Course Name *</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="input-field text-xs py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">URL Slug</label>
                  <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} className="input-field text-xs py-2" placeholder="auto-generated if empty" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Category *</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value as CourseCategory)} className="input-field text-xs py-2">
                    {COURSE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Service Type *</label>
                  <select value={programType} onChange={(e) => setProgramType(e.target.value as ProgramType)} className="input-field text-xs py-2">
                    <option value="coaching">Classroom Coaching</option>
                    <option value="guidance">Partner Institution Admission Guidance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Duration (only if verified)</label>
                  <input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} className="input-field text-xs py-2" placeholder="Leave blank if varies by institution" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Eligibility (only if verified)</label>
                  <input type="text" value={eligibility} onChange={(e) => setEligibility(e.target.value)} className="input-field text-xs py-2" placeholder="e.g. After Class 10th" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Image URL</label>
                <input type="url" value={image} onChange={(e) => setImage(e.target.value)} className="input-field text-xs py-2" />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Short Description *</label>
                <input type="text" required value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="input-field text-xs py-2" />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Overview Description *</label>
                <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="input-field text-xs resize-none" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Subjects (1 per line)</label>
                  <textarea rows={3} value={subjects} onChange={(e) => setSubjects(e.target.value)} className="input-field text-xs resize-none" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Support Highlights (1 per line)</label>
                  <textarea rows={3} value={highlights} onChange={(e) => setHighlights(e.target.value)} className="input-field text-xs resize-none" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Transparency / Guidance Note</label>
                <textarea rows={2} value={guidanceNote} onChange={(e) => setGuidanceNote(e.target.value)} className="input-field text-xs resize-none" />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="rounded border-gray-300 text-[#1E4FD6]"
                />
                <span className="font-semibold text-gray-700">Published on public website</span>
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn bg-gray-100 text-gray-700 text-xs px-4 py-2">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary text-xs px-5 py-2">
                  Save Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
