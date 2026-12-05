// @vitest-environment jsdom
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, test as it, test, vi } from 'vitest'

import {
  type LumenPaymentTheme,
  observeLumenPaymentTheme,
  parseLumenRgbColor,
  resolveLumenPaymentTheme,
  toStripeAppearance
} from '../templates/shared/hosted-payment-fields/src/lumen/hosted-payment-fields.js'
import { addLumenRegistryItem } from './installer.js'

const lightTokens: Readonly<Record<string, string>> = {
  '--ui-color-brand': 'rgb(79, 70, 229)',
  '--ui-color-surface': 'rgb(255, 255, 255)',
  '--ui-color-ink': 'rgb(26, 26, 36)',
  '--ui-color-ink-soft': 'rgb(76, 76, 88)',
  '--ui-color-ink-muted': 'rgb(98, 98, 110)',
  '--ui-color-line': 'rgb(205, 205, 214)',
  '--ui-color-danger': 'rgb(191, 46, 34)',
  '--ui-color-success': 'rgb(26, 112, 75)',
  '--ui-color-warning': 'rgb(173, 97, 11)'
}

const darkTokens: Readonly<Record<string, string>> = {
  ...lightTokens,
  '--ui-color-brand': 'rgb(150, 140, 250)',
  '--ui-color-surface': 'rgb(24, 24, 32)',
  '--ui-color-ink': 'rgb(240, 240, 245)',
  '--ui-color-line': 'rgb(60, 60, 72)'
}

/**
 * jsdom doesn't resolve `var()`, so computed styles come from the token table for the active theme:
 * the probe's inline `color: var(--ui-color-*)` picks the token, as a browser would resolve it.
 */
const stubComputedStyles = (tokensFor: () => Readonly<Record<string, string>>): void => {
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
    const tokens = tokensFor()
    const style = document.createElement('span').style
    const inline = element.getAttribute('style') ?? ''
    const alias = /color:\s*var\((--ui-color-[a-z-]+)\)/u.exec(inline)?.[1]

    for (const [name, value] of Object.entries(tokens)) style.setProperty(name, value)

    if (alias !== undefined) style.color = tokens[alias] ?? ''

    style.fontFamily = 'Inter, system-ui, sans-serif'

    style.fontSize = '16px'

    style.borderTopLeftRadius = inline.includes('--ui-radius-sm') ? '6px' : '0px'

    return style
  })
}

const flushMutations = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

afterEach(() => {
  vi.restoreAllMocks()

  document.documentElement.removeAttribute('data-theme')

  document.body.replaceChildren()
})

describe('parseLumenRgbColor', () => {
  it('reads comma, space, and percentage syntaxes', () => {
    expect(parseLumenRgbColor('rgb(79, 70, 229)')).toEqual({ alpha: 1, hex: '#4f46e5' })
    expect(parseLumenRgbColor(' rgb(79 70 229 / 50%) ')).toEqual({ alpha: 0.5, hex: '#4f46e5' })
    expect(parseLumenRgbColor('rgba(100%, 0%, 0%, 0.25)')).toEqual({ alpha: 0.25, hex: '#ff0000' })
  })

  it('leaves other syntaxes and malformed input to the canvas fallback', () => {
    for (const value of ['oklch(0.5 0.2 280)', '#4f46e5', 'rgb(1, 2)', 'rgb(a, b, c)', 'rgb((1, 2, 3))', '']) {
      expect(parseLumenRgbColor(value)).toBeUndefined()
    }
  })

  it('rejects adversarial-length input without scanning it', () => {
    const started = performance.now()

    expect(parseLumenRgbColor(`rgb(${'1, '.repeat(200_000)}1)`)).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(50)
  })
})

