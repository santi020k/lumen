// Native SVGs are isolated images. Resolve the existing chart paint rules and theme tokens
// into a small embedded stylesheet; web renderers keep their normal CSS cascade.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { readCssNodes, splitCssSelectors } from './css-source.mjs'

const selectors = new Set([
  '.ui-chart__grid line',
  '.ui-chart__grid text',
  '.ui-chart__axis-labels text',
  '.ui-chart__category-labels--compact',
  '.ui-chart svg .ui-chart__datum-hit',
  '.ui-bar-chart__marks rect',
  '.ui-pie-chart__slices path',
  '.ui-sparkline__line',
  '.ui-sparkline__area'
])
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
  value.replaceAll(/var\((--[\w-]+)\)/gu, (_, name) => {
    if (name === '--ui-chart-color') return 'currentColor'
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

export const buildDioxusChartPaints = async root => {
  const tokens = JSON.parse(await readFile(join(root, 'tokens/lumen.tokens.json'), 'utf8'))
  const names = ['default', ...Object.keys(tokens.$extensions['com.santi020k.lumen'].readingThemes)]
  const sources = await Promise.all(
    ['chart', 'bar-chart', 'pie-chart', 'sparkline'].map(name =>
      readFile(join(root, `packages/core/styles/parts/${name}.css`), 'utf8')
    )
  )
  const paintRules = sources
    .flatMap(rules)
    .flatMap(rule =>
      splitCssSelectors(rule.header)
        .filter(selector => selectors.has(selector))
        .map(selector => [
          selector === '.ui-chart svg .ui-chart__datum-hit' ? 'rect.ui-chart__datum-hit' : selector,
          declarations(rule.body).filter(([name]) => paints.has(name))
        ])
    )
    // Removing the external figure selector lowers specificity. Keep hit rectangles transparent
    // after equally-specific bar rules; inline caller paints retain normal CSS precedence.
    .sort(([left], [right]) => Number(left.includes('datum-hit')) - Number(right.includes('datum-hit')))
  const records = []
  for (const name of names) {
    const themeRules =
      name === 'default' ? [] : rules(await readFile(join(root, `packages/lumen/styles/themes/${name}.css`), 'utf8'))
    for (const scheme of ['light', 'dark']) {
      const variables = new Map()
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
      const css = [
        ...tones.map(([tone, color]) => `.ui-chart-tone--${tone}{color:${color}}`),
        ...paintRules.map(
          ([selector, entries]) =>
            `${selector}{${entries.map(([key, value]) => `${key}:${literalColor(resolve(value, variables))}`).join(';')}}`
        )
      ].join('\n')
      if (css.includes('var(') || css.includes('hsl(')) throw new Error(`Unresolved ${name}/${scheme} chart paints`)
      records.push(
        `    Paints { preset: ${JSON.stringify(name)}, scheme: ${JSON.stringify(scheme)}, css: ${JSON.stringify(css)}, tones: &[${tones.map(([tone, color]) => `(${JSON.stringify(tone)}, ${JSON.stringify(color)})`).join(', ')}] },`
      )
    }
  }
  return [
    '// Generated by scripts/generate-dioxus-css.mjs from canonical theme tokens and chart CSS.',
    '// Do not edit. Conditional responsive, animation, and custom-palette rules remain renderer limitations.',
    "pub(super) struct Paints { pub preset: &'static str, pub scheme: &'static str, pub css: &'static str, pub tones: &'static [(&'static str, &'static str)] }",
    'pub(super) const PAINTS: &[Paints] = &[',
    ...records,
    '];',
    ''
  ].join('\n')
}
