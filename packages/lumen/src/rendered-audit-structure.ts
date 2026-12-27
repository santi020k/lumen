/**
 * Structure checks for `lumen audit-rendered`: inaccessible controls and uneven sibling spacing.
 *
 * `measureStructureInPage` and `createStructureKit` are serialized into the page with
 * `Function.prototype.toString`, so each must stay self-contained: no imports, module constants or
 * helpers from outside its own body. The page receives both kits as arguments.
 */
import type { RenderedAuditCheck } from './rendered-audit-options.js'
import type { PolishMeasure } from './rendered-audit-polish.js'
import { createPolishKit, type PolishPathSegment } from './rendered-audit-polish-kit.js'

const controlFindingKinds = [
  'unnamed',
  'not-focusable',
  'positive-tabindex',
  'hidden-focusable',
  'click-without-role'
] as const

export type ControlFindingKind = (typeof controlFindingKinds)[number]

export interface ControlFinding {
  kind: ControlFindingKind
  path: string
  control: string
  count: number
}

export interface ControlAudit {
  examined: number
  total: number
  findings: ControlFinding[]
  scanLimitReached: boolean
}

export interface SpacingFinding {
  path: string
  axis: 'row' | 'column'
  expected: string
  outliers: string[]
  gaps: number
  uneven: number
  count: number
}

export interface SpacingAudit {
  containers: number
  total: number
  findings: SpacingFinding[]
  gaps: PolishMeasure
  scanLimitReached: boolean
}

export interface StructureMeasurement {
  controls: ControlAudit | null
  spacing: SpacingAudit | null
}

export interface StructureChecks {
  controls: boolean
  spacing: boolean
}

export interface StructureLimits {
  /** Elements visited by any one scan. */
  elements: number
  /** Children read per flex or grid container; larger containers are skipped. */
  children: number
  /** Flex and grid containers measured. */
  containers: number
  /** Descendants visited while looking for a control's name; past it the control counts as named. */
  nameNodes: number
  findings: number
  values: number
}

/** A flex or grid item's box in viewport pixels. */
interface Item {
  left: number
  right: number
  top: number
  bottom: number
}

export interface StructurePageInput {
  checks: StructureChecks
  limits: StructureLimits
}

export const structureLimits: StructureLimits = {
  elements: 20000,
  children: 200,
  containers: 2000,
  nameNodes: 200,
  findings: 100,
  values: 20
}

/** Findings printed per check in text output. JSON keeps up to `structureLimits.findings`. */
const structureTextFindingLimit = 20

/** Inaccessible controls always run. Spacing belongs to the consistency check and `--skip consistency` turns it off. */
export const structureChecksFor = (skip: readonly RenderedAuditCheck[]): StructureChecks => ({
  controls: true,
  spacing: !skip.includes('consistency')
})

/** Pure helpers shared by Node and the page. Keep the body self-contained; it is serialized. */
export const createStructureKit = () => {
  /** Parses a `tabindex` value as HTML does: optional sign, then digits. Returns null when invalid. */
  const parseTabIndex = (value: string | null | undefined): number | null => {
    if (value === null || value === undefined) return null

    const text = value.trim()

    if (!text || text.length > 12) return null

    let index = 0
    let sign = 1

    if (text.startsWith('-') || text.startsWith('+')) {
      sign = text.startsWith('-') ? -1 : 1

      index = 1
    }

    let digits = ''

    for (; index < text.length; index += 1) {
      const code = text.charCodeAt(index)

      if (code < 48 || code > 57) break

      digits += text.charAt(index)
    }

    return digits ? sign * Number(digits) : null
  }

  /**
   * Finds gaps that break a container's prevailing rhythm. A strict majority of gaps must agree within
   * one pixel. Gaps that differ from it by `tolerance` pixels or more are outliers, except much larger
   * gaps, which read as an intentional split such as a spacer pushing items apart. Flush layouts with
   * no prevailing gap are left alone.
   */
  const unevenGaps = (
    gaps: readonly number[],
    tolerance = 4,
    minimumGaps = 3
  ): { expected: number; outliers: number[]; uneven: number } | null => {
    if (gaps.length < minimumGaps) return null

    const rounded = gaps.map(gap => Math.round(gap))
    const counts = new Map<number, number>()

    for (const gap of rounded) counts.set(gap, (counts.get(gap) ?? 0) + 1)

    let expected = 0
    let support = 0

    for (const [value, count] of counts) {
      const total = count + (counts.get(value - 1) ?? 0) + (counts.get(value + 1) ?? 0)

      if (total > support || (total === support && value < expected)) {
        support = total

        expected = value
      }
    }

    if (support < 2 || support * 2 <= rounded.length || expected < 2) return null

    const split = expected * 3 + 24
    const outliers = new Set<number>()
    let uneven = 0

    for (const gap of rounded) {
      if (Math.abs(gap - expected) < tolerance || gap > split) continue

      outliers.add(gap)

      uneven += 1
    }

    if (!uneven) return null

    return { expected, outliers: [...outliers].sort((first, second) => first - second), uneven }
  }

  return { parseTabIndex, unevenGaps }
}

