import { expect, test } from 'vitest'

import { darkMix, initialDesign, initialSettings, mix, presets, type SavedMix } from './button-mixer'
import { buttonClass, buttonLibrary, buttonSource, buttonStyles } from './button-mixer-code'

const preset = presets[0]
const design = { ...initialDesign(preset), label: 'Read "A & B" <more>', gradient: true }
const recipe = mix(preset, initialSettings(preset), design)

const reference = (name: string) => `var(${name})`
const names = (css: string, pattern: RegExp) => new Set(Array.from(css.matchAll(pattern), match => match[1]))
// Every button or mixer variable the generated CSS reads must also be declared by that same CSS.
const expectDeclaredVariables = (css: string) => {
  const declared = names(css, /(--[\w-]+)\s*:/gu)
  const consumed = [...names(css, /var\(\s*(--(?:btn|mix)-[\w-]+)/gu)]
  expect(consumed.length).toBeGreaterThan(0)
  expect(consumed.filter(name => !declared.has(name))).toEqual([])
}

test('framework snippets keep the same effects and safely quote custom labels', () => {
  const jsx = buttonSource(recipe, design, 'react')
  expect(jsx).toContain("from '@santi020k/lumen-react'")
  expect(jsx).toContain("'--ui-button-orbit-duration': '1250ms'")
  expect(jsx).toContain('<TextRoll mode="chars" text={')
  expect(jsx).not.toContain('<more>')
  const html = buttonSource(recipe, design, 'elements')
  expect(html).toContain('<lumen-button size="lg" shape="pill" orbit shine launch')
  expect(html).toContain('text="Read &quot;A &amp; B&quot; &lt;more&gt;"')
  expect(html).toContain('<lumen-icon name="arrow-right" decorative></lumen-icon>')
  expect(html).not.toContain('style={')
})

test('a downloaded class replaces the inline styles in all three frameworks', () => {
  const name = buttonClass('Aurora 2! {}')
  expect(name).toBe('btn-aurora-2')
  for (const target of ['astro', 'react', 'elements']) {
    const snippet = buttonSource(recipe, design, target, name)
    expect(snippet).toContain(target === 'react' ? 'className="btn-aurora-2"' : 'class="btn-aurora-2"')
    expect(snippet).not.toContain('style=')
  }
  const scoped = buttonStyles(recipe, name, false)
  expect(scoped).toContain('--btn-aurora-2-orbit-duration: 1250ms')
  expect(scoped).toContain('--ui-button-orbit-duration: var(--btn-aurora-2-orbit-duration)')
  const global = buttonStyles(recipe, name, true)
  expect(global.split('}')[0]).toContain('--ui-button-orbit-duration: 1250ms')
  expect(global).toContain('.btn-aurora-2 {')
  expect(global).toContain('background: var(--btn-aurora-2-background)')
  // The class reads its background from a variable the same export declares with the gradient.
  expect(recipe.gradient).toBeDefined()
  expect(global).toContain(`--btn-aurora-2-from: ${recipe.gradient?.from}`)
  expect(global).toContain(`--btn-aurora-2-to: ${recipe.gradient?.to}`)
  expect(global).toContain(`--btn-aurora-2-angle: ${recipe.gradient?.angle}deg`)
  expect(global).toContain(
    '--btn-aurora-2-background: linear-gradient(var(--btn-aurora-2-angle), var(--btn-aurora-2-from), var(--btn-aurora-2-to))'
  )
  expectDeclaredVariables(scoped)
  expectDeclaredVariables(global)
})

const darkPalette = { from: '#111111', to: '#222222', ink: '#eeeeee' }
const themedSettings = initialSettings(preset).map(setting => {
  if (setting.id === 'orbit') return { ...setting, color: '#00ff00' }
  if (setting.id === 'shine') return { ...setting, darkColor: '#ff00ff' }
  return setting
})
const themedDesign = { ...initialDesign(preset), gradient: true, dark: darkPalette }
const lightSelector = ':root,\n[data-theme],\n[data-lumen-scheme="light"] {'
const darkSelector =
  ':is([data-theme="dark"], [data-theme$="-dark"], .dark):not([data-lumen-scheme="light"]),\n[data-lumen-scheme="dark"] {'
const systemSelector = '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme], [data-lumen-scheme], .dark) {'
const section = (css: string, opening: string) => {
  const start = css.indexOf(opening)
  expect(start).toBeGreaterThanOrEqual(0)
  return css.slice(start, css.indexOf('}', start))
}

test('a dark recipe without changes keeps the single theme output', () => {
  for (const global of [false, true]) {
    expect(buttonStyles(recipe, 'btn-a', global, darkMix(preset, initialSettings(preset), design))).toBe(
      buttonStyles(recipe, 'btn-a', global)
    )
  }
  const flat = { ...design, gradient: false, dark: darkPalette }
  const flatRecipe = mix(preset, initialSettings(preset), flat)
  expect(buttonStyles(flatRecipe, 'btn-a', false, darkMix(preset, initialSettings(preset), flat))).toBe(
    buttonStyles(flatRecipe, 'btn-a', false)
  )
})

test('dual themes keep light and dark tokens in one root and map them per theme', () => {
  const light = mix(preset, themedSettings, themedDesign)
  const css = buttonStyles(light, 'btn-a', false, darkMix(preset, themedSettings, themedDesign))
  expect(css.match(/:root \{/gu)).toHaveLength(1)
  const root = section(css, ':root {')
  for (const token of [
    '--btn-a-from: #6435db',
    '--btn-a-to: #b51d69',
    '--btn-a-angle: 115deg',
    '--btn-a-background: linear-gradient(var(--btn-a-angle), var(--btn-a-from), var(--btn-a-to))',
    '--btn-a-color: #ffffff',
    '--btn-a-orbit-color: #00ff00',
    '--btn-a-orbit-duration: 1250ms',
    '--btn-a-from-dark: #111111',
    '--btn-a-to-dark: #222222',
    '--btn-a-background-dark: linear-gradient(var(--btn-a-angle), var(--btn-a-from-dark), var(--btn-a-to-dark))',
    '--btn-a-color-dark: #eeeeee',
    // Auto values stay unset so neither theme inherits the other's color.
    '--btn-a-orbit-color-dark: initial',
    '--btn-a-shine-color: initial',
    '--btn-a-shine-color-dark: color-mix(in srgb, #ff00ff 45%, transparent)'
  ])
    expect(root).toContain(token)
  expect(root).not.toContain('--btn-a-angle-dark')
  expect(root).not.toContain('--btn-a-orbit-duration-dark')
  expect(root.indexOf('--btn-a-color: #ffffff')).toBeLessThan(root.indexOf('--btn-a-from-dark'))
  const lightMap = section(css, lightSelector)
  const darkMap = section(css, darkSelector)
  const systemMap = section(css, systemSelector)
  for (const property of ['background', 'color', 'orbit-color', 'shine-color']) {
    const themed = `--btn-a-${property}-theme`
    expect(lightMap).toContain(`${themed}: ${reference(`--btn-a-${property}`)}`)
    expect(darkMap).toContain(`${themed}: ${reference(`--btn-a-${property}-dark`)}`)
    expect(systemMap).toContain(`${themed}: ${reference(`--btn-a-${property}-dark`)}`)
  }
  expect(lightMap).not.toContain('duration')
  expect(css.indexOf(lightSelector)).toBeLessThan(css.indexOf(darkSelector))
  const rule = section(css, '.btn-a {')
  expect(rule).toContain(`background: ${reference('--btn-a-background-theme')}`)
  expect(rule).toContain(`color: ${reference('--btn-a-color-theme')}`)
  expect(rule).toContain(`--ui-button-orbit-color: ${reference('--btn-a-orbit-color-theme')}`)
  expect(rule).toContain(`--ui-button-shine-color: ${reference('--btn-a-shine-color-theme')}`)
  expect(rule).toContain('--ui-button-orbit-duration: var(--btn-a-orbit-duration)')
  // Only the variables block may hold colors; the mappings and the class read tokens.
  for (const mapped of [lightMap, darkMap, systemMap, rule]) expect(mapped).not.toMatch(/#[0-9a-f]{6}/iu)
  expectDeclaredVariables(css)
})

test('global dual themes keep shared effect values in the root and theme only the colors', () => {
  const light = mix(preset, themedSettings, themedDesign)
  const css = buttonStyles(light, 'btn-a', true, darkMix(preset, themedSettings, themedDesign))
  const root = section(css, ':root {')
  expect(root).toContain('--ui-button-orbit-duration: 1250ms')
  expect(root).not.toContain('--ui-button-orbit-color')
  expect(root).toContain('--btn-a-orbit-color: #00ff00')
  expect(section(css, lightSelector)).toContain('--ui-button-orbit-color: var(--btn-a-orbit-color)')
  expect(section(css, darkSelector)).toContain('--ui-button-orbit-color: var(--btn-a-orbit-color-dark)')
  expect(section(css, systemSelector)).toContain('--ui-button-shine-color: var(--btn-a-shine-color-dark)')
  const rule = section(css, '.btn-a {')
  expect(rule).toContain(`background: ${reference('--btn-a-background-theme')}`)
  expect(rule).not.toContain('--ui-')
  expectDeclaredVariables(css)
})

test('a different dark angle gets its own token', () => {
  const light = mix(preset, themedSettings, themedDesign)
  const dark = darkMix(preset, themedSettings, themedDesign)
  const night = {
    ...dark,
    declarations: dark.declarations.map(entry =>
      entry.startsWith('background:') ? 'background: linear-gradient(30deg, #111111, #222222)' : entry
    ),
    gradient: { from: '#111111', to: '#222222', angle: 30 }
  }
  const css = buttonStyles(light, 'btn-a', false, night)
  expect(css).toContain('--btn-a-angle-dark: 30deg')
  expect(css).toContain(
    '--btn-a-background-dark: linear-gradient(var(--btn-a-angle-dark), var(--btn-a-from-dark), var(--btn-a-to-dark))'
  )
  expectDeclaredVariables(css)
})

test('plain web buttons omit unused components and empty styles', () => {
  const plain = { ...initialDesign(preset), icon: 'none', label: 'Pay & go' }
  const output = mix(preset, [], plain)
  expect(buttonSource(output, plain, 'elements')).toBe(
    '<lumen-button size="lg" shape="pill">\n  Pay &amp; go\n</lumen-button>'
  )
  expect(buttonSource(output, plain, 'react')).not.toContain('TextRoll')
})

const saved = (name: string, overrides: Partial<SavedMix> = {}): SavedMix => ({
  name,
  base: 0,
  design: { ...initialDesign(preset), gradient: true },
  settings: initialSettings(preset),
  ...overrides
})

test('a library export shares one root and keeps every preset on its own class', () => {
  const plainDesign = { ...initialDesign(presets[2]), icon: 'none' }
  const plainSettings = initialSettings(presets[2]).map(setting => ({ ...setting, enabled: false }))
  const { css, classes } = buttonLibrary([
    saved('Aurora'),
    saved('Aurora'),
    saved('Aurora 2'),
    saved('Привет'),
    saved('日本'),
    saved('Plain', { base: 2, design: plainDesign, settings: plainSettings })
  ])
  expect(classes).toEqual(['btn-aurora', 'btn-aurora-2', 'btn-aurora-2-2', 'btn-custom', 'btn-custom-2', 'btn-plain'])
  expect(css.match(/:root \{/gu)).toHaveLength(1)
  const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))
  expect(root).not.toMatch(/^\s*--ui-/mu)
  for (const name of classes.slice(0, 5)) {
    expect(root).toContain(`--${name}-orbit-duration: 1250ms`)
    const [angle, from, to] = ['angle', 'from', 'to'].map(part => reference(`--${name}-${part}`))
    expect(root).toContain(`--${name}-background: linear-gradient(${angle}, ${from}, ${to})`)
    expect(css).toContain(`.${name} {\n  background: ${reference(`--${name}-background`)}`)
    expect(css).toContain(`--ui-button-orbit-duration: ${reference(`--${name}-orbit-duration`)}`)
  }
  expectDeclaredVariables(css)
  // The single export uses the same names and values.
  const single = buttonStyles(mix(preset, initialSettings(preset), saved('Aurora').design), 'btn-aurora', false)
  for (const line of single.split('\n').filter(entry => entry.startsWith('  '))) expect(css).toContain(line)
  expect(css).toContain('/* .btn-aurora: use <Button size="lg" shape="pill" orbit shine launch class="btn-aurora">')
  expect(css).toContain('with a TextRoll label and the arrow-right icon */')
  expect(css).toContain('/* .btn-plain uses only the Lumen theme defaults. */')
  expect(css).not.toContain('.btn-plain {')
  expect(css).not.toContain('btn-plain-')
})

test('a library export themes dual presets in shared blocks and leaves the others alone', () => {
  const { css, classes } = buttonLibrary([
    saved('Aurora', { design: themedDesign, settings: themedSettings }),
    saved('Aurora dark', { design: { ...themedDesign, dark: { ...darkPalette, from: '#333333' } } }),
    saved('Single')
  ])
  expect(classes).toEqual(['btn-aurora', 'btn-aurora-dark', 'btn-single'])
  expect(css.match(/:root \{/gu)).toHaveLength(1)
  for (const opening of [lightSelector, darkSelector, systemSelector]) expect(css.split(opening)).toHaveLength(2)
  const root = section(css, ':root {')
  expect(root).toContain('--btn-aurora-from-dark: #111111')
  expect(root).toContain('--btn-aurora-orbit-color-dark: initial')
  expect(root).toContain('--btn-aurora-dark-from-dark: #333333')
  expect(root).not.toContain('--btn-single-from-dark')
  const darkMap = section(css, darkSelector)
  expect(darkMap).toContain(`--btn-aurora-background-theme: ${reference('--btn-aurora-background-dark')}`)
  expect(darkMap).toContain(`--btn-aurora-dark-background-theme: ${reference('--btn-aurora-dark-background-dark')}`)
  expect(darkMap).not.toContain('btn-single')
  expect(css).toContain(`.btn-aurora {\n  background: ${reference('--btn-aurora-background-theme')}`)
  expect(css).toContain(`.btn-single {\n  background: ${reference('--btn-single-background')}`)
  expectDeclaredVariables(css)
  // The single export of a dual preset uses the same names and values.
  const single = buttonStyles(
    mix(preset, themedSettings, themedDesign),
    'btn-aurora',
    false,
    darkMix(preset, themedSettings, themedDesign)
  )
  for (const line of single.split('\n').filter(entry => entry.startsWith('  '))) expect(css).toContain(line)
})

test('a library export never writes names or labels into the CSS', () => {
  const hostile = '*/ } body { color: red } /*'
  const design = { ...initialDesign(preset), label: hostile, gradient: true }
  const { css, classes } = buttonLibrary([saved(hostile, { design }), saved('Ok', { base: 99 })])
  expect(classes).toEqual(['btn-body-color-red'])
  expect(css).not.toContain('body {')
  expect(css).not.toContain('red }')
  expect(css.match(/\*\//gu)).toHaveLength(css.match(/\/\*/gu)?.length ?? 0)
  const bad = { ...design, from: 'red; } * { display: none' }
  expect(buttonLibrary([saved('Bad', { design: bad })]).classes).toEqual([])
  expect(buttonLibrary([])).toEqual({ css: '/* No saved button presets. */', classes: [] })
})

test('a preset color cannot overwrite another preset’s border color', () => {
  const border = saved('Aurora', { design: themedDesign, settings: themedSettings })
  const fill = saved('Aurora Orbit')
  expect(buttonLibrary([border, fill]).classes).toEqual(['btn-aurora', 'btn-aurora-orbit-2'])
  expect(buttonLibrary([fill, border]).classes).toEqual(['btn-aurora-orbit', 'btn-aurora-2'])
})

test('state overrides take priority over shared tokens and travel with the preset', () => {
  const light = { from: '#123456', to: '#234567', ink: '#ffffff', border: '#456789' }
  const dark = { ...light, from: '#fedcba' }
  const custom = saved('Custom', { design: { ...themedDesign, states: { hover: { dark }, disabled: { light } } } })
  const { css } = buttonLibrary([custom, saved('Other')], {
    radius: 13,
    tempo: 150,
    states: { hover: { light, dark: light } }
  })
  expect(css.match(/--mix-global-radius: 13px/gu)).toHaveLength(1)
  expect(css).toContain('--mix-btn-custom-hover-dark-from: #fedcba')
  expect(css).toContain('--mix-global-hover-dark-from: #123456')
  expect(css).toContain(reference('--mix-global-hover-dark-from'))
  expect(css).toContain('var(--mix-btn-custom-hover-dark-from)')
  expect(css).toContain('--mix-global-tempo: 1.5')
  expect(css).toContain('.btn-custom:hover:not(')
  expect(css).toContain('--mix-btn-custom-disabled-light-ink: #ffffff')
  expectDeclaredVariables(css)
  const invalid = {
    ...custom,
    design: { ...custom.design, states: { hover: { light: { ...light, from: 'red; } body {' } } } }
  }
  expect(buttonLibrary([invalid]).classes).toEqual([])
})

test('shared padding, gap and shadow are declared once and read by every preset', () => {
  const { css, classes } = buttonLibrary([saved('Wide'), saved('Narrow')], { padding: 20, gap: 6, shadow: 9 })
  expect(classes).toEqual(['btn-wide', 'btn-narrow'])
  for (const declaration of ['--mix-global-padding: 20px', '--mix-global-gap: 6px', '--mix-global-shadow: 9px'])
    expect(css.split(declaration)).toHaveLength(2)
  const shadow = reference('--mix-global-shadow')
  for (const name of classes) {
    const rule = section(css, `.${name} {`)
    expect(rule).toContain(`padding-inline: ${reference('--mix-global-padding')}`)
    expect(rule).toContain(`gap: ${reference('--mix-global-gap')}`)
    expect(rule).toContain(`box-shadow: 0 calc(${shadow} / 3) ${shadow} rgb(0 0 0 / 22%)`)
  }
  expectDeclaredVariables(css)
})
