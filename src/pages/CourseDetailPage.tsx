import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle,
  ChevronRight,
  ArrowLeft,
  MessageCircle,
  Phone,
  Info,
  Clock,
  UserCheck,
} from 'lucide-react'
import { Helmet } from 'react-helmet-async'
import { COURSE_CATEGORIES } from '../lib/courses'
import { getWhatsAppCourseUrl, openWhatsAppUrl } from '../lib/constants'
import { useBrand } from '../hooks/useBrand'
import { useCourses } from '../hooks/useCourses'
import EnquiryForm from '../components/ui/EnquiryForm'

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const BRAND = useBrand()
  const { publishedCourses } = useCourses()

  const course = publishedCourses.find((c) => c.slug === slug)

  if (!course) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold text-[#0B1736] font-['Poppins']">Course Not Found</h1>
        <p className="text-gray-500 text-sm">The requested course page could not be found.</p>
        <Link to="/courses" className="btn btn-primary rounded-xl">
          Back to Course Directory
        </Link>
      </div>
    )
  }

  const categoryMeta = COURSE_CATEGORIES.find((cat) => cat.id === course.category)
  const waUrl = getWhatsAppCourseUrl(course.name, BRAND.whatsappNumber)
  const relatedCourses = publishedCourses
    .filter((c) => c.category === course.category && c.id !== course.id)
    .slice(0, 3)

  return (
    <>
      <Helmet>
        <title>{course.name} | Headway Institute Bahadurgarh</title>
        <meta
          name="description"
          content={`${course.name} at Headway Institute, Bahadurgarh. ${course.shortDesc}`}
        />
        <link rel="canonical" href={`https://headwayinstitute.in/courses/${course.slug}`} />
      </Helmet>

      {/* Breadcrumb */}
      <div className="bg-gray-50 border-b border-gray-200 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-xs sm:text-sm text-gray-500">
          <Link to="/" className="hover:text-[#1E4FD6]">Home</Link>
          <ChevronRight size={14} />
          <Link to="/courses" className="hover:text-[#1E4FD6]">Courses</Link>
          <ChevronRight size={14} />
          <Link to={`/courses?category=${course.category}`} className="hover:text-[#1E4FD6] hidden sm:inline">
            {categoryMeta?.name}
          </Link>
          <ChevronRight size={14} className="hidden sm:inline" />
          <span className="text-[#0B1736] font-semibold line-clamp-1">{course.name}</span>
        </div>
      </div>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-white overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-blue-200 hover:text-white mb-6 text-sm transition-colors"
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold">
                {categoryMeta?.icon} {categoryMeta?.name}
              </span>
              <span className="inline-flex items-center bg-amber-400 text-[#0B1736] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {course.programType === 'coaching' ? 'Classroom Coaching' : 'Admission Guidance'}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-black font-['Poppins'] mb-4">
              {course.name}
            </h1>
            <p className="text-blue-100 text-base sm:text-lg leading-relaxed mb-6">
              {course.shortDesc}
            </p>

            <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
              {course.duration && (
                <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl">
                  <Clock size={15} className="text-amber-300" />
                  <span>Duration: {course.duration}</span>
                </div>
              )}
              {course.eligibility && (
                <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl">
                  <UserCheck size={15} className="text-amber-300" />
                  <span>Eligibility: {course.eligibility}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Detail Column */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-4 flex items-center gap-2">
                  <BookOpen size={20} className="text-[#1E4FD6]" /> Program Overview
                </h2>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                  {course.description}
                </p>

                <div className="mt-5 p-4 rounded-xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5 text-xs sm:text-sm text-[#0B1736]">
                  <Info size={18} className="text-[#1E4FD6] flex-shrink-0 mt-0.5" />
                  <p>{course.guidanceNote}</p>
                </div>
              </div>

              {course.subjects && course.subjects.length > 0 && (
                <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
                  <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-4">
                    Subjects &amp; Areas Covered
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {course.subjects.map((sub) => (
                      <div key={sub} className="flex items-center gap-2.5 p-3 bg-[#F4F7FC] rounded-xl text-sm font-medium text-[#0B1736]">
                        <CheckCircle size={15} className="text-[#1E4FD6] flex-shrink-0" />
                        <span>{sub}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-4">
                  Key Support Highlights
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {course.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-2.5 text-sm text-gray-700">
                      <CheckCircle size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                <img
                  src={course.image}
                  alt={course.name}
                  className="w-full h-44 object-cover rounded-xl mb-5"
                />

                <div className="space-y-3 text-sm mb-6">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Category</span>
                    <span className="font-semibold text-[#0B1736] text-right">{categoryMeta?.name}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Service Type</span>
                    <span className="font-semibold text-[#1E4FD6]">
                      {course.programType === 'coaching' ? 'Classroom Coaching' : 'Admission Guidance'}
                    </span>
                  </div>
                  {course.eligibility && (
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Eligibility</span>
                      <span className="font-semibold text-[#0B1736] text-right max-w-[170px]">{course.eligibility}</span>
                    </div>
                  )}
                  {course.duration && (
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Duration</span>
                      <span className="font-semibold text-[#0B1736]">{course.duration}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2">
                    <span className="text-gray-500">Counselling</span>
                    <span className="font-semibold text-green-700">Available at Campus</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <a href="#course-enquiry" className="btn btn-primary w-full justify-center text-sm rounded-xl">
                    Enquire Now
                  </a>
                  <a
                    href={waUrl}
                    onClick={(e) => {
                      e.preventDefault()
                      openWhatsAppUrl(waUrl)
                    }}
                    className="btn w-full justify-center text-sm bg-green-600 hover:bg-green-700 text-white rounded-xl"
                  >
                    <MessageCircle size={16} /> WhatsApp Enquiry
                  </a>
                  <a
                    href={`tel:${BRAND.phone}`}
                    className="btn w-full justify-center text-sm bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl"
                  >
                    <Phone size={15} /> Call {BRAND.phone}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Course Enquiry Form */}
          <div id="course-enquiry" className="mt-12 bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-gray-100 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-[#0B1736] font-['Poppins'] mb-2 text-center">
              Enquire About {course.name}
            </h2>
            <p className="text-gray-500 text-sm text-center mb-6">
              Submit your details below and our counselling team will connect with you.
            </p>
            <EnquiryForm preselectedCourse={course.name} />
          </div>

          {/* Related Courses */}
          {relatedCourses.length > 0 && (
            <div className="mt-14">
              <h2 className="text-2xl font-bold text-[#0B1736] font-['Poppins'] mb-6">
                More in {categoryMeta?.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedCourses.map((rc) => (
                  <Link
                    key={rc.id}
                    to={`/courses/${rc.slug}`}
                    className="card-hover bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm block"
                  >
                    <img src={rc.image} alt={rc.name} className="w-full h-36 object-cover" loading="lazy" />
                    <div className="p-4">
                      <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1 line-clamp-2">
                        {rc.name}
                      </h3>
                      <p className="text-gray-500 text-xs line-clamp-2">{rc.shortDesc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
