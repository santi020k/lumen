import { Select, TextInput } from '@mantine/core'
import type { Ref } from 'react'
import { IconSearch } from '../../icons'
import classes from './Team.module.css'

export const ALL_ROLES = 'all'

interface TeamToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  role: string
  onRoleChange: (value: string) => void
  roles: string[]
  searchRef: Ref<HTMLInputElement>
}

export function TeamToolbar({ search, onSearchChange, role, onRoleChange, roles, searchRef }: TeamToolbarProps) {
  const roleOptions = [{ value: ALL_ROLES, label: 'All roles' }, ...roles.map((value) => ({ value, label: value }))]

  return (
    <div className={classes.toolbar} role="search" aria-label="Filter members">
      <TextInput
        ref={searchRef}
        type="search"
        label="Search"
        placeholder="Search by name or email"
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
      />
      <Select
        label="Job role"
        placeholder="All roles"
        data={roleOptions}
        allowDeselect={false}
        value={role}
        onChange={(value) => {
          if (value) onRoleChange(value)
        }}
      />
    </div>
  )
}
