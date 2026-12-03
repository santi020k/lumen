import {
  LumenBadge,
  type LumenKanbanCard,
  LumenKanbanColumn,
  type LumenKanbanColumnData,
  LumenText
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

export const KanbanColumnParityExample = (): ReactElement => {
  const [column, setColumn] = useState<LumenKanbanColumnData>({
    id: 'todo',
    label: 'To do',
    capacity: 3,
    cards: [
      { id: 'todo', label: 'Design mobile column', meta: 'Due tomorrow', tag: 'Design' },
      { id: 'test', label: 'Test accessible reorder', tag: 'Accessibility' }
    ]
  })

  const [disabled, setDisabled] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [opened, setOpened] = useState('No card opened')

  return (
    <View style={{ gap: 16 }}>
      <LumenKanbanColumn
        column={column}
        onColumnChange={setColumn}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Column unavailable' : null}
        onCardPress={setOpened}
        onAdd={() => {
          setColumn(current => ({
            ...current,
            cards: [...current.cards, { id: 'review', label: 'Review results', tag: 'Docs' }]
          }))
        }}
        renderCard={(card: LumenKanbanCard) => (
          <View style={{ alignItems: 'flex-start', gap: 6 }}>
            <LumenText variant="label">{card.label}</LumenText>
            {card.meta ? (
              <LumenText tone="muted" variant="caption">
                {card.meta}
              </LumenText>
            ) : null}
            {card.tag ? <LumenBadge>{card.tag}</LumenBadge> : null}
          </View>
        )}
      />
      <DemoReadout text={`Opened card: ${opened}`} />
      <DemoControls>
        <DemoCheckbox label="Disable column" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Read-only column" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
      </DemoControls>
    </View>
  )
}
