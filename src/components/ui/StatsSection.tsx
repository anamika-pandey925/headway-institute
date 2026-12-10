import { useState, useEffect, useRef } from 'react'

interface StatCounterProps {
  end: number
  suffix?: string
  prefix?: string
  duration?: number
}

export function StatCounter({ end, suffix = '', prefix = '', duration = 2000 }: StatCounterProps) {
  const [count, setCount] = useState(0)
  const [started, setStarted] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStarted(true) },
      { threshold: 0.3 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!started) return
    const step = end / (duration / 16)
    let current = 0
    const timer = setInterval(() => {
      current += step
      if (current >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(Math.floor(current))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [started, end, duration])

  return (
    <span ref={ref}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  )
}

interface StatItem {
  value: number
  suffix?: string
  prefix?: string
  label: string
  icon: string
}

interface StatsSectionProps {
  stats: StatItem[]
  bg?: 'white' | 'navy' | 'blue'
}

export default function StatsSection({ stats, bg = 'navy' }: StatsSectionProps) {
  const bgClass = bg === 'navy' ? 'bg-[#101D3A]' : bg === 'blue' ? 'bg-[#2457D6]' : 'bg-white'
  const textClass = bg === 'white' ? 'text-[#101D3A]' : 'text-white'
  const subTextClass = bg === 'white' ? 'text-gray-500' : 'text-blue-200'

  return (
    <section className={`${bgClass} py-16`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl mb-2">{stat.icon}</div>
              <div className={`text-3xl md:text-4xl font-black ${textClass} font-['Poppins'] mb-1`}>
                <StatCounter end={stat.value} suffix={stat.suffix} prefix={stat.prefix} />
              </div>
              <div className={`text-sm font-medium ${subTextClass}`}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
