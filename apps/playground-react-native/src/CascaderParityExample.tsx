import { LumenButton, LumenCascader } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const nodes = [
  { id: 'americas', label: 'Americas' },
  { id: 'colombia', label: 'Colombia', parentId: 'americas' },
  { id: 'bogota', label: 'Bogotá', parentId: 'colombia' },
  { id: 'locked', label: 'Unavailable region', disabled: true }
]

export const CascaderParityExample = (): ReactElement => {
  const [path, setPath] = useState<readonly string[]>([])
  const [disabled, setDisabled] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <LumenCascader
        label="Destination"
        placeholder="Choose a destination"
        nodes={nodes}
        selectedPath={path}
        onSelectionChange={setPath}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Destinations unavailable' : null}
      />
      <DemoReadout text={`Selected path: ${path.length > 0 ? path.join(' / ') : 'none'}`} />
      <DemoControls>
        <DemoCheckbox label="Disable cascader" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Read-only selection" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setPath(['missing'])
            }}
            size="sm"
          >
            Unknown path
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setPath([])
            }}
            size="sm"
          >
            Clear selection
          </LumenButton>
        </DemoActions>
      </DemoControls>
    </View>
  )
}
