import {
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ToastContext, type ToastOptions, type ToastTone } from './toastContext'

const toneClasses: Record<ToastTone, string> = {
  info: 'border-line bg-surface text-ink',
  success: 'border-success bg-success-bg text-success-text',
  error: 'border-danger bg-danger-bg text-danger-text',
}

/**
 * Toast provider. Toasts render in an aria-live="polite" region so screen
 * readers announce them; each toast has a keyboard-reachable dismiss
 * button and auto-dismisses after 5 seconds by default.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<
    Array<{ id: number; message: string; tone: ToastTone }>
  >([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = nextId.current
      nextId.current += 1
      const tone = options.tone ?? 'info'
      setToasts((prev) => [...prev, { id, message, tone }])
      const duration = options.duration ?? 5000
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration)
      }
      return id
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm font-medium shadow-[var(--shadow-pop)] ${toneClasses[item.tone]}`}
          >
            <span>{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label={`Dismiss notification: ${item.message}`}
              className="shrink-0 rounded-sm px-1 font-bold hover:opacity-70"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
