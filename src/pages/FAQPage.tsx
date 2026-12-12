import { Helmet } from 'react-helmet-async'
import FAQAccordion from '../components/ui/FAQAccordion'
import CTASection from '../components/ui/CTASection'
import { useBrand, type Brand } from '../hooks/useBrand'
import { openWhatsApp } from '../lib/constants'

function buildFaqSections(BRAND: Brand) {
  return [
    {
      title: 'Courses & Academic Coaching',
      faqs: [
        {
          question: 'Which school classes and streams are taught at Headway Institute?',
          answer:
            'We offer classroom academic coaching and regular study support for Classes 6th to 10th (All Subjects) and Classes 11th & 12th across Science (Physics, Chemistry, Mathematics, Biology), Commerce (Accountancy, Economics, Business Studies), and Arts / Humanities (History, Political Science, Geography).',
        },
        {
          question: 'What higher education and career courses do you provide guidance for?',
          answer:
            'We provide counselling and admission guidance for NIOS (Class 10th & 12th), Polytechnic (After Class 10th), Pharmacy & Paramedical (D.Pharm, B.Pharm, ANM, GNM, B.Sc. Nursing, BMLT, DMLT), Engineering (B.Tech, M.Tech), Management (MBA, BBA Regular/Distance), Graduation (BCA, BA, B.Com), Post-Graduation (M.Com, M.Ed), and Education (B.Ed, B.Ed Special Education).',
        },
        {
          question: 'Are degree and diploma programs taught directly or through partner institutions?',
          answer:
            'School Education (Classes 6th–12th) is delivered directly as classroom coaching at our Bahadurgarh centre. Higher education, pharmacy, paramedical, engineering, management, polytechnic, and education degree/diploma programs are offered through partner institutions, with Headway Institute providing transparent admission counselling and academic guidance.',
        },
      ],
    },
    {
      title: 'Admissions & Counselling',
      faqs: [
        {
          question: 'How do I submit an admission enquiry?',
          answer: `You can fill out our online Admission Enquiry Form on the Admissions page, message us on WhatsApp at ${BRAND.phone}, or visit our Model Town, Bahadurgarh campus directly.`,
        },
        {
          question: 'When are admissions open?',
          answer: `${BRAND.admissionsBanner} You can submit your enquiry now so our counsellors can notify you about upcoming batch dates and admission timelines.`,
        },
        {
          question: 'How do I check eligibility and duration for a specific course?',
          answer:
            'Eligibility and duration vary by program and institutional norms (for example, Polytechnic guidance is tailored for students after Class 10th). Our counsellors verify and explain exact eligibility and duration requirements during personal counselling.',
        },
      ],
    },
    {
      title: 'Location & Contact Details',
      faqs: [
        {
          question: 'Where is Headway Institute located?',
          answer: `Our centre is at ${BRAND.address.full}`,
        },
        {
          question: 'What are your contact numbers and email?',
          answer: `You can call us on ${BRAND.phone} or ${BRAND.secondaryPhone}, or email us at ${BRAND.email}.`,
        },
        {
          question: 'What are the institute working hours?',
          answer: `We are open ${BRAND.hours}.`,
        },
      ],
    },
  ]
}

export default function FAQPage() {
  const BRAND = useBrand()
  const FAQ_SECTIONS = buildFaqSections(BRAND)
  return (
    <>
      <Helmet>
        <title>Frequently Asked Questions | Headway Institute Bahadurgarh</title>
        <meta
          name="description"
          content="Frequently asked questions about Headway Institute in Bahadurgarh: school coaching, NIOS, Polytechnic, pharmacy, paramedical, degree admission guidance, and contact details."
        />
        <link rel="canonical" href="https://headwayinstitute.in/faq" />
      </Helmet>

      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-center text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
            Frequently Asked <span className="text-amber-400">Questions</span>
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto">
            Transparent answers about our classroom coaching, admission guidance, and Bahadurgarh centre.
          </p>
        </div>
      </section>

      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {FAQ_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-5 flex items-center gap-2.5">
                <span className="w-1.5 h-6 bg-[#1E4FD6] rounded-full block" />
                {section.title}
              </h2>
              <FAQAccordion items={section.faqs} />
            </div>
          ))}

          <div className="bg-white rounded-3xl p-8 text-center shadow-sm border border-gray-100">
            <h3 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">
              Need More Information?
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              Speak directly with our counselling team in Bahadurgarh.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a href={`tel:${BRAND.phone}`} className="btn btn-primary rounded-xl text-sm">
                Call {BRAND.phone}
              </a>
              <a href={`tel:${BRAND.secondaryPhone}`} className="btn bg-[#0B1736] text-white hover:bg-[#1E4FD6] rounded-xl text-sm">
                Call {BRAND.secondaryPhone}
              </a>
              <a
                href={BRAND.social.whatsapp}
                onClick={(e) => {
                  e.preventDefault()
                  openWhatsApp(BRAND.whatsappNumber)
                }}
                className="btn bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm"
              >
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>

      <CTASection
        title="Ready to Plan Your Next Academic Step?"
        subtitle="Connect with Headway Institute for school coaching or higher-education guidance."
        primaryBtn={{ label: 'Enquire Now', to: '/admissions' }}
        secondaryBtn={{ label: 'Contact Us', to: '/contact' }}
      />
    </>
  )
}
