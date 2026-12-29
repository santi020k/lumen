import { expect, test } from 'vitest'

import {
  type Design,
  darkMix,
  initialDesign,
  initialSettings,
  maxCollectionLength,
  maxSavedMixes,
  mix,
  mixerIcons,
  parseSavedMixes,
  presets,
  type SavedMix,
  type Setting
} from './button-mixer'

const savedMix = (): SavedMix => ({
  name: 'Launch',
  base: 0,
  design: { ...initialDesign(presets[0]), gradient: true },
  settings: initialSettings(presets[0])
})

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

test('the initial design matches the preset and the default gradient', () => {
  expect(initialDesign(presets[0])).toEqual({
    label: 'Start building',
    icon: 'arrow-right',
    size: 'lg',
    shape: 'pill',
    gradient: false,
    from: '#6435db',
    to: '#b51d69',
    angle: 115,
    ink: '#ffffff'
  })
  expect(initialDesign(presets[1]).shape).toBe('default')
  expect(mixerIcons[0]).toBe('none')
  for (const preset of presets) expect(mixerIcons).toContain(preset.icon)
})

test('the design sets the label, icon, size and shape', () => {
  const preset = presets[0]
  const settings = initialSettings(preset)
  const design: Design = { ...initialDesign(preset), label: 'Go', icon: 'zap', size: 'sm', shape: 'square' }
  const { code, style } = mix(preset, settings, design)
  expect(code).toContain('size="sm"')
  expect(code).not.toContain('shape=')
  expect(code).toContain('<Icon name="zap" decorative />')
  expect(code).toContain('text="Go"')
  expect(style).toContain('border-radius: 0')
  const plain = mix(preset, settings, { ...design, size: 'default', shape: 'default' })
  expect(plain.code).not.toContain('size=')
  expect(plain.style).not.toContain('border-radius')
})

test('no icon drops the Icon element and the moving icon effect', () => {
  const preset = presets[0]
  const { code, style } = mix(preset, initialSettings(preset), { ...initialDesign(preset), icon: 'none' })
  expect(code).not.toContain('<Icon')
  expect(code).not.toContain(' launch')
  expect(style).not.toContain('launch')
  expect(code).toContain(' orbit')
  const unknown = mix(preset, initialSettings(preset), { ...initialDesign(preset), icon: 'not-an-icon' })
  expect(unknown.code).not.toContain('<Icon')
})

test('a gradient replaces the variant and tone with background and ink', () => {
  const preset = presets[2]
  const design = { ...initialDesign(preset), gradient: true }
  const { code, style } = mix(preset, initialSettings(preset), design)
  expect(style).toContain('background: linear-gradient(115deg, #6435db, #b51d69)')
  expect(style).toContain('color: #ffffff')
  expect(code).not.toContain('tone=')
  expect(code).not.toContain('variant=')
  expect(mix(preset, initialSettings(preset)).code).toContain('tone="success"')
  const unsafe = mix(preset, initialSettings(preset), {
    ...design,
    from: 'red; x: y',
    to: '#123',
    angle: Number.NaN,
    ink: 'url(x)'
  })
  expect(unsafe.style).toContain('background: linear-gradient(115deg, #6435db, #b51d69)')
  expect(unsafe.style).toContain('color: #ffffff')
})

test('without a dark palette the dark recipe is the light recipe', () => {
  for (const preset of presets) {
    const settings = initialSettings(preset).map(setting => ({ ...setting, color: '#123456', darkColor: '#654321' }))
    const design = { ...initialDesign(preset), gradient: true }
    expect(darkMix(preset, settings, design)).toEqual(mix(preset, settings, design))
    expect(darkMix(preset, settings)).toEqual(mix(preset, settings))
  }
})

