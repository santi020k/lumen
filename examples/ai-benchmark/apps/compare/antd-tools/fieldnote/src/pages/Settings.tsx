import { useState } from 'react'
import { App, Button, Card, Divider, Flex, Form, Input, Radio, Switch, Tabs, Typography } from 'antd'
import type { Density, ThemePreference } from '../theme'
import { PageHeader } from '../components/PageHeader'

interface SettingsProps {
  themePreference: ThemePreference
  onThemePreferenceChange: (value: ThemePreference) => void
  density: Density
  onDensityChange: (value: Density) => void
}

export function Settings(props: SettingsProps) {
  const [activeKey, setActiveKey] = useState('profile')

  return (
    <div className="page">
      <PageHeader title="Settings" description="Manage your profile, notifications and how Fieldnote looks." />
      <Card>
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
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

interface ProfileValues {
  name: string
  email: string
}

function ProfileTab() {
  const { message } = App.useApp()
  const [form] = Form.useForm<ProfileValues>()

  return (
    <section aria-labelledby="profile-heading" className="settings-section">
      <Typography.Title level={2} id="profile-heading" style={{ marginTop: 0, fontSize: 18 }}>
        Profile
      </Typography.Title>
      <Form<ProfileValues>
        form={form}
        layout="vertical"
        name="profile"
        initialValues={{ name: 'Ana Ríos', email: 'ana.rios@fieldnote.example' }}
        onFinish={() => message.success('Profile saved')}
        scrollToFirstError={{ focus: true }}
        className="settings-form"
      >
        <Form.Item<ProfileValues>
          label="Name"
          name="name"
          rules={[
            { required: true, whitespace: true, message: 'Enter your name.' },
            { max: 60, message: 'Use 60 characters or fewer.' }
          ]}
        >
          <Input autoComplete="name" />
        </Form.Item>
        <Form.Item<ProfileValues>
          label="Email"
          name="email"
          rules={[
            { required: true, message: 'Enter your email address.' },
            { type: 'email', message: 'Enter a valid email address, like name@example.com.' }
          ]}
        >
          <Input type="email" autoComplete="email" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">
            Save profile
          </Button>
        </Form.Item>
      </Form>
    </section>
  )
}

interface NotificationSetting {
  key: string
  title: string
  description: string
}

const NOTIFICATION_SETTINGS: NotificationSetting[] = [
  { key: 'mentions', title: 'Mentions', description: 'Email me when someone mentions me in a project note.' },
  { key: 'status', title: 'Status changes', description: 'Notify me when a project I own changes status.' },
  { key: 'budget', title: 'Budget alerts', description: 'Warn me when a project’s spend goes over its budget.' },
  { key: 'due', title: 'Due date reminders', description: 'Remind me three days before a project is due.' },
  { key: 'digest', title: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' }
]

function NotificationsTab() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    mentions: true,
    status: true,
    budget: true,
    due: false,
    digest: false
  })

  return (
    <section aria-labelledby="notifications-heading" className="settings-section">
      <Typography.Title level={2} id="notifications-heading" style={{ marginTop: 0, fontSize: 18 }}>
        Notifications
      </Typography.Title>
      {NOTIFICATION_SETTINGS.map((setting, index) => (
        <div key={setting.key}>
          {index > 0 && <Divider style={{ margin: 'var(--fn-row-gap) 0' }} />}
          <Flex justify="space-between" align="center" gap="middle">
            <div className="setting-text">
              <label htmlFor={`notify-${setting.key}`}>
                <Typography.Text strong>{setting.title}</Typography.Text>
              </label>
              <Typography.Paragraph type="secondary" id={`notify-${setting.key}-desc`} style={{ margin: 0 }}>
                {setting.description}
              </Typography.Paragraph>
            </div>
            <Switch
              id={`notify-${setting.key}`}
              aria-describedby={`notify-${setting.key}-desc`}
              checked={enabled[setting.key] ?? false}
              onChange={(checked) => setEnabled((prev) => ({ ...prev, [setting.key]: checked }))}
            />
          </Flex>
        </div>
      ))}
    </section>
  )
}

function AppearanceTab({ themePreference, onThemePreferenceChange, density, onDensityChange }: SettingsProps) {
  return (
    <section aria-labelledby="appearance-heading" className="settings-section">
      <Typography.Title level={2} id="appearance-heading" style={{ marginTop: 0, fontSize: 18 }}>
        Appearance
      </Typography.Title>
      <Flex vertical gap="large">
        <fieldset className="fieldset">
          <legend>
            <Typography.Text strong>Theme</Typography.Text>
          </legend>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
            System follows your device’s light or dark setting.
          </Typography.Paragraph>
          <Radio.Group
            name="theme"
            value={themePreference}
            onChange={(e) => {
              const value: unknown = e.target.value
              if (value === 'light' || value === 'dark' || value === 'system') onThemePreferenceChange(value)
            }}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'system', label: 'System' }
            ]}
          />
        </fieldset>
        <fieldset className="fieldset">
          <legend>
            <Typography.Text strong>Density</Typography.Text>
          </legend>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
            Compact tightens spacing and control sizes to fit more on screen.
          </Typography.Paragraph>
          <Radio.Group
            name="density"
            value={density}
            onChange={(e) => {
              const value: unknown = e.target.value
              if (value === 'comfortable' || value === 'compact') onDensityChange(value)
            }}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' }
            ]}
          />
        </fieldset>
      </Flex>
    </section>
  )
}
