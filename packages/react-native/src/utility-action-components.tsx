import type { LumenLocaleOption } from '@santi020k/lumen-core/language'
import {
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import {
  Animated,
  Easing,
  I18nManager,
  type KeyDownEvent,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { resolveLumenToggleAccessibility } from './ai-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { useLanguageToggle } from './hooks.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { useLumenPressableInteraction } from './pressable-interaction.js'
import { resolveLumenBorderWidth, resolveLumenFontFamilyStyle, withLumenAlpha } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenLanguagesIconGraphic } from './static-icons/languages.generated.js'
import { LumenMoonIconGraphic } from './static-icons/moon.generated.js'
import { LumenSunIconGraphic } from './static-icons/sun.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'
import {
  LumenToolbarContext,
  type LumenToolbarOrientation,
  type LumenToolbarScope,
  lumenToolbarMetrics,
  resolveLumenToolbarRadius
} from './toolbar-context.js'
import {
  lumenLanguageToggleLabelTemplate,
  resolveLumenLanguageToggle,
  resolveLumenToolbarTarget
} from './utility-recipes.js'
import { resolveLumenTouchSlop } from './workflow-recipes.js'

/* -------------------------------------------------------------------------------------------------
 * Toolbar
 * ---------------------------------------------------------------------------------------------- */

const toolbarItemSelector =
  'a[href], button, [role="button"], [role="checkbox"], [role="link"], [role="menuitem"], [role="radio"], [role="switch"]'

const isLumenHTMLElement = (value: unknown): value is HTMLElement =>
  typeof HTMLElement !== 'undefined' && value instanceof HTMLElement

const isToolbarItemDisabled = (element: HTMLElement): boolean =>
  element.matches(':disabled, [aria-disabled="true"]') || element.closest('[aria-hidden="true"], [inert]') !== null

/** The toolbar's own controls: focusable items that aren't nested inside another item. */
const readToolbarItems = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll(toolbarItemSelector))
    .filter(isLumenHTMLElement)
    .filter(element => {
      const outer = element.parentElement?.closest(toolbarItemSelector)

      return !outer || !root.contains(outer)
    })

/**
 * Web-only toolbar keyboard model: the toolbar is one tab stop that remembers the last focused control, and the
 * arrow keys, Home and End move between enabled controls. React Native Web renders the children as DOM nodes
 * that this hook can't reach through props, so it reads them from the toolbar element and keeps their
 * `tabindex` in sync as controls are added, removed, enabled or disabled.
 */
const useLumenToolbarRoving = (
  onKeyDown: ViewProps['onKeyDown']
): { onKeyDown: (event: KeyDownEvent) => void; setRoot: (instance: ComponentRef<typeof View> | null) => void } => {
  const [root, setRootElement] = useState<HTMLElement | null>(null)
  const stopRef = useRef<HTMLElement | null>(null)

  const setRoot = useCallback((instance: ComponentRef<typeof View> | null) => {
    setRootElement(Platform.OS === 'web' && isLumenHTMLElement(instance) ? instance : null)
  }, [])

  useEffect(() => {
    if (!root) return

    const sync = (): void => {
      const items = readToolbarItems(root)
      const enabled = items.filter(item => !isToolbarItemDisabled(item))
      const remembered = stopRef.current
      const stop = remembered && enabled.includes(remembered) ? remembered : (enabled[0] ?? null)

      stopRef.current = stop

      for (const item of items) {
        const tabIndex = item === stop ? '0' : '-1'

        if (item.getAttribute('tabindex') !== tabIndex) item.setAttribute('tabindex', tabIndex)
      }
    }

    const onFocusIn = (event: FocusEvent): void => {
      const target = event.target

      if (!isLumenHTMLElement(target)) return

      const item = readToolbarItems(root).find(entry => entry === target || entry.contains(target))

      if (!item || isToolbarItemDisabled(item)) return

      stopRef.current = item

      sync()
    }

    const observer = new MutationObserver(sync)

    observer.observe(root, {
      attributeFilter: ['aria-disabled', 'aria-hidden', 'disabled', 'inert', 'tabindex'],
      attributes: true,
      childList: true,
      subtree: true
    })

    root.addEventListener('focusin', onFocusIn)

    sync()

    return () => {
      observer.disconnect()

      root.removeEventListener('focusin', onFocusIn)
    }
  }, [root])

  return {
    onKeyDown: event => {
      onKeyDown?.(event)

      const { altKey, ctrlKey, metaKey } = event.nativeEvent
      const composing = 'isComposing' in event.nativeEvent && event.nativeEvent.isComposing === true
      const target: unknown = event.target

      if (!root || event.defaultPrevented || altKey || ctrlKey || metaKey || composing) return

      // Text fields and editable content keep their own arrow keys.
      if (!isLumenHTMLElement(target) || target.isContentEditable || target.matches('input, select, textarea')) return

      const items = readToolbarItems(root)
      const index = items.findIndex(item => item === target || item.contains(target))
      const rtl = I18nManager.isRTL || root.closest('[dir="rtl"]') !== null

      if (index < 0) return

      const next = resolveLumenToolbarTarget(
        event.nativeEvent.key || event.nativeEvent.code,
        index,
        items.map(isToolbarItemDisabled),
        rtl
      )

      if (next === null) return

      event.preventDefault()

      items[next]?.focus()
    },
    setRoot
  }
}

