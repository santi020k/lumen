import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Box from '@mui/material/Box'
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { statusColors, statusLabels, statusOrder } from './utils'

export function StatusChip({ status }: { status: ProjectStatus }) {
  const color = statusColors[status]
  return <Chip size="small" variant="outlined" color={color} label={statusLabels[status]} />
}

export type ProjectInput = Omit<Project, 'id' | 'progress' | 'spent'>

interface FormState {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type Errors = Partial<Record<'name' | 'dueDate' | 'budget' | 'ownerId', string>>

function toForm(p: Project | null): FormState {
  return {
    name: p?.name ?? '',
    ownerId: p?.ownerId ?? members[0]?.id ?? '',
    status: p?.status ?? 'planning',
    dueDate: p?.dueDate ?? '',
    budget: p ? String(p.budget) : '0',
    description: p?.description ?? ''
  }
}

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.name.trim()) e.name = 'Name is required'
  if (!f.ownerId) e.ownerId = 'Choose an owner'
  if (!f.dueDate) e.dueDate = 'Due date is required'
  if (f.budget.trim() === '' || Number.isNaN(Number(f.budget))) e.budget = 'Enter a budget of 0 or more'
  else if (Number(f.budget) < 0) e.budget = 'Budget must be 0 or more'
  return e
}

interface ProjectDialogProps {
  open: boolean
  project: Project | null
  onClose: () => void
  onExited: () => void
  onSave: (input: ProjectInput) => void
}

export function ProjectDialog({ open, project, onClose, onExited, onSave }: ProjectDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(project))
  const [errors, setErrors] = useState<Errors>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(toForm(project))
      setErrors({})
    }
  }, [open, project])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      if (found.name) nameRef.current?.focus()
      else if (found.dueDate) dueRef.current?.focus()
      else if (found.budget) budgetRef.current?.focus()
      return
    }
    onSave({
      name: form.name.trim(),
      ownerId: form.ownerId,
      status: form.status,
      dueDate: form.dueDate,
      budget: Number(form.budget),
      description: form.description.trim()
    })
  }

  const title = project ? 'Edit project' : 'New project'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="project-dialog-title"
      slotProps={{ transition: { onExited } }}
    >
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle id="project-dialog-title">{title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Name"
              required
              autoFocus
              fullWidth
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={Boolean(errors.name)}
              helperText={errors.name}
              inputRef={nameRef}
            />
            <TextField
              select
              label="Owner"
              required
              fullWidth
              value={form.ownerId}
              onChange={(e) => set('ownerId', e.target.value)}
              error={Boolean(errors.ownerId)}
              helperText={errors.ownerId}
            >
              {members.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Status"
              fullWidth
              value={form.status}
              onChange={(e) => set('status', e.target.value as ProjectStatus)}
            >
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {statusLabels[s]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Due date"
              type="date"
              required
              fullWidth
              value={form.dueDate}
              onChange={(e) => set('dueDate', e.target.value)}
              error={Boolean(errors.dueDate)}
              helperText={errors.dueDate}
              inputRef={dueRef}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Budget (USD)"
              type="number"
              required
              fullWidth
              value={form.budget}
              onChange={(e) => set('budget', e.target.value)}
              error={Boolean(errors.budget)}
              helperText={errors.budget ?? 'Whole dollars, 0 or more'}
              inputRef={budgetRef}
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
            />
            <TextField
              label="Description (optional)"
              multiline
              minRows={3}
              fullWidth
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
