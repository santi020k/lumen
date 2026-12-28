// Native SVGs are isolated images. Resolve the existing chart paint rules and theme tokens
// into SVG presentation attributes; web renderers keep their normal CSS cascade.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { readCssNodes, splitCssSelectors } from './css-source.mjs'
import { parseTypeScale } from './type-scale.mjs'

const shape = '.ui-chart svg :where(path, polyline, line)'
const parts = new Map([
  ['grid-line', [shape, '.ui-chart__grid line']],
  ['grid-label', ['.ui-chart__grid text']],
  ['axis-label', ['.ui-chart__axis-labels text']],
  ['compact-labels', ['.ui-chart__category-labels--compact']],
  ['datum-hit', ['.ui-chart svg .ui-chart__datum-hit']],
  ['bar', ['.ui-bar-chart__marks rect']],
  ['pie', [shape, '.ui-pie-chart__slices path']],
  ['line', [shape, '.ui-line-chart__line']],
  ['line-area', [shape, '.ui-line-chart__area']],
  ['line-point', ['.ui-line-chart__point']],
  ...[2, 3, 4].map(index => [
    `series-${index}`,
    [`.ui-line-chart__series.ui-chart-tone--series-${index} .ui-line-chart__line`]
  ]),
  [
    'series-5-8',
    [
      '.ui-line-chart__series:is( .ui-chart-tone--series-5, .ui-chart-tone--series-6, .ui-chart-tone--series-7, .ui-chart-tone--series-8 ) .ui-line-chart__line'
    ]
  ],
  ...['solid', 'dashed', 'dotted'].map(dash => [
    dash,
    [`.ui-line-chart__series .ui-line-chart__line[data-ui-chart-dash="${dash}"]`]
  ]),
  ['reference', [shape, '.ui-chart__reference']],
  ['crosshair', [shape, '.ui-chart__crosshair']],
  ['annotation-line', [shape, '.ui-chart__annotation line']],
  ['annotation-text', ['.ui-chart__annotation text']],
  ['range-area', [shape, '.ui-range-chart__area']],
  ['range-interval', [shape, '.ui-range-chart__interval']],
  ['scatter-point', ['.ui-scatter-chart__marks circle']],
  ['scatter-region', ['.ui-scatter-chart__references rect']],
  ['scatter-line', [shape, '.ui-scatter-chart__references line']],
  ['connector', [shape, '.ui-waterfall-chart__connector']],
  ['heatmap-cell', ['.ui-heatmap__cells rect']],
  ['heatmap-missing', ['.ui-heatmap__missing']],
  ['calendar-weekday', ['.ui-calendar-heatmap__weekday']],
  ['calendar-month', ['.ui-calendar-heatmap__month']],
  ['calendar-cell', ['.ui-calendar-heatmap__cell']],
  ['calendar-empty', ['.ui-calendar-heatmap__cell[data-missing]']],
  ['calendar-missing', ['.ui-calendar-heatmap__missing']],
  ['sparkline-line', ['.ui-sparkline__line']],
  ['sparkline-area', ['.ui-sparkline__area']]
])
const selectors = new Set([...parts.values()].flat())
const paints = new Set([
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'vector-effect',
  'paint-order',
  'rx',
  'display',
  'font-size',
  'dominant-baseline',
  'text-anchor'
])
const rules = source =>
  readCssNodes(source).flatMap(node => {
    if (!node.body) return []
    if (node.header.startsWith('@layer')) return rules(node.body)
    return node.header.startsWith('@') ? [] : [node]
  })
const declarations = body =>
  [...body.matchAll(/^\s*([\w-]+)\s*:\s*([^;]+);/gmu)].map(([, name, value]) => [name, value.trim()])

const resolve = (value, variables, seen = new Set()) =>
  value.replaceAll(/var\((--[\w-]+)(?:, (\d+px))?\)/gu, (_, name, fallback) => {
    if (name === '--ui-chart-color') return 'currentColor'
    if (fallback && !variables.has(name)) return fallback
    if (seen.has(name) || !variables.has(name)) throw new Error(`Unresolved Native chart token ${name}`)
    return resolve(variables.get(name), variables, new Set([...seen, name]))
  })

