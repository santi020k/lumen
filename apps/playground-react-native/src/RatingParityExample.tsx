import { LumenRating, resolveLumenRating } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import {
  DemoAction,
  DemoActions,
  DemoCheckbox,
  DemoChoice,
  DemoControls,
  DemoLanguage,
  DemoReadout
} from './DemoControls'

const englishCopy = {
  readOnly: 'Read only',
  disabled: 'Disabled',
  invalid: 'Invalid values',
  label: 'Example rating',
  clear: 'Clear rating',
  maximum: 'Set maximum rating',
  scale: 'Maximum',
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
  scale: 'Máximo',
  option: (value: number, max: number): string => `Calificar ${value} de ${max}`,
  valueLabel: (value: number, max: number): string => `Calificación: ${value} de ${max}`
}

const scaleOptions = ['1', '5', '10'].map(scale => ({ label: scale, value: scale }))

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
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
        <DemoChoice
          label={copy.scale}
          value={String(max)}
          options={scaleOptions}
          onValueChange={scale => {
            setInvalid(false)

            setMax(Number(scale))
          }}
        />
        <DemoCheckbox label={copy.readOnly} checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label={copy.disabled} checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label={copy.invalid} checked={invalid} onCheckedChange={setInvalid} />
        <DemoActions>
          <DemoAction
            label={copy.clear}
            onPress={() => {
              setInvalid(false)

              setValue(0)
            }}
          />
          <DemoAction
            label={copy.maximum}
            onPress={() => {
              setInvalid(false)

              setValue(max)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
