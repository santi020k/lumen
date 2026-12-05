import { DatePicker, Form, InputNumber, Modal, Select } from 'antd'
import type { DatePickerProps } from 'antd'
import type { Client, InvoiceStatus } from '../data'
import { STATUS_OPTIONS } from '../utils'

/** The date object antd's DatePicker works with. */
type DateValue = NonNullable<DatePickerProps['minDate']>

interface InvoiceFormFields {
  clientId: string
  amount: number
  dueDate: DateValue
  status: InvoiceStatus
}

export interface InvoiceFormValues {
  clientId: string
  amount: number
  /** YYYY-MM-DD */
  dueDate: string
  status: InvoiceStatus
}

interface InvoiceFormModalProps {
  open: boolean
  clients: Client[]
  onCancel: () => void
  onSubmit: (values: InvoiceFormValues) => void
  afterClose: () => void
}

export function InvoiceFormModal({ open, clients, onCancel, onSubmit, afterClose }: InvoiceFormModalProps) {
  const [form] = Form.useForm<InvoiceFormFields>()

  return (
    <Modal
      open={open}
      title="New invoice"
      okText="Create invoice"
      cancelText="Cancel"
      okButtonProps={{ htmlType: 'submit' }}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      modalRender={(dom) => (
        <Form<InvoiceFormFields>
          form={form}
          layout="vertical"
          name="invoice-form"
          initialValues={{ status: 'draft' }}
          clearOnDestroy
          scrollToFirstError={{ focus: true }}
          onFinish={(values) =>
            onSubmit({
              clientId: values.clientId,
              amount: values.amount,
              dueDate: values.dueDate.format('YYYY-MM-DD'),
              status: values.status
            })
          }
        >
          {dom}
        </Form>
      )}
    >
      <Form.Item<InvoiceFormFields>
        label="Client"
        name="clientId"
        rules={[{ required: true, message: 'Choose a client.' }]}
      >
        <Select
          autoFocus
          placeholder="Choose a client"
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
        />
      </Form.Item>

      <Form.Item<InvoiceFormFields>
        label="Amount (USD)"
        name="amount"
        rules={[
          { required: true, message: 'Enter an amount.' },
          {
            validator: (_rule, value: unknown) =>
              typeof value === 'number' && value <= 0
                ? Promise.reject(new Error('Amount must be greater than 0.'))
                : Promise.resolve()
          }
        ]}
      >
        <InputNumber<number> prefix="$" precision={2} step={100} placeholder="0.00" style={{ width: '100%' }} />
      </Form.Item>

      <Form.Item<InvoiceFormFields>
        label="Due date"
        name="dueDate"
        rules={[{ required: true, message: 'Choose a due date.' }]}
        extra="Format: YYYY-MM-DD"
      >
        <DatePicker placeholder="YYYY-MM-DD" style={{ width: '100%' }} />
      </Form.Item>

      <Form.Item<InvoiceFormFields>
        label="Status"
        name="status"
        rules={[{ required: true, message: 'Choose a status.' }]}
      >
        <Select options={STATUS_OPTIONS} />
      </Form.Item>
    </Modal>
  )
}
