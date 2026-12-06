import { LumenTransfer, type LumenTransferValue } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const items = [
  { id: 'design', label: 'Design', detail: 'Interface library' },
  { id: 'docs', label: 'Documentation' },
  { id: 'release', label: 'Release', detail: 'Managed by the host', disabled: true }
]

const formatItemCount = (count: number): string => (count === 1 ? '1 item' : `${count} items`)

export const TransferParityExample = (): ReactElement => {
  const [value, setValue] = useState<LumenTransferValue>({ selectedIds: ['release', 'external-id'], checkedIds: [] })
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [empty, setEmpty] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <LumenTransfer
        label="Project transfer"
        items={empty ? [] : items}
        value={value}
        onValueChange={setValue}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Transfer unavailable' : null}
        formatCount={formatItemCount}
      />
      <DemoReadout text={`Target IDs: ${value.selectedIds.join(', ')}`} />
      <DemoReadout text={`Checked IDs: ${value.checkedIds.join(', ') || 'None'}`} />
      <DemoControls>
        <DemoCheckbox label="Read only" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
        <DemoCheckbox label="Empty" checked={empty} onCheckedChange={setEmpty} />
      </DemoControls>
    </View>
  )
}
