import { useState, type FormEvent } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { members, type Project, type ProjectStatus } from '../data'
import { statusLabels, statusOrder } from '../format'

export interface ProjectInput {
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

type Errors = Partial<Record<'name' | 'dueDate' | 'budget', string>>

function isStatus(value: string): value is ProjectStatus {
  return statusOrder.some(s => s === value)
}

function initialState(project: Project | null): FormState {
  return {
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? members[0]?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: String(project?.budget ?? 0),
    description: project?.description ?? ''
  }
}

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.name.trim()) errors.name = 'Name is required'
  if (!form.dueDate) errors.dueDate = 'Due date is required'
  const budget = Number(form.budget)
  if (form.budget.trim() === '' || Number.isNaN(budget)) errors.budget = 'Enter a budget as a number'
  else if (budget < 0) errors.budget = 'Budget must be 0 or more'
  return errors
}

interface FormProps {
  project: Project | null
  onCancel: () => void
  onSubmit: (input: ProjectInput) => void
}

function ProjectForm({ project, onCancel, onSubmit }: FormProps) {
  const [form, setForm] = useState<FormState>(() => initialState(project))
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = (patch: Partial<FormState>) => {
    const next = { ...form, ...patch }
    setForm(next)
    if (submitted) setErrors(validate(next))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    onSubmit({
      name: form.name.trim(),
      ownerId: form.ownerId,
      status: form.status,
      dueDate: form.dueDate,
      budget: Number(form.budget),
      description: form.description.trim()
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Name"
            required
            autoFocus
            value={form.name}
            onChange={e => update({ name: e.target.value })}
            error={Boolean(errors.name)}
            helperText={errors.name}
            fullWidth
          />
          <TextField
            select
            label="Owner"
            value={form.ownerId}
            onChange={e => update({ ownerId: e.target.value })}
            fullWidth
          >
            {members.map(m => (
              <MenuItem key={m.id} value={m.id}>
                {m.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status"
            value={form.status}
            onChange={e => {
              const v = e.target.value
              if (isStatus(v)) update({ status: v })
            }}
            fullWidth
          >
            {statusOrder.map(s => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Due date"
            type="date"
            required
            value={form.dueDate}
            onChange={e => update({ dueDate: e.target.value })}
            error={Boolean(errors.dueDate)}
            helperText={errors.dueDate}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
          <TextField
            label="Budget (USD)"
            type="number"
            required
            value={form.budget}
            onChange={e => update({ budget: e.target.value })}
            error={Boolean(errors.budget)}
            helperText={errors.budget ?? 'Enter 0 or more'}
            slotProps={{ htmlInput: { min: 0, step: 100 } }}
            fullWidth
          />
          <TextField
            label="Description"
            multiline
            minRows={3}
            value={form.description}
            onChange={e => update({ description: e.target.value })}
            helperText="Optional"
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained">
          {project ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
    </form>
  )
}

interface Props {
  open: boolean
  /** Remains set while the closing transition runs. */
  project: Project | null
  formKey: number
  onClose: () => void
  onExited: () => void
  onSubmit: (input: ProjectInput) => void
}

export function ProjectDialog({ open, project, formKey, onClose, onExited, onSubmit }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="project-dialog-title"
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      <ProjectForm key={formKey} project={project} onCancel={onClose} onSubmit={onSubmit} />
    </Dialog>
  )
}
