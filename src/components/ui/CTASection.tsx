import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

interface CTASectionProps {
  title?: string
  subtitle?: string
  primaryBtn?: { label: string; to: string }
  secondaryBtn?: { label: string; to: string }
  bg?: 'gradient' | 'navy' | 'orange'
}

export default function CTASection({
  title = 'Your Future Starts Here!',
  subtitle = 'Take the first step towards your academic and professional goals. Enroll today and unlock your potential.',
  primaryBtn = { label: 'Apply Now', to: '/admissions' },
  secondaryBtn,
  bg = 'gradient',
}: CTASectionProps) {
  const bgStyle =
    bg === 'gradient'
      ? 'bg-gradient-to-br from-[#101D3A] via-[#1a2d5a] to-[#2457D6]'
      : bg === 'orange'
      ? 'bg-gradient-to-br from-[#FF9B35] to-[#e8831a]'
      : 'bg-[#101D3A]'

  return (
    <section className={`${bgStyle} py-20 relative overflow-hidden`}>
      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-white mb-4 font-['Poppins'] leading-tight">
          {title}
        </h2>
        <p className="text-blue-200 text-lg mb-8 leading-relaxed max-w-2xl mx-auto">
          {subtitle}
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link to={primaryBtn.to} className="btn btn-accent text-base px-8 py-3.5">
            {primaryBtn.label} <ArrowRight size={18} />
          </Link>
          {secondaryBtn && (
            <Link to={secondaryBtn.to} className="btn btn-outline text-base px-8 py-3.5">
              {secondaryBtn.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
