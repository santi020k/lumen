/**
 * Polish checks for `lumen audit-rendered`: mid-word breaks, text contrast and a consistency summary.
 *
 * `measurePolishInPage` and `applyThemeInPage` are serialized into the page with
 * `Function.prototype.toString`, so each must stay self-contained: no imports, module constants or
 * helpers from outside its own body. The page receives the kit from `rendered-audit-polish-kit.ts`
 * as an argument.
 */
import type { RenderedAuditCheck, RenderedAuditTheme } from './rendered-audit-options.js'
import {
  createPolishKit,
  type PolishColor,
  type PolishPathSegment,
  type PolishTokenColor
} from './rendered-audit-polish-kit.js'

export interface PolishCount {
  value: string
  count: number
  token?: string
}

export interface PolishMeasure {
  distinct: number
  values: PolishCount[]
}

export interface PolishOffTokenColor {
  color: string
  usage: 'text' | 'background'
  count: number
}

export interface MidWordBreakFinding {
  path: string
  wordLength: number
  count: number
}

export interface ContrastFinding {
  path: string
  ratio: number
  requiredRatio: number
  color: string
  background: string
  colorToken?: string
  backgroundToken?: string
  fontSize: string
  fontWeight: number
  count: number
}

export interface PolishConsistency {
  density: string | null
  tokensResolved: number
  textColors: PolishMeasure
  backgroundColors: PolishMeasure
  fontSizes: PolishMeasure
  borderRadii: PolishMeasure
  buttonHeights: PolishMeasure
  inputHeights: PolishMeasure
  offTokenColors: PolishOffTokenColor[]
}

export interface PolishMeasurement {
  midWordBreaks: { total: number; findings: MidWordBreakFinding[] } | null
  contrast: { measured: number; unmeasured: number; total: number; findings: ContrastFinding[] } | null
  consistency: PolishConsistency | null
  scanLimitReached: boolean
}

export interface RenderedPolishPass extends PolishMeasurement {
  theme: RenderedAuditTheme
  themeAttribute: string | null
}

export interface PolishChecks {
  words: boolean
  contrast: boolean
  consistency: boolean
}

export interface PolishLimits {
  textNodes: number
  words: number
  elements: number
  findings: number
  values: number
}

export interface PolishPageInput {
  checks: PolishChecks
  tokenNames: readonly string[]
  limits: PolishLimits
}

export const polishLimits: PolishLimits = { textNodes: 20000, words: 50000, elements: 20000, findings: 100, values: 20 }

/** Findings of each kind printed per pass in text output. JSON keeps up to `polishLimits.findings`. */
export const polishTextFindingLimit = 20

export const polishChecksFor = (skip: readonly RenderedAuditCheck[]): PolishChecks => ({
  words: !skip.includes('words'),
  contrast: !skip.includes('contrast'),
  consistency: !skip.includes('consistency')
})

/**
 * Sets a light or dark scheme on the root element and finishes the CSS transitions it starts.
 * Serialized into the page by `themeScript`; keep it self-contained.
 */
export const applyThemeInPage = (createKit: typeof createPolishKit, theme: RenderedAuditTheme): string => {
  const kit = createKit()
  const root = document.documentElement
  const other = theme === 'dark' ? 'light' : 'dark'
  const next = kit.nextThemeAttribute(root.getAttribute('data-theme'), theme)

  root.setAttribute('data-theme', next)

  if (root.hasAttribute('data-lumen-scheme')) root.setAttribute('data-lumen-scheme', theme)

  if (root.classList.contains(other)) root.classList.replace(other, theme)

  for (const animation of document.getAnimations()) {
    if (!(animation instanceof CSSTransition)) continue

    try {
      animation.finish()
    } catch {
      // A paused transition can refuse to finish; the settle period still applies.
    }
  }

  return next
}

/**
 * Measures the loaded page. Serialized into the page by `polishScript`; keep it self-contained.
 * Reports element paths, word lengths and colors, never page text.
 */