// usvg accepts CSS3 rgb()/rgba(); do not rely on its support for space-separated CSS4 hsl().
const literalColor = value =>
  value.replaceAll(
    /hsl\((\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%(?: \/ ([\d.]+))?\)/gu,
    (_, hue, saturation, lightness, alpha) => {
      const light = Number(lightness) / 100
      const amplitude = (Number(saturation) / 100) * Math.min(light, 1 - light)
      const rgb = [0, 8, 4].map(offset => {
        const angle = (offset + Number(hue) / 30) % 12
        return Math.round(255 * (light - amplitude * Math.max(-1, Math.min(angle - 3, 9 - angle, 1))))
      })
      return alpha === undefined ? `rgb(${rgb.join(',')})` : `rgba(${rgb.join(',')},${alpha})`
    }
  )

export const readDioxusChartPaints = async root => {
  const tokens = JSON.parse(await readFile(join(root, 'tokens/lumen.tokens.json'), 'utf8'))
  const names = ['default', ...Object.keys(tokens.$extensions['com.santi020k.lumen'].readingThemes)]
  // Chart labels use fixed type roles; a fluid role has no single SVG length and stays unresolved.
  const typeScale = parseTypeScale(tokens)
    .filter(role => role.fluid === undefined)
    .map(role => [`--ui-text-${role.name}`, `${role.fontSize / 16}rem`])
  const sources = await Promise.all(
    ['chart', 'bar-chart', 'pie-chart', 'line-chart', 'calendar-heatmap', 'sparkline'].map(name =>
      readFile(join(root, `packages/core/styles/parts/${name}.css`), 'utf8')
    )
  )
  const paintRules = sources.flatMap(rules).flatMap(rule =>
    splitCssSelectors(rule.header)
      .map(selector => selector.replaceAll(/\s+/gu, ' '))
      .filter(selector => selectors.has(selector))
      .map(selector => [selector, declarations(rule.body).filter(([name]) => paints.has(name))])
  )
  const records = []
  for (const name of names) {
    const themeRules =
      name === 'default' ? [] : rules(await readFile(join(root, `packages/lumen/styles/themes/${name}.css`), 'utf8'))
    for (const scheme of ['light', 'dark']) {
      const variables = new Map(typeScale)
      for (const [prefix, group] of [
        ['', tokens.color[scheme]],
        ['chart-', tokens.visualization.color[scheme]]
      ]) {
        for (const [role, token] of Object.entries(group)) {
          if (!role.startsWith('$'))
            variables.set(`--${prefix}${role}`, token.$extensions['com.santi020k.lumen'].cssValue)
        }
      }
      // Scheme rule first, then the preset's aliases; conditional component overrides are skipped.
      for (const rule of themeRules) {
        const dark = rule.header.includes('[data-lumen-scheme="dark"]')
        const light = !dark && rule.header.includes('[data-lumen-scheme="light"]')
        const preset = splitCssSelectors(rule.header).includes(`[data-lumen-preset="${name}"]`)
        if ((dark && scheme === 'dark') || (light && scheme === 'light') || preset) {
          for (const [key, value] of declarations(rule.body)) {
            if (key.startsWith('--')) variables.set(key, value)
          }
        }
      }
      const tones = [
        ...Array.from({ length: 8 }, (_, index) => `series-${index + 1}`),
        'brand',
        'accent',
        'success',
        'warning',
        'danger',
        'neutral'
      ].map(tone => {
        let role = tone
        if (tone.startsWith('series-')) role = `chart-${tone}`
        else if (tone === 'neutral') role = 'ink-soft'
        return [tone, literalColor(resolve(`hsl(var(--${role}))`, variables))]
      })
      // The SVG image has no CSS ancestor. Keep icon colors separate so icon-only consumers
      // need not link the chart presentation attributes.
      const iconColors = ['ink', 'ink-soft', 'ink-muted', 'brand', 'on-brand', 'on-danger', 'danger', 'success'].map(
        role => {
          const color = literalColor(resolve(`hsl(var(--${role}))`, variables))
          const channels = /^rgb\((\d+),(\d+),(\d+)\)$/u.exec(color)
          if (!channels) throw new Error(`Unresolved ${name}/${scheme} icon foreground ${role}`)
          return [role, channels.slice(1).map(Number)]
        }
      )
      // SVG images cannot evaluate color-mix(). Store the sRGB endpoints for interpolation in Rust.
      const heatmap = [
        'sequential-low',
        'sequential-high',
        'diverging-mid',
        'diverging-positive',
        'diverging-negative',
        'surface-muted'
      ].map(role => {
        const token = role === 'surface-muted' ? role : `chart-${role}`
        const color = literalColor(resolve(`hsl(var(--${token}))`, variables))
        const channels = /^rgb\((\d+),(\d+),(\d+)\)$/u.exec(color)
        if (!channels) throw new Error(`Unresolved ${name}/${scheme} heatmap endpoint ${role}`)
        return [role, channels.slice(1).map(Number)]
      })
      const colorRoles = []
      const attributes = [...parts].map(([part, selected]) => {
        const merged = new Map()
        const roles = new Map()
        for (const [selector, entries] of paintRules) {
          if (!selected.includes(selector)) continue
          for (const [key, value] of entries) {
            if (part === 'heatmap-cell' && key === 'fill') continue
            const token = /^hsl\(var\(--([\w-]+)\)(?: \/ ([\d.]+))?\)$/u.exec(value)
            // Preserve the winning declaration when more than one rule paints a part.
            if (token) roles.set(key, [part, key, token[1], token[2] ?? ''])
            else roles.delete(key)
            let literal = literalColor(resolve(value, variables))
            const mix = /^color-mix\(in srgb, currentColor (\d+)%, transparent\)$/u.exec(literal)
            if (mix) {
              literal = 'currentColor'
              merged.set(`${key}-opacity`, String(Number(mix[1]) / 100))
            }
            // SVG presentation lengths do not understand CSS rem units. The canonical chart
            // label size uses the standard 16px root; custom CSS typography remains external.
            if (key === 'font-size' && literal.endsWith('rem')) literal = String(Number(literal.slice(0, -3)) * 16)
            if (literal.includes('var(') || literal.includes('hsl(') || literal.includes('color-mix('))
              throw new Error(`Unresolved ${name}/${scheme} ${part} paint`)
            merged.set(key, literal)
          }
        }
        if (merged.size === 0) throw new Error(`Missing canonical Native chart paints for ${part}`)
        colorRoles.push(...roles.values())
        return [part, [...merged]]
      })
      const track = literalColor(resolve('hsl(var(--surface-strong))', variables))
      if (!track.startsWith('rgb(')) throw new Error(`Unresolved ${name}/${scheme} summary track`)
      attributes.push(['summary-track', [['stroke', track]]])
      colorRoles.push(['summary-track', 'stroke', 'surface-strong', ''])
      records.push({ preset: name, scheme, parts: attributes, tones, heatmap, iconColors, colorRoles })
    }
  }
  return records
}

export const buildDioxusChartPaints = async root => {
  const records = await readDioxusChartPaints(root)
  const pair = ([name, value]) => `(${JSON.stringify(name)}, ${JSON.stringify(value)})`
  return [
    '// Generated by scripts/generate-dioxus-css.mjs from canonical theme tokens and chart CSS.',
    '// Do not edit. Responsive and animation rules remain renderer limitations.',
    "pub(crate) struct IconColors { pub preset: &'static str, pub scheme: &'static str, pub colors: &'static [(&'static str, [u8; 3])] }",
    'pub(crate) const ICON_COLORS: &[IconColors] = &[',
    ...records.map(
      record =>
        `    IconColors { preset: ${JSON.stringify(record.preset)}, scheme: ${JSON.stringify(record.scheme)}, colors: &[${record.iconColors.map(pair).join(', ')}] },`
    ),
    '];',
    'pub(super) const COLOR_ROLES: &[(&str, &str, &str, &str)] = &[',
    ...records[0].colorRoles.map(entry => `    (${entry.map(value => JSON.stringify(value)).join(', ')}),`),
    '];',
    "pub(super) struct Paints { pub preset: &'static str, pub scheme: &'static str, pub parts: &'static [(&'static str, &'static [(&'static str, &'static str)])], pub tones: &'static [(&'static str, &'static str)], pub heatmap: &'static [(&'static str, [u8; 3])] }",
    'pub(super) const PAINTS: &[Paints] = &[',
    ...records.map(
      record =>
        `    Paints { preset: ${JSON.stringify(record.preset)}, scheme: ${JSON.stringify(record.scheme)}, parts: &[${record.parts.map(([part, entries]) => `(${JSON.stringify(part)}, &[${entries.map(pair).join(', ')}])`).join(', ')}], tones: &[${record.tones.map(pair).join(', ')}], heatmap: &[${record.heatmap.map(pair).join(', ')}] },`
    ),
    '];',
    ''
  ].join('\n')
}