/**
 * Measures controls and spacing on the loaded page. Serialized into the page by `structureScript`;
 * keep it self-contained. Reports element paths, tags, roles and pixel gaps, never page text,
 * attribute values or form values.
 */
const measureStructureInPage = (
  createKit: typeof createPolishKit,
  createStructure: typeof createStructureKit,
  input: StructurePageInput
): StructureMeasurement => {
  const kit = createKit()
  const structure = createStructure()
  const root = document.documentElement
  const scope = document.body ?? root
  const { checks, limits } = input
  const shown = { checkVisibilityCSS: true }
  const paths = new Map<Element, string>()
  const noisyHints = ['data-ui-owner', 'data-ui-bound', 'data-ui-controlled']

  const segmentOf = (element: Element): PolishPathSegment => {
    let hint: PolishPathSegment['hint'] = null

    for (let index = 0; index < element.attributes.length && index < 40; index += 1) {
      const attribute = element.attributes.item(index)

      if (attribute?.name.startsWith('data-ui-') && !noisyHints.includes(attribute.name)) {
        hint = { name: attribute.name, value: attribute.value }

        break
      }
    }

    const classes: string[] = []

    for (const name of element.classList) {
      classes.push(name)

      if (classes.length >= 12) break
    }

    return { tag: element.localName, id: element.id, classes, hint }
  }

  const pathOf = (element: Element): string => {
    const cached = paths.get(element)

    if (cached !== undefined) return cached

    const segments: PolishPathSegment[] = []

    for (
      let current: Element | null = element;
      current && current !== document.body && current !== root && segments.length < 4;
      current = current.parentElement
    ) {
      const segment = segmentOf(current)

      segments.unshift(segment)

      if (segment.id) break
    }

    const path = kit.formatPath(segments)

    paths.set(element, path)

    return path
  }

  const attributeText = (element: Element, name: string): string => (element.getAttribute(name) ?? '').trim()

  const roleOf = (element: Element): string => {
    const value = attributeText(element, 'role').toLowerCase()
    const space = value.indexOf(' ')

    return space < 0 ? value : value.slice(0, space)
  }

  const describe = (element: Element): string => {
    const tag = kit.safeToken(element.localName, 24) ?? 'element'
    const role = kit.safeToken(roleOf(element), 24)
    const type = element instanceof HTMLInputElement ? kit.safeToken(element.type, 24) : null

    return [tag, type ? `type=${type}` : '', role ? `role=${role}` : ''].filter(Boolean).join(' ')
  }

  /** Rendered with a box and not inert. Opacity is ignored: transparent controls stay operable. */
  const isExposed = (element: Element): boolean => !element.closest('[inert]') && element.checkVisibility(shown)

  const pseudoHasContent = (element: Element): boolean => {
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(element, pseudo)
      const content = style.getPropertyValue('content')

      if (
        content &&
        !['none', 'normal', '""', "''"].includes(content) &&
        style.getPropertyValue('display') !== 'none'
      ) {
        return true
      }
    }

    return false
  }

  const hasText = (element: Element): boolean => (element.textContent ?? '').trim().length > 0

  const isLabelledBy = (element: Element): boolean => {
    const ids = attributeText(element, 'aria-labelledby')

    if (!ids) return false

    let checked = 0

    for (const id of ids.split(/\s+/u)) {
      checked += 1

      // A long reference list is treated as named rather than walked.
      if (checked > 16) return true

      const target = id ? document.getElementById(id) : null

      if (target && (hasText(target) || attributeText(target, 'aria-label'))) return true
    }

    return false
  }

  /** Looks for text a screen reader would read from the control's content. Errs toward "named". */
  const contentHasName = (control: Element): boolean => {
    const stack: Element[] = [control]
    let visited = 0

    for (let element = stack.pop(); element; element = stack.pop()) {
      visited += 1

      if (visited > limits.nameNodes) return true

      if (element !== control) {
        if (element.getAttribute('aria-hidden') === 'true' || element.hasAttribute('hidden')) continue

        if (attributeText(element, 'aria-label') || isLabelledBy(element)) return true

        if (['img', 'area', 'input'].includes(element.localName) && attributeText(element, 'alt')) return true

        if (attributeText(element, 'title')) return true

        if (element.localName === 'title' && element.parentElement?.localName === 'svg') {
          if (hasText(element)) return true

          continue
        }

        if (!element.checkVisibility()) continue
      }

      if (pseudoHasContent(element)) return true

      for (const child of element.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && (child.nodeValue ?? '').trim()) return true

        if (child instanceof Element) stack.push(child)
      }
    }

    return false
  }

  const contentRoles = [
    'button',
    'link',
    'checkbox',
    'radio',
    'switch',
    'tab',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'option',
    'treeitem'
  ]

  const fieldRoles = ['combobox', 'slider', 'spinbutton', 'textbox', 'searchbox', 'listbox']
  const controlRoles = [...contentRoles, ...fieldRoles]

  const hasName = (control: Element): boolean => {
    if (attributeText(control, 'aria-label') || isLabelledBy(control) || attributeText(control, 'title')) return true

    if (
      control instanceof HTMLInputElement ||
      control instanceof HTMLSelectElement ||
      control instanceof HTMLTextAreaElement ||
      control instanceof HTMLButtonElement
    ) {
      for (const label of control.labels ?? []) {
        if (attributeText(label, 'aria-label') || contentHasName(label)) return true
      }
    }

    if (control instanceof HTMLInputElement) {
      const type = control.type

      if (type === 'submit' || type === 'reset') return true

      if (type === 'button' && control.value.trim()) return true

      if (type === 'image') return Boolean(attributeText(control, 'alt') || control.value.trim())
    }

    if (attributeText(control, 'placeholder') || attributeText(control, 'aria-placeholder')) return true

    if (control.localName === 'area') return Boolean(attributeText(control, 'alt'))

    const role = roleOf(control)
    const fromContent = controlRoles.includes(role)
      ? contentRoles.includes(role)
      : ['a', 'button', 'summary'].includes(control.localName)

    return fromContent && contentHasName(control)
  }

  const isDisabled = (element: Element): boolean =>
    element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true'

  const nativelyFocusable = (element: Element): boolean => {
    const tag = element.localName

    if ((tag === 'a' || tag === 'area') && element.hasAttribute('href')) return true

    if (['button', 'input', 'select', 'textarea'].includes(tag)) {
      return !element.matches(':disabled') && !(element instanceof HTMLInputElement && element.type === 'hidden')
    }

    if (tag === 'iframe' || tag === 'summary') return true

    if ((tag === 'audio' || tag === 'video') && element.hasAttribute('controls')) return true

    const editable = element.getAttribute('contenteditable')

    return editable !== null && editable.toLowerCase() !== 'false'
  }

  const inTabOrder = (element: Element): boolean => {
    const tabIndex = structure.parseTabIndex(element.getAttribute('tabindex'))

    if (tabIndex !== null) return tabIndex >= 0 && !element.matches(':disabled')

    return nativelyFocusable(element)
  }

  const focusableSelector =
    'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable]'

  const compositeSelector = [
    'menu',
    'menubar',
    'listbox',
    'tablist',
    'radiogroup',
    'tree',
    'treegrid',
    'grid',
    'toolbar'
  ]
    .map(role => `[role="${role}"]`)
    .concat('[aria-activedescendant]')
    .join(', ')

  const focusGuardSelector = '[data-focus-guard], [data-radix-focus-guard], [data-focus-trap-sentinel]'
  const findingOrder: readonly ControlFindingKind[] = [
    'unnamed',
    'not-focusable',
    'hidden-focusable',
    'positive-tabindex',
    'click-without-role'
  ]

  let controls: ControlAudit | null = null

  if (checks.controls) {
    const findings = new Map<string, ControlFinding>()
    let examined = 0
    let scanLimitReached = false

    const record = (kind: ControlFindingKind, element: Element): void => {
      const path = pathOf(element)
      const control = describe(element)
      const key = `${kind}\n${path}\n${control}`
      const existing = findings.get(key)

      if (existing) existing.count += 1
      else findings.set(key, { kind, path, control, count: 1 })
    }

    const budget = (): boolean => {
      examined += 1

      if (examined <= limits.elements) return true

      scanLimitReached = true

      return false
    }

    const nativeControls = ['a[href]', 'area[href]', 'button', 'input', 'select', 'textarea', 'summary']
    const controlSelector = [...nativeControls, ...controlRoles.map(role => `[role="${role}"]`)].join(', ')

    for (const element of scope.querySelectorAll(controlSelector)) {
      if (!budget()) break

      if (element instanceof HTMLInputElement && element.type === 'hidden') continue

      if (element.localName === 'summary' && element.parentElement?.querySelector(':scope > summary') !== element) {
        continue
      }

      const role = roleOf(element)

      // Another explicit role, such as `img` or `separator`, is outside these checks.
      if (role && !controlRoles.includes(role) && role !== 'none' && role !== 'presentation') continue

      if (element.closest('[aria-hidden="true"]') || !isExposed(element)) continue

      if (!hasName(element)) record('unnamed', element)

      if (
        role &&
        role !== 'listbox' &&
        controlRoles.includes(role) &&
        !nativelyFocusable(element) &&
        !element.hasAttribute('tabindex') &&
        !isDisabled(element) &&
        !element.parentElement?.closest(compositeSelector) &&
        !element.querySelector(focusableSelector)
      ) {
        record('not-focusable', element)
      }
    }

    if (!scanLimitReached) {
      for (const element of scope.querySelectorAll('[tabindex]')) {
        if (!budget()) break

        const tabIndex = structure.parseTabIndex(element.getAttribute('tabindex'))

        if (tabIndex !== null && tabIndex > 0 && !element.matches(':disabled') && isExposed(element)) {
          record('positive-tabindex', element)
        }
      }
    }

    if (!scanLimitReached) {
      const seen = new Set<Element>()

      for (const container of scope.querySelectorAll('[aria-hidden="true"]')) {
        if (scanLimitReached) break

        if (!isExposed(container)) continue

        const candidates = [container, ...container.querySelectorAll(focusableSelector)]

        for (const element of candidates) {
          if (!budget()) break

          if (seen.has(element)) continue

          seen.add(element)

          if (!inTabOrder(element) || element.matches(focusGuardSelector) || !isExposed(element)) continue

          const rect = element.getBoundingClientRect()

          // Zero-size sentinels from focus-trap libraries return focus without being read.
          if (rect.width > 1 && rect.height > 1) record('hidden-focusable', element)
        }
      }
    }

    if (!scanLimitReached) {
      for (const element of scope.querySelectorAll('[onclick]')) {
        if (!budget()) break

        const role = roleOf(element)

        if (
          (role && role !== 'none' && role !== 'presentation' && role !== 'generic') ||
          ['label', 'body', 'form', 'option'].includes(element.localName) ||
          nativelyFocusable(element) ||
          element.querySelector(focusableSelector) ||
          element.closest('[aria-hidden="true"]') ||
          !isExposed(element)
        ) {
          continue
        }

        record('click-without-role', element)
      }
    }

    const list = [...findings.values()].sort(
      (first, second) =>
        findingOrder.indexOf(first.kind) - findingOrder.indexOf(second.kind) || second.count - first.count
    )

    controls = { examined, total: list.length, findings: list.slice(0, limits.findings), scanLimitReached }
  }

  let spacing: SpacingAudit | null = null

  if (checks.spacing) {
    const findings = new Map<string, SpacingFinding>()
    const gapCounts = new Map<string, number>()
    const elements = scope.getElementsByTagName('*')
    let containers = 0
    let scanLimitReached = false

    const overlaps = (first: Item, second: Item, axis: 'row' | 'column'): boolean =>
      axis === 'row'
        ? Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 0
        : Math.min(first.right, second.right) - Math.max(first.left, second.left) > 0

    /** Reads in-flow items, or null when the container holds something that would skew the gaps. */
    const itemsOf = (container: Element): Item[] | null => {
      if (container.children.length > limits.children || pseudoHasContent(container)) return null

      for (const node of container.childNodes) {
        if (node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? '').trim()) return null
      }

      const items: Item[] = []

      for (const child of container.children) {
        if (!child.checkVisibility()) continue

        const style = getComputedStyle(child)
        const position = style.getPropertyValue('position')
        const transform = style.getPropertyValue('transform')

        if (position === 'absolute' || position === 'fixed') continue

        if (style.getPropertyValue('display') === 'contents' || (transform && transform !== 'none')) return null

        const rect = child.getBoundingClientRect()

        if (rect.width <= 1 && rect.height <= 1) continue

        items.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom })
      }

      return items
    }

    const axisOf = (items: readonly Item[]): 'row' | 'column' | null => {
      const [first] = items

      if (!first) return null

      if (items.every(item => overlaps(first, item, 'row'))) return 'row'

      return items.every(item => overlaps(first, item, 'column')) ? 'column' : null
    }

    for (let index = 0; index < elements.length; index += 1) {
      if (index >= limits.elements || containers >= limits.containers) {
        scanLimitReached = true

        break
      }

      const container = elements.item(index)

      if (!container) continue

      const display = getComputedStyle(container).getPropertyValue('display')

      if (!['flex', 'inline-flex', 'grid', 'inline-grid'].includes(display) || !container.checkVisibility()) continue

      const items = itemsOf(container)

      if (!items || items.length < 4) continue

      const axis = axisOf(items)

      if (!axis) continue

      const start = (item: Item): number => (axis === 'row' ? item.left : item.top)
      const end = (item: Item): number => (axis === 'row' ? item.right : item.bottom)
      const ordered = [...items].sort((first, second) => start(first) - start(second))
      const gaps: number[] = []
      let overlapping = false

      for (let position = 1; position < ordered.length; position += 1) {
        const previous = ordered[position - 1]
        const current = ordered[position]

        if (!previous || !current) continue

        const gap = start(current) - end(previous)

        if (gap < -0.5) {
          overlapping = true

          break
        }

        gaps.push(Math.max(0, gap))
      }

      if (overlapping) continue

      containers += 1

      for (const gap of gaps) kit.increment(gapCounts, kit.formatPixels(Math.round(gap)))

      const result = structure.unevenGaps(gaps)

      if (!result) continue

      const path = pathOf(container)
      const expected = kit.formatPixels(result.expected)
      const outliers = result.outliers.slice(0, 4).map(gap => kit.formatPixels(gap))
      const key = `${path}\n${axis}\n${expected}\n${outliers.join(' ')}`
      const existing = findings.get(key)

      if (existing) existing.count += 1
      else findings.set(key, { path, axis, expected, outliers, gaps: gaps.length, uneven: result.uneven, count: 1 })
    }

    const list = [...findings.values()].sort(
      (first, second) => second.count - first.count || second.uneven - first.uneven
    )

    spacing = {
      containers,
      total: list.length,
      findings: list.slice(0, limits.findings),
      gaps: kit.summarizeCounts(gapCounts, limits.values, true),
      scanLimitReached
    }
  }

  return { controls, spacing }
}

