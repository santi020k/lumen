import {
  type ComponentRef,
  Fragment,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'
import {
  AccessibilityInfo,
  type HostInstance,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  type ShareContent,
  type ShareOptions,
  StyleSheet,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle
} from 'react-native'
import { lumenGhostIconButtonMetrics, resolveLumenGhostIconButtonAppearance } from './ghost-icon-button-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIcon } from './icon-primitives.js'
import { LumenOverlayModal } from './overlay-modal.js'
import {
  type LumenMenuPosition,
  type LumenOverlayDividers,
  type LumenOverlayScrollMetrics,
  lumenMenuMetrics,
  lumenOverlayHeadingMetrics,
  resolveLumenFocusRingStyle,
  resolveLumenMenuItemAppearance,
  resolveLumenMenuPosition,
  resolveLumenOverlayDividers,
  resolveLumenScrimColor
} from './overlay-recipes.js'
import { isLumenFocusVisible } from './pressable-interaction.js'
import { LumenButton } from './primitives.js'
import {
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenFontFamilyStyle,
  resolveLumenOverlayShadowStyle
} from './recipes.js'
import { useLumenSafeAreaInsets } from './safe-area.js'
import { isSheetCentered, isSheetSpaceCompact } from './sheet-layout.js'
import { LumenShareIconGraphic } from './static-icons/share.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

interface OverlayCloseButtonProps {
  accessibilityLabel: string
  disabled: boolean
  onPress: () => void
}

/**
 * The quiet close action in dialog and sheet headings: a 44pt ghost control that draws the Lumen focus
 * ring instead of the platform's default outline when it receives focus, including the initial focus a
 * modal moves to its first control.
 */
const OverlayCloseButton = ({ accessibilityLabel, disabled, onPress }: OverlayCloseButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const [focusVisible, setFocusVisible] = useState(false)
  const { iconColor } = resolveLumenGhostIconButtonAppearance(theme, { disabled, pressed: false })

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onBlur={() => {
        setFocusVisible(false)
      }}
      onFocus={() => {
        setFocusVisible(isLumenFocusVisible())
      }}
      onPress={onPress}
      style={({ pressed }) => [
        resolveLumenGhostIconButtonAppearance(theme, { disabled, pressed }).container,
        resolveLumenFocusRingStyle(theme, focusVisible)
      ]}
    >
      <LumenGlyphIcon color={iconColor} icon={LumenXIconGraphic} size={lumenGhostIconButtonMetrics.iconSize} />
    </Pressable>
  )
}

export interface LumenSafeAreaInsets {
  bottom?: number
  left?: number
  right?: number
  top?: number
}

const safeInset = (value: number | undefined): number => (Number.isFinite(value) ? Math.max(0, value ?? 0) : 0)

const useOverlayReducedMotion = (visible: boolean): boolean => {
  const [reduced, setReduced] = useState(true)

  useEffect(() => {
    if (!visible) return

    let active = true
    let changed = false

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true

      setReduced(value)
    })

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active && !changed) setReduced(value)

        return value
      })
      .catch(() => {
        /* Keep the conservative no-animation fallback. */
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [visible])

  return reduced
}

const overlayTitleStyle = (theme: LumenTheme): TextStyle => ({
  color: theme.colors.ink,
  fontSize: theme.fontSizes.lg,
  fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
  lineHeight: lumenOverlayHeadingMetrics.titleLineHeight,
  ...resolveLumenFontFamilyStyle(theme, Platform.OS)
})

const overlayDescriptionStyle = (theme: LumenTheme): TextStyle => ({
  color: theme.colors.inkSoft,
  fontSize: theme.fontSizes.sm,
  lineHeight: lumenOverlayHeadingMetrics.descriptionLineHeight,
  ...resolveLumenFontFamilyStyle(theme, Platform.OS)
})

export interface LumenAlertDialogProps {
  /** Adds a close button named with this localized label. */
  closeLabel?: string
  cancelLabel?: string
  confirmDisabled?: boolean
  confirmLabel: string
  confirmLoading?: boolean
  destructive?: boolean
  description?: string
  onConfirm: () => void
  onDismiss: () => void
  /** Pass insets from the application's safe-area integration when needed. */
  safeAreaInsets?: LumenSafeAreaInsets
  title: string
  visible: boolean
}

