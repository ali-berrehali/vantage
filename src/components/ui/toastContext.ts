import { createContext } from 'react'

export type ToastTone = 'info' | 'success' | 'error'

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

export interface ToastOptions {
  tone?: ToastTone
  /** Milliseconds before the toast dismisses itself; 0 keeps it until closed. */
  duration?: number
}

export interface ToastContextValue {
  /** Show a toast; returns its id. */
  toast: (message: string, options?: ToastOptions) => number
  /** Dismiss a toast by id. */
  dismiss: (id: number) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
