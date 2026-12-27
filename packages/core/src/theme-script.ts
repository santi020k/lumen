/**
 * An inline script for the document head that puts the visitor's theme on the root before first
 * paint, so a page never flashes the wrong theme. It follows the theme toggle contract: the same
 * storage key, `data-theme` plus the `dark` class, and the same rule for which theme is dark.
 */
import { lumenThemeStorageKey, themeScriptMarker } from './theme-toggle.js'

/** The colors the `theme-color` meta tag takes in each mode. */
export interface LumenThemeScriptColors {
  dark: string
  light: string
}

export interface LumenThemeScriptOptions {
  /**
   * Values an earlier version of the site saved, mapped to the themes that replace them, such as
   * `{ 'site-dark': 'dark' }`.
   */
  aliases?: Readonly<Record<string, string>> | undefined
  /** Theme for dark mode. Defaults to `dark`. */
  darkTheme?: string | undefined
  /**
   * Theme to use when the visitor hasn't chosen one. `system` follows `prefers-color-scheme` and
   * keeps following it until the visitor picks a theme. Defaults to `system`.
   */
  defaultTheme?: string | undefined
  /** Theme for light mode. Defaults to `light`. */
  lightTheme?: string | undefined
  /**
   * localStorage key of the site's `MotionToggle`, usually `lumen-motion`. The script then pauses motion
   * before first paint on every page for a visitor who paused it, even where no toggle is shown.
   */
  motionStorageKey?: string | undefined
  /** localStorage key, matching the `ThemeToggle` on the page. Defaults to `lumen-theme`. */
  storageKey?: string | undefined
  /** Keeps a `theme-color` meta tag in step with the root's mode. */
  themeColor?: LumenThemeScriptColors | undefined
  /** Stored themes to accept besides the light and dark themes. Any other stored value is ignored. */
  themes?: readonly string[] | undefined
}

interface SerializedThemeScriptOptions {
  /** Aliases. */
  a: Record<string, string>
  /** Theme-color values, or 0 when the script leaves the meta tag alone. */
  c: LumenThemeScriptColors | 0
  /** Dark theme. */
  d: string
  /** Default theme. */
  f: string
  /** Storage key. */
  k: string
  /** Light theme. */
  l: string
  /** Motion storage key, or 0 when the script leaves motion alone. */
  n: string | 0
  /** Accepted stored themes. */
  t: string[]
}

const toText = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback

const toAliases = (aliases: LumenThemeScriptOptions['aliases']): Record<string, string> => {
  const result: Record<string, string> = {}

  if (!aliases || typeof aliases !== 'object') return result

  for (const [from, to] of Object.entries(aliases)) {
    if (from !== '' && typeof to === 'string' && to.trim() !== '') result[from] = to.trim()
  }

  return result
}

const toColors = (colors: LumenThemeScriptOptions['themeColor']): LumenThemeScriptColors | 0 => {
  if (!colors || typeof colors !== 'object') return 0

  const light = toText(colors.light, '')
  const dark = toText(colors.dark, '')

  return light && dark ? { dark, light } : 0
}

/** Resolves the options the script embeds, with every default applied and unusable values dropped. */
const serializeOptions = (options: LumenThemeScriptOptions): SerializedThemeScriptOptions => {
  const lightTheme = toText(options.lightTheme, 'light')
  const darkTheme = toText(options.darkTheme, 'dark')
  const aliases = toAliases(options.aliases)
  const extraThemes = Array.isArray(options.themes)
    ? options.themes.filter((theme): theme is string => typeof theme === 'string' && theme.trim() !== '')
    : []

  return {
    a: aliases,
    c: toColors(options.themeColor),
    d: darkTheme,
    f: toText(options.defaultTheme, 'system'),
    k: toText(options.storageKey, lumenThemeStorageKey),
    l: lightTheme,
    n: toText(options.motionStorageKey, '') || 0,
    // An alias always leads somewhere the script accepts.
    t: [...new Set([lightTheme, darkTheme, ...extraThemes.map(theme => theme.trim()), ...Object.values(aliases)])]
  }
}

/**
 * JSON that stays inert inside an inline `<script>`: `<` can't close the element and the line
 * separators that older engines reject in string literals are escaped.
 */
const toInlineJson = (value: unknown): string =>
  JSON.stringify(value)
    .replaceAll('<', String.raw`\u003c`)
    .replaceAll('\u2028', String.raw`\u2028`)
    .replaceAll('\u2029', String.raw`\u2029`)

