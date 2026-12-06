import { Form, Modal, Radio } from 'antd'
import type { AccessLevel, TeamMember } from '../pages/Team'
import { ACCESS_OPTIONS } from './InviteModal'

interface AccessModalProps {
  open: boolean
  member: TeamMember | null
  onCancel: () => void
  onSubmit: (access: AccessLevel) => void
  afterClose: () => void
}

interface AccessFormValues {
  access: AccessLevel
}

export function AccessModal({ open, member, onCancel, onSubmit, afterClose }: AccessModalProps) {
  const [form] = Form.useForm<AccessFormValues>()

  return (
    <Modal
      open={open}
      title={member ? `Change access for ${member.name}` : 'Change access'}
      okText="Save changes"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: false }}
    >
      <Form
        key={member?.id ?? 'none'}
        form={form}
        name="access"
        layout="vertical"
        clearOnDestroy
        initialValues={{ access: member?.access ?? 'Viewer' }}
        onFinish={(values) => onSubmit(values.access)}
      >
        <Form.Item name="access" label="Access level">
          <Radio.Group options={ACCESS_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
