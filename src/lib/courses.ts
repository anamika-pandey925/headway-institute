import type { Course, CourseCategory, EnquiryCategoryGroup } from './types'

export const PROGRAM_GROUPS: { id: EnquiryCategoryGroup; label: string; description: string }[] = [
  {
    id: 'Admissions',
    label: 'Admissions',
    description: 'Higher education, pharmacy, paramedical, engineering, management, education & polytechnic admission guidance.',
  },
  {
    id: 'Computer Courses',
    label: 'Computer Courses',
    description: 'Practical computer literacy, MS Office, Tally Prime with GST, CCC & IT skills.',
  },
  {
    id: 'Coaching Centre',
    label: 'Coaching Centre',
    description: 'Classroom coaching for Classes 6th–12th (Science, Commerce, Arts) & NIOS support.',
  },
]

export function getCourseProgramGroup(course: Pick<Course, 'category' | 'programType'>): EnquiryCategoryGroup {
  if (course.category === 'computer-courses') return 'Computer Courses'
  if (course.category === 'school' || course.category === 'senior-secondary' || course.category === 'nios') {
    return 'Coaching Centre'
  }
  return course.programType === 'coaching' ? 'Coaching Centre' : 'Admissions'
}

export interface CategoryMeta {
  id: CourseCategory
  name: string
  shortName: string
  description: string
  icon: string
  programType: 'coaching' | 'guidance' | 'both'
  accent: string
}

export const COURSE_CATEGORIES: CategoryMeta[] = [
  {
    id: 'school',
    name: 'School Education',
    shortName: 'Classes 6th–10th',
    description: 'All subjects academic coaching with regular study support and concept clarity.',
    icon: '🏫',
    programType: 'coaching',
    accent: 'from-blue-600 to-indigo-700',
  },
  {
    id: 'senior-secondary',
    name: 'Senior Secondary Education',
    shortName: 'Classes 11th–12th',
    description: 'Subject-wise coaching across Science, Commerce, and Arts / Humanities streams.',
    icon: '📘',
    programType: 'coaching',
    accent: 'from-indigo-600 to-blue-800',
  },
  {
    id: 'nios',
    name: 'NIOS Education',
    shortName: 'NIOS 10th & 12th',
    description: 'Academic guidance and study support for NIOS Secondary (10th) & Senior Secondary (12th).',
    icon: '📝',
    programType: 'both',
    accent: 'from-amber-500 to-orange-600',
  },
  {
    id: 'pharmacy-paramedical',
    name: 'Pharmacy & Paramedical Courses',
    shortName: 'Pharmacy & Nursing',
    description: 'Admission guidance & counselling for D.Pharm, B.Pharm, ANM, GNM, B.Sc. Nursing, BMLT & DMLT.',
    icon: '🩺',
    programType: 'guidance',
    accent: 'from-teal-600 to-emerald-700',
  },
  {
    id: 'engineering',
    name: 'Engineering & Technology',
    shortName: 'B.Tech & M.Tech',
    description: 'Admission guidance and academic pathway counselling for B.Tech and M.Tech programs.',
    icon: '⚙️',
    programType: 'guidance',
    accent: 'from-slate-700 to-navy',
  },
  {
    id: 'management',
    name: 'Management Courses',
    shortName: 'BBA & MBA',
    description: 'Career counselling and admission guidance for MBA and BBA (Regular / Distance).',
    icon: '💼',
    programType: 'guidance',
    accent: 'from-blue-700 to-cyan-700',
  },
  {
    id: 'graduation',
    name: 'Graduation Courses',
    shortName: 'BCA, BA & B.Com',
    description: 'Undergraduate degree admission guidance & academic support for BCA, BA and B.Com.',
    icon: '🎓',
    programType: 'guidance',
    accent: 'from-violet-600 to-purple-700',
  },
  {
    id: 'post-graduation',
    name: 'Post-Graduation Courses',
    shortName: 'M.Com & M.Ed',
    description: 'Post-graduate admission guidance and career mentoring for M.Com and M.Ed.',
    icon: '📚',
    programType: 'guidance',
    accent: 'from-rose-600 to-red-700',
  },
  {
    id: 'education',
    name: 'Education Courses',
    shortName: 'B.Ed & Special Ed.',
    description: 'Admission guidance for B.Ed and B.Ed (Special Education) teaching degree pathways.',
    icon: '👩‍🏫',
    programType: 'guidance',
    accent: 'from-orange-500 to-amber-600',
  },
  {
    id: 'polytechnic',
    name: 'Polytechnic',
    shortName: 'Polytechnic (10th+)',
    description: 'Diploma engineering guidance and admission counselling after Class 10th.',
    icon: '🛠️',
    programType: 'guidance',
    accent: 'from-sky-600 to-blue-700',
  },
  {
    id: 'computer-courses',
    name: 'Computer Courses',
    shortName: 'Computer Courses',
    description: 'Practical computer training: Basic Computer, MS Office, Tally Prime with GST, and CCC.',
    icon: '💻',
    programType: 'coaching',
    accent: 'from-indigo-600 to-sky-700',
  },
]

