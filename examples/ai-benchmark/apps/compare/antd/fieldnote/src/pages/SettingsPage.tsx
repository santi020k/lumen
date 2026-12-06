import { Fragment } from 'react'
import { App, Button, Card, Divider, Flex, Form, Input, Radio, Switch, Tabs, Typography } from 'antd'
import { PageHeader } from '../components/common'
import type { Density, ThemeMode } from '../theme'

export interface Profile {
  name: string
  email: string
}

export interface NotificationPrefs {
  dueSoon: boolean
  budgetAlerts: boolean
  statusChanges: boolean
  weeklyDigest: boolean
}

interface SettingsPageProps {
  profile: Profile
  onProfileSave: (profile: Profile) => void
  notifications: NotificationPrefs
  onNotificationsChange: (prefs: NotificationPrefs) => void
  themeMode: ThemeMode
  onThemeModeChange: (mode: ThemeMode) => void
  density: Density
  onDensityChange: (density: Density) => void
}

const NOTIFICATION_OPTIONS: { key: keyof NotificationPrefs; title: string; description: string }[] = [
  {
    key: 'dueSoon',
    title: 'Due date reminders',
    description: 'Get a reminder three days before a project you own is due.'
  },
  {
    key: 'budgetAlerts',
    title: 'Budget alerts',
    description: 'Be notified as soon as a project spends more than its budget.'
  },
  {
    key: 'statusChanges',
    title: 'Status changes',
    description: 'Hear when any project moves between planning, active, at risk and done.'
  },
  {
    key: 'weeklyDigest',
    title: 'Weekly digest',
    description: 'A Monday morning email summarising progress across all projects.'
  }
]

const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system']
const DENSITIES: readonly Density[] = ['comfortable', 'compact']

// antd types RadioChangeEvent values loosely, so narrow them before updating typed state.
const isThemeMode = (value: unknown): value is ThemeMode => THEME_MODES.some((mode) => mode === value)
const isDensity = (value: unknown): value is Density => DENSITIES.some((density) => density === value)

const SectionHeading =({ id, title, description }: { id: string; title: string; description: string }) => (
  <div className="fn-section-heading">
    <Typography.Title level={2} id={id} className="fn-flush">
      {title}
    </Typography.Title>
    <Typography.Paragraph type="secondary" className="fn-flush">
      {description}
    </Typography.Paragraph>
  </div>
)

function ProfileTab({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const { message } = App.useApp()
  const [form] = Form.useForm<Profile>()

  return (
    <section aria-labelledby="profile-heading" className="fn-settings-panel">
      <SectionHeading id="profile-heading" title="Profile" description="How you appear to teammates across Fieldnote." />
      <Form<Profile>
        form={form}
        name="profile"
        layout="vertical"
        initialValues={profile}
        scrollToFirstError={{ focus: true }}
        onFinish={(values) => {
          onSave({ name: values.name.trim(), email: values.email.trim() })
          message.success('Profile saved')
        }}
        className="fn-narrow-form"
      >
        <Form.Item
          label="Full name"
          name="name"
          rules={[
            { required: true, whitespace: true, message: 'Enter your name.' },
            { max: 60, message: 'Keep your name under 60 characters.' }
          ]}
        >
          <Input autoComplete="name" />
        </Form.Item>
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: 'Enter your email address.' },
            { type: 'email', message: 'Enter a valid email address, like name@example.com.' }
          ]}
        >
          <Input type="email" autoComplete="email" />
        </Form.Item>
        <Flex gap="small">
          <Button type="primary" htmlType="submit">
            Save profile
          </Button>
          <Button htmlType="button" onClick={() => form.resetFields()}>
            Reset
          </Button>
        </Flex>
      </Form>
    </section>
  )
}

