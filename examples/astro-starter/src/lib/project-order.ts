/** Ordering helpers for portfolio case studies. They read no collection, so tests can import them. */

interface Ordered {
  id: string
  data: { order: number; year: string }
}

/** Orders case studies by `order`, then newest year first, then id, so the list is stable. */
export const sortProjects = <Item extends Ordered>(projects: readonly Item[]): Item[] =>
  [...projects].sort(
    (left, right) =>
      left.data.order - right.data.order ||
      right.data.year.localeCompare(left.data.year) ||
      left.id.localeCompare(right.id)
  )

/** The case study after this one, wrapping to the first, or `undefined` when it is the only one. */
export const getNextProject = <Item extends { id: string }>(
  projects: readonly Item[],
  id: string
): Item | undefined => {
  const index = projects.findIndex(project => project.id === id)

  if (index < 0 || projects.length < 2) return undefined

  return projects[(index + 1) % projects.length]
}
