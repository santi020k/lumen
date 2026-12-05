import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import type { AccessLevel } from '../team'
import { accessDescriptions, accessLabels, accessOrder, isAccessLevel } from '../team'
import { OptionLabel } from './OptionLabel'

interface AccessLevelFieldProps {
  name: string
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  /** Move focus to the selected option when the field mounts (e.g. as a dialog's first control). */
  autoFocus?: boolean
}

export function AccessLevelField({ name, value, onChange, autoFocus = false }: AccessLevelFieldProps) {
  return (
    <FormControl component="fieldset">
      <FormLabel component="legend" sx={{ fontWeight: 600, mb: 1 }}>
        Access level
      </FormLabel>
      <RadioGroup
        name={name}
        value={value}
        onChange={(e) => {
          if (isAccessLevel(e.target.value)) onChange(e.target.value)
        }}
      >
        {accessOrder.map((level) => (
          <FormControlLabel
            key={level}
            value={level}
            control={<Radio slotProps={{ input: { autoFocus: autoFocus && level === value } }} />}
            label={<OptionLabel label={accessLabels[level]} description={accessDescriptions[level]} />}
          />
        ))}
      </RadioGroup>
    </FormControl>
  )
}
