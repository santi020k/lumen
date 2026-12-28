import { expect, test } from 'vitest'

import { initialDesign, initialSettings, mix, presets, type SavedMix } from './button-mixer'
import { buttonClass, buttonLibrary, buttonSource, buttonStyles } from './button-mixer-code'

const preset = presets[0]
const design = { ...initialDesign(preset), label: 'Read "A & B" <more>', gradient: true }
const recipe = mix(preset, initialSettings(preset), design)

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
    expect(root).toContain(
      `--${name}-background: linear-gradient(var(--${name}-angle), var(--${name}-from), var(--${name}-to))`
    )
    expect(css).toContain(`.${name} {\n  background: var(--${name}-background)`)
    expect(css).toContain(`--ui-button-orbit-duration: var(--${name}-orbit-duration)`)
  }
  // The single export uses the same names and values.
  const single = buttonStyles(mix(preset, initialSettings(preset), saved('Aurora').design), 'btn-aurora', false)
  for (const line of single.split('\n').filter(entry => entry.startsWith('  '))) expect(css).toContain(line)
  expect(css).toContain('/* .btn-aurora: use <Button size="lg" shape="pill" orbit shine launch class="btn-aurora">')
  expect(css).toContain('with a TextRoll label and the arrow-right icon */')
  expect(css).toContain('/* .btn-plain uses only the Lumen theme defaults. */')
  expect(css).not.toContain('.btn-plain {')
  expect(css).not.toContain('btn-plain-')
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
