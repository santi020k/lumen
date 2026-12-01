const renderCounters = new WeakMap<object, Map<string, number>>()

/**
 * Returns an id for a component instance whose author gave none. Ids count per render, keyed by the
 * page request, so the same page always renders the same ids and static output does not churn
 * between builds. Call it before any `await` in the frontmatter so the count follows document order.
 */
export const createLumenAstroRenderId = (render: object, prefix: string): string => {
  let counters = renderCounters.get(render)

  if (!counters) {
    counters = new Map()

    renderCounters.set(render, counters)
  }

  const next = (counters.get(prefix) ?? 0) + 1

  counters.set(prefix, next)

  return `${prefix}-${next}`
}
