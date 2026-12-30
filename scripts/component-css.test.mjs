import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

import { normalizeCssFamily, partitionComponentCss, selectorFamilies } from './lib/component-css.mjs'
import { readCssNodes, splitCssSelectors } from './lib/css-source.mjs'

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

const styleRules = css =>
  readCssNodes(css).flatMap(node => {
    if (node.body === null) return []
    if (node.header.startsWith('@')) return styleRules(node.body)

    return [{ selectors: splitCssSelectors(node.header), body: node.body }]
  })

test('CSS scanning preserves nested and quoted delimiters', () => {
  const css = '/* heading */ @layer demo { .ui-button::before { content: "};{,"; } } .ui-card { color:red; }'
  const nodes = readCssNodes(css)

  assert.equal(nodes.length, 2)

  assert.equal(nodes[0].header, '@layer demo')

  assert.match(nodes[0].body, /content: "};{,"/)

  assert.equal(nodes[1].header, '.ui-card')

  assert.deepEqual(splitCssSelectors('.ui-button:is(:hover, :focus), [data-label="x,y"] .ui-card'), [
    '.ui-button:is(:hover, :focus)',
    '[data-label="x,y"] .ui-card'
  ])

  assert.throws(() => readCssNodes('.ui-button { content: "unterminated'), /Unterminated CSS string/)

  assert.throws(() => readCssNodes('.ui-button { color:red;'), /Unterminated CSS block/)

  assert.equal(readCssNodes(`/*${'x'.repeat(100_000)}*/ .ui-button { color:red; }`).length, 1)
})

test('selectors follow the affected component rather than pulling in ancestor features', () => {
  assert.deepEqual(selectorFamilies('.ui-card__footer .ui-button__content'), ['button'])

  assert.deepEqual(selectorFamilies(':is(.ui-line-chart, .ui-bar-chart) .ui-chart__plot > svg'), ['chart'])

  assert.deepEqual(selectorFamilies('.ui-prose :where(code:not(.ui-code, .ui-code code))'), ['prose'])

  assert.deepEqual(selectorFamilies('.ui-card:has(.ui-button)'), ['card'])

  assert.deepEqual(selectorFamilies('[data-ui-list-box-option][aria-selected="true"]'), ['list-box'])

  assert.equal(normalizeCssFamily('code-tabs__tab--active'), 'tabs')
})

test('splitting grouped selectors keeps each component cascade in canonical order', () => {
  const result = partitionComponentCss([
    '@layer lumen.tokens { :root { --brand: blue; } } @layer lumen.components { .ui-button, .ui-calendar { color:red; } .ui-button { color:blue; } }'
  ])

  assert.match(result.foundation, /--brand: blue/)

  assert.doesNotMatch(result.parts.get('button'), /ui-calendar/)

  assert.doesNotMatch(result.parts.get('calendar'), /color:blue/)

  const button = result.parts.get('button')

  assert(button.indexOf('color:red') < button.indexOf('color:blue'))
})

test('selectors from one rule share a list per owner without merging distinct rules', () => {
  const { parts } = partitionComponentCss([
    `@layer lumen.components {
    .ui-button, .ui-calendar, .ui-button__icon { color: red; }
    .ui-button { color: red; }
    .ui-button__icon { color: blue; }
  }`
  ])
  const button = styleRules(parts.get('button'))

  // The duplicated body is written once per owner, so it doesn't repeat per selector.
  assert.deepEqual(
    button.map(rule => rule.selectors),
    [['.ui-button', '.ui-button__icon'], ['.ui-button'], ['.ui-button__icon']]
  )

  assert.match(parts.get('button'), /^@layer lumen\.components \{/u)

  assert.deepEqual(
    styleRules(parts.get('calendar')).map(rule => rule.selectors),
    [['.ui-calendar']]
  )
})

test('selector lists follow owners merged by later rules', () => {
  const { parts } = partitionComponentCss(['.ui-alpha, .ui-beta { color: red; } .ui-alpha.ui-beta { color: blue; }'])

  assert.equal(parts.has('beta'), false)

  assert.deepEqual(
    styleRules(parts.get('alpha')).map(rule => rule.selectors),
    [['.ui-alpha', '.ui-beta'], ['.ui-alpha.ui-beta']]
  )
})

test('compatibility-sensitive selectors keep their own rule so a browser cannot drop the list', () => {
  const isolated = [
    '.ui-range::-webkit-slider-thumb',
    '.ui-range::-moz-range-thumb',
    '.ui-range:has(> input:disabled)',
    '.ui-range__track:not(:has(> span))',
    '.ui-range:user-invalid',
    '.ui-range__mark:nth-child(1 of .ui-range__mark--major)',
    'lumen-range::part(thumb)'
  ]
  const grouped = [
    '.ui-range',
    '.ui-range:hover:not(:disabled)',
    '.ui-range__track:focus-visible::before',
    '.ui-range__mark:nth-child(2n + 1)',
    '.ui-range[data-label="a:has(b), c::-moz-x"]',
    '.ui-range.md\\:wide'
  ]
  const selectors = [grouped[0], isolated[0], ...grouped.slice(1, 3), ...isolated.slice(1), ...grouped.slice(3)]
  const { parts } = partitionComponentCss([`${selectors.join(',\n')} { color: red; }`])

  // The shared list takes the first safe selector's place; isolated selectors keep their source order.
  assert.deepEqual(
    styleRules(parts.get('range')).map(rule => rule.selectors),
    [grouped, ...isolated.map(selector => [selector])]
  )
})

test('foundation selectors from one rule share a list and keep risky selectors apart', () => {
  const { foundation } = partitionComponentCss([
    '@media print { .demo, html::-webkit-scrollbar, .other > p { color: red; } } .demo { color: red; }'
  ])

  assert.deepEqual(
    styleRules(foundation).map(rule => rule.selectors),
    [['.demo', '.other > p'], ['html::-webkit-scrollbar'], ['.demo']]
  )

  assert.equal(readCssNodes(foundation).filter(node => node.header === '@media print').length, 2)
})

test('selector grouping scans adversarial selectors in linear time', () => {
  const long = `.ui-button${':hover'.repeat(50_000)}`
  const nested = `.ui-button${':not('.repeat(5_000)}.x${')'.repeat(5_000)}`
  const { parts } = partitionComponentCss([`${long}, ${nested}, .ui-button:-moz-focusring { color: red; }`])

  assert.deepEqual(
    styleRules(parts.get('button')).map(rule => rule.selectors.length),
    [2, 1]
  )
})

test('appearance scopes keep their lower boundary without absorbing neutral scopes', () => {
  const start = '[data-theme="santi020k-light"]'

  const { appearances, foundation, parts } = partitionComponentCss([
    `@layer lumen.components { @scope (${start}) to ([data-theme]) { .ui-card { color: purple; } }
    @scope (.demo) to (${start}) { .ui-card { color: black; } } }`
  ])

  assert.match(appearances['themes/santi020k'].join(''), /to \(\[data-theme\]\)/u)

  assert.match(parts.get('card'), /color: black/u)

  assert.doesNotMatch(foundation + parts.get('card'), /color: purple/u)
})

test('starting styles travel with their components and preserve nested conditions', () => {
  const { foundation, parts } = partitionComponentCss([
    '@layer lumen.components { @media (prefers-reduced-motion: no-preference) { @starting-style { .ui-dialog[open], .ui-select__list { opacity: 0; } } } }'
  ])

  assert.doesNotMatch(foundation, /@starting-style|ui-dialog|ui-select/u)

  for (const family of ['dialog', 'select']) {
    const css = parts.get(family)

    assert.match(css, /@layer lumen.components/u)

    assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/u)

    assert.match(css, /@starting-style/u)

    assert.match(css, new RegExp(`\\.ui-${family}`))
  }

  assert.doesNotMatch(parts.get('dialog'), /ui-select/u)
})

test('optional glass variables keep URL delimiters and media conditions', () => {
  const { appearances, foundation } = partitionComponentCss([
    '@layer lumen.tokens { @media print { :root { --glass-bg: url(data:image/svg+xml;base64,abc); --brand: blue } } }'
  ])

  const glass = appearances['effects/glass'].join('\n')

  assert.match(glass, /@media print/)

  assert.match(glass, /url\(data:image\/svg\+xml;base64,abc\)/)

  assert.doesNotMatch(glass, /--brand/)

  assert.match(foundation, /--brand: blue/)

  assert.doesNotMatch(foundation, /--glass-bg/)
})

test('selective entries contain their declared parts without repeating the shared foundation', async () => {
  const manifest = JSON.parse(await read('packages/core/styles/manifest.json'))

  for (const component of ['Button', 'Card', 'CodeTabs', 'Calendar', 'Select', 'Dialog']) {
    const entry = manifest[component]
    const css = await read(`packages/core/${entry.stylesheet}`)

    assert.doesNotMatch(css, /foundation\.css/, 'Import shared foundations once, outside component entries.')

    for (const part of entry.parts) assert(css.includes(`../parts/${part}.css`))
  }

  const button = await read('packages/core/styles/parts/button.css')

  assert.doesNotMatch(button, /\.ui-world-map|\.ui-phone-input|\.ui-schedule/)

  const calendar = await read('packages/core/styles/parts/calendar.css')

  assert.match(calendar, /prefers-reduced-motion|ui-calendar/)
})

