import { useState, type FormEvent, type ReactNode, type SyntheticEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import SettingsBrightnessIcon from '@mui/icons-material/SettingsBrightness'
import UnfoldLessIcon from '@mui/icons-material/UnfoldLess'
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore'
import { members } from '../data'
import { useDensity, useToast } from '../context'
import type { Density } from '../theme'
import { PageHeading } from './PageHeading'

type TabId = 'profile' | 'notifications' | 'appearance'

const tabs: { id: TabId; label: string }[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'appearance', label: 'Appearance' }
]

function isTabId(value: unknown): value is TabId {
  return value === 'profile' || value === 'notifications' || value === 'appearance'
}

function TabPanel({ id, active, children }: { id: TabId; active: boolean; children: ReactNode }) {
  return (
    <Box role="tabpanel" id={`settings-panel-${id}`} aria-labelledby={`settings-tab-${id}`} hidden={!active} sx={{ pt: 3 }}>
      {active && children}
    </Box>
  )
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileForm() {
  const notify = useToast()
  const [name, setName] = useState(members[0]?.name ?? '')
  const [email, setEmail] = useState('ana.rios@example.com')
  const [touched, setTouched] = useState({ name: false, email: false })

  const nameError = name.trim() ? undefined : 'Enter your name.'
  const emailError = !email.trim()
    ? 'Enter your email address.'
    : emailPattern.test(email.trim())
      ? undefined
      : 'Enter a valid email address, like name@example.com.'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTouched({ name: true, email: true })

    if (nameError || emailError) return

    notify('Profile saved')
  }

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2.5} sx={{ maxWidth: 480 }}>
      <TextField
        label="Name"
        required
        autoComplete="name"
        value={name}
        onChange={e => setName(e.target.value)}
        onBlur={() => setTouched(t => ({ ...t, name: true }))}
        error={touched.name && Boolean(nameError)}
        helperText={touched.name ? nameError : undefined}
      />
      <TextField
        label="Email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        onBlur={() => setTouched(t => ({ ...t, email: true }))}
        error={touched.email && Boolean(emailError)}
        helperText={touched.email ? emailError : undefined}
      />
      <Box>
        <Button type="submit" variant="contained">
          Save
        </Button>
      </Box>
    </Stack>
  )
}

const notificationOptions = [
  { id: 'updates', title: 'Project updates', description: 'Email me when a project I own changes status.' },
  { id: 'due', title: 'Due date reminders', description: 'Remind me three days before a project is due.' },
  { id: 'risk', title: 'At-risk alerts', description: 'Tell me right away when a project is flagged at risk.' },
  { id: 'budget', title: 'Budget overruns', description: 'Warn me when spending goes past a project’s budget.' },
  { id: 'digest', title: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' }
] as const

function NotificationSettings() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    updates: true,
    due: true,
    risk: true,
    budget: false,
    digest: false
  })

  return (
    <List disablePadding sx={{ maxWidth: 640 }} aria-label="Notification preferences">
      {notificationOptions.map((option, index) => (
        <Box key={option.id}>
          {index > 0 && <Divider component="li" />}
          <ListItem
            disableGutters
            secondaryAction={
              <Switch
                edge="end"
                checked={enabled[option.id] ?? false}
                onChange={e => setEnabled(prev => ({ ...prev, [option.id]: e.target.checked }))}
                slotProps={{
                  input: {
                    'aria-labelledby': `notify-${option.id}-title`,
                    'aria-describedby': `notify-${option.id}-description`
                  }
                }}
              />
            }
            sx={{ pr: 8 }}
          >
            <ListItemText
              primary={option.title}
              secondary={option.description}
              slotProps={{
                primary: { id: `notify-${option.id}-title` },
                secondary: { id: `notify-${option.id}-description` }
              }}
            />
          </ListItem>
        </Box>
      ))}
    </List>
  )
}

function AppearanceSettings() {
  const { mode, setMode } = useColorScheme()
  const { density, setDensity } = useDensity()

  const handleMode = (_event: SyntheticEvent, value: string | null) => {
    if (value === 'light' || value === 'dark' || value === 'system') setMode(value)
  }
  const handleDensity = (_event: SyntheticEvent, value: string | null) => {
    if (value === 'comfortable' || value === 'compact') setDensity(value satisfies Density)
  }

  return (
    <Stack spacing={4}>
      <Box>
        <Typography variant="h6" component="h2" id="theme-choice-label">
          Theme
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 1.5 }}>
          Choose light, dark, or follow your device.
        </Typography>
        <ToggleButtonGroup exclusive value={mode ?? 'system'} onChange={handleMode} aria-labelledby="theme-choice-label">
          <ToggleButton value="light">
            <LightModeOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
            Light
          </ToggleButton>
          <ToggleButton value="dark">
            <DarkModeOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
            Dark
          </ToggleButton>
          <ToggleButton value="system">
            <SettingsBrightnessIcon fontSize="small" sx={{ mr: 1 }} />
            System
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Box>
        <Typography variant="h6" component="h2" id="density-choice-label">
          Density
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 1.5 }}>
          Compact tightens spacing so more fits on screen.
        </Typography>
        <ToggleButtonGroup
          exclusive
          value={density}
          onChange={handleDensity}
          aria-labelledby="density-choice-label"
        >
          <ToggleButton value="comfortable">
            <UnfoldMoreIcon fontSize="small" sx={{ mr: 1 }} />
            Comfortable
          </ToggleButton>
          <ToggleButton value="compact">
            <UnfoldLessIcon fontSize="small" sx={{ mr: 1 }} />
            Compact
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Stack>
  )
}

export function Settings() {
  const [tab, setTab] = useState<TabId>('profile')

  return (
    <Stack spacing={3}>
      <PageHeading title="Settings" subtitle="Manage your profile, alerts and how Fieldnote looks." />
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <Tabs
          value={tab}
          onChange={(_event, value: unknown) => {
            if (isTabId(value)) setTab(value)
          }}
          aria-label="Settings sections"
          variant="scrollable"
          scrollButtons="auto"
        >
          {tabs.map(t => (
            <Tab
              key={t.id}
              value={t.id}
              label={t.label}
              id={`settings-tab-${t.id}`}
              aria-controls={`settings-panel-${t.id}`}
            />
          ))}
        </Tabs>
        <Divider />
        <TabPanel id="profile" active={tab === 'profile'}>
          <ProfileForm />
        </TabPanel>
        <TabPanel id="notifications" active={tab === 'notifications'}>
          <NotificationSettings />
        </TabPanel>
        <TabPanel id="appearance" active={tab === 'appearance'}>
          <AppearanceSettings />
        </TabPanel>
      </Paper>
    </Stack>
  )
}
