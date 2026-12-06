// cspell:words Publicado

import type { LumenKanbanMoveDetail } from '@santi020k/lumen-core'
import { Button, Card, KanbanBoard, KanbanColumn, Stack, useKanban, VisuallyHidden } from '@santi020k/lumen-react'
import { useState } from 'react'

export const KanbanFeedbackAudit = () => {
  const [column, setColumn] = useState('planned')
  const [pending, setPending] = useState<LumenKanbanMoveDetail | null>(null)
  const board = useKanban({ locale: 'es', onMoveRequest: setPending })
  const finish = (status: 'completed' | 'failed'): void => {
    if (!pending) return

    if (status === 'completed') setColumn(pending.toColumn)

    board.reportMoveResult({ ...pending, status })
    setPending(null)
  }

  return (
    <Stack gap="group">
      <KanbanBoard id="react-board" {...board.rootProps} aria-label="React editorial workflow" lang="es">
        {['planned', 'released'].map(value => (
          <KanbanColumn
            key={value}
            value={value}
            {...board.getColumnProps(value)}
            aria-label={value === 'planned' ? 'Pendiente' : 'Publicado'}
          >
            <h3>{value === 'planned' ? 'Pendiente' : 'Publicado'}</h3>
            {column === value && (
              <Card as="article" {...board.getItemProps('react-release')} data-ui-kanban-item-label="Notas de versión">
                <Stack gap="sm">
                  <strong>Release notes</strong>
                  <Button
                    {...board.getHandleProps('react-release')}
                    aria-label="Move React release notes"
                    variant="secondary"
                  >
                    Move
                  </Button>
                </Stack>
              </Card>
            )}
          </KanbanColumn>
        ))}
        <VisuallyHidden {...board.liveRegionProps} />
      </KanbanBoard>
      <Stack direction="horizontal" wrap gap="sm">
        <Button
          variant="secondary"
          onClick={() =>
            board.requestMove({
              fromColumn: column,
              toColumn: column === 'planned' ? 'released' : 'planned',
              itemId: 'react-release',
              input: 'pointer'
            })
          }
        >
          Request React move
        </Button>
        <Button
          disabled={!pending}
          onClick={() => {
            finish('completed')
          }}
        >
          Confirm React move
        </Button>
        <Button
          disabled={!pending}
          variant="secondary"
          onClick={() => {
            finish('failed')
          }}
        >
          Fail React move
        </Button>
      </Stack>
    </Stack>
  )
}
