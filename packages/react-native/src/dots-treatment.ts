/** Preserve the named preset through palette spreads without loading it in the core theme module. */
export const dotsTreatment = Symbol('lumen.dotsTreatment')

export const withDotsTreatment = <T extends object>(definition: T): T => ({
  ...definition,
  [dotsTreatment]: true
})