export const measurePolishInPage = (createKit: typeof createPolishKit, input: PolishPageInput): PolishMeasurement => {
  const kit = createKit()
  const root = document.documentElement
  const scope = document.body ?? root
  const { checks, limits } = input
  const visibilityOptions = {
    checkOpacity: true,
    checkVisibilityCSS: true,
    opacityProperty: true,
    visibilityProperty: true
  }
  let scanLimitReached = false
  let context: CanvasRenderingContext2D | null | undefined

  const canvasColor = (value: string): PolishColor | null => {
    if (context === undefined) {
      const canvas = document.createElement('canvas')

      canvas.width = 1

      canvas.height = 1

      context = canvas.getContext('2d', { willReadFrequently: true })
    }

    if (!context) return null

    context.fillStyle = '#010203'

    context.fillStyle = value

    if (context.fillStyle === '#010203') return null

    context.clearRect(0, 0, 1, 1)

    context.fillRect(0, 0, 1, 1)

    const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data

    return { r, g, b, a: a / 255 }
  }

  const readColor = (value: string): PolishColor | null => kit.parseColor(value) ?? canvasColor(value)

  const holder = document.createElement('div')
  const probe = document.createElement('span')

  holder.setAttribute('aria-hidden', 'true')

  holder.style.cssText = [
    'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden',
    'visibility:hidden;pointer-events:none;color:rgb(1, 2, 3)'
  ].join(';')

  holder.append(probe)

  scope.append(holder)

  probe.style.backgroundColor = 'Canvas'

  const systemCanvas = readColor(getComputedStyle(probe).backgroundColor)
  const canvas = systemCanvas && systemCanvas.a >= 0.999 ? systemCanvas : { r: 255, g: 255, b: 255, a: 1 }
  const tokens: PolishTokenColor[] = []

  for (const name of input.tokenNames) {
    if (!getComputedStyle(probe).getPropertyValue(`--${name}`).trim()) continue

    probe.style.color = `hsl(var(--${name}))`

    const color = readColor(getComputedStyle(probe).color)

    if (color && !(color.r === 1 && color.g === 2 && color.b === 3)) tokens.push({ name, color })
  }

  holder.remove()

  const textTokens = kit.orderTokens(tokens, 'text')
  const backgroundTokens = kit.orderTokens(tokens, 'background')
  const styles = new Map<Element, CSSStyleDeclaration>()

  const styleOf = (element: Element): CSSStyleDeclaration => {
    let style = styles.get(element)

    if (!style) {
      style = getComputedStyle(element)

      styles.set(element, style)
    }

    return style
  }

  /** A clipping box one pixel or less wide or tall: screen-reader-only text or a collapsed panel. */
  const isVisuallyHidden = (element: Element, style: CSSStyleDeclaration): boolean => {
    if (style.display === 'contents') return false

    const rect = element.getBoundingClientRect()

    if (rect.width > 1 && rect.height > 1) return false

    const clip = style.getPropertyValue('clip')

    return (
      (clip !== '' && clip !== 'auto') ||
      style.clipPath !== 'none' ||
      ['hidden', 'clip'].includes(style.overflowX) ||
      ['hidden', 'clip'].includes(style.overflowY)
    )
  }

  const shown = new Map<Element, boolean>()

  /** Excludes hidden, inert, aria-hidden and visually hidden subtrees. */
  const isShown = (element: Element): boolean => {
    const cached = shown.get(element)

    if (cached !== undefined) return cached

    let result =
      !element.hasAttribute('hidden') &&
      !element.hasAttribute('inert') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      !isVisuallyHidden(element, styleOf(element))

    if (result && element.parentElement) result = isShown(element.parentElement)

    shown.set(element, result)

    return result
  }

  const isOffscreen = (element: Element): boolean => {
    const rect = element.getBoundingClientRect()

    return rect.right + window.scrollX <= 0 || rect.bottom + window.scrollY <= 0
  }

  const isRendered = (element: Element): boolean => {
    let box: Element | null = element

    while (box && styleOf(box).display === 'contents') box = box.parentElement

    if (!box || styleOf(element).visibility !== 'visible' || !isShown(element)) return false

    return box.checkVisibility(visibilityOptions) && !isOffscreen(box)
  }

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

  const textHosts = new Set<Element>()
  const breaks = new Map<string, MidWordBreakFinding>()
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const skippedText = 'script, style, noscript, template, textarea, select, option, svg, math, iframe, object, canvas'
  const codeText = 'pre, code, kbd, samp'
  let textNodes = 0
  let wordsExamined = 0

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? ''
    const host = node.parentElement

    if (!host || !text.trim() || host.closest(skippedText)) continue

    textNodes += 1

    if (textNodes > limits.textNodes) {
      scanLimitReached = true

      break
    }

    if (!isRendered(host)) continue

    range.selectNodeContents(node)

    const rects = Array.from(range.getClientRects())

    if (!rects.some(rect => rect.width > 0.5 && rect.height > 0)) continue

    textHosts.add(host)

    if (!checks.words || !kit.spansLines(rects) || host.closest(codeText)) continue

    for (const word of kit.wordCandidates(text)) {
      wordsExamined += 1

      if (wordsExamined > limits.words) {
        scanLimitReached = true

        break
      }

      range.setStart(node, word.start)

      range.setEnd(node, word.end)

      if (!kit.spansLines(Array.from(range.getClientRects()))) continue

      const path = pathOf(host)
      const key = `${path}\n${String(word.length)}`
      const existing = breaks.get(key)

      if (existing) existing.count += 1
      else breaks.set(key, { path, wordLength: word.length, count: 1 })
    }
  }

  const opacityOf = (style: CSSStyleDeclaration): number => {
    const value = Number.parseFloat(style.opacity)

    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1
  }

  const contrastFor = (host: Element, text: PolishColor): ReturnType<typeof kit.resolveContrast> | null => {
    let layers: PolishColor[] = []
    let textOpacity = 1
    let groupOpacity = 1
    let opaque = false

    for (let current: Element | null = host; current; current = current.parentElement) {
      const style = styleOf(current)
      const opacity = opacityOf(style)

      if (opaque) {
        groupOpacity *= opacity

        continue
      }

      if (style.backgroundImage !== 'none' || style.filter !== 'none' || style.mixBlendMode !== 'normal') return null

      const background = readColor(style.backgroundColor)

      if (!background) return null

      if (background.a >= 0.999) {
        opaque = true

        layers.push(background)

        groupOpacity *= opacity

        continue
      }

      if (background.a > 0) {
        const backdrop =
          style.getPropertyValue('backdrop-filter') || style.getPropertyValue('-webkit-backdrop-filter') || 'none'

        if (backdrop !== 'none') return null

        layers.push(background)
      }

      if (opacity < 1) {
        textOpacity *= opacity

        layers = layers.map(layer => kit.withAlpha(layer, opacity))
      }
    }

    return kit.resolveContrast({ text, layers, canvas, textOpacity, groupOpacity })
  }

  const contrastFindings = new Map<string, ContrastFinding>()
  const textColors = new Map<string, number>()
  const fontSizes = new Map<string, number>()
  const colors = new Map<string, PolishColor>()
  let measured = 0
  let unmeasured = 0

  for (const host of textHosts) {
    const style = styleOf(host)
    const color = readColor(style.getPropertyValue('-webkit-text-fill-color') || style.color)

    if (checks.consistency && !host.closest(codeText)) {
      if (color) {
        const key = kit.formatColor(color)

        kit.increment(textColors, key)

        colors.set(key, color)
      }

      kit.increment(fontSizes, kit.formatPixels(style.fontSize))
    }

    if (!checks.contrast || host.closest(':disabled, [aria-disabled="true"]')) continue

    const result = color && color.a > 0 ? contrastFor(host, color) : null

    if (!result || !color) {
      unmeasured += 1

      continue
    }

    measured += 1

    const fontSize = Number.parseFloat(style.fontSize)
    const weight = Number.parseFloat(style.fontWeight)
    const fontWeight = Number.isFinite(weight) ? weight : 400
    const required = kit.requiredContrast(Number.isFinite(fontSize) ? fontSize : 16, fontWeight)

    if (result.ratio >= required) continue

    const path = pathOf(host)
    const foreground = kit.formatColor(result.foreground)
    const background = kit.formatColor(result.background)
    const key = `${path}\n${foreground}\n${background}\n${String(required)}`
    const existing = contrastFindings.get(key)

    if (existing) {
      existing.count += 1

      continue
    }

    const colorToken = kit.matchToken(color, textTokens)
    const backgroundToken = kit.matchToken(result.background, backgroundTokens)

    contrastFindings.set(key, {
      path,
      ratio: kit.floorRatio(result.ratio),
      requiredRatio: required,
      color: foreground,
      background,
      ...(colorToken ? { colorToken } : {}),
      ...(backgroundToken ? { backgroundToken } : {}),
      fontSize: kit.formatPixels(style.fontSize),
      fontWeight,
      count: 1
    })
  }

  let consistency: PolishConsistency | null = null

  if (checks.consistency) {
    const backgrounds = new Map<string, number>()
    const radii = new Map<string, number>()
    const buttonHeights = new Map<string, number>()
    const inputHeights = new Map<string, number>()
    const elements = scope.getElementsByTagName('*')
    const boxes: Element[] = scope === root ? [root] : [root, scope]

    for (let index = 0; index < elements.length; index += 1) {
      if (boxes.length >= limits.elements) {
        scanLimitReached = true

        break
      }

      const element = elements.item(index)

      if (element) boxes.push(element)
    }

    for (const element of boxes) {
      if (!isRendered(element)) continue

      const style = styleOf(element)
      const background = readColor(style.backgroundColor)

      if (background && background.a > 0) {
        const key = kit.formatColor(background)

        kit.increment(backgrounds, key)

        colors.set(key, background)
      }

      const paints =
        (background !== null && background.a > 0) ||
        style.borderTopWidth !== '0px' ||
        style.borderBottomWidth !== '0px' ||
        style.boxShadow !== 'none' ||
        ['img', 'video', 'canvas', 'picture', 'iframe'].includes(element.localName)

      const radius = paints
        ? kit.formatRadius([
            style.borderTopLeftRadius,
            style.borderTopRightRadius,
            style.borderBottomRightRadius,
            style.borderBottomLeftRadius
          ])
        : null

      if (radius) kit.increment(radii, radius)
    }

    const countHeights = (selector: string, counts: Map<string, number>): void => {
      let examined = 0

      for (const control of scope.querySelectorAll(selector)) {
        examined += 1

        if (examined > limits.elements) break

        if (!isRendered(control)) continue

        kit.increment(counts, kit.formatPixels(Math.round(control.getBoundingClientRect().height)))
      }
    }

    const buttons = ['button', 'input[type="button"]', 'input[type="submit"]', 'input[type="reset"]', 'a.ui-button']
    const textInputTypes = ['text', 'email', 'search', 'tel', 'url', 'password', 'number']
    const dateInputTypes = ['date', 'time', 'datetime-local', 'month', 'week']

    const inputs = [
      'input:not([type])',
      ...[...textInputTypes, ...dateInputTypes].map(type => `input[type="${type}"]`),
      'select:not([multiple]):not([size])',
      '[role="combobox"]'
    ]

    // Tabs, switches, menu items and comboboxes built on <button> are other controls with their own sizes.
    countHeights(`:is(${buttons.join(', ')}, [role="button"]):not([role]:not([role="button"]))`, buttonHeights)

    countHeights(`:is(${inputs.join(', ')})`, inputHeights)

    const withTokens = (counts: ReadonlyMap<string, number>, ordered: readonly PolishTokenColor[]): PolishMeasure => {
      const summary = kit.summarizeCounts(counts, limits.values, false)

      return {
        distinct: summary.distinct,
        values: summary.values.map(entry => {
          const color = colors.get(entry.value)
          const token = color ? kit.matchToken(color, ordered) : undefined

          return token ? { ...entry, token } : entry
        })
      }
    }

    const offTokenColors: PolishOffTokenColor[] = []

    if (tokens.length) {
      for (const [usage, counts] of [
        ['text', textColors],
        ['background', backgrounds]
      ] as const) {
        for (const [key, count] of counts) {
          const color = colors.get(key)

          if (color && !kit.matchToken(color, tokens)) offTokenColors.push({ color: key, usage, count })
        }
      }
    }

    offTokenColors.sort((first, second) => second.count - first.count)

    consistency = {
      density: kit.safeToken(root.getAttribute('data-ui-density'), 24),
      tokensResolved: tokens.length,
      textColors: withTokens(textColors, textTokens),
      backgroundColors: withTokens(backgrounds, backgroundTokens),
      fontSizes: kit.summarizeCounts(fontSizes, limits.values, true),
      borderRadii: kit.summarizeCounts(radii, limits.values, true),
      buttonHeights: kit.summarizeCounts(buttonHeights, limits.values, true),
      inputHeights: kit.summarizeCounts(inputHeights, limits.values, true),
      offTokenColors: offTokenColors.slice(0, limits.values)
    }
  }

  const breakList = [...breaks.values()].sort(
    (first, second) => second.count - first.count || second.wordLength - first.wordLength
  )
  const contrastList = [...contrastFindings.values()].sort(
    (first, second) => first.ratio - second.ratio || second.count - first.count
  )

  return {
    midWordBreaks: checks.words ? { total: breakList.length, findings: breakList.slice(0, limits.findings) } : null,
    contrast: checks.contrast
      ? { measured, unmeasured, total: contrastList.length, findings: contrastList.slice(0, limits.findings) }
      : null,
    consistency,
    scanLimitReached
  }
}

