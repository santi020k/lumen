/**
 * True when a URL candidate contains a C0 control, space, DEL, or backslash. Browsers strip or
 * reinterpret these characters while parsing, so Lumen rejects them before resolving any href.
 *
 * Internal to core: adapters use the public resolvers that call it instead.
 */
export const hasUnsafeUrlCharacter = (value: string): boolean => {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (code <= 32 || code === 127 || code === 92) return true
  }

  return false
}
