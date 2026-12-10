import { useState } from 'react'
import { Share2, X } from 'lucide-react'
import SocialLinks from '../ui/SocialLinks'

export default function FloatingSocials() {
  const [openMobile, setOpenMobile] = useState(false)

  return (
    <>
      {/* Desktop Left Floating Social Dock (only when viewport exceeds max-w-7xl) */}
      <div className="hidden 2xl:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 flex-col gap-2 bg-white/90 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-gray-200/80">
        <SocialLinks variant="colored" size="sm" orientation="col" />
      </div>

      {/* Mobile / Tablet / Laptop Compact Floating Social Toggle (Bottom-Left) */}
      <div className="2xl:hidden fixed bottom-6 left-4 z-40 flex flex-col items-start gap-2">
        {openMobile && (
          <div className="bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-gray-200">
            <SocialLinks variant="colored" size="sm" orientation="col" />
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpenMobile(!openMobile)}
          aria-label="Toggle social media links"
          className="w-12 h-12 rounded-full bg-[#0B1736] text-white shadow-lg flex items-center justify-center hover:bg-[#1E4FD6] transition-colors border border-white/20"
        >
          {openMobile ? <X size={20} /> : <Share2 size={20} />}
        </button>
      </div>
    </>
  )
}
