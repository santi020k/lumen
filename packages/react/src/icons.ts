// This entrypoint has no dependency on the runtime icon registry or client component barrel.

export * from '@santi020k/lumen-core/icon-data'
export { IconView as Icon, type IconViewProps as IconProps } from './icon-view.js'
export {
  bookmarkLivingIcons,
  copyLivingIcons,
  downloadLivingIcons,
  microphoneLivingIcons,
  playLivingIcons
} from './living-icons.js'
