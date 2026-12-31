import { readComponentImports, readNamedValueImports } from './component-imports.js'
import type { LumenDiagnosticFinding } from './integration-diagnostics.js'
import { findMarkupTagEnd, parseMarkupAttributes } from './source-parsing.js'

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

interface TextSignalReview extends BehaviorReview {
  markupOrScriptOnly?: boolean
  signals: readonly string[]
}

const textFinding = (file: string, review: BehaviorReview): LumenDiagnosticFinding => ({
  ...behaviorFinding(file, review),
  message: `${review.message} This source-text match can include comments or examples; it is a review signal, not proof of a regression.`
})

const themeToggleReview: BehaviorReview = {
  anchor: 'theme-toggle',
  example:
    "useThemeToggle({ storageKey: 'theme' }) or <lumen-theme-toggle storage-key=\"theme\"> keeps choices saved by Lumen 5; useThemeToggle({ defaultTheme: 'dark' }) replaces useThemeToggle('dark').",
  message:
    'React and Elements theme toggles now save the visitor theme under lumen-theme instead of theme, and dispatch ui:theme-change with { previousTheme, storageKey, theme } instead of theme-change.',
  rule: 'v6-theme-toggle-storage-review',
  verification:
    'Load the page with a theme saved under the old key, toggle it and reload. Check the storage key, any inline script that restores the theme before paint, and every theme-change listener.'
}

const themeToggleTextReview: TextSignalReview = {
  ...themeToggleReview,
  message: `If this code renders lumen-theme-toggle or listens to a Lumen theme toggle: ${themeToggleReview.message}`,
  markupOrScriptOnly: true,
  signals: ["'theme-change'", '"theme-change"', '`theme-change`', '<lumen-theme-toggle']
}

const treeReview: BehaviorReview = {
  anchor: '4-review-the-new-default-appearance',
  example:
    '<li role="treeitem" aria-expanded={open} onClick={toggle}> keeps a React or Elements branch toggleable; render open branches with aria-expanded="true".',
  message: 'A treeitem with aria-expanded="false" now hides its role="group" children.',
  rule: 'v6-tree-expanded-review',
  verification:
    'Expand and collapse each branch with the mouse and keyboard, and confirm that branches meant to start open render aria-expanded="true".'
}

const dataTableViewReview: BehaviorReview = {
  anchor: 'tables',
  example:
    '<DataTableView …>{view => <DataTable … stickyHeader={false} empty="No orders" />}</DataTableView> restores the Lumen 5 frame and empty row.',
  message:
    'Tables inside a React DataTableView default to stickyHeader, scroll inside a 36rem focusable "Table" region and render no empty row.',
  rule: 'v6-data-table-view-review',
  verification:
    'Compare the table height, header pinning, empty results and tab stops; name the sticky region with aria-label and update tests that count regions.'
}

const tableSortReview: BehaviorReview = {
  anchor: 'tables',
  example:
    'onSortChange={sort => setSort(sort ?? defaultSort)} or onSortingChange={next => setSorting(next.length ? next : defaultSorting)} handles the third activation.',
  message:
    'A React sortable header now cycles ascending, descending, then back to unsorted, calling onSortChange(null) and onSortingChange([]).',
  rule: 'v6-table-sort-review',
  verification:
    'Activate a sortable header three times and confirm the handlers and any URL or saved-view state accept null and an empty array.'
}

// Longest opening-tag text read after each `<Tour`; bounds the work per tag on adversarial input.
const maxTourTagLength = 2000
const tourAlias = /\bTour\s+as\s+([A-Za-z_$][\w$]*)/gu

/** `Tour` plus any local alias, such as `Walkthrough` from `import { Tour as Walkthrough }`. */
const tourTagNames = (source: string): string[] => [
  'Tour',
  ...Array.from(source.matchAll(tourAlias), match => match[1] ?? '').filter(Boolean)
]

/** Skips a JSX type argument list, such as `<Step>` in `<Tour<Step> …>`, after the tag name. */
const skipTypeArguments = (tag: string, start: number): number => {
  if (tag[start] !== '<') return start

  let depth = 0

  for (let index = start; index < tag.length; index += 1) {
    if (tag[index] === '<') depth += 1
    else if (tag[index] === '>') {
      depth -= 1

      if (depth === 0) return index + 1
    }
  }

  return tag.length
}

/**
 * Whether an opening `<Tour …>` tag sets `hidden`. Each tag is read with the quote- and brace-aware
 * markup parser inside a bounded window, so children, following code and other elements' attributes
 * don't count. Every `<Tour` starts its own window, so a mention in a comment or string can't hide
 * the real tag that follows; the window caps the work per mention.
 */
const tagSetsHidden = (source: string, name: string): boolean => {
  const open = `<${name}`
  let cursor = 0

  while (cursor < source.length) {
    const start = source.indexOf(open, cursor)

    if (start === -1) return false

    cursor = start + open.length

    if (/[\w$.:-]/u.test(source.charAt(cursor))) continue

    const tag = source.slice(start, start + maxTourTagLength)

    // Only parse windows that can contain both a literal attribute name and a complete tag.
    if (!tag.includes('hidden') || !tag.includes('>')) continue

    const attributesStart = skipTypeArguments(tag, open.length)
    const tagEnd = findMarkupTagEnd(tag, attributesStart, true)

    if (tagEnd === -1) continue

    if (parseMarkupAttributes(tag, attributesStart, tagEnd).some(attribute => attribute.name === 'hidden')) return true
  }

  return false
}

