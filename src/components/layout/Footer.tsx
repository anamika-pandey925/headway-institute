import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock, ExternalLink, Lock } from 'lucide-react'
import { useBrand } from '../../hooks/useBrand'
import { COURSE_CATEGORIES } from '../../lib/courses'
import Logo from '../ui/Logo'
import SocialLinks from '../ui/SocialLinks'

const QUICK_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about' },
  { label: 'All Courses', path: '/courses' },
  { label: 'Admissions', path: '/admissions' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Student Feedback', path: '/testimonials' },
  { label: 'Contact Us', path: '/contact' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
]

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  const BRAND = useBrand()

  return (
    <footer className="bg-[#0B1736] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div>
            <div className="mb-4">
              <Logo variant="light" size="md" />
            </div>
            <p className="text-amber-300 text-xs font-bold tracking-wide uppercase mb-2">
              {BRAND.brandMessage}
            </p>
            <p className="text-gray-300 text-sm leading-relaxed mb-5">
              {BRAND.fullName}, Bahadurgarh — guiding students across school coaching, NIOS, diploma, graduation, pharmacy, paramedical, engineering, management, and education programs.
            </p>
            <SocialLinks variant="light" size="md" />
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-bold text-base mb-5 font-['Poppins']">Quick Links</h3>
            <ul className="space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    className="text-gray-300 text-sm hover:text-amber-300 transition-colors flex items-center gap-1.5"
                  >
                    <span className="text-[#1E4FD6] text-xs font-bold">›</span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Course Categories */}
          <div>
            <h3 className="text-white font-bold text-base mb-5 font-['Poppins']">Course Categories</h3>
            <ul className="space-y-2.5">
              {COURSE_CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/courses?category=${cat.id}`}
                    className="text-gray-300 text-sm hover:text-amber-300 transition-colors flex items-center gap-1.5"
                  >
                    <span className="text-[#1E4FD6] text-xs font-bold">›</span>
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-white font-bold text-base mb-5 font-['Poppins']">Contact Us</h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <MapPin size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm leading-relaxed">
                  {BRAND.address.line1}<br />
                  {BRAND.address.line2}<br />
                  {BRAND.address.line3}
                </p>
              </div>
              <div className="flex gap-3 items-start">
                <Phone size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="flex flex-col gap-1">
                  <a href={`tel:${BRAND.phone}`} className="text-gray-300 text-sm hover:text-amber-300 transition-colors">
                    {BRAND.phone}
                  </a>
                  <a href={`tel:${BRAND.secondaryPhone}`} className="text-gray-300 text-sm hover:text-amber-300 transition-colors">
                    {BRAND.secondaryPhone}
                  </a>
                </div>
              </div>
              <div className="flex gap-3 items-center">
                <Mail size={16} className="text-amber-400 flex-shrink-0" />
                <a
                  href={BRAND.social.email}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-300 text-sm hover:text-amber-300 transition-colors break-all"
                >
                  {BRAND.email}
                </a>
              </div>
              <div className="flex gap-3 items-start">
                <Clock size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm">{BRAND.hours}</p>
              </div>
              <a
                href={BRAND.mapSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-amber-300 hover:text-amber-200 font-semibold transition-colors"
              >
                <ExternalLink size={14} /> View on Google Maps
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-20 lg:pb-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-gray-400 text-xs text-center sm:text-left lg:pl-16 2xl:pl-0">
            © {CURRENT_YEAR} {BRAND.name}, Model Town, Bahadurgarh – 124507 (Haryana). All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs lg:pr-20 2xl:pr-0">
            <Link to="/privacy-policy" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</Link>
            <Link to="/faq" className="text-gray-400 hover:text-white transition-colors">FAQ</Link>
            <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">Contact</Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 transition-colors"
            >
              <Lock size={11} aria-hidden="true" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
