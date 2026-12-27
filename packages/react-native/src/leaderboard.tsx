import { type ReactElement, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, View, type ViewProps } from 'react-native'

import { LumenEntrance } from './entrance-components.js'
import { LumenText } from './foundation-primitives.js'
import { mixLumenColors } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenLeaderboardEntry {
  /** Optional localized rank, name and score for assistive technology. */
  accessibilityLabel?: string
  /** Stable identity across position and score changes. */
  id: string
  label: string
  /** Optional decorative avatar or team mark. */
  leading?: ReactNode
  /** Already formatted by the host, including units if applicable. */
  score: string | number
}

export interface LumenLeaderboardProps extends Pick<ViewProps, 'style' | 'testID'> {
  /** Entries in rank order, leader first. */
  entries: readonly LumenLeaderboardEntry[]
  label: string
}

interface RowProps {
  entry: LumenLeaderboardEntry
  index: number
  measure: (height: number) => void
  reduced: boolean
  top: number | undefined
}

// Translate the newly laid-out row back to its previous screen position. Include any
// unfinished travel when another ranking arrives before the last one settles.
const useRankOffset = (top: number | undefined, reduced: boolean): Animated.Value => {
  const [offset] = useState(() => new Animated.Value(0))
  const previous = useRef(top)
  const duration = useLumenTheme().durations.slow

  useLayoutEffect(() => {
    const origin = previous.current
    previous.current = top
    if (reduced || origin === undefined || top === undefined || top === origin) {
      offset.setValue(0)

      return
    }

    let current = true
    offset.stopAnimation(value => {
      if (!current) return
      offset.setValue(value + origin - top)
      Animated.timing(offset, {
        duration,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        toValue: 0,
        useNativeDriver: Platform.OS !== 'web'
      }).start()
    })

    return () => {
      current = false
      offset.stopAnimation()
    }
  }, [duration, offset, reduced, top])

  return offset
}

const LeaderboardRow = ({ entry, index, measure, reduced, top }: RowProps): ReactElement => {
  const theme = useLumenTheme()
  const offset = useRankOffset(top, reduced)
  const [initialRank] = useState(index)
  const leader = index === 0
  const { colors, radii, spacing } = theme
  const rank = index + 1

  return (
    <Animated.View
      accessible
      accessibilityLabel={entry.accessibilityLabel ?? [rank, entry.label, entry.score].join(', ')}
      onLayout={event => {
        measure(event.nativeEvent.layout.height)
      }}
      role="listitem"
      style={{ transform: [{ translateY: offset }] }}
    >
      <LumenEntrance
        delay={Math.max(0, 2 - initialRank) * 65}
        distance={initialRank < 3 ? 28 : 12}
        fromScale={initialRank < 3 ? 0.94 : 1}
        style={{
          alignItems: 'center',
          backgroundColor: leader ? mixLumenColors(colors.brand, colors.surface, 0.08) : colors.surface,
          borderColor: leader ? colors.brand : colors.line,
          borderRadius: radii.lg,
          borderWidth: 1,
          flexDirection: 'row',
          gap: spacing.sm,
          padding: spacing.md
        }}
      >
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 30,
            minHeight: 30,
            borderRadius: radii.full,
            backgroundColor: leader ? colors.brandSolid : colors.surfaceMuted
          }}
        >
          <LumenText variant="label" style={{ color: leader ? colors.onBrand : colors.ink }}>
            {rank}
          </LumenText>
        </View>
        {entry.leading}
        <LumenText style={{ flex: 1, minWidth: 0, fontWeight: '600' }}>{entry.label}</LumenText>
        <LumenText variant="titleSm" style={{ maxWidth: '42%', fontVariant: ['tabular-nums'] }}>
          {entry.score}
        </LumenText>
      </LumenEntrance>
    </Animated.View>
  )
}

const rankPositions = (
  entries: readonly LumenLeaderboardEntry[],
  heights: ReadonlyMap<string, number>,
  gap: number
): number[] => {
  const positions: number[] = []
  let position = 0
  for (const entry of entries) {
    positions.push(position)
    const height = heights.get(entry.id)
    if (height === undefined) break
    position += height + gap
  }
  return positions
}

/** A short ranked list. The app owns sorting, score formatting and tie breaking. */
export const LumenLeaderboard = ({ entries, label, style, testID }: LumenLeaderboardProps): ReactElement => {
  const reduced = useLumenReducedMotion()
  const gap = useLumenTheme().spacing.sm
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map())
  const ids = new Set(entries.map(entry => entry.id))
  if (ids.size !== entries.length) throw new Error('LumenLeaderboard entry IDs must be unique.')

  if (Array.from(heights.keys()).some(id => !ids.has(id))) {
    setHeights(new Map(Array.from(heights).filter(([id]) => ids.has(id))))
  }

  // A reorder may not fire onLayout on web when an element keeps its size.
  const positions = rankPositions(entries, heights, gap)
  const rows = entries.map((entry, index) => (
    <LeaderboardRow
      entry={entry}
      index={index}
      key={entry.id}
      measure={next => {
        setHeights(current => (current.get(entry.id) === next ? current : new Map(current).set(entry.id, next)))
      }}
      reduced={reduced}
      top={positions[index]}
    />
  ))

  return (
    <View accessibilityLabel={label} role="list" style={[style, { gap }]} testID={testID}>
      {rows}
    </View>
  )
}
