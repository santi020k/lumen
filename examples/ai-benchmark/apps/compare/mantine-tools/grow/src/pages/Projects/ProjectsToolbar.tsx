import { Select, TextInput } from '@mantine/core'
import type { Ref } from 'react'
import type { ProjectStatus } from '../../data'
import { IconSearch } from '../../icons'
import { STATUS_OPTIONS, isProjectStatus } from '../../types'
import classes from './Projects.module.css'

export type SortDirection = 'asc' | 'desc'
export type StatusFilter = ProjectStatus | 'all'

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  ...STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))
]

const SORT_OPTIONS = [
  { value: 'asc', label: 'Due date, soonest first' },
  { value: 'desc', label: 'Due date, latest first' }
]

interface ProjectsToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  status: StatusFilter
  onStatusChange: (value: StatusFilter) => void
  sort: SortDirection
  onSortChange: (value: SortDirection) => void
  searchRef: Ref<HTMLInputElement>
}

export function ProjectsToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  searchRef
}: ProjectsToolbarProps) {
  return (
    <div className={classes.toolbar} role="search" aria-label="Filter projects">
      <TextInput
        ref={searchRef}
        type="search"
        label="Search"
        placeholder="Search by name or owner"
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
          if (value === 'all' || (value && isProjectStatus(value))) onStatusChange(value)
        }}
      />
      <Select
        label="Sort"
        placeholder="Sort by due date"
        data={SORT_OPTIONS}
        allowDeselect={false}
        value={sort}
        onChange={(value) => {
          if (value === 'asc' || value === 'desc') onSortChange(value)
        }}
      />
    </div>
  )
}
