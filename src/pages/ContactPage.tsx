import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, isFirebaseConfigured, withFirestoreTimeout } from '../lib/firebase'
import { Helmet } from 'react-helmet-async'
import {
  CheckCircle,
  Clock,
  Loader,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react'
import { useBrand } from '../hooks/useBrand'
import {
  buildDeliveryReport,
  buildWhatsAppUrl,
  submitFormViaEmail,
  type DeliveryReport,
} from '../lib/formSubmit'
import FormStatusNotice, { DeliveryStatusCards } from '../components/ui/FormStatusNotice'
import SocialLinks from '../components/ui/SocialLinks'

interface ContactFormData {
  name: string
  email: string
  phone: string
  subject: string
  message: string
  privacyConsent: boolean
  honeypot?: string
}

export default function ContactPage() {
  const BRAND = useBrand()
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'partial' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [deliveryReport, setDeliveryReport] = useState<DeliveryReport | null>(null)
  const [lastPayload, setLastPayload] = useState<ContactFormData | null>(null)
  const [readyToSubmit, setReadyToSubmit] = useState(false)
  const isSubmittingRef = useRef(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReadyToSubmit(true), 1500)
    return () => window.clearTimeout(timer)
  }, [])

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactFormData>({ defaultValues: { privacyConsent: false, honeypot: '' } })

  const onSubmit = async (data: ContactFormData) => {
    if (isSubmittingRef.current) {
      return
    }
    if (data.honeypot && data.honeypot.trim().length > 0) {
      return
    }
    if (!readyToSubmit) {
      setErrorMsg('Please take a moment to review your details before submitting.')
      setStatus('error')
      return
    }
    try {
      const lastSubmit = Number(sessionStorage.getItem('hw_last_contact_ts') || '0')
      if (lastSubmit && Date.now() - lastSubmit < 30000) {
        setErrorMsg('Please wait 30 seconds before sending another message.')
        setStatus('error')
        return
      }
    } catch {
      // Ignore storage errors
    }

    isSubmittingRef.current = true
    setStatus('submitting')
    setErrorMsg('')
    setDeliveryReport(null)
    setLastPayload(data)

    try {
      const cleanPayload = {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        subject: (data.subject || '').trim(),
        message: data.message.trim(),
        privacyConsent: Boolean(data.privacyConsent),
      }

      // 1. Save message in Cloud Firestore first
      const dbPromise = isFirebaseConfigured
        ? withFirestoreTimeout(
            addDoc(collection(db, 'contact_messages'), {
              ...cleanPayload,
              isRead: false,
              adminNotes: '',
              createdAt: serverTimestamp(),
            }),
            15000,
            'Submitting contact message'
          )
        : Promise.resolve(null)

      const [dbOutcome] = await Promise.allSettled([dbPromise])

      // 2. Server-side email delivery via /api/send-email
      const emailPromise = submitFormViaEmail({
        subject: `New Contact Message${cleanPayload.subject ? `: ${cleanPayload.subject}` : ''} – ${cleanPayload.name}`,
        replyTo: cleanPayload.email,
        honeypot: data.honeypot,
        fields: {
          'Full Name': cleanPayload.name,
          'Mobile Number': cleanPayload.phone,
          Email: cleanPayload.email,
          Subject: cleanPayload.subject || 'General Enquiry',
          Message: cleanPayload.message,
          Source: 'Contact Page Form',
        },
      })

      const [emailOutcome] = await Promise.allSettled([emailPromise])

      const report = buildDeliveryReport({
        isFirebaseConfigured,
        dbOutcome,
        emailOutcome,
        dbSuccessDetail: 'Saved to Headway Institute contact inbox.',
        dbLogLabel: 'Firestore contact storage error',
      })
      setDeliveryReport(report)

      // Show success only when the database operation succeeds; preserve saved message if email fails
      if (report.db.ok) {
        try {
          sessionStorage.setItem('hw_last_contact_ts', String(Date.now()))
        } catch {
          // Ignore storage errors
        }
        setStatus(report.email.ok ? 'success' : 'partial')
        reset({ privacyConsent: false, honeypot: '' })
      } else {
        setErrorMsg(
          `Database storage failed, so your message was not saved. Please check the statuses below or call ${BRAND.phone} / message on WhatsApp.`
        )
        setStatus('error')
      }
    } finally {
      isSubmittingRef.current = false
    }
  }

  const fallbackWhatsAppUrl = lastPayload
    ? buildWhatsAppUrl(
        BRAND.whatsappNumber,
        `Hello Headway Institute, here is my message:\nName: ${lastPayload.name}\nMobile: ${lastPayload.phone}\nEmail: ${lastPayload.email}${lastPayload.subject ? `\nSubject: ${lastPayload.subject}` : ''}\nMessage: ${lastPayload.message}`
      )
    : BRAND.social.whatsapp

  return (
    <>
      <Helmet>
        <title>Contact Us | Headway Institute, Model Town, Bahadurgarh</title>
        <meta
          name="description"
          content="Contact Headway Institute in Bahadurgarh. Call +91 7056975713 or +91 7056975173, email headywayinstitute@gmail.com, or visit Gali No. 2, Nahra Nahri Road, Model Town, Bahadurgarh – 124507."
        />
        <link rel="canonical" href="https://headwayinstitute.in/contact" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-center text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
            Contact <span className="text-amber-400">Headway Institute</span>
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto">
            Reach out for academic coaching enquiries, admission counselling, or a campus visit in Bahadurgarh.
          </p>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Phone */}
            <div className="bg-[#F4F7FC] rounded-2xl p-6 border border-blue-100/70 text-center">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#1E4FD6] mx-auto mb-3 shadow-sm">
                <Phone size={22} />
              </div>
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Phone / Call</div>
              <div className="flex flex-col gap-1">
                <a href={`tel:${BRAND.phone}`} className="text-[#0B1736] font-bold text-sm hover:text-[#1E4FD6]">
                  {BRAND.phone}
                </a>
                <a href={`tel:${BRAND.secondaryPhone}`} className="text-[#0B1736] font-bold text-sm hover:text-[#1E4FD6]">
                  {BRAND.secondaryPhone}
                </a>
              </div>
            </div>

            {/* Email */}
            <div className="bg-[#F4F7FC] rounded-2xl p-6 border border-blue-100/70 text-center">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#1E4FD6] mx-auto mb-3 shadow-sm">
                <Mail size={22} />
              </div>
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Email Us</div>
              <a
                href={BRAND.social.email}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B1736] font-bold text-sm hover:text-[#1E4FD6] break-all"
              >
                {BRAND.email}
              </a>
            </div>

            {/* Address */}
            <div className="bg-[#F4F7FC] rounded-2xl p-6 border border-blue-100/70 text-center">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#1E4FD6] mx-auto mb-3 shadow-sm">
                <MapPin size={22} />
              </div>
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Campus Location</div>
              <a
                href={BRAND.mapSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B1736] font-semibold text-xs hover:text-[#1E4FD6] leading-relaxed block"
              >
                {BRAND.address.line1} {BRAND.address.line2} {BRAND.address.short}
              </a>
            </div>

            {/* Working Hours & Social */}
            <div className="bg-[#F4F7FC] rounded-2xl p-6 border border-blue-100/70 text-center">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#1E4FD6] mx-auto mb-3 shadow-sm">
                <Clock size={22} />
              </div>
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Working Hours</div>
              <p className="text-[#0B1736] font-semibold text-sm mb-3">{BRAND.hours}</p>
              <div className="flex justify-center">
                <SocialLinks variant="dark" size="sm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map + Contact Form */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Map & Address Card */}
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0B1736] font-['Poppins'] mb-2">
                  Visit Our Bahadurgarh Centre
                </h2>
                <p className="text-gray-600 text-sm">
                  Find us easily on Nahra Nahri Road, Model Town, Bahadurgarh.
                </p>
              </div>

              <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-200 h-80 bg-gray-200">
                <iframe
                  title="Headway Institute Bahadurgarh Map"
                  src={BRAND.mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex gap-3">
                  <MapPin size={19} className="text-[#1E4FD6] mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-gray-700 leading-relaxed">
                    <strong className="text-[#0B1736] block mb-1">{BRAND.name}</strong>
                    {BRAND.address.line1}<br />
                    {BRAND.address.line2}<br />
                    {BRAND.address.line3}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={BRAND.mapSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary text-xs sm:text-sm flex-1 justify-center rounded-xl"
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href={BRAND.social.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm flex-1 justify-center rounded-xl"
                  >
                    <MessageCircle size={15} /> WhatsApp Chat
                  </a>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500">Connect on Social Media:</span>
                  <SocialLinks variant="dark" size="sm" />
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
              <h2 className="text-2xl font-bold text-[#0B1736] font-['Poppins'] mb-2">
                Send Us a Message
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                Have a question? Write to us and our team will respond promptly.
              </p>

              {status === 'success' || status === 'partial' ? (
                <div
                  className="text-center py-8 rounded-2xl border px-4 bg-green-50 border-green-200"
                >
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-green-100">
                    <CheckCircle size={32} className="text-green-600" />
                  </div>
                  <h3 className="font-bold text-[#0B1736] font-['Poppins'] mb-2">
                    {status === 'success' ? 'Message Sent!' : 'Message Saved Successfully'}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4">
                    {status === 'success'
                      ? 'Thank you for contacting Headway Institute! Our team will get in touch with you.'
                      : 'Thank you! Your message is safely recorded in our database. Email notification could not be delivered, so you can also reach us via WhatsApp or phone.'}
                  </p>
                  {deliveryReport && (
                    <div className="mb-5">
                      <DeliveryStatusCards report={deliveryReport} centered />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 justify-center">
                    <a
                      href={fallbackWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn bg-green-600 text-white hover:bg-green-700 text-xs"
                    >
                      <MessageCircle size={15} /> Message on WhatsApp
                    </a>
                    <a
                      href={`tel:${BRAND.phone}`}
                      className="btn bg-[#0B1736] text-white hover:bg-[#1E4FD6] text-xs"
                    >
                      <Phone size={15} /> Call {BRAND.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus('idle')
                        setDeliveryReport(null)
                      }}
                      className="btn bg-white border border-gray-200 text-gray-700 text-xs"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website-field">Leave this field empty</label>
                    <input
                      id="contact-website-field"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      {...register('honeypot')}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        {...register('name', {
                          required: 'Name is required',
                          minLength: { value: 2, message: 'Please enter at least 2 characters' },
                          maxLength: { value: 120, message: 'Name cannot exceed 120 characters' },
                        })}
                        className={`input-field ${errors.name ? 'border-red-400' : ''}`}
                        placeholder="Your full name"
                      />
                      {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>}
                    </div>
                    <div>
                      <label htmlFor="contact-phone" className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="contact-phone"
                        {...register('phone', {
                          required: 'Mobile number is required',
                          pattern: { value: /^[6-9]\d{9}$/, message: 'Enter valid 10-digit mobile number' },
                        })}
                        className={`input-field ${errors.phone ? 'border-red-400' : ''}`}
                        placeholder="10-digit mobile number"
                        type="tel"
                        maxLength={10}
                      />
                      {errors.phone && <p className="text-red-600 text-xs mt-1">{errors.phone.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
                      })}
                      className={`input-field ${errors.email ? 'border-red-400' : ''}`}
                      placeholder="your@email.com"
                      type="email"
                    />
                    {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      maxLength={200}
                      {...register('subject', {
                        maxLength: { value: 200, message: 'Subject cannot exceed 200 characters' },
                      })}
                      className={`input-field ${errors.subject ? 'border-red-400' : ''}`}
                      placeholder="e.g. Admission Guidance / School Coaching Enquiry"
                    />
                    {errors.subject && <p className="text-red-600 text-xs mt-1">{errors.subject.message}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      maxLength={1000}
                      {...register('message', {
                        required: 'Message is required',
                        minLength: { value: 2, message: 'Please enter at least 2 characters' },
                        maxLength: { value: 1000, message: 'Message cannot exceed 1000 characters' },
                      })}
                      className={`input-field resize-none ${errors.message ? 'border-red-400' : ''}`}
                      placeholder="How can we help you?"
                      rows={4}
                    />
                    {errors.message && <p className="text-red-600 text-xs mt-1">{errors.message.message}</p>}
                  </div>

                  <div>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register('privacyConsent', {
                          required: 'Please accept our privacy policy to submit.',
                        })}
                        className="mt-1 rounded border-gray-300 text-[#1E4FD6]"
                      />
                      <span className="text-xs text-gray-600">
                        I consent to Headway Institute contacting me regarding this message. *
                      </span>
                    </label>
                    {errors.privacyConsent && (
                      <p className="text-red-600 text-xs mt-1">{errors.privacyConsent.message}</p>
                    )}
                  </div>

                  {status === 'error' && (
                    <FormStatusNotice
                      errorMsg={errorMsg}
                      deliveryReport={deliveryReport}
                      brandPhone={BRAND.phone}
                      whatsappUrl={fallbackWhatsAppUrl}
                    />
                  )}

                  <button
                    type="submit"
                    disabled={status === 'submitting'}
                    className="btn btn-primary w-full justify-center rounded-xl disabled:opacity-70"
                  >
                    {status === 'submitting' ? (
                      <>
                        <Loader size={18} className="animate-spin" /> Sending...
                      </>
                    ) : (
                      <>
                        <Send size={16} /> Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
