import { useState, useEffect, useRef } from 'react'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { classifyFirestoreError, db, isFirebaseConfigured, withFirestoreTimeout } from '../../lib/firebase'
import { BRAND } from '../../lib/constants'
import { Save, CheckCircle, Shield, Key, AlertCircle, Loader, RefreshCw } from 'lucide-react'
import type { InstituteSettings } from '../../lib/types'
import { invalidateBrandCache } from '../../hooks/useBrand'

export default function AdminSettings() {
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [form, setForm] = useState<InstituteSettings>({
    instituteName: BRAND.name,
    tagline: BRAND.tagline,
    website: BRAND.website,
    phone: BRAND.phone,
    secondaryPhone: BRAND.secondaryPhone,
    email: BRAND.email,
    addressLine1: BRAND.address.line1,
    addressLine2: BRAND.address.line2,
    addressLine3: BRAND.address.line3,
    hours: BRAND.hours,
    admissionsBanner: BRAND.admissionsBanner,
    instagram: BRAND.social.instagram,
    threads: BRAND.social.threads,
    facebook: BRAND.social.facebook,
    linkedin: BRAND.social.linkedin,
  })

  const loadSettings = async () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      setError('Firebase credentials are not configured yet. Set VITE_FIREBASE_* keys to load and persist settings.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const snap = await withFirestoreTimeout(
        getDoc(doc(db, 'settings', 'institute')),
        15000,
        'Loading institute settings'
      )
      if (snap.exists()) {
        const data = snap.data() as Partial<InstituteSettings>
        setForm((prev) => ({
          ...prev,
          instituteName: data.instituteName ?? prev.instituteName,
          tagline: data.tagline ?? prev.tagline,
          website: data.website ?? prev.website,
          phone: data.phone ?? prev.phone,
          secondaryPhone: data.secondaryPhone ?? prev.secondaryPhone,
          email: data.email ?? prev.email,
          addressLine1: data.addressLine1 ?? prev.addressLine1,
          addressLine2: data.addressLine2 ?? prev.addressLine2,
          addressLine3: data.addressLine3 ?? prev.addressLine3,
          hours: data.hours ?? prev.hours,
          admissionsBanner: data.admissionsBanner ?? prev.admissionsBanner,
          instagram: data.instagram ?? prev.instagram,
          threads: data.threads ?? prev.threads,
          facebook: data.facebook ?? prev.facebook,
          linkedin: data.linkedin ?? prev.linkedin,
        }))
      }
    } catch (err) {
      const classified = classifyFirestoreError(err)
      console.warn('Could not load settings from Firestore:', classified.code, classified.message)
      setError(`Could not load settings from Firestore: ${classified.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    }
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || loading) return

    if (!isFirebaseConfigured) {
      setError('Firebase credentials are not configured yet. Set VITE_FIREBASE_* keys to persist settings to Firestore.')
      return
    }

    setSaving(true)
    setSaved(false)
    setError('')
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current)
      savedTimerRef.current = null
    }

    try {
      await withFirestoreTimeout(
        setDoc(
          doc(db, 'settings', 'institute'),
          {
            ...form,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ),
        15000,
        'Saving institute settings'
      )
      invalidateBrandCache()
      setSaved(true)
      savedTimerRef.current = setTimeout(() => setSaved(false), 4000)
    } catch (err) {
      const classified = classifyFirestoreError(err)
      console.error('Error saving settings:', classified.code, classified.message)
      setError(`Failed to save settings (${classified.code}): ${classified.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-[#0B1736] font-['Poppins']">Website &amp; Institute Settings</h2>
        <p className="text-gray-500 text-sm mt-0.5">
          Manage official contact numbers, email, Bahadurgarh address, and social media URLs in Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#0B1736] text-base font-['Poppins']">Official Institute Details</h3>
            <button
              type="button"
              onClick={loadSettings}
              disabled={loading || saving}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4FD6] hover:underline disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Loading...' : 'Reload'}
            </button>
          </div>

          {loading && (
            <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center gap-2">
              <Loader size={15} className="animate-spin" /> Loading current settings from Firestore...
            </div>
          )}

          {saved && (
            <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
              <CheckCircle size={16} /> Settings saved to Firestore successfully.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertCircle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Institute Name *</label>
                <input
                  type="text"
                  value={form.instituteName || ''}
                  onChange={(e) => setForm({ ...form, instituteName: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Tagline *</label>
                <input
                  type="text"
                  value={form.tagline || ''}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Website URL *</label>
                <input
                  type="text"
                  value={form.website || ''}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Primary Mobile / WhatsApp *</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Secondary Mobile *</label>
                <input
                  type="text"
                  value={form.secondaryPhone}
                  onChange={(e) => setForm({ ...form, secondaryPhone: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Official Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Admission Banner Text</label>
                <input
                  type="text"
                  value={form.admissionsBanner}
                  onChange={(e) => setForm({ ...form, admissionsBanner: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Address Line 1</label>
                <input
                  type="text"
                  value={form.addressLine1}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Address Line 2</label>
                <input
                  type="text"
                  value={form.addressLine2}
                  onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">City / Pincode</label>
                <input
                  type="text"
                  value={form.addressLine3}
                  onChange={(e) => setForm({ ...form, addressLine3: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Working Hours</label>
              <input
                type="text"
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
                className="input-field text-xs py-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={form.instagram}
                  onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Threads URL</label>
                <input
                  type="url"
                  value={form.threads}
                  onChange={(e) => setForm({ ...form, threads: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Facebook URL</label>
                <input
                  type="url"
                  value={form.facebook}
                  onChange={(e) => setForm({ ...form, facebook: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">LinkedIn URL</label>
                <input
                  type="url"
                  value={form.linkedin}
                  onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                  className="input-field text-xs py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || loading}
              className="btn btn-primary text-xs py-2.5 px-6 gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? <Loader size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? 'Saving...' : 'Save Settings to Firestore'}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 text-[#1E4FD6] mb-3">
              <Shield size={20} />
              <h3 className="font-bold text-[#0B1736] text-sm font-['Poppins']">Firestore Security Rules</h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-3">
              Deploy the included <code className="bg-gray-100 px-1 py-0.5 rounded font-mono">firestore.rules</code> file in Firebase Console and register authorized admins in the <code className="bg-gray-100 px-1 py-0.5 rounded font-mono">admins</code> collection (or via <code className="bg-gray-100 px-1 py-0.5 rounded font-mono">VITE_ADMIN_EMAILS</code> / custom claims) so only explicitly authorized admins can access private data.
            </p>
          </div>

          <div className="bg-[#0B1736] text-white rounded-2xl p-6">
            <div className="flex items-center gap-2 text-amber-400 mb-2">
              <Key size={18} />
              <h4 className="font-bold text-sm font-['Poppins']">Environment Safety</h4>
            </div>
            <p className="text-xs text-blue-100 leading-relaxed">
              Keep all <code className="font-mono text-amber-300">VITE_FIREBASE_*</code> values in <code className="font-mono text-amber-300">.env.local</code> or Vercel Environment Variables. Never commit secrets to Git.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
