import { useId, useRef, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { CloseIcon } from './icons'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  role?: 'dialog' | 'alertdialog'
  size?: 'sm' | 'md'
  initialFocusRef?: RefObject<HTMLElement | null>
  finalFocusRef?: RefObject<HTMLElement | null>
}

export function Dialog(props: DialogProps) {
  if (!props.open) return null
  return createPortal(<DialogSurface {...props} />, document.body)
}

function DialogSurface({
  onClose,
  title,
  description,
  children,
  role = 'dialog',
  size = 'md',
  initialFocusRef,
  finalFocusRef
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useFocusTrap(panelRef, true, { onEscape: onClose, initialFocusRef, finalFocusRef, inertRoot: true })

  return (
    <div className="overlay">
      <div className="overlay-backdrop" aria-hidden="true" onMouseDown={onClose} />
      <div
        ref={panelRef}
        className={`dialog dialog--${size}`}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="dialog-header">
          <div className="dialog-heading">
            <h2 id={titleId} className="dialog-title">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="dialog-description">
                {description}
              </p>
            ) : null}
          </div>
          {role === 'dialog' ? (
            <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>
              <CloseIcon />
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  )
}
