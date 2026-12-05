import { Form, Input, Modal, Radio } from 'antd'
import { accessOptions, type AccessLevel } from '../lib'

const focusable = { trap: true, focusTriggerAfterClose: false }

export interface InviteValues {
  email: string
  access: AccessLevel
  message?: string
}

interface InviteProps {
  open: boolean
  existingEmails: string[]
  onCancel: () => void
  onSubmit: (values: InviteValues) => void
  afterClose: () => void
}

const INVITE_FORM_ID = 'invite-form'

export function InviteModal({ open, existingEmails, onCancel, onSubmit, afterClose }: InviteProps) {
  return (
    <Modal
      title="Invite member"
      open={open}
      onCancel={onCancel}
      afterClose={afterClose}
      okText="Send invitation"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit', form: INVITE_FORM_ID }}
      destroyOnHidden
      focusable={focusable}
      keyboard
    >
      <Form<InviteValues>
        id={INVITE_FORM_ID}
        name="invite"
        layout="vertical"
        initialValues={{ access: 'viewer' }}
        onFinish={onSubmit}
        requiredMark="optional"
        preserve={false}
      >
        <Form.Item
          label="Email"
          name="email"
          validateFirst
          rules={[
            { required: true, whitespace: true, message: 'Enter an email address' },
            { type: 'email', message: 'Enter a valid email address' },
            {
              validator: (_, value: string | undefined) =>
                value && existingEmails.includes(value.trim().toLowerCase())
                  ? Promise.reject(new Error('This person is already on the team'))
                  : Promise.resolve()
            }
          ]}
        >
          <Input autoFocus type="email" autoComplete="off" placeholder="name@example.com" />
        </Form.Item>
        <Form.Item label="Access level" name="access" rules={[{ required: true, message: 'Choose an access level' }]}>
          <Radio.Group aria-label="Access level" options={accessOptions} />
        </Form.Item>
        <Form.Item label="Message" name="message">
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  )
}

interface AccessProps {
  open: boolean
  name: string
  current: AccessLevel
  onCancel: () => void
  onSubmit: (access: AccessLevel) => void
  afterClose: () => void
}

interface AccessValues {
  access: AccessLevel
}

const ACCESS_FORM_ID = 'access-form'

export function AccessModal({ open, name, current, onCancel, onSubmit, afterClose }: AccessProps) {
  return (
    <Modal
      title={`Change access for ${name}`}
      open={open}
      onCancel={onCancel}
      afterClose={afterClose}
      okText="Save changes"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit', form: ACCESS_FORM_ID }}
      destroyOnHidden
      focusable={focusable}
      keyboard
    >
      <Form<AccessValues>
        id={ACCESS_FORM_ID}
        name="access"
        layout="vertical"
        initialValues={{ access: current }}
        onFinish={(v) => onSubmit(v.access)}
        preserve={false}
      >
        <Form.Item label="Access level" name="access" rules={[{ required: true, message: 'Choose an access level' }]}>
          <Radio.Group aria-label="Access level" options={accessOptions} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
