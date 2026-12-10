import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Home, Search } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Page Not Found | Headway Institute</title>
      </Helmet>
      <div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center px-4">
        <div className="text-center max-w-lg">
          <div className="text-9xl font-black text-[#2457D6] font-['Poppins'] mb-4 opacity-20">404</div>
          <div className="relative -mt-16">
            <div className="text-6xl mb-6">🔍</div>
            <h1 className="text-3xl font-black text-[#101D3A] font-['Poppins'] mb-3">Page Not Found</h1>
            <p className="text-gray-500 text-base mb-8 leading-relaxed">
              Oops! The page you're looking for doesn't exist or has been moved. Let's get you back on track.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/" className="btn btn-primary gap-2">
                <Home size={18} /> Go Home
              </Link>
              <Link to="/courses" className="btn bg-gray-100 text-gray-700 hover:bg-gray-200 gap-2">
                <Search size={18} /> Browse Courses
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
