import {
  createLumenPalette,
  exportLumenPaletteCss,
  hslTokenToHexColor,
  type LumenPalette,
  type LumenPaletteSeeds,
  lumenPaletteStarters
} from '@santi020k/lumen-core'

/** `data-lumen-palette` value on `<html>`, and the palette name in the applied CSS. */
export const starterPaletteName = 'starter'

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

const maxCssLength = 16_384
const hexPattern = /^#[\da-f]{6}$/u
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isHex = (value: unknown): value is string => typeof value === 'string' && hexPattern.test(value)

/** Validates an untrusted saved palette. Returns `null` for anything that does not match the contract. */
export const parseStoredStarterPalette = (value: unknown): StoredStarterPalette | null => {
  if (!isRecord(value)) return null

  const { css, brand, accent, gradient = false } = value

  if (typeof css !== 'string' || css.trim() === '' || css.length > maxCssLength || !isHex(brand)) return null

  if (typeof gradient !== 'boolean') return null

  if (accent === undefined) return gradient ? null : { css, brand }

  return isHex(accent) ? { css, brand, accent, gradient } : null
}

export const readStoredStarterPalette = (): StoredStarterPalette | null => {
  try {
    const saved = localStorage.getItem(starterPaletteStorageKey)

    if (!saved) return null

    const parsed: unknown = JSON.parse(saved)

    return parseStoredStarterPalette(parsed)
  } catch {
    return null
  }
}

type PaletteStarter = (typeof lumenPaletteStarters)[keyof typeof lumenPaletteStarters]

export interface Draft {
  brand: string
  /** `null` derives the accent from the brand. */
  accent: string | null
  gradient: boolean
  /** Starting point whose full seeds (neutrals, action style) apply until a color is edited. */
  starter: string | null
}

const starterEntries: readonly [string, PaletteStarter][] = Object.entries(lumenPaletteStarters)

export const toHex = (channels: string) => hslTokenToHexColor(channels).toLowerCase()

export const findStarter = (name: string | null | undefined) => starterEntries.find(([key]) => key === name)?.[1]

export const starterDraft = (name: string | undefined, gradient = false): Draft | null => {
  const starter = findStarter(name)

  if (!starter || name === undefined) return null

  const { seeds } = starter
  const accent = 'accent' in seeds ? toHex(seeds.accent) : null

  return { brand: toHex(seeds.brand), accent, gradient: gradient && accent !== null, starter: name }
}

/** A saved palette made from a starting point reopens as that starting point. */
export const storedDraft = ({
  brand,
  accent: storedAccent,
  gradient = false
}: Omit<StoredStarterPalette, 'css'>): Draft => {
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

export const createPalette = (draft: Draft): LumenPalette | null => {
  try {
    return createLumenPalette(draftSeeds(draft))
  } catch {
    return null
  }
}

export const storedPalette = ({ brand, accent, gradient }: Draft, css: string): StoredStarterPalette =>
  accent ? { css, brand, accent, gradient } : { css, brand }

export const starterPaletteStorageKey = 'lumen-starter-palette'

/** Only accept color seeds. The browser generates all CSS locally. */
export const sharedPalette = (params: URLSearchParams): StoredStarterPalette | null => {
  const brand = params.get('brand')
  const accent = params.get('accent')
  if (!isHex(brand) || (accent !== null && !isHex(accent))) return null
  const gradient = accent !== null && params.get('gradient') === '1'
  const draft = storedDraft(accent ? { brand, accent, gradient } : { brand })
  const palette = createPalette(draft)
  return palette ? storedPalette(draft, exportLumenPaletteCss(starterPaletteName, palette)) : null
}

export const themeLink = (location: URL, family: string, mode: string, palette: StoredStarterPalette | null) => {
  const url = new URL(location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('theme', family)
  url.searchParams.set('mode', mode)
  if (palette) {
    url.searchParams.set('brand', palette.brand)
    if (palette.accent) {
      url.searchParams.set('accent', palette.accent)
      if (palette.gradient) url.searchParams.set('gradient', '1')
    }
  }
  return url.href
}
