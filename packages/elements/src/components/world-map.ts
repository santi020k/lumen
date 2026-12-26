import {
  createLumenIconElement,
  type LumenIconData,
  type LumenResolvedWorldMapRoute,
  type LumenWorldMapPlace,
  type LumenWorldMapRoute,
  lumenWorldMapRouteStatuses,
  resolveLumenWorldMapRouteLabels,
  resolveLumenWorldMapRoutes
} from '@santi020k/lumen-core'
import { Minus, Plus } from '@santi020k/lumen-core/component-icons'
import {
  createLumenWorldMapSelectDetail,
  findLumenWorldMapCountry,
  type LumenWorldMapCountryGeometry,
  type LumenWorldMapMarker,
  normalizeLumenWorldMapCountries,
  normalizeLumenWorldMapHighlightedCountries,
  normalizeLumenWorldMapMarkers,
  projectLumenWorldMapCoordinate,
  resolveLumenWorldMapCountryLabel
} from '@santi020k/lumen-core/world-map'
import { initLumenWorldMapZoom, lumenWorldMapZoomLabels } from '@santi020k/lumen-core/world-map-zoom'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { startLumenDots } from './dots.js'

export const lumenWorldMapElementConfig = {
  baseClassName: 'ui-world-map',
  observedAttributes: [
    'animated',
    'countries',
    'highlighted-countries',
    'interactive',
    'label',
    'labels',
    'list-label',
    'markers',
    'route-labels',
    'routes',
    'selected-country',
    'variant',
    'zoomable',
    'zoom-labels',
    'initial-view'
  ],
  tagName: 'lumen-world-map'
} as const satisfies LumenElementConfig

const readJson = (value: string | null): unknown => {
  try {
    return value === null ? undefined : JSON.parse(value)
  } catch {
    return undefined
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseLabels = (value: unknown): Readonly<Record<string, string>> => {
  if (!isRecord(value)) return {}

  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  )
}

const isOptionalText = (value: unknown): boolean => value === undefined || typeof value === 'string'

const isPlace = (value: unknown): value is LumenWorldMapPlace => {
  if (typeof value === 'string') return true

  return (
    isRecord(value) &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    isOptionalText(value.label)
  )
}

const isRoute = (value: unknown): value is LumenWorldMapRoute =>
  isRecord(value) &&
  isPlace(value.from) &&
  isPlace(value.to) &&
  isOptionalText(value.id) &&
  isOptionalText(value.label) &&
  (value.status === undefined || lumenWorldMapRouteStatuses.some(status => status === value.status))

const parseRoutes = (value: unknown): readonly LumenWorldMapRoute[] => {
  const candidates: readonly unknown[] = Array.isArray(value) ? value : []

  return candidates.filter(isRoute)
}

const svgNode = <K extends keyof SVGElementTagNameMap>(
  document: Document,
  tag: K,
  attributes: Readonly<Record<string, string>>
): SVGElementTagNameMap[K] => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)

  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)

  return node
}

const readCountry = (target: EventTarget | null): string | undefined => {
  try {
    return Element.prototype.closest.call(target, '[data-country]')?.getAttribute('data-country') ?? undefined
  } catch {
    return undefined
  }
}

const appendPatterns = (plot: SVGSVGElement, instanceId: string): void => {
  const defs = svgNode(plot.ownerDocument, 'defs', {})

  for (const state of ['neutral', 'highlight']) {
    const pattern = svgNode(plot.ownerDocument, 'pattern', {
      height: '4',
      id: `${instanceId}-${state}`,
      patternUnits: 'userSpaceOnUse',
      width: '4'
    })

    pattern.append(
      svgNode(plot.ownerDocument, 'circle', {
        class: `ui-world-map__dot ui-world-map__dot--${state}`,
        cx: '2',
        cy: '2',
        r: '1.1'
      })
    )

    defs.append(pattern)
  }

  plot.append(defs)
}

/** Load geometry explicitly through .countries; the adapter never fetches data or imports the world dataset. */
export class LumenWorldMapElement extends LumenElement {
  static override config = lumenWorldMapElementConfig

