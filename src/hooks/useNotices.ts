import { useEffect, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import type { Notice } from '../lib/types'

let cache: Notice[] | null = null
let pending: Promise<Notice[]> | null = null

export function invalidateNoticesCache(): void {
  cache = null
  pending = null
}

function loadNotices(): Promise<Notice[]> {
  if (cache) return Promise.resolve(cache)
  if (!pending) {
    pending = (async () => {
      if (!isFirebaseConfigured) return []
      try {
        const snap = await getDocs(collection(db, 'notices'))
        const list: Notice[] = []
        snap.forEach((d) => {
          const item = { id: d.id, ...d.data() } as Notice
          if (item.active !== false) {
            list.push(item)
          }
        })
        cache = list
      } catch (err) {
        console.warn('Could not fetch Firestore notices:', err)
        cache = []
      }
      return cache
    })()
  }
  return pending
}

export function useNotices() {
  const [notices, setNotices] = useState<Notice[]>(cache ?? [])
  const [loading, setLoading] = useState<boolean>(cache === null && isFirebaseConfigured)

  useEffect(() => {
    let alive = true
    loadNotices().then((loaded) => {
      if (alive) {
        setNotices(loaded)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  return { notices, loading }
}
