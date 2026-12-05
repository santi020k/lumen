import { useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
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
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { PageHeader } from '../components/common'
import { useToast } from '../components/ToastProvider'
import type { Density } from '../theme'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'projectUpdates' | 'budgetAlerts' | 'mentions' | 'weeklyDigest' | 'productNews'

export type NotificationSettings = Record<NotificationKey, boolean>

const notificationOptions: Array<{ key: NotificationKey; label: string; description: string }> = [
  {
    key: 'projectUpdates',
    label: 'Project updates',
    description: 'Status changes, new owners and due date changes on projects you follow.'
  },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'A heads-up when a project passes 90% of its budget or goes over it.'
  },
  {
    key: 'mentions',
    label: 'Mentions',
    description: 'When a teammate mentions you in a comment or activity note.'
  },
  {
    key: 'weeklyDigest',
    label: 'Weekly digest',
    description: 'A Monday morning summary of progress, risks and spending.'
  },
  {
    key: 'productNews',
    label: 'Product news',
    description: 'Occasional announcements about new Fieldnote features.'
  }
]

type TabKey = 'profile' | 'notifications' | 'appearance'

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: 'profile', label: 'Profile' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'appearance', label: 'Appearance' }
]

interface SettingsProps {
  profile: Profile
  onSaveProfile: (profile: Profile) => void
  notifications: NotificationSettings
  onToggleNotification: (key: NotificationKey, value: boolean) => void
  density: Density
  onDensityChange: (density: Density) => void
}

export function Settings(props: SettingsProps) {
  const [tab, setTab] = useState<TabKey>('profile')

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, notifications and how Fieldnote looks." />
      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tab}
            onChange={(_e, value: TabKey) => setTab(value)}
            aria-label="Settings sections"
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
          >
            {tabs.map((t) => (
              <Tab
                key={t.key}
                value={t.key}
                label={t.label}
                id={`settings-tab-${t.key}`}
                aria-controls={`settings-panel-${t.key}`}
              />
            ))}
          </Tabs>
        </Box>
        <TabPanel tabKey="profile" active={tab}>
          <ProfilePanel profile={props.profile} onSave={props.onSaveProfile} />
        </TabPanel>
        <TabPanel tabKey="notifications" active={tab}>
          <NotificationsPanel values={props.notifications} onToggle={props.onToggleNotification} />
        </TabPanel>
        <TabPanel tabKey="appearance" active={tab}>
          <AppearancePanel density={props.density} onDensityChange={props.onDensityChange} />
        </TabPanel>
      </Card>
    </>
  )
}

function TabPanel({ tabKey, active, children }: { tabKey: TabKey; active: TabKey; children: ReactNode }) {
  const hidden = tabKey !== active
  return (
    <div
      role="tabpanel"
      id={`settings-panel-${tabKey}`}
      aria-labelledby={`settings-tab-${tabKey}`}
      hidden={hidden}
    >
      {/* Keep panels mounted so unsaved input survives tab switches. */}
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>{children}</CardContent>
    </div>
  )
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateProfile(p: Profile): Partial<Record<keyof Profile, string>> {
  const errors: Partial<Record<keyof Profile, string>> = {}
  if (!p.name.trim()) errors.name = 'Enter your name.'
  if (!p.email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(p.email.trim())) errors.email = 'Enter an email address like name@example.com.'
  return errors
}

function ProfilePanel({ profile, onSave }: { profile: Profile; onSave: (p: Profile) => void }) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const showToast = useToast()
  const [draft, setDraft] = useState<Profile>(profile)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateProfile(draft) : {}

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateProfile(draft)).length > 0) {
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    const saved = { name: draft.name.trim(), email: draft.email.trim() }
    setDraft(saved)
    setSubmitted(false)
    onSave(saved)
    showToast('Profile saved')
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} aria-labelledby={`${id}-heading`}>
      <Typography id={`${id}-heading`} component="h2" variant="h2">
        Profile
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
        This is how teammates see you across Fieldnote.
      </Typography>
      <Stack spacing={2.5} sx={{ maxWidth: 480 }}>
        <TextField
          id={`${id}-name`}
          label="Full name"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          required
          fullWidth
          autoComplete="name"
          error={Boolean(errors.name)}
          helperText={errors.name}
        />
        <TextField
          id={`${id}-email`}
          type="email"
          label="Email"
          value={draft.email}
          onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
          required
          fullWidth
          autoComplete="email"
          error={Boolean(errors.email)}
          helperText={errors.email ?? 'Used for notifications and sign-in.'}
        />
        <Box>
          <Button type="submit" variant="contained">
            Save profile
          </Button>
        </Box>
      </Stack>
    </form>
  )
}

