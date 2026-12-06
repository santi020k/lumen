import type { LumenTheme } from './theme.js'

/**
 * True when the theme renders the default Lumen appearance, so components may apply the v6
 * treatments that web scopes to the default theme (`styles.css` default `@scope` block). Named
 * themes set `inkActions` through their definition and the glass preset changes the material;
 * both keep their own treatments.
 */
export const isLumenDefaultAppearance = (theme: LumenTheme): boolean =>
  theme.appearance?.inkActions === undefined && theme.appearance?.material !== 'glass'
