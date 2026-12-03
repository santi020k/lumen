import {
  LumenCard,
  LumenDivider,
  LumenIcon,
  type LumenIconName,
  LumenImage,
  LumenListRow,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { Fragment, type ReactElement, type ReactNode } from 'react'
import { type AccessibilityRole, Pressable, StyleSheet, View } from 'react-native'

import playgroundMark from '../assets/favicon.png'
import { headingTextStyle } from './playground-ui.internal'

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
  metric: {
    flex: 1,
    gap: 2,
    minWidth: 0,
    paddingVertical: 14
  },
  metricRow: {
    flexDirection: 'row',
    gap: 16
  },
  screenHeader: {
    gap: 8
  },
  sectionTitle: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between'
  },
  sectionTitleCopy: {
    flex: 1,
    gap: 2
  }
})

/** The compact app identity: the playground mark, its name, and optional trailing controls. */
export const AppBar = ({ trailing }: { trailing?: ReactNode }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.appBar}>
      <LumenImage decorative radius="sm" source={playgroundMark} style={styles.mark} />
      <LumenText style={{ fontSize: theme.fontSizes.md }} variant="label">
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

interface SectionTitleProps {
  action?: ReactNode
  subtitle?: string
  title: string
}

/** An open section header that sits above its content instead of inside a card. */
export const SectionTitle = ({ action, subtitle, title }: SectionTitleProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionTitleCopy}>
        <LumenText accessibilityRole="header" style={headingTextStyle(theme, 18)} variant="title">
          {title}
        </LumenText>
        {subtitle ? (
          <LumenText tone="muted" variant="caption">
            {subtitle}
          </LumenText>
        ) : null}
      </View>
      {action}
    </View>
  )
}

export interface MetricStripItem {
  label: string
  value: string
}

/** Summary metrics in one open strip with hairline separators, rather than a card per metric. */
export const MetricStrip = ({ items }: { items: readonly MetricStripItem[] }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View>
      <LumenDivider />
      <View style={styles.metricRow}>
        {items.map((item, index) => (
          <Fragment key={item.label}>
            {index > 0 ? <LumenDivider orientation="vertical" style={{ marginVertical: theme.spacing.md }} /> : null}
            <View accessible accessibilityLabel={`${item.label}: ${item.value}`} style={styles.metric}>
              <LumenText
                numberOfLines={1}
                style={[headingTextStyle(theme, 22), { fontVariant: ['tabular-nums'] }]}
                variant="title"
              >
                {item.value}
              </LumenText>
              <LumenText numberOfLines={1} tone="muted" variant="caption">
                {item.label}
              </LumenText>
            </View>
          </Fragment>
        ))}
      </View>
      <LumenDivider />
    </View>
  )
}

/** A small tonal tile that carries one decorative row icon at the shared leading-icon size. */
export const IconTile = ({ name }: { name: LumenIconName }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={[styles.iconTile, { backgroundColor: theme.colors.brandSoft, borderRadius: theme.radii.sm }]}>
      <LumenIcon color={theme.colors.brand} decorative name={name} size="md" />
    </View>
  )
}

export interface GroupedRowProps {
  accessibilityRole?: AccessibilityRole
  icon?: LumenIconName
  onPress?: () => void
  subtitle?: string
  title: string
  trailing?: ReactNode
  /** Trailing affordance for pressable rows: a chevron for navigation, an external-link icon for links. */
  affordance?: 'chevron' | 'external' | 'none'
}

const GroupedRowContent = ({ affordance = 'none', icon, subtitle, title, trailing }: GroupedRowProps): ReactElement => {
  const theme = useLumenTheme()

  const affordanceIcon =
    affordance === 'none' ? null : (
      <LumenIcon
        color={theme.colors.inkMuted}
        decorative
        name={affordance === 'chevron' ? 'chevron-right' : 'external-link'}
        size="sm"
      />
    )

  return (
    <LumenListRow
      leading={icon ? <IconTile name={icon} /> : undefined}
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

/** One row of a grouped list. Pressable rows expose a single accessible action. */
export const GroupedRow = (props: GroupedRowProps): ReactElement => {
  const theme = useLumenTheme()
  const { accessibilityRole = 'button', onPress, subtitle, title } = props

  if (!onPress) return <GroupedRowContent {...props} />

  return (
    <Pressable
      accessibilityHint={subtitle}
      accessibilityLabel={title}
      accessibilityRole={accessibilityRole}
      onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent' })}
    >
      <GroupedRowContent {...props} />
    </Pressable>
  )
}

/** A single contained group whose rows are divided by inset hairlines. */
export const GroupedList = ({
  accessibilityLabel,
  rows
}: {
  accessibilityLabel?: string
  rows: readonly (GroupedRowProps & { key: string })[]
}): ReactElement => {
  const theme = useLumenTheme()
  const inset = rows.some(row => row.icon) ? theme.spacing.lg + 32 + theme.spacing.md : theme.spacing.lg

  return (
    <LumenCard accessibilityLabel={accessibilityLabel} padding="none" style={{ gap: 0, overflow: 'hidden' }}>
      {rows.map(({ key, ...row }, index) => (
        <Fragment key={key}>
          {index > 0 ? <LumenDivider style={{ marginLeft: inset }} /> : null}
          <GroupedRow {...row} />
        </Fragment>
      ))}
    </LumenCard>
  )
}
