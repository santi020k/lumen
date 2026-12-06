import { Form, Input, InputNumber, Modal, Select } from 'antd'
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { statusOptions } from './lib'

export interface ProjectValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description?: string
}

interface Props {
  open: boolean
  project: Project | null
  onCancel: () => void
  onSave: (values: ProjectValues) => void
  afterClose: () => void
}

const ownerOptions = members.map(m => ({ value: m.id, label: `${m.name} (${m.role})` }))

export function ProjectModal({ open, project, onCancel, onSave, afterClose }: Props) {
  const [form] = Form.useForm<ProjectValues>()

  return (
    <Modal
      open={open}
      title={project ? 'Edit project' : 'New project'}
      okText={project ? 'Save changes' : 'Create project'}
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: false }}
      width="min(520px, calc(100vw - 32px))"
    >
      <Form<ProjectValues>
        key={project?.id ?? 'new'}
        form={form}
        name="project"
        layout="vertical"
        requiredMark="optional"
        clearOnDestroy
        initialValues={
          project
            ? {
                name: project.name,
                ownerId: project.ownerId,
                status: project.status,
                dueDate: project.dueDate,
                budget: project.budget,
                description: project.description
              }
            : { status: 'planning', budget: 0 }
        }
        onFinish={onSave}
      >
        <Form.Item
          name="name"
          label="Name"
          rules={[{ required: true, whitespace: true, message: 'Enter a project name' }]}
        >
          <Input autoFocus autoComplete="off" />
        </Form.Item>
        <Form.Item name="ownerId" label="Owner" rules={[{ required: true, message: 'Choose an owner' }]}>
          <Select options={ownerOptions} placeholder="Choose a member" />
        </Form.Item>
        <Form.Item name="status" label="Status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
        <Form.Item name="dueDate" label="Due date" rules={[{ required: true, message: 'Choose a due date' }]}>
          <Input type="date" />
        </Form.Item>
        <Form.Item
          name="budget"
          label="Budget (USD)"
          rules={[
            { required: true, message: 'Enter a budget' },
            { type: 'number', min: 0, message: 'Budget must be 0 or more' }
          ]}
        >
          <InputNumber min={0} step={1000} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="description" label="Description (optional)">
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
