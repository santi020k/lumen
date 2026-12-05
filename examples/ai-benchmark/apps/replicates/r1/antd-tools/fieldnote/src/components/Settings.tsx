import { useState } from 'react'
import { App as AntApp, Button, Card, Form, Input, Listy, Radio, Switch, Tabs, Typography } from 'antd'
import type { Density, ThemeMode } from '../lib'

const { Title, Text } = Typography

interface Props {
  themeMode: ThemeMode
  setThemeMode: (m: ThemeMode) => void
  density: Density
  setDensity: (d: Density) => void
}

interface ProfileValues {
  name: string
  email: string
}

const notificationDefs = [
  { key: 'comments', label: 'Comments and mentions', description: 'Notify me when someone mentions me or replies to my comment.' },
  { key: 'due', label: 'Due date reminders', description: 'Send a reminder two days before a project is due.' },
  { key: 'budget', label: 'Budget alerts', description: 'Alert me when a project spends more than its budget.' },
  { key: 'digest', label: 'Weekly digest', description: 'Email a summary of project progress every Monday.' }
] as const

type NotificationKey = (typeof notificationDefs)[number]['key']

function ProfileTab() {
  const { message } = AntApp.useApp()
  return (
    <Form<ProfileValues>
      className="narrow"
      name="profile"
      layout="vertical"
      initialValues={{ name: 'Ana Ríos', email: 'ana@example.com' }}
      onFinish={() => message.success('Profile saved')}
    >
      <Form.Item label="Name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter your name' }]}>
        <Input autoComplete="name" />
      </Form.Item>
      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, message: 'Enter your email address' },
          { type: 'email', message: 'Enter a valid email address' }
        ]}
      >
        <Input autoComplete="email" inputMode="email" />
      </Form.Item>
      <Button type="primary" htmlType="submit">Save</Button>
    </Form>
  )
}

function NotificationsTab() {
  const [enabled, setEnabled] = useState<Record<NotificationKey, boolean>>({
    comments: true,
    due: true,
    budget: true,
    digest: false
  })
  return (
    <Listy<(typeof notificationDefs)[number]>
      items={[...notificationDefs]}
      rowKey="key"
      itemRender={(n) => (
        <div className="list-row">
          <div className="setting-row">
            <div>
              <Text strong id={`n-${n.key}-label`}>{n.label}</Text>
              <Text type="secondary" id={`n-${n.key}-desc`}>{n.description}</Text>
            </div>
            <Switch
              checked={enabled[n.key]}
              onChange={(v) => setEnabled((prev) => ({ ...prev, [n.key]: v }))}
              aria-labelledby={`n-${n.key}-label`}
              aria-describedby={`n-${n.key}-desc`}
            />
          </div>
        </div>
      )}
    />
  )
}

function AppearanceTab({ themeMode, setThemeMode, density, setDensity }: Props) {
  return (
    <Form layout="vertical" className="narrow" name="appearance">
      <Form.Item label="Theme" extra="System follows your device setting.">
        <Radio.Group
          aria-label="Theme"
          optionType="button"
          value={themeMode}
          onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' }
          ]}
        />
      </Form.Item>
      <Form.Item label="Density" extra="Compact reduces spacing and control sizes.">
        <Radio.Group
          aria-label="Density"
          optionType="button"
          value={density}
          onChange={(e) => setDensity(e.target.value as Density)}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' }
          ]}
        />
      </Form.Item>
    </Form>
  )
}

export function Settings(props: Props) {
  return (
    <div className="page">
      <Title level={1} className="page-title">Settings</Title>
      <Card>
        <Tabs
          items={[
            { key: 'profile', label: 'Profile', children: <ProfileTab /> },
            { key: 'notifications', label: 'Notifications', children: <NotificationsTab /> },
            { key: 'appearance', label: 'Appearance', children: <AppearanceTab {...props} /> }
          ]}
        />
      </Card>
    </div>
  )
}
