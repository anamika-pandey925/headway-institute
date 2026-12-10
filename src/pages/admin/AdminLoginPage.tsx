import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { isFirebaseConfigured, missingFirebaseEnvKeys } from '../../lib/firebase'
import { Helmet } from 'react-helmet-async'
import {
  Lock,
  Mail,
  AlertCircle,
  ArrowLeft,
  Loader,
  Shield,
  AlertTriangle,
  Eye,
  EyeOff,
  CheckCircle,
} from 'lucide-react'
import { BRAND } from '../../lib/constants'
import Logo from '../../components/ui/Logo'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const { user, isAdmin, authError, login, resetPassword, clearAuthError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectPath = (() => {
    const from = (location.state as { from?: string } | null)?.from
    return from && from.startsWith('/admin/') && from !== '/admin/login' ? from : '/admin/dashboard'
  })()

  useEffect(() => {
    if (user && isAdmin) {
      navigate(redirectPath, { replace: true })
    }
  }, [user, isAdmin, navigate, redirectPath])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    clearAuthError()

    if (!isFirebaseConfigured) {
      setError('Firebase environment variables are not configured. Set VITE_FIREBASE_* keys in .env.local or Vercel before signing in.')
      return
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your admin email address.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'forgot') {
        await resetPassword(trimmedEmail)
        setSuccessMsg(
          `Password reset link sent to ${trimmedEmail}. Please check your inbox (and spam folder) to reset your password.`
        )
      } else {
        await login(trimmedEmail, password)
        navigate(redirectPath, { replace: true })
      }
    } catch (err: unknown) {
      console.error('Auth error:', err)
      const firebaseErr = err as { code?: string; message?: string }
      if (firebaseErr.code === 'auth/unauthorized-admin') {
        setError(
          firebaseErr.message ||
            'Access denied. Only explicitly authorized administrator accounts can sign in.'
        )
      } else if (
        firebaseErr.code === 'auth/user-not-found' ||
        firebaseErr.code === 'auth/wrong-password' ||
        firebaseErr.code === 'auth/invalid-credential'
      ) {
        setError('Invalid email or password. Please check your credentials.')
      } else if (firebaseErr.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.')
      } else if (firebaseErr.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.')
      } else {
        setError(firebaseErr.message || 'Authentication failed. Verify Firebase Authentication configuration.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Helmet>
        <title>Admin Portal Login | {BRAND.name}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="min-h-screen bg-[#F4F7FC] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#1E4FD6] mb-6">
            <ArrowLeft size={16} /> Return to {BRAND.name} Website
          </Link>
          <div className="flex justify-center mb-4">
            <Logo size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0B1736] font-['Poppins'] flex items-center justify-center gap-2">
            <Shield size={22} className="text-[#1E4FD6]" />{' '}
            {mode === 'login' ? 'Admin Portal Login' : 'Reset Admin Password'}
          </h1>
          <p className="mt-1 text-xs text-gray-600">
            Authorized staff access only · {BRAND.fullName}
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
          <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-gray-100 sm:px-10">
            {!isFirebaseConfigured && (
              <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <AlertTriangle size={18} className="text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Firebase Setup Required:</strong> Create <code className="font-mono bg-amber-100 px-1 rounded">headway-website/.env.local</code> with your Firebase Web App config and enable Email/Password Authentication in Firebase Console.
                  {missingFirebaseEnvKeys.length > 0 && (
                    <div className="mt-1.5 text-[11px] font-mono text-amber-800">
                      Missing: {missingFirebaseEnvKeys.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {(error || authError) && (
              <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-red-700 leading-relaxed">{error || authError}</div>
              </div>
            )}

            {successMsg && (
              <div className="mb-5 p-4 rounded-xl bg-green-50 border border-green-200 flex items-start gap-3">
                <CheckCircle size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-green-800 leading-relaxed">{successMsg}</div>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="admin-email" className="block text-sm font-medium text-gray-700 mb-1">
                  Admin Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Mail size={18} />
                  </div>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field !pl-10"
                    placeholder="admin@headwayinstitute.in"
                  />
                </div>
              </div>

              {mode === 'login' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="admin-password" className="block text-sm font-medium text-gray-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot')
                        setError('')
                        setSuccessMsg('')
                      }}
                      className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock size={18} />
                    </div>
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field !pl-10 !pr-10"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full justify-center py-3 text-sm font-semibold rounded-xl disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader size={18} className="animate-spin" />{' '}
                    {mode === 'login' ? 'Signing in...' : 'Sending reset link...'}
                  </>
                ) : mode === 'login' ? (
                  'Sign In to Dashboard'
                ) : (
                  'Send Password Reset Email'
                )}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                    setSuccessMsg('')
                  }}
                  className="w-full text-center text-xs font-semibold text-gray-600 hover:text-[#1E4FD6] pt-1"
                >
                  Back to Sign In
                </button>
              )}
            </form>

            <p className="mt-6 pt-4 border-t border-gray-100 text-[11px] text-center text-gray-400">
              Public registration is disabled. Admin accounts are managed in Firebase Console.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
