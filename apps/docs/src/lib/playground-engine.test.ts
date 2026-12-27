import { describe, expect, it } from 'vitest'

import { createPlayground, detectPlaygroundSyntax, playgroundLimits, sanitizePlaygroundText } from './playground-engine'

const dollar = '$'

const examples = [
  {
    code: `---
import { Button } from '@santi020k/lumen-astro'
---

<Button variant="primary" size="md" disabled>Save changes</Button>
<Button variant="ghost">Cancel</Button>`,
    label: 'Astro'
  },
  {
    code: `export function Demo() {
  const items = useState<string>('x')

  return <Button variant="primary" size="md" disabled={true}>Save changes</Button>
}`,
    label: 'React'
  },
  { code: '<lumen-button variant="primary" size="md" disabled>Save changes</lumen-button>', label: 'Elements' },
  { code: 'rsx! { Button { variant: ButtonVariant::Primary, disabled: true, "Save changes" } }', label: 'Dioxus' },
  { code: 'LumenButton("Save changes", variant: .primary, isDisabled: true)', label: 'SwiftUI' },
  {
    code: 'LumenButton(text = "Save changes", variant = LumenButtonVariant.Primary, enabled = false, onClick = {})',
    label: 'Compose'
  }
]

describe('createPlayground', () => {
  it('derives shared typed controls across frameworks', () => {
    const { controls } = createPlayground('Button', examples)
    const byKey = Object.fromEntries(controls.map(control => [control.key, control]))

    expect(byKey['Button.variant']).toMatchObject({ kind: 'choice', value: 'primary' })
    expect(byKey['Button.variant']?.options).toEqual(expect.arrayContaining(['primary', 'ghost']))
    expect(byKey['Button.text']).toMatchObject({ kind: 'text', value: 'Save changes' })
    expect(byKey['Button.disabled']).toMatchObject({ kind: 'toggle', value: 'true' })
    // A single observed size is not a choice, and no undocumented size is invented.
    expect(byKey['Button.size']).toBeUndefined()
  })

  it('adds only caller-documented choices', () => {
    const { controls } = createPlayground('Button', examples, { 'Button.size': ['sm', 'lg', 'bad value!'] })

    expect(controls.find(control => control.key === 'Button.size')?.options).toEqual(['md', 'sm', 'lg'])
  })

  it('keeps numeric values of choice props editable', () => {
    const playground = createPlayground('QR code', [
      { code: '<QRCode value="https://example.com" size={160} />', label: 'React' },
      { code: 'rsx! { QrCode { value: "https://example.com", size: 140 } }', label: 'Dioxus' }
    ])

    // Owners normalize to Pascal words, so `QRCode` becomes `Qrcode`.
    expect(playground.controls.map(control => control.key)).toEqual(['Qrcode.size', 'QrCode.size'])
    expect(playground.render({ 'Qrcode.size': '200' })[0]?.code).toBe(
      '<QRCode value="https://example.com" size={200} />'
    )
  })

  it('edits text inside plain Dioxus elements through the enclosing component', () => {
    const playground = createPlayground('Typography', [
      { code: 'rsx! { Typography { variant: TextRole::Display, h1 { "Ship calm interfaces" } } }', label: 'Dioxus' }
    ])

    expect(playground.render({ 'Typography.text': 'Hello {name}' })[0]?.code).toBe(
      'rsx! { Typography { variant: TextRole::Display, h1 { "Hello {{name}}" } } }'
    )
  })

  it('renders each language with its own literal syntax', () => {
    const playground = createPlayground('Button', examples)
    const [astro, react, elements, dioxus, swift, compose] = playground.render({
      'Button.disabled': 'false',
      'Button.text': 'Publish now',
      'Button.variant': 'ghost'
    })

    expect(astro?.code).toContain('<Button variant="ghost" size="md">Publish now</Button>')
    expect(react?.code).toContain('disabled={false}>Publish now</Button>')
    expect(react?.code).toContain("useState<string>('x')")
    expect(elements?.code).toBe('<lumen-button variant="ghost" size="md">Publish now</lumen-button>')
    expect(dioxus?.code).toBe('rsx! { Button { variant: ButtonVariant::Ghost, disabled: false, "Publish now" } }')
    expect(swift?.code).toBe('LumenButton("Publish now", variant: .ghost, isDisabled: false)')
    expect(compose?.code).toBe(
      'LumenButton(text = "Publish now", variant = LumenButtonVariant.Ghost, enabled = true, onClick = {})'
    )
  })

  it('returns the original code when values are unchanged or invalid', () => {
    const playground = createPlayground('Button', examples)
    const rendered = playground.render({ 'Button.variant': 'not-an-option', 'Unknown.key': 'x' })

    expect(rendered.map(example => example.code)).toEqual(examples.map(example => example.code))
  })

  it('keeps punctuation and escapes it for each literal syntax', () => {
    const playground = createPlayground('Button', examples)
    const [astro, react, elements, dioxus, swift, compose] = playground.render({
      'Button.text': `Hi" onload="x" ${dollar}{y} \\(z) {w} <b> & it's`
    })

    expect(astro?.code).toContain(
      `>Hi" onload="x" ${dollar}&#123;y&#125; \\(z) &#123;w&#125; &lt;b&gt; &amp; it's</Button>`
    )
    expect(react?.code).toContain('&#123;w&#125; &lt;b&gt;')
    expect(elements?.code).toContain('&lt;b&gt; &amp; it')
    expect(dioxus?.code).toContain(`"Hi\\" onload=\\"x\\" ${dollar}{{y}} \\\\(z) {{w}} <b> & it's"`)
    expect(swift?.code).toContain(`"Hi\\" onload=\\"x\\" ${dollar}{y} \\\\(z) {w} <b> & it's"`)
    expect(compose?.code).toContain(`text = "Hi\\" onload=\\"x\\" \\${dollar}{y} \\\\(z) {w} <b> & it's"`)
  })

  it('normalizes text without dropping punctuation', () => {
    expect(sanitizePlaygroundText('  Save,\n\tnow!\u0000 (2)  ')).toBe('Save, now! (2)')
    expect(sanitizePlaygroundText('a'.repeat(500))).toHaveLength(playgroundLimits.maxTextLength)
  })

  it('escapes attribute quotes', () => {
    const playground = createPlayground('Input', [{ code: '<Input label="Name" />', label: 'React' }])

    expect(playground.render({ 'Input.label': 'Say "hi" & go' })[0]?.code).toBe(
      '<Input label="Say &quot;hi&quot; &amp; go" />'
    )
  })

  it('clamps numbers and preserves float syntax', () => {
    const playground = createPlayground('Slider', [
      { code: '<Slider max={10} step={0.5} />', label: 'React' },
      { code: 'LumenSlider(max = 10, step = 0.5f)', label: 'Compose' }
    ])

    expect(playground.controls.map(control => control.key)).toEqual(['Slider.max', 'Slider.step'])

    const [react, compose] = playground.render({ 'Slider.max': '9999999', 'Slider.step': '1' })

    expect(react?.code).toBe('<Slider max={100000} step={1.0} />')
    expect(compose?.code).toBe('LumenSlider(max = 100000, step = 1.0f)')
  })

  it('numbers repeated compound parts and edits each independently', () => {
    const playground = createPlayground('Tabs', [
      {
        code: '<Tabs><TabsTrigger value="a">Overview</TabsTrigger><TabsTrigger value="b">Billing</TabsTrigger></Tabs>',
        label: 'React'
      }
    ])

    expect(playground.controls.map(control => control.key)).toEqual(['TabsTrigger.text', 'TabsTrigger.text#2'])
    expect(playground.render({ 'TabsTrigger.text#2': 'Invoices' })[0]?.code).toContain('>Invoices</TabsTrigger>')
  })

  it('stays linear and bounded on adversarial input', () => {
    const hostile = `${'<A b="'.repeat(20_000)}${'{'.repeat(20_000)}`
    const started = performance.now()
    const playground = createPlayground('A', [{ code: hostile, label: 'React' }])

    expect(playground.render({})[0]?.code).toBe(hostile)
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('detects syntax from labels and code', () => {
    expect(detectPlaygroundSyntax('Dioxus', '')).toBe('rust')
    expect(detectPlaygroundSyntax('SwiftUI', '')).toBe('swift')
    expect(detectPlaygroundSyntax('Jetpack Compose', '')).toBe('kotlin')
    expect(detectPlaygroundSyntax('ArkUI', '')).toBe('ts')
    expect(detectPlaygroundSyntax('React Native', '')).toBe('markup')
  })
})