test('a dark palette recolors the gradient and uses only the dark effect colors', () => {
  const preset = presets[0]
  const effectColors: Record<string, Partial<Setting>> = {
    orbit: { color: '#00ff00' },
    shine: { darkColor: '#ff00ff' }
  }
  const settings = initialSettings(preset).map(setting => ({ ...setting, ...effectColors[setting.id] }))
  const dark = { from: '#111111', to: '#222222', ink: '#eeeeee' }
  const design: Design = { ...initialDesign(preset), gradient: true, angle: 40, dark }
  const light = mix(preset, settings, design)
  const night = darkMix(preset, settings, design)
  expect(light.style).toContain('background: linear-gradient(40deg, #6435db, #b51d69)')
  expect(light.style).toContain('--ui-button-orbit-color: #00ff00')
  expect(light.style).not.toContain('#ff00ff')
  expect(night.gradient).toEqual({ from: '#111111', to: '#222222', angle: 40 })
  expect(night.style).toContain('background: linear-gradient(40deg, #111111, #222222)')
  expect(night.style).toContain('color: #eeeeee')
  expect(night.style).toContain('--ui-button-shine-color: color-mix(in srgb, #ff00ff 45%, transparent)')
  // An auto dark color never falls back to the light color.
  expect(night.style).not.toContain('orbit-color')
  expect(night.style).not.toContain('#00ff00')
  expect([night.props, night.label, night.icon]).toEqual([light.props, light.label, light.icon])
  // Without a gradient the palette is unused, but the dark effect colors still apply.
  const flat = darkMix(preset, settings, { ...design, gradient: false })
  expect(flat.gradient).toBeUndefined()
  expect(flat.style).not.toContain('#111111')
  expect(flat.style).not.toContain('#00ff00')
  expect(flat.style).toContain('#ff00ff')
  const unsafe = darkMix(preset, settings, { ...design, dark: { from: 'red', to: '#123', ink: 'url(x)' } })
  expect(unsafe.style).toContain('background: linear-gradient(40deg, #6435db, #b51d69)')
  expect(unsafe.style).toContain('color: #ffffff')
})

test('saved mixes keep the dark palette and dark effect colors', () => {
  const themed = savedMix()
  themed.design.dark = { from: '#111111', to: '#222222', ink: '#eeeeee' }
  themed.settings = themed.settings.map((setting, index) =>
    index % 2 ? { ...setting, darkColor: '#abcdef' } : setting
  )
  expect(parseSavedMixes(JSON.stringify([themed]))).toEqual([themed])
  const invalid: unknown[] = [
    { ...themed, design: { ...themed.design, dark: null } },
    { ...themed, design: { ...themed.design, dark: [] } },
    { ...themed, design: { ...themed.design, dark: { ...themed.design.dark, from: '#fff' } } },
    { ...themed, design: { ...themed.design, dark: { from: '#111111', to: '#222222' } } },
    { ...themed, design: { ...themed.design, dark: { ...themed.design.dark, ink: 'red; x: y' } } },
    { ...themed, settings: themed.settings.map(setting => ({ ...setting, darkColor: 'red' })) },
    { ...themed, settings: themed.settings.map(setting => ({ ...setting, darkColor: null })) }
  ]
  expect(parseSavedMixes(JSON.stringify([...invalid, themed]))).toEqual([themed])
  const extra = { ...themed, design: { ...themed.design, dark: { ...themed.design.dark, angle: 5, x: 'y' } } }
  expect(parseSavedMixes(JSON.stringify([extra]))).toEqual([themed])
})

test('labels are escaped for Astro text and attributes', () => {
  const preset = presets[2]
  const label = '<script>{alert("x")}</script> & more'
  const { code } = mix(preset, initialSettings(preset), { ...initialDesign(preset), label })
  expect(code).toContain('&lt;script&gt;&#123;alert("x")&#125;&lt;/script&gt; &amp; more')
  expect(code).not.toContain('<script')
  const rolled = mix(presets[0], initialSettings(presets[0]), { ...initialDesign(presets[0]), label })
  expect(rolled.code).toContain('text={"\\u003cscript\\u003e\\u007balert(\\"x\\")')
  expect(rolled.code).not.toContain('<script')
  expect(rolled.code).not.toContain('{alert')
})

test('saved mixes round-trip through JSON', () => {
  const mixes = [savedMix(), { ...savedMix(), name: 'Plain', base: 3 }]
  expect(parseSavedMixes(JSON.stringify(mixes))).toEqual(mixes)
  const colored = savedMix()
  colored.settings = colored.settings.map(setting => ({ ...setting, color: '#00ff00' }))
  expect(parseSavedMixes(JSON.stringify([colored]))).toEqual([colored])
})

