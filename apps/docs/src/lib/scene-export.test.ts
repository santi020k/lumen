import { describe, expect, test as it } from 'vitest'

import { exportFrameworks, exportScene, type SceneExportSources, toSceneExportSource } from './scene-export.js'

const params = (query = '') => new URLSearchParams(query)

const switchSources: SceneExportSources = {
  switch: toSceneExportSource('Switch', [
    {
      code: `---
import { Label, Switch } from '@santi020k/lumen-astro'

const id = 'notify'
---

<Label for={id}><Switch id={id} checked /> Notifications</Label>`,
      label: 'Astro'
    },
    {
      code: `import { Label, Switch } from '@santi020k/lumen-react'

const id = 'notify'

export const Example = () => (
  <>
    <Label htmlFor={id}><Switch defaultChecked id={id} /> Notifications</Label>
  </>
)
`,
      label: 'React'
    },
    {
      code: `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['Label', 'Switch'])
</script>

<lumen-label for="notify"><lumen-switch id="notify" checked></lumen-switch> Notifications</lumen-label>
`,
      label: 'Elements'
    },
    {
      code: `use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
fn Example() -> Element {
    rsx! { Switch { aria_label: "Notifications" } }
}`,
      label: 'Dioxus'
    },
    { code: '<LumenToggle label="Notifications" value={on} onValueChange={setOn} />', label: 'React Native' },
    {
      code: `import LumenUI
import SwiftUI

struct NotifyToggleExample: View {
    @State private var on = true

    var body: some View {
        LumenToggle("Notifications", isOn: $on)
    }
}`,
      label: 'SwiftUI'
    },
    {
      code: `import com.santi020k.lumen.*

@Composable
fun NotifyToggleExample() {
    LumenToggle(checked = true, onCheckedChange = {}, label = "Notifications")
}`,
      label: 'Compose'
    },
    {
      code: `LumenTheme() {
  LumenToggle({ label: 'Notifications', isOn: this.on })
}`,
      label: 'ArkUI'
    }
  ])
}

const count = (text: string, part: string) => text.split(part).length - 1

describe('exportFrameworks', () => {
  it('lists every framework the docs document, once', () => {
    const ids = exportFrameworks.map(item => item.id)

    expect(ids).toEqual(['astro', 'react', 'elements', 'dioxus', 'react-native', 'swiftui', 'compose', 'arkui', 'gpui'])
    expect(new Set(exportFrameworks.map(item => item.label)).size).toBe(ids.length)
  })
})

describe('toSceneExportSource', () => {
  it('maps component page labels to framework ids and keeps the first example', () => {
    const source = toSceneExportSource('Button', [
      { code: 'a', label: 'React' },
      { code: 'b', label: 'React' },
      { code: 'c', label: 'React Native' },
      { code: 'd', label: 'Unknown' }
    ])

    expect(source).toEqual({ name: 'Button', snippets: { react: 'a', 'react-native': 'c' } })
  })
})

