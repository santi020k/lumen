import { Form, Input, InputNumber, Modal, Select } from 'antd'
import { members, type Project, type ProjectStatus } from '../data'
import { statusOptions } from '../lib'

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number | null
  description?: string
}

interface Props {
  open: boolean
  editing: Project | null
  onCancel: () => void
  onSubmit: (values: ProjectFormValues) => void
  afterClose: () => void
}

const FORM_ID = 'project-form'

const memberOptions = members.map((m) => ({ value: m.id, label: `${m.name} (${m.role})` }))

export function ProjectFormModal({ open, editing, onCancel, onSubmit, afterClose }: Props) {
  const initial: Partial<ProjectFormValues> = editing
    ? {
        name: editing.name,
        ownerId: editing.ownerId,
        status: editing.status,
        dueDate: editing.dueDate,
        budget: editing.budget,
        description: editing.description
      }
    : { status: 'planning', budget: 0 }

  return (
    <Modal
      title={editing ? 'Edit project' : 'New project'}
      open={open}
      onCancel={onCancel}
      afterClose={afterClose}
      okText={editing ? 'Save changes' : 'Create project'}
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit', form: FORM_ID }}
      destroyOnHidden
      focusable={{ trap: true, focusTriggerAfterClose: false }}
      keyboard
    >
      <Form<ProjectFormValues>
        id={FORM_ID}
        name="project"
        layout="vertical"
        initialValues={initial}
        onFinish={onSubmit}
        requiredMark="optional"
      >
        <Form.Item label="Name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter a project name' }]}>
          <Input autoFocus maxLength={80} />
        </Form.Item>
        <Form.Item label="Owner" name="ownerId" rules={[{ required: true, message: 'Choose an owner' }]}>
          <Select options={memberOptions} placeholder="Choose a member" />
        </Form.Item>
        <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
        <Form.Item label="Due date" name="dueDate" rules={[{ required: true, message: 'Choose a due date' }]}>
          <Input type="date" />
        </Form.Item>
        <Form.Item
          label="Budget (USD)"
          name="budget"
          rules={[{ type: 'number', min: 0, message: 'Budget must be 0 or more' }]}
        >
          <InputNumber style={{ width: '100%' }} step={1000} />
        </Form.Item>
        <Form.Item label="Description" name="description">
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  )
}
