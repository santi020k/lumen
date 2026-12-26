import {
  createLumenDotChartModel,
  createLumenDotFlowModel,
  createLumenDotGlobeModel,
  createLumenDotProgressModel,
  createLumenIconElement,
  encodeLumenDotChartData,
  formatLumenDotWavePeaks,
  formatLumenDotWaveTime,
  formatLumenMessageTemplate,
  type LumenDotChartItem,
  type LumenDotFlowBand,
  type LumenDotFlowItem,
  type LumenDotGlobeLabels,
  type LumenDotGlobeRoute,
  type LumenDotWaveLabels,
  lumenDotChartStyleCount,
  lumenDotProgressDefaultPath,
  lumenDotWaveLabels,
  normalizeLumenDotCount,
  normalizeLumenDotImageVariant,
  normalizeLumenDotTone,
  resolveLumenMessageOverrides
} from '@santi020k/lumen-core'
import { Pause, Play } from '@santi020k/lumen-core/component-icons'

import { type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'
import { isDotOptionOn, LumenDotElement, setDotData } from './dots.js'

const svgNamespace = 'http://www.w3.org/2000/svg'

const readJson = (value: string | null): unknown => {
  try {
    return value === null ? undefined : JSON.parse(value)
  } catch {
    return undefined
  }
}

/** The list a script set, or the one in the attribute. The models drop entries they can't use. */
const readList = <Item>(own: readonly Item[] | undefined, attribute: string | null): readonly Item[] => {
  if (own) return own

  const value = readJson(attribute)

  return Array.isArray(value) ? (value as readonly Item[]) : []
}

const readRecord = <Value extends object>(value: unknown): Partial<Value> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value : undefined

/** Keeps the text entries of a JSON object, so nothing else becomes a name. */
const readNames = (value: unknown): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(readRecord<Record<string, unknown>>(value) ?? {}).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  )

const readNumber = (value: string | null): number | undefined => {
  const parsed = value ? Number(value) : Number.NaN

  return Number.isFinite(parsed) ? parsed : undefined
}

const setText = (element: Element, text: string): void => {
  if (element.textContent !== text) element.textContent = text
}

/** Finds a part by its slot or creates it, so markup from a server is kept. */
const ensurePart = <Tag extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: Tag,
  className: string,
  slot: string
): HTMLElementTagNameMap[Tag] => {
  const current = parent.querySelector<HTMLElementTagNameMap[Tag]>(`:scope > .${className}`)

  if (current) return current

  const part = parent.ownerDocument.createElement(tag)

  part.className = className

  part.dataset.slot = slot

  parent.append(part)

  return part
}

/** A list keeps its role, because `list-style: none` hides it from VoiceOver. */
const ensureList = (parent: HTMLElement, className: string, slot: string): HTMLUListElement => {
  const list = ensurePart(parent, 'ul', className, slot)

  list.setAttribute('role', 'list')

  return list
}

const createText = (parent: HTMLElement, className: string, text: string): HTMLSpanElement => {
  const element = parent.ownerDocument.createElement('span')

  element.className = className

  element.textContent = text

  return element
}

export const lumenDotImageElementConfig = {
  baseClassName: 'ui-dot-image',
  defaults: { 'data-slot': 'dot-image' },
  observedAttributes: [
    'alt',
    'crossorigin',
    'decoding',
    'fetchpriority',
    'height',
    'interactive',
    'loading',
    'sizes',
    'src',
    'srcset',
    'tone',
    'variant',
    'width'
  ],
  tagName: 'lumen-dot-image'
} as const satisfies LumenElementConfig

/** The rules a picture needs before its address, or the browser would start with the wrong ones. */
const imageAttributes = [
  'alt',
  'crossorigin',
  'decoding',
  'fetchpriority',
  'height',
  'loading',
  'sizes',
  'width',
  'srcset',
  'src'
] as const

const imageDefaults: Partial<Record<(typeof imageAttributes)[number], string>> = { decoding: 'async', loading: 'lazy' }

/** `<lumen-dot-image src="…" alt="…">` gathers loose dots into a picture. */
export class LumenDotImageElement extends LumenDotElement {
  static override config = lumenDotImageElementConfig

  protected readonly binder = 'bindLumenDotImage'

