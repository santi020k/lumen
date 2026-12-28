import {
  LumenButton,
  LumenCheckbox,
  LumenDisclosure,
  LumenProvider,
  LumenRadioGroup,
  LumenRating,
  LumenSegmentedControl,
  LumenSlider,
  LumenTabs,
  LumenText,
  LumenTextField,
  LumenToggle,
  LumenToggleGroup,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenCalendarIconGraphic } from '@santi020k/lumen-react-native/icons/calendar'
import { LumenSunIconGraphic } from '@santi020k/lumen-react-native/icons/sun'
import { type ReactElement, type ReactNode, useState } from 'react'
import { View } from 'react-native'

import { appearances, type ControlName } from './gallery-appearances'

const range = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' }
]

export const GalleryControl = ({ name, index }: { name: ControlName; index: number }): ReactElement => {
  const [choice, choose] = useState('day')
  const [on, toggle] = useState(true)
  const [volume, adjust] = useState(60)
  const [rating, rate] = useState(4)
  const [text, edit] = useState('')
  switch (name) {
    case 'Toggle':
      return (
        <LumenToggle
          label="Notifications"
          value={on}
          onValueChange={toggle}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Checkbox':
      return (
        <LumenCheckbox
          label="Reviewed"
          checked={on}
          onCheckedChange={toggle}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Radio group':
      return (
        <LumenRadioGroup
          label="Frequency"
          options={[
            { label: 'Daily', value: 'day' },
            { label: 'Weekly', value: 'week' }
          ]}
          value={choice}
          onValueChange={choose}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Tabs':
      return (
        <LumenTabs
          label="Range"
          options={range}
          value={choice}
          onValueChange={choose}
          appearance={appearances[name][index] ?? appearances[name][0]}
        >
          <LumenText>{choice === 'day' ? '3 updates today' : '12 updates this week'}</LumenText>
        </LumenTabs>
      )
    case 'Segmented control':
      return (
        <LumenSegmentedControl
          label="Range"
          showLabel={false}
          options={
            appearances[name][index] === 'icons'
              ? range.map(option => ({
                  ...option,
                  icon: option.value === 'day' ? LumenSunIconGraphic : LumenCalendarIconGraphic
                }))
              : range
          }
          value={choice}
          onValueChange={choose}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Slider':
      return (
        <LumenSlider
          label="Volume"
          value={volume}
          onValueChange={adjust}
          step={index === 0 ? 1 : 10}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Rating':
      return (
        <LumenRating
          label="Sample rating"
          value={rating}
          onValueChange={rate}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Text field':
      return (
        <LumenTextField
          accessibilityLabel="Project name"
          placeholder="Project name"
          value={text}
          onChangeText={edit}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Toggle group':
      return (
        <LumenToggleGroup
          label="Formatting"
          items={[
            { value: 'bold', label: 'Bold' },
            { value: 'italic', label: 'Italic' }
          ]}
          defaultValue={['bold']}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
  }
}

export const GalleryAppearance = ({
  name,
  index,
  select
}: {
  name: ControlName
  index: number
  select: (next: number) => void
}): ReactElement => {
  const choices = appearances[name]
  const current = choices[index] ?? choices[0]
  return (
    <LumenButton
      intent="quiet"
      size="sm"
      accessibilityLabel={`${name} style, ${current}. Next appearance`}
      onPress={() => {
        select((index + 1) % choices.length)
      }}
    >
      {`${current.charAt(0).toUpperCase()}${current.slice(1)} ↻`}
    </LumenButton>
  )
}

export const GalleryPreview = ({ children }: { children: ReactNode }): ReactElement => {
  const [expanded, expand] = useState(false)
  const [compact, setCompact] = useState(false)
  const [large, setLarge] = useState(false)
  const [compare, setCompare] = useState(false)
  const theme = useLumenTheme()
  const sizes = theme.fontSizes
  const preview = {
    ...theme,
    fontSizes: large
      ? {
          xs: sizes.xs * 1.35,
          sm: sizes.sm * 1.35,
          md: sizes.md * 1.35,
          lg: sizes.lg * 1.35,
          xl: sizes.xl * 1.35,
          '2xl': sizes['2xl'] * 1.35
        }
      : sizes,
    spacing: compact
      ? { ...theme.spacing, md: theme.spacing.sm, lg: theme.spacing.md, xl: theme.spacing.lg }
      : theme.spacing
  }
  return (
    <>
      <LumenDisclosure title="Preview settings" expanded={expanded} onExpandedChange={expand}>
        <LumenToggle label="Compact spacing" value={compact} onValueChange={setCompact} />
        <LumenToggle label="Larger text" value={large} onValueChange={setLarge} />
        <LumenToggle label="Compare states" value={compare} onValueChange={setCompare} />
        {compare && (
          <View style={{ gap: theme.spacing.sm }}>
            <LumenCheckbox label="Default" checked={false} onCheckedChange={() => undefined} />
            <LumenCheckbox label="Selected" checked onCheckedChange={() => undefined} />
            <LumenCheckbox label="Mixed" checked={false} indeterminate onCheckedChange={() => undefined} />
            <LumenCheckbox label="Disabled" checked={false} disabled onCheckedChange={() => undefined} />
            <LumenTextField accessibilityLabel="Invalid email" error value="demo" readOnly />
            <LumenButton loading>Saving changes</LumenButton>
          </View>
        )}
      </LumenDisclosure>
      <LumenProvider theme={preview}>{children}</LumenProvider>
    </>
  )
}