  private countryData: readonly LumenWorldMapCountryGeometry[] | undefined
  private highlightedData: readonly string[] | undefined
  private markerData: readonly LumenWorldMapMarker[] | undefined
  private routeData: readonly LumenWorldMapRoute[] | undefined
  private routeParts: readonly Element[] = []
  private labelData: Readonly<Record<string, string>> | undefined
  private abortController: AbortController | undefined
  private stopDots: (() => void) | undefined
  private instanceId = `ui-world-map-${crypto.randomUUID()}`

  get countries(): readonly LumenWorldMapCountryGeometry[] {
    return this.countryData ?? normalizeLumenWorldMapCountries(readJson(this.getAttribute('countries')))
  }

  set countries(value: readonly LumenWorldMapCountryGeometry[]) {
    this.countryData = normalizeLumenWorldMapCountries(value)

    this.updateCountries()
  }

  get highlightedCountries(): readonly string[] {
    return normalizeLumenWorldMapHighlightedCountries(
      this.highlightedData ?? readJson(this.getAttribute('highlighted-countries')),
      this.countries
    )
  }

  set highlightedCountries(value: readonly string[]) {
    this.highlightedData = value

    this.render()
  }

  get markers(): readonly LumenWorldMapMarker[] {
    return normalizeLumenWorldMapMarkers(this.markerData ?? readJson(this.getAttribute('markers')))
  }

  set markers(value: readonly LumenWorldMapMarker[]) {
    this.markerData = value

    this.updateMarkers()
  }

  get routes(): readonly LumenWorldMapRoute[] {
    return parseRoutes(this.routeData ?? readJson(this.getAttribute('routes')))
  }

  set routes(value: readonly LumenWorldMapRoute[]) {
    this.routeData = value

    this.updateRoutes()
  }

  get labels(): Readonly<Record<string, string>> {
    return this.labelData ?? parseLabels(readJson(this.getAttribute('labels')))
  }

  set labels(value: Readonly<Record<string, string>>) {
    this.labelData = parseLabels(value)

    this.render()
  }

  get selectedCountry(): string {
    return findLumenWorldMapCountry(this.countries, this.getAttribute('selected-country'))?.id ?? ''
  }

  set selectedCountry(value: string) {
    this.setAttribute('selected-country', value)
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()
  }

  override disconnectedCallback(): void {
    this.abortController?.abort()

    this.stopDots?.()
  }

  adoptedCallback(): void {
    this.render()
  }

  override attributeChangedCallback(name: string): void {
    super.attributeChangedCallback()

    if (name === 'highlighted-countries') this.highlightedData = undefined

    if (name === 'labels') this.labelData = undefined

    if (!this.updateAttribute(name)) this.render()
  }

  /** Updates only the parts an attribute fills, or returns false when the whole map depends on it. */
  private updateAttribute(name: string): boolean {
    switch (name) {
      case 'countries':
        this.countryData = undefined

        this.updateCountries()

        return true

      case 'markers':
        this.markerData = undefined

        this.updateMarkers()

        return true

      case 'routes':
        this.routeData = undefined

        this.updateRoutes()

        return true

      case 'route-labels':
        this.updateRoutes()

        return true

      case 'selected-country':
        this.updateSelection()

        return true

      default:
        return false
    }
  }

  /** Swaps the country shapes and choices inside the rendered map, so its zoom, scroll and focus stay. */
  private updateCountries(): void {
    if (!this.isConnected) return

    const group = this.querySelector('.ui-world-map__countries')
    const select = this.querySelector<HTMLSelectElement>('.ui-world-map__select')

    // The first countries a map receives decide its initial view.
    if (!group?.hasChildNodes()) {
      this.render()

      return
    }

    group.replaceChildren(...this.countries.map(country => this.countryPath(country)))

    this.querySelector('.ui-world-map__highlights')?.replaceWith(this.highlightList())

    if (select) this.fillChooser(select)

    const fit = this.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="fit"]')

    if (fit) fit.disabled = !group.querySelector('.ui-world-map__country--highlighted')

    this.updateRoutes()

    this.updateSelection()