describe('exportScene defaults', () => {
  const astro = exportScene(params(), 'astro')

  it('composes the default scene with its title, layers, theme and backdrop', () => {
    expect(astro).toContain("import '@santi020k/lumen-astro/styles/themes/aura.css'")
    expect(astro).toContain(
      "import { Badge, Button, Card, CardTitle, DotField, Icon, Progress, Stack, VisualEffect } from '@santi020k/lumen-astro'"
    )
    expect(astro).toContain(
      '<section class="lumen-scene" data-theme="lumen-dark" data-lumen-preset="aura" data-lumen-scheme="dark">'
    )
    expect(astro).toContain('<VisualEffect animated variant="aurora" intensity={0.9}>')
    expect(astro).toContain('<Card glass>')
    expect(astro).toContain('<Stack gap="group">')
    expect(astro).toContain('<CardTitle>{"Launch sequence"}</CardTitle>')
    expect(astro).toContain('<Button liquid>{"Launch"}<Icon name="arrow-right" decorative size="sm" /></Button>')
    expect(astro).not.toContain('<Rating')
  })

  it('quotes action labels in React and React Native expressions', () => {
    for (const framework of ['react', 'react-native'] as const) {
      expect(exportScene(params(), framework)).toContain('>{"Launch"}<')
    }
  })

  it('places the title after the first two layers', () => {
    const order = ['<Icon name="rocket"', '<Badge', '<CardTitle>', '<Progress', '<Button'].map(part =>
      astro.indexOf(part)
    )

    expect(order.every(index => index >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('writes staggered motion behind a reduced-motion query', () => {
    expect(astro).toContain('@media (prefers-reduced-motion: no-preference) {')
    expect(astro).toContain('@keyframes scene-rise')
    expect(astro).toContain(
      '.lumen-scene .scene-motion-0 { animation: scene-rise 700ms cubic-bezier(.2,.8,.25,1) 0ms both; }'
    )
    expect(astro).toContain(
      '.lumen-scene .scene-motion-1 { animation: scene-rise 700ms cubic-bezier(.2,.8,.25,1) 75ms both; }'
    )
  })

  it('falls back to Astro for an unknown framework', () => {
    expect(exportScene(params(), 'svelte')).toBe(astro)
  })
})

describe('exportScene layout and order', () => {
  it('follows the layer order and visibility parameters', () => {
    const code = exportScene(params('layers=action,rating&order=action,rating,icon,badge,progress,input'), 'react')

    expect(code.indexOf('<Button liquid>')).toBeLessThan(code.indexOf('<Rating'))
    expect(code.indexOf('<Rating')).toBeLessThan(code.indexOf('<CardTitle>'))
    expect(code).toContain('defaultValue={4}')
    expect(code).not.toContain('<Badge')
  })

  it('writes grid, row and spacing choices for each platform', () => {
    expect(exportScene(params('layout=grid&spacing=wide'), 'astro')).toContain(
      '<Grid columns="auto" gap="section" minItemWidth="12rem">'
    )
    expect(exportScene(params('layout=row&spacing=tight'), 'elements')).toContain(
      '<lumen-stack direction="horizontal" gap="related" align="center" wrap>'
    )
    expect(exportScene(params('layout=grid'), 'elements')).toContain('style="--ui-grid-min: 12rem"')
    expect(exportScene(params('layout=row&spacing=wide'), 'swiftui')).toContain(
      'HStack(alignment: .center, spacing: 24) {'
    )
    expect(exportScene(params('layout=grid'), 'compose')).toContain('@OptIn(ExperimentalLayoutApi::class)')
    expect(exportScene(params('layout=grid&spacing=tight'), 'dioxus')).toContain(
      'Grid { gap: GridGap::Related, min_item_width: "12rem",'
    )
    expect(exportScene(params('layout=row'), 'react-native')).toContain("flexDirection: 'row'")
  })

  it('ignores unknown layout and spacing values', () => {
    expect(exportScene(params('layout=masonry&spacing=huge'), 'astro')).toContain('<Stack gap="group">')
  })
})

describe('exportScene inserted components', () => {
  const query = 'add=switch,switch,button&order=icon,badge,i0,i1,i2,progress,rating,input,action'

  it('reuses the Astro example once per slug and renders every copy', () => {
    const code = exportScene(params(query), 'astro', switchSources)

    expect(code).toContain('Label, Progress, Stack, Switch, VisualEffect')
    expect(count(code, "const id = 'notify'")).toBe(1)
    expect(count(code, '<Label for={id}><Switch id={id} checked /> Notifications</Label>')).toBe(2)
    expect(code).toContain('Switch appears more than once and its example sets ids')
    expect(code).toContain(
      'Button: example not loaded. Copy it from https://lumen.santi020k.com/docs/components/button'
    )
  })

  it('turns the React example into a local component', () => {
    const code = exportScene(params(query), 'react', switchSources)

    expect(code).toContain("import '@santi020k/lumen-react/styles.css'")
    expect(code).toContain('const SwitchExample = () => (')
    expect(code).not.toContain('export const Example')
    expect(count(code, '<SwitchExample />')).toBe(2)
    expect(code).toContain('{/* Button: example not loaded.')
  })

  it('merges Elements registrations into one script', () => {
    const code = exportScene(params(query), 'elements', switchSources)

    expect(count(code, 'defineLumenElements(')).toBe(1)
    expect(code).toContain("'Label'")
    expect(code).toContain("'Switch'")
    expect(code).toContain("'Card'")
    expect(count(code, '<lumen-switch id="notify" checked></lumen-switch>')).toBe(2)
  })

  it('composes Dioxus, SwiftUI and Compose examples as local views', () => {
    const dioxus = exportScene(params(query), 'dioxus', switchSources)
    const swift = exportScene(params(query), 'swiftui', switchSources)
    const compose = exportScene(params(query), 'compose', switchSources)

    expect(dioxus).toContain('fn SwitchExample() -> Element {')
    expect(count(dioxus, 'SwitchExample {}')).toBe(2)
    expect(count(dioxus, 'use dioxus::prelude::*;')).toBe(1)
    expect(count(swift, 'NotifyToggleExample()')).toBe(2)
    expect(count(compose, 'NotifyToggleExample()')).toBe(3)
  })

  it('wraps native fragments and says they need host state', () => {
    const native = exportScene(params(query), 'react-native', switchSources)
    const ark = exportScene(params(query), 'arkui', switchSources)

    expect(native).toContain('function SwitchExample() {')
    expect(native).toContain('Declare the state and handlers it refers to')
    expect(ark).toContain("LumenToggle({ label: 'Notifications', isOn: this.on })")
    expect(ark).toMatch(/import \{[^}]*LumenToggle[^}]*\} from '@santi020k\/lumen-arkui'/u)
    expect(ark).not.toContain('LumenTheme() {')
  })

  it('reports frameworks without a documented example', () => {
    const code = exportScene(params(query), 'gpui', switchSources)

    expect(code).toContain('Switch: Lumen has no GPUI implementation documented')
  })

  it('leaves hidden and malformed inserts out', () => {
    const code = exportScene(params('add=switch,button,Bad_Slug,../x&hide=i1'), 'astro', switchSources)

    expect(code).toContain('<Switch id={id} checked />')
    expect(code).not.toContain('Button: example not loaded')
    expect(code).not.toContain('Bad_Slug')
    expect(code).not.toContain('../x')
  })

  it('does not read inherited properties as sources', () => {
    const code = exportScene(params('add=constructor'), 'astro', {})

    expect(code).toContain('Constructor: example not loaded')
  })
})

describe('exportScene platform differences', () => {
  it('marks layers a platform does not implement', () => {
    expect(exportScene(params('layers=rating'), 'arkui')).toContain(
      '// Rating: Lumen has no ArkUI implementation documented'
    )
    expect(exportScene(params(), 'gpui')).toContain('// Badge: no lumen-gpui widget')
  })

  it('uses each platform’s theme API', () => {
    expect(exportScene(params(), 'compose')).toContain('LumenThemeScope(LumenNamedThemes.Aura, darkTheme = true) {')
    expect(exportScene(params(), 'swiftui')).toContain('.lumenThemeScope(.aura, scheme: .dark)')
    expect(exportScene(params(), 'arkui')).toContain(
      'LumenTheme({ namedTheme: LumenNamedThemes.Aura, colorScheme: LumenColorSchemePreference.Dark }) {'
    )
    expect(exportScene(params(), 'dioxus')).toContain(
      'LumenTheme { scheme: LumenScheme::Dark, preset: LumenPreset::Aura,'
    )
    expect(exportScene(params(), 'gpui')).toContain(
      'LumenGpuiOptions::new(LumenPreset::Aura).scheme(LumenScheme::Dark)'
    )

    const native = exportScene(params('scene=bloom'), 'react-native')

    expect(native).toContain("import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'")
    expect(native).toContain('<LumenProvider definition={paperTheme} scheme="light">')
    expect(native).toContain("import { LumenFlower2IconGraphic } from '@santi020k/lumen-react-native/icons/flower-2'")
  })

  it('explains themes a platform lacks', () => {
    expect(exportScene(params('theme=santi020k-mono'), 'swiftui')).toContain('Santi020k Mono has no SwiftUI theme')
    expect(exportScene(params('theme=harbor'), 'astro')).toContain('Harbor is a docs example palette')
    expect(exportScene(params('theme=glass'), 'react-native')).toContain('<LumenProvider preset="glass" scheme="dark">')
  })

  it('maps entrance motion to LumenEntrance on React Native', () => {
    const code = exportScene(params(), 'react-native')

    expect(code).toContain('<LumenEntrance delay={0} duration={700}>')
    expect(code).toContain('<LumenEntrance delay={75} duration={700}>')
    expect(exportScene(params('motion=spin'), 'react-native')).toContain('the spin motion is not available')
  })

  it('notes motion that needs a script', () => {
    const code = exportScene(params('trigger=click'), 'astro')

    expect(code).toContain('Click and scroll-into-view triggers need a script')
    expect(code).not.toContain('@keyframes')
  })

  it('writes hover motion and loops in CSS', () => {
    const hover = exportScene(params('trigger=hover&loop=true'), 'elements')

    expect(hover).toContain('.lumen-scene:hover .scene-motion-0, .lumen-scene:focus-within .scene-motion-0')
    expect(hover).toContain('both infinite;')
  })
})

describe('exportScene escaping', () => {
  const title = '</script><b>{a}"$b\\(c)\n'
  const query = `title=${encodeURIComponent(title)}`

  it('keeps a hostile title inert on the web', () => {
    const astro = exportScene(params(query), 'astro')
    const react = exportScene(params(query), 'react')
    const elements = exportScene(params(query), 'elements')

    for (const code of [astro, react, elements]) expect(code).not.toContain('<b>')

    expect(astro).not.toContain('</script>')
    // React gets a JavaScript literal whose `<` is a Unicode escape, so it can't close a script either.
    expect(react).not.toContain('</script>')
    expect(react).toContain(String.raw`<CardTitle>{"\u003c/script>\u003cb>{a}\"$b\\(c)"}</CardTitle>`)
    expect(elements).toContain('&lt;/script&gt;&lt;b&gt;{a}&quot;$b')
  })

  it('escapes the title for every native language', () => {
    expect(exportScene(params(query), 'dioxus')).toContain(String.raw`CardTitle { "</script><b>{{a}}\"$b\\(c)" }`)
    expect(exportScene(params(query), 'compose')).toContain(String.raw`LumenText("</script><b>{a}\"\$b\\(c)"`)
    expect(exportScene(params(query), 'swiftui')).toContain(String.raw`LumenText(.verbatim("</script><b>{a}\"$b\\(c)")`)
    expect(exportScene(params(query), 'arkui')).toContain(String.raw`LumenText({ text: '</script><b>{a}"$b\\(c)'`)
    expect(exportScene(params(query), 'gpui')).toContain(String.raw`.child("</script><b>{a}\"$b\\(c)")`)
  })

  it('keeps comments closed when a source name is hostile', () => {
    const code = exportScene(params('add=switch'), 'astro', { switch: { name: '*/ -->', snippets: {} } })

    expect(code).toContain('Switch: Lumen has no Astro implementation documented')
    expect(code).not.toContain('*/ -->')
  })

  it('limits the title to the studio’s 45 characters', () => {
    const code = exportScene(params(`title=${'a'.repeat(500)}`), 'astro')

    expect(code).toContain(`{"${'a'.repeat(45)}"}`)
    expect(code).not.toContain('a'.repeat(46))
  })
})

describe('exportScene adversarial input', () => {
  it('handles long unterminated examples in linear time', () => {
    const lines = 'import {\n'.repeat(4000)
    const sources: SceneExportSources = {
      switch: {
        name: 'Switch',
        snippets: { astro: `---\n${lines}---\n<p>x</p>`, react: lines, elements: '<script type="module">'.repeat(1500) }
      }
    }
    const started = performance.now()

    for (const framework of ['astro', 'react', 'elements']) exportScene(params('add=switch'), framework, sources)

    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('refuses examples longer than the limit', () => {
    const code = exportScene(params('add=switch'), 'react', {
      switch: { name: 'Switch', snippets: { react: 'x'.repeat(40_001) } }
    })

    expect(code).toContain('Switch: example too long to compose')
  })
})