/** A controlled native confirmation dialog with explicit cancel and confirm actions. */
export const LumenAlertDialog = ({
  cancelLabel = 'Cancel',
  closeLabel,
  confirmDisabled = false,
  confirmLabel,
  confirmLoading = false,
  destructive = false,
  description,
  onConfirm,
  onDismiss,
  safeAreaInsets: insetOverrides,
  title,
  visible
}: LumenAlertDialogProps): ReactElement => {
  const safeAreaInsets = useLumenSafeAreaInsets(insetOverrides)
  const theme = useLumenTheme()
  const reducedMotion = useOverlayReducedMotion(visible)

  return (
    <LumenOverlayModal
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onDismiss}
      transparent
      visible={visible}
    >
      <View
        accessibilityViewIsModal
        style={{
          alignItems: 'center',
          backgroundColor: resolveLumenScrimColor(theme.scheme),
          flex: 1,
          justifyContent: 'center',
          paddingBottom: theme.spacing.xl + safeInset(safeAreaInsets.bottom),
          paddingLeft: theme.spacing.xl + safeInset(safeAreaInsets.left),
          paddingRight: theme.spacing.xl + safeInset(safeAreaInsets.right),
          paddingTop: theme.spacing.xl + safeInset(safeAreaInsets.top)
        }}
      >
        {/* Scroll views clip their own bounds, so the dialog frame carries the overlay shadow. */}
        <View
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: resolveLumenCardBorderColor(theme),
            borderRadius: theme.radii.lg,
            borderWidth: resolveLumenBorderWidth(theme),
            maxHeight: '100%',
            maxWidth: 440,
            width: '100%',
            ...resolveLumenOverlayShadowStyle(theme)
          }}
        >
          {/* Web dialogs keep their actions 24pt below the copy they confirm. */}
          <ScrollView
            accessibilityRole="alert"
            contentContainerStyle={{
              gap: theme.spacing.xl,
              padding: theme.spacing.xl
            }}
            keyboardShouldPersistTaps="handled"
            style={{ borderRadius: theme.radii.lg, maxHeight: '100%' }}
          >
            <View style={{ gap: lumenOverlayHeadingMetrics.gap }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm }}>
                <Text style={[overlayTitleStyle(theme), { flex: 1 }]}>{title}</Text>
                {closeLabel ? (
                  <OverlayCloseButton accessibilityLabel={closeLabel} disabled={false} onPress={onDismiss} />
                ) : null}
              </View>
              {description ? <Text style={overlayDescriptionStyle(theme)}>{description}</Text> : null}
            </View>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
                justifyContent: 'flex-end'
              }}
            >
              <LumenButton intent="quiet" onPress={onDismiss}>
                {cancelLabel}
              </LumenButton>
              <LumenButton
                disabled={confirmDisabled}
                intent={destructive ? 'danger' : 'primary'}
                loading={confirmLoading}
                onPress={onConfirm}
              >
                {confirmLabel}
              </LumenButton>
            </View>
          </ScrollView>
        </View>
      </View>
    </LumenOverlayModal>
  )
}

export interface LumenSheetProps {
  /** Adds a close button named with this localized label. Respects dismissible. */
  closeLabel?: string
  /** Names sheets without a title; defaults to the visible title. */
  accessibilityLabel?: string
  actions?: ReactNode
  /** Opt in when the sheet contains editable fields. */
  avoidKeyboard?: boolean
  children: ReactNode
  description?: string
  /** Controls backdrop taps and the platform back/dismiss action. */
  dismissible?: boolean
  /** An application-owned accessible control to focus after the modal is shown. */
  initialFocusRef?: RefObject<HostInstance | null>
  keyboardVerticalOffset?: number
  onDismiss: () => void
  /** Adaptive presentation centers a bounded dialog on windows at least 768 points wide. */
  presentation?: 'adaptive' | 'sheet'
  /** The application-owned trigger to focus after the modal closes. */
  returnFocusRef?: RefObject<HostInstance | null>
  /** Pass insets from the application's existing safe-area provider. */
  safeAreaInsets?: LumenSafeAreaInsets
  /** Scrolls the body while keeping the heading and actions outside the scroll region. */
  scrollable?: boolean
  title?: string
  visible: boolean
}

