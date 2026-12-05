import type { PlatformOSType, TextStyle } from 'react-native'

import { resolveLumenNativeCitationHref } from './ai-recipes.js'

export interface LumenLinkAction {
  /** The safe absolute URL a press opens when the link has no press handler. */
  destination: string | undefined
  enabled: boolean
}

/**
 * Whether a link can act, and what a press opens. A link needs a press handler or an absolute `http` or
 * `https` URL without credentials; without either it renders disabled, so an unsafe destination is visible
 * during development and inert for people.
 */
export const resolveLumenLinkAction = (
  href: string | undefined,
  hasPressHandler: boolean,
  disabled: boolean
): LumenLinkAction => {
  const destination = resolveLumenNativeCitationHref(href)

  return { destination, enabled: !disabled && (hasPressHandler || destination !== undefined) }
}

/** Web `.ui-link` stays underlined; native links underline while pressed, as the SwiftUI adapter does. */
export const resolveLumenLinkUnderline = (
  platform: PlatformOSType,
  pressed: boolean
): NonNullable<TextStyle['textDecorationLine']> => (platform === 'web' || pressed ? 'underline' : 'none')
