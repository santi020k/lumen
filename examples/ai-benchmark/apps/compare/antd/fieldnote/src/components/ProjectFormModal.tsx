import { Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd'
import type { Member, Project, ProjectStatus } from '../data'
import { DatePicker, parseISODate, toISODate } from '../lib/datePicker'
import { STATUS_OPTIONS } from '../lib/format'

interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: Date
  budget: number
  description?: string
}

interface ProjectFormModalProps {
  open: boolean
  /** The project being edited; `undefined` creates a new project. */
  project: Project | undefined
  members: Member[]
  onCancel: () => void
  onSubmit: (project: Project) => void
  afterClose: () => void
}

const createId = (): string => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export function ProjectFormModal({ open, project, members, onCancel, onSubmit, afterClose }: ProjectFormModalProps) {
  const [form] = Form.useForm<ProjectFormValues>()
  const isEdit = project !== undefined

  const initialValues: Partial<ProjectFormValues> = project
    ? {
        name: project.name,
        ownerId: project.ownerId,
        status: project.status,
        dueDate: parseISODate(project.dueDate),
        budget: project.budget,
        description: project.description
      }
    : { ownerId: members[0]?.id, status: 'planning', budget: 0 }

  const handleFinish = (values: ProjectFormValues) => {
    const base: Project = project ?? {
      id: createId(),
      name: '',
      ownerId: '',
      status: 'planning',
      dueDate: '',
      progress: 0,
      budget: 0,
      spent: 0,
      description: ''
    }
    onSubmit({
      ...base,
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: toISODate(values.dueDate),
      budget: values.budget,
      description: values.description?.trim() ?? ''
    })
  }

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit project' : 'New project'}
      okText={isEdit ? 'Save changes' : 'Create project'}
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      width={560}
    >
      <Form<ProjectFormValues>
        form={form}
        name="project"
        layout="vertical"
        initialValues={initialValues}
        onFinish={handleFinish}
        scrollToFirstError={{ focus: true }}
        requiredMark="optional"
        className="fn-modal-form"
      >
        <Form.Item
          label="Project name"
          name="name"
          rules={[
            { required: true, whitespace: true, message: 'Enter a project name.' },
            { max: 80, message: 'Keep the name under 80 characters.' }
          ]}
        >
          <Input autoComplete="off" autoFocus placeholder="e.g. Checkout redesign" />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item label="Owner" name="ownerId" rules={[{ required: true, message: 'Choose an owner.' }]}>
              <Select
                options={members.map((member) => ({ value: member.id, label: `${member.name} · ${member.role}` }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Choose a status.' }]}>
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Due date"
              name="dueDate"
              rules={[{ required: true, message: 'Choose a due date.' }]}
              extra="Format: YYYY-MM-DD"
            >
              <DatePicker className="fn-full-width" format="YYYY-MM-DD" placeholder="YYYY-MM-DD" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Budget (USD)"
              name="budget"
              rules={[
                { required: true, message: 'Enter a budget of 0 or more.' },
                { type: 'number', min: 0, message: 'Budget must be 0 or more.' }
              ]}
            >
              <InputNumber<number> className="fn-full-width" min={0} step={1000} prefix="$" precision={0} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Description" name="description" rules={[{ max: 500, message: 'Keep the description under 500 characters.' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="What is this project about?" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