    this.restartDots()
  }

  /** Swaps the lines, the room they leave in the land, and their spoken list. */
  private updateRoutes(): void {
    for (const part of this.routeParts) part.remove()

    this.routeParts = []

    const countries = this.querySelector('.ui-world-map__countries')
    const markerList = this.querySelector('[aria-label="Map markers"]')

    if (!countries || !markerList) return

    countries.removeAttribute('mask')

    const labels = resolveLumenWorldMapRouteLabels(readJson(this.getAttribute('route-labels')))
    const routes = resolveLumenWorldMapRoutes(this.routeData ?? readJson(this.getAttribute('routes')), this.countries, {
      countryLabels: this.labels,
      labels
    })

    if (routes.length === 0) return

    const room = this.routeRoom(routes)
    const lines = this.routeLines(routes)
    const list = this.ownerDocument.createElement('ul')

    list.className = 'ui-sr-only'

    list.ariaLabel = labels.list

    for (const route of routes) {
      const item = this.ownerDocument.createElement('li')

      item.textContent = route.label

      list.append(item)
    }

    countries.setAttribute('mask', `url(#${room.id})`)

    countries.before(room)

    countries.after(lines)

    markerList.after(list)

    this.routeParts = [room, lines, list]
  }

  private routeRoom(routes: readonly LumenResolvedWorldMapRoute[]): SVGMaskElement {
    const room = svgNode(this.ownerDocument, 'mask', { id: `${this.instanceId}-route-room` })

    room.append(svgNode(this.ownerDocument, 'rect', { fill: 'white', height: '400', width: '1000' }))

    for (const route of routes) {
      room.append(svgNode(this.ownerDocument, 'path', { class: 'ui-world-map__route-room', d: route.path }))
    }

    return room
  }

  private routeLines(routes: readonly LumenResolvedWorldMapRoute[]): SVGGElement {
    const lines = svgNode(this.ownerDocument, 'g', { 'aria-hidden': 'true', class: 'ui-world-map__routes' })

    for (const route of routes) {
      lines.append(
        svgNode(this.ownerDocument, 'path', {
          class: 'ui-world-map__route',
          d: route.path,
          'data-status': route.status,
          'data-ui-world-map-route': route.id
        })
      )
    }

    return lines
  }

  private restartDots(): void {
    this.stopDots?.()

    this.stopDots =
      this.getAttribute('animated') === 'assemble' ? startLumenDots(this, 'bindLumenWorldMapDots') : undefined
  }

  private updateSelection(): void {
    const id = this.selectedCountry
    const country = findLumenWorldMapCountry(this.countries, id)
    const select = this.querySelector('select')
    const inspection = this.querySelector<HTMLElement>('.ui-world-map__inspection')

    this.querySelector('.ui-world-map__selection')?.setAttribute('d', country?.path ?? '')

    if (select) select.value = id

    if (inspection) {
      inspection.textContent = country ? resolveLumenWorldMapCountryLabel(country, this.labels) : ''

      inspection.hidden = !country
    }

    for (const path of this.querySelectorAll<SVGPathElement>('[data-country]')) {
      path.classList.toggle('ui-world-map__country--selected', path.dataset.country === id)
    }
  }

  private createPart<K extends keyof HTMLElementTagNameMap>(tag: K, name: string): HTMLElementTagNameMap[K] {
    const node = this.ownerDocument.createElement(tag)

    node.className = `ui-world-map__${name}`

    return node
  }

  private render(): void {
    if (!this.isConnected) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.stopDots?.()

    this.stopDots = undefined

    this.dataset.slot = 'world-map'

    this.dataset.interactive = String(this.getAttribute('interactive') !== 'false')

    const animated = this.getAttribute('animated')

    this.dataset.animated = animated === 'assemble' ? animated : String(animated !== 'false')

    this.dataset.variant = this.getAttribute('variant') === 'solid' ? 'solid' : 'dotted'

    const frame = this.createPart('div', 'frame')

    const plot = svgNode(this.ownerDocument, 'svg', {
      'aria-label': this.getAttribute('label') || 'World map',
      class: 'ui-world-map__plot',
      role: 'img',
      viewBox: '0 0 1000 400'
    })

    const group = svgNode(this.ownerDocument, 'g', { 'aria-hidden': 'true', class: 'ui-world-map__countries' })

    frame.dataset.slot = 'world-map-frame'

    const viewport = this.createPart('div', 'viewport')

    viewport.dataset.uiWorldMapViewport = ''

    viewport.setAttribute('role', 'region')

    viewport.ariaLabel = `${this.zoomText.viewport}: ${this.getAttribute('label') || 'World map'}`

    if (this.getAttribute('zoomable') !== 'false') viewport.tabIndex = 0

    if (this.dataset.variant === 'dotted') appendPatterns(plot, this.instanceId)

    for (const country of this.countries) group.append(this.countryPath(country))

    plot.append(
      group,
      svgNode(this.ownerDocument, 'g', { 'aria-hidden': 'true', class: 'ui-world-map__markers' }),
      svgNode(this.ownerDocument, 'path', { 'aria-hidden': 'true', class: 'ui-world-map__selection', d: '' })
    )

    // The list is placed outside the role=img subtree, whose descendants are presentational.
    const markerList = this.ownerDocument.createElement('ul')

    markerList.className = 'ui-sr-only'

    markerList.ariaLabel = 'Map markers'

    const inspection = this.createPart('span', 'inspection')

    viewport.append(plot)

    frame.append(viewport, inspection, markerList)

    this.replaceChildren(frame, this.highlightList())

    this.updateMarkers()

    this.updateRoutes()

    this.bindPointer(group, inspection)

    if (this.dataset.interactive === 'true') this.appendChooser()

    this.appendZoomControls()

    initLumenWorldMapZoom(this, this.abortController.signal)

    this.updateSelection()

    this.restartDots()
  }

  private get zoomText() {
    return { ...lumenWorldMapZoomLabels, ...parseLabels(readJson(this.getAttribute('zoom-labels'))) }
  }

  private appendZoomControls(): void {
    this.dataset.initialView = this.getAttribute('initial-view') ?? 'world'

    if (this.getAttribute('zoomable') === 'false') return

    const controls = this.createPart('div', 'zoom-controls')
    const status = this.ownerDocument.createElement('output')
    const labels = this.zoomText

    controls.dataset.slot = 'world-map-zoom-controls'

    status.dataset.uiWorldMapZoomStatus = ''

    status.ariaLabel = labels.level

    status.setAttribute('aria-live', 'polite')

    status.value = '100%'

    const steps: readonly (readonly [action: string, content: LumenIconData | string, label: string])[] = [
      ['out', Minus, labels.zoomOut],
      ['in', Plus, labels.zoomIn],
      ['fit', labels.fit, labels.fit],
      ['reset', labels.reset, labels.reset]
    ]

    for (const [action, content, label] of steps) {
      const button = this.ownerDocument.createElement('button')
      const isText = typeof content === 'string'

      button.type = 'button'

      // The same Button sizes as Astro and React: icon zoom steps, then small text actions.
      button.className = `ui-button ui-button--outline ${isText ? 'ui-button--sm' : 'ui-button--icon'} ui-world-map__zoom-button`

      button.dataset.uiWorldMapZoom = action

      if (isText) button.textContent = content
      else button.append(this.zoomIcon(content))

      button.ariaLabel = label

      controls.append(button)

      if (action === 'out') controls.append(status)
    }

    this.prepend(controls)
  }

  private zoomIcon(icon: LumenIconData): HTMLSpanElement {
    const wrapper = this.ownerDocument.createElement('span')

    wrapper.className = 'ui-icon'

    wrapper.setAttribute('aria-hidden', 'true')

    wrapper.append(createLumenIconElement(this.ownerDocument, icon))

    return wrapper
  }

  private countryPath(country: LumenWorldMapCountryGeometry): SVGPathElement {
    const highlighted = this.highlightedCountries.includes(country.id)

    const path = svgNode(this.ownerDocument, 'path', {
      class: 'ui-world-map__country',
      d: country.path,
      'data-country': country.id,
      'fill-rule': 'evenodd'
    })

    path.classList.toggle('ui-world-map__country--highlighted', highlighted)

    path.classList.toggle('ui-world-map__country--selected', this.selectedCountry === country.id)

    if (this.dataset.variant === 'dotted')
      path.setAttribute('fill', `url(#${this.instanceId}-${highlighted ? 'highlight' : 'neutral'})`)

    const title = svgNode(this.ownerDocument, 'title', {})

    title.textContent = resolveLumenWorldMapCountryLabel(country, this.labels)

    path.append(title)

    return path
  }

  private highlightList(): HTMLUListElement {
    const list = this.createPart('ul', 'highlights')

    list.ariaLabel = 'Highlighted countries'

    for (const id of this.highlightedCountries) {
      const country = findLumenWorldMapCountry(this.countries, id)
      const item = this.ownerDocument.createElement('li')

      if (country) item.textContent = resolveLumenWorldMapCountryLabel(country, this.labels)

      list.append(item)
    }

    return list
  }

  private updateMarkers(): void {
    const group = this.querySelector('.ui-world-map__markers')
    const list = this.querySelector('[aria-label="Map markers"]')

    if (!group || !list) return

    group.replaceChildren()

    list.replaceChildren()

    for (const marker of this.markers) {
      const { x, y } = projectLumenWorldMapCoordinate(marker.longitude, marker.latitude)
      const point = svgNode(this.ownerDocument, 'circle', {
        class: 'ui-world-map__marker',
        cx: String(x),
        cy: String(y),
        r: '4'
      })
      const title = svgNode(this.ownerDocument, 'title', {})
      const item = this.ownerDocument.createElement('li')

      title.textContent = marker.label

      item.textContent = marker.label

      point.append(title)

      group.append(point)

      list.append(item)
    }
  }

  private bindPointer(group: SVGGElement, inspection: HTMLSpanElement): void {
    const showCountry = (id: string | undefined): void => {
      const country = findLumenWorldMapCountry(this.countries, id)

      inspection.textContent = country ? resolveLumenWorldMapCountryLabel(country, this.labels) : ''

      inspection.hidden = !country
    }

    const signal = this.abortController?.signal

    if (!signal) return

    showCountry(this.selectedCountry)

    group.addEventListener(
      'mouseover',
      event => {
        showCountry(readCountry(event.target))
      },
      { signal }
    )

    group.addEventListener(
      'mouseleave',
      () => {
        showCountry(this.selectedCountry)
      },
      { signal }
    )

    group.addEventListener(
      'click',
      event => {
        if (this.dataset.interactive === 'true') this.selectCountry(readCountry(event.target) ?? '')
      },
      { signal }
    )
  }

  private get listLabel(): string {
    return this.getAttribute('list-label') ?? 'Choose a country'
  }

  private fillChooser(select: HTMLSelectElement): void {
    const placeholder = this.ownerDocument.createElement('option')

    placeholder.value = ''

    placeholder.textContent = this.listLabel

    select.replaceChildren(placeholder)

    for (const country of this.countries) {
      const option = this.ownerDocument.createElement('option')

      option.value = country.id

      option.textContent = resolveLumenWorldMapCountryLabel(country, this.labels)

      select.append(option)
    }

    select.value = this.selectedCountry
  }

  private appendChooser(): void {
    const signal = this.abortController?.signal

    if (!signal) return

    const label = this.ownerDocument.createElement('label')
    const text = this.ownerDocument.createElement('span')
    const select = this.ownerDocument.createElement('select')

    label.className = 'ui-world-map__select-label'

    select.className = 'ui-select ui-world-map__select'

    text.textContent = this.listLabel

    this.fillChooser(select)

    select.addEventListener(
      'change',
      () => {
        this.selectCountry(select.value)
      },
      { signal }
    )

    label.append(text, select)

    this.append(label)
  }

  private selectCountry(id: string): void {
    const country = findLumenWorldMapCountry(this.countries, id)

    if (this.selectedCountry === (country?.id ?? '')) return

    this.selectedCountry = country?.id ?? ''

    if (country) {
      this.dispatchEvent(
        new CustomEvent('ui:world-map-select', {
          bubbles: true,
          detail: createLumenWorldMapSelectDetail(country, new Set(this.highlightedCountries), this.labels)
        })
      )
    }
  }
}

export const defineLumenWorldMap = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenWorldMapElementConfig, LumenWorldMapElement, registry)
}
