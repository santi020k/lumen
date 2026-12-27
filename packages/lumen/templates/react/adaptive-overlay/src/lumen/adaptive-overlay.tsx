'use client'

import { type ReactNode, useState, useSyncExternalStore } from 'react'

import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/link.css'
import '@santi020k/lumen-react/styles/components/dialog.css'
import '@santi020k/lumen-react/styles/components/dialog-header.css'
import '@santi020k/lumen-react/styles/components/dialog-title.css'
import '@santi020k/lumen-react/styles/components/dialog-body.css'
import '@santi020k/lumen-react/styles/components/dialog-close.css'
import './adaptive-overlay.css'

import { Button } from '@santi020k/lumen-react/components/button'
import { Dialog, DialogBody, DialogClose, DialogHeader, DialogTitle } from '@santi020k/lumen-react/components/dialog'
import { Link } from '@santi020k/lumen-react/components/link'

export interface AdaptiveOverlayProps {
  id: string
  title: string
  triggerLabel: string
  closeLabel: string
  fallbackHref: string
  /** Wide screens show the dialog next to its trigger where CSS anchor positioning is supported. */
  anchored?: boolean
  children: ReactNode
}

const subscribe = () => () => undefined
const hydrated = () => true
const server = () => false

/** Presentation changes with CSS; content stays mounted and the dialog owns focus. */
export const AdaptiveOverlay = ({
  id,
  title,
  triggerLabel,
  closeLabel,
  fallbackHref,
  anchored = false,
  children
}: AdaptiveOverlayProps) => {
  const ready = useSyncExternalStore(subscribe, hydrated, server)
  const [open, setOpen] = useState(false)

  return (
    <div className="adaptive-overlay-owner">
      {ready ? (
        <Button
          className="adaptive-overlay-trigger"
          aria-haspopup="dialog"
          aria-controls={id}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true })

            setOpen(true)
          }}
        >
          {triggerLabel}
        </Button>
      ) : (
        <Link href={fallbackHref}>{triggerLabel}</Link>
      )}
      <Dialog
        className={anchored ? 'adaptive-overlay adaptive-overlay--anchored' : 'adaptive-overlay'}
        layout="responsive"
        id={id}
        open={open}
        onOpenChange={setOpen}
        aria-labelledby={`${id}-title`}
      >
        <DialogHeader className="adaptive-overlay__heading">
          <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
          <DialogClose variant="outline">{closeLabel}</DialogClose>
        </DialogHeader>
        <DialogBody className="adaptive-overlay__body">{children}</DialogBody>
      </Dialog>
    </div>
  )
}