/** Builds the page expression that runs the structure checks with both kits. */
export const structureScript = (input: StructurePageInput): string =>
  `(${measureStructureInPage.toString()})(${createPolishKit.toString()}, ${createStructureKit.toString()}, ${JSON.stringify(
    input
  )})`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const textValue = (value: unknown, maximum = 300): string => (typeof value === 'string' ? value.slice(0, maximum) : '')

const numberValue = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

const records = (value: unknown, limit: number): Record<string, unknown>[] => {
  const items: unknown[] = Array.isArray(value) ? value : []

  return items.slice(0, limit).filter(isRecord)
}

const isControlKind = (value: unknown): value is ControlFindingKind =>
  typeof value === 'string' && (controlFindingKinds as readonly string[]).includes(value)

const normalizeControls = (value: unknown, limits: StructureLimits): ControlAudit | null => {
  if (!isRecord(value)) return null

  return {
    examined: numberValue(value.examined),
    total: numberValue(value.total),
    findings: records(value.findings, limits.findings).flatMap(entry =>
      isControlKind(entry.kind)
        ? [
            {
              kind: entry.kind,
              path: textValue(entry.path),
              control: textValue(entry.control, 80),
              count: numberValue(entry.count)
            }
          ]
        : []
    ),
    scanLimitReached: value.scanLimitReached === true
  }
}

