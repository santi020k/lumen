// cspell:words Menciones sugerencias coincidencias Cargando selección inválida Restaurar lectura Deshabilitado

import { LumenMentions, type LumenMentionsValue } from '@santi020k/lumen-react-native'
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
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
        <DemoChoice
          label="Status"
          value={status}
          options={[
            { label: 'Ready', value: 'ready' },
            { label: 'Loading', value: 'loading' },
            { label: 'Error', value: 'error' }
          ]}
          onValueChange={setStatus}
        />
        <DemoCheckbox label={spanish ? 'Deshabilitado' : 'Disabled'} checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label={spanish ? 'Solo lectura' : 'Read-only'} checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Composition hint" checked={composing} onCheckedChange={setComposing} />
        <DemoActions>
          <DemoAction
            label={spanish ? 'Selección inválida' : 'Invalid selection'}
            onPress={() => {
              setValue({ ...value, selection: { start: -1, end: -1 } })
            }}
          />
          <DemoAction
            label={spanish ? 'Restaurar' : 'Restore'}
            onPress={() => {
              setValue(initial)

              setDisabled(false)

              setReadOnly(false)

              setComposing(false)

              setStatus('ready')
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