test('malformed saved mixes are dropped', () => {
  for (const raw of ['', 'not json', '{}', 'null', '"text"', '42']) expect(parseSavedMixes(raw)).toEqual([])
  const base = savedMix()
  const invalid: unknown[] = [
    null,
    [],
    'mix',
    { ...base, name: '' },
    { ...base, name: 'x'.repeat(41) },
    { ...base, name: 'a\nb' },
    { ...base, base: 4 },
    { ...base, base: -1 },
    { ...base, base: 0.5 },
    { ...base, design: null },
    { ...base, design: { ...base.design, label: 'x'.repeat(65) } },
    { ...base, design: { ...base.design, label: '   ' } },
    { ...base, design: { ...base.design, icon: 'skull' } },
    { ...base, design: { ...base.design, size: 'icon' } },
    { ...base, design: { ...base.design, shape: 'circle' } },
    { ...base, design: { ...base.design, gradient: 'yes' } },
    { ...base, design: { ...base.design, from: '#fff' } },
    { ...base, design: { ...base.design, to: 'red' } },
    { ...base, design: { ...base.design, ink: '#gggggg' } },
    { ...base, design: { ...base.design, angle: 361 } },
    { ...base, design: { ...base.design, angle: 1.5 } },
    { ...base, settings: base.settings.slice(1) },
    { ...base, settings: [...base.settings].reverse() },
    { ...base, settings: base.settings.map(setting => ({ ...setting, duration: 99 })) },
    { ...base, settings: base.settings.map(setting => ({ ...setting, duration: 5001 })) },
    { ...base, settings: base.settings.map(setting => ({ ...setting, enabled: 1 })) },
    { ...base, settings: base.settings.map(setting => ({ ...setting, reversed: null })) },
    { ...base, settings: base.settings.map(setting => ({ ...setting, color: 'red' })) }
  ]
  expect(parseSavedMixes(JSON.stringify([...invalid, base]))).toEqual([base])
})

test('saved mixes drop unknown keys and stay bounded', () => {
  const extra = { ...savedMix(), extra: true, design: { ...savedMix().design, onclick: 'x' } }
  const [parsed] = parseSavedMixes(JSON.stringify([extra]))
  expect(parsed).toEqual(savedMix())
  expect(parseSavedMixes(JSON.stringify(Array.from({ length: 100 }, savedMix)))).toHaveLength(maxSavedMixes)
  expect(parseSavedMixes(`[${'['.repeat(5000)}${']'.repeat(5000)}]`)).toEqual([])
})

test('saved mixes keep valid favorite and collection metadata', () => {
  const organized = { ...savedMix(), favorite: true, collection: 'Launch week' }
  expect(parseSavedMixes(JSON.stringify([organized]))).toEqual([organized])
  const [trimmed] = parseSavedMixes(JSON.stringify([{ ...savedMix(), collection: '  Hero  ' }]))
  expect(trimmed?.collection).toBe('Hero')
  const bounded = 'x'.repeat(maxCollectionLength)
  expect(parseSavedMixes(JSON.stringify([{ ...savedMix(), collection: bounded }]))[0]?.collection).toBe(bounded)
})

test('saved mixes omit false, empty and malformed metadata without dropping the preset', () => {
  // Legacy entries without metadata and entries with unusable metadata all load as plain presets.
  for (const metadata of [
    {},
    { favorite: false, collection: '' },
    { favorite: 'yes', collection: '   ' },
    { favorite: 1, collection: 42 },
    { favorite: null, collection: 'x'.repeat(maxCollectionLength + 1) },
    { collection: 'Bad\nname' },
    { collection: ['Hero'] }
  ]) {
    const [parsed] = parseSavedMixes(JSON.stringify([{ ...savedMix(), ...metadata }]))
    expect(parsed).toEqual(savedMix())
    expect(parsed && 'favorite' in parsed).toBe(false)
    expect(parsed && 'collection' in parsed).toBe(false)
  }
  const long = 'x'.repeat(5000)
  expect(parseSavedMixes(JSON.stringify([{ ...savedMix(), collection: long }]))).toEqual([savedMix()])
})
