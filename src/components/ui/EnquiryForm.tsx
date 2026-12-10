import { useState, useRef, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, isFirebaseConfigured, withFirestoreTimeout } from '../../lib/firebase'
import { COURSE_CATEGORIES } from '../../lib/courses'
import { AlertTriangle, CheckCircle, Loader, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { getWhatsAppCourseUrl } from '../../lib/constants'
import { useBrand } from '../../hooks/useBrand'
import { useCourses } from '../../hooks/useCourses'
import {
  buildDeliveryReport,
  buildWhatsAppUrl,
  submitFormViaEmail,
  type DeliveryReport,
} from '../../lib/formSubmit'
import FormStatusNotice, { DeliveryStatusCards } from './FormStatusNotice'

interface FormData {
  studentName: string
  mobile: string
  whatsapp: string
  email: string
  course: string
  qualification: string
  studyMode: string
  message: string
  privacyConsent: boolean
  honeypot?: string
}

interface EnquiryFormProps {
  preselectedCourse?: string
}

const QUALIFICATIONS = [
  'Class 6th – 9th Student',
  'Class 10th Studying / Pass',
  'Class 11th – 12th Studying / Pass',
  'NIOS Learner',
  'Polytechnic / Diploma',
  'Graduate (BA / B.Com / BCA / B.Tech / etc.)',
  'Post Graduate / Other',
]

const STUDY_MODES = [
  'Offline Classroom Coaching (Model Town, Bahadurgarh)',
  'Regular College Admission Guidance',
  'Distance / Flexible Study Guidance',
  'NIOS Open Schooling Support',
  'Undecided – Need Career Counselling',
]

export default function EnquiryForm({ preselectedCourse }: EnquiryFormProps) {
  const BRAND = useBrand()
  const { publishedCourses } = useCourses()
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'partial' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [deliveryReport, setDeliveryReport] = useState<DeliveryReport | null>(null)
  const [submittedCourse, setSubmittedCourse] = useState('')
  const [lastPayload, setLastPayload] = useState<FormData | null>(null)
  const mountedAt = useRef<number>(Date.now())
  const isSubmittingRef = useRef<boolean>(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    defaultValues: {
      course: preselectedCourse || '',
      privacyConsent: false,
      honeypot: '',
    },
  })

  useEffect(() => {
    if (preselectedCourse) {
      setValue('course', preselectedCourse)
    }
  }, [preselectedCourse, setValue])

  const mobileValue = watch('mobile')
  const selectedCourseValue = watch('course')

  const copyMobileToWhatsApp = () => {
    if (mobileValue) {
      setValue('whatsapp', mobileValue, { shouldValidate: true })
    }
  }

  const onSubmit = async (data: FormData) => {
    if (isSubmittingRef.current) {
      return
    }
    // Spam protection: honeypot, instant-bot check & 30s submission cooldown
    if (data.honeypot && data.honeypot.trim().length > 0) {
      return
    }
    if (Date.now() - mountedAt.current < 1500) {
      setErrorMsg('Please take a moment to review your details before submitting.')
      setStatus('error')
      return
    }
    try {
      const lastSubmit = Number(sessionStorage.getItem('hw_last_enquiry_ts') || '0')
      if (lastSubmit && Date.now() - lastSubmit < 30000) {
        setErrorMsg('Please wait 30 seconds before submitting another enquiry.')
        setStatus('error')
        return
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    isSubmittingRef.current = true
    setStatus('submitting')
    setErrorMsg('')
    setDeliveryReport(null)
    setLastPayload(data)

    try {
      const cleanPayload = {
        studentName: data.studentName.trim(),
        mobile: data.mobile.trim(),
        whatsapp: data.whatsapp.trim(),
        email: (data.email || '').trim(),
        course: data.course.trim(),
        qualification: data.qualification.trim(),
        studyMode: data.studyMode.trim(),
        message: (data.message || '').trim(),
        privacyConsent: Boolean(data.privacyConsent),
      }

      // 1. Save the enquiry to Cloud Firestore first
      const dbPromise = isFirebaseConfigured
        ? withFirestoreTimeout(
            addDoc(collection(db, 'admission_enquiries'), {
              ...cleanPayload,
              status: 'new',
              adminNotes: '',
              createdAt: serverTimestamp(),
            }),
            15000,
            'Submitting admission enquiry'
          )
        : Promise.resolve(null)

      const [dbOutcome] = await Promise.allSettled([dbPromise])

      // 2. Send notification email through /api/send-email
      const emailPromise = submitFormViaEmail({
        subject: `New Admission Enquiry: ${cleanPayload.course || 'General'} – ${cleanPayload.studentName}`,
        replyTo: cleanPayload.email,
        honeypot: data.honeypot,
        fields: {
          'Student Name': cleanPayload.studentName,
          'Mobile Number': cleanPayload.mobile,
          'WhatsApp Number': cleanPayload.whatsapp,
          Email: cleanPayload.email || 'Not provided',
          'Current Qualification': cleanPayload.qualification,
          'Course Interested In': cleanPayload.course,
          'Preferred Study Mode': cleanPayload.studyMode,
          Message: cleanPayload.message || 'None',
          Source: 'Admission Enquiry Form',
        },
      })

      const [emailOutcome] = await Promise.allSettled([emailPromise])

      const report = buildDeliveryReport({
        isFirebaseConfigured,
        dbOutcome,
        emailOutcome,
        dbSuccessDetail: 'Saved to Headway Institute enquiry database.',
        dbLogLabel: 'Firestore enquiry storage error',
      })
      setDeliveryReport(report)

      // Show success only when the database operation succeeds; preserve saved enquiry if email fails
      if (report.db.ok) {
        try {
          sessionStorage.setItem('hw_last_enquiry_ts', String(Date.now()))
        } catch {
          // Ignore storage errors
        }
        setSubmittedCourse(data.course)
        setStatus(report.email.ok ? 'success' : 'partial')
        reset({ course: preselectedCourse || '', privacyConsent: false, honeypot: '' })
      } else {
        setErrorMsg(
          'Database storage failed, so your enquiry was not saved. Please check the statuses below or contact us directly on WhatsApp or phone.'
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
        `Hello Headway Institute, here is my admission enquiry:\nName: ${lastPayload.studentName}\nMobile: ${lastPayload.mobile}\nWhatsApp: ${lastPayload.whatsapp}${lastPayload.email ? `\nEmail: ${lastPayload.email}` : ''}\nQualification: ${lastPayload.qualification}\nCourse: ${lastPayload.course}\nStudy Mode: ${lastPayload.studyMode}${lastPayload.message ? `\nMessage: ${lastPayload.message}` : ''}`
      )
    : getWhatsAppCourseUrl(selectedCourseValue, BRAND.whatsappNumber)

  if (status === 'success' || status === 'partial') {
    const isSuccessState = status === 'success' || Boolean(deliveryReport?.db.ok)
    return (
      <div
        className={`text-center py-8 px-4 rounded-2xl border ${
          isSuccessState
            ? 'bg-green-50/70 border-green-200'
            : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            isSuccessState ? 'bg-green-100' : 'bg-amber-100'
          }`}
        >
          {isSuccessState ? (
            <CheckCircle size={34} className="text-green-600" />
          ) : (
            <AlertTriangle size={34} className="text-amber-600" />
          )}
        </div>
        <h3 className="text-xl font-bold text-[#0B1736] mb-2 font-['Poppins']">
          {status === 'success'
            ? 'Enquiry Received'
            : deliveryReport?.db.ok
            ? 'Enquiry Saved Successfully'
            : 'Email Notification Sent'}
        </h3>
        <p className="text-gray-700 text-sm sm:text-base font-medium mb-5 max-w-md mx-auto">
          {status === 'success'
            ? 'Thank you for contacting Headway Institute! Our team will get in touch with you.'
            : deliveryReport?.db.ok
            ? 'Thank you! Your enquiry is safely recorded in our database. Email notification could not be delivered, so you can also reach us directly via WhatsApp or phone.'
            : 'Your enquiry email was sent, though database storage did not complete.'}
        </p>

        {deliveryReport && (
          <div className="mb-6">
            <DeliveryStatusCards report={deliveryReport} centered />
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <a
            href={getWhatsAppCourseUrl(submittedCourse || selectedCourseValue, BRAND.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-green-600 text-white hover:bg-green-700 text-sm"
          >
            <MessageCircle size={16} /> Message on WhatsApp
          </a>
          <a
            href={`tel:${BRAND.phone}`}
            className="btn bg-[#0B1736] text-white hover:bg-[#1E4FD6] text-sm"
          >
            <Phone size={16} /> Call {BRAND.phone}
          </a>
          <button
            type="button"
            onClick={() => {
              setStatus('idle')
              setDeliveryReport(null)
            }}
            className="btn bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm"
          >
            Submit Another Enquiry
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {/* Hidden Honeypot Anti-Spam Field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-field">Leave this field empty</label>
        <input id="website-field" type="text" tabIndex={-1} autoComplete="off" {...register('honeypot')} />
      </div>

      {/* Student Full Name */}
      <div>
        <label htmlFor="studentName" className="block text-sm font-semibold text-gray-700 mb-1.5">
          Student Full Name *
        </label>
        <input
          id="studentName"
          {...register('studentName', {
            required: 'Student full name is required',
            minLength: { value: 2, message: 'Please enter at least 2 characters' },
          })}
          className={`input-field ${errors.studentName ? 'border-red-400' : ''}`}
          placeholder="Enter student full name"
        />
        {errors.studentName && <p className="text-red-600 text-xs mt-1">{errors.studentName.message}</p>}
      </div>

      {/* Mobile & WhatsApp */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="mobile" className="block text-sm font-semibold text-gray-700 mb-1.5">
            Mobile Number *
          </label>
          <input
            id="mobile"
            {...register('mobile', {
              required: 'Mobile number is required',
              pattern: { value: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit Indian mobile number' },
            })}
            className={`input-field ${errors.mobile ? 'border-red-400' : ''}`}
            placeholder="10-digit mobile number"
            type="tel"
            maxLength={10}
          />
          {errors.mobile && <p className="text-red-600 text-xs mt-1">{errors.mobile.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="whatsapp" className="block text-sm font-semibold text-gray-700">
              WhatsApp Number *
            </label>
            <button
              type="button"
              onClick={copyMobileToWhatsApp}
              className="text-[11px] font-semibold text-[#1E4FD6] hover:underline"
            >
              Same as Mobile
            </button>
          </div>
          <input
            id="whatsapp"
            {...register('whatsapp', {
              required: 'WhatsApp number is required',
              pattern: { value: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit WhatsApp number' },
            })}
            className={`input-field ${errors.whatsapp ? 'border-red-400' : ''}`}
            placeholder="10-digit WhatsApp number"
            type="tel"
            maxLength={10}
          />
          {errors.whatsapp && <p className="text-red-600 text-xs mt-1">{errors.whatsapp.message}</p>}
        </div>
      </div>

      {/* Email & Qualification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
            Email Address
          </label>
          <input
            id="email"
            {...register('email', {
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
            })}
            className={`input-field ${errors.email ? 'border-red-400' : ''}`}
            placeholder="student@example.com"
            type="email"
          />
          {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="qualification" className="block text-sm font-semibold text-gray-700 mb-1.5">
            Current Qualification *
          </label>
          <select
            id="qualification"
            {...register('qualification', { required: 'Please select your current qualification' })}
            className={`input-field ${errors.qualification ? 'border-red-400' : ''}`}
          >
            <option value="">Select qualification</option>
            {QUALIFICATIONS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
          {errors.qualification && <p className="text-red-600 text-xs mt-1">{errors.qualification.message}</p>}
        </div>
      </div>

      {/* Course & Preferred Study Mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="course" className="block text-sm font-semibold text-gray-700 mb-1.5">
            Course Interested In *
          </label>
          <select
            id="course"
            {...register('course', { required: 'Please select a course' })}
            className={`input-field ${errors.course ? 'border-red-400' : ''}`}
          >
            <option value="">Select a course</option>
            {COURSE_CATEGORIES.map((cat) => {
              const catCourses = publishedCourses.filter((c) => c.category === cat.id)
              if (catCourses.length === 0) return null
              return (
                <optgroup key={cat.id} label={cat.name}>
                  {catCourses.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              )
            })}
            <option value="General Counselling / Not Sure Yet">General Counselling / Not Sure Yet</option>
          </select>
          {errors.course && <p className="text-red-600 text-xs mt-1">{errors.course.message}</p>}
        </div>

        <div>
          <label htmlFor="studyMode" className="block text-sm font-semibold text-gray-700 mb-1.5">
            Preferred Study Mode *
          </label>
          <select
            id="studyMode"
            {...register('studyMode', { required: 'Please select your preferred study mode' })}
            className={`input-field ${errors.studyMode ? 'border-red-400' : ''}`}
          >
            <option value="">Select study mode</option>
            {STUDY_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
          {errors.studyMode && <p className="text-red-600 text-xs mt-1">{errors.studyMode.message}</p>}
        </div>
      </div>

      {/* Message */}
      <div>
        <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-1.5">
          Message (Optional)
        </label>
        <textarea
          id="message"
          maxLength={1000}
          {...register('message', {
            maxLength: { value: 1000, message: 'Message must be 1000 characters or fewer' },
          })}
          className={`input-field resize-none ${errors.message ? 'border-red-400' : ''}`}
          placeholder="Share any questions regarding subjects, coaching timings, or admission counselling..."
          rows={3}
        />
        {errors.message && <p className="text-red-600 text-xs mt-1">{errors.message.message}</p>}
      </div>

      {/* Privacy Consent Checkbox */}
      <div>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            {...register('privacyConsent', {
              required: 'Please confirm privacy consent so our team can contact you.',
            })}
            className="mt-1 rounded border-gray-300 text-[#1E4FD6] focus:ring-[#1E4FD6]"
          />
          <span className="text-xs text-gray-600 leading-relaxed">
            I agree to the{' '}
            <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#1E4FD6] underline">
              Privacy Policy
            </a>{' '}
            and authorize Headway Institute to contact me via phone, WhatsApp, or email regarding my course enquiry. *
          </span>
        </label>
        {errors.privacyConsent && (
          <p className="text-red-600 text-xs mt-1">{errors.privacyConsent.message}</p>
        )}
      </div>

      {/* Separate Database & Email Error Notice */}
      {status === 'error' && (
        <FormStatusNotice
          errorMsg={errorMsg}
          deliveryReport={deliveryReport}
          brandPhone={BRAND.phone}
          whatsappUrl={fallbackWhatsAppUrl}
        />
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={status === 'submitting'}
        className="btn btn-primary w-full justify-center text-base py-3.5 rounded-xl disabled:opacity-70"
      >
        {status === 'submitting' ? (
          <>
            <Loader size={18} className="animate-spin" /> Submitting Enquiry...
          </>
        ) : (
          'Submit Enquiry'
        )}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck size={14} className="text-green-600" /> Protected against spam
        </span>
        <span>
          Call: <a href={`tel:${BRAND.phone}`} className="text-[#1E4FD6] font-semibold">{BRAND.phone}</a> /{' '}
          <a href={`tel:${BRAND.secondaryPhone}`} className="text-[#1E4FD6] font-semibold">{BRAND.secondaryPhone}</a>
        </span>
      </div>
    </form>
  )
}