const getSheetContainerStyle = (
  centered: boolean,
  spacing: number,
  insets: LumenSheetProps['safeAreaInsets'] = {}
): ViewStyle => {
  const margin = centered ? spacing : 0

  return {
    alignItems: centered ? 'center' : 'stretch',
    flex: 1,
    justifyContent: centered ? 'center' : 'flex-end',
    paddingLeft: safeInset(insets.left) + margin,
    paddingRight: safeInset(insets.right) + margin,
    paddingTop: safeInset(insets.top),
    paddingBottom: centered ? safeInset(insets.bottom) : 0
  }
}

interface SheetHeadingProps extends Pick<LumenSheetProps, 'title' | 'description' | 'closeLabel'> {
  onClose?: (() => void) | undefined
  closeDisabled?: boolean
  titleRef?: RefObject<HostInstance | null> | undefined
}

const SheetHeading = ({
  title,
  description,
  titleRef,
  closeLabel,
  closeDisabled = false,
  onClose
}: SheetHeadingProps) => {
  const theme = useLumenTheme()

  if (!title && !description && !closeLabel) return null

  return (
    <View style={{ gap: lumenOverlayHeadingMetrics.gap, flexShrink: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm }}>
        <View style={{ flex: 1, gap: lumenOverlayHeadingMetrics.gap }}>
          {title ? (
            <Text ref={titleRef} accessibilityRole="header" accessible style={overlayTitleStyle(theme)}>
              {title}
            </Text>
          ) : null}
          {description ? <Text style={overlayDescriptionStyle(theme)}>{description}</Text> : null}
        </View>
        {closeLabel ? (
          <OverlayCloseButton
            accessibilityLabel={closeLabel}
            disabled={closeDisabled}
            onPress={() => {
              if (!closeDisabled) onClose?.()
            }}
          />
        ) : null}
      </View>
    </View>
  )
}

const hiddenDividers: LumenOverlayDividers = Object.freeze({ bottom: false, top: false })

const SheetActions = ({ actions }: Pick<LumenSheetProps, 'actions'>) => {
  const theme = useLumenTheme()

  if (!actions) return null

  // Web dialog footers sit 24pt below the content they confirm.
  return (
    <View style={{ alignItems: 'flex-end', flexShrink: 0, marginTop: theme.spacing.xl - theme.spacing.lg }}>
      {actions}
    </View>
  )
}

/**
 * Tracks whether content scrolls beneath the pinned heading or actions, so the body draws each
 * divider only while it is needed.
 */
const useSheetDividers = () => {
  const metrics = useRef<LumenOverlayScrollMetrics>({ contentHeight: 0, offset: 0, viewportHeight: 0 })
  const [dividers, setDividers] = useState<LumenOverlayDividers>(hiddenDividers)

  const measure = useCallback((next: Partial<LumenOverlayScrollMetrics>): void => {
    metrics.current = { ...metrics.current, ...next }

    const resolved = resolveLumenOverlayDividers(metrics.current)

    setDividers(current => (current.bottom === resolved.bottom && current.top === resolved.top ? current : resolved))
  }, [])

  return { dividers, measure }
}

interface SheetPanelProps extends Pick<LumenSheetProps, 'actions' | 'children'>, SheetHeadingProps {
  centered: boolean
  safeAreaInsets: LumenSheetProps['safeAreaInsets']
  /** Short windows and large text scroll the heading and actions with the body. */
  scrollAll: boolean
  /** Without a body scroll view, content that manages its own scrolling never nests inside another one. */
  scrollable: boolean
}

/**
 * A scrollable sheet always renders the same single scroll view. Switching to whole-content
 * scrolling, after a rotation or a text-size change, only moves the heading and actions between
 * the slots before and after that scroll view and the slots inside it around the body. The body
 * keeps its position in the tree, so its state and focused field survive the switch.
 *
 * While the heading and actions stay pinned, the body bleeds to the panel edges so its dividers
 * span the sheet, and draws each divider only while content scrolls beneath it. The borders stay in
 * place, transparent at rest, so the layout never shifts.
 */
