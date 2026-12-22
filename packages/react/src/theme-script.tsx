import { createLumenThemeScript, type LumenThemeScriptOptions } from '@santi020k/lumen-core'
import type { ReactElement } from 'react'

export interface ThemeScriptProps extends LumenThemeScriptOptions {
  /** Nonce for a Content Security Policy that allows inline scripts by nonce. */
  nonce?: string | undefined
}

/**
 * Puts the visitor's stored or system theme on `<html>` before first paint. Render it in the
 * document head on the server, give it the `storageKey` your `ThemeToggle` uses, and add
 * `suppressHydrationWarning` to `<html>`, because the script changes its attributes before React
 * hydrates.
 */
export const ThemeScript = ({ nonce, ...options }: ThemeScriptProps): ReactElement => (
  // The script is built from serialized options with `<` and line separators escaped.
  // biome-ignore lint/security/noDangerouslySetInnerHtml: an inline head script must run before hydration.
  <script dangerouslySetInnerHTML={{ __html: createLumenThemeScript(options) }} nonce={nonce} />
)
