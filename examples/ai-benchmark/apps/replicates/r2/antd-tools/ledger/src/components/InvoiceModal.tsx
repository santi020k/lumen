import { DatePicker, Form, InputNumber, Modal, Select } from 'antd'
import type { DatePickerProps } from 'antd'
import { clients } from '../data'
import type { InvoiceStatus } from '../data'
import { STATUS_LABEL } from '../lib'

type DateValue = Exclude<NonNullable<DatePickerProps['value']>, readonly unknown[]>

export interface InvoiceFormValues {
  clientId: string
  amount: number
  dueDate: DateValue
  status: InvoiceStatus
}

interface InvoiceModalProps {
  open: boolean
  onCancel: () => void
  onSubmit: (values: InvoiceFormValues) => void
  afterClose: () => void
}

const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))
const statusOptions = (Object.keys(STATUS_LABEL) as InvoiceStatus[]).map((value) => ({
  value,
  label: STATUS_LABEL[value]
}))

export function InvoiceModal({ open, onCancel, onSubmit, afterClose }: InvoiceModalProps) {
  const [form] = Form.useForm<InvoiceFormValues>()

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
    >
      <Form
        form={form}
        name="invoice"
        layout="vertical"
        requiredMark="optional"
        clearOnDestroy
        scrollToFirstError={{ focus: true }}
        initialValues={{ status: 'draft' }}
        onFinish={onSubmit}
      >
        <Form.Item name="clientId" label="Client" rules={[{ required: true, message: 'Choose a client' }]}>
          <Select autoFocus options={clientOptions} placeholder="Choose a client" />
        </Form.Item>
        <Form.Item
          name="amount"
          label="Amount (USD)"
          rules={[
            { required: true, message: 'Enter an amount greater than 0' },
            {
              validator: (_rule, value: number | null | undefined) =>
                value === null || value === undefined || value > 0
                  ? Promise.resolve()
                  : Promise.reject(new Error('Amount must be greater than 0'))
            }
          ]}
        >
          <InputNumber min={0} step={100} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="dueDate" label="Due date" rules={[{ required: true, message: 'Choose a due date' }]}>
          <DatePicker style={{ width: '100%' }} placeholder="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="status" label="Status" rules={[{ required: true, message: 'Choose a status' }]}>
          <Select options={statusOptions} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
