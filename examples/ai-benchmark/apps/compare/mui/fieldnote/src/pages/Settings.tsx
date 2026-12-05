import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Paper from '@mui/material/Paper'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type { Density } from '../theme'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'projectUpdates' | 'dueReminders' | 'budgetAlerts' | 'mentions' | 'weeklyDigest'
export type NotificationPrefs = Record<NotificationKey, boolean>

type SettingsTab = 'profile' | 'notifications' | 'appearance'
type ThemeChoice = 'light' | 'dark' | 'system'

interface SettingsProps {
  profile: Profile
  onSaveProfile: (profile: Profile) => void
  notifications: NotificationPrefs
  onNotificationsChange: (prefs: NotificationPrefs) => void
  density: Density
  onDensityChange: (density: Density) => void
}

const tabs: { value: SettingsTab; label: string }[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'appearance', label: 'Appearance' }
]

function isSettingsTab(value: unknown): value is SettingsTab {
  return tabs.some((tab) => tab.value === value)
}

function TabPanel({ value, current, children }: { value: SettingsTab; current: SettingsTab; children: ReactNode }) {
  const hidden = value !== current
  return (
    <div
      role="tabpanel"
      id={`settings-panel-${value}`}
      aria-labelledby={`settings-tab-${value}`}
      hidden={hidden}
    >
      {!hidden && <Box sx={{ p: { xs: 2, sm: 3 } }}>{children}</Box>}
    </div>
  )
}

export function Settings(props: SettingsProps) {
  const [tab, setTab] = useState<SettingsTab>('profile')

  return (
    <>
      <header className="page-header">
        <Typography component="h1" variant="h1">
          Settings
        </Typography>
        <Typography color="text.secondary">Manage your profile, notifications and appearance.</Typography>
      </header>

      <Paper variant="outlined" className="settings-card">
        <Tabs
          value={tab}
          onChange={(_event, value: unknown) => {
            if (isSettingsTab(value)) setTab(value)
          }}
          aria-label="Settings sections"
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{ borderBottom: 1, borderColor: 'divider', px: { xs: 0, sm: 1 } }}
        >
          {tabs.map((t) => (
            <Tab
              key={t.value}
              value={t.value}
              label={t.label}
              id={`settings-tab-${t.value}`}
              aria-controls={`settings-panel-${t.value}`}
            />
          ))}
        </Tabs>
        <TabPanel value="profile" current={tab}>
          <ProfileForm profile={props.profile} onSave={props.onSaveProfile} />
        </TabPanel>
        <TabPanel value="notifications" current={tab}>
          <NotificationSettings prefs={props.notifications} onChange={props.onNotificationsChange} />
        </TabPanel>
        <TabPanel value="appearance" current={tab}>
          <AppearanceSettings density={props.density} onDensityChange={props.onDensityChange} />
        </TabPanel>
      </Paper>
    </>
  )
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileForm({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [touched, setTouched] = useState({ name: false, email: false })
  const [submitted, setSubmitted] = useState(false)

  const nameError = !name.trim() ? 'Enter your name.' : undefined
  const emailError = !email.trim()
    ? 'Enter your email address.'
    : !emailPattern.test(email.trim())
      ? 'Enter a valid email address, like name@example.com.'
      : undefined

  const showName = (submitted || touched.name) && nameError
  const showEmail = (submitted || touched.email) && emailError

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (nameError || emailError) {
      const form = event.currentTarget
      const target = form.querySelector<HTMLInputElement>(nameError ? '#profile-name' : '#profile-email')
      target?.focus()
      return
    }
    onSave({ name: name.trim(), email: email.trim() })
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} aria-labelledby="profile-heading" className="settings-form">
      <div>
        <Typography id="profile-heading" component="h2" variant="h2">
          Profile
        </Typography>
        <Typography variant="body2" color="text.secondary">
          This is how teammates see you across Fieldnote.
        </Typography>
      </div>
      <TextField
        id="profile-name"
        label="Full name"
        required
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
        error={Boolean(showName)}
        helperText={showName || ' '}
      />
      <TextField
        id="profile-email"
        label="Email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setTouched((t) => ({ ...t, email: true }))}
        error={Boolean(showEmail)}
        helperText={showEmail || 'Used for notifications and sign-in.'}
      />
      <div>
        <Button type="submit" variant="contained">
          Save profile
        </Button>
      </div>
    </Box>
  )
}

