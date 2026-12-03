import { chooseStarterTheme, readStarterTheme, starterThemeChangeEvent } from './theme'

/**
 * Keeps the landing page theme gallery in sync with the header picker. Choosing a card applies that
 * family everywhere; changing the family or color mode in the header updates the gallery.
 */

const gallery = document.querySelector<HTMLFieldSetElement>('[data-starter-theme-gallery]')

const options = gallery ? Array.from(gallery.querySelectorAll<HTMLInputElement>('input[type="radio"]')) : []

const rootSwatches = gallery ? Array.from(gallery.querySelectorAll<HTMLElement>('[data-starter-swatch-root]')) : []

/** The color tokens a swatch paints with. */
const swatchTokens = [
  'canvas',
  'surface',
  'surface-muted',
  'surface-strong',
  'line',
  'ink',
  'ink-soft',
  'ink-muted',
  'brand',
  'brand-solid',
  'brand-soft',
  'accent',
  'success',
  'warning',
  'danger'
] as const

/** Token values by `data-theme` name, such as `santi020k-dark`. */
const rootThemeTokens = new Map<string, ReadonlyMap<string, string>>()

/**
 * Presets such as Paper restyle any element, so their swatches only need `data-lumen-preset`. The
 * santi020k palettes apply to the document root alone, so their swatches copy the values Lumen ships
 * for `:root[data-theme="<name>"]` from the loaded stylesheets instead of duplicating them here.
 */
const readRootThemes = (names: readonly string[]) => {
  const pending = new Map<string, { name: string; tokens: Map<string, string> }>()

  for (const name of names) {
    if (!rootThemeTokens.has(name)) pending.set(`:root[data-theme="${name}"]`, { name, tokens: new Map() })
  }

  if (pending.size === 0) return

  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) {
        for (const selector of rule.selectorText.split(',')) {
          const theme = pending.get(selector.trim())

          if (!theme) continue

          for (const token of swatchTokens) {
            const value = rule.style.getPropertyValue(`--${token}`).trim()

            if (value) theme.tokens.set(token, value)
          }
        }
      } else if (rule instanceof CSSLayerBlockRule) {
        visit(rule.cssRules)
      } else if (rule instanceof CSSMediaRule) {
        if (window.matchMedia(rule.media.mediaText).matches) visit(rule.cssRules)
      } else if (rule instanceof CSSSupportsRule) {
        if (CSS.supports(rule.conditionText)) visit(rule.cssRules)
      } else if (rule instanceof CSSImportRule && rule.styleSheet) {
        visit(rule.styleSheet.cssRules)
      }
    }
  }

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      visit(sheet.cssRules)
    } catch {
      /* Cross-origin stylesheets cannot be read, and Lumen never ships its themes from one. */
    }
  }

  for (const { name, tokens } of pending.values()) rootThemeTokens.set(name, tokens)
}

const paintRootSwatches = (mode: 'dark' | 'light') => {
  const themeName = (swatch: HTMLElement) => `${swatch.dataset.starterSwatchRoot ?? ''}-${mode}`

  readRootThemes(rootSwatches.map(themeName))

  for (const swatch of rootSwatches) {
    for (const [token, value] of rootThemeTokens.get(themeName(swatch)) ?? []) {
      swatch.style.setProperty(`--${token}`, value)
    }
  }
}

const syncGallery = () => {
  const { family, mode } = readStarterTheme()

  for (const option of options) option.checked = option.value === family

  paintRootSwatches(mode)
}

if (gallery) {
  syncGallery()

  gallery.addEventListener('change', event => {
    const { target } = event

    if (target instanceof HTMLInputElement && target.checked) chooseStarterTheme(target.value)
  })

  document.addEventListener(starterThemeChangeEvent, syncGallery)

  // Swatches show each family's typeface. Wait until the gallery is close, so the page loads no unseen fonts.
  const fontObserver = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return

      gallery.dataset.starterFonts = 'ready'

      fontObserver.disconnect()
    },
    { rootMargin: '50% 0px' }
  )

  fontObserver.observe(gallery)
}
