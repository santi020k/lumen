import { useRef, useState, type SyntheticEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { members, type Project, type ProjectStatus } from '../data'
import { isStatus, statusMeta, statusOrder } from '../format'

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface FormState {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type Field = 'name' | 'dueDate' | 'budget'
type Errors = Partial<Record<Field, string>>

function toState(project: Project | null): FormState {
  return {
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? members[0]?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project ? String(project.budget) : '0',
    description: project?.description ?? ''
  }
}

function validate(state: FormState): Errors {
  const errors: Errors = {}

  if (!state.name.trim()) errors.name = 'Enter a project name.'

  if (!state.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(state.dueDate))) errors.dueDate = 'Enter a valid due date.'

  if (state.budget.trim() === '') errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(Number(state.budget)) || Number(state.budget) < 0) {
    errors.budget = 'Budget must be a number, 0 or more.'
  }

  return errors
}

interface Props {
  open: boolean
  project: Project | null
  onClose: () => void
  onExited: () => void
  onSubmit: (values: ProjectFormValues) => void
}

/** Mount with a fresh `key` each time it opens so the form always starts from the right values. */
export function ProjectDialog({ open, project, onClose, onExited, onSubmit }: Props) {
  const [state, setState] = useState<FormState>(() => toState(project))
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)

  const errors = validate(state)
  const shown = (field: Field): string | undefined => (touched[field] || submitted ? errors[field] : undefined)
  const touch = (field: Field) => () => setTouched(prev => ({ ...prev, [field]: true }))
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setState(prev => ({ ...prev, [key]: value }))

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    setSubmitted(true)

    if (errors.name) return nameRef.current?.focus()
    if (errors.dueDate) return dueRef.current?.focus()
    if (errors.budget) return budgetRef.current?.focus()

    onSubmit({
      name: state.name.trim(),
      ownerId: state.ownerId,
      status: state.status,
      dueDate: state.dueDate,
      budget: Number(state.budget),
      description: state.description.trim()
    })
  }

  const editing = project !== null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="project-dialog-title"
      slotProps={{ transition: { onExited } }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflowY: 'auto' }}
      >
      <DialogTitle id="project-dialog-title">{editing ? 'Edit project' : 'New project'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            label="Name"
            required
            autoFocus
            fullWidth
            value={state.name}
            onChange={e => update('name', e.target.value)}
            onBlur={touch('name')}
            error={Boolean(shown('name'))}
            helperText={shown('name')}
            inputRef={nameRef}
          />
          <TextField
            select
            label="Owner"
            fullWidth
            value={state.ownerId}
            onChange={e => update('ownerId', e.target.value)}
          >
            {members.map(member => (
              <MenuItem key={member.id} value={member.id}>
                {member.name} · {member.role}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status"
            fullWidth
            value={state.status}
            onChange={e => {
              if (isStatus(e.target.value)) update('status', e.target.value)
            }}
          >
            {statusOrder.map(status => (
              <MenuItem key={status} value={status}>
                {statusMeta[status].label}
              </MenuItem>
            ))}
          </TextField>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
            <TextField
              label="Due date"
              type="date"
              required
              fullWidth
              value={state.dueDate}
              onChange={e => update('dueDate', e.target.value)}
              onBlur={touch('dueDate')}
              error={Boolean(shown('dueDate'))}
              helperText={shown('dueDate')}
              inputRef={dueRef}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Budget (USD)"
              type="number"
              fullWidth
              value={state.budget}
              onChange={e => update('budget', e.target.value)}
              onBlur={touch('budget')}
              error={Boolean(shown('budget'))}
              helperText={shown('budget')}
              inputRef={budgetRef}
              slotProps={{ htmlInput: { min: 0, step: 'any' } }}
            />
          </Stack>
          <TextField
            label="Description (optional)"
            multiline
            minRows={3}
            fullWidth
            value={state.description}
            onChange={e => update('description', e.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained">
          {editing ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
      </Box>
    </Dialog>
  )
}
