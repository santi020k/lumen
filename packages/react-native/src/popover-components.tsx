import { type ReactElement, type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  Easing,
  type HostInstance,
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View
} from 'react-native'

import { LumenControlContentContext, useLumenControlContentColor } from './control-content-context.js'
import { LumenOverlayModal } from './overlay-modal.js'
import { type LumenPopoverAnchor, type LumenPopoverPlacement, resolveLumenPopoverPosition } from './popover-recipes.js'
import { LumenText } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenOverlayShadowStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'

export interface LumenPopoverProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  label: string
  /** Non-interactive trigger content. Lumen provides the button and its expanded state. */
  trigger: ReactNode | ((state: { open: boolean }) => ReactNode)
  children: ReactNode
  placement?: LumenPopoverPlacement
  initialFocusRef?: RefObject<HostInstance | null>
  testID?: string
}

const focus = (target: HostInstance | null | undefined): void => {
  if (!target) return
  target.focus()
  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

interface PopoverPanelProps {
  anchor: LumenPopoverAnchor
  children: ReactNode
  dismiss: () => void
  initialFocusRef: RefObject<HostInstance | null> | undefined
  label: string
  placement: LumenPopoverPlacement
  reduced: boolean
  testID: string | undefined
}

const PopoverPanel = ({
  anchor,
  children,
  dismiss,
  initialFocusRef,
  label,
  placement,
  reduced,
  testID
}: PopoverPanelProps): ReactElement => {
  const theme = useLumenTheme()
  const window = useWindowDimensions()
  const contentColor = useLumenControlContentColor()
  const containerRef = useRef<HostInstance>(null)
  const panelRef = useRef<HostInstance>(null)
  const measurementRequest = useRef(0)
  const [frame, setFrame] = useState({ x: 0, y: 0, width: window.width, height: window.height })
  const [contentHeight, setContentHeight] = useState(0)
  const duration = theme.durations.fast
  const settled = useRef(reduced || duration <= 0)
  const [progress] = useState(() => new Animated.Value(reduced || duration <= 0 ? 1 : 0))
  useEffect(
    () => () => {
      measurementRequest.current += 1
    },
    []
  )
  useEffect(() => {
    if (settled.current) return
    if (reduced || duration <= 0) {
      settled.current = true
      progress.setValue(1)
      return
    }
    // Never rewind an already visible panel when the motion preference changes.
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.bezier(...lumenEasings.standard),
      useNativeDriver: Platform.OS !== 'web'
    })
    animation.start(({ finished }) => {
      if (finished) settled.current = true
    })
    return () => {
      animation.stop()
    }
  }, [duration, reduced, progress])
  const measureFrame = (): void => {
    const generation = ++measurementRequest.current
    containerRef.current?.measureInWindow((x, y, width, height) => {
      if (measurementRequest.current === generation) setFrame({ x, y, width, height })
    })
  }
  const position = resolveLumenPopoverPosition({
    anchor: { ...anchor, x: anchor.x - frame.x, y: anchor.y - frame.y },
    windowWidth: frame.width,
    windowHeight: frame.height,
    contentHeight,
    placement,
    rtl: I18nManager.isRTL
  })

  return (
    <LumenOverlayModal
      accessibilityLabel={label}
      animationType="none"
      onRequestClose={dismiss}
      onShow={() => {
        focus(initialFocusRef?.current ?? panelRef.current)
      }}
      transparent
      visible
      statusBarTranslucent
    >
      <View
        ref={containerRef}
        accessibilityViewIsModal
        onLayout={measureFrame}
        style={{ flex: 1 }}
        onAccessibilityEscape={dismiss}
      >
        <Pressable
          accessible={false}
          accessibilityElementsHidden
          aria-hidden
          focusable={false}
          tabIndex={-1}
          importantForAccessibility="no-hide-descendants"
          onPress={dismiss}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
        <Animated.View
          style={{
            position: 'absolute',
            left: position.left,
            top: position.top,
            width: position.width,
            maxHeight: position.maxHeight,
            opacity: progress,
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) },
              { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) }
            ],
            backgroundColor: theme.colors.surface,
            borderWidth: resolveLumenBorderWidth(theme),
            borderColor: resolveLumenCardBorderColor(theme),
            borderRadius: theme.radii.md,
            ...resolveLumenOverlayShadowStyle(theme)
          }}
        >
          <View testID={testID} style={{ flexShrink: 1 }}>
            <View
              ref={panelRef}
              accessible
              accessibilityRole="header"
              accessibilityLabel={label}
              tabIndex={-1}
              style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: position.maxHeight }}
              onContentSizeChange={(_width, measuredHeight) => {
                setContentHeight(measuredHeight)
              }}
              contentContainerStyle={{ padding: 16 }}
            >
              <LumenControlContentContext value={contentColor ?? theme.colors.inkSoft}>
                {children}
              </LumenControlContentContext>
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </LumenOverlayModal>
  )
}

