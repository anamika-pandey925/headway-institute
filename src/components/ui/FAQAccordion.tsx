import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface FAQItem {
  question: string
  answer: string
}

interface FAQAccordionProps {
  items: FAQItem[]
}

export default function FAQAccordion({ items }: FAQAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div
          key={i}
          className="border border-gray-200 rounded-xl overflow-hidden transition-all duration-200"
          style={{ boxShadow: openIndex === i ? '0 4px 20px rgba(16,29,58,0.08)' : 'none' }}
        >
          <button
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="w-full flex items-center justify-between gap-4 p-5 text-left bg-white hover:bg-gray-50 transition-colors"
          >
            <span className="font-semibold text-[#101D3A] text-sm sm:text-base font-['Poppins'] leading-snug">
              {item.question}
            </span>
            <ChevronDown
              size={20}
              className={`text-[#2457D6] flex-shrink-0 transition-transform duration-300 ${openIndex === i ? 'rotate-180' : ''}`}
            />
          </button>
          {openIndex === i && (
            <div className="px-5 pb-5 bg-white border-t border-gray-100">
              <p className="text-gray-600 text-sm leading-relaxed pt-3">
                {item.answer}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
