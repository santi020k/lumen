import {
  auditLumenPalette,
  createLumenPalette,
  exportLumenPaletteCss,
  getContrastRatio,
  hslTokenToHexColor,
  type LumenPalette,
  type LumenPaletteSeeds,
  lumenPaletteStarters,
  lumenPaletteToThemePack,
  lumenSemanticColorTokenNames,
  serializeLumenThemePack
} from '@santi020k/lumen-core'

import {
  hasStarterPalette,
  readStarterTheme,
  resetStarterPalette,
  starterPaletteChangeEvent,
  starterPaletteStorageKey,
  starterPaletteStyleId,
  starterThemeChangeEvent
} from './theme'
import { findStarterTheme } from './themes'

/**
 * "Bring your brand" on the landing page: preview a palette from one brand color and apply it on top of any
 * theme family. `theme.ts` owns the storage key, style id, change event, and reset; the layout re-applies the
 * saved palette before paint, so every template opens in the visitor's colors.
 */

/** `data-lumen-palette` value on `<html>`, and the palette name in the applied CSS. */
const starterPaletteName = 'starter'

/** The saved palette and detail of `starterPaletteChangeEvent`. A reset sends `null`. */
export interface StoredStarterPalette {
  /** Unlayered output of `exportLumenPaletteCss('starter', palette)`. */
  css: string
  /** Brand seed as lowercase `#rrggbb`. */
  brand: string
  /** Accent seed as lowercase `#rrggbb`. Absent when the accent derives from the brand. */
  accent?: string
  /** Blend the brand into the custom accent. Older saved palettes use a solid fill. */
  gradient?: boolean
}

/** Palette name in the copied CSS, for use in your own project. */
const copyPaletteName = 'brand'
const customNote = 'Your own color. Neutrals take a light tint of its hue.'
const maxCssLength = 16_384
const hexPattern = /^#[\da-f]{6}$/u
const looseHexPattern = /^#?(?:[\da-f]{3}|[\da-f]{6})$/iu

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isHex = (value: unknown): value is string => typeof value === 'string' && hexPattern.test(value)

/** Validates an untrusted saved palette. Returns `null` for anything that does not match the contract. */
const parseStoredStarterPalette = (value: unknown): StoredStarterPalette | null => {
  if (!isRecord(value)) return null

  const { css, brand, accent, gradient = false } = value

  if (typeof css !== 'string' || css.trim() === '' || css.length > maxCssLength || !isHex(brand)) return null

  if (typeof gradient !== 'boolean') return null

  if (accent === undefined) return gradient ? null : { css, brand }

  return isHex(accent) ? { css, brand, accent, gradient } : null
}

const readStoredStarterPalette = (): StoredStarterPalette | null => {
  try {
    const saved = localStorage.getItem(starterPaletteStorageKey)

    if (!saved) return null

    const parsed: unknown = JSON.parse(saved)

    return parseStoredStarterPalette(parsed)
  } catch {
    return null
  }
}

const appliedStyle = (): HTMLStyleElement | null => {
  const style = document.getElementById(starterPaletteStyleId)

  return style instanceof HTMLStyleElement ? style : null
}

/**
 * Applies a palette to every template, saves it for the next visit, and announces the change. `resetStarterPalette`
 * in `theme.ts` undoes it.
 */
const applyStarterPalette = (palette: StoredStarterPalette) => {
  const style = appliedStyle() ?? document.createElement('style')

  style.id = starterPaletteStyleId

  style.textContent = palette.css

  if (!style.isConnected) document.head.append(style)

  document.documentElement.dataset.lumenPalette = starterPaletteName

  try {
    localStorage.setItem(starterPaletteStorageKey, JSON.stringify(palette))
  } catch {
    /* The palette still applies to this page when storage is unavailable. */
  }

  document.dispatchEvent(new CustomEvent<StoredStarterPalette>(starterPaletteChangeEvent, { detail: palette }))
}

