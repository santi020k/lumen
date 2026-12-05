import { useId, useState, type FormEvent, type RefObject } from 'react'
import { accessLabels, accessOptions, type AccessLevel, type TeamMember } from '@/lib/team-meta'
import { ChoiceGroup } from '@/components/choice-group'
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

interface ChangeAccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  onSubmit: (access: AccessLevel) => void
  returnFocusRef: RefObject<HTMLElement | null>
}

export function ChangeAccessDialog({ open, onOpenChange, member, onSubmit, returnFocusRef }: ChangeAccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={returnFocusRef}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Change access</DialogTitle>
          <DialogDescription>Choose what {member?.name ?? 'this member'} can do in Fieldnote.</DialogDescription>
        </DialogHeader>
        {member && <ChangeAccessForm key={member.id} member={member} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  )
}

interface ChangeAccessFormProps {
  member: TeamMember
  onSubmit: (access: AccessLevel) => void
}

function ChangeAccessForm({ member, onSubmit }: ChangeAccessFormProps) {
  const id = useId()
  const [access, setAccess] = useState<AccessLevel>(member.access)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <ChoiceGroup
        name={`${id}-access`}
        legend="Access level"
        description={`Currently ${accessLabels[member.access]}.`}
        options={accessOptions}
        value={access}
        onChange={setAccess}
        columns="grid gap-3"
      />
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}
