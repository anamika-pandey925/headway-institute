import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function StudentProtectedRoute() {
  const { user, isStudent, isAdmin, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FC]">
        <div className="text-center">
          <div className="spinner mx-auto mb-3" />
          <p className="text-sm text-gray-500">Verifying student access...</p>
        </div>
      </div>
    )
  }

  if (!user || (!isStudent && !isAdmin)) {
    return <Navigate to="/student/login" replace />
  }

  return <Outlet />
}