/** Builds the page expression that runs the measurement with its kit. */
export const polishScript = (input: PolishPageInput): string =>
  `(${measurePolishInPage.toString()})(${createPolishKit.toString()}, ${JSON.stringify(input)})`

/** Builds the page expression that applies a theme and returns the `data-theme` value it set. */
export const themeScript = (theme: RenderedAuditTheme): string =>
  `(${applyThemeInPage.toString()})(${createPolishKit.toString()}, ${JSON.stringify(theme)})`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const textValue = (value: unknown, maximum = 300): string => (typeof value === 'string' ? value.slice(0, maximum) : '')

const numberValue = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

const records = (value: unknown, limit: number): Record<string, unknown>[] => {
  const items: unknown[] = Array.isArray(value) ? value : []

  return items.slice(0, limit).filter(isRecord)
}

const optionalText = <K extends string>(key: K, value: unknown): Partial<Record<K, string>> => {
  const text = textValue(value, 40)

  return text ? ({ [key]: text } as Partial<Record<K, string>>) : {}
}

const normalizeMeasure = (value: unknown, limits: PolishLimits): PolishMeasure => {
  const source = isRecord(value) ? value : {}

  return {
    distinct: numberValue(source.distinct),
    values: records(source.values, limits.values).map(entry => ({
      value: textValue(entry.value, 80),
      count: numberValue(entry.count),
      ...optionalText('token', entry.token)
    }))
  }
}

