import { expect, test } from 'vitest'

import { initialDesign, initialSettings, mix, presets } from './button-mixer'
import { buttonClass, buttonSource, buttonStyles } from './button-mixer-code'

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
})

test('plain web buttons omit unused components and empty styles', () => {
  const plain = { ...initialDesign(preset), icon: 'none', label: 'Pay & go' }
  const output = mix(preset, [], plain)
  expect(buttonSource(output, plain, 'elements')).toBe(
    '<lumen-button size="lg" shape="pill">\n  Pay &amp; go\n</lumen-button>'
  )
  expect(buttonSource(output, plain, 'react')).not.toContain('TextRoll')
})
