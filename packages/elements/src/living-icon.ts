import {
  type LumenLivingIconResolved,
  lumenLivingIconClassName,
  lumenLivingIconLayerClassName,
  parseLumenLivingIconSource,
  resolveLumenLivingIcon
} from '@santi020k/lumen-core'
import { loadLumenIcon, renderLoadedLumenIconSvg } from '@santi020k/lumen-core/icon-loader'

import { setAttributeIfChanged } from './element-base.js'

/** The attributes `<lumen-icon>` observes for a Living Icon. */
export const lumenLivingIconAttributes = ['living', 'paused', 'progress', 'state', 'transition'] as const

const rootAttributeNames = [
  'data-ui-living',
  'data-ui-living-paused',
  'data-ui-living-progress',
  'data-ui-living-state'
] as const

const layerAttributeNames = [
  'data-ui-living-enter',
  'data-ui-living-layer',
  'data-ui-living-loop',
  'data-ui-living-name',
  'data-ui-living-variant'
] as const

const progressProperty = '--ui-living-progress'

/** A boolean attribute that is present and not `"false"`. */
const readBooleanAttribute = (element: Element, name: string) =>
  element.hasAttribute(name) && element.getAttribute(name) !== 'false'

/** Whether the element's `living` attribute names a preset or at least one icon. */
export const hasLumenLivingIcon = (element: Element): boolean =>
  parseLumenLivingIconSource(element.getAttribute('living')) !== undefined

/** Reads the element's attributes into a resolved Living Icon, or `undefined` without `living`. */
export const readLumenLivingIcon = (element: Element): LumenLivingIconResolved | undefined => {
  const living = parseLumenLivingIconSource(element.getAttribute('living'))

  if (!living) return undefined

  return resolveLumenLivingIcon({
    living,
    paused: readBooleanAttribute(element, 'paused'),
    progress: element.getAttribute('progress') ?? undefined,
    state: element.getAttribute('state') ?? undefined,
    transition: element.getAttribute('transition') ?? undefined
  })
}

const layerMatches = (node: Element, attributes: Readonly<Record<string, string>>) =>
  node.classList.contains(lumenLivingIconLayerClassName) &&
  layerAttributeNames.every(attributeName => node.getAttribute(attributeName) === (attributes[attributeName] ?? null))

/** Whether the element already holds these layers, such as server markup or an earlier render. */
const hasLayers = (element: HTMLElement, livingIcon: LumenLivingIconResolved) => {
  const children = [...element.children]

  return (
    children.length === livingIcon.layers.length &&
    livingIcon.layers.every((layer, index) => {
      const child = children[index]

      return child !== undefined && layerMatches(child, layer.attributes)
    })
  )
}

const drawLayer = async (layerElement: HTMLElement, name: string) => {
  const svg = renderLoadedLumenIconSvg(name)

  if (svg !== null) {
    layerElement.innerHTML = svg

    return
  }

  // A detached host can be reconnected. Only discard artwork if its layer was replaced.
  await loadLumenIcon(name)
  if (layerElement.parentElement && !layerElement.firstChild) {
    layerElement.innerHTML = renderLoadedLumenIconSvg(name) ?? ''
  }
}

const createLayers = (element: HTMLElement, livingIcon: LumenLivingIconResolved) => {
  const layers = livingIcon.layers.map(layer => {
    const layerElement = element.ownerDocument.createElement('span')

    for (const [name, value] of Object.entries(layer.attributes)) layerElement.setAttribute(name, value)

    void drawLayer(layerElement, layer.name)

    return layerElement
  })

  element.replaceChildren(...layers)
}

/**
 * Renders a Living Icon into `<lumen-icon>`. Layers are built once per `living` and `transition`;
 * a state, progress or pause change only rewrites root attributes, so CSS transitions run, and an
 * interrupted change reverses from where it is.
 */
export const syncLumenLivingIcon = (element: HTMLElement, livingIcon: LumenLivingIconResolved): void => {
  if (!hasLayers(element, livingIcon)) createLayers(element, livingIcon)

  element.classList.add(lumenLivingIconClassName)

  for (const name of rootAttributeNames) setAttributeIfChanged(element, name, livingIcon.rootAttributes[name] ?? null)

  if (livingIcon.progress === undefined) element.style.removeProperty(progressProperty)
  else element.style.setProperty(progressProperty, String(livingIcon.progress))
}

/** Removes a Living Icon's layers and root state once `living` is gone. */
export const clearLumenLivingIcon = (element: HTMLElement): void => {
  if (!element.classList.contains(lumenLivingIconClassName)) return

  element.classList.remove(lumenLivingIconClassName)

  for (const name of rootAttributeNames) element.removeAttribute(name)

  element.style.removeProperty(progressProperty)

  if (element.style.length === 0) element.removeAttribute('style')

  element.replaceChildren()
}