const SheetPanel = ({
  actions,
  children,
  centered,
  safeAreaInsets,
  scrollAll,
  scrollable,
  ...heading
}: SheetPanelProps) => {
  const theme = useLumenTheme()
  const { dividers, measure } = useSheetDividers()
  const bottomRadius = centered ? theme.radii.lg : 0
  const borderWidth = resolveLumenBorderWidth(theme)
  // A docked sheet draws only its top edge, like the web bottom drawer; a centered dialog keeps its frame.
  const sideBorderWidth = centered ? borderWidth : 0

  const panelStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderColor: resolveLumenCardBorderColor(theme),
    borderTopLeftRadius: theme.radii.lg,
    borderTopRightRadius: theme.radii.lg,
    borderBottomLeftRadius: bottomRadius,
    borderBottomRightRadius: bottomRadius,
    borderBottomWidth: sideBorderWidth,
    borderLeftWidth: sideBorderWidth,
    borderRightWidth: sideBorderWidth,
    borderTopWidth: borderWidth,
    maxHeight: '90%',
    maxWidth: centered ? 560 : undefined,
    minHeight: 0,
    width: '100%',
    ...resolveLumenOverlayShadowStyle(theme)
  }

  const contentStyle: ViewStyle = {
    gap: theme.spacing.lg,
    padding: theme.spacing.xl,
    paddingBottom: centered ? theme.spacing.xl : Math.max(theme.spacing.xl, safeInset(safeAreaInsets?.bottom))
  }

  if (!scrollable) {
    return (
      <View style={{ ...panelStyle, ...contentStyle }}>
        <SheetHeading {...heading} />
        {children}
        <SheetActions actions={actions} />
      </View>
    )
  }

  const pinned = !scrollAll
  const edges = {
    bottom: Boolean(actions),
    top: Boolean(heading.title) || Boolean(heading.description) || Boolean(heading.closeLabel)
  }
  const inset = theme.spacing.xl
  const bleed = theme.spacing.sm
  const lineColor = resolveLumenCardBorderColor(theme)

  // Scroll views clip their own bounds, so the panel frame carries the overlay shadow.
  const bodyStyle: ViewStyle = pinned
    ? {
        borderBottomColor: edges.bottom && dividers.bottom ? lineColor : 'transparent',
        borderBottomWidth: edges.bottom ? borderWidth : 0,
        borderTopColor: edges.top && dividers.top ? lineColor : 'transparent',
        borderTopWidth: edges.top ? borderWidth : 0,
        flexShrink: 1,
        marginHorizontal: -inset,
        marginVertical: -bleed,
        minHeight: 0
      }
    : { flexShrink: 1, minHeight: 0 }

  return (
    <View style={pinned ? { ...panelStyle, ...contentStyle } : panelStyle}>
      {pinned ? <SheetHeading {...heading} /> : null}
      <ScrollView
        contentContainerStyle={pinned ? { paddingHorizontal: inset, paddingVertical: bleed } : contentStyle}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_width, contentHeight) => {
          measure({ contentHeight })
        }}
        onLayout={event => {
          measure({ viewportHeight: event.nativeEvent.layout.height })
        }}
        onScroll={event => {
          measure({ offset: event.nativeEvent.contentOffset.y })
        }}
        scrollEventThrottle={16}
        style={bodyStyle}
      >
        {pinned ? null : <SheetHeading {...heading} />}
        {children}
        {pinned ? null : <SheetActions actions={actions} />}
      </ScrollView>
      {pinned ? <SheetActions actions={actions} /> : null}
    </View>
  )
}

