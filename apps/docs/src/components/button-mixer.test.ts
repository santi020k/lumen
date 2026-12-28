import { expect, test } from 'vitest'

import { initialSettings, mix, presets } from './button-mixer'

test('each preset copies just its enabled effects and the same icon as the preview', () => {
  for (const preset of presets) {
    const settings = initialSettings(preset)
    const { code, style } = mix(preset, settings)
    expect(code).toContain(preset.label)
    expect(code).toContain(`name="${preset.icon}"`)
    for (const { id, enabled } of settings) {
      expect(code.includes(id === 'roll' ? '<TextRoll' : ` ${id}`)).toBe(enabled)
      expect(style.includes(`-${id}-duration`)).toBe(enabled)
    }
  }
})

test('the snippet retains each effect’s own timing, direction and color', () => {
  const preset = presets[0]
  const settings = initialSettings(preset).map((setting, index) => ({
    ...setting,
    duration: 400 + index * 100,
    color: `#abcd0${index}`,
    reversed: true
  }))
  const { style, code } = mix(preset, settings)
  for (const declaration of style.split('; ')) expect(code).toContain(declaration)
  expect(style).toContain('--ui-text-roll-distance: -1.25em')
  expect(style).toContain('--ui-button-launch-direction: reverse')
  expect(style).toContain('--ui-button-shine-duration: 500ms')
  expect(style).toContain('--ui-button-orbit-color: #abcd00')
  const plain = mix(
    preset,
    settings.map(setting => ({ ...setting, enabled: false }))
  )
  expect(plain.style).toBe('')
  expect(plain.code).not.toContain('style=')
  expect(plain.code).not.toContain('TextRoll')
})
