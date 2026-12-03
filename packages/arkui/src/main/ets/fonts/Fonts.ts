import { type LumenFontDefinition, LumenFontFamily, lumenFontDefinition } from './FontCatalog.generated'

/**
 * Register a bundled family before publishing it to components. Host-owned family names pass
 * through unchanged; a failed bundled registration falls back to the system font and reports
 * only the catalog family, without exposing error payloads or resource paths.
 */
export const lumenRegisteredFontFamily = (
  family: string,
  register: (definition: LumenFontDefinition) => void,
  onRegistrationError: (family: LumenFontFamily) => void
): string => {
  const resolved = family.trim()
  const definition = lumenFontDefinition(resolved)

  if (definition === undefined) return resolved

  try {
    register(definition)
  } catch {
    onRegistrationError(definition.family)

    return LumenFontFamily.System
  }

  return definition.family
}