const assignLumenRef = <Instance,>(ref: Ref<Instance> | undefined, instance: Instance | null): void => {
  if (typeof ref === 'function') ref(instance)
  else if (ref) ref.current = instance
}

export interface LumenToolbarProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode
  /** The toolbar's accessible name. */
  label?: string
  orientation?: LumenToolbarOrientation
  ref?: LumenViewRef
}

/**
 * A framed row or column of compact controls (web `.ui-toolbar`). Buttons, icon buttons and toggle buttons
 * inside it render at the 32pt toolbar size and keep the 44pt (48dp) touch target through their hit slop; an
 * explicit `size` still wins. A LumenDivider inside it splits groups of controls. On the web the toolbar is a
 * single tab stop with arrow-key movement; iOS and Android keep their platform focus order.
 */
export const LumenToolbar = ({
  children,
  label = 'Toolbar',
  onKeyDown,
  orientation = 'horizontal',
  ref,
  style,
  ...props
}: LumenToolbarProps): ReactElement => {
  const theme = useLumenTheme()
  const borderWidth = resolveLumenBorderWidth(theme)
  const { onKeyDown: onRovingKeyDown, setRoot } = useLumenToolbarRoving(onKeyDown)

  const setViewRef = useCallback(
    (instance: ComponentRef<typeof View> | null) => {
      setRoot(instance)

      assignLumenRef(ref, instance)
    },
    [ref, setRoot]
  )

  const scope = useMemo((): LumenToolbarScope => ({ orientation }), [orientation])
  const horizontal = orientation === 'horizontal'

  return (
    <LumenToolbarContext value={scope}>
      <View
        {...props}
        ref={setViewRef}
        accessibilityLabel={label}
        aria-orientation={orientation}
        onKeyDown={onRovingKeyDown}
        role="toolbar"
        style={[
          {
            alignItems: horizontal ? 'center' : 'stretch',
            alignSelf: horizontal ? 'stretch' : 'flex-start',
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.line,
            borderRadius: resolveLumenToolbarRadius(theme, borderWidth),
            borderWidth,
            columnGap: lumenToolbarMetrics.controlGap,
            flexDirection: horizontal ? 'row' : 'column',
            flexWrap: horizontal ? 'wrap' : 'nowrap',
            minWidth: 0,
            padding: lumenToolbarMetrics.padding,
            rowGap: horizontal ? lumenToolbarMetrics.rowGap : lumenToolbarMetrics.controlGap
          },
          style
        ]}
      >
        {children}
      </View>
    </LumenToolbarContext>
  )
}

/* -------------------------------------------------------------------------------------------------
 * ThemeToggle
 * ---------------------------------------------------------------------------------------------- */

// Web `.ui-theme-toggle`: a 44pt circle with 20pt icons; icons swap over 300ms ease-out, the moon 30ms later,
// and a press springs the circle to 93%.
const themeToggleMetrics = { icon: 20, moonDelay: 30, pressDuration: 350, pressedScale: 0.93, size: 44 } as const
const themeToggleIconEasing = Easing.bezier(0, 0, 0.58, 1)
const themeTogglePressEasing = Easing.bezier(0.34, 1.56, 0.64, 1)

interface LumenThemeToggleIcons {
  moon: Animated.Value
  press: Animated.Value
  sun: Animated.Value
}

