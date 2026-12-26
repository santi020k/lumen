// cspell:words Exceso Restaurar generar Cuadrado Cuadradas Redondeado Redondeadas Puntos Fluido Barras Hoja Círculo Según forma Negro sobre blanco Azul Degradado lineal Esquinas acento Colores módulos Logotipo

import {
  LumenPicker,
  LumenQRCode,
  type LumenQRCodeCorners,
  type LumenQRCodeProps,
  type LumenQRCodeShape
} from '@santi020k/lumen-react-native'
import { LumenQrCodeIconGraphic } from '@santi020k/lumen-react-native/icons/qr-code'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoControls, DemoLanguage } from './DemoControls'

const defaultValue = 'https://lumen.santi020k.com'

type CornerChoice = LumenQRCodeCorners | 'auto'
type ColorChoice = 'default' | 'blue' | 'linear' | 'radial' | 'corners'

const shapeOptions: readonly { value: LumenQRCodeShape; en: string; es: string }[] = [
  { en: 'Square', es: 'Cuadrado', value: 'square' },
  { en: 'Rounded', es: 'Redondeado', value: 'rounded' },
  { en: 'Dots', es: 'Puntos', value: 'dots' },
  { en: 'Fluid', es: 'Fluido', value: 'fluid' },
  { en: 'Bars', es: 'Barras', value: 'bars' },
  { en: 'Leaf', es: 'Hoja', value: 'leaf' }
]

const cornerOptions: readonly { value: CornerChoice; en: string; es: string }[] = [
  { en: 'Match the shape', es: 'Según la forma', value: 'auto' },
  { en: 'Square', es: 'Cuadradas', value: 'square' },
  { en: 'Rounded', es: 'Redondeadas', value: 'rounded' },
  { en: 'Circle', es: 'Círculo', value: 'circle' },
  { en: 'Leaf', es: 'Hoja', value: 'leaf' }
]

const colorOptions: readonly { value: ColorChoice; en: string; es: string }[] = [
  { en: 'Black on white', es: 'Negro sobre blanco', value: 'default' },
  { en: 'Blue', es: 'Azul', value: 'blue' },
  { en: 'Linear gradient', es: 'Degradado lineal', value: 'linear' },
  { en: 'Radial gradient', es: 'Degradado radial', value: 'radial' },
  { en: 'Accent corners', es: 'Esquinas de acento', value: 'corners' }
]

const colorProps: Record<
  ColorChoice,
  Pick<LumenQRCodeProps, 'color' | 'cornerColor' | 'gradient' | 'gradientColor'>
> = {
  blue: { color: '#1d4ed8' },
  corners: { color: '#1f2937', cornerColor: '#b91c1c' },
  default: {},
  linear: { color: '#1d4ed8', gradient: 'linear', gradientColor: '#7c3aed' },
  radial: { color: '#7c3aed', gradient: 'radial', gradientColor: '#1d4ed8' }
}

const pickerStyle = { flexBasis: '100%' } as const

export const QRCodeParityExample = (): ReactElement => {
  const [value, setValue] = useState(defaultValue)
  const [spanish, setSpanish] = useState(false)
  const [shape, setShape] = useState<LumenQRCodeShape>('square')
  const [corners, setCorners] = useState<CornerChoice>('auto')
  const [color, setColor] = useState<ColorChoice>('default')
  const [logo, setLogo] = useState(false)
  const colors = colorProps[color]

  return (
    <View testID="qrcode-parity-example" style={{ gap: 16 }}>
      <LumenQRCode
        label={spanish ? 'Código QR de ejemplo' : 'Example QR code'}
        value={value}
        errorLabel={spanish ? 'No se pudo generar el código QR' : 'Unable to generate QR code'}
        showValue={value.length < 200}
        shape={shape}
        corners={corners === 'auto' ? undefined : corners}
        {...colors}
        logo={logo ? <LumenQrCodeIconGraphic color={colors.color ?? '#000000'} size={24} /> : undefined}
      />
      <DemoControls>
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
        <LumenPicker
          label={spanish ? 'Forma de los módulos' : 'Module shape'}
          onValueChange={setShape}
          options={shapeOptions.map(option => ({ label: spanish ? option.es : option.en, value: option.value }))}
          style={pickerStyle}
          value={shape}
        />
        <LumenPicker
          label={spanish ? 'Esquinas' : 'Corners'}
          onValueChange={setCorners}
          options={cornerOptions.map(option => ({ label: spanish ? option.es : option.en, value: option.value }))}
          style={pickerStyle}
          value={corners}
        />
        <LumenPicker
          label={spanish ? 'Colores' : 'Colors'}
          onValueChange={setColor}
          options={colorOptions.map(option => ({ label: spanish ? option.es : option.en, value: option.value }))}
          style={pickerStyle}
          value={color}
        />
        <DemoCheckbox checked={logo} label={spanish ? 'Logotipo central' : 'Center logo'} onCheckedChange={setLogo} />
        <DemoActions>
          <DemoAction
            label="Unicode"
            onPress={() => {
              setValue('https://lumen.santi020k.com/日本語?name=Molina🌞')
            }}
          />
          <DemoAction
            label={spanish ? 'Vacío' : 'Empty'}
            onPress={() => {
              setValue('')
            }}
          />
          <DemoAction
            label={spanish ? 'Exceso' : 'Oversize'}
            onPress={() => {
              setValue('A'.repeat(10000))
            }}
          />
          <DemoAction
            label={spanish ? 'Restaurar' : 'Restore'}
            onPress={() => {
              setValue(defaultValue)
              setShape('square')
              setCorners('auto')
              setColor('default')
              setLogo(false)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
