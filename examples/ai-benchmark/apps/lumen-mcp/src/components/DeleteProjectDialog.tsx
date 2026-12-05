import { AlertDialog, Button, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '@santi020k/lumen-react'
import type { Project } from '../data'

interface DeleteProjectDialogProps {
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  project: Project | undefined
}

export function DeleteProjectDialog({ onConfirm, onOpenChange, open, project }: DeleteProjectDialogProps) {
  return (
    <AlertDialog
      aria-describedby="delete-dialog-description"
      aria-labelledby="delete-dialog-title"
      onOpenChange={onOpenChange}
      open={open}
    >
      <DialogHeader>
        <DialogTitle id="delete-dialog-title">Delete project?</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <p id="delete-dialog-description">
          {project ? (
            <>
              <strong>{project.name}</strong> will be removed from Fieldnote. This cannot be undone.
            </>
          ) : (
            'This project will be removed. This cannot be undone.'
          )}
        </p>
      </DialogBody>
      <DialogFooter>
        <Button onClick={() => onOpenChange(false)} type="button" variant="outline">
          Cancel
        </Button>
        <Button onClick={onConfirm} type="button" variant="destructive">
          Delete project
        </Button>
      </DialogFooter>
    </AlertDialog>
  )
}
