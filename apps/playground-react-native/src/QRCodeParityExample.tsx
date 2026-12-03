// cspell:words Exceso Restaurar generar

import { LumenButton, LumenQRCode } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls } from './DemoControls'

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
        <DemoCheckbox label="Español" checked={spanish} onCheckedChange={setSpanish} />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue('https://lumen.santi020k.com/日本語?name=Molina🌞')
            }}
            size="sm"
          >
            Unicode
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue('')
            }}
            size="sm"
          >
            {spanish ? 'Vacío' : 'Empty'}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue('A'.repeat(10000))
            }}
            size="sm"
          >
            {spanish ? 'Exceso' : 'Oversize'}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue(defaultValue)
            }}
            size="sm"
          >
            {spanish ? 'Restaurar' : 'Restore'}
          </LumenButton>
        </DemoActions>
      </DemoControls>
    </View>
  )
}
