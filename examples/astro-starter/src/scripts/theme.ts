import {
  applyLumenRootTheme,
  commitLumenTheme,
  isLumenDarkTheme,
  isLumenMotionPaused,
  lumenThemeChangeEventName
} from '@santi020k/lumen-core'

import { revealCircle } from '../lib/motion'
import {
  parseStoredStarterPalette,
  readStoredStarterPalette,
  sharedPalette,
  starterPaletteStorageKey,
  themeLink
} from './palette-model'
import {
  defaultStarterTheme,
  findStarterTheme,
  type StarterTheme,
  starterFamilyKey,
  starterModeKey,
  starterThemes
} from './themes'

type Mode = 'dark' | 'light'

/** Fired on `document` after the family or color mode changes. */
export const starterThemeChangeEvent = 'starter:themechange'

export interface StarterThemeChangeDetail {
  family: StarterTheme['value']
  mode: Mode
}

const themeSelect = document.querySelector<HTMLSelectElement>('#starter-theme')

const modeToggle = document.querySelector<HTMLButtonElement>('[data-starter-mode]')

const root = document.documentElement

const currentMode = (): Mode => (isLumenDarkTheme(root.dataset.theme) ? 'dark' : 'light')

const currentTheme = (): StarterTheme => findStarterTheme(root.dataset.starterFamily) ?? defaultStarterTheme

