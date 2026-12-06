import { Form, Input, Modal, Radio } from 'antd'
import { ACCESS_OPTIONS, type AccessLevel, type TeamMember } from '../team'

export interface InviteFormValues {
  email: string
  access: AccessLevel
  message?: string
}

interface InviteMemberModalProps {
  open: boolean
  existingEmails: string[]
  onCancel: () => void
  onSubmit: (values: InviteFormValues) => void
  afterClose: () => void
}

export function InviteMemberModal({ open, existingEmails, onCancel, onSubmit, afterClose }: InviteMemberModalProps) {
  const [form] = Form.useForm<InviteFormValues>()

  return (
    <Modal
      open={open}
      title="Invite member"
      okText="Send invitation"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit' }}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      modalRender={(dom) => (
        <Form<InviteFormValues>
          form={form}
          layout="vertical"
          name="invite-form"
          initialValues={{ access: 'viewer' }}
          clearOnDestroy
          onFinish={(values) =>
            onSubmit({ ...values, email: values.email.trim().toLowerCase(), message: values.message?.trim() })
          }
          scrollToFirstError={{ focus: true }}
        >
          {dom}
        </Form>
      )}
    >
      <Form.Item<InviteFormValues>
        label="Email"
        name="email"
        validateFirst
        rules={[
          { required: true, whitespace: true, message: 'Enter an email address.' },
          { type: 'email', transform: (v: unknown) => (typeof v === 'string' ? v.trim() : v), message: 'Enter a valid email address, like name@example.com.' },
          {
            validator: (_rule, value: unknown) => {
              const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
              return existingEmails.includes(email)
                ? Promise.reject(new Error('This person has already been invited.'))
                : Promise.resolve()
            }
          }
        ]}
      >
        <Input type="email" autoFocus autoComplete="off" />
      </Form.Item>

      <Form.Item<InviteFormValues>
        label={<span id="invite-access-label">Access level</span>}
        name="access"
        rules={[{ required: true, message: 'Choose an access level.' }]}
      >
        <Radio.Group aria-labelledby="invite-access-label" orientation="vertical" options={ACCESS_OPTIONS} />
      </Form.Item>

      <Form.Item<InviteFormValues> label="Message" name="message" extra="Optional">
        <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={500} showCount />
      </Form.Item>
    </Modal>
  )
}

interface AccessFormValues {
  access: AccessLevel
}

interface ChangeAccessModalProps {
  open: boolean
  member: TeamMember | null
  onCancel: () => void
  onSubmit: (access: AccessLevel) => void
  afterClose: () => void
}

export function ChangeAccessModal({ open, member, onCancel, onSubmit, afterClose }: ChangeAccessModalProps) {
  const [form] = Form.useForm<AccessFormValues>()

  return (
    <Modal
      open={open}
      title={member ? `Change access for ${member.name}` : 'Change access'}
      okText="Save access"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit' }}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      modalRender={(dom) => (
        <Form<AccessFormValues>
          form={form}
          layout="vertical"
          name="access-form"
          initialValues={{ access: member?.access ?? 'viewer' }}
          clearOnDestroy
          onFinish={(values) => onSubmit(values.access)}
        >
          {dom}
        </Form>
      )}
    >
      <Form.Item<AccessFormValues>
        label={<span id="change-access-label">Access level</span>}
        name="access"
        rules={[{ required: true, message: 'Choose an access level.' }]}
      >
        <Radio.Group aria-labelledby="change-access-label" orientation="vertical" options={ACCESS_OPTIONS} />
      </Form.Item>
    </Modal>
  )
}
