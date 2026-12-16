import { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Layout from './components/layout/Layout'
import ProtectedRoute from './components/admin/ProtectedRoute'
import ToastHost from './components/ui/ToastHost'

// Eager load HomePage for instant First Contentful Paint
import HomePage from './pages/HomePage'

// Lazy load secondary public pages & admin routes for optimal code splitting
const AboutPage = lazy(() => import('./pages/AboutPage'))
const CoursesPage = lazy(() => import('./pages/CoursesPage'))
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'))
const AdmissionsPage = lazy(() => import('./pages/AdmissionsPage'))
const GalleryPage = lazy(() => import('./pages/GalleryPage'))
const TestimonialsPage = lazy(() => import('./pages/TestimonialsPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const FAQPage = lazy(() => import('./pages/FAQPage'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

// Admin routes
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminAdmissions = lazy(() => import('./pages/admin/AdminAdmissions'))
const AdminContacts = lazy(() => import('./pages/admin/AdminContacts'))
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'))
const AdminGallery = lazy(() => import('./pages/admin/AdminGallery'))
const AdminTestimonials = lazy(() => import('./pages/admin/AdminTestimonials'))
const AdminNotices = lazy(() => import('./pages/admin/AdminNotices'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'))
const AdminStudyMaterials = lazy(() => import('./pages/admin/AdminStudyMaterials'))

// Student portal routes
const StudentProtectedRoute = lazy(() => import('./components/student/StudentProtectedRoute'))
const StudentLoginPage = lazy(() => import('./pages/student/StudentLoginPage'))
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="spinner" aria-label="Loading page" />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <ToastHost />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Website Routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="courses/:slug" element={<CourseDetailPage />} />
            <Route path="admissions" element={<AdmissionsPage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="testimonials" element={<TestimonialsPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
          </Route>

          {/* Student Portal Routes */}
          <Route path="/student/login" element={<StudentLoginPage />} />
          <Route path="/student" element={<StudentProtectedRoute />}>
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboardPage />} />
            <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
          </Route>

          {/* Admin Login */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="enquiries" element={<AdminAdmissions />} />
              <Route path="admissions" element={<Navigate to="/admin/enquiries" replace />} />
              <Route path="messages" element={<AdminContacts />} />
              <Route path="contacts" element={<Navigate to="/admin/messages" replace />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="study-materials" element={<AdminStudyMaterials />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="testimonials" element={<AdminTestimonials />} />
              <Route path="notices" element={<AdminNotices />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
