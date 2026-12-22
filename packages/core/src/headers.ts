export const lumenHeadingLevels = [1, 2, 3, 4, 5, 6] as const

export type LumenHeadingLevel = (typeof lumenHeadingLevels)[number]

export const lumenHeroLayouts = ['centered', 'split'] as const

export type LumenHeroLayout = (typeof lumenHeroLayouts)[number]

const toHeadingNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') return value

  if (typeof value !== 'string') return undefined

  const trimmed = value.trim()

  if (trimmed.length === 0 || trimmed.length > 16) return undefined

  const parsed = Number(trimmed)

  return Number.isFinite(parsed) ? parsed : undefined
}

/**
 * Resolves a heading level for PageHeader, SectionHeader, and Hero.
 * Out-of-range numbers clamp to 1-6, fractions round down, and values that
 * are not numbers (or numeric strings) fall back to the component default.
 */
export const resolveLumenHeadingLevel = (value: unknown, fallback: LumenHeadingLevel): LumenHeadingLevel => {
  const level = toHeadingNumber(value)

  if (level === undefined || !Number.isFinite(level)) return fallback

  const clamped = Math.min(6, Math.max(1, Math.floor(level)))

  return lumenHeadingLevels.find(candidate => candidate === clamped) ?? fallback
}

export const resolveLumenHeroLayout = (value: unknown): LumenHeroLayout =>
  lumenHeroLayouts.find(layout => layout === value) ?? 'split'

export const lumenSectionHeaderSizes = ['sm', 'md'] as const

export type LumenSectionHeaderSize = (typeof lumenSectionHeaderSizes)[number]

/** Visual hierarchy only; heading level remains independent. */
export const resolveLumenSectionHeaderSize = (value: unknown): LumenSectionHeaderSize => (value === 'sm' ? 'sm' : 'md')

export const lumenWorkspacePanelLayouts = ['stack', 'rail'] as const

export type LumenWorkspacePanelLayout = (typeof lumenWorkspacePanelLayouts)[number]

/** `rail` puts the header beside the body once the panel is 56rem wide; anything else stacks. */
export const resolveLumenWorkspacePanelLayout = (value: unknown): LumenWorkspacePanelLayout =>
  value === 'rail' ? 'rail' : 'stack'

/** Body classes: `padded` spaces a group of controls or cards inside the body. */
export const getLumenWorkspacePanelBodyClasses = (padded = false): string[] =>
  padded ? ['ui-workspace-panel__body', 'ui-workspace-panel__body--padded'] : ['ui-workspace-panel__body']

/** Plain text stays safe in all three renderers, including attribute-driven custom elements. */
export const resolveLumenSectionHelp = (help: unknown, label: unknown, mode: unknown) => {
  const text = typeof help === 'string' ? help.trim() : ''

  if (!text) return

  return {
    inline: mode === 'inline',
    label: (typeof label === 'string' && label.trim()) || 'Help',
    text
  }
}