const normalizeConsistency = (value: unknown, limits: PolishLimits): PolishConsistency | null => {
  if (!isRecord(value)) return null

  return {
    density: textValue(value.density, 24) || null,
    tokensResolved: numberValue(value.tokensResolved),
    textColors: normalizeMeasure(value.textColors, limits),
    backgroundColors: normalizeMeasure(value.backgroundColors, limits),
    fontSizes: normalizeMeasure(value.fontSizes, limits),
    borderRadii: normalizeMeasure(value.borderRadii, limits),
    buttonHeights: normalizeMeasure(value.buttonHeights, limits),
    inputHeights: normalizeMeasure(value.inputHeights, limits),
    offTokenColors: records(value.offTokenColors, limits.values).map(
      (entry): PolishOffTokenColor => ({
        color: textValue(entry.color, 80),
        usage: entry.usage === 'background' ? 'background' : 'text',
        count: numberValue(entry.count)
      })
    )
  }
}

/** Bounds and type-checks a measurement returned by the page, which is untrusted input. */
export const normalizePolishMeasurement = (value: unknown, limits: PolishLimits = polishLimits): PolishMeasurement => {
  const source = isRecord(value) ? value : {}
  const breaks = isRecord(source.midWordBreaks) ? source.midWordBreaks : null
  const contrast = isRecord(source.contrast) ? source.contrast : null

  return {
    midWordBreaks: breaks
      ? {
          total: numberValue(breaks.total),
          findings: records(breaks.findings, limits.findings).map(entry => ({
            path: textValue(entry.path),
            wordLength: numberValue(entry.wordLength),
            count: numberValue(entry.count)
          }))
        }
      : null,
    contrast: contrast
      ? {
          measured: numberValue(contrast.measured),
          unmeasured: numberValue(contrast.unmeasured),
          total: numberValue(contrast.total),
          findings: records(contrast.findings, limits.findings).map(entry => ({
            path: textValue(entry.path),
            ratio: numberValue(entry.ratio),
            requiredRatio: numberValue(entry.requiredRatio),
            color: textValue(entry.color, 80),
            background: textValue(entry.background, 80),
            ...optionalText('colorToken', entry.colorToken),
            ...optionalText('backgroundToken', entry.backgroundToken),
            fontSize: textValue(entry.fontSize, 24),
            fontWeight: numberValue(entry.fontWeight),
            count: numberValue(entry.count)
          }))
        }
      : null,
    consistency: normalizeConsistency(source.consistency, limits),
    scanLimitReached: source.scanLimitReached === true
  }
}

