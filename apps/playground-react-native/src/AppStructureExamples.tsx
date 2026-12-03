import {
  LumenAdaptiveModal,
  LumenButton,
  LumenCard,
  LumenEntrance,
  LumenScreen,
  LumenText,
  LumenTextField
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

const projects = ['Field notes', 'Release checklist', 'Design review'] as const
// The playground renders inside its own scroll view, so the scaffold demo uses example insets.
const exampleInsets = { bottom: 16, left: 0, right: 0, top: 12 }

export const ScreenExample = (): ReactElement => {
  const [refreshing, setRefreshing] = useState(false)

  return (
    <View testID="component-screen" style={{ height: 360 }}>
      <LumenScreen
        contentContainerStyle={{ gap: 12 }}
        footer={<LumenButton intent="secondary">Create project</LumenButton>}
        header={<LumenText variant="title">Projects</LumenText>}
        refreshAccessibilityLabel="Refresh projects"
        refreshing={refreshing}
        safeAreaInsets={exampleInsets}
        onRefresh={() => {
          setRefreshing(true)

          globalThis.setTimeout(() => {
            setRefreshing(false)
          }, 800)
        }}
      >
        {projects.map(project => (
          <LumenCard key={project}>
            <LumenText>{project}</LumenText>
          </LumenCard>
        ))}
      </LumenScreen>
    </View>
  )
}

export const EntranceExample = (): ReactElement => {
  const [generation, setGeneration] = useState(0)

  return (
    <View testID="component-entrance" style={{ gap: 12 }}>
      {projects.map((project, index) => (
        <LumenEntrance key={`${project}-${String(generation)}`} index={index}>
          <LumenCard>
            <LumenText>{project}</LumenText>
          </LumenCard>
        </LumenEntrance>
      ))}
      <LumenButton
        intent="quiet"
        size="sm"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => {
          setGeneration(previous => previous + 1)
        }}
      >
        Replay entrance
      </LumenButton>
    </View>
  )
}

export const AdaptiveModalExample = ({ initiallyVisible }: { initiallyVisible: boolean }): ReactElement => {
  const [visible, setVisible] = useState(initiallyVisible)
  const [name, setName] = useState('Field notes')

  return (
    <View testID="component-adaptive-modal">
      <LumenButton
        intent="outline"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => {
          setVisible(true)
        }}
      >
        Rename project
      </LumenButton>
      <LumenAdaptiveModal
        confirmLabel="Rename"
        description="Compact windows show a bottom sheet; wide windows center a dialog."
        visible={visible}
        title="Rename project"
        onConfirm={() => {
          setVisible(false)
        }}
        onDismiss={() => {
          setVisible(false)
        }}
      >
        <LumenTextField accessibilityLabel="Project name" value={name} onChangeText={setName} />
      </LumenAdaptiveModal>
    </View>
  )
}