/** Keeps the sun and moon at their resting state for `dark`, animating each change unless motion is reduced. */
const useLumenThemeToggleIcons = (dark: boolean, reduced: boolean): LumenThemeToggleIcons => {
  const theme = useLumenTheme()
  const applied = useRef(dark)

  const [icons] = useState(
    (): LumenThemeToggleIcons => ({
      moon: new Animated.Value(dark ? 1 : 0),
      press: new Animated.Value(1),
      sun: new Animated.Value(dark ? 0 : 1)
    })
  )

  useEffect(() => {
    const changed = applied.current !== dark

    applied.current = dark

    if (!changed || reduced) {
      icons.sun.setValue(dark ? 0 : 1)
      icons.moon.setValue(dark ? 1 : 0)

      return
    }

    const timing = (value: Animated.Value, toValue: number, delay: number): Animated.CompositeAnimation =>
      Animated.timing(value, {
        delay,
        duration: theme.durations.slow,
        easing: themeToggleIconEasing,
        toValue,
        useNativeDriver: Platform.OS !== 'web'
      })

    const animation = Animated.parallel([
      timing(icons.sun, dark ? 0 : 1, 0),
      timing(icons.moon, dark ? 1 : 0, themeToggleMetrics.moonDelay)
    ])

    animation.start()

    return () => {
      animation.stop()
    }
  }, [dark, icons, reduced, theme.durations.slow])

  return icons
}

export interface LumenThemeToggleProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress' | 'style'> {
  disabled?: boolean
  /** The accessible name. */
  label?: string
  /** Receives the other scheme; the host applies it, for example through `useThemeToggle`. */
  onSchemeChange?: (scheme: 'dark' | 'light') => void
  ref?: LumenViewRef
  /** The scheme in use. Defaults to the scheme LumenProvider resolved. */
  scheme?: 'dark' | 'light'
  style?: StyleProp<ViewStyle>
}

/**
 * A round icon button that switches between the light and dark schemes (web `.ui-theme-toggle`). It shows a sun
 * in light and a moon in dark and reports dark as pressed. It doesn't store or apply the scheme itself.
 */
export const LumenThemeToggle = ({
  disabled = false,
  hitSlop,
  label = 'Toggle color theme',
  onBlur,
  onFocus,
  onHoverIn,
  onHoverOut,
  onPressIn,
  onPressOut,
  onSchemeChange,
  ref,
  scheme: schemeProp,
  style,
  ...props
}: LumenThemeToggleProps): ReactElement => {
  const theme = useLumenTheme()
  const reduced = useLumenReducedMotion()
  const scheme = schemeProp ?? theme.scheme
  const dark = scheme === 'dark'
  const icons = useLumenThemeToggleIcons(dark, reduced)
  const interaction = useLumenPressableInteraction({ onBlur, onFocus, onHoverIn, onHoverOut }, disabled)
  const semantics = resolveLumenToggleAccessibility(Platform.OS, dark, disabled)
  const hovered = interaction.hovered
  // The 44pt circle reaches Android's 48dp target with 2dp on every side.
  const touchSlop = resolveLumenTouchSlop(Platform.OS, themeToggleMetrics.size).top

  // A disabled control may never receive press out. Setting the value also stops an active animation.
  useEffect(() => {
    if (disabled || reduced) icons.press.setValue(1)
  }, [disabled, icons, reduced])

  const press = (toValue: number): void => {
    if (disabled || reduced) {
      icons.press.setValue(1)

      return
    }

    Animated.timing(icons.press, {
      duration: themeToggleMetrics.pressDuration,
      easing: themeTogglePressEasing,
      toValue,
      useNativeDriver: Platform.OS !== 'web'
    }).start()
  }

  let borderColor = withLumenAlpha(theme.colors.line, 0.5)

  if (hovered) borderColor = reduced ? withLumenAlpha(theme.colors.brand, 0.35) : 'transparent'

  const iconColor = hovered ? theme.colors.brand : theme.colors.inkSoft
  const backgroundColor =
    hovered && !reduced ? withLumenAlpha(theme.colors.brandSoft, 0.35) : withLumenAlpha(theme.colors.surface, 0.68)

  return (
    <Pressable
      {...props}
      {...semantics.web}
      ref={ref}
      accessibilityLabel={label}
      accessibilityRole={semantics.accessibilityRole}
      accessibilityState={semantics.accessibilityState}
      disabled={disabled}
      hitSlop={hitSlop ?? touchSlop}
      onBlur={interaction.onBlur}
      onFocus={interaction.onFocus}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      onPress={() => {
        if (!disabled) onSchemeChange?.(dark ? 'light' : 'dark')
      }}
      onPressIn={event => {
        press(themeToggleMetrics.pressedScale)

        onPressIn?.(event)
      }}
      onPressOut={event => {
        press(1)

        onPressOut?.(event)
      }}
      style={[
        {
          alignSelf: 'flex-start',
          borderRadius: themeToggleMetrics.size / 2,
          height: themeToggleMetrics.size,
          opacity: disabled ? lumenControlMetrics.disabledOpacity : 1,
          width: themeToggleMetrics.size
        },
        resolveLumenFocusRingStyle(theme, interaction.focusVisible),
        style
      ]}
    >
      <Animated.View
        style={{
          alignItems: 'center',
          backgroundColor,
          borderColor,
          borderRadius: themeToggleMetrics.size / 2,
          borderWidth: 1,
          height: themeToggleMetrics.size,
          justifyContent: 'center',
          transform: [{ scale: icons.press }],
          width: themeToggleMetrics.size
        }}
      >
        <View style={{ height: themeToggleMetrics.icon, width: themeToggleMetrics.icon }}>
          <Animated.View
            style={{
              opacity: icons.sun,
              position: 'absolute',
              transform: [
                { scale: icons.sun },
                { rotate: icons.sun.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '0deg'] }) }
              ]
            }}
          >
            <LumenGlyphIcon color={iconColor} icon={LumenSunIconGraphic} size={themeToggleMetrics.icon} />
          </Animated.View>
          <Animated.View
            style={{
              opacity: icons.moon,
              position: 'absolute',
              transform: [
                { scale: icons.moon },
                { rotate: icons.moon.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) }
              ]
            }}
          >
            <LumenGlyphIcon color={iconColor} icon={LumenMoonIconGraphic} size={themeToggleMetrics.icon} />
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  )
}

