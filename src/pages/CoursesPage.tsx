import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, X, Info } from 'lucide-react'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import CourseCard from '../components/ui/CourseCard'
import { COURSE_CATEGORIES, PROGRAM_GROUPS, getCourseProgramGroup } from '../lib/courses'
import { useCourses } from '../hooks/useCourses'
import type { CourseCategory, EnquiryCategoryGroup } from '../lib/types'

export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { publishedCourses } = useCourses()
  const [search, setSearch] = useState('')
  const [activeGroup, setActiveGroup] = useState<EnquiryCategoryGroup | 'all'>('all')

  const urlCat = searchParams.get('category') as CourseCategory | null
  const activeCategory: CourseCategory | 'all' =
    urlCat && COURSE_CATEGORIES.some((c) => c.id === urlCat) ? urlCat : 'all'

  const handleCategoryChange = (cat: CourseCategory | 'all') => {
    if (cat === 'all') {
      setSearchParams({})
    } else {
      setSearchParams({ category: cat })
    }
  }

  const filtered = publishedCourses.filter((c) => {
    const matchGroup = activeGroup === 'all' || getCourseProgramGroup(c) === activeGroup
    const matchCat = activeCategory === 'all' || c.category === activeCategory
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.shortDesc.toLowerCase().includes(q) ||
      (c.subjects && c.subjects.some((s) => s.toLowerCase().includes(q)))
    return matchGroup && matchCat && matchSearch
  })

  return (
    <>
      <Helmet>
        <title>Courses Directory | Headway Institute Bahadurgarh</title>
        <meta
          name="description"
          content="Explore all courses at Headway Institute Bahadurgarh: School Education (6th–12th), NIOS, D.Pharm, B.Pharm, ANM, GNM, B.Sc Nursing, BMLT, DMLT, B.Tech, M.Tech, MBA, BBA, BCA, BA, B.Com, M.Com, M.Ed, B.Ed & Polytechnic."
        />
        <link rel="canonical" href="https://headwayinstitute.in/courses" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
            Course <span className="text-amber-400">Directory</span>
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-8">
            Explore school classroom coaching, NIOS support, and admission guidance across higher education, pharmacy, paramedical, engineering, management, and polytechnic pathways.
          </p>

          {/* Search */}
          <div className="max-w-xl mx-auto relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by course or subject (e.g. BCA, Science, D.Pharm, B.Ed, Polytechnic)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search courses"
              className="w-full pl-11 pr-10 py-3.5 rounded-xl bg-white text-gray-800 text-sm font-medium outline-none shadow-lg"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <section className="bg-white border-b border-gray-200 sticky top-16 md:top-20 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-2.5">
          {/* 3 Main Program Groups */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mr-1">
              Program Track:
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveGroup('all')
                handleCategoryChange('all')
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeGroup === 'all'
                  ? 'bg-[#0B1736] text-white'
                  : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
              }`}
            >
              All Tracks
            </button>
            {PROGRAM_GROUPS.map((grp) => (
              <button
                type="button"
                key={grp.id}
                onClick={() => {
                  setActiveGroup(grp.id)
                  handleCategoryChange('all')
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  activeGroup === grp.id
                    ? 'bg-[#1E4FD6] text-white'
                    : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 text-gray-500 flex-shrink-0 mr-1">
              <Filter size={15} />
              <span className="text-xs font-bold uppercase tracking-wider">Category:</span>
            </div>
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[#0B1736] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({publishedCourses.length})
            </button>
            {COURSE_CATEGORIES.map((cat) => {
              const count = publishedCourses.filter((c) => c.category === cat.id).length
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    activeCategory === cat.id
                      ? 'bg-[#1E4FD6] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {cat.icon} {cat.shortName} ({count})
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Transparency Note */}
      <div className="bg-blue-50/70 border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-start sm:items-center gap-2.5 text-xs text-[#0B1736]">
          <Info size={16} className="text-[#1E4FD6] flex-shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong>Program Distinction:</strong> School &amp; Senior Secondary classes are taught as offline classroom coaching at Headway Institute. Higher education, Pharmacy, Paramedical, Engineering, Management, Education, NIOS &amp; Polytechnic programs include admission counselling and academic guidance for partner institutions.
          </p>
        </div>
      </div>

      {/* Courses Grid */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filtered.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
                <p className="text-gray-600 text-sm">
                  Showing <strong className="text-[#0B1736]">{filtered.length}</strong> program
                  {filtered.length !== 1 ? 's' : ''}
                  {activeCategory !== 'all' &&
                    ` in ${COURSE_CATEGORIES.find((c) => c.id === activeCategory)?.name}`}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((course, i) => (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.3) }}
                  >
                    <CourseCard course={course} />
                  </motion.div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-20 bg-white rounded-3xl border border-gray-100">
              <div className="text-5xl mb-4">🔍</div>
              <h2 className="text-xl font-bold text-[#0B1736] mb-2 font-['Poppins']">
                No matching courses found
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                Try clearing the search query or selecting a different category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  handleCategoryChange('all')
                }}
                className="btn btn-primary rounded-xl"
              >
                Show All Courses
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