const COACHING_NOTE =
  'Delivered as direct offline classroom academic coaching and regular study support at Headway Institute, Bahadurgarh.'
const GUIDANCE_NOTE =
  'Headway Institute provides admission counselling, documentation assistance, and academic guidance for courses offered through partner institutions. Specific institutional eligibility, duration, and affiliation details are shared transparently during personal counselling.'

export const COURSES: Course[] = [
  // A. School Education
  {
    id: 'school-6-10',
    slug: 'classes-6-to-10-all-subjects',
    name: 'Classes 6th to 10th – All Subjects Coaching',
    category: 'school',
    programType: 'coaching',
    shortDesc: 'All Subjects academic coaching with regular study support, doubt clearing, and structured practice.',
    description:
      'Our Classes 6th to 10th program offers dedicated classroom coaching across all core school subjects. Focused on conceptual clarity, regular study support, weekly assessments, and personalized mentor attention to build strong academic fundamentals.',
    eligibility: 'Students enrolled in Classes 6th to 10th',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80',
    subjects: ['All Subjects', 'Mathematics', 'Science', 'English', 'Social Studies', 'Academic Coaching & Regular Study Support'],
    highlights: [
      'All Subjects covered under one roof',
      'Dedicated academic coaching & concept clarity',
      'Regular study support & homework guidance',
      'Periodic tests & progress feedback',
    ],
    guidanceNote: COACHING_NOTE,
    popular: true,
  },

  // B. Senior Secondary Education (11th & 12th)
  {
    id: 'class-11-12-science',
    slug: 'class-11-12-science-stream',
    name: 'Class 11th & 12th – Science Stream',
    category: 'senior-secondary',
    programType: 'coaching',
    stream: 'Science Stream',
    shortDesc: 'Focused senior secondary coaching for Physics, Chemistry, Mathematics, and Biology.',
    description:
      'Specialized Senior Secondary coaching for Class 11th and 12th Science students. In-depth coverage of Physics, Chemistry, Mathematics, and Biology with conceptual depth, numerical problem-solving, and regular board-oriented practice.',
    eligibility: 'Students in Class 11th or Class 12th (Science Stream)',
    image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&q=80',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology'],
    highlights: [
      'Physics, Chemistry, Mathematics & Biology',
      'Conceptual depth & numerical practice',
      'Regular chapter assessments & doubt sessions',
      'Individual mentoring for board preparation',
    ],
    guidanceNote: COACHING_NOTE,
    popular: true,
  },
  {
    id: 'class-11-12-commerce',
    slug: 'class-11-12-commerce-stream',
    name: 'Class 11th & 12th – Commerce Stream',
    category: 'senior-secondary',
    programType: 'coaching',
    stream: 'Commerce Stream',
    shortDesc: 'Expert subject coaching for Accountancy, Economics, and Business Studies.',
    description:
      'Comprehensive Commerce coaching for Class 11th and 12th covering Accountancy, Economics, and Business Studies. Structured problem solving, case-study discussions, and regular practice sessions help students build confidence and strong analytical skills.',
    eligibility: 'Students in Class 11th or Class 12th (Commerce Stream)',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80',
    subjects: ['Accountancy', 'Economics', 'Business Studies'],
    highlights: [
      'Accountancy practicals & ledger mastery',
      'Macro & Indian Economic Development concepts',
      'Business Studies case-based preparation',
      'Regular tests & personalized guidance',
    ],
    guidanceNote: COACHING_NOTE,
    popular: true,
  },
  {
    id: 'class-11-12-arts',
    slug: 'class-11-12-arts-humanities-stream',
    name: 'Class 11th & 12th – Arts / Humanities Stream',
    category: 'senior-secondary',
    programType: 'coaching',
    stream: 'Arts / Humanities Stream',
    shortDesc: 'Structured coaching for History, Political Science, and Geography.',
    description:
      'Dedicated Humanities coaching for Class 11th and 12th students covering History, Political Science, and Geography. Emphasis on structured answer writing, map work, conceptual understanding, and analytical clarity.',
    eligibility: 'Students in Class 11th or Class 12th (Arts / Humanities Stream)',
    image: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80',
    subjects: ['History', 'Political Science', 'Geography'],
    highlights: [
      'History, Political Science & Geography',
      'Structured answer writing guidance',
      'Map practice & concept reinforcement',
      'Supportive classroom environment',
    ],
    guidanceNote: COACHING_NOTE,
    popular: false,
  },

  // C. NIOS Education
  {
    id: 'nios-10',
    slug: 'nios-class-10th',
    name: 'NIOS Class 10th (Secondary)',
    category: 'nios',
    programType: 'guidance',
    shortDesc: 'Academic study support and guidance for NIOS Class 10th Secondary learners.',
    description:
      'Comprehensive guidance and regular study support for students pursuing Class 10th through the National Institute of Open Schooling (NIOS) framework. We assist with subject selection, TMA guidance, practical readiness, and exam preparation.',
    image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80',
    subjects: ['Secondary Level Subjects', 'Assignment & Study Support', 'Exam Preparation Guidance'],
    highlights: [
      'Flexible learning pathway guidance',
      'Subject-wise classroom study support',
      'Exam readiness & doubt clearing',
      'Step-by-step admission guidance',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'nios-12',
    slug: 'nios-class-12th',
    name: 'NIOS Class 12th (Senior Secondary)',
    category: 'nios',
    programType: 'guidance',
    shortDesc: 'Guidance and academic support for NIOS Class 12th across multiple streams.',
    description:
      'Dedicated support for learners completing Class 12th under the NIOS Senior Secondary framework. We offer structured subject assistance, study planning, and clear admission guidance for students aiming to progress into higher education.',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80',
    subjects: ['Senior Secondary Subjects', 'Stream Selection Counselling', 'Academic Study Support'],
    highlights: [
      'Support across Arts, Commerce & Science options',
      'Focused academic mentoring',
      'Flexible study schedule guidance',
      'Higher education pathway planning',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: false,
  },

  // D. Pharmacy & Paramedical Courses
  {
    id: 'd-pharm',
    slug: 'd-pharm-diploma-in-pharmacy',
    name: 'D.Pharm (Diploma in Pharmacy)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Admission guidance and career counselling for Diploma in Pharmacy (D.Pharm).',
    description:
      'Headway Institute offers dedicated career counselling and admission guidance for students interested in pursuing D.Pharm through partner institutions. Learn about program structure, eligibility norms, and application steps during one-on-one counselling.',
    image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&q=80',
    highlights: [
      '1-on-1 career & admission counselling',
      'Transparent guidance on partner institution options',
      'Documentation & application support',
      'Academic foundation support',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'b-pharm',
    slug: 'b-pharm-bachelor-of-pharmacy',
    name: 'B.Pharm (Bachelor of Pharmacy)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Admission guidance and academic pathway support for Bachelor of Pharmacy (B.Pharm).',
    description:
      'Get comprehensive admission guidance for B.Pharm undergraduate pharmacy programs offered through partner institutions. Our counsellors walk you through eligibility criteria, application timelines, and study pathways.',
    image: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=800&q=80',
    highlights: [
      'Dedicated pharmacy career counselling',
      'Admission process & eligibility walkthrough',
      'Partner institution program guidance',
      'Ongoing student support',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: false,
  },
  {
    id: 'anm',
    slug: 'anm-nursing-course',
    name: 'ANM (Auxiliary Nurse Midwifery)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Admission counselling and guidance for ANM nursing & healthcare training.',
    description:
      'Structured admission guidance for aspiring healthcare professionals looking to enroll in ANM programs through partner institutions. We assist students and families with clear program information and application guidance.',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80',
    highlights: [
      'Healthcare career pathway guidance',
      'Clear eligibility & application support',
      'Counselling for partner institution admissions',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },
  {
    id: 'gnm',
    slug: 'gnm-general-nursing-midwifery',
    name: 'GNM (General Nursing & Midwifery)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Counselling and admission guidance for GNM nursing diploma programs.',
    description:
      'Explore GNM nursing opportunities with personalized admission guidance from Headway Institute. We support applicants in understanding partner institution requirements and completing admission formalities smoothly.',
    image: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=800&q=80',
    highlights: [
      'Nursing career counselling',
      'Step-by-step application assistance',
      'Partner institution admission guidance',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },
  {
    id: 'bsc-nursing',
    slug: 'bsc-nursing-course',
    name: 'B.Sc. Nursing',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Undergraduate nursing degree admission guidance and academic counselling.',
    description:
      'Headway Institute assists aspiring nursing graduates with transparent B.Sc. Nursing admission guidance for partner institutions, helping students understand eligibility norms, entrance procedures, and career pathways.',
    image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=800&q=80',
    highlights: [
      'Undergraduate nursing counselling',
      'Science stream eligibility guidance',
      'Partner institution admission assistance',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'bmlt',
    slug: 'bmlt-medical-lab-technology',
    name: 'BMLT (Bachelor of Medical Lab Technology)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Bachelor of Medical Laboratory Technology (BMLT).',
    description:
      'Personalized admission counselling for students interested in diagnostic and medical laboratory sciences through BMLT programs at partner institutions.',
    image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=800&q=80',
    highlights: [
      'Paramedical degree guidance',
      'Application & documentation assistance',
      'Diagnostic & lab career overview',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },
  {
    id: 'dmlt',
    slug: 'dmlt-diploma-medical-lab-technology',
    name: 'DMLT (Diploma in Medical Lab Technology)',
    category: 'pharmacy-paramedical',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Diploma in Medical Laboratory Technology (DMLT).',
    description:
      'Receive structured counselling and admission support for DMLT diploma programs offered through partner institutions.',
    image: 'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?w=800&q=80',
    highlights: [
      'Paramedical diploma counselling',
      'Admission process & eligibility clarity',
      'Partner institution guidance',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // E. Engineering & Technology
  {
    id: 'b-tech',
    slug: 'b-tech-engineering-guidance',
    name: 'B.Tech (Bachelor of Technology)',
    category: 'engineering',
    programType: 'guidance',
    shortDesc: 'Admission guidance and branch counselling for B.Tech engineering programs.',
    description:
      'Get structured career counselling and admission guidance for B.Tech engineering streams through partner institutions. Our advisors help students evaluate specializations and navigate admission procedures clearly.',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&q=80',
    highlights: [
      'Engineering branch & career counselling',
      'Partner institution admission guidance',
      'Documentation & application support',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'm-tech',
    slug: 'm-tech-postgraduate-engineering',
    name: 'M.Tech (Master of Technology)',
    category: 'engineering',
    programType: 'guidance',
    shortDesc: 'Postgraduate engineering admission counselling and specialization guidance.',
    description:
      'Tailored admission guidance for engineering graduates pursuing M.Tech programs through partner institutions, with clarity on eligibility and application workflows.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
    highlights: [
      'Postgraduate engineering counselling',
      'Specialization pathway guidance',
      'Application assistance',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // F. Management Courses
  {
    id: 'mba',
    slug: 'mba-master-of-business-administration',
    name: 'MBA (Master of Business Administration)',
    category: 'management',
    programType: 'guidance',
    shortDesc: 'Career counselling and admission guidance for MBA management programs.',
    description:
      'Headway Institute provides admission guidance for graduates seeking MBA opportunities through partner institutions across management specializations.',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80',
    highlights: [
      'Management specialization guidance',
      'Partner institution admission assistance',
      'Flexible & regular study mode counselling',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'bba',
    slug: 'bba-regular-distance',
    name: 'BBA (Regular / Distance)',
    category: 'management',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Bachelor of Business Administration (Regular & Distance modes).',
    description:
      'Guidance and application support for students interested in pursuing BBA in either Regular or Distance learning modes through partner institutions.',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&q=80',
    highlights: [
      'Regular & Distance study mode options',
      'Undergraduate management counselling',
      'Admission documentation support',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // G. Graduation Courses
  {
    id: 'bca',
    slug: 'bca-bachelor-of-computer-applications',
    name: 'BCA (Bachelor of Computer Applications)',
    category: 'graduation',
    programType: 'guidance',
    shortDesc: 'Admission guidance & academic support for BCA IT & software degree programs.',
    description:
      'Comprehensive admission guidance for students aiming to build a foundation in computer applications and software development through BCA programs at partner institutions.',
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
    highlights: [
      'IT & software degree counselling',
      'Partner institution admission support',
      'Academic guidance throughout study',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'ba',
    slug: 'ba-bachelor-of-arts',
    name: 'BA (Bachelor of Arts)',
    category: 'graduation',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Bachelor of Arts (BA) undergraduate degree programs.',
    description:
      'Personalized admission assistance and subject combination counselling for students enrolling in Bachelor of Arts (BA) programs via partner institutions.',
    image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=800&q=80',
    highlights: [
      'Humanities & Arts subject counselling',
      'Regular & flexible study guidance',
      'Application assistance',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },
  {
    id: 'b-com',
    slug: 'b-com-bachelor-of-commerce',
    name: 'B.Com (Bachelor of Commerce)',
    category: 'graduation',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Bachelor of Commerce (B.Com) undergraduate degree programs.',
    description:
      'Dedicated admission counselling for commerce students seeking B.Com degree options through partner institutions, along with foundational academic support.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80',
    highlights: [
      'Commerce degree pathway counselling',
      'Partner institution admission assistance',
      'Documentation & registration support',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // H. Post-Graduation Courses
  {
    id: 'm-com',
    slug: 'm-com-master-of-commerce',
    name: 'M.Com (Master of Commerce)',
    category: 'post-graduation',
    programType: 'guidance',
    shortDesc: 'Postgraduate admission guidance for Master of Commerce (M.Com).',
    description:
      'Admission counselling and study pathway assistance for commerce graduates applying to M.Com programs offered through partner institutions.',
    image: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=800&q=80',
    highlights: [
      'Postgraduate commerce counselling',
      'Flexible admission guidance',
      'Documentation support',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },
  {
    id: 'm-ed',
    slug: 'm-ed-master-of-education',
    name: 'M.Ed (Master of Education)',
    category: 'post-graduation',
    programType: 'guidance',
    shortDesc: 'Admission guidance for Master of Education (M.Ed) teaching leadership programs.',
    description:
      'Counselling and application support for qualified educators looking to pursue M.Ed postgraduate programs through partner institutions.',
    image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&q=80',
    highlights: [
      'Advanced teaching degree guidance',
      'Eligibility & application walkthrough',
      'Partner institution admission support',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // I. Education Courses
  {
    id: 'b-ed',
    slug: 'b-ed-bachelor-of-education',
    name: 'B.Ed (Bachelor of Education)',
    category: 'education',
    programType: 'guidance',
    shortDesc: 'Admission counselling and guidance for Bachelor of Education (B.Ed) programs.',
    description:
      'Headway Institute assists aspiring teachers with structured admission guidance for B.Ed programs offered through partner institutions, clarifying eligibility requirements and application timelines.',
    image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&q=80',
    highlights: [
      'Teaching career guidance',
      'Admission documentation support',
      'Partner institution counselling',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },
  {
    id: 'b-ed-special-education',
    slug: 'b-ed-special-education',
    name: 'B.Ed (Special Education)',
    category: 'education',
    programType: 'guidance',
    shortDesc: 'Admission guidance for B.Ed (Special Education) programs.',
    description:
      'Dedicated admission counselling for students interested in Special Education teaching pathways through partner institutions.',
    image: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=800&q=80',
    highlights: [
      'Special Education pathway counselling',
      'Transparent eligibility guidance',
      'Application assistance',
    ],
    guidanceNote: GUIDANCE_NOTE,
  },

  // J. Polytechnic
  {
    id: 'polytechnic',
    slug: 'polytechnic-after-class-10th',
    name: 'Polytechnic (After Class 10th)',
    category: 'polytechnic',
    programType: 'guidance',
    shortDesc: 'Diploma engineering admission guidance for students after Class 10th.',
    description:
      'Comprehensive Polytechnic diploma admission guidance for Class 10th pass students exploring technical and engineering fields through partner institutions. Our counsellors assist with branch selection and application steps.',
    eligibility: 'After Class 10th',
    image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=800&q=80',
    highlights: [
      'Designed for students after Class 10th',
      'Technical diploma branch counselling',
      'Partner institution admission guidance',
    ],
    guidanceNote: GUIDANCE_NOTE,
    popular: true,
  },

  // K. Computer Courses
  {
    id: 'computer-basic-ms-office',
    slug: 'basic-computer-and-ms-office',
    name: 'Basic Computer & MS Office',
    category: 'computer-courses',
    programType: 'coaching',
    duration: '3 Months',
    eligibility: 'Students & Beginners',
    shortDesc: 'Hands-on training in Computer Fundamentals, Windows, MS Word, Excel, PowerPoint & Internet.',
    description:
      'Practical lab-based computer training at Headway Institute covering computer fundamentals, typing, MS Word, MS Excel formulas, MS PowerPoint presentations, email, and online utilities.',
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
    subjects: ['Computer Fundamentals', 'MS Word', 'MS Excel', 'MS PowerPoint', 'Internet & Email'],
    highlights: [
      'Individual computer workstation practice',
      'Beginner-friendly step-by-step instruction',
      'Practical assignments and assessments',
    ],
    guidanceNote: COACHING_NOTE,
    popular: true,
  },
  {
    id: 'computer-tally-prime-gst',
    slug: 'tally-prime-with-gst',
    name: 'Tally Prime with GST',
    category: 'computer-courses',
    programType: 'coaching',
    duration: '3 Months',
    eligibility: 'Class 12th / Commerce / Graduates',
    shortDesc: 'Job-oriented computerized accounting, inventory, voucher entry, and GST billing in Tally Prime.',
    description:
      'Comprehensive practical training in Tally Prime covering company creation, ledger & voucher management, inventory control, GST returns, TDS basics, and financial reporting.',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80',
    subjects: ['Accounting Basics', 'Tally Prime Ledgers & Vouchers', 'Inventory & Billing', 'GST & Tax Reports'],
    highlights: [
      'Practical accounting workflows',
      'GST invoicing and return preparation',
      'Ideal for commerce students and job seekers',
    ],
    guidanceNote: COACHING_NOTE,
  },
  {
    id: 'computer-ccc-olevel',
    slug: 'ccc-and-digital-literacy',
    name: 'CCC (Course on Computer Concepts)',
    category: 'computer-courses',
    programType: 'coaching',
    duration: '3 Months',
    eligibility: '10th / 12th / Govt. Job Aspirants',
    shortDesc: 'Structured preparation for NIELIT CCC certification and government exam computer proficiency.',
    description:
      'Focused classroom and lab coaching aligned with the NIELIT CCC syllabus, including LibreOffice/MS Office, digital financial tools, networking basics, and mock test practice.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
    subjects: ['IT Fundamentals', 'Word & Spreadsheet', 'Digital Financial Services', 'Cyber Hygiene & Mock Tests'],
    highlights: [
      'Aligned with NIELIT CCC exam pattern',
      'Regular MCQ & practical mock tests',
      'Suitable for competitive & govt. exam aspirants',
    ],
    guidanceNote: COACHING_NOTE,
  },
]
