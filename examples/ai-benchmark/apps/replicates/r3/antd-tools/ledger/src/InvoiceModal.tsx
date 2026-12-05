import { Form, Input, InputNumber, Modal, Select } from 'antd'
import { clients } from './data'
import type { InvoiceStatus } from './data'
import { statusOptions } from './lib'

export interface InvoiceValues {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Props {
  open: boolean
  onCancel: () => void
  onSave: (values: InvoiceValues) => void
  afterClose: () => void
}

const clientOptions = clients.map(c => ({ value: c.id, label: c.name }))

export function InvoiceModal({ open, onCancel, onSave, afterClose }: Props) {
  const [form] = Form.useForm<InvoiceValues>()

  return (
    <Modal
      open={open}
      title="New invoice"
      okText="Create invoice"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: false }}
      width="min(520px, calc(100vw - 32px))"
    >
      <Form<InvoiceValues>
        form={form}
        name="invoice"
        layout="vertical"
        requiredMark="optional"
        clearOnDestroy
        initialValues={{ status: 'draft' }}
        onFinish={onSave}
      >
        <Form.Item name="clientId" label="Client" rules={[{ required: true, message: 'Choose a client' }]}>
          <Select options={clientOptions} placeholder="Choose a client" autoFocus />
        </Form.Item>
        <Form.Item
          name="amount"
          label="Amount (USD)"
          rules={[
            { required: true, message: 'Enter an amount' },
            {
              type: 'number',
              validator: (_rule, value: unknown) =>
                typeof value === 'number' && value <= 0
                  ? Promise.reject(new Error('Amount must be greater than 0'))
                  : Promise.resolve()
            }
          ]}
        >
          <InputNumber min={0} step={100} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="dueDate" label="Due date" rules={[{ required: true, message: 'Choose a due date' }]}>
          <Input type="date" />
        </Form.Item>
        <Form.Item name="status" label="Status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
