import { useState, useEffect, useCallback } from 'react'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import { X, ZoomIn, ChevronLeft, ChevronRight, Camera } from 'lucide-react'
import { collection, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { ACTUAL_GALLERY_IMAGES } from '../lib/gallery'
import type { GalleryImage } from '../lib/types'

type FilterCategory = 'all' | GalleryImage['category']

const FILTERS: { label: string; value: FilterCategory }[] = [
  { label: 'All Photos', value: 'all' },
  { label: 'Student Sessions', value: 'students' },
  { label: 'Classrooms', value: 'classroom' },
  { label: 'Counselling Desk', value: 'counselling' },
  { label: 'Campus & Facilities', value: 'campus' },
  { label: 'Institute & Brochures', value: 'brochures' },
]

export default function GalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>(ACTUAL_GALLERY_IMAGES)
  const [filter, setFilter] = useState<FilterCategory>('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  useEffect(() => {
    async function loadFirestoreGallery() {
      if (!isFirebaseConfigured) return
      try {
        const snap = await getDocs(collection(db, 'gallery'))
        if (!snap.empty) {
          const uploaded: GalleryImage[] = []
          snap.forEach((d) => uploaded.push({ id: d.id, ...d.data() } as GalleryImage))
          setImages([...uploaded, ...ACTUAL_GALLERY_IMAGES])
        }
      } catch (err) {
        console.warn('Could not load gallery from Firestore:', err)
      }
    }
    loadFirestoreGallery()
  }, [])

  const filtered =
    filter === 'all'
      ? images
      : filter === 'brochures'
      ? images.filter((g) => g.category === 'brochures' || g.category === 'institute')
      : images.filter((g) => g.category === filter)

  const handlePrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + filtered.length) % filtered.length
    )
  }, [filtered.length])

  const handleNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % filtered.length
    )
  }, [filtered.length])

  useEffect(() => {
    if (lightboxIndex === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowLeft') handlePrev()
      if (e.key === 'ArrowRight') handleNext()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex, handlePrev, handleNext])

  const activeItem = lightboxIndex !== null ? filtered[lightboxIndex] : null

  return (
    <>
      <Helmet>
        <title>Photo Gallery | Headway Institute, Model Town, Bahadurgarh</title>
        <meta
          name="description"
          content="Explore real photographs of Headway Institute in Model Town, Bahadurgarh — AC classrooms, student study sessions, computer workstation, counselling desk, and campus entrance."
        />
        <link rel="canonical" href="https://headwayinstitute.in/gallery" />
      </Helmet>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B1736] to-[#1E4FD6] py-16 text-center text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium mb-4">
            <Camera size={14} className="text-amber-300" /> Authentic Campus Photographs
          </div>
          <h1 className="text-4xl md:text-5xl font-black font-['Poppins'] mb-4">
            Institute <span className="text-amber-400">Gallery</span>
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-2xl mx-auto">
            Real glimpses inside Headway Institute, Model Town, Bahadurgarh — classrooms, student study sessions, computer workstation, and counselling desk.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white border-b border-gray-200 py-4 sticky top-16 md:top-20 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2 justify-center">
            {FILTERS.map((f) => {
              const count =
                f.value === 'all'
                  ? images.length
                  : f.value === 'brochures'
                  ? images.filter((g) => g.category === 'brochures' || g.category === 'institute').length
                  : images.filter((g) => g.category === f.value).length
              if (count === 0 && f.value !== 'all') return null
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    setFilter(f.value)
                    setLightboxIndex(null)
                  }}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    filter === f.value
                      ? 'bg-[#0B1736] text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {f.label} <span className="ml-1 opacity-75">({count})</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="section-padding bg-[#F4F7FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item, i) => {
              const isGraphic = item.category === 'brochures' || item.category === 'institute'
              return (
                <motion.button
                  key={item.id || i}
                  type="button"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: Math.min(i * 0.03, 0.25) }}
                  onClick={() => setLightboxIndex(i)}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm hover:shadow-xl transition-all group text-left flex flex-col"
                >
                  <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden flex items-center justify-center">
                    <img
                      src={item.url}
                      alt={item.caption}
                      className={`w-full h-full transition-transform duration-500 group-hover:scale-105 ${
                        isGraphic ? 'object-contain p-2 bg-white' : 'object-cover object-center'
                      }`}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-[#0B1736]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 bg-white text-[#0B1736] px-4 py-2 rounded-xl text-xs font-bold shadow-lg">
                        <ZoomIn size={14} /> Preview Photo
                      </span>
                    </div>
                  </div>
                  <div className="p-4 border-t border-gray-100 flex-1 flex flex-col justify-between w-full">
                    <p className="text-[#0B1736] text-sm font-semibold line-clamp-2">{item.caption}</p>
                    <span className="text-[11px] text-[#1E4FD6] uppercase font-bold tracking-wider mt-2">
                      {item.category}
                    </span>
                  </div>
                </motion.button>
              )
            })}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
              <p className="text-gray-500 text-sm">No photographs found in this category.</p>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal with Prev/Next & Keyboard Navigation */}
      {activeItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Gallery Image Lightbox"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 z-10 text-white hover:text-amber-300 transition-colors bg-white/15 hover:bg-white/25 rounded-full p-2.5"
          >
            <X size={24} />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handlePrev()
                }}
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 z-10 text-white hover:text-amber-300 bg-white/15 hover:bg-white/25 rounded-full p-2.5 transition-colors"
              >
                <ChevronLeft size={26} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleNext()
                }}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 z-10 text-white hover:text-amber-300 bg-white/15 hover:bg-white/25 rounded-full p-2.5 transition-colors"
              >
                <ChevronRight size={26} />
              </button>
            </>
          )}

          <div onClick={(e) => e.stopPropagation()} className="max-w-5xl w-full text-center px-8">
            <img
              src={activeItem.url}
              alt={activeItem.caption}
              className="max-w-full max-h-[78vh] object-contain rounded-xl mx-auto shadow-2xl"
            />
            <div className="mt-4 flex flex-col items-center gap-1">
              <p className="text-white text-sm sm:text-base font-medium max-w-2xl">
                {activeItem.caption}
              </p>
              <span className="text-xs text-blue-200/80 uppercase tracking-wider font-semibold">
                {activeItem.category} · {lightboxIndex + 1} / {filtered.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
