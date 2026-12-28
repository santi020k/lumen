/**
 * How form controls draw their frame. `outline` is the default box; `filled` tints the field and keeps
 * a full-strength bottom line; `underline` keeps only that line; `quiet` shows its frame on hover,
 * focus and error, so use it to edit content that is already there and not for a new form. `soft` is
 * a tinted, rounded field with no frame until focus or error; `inset` keeps the frame and sets the
 * field into the surface with a subtle inner shadow.
 *
 * A theme preset may pick its own look for fields that no container names. Setting any variant,
 * `outline` included, on a container always replaces the preset's look inside it.
 */
export const lumenFieldVariants = ['outline', 'filled', 'underline', 'quiet', 'soft', 'inset'] as const

export type LumenFieldVariant = (typeof lumenFieldVariants)[number]

/** Where a field's visible label sits: above the control, inside its frame, or beside it on the start side. */
export const lumenLabelPlacements = ['top', 'inside', 'start'] as const

export type LumenLabelPlacement = (typeof lumenLabelPlacements)[number]

/** The share of a FieldGroup row that a field takes. */
export const lumenFieldSpans = ['full', 'half', 'third'] as const

export type LumenFieldSpan = (typeof lumenFieldSpans)[number]

/** CheckboxCard and RadioCard layouts. `tile` stacks its icon over the text; `chip` is a compact pill. */
export const lumenSelectionCardVariants = ['outline', 'soft', 'tile', 'chip'] as const

export type LumenSelectionCardVariant = (typeof lumenSelectionCardVariants)[number]

export const lumenFormPresets = ['default', 'soft', 'minimal', 'elevated', 'rounded'] as const
export type LumenFormPreset = (typeof lumenFormPresets)[number]
export const lumenFormDensities = ['compact', 'comfortable', 'spacious'] as const
export type LumenFormDensity = (typeof lumenFormDensities)[number]

export interface LumenFormAppearance {
  /** Coordinate fields and actions. Omit to keep the theme's defaults. */
  preset?: LumenFormPreset
  /** Shared sizing and spacing for controls in the form. */
  density?: LumenFormDensity
  /** Look of every field inside the form. Leave it out to inherit the nearest container's look. */
  fieldVariant?: LumenFieldVariant
  /** Label position of every field inside the form. Leave it out to inherit it. */
  labelPlacement?: LumenLabelPlacement
}

export interface LumenFormAppearanceAttributes {
  'data-ui-form-preset'?: LumenFormPreset
  'data-ui-density'?: LumenFormDensity
  'data-ui-field-variant': LumenFieldVariant | undefined
  'data-ui-label-placement': LumenLabelPlacement | undefined
}

/** Returns the value when it is a known field variant, and undefined for untyped markup that isn't. */
export const normalizeLumenFieldVariant = (value: unknown): LumenFieldVariant | undefined =>
  lumenFieldVariants.find(variant => variant === value)

/** Returns the value when it is a known label placement, and undefined otherwise. */
export const normalizeLumenLabelPlacement = (value: unknown): LumenLabelPlacement | undefined =>
  lumenLabelPlacements.find(placement => placement === value)

/** A full-width field needs no attribute, so only narrower spans are returned. */
export const resolveLumenFieldSpan = (value: unknown): Exclude<LumenFieldSpan, 'full'> | undefined =>
  value === 'half' || value === 'third' ? value : undefined

/** An unknown variant falls back to `outline`, so untyped markup never renders a card with no frame. */
export const normalizeLumenSelectionCardVariant = (value: unknown): LumenSelectionCardVariant =>
  lumenSelectionCardVariants.find(variant => variant === value) ?? 'outline'

/** The attributes that scope a look and label position to a container. Unknown values are left out. */
export const resolveLumenFormAppearance = (appearance: {
  preset?: unknown
  density?: unknown
  fieldVariant?: unknown
  labelPlacement?: unknown
}): LumenFormAppearanceAttributes => {
  const preset = lumenFormPresets.find(value => value === appearance.preset)
  const density = lumenFormDensities.find(value => value === appearance.density)

  return {
    ...(preset && { 'data-ui-form-preset': preset }),
    ...(density && { 'data-ui-density': density }),
    'data-ui-field-variant': normalizeLumenFieldVariant(appearance.fieldVariant),
    'data-ui-label-placement': normalizeLumenLabelPlacement(appearance.labelPlacement)
  }
}
