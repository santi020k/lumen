// `@santi020k/lumen-react-native/icons`: the named icon catalog. Importing it loads all 2,782 icons,
// so the root entry and its components never do. For a few known icons, import each one from
// `@santi020k/lumen-react-native/icons/<name>` instead.
export {
  LumenIcon,
  LumenIconButton,
  type LumenIconButtonProps,
  type LumenIconProps
} from './icon-catalog.js'
export type { LumenIconGraphic, LumenIconGraphicProps } from './icon-primitives.js'
export { getLumenIconGraphic, type LumenIconName, lumenIconNames, lumenIcons } from './icons.generated.js'
