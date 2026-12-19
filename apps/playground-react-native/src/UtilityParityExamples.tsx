// cspell:words Noor
import {
  LumenAnimatedNumber,
  LumenButton,
  LumenCard,
  LumenChangeSummary,
  type LumenChangeSummaryItem,
  LumenDivider,
  LumenIconButton,
  LumenLanguageToggle,
  LumenListBox,
  type LumenListBoxOption,
  LumenSecretValue,
  LumenText,
  LumenThemeToggle,
  type LumenToastPlacement,
  LumenToastViewport,
  LumenToggleButton,
  LumenToolbar,
  useLumenTheme,
  useToast
} from '@santi020k/lumen-react-native'
import { LumenCodeIconGraphic } from '@santi020k/lumen-react-native/icons/code'
import { LumenItalicIconGraphic } from '@santi020k/lumen-react-native/icons/italic'
import { LumenLetterBIconGraphic } from '@santi020k/lumen-react-native/icons/letter-b'
import { LumenLinkIconGraphic } from '@santi020k/lumen-react-native/icons/link'
import { LumenUnderlineIconGraphic } from '@santi020k/lumen-react-native/icons/underline'
import { type ReactElement, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoChoice, DemoControls, DemoReadout } from './DemoControls'

const metricTextStyle = { fontSize: 28, lineHeight: 34 }

interface MetricProps {
  children: ReactElement
  label: string
}

const Metric = ({ children, label }: MetricProps): ReactElement => (
  <LumenCard padding="lg" style={{ flexBasis: '40%', flexGrow: 1, gap: 4 }}>
    <LumenText tone="muted" variant="caption">
      {label}
    </LumenText>
    {children}
  </LumenCard>
)

