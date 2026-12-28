import {
  LumenCard,
  LumenDivider,
  LumenIcon,
  type LumenIconGraphic,
  LumenImage,
  LumenListRow,
  LumenStat,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenChevronRightIconGraphic } from '@santi020k/lumen-react-native/icons/chevron-right'
import { LumenExternalLinkIconGraphic } from '@santi020k/lumen-react-native/icons/external-link'
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react'
import { type AccessibilityRole, StyleSheet, useWindowDimensions, View } from 'react-native'

import playgroundMark from '../assets/favicon.png'
import { getStatGroupColumns, getStatGroupRows, headingTextStyle, useWideLayout } from './playground-ui.internal'

const styles = StyleSheet.create({
  appBar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 44
  },
  appBarSpacer: {
    flex: 1
  },
  appBarTrailing: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  groupedRow: {
    borderRadius: 0
  },
  groupedRowTrailing: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  mark: {
    height: 32,
    width: 32
  },
  iconTile: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    width: 32
  },
  screenHeader: {
    gap: 8
  },
  stat: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  },
  statGroup: {
    gap: 12
  },
  statRow: {
    flexDirection: 'row',
    gap: 12
  }
})

/** The compact app identity: the playground mark, its name, and optional trailing controls. */
export const AppBar = ({ trailing }: { trailing?: ReactNode }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.appBar}>
      <LumenImage decorative radius="sm" source={playgroundMark} style={styles.mark} />
      <LumenText style={{ flexShrink: 1, fontSize: theme.fontSizes.md }} variant="label">
        Lumen Playground
      </LumenText>
      <View style={styles.appBarSpacer} />
      {trailing ? <View style={styles.appBarTrailing}>{trailing}</View> : null}
    </View>
  )
}

interface ScreenHeaderProps {
  description?: string
  size?: 'display' | 'title'
  title: string
}

/** The open focal title of a destination: no card, one supporting sentence. */
export const ScreenHeader = ({ description, size = 'title', title }: ScreenHeaderProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.screenHeader}>
      <LumenText
        accessibilityRole="header"
        style={headingTextStyle(theme, size === 'display' ? 34 : 28)}
        variant="title"
      >
        {title}
      </LumenText>
      {description ? <LumenText tone="soft">{description}</LumenText> : null}
    </View>
  )
}

export interface StatGroupItem {
  /** Supporting line, shown by a featured or compact tile alike. */
  detail?: string
  label: string
  value: string
}

/**
 * Summary values as Lumen stat tiles in even rows. An odd group features its first tile on a full row,
 * so the last row never holds one stretched tile; very large text stacks every tile.
 */
export const StatGroup = ({ items }: { items: readonly StatGroupItem[] }): ReactElement => {
  const wide = useWideLayout()
  const { fontScale } = useWindowDimensions()
  const rows = getStatGroupRows(items, getStatGroupColumns({ fontScale, wide }))
  const featured = rows[0]?.length === 1 && (rows[1]?.length ?? 0) > 1

  return (
    <View style={styles.statGroup}>
      {rows.map((row, rowIndex) => (
        <View key={row.map(item => item.label).join('|')} style={styles.statRow}>
          {row.map(item => (
            <LumenStat
              detail={item.detail}
              key={item.label}
              label={item.label}
              style={styles.stat}
              testID={featured && rowIndex === 0 ? 'stat-group-featured' : undefined}
              value={item.value}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

/** A small tonal tile that carries one decorative row icon at the shared leading-icon size. */
export const IconTile = ({ icon }: { icon: LumenIconGraphic }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={[styles.iconTile, { backgroundColor: theme.colors.brandSoft, borderRadius: theme.radii.sm }]}>
      <LumenIcon color={theme.colors.brand} decorative icon={icon} size="md" />
    </View>
  )
}

export interface GroupedRowProps {
  accessibilityRole?: AccessibilityRole
  focusRef?: Ref<ComponentRef<typeof View>>
  icon?: LumenIconGraphic
  onPress?: () => void
  subtitle?: string
  title: string
  trailing?: ReactNode
  /** Trailing affordance for pressable rows: a chevron for navigation, an external-link icon for links. */
  affordance?: 'chevron' | 'external' | 'none'
}

/**
 * One row of a grouped list. A pressable row is one Lumen list-row action named by its title, with the
 * subtitle as its hint; its fill stays square so it reaches the group's edges.
 */
const GroupedRow = ({
  accessibilityRole = 'button',
  affordance = 'none',
  focusRef,
  icon,
  onPress,
  subtitle,
  title,
  trailing
}: GroupedRowProps): ReactElement => {
  const theme = useLumenTheme()

  const affordanceIcon =
    affordance === 'none' ? null : (
      <LumenIcon
        color={theme.colors.inkMuted}
        decorative
        icon={affordance === 'chevron' ? LumenChevronRightIconGraphic : LumenExternalLinkIconGraphic}
        size="sm"
      />
    )

  return (
    <LumenListRow
      ref={focusRef}
      {...(onPress && { accessibilityHint: subtitle, accessibilityLabel: title, accessibilityRole })}
      leading={icon ? <IconTile icon={icon} /> : undefined}
      onPress={onPress}
      style={styles.groupedRow}
      trailing={
        trailing || affordanceIcon ? (
          <View style={styles.groupedRowTrailing}>
            {trailing}
            {affordanceIcon}
          </View>
        ) : undefined
      }
    >
      <LumenText variant="label">{title}</LumenText>
      {subtitle ? (
        <LumenText tone="muted" variant="caption">
          {subtitle}
        </LumenText>
      ) : null}
    </LumenListRow>
  )
}

/** A contained group with stable row-major order in one or two columns. */
export const GroupedList = ({
  accessibilityLabel,
  columns = 1,
  rows
}: {
  accessibilityLabel?: string
  columns?: 1 | 2
  rows: readonly (GroupedRowProps & { key: string })[]
}): ReactElement => {
  const theme = useLumenTheme()
  const inset = rows.some(row => row.icon) ? theme.spacing.lg + 32 + theme.spacing.md : theme.spacing.lg

  return (
    <LumenCard
      accessibilityLabel={accessibilityLabel}
      padding="none"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 0, overflow: 'hidden' }}
    >
      {rows.map(({ key, ...row }, index) => (
        <View key={key} style={{ minWidth: 0, width: columns === 2 ? '50%' : '100%' }}>
          {index >= columns ? <LumenDivider style={{ marginLeft: inset }} /> : null}
          <GroupedRow {...row} />
        </View>
      ))}
    </LumenCard>
  )
}