// The body runs before any bundle loads, so it is plain ES2015 that depends on nothing else. `o` holds
// the serialized options.
const themeScriptBody = [
  // The root, the system query, and a choice made on this page, kept for when storage is blocked.
  'var r=document.documentElement,q=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,m=null;',
  // The saved theme. An alias is rewritten to its replacement, and any other unknown value ignored.
  'function s(){var v=null;try{v=localStorage.getItem(o.k)}catch(e){}',
  'if(v!==null&&Object.prototype.hasOwnProperty.call(o.a,v)){v=o.a[v];try{localStorage.setItem(o.k,v)}catch(e){}}',
  'return v!==null&&o.t.indexOf(v)>-1?v:null}',
  'function k(t){return t===o.d||t==="dark"||t.slice(-5)==="-dark"}',
  // A failed write leaves a page-local override. An empty override restores system following
  // when removing the previous stored theme failed.
  'function v(){return m===null?s():m}',
  'function p(){var t=v();if(t)return t;if(o.f!=="system")return o.f;return q&&q.matches?o.d:o.l}',
  'function w(e,t){e.setAttribute("data-theme",t);e.classList.toggle("dark",k(t))}',
  // The theme-color meta tag without a media query follows the root's mode.
  'function c(){if(!o.c)return;var h=document.head,n=h&&h.querySelector(\'meta[name="theme-color"]:not([media])\');',
  'if(!h)return;if(!n){n=document.createElement("meta");n.name="theme-color";h.appendChild(n)}',
  'var t=k(r.getAttribute("data-theme")||"")||r.classList.contains("dark")?o.c.dark:o.c.light;',
  'if(n.content!==t)n.content=t}',
  // A saved motion pause, written the way MotionToggle writes it so resuming finds the page's intensity.
  'function z(e){if(!o.n)return;try{if(localStorage.getItem(o.n)!=="paused")return}catch(x){return}',
  'var i=e.getAttribute("data-ui-motion");if(i==="reduce")return;',
  'e.setAttribute("data-ui-motion-previous",i||"");e.setAttribute("data-ui-motion","reduce")}',
  'function a(){w(r,p());z(r);c()}',
  'a();',
  `r[Symbol.for(${toInlineJson(themeScriptMarker)})]=o.k;`,
  'if(o.c&&window.MutationObserver)',
  'new MutationObserver(c).observe(r,{attributes:true,attributeFilter:["class","data-theme"]});',
  // Toggles announce each choice; one that returns to the system preference clears it.
  'document.addEventListener("ui:theme-change",function(e){var d=e.detail;',
  'if(d&&d.storageKey===o.k&&typeof d.theme==="string"){var t=d.followsSystem?null:d.theme;',
  'm=s()===t?null:t||""}});',
  // While nothing is chosen, follow the system and announce the change like a toggle would.
  'if(o.f==="system"&&q){var g=function(){if(v())return;var b=r.getAttribute("data-theme"),t=p();',
  'if(b===t)return;w(r,t);c();r.dispatchEvent(new CustomEvent("ui:theme-change",{bubbles:true,composed:true,',
  'detail:{followsSystem:true,previousTheme:b||undefined,storageKey:o.k,theme:t}}))};',
  'if(q.addEventListener)q.addEventListener("change",g);else if(q.addListener)q.addListener(g)}',
  // Astro view transitions: theme the incoming page before it shows, then restore after the swap.
  'document.addEventListener("astro:before-swap",function(e){var n=e.newDocument;',
  'if(n&&n.documentElement){w(n.documentElement,p());z(n.documentElement)}});',
  'document.addEventListener("astro:after-swap",a)'
].join('')

/**
 * Builds the inline head script that applies the saved or system theme before first paint.
 *
 * Render it as early in `<head>` as possible, without `defer`, `async` or `type="module"`. It
 * also:
 * - follows the system preference until the visitor chooses, announcing each change with
 *   `ui:theme-change` and `followsSystem: true`;
 * - remembers a toggle's choice for the page when storage is blocked;
 * - themes the incoming page during Astro view transitions;
 * - with `motionStorageKey`, pauses motion for a visitor who paused it with a `MotionToggle`;
 * - with `themeColor`, keeps the `theme-color` meta tag without a `media` query in step with the
 *   root, adding one when the page has none.
 */
export const createLumenThemeScript = (options: LumenThemeScriptOptions = {}): string =>
  `(function(o){${themeScriptBody}})(${toInlineJson(serializeOptions(options))});`
