import { Form, Input, Modal, Radio } from 'antd'
import type { AccessLevel } from '../pages/Team'

export interface InviteFormValues {
  email: string
  access: AccessLevel
  message?: string
}

interface InviteModalProps {
  open: boolean
  onCancel: () => void
  onSubmit: (values: InviteFormValues) => void
  afterClose: () => void
}

export const ACCESS_OPTIONS: { value: AccessLevel; label: string }[] = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Editor', label: 'Editor' },
  { value: 'Viewer', label: 'Viewer' }
]

export function InviteModal({ open, onCancel, onSubmit, afterClose }: InviteModalProps) {
  const [form] = Form.useForm<InviteFormValues>()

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
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: false }}
    >
      <Form
        form={form}
        name="invite"
        layout="vertical"
        requiredMark="optional"
        clearOnDestroy
        scrollToFirstError={{ focus: true }}
        initialValues={{ access: 'Viewer' }}
        onFinish={onSubmit}
      >
        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, whitespace: true, message: 'Enter an email address' },
            { type: 'email', message: 'Enter a valid email address' }
          ]}
        >
          <Input autoFocus autoComplete="off" placeholder="name@example.com" />
        </Form.Item>
        <Form.Item name="access" label="Access level" rules={[{ required: true, message: 'Choose an access level' }]}>
          <Radio.Group options={ACCESS_OPTIONS} />
        </Form.Item>
        <Form.Item name="message" label="Message">
          <Input.TextArea rows={3} maxLength={300} showCount placeholder="Optional note to include in the invitation" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
