import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import useMediaQuery from '@mui/material/useMediaQuery'
import CloseRounded from '@mui/icons-material/CloseRounded'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { isProjectStatus, statusLabels, statusOrder } from '../utils'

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

type FieldName = 'name' | 'ownerId' | 'dueDate' | 'budget'
type FormErrors = Partial<Record<FieldName, string>>

interface ProjectDialogProps {
  open: boolean
  project: Project | null
  members: Member[]
  onClose: () => void
  onSubmit: (values: ProjectFormValues) => void
  /** Element that receives focus after the dialog has fully closed. */
  returnFocusTo: () => HTMLElement | null
  /** Changes on every opening so the form remounts with fresh values. */
  sessionKey: number
}

function initialState(project: Project | null, members: Member[]): FormState {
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

function validate(values: FormState, members: Member[]): FormErrors {
  const errors: FormErrors = {}
  if (!values.name.trim()) errors.name = 'Enter a project name.'
  else if (values.name.trim().length > 80) errors.name = 'Use 80 characters or fewer.'
  if (!members.some((m) => m.id === values.ownerId)) errors.ownerId = 'Choose an owner.'
  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(`${values.dueDate}T00:00:00Z`).getTime())) {
    errors.dueDate = 'Enter a valid date.'
  }
  const budget = Number(values.budget)
  if (values.budget.trim() === '') errors.budget = 'Enter a budget (0 or more).'
  else if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
  else if (budget < 0) errors.budget = 'Budget cannot be negative.'
  return errors
}

const fieldOrder: FieldName[] = ['name', 'ownerId', 'dueDate', 'budget']

export function ProjectDialog(props: ProjectDialogProps) {
  const { open, onClose, returnFocusTo, sessionKey } = props
  const fullScreen = useMediaQuery('(max-width: 599.95px)', { noSsr: true })
  const titleId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby={titleId}
      disableRestoreFocus
      slotProps={{ transition: { onExited: () => returnFocusTo()?.focus() } }}
    >
      {/* Remount the form for each opening so it is always prefilled from the current project. */}
      <ProjectForm key={sessionKey} titleId={titleId} {...props} />
    </Dialog>
  )
}

function ProjectForm({
  project,
  members,
  onClose,
  onSubmit,
  titleId
}: ProjectDialogProps & { titleId: string }) {
  const [values, setValues] = useState<FormState>(() => initialState(project, members))
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const refs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({})
  const errors = validate(values, members)
  const isEdit = project !== null

  const visibleError = (field: FieldName): string | undefined =>
    submitted || touched[field] ? errors[field] : undefined

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  const blur = (field: FieldName) => () => setTouched((prev) => ({ ...prev, [field]: true }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalid = fieldOrder.find((field) => errors[field])
    if (firstInvalid) {
      refs.current[firstInvalid]?.focus()
      return
    }
    onSubmit({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: Number(values.budget),
      description: values.description.trim()
    })
  }

  const nameError = visibleError('name')
  const ownerError = visibleError('ownerId')
  const dueError = visibleError('dueDate')
  const budgetError = visibleError('budget')

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: '1 1 auto' }}
    >
      <DialogTitle id={titleId} sx={{ pr: 7 }}>
        {isEdit ? 'Edit project' : 'New project'}
      </DialogTitle>
      <IconButton
        aria-label="Close dialog"
        onClick={onClose}
        sx={{ position: 'absolute', right: 8, top: 8 }}
      >
        <CloseRounded />
      </IconButton>
      <DialogContent dividers>
        <div className="form-grid">
          <TextField
            className="span-2"
            label="Project name"
            required
            autoFocus
            value={values.name}
            onChange={(e) => update('name', e.target.value)}
            onBlur={blur('name')}
            error={Boolean(nameError)}
            helperText={nameError ?? ' '}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.name = el
            }}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            select
            label="Owner"
            required
            value={values.ownerId}
            onChange={(e) => update('ownerId', e.target.value)}
            onBlur={blur('ownerId')}
            error={Boolean(ownerError)}
            helperText={ownerError ?? ' '}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.ownerId = el
            }}
          >
            {members.map((m) => (
              <MenuItem key={m.id} value={m.id}>
                {m.name} · {m.role}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status"
            value={values.status}
            onChange={(e) => {
              if (isProjectStatus(e.target.value)) update('status', e.target.value)
            }}
            helperText=" "
          >
            {statusOrder.map((s) => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            type="date"
            label="Due date"
            required
            value={values.dueDate}
            onChange={(e) => update('dueDate', e.target.value)}
            onBlur={blur('dueDate')}
            error={Boolean(dueError)}
            helperText={dueError ?? ' '}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.dueDate = el
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            type="number"
            label="Budget"
            required
            value={values.budget}
            onChange={(e) => update('budget', e.target.value)}
            onBlur={blur('budget')}
            error={Boolean(budgetError)}
            helperText={budgetError ?? 'In US dollars, 0 or more.'}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.budget = el
            }}
            slotProps={{
              htmlInput: { min: 0, step: 100, inputMode: 'decimal' },
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> }
            }}
          />
          <TextField
            className="span-2"
            label="Description (optional)"
            multiline
            minRows={3}
            maxRows={8}
            value={values.description}
            onChange={(e) => update('description', e.target.value)}
            helperText={`${values.description.length}/500`}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" variant="contained">
          {isEdit ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
    </Box>
  )
}