export const AnimatedNumberParityExample = (): ReactElement => {
  const [run, setRun] = useState(0)
  const [boosted, setBoosted] = useState(false)

  return (
    <View testID="animated-number-parity-example" style={{ gap: 16 }}>
      <View key={run} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Metric label="Active workspaces">
          <LumenAnimatedNumber style={metricTextStyle} textVariant="title" value={boosted ? 1418 : 1234} />
        </Metric>
        <Metric label="Deploy success">
          <LumenAnimatedNumber
            decimals={1}
            style={metricTextStyle}
            suffix="%"
            textVariant="title"
            value={boosted ? 99.9 : 99.8}
          />
        </Metric>
        <Metric label="Median build">
          <LumenAnimatedNumber style={metricTextStyle} suffix="s" textVariant="title" value={boosted ? 38 : 42} />
        </Metric>
        <Metric label="Shipping since">
          <LumenAnimatedNumber
            grouping={false}
            style={metricTextStyle}
            textVariant="title"
            value={boosted ? 2015 : 2014}
            variant="odometer"
          />
        </Metric>
      </View>
      <DemoControls>
        <DemoCheckbox checked={boosted} label="Next values" onCheckedChange={setBoosted} />
        <DemoActions>
          <DemoAction
            label="Replay"
            onPress={() => {
              setRun(current => current + 1)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}

const reviewItems: readonly LumenChangeSummaryItem[] = [
  { after: 'Bob', before: 'Alice', changed: true, id: 'owner', label: 'Owner' },
  { after: 'Pro', before: 'Starter', changed: true, id: 'plan', label: 'Plan' },
  { after: 'Active', before: 'Active', changed: false, id: 'status', label: 'Status' }
]

export const ChangeSummaryParityExample = (): ReactElement => {
  const [showUnchanged, setShowUnchanged] = useState(true)
  const items = showUnchanged ? reviewItems : reviewItems.filter(item => item.changed)

  return (
    <View testID="change-summary-parity-example" style={{ gap: 16 }}>
      <LumenChangeSummary items={items} label="Review changes" summary="2 changed fields" />
      <DemoControls>
        <DemoCheckbox checked={showUnchanged} label="Unchanged rows" onCheckedChange={setShowUnchanged} />
      </DemoControls>
    </View>
  )
}

const formatting = [
  { icon: LumenLetterBIconGraphic, label: 'Bold', value: 'bold' },
  { icon: LumenItalicIconGraphic, label: 'Italic', value: 'italic' },
  { icon: LumenUnderlineIconGraphic, label: 'Underline', value: 'underline' },
  { icon: LumenCodeIconGraphic, label: 'Inline code', value: 'code' }
] as const

export const ToolbarParityExample = (): ReactElement => {
  const [marks, setMarks] = useState<readonly string[]>(['bold'])
  const [vertical, setVertical] = useState(false)
  const [action, setAction] = useState('No action yet')

  return (
    <View testID="toolbar-parity-example" style={{ gap: 16 }}>
      <LumenToolbar label="Text formatting" orientation={vertical ? 'vertical' : 'horizontal'}>
        {formatting.map(mark => (
          <LumenToggleButton
            key={mark.value}
            icon={mark.icon}
            iconOnly
            label={mark.label}
            onPressedChange={pressed => {
              setMarks(current =>
                pressed ? [...current, mark.value] : current.filter(candidate => candidate !== mark.value)
              )
            }}
            pressed={marks.includes(mark.value)}
          />
        ))}
        <LumenDivider />
        <LumenIconButton
          icon={LumenLinkIconGraphic}
          label="Insert link"
          onPress={() => {
            setAction('Insert link')
          }}
        />
        <LumenDivider />
        <LumenButton
          intent="quiet"
          onPress={() => {
            setAction('Comment')
          }}
        >
          Comment
        </LumenButton>
      </LumenToolbar>
      <DemoReadout text={`Marks: ${marks.length > 0 ? marks.join(', ') : 'none'} · Last action: ${action}`} />
      <DemoControls>
        <DemoCheckbox checked={vertical} label="Vertical" onCheckedChange={setVertical} />
      </DemoControls>
    </View>
  )
}

export const ThemeToggleParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [scheme, setScheme] = useState(theme.scheme)
  const [disabled, setDisabled] = useState(false)

  return (
    <View testID="theme-toggle-parity-example" style={{ gap: 16 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <LumenThemeToggle disabled={disabled} onSchemeChange={setScheme} scheme={scheme} />
        <LumenText tone="soft">Change the app theme</LumenText>
      </View>
      <DemoReadout text={`Host scheme: ${scheme}`} />
      <DemoControls>
        <DemoCheckbox checked={disabled} label="Disabled" onCheckedChange={setDisabled} />
      </DemoControls>
    </View>
  )
}

const twoLocales = [
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' }
]

const threeLocales = [...twoLocales, { label: 'Português', value: 'pt' }]

export const LanguageToggleParityExample = (): ReactElement => {
  const [locale, setLocale] = useState('en')
  const [three, setThree] = useState(false)
  const locales = three ? threeLocales : twoLocales

  return (
    <View testID="language-toggle-parity-example" style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-start' }}>
        <LumenLanguageToggle locales={locales} onValueChange={setLocale} value={locale} />
      </View>
      <DemoReadout text={`Host locale: ${locale}`} />
      <DemoControls>
        <DemoCheckbox
          checked={three}
          label="Three locales"
          onCheckedChange={next => {
            setThree(next)

            if (!next && locale === 'pt') setLocale('en')
          }}
        />
      </DemoControls>
    </View>
  )
}

// Illustrative only: a real app requests the value from its server on reveal.
const loadSandboxKey = (fails: boolean): Promise<string> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fails) reject(new Error('The demo server is offline.'))
      else resolve('demo_sk_0000_not_a_real_key')
    }, 600)
  })

export const SecretValueParityExample = (): ReactElement => {
  const [fails, setFails] = useState(false)
  const [copies, setCopies] = useState(0)

  // The demo only counts copies; a real app writes the value with expo-clipboard.
  const copy = (): boolean => {
    setCopies(current => current + 1)

    return true
  }

  return (
    <View testID="secret-value-parity-example" style={{ gap: 16 }}>
      <LumenSecretValue
        key={fails ? 'fails' : 'loads'}
        autoHideAfter={30_000}
        label="Sandbox API key"
        loadValue={() => loadSandboxKey(fails)}
        onCopy={copy}
      />
      <LumenSecretValue label="Demo door PIN" mask="••••" onCopy={copy} value="0000" />
      <DemoReadout text={`Copy requests: ${String(copies)}`} />
      <DemoControls>
        <DemoCheckbox checked={fails} label="Loading fails" onCheckedChange={setFails} />
      </DemoControls>
    </View>
  )
}

