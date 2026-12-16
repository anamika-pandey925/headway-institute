import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Menu, X, ChevronDown, Phone, Sparkles } from 'lucide-react'
import { useBrand } from '../../hooks/useBrand'
import { COURSE_CATEGORIES } from '../../lib/courses'
import Logo from '../ui/Logo'
import SocialLinks from '../ui/SocialLinks'

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  {
    label: 'Courses',
    path: '/courses',
    isCourses: true,
  },
  { label: 'Admissions', path: '/admissions' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Student Portal', path: '/student/login' },
  { label: 'Contact', path: '/contact' },
]

export default function Navbar() {
  const BRAND = useBrand()
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const [mobileCoursesOpen, setMobileCoursesOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const isOpen = openMenuPath === location.pathname

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  return (
    <>
      {/* Top Announcement & Social Utility Bar */}
      <div className="bg-[#0B1736] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 bg-amber-500 text-[#0B1736] font-extrabold px-2.5 py-0.5 rounded-full text-[11px] tracking-wide">
              <Sparkles size={11} /> {BRAND.admissionsBanner}
            </span>
            <span className="hidden md:inline text-blue-100/90 font-medium">
              {BRAND.brandMessage}
            </span>
            <Link
              to="/admissions"
              className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-semibold ml-1"
            >
              Enquire Now →
            </Link>
          </div>

          <div className="hidden sm:flex items-center gap-4">
            <div className="flex items-center gap-3 text-blue-100">
              <a href={`tel:${BRAND.phone}`} className="hover:text-amber-300 transition-colors flex items-center gap-1">
                <Phone size={12} /> {BRAND.phone}
              </a>
              <span className="text-white/25">|</span>
              <a href={`tel:${BRAND.secondaryPhone}`} className="hover:text-amber-300 transition-colors hidden lg:inline">
                {BRAND.secondaryPhone}
              </a>
            </div>
            <SocialLinks variant="light" size="sm" />
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? 'bg-white/95 backdrop-blur-md shadow-lg' : 'bg-white border-b border-gray-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex-shrink-0" aria-label="Headway Institute Home">
              <Logo size="md" />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
              {NAV_LINKS.map((link) =>
                link.isCourses ? (
                  <div key={link.label} className="relative group">
                    <Link
                      to="/courses"
                      className={`flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-semibold transition-colors hover:bg-blue-50 hover:text-[#1E4FD6] ${
                        isActive(link.path) ? 'text-[#1E4FD6] bg-blue-50' : 'text-gray-700'
                      }`}
                    >
                      {link.label}
                      <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-200" />
                    </Link>
                    <div className="absolute top-full left-0 mt-1 w-72 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 max-h-[75vh] overflow-y-auto">
                      <Link
                        to="/courses"
                        className="block px-3.5 py-2.5 text-sm font-bold text-[#0B1736] hover:bg-blue-50 hover:text-[#1E4FD6] rounded-xl border-b border-gray-100 mb-1"
                      >
                        All Courses Directory
                      </Link>
                      {COURSE_CATEGORIES.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/courses?category=${cat.id}`}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-[#1E4FD6] rounded-xl transition-colors"
                        >
                          <span>{cat.icon}</span>
                          <span className="truncate">{cat.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Link
                    key={link.label}
                    to={link.path}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors hover:bg-blue-50 hover:text-[#1E4FD6] ${
                      isActive(link.path) ? 'text-[#1E4FD6] bg-blue-50' : 'text-gray-700'
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              )}
            </nav>

            {/* Desktop CTA */}
            <div className="hidden lg:flex items-center gap-3">
              <a
                href={`tel:${BRAND.phone}`}
                className="flex items-center gap-1.5 text-sm text-gray-700 hover:text-[#1E4FD6] font-semibold transition-colors"
              >
                <Phone size={15} className="text-[#1E4FD6]" />
                <span>{BRAND.phone}</span>
              </a>
              <Link to="/admissions" className="btn btn-primary text-sm px-5 py-2.5 rounded-xl">
                Admission Enquiry
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setOpenMenuPath(isOpen ? null : location.pathname)}
              className="lg:hidden p-2 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {isOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 py-4 space-y-1.5">
              {NAV_LINKS.map((link) =>
                link.isCourses ? (
                  <div key={link.label} className="rounded-xl bg-gray-50/70">
                    <button
                      type="button"
                      onClick={() => setMobileCoursesOpen(!mobileCoursesOpen)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-semibold text-gray-800"
                    >
                      <span>Courses</span>
                      <ChevronDown
                        size={16}
                        className={`transition-transform ${mobileCoursesOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {mobileCoursesOpen && (
                      <div className="px-2 pb-2 space-y-1">
                        <Link
                          to="/courses"
                          className="block px-3 py-2 text-xs font-bold text-[#1E4FD6] bg-blue-50 rounded-lg"
                        >
                          View All Courses
                        </Link>
                        {COURSE_CATEGORIES.map((cat) => (
                          <Link
                            key={cat.id}
                            to={`/courses?category=${cat.id}`}
                            className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:text-[#1E4FD6] rounded-lg"
                          >
                            <span>{cat.icon}</span>
                            <span>{cat.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    key={link.label}
                    to={link.path}
                    className={`block px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
                      isActive(link.path)
                        ? 'text-[#1E4FD6] bg-blue-50'
                        : 'text-gray-700 hover:text-[#1E4FD6] hover:bg-blue-50'
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              )}

              <div className="pt-3 mt-3 border-t border-gray-100 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${BRAND.phone}`}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-gray-100 rounded-xl text-xs font-semibold text-gray-800"
                  >
                    <Phone size={13} className="text-[#1E4FD6]" /> {BRAND.phone}
                  </a>
                  <a
                    href={`tel:${BRAND.secondaryPhone}`}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-gray-100 rounded-xl text-xs font-semibold text-gray-800"
                  >
                    <Phone size={13} className="text-[#1E4FD6]" /> {BRAND.secondaryPhone}
                  </a>
                </div>

                <Link to="/admissions" className="btn btn-primary text-sm w-full justify-center">
                  Admission Enquiry
                </Link>

                <div className="pt-2 flex flex-col items-center gap-2">
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Connect With Us
                  </span>
                  <SocialLinks variant="dark" size="sm" />
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  )
}
