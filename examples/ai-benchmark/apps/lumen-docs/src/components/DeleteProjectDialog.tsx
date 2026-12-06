import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@santi020k/lumen-react'
import { useEffect, useId, useRef } from 'react'
import type { Project } from '../data'
import { trapTabKey } from '../lib/focus'

interface DeleteProjectDialogProps {
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  project: Project
}

export function DeleteProjectDialog({ onConfirm, onOpenChange, open, project }: DeleteProjectDialogProps) {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`
  const cancelRef = useRef<HTMLButtonElement>(null)

  // Start on the safe choice once the Dialog (opened in a child effect) is modal.
  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  return (
    <Dialog
      alert
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      className="confirm-dialog"
      onKeyDown={trapTabKey}
      onOpenChange={onOpenChange}
      open={open}
    >
      <DialogHeader>
        <DialogTitle id={titleId}>Delete “{project.name}”?</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <p className="dialog-text" id={descriptionId}>
          The project and its budget history will be removed from the tracker. This can’t be undone.
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose ref={cancelRef} variant="outline">
          Cancel
        </DialogClose>
        <Button onClick={onConfirm} tone="danger" variant="destructive">
          Delete project
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