const tourSetsHidden = (source: string): boolean => tourTagNames(source).some(name => tagSetsHidden(source, name))

const tourHiddenReview: BehaviorReview = {
  anchor: 'legacy-web-hooks',
  example: '<Tour defaultOpen steps={steps} /> or <Tour open={open} onOpenChange={setOpen} steps={steps} />.',
  message: 'React Tour no longer opens or closes through hidden; TourProps omits hidden.',
  rule: 'v6-tour-hidden-review',
  verification: 'Open and close the tour and confirm it starts in the intended state.'
}

const textReviews: readonly TextSignalReview[] = [
  {
    anchor: 'legacy-web-hooks',
    example: 'Rename data-ui-theme-hue to data-ui-theme-brand-hue on the theme builder root or its hue input.',
    message: 'Theme builders no longer read data-ui-theme-hue.',
    rule: 'v6-removed-theme-hue-attribute',
    signals: ['data-ui-theme-hue'],
    verification: 'Load the theme builder and confirm it starts from the intended brand hue.'
  },
  {
    anchor: 'legacy-web-hooks',
    example: '<button class="ui-toggle" aria-pressed="true"> or data-state="on" on toolbar commands.',
    message: 'The stylesheet no longer styles the legacy .ui-toggle--pressed class.',
    rule: 'v6-removed-toggle-pressed-class',
    signals: ['ui-toggle--pressed'],
    verification: 'Toggle each control and confirm its pressed look and announced state.'
  },
  {
    anchor: '4-review-the-new-default-appearance',
    example: '.ui-button:disabled { … } matches a disabled native Lumen button.',
    message:
      'A Button that renders a native button no longer carries ui-button--disabled; React Button asChild and lumen-button keep it.',
    rule: 'v6-button-disabled-class-review',
    signals: ['ui-button--disabled'],
    verification: 'Disable and re-enable each native button, including from scripts, and check its look and tests.'
  },
  themeToggleTextReview,
  {
    ...treeReview,
    markupOrScriptOnly: true,
    // Element boundaries keep lumen-tree-grid and lumen-tree-select out.
    signals: ['<lumen-tree>', '<lumen-tree ', '<lumen-tree\n', '<lumen-tree\r', '<lumen-tree\t', '<lumen-tree/']
  }
]

/** Reads a named value import from a React subpath only when the module is mentioned at all. */
const importsFromReactSubpath = (source: string, file: string, subpath: string, name: string): boolean => {
  const path = `@santi020k/lumen-react/${subpath}`

  return source.includes(path) && readNamedValueImports(source, file, path).includes(name)
}

const importReviews = (source: string, file: string): LumenDiagnosticFinding[] => {
  const imports = readComponentImports(source, file)
  const reactComponents = new Set(imports.react.components)
  const reactRootNames = new Set(imports.react.rootNames)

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

  // The React ThemeToggle component is a presentational button; useThemeToggle owns storage.
  const usesThemeToggle =
    reactRootNames.has('useThemeToggle') ||
    importsFromReactSubpath(source, file, 'hooks', 'useThemeToggle') ||
    imports.elements.components.includes('ThemeToggle')

  if (usesThemeToggle) findings.push(behaviorFinding(file, themeToggleReview))

  if (reactComponents.has('Tree') || imports.elements.components.includes('Tree')) {
    findings.push(behaviorFinding(file, treeReview))
  }

  if (
    reactRootNames.has('DataTableView') ||
    importsFromReactSubpath(source, file, 'components/data-table-view', 'DataTableView')
  ) {
    findings.push(behaviorFinding(file, dataTableViewReview))
  }

  if (reactComponents.has('DataTable') && (source.includes('onSortChange') || source.includes('onSortingChange'))) {
    findings.push(behaviorFinding(file, tableSortReview))
  }

  if (reactComponents.has('Tour') && tourSetsHidden(source)) {
    findings.push(behaviorFinding(file, tourHiddenReview))
  }

  return findings
}

/**
 * Review imports, including aliases and selective entry points, without guessing callback behavior.
 * Stylesheets, markup and scripts are also checked for removed class, attribute and event names.
 */
export const findLumen6BehaviorReviews = (source: string, file: string): LumenDiagnosticFinding[] => {
  const stylesheet = /\.(?:css|scss|less)$/u.test(file)
  const findings = stylesheet ? [] : importReviews(source, file)
  const rules = new Set(findings.map(finding => finding.rule))

  for (const review of textReviews) {
    if ((stylesheet && review.markupOrScriptOnly) || rules.has(review.rule)) continue

    if (review.signals.some(signal => source.includes(signal))) {
      findings.push(textFinding(file, review))
      rules.add(review.rule)
    }
  }

  return findings
}
