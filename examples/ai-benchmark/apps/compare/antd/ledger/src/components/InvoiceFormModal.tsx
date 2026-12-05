import { Col, Form, InputNumber, Modal, Row, Select } from 'antd'
import type { Client, Invoice, InvoiceStatus } from '../data'
import { DatePicker, toISODate } from '../lib/datePicker'
import { STATUS_OPTIONS } from '../lib/format'

interface InvoiceFormValues {
  clientId: string
  amount: number
  dueDate: Date
  status: InvoiceStatus
}

interface InvoiceFormModalProps {
  open: boolean
  clients: Client[]
  /** Invoice number the new invoice will receive, shown in the dialog for context. */
  nextNumber: string
  onCancel: () => void
  onSubmit: (invoice: Invoice) => void
  afterClose: () => void
}

const createId = (): string => `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export function InvoiceFormModal({ open, clients, nextNumber, onCancel, onSubmit, afterClose }: InvoiceFormModalProps) {
  const [form] = Form.useForm<InvoiceFormValues>()

  const handleFinish = (values: InvoiceFormValues) => {
    onSubmit({
      id: createId(),
      number: nextNumber,
      clientId: values.clientId,
      amount: values.amount,
      issuedOn: toISODate(new Date()),
      dueDate: toISODate(values.dueDate),
      status: values.status
    })
  }

  return (
    <Modal
      open={open}
      title={`New invoice · ${nextNumber}`}
      okText="Create invoice"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onCancel}
      afterClose={afterClose}
      destroyOnHidden
      keyboard
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      width={560}
    >
      <Form<InvoiceFormValues>
        form={form}
        name="invoice"
        layout="vertical"
        initialValues={{ status: 'draft' }}
        onFinish={handleFinish}
        scrollToFirstError={{ focus: true }}
        requiredMark="optional"
        className="lg-modal-form"
      >
        <Form.Item label="Client" name="clientId" rules={[{ required: true, message: 'Choose a client.' }]}>
          <Select
            autoFocus
            placeholder="Select a client"
            showSearch={{ optionFilterProp: 'label' }}
            options={clients.map((client) => ({ value: client.id, label: client.name }))}
          />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Amount (USD)"
              name="amount"
              rules={[
                { required: true, message: 'Enter an amount.' },
                { type: 'number', min: 0.01, message: 'Amount must be greater than 0.' }
              ]}
            >
              <InputNumber<number>
                className="lg-full-width"
                min={0}
                step={100}
                precision={2}
                prefix="$"
                placeholder="0.00"
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Due date"
              name="dueDate"
              rules={[{ required: true, message: 'Choose a due date.' }]}
              extra="Format: YYYY-MM-DD"
            >
              <DatePicker className="lg-full-width" format="YYYY-MM-DD" placeholder="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Choose a status.' }]}>
          <Select options={STATUS_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