interface PopoverSessionProps extends Omit<PopoverPanelProps, 'anchor'> {
  triggerRef: RefObject<HostInstance | null>
  measureRef: RefObject<(() => void) | null>
}

const PopoverSession = ({ triggerRef, measureRef, ...panelProps }: PopoverSessionProps): ReactElement | null => {
  const request = useRef(0)
  const active = useRef(false)
  const [anchor, setAnchor] = useState<LumenPopoverAnchor | null>(null)
  const measure = useCallback(() => {
    if (!active.current) return
    const generation = ++request.current
    triggerRef.current?.measureInWindow((x, y, measuredWidth, measuredHeight) => {
      if (request.current !== generation || !active.current) return
      setAnchor({ x, y, width: measuredWidth, height: measuredHeight })
    })
  }, [triggerRef])
  useEffect(() => {
    active.current = true
    measureRef.current = measure
    const subscription = Dimensions.addEventListener('change', measure)
    measure()
    return () => {
      active.current = false
      request.current += 1
      subscription.remove()
      if (measureRef.current === measure) measureRef.current = null
    }
  }, [measure, measureRef])

  return anchor ? <PopoverPanel anchor={anchor} {...panelProps} /> : null
}

/** Anchored panel presented in a native Modal, preserving declaration-site React contexts. */
export const LumenPopover = ({
  open,
  onOpenChange,
  label,
  trigger,
  children,
  placement = 'bottom-start',
  initialFocusRef,
  testID
}: LumenPopoverProps): ReactElement => {
  // Resolve the preference on the trigger before mounting the transient panel.
  const reduced = useLumenReducedMotion()
  const triggerRef = useRef<HostInstance>(null)
  const wasOpen = useRef(false)
  const measureRef = useRef<(() => void) | null>(null)
  const dismiss = useCallback(() => {
    onOpenChange(false)
  }, [onOpenChange])
  useEffect(() => {
    const closed = wasOpen.current && !open
    wasOpen.current = open
    if (!closed) return
    const frame = requestAnimationFrame(() => {
      if (!wasOpen.current) focus(triggerRef.current)
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [open])
  const triggerContent = typeof trigger === 'function' ? trigger({ open }) : trigger

  return (
    <>
      <Pressable
        ref={triggerRef}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        aria-haspopup="dialog"
        onLayout={() => {
          measureRef.current?.()
        }}
        onPress={() => {
          onOpenChange(!open)
        }}
        style={{
          alignSelf: 'flex-start',
          minHeight: Platform.OS === 'android' ? 48 : 44,
          minWidth: Platform.OS === 'android' ? 48 : 44,
          justifyContent: 'center'
        }}
      >
        {typeof triggerContent === 'string' || typeof triggerContent === 'number' ? (
          <LumenText>{triggerContent}</LumenText>
        ) : (
          triggerContent
        )}
      </Pressable>
      {open ? (
        <PopoverSession
          triggerRef={triggerRef}
          measureRef={measureRef}
          dismiss={dismiss}
          initialFocusRef={initialFocusRef}
          label={label}
          placement={placement}
          reduced={reduced}
          testID={testID}
        >
          {children}
        </PopoverSession>
      ) : null}
    </>
  )
}