/* -------------------------------------------------------------------------------------------------
 * LanguageToggle
 * ---------------------------------------------------------------------------------------------- */

// Web `.ui-language-toggle`: a 40pt pill with 8×12 padding, a 6pt gap, 13pt medium text and a 16pt icon.
const languageToggleMetrics = { fontSize: 13, gap: 6, icon: 16, minSize: 40, paddingX: 12, paddingY: 8 } as const

export interface LumenLanguageToggleProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress' | 'style'> {
  defaultValue?: string
  disabled?: boolean
  /** The accessible name, with `{current}` and `{next}` replaced by the locale labels. */
  labelTemplate?: string
  /** Defaults to English and Español. Blank and repeated values are left out. */
  locales?: readonly LumenLocaleOption[]
  /** Receives the next locale's value; the host applies it. */
  onValueChange?: (value: string) => void
  ref?: LumenViewRef
  style?: StyleProp<ViewStyle>
  value?: string
}

/**
 * A pill that switches to the next locale and shows that locale's label (web `.ui-language-toggle`). It doesn't
 * store the choice or change the app's language; `onValueChange` hands the value to the host.
 */
export const LumenLanguageToggle = ({
  defaultValue,
  disabled = false,
  hitSlop,
  labelTemplate = lumenLanguageToggleLabelTemplate,
  locales,
  onBlur,
  onFocus,
  onHoverIn,
  onHoverOut,
  onValueChange,
  ref,
  style,
  value,
  ...props
}: LumenLanguageToggleProps): ReactElement => {
  const theme = useLumenTheme()

  const controller = useLanguageToggle({
    ...(defaultValue === undefined ? {} : { defaultValue }),
    ...(locales === undefined ? {} : { locales }),
    ...(onValueChange === undefined ? {} : { onValueChange }),
    ...(value === undefined ? {} : { value })
  })

  const pair = resolveLumenLanguageToggle(locales, controller.value, labelTemplate)
  const interaction = useLumenPressableInteraction({ onBlur, onFocus, onHoverIn, onHoverOut }, disabled)

  return (
    <Pressable
      {...props}
      ref={ref}
      accessibilityLabel={pair.label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={hitSlop ?? resolveLumenTouchSlop(Platform.OS, languageToggleMetrics.minSize)}
      onBlur={interaction.onBlur}
      onFocus={interaction.onFocus}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      onPress={() => {
        if (!disabled) controller.selectNext()
      }}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: pressed || interaction.hovered ? theme.colors.surfaceMuted : theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.full,
          borderWidth: resolveLumenBorderWidth(theme),
          flexDirection: 'row',
          gap: languageToggleMetrics.gap,
          justifyContent: 'center',
          minHeight: languageToggleMetrics.minSize,
          minWidth: languageToggleMetrics.minSize,
          opacity: disabled ? lumenControlMetrics.disabledOpacity : 1,
          paddingHorizontal: languageToggleMetrics.paddingX,
          paddingVertical: languageToggleMetrics.paddingY
        },
        resolveLumenFocusRingStyle(theme, interaction.focusVisible),
        style
      ]}
    >
      <LumenGlyphIcon color={theme.colors.inkSoft} icon={LumenLanguagesIconGraphic} size={languageToggleMetrics.icon} />
      <Text
        numberOfLines={1}
        style={[
          {
            color: theme.colors.ink,
            fontSize: languageToggleMetrics.fontSize,
            fontWeight: '500',
            lineHeight: languageToggleMetrics.fontSize * 1.4
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {pair.next.label}
      </Text>
    </Pressable>
  )
}
