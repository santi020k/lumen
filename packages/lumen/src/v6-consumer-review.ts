import { readComponentImports } from './component-imports.js'
import type { LumenDiagnosticFinding } from './integration-diagnostics.js'

const migrationGuide = 'https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md'
const chartToneComponents: ReadonlySet<string> = new Set(['Histogram', 'Sparkline', 'Stat'])

interface BehaviorReview {
  anchor: string
  example: string
  message: string
  rule: string
  verification: string
}

const reactReviews: Readonly<Record<string, BehaviorReview>> = {
  Select: {
    anchor: 'react-select',
    example:
      '<Select name="status" options={options} defaultValue="draft" required /> sets an intentional initial selection; keep it unset when the user must choose.',
    message: 'An unselected React Select no longer submits its first option and now fails required validation.',
    rule: 'v6-select-submission-review',
    verification:
      'Submit without a selection, select an option, and reset the form. Check FormData and required validity after each step.'
  },
  DataTable: {
    anchor: 'react-datatable-selection',
    example:
      '<DataTable columns={columns} rows={rows} selectable selectedRowIds={selectedIds} onSelectedRowIdsChange={setSelectedIds} /> replaces selection DOM listeners and seeded row attributes.',
    message:
      'React DataTable owns selection through props; selected rows expose data-state="selected" instead of aria-selected.',
    rule: 'v6-datatable-selection-review',
    verification:
      'Select a row and all rows, clear selection, and rerender controlled state. Verify stable string IDs, callback values and checkbox checked states; update row selectors.'
  },
  Popconfirm: {
    anchor: 'react-popconfirm',
    example:
      '<Popconfirm onConfirm={removeItem} onCancel={keepItem}><Button>Delete</Button></Popconfirm> uses one trigger; custom triggers must forward their ref, event and ARIA props.',
    message:
      'React Popconfirm is interactive. Confirm and Cancel callbacks run only for their respective actions, not for Escape or outside dismissal.',
    rule: 'v6-popconfirm-callback-review',
    verification:
      'Open from the keyboard and test Confirm, Cancel, Escape and an outside press. Only Confirm may perform the operation; dismissals must not call either callback.'
  }
}

const behaviorFinding = (file: string, review: BehaviorReview): LumenDiagnosticFinding => ({
  file,
  message: `${review.message} This imported component is a review signal, not proof of a regression.`,
  remediation: `Example: ${review.example} Verify: ${review.verification} See ${migrationGuide}#${review.anchor}.`,
  rule: review.rule,
  severity: 'advisory'
})

/** Review imports, including aliases and selective entry points, without guessing callback behavior. */
export const findLumen6BehaviorReviews = (source: string, file: string): LumenDiagnosticFinding[] => {
  const imports = readComponentImports(source, file)
  const findings = imports.react.components.flatMap(component => {
    const review = reactReviews[component]

    return review ? [behaviorFinding(file, review)] : []
  })
  const components = new Set(Object.values(imports).flatMap(adapter => adapter.components))
  const charts = [...components].filter(
    name => name.endsWith('Chart') || name.endsWith('Plot') || chartToneComponents.has(name)
  )

  if (charts.length) {
    findings.push(
      behaviorFinding(file, {
        anchor: 'chart-tones-and-stat-values',
        example:
          'For the former purple series-3, choose series-6 explicitly. Use <Stat variant="accent" tone="brand" value={value} /> when its value needs brand emphasis.',
        message: `Imported ${charts.join(', ')} needs a chart-tone review: default categorical colors changed, and Stat variant="accent" no longer colors the value.`,
        rule: 'v6-chart-tone-review',
        verification:
          'Compare legends, summaries and fixed product meanings in light/dark and custom themes. Confirm that explicit tones, waterfall decreases and automatic axis bounds match the intended meaning.'
      })
    )
  }

  return findings
}
