/**
 * Themes hosted payment fields with the active Lumen theme.
 *
 * Payment providers render card inputs inside their own iframes, so card numbers never reach your
 * page. Lumen CSS can't style those fields, and providers accept concrete values only: Stripe's color
 * variables reject `var()` and translucent colors. This module resolves the Lumen tokens in effect at
 * an element into opaque `#rrggbb` colors and pixel lengths, then maps them to Stripe's Appearance API.
 * Map `LumenPaymentTheme` to another provider's style options the same way.
 *
 * The application owns the provider script, its keys, payment intents, errors, and every charge.
 * Nothing in this file loads a provider or sees card data.
 */

/** Concrete values resolved from Lumen tokens. Colors are opaque `#rrggbb`; lengths are pixels. */
export interface LumenPaymentTheme {
  readonly colorScheme: 'dark' | 'light'
  /** `--brand`: focus and selection. */
  readonly primary: string
  /** `--surface`: field background. */
  readonly background: string
  /** `--ink`: field and label text. */
  readonly text: string
  /** `--ink-soft`: secondary text. */
  readonly textSecondary: string
  /** `--ink-muted`: placeholders. */
  readonly textPlaceholder: string
  /** `--line`: field borders. */
  readonly border: string
  readonly danger: string
  readonly success: string
  readonly warning: string
  /** `--ui-font`, the stack Lumen components use. Hosted fields render it only if the font loads inside the iframe. */
  readonly fontFamily: string
  /** The document's root font size, such as `16px`. */
  readonly fontSizeBase: string
  /** `--ui-radius-sm`, the radius Lumen gives inputs. */
  readonly borderRadius: string
}

interface ParsedColor {
  readonly alpha: number
  readonly hex: string
}

type Rgb = readonly [red: number, green: number, blue: number]

const hexByte = (channel: number): string =>
  Math.round(Math.min(255, Math.max(0, channel)))
    .toString(16)
    .padStart(2, '0')

const toHex = ([red, green, blue]: Rgb): string => `#${hexByte(red)}${hexByte(green)}${hexByte(blue)}`

const parseChannel = (part: string, scale: number): number => {
  const value = Number.parseFloat(part)

  if (!Number.isFinite(value)) return Number.NaN

  return part.endsWith('%') ? (value / 100) * scale : value
}

/**
 * Parses a computed `rgb()` or `rgba()` color. Returns `undefined` for any other syntax, such as the
 * `oklch()` that browsers keep for colors defined in that space.
 */
export const parseLumenRgbColor = (value: string): ParsedColor | undefined => {
  // Computed rgb() values are short; refusing long input keeps parsing cheap for untrusted strings.
  if (value.length > 64) return undefined

  const body = /^rgba?\(([^()]*)\)$/u.exec(value.trim())?.[1]

  if (body === undefined) return undefined

  const parts = body.split(/[\s,/]+/u).filter(part => part !== '')

  if (parts.length !== 3 && parts.length !== 4) return undefined

  const [red = '', green = '', blue = '', alpha = '1'] = parts
  const rgb: Rgb = [parseChannel(red, 255), parseChannel(green, 255), parseChannel(blue, 255)]
  const opacity = parseChannel(alpha, 1)

  if (![...rgb, opacity].every(Number.isFinite)) return undefined

  return { alpha: Math.min(1, Math.max(0, opacity)), hex: toHex(rgb) }
}

/** Converts any color the browser understands to sRGB by painting one canvas pixel. */
const paintColor = (document: Document, value: string): ParsedColor | undefined => {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  if (!context) return undefined

  const sentinel = '#010203'

  context.fillStyle = sentinel

  context.fillStyle = value

  // An unparsable color leaves the previous fill in place.
  if (context.fillStyle === sentinel && value.trim().toLowerCase() !== sentinel) return undefined

  context.clearRect(0, 0, 1, 1)

  context.fillRect(0, 0, 1, 1)

  const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data

  return { alpha: alpha / 255, hex: toHex([red, green, blue]) }
}

const hexToRgb = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16)
]

/** Mixes two `#rrggbb` colors in sRGB, like `color-mix(in srgb, from, to amount)`. */
const mixHex = (from: string, to: string, amount: number): string => {
  const start = hexToRgb(from)
  const end = hexToRgb(to)

  return toHex([
    start[0] + (end[0] - start[0]) * amount,
    start[1] + (end[1] - start[1]) * amount,
    start[2] + (end[2] - start[2]) * amount
  ])
}

const withAlpha = (hex: string, alpha: number): string => `rgba(${hexToRgb(hex).join(', ')}, ${alpha})`

const linearChannel = (channel: number): number => {
  const value = channel / 255

  return value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance of a `#rrggbb` color. */
const luminance = (hex: string): number => {
  const [red, green, blue] = hexToRgb(hex)

  return 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue)
}

/**
 * Resolves the Lumen theme in effect at `scope` into concrete values. Pass the element that will
 * contain the payment form when a section uses its own `data-theme`; it defaults to the document.
 * Throws when the Lumen stylesheet isn't loaded or a token resolves to a translucent color.
 */
