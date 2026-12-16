import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  LayoutDashboard,
  Users,
  Mail,
  BookOpen,
  Image,
  MessageSquareQuote,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
  Shield,
  Menu,
  X,
  Sun,
  Moon,
  FileText,
  GraduationCap,
} from 'lucide-react'
import { useState, useEffect } from 'react'

const NAV_ITEMS = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Admission Enquiries', to: '/admin/enquiries', icon: Users },
  { label: 'Contact Messages', to: '/admin/messages', icon: Mail },
  { label: 'Course Management', to: '/admin/courses', icon: BookOpen },
  { label: 'Gallery Management', to: '/admin/gallery', icon: Image },
  { label: 'Study Notes & Videos', to: '/admin/study-materials', icon: FileText },
  { label: 'Student Accounts', to: '/admin/students', icon: GraduationCap },
  { label: 'Testimonials', to: '/admin/testimonials', icon: MessageSquareQuote },
  { label: 'Notices & Alerts', to: '/admin/notices', icon: Bell },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
  { label: 'Website Settings', to: '/admin/settings', icon: Settings },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('headway_admin_theme') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('headway_admin_theme', darkMode ? 'dark' : 'light')
    } catch {
      // ignore storage errors
    }
  }, [darkMode])

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/admin/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F4F7FC] dark:bg-slate-950 text-[#0B1736] dark:text-slate-100 flex flex-col md:flex-row transition-colors duration-200">
        {/* Mobile Header */}
        <div className="md:hidden bg-[#0B1736] text-white p-4 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-2.5">
            <Shield size={20} className="text-amber-400" />
            <span className="font-bold text-sm tracking-wide font-['Poppins']">HEADWAY ADMIN</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Toggle dark mode"
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle admin menu"
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-[#0B1736] text-white flex flex-col z-40 transition-transform duration-300 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
        >
          <div className="p-5 border-b border-white/10 flex items-center gap-3">
            <img
              src="/logo.jpeg"
              alt="Headway Institute"
              className="w-10 h-10 rounded-full object-cover bg-white ring-2 ring-amber-400"
            />
            <div>
              <div className="font-bold text-sm tracking-wide font-['Poppins']">HEADWAY</div>
              <div className="text-[10px] text-amber-300 tracking-wider font-semibold">ADMIN PORTAL</div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Admin Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#1E4FD6] text-white shadow-md'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-2">
            <div className="px-3 py-2 bg-white/5 rounded-xl">
              <div className="text-[11px] text-gray-400 font-medium">Signed in as</div>
              <div className="text-xs text-white font-medium truncate">{user?.email || 'Administrator'}</div>
            </div>

            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-gray-300 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            >
              <span>Open Live Website</span>
              <ExternalLink size={13} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="hidden md:flex bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 h-16 items-center justify-between px-8 sticky top-0 z-30 transition-colors">
            <h1 className="text-lg font-bold text-[#0B1736] dark:text-white font-['Poppins']">
              Headway Institute Management System
            </h1>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label="Toggle light or dark mode"
                className="p-2 rounded-lg text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {darkMode ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
              </button>
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4FD6] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-3 py-1.5 rounded-lg transition-colors"
              >
                <span>View Website</span>
                <ExternalLink size={13} />
              </Link>
              <div className="h-6 w-px bg-gray-200 dark:bg-slate-700" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#0B1736] dark:bg-[#1E4FD6] text-white flex items-center justify-center text-xs font-bold">
                  {user?.email?.charAt(0).toUpperCase() || 'A'}
                </div>
                <span className="text-xs font-medium text-gray-700 dark:text-slate-300">{user?.email}</span>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
