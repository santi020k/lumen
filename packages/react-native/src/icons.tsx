// `@santi020k/lumen-react-native/icons`: the named icon catalog. Importing it loads all 2,723 icons,
// so the root entry and its components never do. For a few known icons, import each one from
// `@santi020k/lumen-react-native/icons/<name>` instead.
import type { ReactElement } from 'react'

import {
  type LumenIconGraphic,
  LumenStaticIcon,
  LumenStaticIconButton,
  type LumenStaticIconButtonProps,
  type LumenStaticIconProps
} from './icon-primitives.js'
import { getLumenIconGraphic, type LumenIconName } from './icons.generated.js'

export type { LumenIconGraphic, LumenIconGraphicProps } from './icon-primitives.js'
export { getLumenIconGraphic, type LumenIconName, lumenIconNames, lumenIcons } from './icons.generated.js'

type LumenIconSourceProps = { icon: LumenIconGraphic; name?: never } | { icon?: never; name: LumenIconName }

/** `LumenIcon` props that also accept a catalog `name`. */
export type LumenIconProps = Omit<LumenStaticIconProps, 'icon'> & LumenIconSourceProps
/** `LumenIconButton` props that also accept a catalog `name`. */
export type LumenIconButtonProps = Omit<LumenStaticIconButtonProps, 'icon'> & LumenIconSourceProps

const resolveIconGraphic = (icon: LumenIconGraphic | undefined, name: LumenIconName | undefined): LumenIconGraphic => {
  if (name) return getLumenIconGraphic(name)

  if (icon) return icon

  throw new Error('Lumen icons require either a shared name or a custom graphic component.')
}

/** The root `LumenIcon`, which also draws a catalog icon by `name`. */
export const LumenIcon = ({ icon, name, ...props }: LumenIconProps): ReactElement => (
  <LumenStaticIcon {...props} icon={resolveIconGraphic(icon, name)} />
)

/** The root `LumenIconButton`, which also draws a catalog icon by `name`. */
export const LumenIconButton = ({ icon, name, ...props }: LumenIconButtonProps): ReactElement => (
  <LumenStaticIconButton {...props} icon={resolveIconGraphic(icon, name)} />
)
