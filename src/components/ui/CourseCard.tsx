import { Link } from 'react-router-dom'
import { ArrowRight, MessageCircle, Send } from 'lucide-react'
import type { Course } from '../../lib/types'
import { COURSE_CATEGORIES } from '../../lib/courses'
import { getWhatsAppCourseUrl, openWhatsAppUrl } from '../../lib/constants'
import { useBrand } from '../../hooks/useBrand'

interface CourseCardProps {
  course: Course
  compact?: boolean
}

export default function CourseCard({ course, compact = false }: CourseCardProps) {
  const BRAND = useBrand()
  const categoryMeta = COURSE_CATEGORIES.find((c) => c.id === course.category)
  const waUrl = getWhatsAppCourseUrl(course.name, BRAND.whatsappNumber)

  return (
    <article className="card-hover bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm flex flex-col h-full">
      {/* Image */}
      <div className="relative overflow-hidden bg-slate-100" style={{ height: compact ? 160 : 192 }}>
        <img
          src={course.image}
          alt={`${course.name} at Headway Institute Bahadurgarh`}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1736]/75 via-[#0B1736]/20 to-transparent" />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-[#0B1736] shadow-sm">
            {categoryMeta?.icon} {categoryMeta?.name}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              course.programType === 'coaching'
                ? 'bg-amber-400 text-[#0B1736]'
                : 'bg-[#1E4FD6] text-white'
            }`}
          >
            {course.programType === 'coaching' ? 'Classroom Coaching' : 'Admission Guidance'}
          </span>
          {course.eligibility && (
            <span className="text-[11px] text-white/95 font-medium truncate max-w-[140px]">
              {course.eligibility}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-bold text-[#0B1736] text-base leading-snug mb-2 font-['Poppins'] line-clamp-2">
          {course.name}
        </h3>

        {!compact && (
          <p className="text-gray-600 text-sm leading-relaxed mb-3 line-clamp-3">
            {course.shortDesc}
          </p>
        )}

        {course.subjects && course.subjects.length > 0 && !compact && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {course.subjects.slice(0, 4).map((subj) => (
              <span
                key={subj}
                className="text-[11px] bg-[#F4F7FC] text-[#0B1736] font-medium px-2.5 py-0.5 rounded-md border border-blue-100/70"
              >
                {subj}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-gray-100 flex items-center gap-2">
          <Link
            to={`/courses/${course.slug}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0B1736] text-white text-xs sm:text-sm font-semibold py-2.5 px-3 rounded-xl hover:bg-[#1E4FD6] transition-colors"
          >
            Learn More <ArrowRight size={14} />
          </Link>
          <Link
            to={`/admissions?course=${encodeURIComponent(course.name)}`}
            className="inline-flex items-center justify-center gap-1 bg-amber-500 text-[#0B1736] text-xs sm:text-sm font-bold py-2.5 px-3 rounded-xl hover:bg-amber-400 transition-colors"
            title="Enquire Now"
          >
            <Send size={13} />
            <span>Enquire</span>
          </Link>
          <a
            href={waUrl}
            onClick={(e) => {
              e.preventDefault()
              openWhatsAppUrl(waUrl)
            }}
            className="inline-flex items-center justify-center bg-green-600 text-white p-2.5 rounded-xl hover:bg-green-700 transition-colors"
            title={`Enquire about ${course.name} on WhatsApp`}
            aria-label={`Enquire about ${course.name} on WhatsApp`}
          >
            <MessageCircle size={16} />
          </a>
        </div>
      </div>
    </article>
  )
}
