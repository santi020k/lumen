export type LumenMessageTemplateValues = Readonly<Record<string, number | string>>

const isNameCharacter = (code: number): boolean => (
  (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95
)

/**
 * Replaces every `{name}` placeholder with its value in one linear pass. Unknown or malformed
 * placeholders stay as written, and inserted values are never scanned again.
 */
export const formatLumenMessageTemplate = (template: string, values: LumenMessageTemplateValues): string => {
  let result = ''
  let index = 0

  while (index < template.length) {
    const open = template.indexOf('{', index)

    if (open < 0) break

    let cursor = open + 1

    while (cursor < template.length && isNameCharacter(template.charCodeAt(cursor))) cursor += 1

    const name = template.slice(open + 1, cursor)
    const value = template[cursor] === '}' && name && Object.hasOwn(values, name) ? values[name] : undefined

    if (value === undefined) {
      result += template.slice(index, open + 1)

      index = open + 1

      continue
    }

    result += template.slice(index, open) + String(value)

    index = cursor + 1
  }

  return result + template.slice(index)
}

/** Keeps overrides that are nonempty strings; anything else falls back to the default copy. */
export const resolveLumenMessageOverrides = <Labels extends Readonly<Record<string, string>>>(
  defaults: Labels,
  overrides: unknown
): Labels => {
  const result: Record<string, string> = { ...defaults }

  if (typeof overrides !== 'object' || overrides === null) return { ...defaults }

  for (const key of Object.keys(defaults)) {
    const value: unknown = Reflect.get(overrides, key)

    if (typeof value === 'string' && value.trim()) result[key] = value
  }

  return { ...defaults, ...result }
}
