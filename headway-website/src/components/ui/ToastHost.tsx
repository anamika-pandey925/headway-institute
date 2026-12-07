import { useEffect, useState } from 'react'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'
import { subscribeToasts, type ToastMessage } from '../../lib/toast'

const DURATION_MS = 5000

export default function ToastHost() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    const timers = new Map<number, number>()
    const unsubscribe = subscribeToasts((toast) => {
      setToasts((current) => [...current.slice(-3), toast])
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((t) => t.id !== toast.id))
        timers.delete(toast.id)
      }, DURATION_MS)
      timers.set(toast.id, timer)
    })
    return () => {
      unsubscribe()
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  const dismiss = (id: number) => setToasts((current) => current.filter((t) => t.id !== id))

  if (toasts.length === 0) return null

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md flex-col gap-2"
      aria-live="polite"
      role="status"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'bg-green-50 border-green-300 text-green-900'
            : toast.type === 'info'
            ? 'bg-blue-50 border-blue-300 text-blue-900'
            : 'bg-red-50 border-red-300 text-red-900'
        const Icon = toast.type === 'success' ? CheckCircle : toast.type === 'info' ? Info : AlertCircle
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium ${styles}`}
          >
            <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
