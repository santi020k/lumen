import { Divider, Stack, Switch } from '@mantine/core'
import { Fragment } from 'react'
import type { NotificationKey, NotificationSettings } from '../../types'
import { SectionTitle } from './SectionTitle'

const OPTIONS: { key: NotificationKey; label: string; description: string }[] = [
  { key: 'mentions', label: 'Mentions', description: 'Email me when a teammate mentions me in a project.' },
  {
    key: 'statusChanges',
    label: 'Status changes',
    description: 'Email me when a project I own moves to a new status.'
  },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'Email me as soon as a project I follow spends more than its budget.'
  },
  { key: 'weeklyDigest', label: 'Weekly digest', description: 'A Monday summary of progress across all projects.' },
  { key: 'productNews', label: 'Product news', description: 'Occasional updates about new Fieldnote features.' }
]

interface NotificationsTabProps {
  settings: NotificationSettings
  onChange: (settings: NotificationSettings) => void
}

export function NotificationsTab({ settings, onChange }: NotificationsTabProps) {
  return (
    <Stack gap="lg" component="section" aria-labelledby="notifications-heading">
      <SectionTitle
        id="notifications-heading"
        title="Notifications"
        description="Choose which emails Fieldnote sends you. Changes apply right away."
      />
      <Stack gap="md">
        {OPTIONS.map((option, index) => (
          <Fragment key={option.key}>
            {index > 0 && <Divider />}
            <Switch
              label={option.label}
              description={option.description}
              checked={settings[option.key]}
              onChange={(event) => onChange({ ...settings, [option.key]: event.currentTarget.checked })}
            />
          </Fragment>
        ))}
      </Stack>
    </Stack>
  )
}
