import { useState, useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { collection, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import TestimonialCard from '../components/ui/TestimonialCard'
import CTASection from '../components/ui/CTASection'
import SectionHeader from '../components/ui/SectionHeader'
import { MessageSquareQuote, Loader } from 'lucide-react'
import type { Testimonial } from '../lib/types'
import { Link } from 'react-router-dom'

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadTestimonials() {
      if (!isFirebaseConfigured) {
        setLoading(false)
        return
      }
      try {
        const snap = await getDocs(collection(db, 'testimonials'))
        const list: Testimonial[] = []
        snap.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as Testimonial)
        })
        setTestimonials(list)
      } catch (err) {
        console.warn('Error loading testimonials:', err)
      } finally {
        setLoading(false)
      }
    }
    loadTestimonials()
  }, [])

  return (
    <>
      <Helmet>
        <title>Student Feedback &amp; Testimonials | Headway Institute Bahadurgarh</title>
        <meta
          name="description"
          content="Read verified student feedback and testimonials shared by learners at Headway Institute, Bahadurgarh."
        />
        <link rel="canonical" href="https://headwayinstitute.in/testimonials" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-center text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
            Student <span className="text-amber-400">Feedback</span>
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto">
            Verified student experiences published directly by Headway Institute.
          </p>
        </div>
      </section>

      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            badge="Verified Reviews"
            title="Voices From Our"
            highlight="Students"
            subtitle="Only authentic, verified student testimonials managed via the institute portal are displayed here."
          />

          {loading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-gray-500">
              <Loader size={30} className="animate-spin text-[#1E4FD6]" />
              <span className="text-sm">Loading verified student reviews...</span>
            </div>
          ) : testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((t, i) => (
                <TestimonialCard key={t.id || i} testimonial={t} />
              ))}
            </div>
          ) : (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 sm:p-10 text-center border border-gray-100 shadow-sm">
              <div className="w-14 h-14 bg-blue-50 text-[#1E4FD6] rounded-2xl flex items-center justify-center mx-auto mb-4">
                <MessageSquareQuote size={28} />
              </div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">
                Verified Reviews Coming Soon
              </h2>
              <p className="text-gray-600 text-sm leading-relaxed mb-6">
                We only publish genuine student reviews added through our verified admin portal — never invented testimonials. Have you studied or received counselling with Headway Institute? Share your experience with our team!
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link to="/contact" className="btn btn-primary rounded-xl text-sm">
                  Share Your Feedback
                </Link>
                <Link to="/courses" className="btn bg-gray-100 text-gray-800 hover:bg-gray-200 rounded-xl text-sm">
                  Explore Courses
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <CTASection
        title="Have Questions About Our Programs?"
        subtitle="Visit our Model Town, Bahadurgarh centre or reach out online for counselling."
        primaryBtn={{ label: 'Enquire Now', to: '/admissions' }}
        secondaryBtn={{ label: 'Explore Courses', to: '/courses' }}
      />
    </>
  )
}