function NotificationsTab({
  value,
  onChange
}: {
  value: NotificationPrefs
  onChange: (prefs: NotificationPrefs) => void
}) {
  const { message } = App.useApp()

  return (
    <section aria-labelledby="notifications-heading" className="fn-settings-panel">
      <SectionHeading
        id="notifications-heading"
        title="Notifications"
        description="Choose which updates Fieldnote sends you."
      />
      <div className="fn-narrow-form">
        {NOTIFICATION_OPTIONS.map((option, index) => (
          <Fragment key={option.key}>
            {index > 0 && <Divider className="fn-divider-tight" />}
            <Flex justify="space-between" align="flex-start" gap="large">
              <div className="fn-min-0">
                <Typography.Text strong id={`notify-${option.key}-label`}>
                  {option.title}
                </Typography.Text>
                <Typography.Paragraph type="secondary" id={`notify-${option.key}-desc`} className="fn-flush">
                  {option.description}
                </Typography.Paragraph>
              </div>
              <Switch
                checked={value[option.key]}
                aria-labelledby={`notify-${option.key}-label`}
                aria-describedby={`notify-${option.key}-desc`}
                onChange={(checked) => {
                  onChange({ ...value, [option.key]: checked })
                  message.success(`${option.title} turned ${checked ? 'on' : 'off'}`)
                }}
              />
            </Flex>
          </Fragment>
        ))}
      </div>
    </section>
  )
}

function AppearanceTab({
  themeMode,
  onThemeModeChange,
  density,
  onDensityChange
}: Pick<SettingsPageProps, 'themeMode' | 'onThemeModeChange' | 'density' | 'onDensityChange'>) {
  return (
    <section aria-labelledby="appearance-heading" className="fn-settings-panel">
      <SectionHeading
        id="appearance-heading"
        title="Appearance"
        description="Personalise how Fieldnote looks on this device."
      />
      <Flex vertical gap="large">
        <div>
          <Typography.Title level={3} id="theme-choice-label" className="fn-subheading">
            Theme
          </Typography.Title>
          <Typography.Paragraph type="secondary" id="theme-choice-desc">
            System follows your operating system’s light or dark setting.
          </Typography.Paragraph>
          <Radio.Group
            aria-labelledby="theme-choice-label"
            aria-describedby="theme-choice-desc"
            optionType="button"
            value={themeMode}
            onChange={(event) => {
              const next: unknown = event.target.value
              if (isThemeMode(next)) onThemeModeChange(next)
            }}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'system', label: 'System' }
            ]}
          />
        </div>
        <div>
          <Typography.Title level={3} id="density-choice-label" className="fn-subheading">
            Density
          </Typography.Title>
          <Typography.Paragraph type="secondary" id="density-choice-desc">
            Compact tightens spacing and control sizes so more fits on screen.
          </Typography.Paragraph>
          <Radio.Group
            aria-labelledby="density-choice-label"
            aria-describedby="density-choice-desc"
            optionType="button"
            value={density}
            onChange={(event) => {
              const next: unknown = event.target.value
              if (isDensity(next)) onDensityChange(next)
            }}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' }
            ]}
          />
        </div>
      </Flex>
    </section>
  )
}

export function SettingsPage(props: SettingsPageProps) {
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, notifications and appearance." />
      <Card className="fn-section">
        <Tabs
          defaultActiveKey="profile"
          items={[
            {
              key: 'profile',
              label: 'Profile',
              children: <ProfileTab profile={props.profile} onSave={props.onProfileSave} />
            },
            {
              key: 'notifications',
              label: 'Notifications',
              children: <NotificationsTab value={props.notifications} onChange={props.onNotificationsChange} />
            },
            {
              key: 'appearance',
              label: 'Appearance',
              children: (
                <AppearanceTab
                  themeMode={props.themeMode}
                  onThemeModeChange={props.onThemeModeChange}
                  density={props.density}
                  onDensityChange={props.onDensityChange}
                />
              )
            }
          ]}
        />
      </Card>
    </>
  )
}
