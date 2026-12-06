import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { trapTabKey } from '../lib/focus'

interface DialogProps {
  open: boolean
  onClose: () => void
  labelledBy?: string
  children: ReactNode
  panelClassName?: string
}

/**
 * Dialog dasar dengan overlay, Escape, klik-luar, body scroll lock,
 * dan pengembalian fokus ke elemen pemicu.
 */
export function Dialog({
  open,
  onClose,
  labelledBy,
  children,
  panelClassName = '',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key === 'Tab' && panelRef.current) {
        trapTabKey(event, panelRef.current)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    const frame = window.requestAnimationFrame(() => panelRef.current?.focus())

    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(24,14,8,0.55)] p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={
          'max-h-[min(86dvh,760px)] w-[min(560px,calc(100vw-32px))] overflow-auto rounded-xl border border-line bg-cream text-brown shadow-[0_24px_60px_rgba(0,0,0,0.38)] outline-none ' +
          panelClassName
        }
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
