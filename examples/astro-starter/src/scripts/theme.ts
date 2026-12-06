import { defaultStarterTheme, findStarterTheme, type StarterTheme } from './themes'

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

const currentMode = (): Mode => (root.dataset.lumenScheme === 'dark' ? 'dark' : 'light')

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

const applyTheme = (theme: StarterTheme, mode: Mode) => {
  root.dataset.starterFamily = theme.value

  root.dataset.lumenScheme = mode

  root.dataset.theme = `${theme.root}-${mode}`

  if (theme.preset) root.dataset.lumenPreset = theme.preset
  else delete root.dataset.lumenPreset

  root.classList.toggle('dark', mode === 'dark')

  syncModeToggle()

  try {
    localStorage.setItem('lumen-starter-family', theme.value)

    localStorage.setItem('lumen-starter-mode', mode)
  } catch {
    /* Applying a theme does not require persistent storage. */
  }

  document.dispatchEvent(
    new CustomEvent<StarterThemeChangeDetail>(starterThemeChangeEvent, { detail: { family: theme.value, mode } })
  )
}

/** The active family and mode, for controls outside the header. */
export const readStarterTheme = (): StarterThemeChangeDetail => ({ family: currentTheme().value, mode: currentMode() })

/** Switches between light and dark in the current family, as the header toggle does. */
export const toggleStarterMode = () => {
  applyTheme(currentTheme(), currentMode() === 'dark' ? 'light' : 'dark')
}

/**
 * Saved brand palette: JSON `{ "css": string, "brand": string, "accent"?: string }`. The layout's
 * before-paint script applies it; keep the key and style id there in step with these.
 */
export const starterPaletteStorageKey = 'lumen-starter-palette'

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

/**
 * Selects a family from anywhere on the page. The header picker stays the single source of truth: it
 * hears the change, applies the family, and saves it.
 */
export const chooseStarterTheme = (value: string) => {
  const theme = findStarterTheme(value)

  if (!theme) return

  if (!themeSelect) {
    applyTheme(theme, currentMode())

    return
  }

  themeSelect.value = theme.value

  themeSelect.dispatchEvent(new Event('change'))
}

if (themeSelect) {
  themeSelect.value = currentTheme().value

  // The enhanced picker reads the native value when it hears `change`.
  themeSelect.dispatchEvent(new Event('change'))
}

syncModeToggle()

themeSelect?.addEventListener('change', () => {
  const theme = findStarterTheme(themeSelect.value)

  if (theme && theme.value !== root.dataset.starterFamily) applyTheme(theme, currentMode())
})

modeToggle?.addEventListener('click', toggleStarterMode)