const notificationOptions: { key: NotificationKey; label: string; description: string }[] = [
  {
    key: 'projectUpdates',
    label: 'Project updates',
    description: 'Status changes and new comments on projects you own or follow.'
  },
  {
    key: 'dueReminders',
    label: 'Due date reminders',
    description: 'A reminder three days before a project is due.'
  },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'Alert me when a project spends more than its budget.'
  },
  {
    key: 'mentions',
    label: 'Mentions',
    description: 'When someone mentions you in an update or activity note.'
  },
  {
    key: 'weeklyDigest',
    label: 'Weekly digest',
    description: 'A Monday summary of progress across all projects.'
  }
]

function NotificationSettings({
  prefs,
  onChange
}: {
  prefs: NotificationPrefs
  onChange: (prefs: NotificationPrefs) => void
}) {
  return (
    <section aria-labelledby="notifications-heading">
      <Typography id="notifications-heading" component="h2" variant="h2">
        Notifications
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Choose which emails Fieldnote sends you.
      </Typography>
      <List disablePadding>
        {notificationOptions.map((option, index) => {
          const labelId = `notif-${option.key}-label`
          const descId = `notif-${option.key}-desc`
          return (
            <Box key={option.key}>
              {index > 0 && <Divider component="div" role="presentation" />}
              <ListItem
                disableGutters
                secondaryAction={
                  <Switch
                    edge="end"
                    checked={prefs[option.key]}
                    onChange={(e) => onChange({ ...prefs, [option.key]: e.target.checked })}
                    slotProps={{ input: { 'aria-labelledby': labelId, 'aria-describedby': descId } }}
                  />
                }
                sx={{ pr: 8 }}
              >
                <ListItemText
                  primary={option.label}
                  secondary={option.description}
                  slotProps={{
                    primary: { id: labelId, sx: { fontWeight: 600 } },
                    secondary: { id: descId }
                  }}
                />
              </ListItem>
            </Box>
          )
        })}
      </List>
    </section>
  )
}

const themeOptions: { value: ThemeChoice; label: string; description: string }[] = [
  { value: 'light', label: 'Light', description: 'Bright surfaces with dark text.' },
  { value: 'dark', label: 'Dark', description: 'Dim surfaces that are easier on the eyes at night.' },
  { value: 'system', label: 'System', description: 'Follow your operating system setting.' }
]

const densityOptions: { value: Density; label: string; description: string }[] = [
  { value: 'comfortable', label: 'Comfortable', description: 'Roomier spacing and larger controls.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

function isThemeChoice(value: string): value is ThemeChoice {
  return themeOptions.some((o) => o.value === value)
}

function OptionLabel({ label, description }: { label: string; description: string }) {
  return (
    <Box sx={{ py: 0.5 }}>
      <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
    </Box>
  )
}

function AppearanceSettings({
  density,
  onDensityChange
}: {
  density: Density
  onDensityChange: (density: Density) => void
}) {
  const { mode, setMode } = useColorScheme()

  return (
    <section aria-labelledby="appearance-heading" className="settings-form">
      <div>
        <Typography id="appearance-heading" component="h2" variant="h2">
          Appearance
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Changes apply immediately.
        </Typography>
      </div>
      <FormControl component="fieldset">
        <FormLabel component="legend" sx={{ fontWeight: 600, mb: 1 }}>
          Theme
        </FormLabel>
        <RadioGroup
          name="theme"
          value={mode ?? 'system'}
          onChange={(e) => {
            if (isThemeChoice(e.target.value)) setMode(e.target.value)
          }}
        >
          {themeOptions.map((o) => (
            <FormControlLabel
              key={o.value}
              value={o.value}
              control={<Radio />}
              label={<OptionLabel label={o.label} description={o.description} />}
            />
          ))}
        </RadioGroup>
      </FormControl>
      <Divider />
      <FormControl component="fieldset">
        <FormLabel component="legend" sx={{ fontWeight: 600, mb: 1 }}>
          Density
        </FormLabel>
        <RadioGroup
          name="density"
          value={density}
          onChange={(e) => onDensityChange(e.target.value === 'compact' ? 'compact' : 'comfortable')}
        >
          {densityOptions.map((o) => (
            <FormControlLabel
              key={o.value}
              value={o.value}
              control={<Radio />}
              label={<OptionLabel label={o.label} description={o.description} />}
            />
          ))}
        </RadioGroup>
      </FormControl>
    </section>
  )
}
