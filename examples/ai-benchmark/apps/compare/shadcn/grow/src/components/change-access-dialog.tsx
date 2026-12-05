import { type FormEvent, useState } from 'react'

import { AccessLevelField } from '@/components/access-level-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import type { AccessLevel, TeamMember } from '@/lib/team'

interface ChangeAccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  onSubmit: (access: AccessLevel) => void
  /** Element that receives focus when the dialog closes. */
  finalFocus: () => HTMLElement | null
}

export function ChangeAccessDialog({ open, onOpenChange, member, onSubmit, finalFocus }: ChangeAccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change access</DialogTitle>
          <DialogDescription>
            Choose what {member?.name ?? 'this member'} can do in Fieldnote.
          </DialogDescription>
        </DialogHeader>
        {member && <ChangeAccessForm key={member.id} initialAccess={member.access} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  )
}

function ChangeAccessForm({
  initialAccess,
  onSubmit
}: {
  initialAccess: AccessLevel
  onSubmit: (access: AccessLevel) => void
}) {
  const [access, setAccess] = useState<AccessLevel>(initialAccess)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <AccessLevelField value={access} onValueChange={setAccess} />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}
