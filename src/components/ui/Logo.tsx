import { useBrand } from '../../hooks/useBrand'

interface LogoProps {
  className?: string
  variant?: 'light' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

export default function Logo({
  className = '',
  variant = 'dark',
  size = 'md',
  showTagline = true,
}: LogoProps) {
  const BRAND = useBrand()
  const isLight = variant === 'light'

  const imgSizes = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-14 h-14',
  }

  const titleSizes = {
    sm: 'text-sm',
    md: 'text-base sm:text-lg',
    lg: 'text-xl',
  }

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        className={`${imgSizes[size]} rounded-full overflow-hidden bg-white shadow-sm ring-2 ${
          isLight ? 'ring-white/25' : 'ring-[#0B1736]/15'
        } flex-shrink-0`}
      >
        <img
          src="/logo.jpeg"
          alt="Headway Institute Official Logo"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="flex flex-col">
        <span
          className={`font-black uppercase leading-none tracking-tight font-['Poppins'] ${
            isLight ? 'text-white' : 'text-[#0B1736]'
          } ${titleSizes[size]}`}
        >
          {BRAND.name}
        </span>
        {showTagline && (
          <span
            className={`text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase mt-1 ${
              isLight ? 'text-amber-300' : 'text-[#1E4FD6]'
            }`}
          >
            {BRAND.tagline}
          </span>
        )}
      </div>
    </div>
  )
}
