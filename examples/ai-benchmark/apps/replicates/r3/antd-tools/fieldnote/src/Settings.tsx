import { App, Button, Form, Input, Listy, Radio, Switch, Tabs, Typography } from 'antd'
import type { Density, NotificationPrefs, Profile, ThemeMode } from './lib'

interface Props {
  profile: Profile
  onProfile: (p: Profile) => void
  prefs: NotificationPrefs
  onPrefs: (p: NotificationPrefs) => void
  mode: ThemeMode
  onMode: (m: ThemeMode) => void
  density: Density
  onDensity: (d: Density) => void
}

interface PrefItem {
  key: keyof NotificationPrefs
  label: string
  description: string
}

const prefItems: PrefItem[] = [
  { key: 'updates', label: 'Project updates', description: 'Get notified when a project changes status or progress.' },
  { key: 'budget', label: 'Budget alerts', description: 'Get notified when spending goes over a project budget.' },
  { key: 'reminders', label: 'Due-date reminders', description: 'Receive a reminder three days before a project is due.' },
  { key: 'digest', label: 'Weekly digest', description: 'Receive a summary of all projects every Monday morning.' }
]

export function Settings(props: Props) {
  const { message } = App.useApp()
  const { profile, onProfile, prefs, onPrefs, mode, onMode, density, onDensity } = props

  return (
    <div className="page">
      <Typography.Title level={1}>Settings</Typography.Title>
      <Tabs
        defaultActiveKey="profile"
        items={[
          {
            key: 'profile',
            label: 'Profile',
            children: (
              <Form<Profile>
                className="settings-form"
                name="profile"
                layout="vertical"
                initialValues={profile}
                onFinish={values => {
                  onProfile(values)
                  message.success('Profile saved')
                }}
              >
                <Form.Item
                  name="name"
                  label="Name"
                  rules={[{ required: true, whitespace: true, message: 'Enter your name' }]}
                >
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
          },
          {
            key: 'notifications',
            label: 'Notifications',
            children: (
              <Listy<PrefItem>
                items={prefItems}
                rowKey="key"
                itemRender={item => (
                  <div className="pref-row">
                    <div className="text">
                      <Typography.Text strong id={`pref-${item.key}-label`}>
                        {item.label}
                      </Typography.Text>
                      <Typography.Text type="secondary" id={`pref-${item.key}-desc`}>
                        {item.description}
                      </Typography.Text>
                    </div>
                    <Switch
                      checked={prefs[item.key]}
                      onChange={checked => onPrefs({ ...prefs, [item.key]: checked })}
                      aria-labelledby={`pref-${item.key}-label`}
                      aria-describedby={`pref-${item.key}-desc`}
                    />
                  </div>
                )}
              />
            )
          },
          {
            key: 'appearance',
            label: 'Appearance',
            children: (
              <div>
                <div className="settings-group">
                  <Typography.Text strong id="theme-label">
                    Theme
                  </Typography.Text>
                  <Radio.Group
                    aria-labelledby="theme-label"
                    optionType="button"
                    value={mode}
                    onChange={e => onMode(e.target.value as ThemeMode)}
                    options={[
                      { value: 'light', label: 'Light' },
                      { value: 'dark', label: 'Dark' },
                      { value: 'system', label: 'System' }
                    ]}
                  />
                </div>
                <div className="settings-group">
                  <Typography.Text strong id="density-label">
                    Density
                  </Typography.Text>
                  <Radio.Group
                    aria-labelledby="density-label"
                    optionType="button"
                    value={density}
                    onChange={e => onDensity(e.target.value as Density)}
                    options={[
                      { value: 'comfortable', label: 'Comfortable' },
                      { value: 'compact', label: 'Compact' }
                    ]}
                  />
                </div>
              </div>
            )
          }
        ]}
      />
    </div>
  )
}