  protected override render(): void {
    setDotData(this, 'interactive', isDotOptionOn(this, 'interactive') ? '' : undefined)

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))

    setDotData(this, 'variant', normalizeLumenDotImageVariant(this.getAttribute('variant')))

    // An authored `<img>` works without the script and keeps its own attributes.
    if (!this.hasAttribute('src')) {
      this.querySelector(':scope > img')?.classList.add('ui-dot-image__image')

      return
    }

    const image = this.querySelector<HTMLImageElement>(':scope > img') ?? this.ownerDocument.createElement('img')

    image.classList.add('ui-dot-image__image')

    image.dataset.slot = 'dot-image-image'

    for (const name of imageAttributes)
      setAttributeIfChanged(image, name, this.getAttribute(name) ?? imageDefaults[name] ?? null)

    if (image.parentNode !== this) this.prepend(image)
  }
}

export const lumenDotProgressElementConfig = {
  baseClassName: 'ui-dot-progress',
  defaults: { 'data-slot': 'dot-progress' },
  observedAttributes: ['count', 'label', 'max', 'pending', 'tone', 'value', 'value-label'],
  role: 'progressbar',
  tagName: 'lumen-dot-progress'
} as const satisfies LumenElementConfig

/** `<lumen-dot-progress value="62" pending="8">` fills a circle, or the `<svg>` inside it, with dots. */
export class LumenDotProgressElement extends LumenDotElement {
  static override config = lumenDotProgressElementConfig

  protected readonly binder = 'bindLumenDotProgress'

  #observer: MutationObserver | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    // The parser can add the authored shape after the host connects; it replaces the circle.
    this.#observer ??= new MutationObserver(() => {
      if (this.querySelectorAll(':scope > svg').length > 1) this.querySelector(':scope > svg[data-default]')?.remove()
    })

    this.#observer.observe(this, { childList: true })
  }

  override disconnectedCallback(): void {
    this.#observer?.disconnect()

    super.disconnectedCallback()
  }

  protected override render(): void {
    const model = createLumenDotProgressModel({
      max: readNumber(this.getAttribute('max')),
      pending: readNumber(this.getAttribute('pending')),
      value: readNumber(this.getAttribute('value'))
    })
    const label = this.getAttribute('label')

    setDotData(this, 'count', normalizeLumenDotCount(this.getAttribute('count'))?.toString())

    setDotData(this, 'pending', String(model.pending))

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))

    if (label !== null) setAttributeIfChanged(this, 'aria-label', label)

    setAttributeIfChanged(this, 'aria-valuemin', '0')

    setAttributeIfChanged(this, 'aria-valuemax', String(model.max))

    setAttributeIfChanged(this, 'aria-valuenow', String(model.value))

    setAttributeIfChanged(this, 'aria-valuetext', this.getAttribute('value-label'))

    this.style.setProperty('--ui-dot-progress-value', `${model.percentage}%`)

    this.style.setProperty('--ui-dot-progress-waiting', `${model.percentage + model.pendingPercentage}%`)

    if (!this.querySelector(':scope > svg')) this.prepend(this.#createCircle())
  }

  #createCircle(): SVGSVGElement {
    const svg = this.ownerDocument.createElementNS(svgNamespace, 'svg')
    const path = this.ownerDocument.createElementNS(svgNamespace, 'path')

    svg.setAttribute('aria-hidden', 'true')

    svg.setAttribute('data-default', '')

    svg.setAttribute('focusable', 'false')

    svg.setAttribute('viewBox', '0 0 24 24')

    path.setAttribute('d', lumenDotProgressDefaultPath)

    svg.append(path)

    return svg
  }
}

export const lumenDotGlobeElementConfig = {
  baseClassName: 'ui-dot-globe',
  defaults: { 'data-slot': 'dot-globe' },
  observedAttributes: ['country-labels', 'interactive', 'label', 'labels', 'routes', 'selected', 'tone'],
  role: 'group',
  tagName: 'lumen-dot-globe'
} as const satisfies LumenElementConfig

/** `<lumen-dot-globe>` draws a turning globe. Set `routes` as a property or as a JSON attribute. */
export class LumenDotGlobeElement extends LumenDotElement {
  static override config = lumenDotGlobeElementConfig

  protected readonly binder = 'bindLumenDotGlobe'

  #countryLabels: Readonly<Record<string, string>> | undefined
  #drawn = ''
  #labels: Partial<LumenDotGlobeLabels> | undefined
  #routes: readonly LumenDotGlobeRoute[] | undefined

  get countryLabels(): Readonly<Record<string, string>> {
    return this.#countryLabels ?? readNames(readJson(this.getAttribute('country-labels')))
  }

  set countryLabels(value: Readonly<Record<string, string>> | undefined) {
    this.#countryLabels = value

    this.#update()
  }

  get labels(): Partial<LumenDotGlobeLabels> {
    return this.#labels ?? readRecord<LumenDotGlobeLabels>(readJson(this.getAttribute('labels'))) ?? {}
  }

