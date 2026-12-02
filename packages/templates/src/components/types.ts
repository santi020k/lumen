/** One dashboard metric shown as a card with a sparkline or as a cell in a summary strip. */
export interface TemplateMetric {
  /** Short change text, such as "12.4%" or "3 pending". */
  change: string
  /** Comparison context shown after the change, such as "vs. May". */
  comparison?: string
  label: string
  points: readonly number[]
  /** Whether the change is good, bad, or neutral for this metric. */
  tone: 'danger' | 'neutral' | 'success' | 'warning'
  /** Direction of the change. `flat` renders the change without a direction icon. */
  trend: 'down' | 'flat' | 'up'
  value: string
}

export type TemplateRowStatus = 'Active' | 'At risk' | 'Completed' | 'Healthy' | 'Pending' | 'Trial'

/** One record in a template status table. */
export interface TemplateStatusRow {
  detail: string
  id: string
  label: string
  owner: string
  status: TemplateRowStatus
  value: string
}

/** Domain-specific column headings, such as Account · Owner · Health · Annual value. */
export interface TemplateStatusColumns {
  owner: string
  primary: string
  status: string
  value: string
}
