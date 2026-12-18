import { icons as lucideIcons } from '@lucide/icons'

import { type LumenIconSvgOptions, renderLumenIconDataSvg } from './icon-element.js'
import {
  getRegisteredLumenIcon,
  type LumenIconData,
  type LumenIconName,
  parseLumenIconName,
  toLumenIconKebabCase
} from './icon-packs.js'

// The whole catalog, about 170 KB gzip. Servers, native generators and catalog pages import it from
// `@santi020k/lumen-core/icons`; browsers load single icons from `@santi020k/lumen-core/icon-loader`.

export type { LumenIconSvgOptions } from './icon-element.js'
export {
  getLumenIconPack,
  getRegisteredLumenIconNames,
  type LumenIconData,
  type LumenIconName,
  type LumenIconNode,
  type LumenIconPack,
  type LumenIconStyle,
  registerLumenIconPack
} from './icon-packs.js'

const createLumenIconEntries = () => {
  const entries: [string, LumenIconData][] = []

  for (const [exportName, icon] of Object.entries(lucideIcons)) {
    entries.push([toLumenIconKebabCase(exportName), icon])

    if (icon.name) {
      entries.push([icon.name, icon])
    }
  }

  return entries
}

export const lumenIcons = Object.freeze(Object.fromEntries(createLumenIconEntries())) as Readonly<
  Record<string, LumenIconData>
>

export const lumenIconNames = Object.freeze(Object.keys(lumenIcons).sort())

export const resolveLumenIconName = (name: string): LumenIconName | undefined => {
  const { iconName, prefix } = parseLumenIconName(name)

  if (!prefix) {
    return Object.hasOwn(lumenIcons, iconName) ? iconName : undefined
  }

  return getRegisteredLumenIcon(prefix, iconName) ? `${prefix}:${iconName}` : undefined
}

export const getLumenIcon = (name: string): LumenIconData | undefined => {
  const resolvedName = resolveLumenIconName(name)

  if (!resolvedName) return undefined

  const { iconName, prefix } = parseLumenIconName(resolvedName)

  return prefix ? getRegisteredLumenIcon(prefix, iconName) : lumenIcons[iconName]
}

export const renderLumenIconSvg = (name: string, options: LumenIconSvgOptions = {}) => {
  const icon = getLumenIcon(name)

  if (!icon) return ''

  return renderLumenIconDataSvg(icon, { ...options, name: icon.name ?? parseLumenIconName(name).iconName })
}
