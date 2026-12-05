import { Group, Radio } from '@mantine/core'
import { ACCESS_LEVELS, isAccessLevel } from './teamTypes'
import type { AccessLevel } from './teamTypes'

interface AccessFieldProps {
  name: string
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  autoFocus?: boolean
}

export function AccessField({ name, value, onChange, autoFocus }: AccessFieldProps) {
  return (
    <Radio.Group
      name={name}
      label="Access level"
      value={value}
      onChange={next => {
        if (isAccessLevel(next)) onChange(next)
      }}
    >
      <Group mt="xs" gap="lg">
        {ACCESS_LEVELS.map(level => (
          <Radio
            key={level}
            value={level}
            label={level}
            data-autofocus={autoFocus && level === value ? true : undefined}
          />
        ))}
      </Group>
    </Radio.Group>
  )
}