const syncModeToggle = () => {
  if (!modeToggle) return

  const { root: rootTheme } = currentTheme()
  const isDark = currentMode() === 'dark'

  modeToggle.dataset.darkTheme = `${rootTheme}-dark`

  modeToggle.dataset.lightTheme = `${rootTheme}-light`

  modeToggle.setAttribute('aria-pressed', String(isDark))

  modeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`)
}

const syncThemeSelect = (theme: StarterTheme): void => {
  if (!themeSelect) return

  themeSelect.value = theme.value

  // Let Lumen update both the visible value and the selected option.
  themeSelect.dispatchEvent(new Event('change'))
}

// Use the active canvas, including any custom brand, for the browser's address bar.
const syncThemeColor = () => {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim()

  if (meta && canvas) meta.content = `hsl(${canvas})`
}

const syncAppearance = (theme: StarterTheme, mode: Mode) => {
  root.dataset.lumenScheme = mode
  applyLumenRootTheme(root, `${theme.root}-${mode}`)

  for (const preview of document.querySelectorAll<HTMLElement>('[data-starter-theme-root]')) {
    preview.dataset.theme = `${preview.dataset.starterThemeRoot}-${mode}`
  }

  if (theme.preset) root.dataset.lumenPreset = theme.preset
  else delete root.dataset.lumenPreset

  syncThemeColor()
  syncModeToggle()
  if (theme.value === requestedTheme.value) syncThemeSelect(theme)

  document.dispatchEvent(
    new CustomEvent<StarterThemeChangeDetail>(starterThemeChangeEvent, { detail: { family: theme.value, mode } })
  )
}

let themeTransition: ViewTransition | undefined
let themeRevision = 0
let requestedTheme = currentTheme()
let requestedMode = currentMode()

const revealProperties = ['--starter-reveal-x', '--starter-reveal-y', '--starter-reveal-radius'] as const

const clearReveal = (): void => {
  for (const property of revealProperties) root.style.removeProperty(property)
}

/** The circle a mode change grows from, centered on the visible control that asked for it. */
const readReveal = (origin: Element | null | undefined) => {
  if (!origin?.isConnected) return

  return revealCircle(origin.getBoundingClientRect(), {
    height: document.documentElement.clientHeight,
    width: document.documentElement.clientWidth
  })
}

/**
 * Keep rapid selections last-write-wins, including a mode toggle during a family change. A mode change
 * with an `origin` grows the new appearance as a circle from that control.
 */
const changeTheme = (theme: StarterTheme, mode: Mode, origin?: Element | null): void => {
  requestedTheme = theme
  requestedMode = mode

  const revision = ++themeRevision
  const update = (): void => {
    if (revision !== themeRevision) return

    if (theme.value !== currentTheme().value) {
      root.dataset.starterFamily = theme.value

      try {
        localStorage.setItem(starterFamilyKey, theme.value)
      } catch {
        /* The family still applies on this page. */
      }
    }

    // Only a mode choice should override the OS. Its synchronous event also restores the family prefix.
    if (requestedMode === currentMode()) {
      syncAppearance(theme, requestedMode)
    } else {
      commitLumenTheme(root, requestedMode, { storageKey: starterModeKey, system: true })
    }
  }

  themeTransition?.skipTransition()

  if (
    !document.startViewTransition ||
    isLumenMotionPaused(root) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    delete root.dataset.starterThemeTransition
    clearReveal()
    update()

    return
  }

  // A mode change opens from its control as a circle. Entering or leaving Dots resolves through a
  // halftone screen; other changes keep the plain dissolve.
  const reveal = readReveal(origin)
  let style = ''

  if (reveal) style = 'reveal'
  else if (theme.value === 'dots' || currentTheme().value === 'dots') style = 'dots'

  clearReveal()

  if (reveal) {
    root.style.setProperty('--starter-reveal-x', `${reveal.x}px`)
    root.style.setProperty('--starter-reveal-y', `${reveal.y}px`)
    root.style.setProperty('--starter-reveal-radius', `${reveal.radius}px`)
  }

  root.dataset.starterThemeTransition = style
  themeTransition = document.startViewTransition(update)

  themeTransition.finished
    .finally(() => {
      if (revision !== themeRevision) return

      delete root.dataset.starterThemeTransition
      clearReveal()
      themeTransition = undefined
    })
    .catch(() => undefined)
}

/** The active family and mode, for controls outside the header. */
export const readStarterTheme = (): StarterThemeChangeDetail => ({ family: currentTheme().value, mode: currentMode() })

/**
 * Switches between light and dark in the current family, as the header toggle does. The new mode
 * grows from `origin`, or from the header toggle while it is visible.
 */
export const toggleStarterMode = (origin: Element | null = modeToggle) => {
  changeTheme(requestedTheme, requestedMode === 'dark' ? 'light' : 'dark', origin)
}

/** `id` of the `<style>` element that holds the active brand palette. */
export const starterPaletteStyleId = 'starter-palette-style'

/** Fired on `document` after the brand palette changes. Its detail is `null` once the palette is reset. */
export const starterPaletteChangeEvent = 'starter:palettechange'

/** Whether a custom brand palette is applied. */
export const hasStarterPalette = (): boolean => root.hasAttribute('data-lumen-palette')

/** Removes the custom brand palette, so the family's own colors return. */
export const resetStarterPalette = () => {
  document.getElementById(starterPaletteStyleId)?.remove()

  delete root.dataset.lumenPalette

  try {
    localStorage.removeItem(starterPaletteStorageKey)
  } catch {
    /* Resetting the colors does not require persistent storage. */
  }

  document.dispatchEvent(new CustomEvent<null>(starterPaletteChangeEvent, { detail: null }))
}

/** Selects a family from the header, gallery, or command palette, keeping every control in sync. */
export const chooseStarterTheme = (value: string) => {
  const theme = findStarterTheme(value)

  if (!theme) return

  if (theme.value !== requestedTheme.value) changeTheme(theme, requestedMode)
}

/** Cycle from the requested family, even if the previous transition hasn't painted yet. */
export const stepStarterTheme = (direction: -1 | 1) => {
  const index = starterThemes.findIndex(theme => theme.value === requestedTheme.value)
  const next = starterThemes.at((index + direction) % starterThemes.length)

  if (next) chooseStarterTheme(next.value)
}

document.addEventListener(lumenThemeChangeEventName, event => {
  const detail: unknown = event instanceof CustomEvent ? event.detail : null

  if (!detail || typeof detail !== 'object' || !('storageKey' in detail) || detail.storageKey !== starterModeKey) return

  requestedMode = currentMode()
  syncAppearance(currentTheme(), requestedMode)
})

// Shared links preview this page only. Never write a visitor's preferences on arrival.
const preview = root.hasAttribute('data-starter-preview')
let activePalette = preview ? sharedPalette(new URLSearchParams(location.search)) : readStoredStarterPalette()
export const activeStarterPalette = () => activePalette

if (preview && activePalette) {
  const style = document.createElement('style')
  style.id = starterPaletteStyleId
  style.textContent = activePalette.css
  document.head.append(style)
  root.dataset.lumenPalette = 'starter'
}

const share = document.querySelector<HTMLButtonElement>('[data-starter-share]')
const syncShare = () => {
  if (!share) return
  const { family, mode } = readStarterTheme()
  share.dataset.copyValue = themeLink(new URL(location.href), family, mode, activePalette)
  share.hidden = false
}
document.addEventListener(starterThemeChangeEvent, syncShare)
document.addEventListener(starterPaletteChangeEvent, event => {
  delete root.dataset.starterPreview
  activePalette = parseStoredStarterPalette(event instanceof CustomEvent ? event.detail : null)
  syncThemeColor()
  syncShare()
})
syncAppearance(currentTheme(), requestedMode)

themeSelect?.addEventListener('change', () => {
  const theme = findStarterTheme(themeSelect.value)

  if (theme && theme.value !== requestedTheme.value) changeTheme(theme, requestedMode)
})

modeToggle?.addEventListener('click', () => {
  toggleStarterMode(modeToggle)
})

/** Decorate Lumen's enhanced options without changing their labels or typeahead text. */
const decorateThemeOptions = (): void => {
  for (const option of document.querySelectorAll<HTMLElement>('#starter-theme-listbox [data-ui-select-option]')) {
    const theme = findStarterTheme(option.dataset.value)

    if (!theme || option.querySelector('.starter-theme-preview')) continue

    option.setAttribute('aria-label', theme.label)
    option.setAttribute('aria-description', theme.description)
    option.dataset.description = theme.description

    const preview = document.createElement('span')

    preview.className = 'starter-theme-preview'
    preview.setAttribute('aria-hidden', 'true')
    preview.dataset.lumenPalette = 'none'
    preview.dataset.lumenPreset = theme.preset ?? 'default'
    if (theme.root !== 'lumen') {
      preview.dataset.theme = `${theme.root}-${currentMode()}`
      preview.dataset.starterThemeRoot = theme.root
    }
    option.append(preview)
  }
}

// Lumen may enhance after this module runs; decorate the current options on interaction, not a timer.
const picker = themeSelect?.closest('[data-ui-select]')

picker?.addEventListener('focusin', decorateThemeOptions, { capture: true })
picker?.addEventListener('pointerdown', decorateThemeOptions, { capture: true })