export const resolveLumenPaymentTheme = (scope: Element = document.documentElement): LumenPaymentTheme => {
  const { ownerDocument } = scope
  const view = ownerDocument.defaultView

  if (!view) throw new Error('Resolve the payment theme in a browser window after the document loads.')

  const probe = ownerDocument.createElement('span')

  probe.hidden = true

  probe.setAttribute('aria-hidden', 'true')

  scope.append(probe)

  try {
    /** Reads a public `--ui-color-*` alias, which stays valid whatever color syntax the base tokens use. */
    const resolveColor = (token: string): string => {
      const alias = `--ui-color-${token}`

      if (view.getComputedStyle(probe).getPropertyValue(alias).trim() === '') {
        throw new Error(`${alias} isn't defined here. Load the Lumen stylesheet before theming payment fields.`)
      }

      probe.style.color = `var(${alias})`

      const computed = view.getComputedStyle(probe).color
      const color = parseLumenRgbColor(computed) ?? paintColor(ownerDocument, computed)

      if (!color) throw new Error(`Couldn't convert ${alias} (${computed}) to an sRGB color.`)

      if (color.alpha < 1) throw new Error(`${alias} is translucent. Payment providers need opaque colors.`)

      return color.hex
    }

    const background = resolveColor('surface')

    probe.style.borderRadius = 'var(--ui-radius-sm)'

    probe.style.fontFamily = 'var(--ui-font)'

    return {
      colorScheme: luminance(background) < 0.18 ? 'dark' : 'light',
      primary: resolveColor('brand'),
      background,
      text: resolveColor('ink'),
      textSecondary: resolveColor('ink-soft'),
      textPlaceholder: resolveColor('ink-muted'),
      border: resolveColor('line'),
      danger: resolveColor('danger'),
      success: resolveColor('success'),
      warning: resolveColor('warning'),
      fontFamily: view.getComputedStyle(probe).fontFamily,
      fontSizeBase: view.getComputedStyle(ownerDocument.documentElement).fontSize,
      borderRadius: view.getComputedStyle(probe).borderTopLeftRadius
    }
  } finally {
    probe.remove()
  }
}

/**
 * The part of Stripe's `Appearance` object this recipe sets. It is assignable to `Appearance` from
 * `@stripe/stripe-js` without importing it, and it covers the Payment, Address, and Express Checkout
 * Elements. The legacy Card Element ignores Appearance and takes a `style` object instead.
 */
export interface LumenStripeAppearance {
  readonly theme: 'night' | 'stripe'
  readonly variables: Readonly<
    Record<
      | 'borderRadius'
      | 'colorBackground'
      | 'colorDanger'
      | 'colorPrimary'
      | 'colorSuccess'
      | 'colorText'
      | 'colorTextPlaceholder'
      | 'colorTextSecondary'
      | 'colorWarning'
      | 'focusBoxShadow'
      | 'focusOutline'
      | 'fontFamily'
      | 'fontSizeBase',
      string
    >
  >
  readonly rules: Readonly<Record<string, Readonly<Record<string, string>>>>
}

/** Maps a resolved Lumen theme to Stripe's Appearance API, mirroring Lumen's Input states. */
export const toStripeAppearance = (theme: LumenPaymentTheme): LumenStripeAppearance => {
  const restingShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'
  const border = `1px solid ${theme.border}`

  return {
    theme: theme.colorScheme === 'dark' ? 'night' : 'stripe',
    variables: {
      colorPrimary: theme.primary,
      colorBackground: theme.background,
      colorText: theme.text,
      colorTextSecondary: theme.textSecondary,
      colorTextPlaceholder: theme.textPlaceholder,
      colorDanger: theme.danger,
      colorSuccess: theme.success,
      colorWarning: theme.warning,
      fontFamily: theme.fontFamily,
      fontSizeBase: theme.fontSizeBase,
      borderRadius: theme.borderRadius,
      // Lumen's field focus ring: a 1px brand edge inside a soft 4px halo.
      focusBoxShadow: `0 0 0 1px ${theme.primary}, 0 0 0 4px ${withAlpha(theme.primary, 0.18)}`,
      focusOutline: 'none'
    },
    rules: {
      '.Input': { backgroundColor: theme.background, border, boxShadow: restingShadow, color: theme.text },
      '.Input:hover': { borderColor: mixHex(theme.border, theme.text, 0.18) },
      '.Input:focus': { borderColor: theme.primary },
      '.Input--invalid': { borderColor: theme.danger },
      '.Label': { color: theme.text, fontWeight: '500' },
      '.Error': { color: theme.danger },
      '.Tab': { backgroundColor: theme.background, border, boxShadow: restingShadow },
      '.Tab:hover': { borderColor: mixHex(theme.border, theme.text, 0.18) },
      '.Tab--selected': { borderColor: theme.primary, boxShadow: `0 0 0 1px ${theme.primary}` }
    }
  }
}

const themeAttributes = ['class', 'style', 'data-theme', 'data-lumen-palette', 'data-lumen-preset', 'data-lumen-scheme']

/**
 * Calls `onChange` with a newly resolved theme whenever the Lumen theme at `scope` changes: a
 * ThemeToggle switch, a palette or preset attribute, or the system color scheme. It doesn't call
 * `onChange` for the current theme. Returns a function that stops observing.
 */
export const observeLumenPaymentTheme = (
  onChange: (theme: LumenPaymentTheme) => void,
  scope: Element = document.documentElement
): (() => void) => {
  const view = scope.ownerDocument.defaultView
  let current = JSON.stringify(resolveLumenPaymentTheme(scope))

  const refresh = (): void => {
    const theme = resolveLumenPaymentTheme(scope)
    const next = JSON.stringify(theme)

    if (next === current) return

    current = next

    onChange(theme)
  }

  const observer = new MutationObserver(refresh)

  for (let element: Element | null = scope; element; element = element.parentElement) {
    observer.observe(element, { attributes: true, attributeFilter: themeAttributes })
  }

  const scheme = typeof view?.matchMedia === 'function' ? view.matchMedia('(prefers-color-scheme: dark)') : undefined

  scheme?.addEventListener('change', refresh)

  return () => {
    observer.disconnect()

    scheme?.removeEventListener('change', refresh)
  }
}
