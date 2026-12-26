/**
 * Browser behavior for the dot components. Each function takes a rendered component root, draws in
 * a canvas it adds, follows later attribute changes, and returns a cleanup function. The markup
 * works without it: a CSS lattice, the real text or the finished content is already there.
 */
import { bindLumenDotField } from './dot-field.js'
import { bindLumenWorldMapDots } from './dot-map.js'
import { bindLumenDotShape } from './dot-shape.js'
import { bindLumenDotSurface } from './dot-surface.js'
import { bindLumenDotVeil, bindLumenSecretValueDots } from './dot-veil.js'

export {
  bindLumenDotField,
  bindLumenDotShape,
  bindLumenDotSurface,
  bindLumenDotVeil,
  bindLumenSecretValueDots,
  bindLumenWorldMapDots
}

const binders: Readonly<Record<string, (root: HTMLElement) => () => void>> = {
  field: bindLumenDotField,
  map: bindLumenWorldMapDots,
  secret: bindLumenSecretValueDots,
  shape: bindLumenDotShape,
  surface: bindLumenDotSurface,
  veil: bindLumenDotVeil
}

/** Runs the behavior named by the root's `data-ui-dots`; any other value does nothing. */
export const bindLumenDots = (root: HTMLElement): (() => void) => {
  const kind = root.dataset.uiDots ?? ''

  return Object.hasOwn(binders, kind) ? (binders[kind]?.(root) ?? (() => undefined)) : () => undefined
}
