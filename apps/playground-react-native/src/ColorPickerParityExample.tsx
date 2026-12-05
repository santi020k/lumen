// cspell:words inválido Restaurar Transparente Deshabilitado acento Violeta Rojo Matiz Saturación Opacidad

import { LumenColorPicker } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoControls, DemoLanguage, DemoReadout } from './DemoControls'

const defaultColor = '#4a2cddcc'

export const ColorPickerParityExample = (): ReactElement => {
  const [value, setValue] = useState(defaultColor)
  const [spanish, setSpanish] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [disabled, setDisabled] = useState(false)

  return (
    <View testID="color-picker-parity-example" style={{ gap: 16 }}>
      <LumenColorPicker
        label={spanish ? 'Color de acento' : 'Accent color'}
        value={value}
        onValueChange={setValue}
        allowAlpha
        readOnly={readOnly}
        disabled={disabled}
        palette={[
          { id: 'violet', label: spanish ? 'Violeta' : 'Violet', value: defaultColor },
          { id: 'red', label: spanish ? 'Rojo' : 'Red', value: '#cc3333ff' }
        ]}
        labels={
          spanish
            ? {
                field: 'Color hexadecimal o RGBA',
                hue: 'Matiz',
                saturation: 'Saturación',
                brightness: 'Brillo',
                alpha: 'Opacidad',
                invalid: 'Introduce un color válido',
                preview: 'Color seleccionado'
              }
            : undefined
        }
      />
      <DemoReadout text={`Value: ${value}`} />
      <DemoControls>
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
        <DemoCheckbox label={spanish ? 'Solo lectura' : 'Read only'} checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label={spanish ? 'Deshabilitado' : 'Disabled'} checked={disabled} onCheckedChange={setDisabled} />
        <DemoActions>
          <DemoAction
            label={spanish ? 'Color inválido' : 'Invalid color'}
            onPress={() => {
              setValue('bad')
            }}
          />
          <DemoAction
            label={spanish ? 'Transparente' : 'Transparent black'}
            onPress={() => {
              setValue('#00000000')
            }}
          />
          <DemoAction
            label={spanish ? 'Restaurar' : 'Restore'}
            onPress={() => {
              setValue(defaultColor)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
