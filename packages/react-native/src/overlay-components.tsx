import {
  type ComponentRef,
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
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  type ShareContent,
  type ShareOptions,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle
} from 'react-native'

import { type LumenMenuPosition, resolveLumenMenuPosition } from './overlay-recipes.js'
import { LumenButton } from './primitives.js'
import { resolveLumenFontFamilyStyle, resolveLumenOverlayShadowStyle } from './recipes.js'
import { resolveStatusText } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

export interface LumenSafeAreaInsets {
  bottom?: number
  left?: number
  right?: number
  top?: number
}

const safeInset = (value: number | undefined): number => (Number.isFinite(value) ? Math.max(0, value ?? 0) : 0)
const emptySafeAreaInsets: LumenSafeAreaInsets = Object.freeze({})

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

export interface LumenAlertDialogProps {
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
  confirmDisabled = false,
  confirmLabel,
  confirmLoading = false,
  destructive = false,
  description,
  onConfirm,
  onDismiss,
  safeAreaInsets = emptySafeAreaInsets,
  title,
  visible
}: LumenAlertDialogProps): ReactElement => {
  const theme = useLumenTheme()
  const reducedMotion = useOverlayReducedMotion(visible)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <Modal animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onDismiss} transparent visible={visible}>
      <View
        accessibilityViewIsModal
        style={{
          alignItems: 'center',
          backgroundColor: '#00000080',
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
            borderColor: theme.colors.line,
            borderRadius: theme.radii.lg,
            borderWidth: 1,
            maxHeight: '100%',
            maxWidth: 440,
            width: '100%',
            ...resolveLumenOverlayShadowStyle(theme)
          }}
        >
          <ScrollView
            accessibilityRole="alert"
            contentContainerStyle={{
              gap: theme.spacing.lg,
              padding: theme.spacing.xl
            }}
            keyboardShouldPersistTaps="handled"
            style={{ borderRadius: theme.radii.lg, maxHeight: '100%' }}
          >
            <View style={{ gap: theme.spacing.sm }}>
              <Text
                style={{
                  color: theme.colors.ink,
                  fontSize: theme.fontSizes.lg,
                  fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
                  ...fontFamily
                }}
              >
                {title}
              </Text>
              {description ? (
                <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm, ...fontFamily }}>
                  {description}
                </Text>
              ) : null}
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
    </Modal>
  )
}

export interface LumenSheetProps {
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

interface SheetHeadingProps extends Pick<LumenSheetProps, 'title' | 'description'> {
  titleRef?: RefObject<HostInstance | null> | undefined
}

const SheetHeading = ({ title, description, titleRef }: SheetHeadingProps) => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  if (!title && !description) return null

  return (
    <View style={{ gap: theme.spacing.sm, flexShrink: 0 }}>
      {title ? (
        <Text
          ref={titleRef}
          accessibilityRole="header"
          accessible
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.lg,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...fontFamily
          }}
        >
          {title}
        </Text>
      ) : null}
      {description ? <Text style={{ color: theme.colors.inkSoft, ...fontFamily }}>{description}</Text> : null}
    </View>
  )
}

const SheetBody = ({ children, scrollable }: Pick<LumenSheetProps, 'children' | 'scrollable'>) =>
  scrollable ? (
    <ScrollView
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      keyboardShouldPersistTaps="handled"
      style={{ flexShrink: 1, minHeight: 0 }}
    >
      {children}
    </ScrollView>
  ) : (
    children
  )