const normalizeSpacing = (value: unknown, limits: StructureLimits): SpacingAudit | null => {
  if (!isRecord(value)) return null

  const gaps = isRecord(value.gaps) ? value.gaps : {}

  const outliersOf = (entry: Record<string, unknown>): string[] => {
    const items: unknown[] = Array.isArray(entry.outliers) ? entry.outliers : []

    return items
      .slice(0, 4)
      .map(outlier => textValue(outlier, 24))
      .filter(Boolean)
  }

  return {
    containers: numberValue(value.containers),
    total: numberValue(value.total),
    findings: records(value.findings, limits.findings).map(
      (entry): SpacingFinding => ({
        path: textValue(entry.path),
        axis: entry.axis === 'column' ? 'column' : 'row',
        expected: textValue(entry.expected, 24),
        outliers: outliersOf(entry),
        gaps: numberValue(entry.gaps),
        uneven: numberValue(entry.uneven),
        count: numberValue(entry.count)
      })
    ),
    gaps: {
      distinct: numberValue(gaps.distinct),
      values: records(gaps.values, limits.values).map(entry => ({
        value: textValue(entry.value, 24),
        count: numberValue(entry.count)
      }))
    },
    scanLimitReached: value.scanLimitReached === true
  }
}

/** Bounds and type-checks a measurement returned by the page, which is untrusted input. */
export const normalizeStructureMeasurement = (
  value: unknown,
  limits: StructureLimits = structureLimits
): StructureMeasurement => {
  const source = isRecord(value) ? value : {}

  return { controls: normalizeControls(source.controls, limits), spacing: normalizeSpacing(source.spacing, limits) }
}

