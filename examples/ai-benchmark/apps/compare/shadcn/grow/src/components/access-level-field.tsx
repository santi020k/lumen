import { useId } from 'react'

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle
} from '@/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { type AccessLevel, accessDescriptions, accessLabels, accessOrder, isAccessLevel } from '@/lib/team'

interface AccessLevelFieldProps {
  value: AccessLevel
  onValueChange: (value: AccessLevel) => void
}

/** Access level choice, laid out like the option cards on the Settings page. */
export function AccessLevelField({ value, onValueChange }: AccessLevelFieldProps) {
  const id = useId()

  return (
    <FieldSet>
      <FieldLegend id={`${id}-legend`} variant="label">
        Access level
      </FieldLegend>
      <RadioGroup
        value={value}
        onValueChange={(next) => {
          if (typeof next === 'string' && isAccessLevel(next)) onValueChange(next)
        }}
        aria-labelledby={`${id}-legend`}
      >
        {accessOrder.map((level) => (
          <FieldLabel key={level} htmlFor={`${id}-${level}`}>
            <Field orientation="horizontal">
              <RadioGroupItem value={level} id={`${id}-${level}`} />
              <FieldContent>
                <FieldTitle>{accessLabels[level]}</FieldTitle>
                <FieldDescription>{accessDescriptions[level]}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}
