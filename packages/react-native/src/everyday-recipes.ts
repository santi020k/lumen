/** Fail closed when a controlled collection cannot identify one distinct item per value. */
export const assertLumenUniqueValues = (items: readonly { value: string }[], component: string): void => {
  const values = new Set<string>()
  for (const item of items) {
    if (values.has(item.value)) throw new Error(`${component} values must be unique.`)
    values.add(item.value)
  }
}
