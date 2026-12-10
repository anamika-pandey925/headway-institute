import { Mail } from 'lucide-react'
import { useBrand } from '../../hooks/useBrand'

interface SocialLinksProps {
  variant?: 'light' | 'dark' | 'colored'
  size?: 'sm' | 'md'
  className?: string
  orientation?: 'row' | 'col'
}

export default function SocialLinks({
  variant = 'dark',
  size = 'md',
  className = '',
  orientation = 'row',
}: SocialLinksProps) {
  const BRAND = useBrand()
  const iconSize = size === 'sm' ? 15 : 18
  const btnSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'

  const baseClass =
    variant === 'light'
      ? 'bg-white/10 text-white hover:bg-[#F59E0B] hover:text-[#0B1736]'
      : variant === 'colored'
      ? 'bg-white text-[#0B1736] shadow-md border border-gray-100 hover:scale-110'
      : 'bg-gray-100 text-gray-700 hover:bg-[#1E4FD6] hover:text-white'

  const socials = [
    {
      name: 'Instagram',
      href: BRAND.social.instagram,
      hoverColor: 'hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 hover:text-white',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      ),
    },
    {
      name: 'Threads',
      href: BRAND.social.threads,
      hoverColor: 'hover:bg-black hover:text-white',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.781 3.63 2.695 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.182c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      href: BRAND.social.facebook,
      hoverColor: 'hover:bg-[#1877F2] hover:text-white',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      ),
    },
    {
      name: 'LinkedIn',
      href: BRAND.social.linkedin,
      hoverColor: 'hover:bg-[#0A66C2] hover:text-white',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      ),
    },
    {
      name: 'Email',
      href: BRAND.social.email,
      hoverColor: 'hover:bg-[#EA4335] hover:text-white',
      icon: <Mail size={iconSize} />,
    },
  ]

  return (
    <div className={`flex ${orientation === 'col' ? 'flex-col' : 'flex-row flex-wrap'} items-center gap-2 ${className}`}>
      {socials.map((item) => (
        <a
          key={item.name}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Headway Institute on ${item.name}`}
          title={item.name}
          className={`${btnSize} rounded-lg flex items-center justify-center transition-all duration-200 ${baseClass} ${
            variant === 'colored' ? item.hoverColor : ''
          }`}
        >
          {item.icon}
        </a>
      ))}
    </div>
  )
}
