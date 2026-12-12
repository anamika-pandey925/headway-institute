import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import { CheckCircle, Phone, Mail, MapPin, Clock, MessageCircle, Sparkles } from 'lucide-react'
import EnquiryForm from '../components/ui/EnquiryForm'
import SocialLinks from '../components/ui/SocialLinks'
import { useBrand } from '../hooks/useBrand'
import { openWhatsApp } from '../lib/constants'

const STEPS = [
  { step: '01', title: 'Submit Enquiry', desc: 'Fill the online admission enquiry form with your course interest and qualification.' },
  { step: '02', title: 'Personal Counselling', desc: 'Our team connects via phone or WhatsApp to clarify program structure and options.' },
  { step: '03', title: 'Campus Visit', desc: 'Visit our Model Town, Bahadurgarh centre for in-person guidance and documentation help.' },
  { step: '04', title: 'Begin Learning', desc: 'Start your classroom coaching batch or finalize your guided higher-education admission.' },
]

export default function AdmissionsPage() {
  const BRAND = useBrand()
  const [searchParams] = useSearchParams()
  const preselectedCourse = searchParams.get('course') || undefined

  return (
    <>
      <Helmet>
        <title>Admissions &amp; Enquiry | Headway Institute, Bahadurgarh</title>
        <meta
          name="description"
          content="Submit an online admission enquiry for Headway Institute, Model Town, Bahadurgarh. School coaching (6th–12th), NIOS, Polytechnic, Graduation, Post-Graduation, Pharmacy, Paramedical, Engineering, Management & B.Ed guidance."
        />
        <link rel="canonical" href="https://headwayinstitute.in/admissions" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 md:py-20 text-white text-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 bg-amber-400/15 border border-amber-400/40 text-amber-300 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold mb-5">
              <Sparkles size={14} /> {BRAND.admissionsBanner}
            </div>
            <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
              Admissions &amp; <span className="text-amber-400">Enquiry</span>
            </h1>
            <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Take the next step in your educational journey. Submit your enquiry below for school coaching or guided admission counselling.
            </p>
          </motion.div>
        </div>
      </section>

      {/* 4-Step Process */}
      <section className="bg-white py-14 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="section-title">
              Simple <span className="text-[#1E4FD6]">Enquiry Process</span>
            </h2>
            <p className="section-subtitle mx-auto">
              Clear, helpful guidance from first enquiry to enrollment.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div key={s.step} className="text-center p-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] flex items-center justify-center text-amber-300 font-black text-lg mx-auto mb-4 shadow-md font-['Poppins']">
                  {s.step}
                </div>
                <h3 className="font-bold text-[#0B1736] font-['Poppins'] mb-1.5">{s.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Form & Sidebar */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-[#0B1736] font-['Poppins'] mb-2">
                Admission Enquiry Form
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                Fields marked with * are required. We respect your privacy and never share your contact details.
              </p>
              <EnquiryForm preselectedCourse={preselectedCourse} />
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#0B1736] text-white rounded-3xl p-6 sm:p-8">
                <h3 className="font-bold text-lg font-['Poppins'] mb-4">Direct Contact Desk</h3>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Phone size={17} className="text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="flex flex-col gap-1">
                      <span className="text-blue-200 text-xs uppercase font-bold">Phone Numbers</span>
                      <a href={`tel:${BRAND.phone}`} className="font-semibold hover:text-amber-300">{BRAND.phone}</a>
                      <a href={`tel:${BRAND.secondaryPhone}`} className="font-semibold hover:text-amber-300">{BRAND.secondaryPhone}</a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail size={17} className="text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-blue-200 text-xs uppercase font-bold block">Email Address</span>
                      <a href={BRAND.social.email} target="_blank" rel="noopener noreferrer" className="hover:text-amber-300 break-all">
                        {BRAND.email}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin size={17} className="text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-blue-200 text-xs uppercase font-bold block">Campus Address</span>
                      <p className="text-blue-100 leading-relaxed">{BRAND.address.full}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock size={17} className="text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-blue-200 text-xs uppercase font-bold block">Hours</span>
                      <p className="text-blue-100">{BRAND.hours}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <a
                    href={BRAND.social.whatsapp}
                    onClick={(e) => {
                      e.preventDefault()
                      openWhatsApp(BRAND.whatsappNumber)
                    }}
                    className="btn bg-green-600 hover:bg-green-700 text-white w-full justify-center text-sm rounded-xl"
                  >
                    <MessageCircle size={16} /> Chat on WhatsApp
                  </a>
                  <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                    <span className="text-xs text-blue-200">Social Media:</span>
                    <SocialLinks variant="light" size="sm" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-bold text-[#0B1736] font-['Poppins'] mb-4">
                  How Headway Institute Helps
                </h3>
                <div className="space-y-2.5">
                  {[
                    'Classroom academic coaching for Classes 6th–12th',
                    'Guidance across Science, Commerce & Arts streams',
                    'NIOS Secondary & Senior Secondary study support',
                    'Polytechnic (After 10th) admission counselling',
                    'Transparent partner-institution admission guidance',
                    'Honest clarity on eligibility & study modes',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle size={15} className="text-[#1E4FD6] flex-shrink-0 mt-1" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
