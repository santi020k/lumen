import {
  LumenKanbanBoard,
  type LumenKanbanColumnData,
  type LumenKanbanMoveDetail,
  LumenText
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls } from './DemoControls'

export const KanbanBoardParityExample = (): ReactElement => {
  const [columns, setColumns] = useState<readonly LumenKanbanColumnData[]>([
    {
      id: 'todo',
      label: 'To do',
      cards: [
        { id: 'design', label: 'Design mobile board', meta: 'Due tomorrow', tag: 'Design' },
        { id: 'test', label: 'Test keyboard moves', meta: '2 checks', tag: 'Accessibility' }
      ]
    },
    {
      id: 'done',
      label: 'Done',
      cards: [{ id: 'docs', label: 'Publish board guide', meta: 'Shipped Monday', tag: 'Docs' }],
      capacity: 2
    }
  ])

  const [disabled, setDisabled] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [lastMove, setLastMove] = useState('No move requested')
  const cardLabel = (id: string): string =>
    columns.flatMap(column => column.cards).find(card => card.id === id)?.label ?? id

  const describeMove = (move: LumenKanbanMoveDetail): void => {
    const { beforeId, fromColumn, itemId, toColumn } = move
    const position = beforeId === undefined ? 'last' : `before ${cardLabel(beforeId)}`
    setLastMove(`${cardLabel(itemId)}: ${fromColumn} → ${toColumn}, ${position}`)
  }

  return (
    <View style={{ gap: 16 }}>
      <LumenKanbanBoard
        label="Project board"
        columns={empty ? [] : columns}
        onColumnsChange={setColumns}
        onMove={describeMove}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Board unavailable' : null}
      />
      <DemoControls>
        <LumenText>{lastMove}</LumenText>
        <DemoCheckbox label="Disable board" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Empty board" checked={empty} onCheckedChange={setEmpty} />
        <DemoCheckbox label="Read-only board" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
      </DemoControls>
    </View>
  )
}
