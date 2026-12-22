/**
 * The theme toggle contract every web adapter shares: one storage key, one change event, and the
 * same rules for which theme is dark, which theme a toggle switches to, and when the page is
 * written. The document root is the source of truth, so toggles from different adapters on one
 * page stay in step.
 */

/** The localStorage key a toggle remembers the visitor's choice under unless it names its own. */
export const lumenThemeStorageKey = 'lumen-theme'

// The inline script and adapter bundles share this symbol without adding an HTML attribute.
export const themeScriptMarker = 'lumen.theme-script.storage-key'
const scriptKey = Symbol.for(themeScriptMarker)

/** Dispatched from the toggle that changed the theme, or from the root; it bubbles out of shadow roots to `window`. */
export const lumenThemeChangeEventName = 'ui:theme-change'

export interface LumenThemeToggleOptions {
  /** Theme a toggle switches to from a light theme. Defaults to `dark`. */
  darkTheme?: string | undefined
  /** Theme a toggle switches to from a dark theme. Defaults to `light`. */
  lightTheme?: string | undefined
  /** localStorage key for the visitor's choice. Defaults to `lumen-theme`. */
  storageKey?: string | undefined
  /**
   * Choosing the theme that matches the system preference forgets the saved choice, so the page
   * follows the system again. `ThemeScript` keeps it in step while nothing is saved.
   */
  system?: boolean | undefined
}

export interface ResolvedLumenThemeToggleOptions {
  darkTheme: string
  lightTheme: string
  storageKey: string
  system: boolean
}

export interface LumenThemeChangeDetail {
  /** True when the page now follows the system preference instead of a saved choice. */
  followsSystem?: boolean | undefined
  /** The theme the root declared before the change, if any. */
  previousTheme?: string | undefined
  storageKey: string
  theme: string
}

export type LumenThemeChangeEvent = CustomEvent<LumenThemeChangeDetail>

export const resolveLumenThemeToggleOptions = (
  options: LumenThemeToggleOptions = {}
): ResolvedLumenThemeToggleOptions => ({
  darkTheme: options.darkTheme || 'dark',
  lightTheme: options.lightTheme || 'light',
  storageKey: options.storageKey || lumenThemeStorageKey,
  system: options.system === true
})

/** The theme the system preference asks for, or `undefined` where it can't be read. */
export const resolveLumenSystemTheme = (
  options: Pick<LumenThemeToggleOptions, 'darkTheme' | 'lightTheme'> = {}
): string | undefined => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined

  const { darkTheme, lightTheme } = resolveLumenThemeToggleOptions(options)

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? darkTheme : lightTheme
}

/**
 * Whether a theme is dark, using the rule Lumen's CSS uses: `dark`, any theme ending in `-dark`, or
 * the toggle's own dark theme.
 */
export const isLumenDarkTheme = (theme: string | undefined, darkTheme = 'dark'): boolean =>
  theme !== undefined && theme !== '' && (theme === darkTheme || theme === 'dark' || theme.endsWith('-dark'))

/** The theme the root declares: its `data-theme`, else the dark theme for a `dark` class, else none. */
export const readLumenRootTheme = (root: HTMLElement, darkTheme = 'dark'): string | undefined =>
  root.dataset.theme || (root.classList.contains('dark') ? darkTheme : undefined)

/** The theme a toggle switches to: the light theme from any dark theme, otherwise the dark theme. */
export const resolveLumenNextTheme = (
  currentTheme: string | undefined,
  options: Pick<ResolvedLumenThemeToggleOptions, 'darkTheme' | 'lightTheme'>
): string => (isLumenDarkTheme(currentTheme, options.darkTheme) ? options.lightTheme : options.darkTheme)

/** The stored choice, or `undefined` when there is none or storage is unavailable. */
export const readLumenStoredTheme = (storageKey: string = lumenThemeStorageKey): string | undefined => {
  try {
    return localStorage.getItem(storageKey) || undefined
  } catch {
    // Storage is missing on the server and can be blocked in privacy modes; the root still has the theme.
    return undefined
  }
}

/** Sets `data-theme` and keeps the `dark` class in step with it. */
export const applyLumenRootTheme = (root: HTMLElement, theme: string, darkTheme = 'dark'): void => {
  root.dataset.theme = theme

  root.classList.toggle('dark', isLumenDarkTheme(theme, darkTheme))
}

/**
 * Puts a choice saved by an earlier toggle back on the root. It never writes a default, so a theme
 * the page set is left alone when nothing was saved. Returns the restored theme.
 */
export const restoreLumenStoredTheme = (
  root: HTMLElement,
  options: LumenThemeToggleOptions = {}
): string | undefined => {
  const { darkTheme, storageKey } = resolveLumenThemeToggleOptions(options)

  // ThemeScript already resolved aliases and rejected unknown values before first paint. A
  // toggle mounting later must not put the raw stored value back, even when storage is read-only.
  if (root.dataset.theme && scriptKey in root && root[scriptKey] === storageKey) return undefined

  const storedTheme = readLumenStoredTheme(storageKey)

  if (!storedTheme || storedTheme === root.dataset.theme) return undefined

  applyLumenRootTheme(root, storedTheme, darkTheme)

  return storedTheme
}

export interface CommitLumenThemeOptions extends LumenThemeToggleOptions {
  /** Where `ui:theme-change` starts; it bubbles from there. Defaults to the root. */
  source?: EventTarget | undefined
}

/**
 * Applies a theme the visitor picked: updates the root, saves the choice, and dispatches
 * `ui:theme-change`. With `system`, a theme that matches the system preference removes the saved
 * choice instead. Does nothing and returns `undefined` when the root already has that theme.
 */
export const commitLumenTheme = (
  root: HTMLElement,
  theme: string,
  options: CommitLumenThemeOptions = {}
): LumenThemeChangeDetail | undefined => {
  if (root.dataset.theme === theme) return undefined

  const { darkTheme, lightTheme, storageKey, system } = resolveLumenThemeToggleOptions(options)
  const previousTheme = readLumenRootTheme(root, darkTheme)
  const followsSystem = system && theme === resolveLumenSystemTheme({ darkTheme, lightTheme })

  applyLumenRootTheme(root, theme, darkTheme)

  try {
    if (followsSystem) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, theme)
  } catch {
    // Storage can be unavailable in privacy modes; switching the theme still works.
  }

  // Only a change that returns to the system preference carries the flag.
  const detail: LumenThemeChangeDetail = followsSystem
    ? { followsSystem, previousTheme, storageKey, theme }
    : { previousTheme, storageKey, theme }
  const source = options.source ?? root

  source.dispatchEvent(new CustomEvent(lumenThemeChangeEventName, { bubbles: true, composed: true, detail }))

  return detail
}

/** Calls `onChange` whenever the root's `data-theme` or `class` changes. Returns a stop function. */
export const observeLumenRootTheme = (root: HTMLElement, onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange)

  observer.observe(root, { attributeFilter: ['class', 'data-theme'], attributes: true })

  return () => {
    observer.disconnect()
  }
}
