import { LumenButton, type LumenTreeNode, LumenTreeSelect } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const treeSelectNodes: readonly LumenTreeNode[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'design', label: 'Design', parentId: 'workspace' },
  { id: 'mobile', label: 'Mobile', parentId: 'design' },
  { id: 'archive', label: 'Locked archive', disabled: true },
  { id: 'past', label: 'Past project', parentId: 'archive' }
]

export const TreeSelectParityExample = (): ReactElement => {
  const [value, setValue] = useState<string | null>(null)
  const [disabled, setDisabled] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [empty, setEmpty] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <LumenTreeSelect
        label="Project"
        placeholder="Choose a project"
        nodes={empty ? [] : treeSelectNodes}
        value={value}
        onValueChange={setValue}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Projects unavailable' : null}
      />
      <DemoReadout text={`Controlled ID: ${value ?? 'none'}`} />
      <DemoControls>
        <DemoCheckbox label="Disable picker" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Read-only picker" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
        <DemoCheckbox label="Empty options" checked={empty} onCheckedChange={setEmpty} />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue('retained-record')
            }}
            size="sm"
          >
            Restore unknown ID
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setValue(null)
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
