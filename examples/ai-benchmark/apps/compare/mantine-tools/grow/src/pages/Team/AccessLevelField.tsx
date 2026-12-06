import { Radio, Stack } from '@mantine/core'
import { ACCESS_OPTIONS, type AccessLevel } from '../../types'

interface AccessLevelFieldProps {
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  /** Moves the dialog's initial focus to the checked option. */
  autoFocusChecked?: boolean
}

export function AccessLevelField({ value, onChange, autoFocusChecked = false }: AccessLevelFieldProps) {
  return (
    <Radio.Group<AccessLevel> label="Access level" value={value} onChange={onChange}>
      <Stack gap="sm" mt="xs">
        {ACCESS_OPTIONS.map((option) => (
          <Radio
            key={option.value}
            value={option.value}
            label={option.label}
            description={option.description}
            data-autofocus={autoFocusChecked && option.value === value ? true : undefined}
          />
        ))}
      </Stack>
    </Radio.Group>
  )
}
