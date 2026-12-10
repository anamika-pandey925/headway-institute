import { Helmet } from 'react-helmet-async'
import { useBrand } from '../hooks/useBrand'

export default function PrivacyPolicyPage() {
  const BRAND = useBrand()
  return (
    <>
      <Helmet>
        <title>Privacy Policy | Headway Institute, Bahadurgarh</title>
        <meta name="description" content="Privacy Policy for Headway Institute, Model Town, Bahadurgarh." />
        <link rel="canonical" href="https://headwayinstitute.in/privacy-policy" />
      </Helmet>

      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-center text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-black font-['Poppins'] mb-2">
            Privacy <span className="text-amber-400">Policy</span>
          </h1>
          <p className="text-blue-200 text-sm">Last updated: December 2026</p>
        </div>
      </section>

      <section className="section-padding bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#F4F7FC] rounded-3xl p-6 sm:p-10 space-y-7 text-gray-700 leading-relaxed text-sm border border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">1. Introduction</h2>
              <p>
                {BRAND.fullName} ("we", "our", or "us") respects the privacy of our students, parents, and website visitors. This Privacy Policy explains how we collect, use, and safeguard information submitted through {BRAND.website}.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">2. Information We Collect</h2>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><strong>Contact Information:</strong> Student full name, mobile number, WhatsApp number, email address.</li>
                <li><strong>Academic Details:</strong> Current qualification, course of interest, preferred study mode, and enquiry messages.</li>
                <li><strong>Consent Records:</strong> Confirmation of your consent to be contacted regarding your enquiry.</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">3. How We Use Information</h2>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Respond to admission and coaching enquiries via phone, WhatsApp, or email.</li>
                <li>Provide accurate guidance on school coaching and partner-institution admission options.</li>
                <li>Maintain internal enquiry records securely for authorized institute staff.</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">4. Data Protection &amp; Sharing</h2>
              <p>
                We do not sell, rent, or trade your personal data. Enquiry submissions are stored using Google Firebase Cloud Firestore with access restricted to authenticated institute administrators.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">5. External Links</h2>
              <p>
                Our website contains links to external services such as WhatsApp, Google Maps, Instagram, Threads, Facebook, and LinkedIn. Those third-party platforms are governed by their own privacy policies.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0B1736] font-['Poppins'] mb-2">6. Contact Us</h2>
              <div className="mt-2 p-4 bg-white rounded-2xl border border-gray-200 space-y-1">
                <p><strong>{BRAND.fullName}</strong></p>
                <p>{BRAND.address.full}</p>
                <p>Phone: {BRAND.phone} / {BRAND.secondaryPhone}</p>
                <p>Email: {BRAND.email}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
