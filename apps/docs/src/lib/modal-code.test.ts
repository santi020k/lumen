import { describe, expect, test as it } from 'vitest'

import { type ModalOptions, modalCode, modalFrameworks } from './modal-code.js'

const base: ModalOptions = {
  action: 'Create workspace',
  flow: 'setup',
  glass: false,
  icon: 'rocket',
  layout: 'responsive',
  title: 'Name your workspace',
  tone: 'brand'
}

const options = (overrides: Partial<ModalOptions> = {}): ModalOptions => ({ ...base, ...overrides })

const flows = ['setup', 'login', 'share', 'settings', 'delete'] as const

describe('modalCode', () => {
  it('lists the nine playground frameworks in order', () => {
    expect(modalFrameworks).toEqual([
      'Astro',
      'React',
      'Elements',
      'Dioxus',
      'React Native',
      'SwiftUI',
      'Compose',
      'ArkUI',
      'GPUI'
    ])
  })

  it('writes a trigger, title, cancel and primary action for every framework and flow', () => {
    for (const framework of modalFrameworks) {
      for (const flow of flows) {
        const code = modalCode(framework, options({ action: 'Go ahead', flow, title: 'Sample title' }))

        expect(code).toContain('Sample title')
        expect(code).toContain('Go ahead')
        expect(code).toContain('Cancel')
        expect(code.endsWith('\n')).toBe(true)
      }
    }
  })

  it('uses each web adapter’s dialog API with layout, glass and the title icon', () => {
    const settings = options({ flow: 'settings', glass: true, icon: 'bell', layout: 'fullscreen', tone: 'warning' })
    const astro = modalCode('Astro', settings)

    expect(astro).toContain("from '@santi020k/lumen-astro'")
    expect(astro).toContain('data-ui-dialog-trigger="modal-settings"')
    expect(astro).toContain(
      '<Dialog id="modal-settings" layout="fullscreen" glass aria-labelledby="modal-settings-title">'
    )
    expect(astro).toContain('<Icon name="bell" decorative data-dialog-icon="warning" />')
    expect(astro).toContain('<Switch name="mentions" checked />')
    expect(astro).toContain('data-ui-dialog-close')

    const react = modalCode('React', settings)

    expect(react.startsWith("'use client'")).toBe(true)
    expect(react).toContain('export function SettingsModal()')
    expect(react).toContain('open={open} onOpenChange={setOpen} layout="fullscreen" glass')
    expect(react).toContain('<Switch name="mentions" defaultChecked />')
    expect(react).toContain('onClick={() => setOpen(false)}')

    const elements = modalCode('Elements', settings)

    expect(elements).toContain('<lumen-dialog id="modal-settings" layout="fullscreen" glass>')
    expect(elements).toContain('<dialog aria-labelledby="modal-settings-title">')
    expect(elements).toContain("defineLumenElements(['Button', 'Dialog', 'DialogBody'")
    expect(elements).toContain('data-ui-dialog-close')

    const dioxus = modalCode('Dioxus', settings)

    expect(dioxus).toContain('let dialog = use_dialog();')
    expect(dioxus).toContain('Dialog { dialog, layout: DialogLayout::Fullscreen, glass: true,')
    expect(dioxus).toContain('"data-dialog-icon": "warning"')
    expect(dioxus).toContain('let mut mentions = use_signal(|| true);')
  })

  it('writes flow-specific first steps', () => {
    expect(modalCode('Astro', options())).toContain(
      '<Input id="modal-setup-workspace" name="workspace" required maxlength={48} />'
    )
    expect(modalCode('React', options({ flow: 'login' }))).toContain('type="email" autoComplete="email"')
    expect(modalCode('Elements', options({ flow: 'share' }))).toContain('People you invite can view this project.')
    expect(modalCode('Compose', options({ flow: 'settings' }))).toContain('LumenToggle(label = "Replies"')
    expect(modalCode('SwiftUI', options({ flow: 'login' }))).toContain('LumenTextField("Email address", text: $email)')
  })

  it('uses alert dialogs for the destructive flow and reports the fixed layout', () => {
    const remove = options({ action: 'Delete', flow: 'delete', layout: 'fullscreen', title: 'Delete it?' })
    const astro = modalCode('Astro', remove)

    expect(astro).toContain('<AlertDialog id="modal-delete" aria-labelledby="modal-delete-title">')
    expect(astro).toContain('data-ui-alert-dialog-trigger="modal-delete"')
    expect(astro).toContain('variant="destructive"')
    expect(astro).toContain('Alert dialogs stay centered; the fullscreen layout is not applied')
    expect(astro).not.toContain('layout="fullscreen"')
    expect(modalCode('Elements', remove)).toContain('<lumen-alert-dialog id="modal-delete">')
    expect(modalCode('Dioxus', remove)).toContain('AlertDialog { dialog,')
    expect(modalCode('React Native', remove)).toContain('<LumenAlertDialog')
    expect(modalCode('SwiftUI', remove)).toContain('confirmRole: .destructive')
    expect(modalCode('Compose', remove)).toContain('destructive = true')
    expect(modalCode('ArkUI', remove)).toContain('LumenAlertDialog({')
    expect(modalCode('GPUI', remove)).toContain('ButtonVariant::Destructive')
  })

  it('uses native sheets and marks web-only features as not exported', () => {
    const glass = options({ glass: true, layout: 'centered' })
    const native = {
      ArkUI: 'LumenSheet({',
      Compose: 'LumenSheet(',
      'React Native': '<LumenAdaptiveModal',
      SwiftUI: '.lumenSheet(isPresented: $isPresented'
    } as const

    for (const [framework, call] of Object.entries(native)) {
      const code = modalCode(framework, glass)

      expect(code).toContain(call)
      expect(code).toContain('Not exported:')
      expect(code).toContain('Title icon (rocket)')
      expect(code).toContain('Glass is a web dialog surface')
      expect(code).toContain('The centered layout has no')
    }

    const gpui = modalCode('GPUI', glass)

    expect(gpui).toContain('lumen-gpui has no modal')
    expect(gpui).toContain('Card::new("modal-setup")')
    expect(gpui).toContain('LumenTextField')
  })

  it('omits layout notes when the native sheet already matches', () => {
    expect(modalCode('React Native', options())).not.toContain('layout has no')
    expect(modalCode('Astro', options())).not.toContain('Not exported:')
  })

  it('escapes user text for every target language', () => {
    const hostile = options({
      action: 'Run {now} $x \\ "go"',
      title: `</script><img src=x onerror=alert(1)> */ --> ${String.fromCharCode(36)}{x} \\(y)`
    })
    const elements = modalCode('Elements', hostile)

    expect(elements).not.toContain('<img')
    expect(elements).toContain('&lt;/script&gt;&lt;img src=x onerror=alert(1)&gt;')
    // Comment closers only end comments: the title's `*/` and `-->` are broken up in the header.
    expect(
      elements
        .split('\n')
        .filter(line => line.includes('-->'))
        .every(line => line.trimEnd().endsWith('-->'))
    ).toBe(true)
    expect(elements).toContain('* / - -›')

    for (const framework of ['Astro', 'React', 'React Native'] as const) {
      const code = modalCode(framework, hostile)

      expect(code).not.toContain('</script>')
      expect(code).toContain(String.raw`"\u003c/script>\u003cimg`)
    }

    expect(modalCode('Astro', hostile)).toContain(' * ‹/script›‹img src=x onerror=alert(1)› * / - -›')
    expect(modalCode('Dioxus', hostile)).toContain(String.raw`"Run {{now}} $x \\ \"go\""`)
    expect(modalCode('SwiftUI', hostile)).toContain(String.raw`\\(y)`)
    expect(modalCode('Compose', hostile)).toContain(String.raw`"Run {now} \$x \\ \"go\""`)
    expect(modalCode('Compose', hostile)).toContain(String.raw`\${x}`)
    expect(modalCode('ArkUI', options({ action: "It's \\ done" }))).toContain(String.raw`'It\'s \\ done'`)
    expect(modalCode('GPUI', hostile)).toContain(String.raw`"Run {now} $x \\ \"go\""`)
  })

  it('collapses control characters and caps long text in linear time', () => {
    const code = modalCode('React', options({ title: 'Line\none\u0000two' }))

    expect(code).toContain('"Line one two"')

    const long = 'a'.repeat(200_000)
    const started = performance.now()
    const output = modalCode('Elements', options({ action: long, icon: long, title: long }))

    expect(performance.now() - started).toBeLessThan(1000)
    expect(output).not.toContain('a'.repeat(81))
  })

  it('falls back to safe defaults for unknown values', () => {
    const input = options({ action: '   ', flow: '__proto__', icon: 'Bad Icon"', title: '', tone: 'neon' })

    // Runtime input can carry values outside the declared union.
    Reflect.set(input, 'layout', 'sideways')

    const code = modalCode('Unknown', input)

    expect(code).toContain("from '@santi020k/lumen-astro'")
    expect(code).toContain('Name your workspace')
    expect(code).toContain('Create workspace')
    expect(code).toContain('<Icon name="rocket" decorative data-dialog-icon="brand" />')
    expect(code).toContain('layout="responsive"')
    expect(code).not.toContain('Bad Icon')
  })

  it('keeps demo data and secrets out of the snippets', () => {
    for (const framework of modalFrameworks) {
      for (const flow of flows) {
        const code = modalCode(framework, options({ flow }))

        expect(code).not.toContain('example.com')
        expect(code).not.toContain('123456')
        expect(code).not.toContain('Harbor')
        expect(code).not.toContain('value="')
      }
    }
  })

  it('mentions later steps only for multi-step flows', () => {
    expect(modalCode('Astro', options({ flow: 'login' }))).toContain('Only the first step is shown')
    expect(modalCode('Astro', options({ flow: 'share' }))).not.toContain('Only the first step is shown')
  })
})
