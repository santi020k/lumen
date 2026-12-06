/**
 * The localStorage key that remembers the visitor's docs theme. It lives apart from the theme data
 * so Node test runners, such as the visual suite, can import it without the Vite-only imports
 * `site-theme-colors` needs.
 */
export const themeStorageKey = 'lumen-theme'
