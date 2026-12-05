import { Form, Modal, Typography } from 'antd'
import type { AccessLevel, TeamMember } from '../lib/team'
import { AccessLevelField } from './AccessLevelField'

interface ChangeAccessModalProps {
  open: boolean
  member: TeamMember | undefined
  onCancel: () => void
  onSubmit: (access: AccessLevel) => void
  afterClose: () => void
}

export function ChangeAccessModal({ open, member, onCancel, onSubmit, afterClose }: ChangeAccessModalProps) {
  const [form] = Form.useForm<{ access: AccessLevel }>()

  return (
    <Modal
      open={open}
      title="Change access"
      okText="Save access"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      width={560}
    >
      {member && (
        <Typography.Paragraph type="secondary" className="fn-flush">
          Choose what {member.name} can do in Fieldnote.
        </Typography.Paragraph>
      )}
      <Form<{ access: AccessLevel }>
        form={form}
        name="change-access"
        layout="vertical"
        initialValues={{ access: member?.access ?? 'viewer' }}
        onFinish={(values) => onSubmit(values.access)}
        requiredMark="optional"
        className="fn-modal-form"
      >
        <AccessLevelField idPrefix="change" />
      </Form>
    </Modal>
  )
}
