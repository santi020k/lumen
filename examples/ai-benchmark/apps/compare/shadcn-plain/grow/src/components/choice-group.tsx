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

interface ChoiceGroupProps<T extends string> {
  name: string
  legend: string
  description: string
  options: ReadonlyArray<{ value: T; label: string; description: string }>
  value: T
  onChange: (value: T) => void
  columns: string
}

/** A labelled radio group rendered as selectable cards, each with a title and description. */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  description,
  options,
  value,
  onChange,
  columns
}: ChoiceGroupProps<T>) {
  return (
    <FieldSet>
      <FieldLegend id={`${name}-legend`}>{legend}</FieldLegend>
      <FieldDescription id={`${name}-description`}>{description}</FieldDescription>
      <RadioGroup
        name={name}
        value={value}
        aria-labelledby={`${name}-legend`}
        aria-describedby={`${name}-description`}
        onValueChange={(next) => {
          const match = options.find((option) => option.value === next)
          if (match) onChange(match.value)
        }}
        className={columns}
      >
        {options.map((option) => {
          const id = `${name}-${option.value}`
          return (
            <FieldLabel key={option.value} htmlFor={id}>
              <Field orientation="horizontal">
                <RadioGroupItem
                  value={option.value}
                  id={id}
                  aria-labelledby={`${id}-title`}
                  aria-describedby={`${id}-description`}
                />
                <FieldContent>
                  <FieldTitle id={`${id}-title`}>{option.label}</FieldTitle>
                  <FieldDescription id={`${id}-description`}>{option.description}</FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          )
        })}
      </RadioGroup>
    </FieldSet>
  )
}