const SheetPanel = ({
  actions,
  children,
  centered,
  safeAreaInsets,
  scrollAll,
  ...heading
}: Pick<LumenSheetProps, 'actions' | 'children'> &
  SheetHeadingProps & { centered: boolean; safeAreaInsets: LumenSheetProps['safeAreaInsets']; scrollAll: boolean }) => {
  const theme = useLumenTheme()
  const bottomRadius = centered ? theme.radii.lg : 0

  const panelStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderTopLeftRadius: theme.radii.lg,
    borderTopRightRadius: theme.radii.lg,
    borderBottomLeftRadius: bottomRadius,
    borderBottomRightRadius: bottomRadius,
    borderWidth: 1,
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

  const content = (
    <>
      <SheetHeading {...heading} />
      {children}
      {actions ? <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>{actions}</View> : null}
    </>
  )

  if (scrollAll) {
    // Scroll views clip their own bounds, so the panel frame carries the overlay shadow.
    return (
      <View style={panelStyle}>
        <ScrollView
          contentContainerStyle={contentStyle}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          style={{ minHeight: 0 }}
        >
          {content}
        </ScrollView>
      </View>
    )
  }

  return <View style={{ ...panelStyle, ...contentStyle }}>{content}</View>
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

    if (!closed || !returnFocusRef?.current) return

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
  { fontScale, height, width }: ReturnType<typeof useWindowDimensions>,
  presentation: NonNullable<LumenSheetProps['presentation']>,
  scrollable: boolean
) => ({
  centered: presentation === 'adaptive' && width >= 768 && height >= 480,
  scrollAll: scrollable && (fontScale >= 2 || height < 480)
})

interface SheetModalProps extends LumenSheetProps {
  titleRef?: RefObject<HostInstance | null>
}

const SheetModal = (props: SheetModalProps): ReactElement => {
  const theme = useLumenTheme()
  const window = useWindowDimensions()
  const reducedMotion = useOverlayReducedMotion(props.visible)
  const { actions, children, initialFocusRef, onDismiss, returnFocusRef, safeAreaInsets, visible, ...options } = props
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
    <Modal
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      animationType={getSheetAnimation(centered, reducedMotion)}
      onRequestClose={dismiss}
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
          style={{ backgroundColor: '#00000066', position: 'absolute', inset: 0 }}
        />
        <SheetPanel
          {...heading}
          actions={actions}
          centered={centered}
          safeAreaInsets={safeAreaInsets}
          scrollAll={scrollAll}
        >
          <SheetBody scrollable={scrollable && !scrollAll}>{children}</SheetBody>
        </SheetPanel>
      </KeyboardAvoidingView>
    </Modal>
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

/** An anchored action menu with native modal focus containment and labeled item states. */
export const LumenMenu = ({
  accessibilityLabel,
  items,
  safeAreaInsets = emptySafeAreaInsets,
  trigger
}: LumenMenuProps): ReactElement => {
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
          itemCount: items.length,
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
      >
        {trigger}
      </Pressable>
      <Modal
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
              borderColor: theme.colors.line,
              borderRadius: theme.radii.md,
              borderWidth: 1,
              left: position.left,
              padding: theme.spacing.sm,
              position: 'absolute',
              top: position.top,
              width: menuWidth,
              ...resolveLumenOverlayShadowStyle(theme)
            }}
          >
            {items.map(item => (
              <Pressable
                key={item.label}
                accessibilityRole="menuitem"
                accessibilityState={{ disabled: item.disabled }}
                disabled={item.disabled}
                onPress={() => {
                  setVisible(false)

                  item.onPress()
                }}
                style={({ pressed }): ViewStyle => ({
                  backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
                  borderRadius: theme.radii.sm,
                  minHeight: 44,
                  opacity: item.disabled ? lumenControlMetrics.disabledOpacity : 1,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.md
                })}
              >
                <Text
                  style={{
                    color: item.destructive ? resolveStatusText(theme, 'danger') : theme.colors.ink,
                    fontSize: theme.fontSizes.sm,
                    ...resolveLumenFontFamilyStyle(theme, Platform.OS)
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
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

/** A Lumen button that opens the operating system's share sheet. */
export const LumenShareButton = ({
  content,
  disabled = false,
  label = 'Share',
  onError,
  onShared,
  options
}: LumenShareButtonProps): ReactElement => {
  // Calling share() runs Share.share synchronously within the press, which keeps the browser's transient user
  // activation for navigator.share on react-native-web. Synchronous validation errors become rejections.
  const share = async (): Promise<void> => {
    const result = await Share.share(content, options)

    if (result.action === Share.sharedAction) onShared?.()
  }

  return (
    <LumenButton
      disabled={disabled}
      intent="secondary"
      onPress={() => {
        share().catch((error: unknown) => {
          onError?.(error)
        })
      }}
    >
      {label}
    </LumenButton>
  )
}
