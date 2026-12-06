'use client'

import { useId } from 'react'

import { Button, Field, Input, Label, Stack } from './components.js'
import type { DataTableLayoutOptions, DataTableLayoutResult } from './data-table-layout-state.js'

const english = {
  region: 'Column layout',
  width: 'Width in pixels',
  earlier: 'Move earlier',
  later: 'Move later',
  pinStart: 'Pin to start',
  pinEnd: 'Pin to end',
  unpin: 'Unpin'
}

export const DataTableLayoutControls = ({
  columns,
  layout,
  labels,
  disabled = false
}: {
  columns: readonly { key: string; label: string }[]
  layout: DataTableLayoutResult
  labels?: DataTableLayoutOptions['labels']
  disabled?: boolean
}) => {
  const id = useId()
  const text = { ...english, ...labels }

  return (
    <fieldset disabled={disabled}>
      <legend>{text.region}</legend>
      <Stack gap="related">
        {layout.columnKeys.map((key, index) => {
          const label = columns.find(column => column.key === key)?.label ?? key
          const side = Object.hasOwn(layout.state.pinned, key) ? layout.state.pinned[key] : undefined

          const neighborSide = (offset: number) => {
            const neighbor = layout.columnKeys[index + offset]

            return neighbor && Object.hasOwn(layout.state.pinned, neighbor) ? layout.state.pinned[neighbor] : undefined
          }

          return (
            <Stack key={key} direction="horizontal" wrap gap="related" role="group" aria-label={label}>
              <Field controlId={`${id}-${index}`}>
                <Label htmlFor={`${id}-${index}`}>{`${label}: ${text.width}`}</Label>
                <Input
                  id={`${id}-${index}`}
                  type="number"
                  min={64}
                  max={1200}
                  value={layout.style(key).width}
                  onChange={event => {
                    layout.resize(key, event.currentTarget.valueAsNumber)
                  }}
                />
              </Field>
              <Button
                type="button"
                variant="outline"
                aria-label={`${label}: ${text.earlier}`}
                disabled={index === 0 || neighborSide(-1) !== side}
                onClick={() => {
                  layout.move(key, -1)
                }}
              >
                {text.earlier}
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-label={`${label}: ${text.later}`}
                disabled={index === layout.columnKeys.length - 1 || neighborSide(1) !== side}
                onClick={() => {
                  layout.move(key, 1)
                }}
              >
                {text.later}
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-pressed={side === 'start'}
                onClick={() => {
                  layout.pin(key, side === 'start' ? undefined : 'start')
                }}
              >
                {side === 'start' ? text.unpin : text.pinStart}
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-pressed={side === 'end'}
                onClick={() => {
                  layout.pin(key, side === 'end' ? undefined : 'end')
                }}
              >
                {side === 'end' ? text.unpin : text.pinEnd}
              </Button>
            </Stack>
          )
        })}
      </Stack>
    </fieldset>
  )
}
