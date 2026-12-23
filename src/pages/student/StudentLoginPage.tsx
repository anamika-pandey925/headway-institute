import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../../contexts/AuthContext'
import { Lock, Mail, Eye, EyeOff, GraduationCap, ArrowLeft } from 'lucide-react'

export default function StudentLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const { studentLogin, resetPassword, user, isStudent, isAdmin, authError, clearAuthError } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user && (isStudent || isAdmin)) {
      navigate('/student/dashboard', { replace: true })
    }
  }, [user, isStudent, isAdmin, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfoMessage('')
    clearAuthError()
    setLoading(true)
    try {
      await studentLogin(email.trim(), password)
      navigate('/student/dashboard', { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid student credentials.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    setError('')
    setInfoMessage('')
    if (!email.trim()) {
      setError('Enter your registered student email address first to receive a password reset link.')
      return
    }
    try {
      await resetPassword(email.trim())
      setInfoMessage('Password reset email sent. Check your inbox (and spam folder).')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send password reset email.'
      setError(msg)
    }
  }

  const displayError = error || authError

  return (
    <>
      <Helmet>
        <title>Student Portal Login | Headway Institute</title>
      </Helmet>
      <div className="min-h-screen bg-gradient-to-br from-[#0B1736] via-[#13295C] to-[#1E4FD6] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1E4FD6] mb-6"
          >
            <ArrowLeft size={14} /> Back to Website
          </Link>

          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1E4FD6] flex items-center justify-center mx-auto mb-3">
              <GraduationCap size={28} />
            </div>
            <h1 className="text-2xl font-black text-[#0B1736] font-['Poppins']">Student Portal</h1>
            <p className="text-xs text-gray-500 mt-1">
              Sign in with credentials issued by Headway Institute to access your Study Notes &amp; Lectures.
            </p>
          </div>

          {displayError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {displayError}
            </div>
          )}
          {infoMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="student-email" className="block text-xs font-bold text-gray-700 mb-1.5">
                Student Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="student-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="input-field !pl-10 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="student-password" className="block text-xs font-bold text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="student-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field !pl-10 !pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-semibold text-[#1E4FD6] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3 text-sm">
              {loading ? 'Signing in...' : 'Sign In to Student Portal'}
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-gray-100 text-[11px] text-center text-gray-500">
            Accounts are created exclusively by Headway Institute administration. Need access?{' '}
            <Link to="/contact" className="text-[#1E4FD6] font-semibold hover:underline">
              Contact the Institute
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  )
}
