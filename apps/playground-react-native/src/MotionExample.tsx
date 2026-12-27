import {
  LumenButton,
  LumenCard,
  LumenDisclosure,
  LumenProvider,
  LumenSheet,
  LumenStatusBar,
  LumenText,
  LumenToggle,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ReactElement, useEffect, useMemo, useState } from 'react'
import { Animated, Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export const MotionExample = ({ reducedMotion }: { reducedMotion: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const insets = useSafeAreaInsets()
  const [reduceDemo, setReduceDemo] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [opacity] = useState(() => new Animated.Value(1))
  const reduced = reducedMotion || reduceDemo

  // The disclosure animates with the theme's standard duration, so the demo toggle zeroes it locally.
  const disclosureTheme = useMemo(
    () => (reduced ? { ...theme, durations: { ...theme.durations, standard: 0 } } : theme),
    [reduced, theme]
  )

  useEffect(() => {
    if (!saving) return

    const timer = setTimeout(() => {
      setSaving(false)

      setSaved(true)
    }, 700)

    return () => {
      clearTimeout(timer)
    }
  }, [saving])

  useEffect(() => {
    opacity.stopAnimation()

    if (!saved || reduced) {
      opacity.setValue(1)

      return
    }

    opacity.setValue(0)

    const animation = Animated.timing(opacity, {
      duration: theme.durations.standard,
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [opacity, reduced, saved, theme.durations.standard])

  return (
    <LumenCard>
      <View style={{ gap: theme.spacing.lg }}>
        <LumenText variant="title">Motion playground</LumenText>
        <LumenText tone="soft">Brief, optional transitions. This save is simulated; no data is sent.</LumenText>
        <LumenToggle label="Reduce demo effects" value={reduceDemo} onValueChange={setReduceDemo} />
        <LumenText>{reduced ? 'Demo effects are immediate.' : 'Demo effects follow the system preference.'}</LumenText>
        <LumenProvider theme={disclosureTheme} safeAreaInsets={insets}>
          <LumenDisclosure title="Expandable details" expanded={expanded} onExpandedChange={setExpanded}>
            <LumenText>Content stays readable while its surrounding layout changes.</LumenText>
          </LumenDisclosure>
        </LumenProvider>
        <Animated.View style={{ opacity }} accessibilityLiveRegion="polite">
          <LumenStatusBar
            message={saved ? 'Demonstration saved.' : 'Ready to preview.'}
            tone={saved ? 'success' : 'neutral'}
          />
        </Animated.View>
        <LumenButton
          loading={saving}
          onPress={() => {
            setSaved(false)

            setSaving(true)
          }}
        >
          Simulate save
        </LumenButton>
        <LumenButton
          intent="secondary"
          onPress={() => {
            setSheet(true)
          }}
        >
          Open sheet
        </LumenButton>
        <LumenText tone="soft">Native sheet motion follows the operating system.</LumenText>
        <LumenSheet
          title="Native sheet motion"
          visible={sheet}
          onDismiss={() => {
            setSheet(false)
          }}
          safeAreaInsets={insets}
          actions={
            <LumenButton
              onPress={() => {
                setSheet(false)
              }}
            >
              Close sheet
            </LumenButton>
          }
        >
          <LumenText>Open, close, and reopen. The application owns state; the platform owns presentation.</LumenText>
        </LumenSheet>
      </View>
    </LumenCard>
  )
}
