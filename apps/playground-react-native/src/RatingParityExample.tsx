import { LumenButton, LumenRating, resolveLumenRating } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const englishCopy = {
  readOnly: 'Read only',
  disabled: 'Disabled',
  invalid: 'Invalid values',
  label: 'Example rating',
  clear: 'Clear rating',
  maximum: 'Set maximum rating',
  maxLabel: (value: number): string => `Maximum: ${value}`,
  option: (value: number, max: number): string => `Rate ${value} of ${max}`,
  valueLabel: (value: number, max: number): string => `Rating: ${value} of ${max}`
}

const spanishCopy = {
  readOnly: 'Solo lectura',
  disabled: 'Deshabilitado',
  invalid: 'Valores inválidos',
  label: 'Calificación del ejemplo',
  clear: 'Sin calificar',
  maximum: 'Calificación máxima',
  maxLabel: (value: number): string => `Máximo: ${value}`,
  option: (value: number, max: number): string => `Calificar ${value} de ${max}`,
  valueLabel: (value: number, max: number): string => `Calificación: ${value} de ${max}`
}

const nextMaximum = (value: number): number => {
  if (value === 5) return 10

  if (value === 10) return 1

  return 5
}

export const RatingParityExample = (): ReactElement => {
  const [value, setValue] = useState(3)
  const [max, setMax] = useState(5)
  const [readOnly, setReadOnly] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [spanish, setSpanish] = useState(false)
  const copy = spanish ? spanishCopy : englishCopy
  const displayed = resolveLumenRating(invalid ? -3 : value, invalid ? 0 : max)

  const change = (rating: number): void => {
    setInvalid(false)

    setValue(rating)
  }

  return (
    <View style={{ gap: 16 }}>
      <LumenRating
        label={copy.label}
        value={invalid ? -3 : value}
        max={invalid ? 0 : max}
        onValueChange={change}
        readOnly={readOnly}
        disabled={disabled}
        formatOption={copy.option}
      />
      <DemoReadout text={copy.valueLabel(displayed.value, displayed.max)} />
      <DemoControls>
        <DemoCheckbox label="Español" checked={spanish} onCheckedChange={setSpanish} />
        <DemoCheckbox label={copy.readOnly} checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label={copy.disabled} checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label={copy.invalid} checked={invalid} onCheckedChange={setInvalid} />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setInvalid(false)

              setMax(nextMaximum)
            }}
            size="sm"
          >
            {copy.maxLabel(max)}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setInvalid(false)

              setValue(0)
            }}
            size="sm"
          >
            {copy.clear}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setInvalid(false)

              setValue(max)
            }}
            size="sm"
          >
            {copy.maximum}
          </LumenButton>
        </DemoActions>
      </DemoControls>
    </View>
  )
}