export const polishPassHasFindings = (pass: PolishMeasurement): boolean =>
  (pass.midWordBreaks?.total ?? 0) > 0 || (pass.contrast?.total ?? 0) > 0

const nodeKit = createPolishKit()

const plural = (count: number, singular: string): string => `${String(count)} ${singular}${count === 1 ? '' : 's'}`

const times = (count: number): string => (count > 1 ? ` x${String(count)}` : '')

const colorLabel = (value: string, token: string | undefined): string => {
  if (!token) return value

  const color = nodeKit.parseColor(value)

  return color && color.a < 1 ? `${token}/${String(Math.round(color.a * 100) / 100)}` : token
}

const tokenColor = (value: string, token: string | undefined): string => (token ? `${token} ${value}` : value)

/** Keeps the first `limit` items and appends `more(hidden)` when `total` exceeds them. */
export const limitList = (
  items: readonly string[],
  total: number,
  limit: number,
  more: (hidden: number) => string
): string[] => {
  const shown = items.slice(0, limit)
  const hidden = Math.max(0, total - shown.length)

  return hidden ? [...shown, more(hidden)] : shown
}

const moreValues = (hidden: number): string => `+${String(hidden)} more`

const measureLine = (label: string, measure: PolishMeasure, colors: boolean): string => {
  const entries = measure.values.map(
    entry => `${colors ? colorLabel(entry.value, entry.token) : entry.value}${times(entry.count)}`
  )
  const listed = limitList(entries, measure.distinct, 8, moreValues)

  return `  ${label}: ${String(measure.distinct)} distinct${listed.length ? `: ${listed.join(', ')}` : ''}`
}

