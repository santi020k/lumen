import {
  LumenButton,
  LumenCommand,
  type LumenCommandGroup,
  type LumenCommandItem,
  LumenSheet
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const groups: readonly LumenCommandGroup[] = [
  {
    id: 'navigation',
    label: 'Navigation',
    items: [
      {
        id: 'note',
        label: 'Show documentation note',
        detail: 'Read local guidance',
        keywords: ['guide', 'manual'],
        shortcut: '⌘D'
      }
    ]
  },
  {
    id: 'actions',
    label: 'Actions',
    items: [
      { id: 'preview', label: 'Toggle preview' },
      { id: 'reset', label: 'Reset example' },
      { id: 'unavailable', label: 'Unavailable command', disabled: true }
    ]
  }
]

export const CommandParityExample = (): ReactElement => {
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState<string | null>('note')
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [preview, setPreview] = useState(false)
  const [message, setMessage] = useState('Choose a command')

  const select = (item: LumenCommandItem): void => {
    if (item.id === 'preview') setPreview(current => !current)

    if (item.id === 'reset') {
      setPreview(false)

      setQuery('')

      setActiveId(null)
    }

    setMessage(
      item.id === 'note'
        ? 'Documentation: search for a component and inspect its public contract.'
        : `Selected ${item.label}`
    )

    setOpen(false)
  }

  return (
    <View style={{ gap: 16 }}>
      <LumenButton
        onPress={() => {
          setOpen(true)
        }}
        style={{ alignSelf: 'flex-start' }}
      >
        Open commands
      </LumenButton>
      <LumenSheet
        visible={open}
        onDismiss={() => {
          setOpen(false)
        }}
        avoidKeyboard
        presentation="adaptive"
        safeAreaInsets={insets}
      >
        <LumenCommand
          label="Project commands"
          groups={empty ? [] : groups}
          open={open}
          onOpenChange={setOpen}
          query={query}
          onQueryChange={next => {
            setQuery(next)

            setActiveId(null)
          }}
          activeId={activeId}
          onActiveIdChange={setActiveId}
          onSelect={select}
          readOnly={readOnly}
          loading={loading}
          error={error ? 'Commands unavailable' : null}
          formatCount={count => `${count} commands`}
        />
      </LumenSheet>
      <DemoReadout text={message} />
      <DemoReadout text={preview ? 'Preview enabled' : 'Preview disabled'} />
      <DemoControls>
        <DemoCheckbox label="Read only" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
        <DemoCheckbox label="Empty" checked={empty} onCheckedChange={setEmpty} />
      </DemoControls>
    </View>
  )
}
