// cspell:words Exceso Restaurar generar

import { LumenQRCode } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoControls, DemoLanguage } from './DemoControls'

const defaultValue = 'https://lumen.santi020k.com'

export const QRCodeParityExample = (): ReactElement => {
  const [value, setValue] = useState(defaultValue)
  const [spanish, setSpanish] = useState(false)

  return (
    <View testID="qrcode-parity-example" style={{ gap: 16 }}>
      <LumenQRCode
        label={spanish ? 'Código QR de ejemplo' : 'Example QR code'}
        value={value}
        errorLabel={spanish ? 'No se pudo generar el código QR' : 'Unable to generate QR code'}
        showValue={value.length < 200}
      />
      <DemoControls>
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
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
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
