import { Link } from 'react-router-dom'
import { CheckCircle, MapPin, Compass, BookOpen, HeartHandshake, ArrowRight } from 'lucide-react'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import CTASection from '../components/ui/CTASection'
import SectionHeader from '../components/ui/SectionHeader'
import { useBrand } from '../hooks/useBrand'

const PILLARS = [
  {
    icon: '🎯',
    title: 'Educational Mission',
    desc: 'To deliver focused academic coaching for school students and honest, structured educational guidance that empowers learners to choose the right higher-education and career pathways.',
  },
  {
    icon: '👁️',
    title: 'Our Vision',
    desc: 'To be a trusted educational centre in Bahadurgarh recognized for academic clarity, transparent counselling, and consistent student support.',
  },
  {
    icon: '🤝',
    title: 'Student-Focused Approach',
    desc: 'Every learner has unique strengths and aspirations. We emphasize personal mentoring, regular study support, and open parent-teacher communication.',
  },
]

const GUIDANCE_DISTINCTION = [
  {
    icon: <BookOpen size={22} />,
    title: 'Classroom Academic Coaching',
    points: [
      'Classes 6th to 10th (All Subjects) with regular study support',
      'Classes 11th & 12th across Science, Commerce, and Humanities',
      'Concept clarity, regular practice, and doubt resolution',
    ],
  },
  {
    icon: <Compass size={22} />,
    title: 'Educational & Admission Guidance',
    points: [
      'Counselling for NIOS (10th & 12th) and Polytechnic (After 10th)',
      'Admission guidance for Partner Institution courses (Pharmacy, Paramedical, Engineering, Management, BCA/BA/B.Com, B.Ed/M.Ed/M.Com)',
      'Clear explanation of eligibility, study modes, and documentation',
    ],
  },
  {
    icon: <HeartHandshake size={22} />,
    title: 'Why Contact Headway Institute?',
    points: [
      'Single point of guidance for school coaching and higher-education planning',
      'No misleading claims — honest advice tailored to each student',
      'Convenient Bahadurgarh campus at Model Town, Nahra Nahri Road',
    ],
  },
]

export default function AboutPage() {
  const BRAND = useBrand()
  return (
    <>
      <Helmet>
        <title>About Us | Headway Institute, Model Town, Bahadurgarh</title>
        <meta
          name="description"
          content="Learn about Headway Institute in Model Town, Bahadurgarh – our educational mission, vision, academic coaching for Classes 6th–12th, and transparent higher-education admission guidance."
        />
        <link rel="canonical" href="https://headwayinstitute.in/about" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium mb-5">
              <MapPin size={14} className="text-amber-300" /> {BRAND.address.short}
            </div>
            <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
              About <span className="text-amber-400">{BRAND.name}</span>
            </h1>
            <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              {BRAND.tagline} — {BRAND.brandMessage}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Introduction */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <SectionHeader
                badge="Institute Introduction"
                title="Academic Support Built on"
                highlight="Clarity & Trust"
                centered={false}
              />
              <p className="text-gray-600 leading-relaxed mb-4">
                <strong>Headway Institute</strong> is a Coaching Centre &amp; Educational Institute located on Nahra Nahri Road, Model Town, Bahadurgarh (Haryana). We serve school students seeking strong subject foundations as well as learners planning their next step into open schooling, polytechnic diplomas, undergraduate, postgraduate, pharmacy, paramedical, engineering, management, or teacher-education programs.
              </p>
              <p className="text-gray-600 leading-relaxed mb-6">
                We believe trustworthy educational counselling starts with transparency. At Headway Institute, we clearly distinguish between our in-person classroom coaching programs and admission guidance for degree or diploma courses offered through partner institutions — ensuring families always have accurate, practical information before enrolling.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
                {[
                  'Academic coaching for Classes 6th–12th',
                  'Science, Commerce & Humanities support',
                  'NIOS 10th & 12th study support',
                  'Honest higher-education career counselling',
                  'Regular & Distance degree guidance',
                  'Dedicated student & parent support',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-gray-800 font-medium">
                    <CheckCircle size={15} className="text-[#1E4FD6] flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/courses" className="btn btn-primary rounded-xl">
                  Browse All Courses <ArrowRight size={16} />
                </Link>
                <Link to="/admissions" className="btn bg-amber-500 text-[#0B1736] hover:bg-amber-400 rounded-xl">
                  Request Counselling
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <img
                  src="/gallery/student-study-session-1.webp"
                  alt="Students studying at Headway Institute Bahadurgarh"
                  className="rounded-2xl w-full h-44 object-cover shadow-md border border-gray-100"
                  loading="lazy"
                />
                <img
                  src="/gallery/ac-classroom.webp"
                  alt="Air-Conditioned Classroom at Headway Institute"
                  className="rounded-2xl w-full h-44 object-cover shadow-md border border-gray-100"
                  loading="lazy"
                />
                <img
                  src="/gallery/counselling-cabin-1.webp"
                  alt="Counselling Desk at Headway Institute"
                  className="rounded-2xl w-full h-44 object-cover shadow-md border border-gray-100"
                  loading="lazy"
                />
                <img
                  src="/gallery/campus-entrance.webp"
                  alt="Headway Institute Entrance in Model Town Bahadurgarh"
                  className="rounded-2xl w-full h-44 object-cover shadow-md border border-gray-100"
                  loading="lazy"
                />
              </div>
              <div className="bg-[#F4F7FC] rounded-2xl p-4 border border-blue-100 flex items-center gap-4">
                <img
                  src="/logo.jpeg"
                  alt="Headway Institute Official Emblem"
                  className="w-16 h-16 rounded-full object-cover shadow ring-2 ring-white flex-shrink-0"
                />
                <div>
                  <h3 className="font-black text-[#0B1736] text-base font-['Poppins']">
                    {BRAND.name}
                  </h3>
                  <p className="text-[#1E4FD6] text-xs font-semibold">{BRAND.tagline}</p>
                  <p className="text-gray-600 text-[11px] mt-0.5 leading-snug">
                    {BRAND.address.short}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Approach */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="Core Purpose"
            title="Mission, Vision &"
            highlight="Learning Approach"
            subtitle="Structured teaching, clear educational guidance, and continuous support for every student."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLARS.map((item, i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 card-hover text-center">
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="font-bold text-[#0B1736] text-xl mb-3 font-['Poppins']">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coaching vs Guidance Distinction */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="How We Support Students"
            title="Academic Coaching &"
            highlight="Admission Guidance"
            subtitle="Understanding our two core pillars of student support."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {GUIDANCE_DISTINCTION.map((col, idx) => (
              <div key={idx} className="bg-[#F4F7FC] rounded-2xl p-6 border border-blue-100/70">
                <div className="w-11 h-11 rounded-xl bg-[#0B1736] text-amber-400 flex items-center justify-center mb-4">
                  {col.icon}
                </div>
                <h3 className="font-bold text-[#0B1736] text-base font-['Poppins'] mb-3">{col.title}</h3>
                <ul className="space-y-2.5">
                  {col.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-xs sm:text-sm text-gray-700 leading-relaxed">
                      <CheckCircle size={14} className="text-[#1E4FD6] flex-shrink-0 mt-1" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTASection
        title="Ready to Discuss Your Educational Pathway?"
        subtitle="Connect with our counsellors in Bahadurgarh for personalized guidance on school coaching or higher-education admissions."
        primaryBtn={{ label: 'Enquire Now', to: '/admissions' }}
        secondaryBtn={{ label: 'Explore Courses', to: '/courses' }}
      />
    </>
  )
}
