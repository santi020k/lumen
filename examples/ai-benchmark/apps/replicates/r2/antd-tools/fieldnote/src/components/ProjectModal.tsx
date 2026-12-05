import { DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd'
import type { DatePickerProps } from 'antd'
import { members } from '../data'
import type { Project, ProjectStatus } from '../data'
import { STATUS_LABEL, toDayjs } from '../lib'

type DateValue = Exclude<NonNullable<DatePickerProps['value']>, readonly unknown[]>

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: DateValue
  budget: number
  description?: string
}

interface ProjectModalProps {
  open: boolean
  /** Project being edited, or null when creating a new one. */
  project: Project | null
  onCancel: () => void
  onSubmit: (values: ProjectFormValues) => void
  afterClose: () => void
}

const ownerOptions = members.map((m) => ({ value: m.id, label: `${m.name} (${m.role})` }))
const statusOptions = (Object.keys(STATUS_LABEL) as ProjectStatus[]).map((value) => ({
  value,
  label: STATUS_LABEL[value]
}))

export function ProjectModal({ open, project, onCancel, onSubmit, afterClose }: ProjectModalProps) {
  const [form] = Form.useForm<ProjectFormValues>()
  const editing = project !== null

  return (
    <Modal
      open={open}
      title={editing ? 'Edit project' : 'New project'}
      okText={editing ? 'Save changes' : 'Create project'}
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: false }}
    >
      <Form
        key={project?.id ?? 'new'}
        form={form}
        name="project"
        layout="vertical"
        requiredMark="optional"
        clearOnDestroy
        scrollToFirstError={{ focus: true }}
        initialValues={
          project
            ? {
                name: project.name,
                ownerId: project.ownerId,
                status: project.status,
                dueDate: toDayjs(project.dueDate),
                budget: project.budget,
                description: project.description
              }
            : { status: 'planning', budget: 0 }
        }
        onFinish={onSubmit}
      >
        <Form.Item
          name="name"
          label="Name"
          rules={[{ required: true, whitespace: true, message: 'Enter a project name' }]}
        >
          <Input autoFocus maxLength={80} autoComplete="off" />
        </Form.Item>
        <Form.Item name="ownerId" label="Owner" rules={[{ required: true, message: 'Choose an owner' }]}>
          <Select options={ownerOptions} placeholder="Choose a member" />
        </Form.Item>
        <Form.Item name="status" label="Status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
        <Form.Item name="dueDate" label="Due date" rules={[{ required: true, message: 'Choose a due date' }]}>
          <DatePicker style={{ width: '100%' }} placeholder="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item
          name="budget"
          label="Budget (USD)"
          rules={[
            { required: true, message: 'Enter a budget (0 or more)' },
            { type: 'number', min: 0, message: 'Budget must be 0 or more' }
          ]}
        >
          <InputNumber min={0} step={500} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <Input.TextArea rows={4} maxLength={500} showCount placeholder="Optional notes about this project" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
