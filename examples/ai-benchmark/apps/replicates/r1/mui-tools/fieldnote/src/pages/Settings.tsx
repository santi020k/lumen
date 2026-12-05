import { useState, type FormEvent, type SyntheticEvent } from 'react'
import { useColorScheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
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
import type { Density } from '../theme'

interface Props {
  density: Density
  onDensityChange: (density: Density) => void
  notify: (message: string) => void
}

type TabKey = 'profile' | 'notifications' | 'appearance'
type ThemeChoice = 'light' | 'dark' | 'system'

const tabs: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'appearance', label: 'Appearance' }
]

const notificationOptions = [
  { key: 'mentions', label: 'Mentions', description: 'Notify me when someone mentions me in a project.' },
  { key: 'dueSoon', label: 'Due date reminders', description: 'Remind me two days before a project is due.' },
  { key: 'budget', label: 'Budget alerts', description: 'Alert me when a project spends more than its budget.' },
  { key: 'digest', label: 'Weekly digest', description: 'Email a summary of project progress every Monday.' }
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfilePanel({ notify }: { notify: (m: string) => void }) {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana.rios@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const check = (n: string, e: string) => {
    const found: { name?: string; email?: string } = {}
    if (!n.trim()) found.name = 'Name is required'
    if (!e.trim()) found.email = 'Email is required'
    else if (!emailPattern.test(e.trim())) found.email = 'Enter a valid email address'
    return found
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = check(name, email)
    setErrors(found)
    if (Object.keys(found).length === 0) notify('Profile saved')
  }

  return (
    <Box component="form" onSubmit={submit} noValidate aria-label="Profile">
      <Stack spacing={2} sx={{ maxWidth: 440 }}>
        <TextField
          label="Name"
          required
          value={name}
          onChange={e => setName(e.target.value)}
          error={Boolean(errors.name)}
          helperText={errors.name}
          autoComplete="name"
        />
        <TextField
          label="Email"
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          error={Boolean(errors.email)}
          helperText={errors.email}
          autoComplete="email"
        />
        <Box>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </Box>
      </Stack>
    </Box>
  )
}

function NotificationsPanel() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    mentions: true,
    dueSoon: true,
    budget: true,
    digest: false
  })

  return (
    <List aria-label="Notification preferences" disablePadding sx={{ maxWidth: 640 }}>
      {notificationOptions.map(o => (
        <ListItem
          key={o.key}
          disableGutters
          secondaryAction={
            <Switch
              edge="end"
              checked={Boolean(enabled[o.key])}
              onChange={e => setEnabled(prev => ({ ...prev, [o.key]: e.target.checked }))}
              slotProps={{
                input: { 'aria-labelledby': `n-${o.key}-label`, 'aria-describedby': `n-${o.key}-desc` }
              }}
            />
          }
        >
          <ListItemText
            sx={{ pr: 6 }}
            primary={o.label}
            secondary={o.description}
            slotProps={{
              primary: { id: `n-${o.key}-label` },
              secondary: { id: `n-${o.key}-desc` }
            }}
          />
        </ListItem>
      ))}
    </List>
  )
}

function AppearancePanel({ density, onDensityChange }: Omit<Props, 'notify'>) {
  const { mode, setMode } = useColorScheme()

  return (
    <Stack spacing={4}>
      <FormControl>
        <FormLabel id="theme-choice-label">Theme</FormLabel>
        <RadioGroup
          aria-labelledby="theme-choice-label"
          value={mode ?? 'system'}
          onChange={(_, value) => {
            if (value === 'light' || value === 'dark' || value === 'system') setMode(value satisfies ThemeChoice)
          }}
        >
          <FormControlLabel value="light" control={<Radio />} label="Light" />
          <FormControlLabel value="dark" control={<Radio />} label="Dark" />
          <FormControlLabel value="system" control={<Radio />} label="System" />
        </RadioGroup>
      </FormControl>

      <Box>
        <Typography id="density-label" variant="subtitle2" component="p" sx={{ mb: 1 }}>
          Density
        </Typography>
        <ToggleButtonGroup
          exclusive
          aria-labelledby="density-label"
          value={density}
          onChange={(_, value: Density | null) => {
            if (value) onDensityChange(value)
          }}
        >
          <ToggleButton value="comfortable">Comfortable</ToggleButton>
          <ToggleButton value="compact">Compact</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Compact tightens spacing and control sizes across the app.
        </Typography>
      </Box>
    </Stack>
  )
}

export function Settings({ density, onDensityChange, notify }: Props) {
  const [tab, setTab] = useState<TabKey>('profile')

  const handleChange = (_: SyntheticEvent, value: TabKey) => setTab(value)

  return (
    <Stack spacing={3}>
      <Typography variant="h1" component="h1">
        Settings
      </Typography>
      <Card>
        <Tabs
          value={tab}
          onChange={handleChange}
          aria-label="Settings sections"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {tabs.map(t => (
            <Tab
              key={t.key}
              value={t.key}
              label={t.label}
              id={`settings-tab-${t.key}`}
              aria-controls={`settings-panel-${t.key}`}
            />
          ))}
        </Tabs>
        {tabs.map(t => (
          <CardContent
            key={t.key}
            role="tabpanel"
            hidden={tab !== t.key}
            id={`settings-panel-${t.key}`}
            aria-labelledby={`settings-tab-${t.key}`}
          >
            {tab === t.key ? (
              t.key === 'profile' ? (
                <ProfilePanel notify={notify} />
              ) : t.key === 'notifications' ? (
                <NotificationsPanel />
              ) : (
                <AppearancePanel density={density} onDensityChange={onDensityChange} />
              )
            ) : null}
          </CardContent>
        ))}
      </Card>
    </Stack>
  )
}
