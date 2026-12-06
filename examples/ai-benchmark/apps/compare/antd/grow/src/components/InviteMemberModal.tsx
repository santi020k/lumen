import { Form, Input, Modal } from 'antd'
import type { AccessLevel } from '../lib/team'
import { AccessLevelField } from './AccessLevelField'

export interface InviteValues {
  email: string
  access: AccessLevel
  message?: string
}

interface InviteMemberModalProps {
  open: boolean
  /** Lower-cased emails already on the team, used to block duplicate invitations. */
  existingEmails: ReadonlySet<string>
  onCancel: () => void
  onSubmit: (values: InviteValues) => void
  afterClose: () => void
}

export function InviteMemberModal({ open, existingEmails, onCancel, onSubmit, afterClose }: InviteMemberModalProps) {
  const [form] = Form.useForm<InviteValues>()

  return (
    <Modal
      open={open}
      title="Invite member"
      okText="Send invitation"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      width={560}
    >
      <Form<InviteValues>
        form={form}
        name="invite"
        layout="vertical"
        initialValues={{ access: 'viewer' }}
        onFinish={(values) =>
          onSubmit({ email: values.email.trim(), access: values.access, message: values.message?.trim() })
        }
        scrollToFirstError={{ focus: true }}
        requiredMark="optional"
        className="fn-modal-form"
      >
        <Form.Item
          label="Email"
          name="email"
          validateFirst
          rules={[
            { required: true, whitespace: true, message: 'Enter an email address.' },
            { type: 'email', message: 'Enter a valid email address, like name@example.com.' },
            {
              validator: (_rule, value: unknown) =>
                typeof value === 'string' && existingEmails.has(value.trim().toLowerCase())
                  ? Promise.reject(new Error('This person is already on the team.'))
                  : Promise.resolve()
            }
          ]}
        >
          <Input type="email" autoComplete="off" autoFocus placeholder="name@example.com" />
        </Form.Item>

        <AccessLevelField idPrefix="invite" />

        <Form.Item
          label="Message"
          name="message"
          rules={[{ max: 500, message: 'Keep the message under 500 characters.' }]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="Add a note to the invitation email" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
