import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { COURSES as DEFAULT_COURSES } from '../lib/courses'
import type { Course } from '../lib/types'

let cache: Course[] | null = null
let pending: Promise<Course[]> | null = null

export function invalidateCoursesCache(): void {
  cache = null
  pending = null
}

function loadCourses(): Promise<Course[]> {
  if (cache) return Promise.resolve(cache)
  if (!pending) {
    pending = (async () => {
      if (!isFirebaseConfigured) return DEFAULT_COURSES
      try {
        const snap = await getDocs(collection(db, 'courses'))
        if (!snap.empty) {
          const loaded: Course[] = []
          snap.forEach((docSnap) => {
            loaded.push({ id: docSnap.id, ...docSnap.data() } as Course)
          })
          cache = loaded
        } else {
          cache = DEFAULT_COURSES
        }
      } catch (err) {
        console.warn('Could not fetch Firestore courses, using local catalogue:', err)
        cache = DEFAULT_COURSES
      }
      return cache
    })()
  }
  return pending
}

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>(cache ?? DEFAULT_COURSES)
  const [loading, setLoading] = useState<boolean>(cache === null && isFirebaseConfigured)

  useEffect(() => {
    let alive = true
    loadCourses().then((loaded) => {
      if (alive) {
        setCourses(loaded)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const publishedCourses = useMemo(
    () => courses.filter((c) => c.published !== false),
    [courses]
  )

  return { courses, publishedCourses, loading }
}
