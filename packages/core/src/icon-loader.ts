import { type LumenIconSvgOptions, renderLumenIconDataSvg } from './icon-element.js'
import { getRegisteredLumenIcon, type LumenIconData, parseLumenIconName } from './icon-packs.js'

export { createLumenIconElement, type LumenIconSvgOptions, renderLumenIconDataSvg } from './icon-element.js'
export type { LumenIconData, LumenIconName } from './icon-packs.js'

// Each Lucide icon is its own module, so a bundler splits it into a chunk of a few hundred bytes that
// downloads only when the icon is shown. The map of names to those modules loads with the first
// icon. The whole catalog remains available from `@santi020k/lumen-core/icons`.

const pending = new Map<string, Promise<LumenIconData | null>>()
const loaded = new Map<string, LumenIconData>()

/**
 * Returns an icon once `loadLumenIcon` has loaded it under the same name, or at once for a registered
 * pack icon such as `brand:github`; otherwise `null`. Components use it to draw a loaded icon without
 * waiting.
 */
export const getLoadedLumenIcon = (name: string): LumenIconData | null => {
  const { iconName, prefix } = parseLumenIconName(name)

  if (prefix) return getRegisteredLumenIcon(prefix, iconName) ?? null

  return loaded.get(iconName) ?? null
}

const requestIcon = async (iconName: string): Promise<LumenIconData | null> => {
  const { findLumenIconModule } = await import('./icon-modules.js')
  const iconModule = findLumenIconModule(iconName)

  if (!iconModule) return null

  const icon = (await iconModule.load()).default

  loaded.set(iconName, icon)
  loaded.set(iconModule.name, icon)

  return icon
}

/**
 * Loads one catalog icon by any name `getLumenIcon` takes, such as `search` or `ArrowRight`, or
 * returns a registered pack icon. Resolves to `null` for an unknown name, or when a chunk fails to
 * load; a later call retries a failed chunk.
 */
export const loadLumenIcon = (name: string): Promise<LumenIconData | null> => {
  const loadedIcon = getLoadedLumenIcon(name)

  if (loadedIcon) return Promise.resolve(loadedIcon)

  const { iconName, prefix } = parseLumenIconName(name)

  if (prefix || !iconName) return Promise.resolve(null)

  const existing = pending.get(iconName)

  if (existing) return existing

  // Only catalog names belong in the persistent cache. A miss can be any user-supplied string.
  const request = requestIcon(iconName)
    .catch(() => null)
    .finally(() => {
      pending.delete(iconName)
    })

  pending.set(iconName, request)

  return request
}

/**
 * Renders a loaded icon as the decorative `<svg>` string that `renderLumenIconSvg` gives, or returns
 * `null` while the icon hasn't loaded or for an unknown name.
 */
export const renderLoadedLumenIconSvg = (name: string, options: LumenIconSvgOptions = {}): string | null => {
  const icon = getLoadedLumenIcon(name)

  return icon
    ? renderLumenIconDataSvg(icon, { ...options, name: icon.name ?? parseLumenIconName(name).iconName })
    : null
}
