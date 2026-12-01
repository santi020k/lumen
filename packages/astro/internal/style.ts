/** The style shapes Astro accepts on an element: a declaration string or a style object. */
export type LumenAstroStyle = string | Readonly<Record<string, string | number | null | undefined>> | null | undefined

/**
 * Appends component-owned custom properties to an authored `style` without dropping either shape.
 * Object styles stay objects so Astro serializes them; component declarations follow authored ones.
 */
export const appendLumenAstroStyle = (
  style: LumenAstroStyle,
  declarations: Readonly<Record<`--${string}`, string>>
): string | Record<string, string | number | null | undefined> => {
  if (typeof style === 'object' && style !== null) return { ...style, ...declarations }

  return [
    typeof style === 'string' ? style : '',
    ...Object.entries(declarations).map(([name, value]) => `${name}:${value}`)
  ]
    .filter(Boolean)
    .join(';')
}
