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
import { LumenClockIconGraphic } from '@santi020k/lumen-react-native/icons/clock'
import { LumenSunIconGraphic } from '@santi020k/lumen-react-native/icons/sun'
import { type ReactElement, type ReactNode, useState } from 'react'
import { View } from 'react-native'

import { appearances, type ControlName } from './gallery-appearances'

const range = [
  { label: 'Day', value: 'day', icon: LumenSunIconGraphic, badge: '3' },
  { label: 'Week', value: 'week', icon: LumenCalendarIconGraphic, badge: '12' }
]

const GalleryControl = ({ name, index }: { name: ControlName; index: number }): ReactElement => {
  const [choice, choose] = useState('day')
  const [on, toggle] = useState(true)
  const [approved, approve] = useState(false)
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
    case 'Checkbox': {
      const appearance = appearances[name][index] ?? appearances[name][0]
      const detailed = appearance === 'card' || appearance === 'descriptive'
      return (
        <View style={{ gap: appearance === 'compact' ? 0 : 6 }}>
          <LumenCheckbox
            label="Contrast reviewed"
            description={detailed ? 'Text and icon colors' : undefined}
            checked={on}
            onCheckedChange={toggle}
            appearance={appearance}
          />
          <LumenCheckbox
            label="Layout reviewed"
            description={detailed ? 'Spacing at larger text sizes' : undefined}
            checked={approved}
            onCheckedChange={approve}
            appearance={appearance}
          />
        </View>
      )
    }
    case 'Radio group':
      return (
        <LumenRadioGroup
          label="Frequency"
          options={[
            { label: 'Daily', value: 'day', icon: LumenSunIconGraphic },
            { label: 'Weekly', value: 'week', icon: LumenCalendarIconGraphic }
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
          options={[...range, { label: 'Month', value: 'month', icon: LumenClockIconGraphic }].map(
            ({ icon, label, value }) =>
              appearances[name][index] === 'icons' ? { icon, label, value } : { label, value }
          )}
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
        <View>
          <LumenText variant="label">Project name</LumenText>
          <LumenTextField
            accessibilityLabel="Project name"
            placeholder="Lumen Studio"
            value={text}
            onChangeText={edit}
            appearance={appearances[name][index] ?? appearances[name][0]}
          />
        </View>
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

const styleTitle = (value: string): string =>
  value === 'iconLabel' ? 'Icon and label' : value.charAt(0).toUpperCase() + value.slice(1)

export const GalleryAppearance = ({
  name,
  expanded,
  expand,
  details
}: {
  name: ControlName
  details: ReactElement
  expanded: boolean
  expand: (next: boolean) => void
}): ReactElement => {
  const choices: readonly string[] = appearances[name]
  const [index, select] = useState(0)
  const [other, compare] = useState(1)
  const [open, setOpen] = useState(false)
  const [revision, reset] = useState(0)
  const theme = useLumenTheme()
  const options = choices.map((choice, i) => ({ label: styleTitle(choice), value: String(i) }))
  const current = options[index]?.label ?? ''
  const column = { flexBasis: 240, flexGrow: 1, minWidth: 0, gap: theme.spacing.sm }
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, flexWrap: 'wrap' }}>
        <LumenText accessibilityRole="header" variant="label" style={{ flexGrow: 1, flexBasis: 74 }}>
          {name}
        </LumenText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, maxWidth: '100%' }}>
          <LumenButton
            style={{ flexShrink: 1 }}
            size="sm"
            intent="secondary"
            accessibilityState={{ expanded: open }}
            onPress={() => {
              setOpen(!open)
            }}
          >{`${current} · ${index + 1} of ${choices.length}`}</LumenButton>
          {details}
        </View>
      </View>
      {open && (
        <LumenRadioGroup
          label={`${name} style`}
          options={options}
          value={String(index)}
          onValueChange={value => {
            const next = Number(value)
            if (next === other) compare(index)
            select(next)
            setOpen(false)
          }}
        />
      )}
      <View key={revision} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
        <View style={column}>
          {expanded && <LumenText variant="label">{current}</LumenText>}
          <GalleryControl name={name} index={index} />
        </View>
        {expanded && (
          <View style={column}>
            <LumenText variant="label">{options[other]?.label}</LumenText>
            <GalleryControl name={name} index={other} />
          </View>
        )}
      </View>
      {expanded && (
        <LumenRadioGroup
          label="Compare with"
          appearance="horizontal"
          options={options.filter(item => item.value !== String(index))}
          value={String(other)}
          onValueChange={value => {
            compare(Number(value))
          }}
        />
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <LumenButton
          size="sm"
          intent="quiet"
          onPress={() => {
            expand(!expanded)
          }}
        >
          {expanded ? 'Collapse' : 'Expand and compare'}
        </LumenButton>
        <LumenButton
          accessibilityLabel={`Reset ${name}`}
          size="sm"
          intent="quiet"
          onPress={() => {
            select(0)
            compare(1)
            setOpen(false)
            expand(false)
            reset(value => value + 1)
          }}
        >
          Reset
        </LumenButton>
      </View>
    </>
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
