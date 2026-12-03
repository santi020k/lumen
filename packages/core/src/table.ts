/** Numeric presentation is independent of sorting; explicit false overrides its legacy default. */
export const resolveLumenTableNumeric = (numeric: unknown, sort?: unknown): boolean =>
  typeof numeric === 'boolean' ? numeric : sort === 'number'