function NotificationsPanel({
  values,
  onToggle
}: {
  values: NotificationSettings
  onToggle: (key: NotificationKey, value: boolean) => void
}) {
  const id = useId()
  return (
    <section aria-labelledby={`${id}-heading`}>
      <Typography id={`${id}-heading`} component="h2" variant="h2">
        Notifications
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1 }}>
        Choose which emails Fieldnote sends you. Changes apply immediately.
      </Typography>
      <List disablePadding>
        {notificationOptions.map((opt, index) => {
          const inputId = `${id}-${opt.key}`
          const labelId = `${inputId}-label`
          const descId = `${inputId}-desc`
          return (
            <ListItem
              key={opt.key}
              disableGutters
              divider={index < notificationOptions.length - 1}
              sx={{ py: 1.5, gap: 2, alignItems: 'center' }}
            >
              <ListItemText
                sx={{ my: 0 }}
                primary={
                  <label id={labelId} htmlFor={inputId}>
                    {opt.label}
                  </label>
                }
                secondary={<span id={descId}>{opt.description}</span>}
                slotProps={{ primary: { sx: { fontWeight: 500 } } }}
              />
              <Switch
                id={inputId}
                checked={values[opt.key]}
                onChange={(e) => onToggle(opt.key, e.target.checked)}
                edge="end"
                slotProps={{ input: { 'aria-labelledby': labelId, 'aria-describedby': descId } }}
              />
            </ListItem>
          )
        })}
      </List>
    </section>
  )
}

type ModeChoice = 'light' | 'dark' | 'system'

function isModeChoice(value: string): value is ModeChoice {
  return value === 'light' || value === 'dark' || value === 'system'
}

function AppearancePanel({
  density,
  onDensityChange
}: {
  density: Density
  onDensityChange: (d: Density) => void
}) {
  const id = useId()
  const { mode, setMode } = useColorScheme()

  return (
    <section aria-labelledby={`${id}-heading`}>
      <Typography id={`${id}-heading`} component="h2" variant="h2">
        Appearance
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
        Personalize the theme and spacing. Changes apply across the whole app.
      </Typography>
      <Stack spacing={3}>
        <FormControl component="fieldset">
          <FormLabel component="legend" id={`${id}-theme`}>
            Theme
          </FormLabel>
          <RadioGroup
            row
            aria-labelledby={`${id}-theme`}
            name="theme-mode"
            value={mode ?? 'system'}
            onChange={(_e, value) => {
              if (isModeChoice(value)) setMode(value)
            }}
          >
            <FormControlLabel value="light" control={<Radio />} label="Light" />
            <FormControlLabel value="dark" control={<Radio />} label="Dark" />
            <FormControlLabel value="system" control={<Radio />} label="Match system" />
          </RadioGroup>
        </FormControl>

        <FormControl component="fieldset">
          <FormLabel component="legend" id={`${id}-density`}>
            Density
          </FormLabel>
          <RadioGroup
            aria-labelledby={`${id}-density`}
            aria-describedby={`${id}-density-help`}
            name="density"
            value={density}
            onChange={(_e, value) => onDensityChange(value === 'compact' ? 'compact' : 'comfortable')}
          >
            <FormControlLabel value="comfortable" control={<Radio />} label="Comfortable — roomier spacing" />
            <FormControlLabel value="compact" control={<Radio />} label="Compact — fit more on screen" />
          </RadioGroup>
          <Typography id={`${id}-density-help`} variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Compact tightens padding, gaps, tables and form controls.
          </Typography>
        </FormControl>
      </Stack>
    </section>
  )
}
