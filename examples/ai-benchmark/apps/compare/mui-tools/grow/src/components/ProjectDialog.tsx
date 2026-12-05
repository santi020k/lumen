import { useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { Member, Project, ProjectStatus } from '../data'
import { statusLabels, statusOrder } from '../lib/format'

export interface ProjectDraft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface FormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

function toFormValues(project: Project | null, members: Member[]): FormValues {
  if (project) {
    return {
      name: project.name,
      ownerId: project.ownerId,
      status: project.status,
      dueDate: project.dueDate,
      budget: String(project.budget),
      description: project.description
    }
  }
  return {
    name: '',
    ownerId: members[0]?.id ?? '',
    status: 'planning',
    dueDate: '',
    budget: '',
    description: ''
  }
}

function validate(values: FormValues, members: Member[]): FormErrors {
  const errors: FormErrors = {}
  if (!values.name.trim()) errors.name = 'Enter a project name.'
  else if (values.name.trim().length > 80) errors.name = 'Keep the name under 80 characters.'
  if (!members.some((m) => m.id === values.ownerId)) errors.ownerId = 'Choose an owner.'
  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) errors.dueDate = 'Use a valid date.'
  const budgetText = values.budget.trim().replace(/,/g, '')
  if (!budgetText) errors.budget = 'Enter a budget (0 or more).'
  else {
    const n = Number(budgetText)
    if (!Number.isFinite(n)) errors.budget = 'Budget must be a number.'
    else if (n < 0) errors.budget = 'Budget must be 0 or more.'
  }
  return errors
}

interface ProjectDialogProps {
  open: boolean
  /** The project being edited, or `null` to create a new one. */
  project: Project | null
  members: Member[]
  onClose: () => void
  onSubmit: (draft: ProjectDraft) => void
  /** Called after the close transition so focus can return to the trigger. */
  onExited: () => void
}

export function ProjectDialog(props: ProjectDialogProps) {
  const { open, onClose, onExited } = props
  const titleId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      {/* Dialog unmounts its children after closing, so each opening starts from fresh values. */}
      <ProjectForm {...props} titleId={titleId} />
    </Dialog>
  )
}

function ProjectForm({ project, members, onClose, onSubmit, titleId }: ProjectDialogProps & { titleId: string }) {
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>(() => toFormValues(project, members))
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(values, members) : {}
  const isEdit = project !== null

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validate(values, members)
    if (Object.keys(found).length > 0) {
      // Wait for the error state to render, then move focus to the first invalid field.
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: Number(values.budget.trim().replace(/,/g, '')),
      description: values.description.trim()
    })
  }

  return (
    <>
      <DialogTitle id={titleId}>{isEdit ? 'Edit project' : 'New project'}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Fields marked with an asterisk (*) are required.
        </Typography>
        <form id={formId} ref={formRef} noValidate onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            <TextField
              id={`${formId}-name`}
              label="Project name"
              value={values.name}
              onChange={(e) => set('name', e.target.value)}
              required
              fullWidth
              autoFocus
              autoComplete="off"
              error={Boolean(errors.name)}
              helperText={errors.name}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
              <TextField
                id={`${formId}-owner`}
                select
                label="Owner"
                value={values.ownerId}
                onChange={(e) => set('ownerId', e.target.value)}
                required
                fullWidth
                error={Boolean(errors.ownerId)}
                helperText={errors.ownerId}
              >
                {members.map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.name} · {m.role}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                id={`${formId}-status`}
                select
                label="Status"
                value={values.status}
                onChange={(e) => {
                  const next = statusOrder.find((s) => s === e.target.value)
                  if (next) set('status', next)
                }}
                fullWidth
              >
                {statusOrder.map((s) => (
                  <MenuItem key={s} value={s}>
                    {statusLabels[s]}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
              <TextField
                id={`${formId}-due`}
                type="date"
                label="Due date"
                value={values.dueDate}
                onChange={(e) => set('dueDate', e.target.value)}
                required
                fullWidth
                error={Boolean(errors.dueDate)}
                helperText={errors.dueDate}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                id={`${formId}-budget`}
                label="Budget"
                value={values.budget}
                onChange={(e) => set('budget', e.target.value)}
                required
                fullWidth
                error={Boolean(errors.budget)}
                helperText={errors.budget ?? 'US dollars, 0 or more'}
                slotProps={{
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                  input: { startAdornment: <InputAdornment position="start">$</InputAdornment> }
                }}
              />
            </Stack>
            <TextField
              id={`${formId}-description`}
              label="Description"
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
              multiline
              minRows={3}
              maxRows={8}
              fullWidth
              helperText="Optional"
            />
          </Stack>
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" form={formId} variant="contained">
          {isEdit ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
    </>
  )
}

interface ConfirmDeleteDialogProps {
  open: boolean
  projectName: string
  onCancel: () => void
  onConfirm: () => void
  onExited: () => void
  /** Overrides for reuse outside Projects; the defaults describe deleting a project. */
  title?: string
  message?: ReactNode
  confirmLabel?: string
}

export function ConfirmDeleteDialog({
  open,
  projectName,
  onCancel,
  onConfirm,
  onExited,
  title = 'Delete project?',
  message,
  confirmLabel = 'Delete'
}: ConfirmDeleteDialogProps) {
  const titleId = useId()
  const descId = useId()
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      maxWidth="xs"
      fullWidth
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <Typography id={descId} color="text.secondary">
          {message ?? <>“{projectName}” will be permanently removed. This can’t be undone.</>}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} color="inherit" autoFocus>
          Cancel
        </Button>
        <Button onClick={onConfirm} variant="contained" color="error">
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
