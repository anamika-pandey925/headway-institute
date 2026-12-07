export const BRAND = {
  name: 'HEADWAY INSTITUTE',
  fullName: 'Headway Institute & Coaching Centre',
  category: 'Coaching Centre & Educational Institute',
  tagline: 'Your Pathway to Success',
  brandMessage: 'Quality Education | Expert Guidance | Career Development',
  admissionsBanner: 'ADMISSIONS OPEN SOON!',
  website: 'https://headwayinstitute.in',
  phone: '+91 7056975713',
  secondaryPhone: '+91 7056975173',
  phones: ['+91 7056975713', '+91 7056975173'],
  whatsappNumber: '917056975713',
  email: 'headywayinstitute@gmail.com',
  address: {
    line1: 'Gali No. 2, Nahra Nahri Road,',
    line2: 'Above Hero Electric Showroom, 1st Floor,',
    line3: 'Model Town, Bahadurgarh – 124507 (Haryana), India.',
    short: 'Model Town, Bahadurgarh – 124507 (Haryana)',
    full: 'Gali No. 2, Nahra Nahri Road, Above Hero Electric Showroom, 1st Floor, Model Town, Bahadurgarh – 124507 (Haryana), India.',
  },
  hours: 'Monday – Sunday: 9:00 AM – 8:00 PM',
  social: {
    instagram: 'https://www.instagram.com/headwayinstitute.in/',
    threads: 'https://www.threads.com/@headwayinstitute.in',
    facebook: 'https://www.facebook.com/share/1cuhRD5Ycs/',
    linkedin: 'https://www.linkedin.com/in/headway-institute-coaching-centre-335517449/',
    email: 'mailto:headywayinstitute@gmail.com',
    whatsapp: 'https://wa.me/917056975713?text=Hello%20Headway%20Institute%2C%20I%20want%20information%20about%20your%20courses%20and%20admissions.',
  },
  mapSearchUrl: 'https://www.google.com/maps/place/Headway+institute+%26+coaching+centre/@28.6926476,76.9323142,17z/data=!3m1!4b1!4m6!3m5!1s0x390d09007f8f2b55:0x1901527013c1d915!8m2!3d28.6926476!4d76.9323142!16s%2Fg%2F11whs66ywk',
  mapEmbedUrl: 'https://www.google.com/maps?q=Headway+institute+%26+coaching+centre,+Bahadurgarh,+Haryana+124507&ll=28.6926476,76.9323142&z=16&output=embed',
} as const

export const COLORS = {
  navy: '#0B1736',
  royal: '#1E4FD6',
  accent: '#F59E0B',
  orange: '#FF8A1F',
  white: '#FFFFFF',
  light: '#F4F7FC',
} as const

export function getWhatsAppCourseUrl(
  courseName?: string,
  whatsappNumber: string = BRAND.whatsappNumber
): string {
  const text = courseName
    ? `Hello Headway Institute, I want information about ${courseName} and admissions.`
    : 'Hello Headway Institute, I want information about your courses and admissions.'
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`
}
