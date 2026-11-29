export const lumenStatTones = ['default', 'success', 'warning', 'danger', 'brand'] as const

export type LumenStatTone = (typeof lumenStatTones)[number]

const statTones: ReadonlySet<string> = new Set(lumenStatTones)
const isStatTone = (tone: string): tone is LumenStatTone => statTones.has(tone)

/**
 * Returns the Stat tone modifier class that colors StatValue and StatIcon parts. The default tone, and unknown
 * runtime values, add no class so existing markup is unchanged.
 */
export const getLumenStatToneClassName = (tone: string | undefined): string | undefined => {
  if (!tone || tone === 'default' || !isStatTone(tone)) return undefined

  return `ui-stat--tone-${tone}`
}
