import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../../lib/firebase'
import { useAuth } from '../../contexts/AuthContext'
import { getPrivateStudyMaterialUrl } from '../../lib/r2Client'
import type { StudyMaterial } from '../../lib/types'
import {
  BookOpen,
  FileText,
  Video,
  Download,
  ExternalLink,
  LogOut,
  Loader,
  GraduationCap,
  X,
} from 'lucide-react'
import { showToast } from '../../lib/toast'

export default function StudentDashboardPage() {
  const { user, studentProfile, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [materials, setMaterials] = useState<StudyMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pdf' | 'youtube'>('all')
  const [activeVideo, setActiveVideo] = useState<StudyMaterial | null>(null)
  const [openingId, setOpeningId] = useState<string | null>(null)

  useEffect(() => {
    async function loadMaterials() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        return
      }
      try {
        const snap = await getDocs(
          query(collection(db, 'study_materials'), where('published', '==', true))
        )
        const list: StudyMaterial[] = []
        const enrolled = studentProfile?.enrolledCourses || []
        snap.forEach((d) => {
          const item = { id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) }
          const allowed =
            isAdmin ||
            enrolled.length === 0 ||
            enrolled.includes('all') ||
            item.courseId === 'all' ||
            enrolled.includes(item.courseId)
          if (allowed) list.push(item)
        })
        setMaterials(list)
      } catch (err) {
        console.error('Could not load study materials:', err)
      } finally {
        setLoading(false)
      }
    }
    void loadMaterials()
  }, [studentProfile, isAdmin])

  const handleOpenPdf = async (item: StudyMaterial, mode: 'inline' | 'attachment') => {
    if (!item.id) return
    setOpeningId(item.id)
    try {
      const { downloadUrl } = await getPrivateStudyMaterialUrl(item.id, mode)
      window.open(downloadUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to access study material.'
      showToast(msg)
    } finally {
      setOpeningId(null)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/student/login')
  }

  const filtered =
    filter === 'all' ? materials : materials.filter((m) => m.type === filter)

  return (
    <>
      <Helmet>
        <title>Student Dashboard | Headway Institute</title>
      </Helmet>
      <div className="min-h-screen bg-[#F4F7FC]">
        {/* Header */}
        <header className="bg-[#0B1736] text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpeg"
                alt="Headway Institute"
                className="w-10 h-10 rounded-full object-cover bg-white ring-2 ring-amber-400"
              />
              <div>
                <div className="font-bold text-sm font-['Poppins'] flex items-center gap-2">
                  <GraduationCap size={16} className="text-amber-400" /> Student Portal
                </div>
                <div className="text-xs text-blue-200">
                  {studentProfile?.name || user?.email || 'Enrolled Student'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link to="/" className="text-xs font-semibold text-blue-200 hover:text-white">
                Main Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn bg-white/10 hover:bg-red-600 text-white text-xs py-2 px-3.5 gap-1.5"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-black text-[#0B1736] font-['Poppins']">
                Study Notes &amp; Video Lectures
              </h1>
              <p className="text-xs text-gray-500 mt-1">
                Private PDFs open with short-lived 3-minute secure links. YouTube lectures play directly below.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['all', 'pdf', 'youtube'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    filter === tab
                      ? 'bg-[#0B1736] text-white'
                      : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab === 'pdf' ? 'Study Notes (PDF)' : 'Video Lectures'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
              <Loader size={18} className="animate-spin" /> Loading your study materials...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100">
              <BookOpen size={32} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-600">
                No study materials are available for your account yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex flex-col justify-between gap-4"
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
                        {item.type === 'pdf' ? 'PDF Notes' : 'Video Lecture'}
                      </span>
                      <span className="text-[11px] font-semibold text-gray-500">
                        {item.courseName || 'All Courses'}
                      </span>
                    </div>
                    <h2 className="font-bold text-base text-[#0B1736]">{item.title}</h2>
                    {item.description && (
                      <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">{item.description}</p>
                    )}
                  </div>

                  {item.type === 'pdf' ? (
                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                      <button
                        type="button"
                        disabled={openingId === item.id}
                        onClick={() => handleOpenPdf(item, 'inline')}
                        className="btn btn-primary text-xs py-2 px-3.5 flex-1 gap-1.5"
                      >
                        <ExternalLink size={14} />
                        {openingId === item.id ? 'Opening...' : 'Read Online'}
                      </button>
                      <button
                        type="button"
                        disabled={openingId === item.id}
                        onClick={() => handleOpenPdf(item, 'attachment')}
                        className="btn bg-slate-100 hover:bg-slate-200 text-[#0B1736] text-xs py-2 px-3 gap-1.5"
                        title="Download PDF"
                      >
                        <Download size={14} /> Download
                      </button>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(item)}
                        className="btn bg-red-600 hover:bg-red-700 text-white text-xs py-2 px-4 w-full gap-1.5"
                      >
                        <Video size={14} /> Watch Lecture
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>

        {activeVideo?.youtubeVideoId && (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl">
              <div className="px-5 py-3.5 bg-[#0B1736] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm truncate pr-4">{activeVideo.title}</h3>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="text-gray-300 hover:text-white"
                  aria-label="Close video player"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="aspect-video bg-black">
                <iframe
                  title={activeVideo.title}
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeVideoId}?rel=0`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
