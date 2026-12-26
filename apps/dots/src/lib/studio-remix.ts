import { remixScenes } from '../../../docs/src/lib/component-studio-presets.js'

/** The Dots site's editor. Only public presets travel in the query. */
export const studioPath = '/studio'

/** The names of the components that open in Studio. */
export const studioComponents = (): string[] => Object.keys(remixScenes)

/** The Studio link for a component, or `undefined` when Studio can't draw it. */
export const studioRemixHref = (name: string): string | undefined => {
  const hash = Object.hasOwn(remixScenes, name) ? remixScenes[name] : undefined

  return hash === undefined ? undefined : `${studioPath}?${hash.slice(1)}`
}