const teamOptions: readonly LumenListBoxOption[] = [
  { label: 'Amina', section: 'Design', value: 'amina' },
  { label: 'Luca', section: 'Design', value: 'luca' },
  { description: 'On leave until Monday', disabled: true, label: 'Noor', section: 'Design', value: 'noor' },
  { label: 'Theo', section: 'Engineering', value: 'theo' },
  { label: 'Mei', section: 'Engineering', value: 'mei' }
]

type ListBoxState = 'empty' | 'loading' | 'options'

export const ListBoxParityExample = (): ReactElement => {
  const [members, setMembers] = useState<readonly string[]>(['amina'])
  const [multiple, setMultiple] = useState(true)
  const [state, setState] = useState<ListBoxState>('options')

  return (
    <View testID="list-box-parity-example" style={{ gap: 16 }}>
      <LumenListBox
        emptyMessage="No team members match."
        label="Team members"
        loading={state === 'loading'}
        loadingMessage="Loading team members"
        multiple={multiple}
        onValueChange={setMembers}
        options={state === 'empty' ? [] : teamOptions}
        value={members}
      />
      <DemoReadout text={`Selected: ${members.length > 0 ? members.join(', ') : 'none'}`} />
      <DemoControls>
        <DemoChoice
          label="Content"
          onValueChange={setState}
          options={[
            { label: 'Options', value: 'options' },
            { label: 'Loading', value: 'loading' },
            { label: 'Empty', value: 'empty' }
          ]}
          value={state}
        />
        <DemoCheckbox
          checked={multiple}
          label="Multiple"
          onCheckedChange={next => {
            setMultiple(next)

            if (!next) setMembers(current => current.slice(0, 1))
          }}
        />
      </DemoControls>
    </View>
  )
}

const placements: readonly { label: string; value: LumenToastPlacement }[] = [
  { label: 'Bottom', value: 'bottom-center' },
  { label: 'Top', value: 'top-center' },
  { label: 'Top end', value: 'top-right' }
]

export const ToastViewportParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const toast = useToast({ maxCount: 5 })
  const [placement, setPlacement] = useState<LumenToastPlacement>('bottom-center')
  const [count, setCount] = useState(0)
  const { create } = toast

  // Seed a representative stack once; these stay until dismissed so the states can be inspected.
  useEffect(() => {
    create({ duration: 0, id: 'saved', title: 'Changes saved', variant: 'success' })
    create({
      action: { label: 'Undo', onPress: () => undefined },
      description: 'Three files moved to the archive.',
      duration: 0,
      id: 'archived',
      title: 'Archived'
    })
    create({
      description: 'Your changes sync when you reconnect.',
      duration: 0,
      id: 'offline',
      title: 'You are offline',
      variant: 'warning'
    })
  }, [create])

  return (
    <View testID="toast-viewport-parity-example" style={{ gap: 16 }}>
      <View
        style={{
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.lg,
          borderWidth: StyleSheet.hairlineWidth,
          height: 420,
          overflow: 'hidden',
          padding: 16
        }}
      >
        <LumenText tone="muted" variant="caption">
          App screen
        </LumenText>
        <LumenToastViewport label="Example notifications" maxCount={3} placement={placement} toast={toast} />
      </View>
      <DemoControls>
        <DemoChoice label="Placement" onValueChange={setPlacement} options={placements} value={placement} />
        <DemoActions>
          <DemoAction
            label="Add toast"
            onPress={() => {
              const next = count + 1

              setCount(next)

              create({ description: 'Shown for five seconds.', title: `Update ${String(next)} published` })
            }}
          />
          <DemoAction
            label="Add error"
            onPress={() => {
              create({
                action: { label: 'Retry', onPress: () => undefined },
                description: 'The upload stopped before it finished.',
                title: 'Upload failed',
                variant: 'destructive'
              })
            }}
          />
          <DemoAction label="Clear" onPress={toast.clear} />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
