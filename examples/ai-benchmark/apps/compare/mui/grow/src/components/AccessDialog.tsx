import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { AccessLevel, TeamMember } from '../team'
import { AccessLevelField } from './AccessLevelField'

interface AccessDialogProps {
  open: boolean
  member: TeamMember | null
  onClose: () => void
  onSubmit: (access: AccessLevel) => void
  /** Element that receives focus after the dialog has fully closed. */
  returnFocusTo: () => HTMLElement | null
  /** Changes on every opening so the choice resets to the member's current access. */
  sessionKey: number
}

export function AccessDialog(props: AccessDialogProps) {
  const { open, onClose, returnFocusTo, sessionKey } = props
  const titleId = useId()
  const descriptionId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      maxWidth="xs"
      fullWidth
      disableRestoreFocus
      slotProps={{ transition: { onExited: () => returnFocusTo()?.focus() } }}
    >
      <AccessForm key={sessionKey} titleId={titleId} descriptionId={descriptionId} {...props} />
    </Dialog>
  )
}

function AccessForm({
  member,
  onClose,
  onSubmit,
  titleId,
  descriptionId
}: AccessDialogProps & { titleId: string; descriptionId: string }) {
  const [access, setAccess] = useState<AccessLevel>(member?.access ?? 'viewer')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <DialogTitle id={titleId}>Change access</DialogTitle>
      <DialogContent>
        <DialogContentText id={descriptionId} sx={{ mb: 2 }}>
          Choose what <strong>{member?.name ?? 'this member'}</strong> can do in Fieldnote.
        </DialogContentText>
        <AccessLevelField name="member-access" value={access} onChange={setAccess} autoFocus />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" variant="contained">
          Save access
        </Button>
      </DialogActions>
    </Box>
  )
}
