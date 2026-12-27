import {
  bindLumenSeatMap,
  createLumenSeatMapView,
  findClosestLumenSeat,
  type LumenSeatCapacityOptions,
  type LumenSeatMapLabels,
  type LumenSeatMapView,
  type LumenSeatMapViewGroup,
  type LumenSeatMapViewMark,
  type LumenSeatMapViewSeat,
  type LumenSeatRow,
  type LumenSeatSection,
  type LumenSeatTier,
  normalizeLumenSeatSections,
  resolveLumenSeatMapLabels
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export const lumenSeatMapElementConfig = {
  baseClassName: 'ui-seat-map',
  observedAttributes: [
    'capacity',
    'default-value',
    'disabled',
    'label',
    'labels',
    'layout',
    'max',
    'name',
    'plan',
    'read-only',
    'required',
    'rows',
    'sections',
    'show-key',
    'show-summary',
    'size',
    'stage',
    'tiers'
  ],
  tagName: 'lumen-seat-map'
} as const satisfies LumenElementConfig

/** Seats that stay in the page while the data around them changes. */
interface SeatParts {
  input: HTMLInputElement | undefined
  node: HTMLElement
}

interface MapParts {
  groups: Map<string, HTMLElement>
  key: HTMLElement
  legend: HTMLElement
  plan: HTMLElement
  root: HTMLElement
  seats: Map<string, SeatParts>
  summary: HTMLElement
  viewport: HTMLElement
}

const readJson = (value: string | null): unknown => {
  try {
    return value === null ? undefined : JSON.parse(value)
  } catch {
    return undefined
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isOptional = (value: unknown, type: 'number' | 'string'): boolean => value === undefined || typeof value === type

const isCapacity = (value: unknown): value is LumenSeatCapacityOptions =>
  isRecord(value) &&
  typeof value.total === 'number' &&
  [value.blocked, value.held, value.rows, value.taken].every(count => isOptional(count, 'number'))

const isTier = (value: unknown): value is LumenSeatTier =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.label === 'string' &&
  isOptional(value.price, 'string') &&
  (value.tone === undefined || value.tone === 'accent' || value.tone === 'brand' || value.tone === 'neutral')

/** Anything but a list counts as not given, so the next source of seats can apply. */
const readList = (value: unknown): readonly unknown[] | undefined => (Array.isArray(value) ? value : undefined)

/** Ids are text, and JSON often carries them as numbers. */
const parseIds = (value: unknown): string[] =>
  (readList(value) ?? []).filter(id => typeof id === 'string' || typeof id === 'number').map(String)

/**
 * Gives a parent exactly these nodes in this order. Nodes that keep their place aren't taken out of the
 * page, because a removed control loses the focus.
 */
const setChildren = (parent: HTMLElement, nodes: readonly Node[]): void => {
  const kept = new Set(nodes)

  for (const child of [...parent.childNodes]) if (!kept.has(child)) child.remove()

  let next: Node | null = parent.firstChild

  for (const node of nodes) {
    if (node === next) next = next.nextSibling
    else parent.insertBefore(node, next)
  }
}

/** The focused element inside a node, also in a shadow root, where the document only knows the host. */
const readFocused = (node: HTMLElement): HTMLElement | undefined => {
  const scope = node.getRootNode()
  const active = scope instanceof Document || scope instanceof ShadowRoot ? scope.activeElement : null

  return active instanceof HTMLElement && node.contains(active) ? active : undefined
}

const setPosition = (node: HTMLElement, { x, y }: { x: string; y: string }): void => {
  node.style.setProperty('--ui-seat-x', x)

  node.style.setProperty('--ui-seat-y', y)
}

const setStatus = (
  node: HTMLElement,
  { accessible, status, tone }: Pick<LumenSeatMapViewSeat, 'accessible' | 'status' | 'tone'>
): void => {
  setAttributeIfChanged(node, 'data-status', status)

  setAttributeIfChanged(node, 'data-tier-tone', tone ?? null)

  setAttributeIfChanged(node, 'data-accessible', accessible ? '' : null)
}

/**
 * `<lumen-seat-map>` picks or shows places. It renders a native fieldset of checkboxes as its light DOM
 * children, so the seats belong to the form around it, and a figure without controls when it is read-only.
 *
 * `sections`, `rows`, `tiers`, `capacity` and `labels` take data as properties or JSON attributes. New
 * data updates the seats in place: the visitor keeps the seats that are still free, the focus and the
 * scroll position. `value` reads and sets the selection. A choice dispatches `ui:seat-map-change` with
 * `detail.selected`; setting `value` doesn't.
 */
export class LumenSeatMapElement extends LumenElement {
  static override config = lumenSeatMapElementConfig

  #capacity: LumenSeatCapacityOptions | undefined
  #isReady = false
  #labels: Partial<LumenSeatMapLabels> | undefined
  #parts: MapParts | undefined
  /** A selection that no input shows yet, because the seats haven't arrived or the map is read-only. */
  #pending: readonly string[] | undefined
  #rows: readonly LumenSeatRow[] | undefined
  #sections: readonly LumenSeatSection[] | undefined
  #tiers: readonly LumenSeatTier[] | undefined
  #unbind: (() => void) | undefined

  /** The first one given wins: sections, rows, the `plan` attribute, then capacity. */
  get sections(): readonly LumenSeatSection[] | undefined {
    if (this.#sections) return this.#sections

    const sections = readList(readJson(this.getAttribute('sections')))

    return sections && normalizeLumenSeatSections(sections)
  }

  set sections(value: readonly LumenSeatSection[] | undefined) {
    this.#sections = value

    this.#render()
  }

  get rows(): readonly LumenSeatRow[] | undefined {
    if (this.#rows) return this.#rows

    const rows = readList(readJson(this.getAttribute('rows')))

    return rows && normalizeLumenSeatSections([{ id: 'main', rows }]).flatMap(section => section.rows)
  }

  set rows(value: readonly LumenSeatRow[] | undefined) {
    this.#rows = value

    this.#render()
  }

  get tiers(): readonly LumenSeatTier[] | undefined {
    return this.#tiers ?? readList(readJson(this.getAttribute('tiers')))?.filter(isTier)
  }

  set tiers(value: readonly LumenSeatTier[] | undefined) {
    this.#tiers = value

    this.#render()
  }

  /** A count such as "52 of 80". It is always read-only. */
  get capacity(): LumenSeatCapacityOptions | undefined {
    const value = this.#capacity ?? readJson(this.getAttribute('capacity'))

    return isCapacity(value) ? value : undefined
  }

  set capacity(value: LumenSeatCapacityOptions | undefined) {
    this.#capacity = value

    this.#render()
  }

  /** Copy with English defaults. Setting it takes only the labels to change. */
  get labels(): LumenSeatMapLabels {
    return resolveLumenSeatMapLabels(this.#labels ?? readJson(this.getAttribute('labels')))
  }

  set labels(value: Partial<LumenSeatMapLabels> | undefined) {
    this.#labels = value

    this.#render()
  }

  /** Ids of the selected seats, in map order. */
  get value(): string[] {
    const inputs = this.#inputs

    if (this.#pending || inputs.length === 0) return [...(this.#pending ?? this.#defaultValue)]

    return inputs.filter(input => input.checked).map(input => input.value)
  }

  set value(value: readonly string[]) {
    const previous = this.value

    this.#pending = parseIds(value)

    this.#render()

    const next = this.value
    const isChanged = previous.length !== next.length || previous.some((id, index) => id !== next[index])

    // A fresh controller takes the new selection as its starting point, so it reports no change.
    if (this.#unbind && isChanged) this.#bind()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.#isReady = true

    this.#render()

    if (!this.#unbind) this.#bind()
  }

  override disconnectedCallback(): void {
    this.#isReady = false

    this.#release()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue === value) return

    // The latest data wins, whether it came through the property or the attribute.
    if (name === 'capacity') this.#capacity = undefined

    if (name === 'labels') this.#labels = undefined

    if (name === 'rows') this.#rows = undefined

    if (name === 'sections') this.#sections = undefined

    if (name === 'tiers') this.#tiers = undefined

    this.#render()
  }

  /** The fieldset or figure carries the classes, so the shared styles apply to the same markup everywhere. */
  protected override get classNameTarget(): HTMLElement {
    return this.#parts?.root ?? this
  }

  get #defaultValue(): string[] {
    return parseIds(readJson(this.getAttribute('default-value')))
  }

  get #inputs(): HTMLInputElement[] {
    return [...(this.#parts?.root.querySelectorAll<HTMLInputElement>('.ui-seat-map__input') ?? [])]
  }

  /** What the visitor or a script chose, or undefined while every seat still has its default. */
  get #chosen(): string[] | undefined {
    const inputs = this.#inputs

    return inputs.some(input => input.checked !== input.defaultChecked)
      ? inputs.filter(input => input.checked).map(input => input.value)
      : undefined
  }

  #isOn(name: string): boolean {
    return this.hasAttribute(name) && this.getAttribute(name) !== 'false'
  }

  #release(): void {
    this.#unbind?.()

    this.#unbind = undefined
  }

  #bind(): void {
    this.#release()

    const root = this.#parts?.root

    if (root?.hasAttribute('data-ui-seat-map')) this.#unbind = bindLumenSeatMap(root)
  }

  #render(): void {
    if (!this.#isReady) return

    const chosen = this.#pending ?? this.#chosen
    const defaults = this.#defaultValue
    const focused = readFocused(this)
    const previousRoot = this.#parts?.root
    const stage = this.getAttribute('stage') ?? undefined
    const view = createLumenSeatMapView({
      capacity: this.capacity,
      label: this.getAttribute('label') ?? '',
      labels: this.labels,
      layout: this.getAttribute('layout'),
      max: this.getAttribute('max'),
      plan: this.getAttribute('plan') ?? undefined,
      readOnly: this.#isOn('read-only'),
      rows: this.rows,
      sections: this.sections,
      selected: chosen ?? defaults,
      stage: stage === 'false' ? false : stage,
      tiers: this.tiers
    })
    const parts = this.#prepareParts(view.readOnly)

    this.#pending = view.readOnly || view.groups.length === 0 ? chosen : undefined

    this.#writeRoot(parts, view)

    this.#writePlan(parts, view, new Set(defaults))

    if (parts.root !== previousRoot) this.#bind()

    if (focused && !readFocused(this)) this.#restoreFocus(focused, parts, view)
  }

  /**
   * A seat that moves to another row leaves the page for a moment and loses the focus, so the controller
   * can't see that it had it. When it was taken as well, or removed, a free seat or the plan gets the focus.
   */
  #restoreFocus(focused: HTMLElement, { seats, viewport }: MapParts, view: LumenSeatMapView): void {
    const isFree = (id: string): boolean => seats.get(id)?.input?.disabled === false
    const targets = [focused]

    if (focused instanceof HTMLInputElement) {
      const next =
        findClosestLumenSeat(view.geometry, focused.value, isFree) ?? view.selected[0] ?? [...seats.keys()].find(isFree)

      const input = next === undefined ? undefined : seats.get(next)?.input

      if (input) targets.push(input)
    }

    // The browser ignores a control that is removed, unavailable or in a disabled fieldset.
    for (const target of [...targets, viewport]) {
      target.focus({ preventScroll: true })

      if (readFocused(this)) return
    }
  }

  /** The parts stay for the life of the element, unless it changes between a fieldset and a figure. */
  #prepareParts(readOnly: boolean): MapParts {
    const tag = readOnly ? 'figure' : 'fieldset'

    if (this.#parts?.root.localName === tag) return this.#parts

    this.#release()

    const parts: MapParts = {
      groups: new Map(),
      key: this.#create('div', 'key', 'seat-map-key'),
      legend: this.#create(readOnly ? 'figcaption' : 'legend', 'legend'),
      plan: this.#create('div', 'plan', 'seat-map-plan'),
      root: this.ownerDocument.createElement(tag),
      seats: new Map(),
      summary: this.#create('output', 'summary', 'seat-map-summary'),
      viewport: this.#create('div', 'viewport', 'seat-map-viewport')
    }

    parts.root.dataset.slot = 'seat-map'

    parts.root.setAttribute(readOnly ? 'data-readonly' : 'data-ui-seat-map', '')

    parts.key.setAttribute('aria-hidden', 'true')

    if (readOnly) parts.plan.setAttribute('role', 'img')

    parts.viewport.setAttribute('role', 'region')

    parts.viewport.tabIndex = 0

    parts.viewport.append(parts.plan)

    this.#parts = parts

    // Moves the classes from the host or the previous root to this one.
    super.attributeChangedCallback()

    setChildren(this, [parts.root])

    return parts
  }

  #create(tag: string, name: string, slot?: string): HTMLElement {
    const element = this.ownerDocument.createElement(tag)

    element.className = `ui-seat-map__${name}`

    if (slot) element.dataset.slot = slot

    return element
  }

  #createText(name: string, text: string): HTMLElement {
    const element = this.#create('span', name)

    element.setAttribute('aria-hidden', 'true')

    element.textContent = text

    return element
  }

  #createMark(name: string, mark: LumenSeatMapViewMark): HTMLElement {
    const element = this.#createText(name, mark.text)

    setPosition(element, mark)

    return element
  }

  #writeRoot({ key, legend, root, summary, viewport }: MapParts, view: LumenSeatMapView): void {
    const label = this.getAttribute('label') ?? ''
    const size = this.getAttribute('size')
    const showsKey = this.getAttribute('show-key') !== 'false' && view.key.length > 0

    setAttributeIfChanged(root, 'data-layout', view.layout)

    setAttributeIfChanged(root, 'data-size', size === 'sm' || size === 'lg' ? size : 'md')

    if (!view.readOnly) this.#writeRules(root, view.max)

    if (legend.textContent !== label) legend.textContent = label

    setAttributeIfChanged(viewport, 'aria-label', label)

    setChildren(
      key,
      showsKey
        ? view.key.map(item => {
            const entry = this.#create('span', 'key-item')
            const mark = this.#create('span', 'seat')

            setStatus(mark, item)

            mark.append(this.#create('span', 'dot'))

            entry.append(mark, item.text)

            return entry
          })
        : []
    )

    summary.classList.toggle('ui-sr-only', this.getAttribute('show-summary') === 'false')

    if (summary.textContent !== view.summary) summary.textContent = view.summary

    setChildren(root, [legend, viewport, ...(showsKey ? [key] : []), summary])
  }

  /** What the controller reads from the root. */
  #writeRules(root: HTMLElement, max: number | undefined): void {
    const { full, none, required, selected } = this.labels

    setAttributeIfChanged(root, 'data-full-label', full)

    setAttributeIfChanged(root, 'data-none-label', none)

    setAttributeIfChanged(root, 'data-required-label', required)

    setAttributeIfChanged(root, 'data-selected-label', selected)

    setAttributeIfChanged(root, 'data-max', max?.toString() ?? null)

    setAttributeIfChanged(root, 'data-required', this.#isOn('required') ? '' : null)

    setAttributeIfChanged(root, 'disabled', this.#isOn('disabled') ? '' : null)
  }

  #writePlan(parts: MapParts, view: LumenSeatMapView, defaults: ReadonlySet<string>): void {
    const { plan } = parts
    const previousGroups = parts.groups
    const previousSeats = parts.seats

    parts.groups = new Map()

    parts.seats = new Map()

    plan.style.setProperty('--ui-seat-map-width', view.width)

    plan.style.setProperty('--ui-seat-map-height', view.height)

    if (view.readOnly) setAttributeIfChanged(plan, 'aria-label', view.planName)

    for (const group of view.groups) {
      const seats = group.seats.map(seat => {
        const seatParts = previousSeats.get(seat.id) ?? this.#createSeat(seat.id, view.readOnly)

        parts.seats.set(seat.id, seatParts)

        this.#writeSeat(seatParts, seat, defaults.has(seat.id))

        return seatParts.node
      })

      parts.groups.set(group.key, this.#writeGroup(previousGroups.get(group.key), group, seats))
    }

    const tables = view.tables.map(table => {
      const mark = this.#createMark('table', table)

      mark.style.setProperty('--ui-seat-radius', table.radius)

      return mark
    })

    setChildren(plan, [
      ...(view.stage ? [this.#createText('stage', view.stage)] : []),
      ...view.columnLabels.map(mark => this.#createMark('column-label', mark)),
      ...tables,
      ...parts.groups.values()
    ])
  }

  #writeGroup(
    current: HTMLElement | undefined,
    { label, name, notes }: LumenSeatMapViewGroup,
    seats: readonly HTMLElement[]
  ): HTMLElement {
    const group = current ?? this.#create('div', 'row')

    if (!current) group.setAttribute('role', 'group')

    setAttributeIfChanged(group, 'aria-label', name)

    setChildren(group, [
      ...(label ? [this.#createMark('row-label', label)] : []),
      ...notes.map(note => this.#createMark('note', note)),
      ...seats
    ])

    return group
  }

  #createSeat(id: string, readOnly: boolean): SeatParts {
    const node = this.#create(readOnly ? 'span' : 'label', 'seat')
    const dot = this.#create('span', 'dot')

    node.dataset.seat = id

    dot.setAttribute('aria-hidden', 'true')

    if (readOnly) {
      node.append(dot)

      return { input: undefined, node }
    }

    const input = this.ownerDocument.createElement('input')

    input.className = 'ui-seat-map__input'

    input.type = 'checkbox'

    input.value = id

    node.append(input, dot)

    return { input, node }
  }

  #writeSeat({ input, node }: SeatParts, seat: LumenSeatMapViewSeat, isDefault: boolean): void {
    setStatus(node, seat)

    setPosition(node, seat)

    if (!input) return

    setAttributeIfChanged(input, 'aria-label', seat.name)

    setAttributeIfChanged(input, 'name', this.getAttribute('name'))

    setAttributeIfChanged(input, 'disabled', seat.disabled ? '' : null)

    // A form reset returns to the default seats, except to one that was taken in the meantime.
    input.defaultChecked = isDefault && !seat.disabled

    if (input.checked !== seat.checked) input.checked = seat.checked
  }
}
