import type { Dispatch, SetStateAction } from 'react'
import { App as AntApp, Button, Card, Flex, Form, Input, Radio, Switch, Tabs, Typography } from 'antd'
import type { Density, ThemeMode } from '../lib'

export interface Profile {
  name: string
  email: string
}

export interface NotificationPrefs {
  email: boolean
  mentions: boolean
  digest: boolean
  overBudget: boolean
}

interface SettingsProps {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  density: Density
  setDensity: (density: Density) => void
  profile: Profile
  setProfile: Dispatch<SetStateAction<Profile>>
  notifications: NotificationPrefs
  setNotifications: Dispatch<SetStateAction<NotificationPrefs>>
}

const NOTIFICATION_ROWS: { key: keyof NotificationPrefs; title: string; description: string }[] = [
  { key: 'email', title: 'Email updates', description: 'Send an email when a project you own changes status.' },
  { key: 'mentions', title: 'Mentions', description: 'Notify me when a teammate mentions me in a project.' },
  { key: 'digest', title: 'Weekly digest', description: 'Receive a summary of progress and activity every Monday.' },
  { key: 'overBudget', title: 'Budget alerts', description: 'Warn me when a project spends more than its budget.' }
]

function ProfileForm({ profile, setProfile }: Pick<SettingsProps, 'profile' | 'setProfile'>) {
  const { message } = AntApp.useApp()
  return (
    <Form<Profile>
      className="settings-form"
      name="profile"
      layout="vertical"
      requiredMark="optional"
      initialValues={profile}
      onFinish={(values) => {
        setProfile({ name: values.name.trim(), email: values.email.trim() })
        void message.success('Profile saved')
      }}
    >
      <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter your name' }]}>
        <Input autoComplete="name" />
      </Form.Item>
      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Enter your email address' },
          { type: 'email', message: 'Enter a valid email address' }
        ]}
      >
        <Input type="email" autoComplete="email" />
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Save
      </Button>
    </Form>
  )
}

function Notifications({ notifications, setNotifications }: Pick<SettingsProps, 'notifications' | 'setNotifications'>) {
  return (
    <ul className="plain-list settings-form" style={{ maxWidth: 640 }}>
      {NOTIFICATION_ROWS.map((row) => (
        <li key={row.key} className="setting-row" style={{ paddingBlock: 12 }}>
          <div className="setting-text">
            <Typography.Text strong id={`n-${row.key}-label`}>
              {row.title}
            </Typography.Text>
            <Typography.Text type="secondary" id={`n-${row.key}-desc`}>
              {row.description}
            </Typography.Text>
          </div>
          <Switch
            aria-labelledby={`n-${row.key}-label`}
            aria-describedby={`n-${row.key}-desc`}
            checked={notifications[row.key]}
            onChange={(checked) => setNotifications((prev) => ({ ...prev, [row.key]: checked }))}
          />
        </li>
      ))}
    </ul>
  )
}

function Appearance({ mode, setMode, density, setDensity }: Pick<SettingsProps, 'mode' | 'setMode' | 'density' | 'setDensity'>) {
  return (
    <Flex vertical gap="large">
      <Flex vertical gap="small">
        <Typography.Text strong id="theme-choice-label">
          Theme
        </Typography.Text>
        <Radio.Group
          aria-labelledby="theme-choice-label"
          value={mode}
          onChange={(e) => setMode(e.target.value as ThemeMode)}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' }
          ]}
        />
      </Flex>
      <Flex vertical gap="small">
        <Typography.Text strong id="density-choice-label">
          Density
        </Typography.Text>
        <Radio.Group
          aria-labelledby="density-choice-label"
          value={density}
          onChange={(e) => setDensity(e.target.value as Density)}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' }
          ]}
        />
        <Typography.Text type="secondary">Compact density tightens spacing and control sizes across the app.</Typography.Text>
      </Flex>
    </Flex>
  )
}

export function Settings(props: SettingsProps) {
  return (
    <Flex vertical gap="large">
      <Typography.Title level={1} style={{ margin: 0 }}>
        Settings
      </Typography.Title>
      <Card>
        <Tabs
          items={[
            { key: 'profile', label: 'Profile', children: <ProfileForm profile={props.profile} setProfile={props.setProfile} /> },
            {
              key: 'notifications',
              label: 'Notifications',
              children: <Notifications notifications={props.notifications} setNotifications={props.setNotifications} />
            },
            {
              key: 'appearance',
              label: 'Appearance',
              children: (
                <Appearance mode={props.mode} setMode={props.setMode} density={props.density} setDensity={props.setDensity} />
              )
            }
          ]}
        />
      </Card>
    </Flex>
  )
}
