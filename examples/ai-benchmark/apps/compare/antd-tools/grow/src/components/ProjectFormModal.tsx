import { Form, Input, InputNumber, Modal, Select } from 'antd'
import type { Member, Project, ProjectStatus } from '../data'
import { STATUS_OPTIONS } from '../utils'

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description?: string
}

interface ProjectFormModalProps {
  open: boolean
  project: Project | null
  members: Member[]
  onCancel: () => void
  onSubmit: (values: ProjectFormValues) => void
  afterClose: () => void
}

export function ProjectFormModal({ open, project, members, onCancel, onSubmit, afterClose }: ProjectFormModalProps) {
  const [form] = Form.useForm<ProjectFormValues>()
  const isEdit = project !== null

  const initialValues: Partial<ProjectFormValues> = project
    ? {
        name: project.name,
        ownerId: project.ownerId,
        status: project.status,
        dueDate: project.dueDate,
        budget: project.budget,
        description: project.description
      }
    : { ownerId: members[0]?.id, status: 'planning', budget: 0 }

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit project' : 'New project'}
      okText={isEdit ? 'Save changes' : 'Create project'}
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit' }}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      modalRender={(dom) => (
        <Form<ProjectFormValues>
          form={form}
          layout="vertical"
          name="project-form"
          initialValues={initialValues}
          clearOnDestroy
          onFinish={(values) => onSubmit({ ...values, name: values.name.trim() })}
          scrollToFirstError={{ focus: true }}
        >
          {dom}
        </Form>
      )}
    >
      <Form.Item<ProjectFormValues>
        label="Name"
        name="name"
        rules={[
          { required: true, whitespace: true, message: 'Enter a project name.' },
          { max: 80, message: 'Use 80 characters or fewer.' }
        ]}
      >
        <Input autoFocus autoComplete="off" />
      </Form.Item>

      <Form.Item<ProjectFormValues>
        label="Owner"
        name="ownerId"
        rules={[{ required: true, message: 'Choose an owner.' }]}
      >
        <Select options={members.map((m) => ({ value: m.id, label: `${m.name} — ${m.role}` }))} />
      </Form.Item>

      <Form.Item<ProjectFormValues>
        label="Status"
        name="status"
        rules={[{ required: true, message: 'Choose a status.' }]}
      >
        <Select options={STATUS_OPTIONS} />
      </Form.Item>

      <Form.Item<ProjectFormValues>
        label="Due date"
        name="dueDate"
        rules={[{ required: true, message: 'Enter a due date.' }]}
      >
        <Input type="date" />
      </Form.Item>

      <Form.Item<ProjectFormValues>
        label="Budget (USD)"
        name="budget"
        rules={[
          { required: true, message: 'Enter a budget (0 or more).' },
          { type: 'number', min: 0, message: 'Budget must be 0 or more.' }
        ]}
      >
        <InputNumber<number> prefix="$" step={500} style={{ width: '100%' }} />
      </Form.Item>

      <Form.Item<ProjectFormValues> label="Description" name="description" extra="Optional">
        <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={500} showCount />
      </Form.Item>
    </Modal>
  )
}
