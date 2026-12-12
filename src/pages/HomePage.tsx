import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  Compass,
  BookOpen,
  Users,
  HeartHandshake,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  Sparkles,
  GraduationCap,
  Bell,
  MessageSquareQuote,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import { collection, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import CourseCard from '../components/ui/CourseCard'
import FAQAccordion from '../components/ui/FAQAccordion'
import SectionHeader from '../components/ui/SectionHeader'
import EnquiryForm from '../components/ui/EnquiryForm'
import SocialLinks from '../components/ui/SocialLinks'
import TestimonialCard from '../components/ui/TestimonialCard'
import { COURSE_CATEGORIES } from '../lib/courses'
import { openWhatsApp } from '../lib/constants'
import { useBrand, type Brand } from '../hooks/useBrand'
import { useCourses } from '../hooks/useCourses'
import { useNotices } from '../hooks/useNotices'
import type { GalleryImage, Testimonial } from '../lib/types'

const WHY_CHOOSE = [
  {
    icon: <BookOpen size={22} />,
    title: 'Focused Academic Coaching',
    desc: 'Structured classroom instruction for Classes 6th to 12th across Science, Commerce, and Humanities streams.',
  },
  {
    icon: <Compass size={22} />,
    title: 'Transparent Admission Guidance',
    desc: 'Honest, step-by-step counselling for higher education, pharmacy, paramedical, engineering, management, and polytechnic pathways.',
  },
  {
    icon: <Users size={22} />,
    title: 'Personal Student Attention',
    desc: 'Supportive learning environment where every student receives regular study support and dedicated doubt resolution.',
  },
  {
    icon: <GraduationCap size={22} />,
    title: 'Wide Academic Pathways',
    desc: 'From school coaching and NIOS support to undergraduate, postgraduate, and professional education guidance under one roof.',
  },
  {
    icon: <HeartHandshake size={22} />,
    title: 'Student-First Mentorship',
    desc: 'Clear communication with both students and parents to align educational choices with long-term career goals.',
  },
  {
    icon: <ShieldCheck size={22} />,
    title: 'Accessible Local Campus',
    desc: 'Conveniently situated at Model Town, Nahra Nahri Road, Bahadurgarh with accessible timings throughout the week.',
  },
]

function buildHomeFaqs(BRAND: Brand) {
  return [
    {
      question: 'What coaching and educational services does Headway Institute provide?',
      answer:
        'Headway Institute provides direct classroom academic coaching for Classes 6th to 10th (All Subjects) and Classes 11th & 12th (Science, Commerce, and Arts/Humanities streams), alongside NIOS support and admission guidance for Pharmacy, Paramedical, Engineering, Management, Graduation, Post-Graduation, B.Ed, and Polytechnic programs.',
    },
    {
      question: 'Where is Headway Institute located in Bahadurgarh?',
      answer: `We are located at ${BRAND.address.full}`,
    },
    {
      question: 'How does admission guidance for higher education & paramedical courses work?',
      answer:
        'Our team offers one-on-one counselling to help students understand program options, eligibility criteria, study modes (regular or distance where applicable), and documentation requirements for courses offered through partner institutions.',
    },
    {
      question: 'Do you support NIOS Class 10th and Class 12th students?',
      answer:
        'Yes, we provide guidance and regular study support for learners pursuing Class 10th (Secondary) and Class 12th (Senior Secondary) under the NIOS open schooling framework.',
    },
    {
      question: 'How can I enquire about admissions or book a counselling session?',
      answer: `You can submit the Admission Enquiry Form on this page, call us at ${BRAND.phone} or ${BRAND.secondaryPhone}, email ${BRAND.email}, or message us directly on WhatsApp.`,
    },
  ]
}

const DEFAULT_GALLERY_PREVIEWS = [
  {
    src: '/gallery/student-study-session-1.webp',
    caption: 'Guided Student Study Session',
  },
  {
    src: '/gallery/ac-classroom.webp',
    caption: 'Air-Conditioned Classroom & Learning Charts',
  },
  {
    src: '/gallery/computer-workstation.webp',
    caption: 'Student Practicing at Computer Workstation',
  },
  {
    src: '/gallery/counselling-cabin-1.webp',
    caption: 'Admission & Career Counselling Desk',
  },
  {
    src: '/gallery/student-study-session-3.webp',
    caption: 'Interactive Classroom Coaching Batch',
  },
  {
    src: '/gallery/campus-entrance.webp',
    caption: 'Headway Institute Entrance – Model Town',
  },
]

export default function HomePage() {
  const BRAND = useBrand()
  const { publishedCourses } = useCourses()
  const { notices } = useNotices()
  const [uploadedGallery, setUploadedGallery] = useState<GalleryImage[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])

  useEffect(() => {
    if (!isFirebaseConfigured) return
    let alive = true
    Promise.all([
      getDocs(collection(db, 'gallery')).catch(() => null),
      getDocs(collection(db, 'testimonials')).catch(() => null),
    ]).then(([gallerySnap, testSnap]) => {
      if (!alive) return
      if (gallerySnap && !gallerySnap.empty) {
        const list: GalleryImage[] = []
        gallerySnap.forEach((d) => list.push({ id: d.id, ...d.data() } as GalleryImage))
        setUploadedGallery(list)
      }
      if (testSnap && !testSnap.empty) {
        const tList: Testimonial[] = []
        testSnap.forEach((d) => tList.push({ id: d.id, ...d.data() } as Testimonial))
        setTestimonials(tList)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const HOME_FAQS = buildHomeFaqs(BRAND)
  const schoolCourses = publishedCourses.filter(
    (c) => c.category === 'school' || c.category === 'senior-secondary'
  )
  const higherEdCourses = publishedCourses.filter(
    (c) => c.category === 'graduation' || c.category === 'post-graduation' || c.category === 'education'
  )
  const pharmacyCourses = publishedCourses.filter((c) => c.category === 'pharmacy-paramedical')
  const engMgmtCourses = publishedCourses.filter(
    (c) => c.category === 'engineering' || c.category === 'management'
  )
  const niosPolyCourses = publishedCourses.filter(
    (c) => c.category === 'nios' || c.category === 'polytechnic'
  )

  const galleryPreviews = [
    ...uploadedGallery.map((g) => ({ src: g.url, caption: g.caption })),
    ...DEFAULT_GALLERY_PREVIEWS,
  ].slice(0, 6)

  return (
    <>
      <Helmet>
        <title>HEADWAY INSTITUTE | Coaching Centre &amp; Educational Institute in Bahadurgarh</title>
        <meta
          name="description"
          content="Welcome to Headway Institute, Model Town, Bahadurgarh. Quality Education, Expert Guidance & Career Development for Classes 6th–12th, NIOS, Polytechnic, BCA, BBA, MBA, B.Ed, D.Pharm, B.Pharm & Paramedical courses."
        />
        <link rel="canonical" href="https://headwayinstitute.in/" />
      </Helmet>

      {/* 1. HERO BANNER */}
      <section className="relative bg-gradient-to-br from-[#0B1736] via-[#13295E] to-[#1E4FD6] text-white overflow-hidden">
        {/* Subtle decorative background accents */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-400/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 bg-amber-400/15 border border-amber-400/40 text-amber-300 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold tracking-wide mb-6"
              >
                <Sparkles size={14} /> {BRAND.admissionsBanner} · Bahadurgarh, Haryana
              </motion.div>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="text-amber-300 font-bold tracking-widest uppercase text-xs sm:text-sm mb-2"
              >
                WELCOME TO HEADWAY INSTITUTE
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-black font-['Poppins'] leading-tight mb-5"
              >
                Your Pathway to{' '}
                <span className="text-amber-400">Success</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-base sm:text-lg text-blue-100 font-medium tracking-wide mb-6"
              >
                {BRAND.brandMessage}
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.25 }}
                className="text-sm sm:text-base text-blue-100/85 leading-relaxed mb-8 max-w-2xl"
              >
                Dedicated academic coaching for Classes 6th to 12th alongside clear, student-first admission guidance for NIOS, Polytechnic, Graduation, Post-Graduation, Pharmacy, Paramedical, Engineering, Management, and Education programs in Bahadurgarh.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="flex flex-wrap gap-4"
              >
                <Link to="/courses" className="btn btn-accent text-[#0B1736] text-base px-7 py-3.5 rounded-xl">
                  Explore Our Courses <ArrowRight size={18} />
                </Link>
                <a
                  href="#admission-enquiry"
                  className="btn btn-outline text-base px-7 py-3.5 rounded-xl"
                >
                  Enquire Now
                </a>
              </motion.div>
            </div>

            {/* Right Visual Showcase Card */}
            <div className="lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl"
              >
                <div className="flex items-center gap-4 pb-5 border-b border-white/15">
                  <img
                    src="/logo.jpeg"
                    alt="Headway Institute Logo"
                    className="w-16 h-16 rounded-full object-cover bg-white ring-2 ring-amber-400"
                  />
                  <div>
                    <div className="font-black text-lg font-['Poppins'] tracking-tight">
                      {BRAND.name}
                    </div>
                    <div className="text-xs text-amber-300 font-semibold">{BRAND.category}</div>
                    <div className="text-[11px] text-blue-200 mt-0.5">{BRAND.address.short}</div>
                  </div>
                </div>

                <div className="py-5 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-200">
                    Academic Coaching &amp; Career Guidance
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {[
                      'Classes 6th–10th',
                      '11th–12th Streams',
                      'NIOS 10th & 12th',
                      'Polytechnic (10th+)',
                      'D.Pharm / B.Pharm',
                      'Nursing / BMLT / DMLT',
                      'BCA / BBA / MBA',
                      'B.Ed / M.Ed / B.Tech',
                    ].map((tag) => (
                      <div
                        key={tag}
                        className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-2 text-blue-50 font-medium"
                      >
                        <CheckCircle size={13} className="text-amber-400 flex-shrink-0" />
                        <span className="truncate">{tag}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-2">
                  <a
                    href={BRAND.social.whatsapp}
                    onClick={(e) => {
                      e.preventDefault()
                      openWhatsApp(BRAND.whatsappNumber)
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-colors"
                  >
                    <MessageCircle size={15} /> WhatsApp Enquiry
                  </a>
                  <a
                    href={`tel:${BRAND.phone}`}
                    className="inline-flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-colors"
                  >
                    <Phone size={14} /> Call
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 1B. LATEST NOTICES & ADMISSION UPDATES (From Admin Notices) */}
      {notices.length > 0 && (
        <section className="bg-amber-50 border-b border-amber-200/80 py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 flex-shrink-0">
                <span className="w-9 h-9 rounded-xl bg-amber-500 text-[#0B1736] flex items-center justify-center shadow-sm">
                  <Bell size={18} />
                </span>
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-[#0B1736]">
                    Latest Notices &amp; Updates
                  </div>
                  <div className="text-[11px] text-amber-900/80">
                    Official announcements from Headway Institute
                  </div>
                </div>
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {notices.slice(0, 3).map((notice) => (
                  <div
                    key={notice.id}
                    className="bg-white rounded-xl px-4 py-3 border border-amber-200/80 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-[#1E4FD6]">
                        {notice.type}
                      </span>
                      <span className="text-[11px] text-gray-400">{notice.date}</span>
                    </div>
                    <h3 className="font-bold text-[#0B1736] text-xs font-['Poppins'] truncate">
                      {notice.title}
                    </h3>
                    <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5">{notice.content}</p>
                  </div>
                ))}
              </div>
              <Link
                to="/admissions"
                className="text-xs font-bold text-[#1E4FD6] hover:underline flex items-center gap-1 flex-shrink-0 self-start md:self-center"
              >
                Enquire Now <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 2. ABOUT HEADWAY INSTITUTE INTRODUCTION */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <SectionHeader
                badge="About Headway Institute"
                title="Trusted Academic Coaching &"
                highlight="Educational Guidance"
                subtitle="Helping students in Bahadurgarh build strong academic fundamentals and make informed higher-education decisions."
                centered={false}
              />
              <p className="text-gray-600 leading-relaxed mb-4">
                Located at Model Town, Nahra Nahri Road, Bahadurgarh, <strong>Headway Institute</strong> combines dedicated classroom academic coaching for school learners with clear, honest admission counselling for higher education and career-oriented programs.
              </p>
              <p className="text-gray-600 leading-relaxed mb-6">
                Whether a student needs daily concept support in Classes 6th to 12th, structured guidance for NIOS open schooling, or transparent information on Pharmacy, Paramedical, Engineering, Management, Graduation, Post-Graduation, Education, or Polytechnic programs offered through partner institutions, our team is ready to guide every step.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
                {[
                  'Offline Classroom Coaching (6th–12th)',
                  'Science, Commerce & Humanities Streams',
                  'NIOS 10th & 12th Study Support',
                  'Honest Higher-Education Counselling',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-gray-800 font-medium">
                    <CheckCircle size={16} className="text-[#1E4FD6] flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/about" className="btn btn-primary rounded-xl">
                  About Our Institute <ArrowRight size={16} />
                </Link>
                <Link
                  to="/contact"
                  className="btn bg-[#F4F7FC] text-[#0B1736] hover:bg-blue-100 rounded-xl"
                >
                  Visit Campus
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-[#F4F7FC] rounded-3xl p-6 sm:p-8 border border-blue-100/80 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="text-2xl mb-2">🏫</div>
                    <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1">
                      Classroom Coaching
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Direct in-person teaching for Classes 6th–10th (All Subjects) and 11th–12th (Science, Commerce, Arts).
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="text-2xl mb-2">🧭</div>
                    <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1">
                      Admission Guidance
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Transparent counselling for partner-institution degree &amp; diploma programs across 8+ disciplines.
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="text-2xl mb-2">📝</div>
                    <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1">
                      Regular Study Support
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Ongoing doubt clearing, concept revision, and academic mentoring tailored to each learner.
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="text-2xl mb-2">📍</div>
                    <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1">
                      Bahadurgarh Centre
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Model Town, Gali No. 2, Nahra Nahri Road, Above Hero Electric Showroom, 1st Floor.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WHY CHOOSE HEADWAY INSTITUTE? */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="Our Commitment"
            title="Why Choose"
            highlight="Headway Institute?"
            subtitle="Built around clarity, mentorship, and genuine academic support for students and parents."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE.map((item, i) => (
              <div key={i} className="card-hover bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-[#1E4FD6] mb-4">
                  {item.icon}
                </div>
                <h3 className="font-bold text-[#0B1736] text-base mb-2 font-['Poppins']">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OUR COURSES SECTION WITH CATEGORY CARDS */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="Complete Course Directory"
            title="Explore All"
            highlight="10 Categories"
            subtitle="Select a category to explore school coaching programs or higher-education & career admission guidance."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {COURSE_CATEGORIES.map((cat) => {
              const count = publishedCourses.filter((c) => c.category === cat.id).length
              return (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.id}`}
                  className="card-hover bg-[#F4F7FC] hover:bg-white rounded-2xl p-5 border border-blue-100/60 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="text-3xl mb-3">{cat.icon}</div>
                    <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins'] mb-1.5">
                      {cat.name}
                    </h3>
                    <p className="text-gray-600 text-xs leading-relaxed mb-3 line-clamp-3">
                      {cat.description}
                    </p>
                  </div>
                  <div className="text-[#1E4FD6] text-xs font-bold flex items-center justify-between pt-2 border-t border-blue-100">
                    <span>{count} {count === 1 ? 'Program' : 'Programs'}</span>
                    <ArrowRight size={13} />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. SCHOOL EDUCATION SECTION */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Classroom Coaching"
              title="School &"
              highlight="Senior Secondary Education"
              subtitle="Classes 6th to 10th (All Subjects) and Classes 11th & 12th across Science, Commerce, and Humanities streams."
              centered={false}
            />
            <Link to="/courses?category=school" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              View School Courses <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {schoolCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. HIGHER EDUCATION SECTION (GRADUATION, POST-GRADUATION & EDUCATION) */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Partner Institution Admission Guidance"
              title="Higher Education &"
              highlight="Teaching Degrees"
              subtitle="Admission counselling and academic support for BCA, BA, B.Com, M.Com, B.Ed, B.Ed (Special Education), and M.Ed."
              centered={false}
            />
            <Link to="/courses?category=graduation" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              Explore Higher Ed <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {higherEdCourses.slice(0, 6).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. PHARMACY & PARAMEDICAL SECTION */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Healthcare Career Pathways"
              title="Pharmacy &"
              highlight="Paramedical Courses"
              subtitle="Admission guidance through partner institutions for D.Pharm, B.Pharm, ANM, GNM, B.Sc. Nursing, BMLT, and DMLT."
              centered={false}
            />
            <Link to="/courses?category=pharmacy-paramedical" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              All Healthcare Courses <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {pharmacyCourses.slice(0, 4).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. ENGINEERING & MANAGEMENT SECTION */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Technical & Business Pathways"
              title="Engineering &"
              highlight="Management Courses"
              subtitle="Career guidance and admission assistance for B.Tech, M.Tech, MBA, and BBA (Regular / Distance)."
              centered={false}
            />
            <Link to="/courses?category=management" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              Explore Engineering &amp; MBA <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {engMgmtCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. NIOS AND POLYTECHNIC SECTION */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Open Schooling & Technical Diploma"
              title="NIOS &"
              highlight="Polytechnic"
              subtitle="Academic guidance for NIOS Class 10th & Class 12th and Polytechnic diploma options after Class 10th."
              centered={false}
            />
            <Link to="/courses?category=nios" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              View All Programs <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {niosPolyCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 9B. CAMPUS & CLASSROOM GALLERY PREVIEW */}
      <section className="section-padding bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Inside Headway Institute"
              title="Campus &"
              highlight="Classroom Gallery"
              subtitle="Real glimpses of our Bahadurgarh classrooms, student study sessions, computer workstation, and counselling desk."
              centered={false}
            />
            <Link to="/gallery" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              View Full Gallery <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {galleryPreviews.map((photo) => (
              <Link
                key={photo.src}
                to="/gallery"
                className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-sm border border-gray-200/80 block"
              >
                <img
                  src={photo.src}
                  alt={photo.caption}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1736]/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white text-xs sm:text-sm font-semibold">
                  {photo.caption}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9C. VERIFIED STUDENT FEEDBACK PREVIEW */}
      <section className="section-padding bg-[#F4F7FC] border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="Student Voices"
              title="Verified Student"
              highlight="Feedback & Reviews"
              subtitle="Authentic experiences shared by Headway Institute students and published via our institute portal."
              centered={false}
            />
            <Link to="/testimonials" className="btn btn-primary flex-shrink-0 self-start sm:self-auto">
              View Student Feedback <ArrowRight size={16} />
            </Link>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((t, idx) => (
                <TestimonialCard key={t.id || idx} testimonial={t} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blue-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1E4FD6] flex items-center justify-center flex-shrink-0">
                  <MessageSquareQuote size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-[#0B1736] text-base font-['Poppins']">
                    Genuine Reviews Managed Through Our Portal
                  </h3>
                  <p className="text-gray-600 text-sm mt-1 max-w-2xl">
                    We only display verified student feedback added by our institute team. Visit our Student Feedback page or share your experience with us.
                  </p>
                </div>
              </div>
              <Link
                to="/testimonials"
                className="btn bg-[#0B1736] hover:bg-[#1E4FD6] text-white text-sm rounded-xl flex-shrink-0"
              >
                Open Feedback Page <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 10. ADMISSION ENQUIRY SECTION */}
      <section id="admission-enquiry" className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <SectionHeader
                badge="Admissions Open Soon!"
                title="Submit Your"
                highlight="Admission Enquiry"
                subtitle="Tell us your academic background and course interest. Our counsellors in Bahadurgarh will guide you transparently."
                centered={false}
              />
              <div className="bg-[#0B1736] text-white rounded-3xl p-6 space-y-4">
                <h3 className="font-bold text-lg font-['Poppins']">Direct Counselling Desk</h3>
                <div className="space-y-3 text-sm text-blue-100">
                  <div className="flex items-start gap-3">
                    <MapPin size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    <span>{BRAND.address.full}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-amber-400 flex-shrink-0" />
                    <div>
                      <a href={`tel:${BRAND.phone}`} className="hover:text-amber-300 font-semibold">
                        {BRAND.phone}
                      </a>{' '}
                      /{' '}
                      <a href={`tel:${BRAND.secondaryPhone}`} className="hover:text-amber-300 font-semibold">
                        {BRAND.secondaryPhone}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-amber-400 flex-shrink-0" />
                    <a
                      href={BRAND.social.email}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-amber-300 break-all"
                    >
                      {BRAND.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock size={16} className="text-amber-400 flex-shrink-0" />
                    <span>{BRAND.hours}</span>
                  </div>
                </div>
                <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                  <span className="text-xs text-blue-200 font-medium">Follow Us:</span>
                  <SocialLinks variant="light" size="sm" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#F4F7FC] rounded-3xl p-6 sm:p-8 border border-blue-100 shadow-sm">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </section>

      {/* 11. FREQUENTLY ASKED QUESTIONS */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="Need Clarity?"
            title="Frequently Asked"
            highlight="Questions"
            subtitle="Clear answers about our coaching classes, partner-institution admission guidance, and campus location."
          />
          <FAQAccordion items={HOME_FAQS} />
          <div className="text-center mt-8">
            <Link to="/faq" className="btn btn-primary rounded-xl">
              View All FAQs <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
