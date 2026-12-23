import { useState, useEffect } from 'react'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { adminManageStudent } from '../../lib/r2Client'
import { COURSES } from '../../lib/courses'
import type { StudentProfile } from '../../lib/types'
import { UserPlus, Loader, ShieldCheck, ShieldOff, Edit2, X, Search } from 'lucide-react'
import { showToast } from '../../lib/toast'

export default function AdminStudents() {
  const [students, setStudents] = useState<StudentProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>(['all'])

  const loadStudents = async () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const snap = await getDocs(query(collection(db, 'students'), orderBy('createdAt', 'desc')))
      const list: StudentProfile[] = []
      snap.forEach((d) => list.push({ uid: d.id, ...(d.data() as Omit<StudentProfile, 'uid'>) }))
      setStudents(list)
    } catch {
      try {
        const snap = await getDocs(collection(db, 'students'))
        const list: StudentProfile[] = []
        snap.forEach((d) => list.push({ uid: d.id, ...(d.data() as Omit<StudentProfile, 'uid'>) }))
        setStudents(list)
      } catch (err) {
        console.warn('Could not load students:', err)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadStudents()
  }, [])

  const openCreateModal = () => {
    setEditingStudent(null)
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setEnrolledCourses(['all'])
    setIsModalOpen(true)
  }

  const openEditModal = (student: StudentProfile) => {
    setEditingStudent(student)
    setName(student.name)
    setEmail(student.email)
    setPhone(student.phone || '')
    setPassword('')
    setEnrolledCourses(student.enrolledCourses?.length ? student.enrolledCourses : ['all'])
    setIsModalOpen(true)
  }

  const toggleCourseSelection = (courseId: string) => {
    if (courseId === 'all') {
      setEnrolledCourses(['all'])
      return
    }
    setEnrolledCourses((prev) => {
      const withoutAll = prev.filter((id) => id !== 'all')
      const next = withoutAll.includes(courseId)
        ? withoutAll.filter((id) => id !== courseId)
        : [...withoutAll, courseId]
      return next.length === 0 ? ['all'] : next
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setSaving(true)
    try {
      if (editingStudent) {
        await adminManageStudent({
          action: 'update',
          uid: editingStudent.uid,
          name: name.trim(),
          phone: phone.trim(),
          enrolledCourses,
        })
        setStudents((prev) =>
          prev.map((s) =>
            s.uid === editingStudent.uid
              ? { ...s, name: name.trim(), phone: phone.trim(), enrolledCourses }
              : s
          )
        )
        showToast('Student profile updated.', 'success')
      } else {
        const res = (await adminManageStudent({
          action: 'create',
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          enrolledCourses,
        })) as { student: StudentProfile }
        setStudents((prev) => [res.student, ...prev])
        showToast('Student account created.', 'success')
      }
      setIsModalOpen(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save student.'
      showToast(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (student: StudentProfile) => {
    const nextActive = !student.active
    try {
      await adminManageStudent({
        action: 'toggle-active',
        uid: student.uid,
        active: nextActive,
      })
      setStudents((prev) =>
        prev.map((s) => (s.uid === student.uid ? { ...s, active: nextActive } : s))
      )
      showToast(
        nextActive ? 'Student account activated.' : 'Student account deactivated.',
        'success'
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update student status.'
      showToast(msg)
    }
  }

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#0B1736] dark:text-white font-['Poppins']">
            Student Accounts
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Create and manage enrolled student accounts for the Student Portal. Public registration is disabled.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary text-xs py-2 px-4 gap-1.5 self-start"
        >
          <UserPlus size={16} /> Create Student Account
        </button>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search students by name, email, or phone..."
          className="input-field !pl-10 text-xs py-2.5 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
            <Loader size={16} className="animate-spin" /> Loading student accounts...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500 dark:text-slate-400">
            No student accounts found. Click &quot;Create Student Account&quot; to add an enrolled student.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Access Scope</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filtered.map((s) => (
                  <tr key={s.uid} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-[#0B1736] dark:text-white">
                      <div>{s.name}</div>
                      {s.phone && <div className="text-[11px] text-gray-500">{s.phone}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{s.email}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                      {!s.enrolledCourses?.length || s.enrolledCourses.includes('all')
                        ? 'All Published Materials'
                        : `${s.enrolledCourses.length} course(s)`}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          s.active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {s.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="p-1.5 rounded-lg bg-blue-50 text-[#1E4FD6] hover:bg-blue-100"
                          title="Edit Student"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          className={`p-1.5 rounded-lg ${
                            s.active
                              ? 'bg-red-50 text-red-600 hover:bg-red-100'
                              : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                          }`}
                          title={s.active ? 'Deactivate Student' : 'Activate Student'}
                        >
                          {s.active ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-gray-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#0B1736] dark:text-white font-['Poppins'] mb-4">
              {editingStudent ? 'Edit Student Account' : 'Create Student Account'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              {!editingStudent && (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Student Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                      Initial Password * (min 6 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                  Course Access
                </label>
                <div className="max-h-40 overflow-y-auto border border-gray-200 dark:border-slate-700 rounded-xl p-3 space-y-1.5">
                  <label className="flex items-center gap-2 font-semibold text-[#1E4FD6]">
                    <input
                      type="checkbox"
                      checked={enrolledCourses.includes('all')}
                      onChange={() => toggleCourseSelection('all')}
                    />
                    All Published Study Materials
                  </label>
                  {COURSES.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-gray-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={enrolledCourses.includes(c.id)}
                        onChange={() => toggleCourseSelection(c.id)}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary text-xs px-5 py-2">
                  {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
