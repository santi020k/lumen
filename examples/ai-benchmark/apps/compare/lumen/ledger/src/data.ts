// Seed data provided by the host. Treat it as read-only input; copy it into state to edit.
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'

export interface Client {
  id: string
  name: string
  email: string
}

export interface Invoice {
  id: string
  number: string
  clientId: string
  amount: number
  issuedOn: string
  dueDate: string
  status: InvoiceStatus
}

export const clients: Client[] = [
  { id: 'c1', name: 'Northwind Studio', email: 'billing@northwind.example' },
  { id: 'c2', name: 'Harbor & Pine', email: 'accounts@harborpine.example' },
  { id: 'c3', name: 'Meridian Health', email: 'ap@meridian.example' },
  { id: 'c4', name: 'Tallgrass Labs', email: 'finance@tallgrass.example' },
  { id: 'c5', name: 'Orchard Bank', email: 'vendors@orchard.example' }
]

export const invoices: Invoice[] = [
  { id: 'i1', number: 'INV-1041', clientId: 'c1', amount: 4200, issuedOn: '2026-11-02', dueDate: '2026-12-02', status: 'overdue' },
  { id: 'i2', number: 'INV-1042', clientId: 'c2', amount: 1850, issuedOn: '2026-11-08', dueDate: '2026-12-08', status: 'paid' },
  { id: 'i3', number: 'INV-1043', clientId: 'c3', amount: 9600, issuedOn: '2026-11-15', dueDate: '2026-12-15', status: 'sent' },
  { id: 'i4', number: 'INV-1044', clientId: 'c4', amount: 3125, issuedOn: '2026-11-20', dueDate: '2026-12-20', status: 'sent' },
  { id: 'i5', number: 'INV-1045', clientId: 'c5', amount: 12750, issuedOn: '2026-11-22', dueDate: '2026-11-29', status: 'overdue' },
  { id: 'i6', number: 'INV-1046', clientId: 'c1', amount: 2400, issuedOn: '2026-12-01', dueDate: '2027-01-01', status: 'draft' },
  { id: 'i7', number: 'INV-1047', clientId: 'c3', amount: 5300, issuedOn: '2026-12-02', dueDate: '2026-12-03', status: 'paid' }
]
