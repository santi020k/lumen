import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  addAriaStateAliases,
  buildDioxusCss,
  embedLocalFontUrls,
  inlineImports,
  splitFontFaces
} from './generate-dioxus-css.mjs'
import { buildDioxusChartPaints, readDioxusChartPaints } from './lib/dioxus-chart-paints.mjs'

test('checkbox and switch state rules gain aria-checked twins', () => {
  const css = addAriaStateAliases('.ui-checkbox:checked { color: red; }\n.ui-switch:checked::before { x: 1; }')

  assert.match(css, /\.ui-checkbox:checked,\n\.ui-checkbox\[aria-checked="true"\] \{/u)

  assert.match(css, /\.ui-switch\[aria-checked="true"\]::before/u)
})

test('state aliases follow other pseudo-classes in the same compound selector', () => {
  const css = addAriaStateAliases('.ui-switch:dir(rtl):checked::before { transform: none; }')

  assert.match(css, /\.ui-switch:dir\(rtl\)\[aria-checked="true"\]::before \{/u)

  assert.equal(addAriaStateAliases('.ui-switch-group:checked, .ui-switch:not(:checked) { a: b; }'), null)

  assert.equal(addAriaStateAliases('.ui-switch .other:checked { a: b; }'), null)
})

test('aliases reach rules nested in at-rules and nested selectors', () => {
  const css = addAriaStateAliases('@layer a { @media (x) { .ui-field { .ui-checkbox:indeterminate { y: 1; } } } }')

  assert.match(css, /\.ui-checkbox\[aria-checked="mixed"\]/u)
  assert.match(css, /^@layer a \{/u)
})

test('untouched stylesheets report no change and keep unrelated rules verbatim', () => {
  assert.equal(addAriaStateAliases('.ui-button { color: red; }\n@media (x) { .a { b: c; } }'), null)

  const css = addAriaStateAliases('/* keep */ .a { b: c; }\n.ui-switch:checked { d: e; }')

  assert.match(css, /\.a \{ b: c; \}/u)
})

test('an alias is not added twice when the source already has it', () => {
  const css = addAriaStateAliases('.ui-switch:checked, .ui-switch[aria-checked="true"] { d: e; }')

  assert.equal(css, null)
})

test('long selector lists stay linear', () => {
  const selectors = Array.from({ length: 20_000 }, (_, index) => `.x${index}`).join(', ')
  const started = performance.now()
  const css = addAriaStateAliases(`${selectors}, .ui-checkbox:checked { a: b; }`)

  assert.ok(css.endsWith('.ui-checkbox[aria-checked="true"] { a: b; }'))

  assert.ok(performance.now() - started < 2000)
})

test('local imports are inlined and cycles or remote imports are rejected', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-dioxus-css-'))

  try {
    await writeFile(join(directory, 'a.css'), '@import "./b.css";\n.a { b: c; }')

    await writeFile(join(directory, 'b.css'), '.b { c: d; }')

    assert.equal(await inlineImports(join(directory, 'a.css')), '.b { c: d; }\n.a { b: c; }')

    await writeFile(join(directory, 'loop.css'), '@import "./loop.css";')

    await assert.rejects(inlineImports(join(directory, 'loop.css')), /Cyclic CSS import/u)

    await writeFile(join(directory, 'remote.css'), '@import "https://example.com/x.css";')

    await assert.rejects(inlineImports(join(directory, 'remote.css')), /Only local CSS imports/u)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('embedded fonts preserve bytes and resolve relative to each owning stylesheet', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-dioxus-fonts-'))

  try {
    await mkdir(join(directory, 'fonts'))

    await mkdir(join(directory, 'themes'))

    await writeFile(join(directory, 'fonts/default.woff2'), new Uint8Array([0, 1, 2, 253, 254, 255]))

    await writeFile(join(directory, 'fonts/theme.woff2'), new Uint8Array([3, 4, 5]))

    await writeFile(
      join(directory, 'entry.css'),
      [
        '@import "./themes/optional.css";',
        '@font-face { font-family: "Default"; src: url("./fonts/default.woff2") format("woff2"); }'
      ].join('\n')
    )

    await writeFile(
      join(directory, 'themes/optional.css'),
      "@font-face { font-family: 'Optional'; src: url('../fonts/theme.woff2') format('woff2'); }"
    )

    const css = await inlineImports(join(directory, 'entry.css'))
    const encoded = Buffer.from([0, 1, 2, 253, 254, 255]).toString('base64')

    assert.ok(css.includes(`url("data:font/woff2;base64,${encoded}") format("woff2")`))

    assert.ok(css.includes('url("data:font/woff2;base64,AwQF") format(\'woff2\')'))

    assert.doesNotMatch(css, /url\(["']?\.\.?\//u)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('external, embedded, non-font and quoted lookalike URLs remain unchanged', async () => {
  const css = [
    '@font-face { src: url("https://example.com/font.woff2"), url(//example.com/font.woff2); }',
    '@font-face { src: url("data:font/woff2;base64,"), url(/fonts/public.woff2); }',
    '.art { background: url("./image.svg"); content: "url(./not-a-font.woff2)"; }',
    '/* url("./not-a-font.woff2") */'
  ].join('\n')

  assert.equal(await embedLocalFontUrls(css, '/unused/entry.css'), css)
})

test('font faces move out of the stylesheet, and repeats keep only their first declaration', () => {
  const inter = '@font-face { font-family: "Lumen Inter"; src: url("data:font/woff2;base64,AAAA"); }'
  const geist = '@font-face { font-family: "Lumen Geist"; src: url("data:font/woff2;base64,BBBB"); }'
  const css = [inter, '.a { b: c; }', geist, inter, '@layer theme {', inter, '}', '.d { e: f; }'].join('\n')

  assert.deepEqual(splitFontFaces(css), {
    css: ['.a { b: c; }', '@layer theme {', '}', '.d { e: f; }'].join('\n'),
    faces: [inter, geist]
  })
})

test('a stylesheet without font faces, or with only lookalike at-rules, is returned unchanged', () => {
  const css = [
    '@layer a { .b { c: d; } }',
    '@font-feature-values Font { @swash { fancy: 1; } }',
    '@font-faces { a: b; }'
  ].join('\n')

  assert.deepEqual(splitFontFaces(css), { css, faces: [] })
})

test('font faces in comments and strings are not rules', () => {
  const css = [
    '/* @font-face { font-family: "A"; } */',
    '.x::before { content: "@font-face { font-family: \\"A\\"; }"; }'
  ].join('\n')

  const face = '@font-face { font-family: "A"; }'

  assert.deepEqual(splitFontFaces(`${face}\n${css}`), { css, faces: [face] })
})

test('font face extraction rejects an unterminated rule and stays linear', () => {
  assert.throws(() => splitFontFaces('@font-face { font-family: "A";'), /Unterminated @font-face/u)

  const rule = '@font-face { font-family: "A"; }\n'
  const started = performance.now()
  const { css, faces } = splitFontFaces(`${rule.repeat(50_000)}.a { b: c; }`)

  assert.equal(css, '.a { b: c; }')

  assert.deepEqual(faces, [rule.trim()])

  assert.ok(performance.now() - started < 2000)
})

test('the bundled stylesheet has no font faces, and the fonts stylesheet declares each face once', async () => {
  const { css, fonts } = await buildDioxusCss()

  assert.doesNotMatch(css, /@font-face/u)

  assert.doesNotMatch(css, /data:font\/woff2/u)

  const faces = fonts
    .split('@font-face')
    .slice(1)
    .map(rule => rule.slice(0, rule.indexOf('}')))

  assert.ok(faces.length > 0)

  assert.equal(new Set(faces).size, faces.length)

  assert.ok(faces.every(face => face.includes('data:font/woff2;base64,')))

  assert.doesNotMatch(fonts, /url\(["']?\.\.?\/[^)]*\.woff2/u)
})

test('every theme font in the bundled stylesheet has a face and a system fallback', async () => {
  const { css, fonts } = await buildDioxusCss()
  const stacks = [...css.matchAll(/--ui-font(?:-heading|-mono)?:([^;]*);/gu)].map(match => match[1].trim())
  const families = new Set(stacks.flatMap(stack => stack.split(',').map(family => family.trim())))
  const lumenFamilies = [...families].filter(family => family.startsWith('"Lumen '))

  assert.ok(lumenFamilies.length > 0)

  for (const family of lumenFamilies) assert.ok(fonts.includes(`font-family: ${family};`), family)

  for (const stack of stacks) {
    const fallback = stack.split(',').at(-1).trim()

    assert.ok(['sans-serif', 'serif', 'monospace', 'initial', 'inherit'].includes(fallback), stack)
  }
})

test('the bundled stylesheet is self-contained and carries the button resets', async () => {
  const { css } = await buildDioxusCss()

  assert.doesNotMatch(css, /@import/u)
  assert.ok(css.includes('details:not([open]) > :not(summary:first-of-type)'))
  assert.ok(css.includes('transition: display var(--ui-duration) allow-discrete'))

  assert.match(css, /button\.ui-checkbox,\nbutton\.ui-switch \{\n {2}padding: 0;/u)

  assert.match(css, /\.ui-checkbox\[aria-checked="mixed"\]/u)
  assert.ok(css.includes('.ui-switch[aria-checked="true"] > .ui-dioxus-switch-thumb'))
  for (const variant of ['filled', 'underline', 'quiet', 'soft', 'inset']) {
    assert.ok(css.includes(`.ui-form[data-ui-dioxus-native][data-ui-field-variant="${variant}"]`))
  }
  for (const placement of ['inside', 'start']) {
    assert.ok(css.includes(`.ui-form[data-ui-dioxus-native][data-ui-label-placement="${placement}"]`))
  }
  assert.ok(css.includes('button[data-ui-dioxus-native]:focus'))
  assert.ok(css.includes('.ui-chart[data-ui-dioxus-native]'))
  assert.ok(css.includes('.ui-tabs[data-ui-dioxus-native]'))
  assert.ok(css.includes('.ui-tabs [role="tablist"][data-ui-dioxus-native]'))
})

test('Native SVG presentation attributes preserve canonical paints without selectors', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const source = await buildDioxusChartPaints(root)
  const records = await readDioxusChartPaints(root)
  assert.doesNotMatch(source, /var\(|hsl\(|color-mix\(|@container|@media|css:|ui-chart__/u)
  assert.match(source, /preset: "classic", scheme: "dark"/u)
  assert.match(source, /preset: "default", scheme: "light"/u)
  for (const record of records) {
    const iconColors = Object.fromEntries(record.iconColors)
    assert.notDeepEqual(iconColors.ink, iconColors['on-brand'])
    assert.notDeepEqual(iconColors.danger, iconColors['on-danger'])
    assert.deepEqual(record.colorRoles, records[0].colorRoles)
    assert.deepEqual(
      record.colorRoles.filter(([part, key]) => part === 'crosshair' && key === 'stroke'),
      [['crosshair', 'stroke', 'chart-selection', '']]
    )
    assert.ok(record.colorRoles.some(([part, key, role]) => part === 'pie' && key === 'stroke' && role === 'surface'))
    assert.ok(record.colorRoles.some(([, , role, alpha]) => role === 'chart-grid' && alpha === '0.32'))
    const part = name => Object.fromEntries(record.parts.find(([key]) => key === name)?.[1] ?? [])
    assert.match(part('summary-track').stroke, /^rgb\(/u)
    assert.deepEqual(part('sparkline-line'), {
      'vector-effect': 'non-scaling-stroke',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.5'
    })
    assert.deepEqual(part('sparkline-area'), { fill: 'currentColor', 'fill-opacity': '0.24', stroke: 'none' })
    assert.deepEqual(part('datum-hit'), { fill: 'transparent', stroke: 'none' })
    assert.equal(part('bar').fill, 'currentColor')
    assert.equal(part('bar').rx, '5px')
    assert.equal(part('grid-line')['stroke-dasharray'], undefined)
    assert.equal(part('line-point')['stroke-width'], '2.5')
    assert.equal(part('heatmap-cell').stroke, part('pie').stroke)
    assert.equal(part('pie').fill, 'currentColor')
    assert.match(part('pie').stroke, /^rgb\(/u)
    assert.equal(part('grid-label')['font-size'], '11')
    assert.match(part('grid-label').fill, /^rgb\(/u)
    assert.equal(part('grid-label')['text-anchor'], 'end')
    assert.equal(part('compact-labels').display, 'none')
    assert.equal(part('line').stroke, 'currentColor')
    assert.equal(part('line-point').stroke, 'currentColor')
    assert.equal(part('series-2')['stroke-dasharray'], '8 5')
    assert.equal(part('series-5-8')['stroke-dasharray'], '2 5')
    assert.equal(part('solid')['stroke-dasharray'], 'none')
    assert.equal(part('dashed')['stroke-dasharray'], '6 4')
    assert.equal(part('dotted')['stroke-dasharray'], '1 4')
    assert.equal(part('range-area')['fill-opacity'], '0.18')
    assert.equal(part('range-interval')['stroke-opacity'], '0.45')
    assert.equal(part('scatter-point')['fill-opacity'], '0.72')
    assert.match(part('scatter-region').fill, /^rgb\(/u)
    assert.match(part('connector').stroke, /^rgb\(/u)
    assert.equal(part('heatmap-cell').fill, undefined)
    assert.notEqual(part('calendar-cell').fill, part('calendar-empty').fill)
    assert.equal(record.heatmap.length, 6)
    for (const [, channels] of record.heatmap) {
      assert.equal(channels.length, 3)
      assert.ok(channels.every(channel => Number.isInteger(channel) && channel >= 0 && channel <= 255))
    }
  }
})
