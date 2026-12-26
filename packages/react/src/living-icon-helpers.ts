import {
  type LumenIconData,
  type LumenLivingIconResolved,
  type LumenLivingIconResolvedLayer,
  resolveLumenLivingIcon
} from '@santi020k/lumen-core'
import { createElement, type ReactNode } from 'react'
import type { LivingIconProps } from './icon-view.js'

const layerProps = (layer: LumenLivingIconResolvedLayer) => {
  const { class: className, ...attributes } = layer.attributes

  return { ...attributes, className }
}

/** Resolves the living props, or `undefined` when `living` is absent so `Icon` renders as before. */
export const resolveLivingIconProps = ({ living, paused, progress, state, transition }: LivingIconProps) =>
  living ? resolveLumenLivingIcon({ living, paused, progress, state, transition }) : undefined

/** Finds a layer's artwork among imported icons by catalog name and pack. */
export const findLivingIconArtwork = (icons: readonly LumenIconData[] | undefined, name: string) => {
  const separator = name.indexOf(':')
  const source = separator === -1 ? 'lucide' : name.slice(0, separator)
  const iconName = name.slice(separator + 1)
  return icons?.find(
    icon => (icon.source ?? 'lucide') === source && (icon.name === iconName || icon.aliases?.includes(iconName))
  )
}

/** Renders each layer `<span>` with the artwork `renderArtwork` returns for it. */
export const renderLivingIconLayers = (
  livingIcon: LumenLivingIconResolved,
  renderArtwork: (layer: LumenLivingIconResolvedLayer) => ReactNode
) =>
  livingIcon.layers.map(layer => createElement('span', { key: layer.key, ...layerProps(layer) }, renderArtwork(layer)))
