import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useColorScheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import FormHelperText from '@mui/material/FormHelperText'
import Paper from '@mui/material/Paper'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useStore } from './store'
import type { Density } from './theme'

type TabKey = 'profile' | 'notifications' | 'appearance'
const tabs: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'appearance', label: 'Appearance' }
]

export function Settings() {
  const [tab, setTab] = useState<TabKey>('profile')

  return (
    <Stack spacing={3}>
      <Typography variant="h1" component="h1">
        Settings
      </Typography>
      <Paper variant="outlined">
        <Tabs
          value={tab}
          onChange={(_e, v: TabKey) => setTab(v)}
          aria-label="Settings sections"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {tabs.map((t) => (
            <Tab key={t.key} value={t.key} label={t.label} id={`tab-${t.key}`} aria-controls={`panel-${t.key}`} />
          ))}
        </Tabs>
        {tabs.map((t) => (
          <Box
            key={t.key}
            role="tabpanel"
            id={`panel-${t.key}`}
            aria-labelledby={`tab-${t.key}`}
            hidden={tab !== t.key}
            sx={{ p: { xs: 2, sm: 3 } }}
          >
            {tab === t.key && (t.key === 'profile' ? <ProfilePanel /> : t.key === 'notifications' ? <NotificationsPanel /> : <AppearancePanel />)}
          </Box>
        ))}
      </Paper>
    </Stack>
  )
}

function ProfilePanel() {
  const { notify } = useStore()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.example')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Name is required'
    if (!email.trim()) next.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address'
    setErrors(next)
    if (Object.keys(next).length === 0) notify('Profile saved')
  }

  return (
    <Stack component="form" spacing={2.5} onSubmit={submit} noValidate sx={{ maxWidth: 480 }}>
      <TextField
        label="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={Boolean(errors.name)}
        helperText={errors.name}
        autoComplete="name"
        required
      />
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={Boolean(errors.email)}
        helperText={errors.email}
        autoComplete="email"
        required
      />
      <Box>
        <Button type="submit" variant="contained">
          Save
        </Button>
      </Box>
    </Stack>
  )
}

interface Pref {
  id: string
  label: string
  description: string
  initial: boolean
}

const prefs: Pref[] = [
  { id: 'email-digest', label: 'Weekly email digest', description: 'A summary of project progress every Monday morning.', initial: true },
  { id: 'at-risk', label: 'At-risk alerts', description: 'Get notified when a project is marked at risk.', initial: true },
  { id: 'budget', label: 'Budget warnings', description: 'Alert me when spending goes over a project budget.', initial: true },
  { id: 'mentions', label: 'Mentions and comments', description: 'Notify me when a teammate mentions me.', initial: false },
  { id: 'due-soon', label: 'Due date reminders', description: 'Remind me three days before a project is due.', initial: false }
]

function NotificationsPanel() {
  const [values, setValues] = useState<Record<string, boolean>>(() => Object.fromEntries(prefs.map((p) => [p.id, p.initial])))
  return (
    <Stack spacing={2.5} sx={{ maxWidth: 640 }} component="ul" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {prefs.map((p) => (
        <Stack key={p.id} component="li" direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id={`${p.id}-label`} sx={{ fontWeight: 500 }}>
              {p.label}
            </Typography>
            <Typography id={`${p.id}-desc`} variant="body2" color="text.secondary">
              {p.description}
            </Typography>
          </Box>
          <Switch
            checked={values[p.id] ?? false}
            onChange={(e) => setValues((prev) => ({ ...prev, [p.id]: e.target.checked }))}
            slotProps={{ input: { 'aria-labelledby': `${p.id}-label`, 'aria-describedby': `${p.id}-desc` } }}
          />
        </Stack>
      ))}
    </Stack>
  )
}

function Section({ children }: { children: ReactNode }) {
  return <Box sx={{ mb: 3 }}>{children}</Box>
}

function AppearancePanel() {
  const { mode, setMode } = useColorScheme()
  const { density, setDensity } = useStore()

  return (
    <Box sx={{ maxWidth: 560 }}>
      <Section>
        <FormControl>
          <FormLabel id="theme-label">Theme</FormLabel>
          <RadioGroup
            row
            aria-labelledby="theme-label"
            value={mode ?? 'system'}
            onChange={(e) => {
              const v = e.target.value
              if (v === 'light' || v === 'dark' || v === 'system') setMode(v)
            }}
          >
            <FormControlLabel value="light" control={<Radio />} label="Light" />
            <FormControlLabel value="dark" control={<Radio />} label="Dark" />
            <FormControlLabel value="system" control={<Radio />} label="System" />
          </RadioGroup>
          <FormHelperText>System follows your device setting.</FormHelperText>
        </FormControl>
      </Section>
      <Section>
        <FormControl>
          <FormLabel id="density-label" sx={{ mb: 1 }}>
            Density
          </FormLabel>
          <ToggleButtonGroup
            exclusive
            aria-labelledby="density-label"
            value={density}
            onChange={(_e, v: Density | null) => {
              if (v) setDensity(v)
            }}
          >
            <ToggleButton value="comfortable">Comfortable</ToggleButton>
            <ToggleButton value="compact">Compact</ToggleButton>
          </ToggleButtonGroup>
          <FormHelperText>Compact tightens spacing across the app.</FormHelperText>
        </FormControl>
      </Section>
    </Box>
  )
}
