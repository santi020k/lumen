// cspell:words Menciones sugerencias coincidencias Cargando selección inválida Restaurar lectura Deshabilitado

import { LumenButton, LumenMentions, type LumenMentionsValue } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const initial: LumenMentionsValue = { text: 'Hello 😀 @al!', selection: { start: 12, end: 12 } }

const options = [
  { id: 'alice', label: 'Alice — Design', value: 'alice' },
  { id: 'alex', label: 'Alex — Engineering', value: 'alex' },
  { id: 'archived', label: 'Albert — Archived', value: 'albert', disabled: true }
]

export const MentionsParityExample = (): ReactElement => {
  const [value, setValue] = useState(initial)
  const [spanish, setSpanish] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [composing, setComposing] = useState(false)
  const [status, setStatus] = useState<'ready' | 'loading' | 'error'>('ready')

  return (
    <View testID="mentions-parity-example" style={{ gap: 16 }}>
      <LumenMentions
        label={spanish ? 'Menciones de ejemplo' : 'Example mentions'}
        value={value}
        onValueChange={setValue}
        options={options}
        disabled={disabled}
        readOnly={readOnly}
        isComposing={composing}
        status={status}
        labels={
          spanish
            ? {
                suggestions: 'Sugerencias',
                empty: 'Sin coincidencias',
                loading: 'Cargando sugerencias',
                error: 'No se pudieron cargar las sugerencias',
                invalid: 'Selección inválida',
                readOnly: 'Solo lectura'
              }
            : undefined
        }
      />
      <DemoReadout text={`Text: ${value.text}`} />
      <DemoControls>
        <DemoCheckbox label="Español" checked={spanish} onCheckedChange={setSpanish} />
        <DemoCheckbox label={spanish ? 'Deshabilitado' : 'Disabled'} checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label={spanish ? 'Solo lectura' : 'Read-only'} checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Composition hint" checked={composing} onCheckedChange={setComposing} />
        <DemoCheckbox
          label="Loading"
          checked={status === 'loading'}
          onCheckedChange={checked => {
            setStatus(checked ? 'loading' : 'ready')
          }}
        />
        <DemoCheckbox
          label="Error"
          checked={status === 'error'}
          onCheckedChange={checked => {
            setStatus(checked ? 'error' : 'ready')
          }}
        />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue({ ...value, selection: { start: -1, end: -1 } })
            }}
            size="sm"
          >
            {spanish ? 'Selección inválida' : 'Invalid selection'}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue(initial)

              setDisabled(false)

              setReadOnly(false)

              setComposing(false)

              setStatus('ready')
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
