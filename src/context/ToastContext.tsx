import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

export type ToastTone = 'ok' | 'warn' | 'err'

export interface ToastOptions {
  tone?: ToastTone
  actionLabel?: string
  onAction?: () => void
}

interface ToastData extends ToastOptions {
  id: number
  message: string
}

interface ToastContextValue {
  showToast: (message: string, options?: ToastOptions) => void
  hideToast: () => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_CLASS: Record<ToastTone, string> = {
  ok: 'border-line bg-cream text-brown',
  warn: 'border-[#dfc07a] bg-warn-tint text-warn',
  err: 'border-[#e4b4ae] bg-danger-tint text-[#8a1c12]',
}

const ACTION_CLASS: Record<ToastTone, string> = {
  ok: 'bg-brown text-cream',
  warn: 'bg-warn text-cream',
  err: 'bg-danger text-white',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null)
  const timerRef = useRef<number | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const hideToast = useCallback(() => {
    clearTimer()
    setToast(null)
  }, [clearTimer])

  const showToast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      clearTimer()
      const next: ToastData = {
        id: Date.now(),
        message,
        tone: options.tone ?? 'ok',
        actionLabel: options.actionLabel,
        onAction: options.onAction,
      }
      setToast(next)
      timerRef.current = window.setTimeout(() => setToast(null), 3500)
    },
    [clearTimer],
  )

  useEffect(() => clearTimer, [clearTimer])

  const value = useMemo(() => ({ showToast, hideToast }), [showToast, hideToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast &&
        createPortal(
          <div
            key={toast.id}
            className={
              'toast-in fixed bottom-6 left-1/2 z-[9999] flex max-w-[calc(100vw-32px)] items-center gap-4 whitespace-nowrap rounded-lg border px-5 py-3 text-sm shadow-[0_8px_24px_rgba(44,26,14,0.12)] ' +
              TONE_CLASS[toast.tone ?? 'ok']
            }
            role="status"
            aria-live="polite"
            style={{ transform: 'translateX(-50%)' }}
          >
            <span>{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                className={
                  'shrink-0 cursor-pointer rounded border-none px-3 py-1.5 text-xs font-semibold ' +
                  ACTION_CLASS[toast.tone ?? 'ok']
                }
                onClick={() => {
                  toast.onAction?.()
                  hideToast()
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return context
}
