import type { PlatformOSType } from 'react-native'

export interface LumenHiddenSvgProps {
  'aria-hidden'?: true
  accessibilityElementsHidden?: true
  importantForAccessibility?: 'no-hide-descendants'
}

/**
 * Props that hide a decorative or separately labeled drawing from assistive technology. react-native-svg
 * forwards every prop to the DOM on web, so native-only props such as `accessible` would render as invalid
 * attributes there: the web drawing uses `aria-hidden`, and native drawings use their platform props.
 */
export const resolveLumenHiddenSvgProps = (platform: PlatformOSType): LumenHiddenSvgProps =>
  platform === 'web'
    ? { 'aria-hidden': true }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' }