/** Inaccessible controls are findings. Uneven spacing is information: layout intent can't be inferred. */
export const structureHasFindings = (measurement: StructureMeasurement): boolean =>
  (measurement.controls?.total ?? 0) > 0

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${String(count)} ${count === 1 ? singular : pluralForm}`

const times = (count: number): string => (count > 1 ? ` x${String(count)}` : '')

const controlLabels: Readonly<Record<ControlFindingKind, string>> = {
  unnamed: 'Unnamed control',
  'not-focusable': 'Not keyboard focusable',
  'positive-tabindex': 'Positive tabindex',
  'hidden-focusable': 'Focusable inside aria-hidden',
  'click-without-role': 'Click handler without role or focus'
}

const withMore = (lines: string[], total: number, limit: number, label: string): string[] => {
  const shown = lines.slice(0, limit)
  const hidden = Math.max(0, total - shown.length)

  return hidden ? [...shown, `  +${String(hidden)} more ${label}`] : shown
}

const controlLines = (controls: ControlAudit, limit: number): string[] => [
  `Controls: ${plural(controls.total, 'inaccessible control')} (${String(controls.examined)} examined${
    controls.scanLimitReached ? ', scan limit reached' : ''
  })`,
  ...withMore(
    controls.findings.map(
      finding => `  ${controlLabels[finding.kind]}: ${finding.path} (${finding.control})${times(finding.count)}`
    ),
    controls.total,
    limit,
    'inaccessible controls'
  )
]

const spacingLines = (spacing: SpacingAudit, limit: number): string[] => {
  const values = spacing.gaps.values.map(entry => `${entry.value}${times(entry.count)}`).slice(0, 8)
  const hiddenValues = Math.max(0, spacing.gaps.distinct - values.length)

  return [
    `Spacing: ${plural(spacing.total, 'uneven gap')} (${plural(spacing.containers, 'flex/grid container')} measured${
      spacing.scanLimitReached ? ', scan limit reached' : ''
    })`,
    ...withMore(
      spacing.findings.map(
        finding =>
          `  Uneven gap: ${finding.path} (${finding.axis}): ${finding.expected} expected, ${finding.outliers.join(
            ', '
          )} in ${String(finding.uneven)} of ${String(finding.gaps)} gaps${times(finding.count)}`
      ),
      spacing.total,
      limit,
      'uneven gaps'
    ),
    `  Sibling gaps: ${String(spacing.gaps.distinct)} distinct${
      values.length ? `: ${[...values, ...(hiddenValues ? [`+${String(hiddenValues)} more`] : [])].join(', ')}` : ''
    }`
  ]
}

/** Text output for the structure checks: controls first, then spacing. */
export const formatStructure = (measurement: StructureMeasurement, limit = structureTextFindingLimit): string[] => [
  ...(measurement.controls ? controlLines(measurement.controls, limit) : []),
  ...(measurement.spacing ? spacingLines(measurement.spacing, limit) : [])
]
