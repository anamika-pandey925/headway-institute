// Tiny dependency-free toast notifications, used instead of window.alert().
export type ToastType = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: number
  message: string
  type: ToastType
}

type Listener = (toast: ToastMessage) => void

const listeners = new Set<Listener>()
let nextId = 1

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function showToast(message: string, type: ToastType = 'error'): void {
  const toast: ToastMessage = { id: nextId++, message, type }
  listeners.forEach((listener) => listener(toast))
}