const focusOverlayControl = (target: HostInstance | null | undefined): void => {
  if (!target) return

  target.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

const useOverlayFocus = (
  visible: boolean,
  initialFocusRef: LumenSheetProps['initialFocusRef'],
  returnFocusRef: LumenSheetProps['returnFocusRef']
): (() => void) => {
  const wasVisibleRef = useRef(visible)

  useEffect(() => {
    const closed = wasVisibleRef.current && !visible

    wasVisibleRef.current = visible

    // On the web the modal traps focus until its exit animation has completed.
    if (Platform.OS === 'web' || !closed || !returnFocusRef?.current) return

    const frame = requestAnimationFrame(() => {
      if (!wasVisibleRef.current) focusOverlayControl(returnFocusRef.current)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [returnFocusRef, visible])

  return useCallback(() => {
    if (visible) focusOverlayControl(initialFocusRef?.current)
  }, [initialFocusRef, visible])
}

const getSheetAnimation = (centered: boolean, reducedMotion: boolean) => {
  if (reducedMotion) return 'none'

  return centered ? 'fade' : 'slide'
}

const resolveSheetLayout = (
  window: ReturnType<typeof useWindowDimensions>,
  presentation: NonNullable<LumenSheetProps['presentation']>,
  scrollable: boolean
) => ({
  centered: isSheetCentered(window, presentation),
  scrollAll: scrollable && isSheetSpaceCompact(window)
})

interface SheetModalProps extends LumenSheetProps {
  titleRef?: RefObject<HostInstance | null>
}

const SheetModal = (props: SheetModalProps): ReactElement => {
  const theme = useLumenTheme()
  const window = useWindowDimensions()
  const reducedMotion = useOverlayReducedMotion(props.visible)
  const {
    actions,
    children,
    initialFocusRef,
    onDismiss,
    returnFocusRef,
    safeAreaInsets: insetOverrides,
    visible,
    ...options
  } = props
  const safeAreaInsets = useLumenSafeAreaInsets(insetOverrides)
  const onShow = useOverlayFocus(visible, initialFocusRef, returnFocusRef)
  const {
    avoidKeyboard = false,
    dismissible = true,
    keyboardVerticalOffset = 0,
    presentation = 'sheet',
    scrollable = true,
    ...heading
  } = options
  const { centered, scrollAll } = resolveSheetLayout(window, presentation, scrollable)

  const dismiss = () => {
    if (dismissible) onDismiss()
  }

  return (
    <LumenOverlayModal
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      animationType={getSheetAnimation(centered, reducedMotion)}
      onRequestClose={dismiss}
      onDismiss={
        Platform.OS === 'web'
          ? () => {
              if (!visible) focusOverlayControl(returnFocusRef?.current)
            }
          : undefined
      }
      onShow={onShow}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        enabled={avoidKeyboard}
        keyboardVerticalOffset={safeInset(keyboardVerticalOffset)}
        style={getSheetContainerStyle(centered, theme.spacing.xl, safeAreaInsets)}
      >
        <Pressable
          accessibilityElementsHidden
          accessible={false}
          aria-hidden
          tabIndex={-1}
          disabled={!dismissible}
          importantForAccessibility="no-hide-descendants"
          onPress={dismiss}
          style={{ backgroundColor: resolveLumenScrimColor(theme.scheme), position: 'absolute', inset: 0 }}
        />
        <SheetPanel
          {...heading}
          closeDisabled={!dismissible}
          onClose={dismiss}
          actions={actions}
          centered={centered}
          safeAreaInsets={safeAreaInsets}
          scrollAll={scrollAll}
          scrollable={scrollable}
        >
          {children}
        </SheetPanel>
      </KeyboardAvoidingView>
    </LumenOverlayModal>
  )
}

/** A controlled sheet with optional keyboard avoidance and an independently scrolling body. */
export const LumenSheet = (props: LumenSheetProps): ReactElement => <SheetModal {...props} />

export interface LumenAdaptiveModalProps
  extends Omit<
    LumenSheetProps,
    'accessibilityLabel' | 'actions' | 'avoidKeyboard' | 'dismissible' | 'presentation' | 'title'
  > {
  /** Defaults to true so editable content stays above the software keyboard. */
  avoidKeyboard?: boolean
  cancelLabel?: string
  confirmDisabled?: boolean
  confirmLabel?: string
  /** Shows progress on the confirm action and blocks dismissal until the work settles. */
  confirmLoading?: boolean
  destructive?: boolean
  /** Controls backdrop taps, the cancel action, and the platform back or Escape action. */
  dismissible?: boolean
  onConfirm?: () => void
  /** The visible heading also names the modal and receives focus when it opens. */
  title: string
}

const AdaptiveModalActions = ({
  cancelLabel,
  confirmDisabled,
  confirmLabel,
  confirmLoading,
  destructive,
  dismissible,
  onConfirm,
  onDismiss
}: Required<
  Pick<
    LumenAdaptiveModalProps,
    'cancelLabel' | 'confirmDisabled' | 'confirmLoading' | 'destructive' | 'dismissible' | 'onDismiss'
  >
> & {
  confirmLabel: string | undefined
  onConfirm: (() => void) | undefined
}): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, justifyContent: 'flex-end' }}>
      <LumenButton disabled={!dismissible} intent="quiet" onPress={onDismiss}>
        {cancelLabel}
      </LumenButton>
      {confirmLabel && onConfirm ? (
        <LumenButton
          disabled={confirmDisabled}
          intent={destructive ? 'danger' : 'primary'}
          loading={confirmLoading}
          onPress={onConfirm}
        >
          {confirmLabel}
        </LumenButton>
      ) : null}
    </View>
  )
}

