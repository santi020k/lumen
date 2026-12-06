import type { LumenCollectionMove, LumenCollectionNode } from '@santi020k/lumen-core'
import { Button, Card, Field, Label, Select, Stack, useCollectionMovement } from '@santi020k/lumen-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'

export interface CollectionRecord extends LumenCollectionNode {
  label: string
  container?: boolean
}
export interface CollectionMovementRecipeProps {
  items: readonly CollectionRecord[]
  onMove: (move: LumenCollectionMove, items: readonly CollectionRecord[]) => void
  disabled?: boolean
  status?: string
}

export const CollectionMovementRecipe = ({
  items,
  onMove,
  disabled = false,
  status
}: CollectionMovementRecipeProps) => {
  const id = useId()
  const handlesRef = useRef(new Map<string, HTMLButtonElement>())
  const focusIdRef = useRef<string | undefined>(undefined)

  useLayoutEffect(() => {
    const target = focusIdRef.current

    if (target) handlesRef.current.get(target)?.focus()

    focusIdRef.current = undefined
  })

  const [targetId, setTargetId] = useState('')
  const [position, setPosition] = useState<LumenCollectionMove['position']>('before')

  const movement = useCollectionMovement({
    items,
    onMove: (move, next) => {
      focusIdRef.current = move.itemId

      onMove(move, next)
    },
    disabled,
    canMove: move => move.position !== 'inside' || items.some(item => item.id === move.targetId && item.container),
    labels: {
      handle: item => `Move ${item.label}`,
      invalid: 'That destination is unavailable.',
      requested: (item, target, placement) => `Move requested: ${item.label} ${placement} ${target.label}.`
    }
  })

  const selected = items.find(item => item.id === movement.selectedId)

  const targets = items.filter(
    item => selected && movement.canMove({ itemId: selected.id, targetId: item.id, position })
  )

  const depths = new Map<string, number>()

  return (
    <Card aria-label="Organize collection">
      <Stack gap="group">
        <p>Select Move to reorder or move an item into a folder. You can also drag a Move button before another row.</p>
        <Stack role="list" aria-label="Collection" gap="related">
          {movement.items.map(item => {
            const depth = item.parentId === null ? 0 : (depths.get(item.parentId) ?? 0) + 1

            depths.set(item.id, depth)

            return (
              <Stack
                key={item.id}
                role="listitem"
                direction="horizontal"
                wrap
                gap="related"
                style={{ marginInlineStart: `${Math.min(depth, 6)}rem` }}
                {...movement.getDropProps(item.id)}
              >
                <span>
                  {item.label}
                  {item.container ? ' (folder)' : ''}
                </span>
                <Button
                  {...movement.getHandleProps(item)}
                  ref={element => {
                    if (element) handlesRef.current.set(item.id, element)
                    else handlesRef.current.delete(item.id)
                  }}
                  variant="outline"
                >
                  Move
                </Button>
              </Stack>
            )
          })}
        </Stack>
        {selected && (
          <Stack role="group" aria-label={`Move ${selected.label}`} gap="related">
            <Field controlId={`${id}-position`}>
              <Label htmlFor={`${id}-position`}>Placement</Label>
              <Select
                id={`${id}-position`}
                value={position}
                options={[
                  { value: 'before', label: 'Before' },
                  { value: 'after', label: 'After' },
                  { value: 'inside', label: 'Inside folder' }
                ]}
                onValueChange={value => {
                  if (value === 'before' || value === 'after' || value === 'inside') setPosition(value)
                }}
              />
            </Field>
            <Field controlId={`${id}-target`}>
              <Label htmlFor={`${id}-target`}>Destination</Label>
              <Select
                id={`${id}-target`}
                value={targets.some(item => item.id === targetId) ? targetId : ''}
                placeholder="Choose destination"
                options={targets.map(item => ({ value: item.id, label: item.label }))}
                onValueChange={setTargetId}
              />
            </Field>
            <Stack direction="horizontal" gap="related" wrap>
              <Button
                type="button"
                disabled={!targets.some(item => item.id === targetId)}
                onClick={() => {
                  movement.request({ itemId: selected.id, targetId, position })
                }}
              >
                Move item
              </Button>
              <Button type="button" variant="outline" onClick={movement.cancel}>
                Cancel move
              </Button>
            </Stack>
          </Stack>
        )}
        <p role="status">{status || movement.announcement}</p>
      </Stack>
    </Card>
  )
}

const initial: CollectionRecord[] = [
  { id: 'research', parentId: null, label: 'Research', container: true },
  { id: 'interviews', parentId: 'research', label: 'Interviews' },
  { id: 'design', parentId: null, label: 'Design', container: true },
  { id: 'drafts', parentId: 'design', label: 'Design drafts' },
  { id: 'release', parentId: null, label: 'Release checklist' }
]

export const CollectionMovementDemo = () => {
  const [items, setItems] = useState<readonly CollectionRecord[]>(initial)

  return (
    <CollectionMovementRecipe
      items={items}
      onMove={(_move, next) => {
        setItems(next)
      }}
    />
  )
}