const offTokenLine = (consistency: PolishConsistency): string => {
  if (!consistency.tokensResolved) return '  Off-token colors: not checked; no Lumen color tokens resolved on the page'

  const entries = consistency.offTokenColors.map(entry => `${entry.usage} ${entry.color}${times(entry.count)}`)
  const listed = limitList(entries, entries.length, 8, moreValues)

  return `  Off-token colors: ${String(entries.length)}${listed.length ? `: ${listed.join(', ')}` : ''}`
}

const consistencyLines = (consistency: PolishConsistency): string[] => [
  measureLine('Text colors', consistency.textColors, true),
  measureLine('Background colors', consistency.backgroundColors, true),
  measureLine('Font sizes', consistency.fontSizes, false),
  measureLine('Border radii', consistency.borderRadii, false),
  measureLine('Button heights', consistency.buttonHeights, false),
  measureLine('Input heights', consistency.inputHeights, false),
  offTokenLine(consistency)
]

const passHeading = (pass: RenderedPolishPass): string => {
  const details = [
    pass.themeAttribute ? `data-theme=${pass.themeAttribute}` : '',
    pass.consistency?.density ? `density ${pass.consistency.density}` : ''
  ].filter(Boolean)

  const counts = [
    pass.midWordBreaks ? plural(pass.midWordBreaks.total, 'mid-word break') : '',
    pass.contrast
      ? `${plural(pass.contrast.total, 'low-contrast text')} (${String(pass.contrast.measured)} measured, ${String(
          pass.contrast.unmeasured
        )} unmeasured)`
      : '',
    pass.scanLimitReached ? 'scan limit reached' : ''
  ].filter(Boolean)

  const heading = `Theme ${pass.theme}${details.length ? ` (${details.join(', ')})` : ''}`

  return `${heading}: ${counts.join('; ') || 'checks skipped'}`
}

const breakLine = (finding: MidWordBreakFinding): string =>
  `  Mid-word break: ${finding.path} (${String(finding.wordLength)}-letter word)${times(finding.count)}`

const contrastLine = (finding: ContrastFinding): string =>
  [
    `  Low contrast: ${finding.path} ${String(finding.ratio)}:1 (needs ${String(finding.requiredRatio)}:1)`,
    `text ${tokenColor(finding.color, finding.colorToken)}`,
    `background ${tokenColor(finding.background, finding.backgroundToken)}`,
    `${finding.fontSize} ${String(finding.fontWeight)}${times(finding.count)}`
  ].join(', ')

/** Text output for one theme pass: findings first, then one line per consistency measure. */
export const formatPolishPass = (pass: RenderedPolishPass, limit = polishTextFindingLimit): string[] => {
  const lines = [passHeading(pass)]

  if (pass.midWordBreaks) {
    lines.push(
      ...limitList(
        pass.midWordBreaks.findings.map(breakLine),
        pass.midWordBreaks.total,
        limit,
        hidden => `  +${String(hidden)} more mid-word breaks`
      )
    )
  }

  if (pass.contrast) {
    lines.push(
      ...limitList(
        pass.contrast.findings.map(contrastLine),
        pass.contrast.total,
        limit,
        hidden => `  +${String(hidden)} more low-contrast texts`
      )
    )
  }

  if (pass.consistency) lines.push(...consistencyLines(pass.consistency))

  return lines
}
