/**
 * Trims optional author text such as a label or title, treating a missing, empty, or
 * whitespace-only value as absent. Adapters use it so `label=""` falls back to the default name
 * instead of rendering an empty accessible name.
 */
export const resolveLumenOptionalText = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined

  const text = value.trim()

  return text === '' ? undefined : text
}