describe('resolveLumenPaymentTheme', () => {
  it('resolves the light theme into concrete values and removes its probe', () => {
    stubComputedStyles(() => lightTokens)

    const theme = resolveLumenPaymentTheme()

    expect(theme).toEqual({
      colorScheme: 'light',
      primary: '#4f46e5',
      background: '#ffffff',
      text: '#1a1a24',
      textSecondary: '#4c4c58',
      textPlaceholder: '#62626e',
      border: '#cdcdd6',
      danger: '#bf2e22',
      success: '#1a704b',
      warning: '#ad610b',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSizeBase: '16px',
      borderRadius: '6px'
    } satisfies LumenPaymentTheme)
    expect(document.documentElement.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('reports a dark surface as a dark color scheme', () => {
    stubComputedStyles(() => darkTokens)

    const section = document.createElement('section')

    document.body.append(section)

    expect(resolveLumenPaymentTheme(section).colorScheme).toBe('dark')
    expect(section.childElementCount).toBe(0)
  })

  it('explains a missing Lumen stylesheet and still removes its probe', () => {
    const section = document.createElement('section')

    document.body.append(section)

    expect(() => resolveLumenPaymentTheme(section)).toThrow(
      "--ui-color-surface isn't defined here. Load the Lumen stylesheet before theming payment fields."
    )
    expect(section.childElementCount).toBe(0)
  })

  it('refuses translucent colors, which payment providers reject', () => {
    stubComputedStyles(() => ({ ...lightTokens, '--ui-color-surface': 'rgba(255, 255, 255, 0.6)' }))

    expect(() => resolveLumenPaymentTheme()).toThrow('--ui-color-surface is translucent.')
  })

  it('explains a color the browser cannot convert to sRGB', () => {
    stubComputedStyles(() => ({ ...lightTokens, '--ui-color-surface': 'oklch(0.98 0 0)' }))

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    expect(() => resolveLumenPaymentTheme()).toThrow("Couldn't convert --ui-color-surface")
  })
})

describe('toStripeAppearance', () => {
  it('maps the theme to opaque Stripe variables and Lumen input states', () => {
    stubComputedStyles(() => lightTokens)

    const appearance = toStripeAppearance(resolveLumenPaymentTheme())
    const colors = Object.entries(appearance.variables).filter(([name]) => name.startsWith('color'))

    expect(appearance.theme).toBe('stripe')
    expect(colors).toHaveLength(8)

    for (const [, value] of colors) expect(value).toMatch(/^#[\da-f]{6}$/u)

    expect(JSON.stringify(appearance)).not.toContain('var(')
    expect(appearance.variables.focusBoxShadow).toBe('0 0 0 1px #4f46e5, 0 0 0 4px rgba(79, 70, 229, 0.18)')
    expect(appearance.rules['.Input']).toMatchObject({ border: '1px solid #cdcdd6', color: '#1a1a24' })
    expect(appearance.rules['.Input--invalid']).toEqual({ borderColor: '#bf2e22' })
    expect(appearance.rules['.Input:hover']).toEqual({ borderColor: '#adadb6' })
  })

  it('uses Stripe night as the base for dark themes', () => {
    stubComputedStyles(() => darkTokens)

    expect(toStripeAppearance(resolveLumenPaymentTheme()).theme).toBe('night')
  })
})

describe('observeLumenPaymentTheme', () => {
  it('reports theme changes once and stops after disposal', async () => {
    stubComputedStyles(() => (document.documentElement.dataset.theme === 'dark' ? darkTokens : lightTokens))

    const onChange = vi.fn<(theme: LumenPaymentTheme) => void>()
    const stop = observeLumenPaymentTheme(onChange)

    document.documentElement.dataset.theme = 'light'

    await flushMutations()

    expect(onChange).not.toHaveBeenCalled()

    document.documentElement.dataset.theme = 'dark'

    await flushMutations()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0].colorScheme).toBe('dark')

    stop()

    document.documentElement.dataset.theme = 'light'

    await flushMutations()

    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

test.each(['astro', 'react', 'elements'] as const)('installs the payment theme helper for %s', async target => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-payment-fields-'))

  try {
    const result = await addLumenRegistryItem('hosted-payment-fields', { cwd: directory, target })

    expect(result.files).toContain('src/lumen/hosted-payment-fields.ts')

    const source = await readFile(join(directory, 'src/lumen/hosted-payment-fields.ts'), 'utf8')

    expect(source).toContain('export const toStripeAppearance')
    expect(source).not.toMatch(/from '@stripe\//u)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
