import {
  LumenCard,
  LumenDivider,
  LumenIcon,
  type LumenIconName,
  LumenImage,
  LumenListRow,
  LumenStat,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react'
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
  },
  stat: {
    flexBasis: 140,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  },
  statGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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

export interface StatGroupItem {
  label: string
  value: string
}

/** Summary values as Lumen stat tiles that wrap with large text instead of squeezing onto one line. */
export const StatGroup = ({ items }: { items: readonly StatGroupItem[] }): ReactElement => (
  <View style={styles.statGroup}>
    {items.map(item => (
      <LumenStat key={item.label} label={item.label} style={styles.stat} value={item.value} />
    ))}
  </View>
)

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
  focusRef?: Ref<ComponentRef<typeof View>>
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
const GroupedRow = (props: GroupedRowProps): ReactElement => {
  const theme = useLumenTheme()
  const { accessibilityRole = 'button', focusRef, onPress, subtitle, title } = props

  if (!onPress) return <GroupedRowContent {...props} />

  return (
    <Pressable
      ref={focusRef}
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
