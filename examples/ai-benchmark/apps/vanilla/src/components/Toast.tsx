import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, CloseIcon } from './icons'

type Notify = (message: string) => void

interface ToastItem {
  id: number
  message: string
}

const ToastContext = createContext<Notify | null>(null)

const TOAST_DURATION_MS = 5000
const MAX_TOASTS = 3

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [paused, setPaused] = useState(false)
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback<Notify>((message) => {
    nextId.current += 1
    const id = nextId.current
    setToasts((current) => [...current.slice(-(MAX_TOASTS - 1)), { id, message }])
  }, [])

  return (
    <ToastContext value={notify}>
      {children}
      {createPortal(
        <div
          className="toast-region"
          role="status"
          aria-live="polite"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {toasts.map((toast) => (
            <Toast key={toast.id} item={toast} paused={paused} onDismiss={dismiss} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext>
  )
}

interface ToastProps {
  item: ToastItem
  paused: boolean
  onDismiss: (id: number) => void
}

function Toast({ item, paused, onDismiss }: ToastProps) {
  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => onDismiss(item.id), TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [paused, item.id, onDismiss])

  return (
    <div className="toast">
      <span className="toast-icon" aria-hidden="true">
        <CheckIcon width={16} height={16} />
      </span>
      <p className="toast-message">{item.message}</p>
      <button type="button" className="icon-button icon-button--sm" aria-label="Dismiss notification" onClick={() => onDismiss(item.id)}>
        <CloseIcon width={16} height={16} />
      </button>
    </div>
  )
}

export function useToast(): Notify {
  const notify = use(ToastContext)
  if (!notify) throw new Error('useToast must be used inside ToastProvider')
  return notify
}