type ColorRole = 'accent' | 'brand'

type PaletteStarter = (typeof lumenPaletteStarters)[keyof typeof lumenPaletteStarters]

interface Draft {
  brand: string
  /** `null` derives the accent from the brand. */
  accent: string | null
  gradient: boolean
  /** Starting point whose full seeds (neutrals, action style) apply until a color is edited. */
  starter: string | null
}

const starterEntries: readonly [string, PaletteStarter][] = Object.entries(lumenPaletteStarters)

const toHex = (channels: string) => hslTokenToHexColor(channels).toLowerCase()

const findStarter = (name: string | null | undefined) => starterEntries.find(([key]) => key === name)?.[1]

const starterDraft = (name: string | undefined, gradient = false): Draft | null => {
  const starter = findStarter(name)

  if (!starter || name === undefined) return null

  const { seeds } = starter
  const accent = 'accent' in seeds ? toHex(seeds.accent) : null

  return { brand: toHex(seeds.brand), accent, gradient: gradient && accent !== null, starter: name }
}

/** A saved palette made from a starting point reopens as that starting point. */
const storedDraft = ({ brand, accent: storedAccent, gradient = false }: StoredStarterPalette): Draft => {
  const accent = storedAccent ?? null

  const match = starterEntries.find(([name]) => {
    const draft = starterDraft(name)

    return draft?.brand === brand && draft.accent === accent
  })

  return { brand, accent, gradient, starter: match?.[0] ?? null }
}

const draftSeeds = ({ brand, accent, gradient, starter }: Draft): LumenPaletteSeeds => {
  const seeds = findStarter(starter)?.seeds ?? (accent ? { brand, accent } : { brand })

  return gradient && accent ? { ...seeds, brandGradient: { to: accent } } : seeds
}

const createPalette = (draft: Draft): LumenPalette | null => {
  try {
    return createLumenPalette(draftSeeds(draft))
  } catch {
    return null
  }
}

const storedPalette = ({ brand, accent, gradient }: Draft, css: string): StoredStarterPalette =>
  accent ? { css, brand, accent, gradient } : { css, brand }

/** Accepts `#rgb`, `#rrggbb`, or either without `#`, and returns lowercase `#rrggbb`. */
const normalizeHex = (value: string): string | null => {
  const text = value.trim()

  if (!looseHexPattern.test(text)) return null

  const digits = (text.startsWith('#') ? text.slice(1) : text).toLowerCase()

  if (digits.length === 6) return `#${digits}`

  return `#${Array.from(digits, digit => `${digit}${digit}`).join('')}`
}

/** Rounds down, so a ratio just under a threshold never reads as passing it. */
const formatRatio = (ratio: number) => `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`

const isColorRole = (value: string | undefined): value is ColorRole => value === 'brand' || value === 'accent'

