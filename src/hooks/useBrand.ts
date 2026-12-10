import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured, withFirestoreTimeout } from '../lib/firebase'
import { BRAND, getWhatsAppCourseUrl } from '../lib/constants'
import type { InstituteSettings } from '../lib/types'

// Brand details as editable at runtime. Values saved by the admin in
// Firestore (settings/institute) override the defaults in constants.ts.
// If Firebase is not configured, or the read fails, the defaults are used.
export interface Brand {
  name: string
  fullName: string
  category: string
  tagline: string
  brandMessage: string
  admissionsBanner: string
  website: string
  phone: string
  secondaryPhone: string
  phones: string[]
  whatsappNumber: string
  email: string
  address: { line1: string; line2: string; line3: string; short: string; full: string }
  hours: string
  social: {
    instagram: string
    threads: string
    facebook: string
    linkedin: string
    email: string
    whatsapp: string
  }
  mapSearchUrl: string
  mapEmbedUrl: string
}

const DEFAULT_BRAND: Brand = {
  ...BRAND,
  phones: [...BRAND.phones],
  address: { ...BRAND.address },
  social: { ...BRAND.social },
}

let cache: Brand | null = null
let pending: Promise<Brand> | null = null

function clean(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function normalizeWhatsappNumber(phone: string, fallback: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length >= 11) return digits
  return fallback
}

function merge(s: Partial<InstituteSettings>): Brand {
  const b: Brand = {
    ...DEFAULT_BRAND,
    address: { ...DEFAULT_BRAND.address },
    social: { ...DEFAULT_BRAND.social },
  }
  b.name = clean(s.instituteName) ?? b.name
  b.tagline = clean(s.tagline) ?? b.tagline
  b.website = clean(s.website) ?? b.website
  b.phone = clean(s.phone) ?? b.phone
  b.secondaryPhone = clean(s.secondaryPhone) ?? b.secondaryPhone
  b.phones = [b.phone, b.secondaryPhone]
  b.whatsappNumber = normalizeWhatsappNumber(b.secondaryPhone, DEFAULT_BRAND.whatsappNumber)
  b.email = clean(s.email) ?? b.email
  b.social.email = `mailto:${b.email}`
  b.social.whatsapp = getWhatsAppCourseUrl(undefined, b.whatsappNumber)
  b.hours = clean(s.hours) ?? b.hours
  b.admissionsBanner = clean(s.admissionsBanner) ?? b.admissionsBanner
  b.address.line1 = clean(s.addressLine1) ?? b.address.line1
  b.address.line2 = clean(s.addressLine2) ?? b.address.line2
  b.address.line3 = clean(s.addressLine3) ?? b.address.line3
  b.address.full = `${b.address.line1} ${b.address.line2} ${b.address.line3}`.replace(/\s+/g, ' ').trim()
  b.social.instagram = clean(s.instagram) ?? b.social.instagram
  b.social.threads = clean(s.threads) ?? b.social.threads
  b.social.facebook = clean(s.facebook) ?? b.social.facebook
  b.social.linkedin = clean(s.linkedin) ?? b.social.linkedin
  return b
}

export function invalidateBrandCache(): void {
  cache = null
  pending = null
}

function load(): Promise<Brand> {
  if (cache) return Promise.resolve(cache)
  // Public visitors must not read admin settings; use static defaults without triggering permission-denied
  if (!isFirebaseConfigured || !auth.currentUser) return Promise.resolve(DEFAULT_BRAND)
  if (!pending) {
    pending = (async () => {
      try {
        const snap = await withFirestoreTimeout(
          getDoc(doc(db, 'settings', 'institute')),
          10000,
          'Loading institute settings'
        )
        cache = snap.exists() ? merge(snap.data() as Partial<InstituteSettings>) : DEFAULT_BRAND
      } catch {
        cache = DEFAULT_BRAND
      } finally {
        pending = null
      }
      return cache
    })()
  }
  return pending
}

export function useBrand(): Brand {
  const [brand, setBrand] = useState<Brand>(cache ?? DEFAULT_BRAND)
  useEffect(() => {
    let alive = true
    load().then((b) => {
      if (alive) setBrand(b)
    })
    return () => {
      alive = false
    }
  }, [])
  return brand
}