  set labels(value: Partial<LumenDotGlobeLabels> | undefined) {
    this.#labels = value

    this.#update()
  }

  get routes(): readonly LumenDotGlobeRoute[] {
    return readList(this.#routes, this.getAttribute('routes'))
  }

  set routes(value: readonly LumenDotGlobeRoute[] | undefined) {
    this.#routes = value

    this.#update()
  }

  get selected(): string {
    return this.getAttribute('selected') ?? ''
  }

  set selected(value: string | undefined) {
    setAttributeIfChanged(this, 'selected', value || null)
  }

  #update(): void {
    if (this.isConnected) this.render()
  }

  protected override render(): void {
    const model = createLumenDotGlobeModel({
      countryLabels: this.countryLabels,
      labels: this.labels,
      routes: this.routes
    })
    const label = this.getAttribute('label')
    const list = ensureList(this, 'ui-dot-globe__routes', 'dot-globe-routes')
    const tag = ensurePart(this, 'span', 'ui-dot-globe__tag', 'dot-globe-tag')
    const drawn = JSON.stringify(model.routes)

    if (!tag.hasAttribute('aria-hidden')) {
      tag.setAttribute('aria-hidden', 'true')

      tag.hidden = true
    }

    list.setAttribute('aria-label', model.labels.list)

    if (label !== null) setAttributeIfChanged(this, 'aria-label', label)

    if (this.#drawn !== drawn) {
      this.#drawn = drawn

      list.replaceChildren(
        ...model.routes.map(route => {
          const item = this.ownerDocument.createElement('li')

          item.dataset.from = route.from

          item.dataset.points = route.points

          item.dataset.route = route.id

          item.dataset.status = route.status

          item.dataset.tag = route.tag

          item.dataset.to = route.to

          item.textContent = route.label

          return item
        })
      )
    }

    setDotData(this, 'interactive', isDotOptionOn(this, 'interactive') ? '' : undefined)

    setDotData(this, 'selected', this.getAttribute('selected') ?? undefined)

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotFlowElementConfig = {
  baseClassName: 'ui-dot-flow',
  defaults: { 'data-slot': 'dot-flow' },
  observedAttributes: ['from', 'from-label', 'interactive', 'label', 'pending-label', 'to', 'to-label', 'tone', 'unit'],
  role: 'group',
  tagName: 'lumen-dot-flow'
} as const satisfies LumenElementConfig

/** `<lumen-dot-flow>` joins amounts into one stream. Set `from` and `to` as properties or JSON attributes. */
export class LumenDotFlowElement extends LumenDotElement {
  static override config = lumenDotFlowElementConfig

  protected readonly binder = 'bindLumenDotFlow'

  #drawn = ''
  #from: readonly LumenDotFlowItem[] | undefined
  #to: readonly LumenDotFlowItem[] | undefined

  get from(): readonly LumenDotFlowItem[] {
    return readList(this.#from, this.getAttribute('from'))
  }

  set from(value: readonly LumenDotFlowItem[] | undefined) {
    this.#from = value

    this.#update()
  }

  get to(): readonly LumenDotFlowItem[] {
    return readList(this.#to, this.getAttribute('to'))
  }

  set to(value: readonly LumenDotFlowItem[] | undefined) {
    this.#to = value

    this.#update()
  }

  #update(): void {
    if (this.isConnected) this.render()
  }

  protected override render(): void {
    const model = createLumenDotFlowModel({
      from: this.from,
      to: this.to,
      unit: readNumber(this.getAttribute('unit'))
    })
    const label = this.getAttribute('label')
    const interactive = isDotOptionOn(this, 'interactive')
    const pendingLabel = this.getAttribute('pending-label') ?? 'Pending'
    const sources = ensureList(this, 'ui-dot-flow__sources', 'dot-flow-sources')
    const plot = ensurePart(this, 'div', 'ui-dot-flow__plot', 'dot-flow-plot')
    const targets = ensureList(this, 'ui-dot-flow__targets', 'dot-flow-targets')
    const drawn = JSON.stringify([model.sources, model.targets, interactive, pendingLabel])

    plot.setAttribute('aria-hidden', 'true')

    sources.setAttribute('aria-label', this.getAttribute('from-label') ?? 'From')

    targets.setAttribute('aria-label', this.getAttribute('to-label') ?? 'To')

    if (label !== null) setAttributeIfChanged(this, 'aria-label', label)

    if (this.#drawn !== drawn) {
      this.#drawn = drawn

      sources.replaceChildren(...model.sources.map(band => this.#createBand(band, false, pendingLabel)))

      targets.replaceChildren(...model.targets.map(band => this.#createBand(band, interactive, pendingLabel)))
    }

    setDotData(this, 'dot-count', String(model.dots))

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }

  #createBand(band: LumenDotFlowBand, interactive: boolean, pendingLabel: string): HTMLLIElement {
    const item = this.ownerDocument.createElement('li')
    const text = this.ownerDocument.createElement(interactive ? 'button' : 'span')

    item.dataset.share = String(band.share)

    item.dataset.status = band.status

    item.style.setProperty('--ui-dot-flow-share', String(band.share))

    text.className = 'ui-dot-flow__item'

    if (text instanceof HTMLButtonElement) {
      text.type = 'button'

      text.setAttribute('aria-pressed', 'false')
    }

    text.append(
      createText(this, 'ui-dot-flow__label', band.label),
      ' ',
      createText(this, 'ui-dot-flow__value', band.valueLabel)
    )

    if (band.status === 'pending') text.append(' ', createText(this, 'ui-dot-flow__status', pendingLabel))

    item.append(text)

    return item
  }
}

export const lumenDotChartElementConfig = {
  baseClassName: 'ui-dot-chart',
  defaults: { 'data-slot': 'dot-chart' },
  observedAttributes: ['color-by', 'data', 'group-by', 'label', 'other-label', 'pending-label', 'tone', 'total-label'],
  role: 'figure',
  tagName: 'lumen-dot-chart'
} as const satisfies LumenElementConfig

/** `<lumen-dot-chart group-by="city">` shows one dot for each item. Set `data` as a property or JSON. */
export class LumenDotChartElement extends LumenDotElement {
  static override config = lumenDotChartElementConfig

  protected readonly binder = 'bindLumenDotChart'

  #data: readonly LumenDotChartItem[] | undefined

  get data(): readonly LumenDotChartItem[] {
    return readList(this.#data, this.getAttribute('data'))
  }

  set data(value: readonly LumenDotChartItem[] | undefined) {
    this.#data = value

    if (this.isConnected) this.render()
  }

  protected override render(): void {
    const { data } = this
    const colorBy = this.getAttribute('color-by') || undefined
    const groupBy = this.getAttribute('group-by') || undefined
    const otherLabel = this.getAttribute('other-label') ?? 'Other'
    const totalLabel = this.getAttribute('total-label') ?? 'Total'
    const model = createLumenDotChartModel({ colorBy, data, groupBy, otherLabel, totalLabel })
    const label = this.getAttribute('label')
    const plot = ensurePart(this, 'div', 'ui-dot-chart__plot', 'dot-chart-plot')
    const groups = ensureList(plot, 'ui-dot-chart__groups', 'dot-chart-groups')
    const tag = ensurePart(plot, 'span', 'ui-dot-chart__tag', 'dot-chart-tag')

    if (!tag.hasAttribute('aria-hidden')) {
      tag.setAttribute('aria-hidden', 'true')

      tag.hidden = true
    }

    if (label !== null) setAttributeIfChanged(this, 'aria-label', label)

    groups.replaceChildren(
      ...model.groups.map(({ count, name }) => {
        const item = this.ownerDocument.createElement('li')
        const amount = this.ownerDocument.createElement('strong')
        const text = this.ownerDocument.createElement('span')
        const description = this.ownerDocument.createElement('span')

        item.dataset.count = String(count)

        item.dataset.group = name

        item.style.setProperty('--ui-dot-chart-count', String(count))

        amount.setAttribute('aria-hidden', 'true')
        amount.textContent = String(count)

        text.setAttribute('aria-hidden', 'true')
        text.textContent = name

        description.className = 'ui-sr-only'
        description.textContent = `${count} ${name}`

        item.append(amount, ' ', text, description)

        return item
      })
    )

    this.#renderLegend(model.series, model.hasPending)

    setDotData(this, 'color-by', colorBy)

    setDotData(this, 'group-by', groupBy)

    setDotData(this, 'items', encodeLumenDotChartData({ data, fields: [groupBy, colorBy], otherLabel }))

    setDotData(this, 'other-label', otherLabel)

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))

    setDotData(this, 'total-label', totalLabel)
  }

  #renderLegend(series: readonly string[], hasPending: boolean): void {
    if (series.length === 0 && !hasPending) {
      this.querySelector(':scope > .ui-dot-chart__legend')?.remove()

      return
    }

    const createKey = (name: string, style: string): HTMLLIElement => {
      const key = this.ownerDocument.createElement('li')

      key.dataset.style = style

      key.textContent = name

      return key
    }
    const keys = series.map((name, index) => createKey(name, String(index % lumenDotChartStyleCount)))

    if (hasPending) keys.push(createKey(this.getAttribute('pending-label') ?? 'Pending', 'pending'))

    ensureList(this, 'ui-dot-chart__legend', 'dot-chart-legend').replaceChildren(...keys)
  }
}

export const lumenDotWaveElementConfig = {
  baseClassName: 'ui-dot-wave',
  defaults: { 'data-slot': 'dot-wave' },
  observedAttributes: ['duration', 'label', 'labels', 'peaks', 'preload', 'src', 'tone'],
  role: 'group',
  tagName: 'lumen-dot-wave'
} as const satisfies LumenElementConfig

/** `<lumen-dot-wave src="…" label="…">` plays a sound over a wave of dots. */
export class LumenDotWaveElement extends LumenDotElement {
  static override config = lumenDotWaveElementConfig

  protected readonly binder = 'bindLumenDotWave'

  #labels: Partial<LumenDotWaveLabels> | undefined
  #peaks: readonly number[] | undefined

  get labels(): Partial<LumenDotWaveLabels> {
    return this.#labels ?? readRecord<LumenDotWaveLabels>(readJson(this.getAttribute('labels'))) ?? {}
  }

  set labels(value: Partial<LumenDotWaveLabels> | undefined) {
    this.#labels = value

    this.#update()
  }

  get peaks(): readonly number[] {
    return readList(this.#peaks, this.getAttribute('peaks'))
  }

  set peaks(value: readonly number[] | undefined) {
    this.#peaks = value

    this.#update()
  }

  #update(): void {
    if (this.isConnected) this.render()
  }

  protected override render(): void {
    const labels = resolveLumenMessageOverrides({ ...lumenDotWaveLabels }, this.labels)
    const duration = readNumber(this.getAttribute('duration')) ?? 0
    const label = this.getAttribute('label')
    const audio = this.#ensurePlayer(labels, duration)

    if (label !== null) setAttributeIfChanged(this, 'aria-label', label)

    setAttributeIfChanged(audio, 'preload', this.getAttribute('preload') ?? 'metadata')

    setAttributeIfChanged(audio, 'src', this.getAttribute('src'))

    this.querySelector('.ui-dot-wave__seek')?.setAttribute('aria-label', labels.seek)

    setDotData(this, 'duration', duration > 0 ? String(duration) : undefined)

    setDotData(this, 'pause-label', labels.pause)

    setDotData(this, 'peaks', formatLumenDotWavePeaks(this.peaks))

    setDotData(this, 'play-label', labels.play)

    setDotData(this, 'position-label', labels.position)

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }

  /** Creates the controls once. After that the shared player keeps their state and names. */
  #ensurePlayer(labels: LumenDotWaveLabels, duration: number): HTMLAudioElement {
    const current = this.querySelector<HTMLAudioElement>(':scope > .ui-dot-wave__audio')

    if (current) return current

    const button = ensurePart(this, 'button', 'ui-dot-wave__play', 'dot-wave-play')
    const track = ensurePart(this, 'div', 'ui-dot-wave__track', 'dot-wave-track')
    const seek = ensurePart(track, 'input', 'ui-dot-wave__seek', 'dot-wave-seek')
    const clock = ensurePart(this, 'span', 'ui-dot-wave__time', 'dot-wave-time')
    const audio = ensurePart(this, 'audio', 'ui-dot-wave__audio', 'dot-wave-audio')
    const position = formatLumenMessageTemplate(labels.position, {
      current: formatLumenDotWaveTime(0),
      duration: formatLumenDotWaveTime(duration)
    })

    button.type = 'button'

    button.setAttribute('aria-label', labels.play)

    button.replaceChildren(this.#createIcon('play', Play), this.#createIcon('pause', Pause))

    seek.type = 'range'

    seek.min = '0'

    seek.max = String(duration > 0 ? duration : 1)

    seek.step = 'any'

    seek.value = '0'

    seek.setAttribute('aria-valuetext', position)

    clock.setAttribute('aria-hidden', 'true')

    setText(clock, position)

    audio.controls = true

    return audio
  }

  #createIcon(name: 'pause' | 'play', icon: typeof Play): HTMLSpanElement {
    const wrapper = createText(this, `ui-icon ui-dot-wave__${name}-icon`, '')

    wrapper.setAttribute('aria-hidden', 'true')

    wrapper.append(createLumenIconElement(this.ownerDocument, icon))

    return wrapper
  }
}