/** Wires the landing page section once. */
export const initBrandPalette = (root: HTMLElement) => {
  if (root.dataset.starterPaletteReady === 'true') return

  root.dataset.starterPaletteReady = 'true'

  const ui = root.querySelector<HTMLElement>('[data-starter-palette-ui]')
  const fallback = root.querySelector<HTMLElement>('[data-starter-palette-fallback]')
  const starterButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-starter-palette-starter]'))
  const starterNote = root.querySelector<HTMLElement>('[data-starter-palette-starter-note]')
  const accentToggle = root.querySelector<HTMLInputElement>('[data-starter-palette-accent-toggle]')
  const gradientToggle = root.querySelector<HTMLInputElement>('[data-starter-palette-gradient-toggle]')
  const resetButton = root.querySelector<HTMLButtonElement>('[data-starter-palette-reset]')
  const copyButton = root.querySelector<HTMLButtonElement>('[data-starter-palette-copy]')
  const copyPackButton = root.querySelector<HTMLButtonElement>('[data-starter-palette-copy-pack]')
  const status = root.querySelector<HTMLElement>('[data-starter-palette-status]')
  const audit = root.querySelector<HTMLElement>('[data-starter-palette-audit]')
  const auditText = root.querySelector<HTMLElement>('[data-starter-palette-audit-text]')
  const familyNote = root.querySelector<HTMLElement>('[data-starter-palette-family]')
  const panes = Array.from(root.querySelectorAll<HTMLElement>('[data-starter-palette-pane]'))

  const colorInput = (role: ColorRole) =>
    root.querySelector<HTMLInputElement>(`input[data-starter-palette-color="${role}"]`)

  const hexInput = (role: ColorRole) =>
    root.querySelector<HTMLInputElement>(`input[data-starter-palette-hex="${role}"]`)

  const stored = readStoredStarterPalette()

  let draft: Draft = (stored ? storedDraft(stored) : starterDraft(root.dataset.starterPaletteDefault)) ?? {
    brand: normalizeHex(colorInput('brand')?.value ?? '') ?? '#9c4a1a',
    accent: null,
    gradient: false,
    starter: null
  }

  /** The palette the controls describe, and the CSS it would apply. */
  let palette = createPalette(draft)
  let draftCss = ''

  const setText = (element: HTMLElement | null, text: string) => {
    if (element && element.textContent !== text) element.textContent = text
  }

  const colorValue = (role: ColorRole) => {
    if (role === 'brand') return draft.brand

    return draft.accent ?? (palette ? toHex(palette.light.accent) : draft.brand)
  }

  /** Puts the color in use back into a hex field, as after an incomplete entry. */
  const restoreHex = (role: ColorRole) => {
    const field = hexInput(role)

    if (!field) return

    field.value = colorValue(role)

    field.removeAttribute('aria-invalid')
  }

  const syncControls = () => {
    for (const button of starterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.starterPaletteStarter === draft.starter))
    }

    setText(starterNote, findStarter(draft.starter)?.description ?? customNote)

    for (const role of ['brand', 'accent'] as const) {
      const color = colorInput(role)

      if (color && color.value !== colorValue(role)) color.value = colorValue(role)

      // A hex field keeps what the visitor is typing until they leave it.
      if (hexInput(role) !== document.activeElement) restoreHex(role)
    }

    if (accentToggle) accentToggle.checked = draft.accent !== null

    if (gradientToggle) gradientToggle.checked = draft.gradient

    for (const control of [colorInput('accent'), hexInput('accent'), gradientToggle]) {
      if (control) control.disabled = draft.accent === null
    }
  }

  const paintPreview = (colors: LumenPalette) => {
    for (const pane of panes) {
      const mode = pane.dataset.starterPalettePane === 'dark' ? 'dark' : 'light'
      const scheme = colors[mode]
      const gradient = colors.gradient?.[mode]
      const fill = gradient
        ? `linear-gradient(${gradient.angle}deg, ${gradient.stops.map(stop => `hsl(${stop})`).join(', ')})`
        : 'initial'

      for (const token of lumenSemanticColorTokenNames) pane.style.setProperty(`--${token}`, scheme[token])

      pane.style.setProperty('--ui-on-danger', scheme['on-danger'])
      pane.style.setProperty('--ui-brand-fill', fill)
    }
  }

  const syncAudit = (colors: LumenPalette) => {
    const result = auditLumenPalette(colors)
    const findings = result.light.findings.length + result.dark.findings.length
    const light = formatRatio(getContrastRatio(colors.light['on-brand'], colors.light['brand-solid']))
    const dark = formatRatio(getContrastRatio(colors.dark['on-brand'], colors.dark['brand-solid']))
    const checks = findings === 1 ? 'check falls' : 'checks fall'
    const pass = colors.gradient
      ? 'Text and button labels meet WCAG AA in both modes, including across the sampled gradient.'
      : `Text meets WCAG AA in both modes. Button contrast is ${light} in light mode and ${dark} in dark mode.`

    if (audit) audit.dataset.starterPaletteAudit = findings === 0 ? 'pass' : 'findings'

    setText(
      auditText,
      findings === 0 ? pass : `${findings} contrast ${checks} below WCAG AA. Try a deeper brand color.`
    )
  }

  const syncFamily = () => {
    const family = findStarterTheme(readStarterTheme().family)

    setText(familyNote, family ? `Shown with the ${family.label} family's type and shape.` : '')
  }

  const syncStatus = () => {
    const applied = hasStarterPalette()

    resetButton?.setAttribute('aria-disabled', String(!applied))

    if (!applied) setText(status, 'Preview only. Apply it to recolor every template.')
    else if (appliedStyle()?.textContent === draftCss) setText(status, 'Applied to every template in this browser.')
    else setText(status, 'Your edits are not applied yet. Apply them to update every template.')
  }

  const render = () => {
    palette = createPalette(draft)

    if (!palette) return

    draftCss = exportLumenPaletteCss(starterPaletteName, palette)

    syncControls()

    paintPreview(palette)

    syncAudit(palette)

    syncStatus()

    if (copyButton) copyButton.dataset.copyValue = exportLumenPaletteCss(copyPaletteName, palette)

    if (copyPackButton) {
      copyPackButton.dataset.copyValue = serializeLumenThemePack(lumenPaletteToThemePack(copyPaletteName, palette))
    }
  }

  /** Editing a color leaves the starting point and keeps only the brand and accent seeds. */
  const editColor = (role: ColorRole, value: string) => {
    const hex = normalizeHex(value)

    if (!hex) return false

    draft = role === 'brand' ? { ...draft, brand: hex, starter: null } : { ...draft, accent: hex, starter: null }

    render()

    return true
  }

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    const starterButton = target?.closest<HTMLButtonElement>('[data-starter-palette-starter]')

    if (starterButton) {
      draft = starterDraft(starterButton.dataset.starterPaletteStarter, draft.gradient) ?? draft

      render()
    } else if (target?.closest('[data-starter-palette-apply]')) {
      if (palette) applyStarterPalette(storedPalette(draft, draftCss))
    } else if (target?.closest('[data-starter-palette-reset]') && hasStarterPalette()) {
      resetStarterPalette()
    }
  })

  root.addEventListener('input', event => {
    const { target } = event

    if (!(target instanceof HTMLInputElement)) return

    const colorRole = target.dataset.starterPaletteColor
    const hexRole = target.dataset.starterPaletteHex

    if (isColorRole(colorRole)) editColor(colorRole, target.value)
    else if (isColorRole(hexRole)) target.setAttribute('aria-invalid', String(!editColor(hexRole, target.value)))
  })

  root.addEventListener('change', event => {
    const { target } = event

    if (!(target instanceof HTMLInputElement)) return

    if (target === accentToggle) {
      draft = { ...draft, accent: target.checked ? colorValue('accent') : null, gradient: false, starter: null }

      render()
    } else if (target === gradientToggle && draft.accent !== null) {
      draft = { ...draft, gradient: target.checked }

      render()
    }
  })

  // Leaving a hex field shows the color in use, so an incomplete entry never lingers.
  root.addEventListener('focusout', event => {
    const role = event.target instanceof HTMLInputElement ? event.target.dataset.starterPaletteHex : undefined

    if (isColorRole(role)) restoreHex(role)
  })

  // The command menu can reset the palette from any page, and an apply elsewhere carries new colors.
  document.addEventListener(starterPaletteChangeEvent, event => {
    const detail: unknown = event instanceof CustomEvent ? event.detail : null
    const current = parseStoredStarterPalette(detail)

    if (current && current.css !== draftCss) {
      draft = storedDraft(current)
      render()
    } else syncStatus()
  })

  document.addEventListener(starterThemeChangeEvent, syncFamily)

  render()

  syncFamily()

  if (fallback) fallback.hidden = true

  if (ui) ui.hidden = false
}
