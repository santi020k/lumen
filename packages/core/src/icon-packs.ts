export type LumenIconNode = readonly [
  tagName: string,
  attributes: Readonly<Record<string, number | string>>,
  children?: readonly LumenIconNode[]
]
export type LumenIconStyle = 'fill' | 'stroke'
// Static exports retain the mutable tuple and dimension contract of the Lucide definitions.
type InterfaceIconAttributes = Record<string, number | string>
type InterfaceIconNode =
  | [name: string, attributes: InterfaceIconAttributes]
  | [name: string, attributes: InterfaceIconAttributes, children: InterfaceIconNode[]]
export type InterfaceIconData = {
  aliases?: string[]
  name?: string
  node: InterfaceIconNode[]
} & ({ size?: number; width?: never; height?: never } | { size?: never; width?: number; height?: number })

export interface LumenIconData {
  aliases?: string[]
  name?: string
  size?: number
  width?: number
  height?: number
  node: readonly LumenIconNode[]
  source?: string
  style?: LumenIconStyle
}
export type LumenIconName = string
export type LumenIconPack = Readonly<Record<string, LumenIconData>>

export const toLumenIconKebabCase = (value: string) =>
  value
    .trim()
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll(/[\s_]+/g, '-')
    .toLowerCase()

/** Splits `prefix:name` into its normalized parts; a name without a prefix is a catalog icon. */
export const parseLumenIconName = (name: string): { iconName: string; prefix?: string } => {
  const separatorIndex = name.indexOf(':')

  if (separatorIndex < 0) {
    return { iconName: toLumenIconKebabCase(name) }
  }

  return {
    iconName: toLumenIconKebabCase(name.slice(separatorIndex + 1)),
    prefix: toLumenIconKebabCase(name.slice(0, separatorIndex))
  }
}

const registeredIconPacks = new Map<string, LumenIconPack>()

export const registerLumenIconPack = (prefix: string, icons: LumenIconPack) => {
  const normalizedPrefix = toLumenIconKebabCase(prefix)

  if (!normalizedPrefix || normalizedPrefix.includes(':')) {
    throw new Error('Lumen icon pack prefixes must be non-empty and cannot contain colons.')
  }

  const normalizedIcons = Object.fromEntries(
    Object.entries(icons).map(([name, icon]) => [toLumenIconKebabCase(name), icon])
  ) as LumenIconPack

  registeredIconPacks.set(normalizedPrefix, Object.freeze(normalizedIcons))
}

export const getLumenIconPack = (prefix: string): LumenIconPack | undefined =>
  registeredIconPacks.get(toLumenIconKebabCase(prefix))

export const getRegisteredLumenIconNames = () =>
  [...registeredIconPacks.entries()]
    .flatMap(([prefix, icons]) => Object.keys(icons).map(name => `${prefix}:${name}`))
    .sort()

/** Returns a registered pack icon such as `brand:github`, or `undefined`. */
export const getRegisteredLumenIcon = (prefix: string, iconName: string): LumenIconData | undefined => {
  const pack = registeredIconPacks.get(prefix)

  return pack && Object.hasOwn(pack, iconName) ? pack[iconName] : undefined
}
