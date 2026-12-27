import { setAttributeIfChanged } from './element-base.js'

/** Whether the opt-in `liquid` attribute is on. `liquid="false"` counts as off, like other boolean attributes. */
const isLumenLiquidOn = (element: Element): boolean =>
  element.hasAttribute('liquid') && element.getAttribute('liquid') !== 'false'

/** Mirrors `liquid` to the `data-ui-liquid="true"` hook the styles and binders read. Returns the state. */
export const syncLumenLiquid = (element: Element): boolean => {
  const liquid = isLumenLiquidOn(element)

  setAttributeIfChanged(element, 'data-ui-liquid', liquid ? 'true' : null)

  return liquid
}
