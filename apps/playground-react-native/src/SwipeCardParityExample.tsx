import { LumenSwipeCard, LumenText, useLumenTheme } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoControls } from './DemoControls'

const projects = [
  { name: 'Pocket atlas', description: 'A walking guide to the city’s hidden gardens.' },
  { name: 'Open studio', description: 'An audio tour of independent workshops.' },
  { name: 'Field notes', description: 'A journal for sightings on the trail.' }
] as const

export const SwipeCardParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [disabled, setDisabled] = useState(false)
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState(0)
  const project = projects[index]

  return (
    <View style={{ gap: theme.spacing.md }} testID="swipe-card-parity-example">
      {project ? (
        <LumenSwipeCard
          key={project.name}
          disabled={disabled}
          endAction={{ label: 'Save', announcement: 'Project saved' }}
          startAction={{ label: 'Skip', announcement: 'Project skipped' }}
          onSwipe={direction => {
            if (direction === 'end') setSaved(count => count + 1)
            setIndex(current => current + 1)
          }}
        >
          <View style={{ gap: theme.spacing.sm, padding: theme.spacing.xl }}>
            <LumenText variant="caption" tone="muted">{`Project ${index + 1} of ${projects.length}`}</LumenText>
            <LumenText variant="title">{project.name}</LumenText>
            <LumenText tone="soft">{project.description}</LumenText>
          </View>
        </LumenSwipeCard>
      ) : (
        <LumenText variant="title">All projects reviewed</LumenText>
      )}
      <LumenText tone="soft">{`Saved ${saved} of ${projects.length}`}</LumenText>
      <DemoControls>
        <DemoCheckbox label="Disabled" checked={disabled} onCheckedChange={setDisabled} />
        <DemoActions>
          <DemoAction
            label="Start again"
            onPress={() => {
              setIndex(0)
              setSaved(0)
              setDisabled(false)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