test('all web packages resolve the public appearance styles', async () => {
  for (const adapter of ['core', 'astro', 'react', 'elements', 'lumen']) {
    const manifest = new URL(`../packages/${adapter}/package.json`, import.meta.url)
    const { name } = JSON.parse(await readFile(manifest, 'utf8'))
    const resolve = createRequire(manifest).resolve

    for (const entry of [
      'effects/glass',
      'themes/santi020k',
      'themes/paper',
      'themes/luminous',
      'themes/voltage',
      'themes/signal',
      'themes/classic',
      'themes/studio',
      'themes/mono',
      'themes/aura',
      'themes/dots'
    ]) {
      const path = resolve(`${name}/styles/${entry}.css`)
      const css = await readFile(path, 'utf8')

      if (
        adapter === 'core' ||
        (adapter === 'lumen' &&
          [
            'themes/paper',
            'themes/luminous',
            'themes/voltage',
            'themes/signal',
            'themes/classic',
            'themes/studio',
            'themes/mono',
            'themes/aura',
            'themes/dots'
          ].includes(entry))
      )
        assert.match(css, /@layer lumen\.(?:tokens|glass) \{/u)
      else assert(css.includes(`@import "@santi020k/lumen-core/styles/${entry}.css"`))
    }
  }
})

test('Astro mounts the foundation separately so shared CSS is deduplicated across component chunks', async () => {
  for (const component of ['Button', 'Card', 'Calendar', 'CodeTabs']) {
    const source = await read(`packages/astro/components/${component}.astro`)

    assert(source.includes("import '../styles/foundation.css'"))

    assert.match(source, /import '\.\.\/styles\/components\/[a-z-]+\.css'/)
  }
})

test('generated SVGs include icon defaults without overriding component state across chunks', async () => {
  const metadata = JSON.parse(await read('registry/web-css.json'))

  for (const name of [
    'Calendar',
    'Cascader',
    'Code',
    'DatePicker',
    'FileUpload',
    'HeadingAnchor',
    'PageNav',
    'ReorderableList',
    'SpeedDial',
    'Table',
    'WorldMap'
  ]) {
    assert(metadata.components[name].dependencies.includes('Icon'), `${name} renders shared SVG markup.`)
  }

  const icon = await read('packages/core/styles/parts/icon.css')

  assert.match(icon, /:where\(\.ui-icon\)\s*\{/)

  assert.match(icon, /:where\(\.ui-icon__svg\)\s*\{/)

  const code = await read('packages/core/styles/components/code.css')

  assert(code.indexOf('parts/icon.css') < code.indexOf('parts/code.css'))
})

test('every independent CSS chunk establishes the complete public order before Tailwind can create base', async () => {
  const canonical = readCssNodes(await read('packages/lumen/layers.css'))[0].header

  assert.equal(
    canonical,
    '@layer theme, base, lumen.tokens, lumen.base, components, lumen.components, lumen.glass, utilities'
  )

  const roots = [
    'packages/core/styles',
    'packages/astro/styles/parts',
    'packages/astro/styles/runtime',
    ...['lumen', 'astro', 'react', 'elements'].map(adapter => `packages/${adapter}/styles/components`)
  ]

  for (const root of roots) {
    for (const entry of await readdir(new URL(`../${root}`, import.meta.url), {
      recursive: true,
      withFileTypes: true
    })) {
      if (!entry.isFile() || !entry.name.endsWith('.css')) continue

      const path = pathToFileURL(`${entry.parentPath}/${entry.name}`)
      const first = readCssNodes(await readFile(path, 'utf8'))[0]

      assert.equal(first?.header, canonical, `${root}/${entry.name} may load before a consumer's Tailwind stylesheet.`)
    }
  }

  for (const path of [
    'packages/lumen/styles.css',
    'packages/lumen/styles/world-map.css',
    'packages/lumen/styles/motion.css',
    'packages/lumen/styles/route-motion.css',
    'packages/lumen/styles/page-transitions.css',
    ...['lumen', 'astro', 'react', 'elements'].map(adapter => `packages/${adapter}/styles/foundation.css`)
  ]) {
    assert.equal(readCssNodes(await read(path))[0]?.header, canonical, path)
  }
})

const conditionalAtRules = ['@media', '@supports', '@starting-style', '@container', '@scope']

const isConditionalAtRule = header =>
  conditionalAtRules.some(name => header === name || header.startsWith(`${name} `) || header.startsWith(`${name}(`))

/** Whether a block styles a `.ui-*` selector, looking through nested at-rules. */
const stylesComponent = body =>
  readCssNodes(body).some(node =>
    node.header.startsWith('@') ? node.body !== null && stylesComponent(node.body) : node.header.includes('.ui-')
  )

const countNewlines = text => text.split('\n').length - 1

/** List top-level style rules, and conditions around component rules, that sit outside every layer. */
const findUnlayeredRules = source => {
  const unlayered = []
  let offset = 0
  let line = 1

  for (const { header, body, text } of readCssNodes(source)) {
    const start = source.indexOf(text, offset)

    line += countNewlines(source.slice(offset, start))

    const escapesLayers =
      body !== null &&
      !header.startsWith('@layer') &&
      (!header.startsWith('@') || (isConditionalAtRule(header) && stylesComponent(body)))

    if (escapesLayers) unlayered.push(`line ${line}: ${header.split('\n')[0]}`)

    line += countNewlines(text)
    offset = start + text.length
  }

  return unlayered
}

test('the layer audit reports unlayered component rules but not global at-rules', () => {
  const css = [
    '@layer lumen.components { .ui-card { color: red; } }',
    '@font-face { font-family: Demo; }',
    '@keyframes ui-spin { to { rotate: 1turn; } }',
    '@media (forced-colors: active) { * { forced-color-adjust: auto; } }',
    '.ui-note {\n  color: red;\n}',
    '@media (prefers-reduced-motion: reduce) {\n  .ui-tour { transition: none; }\n}',
    '@supports (display: grid) { @starting-style { .ui-tour__popover { opacity: 0; } } }'
  ].join('\n')

  assert.deepEqual(findUnlayeredRules(css), [
    'line 5: .ui-note',
    'line 8: @media (prefers-reduced-motion: reduce)',
    'line 11: @supports (display: grid)'
  ])

  assert.deepEqual(findUnlayeredRules(`/*${'}'.repeat(100_000)}*/ @layer demo { .ui-card { color: red; } }`), [])
})

test('component rules stay in a cascade layer so themes, glass and consumer CSS can override them', async () => {
  const paths = [
    'packages/lumen/styles.css',
    ...['lumen', 'astro', 'react', 'elements'].map(adapter => `packages/${adapter}/styles/critical.css`),
    ...(await readdir(new URL('../packages/core/styles/parts/', import.meta.url))).map(
      name => `packages/core/styles/parts/${name}`
    )
  ]

  for (const path of paths) {
    const unlayered = findUnlayeredRules(await read(path))

    assert.deepEqual(unlayered, [], `${path}: move these rules into @layer lumen.components:\n${unlayered.join('\n')}`)
  }
})

test('map animation keyframes travel with the map instead of the foundation', () => {
  const result = partitionComponentCss([
    '.ui-world-map { animation: ui-map-enter 1s; } @keyframes ui-map-enter { from { opacity: 0; } }'
  ])

  assert.doesNotMatch(result.foundation, /ui-map-enter/u)

  assert.match(result.parts.get('world-map'), /@keyframes ui-map-enter/u)
})

test('portrait animation keyframes travel with the portrait instead of static controls', () => {
  const names = ['float', 'pulse', 'reveal', 'spin', 'spin-reverse']

  const result = partitionComponentCss([
    `@layer lumen.components { .ui-animated-portrait { display: block; }
    ${names.map(name => `@keyframes ui-animated-portrait-${name} { to { opacity: 1; } }`).join('\n')}
    .ui-button { display: inline-flex; } }`
  ])

  assert.doesNotMatch(result.foundation + result.parts.get('button'), /ui-animated-portrait/u)

  for (const name of names)
    assert(result.parts.get('animated-portrait').includes(`@keyframes ui-animated-portrait-${name}`))
})

test('reveal and duration modifiers ship with the components that render them', async () => {
  for (const [modifier, family] of [
    ['scroll-reveal-slide-up', 'scroll-reveal'],
    ['scroll-reveal-curtain', 'scroll-reveal'],
    ['reveal-group-scale', 'reveal-group'],
    ['reveal-group-rule', 'reveal-group'],
    ['motion-duration-slow', 'motion-duration'],
    ['motion-duration-scene', 'motion-duration'],
    ['reveal-distance-lg', 'reveal-motion']
  ])
    assert.equal(normalizeCssFamily(modifier), family, modifier)

  const parts = new Set(
    (await readdir(new URL('../packages/core/styles/parts/', import.meta.url))).map(name => name.slice(0, -4))
  )

  for (const orphan of ['scroll-reveal-slide-up', 'reveal-group-fade', 'motion-duration-fast'])
    assert(!parts.has(orphan), orphan)

  for (const [component, expected] of [
    ['scroll-reveal', ['scroll-reveal', 'motion-duration', 'reveal-motion']],
    ['reveal-group', ['reveal-group', 'motion-duration', 'reveal-motion']],
    ['split-text', ['split-text', 'motion-duration']],
    ['animated-number', ['animated-number', 'motion-duration']]
  ]) {
    const css = await read(`packages/core/styles/components/${component}.css`)

    for (const part of expected)
      assert.match(css, new RegExp(`@import "\\.\\./parts/${part}\\.css";`, 'u'), `${component} loads ${part}`)
  }

  const reveal = await read('packages/core/styles/parts/scroll-reveal.css')

  for (const variant of ['fade', 'slide-up', 'scale', 'curtain', 'rule'])
    assert(reveal.includes(`.ui-scroll-reveal-${variant}`), variant)

  assert.match(await read('packages/core/styles/parts/motion-duration.css'), /\.ui-motion-duration-entrance/u)

  const shared = await read('packages/core/styles/parts/reveal-motion.css')

  for (const name of ['curtain', 'rule', 'rule-rtl']) assert(shared.includes(`@keyframes ui-reveal-${name}`), name)

  assert.doesNotMatch(await read('packages/core/styles/foundation.css'), /ui-reveal-(?:curtain|rule)/u)
})

test('scroll-linked keyframes and the progress registration travel with their components', async () => {
  const result = partitionComponentCss([
    `@layer lumen.components {
    .ui-parallax > * { animation: ui-parallax linear both; }
    @keyframes ui-parallax { to { translate: 0 6%; } }
    @property --ui-view-progress { syntax: "<number>"; inherits: false; initial-value: 1; }
    @keyframes ui-view-progress { to { --ui-view-progress: 1; } }
    .ui-view-progress { animation: ui-view-progress linear both; }
  }`
  ])

  assert.doesNotMatch(result.foundation, /ui-parallax|ui-view-progress/u)

  assert.match(result.parts.get('parallax'), /@keyframes ui-parallax/u)

  assert.match(result.parts.get('view-progress'), /@property --ui-view-progress/u)

  assert.match(result.parts.get('view-progress'), /@keyframes ui-view-progress/u)

  assert.match(await read('packages/core/styles/parts/view-progress.css'), /@property --ui-view-progress/u)

  const foundation = await read('packages/core/styles/foundation.css')

  assert.doesNotMatch(foundation, /ui-parallax|ui-view-progress/u)
})

test('section curves and split text effects stay in their component parts', () => {
  const result = partitionComponentCss([
    `@layer lumen.components {
    @property --_ui-view-progress-curve-top { syntax: "<number>"; inherits: false; initial-value: 0.5; }
    .ui-view-progress[data-curve]::before { content: ""; }
    :is([data-ui-motion="reduce"] .ui-view-progress, [data-ui-motion="reduce"].ui-view-progress)[data-curve]::before { animation: none; }
    @keyframes ui-view-progress-curve-bottom { to { --_ui-view-progress-curve-bottom: 1; } }
    .ui-split-text[data-effect="wave"] { --_ui-split-effect: ui-split-text-wave; }
    @media screen and (prefers-reduced-motion: no-preference) {
      [data-ui-scroll-reveal-bound="true"].is-revealed .ui-split-text[data-effect]:not(:where([data-ui-motion="reduce"])) .ui-split-text__item { animation: none; }
    }
    @keyframes ui-split-text-scatter { to { opacity: 1; } }
  }`
  ])

  assert.equal(result.foundation, '')

  const curve = result.parts.get('view-progress')

  for (const rule of [
    '@property --_ui-view-progress-curve-top',
    '@keyframes ui-view-progress-curve-bottom',
    '[data-curve]::before'
  ])
    assert(curve.includes(rule), rule)

  const split = result.parts.get('split-text')

  for (const rule of [
    '@keyframes ui-split-text-scatter',
    '[data-effect="wave"]',
    '.is-revealed .ui-split-text[data-effect]'
  ])
    assert(split.includes(rule), rule)
})

test('component keyframes and property registrations stay out of the shared foundation', async () => {
  const shared = partitionComponentCss([
    await read('packages/lumen/styles/world-map.css'),
    await read('packages/lumen/styles.css')
  ])

  // Base keyframes such as ui-spin serve many components; every other animation ships with its owner, so
  // the foundation every route loads does not grow with each new component. Map new ones in keyframeFamily.
  const strays = readCssNodes(shared.foundation)
    .filter(node => node.header !== '@layer lumen.base')
    .flatMap(node => node.text.match(/@(?:keyframes|property) [\w-]+/gu) ?? [])

  assert.deepEqual(strays, [])

  const owners = {
    'animated-number': ['@keyframes ui-odometer-roll'],
    chart: ['@keyframes ui-chart-state'],
    'copy-button': [
      '@keyframes ui-copy-button-feedback',
      '[data-slot="copy-copied"]:not([hidden]):not(:where([data-ui-motion="reduce"], [data-ui-motion="reduce"] *))',
      '[data-slot="copy-error"]:not([hidden]):not(:where([data-ui-motion="reduce"], [data-ui-motion="reduce"] *))'
    ],
    'date-picker': ['@keyframes ui-date-picker-enter'],
    dialog: [
      '@keyframes ui-dialog-edge-end',
      '@keyframes ui-dialog-wash-in',
      '@keyframes ui-dialog-icon-in',
      '@keyframes ui-dialog-icon-ring'
    ],
    'dialog-body': [
      '@property --_ui-dialog-fade-start',
      '@property --_ui-dialog-fade-end',
      '@keyframes ui-dialog-fade-start',
      '@keyframes ui-dialog-fade-end'
    ],
    'dialog-header': ['@keyframes ui-dialog-edge-start'],
    'install-command': ['@property --_ui-install-command-fade-start', '@keyframes ui-install-command-fade-end'],
    'message-scroller': ['@property --_ui-message-scroller-fade-end', '@keyframes ui-message-scroller-fade-start'],
    'split-text': [
      '@keyframes ui-split-text-fade',
      ...['wave', 'ripple', 'cascade', 'blur', 'roll', 'scatter', 'dots'].map(
        name => `@keyframes ui-split-text-${name}`
      )
    ],
    table: ['@keyframes ui-table-pinned-edge'],
    'view-progress': [
      '@property --_ui-view-progress-curve-top',
      '@property --_ui-view-progress-curve-bottom',
      '@keyframes ui-view-progress-curve-top',
      '@keyframes ui-view-progress-curve-bottom'
    ],
    'visual-effect': ['@keyframes ui-aurora', '@keyframes ui-path-draw', '@keyframes ui-effect-depth']
  }

  for (const [part, rules] of Object.entries(owners)) {
    for (const rule of rules) assert(shared.parts.get(part)?.includes(rule), `${part} owns ${rule}`)
  }
})

test('field focus and border rules name one field each so their parts stay separate', async () => {
  const shared = partitionComponentCss([await read('packages/lumen/styles.css')])

  for (const field of ['input', 'textarea', 'select', 'input-otp']) assert.equal(shared.families.get(field), field)

  const scoped = styleRules(await read('packages/lumen/styles.css')).flatMap(rule => rule.selectors)

  // Repeated classes keep the (0,3,0) weight the shared :is() list gave every field.
  for (const selector of [
    '.ui-textarea.ui-textarea.ui-textarea',
    '.ui-select.ui-select:not(.ui-phone-input__country)',
    '.ui-input-otp.ui-input-otp.ui-input-otp'
  ]) {
    assert(
      scoped.some(candidate => candidate.startsWith(`${selector}:not(`)),
      `${selector} keeps its scoped border rules`
    )
  }
})

test('the phone country picker keeps its inset size when Select CSS loads last', async () => {
  const phone = styleRules(await read('packages/core/styles/parts/phone-input.css'))
  const picker = phone.find(rule => rule.selectors.includes('.ui-phone-input .ui-phone-input__country'))

  assert.ok(picker)
  assert.ok(picker.body.includes('height: calc(var(--ui-phone-height) - 2px)'))
  assert.ok(picker.body.includes('border: 0'))
})

test('prompt composer rules ship with PromptComposer, not with every Form', async () => {
  const shared = partitionComponentCss([await read('packages/lumen/styles.css')])

  assert.equal(shared.families.get('form'), 'form')
  assert.equal(shared.families.get('prompt-composer'), 'prompt-composer')

  const form = await read('packages/core/styles/parts/form.css')
  const composer = await read('packages/core/styles/parts/prompt-composer.css')
  const component = await read('packages/core/styles/components/prompt-composer.css')

  assert.doesNotMatch(form, /ui-prompt-composer/u)
  assert.match(composer, /:is\(\.ui-prompt-composer:is\(\.ui-form\), \.ui-prompt-composer > :is\(\.ui-form\)\)/u)

  // The composer's own rules come after the Form rules they refine.
  assert.ok(component.indexOf('../parts/form.css') < component.indexOf('../parts/prompt-composer.css'))
})

test('prose table cells keep whole words when columns size themselves', async () => {
  const selector =
    '.ui-prose :where(table:not(.ui-table, :is(.ui-table-wrap, .ui-data-table) table) :is(th, td)) { overflow-wrap: break-word; }'

  // Biome indents nested rules and may wrap long selectors, so compare whitespace-collapsed text.
  const collapse = css => css.replaceAll(/\s+/gu, ' ').replaceAll(/\( | \)/gu, match => match.trim())

  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/prose.css']) {
    assert(collapse(await read(path)).includes(selector), `${path} keeps prose table words intact`)
  }
})

test('collapsed tree branches hide the group they own in every web stylesheet', async () => {
  const collapse = css => css.replaceAll(/\s+/gu, ' ').replaceAll(/\( | \)/gu, match => match.trim())

  const hidden =
    '.ui-tree :where([role="treeitem"][aria-expanded="false"] + [role="group"], [role="treeitem"][aria-expanded="false"] > [role="group"]) { display: none; }'

  for (const path of [
    'packages/lumen/styles.css',
    'packages/core/styles/parts/tree.css',
    'packages/core/styles/lumen.css',
    'packages/dioxus/assets/lumen.css'
  ]) {
    const css = collapse(await read(path))
    const shown = css.indexOf('.ui-tree :where([role="group"]) { position: relative; display: grid;')

    assert.ok(shown >= 0, `${path} lays out tree groups`)

    // Both rules have the same specificity, so the collapsed rule must come later to win.
    assert.ok(css.indexOf(hidden) > shown, `${path} hides collapsed tree groups`)
  }
})

test('components follow the shared type scale and retain control size floors', async () => {
  const rules = styleRules(await read('packages/lumen/styles.css'))

  for (const [selector, size] of [
    ['.ui-workspace-panel__header .ui-workspace-panel__title', 'var(--ui-text-title)'],
    ['.ui-error-state__title', 'var(--ui-text-title)'],
    ['.ui-prose.ui-prose--editorial > :where(h2)', 'var(--ui-text-headline)'],
    [':where(h3.ui-heading-anchor__heading)', 'var(--ui-text-title-sm)'],
    ['.ui-input-otp__segment', 'max(1rem, var(--ui-text-title-sm))'],
    ['.ui-rating__star', 'calc(var(--ui-text-body) * 1.25)'],
    ['.ui-calendar__nav', 'calc(var(--ui-text-body) * 1.25)']
  ]) {
    assert.ok(
      rules.some(rule => rule.selectors.includes(selector) && rule.body.includes(`font-size: ${size};`)),
      `${selector} should use ${size}`
    )
  }
})

test('error summary titles keep their weight under CSS resets', async () => {
  // The v6 form refresh gives the title the same semibold weight as the alert and empty state
  // titles. It must stay explicit, because resets such as Tailwind preflight make headings inherit 400.
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/error-summary.css']) {
    assert.match(await read(path), /\.ui-error-summary > :where\(h2, h3\) \{[^}]*font-weight: 600;/u, path)
  }
})

test('the world map plot never transitions its zoomed width', async () => {
  for (const path of ['packages/lumen/styles/world-map.css', 'packages/core/styles/parts/world-map.css']) {
    assert.match(await read(path), /\.ui-world-map__plot \{[^}]*transition-property: none;/u, path)
  }
})

test('transfer empty states come from localizable markup instead of generated CSS text', async () => {
  // Components render the empty message with their translatable emptyLabel; CSS only places it.
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/transfer.css']) {
    const css = await read(path)

    assert.doesNotMatch(css, /\.ui-transfer[^{]*::(?:before|after)\s*\{[^}]*content:\s*"[^"]/u, path)
    assert.doesNotMatch(css, /No items/u, path)
    assert.match(css, /\.ui-transfer__empty \{[^}]*grid-row: 2;/u, path)
  }
})

