import { Star } from 'lucide-react'
import type { Testimonial } from '../../lib/types'

interface TestimonialCardProps {
  testimonial: Testimonial
}

export default function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover h-full flex flex-col">
      {/* Stars */}
      <div className="flex gap-1 mb-4">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            size={16}
            className={i < testimonial.rating ? 'fill-[#FF9B35] text-[#FF9B35]' : 'fill-gray-200 text-gray-200'}
          />
        ))}
      </div>

      {/* Review */}
      <p className="text-gray-600 text-sm leading-relaxed mb-5 flex-1 italic">
        "{testimonial.review}"
      </p>

      {/* Author */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2457D6] to-[#101D3A] flex items-center justify-center text-white font-bold text-base flex-shrink-0">
          {testimonial.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="font-bold text-[#101D3A] text-sm font-['Poppins']">{testimonial.name}</div>
          <div className="text-[#2457D6] text-xs">{testimonial.course}</div>
          {testimonial.batch && (
            <div className="text-gray-400 text-xs">{testimonial.batch}</div>
          )}
        </div>
      </div>
    </div>
  )
}
