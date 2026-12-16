export type CourseCategory =
  | 'school'
  | 'senior-secondary'
  | 'nios'
  | 'pharmacy-paramedical'
  | 'engineering'
  | 'management'
  | 'graduation'
  | 'post-graduation'
  | 'education'
  | 'polytechnic'
  | 'computer-courses'

export type ProgramType = 'coaching' | 'guidance'

export type EnquiryCategoryGroup = 'Admissions' | 'Computer Courses' | 'Coaching Centre'

export interface Course {
  id: string
  slug: string
  name: string
  category: CourseCategory
  programType: ProgramType
  stream?: string
  shortDesc: string
  description: string
  duration?: string
  eligibility?: string
  fee?: string
  image: string
  subjects?: string[]
  highlights: string[]
  guidanceNote: string
  popular?: boolean
  published?: boolean
}

export type EnquiryStatus =
  | 'new'
  | 'pending'
  | 'contacted'
  | 'follow_up_required'
  | 'admission_completed'
  | 'rejected'

export interface Enquiry {
  id?: string
  studentName: string
  mobile: string
  whatsapp: string
  email: string
  course: string
  qualification: string
  studyMode: string
  message: string
  privacyConsent: boolean
  status: EnquiryStatus
  adminNotes?: string
  createdAt: Date | string | unknown
  updatedAt?: Date | string | unknown
}

export interface ContactMessage {
  id?: string
  name: string
  email: string
  phone: string
  subject: string
  message: string
  privacyConsent: boolean
  isRead: boolean
  adminNotes?: string
  createdAt: Date | string | unknown
  updatedAt?: Date | string | unknown
}

export interface Testimonial {
  id?: string
  name: string
  course: string
  rating: number
  review: string
  batch?: string
}

export interface GalleryImage {
  id?: string
  url: string
  caption: string
  category: 'classroom' | 'students' | 'campus' | 'counselling' | 'brochures' | 'institute'
  r2Key?: string
  storageProvider?: 'r2' | 'external'
}

export interface StudentProfile {
  uid: string
  name: string
  email: string
  phone?: string
  enrolledCourses: string[]
  active: boolean
  createdBy?: string
  createdAt?: Date | string | unknown
  updatedAt?: Date | string | unknown
}

export type StudyMaterialType = 'pdf' | 'youtube'

export interface StudyMaterial {
  id?: string
  title: string
  description: string
  courseId: string
  courseName?: string
  type: StudyMaterialType
  r2Key?: string
  fileName?: string
  fileSizeBytes?: number
  youtubeUrl?: string
  youtubeVideoId?: string
  published: boolean
  createdAt?: Date | string | unknown
  updatedAt?: Date | string | unknown
}

export interface Notice {
  id?: string
  title: string
  content: string
  type: 'admission' | 'exam' | 'general' | 'result'
  date: string
  active: boolean
}

export interface InstituteSettings {
  instituteName?: string
  tagline?: string
  website?: string
  phone: string
  secondaryPhone: string
  email: string
  addressLine1: string
  addressLine2: string
  addressLine3: string
  hours: string
  admissionsBanner: string
  instagram: string
  threads: string
  facebook: string
  linkedin: string
}