test('badges space a leading icon or status dot from their label', async () => {
  assert.match(
    await read('packages/lumen/styles.css'),
    /\.ui-badge:has\(> :is\(\.ui-status-dot, \.ui-icon\)\) \{\s*gap: 0\.375rem;/u
  )
})

test('every generated part is loaded by a component stylesheet', async () => {
  const parts = (await readdir(new URL('../packages/core/styles/parts/', import.meta.url))).map(name =>
    name.slice(0, -4)
  )
  const components = await readdir(new URL('../packages/core/styles/components/', import.meta.url))
  const imported = new Set()

  for (const file of components) {
    for (const match of (await read(`packages/core/styles/components/${file}`)).matchAll(
      /@import "\.\.\/parts\/([\w-]+)\.css";/gu
    ))
      imported.add(match[1])
  }

  // Known gaps that predate this check; remove an entry when its component loads the part.
  const knownUnloaded = new Set(['chart-motion', 'range-calendar', 'range-input'])

  assert.deepEqual(
    parts.filter(part => !imported.has(part) && !knownUnloaded.has(part)),
    []
  )
})

test('particle animation keyframes travel with particles instead of the foundation', () => {
  const result = partitionComponentCss([
    '.ui-particles__particle { animation: ui-particle-drift 1s; } @keyframes ui-particle-drift { to { opacity: 0; } }'
  ])

  assert.doesNotMatch(result.foundation, /ui-particle-drift/u)

  assert.match(result.parts.get('particles'), /@keyframes ui-particle-drift/u)
})

test('dot status keyframes travel with the component instead of the foundation', () => {
  const result = partitionComponentCss([
    '.ui-dot-status path { animation: ui-dot-status-pulse 1s; } @keyframes ui-dot-status-pulse { to { opacity: 0; } }'
  ])

  assert.doesNotMatch(result.foundation, /ui-dot-status-pulse/u)

  assert.match(result.parts.get('dot-status'), /@keyframes ui-dot-status-pulse/u)
})

test('held seat keyframes travel with the seat map instead of the foundation', () => {
  const result = partitionComponentCss([
    '.ui-seat-map__dot { animation: ui-seat-map-held 1s; } @keyframes ui-seat-map-held { to { opacity: 0; } }'
  ])

  assert.doesNotMatch(result.foundation, /ui-seat-map-held/u)

  assert.match(result.parts.get('seat-map'), /@keyframes ui-seat-map-held/u)
})

const stripCssComments = css => css.replaceAll(/\/\*[\s\S]*?\*\//gu, '')

const animationKeywords = new Set([
  'alternate',
  'alternate-reverse',
  'backwards',
  'both',
  'ease',
  'ease-in',
  'ease-in-out',
  'ease-out',
  'forwards',
  'infinite',
  'inherit',
  'initial',
  'linear',
  'none',
  'normal',
  'paused',
  'revert',
  'reverse',
  'running',
  'step-end',
  'step-start',
  'unset'
])

// Drops function calls innermost first, so var() fallbacks and timing functions never read as names.
const withoutCssFunctions = value => {
  const next = value.replaceAll(/[\w-]*\([^()]*\)/gu, ' ')

  return next === value ? value : withoutCssFunctions(next)
}

const animationNames = css =>
  new Set(
    [...stripCssComments(css).matchAll(/(?<![\w-])animation(?:-name)?\s*:\s*([^;}]+)/gu)].flatMap(([, value]) =>
      withoutCssFunctions(value)
        .split(/[\s,]+/u)
        .filter(token => token && !token.startsWith('!') && !animationKeywords.has(token) && !/^-?[\d.]/u.test(token))
    )
  )

const keyframeNames = css =>
  new Set([...stripCssComments(css).matchAll(/@keyframes\s+([\w-]+)/gu)].map(([, name]) => name))

const declaredCustomProperties = css =>
  new Set(
    // A declaration ends in a colon and an @property registration in a brace.
    [...stripCssComments(css).matchAll(/(?<![\w-])(--[\w-]+)\s*[:{]/gu)].map(([, name]) => name)
  )

const varsWithoutFallback = css => [
  ...new Set([...stripCssComments(css).matchAll(/var\(\s*(--[\w-]+)\s*\)/gu)].map(([, name]) => name))
]

const rulesWithAncestors = (css, ancestors = []) =>
  readCssNodes(css).flatMap(node => {
    if (node.body === null) return []

    if (node.header.startsWith('@')) return rulesWithAncestors(node.body, [...ancestors, node.header])

    return [{ ancestors, body: node.body, selectors: splitCssSelectors(node.header) }]
  })

test('every component stylesheet defines the keyframes its animations run', async () => {
  const foundation = await read('packages/core/styles/foundation.css')
  const missing = []

  for (const file of await readdir(new URL('../packages/core/styles/components/', import.meta.url))) {
    const imports = (await read(`packages/core/styles/components/${file}`)).matchAll(
      /@import "\.\.\/parts\/([\w-]+)\.css";/gu
    )
    const css = [
      foundation,
      ...(await Promise.all([...imports].map(([, part]) => read(`packages/core/styles/parts/${part}.css`))))
    ].join('\n')
    const defined = keyframeNames(css)

    for (const name of animationNames(css)) if (!defined.has(name)) missing.push(`${file}: ${name}`)
  }

  assert.deepEqual(missing, [])
})

test('ThemeToggle ships the glow, angle and spin its hover border references', async () => {
  const foundation = await read('packages/core/styles/foundation.css')
  const part = await read('packages/core/styles/parts/theme-toggle.css')
  const declared = declaredCustomProperties(foundation + part)

  // These names existed only in the docs site, so other apps drew no border and nothing turned.
  assert.doesNotMatch(part, /var\(--glow\b|--border-angle\b|lumen-border-spin/u)

  assert.deepEqual(
    varsWithoutFallback(part).filter(name => !declared.has(name)),
    []
  )

  assert.deepEqual([...animationNames(part)], ['ui-theme-toggle-border-spin', 'ui-theme-dots'])

  assert(keyframeNames(part).has('ui-theme-toggle-border-spin'))

  // An unregistered angle cannot interpolate, so the registration travels with the part.
  assert.match(part, /@property --_ui-theme-toggle-border-angle \{[^}]*syntax: "<angle>";/u)

  assert.doesNotMatch(foundation, /ui-theme-toggle-border/u)

  // Without a consumer color the highlight follows the theme accent.
  assert.match(part, /--_ui-theme-toggle-glow: var\(--ui-theme-toggle-glow-color, hsl\(var\(--accent\)\)\);/u)

  const spinning = rulesWithAncestors(part).filter(rule => rule.body.includes('ui-theme-toggle-border-spin'))

  assert.equal(spinning.length, 1)

  assert(spinning[0].ancestors.includes('@media (prefers-reduced-motion: no-preference)'))

  for (const bundle of [
    'packages/lumen/styles.css',
    'packages/core/styles/lumen.css',
    'packages/dioxus/assets/lumen.css'
  ]) {
    const css = await read(bundle)

    assert.doesNotMatch(css, /lumen-border-spin|var\(--glow\)/u, bundle)

    assert(keyframeNames(css).has('ui-theme-toggle-border-spin'), bundle)

    assert.match(css, /@property --_ui-theme-toggle-border-angle\b/u, bundle)
  }
})

test('the dots theme transition ships with ThemeToggle and leaves other view transitions alone', () => {
  const root = 'html[data-ui-theme-dots]::view-transition'
  const result = partitionComponentCss([
    [
      '@layer lumen.components {',
      '.ui-theme-toggle { color: red; }',
      `${root}-old(root), ${root}-new(root) { mix-blend-mode: normal; }`,
      `${root}-new(root) { animation: ui-theme-dots 1s; }`,
      '@property --_ui-theme-dots-radius { syntax: "<length>"; inherits: false; initial-value: 0px; }',
      '@keyframes ui-theme-dots { to { --_ui-theme-dots-radius: 1px; } }',
      '}'
    ].join('\n')
  ])
  const part = result.parts.get('theme-toggle')

  assert.doesNotMatch(result.foundation, /theme-dots|view-transition/u)

  assert.match(part, /@property --_ui-theme-dots-radius/u)

  assert.match(part, /@keyframes ui-theme-dots/u)
})

test('every view transition rule in the shared stylesheet waits for the dots attribute', async () => {
  const css = stripCssComments(await read('packages/lumen/styles.css'))
  const selectors = [...css.matchAll(/[^\s,{}]*::view-transition[\w-]*\([^)]*\)/gu)].map(([selector]) => selector)

  assert(selectors.length > 0)

  assert.deepEqual(
    selectors.filter(selector => !selector.startsWith('html[data-ui-theme-dots]::')),
    []
  )
})

test('Anchor and WorldMap resolve every custom property they read without a fallback', async () => {
  const foundation = await read('packages/core/styles/foundation.css')

  for (const name of ['anchor', 'world-map']) {
    const part = await read(`packages/core/styles/parts/${name}.css`)
    const declared = declaredCustomProperties(foundation + part)

    // --ui-text-xs and --ui-radius-md were never Lumen tokens, so the size and radius fell back to
    // the property's initial value in every app that did not happen to define them.
    assert.deepEqual(
      varsWithoutFallback(part).filter(property => !declared.has(property)),
      [],
      name
    )
  }

  for (const bundle of [
    'packages/lumen/styles.css',
    'packages/core/styles/lumen.css',
    'packages/dioxus/assets/lumen.css'
  ]) {
    assert.doesNotMatch(await read(bundle), /var\(--ui-(?:text-xs|radius-md)\)/u, bundle)
  }
})

const sourceFiles = async (dir, pattern) => {
  const entries = await readdir(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(entry => {
      const path = `${dir}/${entry.name}`

      if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path, pattern)

      return pattern.test(entry.name) ? [path] : []
    })
  )

  return nested.flat()
}

// Project source mixes CSS with scripts, so only stylesheets drop comments: a glob such as '*.md' would
// otherwise open a comment that swallows real declarations.
const projectSource = async file => {
  const source = await read(file)

  return file.endsWith('.css') ? stripCssComments(source) : source
}

// Besides CSS declarations, inline style objects, setProperty calls and [name, value] pairs declare names.
const projectDeclarations = source =>
  new Set(
    [
      ...source.matchAll(/(?<![\w-])(--[\w-]+)\s*[:{]/gu),
      ...source.matchAll(/['"`](--[\w-]+)['"`]\s*[:,]/gu),
      ...source.matchAll(/setProperty\(\s*['"`](--[\w-]+)/gu)
    ].map(([, name]) => name)
  )

const projectReads = (source, fallback) =>
  new Set(
    [...source.matchAll(fallback ? /var\(\s*(--[\w-]+)\s*,/gu : /var\(\s*(--[\w-]+)\s*\)/gu)].map(([, name]) => name)
  )

test('starter templates and docs read only custom properties that Lumen or the project defines', async () => {
  const libraryCss = (
    await Promise.all(
      ['packages/lumen/styles.css', ...(await sourceFiles('packages/lumen/styles', /\.css$/u))].map(read)
    )
  ).join('\n')
  const library = declaredCustomProperties(libraryCss)
  // A --ui-* name the library itself reads with a fallback is a public component hook.
  const hooks = projectReads(stripCssComments(libraryCss), true)
  const templates = await readdir(new URL('../packages/lumen/templates/astro/', import.meta.url))
  const projects = [
    'apps/docs/src',
    'apps/templates/src',
    'examples/astro-starter/src',
    'packages/templates/src',
    ...templates.map(name => `packages/lumen/templates/astro/${name}`)
  ]
  const missing = []
  let scanned = 0

  // Copied code taught --ui-radius-md, --ui-surface and --font-mono, which Lumen never defined, and
  // fallbacks hid --ui-ease-out, --ui-duration-standard and --ui-font-size-sm.
  for (const project of projects) {
    const files = await sourceFiles(project, /\.(?:astro|css|mdx?|tsx?)$/u)
    const sources = await Promise.all(files.map(projectSource))
    const declared = new Set(library)

    for (const source of sources) for (const name of projectDeclarations(source)) declared.add(name)

    for (const [index, source] of sources.entries()) {
      for (const name of projectReads(source, false)) if (!declared.has(name)) missing.push(`${files[index]}: ${name}`)

      for (const name of projectReads(source, true)) {
        if (name.startsWith('--ui-') && !declared.has(name) && !hooks.has(name)) {
          missing.push(`${files[index]}: ${name} (fallback)`)
        }
      }
    }

    scanned += files.length
  }

  assert(scanned > 500)

  assert.deepEqual(missing, [])
})

test('theme font faces point at packaged woff2 files in the umbrella and Core packages', async () => {
  for (const pkg of ['lumen', 'core']) {
    for (const theme of ['luminous', 'voltage', 'signal', 'classic', 'studio', 'mono', 'aura', 'dots']) {
      const path = new URL(`../packages/${pkg}/styles/themes/${theme}.css`, import.meta.url)
      const css = await readFile(path, 'utf8')
      const urls = [...css.matchAll(/url\("([^"]+)"\)/gu)].map(match => match[1])

      assert.equal(urls.length, 2, `${pkg} ${theme} declares latin and latin-ext subsets`)

      for (const url of urls) {
        const bytes = await readFile(new URL(url, path))

        assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', `${pkg} ${theme} ${url}`)
      }

      assert.match(css, /font-display: swap;/u)

      assert.doesNotMatch(css, /font-family: "(?!Lumen )/u, 'web faces use private Lumen family names')
    }
  }
})

test('standalone foundation ships the default font with resolvable package URLs', async () => {
  for (const path of ['packages/core/styles/foundation.css', 'packages/core/styles/lumen.css']) {
    const css = await read(path)

    assert.match(css, /font-family: "Lumen Inter"/u)

    for (const name of ['inter-latin', 'inter-latin-ext']) {
      assert.ok(css.includes(`url("../fonts/${name}.woff2")`))

      assert.ok((await readFile(new URL(`../packages/core/fonts/${name}.woff2`, import.meta.url))).length > 0)
    }
  }
})

/** Read the zero-specificity base rule that gives component roots the theme font. */
const themeFontRoots = (css, layer = 'lumen.base') => {
  const base = readCssNodes(css)
    .filter(node => node.header === `@layer ${layer}` && node.body !== null)
    .flatMap(node => readCssNodes(node.body))

  return base
    .filter(node => node.body?.includes('font-family: var(--ui-font);'))
    .flatMap(rule => {
      // :where() keeps the rule at zero specificity so consumer classes still win.
      assert.match(rule.header, /^:where\(/u)
      assert.match(rule.body, /box-sizing: border-box;/u)

      return splitCssSelectors(rule.header.slice(rule.header.indexOf('(') + 1, rule.header.lastIndexOf(')')))
    })
}

const componentClassName = name =>
  `ui-${name
    .replaceAll(/([a-z\d])([A-Z])/gu, '$1-$2')
    .replaceAll(/([A-Z])([A-Z][a-z])/gu, '$1-$2')
    .toLowerCase()}`

// Components whose root element is styled by a class other than `ui-<kebab-name>`.
const themeFontRootClasses = {
  AmountField: 'ui-input',
  BulletChart: 'ui-chart',
  CheckboxCard: 'ui-selection-card',
  ContextMenu: 'ui-menu',
  DatePicker: 'ui-date-picker-field',
  DropdownMenu: 'ui-menu',
  DumbbellChart: 'ui-chart',
  KanbanBoard: 'ui-kanban',
  LollipopChart: 'ui-chart',
  NativeSelect: 'ui-select',
  PasswordField: 'ui-field',
  RadioCard: 'ui-selection-card',
  Table: 'ui-table-wrap',
  ToastViewport: 'ui-tvp'
}

// Parts render inside their parent's root and inherit its font, so a heading inside a card keeps the card's font.
const themeFontParts = {
  CardContent: 'Card',
  CardDescription: 'Card',
  CardFooter: 'Card',
  CardHeader: 'Card',
  CardTitle: 'Card',
  ChartDatumActions: 'Chart',
  DescriptionDetail: 'Descriptions',
  DescriptionItem: 'Descriptions',
  DescriptionTerm: 'Descriptions',
  DialogBody: 'Dialog',
  DialogClose: 'Dialog',
  DialogFooter: 'Dialog',
  DialogForm: 'Dialog',
  DialogHeader: 'Dialog',
  DialogTitle: 'Dialog',
  DropdownMenuContent: 'DropdownMenu',
  DropdownMenuItem: 'DropdownMenu',
  DropdownMenuSeparator: 'DropdownMenu',
  DropdownMenuTrigger: 'DropdownMenu',
  FeatureGridItem: 'FeatureGrid',
  KanbanColumn: 'KanbanBoard',
  PopoverPanel: 'Popover',
  PopoverTrigger: 'Popover',
  SiteFooterGroup: 'SiteFooter',
  StatDescription: 'Stat',
  StatIcon: 'Stat',
  StatLabel: 'Stat',
  StatTrend: 'Stat',
  StatValue: 'Stat',
  StepsItem: 'Steps',
  TableCell: 'Table',
  TabsList: 'Tabs',
  TabsPanel: 'Tabs',
  TabsTrigger: 'Tabs',
  TimelineItem: 'Timeline',
  TooltipContent: 'Tooltip'
}

// ChartMotion adds no class of its own and wraps a chart that sets the font itself. SplitText animates the text of
// the heading or paragraph it sits in, so it takes that element's font instead of resetting it.
const themeFontInheritors = new Set(['ChartMotion', 'SplitText'])

test('every component root sets the theme font instead of falling back to the page font', async () => {
  const canonical = await read('packages/lumen/styles.css')
  const roots = themeFontRoots(canonical)
  const components = (await readdir(new URL('../packages/astro/components/', import.meta.url)))
    .filter(name => name.endsWith('.astro'))
    .map(name => name.slice(0, -'.astro'.length))

  // Text-level parts and BEM elements inherit from their root instead of resetting the font.
  for (const selector of roots) assert.match(selector, /^\.ui-[a-z\d]+(?:-[a-z\d]+)*$/u, selector)

  for (const name of [...Object.keys(themeFontParts), ...themeFontInheritors])
    assert.ok(components.includes(name), `${name} is no longer a public component`)

  const owners = components
    .filter(name => !themeFontInheritors.has(name))
    .map(name => {
      const owner = themeFontParts[name] ?? name

      return { name, className: themeFontRootClasses[owner] ?? componentClassName(owner) }
    })

  const unstyled = owners
    .filter(({ className }) => !new RegExp(`\\.${className}(?![\\w-])`, 'u').test(canonical))
    .map(({ name, className }) => `${name} (.${className})`)

  assert.deepEqual(unstyled, [], 'map these components to the styled class on their root element')

  const missing = owners
    .filter(({ className }) => !roots.includes(`.${className}`))
    .map(({ name, className }) => `${name} (.${className})`)

  assert.deepEqual(missing, [], 'add these roots to the theme-font rule in packages/lumen/styles.css')
})

test('selective styles ship each theme-font root with its owning component', async () => {
  const expected = themeFontRoots(await read('packages/lumen/styles.css'))
  const manifest = JSON.parse(await read('packages/core/styles/manifest.json'))
  const parts = new Set(Object.values(manifest).flatMap(entry => entry.parts))
  const roots = new Map()

  // Stat is the benchmark case: its tiles fell back to the browser font in apps without a body font.
  assert.ok(expected.includes('.ui-stat'))
  assert.deepEqual(themeFontRoots(await read('packages/core/styles/lumen.css')), expected)
  assert.deepEqual(themeFontRoots(await read('packages/core/styles/foundation.css')), [])

  for (const part of parts) {
    roots.set(part, themeFontRoots(await read(`packages/core/styles/parts/${part}.css`), 'lumen.base.roots'))
  }

  assert.deepEqual([...roots.values()].flat().sort(), expected.toSorted())

  for (const [name, entry] of Object.entries(manifest)) {
    if (themeFontInheritors.has(name) || themeFontParts[name]) continue

    const selector = `.${themeFontRootClasses[name] ?? componentClassName(name)}`

    assert.ok(
      entry.parts.some(part => roots.get(part).includes(selector)),
      `${name} needs ${selector}`
    )
  }
})

test('compound dialogs reset child spacing without a page-wide :has() subject', async () => {
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/dialog.css']) {
    const css = await read(path)

    assert.doesNotMatch(css, /:has\(> \[data-slot="dialog-body"\]\) > \* \+ \*/u)

    // The part generator may keep a selector list together when one owner takes every selector.
    assert.match(css, /\.ui-dialog > \[data-slot="dialog-body"\][,\s{]/u)

    assert.match(css, /\.ui-dialog > \[data-slot="dialog-body"\] ~ \* \{/u)
  }
})

test('curtain and rule reveals hide with a mask that IntersectionObserver ignores', async () => {
  const css = await read('packages/lumen/styles.css')
  const start = css.indexOf('.ui-scroll-reveal-curtain[data-ui-scroll-reveal-bound="true"] {')
  const end = css.indexOf('@keyframes ui-reveal-rule-rtl')
  const reveals = css.slice(start, end)

  assert.ok(start > 0 && end > start)

  // Chromium applies an observed element's own clip-path to its intersection ratio, so a
  // clipped curtain reported 0 and never reached its threshold.
  assert.doesNotMatch(reveals, /clip-path: inset/u)

  assert.match(reveals, /mask: linear-gradient\(#000 0 0\) bottom \/ 100% 0% no-repeat;/u)

  // Reduced motion clears the masks, not a clip-path the reveals no longer set.
  assert.match(css, /\.is-revealed:dir\(rtl\) > \* \{\s*animation: none;\s*mask: none;/u)

  assert.match(
    await read('packages/lumen/styles/motion.css'),
    /\[data-ui-motion="reduce"\] \.ui-split-text \.ui-split-text__item/u
  )
})

test('scaled chart plots size labels from their viewBox width instead of the plot scale', async () => {
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/chart.css']) {
    const css = await read(path)

    // SVG text is sized in viewBox units, so labels grew and shrank with the plot until the
    // stylesheet divided the target size by the plot's scale.
    assert.match(css, /@supports \(font-size: calc\(1px \* tan\(atan2\(1px, 1px\)\)\)\)/u)

    assert.match(
      css,
      /calc\(var\(--_ui-chart-label-size\) \* var\(--ui-chart-viewbox-width\) \/ tan\(atan2\(100cqi, 1px\)\)\)/u
    )

    // Labels never outgrow the padding the chart geometry reserves for them.
    assert.match(css, /--_ui-chart-label-max: 22px;/u)
    // A floor in viewBox units would grow labels again on wide plots, so only the cap remains.
    assert.match(css, /font-size: min\(\s*calc\(var\(--_ui-chart-label-size\)/u)
    assert.doesNotMatch(css, /font-size: clamp\(\s*6px,\s*calc\(var\(--_ui-chart-label-size\)/u)

    // Bar charts keep the shared cap so compact plots stay readable; very narrow plots scroll instead.
    assert.doesNotMatch(css, /\.ui-bar-chart \.ui-chart__plot > svg\[style\*="--ui-chart-viewbox-width"\]/u)

    assert.match(
      css,
      /\.ui-heatmap \.ui-chart__plot > svg\[style\*="--ui-chart-viewbox-width"\] \{\s*--_ui-chart-label-max: 19px;/u
    )
  }
})

test('buttons and fields share one default height outside density scopes', async () => {
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/foundation.css']) {
    const css = await read(path)

    assert.match(css, /:root \{\s*--_ui-control-height: 2\.5rem;\s*\}/u)

    // Touch screens and narrow viewports keep 44px targets.
    assert.match(
      css,
      /@media \(any-pointer: coarse\), \(max-width: 40rem\) \{\s*(?:@layer lumen\.tokens\.foundation \{\s*)?:root \{\s*--_ui-control-height: 2\.75rem;/u
    )
  }

  const css = await read('packages/lumen/styles.css')

  // iOS zooms the page when a field under 16px takes focus, so phones get 1rem field text even
  // outside a density scope.
  assert.match(
    css,
    /@media \(any-pointer: coarse\), \(max-width: 40rem\) \{\s*(?:@layer lumen\.tokens\.foundation \{\s*)?:root \{\s*--_ui-control-height: 2\.75rem;\s*--_ui-input-font-size: 1rem;/u
  )

  assert.doesNotMatch(css, /var\(--ui-density-input-font-size, 0\.8?\d*rem\)/u)

  assert.match(
    css,
    /\.ui-command > :is\(input, \.ui-input\):first-child,\s*\.ui-command > :where\(lumen-input\):first-child > :is\(input, \.ui-input\) \{[^}]*font-size: var\(--ui-density-input-font-size, var\(--_ui-input-font-size, 0\.875rem\)\);/u
  )

  // The default preset's scoped field rules outweigh the Command header, so they skip its search
  // field, whether it is the panel's first child or the native input of a first lumen-input.
  const scopedInputs = [...css.matchAll(/\.ui-input:not\(\s*\.ui-phone-input__number,(?:[^()]|\([^()]*\))*\)/gu)]

  assert.equal(scopedInputs.length, 4)

  for (const [selector] of scopedInputs) {
    assert.match(selector, /\.ui-command > :first-child,\s*\.ui-command > :where\(lumen-input\):first-child > \*/u)
  }

  // Fields used to fall back to 2.75rem while buttons fell back to 2.5rem, so a row misaligned.
  assert.doesNotMatch(css, /var\(--ui-density-control-height, 2\.75rem\)/u)

  assert.match(
    css,
    /--ui-button-min-height: var\(--ui-density-control-height, var\(--_ui-control-height, 2\.5rem\)\);/u
  )
})

test('surfaces share a softer, overridable line that each element mixes from its own theme', async () => {
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/foundation.css']) {
    const css = await read(path)

    // Declared on every element: a value declared once on :root would keep the root theme's line
    // inside nested theme scopes.
    assert.match(
      css,
      /:where\(\*, ::before, ::after\) \{\s*--_ui-surface-line: var\(\s*--ui-surface-border-color,\s*color-mix\(in srgb, hsl\(var\(--line\)\) var\(--_ui-surface-border-mix, 55%\), hsl\(var\(--surface\)\)\)\s*\);/u
    )

    // High-contrast mode sets the full line itself, so a nested preset resetting the mix can't soften it.
    assert.match(
      css,
      /@media \(prefers-contrast: more\) \{\s*:where\(\*, ::before, ::after\) \{\s*--_ui-surface-line: var\(--ui-surface-border-color, hsl\(var\(--line\)\)\);/u
    )
  }

  const css = await read('packages/lumen/styles.css')
  const frame = (selector, property = 'border') =>
    new RegExp(`${selector} \\{[^}]*${property}: [^;]*var\\(--_ui-surface-line\\)`, 'u')

  // Surfaces, overlays and the dividers inside them soften.
  for (const [selector, property] of [
    ['\\.ui-table-wrap,\\s*\\.ui-data-table', 'border'],
    ['\\.ui-dialog-header', 'border-block-end'],
    ['\\.ui-menu', 'border'],
    ['\\.ui-code-tabs', 'border'],
    ['\\.ui-chart', 'border']
  ]) {
    assert.match(css, frame(selector, property), selector)
  }

  // Controls keep the full line, and the rich text editor is a field.
  assert.match(css, /\.ui-checkbox \{[^}]*border: var\(--ui-border-width, 1px\) solid hsl\(var\(--line\)\);/u)
  const group = styleRules(css).find(rule => rule.selectors.includes('.ui-input-group'))
  assert.ok(group)
  assert.ok(
    group.body.includes('--_ui-field-edge: var(--ui-field-border-color, var(--_ui-field-rest-edge, hsl(var(--line))));')
  )
  assert.ok(group.body.includes('border: 0 solid var(--_ui-field-frame, var(--_ui-field-edge));'))
  assert.ok(
    group.body.includes(
      'border-width: var(--ui-field-border-width, var(--_ui-field-border-width, var(--ui-border-width, 1px)));'
    )
  )
  assert.match(css, /\.ui-rich-text-editor \{\s*border-color: hsl\(var\(--line\)\);/u)
})

test('cards use the surface line and the theme small shadow', async () => {
  for (const path of ['packages/lumen/styles.css', 'packages/core/styles/parts/card.css']) {
    const css = await read(path)

    assert.match(css, /solid var\(--ui-card-border-color, var\(--_ui-surface-line\)\);/u)

    assert.match(css, /box-shadow: var\(--ui-card-shadow, var\(--_ui-card-shadow, var\(--ui-shadow-sm\)\)\);/u)
  }

  // Presets change only the private default, so a consumer's --ui-card-shadow on any ancestor wins.
  const themes = {
    classic: /:scope \{\s*--_ui-surface-border-mix: 100%;\s*\}\s*\.ui-card \{\s*--_ui-card-shadow: none;/u,
    signal: /:scope \{\s*--_ui-surface-border-mix: 100%;/u,
    voltage: /\.ui-card \{\s*--_ui-card-shadow: none;/u,
    studio: /:scope \{\s*--_ui-surface-border-mix: 100%;\s*\}\s*\.ui-card \{\s*--_ui-card-shadow: none;/u
  }

  for (const [theme, pattern] of Object.entries(themes)) {
    const css = await read(`packages/lumen/styles/themes/${theme}.css`)

    assert.match(css, pattern, theme)
    assert.doesNotMatch(css, /--ui-card-shadow: none/u, theme)
  }

  assert.match(
    await read('packages/lumen/styles/themes/signal.css'),
    /\.ui-card:not\(\.ui-card--muted, \.ui-card--unstyled, \.ui-card--glass\) \{\s*box-shadow: var\(--ui-card-shadow, var\(--ui-shadow-sm\)\);/u
  )

  // A preset nested inside Classic or Signal starts from the default mix again.
  for (const theme of ['classic', 'signal']) {
    assert.match(
      await read(`packages/lumen/styles/themes/${theme}.css`),
      new RegExp(
        `\\[data-lumen-preset\\]:not\\(\\[data-lumen-preset="${theme}"\\]\\)\\) \\{\\s*--_ui-surface-border-mix: initial;`,
        'u'
      ),
      theme
    )
  }
})

test('inline toned alerts rely on their tint and chart data draws no inner frame', async () => {
  const css = await read('packages/lumen/styles.css')

  assert.match(
    css,
    /\.ui-alert:is\(\.ui-alert--destructive, \.ui-alert--success, \.ui-alert--warning\) \{\s*border-color: transparent;/u
  )
  assert.match(
    css,
    /@media \(forced-colors: active\) \{\s*\.ui-alert:is\(\.ui-alert--destructive, \.ui-alert--success, \.ui-alert--warning\) \{\s*border-color: CanvasText;/u
  )

  // Toasts float over arbitrary content, so they keep a toned hairline.
  assert.match(
    css,
    /\.ui-alert--success,\s*\.ui-toast--success \{\s*border-color: color-mix\(in srgb, hsl\(var\(--success\)\) 24%, hsl\(var\(--line\)\)\);/u
  )

  const data = css.indexOf('  .ui-chart__data > div {')

  assert.ok(data > 0)
  assert.doesNotMatch(css.slice(data, css.indexOf('\n  }', data)), /border:/u)
})

test('read-only badges stay pills while interactive tags share the control radius', async () => {
  const badge = await read('packages/core/styles/parts/badge.css')
  const tags = await read('packages/core/styles/parts/tag-group.css')

  assert.match(badge, /\.ui-badge \{[^}]*border-radius: 999px;/u)
  assert.match(
    tags,
    /\.ui-tag-group :where\(\[role="listitem"\], \[data-ui-tag\]\) \{[^}]*border-radius: var\(--ui-radius-sm\);/u
  )
})

// A joined field can suppress its own ring and an underline can move it below the field.
// Otherwise the border, attached ring and halo must all follow the current brand or danger color.
const assertFieldFocusRing = body => {
  const shadow = '0 0 0 1px hsl(var(--_ui-field-ring)), 0 0 0 4px hsl(var(--_ui-field-ring) / 0.18)'
  const compact = body.replaceAll(/\s+/gu, ' ').replaceAll(/\( | \)/gu, match => match.trim())

  assert.ok(body.includes('--_ui-field-ring: var(--brand);'))
  assert.ok(body.includes('--_ui-field-edge: hsl(var(--_ui-field-ring));'))
  assert.ok(body.includes('border-color: hsl(var(--_ui-field-ring));'))
  assert.ok(compact.includes(`box-shadow: var(--ui-field-focus-shadow, var(--_ui-field-focus-shadow, ${shadow}));`))
}

// The formatter may wrap a long scope header, so compare headers with their whitespace collapsed.
const collapseHeader = header => header.replaceAll(/\s+/gu, ' ').replaceAll('( ', '(').replaceAll(' )', ')')

// Form presets share the looks of the named variants: each look's scope lists every root that selects it.
const fieldLookRoots = {
  filled: ['[data-ui-field-variant="filled"]'],
  underline: ['[data-ui-field-variant="underline"]', '[data-ui-form-preset="minimal"]:not([data-ui-field-variant])'],
  quiet: ['[data-ui-field-variant="quiet"]'],
  soft: [
    '[data-ui-field-variant="soft"]',
    '[data-ui-form-preset="soft"]:not([data-ui-field-variant])',
    '[data-ui-form-preset="rounded"]:not([data-ui-field-variant])'
  ],
  inset: ['[data-ui-field-variant="inset"]', '[data-ui-form-preset="elevated"]:not([data-ui-field-variant])'],
  reset: ['[data-ui-field-variant]', '[data-ui-form-preset]']
}
const fieldLookScope = name => `@scope (${fieldLookRoots[name].join(', ')}) to ([data-ui-field-variant])`
const inFieldLook = (rule, name) => rule.ancestors.map(collapseHeader).includes(fieldLookScope(name))

test('open pickers keep the field focus ring', async () => {
  for (const [path, pickers] of [
    ['packages/lumen/styles.css', ['select', 'date-picker']],
    ['packages/core/styles/parts/select.css', ['select']],
    ['packages/core/styles/parts/date-picker.css', ['date-picker']]
  ]) {
    const css = await read(path)
    const rules = styleRules(css)

    for (const picker of pickers) {
      const selector = `.ui-${picker}__trigger[aria-expanded="true"]`
      const open = rules.find(rule => rule.selectors.includes(selector))
      const invalid = rules.find(rule =>
        rule.selectors.includes(`${selector}:is([aria-invalid="true"], :user-invalid)`)
      )

      assert.ok(open, `${path}: ${selector}`)
      assertFieldFocusRing(open.body)

      // The open ring consumes this variable so invalid pickers retain their danger treatment.
      assert.ok(invalid && rules.indexOf(invalid) > rules.indexOf(open), `${path}: invalid ${picker}`)
      assert.match(invalid.body, /--_ui-field-ring: var\(--danger\);\s*border-color: hsl\(var\(--danger\)\);/u)
    }
  }

  const css = await read('packages/lumen/styles.css')

  // The default appearance's resting border would otherwise win over the open state. Each selector
  // names one component so the generator keeps the DatePicker part separate from Input.
  assert.match(css, /\.ui-date-picker__trigger\[aria-haspopup\]:not\(/u)
  assert.doesNotMatch(css, /\.ui-input\.ui-date-picker__trigger/u)
})

test('fields draw an attached focus ring and keep hover neutral', async () => {
  const fields = ['input', 'textarea', 'select', 'input-otp']

  // The source styles every field; each generated part carries the rules of its own field.
  for (const [path, owned] of [
    ['packages/lumen/styles.css', fields],
    ...fields.map(field => [`packages/core/styles/parts/${field}.css`, [field]])
  ]) {
    const css = await read(path)
    const rules = rulesWithAncestors(css)

    for (const field of owned.map(name => `.ui-${name}`)) {
      const focus = rules.find(rule => rule.selectors.includes(`${field}:not(.ui-input-group > *):focus-visible`))

      assert.ok(focus, `${path}: focus ${field}`)

      assertFieldFocusRing(focus.body)
      assert.match(focus.body, /outline: 2px solid transparent;\s*outline-offset: 0;/u)

      // A Select has no read-only state. Elsewhere the ring must come after the read-only rule, which
      // clears the resting shadow.
      if (field !== '.ui-select') {
        const readonly = rules.find(rule => rule.selectors.includes(`${field}[readonly]`))

        assert.ok(readonly && rules.indexOf(focus) > rules.indexOf(readonly), `${path}: read-only ${field}`)
        assert.match(readonly.body, /box-shadow: none;/u)
      }

      const invalid = rules.find(rule =>
        rule.selectors.includes(`${field}:is([aria-invalid="true"], :user-invalid):focus-visible`)
      )

      assert.ok(invalid && rules.indexOf(invalid) > rules.indexOf(focus), `${path}: invalid ${field}`)
      assert.match(invalid.body, /--_ui-field-ring: var\(--danger\);\s*border-color: hsl\(var\(--danger\)\);/u)

      const hoverPrefix = `${field}:not(`
      const hover = rules.find(rule =>
        rule.selectors.some(selector => selector.startsWith(hoverPrefix) && selector.endsWith('):hover'))
      )
      const hoverSelector = hover?.selectors.find(
        selector => selector.startsWith(hoverPrefix) && selector.endsWith('):hover')
      )

      assert.ok(hover && hoverSelector, `${path}: neutral hover ${field}`)
      const exclusions = splitCssSelectors(hoverSelector.slice(hoverPrefix.length, -'):hover'.length))

      for (const state of [
        ':disabled',
        '[aria-disabled="true"]',
        '[aria-invalid="true"]',
        ':user-invalid',
        ':focus-visible'
      ]) {
        assert.ok(exclusions.includes(state), `${path}: ${field} hover excludes ${state}`)
      }
      if (field === '.ui-input' || field === '.ui-select') {
        assert.ok(exclusions.includes('[aria-expanded="true"]'), `${path}: ${field} hover excludes open pickers`)
      }
      assert.match(
        hover.body,
        /--_ui-field-edge: var\(\s*--ui-field-border-color,\s*var\(--_ui-field-hover-edge, color-mix\(in srgb, hsl\(var\(--line\)\), hsl\(var\(--ink\)\) 18%\)\)\s*\);/u
      )
      assert.ok(hover.body.includes('border-color: var(--_ui-field-frame, var(--_ui-field-edge));'))

      const variant = name =>
        rules
          .filter(rule => rule.selectors.includes(field) && inFieldLook(rule, name))
          .map(rule => rule.body)
          .join('\n')
      const filled = variant('filled')
      const underline = variant('underline')
      const quiet = variant('quiet')

      for (const body of [filled, underline]) {
        assert.ok(
          body.includes('--_ui-field-hover-edge: color-mix(in srgb, hsl(var(--ink-muted)), hsl(var(--ink)) 35%);')
        )
      }
      assert.ok(filled.includes('--_ui-field-frame: transparent;'))
      assert.ok(filled.includes('--_ui-field-shadow: inset 0 -1.5px 0 var(--_ui-field-edge);'))
      assert.ok(underline.includes('--_ui-field-border-width: 0 0 1.5px;'))
      assert.ok(underline.includes('--_ui-field-focus-shadow: 0 1.5px 0 hsl(var(--_ui-field-ring));'))
      assert.ok(quiet.includes('--_ui-field-frame: transparent;'))
      assert.ok(quiet.includes('--_ui-field-shadow: none;'))

      // Soft is a tinted, rounded field with no frame at rest; inset keeps the frame and adds a well.
      const soft = variant('soft')
      const inset = variant('inset')

      assert.ok(soft.includes('--_ui-field-frame: transparent;'), `${path}: soft ${field} drops the frame`)
      assert.ok(soft.includes('--_ui-field-radius: var(--ui-radius);'), `${path}: soft ${field} is rounded`)
      assert.ok(soft.includes('--_ui-field-shadow: none;'), `${path}: soft ${field} is flat`)
      assert.match(soft, /--_ui-field-bg: color-mix\(in srgb, hsl\(var\(--brand-soft\)\)/u)
      assert.match(inset, /--_ui-field-shadow: var\(\s*--_ui-field-well,\s*inset 0 1px 2px/u)
      assert.ok(!inset.includes('--_ui-field-frame: transparent;'), `${path}: inset ${field} keeps its frame`)

      // Any explicit look first clears the values a theme preset sets as its default look.
      const reset = rules.find(rule => rule.selectors.includes(field) && inFieldLook(rule, 'reset'))
      const firstLook = rules.find(rule => rule.selectors.includes(field) && inFieldLook(rule, 'filled'))

      assert.ok(reset && rules.indexOf(reset) < rules.indexOf(firstLook), `${path}: explicit looks reset ${field}`)

      for (const value of ['bg', 'frame', 'shadow', 'focus-shadow', 'radius', 'rest-edge', 'border-width']) {
        assert.ok(reset.body.includes(`--_ui-field-${value}: initial;`), `${path}: reset clears --_ui-field-${value}`)
      }
    }

    // The old inset well and the violet hover are gone; hover yields to focus.
    assert.doesNotMatch(css, /inset 0 1px 2px hsl\(222 47% 11% \/ 0\.04\)/u)

    // Linked attachments and pills keep that hover; fields must not.
    assert.doesNotMatch(
      css,
      /\.ui-(?:input|textarea|select|input-otp)\b[^{}]*:hover[^{}]*\{[^}]*border-color: hsl\(var\(--brand\) \/ 0\.42\);/u
    )

    // The default appearance used to replace the ring with an offset outline.
    assert.doesNotMatch(
      css,
      /:focus-visible \{\s*border-color: hsl\(var\(--brand\)\);\s*outline: 2px solid hsl\(var\(--brand\)\);/u
    )
  }

  const groups = await read('packages/core/styles/parts/input-group.css')

  assert.match(groups, /\.ui-input-group > :is\(\.ui-input, \.ui-select\):focus-visible \{\s*outline: none;/u)

  assert.match(
    await read('packages/core/styles/effects/glass.css'),
    /0 0 0 1px hsl\(var\(--_ui-field-ring, var\(--brand\)\)\)/u
  )
})

test('theme presets give unnamed fields their own look and yield to any explicit look', async () => {
  const looks = {
    paper: ['--_ui-field-border-width: 0 0 1.5px;', '--_ui-field-shadow: none;'],
    luminous: ['--_ui-field-radius: var(--ui-radius);', 'hsl(var(--brand-soft))'],
    signal: ['--_ui-field-border-width: 2px;', '4px 4px 0 hsl(var(--_ui-field-ring))'],
    voltage: ['--_ui-field-hover-edge: hsl(var(--ink-soft));', '--_ui-field-shadow: none;'],
    aura: ['--_ui-field-frame: transparent;', '--_ui-field-radius: var(--ui-radius);'],
    dots: ['--_ui-field-radius: var(--ui-radius);', '0 0 0 2px hsl(var(--surface))'],
    mono: ['--_ui-field-shadow: none;', '--_ui-field-focus-shadow: 0 0 0 1px hsl(var(--_ui-field-ring));'],
    studio: ['--_ui-field-shadow: var(--_ui-field-well);', '0 0 0 3px hsl(var(--_ui-field-ring) / 0.16)']
  }

  // The formatter may wrap a long scope header, so compare headers with their whitespace collapsed.
  for (const [preset, expected] of Object.entries(looks)) {
    for (const path of [`packages/lumen/styles/themes/${preset}.css`, `packages/core/styles/themes/${preset}.css`]) {
      const rules = rulesWithAncestors(await read(path))
      // The root skips an element that names a look, and the scope stops at one inside it.
      const scope = `@scope ([data-lumen-preset="${preset}"]:not([data-ui-field-variant])) to ([data-lumen-preset], [data-ui-field-variant])`
      const defaults = rules.filter(
        rule =>
          rule.ancestors[0] === '@layer lumen.components.field-defaults' &&
          rule.ancestors.map(collapseHeader).includes(scope) &&
          rule.selectors.includes('.ui-input')
      )
      const body = defaults.map(rule => rule.body.replaceAll(/\s+/gu, ' ')).join('\n')

      assert.ok(defaults.length > 0, `${path}: default field look`)

      for (const declaration of expected) assert.ok(body.includes(declaration), `${path}: ${declaration}`)

      // Theme defaults only set private values, so --ui-field-* overrides and state rules keep working.
      assert.doesNotMatch(body, /(?:^|[\s;])(?:border|background|box-shadow|border-radius)(?:-[\w-]+)?:/u)
    }
  }

  const css = await read('packages/lumen/styles.css')

  // Frameless looks bring their frame back when more contrast is requested or colors are forced.
  const contrast = '@media (prefers-contrast: more), (forced-colors: active)'
  const contrastRules = rulesWithAncestors(css).filter(rule => rule.ancestors.includes(contrast))
  for (const scope of [
    fieldLookScope('soft'),
    '@scope ([data-ui-field-variant="filled"], [data-ui-field-variant="quiet"]) to ([data-ui-field-variant])'
  ]) {
    for (const field of ['.ui-input', '.ui-textarea', '.ui-select', '.ui-input-otp', '.ui-input-group']) {
      assert.ok(
        contrastRules.some(
          rule =>
            rule.selectors.includes(field) &&
            rule.ancestors.map(collapseHeader).includes(scope) &&
            rule.body.includes('--_ui-field-frame: initial;')
        ),
        `${scope}: restore the ${field} frame`
      )
    }
  }
})

test('fields keep their look with autofill, under forced colors and with enlarged text', async () => {
  const css = await read('packages/lumen/styles.css')
  const rules = rulesWithAncestors(css)
  const find = (selector, media) =>
    rules.filter(rule => rule.selectors.includes(selector) && (media ? rule.ancestors.includes(media) : true))
  const body = (selector, media) =>
    find(selector, media)
      .map(rule => rule.body.replaceAll(/\s+/gu, ' '))
      .join('\n')

  // The height follows the text line, so scaled text never clips inside a single-line field.
  for (const selector of ['.ui-input', '.ui-select', '.ui-input-otp']) {
    assert.ok(body(selector).includes('calc(1lh + 0.75rem)'), `${selector} text floor`)
  }

  // Retain the browser's paired fill and ink, even when the user changes themes.
  for (const selector of ['.ui-input:autofill', '.ui-textarea:autofill', '.ui-select:autofill']) {
    const autofill = body(selector)

    assert.ok(autofill.includes('caret-color: currentColor;'), `${selector} caret`)
    assert.doesNotMatch(autofill, /(?:text-fill-color|transition|background):/u)
    assert.ok(autofill.includes('--_ui-field-rest-edge:'), `${selector} cue`)
  }

  const forced = '@media (forced-colors: active)'

  // Under forced colors, errors are dashed and disabled fields are GrayText.
  for (const field of ['.ui-input', '.ui-textarea', '.ui-select', '.ui-input-otp']) {
    assert.ok(
      body(`${field}:is([aria-invalid="true"], :user-invalid)`, forced).includes('border-style: dashed;'),
      field
    )
    assert.ok(body(`${field}:disabled`, forced).includes('border-color: GrayText;'), field)
  }
})

test('selection controls show hover, error, disabled and forced-colors states', async () => {
  const css = await read('packages/lumen/styles.css')
  const rules = rulesWithAncestors(css)
  const body = (selector, media) =>
    rules
      .filter(rule => rule.selectors.includes(selector) && (media ? rule.ancestors.includes(media) : true))
      .map(rule => rule.body.replaceAll(/\s+/gu, ' '))
      .join('\n')
  const hover = '@media (hover: hover)'
  const forced = '@media (forced-colors: active)'
  const motion = '@media (prefers-reduced-motion: no-preference)'

  // Hover adds a halo outside the box, so hit sizes and layout stay put.
  for (const selector of [
    '.ui-checkbox:not(:checked, :indeterminate, :disabled, [aria-invalid="true"], :user-invalid):hover',
    '.ui-radio-group input[type="radio"]:not(:checked, :disabled, [aria-invalid="true"], :user-invalid):hover',
    '.ui-switch:enabled:hover'
  ]) {
    assert.ok(body(selector, hover).includes('box-shadow: 0 0 0 3px hsl(var(--brand) / 0.16);'), selector)
  }

  // Invalid empty controls draw a 2px danger edge.
  for (const selector of [
    '.ui-checkbox:is([aria-invalid="true"], :user-invalid):not(:checked, :indeterminate)',
    '.ui-switch:is([aria-invalid="true"], :user-invalid):not(:checked)',
    '.ui-radio-group input[type="radio"]:is([aria-invalid="true"], :user-invalid):not(:checked)'
  ]) {
    assert.ok(body(selector).includes('box-shadow: inset 0 0 0 1px hsl(var(--danger));'), selector)
  }

  for (const selector of ['.ui-checkbox:disabled', '.ui-switch:disabled']) {
    assert.ok(body(selector).includes('cursor: not-allowed;'), selector)
  }

  // Press travel only runs when motion is welcome.
  assert.ok(body('.ui-checkbox:enabled:active', motion).includes('scale:'))
  assert.ok(body('.ui-switch:enabled:active::before', motion).includes('scale:'))
  assert.equal(body('.ui-checkbox:enabled:active'), body('.ui-checkbox:enabled:active', motion))

  assert.ok(body('.ui-switch::before').includes('background: hsl(var(--ink-muted));'))
  assert.ok(
    body('.ui-selection-card--chip > label:has(> :is(input:checked, [aria-checked="true"]))::before').includes(
      'clip-path: polygon('
    )
  )

  // Forced colors keep the switch thumb visible against its track in both states.
  assert.ok(body('.ui-switch', forced).includes('forced-color-adjust: none;'))
  assert.ok(body('.ui-switch::before', forced).includes('background: CanvasText;'))
  assert.ok(body('.ui-switch:checked:not(:disabled)', forced).includes('background: Highlight;'))
  assert.ok(body('.ui-switch:checked:not(:disabled)::before', forced).includes('background: HighlightText;'))

  // A chip hides its control, so its selected fill survives forced colors.
  assert.ok(
    body('.ui-selection-card.ui-selection-card--chip:has(> label > input:checked) > label', forced).includes(
      'background: Highlight;'
    )
  )

  // Selection cards mark errors with a dashed edge and disabled cards with GrayText.
  assert.ok(
    body('.ui-selection-card:has(> label > input:user-invalid) > label', forced).includes('border-style: dashed;')
  )
  assert.ok(body('.ui-selection-card:has(> label > input:disabled) > label', forced).includes('color: GrayText;'))
})

test('pickers, search, dates and passwords show their action cues', async () => {
  const css = await read('packages/lumen/styles.css')
  const rules = styleRules(css)
  // A selector can also appear in shared lists, such as the font roots, so read every rule naming it.
  const body = selector =>
    rules
      .filter(rule => rule.selectors.includes(selector))
      .map(rule => rule.body)
      .join('\n')

  // Select and Combobox share a heavier chevron in a private ink that state rules darken.
  for (const selector of ['.ui-select', '.ui-combobox > .ui-input[role="combobox"]']) {
    const chevron = body(selector)

    assert.ok(chevron.includes('--_ui-field-chevron-ink: var(--ink-soft);'), `${selector} chevron ink`)
    assert.ok(chevron.includes('hsl(var(--_ui-field-chevron-ink)) calc(50% + 0.9px)'), `${selector} chevron weight`)
    assert.match(chevron, /background-size:\s*0\.35rem 0\.35rem,\s*0\.35rem 0\.35rem;/u)
  }

  assert.ok(
    rules.some(
      rule =>
        rule.selectors.some(selector => selector.startsWith('.ui-select:not(') && selector.includes(':hover')) &&
        rule.body.includes('--_ui-field-chevron-ink: var(--ink);')
    )
  )

  // An authored InputGroup icon replaces the standalone magnifier.
  const search = body('input.ui-search-field:not(:where(.ui-input-group:has(> .ui-icon, > lumen-icon) *))')

  assert.ok(search.includes('--_ui-field-radius: var(--_ui-search-radius, 999px);'))
  assert.match(search, /radial-gradient\(\s*circle closest-side,/u)
  assert.match(search, /background-position:\s*var\(--_ui-search-side, left\)/u)
  assert.match(search, /padding-inline: calc\(var\(--_ui-search-inset\) \+ 1\.5rem\)/u)
  assert.deepEqual(
    selectorFamilies('input.ui-search-field:not(:where(.ui-input-group:has(> .ui-icon, > lumen-icon) *))'),
    ['search-field']
  )

  assert.ok(search.includes("stroke='CanvasText'"))
  assert.ok(body('.ui-number-field__stepper > button[type="button"]').includes('grid-area: 1 / 1;'))
  assert.ok(
    body('.ui-number-field__stepper:has(> button:not([hidden])) > .ui-number-field').includes('text-align: center;')
  )

  for (const owner of ['.ui-field', '.ui-field > lumen-number-field']) {
    assert.ok(body(`${owner} > .ui-number-field__stepper`).includes('grid-area: 1 / 1;'))
    assert.ok(
      body(`${owner} > .ui-number-field__stepper > .ui-number-field`).includes(
        'height: var(--_ui-field-inside-height);'
      )
    )
  }

  // The glyph keeps its shape in RTL; only its side and offsets change with the nearest dir attribute.
  for (const [direction, side] of [
    ['rtl', 'right'],
    ['ltr', 'left']
  ]) {
    assert.ok(body(`[dir="${direction}"]`).includes(`--_ui-search-side: ${side};`), `${direction} search side`)
  }

  // A line can't follow a pill, so underline squares the search field.
  const underline = rulesWithAncestors(css).find(
    rule => rule.selectors.includes('.ui-search-field') && inFieldLook(rule, 'underline')
  )

  assert.ok(underline?.body.includes('--_ui-search-radius: 0px;'))

  // The DatePicker glyph sits on its own tile, which turns brand while the calendar is open.
  const icon = body('.ui-date-picker__icon')

  assert.ok(icon.includes('background: hsl(var(--surface-muted));'))
  assert.ok(icon.includes('color: hsl(var(--ink-soft));'))
  assert.ok(
    body('.ui-date-picker__trigger[aria-expanded="true"] .ui-date-picker__icon').includes(
      'background: hsl(var(--brand-soft));'
    )
  )

  // The password toggle reads as a button at rest and takes the brand tint once the value shows.
  assert.ok(body('.ui-password-field__control > .ui-button').includes('background: hsl(var(--ink) / 0.06);'))
  assert.ok(
    body('.ui-password-field__control > .ui-button[aria-pressed="true"]:not(:disabled)').includes(
      'background: hsl(var(--brand-soft));'
    )
  )

  // A plain text field gains no glyph or tile: only search and pickers draw background images.
  assert.doesNotMatch(body('.ui-input'), /background-image:\s*(?:radial|linear)-gradient/u)
})

test('generated theme wrappers expose exactly the declared public theme imports', async () => {
  for (const adapter of ['astro', 'react', 'elements']) {
    /** @type {unknown} */
    const manifest = JSON.parse(await read(`packages/${adapter}/package.json`))
    assert.ok(manifest && typeof manifest === 'object' && 'exports' in manifest)
    assert.ok(manifest.exports && typeof manifest.exports === 'object' && !Array.isArray(manifest.exports))
    const declared = Object.keys(manifest.exports)
      .filter(entry => entry.startsWith('./styles/themes/'))
      .map(entry => entry.slice('./styles/themes/'.length))
      .sort()
    const generated = (await readdir(new URL(`../packages/${adapter}/styles/themes/`, import.meta.url))).sort()

    assert.deepEqual(generated, declared, `${adapter} must not retain dangling retired theme wrappers`)
  }
})

test('stacked table records keep whole words and give the title line to title, trailing and actions', async () => {
  const css = await read('packages/core/styles/parts/table.css')
  const rules = styleRules(css)
  const body = selector => {
    const rule = rules.find(candidate => candidate.selectors.includes(selector))
    assert.ok(rule, `missing ${selector}`)

    return rule.body
  }

  // Records respond to the table's own width, so a table in a sidebar stacks too.
  assert.match(css, /@container ui-table \(width < 48rem\)/u)
  // A container can't query its own width, so only the records height cap follows the viewport.
  const viewportRules = [...css.matchAll(/@media \(max-width: 48rem\) \{([^{}]*)\{/gu)].map(match => match[1].trim())
  assert.deepEqual(viewportRules, ['.ui-table-wrap--records.ui-table-wrap--sticky-header'])
  assert.match(body('.ui-table-wrap--records'), /container: ui-table \/ inline-size;/u)

  // A wrapping row lets a value too long to share a line, such as an email address, take its own line.
  assert.match(body('.ui-table-wrap--records :is(tbody, tfoot) tr'), /display: flex;[\s\S]*flex-wrap: wrap;/u)

  // overflow-wrap: anywhere shrinks a cell's minimum width to one character and split "100%" across lines.
  const cell = body('.ui-table-wrap--records :is(tbody, tfoot) :is(td, th)')
  assert.match(cell, /overflow-wrap: break-word;/u)
  assert.doesNotMatch(cell, /overflow-wrap: anywhere/u)

  // A zero-height break ends the title line, so no other value joins title, trailing value and actions.
  assert.match(body('.ui-table-wrap--records :is(tbody, tfoot) tr::after'), /flex-basis: 100%;[\s\S]*order: -2;/u)
  assert.match(body('.ui-table-wrap--records tbody .ui-table__cell--title'), /order: -5;/u)
  assert.match(body('.ui-table-wrap--records tbody .ui-table__cell--trailing'), /order: -4;/u)
  assert.match(body('.ui-table-wrap--records tbody .ui-table__cell--actions'), /order: -3;/u)

  // A stacked totals row keeps one divider and puts its figures at the end of one line.
  assert.match(body('.ui-table-wrap--records tfoot tr > :is(th, td)'), /border-top: 0;/u)
  assert.match(body('.ui-table-wrap--records tfoot tr > th'), /flex: 1 1 auto;/u)
  assert.match(body('.ui-table-wrap--records tfoot tr > td:empty'), /display: none;/u)
  assert.match(body('.ui-table-wrap--records tbody .ui-table__cell--meta'), /flex-basis: 100%;[\s\S]*order: -1;/u)
  assert.match(body('.ui-table-wrap--records .ui-table__cell--wide'), /flex-basis: 100%;/u)
  assert.match(
    body(
      ':is(.ui-table-wrap--records, .ui-table-wrap--condensed) .ui-table__cell--secondary:not(.ui-table__cell--title)'
    ),
    /display: none;/u
  )
  assert.match(body(':is(.ui-table-wrap, .ui-data-table) .ui-table__cell--actions'), /text-align: end;/u)
  assert.match(body('.ui-table__narrow'), /display: none;/u)

  // Table's generated column labels skip title-line and meta cells, like hand-written labels.
  assert.match(
    css,
    /\.ui-table-wrap--records\s+tbody\s+:is\(\.ui-table__cell--title, \.ui-table__cell--trailing, \.ui-table__cell--meta\)::before \{\s*content: none;/u
  )
})

test('table headers, sticky headers and states share the table part', async () => {
  const rules = styleRules(await read('packages/core/styles/parts/table.css'))
  const body = selector => {
    const rule = rules.find(candidate => candidate.selectors.includes(selector))
    assert.ok(rule, `missing ${selector}`)

    return rule.body
  }

  // The header tint is opaque so a stuck header covers the rows scrolling under it.
  assert.match(body('.ui-table-wrap :where(thead) th'), /background: var\(--_ui-table-head-fill\);/u)
  assert.match(body('.ui-table-wrap--sticky-header'), /max-height: var\(--ui-table-max-height, 32rem\);/u)
  assert.match(body('.ui-table-wrap--sticky-header :where(thead) th'), /position: sticky;[\s\S]*top: 0;/u)
  assert.match(body(':is(.ui-table-wrap, .ui-data-table) .ui-table__empty'), /text-align: center;/u)
  assert.match(body('.ui-table__row-link::after'), /position: absolute;[\s\S]*inset: 0;/u)
  assert.match(body('.ui-table-scroll'), /border-radius: var\(--ui-radius-lg\);/u)
  // One divider above totals: a row header in the last body row drops its line too.
  assert.match(body('.ui-table-wrap tbody:is(:last-child, :has(+ tfoot)) > tr:last-child > th'), /border-bottom: 0;/u)
  // A meta value wraps with its separator instead of splitting at a hyphen.
  assert.match(body('.ui-table__meta > span'), /display: inline-block;/u)
})

test('Code reads its documented header and copy background variables', async () => {
  const rules = styleRules(await read('packages/core/styles/parts/code.css'))
  const body = selector => rules.find(rule => rule.selectors.includes(selector))?.body ?? ''

  assert.match(body('.ui-code__header'), /background: var\(--ui-code-header-bg\);/u)
  assert.match(body('.ui-code__copy'), /background: var\(--ui-code-copy-bg\);/u)

  // The v6 defaults stay transparent, so only an explicit override changes the look.
  assert.match(body('.ui-code'), /--ui-code-header-bg: transparent;/u)
  assert.match(body('.ui-code'), /--ui-code-copy-bg: transparent;/u)
})

test('Paper header titles keep page heading overrides and fall back to the serif weight', async () => {
  const paper = await read('packages/lumen/styles/themes/paper.css')

  assert.match(
    paper,
    /\.ui-section-header \[data-slot="section-header-title"\],[^{]*\{[^}]*font-weight: var\(--ui-heading-weight, 500\);[^}]*letter-spacing: var\(--ui-heading-tracking, -0\.025em\);/u
  )
})
