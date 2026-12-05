import { LumenTooltip } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

export const TooltipParityExample = (): ReactElement => {
  const [visible, setVisible] = useState(false)
  const [disabled, setDisabled] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-start' }}>
        <LumenTooltip
          label="Project privacy help"
          text="This playground uses synthetic project information."
          visible={visible}
          onVisibleChange={setVisible}
          disabled={disabled}
          dismissLabel="Close explanation"
        />
      </View>
      <DemoReadout text={`Host visibility: ${visible ? 'shown' : 'hidden'}`} />
      <DemoControls>
        <DemoCheckbox label="Disable help" checked={disabled} onCheckedChange={setDisabled} />
        <DemoActions>
          <DemoAction
            label="Show help explicitly"
            disabled={disabled}
            onPress={() => {
              setVisible(true)
            }}
          />
          <DemoAction
            label="Dismiss help explicitly"
            onPress={() => {
              setVisible(false)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