/**
 * A controlled modal that presents a bottom sheet on compact windows and a centered dialog on
 * windows at least 768 points wide, with alert-dialog style cancel and confirm actions.
 */
export const LumenAdaptiveModal = ({
  avoidKeyboard = true,
  cancelLabel = 'Cancel',
  confirmDisabled = false,
  confirmLabel,
  confirmLoading = false,
  destructive = false,
  dismissible = true,
  initialFocusRef,
  onConfirm,
  onDismiss,
  ...props
}: LumenAdaptiveModalProps): ReactElement => {
  const titleRef = useRef<HostInstance>(null)
  const canDismiss = dismissible && !confirmLoading

  const dismiss = () => {
    if (canDismiss) onDismiss()
  }

  return (
    <SheetModal
      {...props}
      accessibilityLabel={props.title}
      actions={
        <AdaptiveModalActions
          cancelLabel={cancelLabel}
          confirmDisabled={confirmDisabled}
          confirmLabel={confirmLabel}
          confirmLoading={confirmLoading}
          destructive={destructive}
          dismissible={canDismiss}
          onConfirm={onConfirm}
          onDismiss={dismiss}
        />
      }
      avoidKeyboard={avoidKeyboard}
      dismissible={canDismiss}
      initialFocusRef={initialFocusRef ?? titleRef}
      onDismiss={onDismiss}
      presentation="adaptive"
      titleRef={titleRef}
    />
  )
}

export interface LumenMenuItem {
  /** Draw a decorative separator before this action (ignored on the first action). */
  separatorBefore?: boolean
  destructive?: boolean
  disabled?: boolean
  label: string
  onPress: () => void
}

export interface LumenMenuProps {
  accessibilityLabel: string
  items: readonly LumenMenuItem[]
  /** Pass insets from the application's safe-area integration when needed. */
  safeAreaInsets?: LumenSafeAreaInsets
  trigger: ReactNode
}

const menuWidth = 240

const menuItemState = (item: LumenMenuItem, pressed: boolean) => ({
  destructive: item.destructive === true,
  disabled: item.disabled === true,
  pressed
})

