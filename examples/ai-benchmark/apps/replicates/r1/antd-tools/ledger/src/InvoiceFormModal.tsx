import { Form, Input, InputNumber, Modal, Select } from 'antd'
import { clients, type InvoiceStatus } from './data'
import { statusOptions } from './lib'

export interface InvoiceFormValues {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Props {
  open: boolean
  onCancel: () => void
  onSubmit: (values: InvoiceFormValues) => void
  afterClose: () => void
}

const FORM_ID = 'invoice-form'

const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))

export function InvoiceFormModal({ open, onCancel, onSubmit, afterClose }: Props) {
  return (
    <Modal
      title="New invoice"
      open={open}
      onCancel={onCancel}
      afterClose={afterClose}
      okText="Create invoice"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit', form: FORM_ID }}
      destroyOnHidden
      focusable={{ trap: true, focusTriggerAfterClose: false }}
      keyboard
    >
      <Form<InvoiceFormValues>
        id={FORM_ID}
        name="invoice"
        layout="vertical"
        initialValues={{ status: 'draft' }}
        onFinish={onSubmit}
        requiredMark="optional"
      >
        <Form.Item label="Client" name="clientId" rules={[{ required: true, message: 'Choose a client' }]}>
          <Select options={clientOptions} placeholder="Choose a client" autoFocus />
        </Form.Item>
        <Form.Item
          label="Amount (USD)"
          name="amount"
          rules={[
            { required: true, message: 'Enter an amount' },
            {
              validator: (_, value: number | null | undefined) =>
                value === null || value === undefined || value > 0
                  ? Promise.resolve()
                  : Promise.reject(new Error('Amount must be greater than 0'))
            }
          ]}
        >
          <InputNumber style={{ width: '100%' }} step={100} precision={2} />
        </Form.Item>
        <Form.Item label="Due date" name="dueDate" rules={[{ required: true, message: 'Choose a due date' }]}>
          <Input type="date" />
        </Form.Item>
        <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
