import { Select, TextInput } from '@mantine/core'
import type { Ref } from 'react'
import type { InvoiceStatus } from '../../data'
import { IconSearch } from '../../icons'
import { STATUS_OPTIONS, isInvoiceStatus } from '../../invoiceStatus'
import classes from './Invoices.module.css'

export type StatusFilter = InvoiceStatus | 'all'

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  ...STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))
]

interface InvoicesToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  status: StatusFilter
  onStatusChange: (value: StatusFilter) => void
  searchRef: Ref<HTMLInputElement>
}

export function InvoicesToolbar({ search, onSearchChange, status, onStatusChange, searchRef }: InvoicesToolbarProps) {
  return (
    <div className={classes.toolbar} role="search" aria-label="Filter invoices">
      <TextInput
        ref={searchRef}
        type="search"
        label="Search"
        placeholder="Search by number or client"
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
      />
      <Select
        label="Status"
        placeholder="All statuses"
        data={STATUS_FILTER_OPTIONS}
        allowDeselect={false}
        value={status}
        onChange={(value) => {
          if (value === 'all' || (value && isInvoiceStatus(value))) onStatusChange(value)
        }}
      />
    </div>
  )
}