/** An anchored action menu with native modal focus containment and labeled item states. */
export const LumenMenu = ({
  accessibilityLabel,
  items,
  safeAreaInsets: insetOverrides,
  trigger
}: LumenMenuProps): ReactElement => {
  const safeAreaInsets = useLumenSafeAreaInsets(insetOverrides)
  const theme = useLumenTheme()
  const triggerRef = useRef<ComponentRef<typeof Pressable>>(null)
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()

  const [position, setPosition] = useState<LumenMenuPosition>({
    left: theme.spacing.lg,
    top: theme.spacing.lg
  })

  const [visible, setVisible] = useState(false)
  const reducedMotion = useOverlayReducedMotion(visible)

  const open = (): void => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setPosition(
        resolveLumenMenuPosition({
          anchorHeight: height,
          anchorWidth: width,
          anchorX: x,
          anchorY: y,
          bottomInset: safeInset(safeAreaInsets.bottom),
          itemCount:
            items.length +
            items
              .slice(1)
              .reduce(
                (extra, item) =>
                  item.separatorBefore ? extra + (theme.spacing.xs * 2 + StyleSheet.hairlineWidth) / 48 : extra,
                0
              ),
          leftInset: safeInset(safeAreaInsets.left),
          margin: theme.spacing.lg,
          menuWidth,
          rightInset: safeInset(safeAreaInsets.right),
          topInset: safeInset(safeAreaInsets.top),
          windowHeight,
          windowWidth
        })
      )

      setVisible(true)
    })
  }

  return (
    <>
      <Pressable
        ref={triggerRef}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ expanded: visible }}
        onPress={open}
        // Icon-only triggers such as an ellipsis still get a 44pt target; larger content keeps its size.
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: lumenMenuMetrics.triggerMinSize,
          minWidth: lumenMenuMetrics.triggerMinSize
        }}
      >
        {trigger}
      </Pressable>
      <LumenOverlayModal
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => {
          setVisible(false)
        }}
        transparent
        visible={visible}
      >
        <Pressable
          accessibilityViewIsModal
          onPress={() => {
            setVisible(false)
          }}
          style={{ flex: 1 }}
        >
          <View
            accessibilityLabel={accessibilityLabel}
            accessibilityRole="menu"
            style={{
              backgroundColor: theme.colors.surface,
              borderColor: resolveLumenCardBorderColor(theme),
              borderRadius: theme.radii.md,
              borderWidth: resolveLumenBorderWidth(theme),
              left: position.left,
              padding: lumenMenuMetrics.padding,
              position: 'absolute',
              top: position.top,
              width: menuWidth,
              ...resolveLumenOverlayShadowStyle(theme)
            }}
          >
            {items.map((item, index) => (
              <Fragment key={item.label}>
                {index > 0 && item.separatorBefore ? (
                  <View
                    accessible={false}
                    style={{
                      height: StyleSheet.hairlineWidth,
                      backgroundColor: resolveLumenCardBorderColor(theme),
                      marginHorizontal: -lumenMenuMetrics.padding,
                      marginVertical: theme.spacing.xs
                    }}
                  />
                ) : null}
                <Pressable
                  accessibilityRole="menuitem"
                  accessibilityState={{ disabled: item.disabled }}
                  disabled={item.disabled}
                  onPress={() => {
                    setVisible(false)

                    item.onPress()
                  }}
                  style={({ pressed }): ViewStyle => {
                    const appearance = resolveLumenMenuItemAppearance(theme, menuItemState(item, pressed))

                    return {
                      backgroundColor: appearance.backgroundColor,
                      borderRadius: theme.radii.sm,
                      justifyContent: 'center',
                      minHeight: lumenMenuMetrics.itemMinHeight,
                      opacity: appearance.opacity,
                      paddingHorizontal: lumenMenuMetrics.itemPaddingHorizontal,
                      paddingVertical: lumenMenuMetrics.itemPaddingVertical
                    }
                  }}
                >
                  <Text
                    style={{
                      color: resolveLumenMenuItemAppearance(theme, menuItemState(item, false)).color,
                      fontSize: theme.fontSizes.sm,
                      lineHeight: lumenMenuMetrics.itemLineHeight,
                      ...resolveLumenFontFamilyStyle(theme, Platform.OS)
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              </Fragment>
            ))}
          </View>
        </Pressable>
      </LumenOverlayModal>
    </>
  )
}

export interface LumenShareButtonProps {
  content: ShareContent
  disabled?: boolean
  label?: string
  onError?: (error: unknown) => void
  onShared?: () => void
  options?: ShareOptions
}

/** A Lumen outline button, led by the share icon, that opens the operating system's share sheet. */
export const LumenShareButton = ({
  content,
  disabled = false,
  label = 'Share',
  onError,
  onShared,
  options
}: LumenShareButtonProps): ReactElement => {
  const theme = useLumenTheme()
  // Calling share() runs Share.share synchronously within the press, which keeps the browser's transient user
  // activation for navigator.share on react-native-web. Synchronous validation errors become rejections.
  const share = async (): Promise<void> => {
    const result = await Share.share(content, options)

    if (result.action === Share.sharedAction) onShared?.()
  }

  // Web share actions are outline buttons led by the share icon; the icon follows the label color.
  return (
    <LumenButton
      disabled={disabled}
      intent="outline"
      onPress={() => {
        share().catch((error: unknown) => {
          onError?.(error)
        })
      }}
    >
      <LumenStaticIcon decorative icon={LumenShareIconGraphic} size="sm" style={{ marginEnd: theme.spacing.sm }} />
      {label}
    </LumenButton>
  )
}
