interface SectionHeaderProps {
  badge?: string
  title: string
  highlight?: string
  subtitle?: string
  centered?: boolean
  light?: boolean
}

export default function SectionHeader({
  badge,
  title,
  highlight,
  subtitle,
  centered = true,
  light = false,
}: SectionHeaderProps) {
  const titleColor = light ? 'text-white' : 'text-[#101D3A]'
  const subtitleColor = light ? 'text-blue-200' : 'text-gray-500'
  const badgeClass = light
    ? 'bg-white/10 text-white border-white/20'
    : 'bg-blue-50 text-[#2457D6] border-blue-100'

  return (
    <div className={`mb-12 ${centered ? 'text-center' : ''}`}>
      {badge && (
        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase border mb-4 ${badgeClass}`}>
          {badge}
        </div>
      )}
      <h2 className={`section-title ${titleColor}`}>
        {title}{' '}
        {highlight && (
          <span className="text-[#2457D6]">{highlight}</span>
        )}
      </h2>
      {subtitle && (
        <p className={`section-subtitle ${subtitleColor} ${centered ? 'mx-auto' : ''}`}>
          {subtitle}
        </p>
      )}
    </div>
  )
}
