import { Radio, Stack } from '@mantine/core'
import { accessLevels, isAccess } from '../team'
import type { Access } from '../team'

interface AccessFieldProps {
  value: Access
  onChange: (value: Access) => void
}

export function AccessField({ value, onChange }: AccessFieldProps) {
  return (
    <Radio.Group label="Access level" value={value} onChange={(v) => isAccess(v) && onChange(v)}>
      <Stack gap="xs" mt="xs">
        {accessLevels.map((level) => (
          <Radio key={level} value={level} label={level} data-autofocus={level === value ? true : undefined} />
        ))}
      </Stack>
    </Radio.Group>
  )
}
