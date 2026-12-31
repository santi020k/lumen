import { readdirSync, readFileSync } from 'node:fs'

import ts from 'typescript'
import { describe, expect, test as it, test } from 'vitest'

import dioxusExamples from '../data/dioxus-examples.json'
import { reactHooksReference } from '../data/docs'

import { buildSnippets } from './snippets'

const example = `---
import { Button, Field, Input, Label } from '@santi020k/lumen-astro'
---

<Field class="signup-field">
  <Label for="email">Email</Label>
  <Input id="email" value="hello@example.com" />
  <Button disabled>Save</Button>
</Field>`

describe('framework snippets', () => {
  it('builds Astro, React, Elements, and Dioxus usage from one canonical example', () => {
    const snippets = buildSnippets('Field', example)

    expect(snippets.map(snippet => snippet.label)).toEqual(['Astro', 'React', 'Elements', 'Dioxus'])
    expect(snippets.map(snippet => snippet.lang)).toEqual(['astro', 'tsx', 'html', 'rust'])
  })

  it('adds the compiled Dioxus example only when the crate documents the component', () => {
    const button = buildSnippets('Button', '<Button>Save</Button>')

    expect(button.at(-1)).toEqual({ code: dioxusExamples.Button.code, label: 'Dioxus', lang: 'rust' })
    expect(buildSnippets('WorldMapRegions', '<WorldMap />').map(snippet => snippet.label)).toEqual([
      'Astro',
      'React',
      'Elements'
    ])
  })

  it('copies the public Icon starter instead of the docs-only living icon playground', () => {
    const raw = readFileSync(new URL('../examples/Icon.astro', import.meta.url), 'utf8')
    const snippets = buildSnippets('Icon', raw).filter(snippet => snippet.label !== 'Dioxus')

    expect(raw).toContain('LivingIconsPlayground')
    expect(snippets.map(snippet => snippet.label)).toEqual(['Astro', 'React', 'Elements'])

    for (const { code } of snippets) {
      expect(code).not.toContain('LivingIconsPlayground')
      expect(code).not.toMatch(/from ['"]\.{1,2}\//u)
    }

    expect(snippets[0]?.code).toContain("import { Button, Icon } from '@santi020k/lumen-astro'")
    expect(snippets[1]?.code).toContain('@santi020k/lumen-react')
  })

  it('omits the Dioxus tab for variant examples that differ from the documented one', () => {
    const labels = buildSnippets('Card', '<Card glass>Glass</Card>', { dioxus: false }).map(snippet => snippet.label)

    expect(labels).toEqual(['Astro', 'React', 'Elements'])
  })

  it('adds a Dioxus tab for every documented Dioxus example', () => {
    for (const [name, { code }] of Object.entries(dioxusExamples)) {
      const dioxus = buildSnippets(name, '').find(snippet => snippet.label === 'Dioxus')

      expect(dioxus?.code).toBe(code)
      expect(dioxus?.code).toContain('use lumen_dioxus::prelude::*;')
    }
  })

  it('translates native and framework-specific attributes for React', () => {
    const react = buildSnippets('Field', example)[1]?.code

    expect(react).toContain("from '@santi020k/lumen-react'")
    expect(react).toContain('className="signup-field"')
    expect(react).toContain('htmlFor="email"')
    expect(react).toContain('defaultValue="hello@example.com"')
    expect(react).not.toContain('@santi020k/lumen-astro')
  })

  it('translates table cell spans to numeric React props', () => {
    const react =
      buildSnippets(
        'Table',
        '<Table><table><tr><th colspan="3">Total</th><td rowspan="2">1</td></tr></table></Table>'
      )[1]?.code ?? ''

    expect(react).toContain('colSpan={3}')
    expect(react).toContain('rowSpan={2}')
    expect(react).not.toContain('colspan=')
    expect(react).not.toContain('rowspan=')
  })

  it('translates catalog components to registered custom element tags', () => {
    const elements = buildSnippets('Field', example)[2]?.code

    expect(elements).toContain('defineLumenElements()')
    expect(elements).toContain('<lumen-field class="signup-field">')
    expect(elements).toContain('<lumen-label for="email">')
    expect(elements).toContain('<lumen-input id="email" value="hello@example.com"></lumen-input>')
    expect(elements).toContain('<lumen-button disabled>Save</lumen-button>')
  })

  it('translates Grid minimum widths to the supported Elements CSS property', () => {
    const source = '<Grid columns="auto" minItemWidth="12rem"><Card>Analytics</Card></Grid>'
    const snippets = buildSnippets('Grid', source)
    const elements = snippets.find(snippet => snippet.label === 'Elements')?.code

    expect(snippets.find(snippet => snippet.label === 'Astro')?.code).toContain('minItemWidth="12rem"')
    expect(snippets.find(snippet => snippet.label === 'React')?.code).toContain('minItemWidth="12rem"')
    expect(elements).toContain('<lumen-grid columns="auto" style="--ui-grid-min: 12rem">')
    expect(elements).not.toContain('min-item-width')
  })

  it.each([
    '<Grid minItemWidth="17rem" style="align-items: start; --ui-grid-min: 10rem;">',
    '<Grid style="align-items: start; --ui-grid-min: 10rem;" minItemWidth="17rem">'
  ])('preserves Grid styles and gives its minimum-width prop precedence: %s', openingTag => {
    const elements = buildSnippets('Grid', `${openingTag}<Card>Calendar</Card></Grid>`).find(
      snippet => snippet.label === 'Elements'
    )?.code

    expect(elements).toContain('style="align-items: start; --ui-grid-min: 10rem; --ui-grid-min: 17rem"')
    expect(elements?.match(/\sstyle=/gu)).toHaveLength(1)
    expect(elements).not.toContain('min-item-width')
  })

  it('keeps quoted values and nested Grid instances intact during Elements conversion', () => {
    const source = `<Grid minItemWidth='12rem' style='font-family: "Lumen Inter";'>
  <Grid minItemWidth="8rem"><Card>Nested</Card></Grid>
</Grid>`
    const elements = buildSnippets('Grid', source).find(snippet => snippet.label === 'Elements')?.code

    expect(elements).toContain('style="font-family: &quot;Lumen Inter&quot;; --ui-grid-min: 12rem"')
    expect(elements).toContain('<lumen-grid style="--ui-grid-min: 8rem">')
    expect(elements).not.toContain('min-item-width')
  })

  it('preserves dynamic Grid attributes that need an authored Elements example', () => {
    const source = '<Grid minItemWidth={minimum} style={layoutStyle}><Card>Analytics</Card></Grid>'
    const elements = buildSnippets('Grid', source).find(snippet => snippet.label === 'Elements')?.code

    expect(elements).toContain('min-item-width={minimum} style={layoutStyle}')
    expect(elements).not.toContain('--ui-grid-min')
  })

  it('handles a long Grid style without dropping declarations or duplicating the style attribute', () => {
    const declarations = 'color: var(--ink);'.repeat(20_000)
    const elements = buildSnippets('Grid', `<Grid minItemWidth="12rem" style="${declarations}" />`).find(
      snippet => snippet.label === 'Elements'
    )?.code

    expect(elements).toContain(`${declarations} --ui-grid-min: 12rem`)
    expect(elements?.match(/\sstyle=/gu)).toHaveLength(1)
  })

  it('uses the supported Grid minimum-width CSS property in the CoverImage override', () => {
    const elements = buildSnippets('CoverImage', '<CoverImage />').find(snippet => snippet.label === 'Elements')?.code

    expect(elements).toContain('<lumen-grid gap="md" style="--ui-grid-min: 14rem">')
    expect(elements).not.toContain('min-item-width')
  })

  it.each(['Field', 'Form'])('adapts the %s example without leaking Astro bindings', name => {
    const raw = readFileSync(new URL(`../examples/${name}.astro`, import.meta.url), 'utf8')
    const [, react, elements] = buildSnippets(name, raw)

    expect(react?.code).toContain('FormSubmit')
    expect(react?.code).not.toContain('{...control}')
    expect(elements?.code).toContain('<form data-ui-form')
    expect(elements?.code).toContain('<lumen-field label=')
    expect(elements?.code).not.toContain('{...control}')
  })

  it.each(['ButtonLink', 'ButtonGroup', 'ActionGroups'])(
    'shares %s presets and emits plain HTML for Elements',
    name => {
      const source = readFileSync(new URL(`../examples/${name}.astro`, import.meta.url), 'utf8')
      const [astro, react, elements] = buildSnippets(name, source)
      const preset = name === 'ButtonLink' ? 'lumenButtonLinkPresets' : 'lumenActionGroups'

      expect(astro?.code).toContain(preset)
      expect(react?.code).toContain(preset)
      expect(react?.code).toContain('@santi020k/lumen-react')
      expect(elements?.code).not.toContain('{...')
    }
  )

  it.each(['ButtonLink', 'ActionGroups'])('keeps native links in the %s Elements example', name => {
    const source = readFileSync(new URL(`../examples/${name}.astro`, import.meta.url), 'utf8')
    const [, , elements] = buildSnippets(name, source)

    expect(elements?.code).toContain('<a href="/docs">')
    expect(elements?.code).toContain('target="_blank" rel="noreferrer noopener"')
  })

  it('shares Button presets with React and expands them to real Elements attributes', () => {
    const source = readFileSync(new URL('../examples/ButtonPresets.astro', import.meta.url), 'utf8')
    const [, react, elements] = buildSnippets('ButtonPresets', source)

    expect(react?.code).toContain("import { lumenButtonPresets as buttons } from '@santi020k/lumen-core'")
    expect(react?.code).toContain('<Button {...buttons.compactGhost}>')
    expect(elements?.code).not.toContain('...buttons.')
    expect(elements?.code).toContain('size="sm" variant="outline"')
    expect(elements?.code).toContain('aria-label="Delete draft"')
    expect(elements?.code).toContain('tone="success" shine launch')
  })

  it('keeps the Form preset and uses helpers supported by each adapter', () => {
    const source = readFileSync(new URL('../examples/Form.astro', import.meta.url), 'utf8')
    const [, react, elements] = buildSnippets('Form', source)

    expect(react?.code).toContain('@santi020k/lumen-react/form-controls')
    expect(elements?.code).toContain('data-ui-form-preset="soft"')
    expect(elements?.code).not.toContain('<lumen-text-field')
  })

  it.each(['FormSection', 'FieldGroup', 'FormLabelPlacement'])('shares %s fields with the React snippet', name => {
    const source = readFileSync(new URL(`../examples/${name}.astro`, import.meta.url), 'utf8')
    const react = buildSnippets(name, source)[1]?.code

    expect(react).toContain('@santi020k/lumen-react/form-controls')
    expect(react).toContain('<TextField')
    expect(react).not.toContain('lumen-astro')
    expect(react).not.toContain(' value="')
  })

  it('keeps Form as a native Elements submission boundary', () => {
    const formExample = `---
import { Button, Form } from '@santi020k/lumen-astro'
---

<Form><Button type="submit">Save changes</Button></Form>`
    const elements = buildSnippets('Form', formExample)[2]?.code

    expect(elements).toContain('<form data-ui-form>')
    expect(elements).toContain('<lumen-button type="submit">Save changes</lumen-button>')
    expect(elements).not.toContain('<lumen-form')
  })

  it('preserves acronym boundaries and converts property names for Elements', () => {
    const elements = buildSnippets(
      'Field',
      `
<QRCode value="https://example.com" size={160} />
<Input defaultValue="Ready" ariaLabel="Name" />
<Button data-label="defaultValue={example}">Save</Button>`
    )[2]?.code

    expect(elements).toContain('<lumen-qr-code value="https://example.com" size="160"></lumen-qr-code>')
    expect(elements).toContain('<lumen-input value="Ready" aria-label="Name"></lumen-input>')
    expect(elements).toContain('data-label="defaultValue={example}"')
  })

  it('keeps nested Form boundaries native without changing their content', () => {
    const elements = buildSnippets(
      'Field',
      `
<Form method="post"><Field><Input name="email" /><Button type="submit">Join</Button></Field></Form>`
    )[2]?.code

    expect(elements).toContain('<form data-ui-form method="post"><lumen-field>')
    expect(elements).toContain('<lumen-input name="email"></lumen-input>')
    expect(elements).toContain('</lumen-button></lumen-field></form>')
    expect(elements).not.toContain('lumen-form')
  })

  it('removes embedded Astro scripts and styles while preserving surrounding markup', () => {
    const raw = `<Button title="Keep <script> as text">Before</Button>
<script data-label="1 > 0">document.querySelector('button')</script>
<style data-label="1 > 0">button { color: red; }</style>
<Button>After</Button>`
    const [astro, react, elements] = buildSnippets('Button', raw)

    expect(astro?.code).toContain('<style data-label="1 > 0">')
    expect(react?.code).toContain('title="Keep <script> as text"')
    expect(react?.code).toContain('<Button>After</Button>')
    expect(react?.code).not.toContain('document.querySelector')
    expect(react?.code).not.toContain('color: red')
    expect(elements?.code).toContain('<lumen-button>After</lumen-button>')
    expect(elements?.code).not.toContain('document.querySelector')
    expect(elements?.code).not.toContain('color: red')
  })

  it('keeps expression values intact when they require a framework-specific example', () => {
    const quoted = JSON.stringify('escaped"quote')
    const source = `<Button label={{ message: "} >", nested: { count: 2 } }}>Save</Button>
<Input value={getValue(/* } */ ${quoted})} />`
    const elements = buildSnippets('Button', source)[2]?.code

    expect(elements).toContain('label={{ message: "} >", nested: { count: 2 } }}')
    expect(elements).toContain('<lumen-input')
    expect(elements).toContain('value={getValue(')
    expect(elements).toContain('</lumen-input>')
  })

  it('preserves comments without treating their tag examples as live markup', () => {
    const elements = buildSnippets(
      'Button',
      `<!-- <script>Example</script> -->
<Button>Continue</Button>`
    )[2]?.code

    expect(elements).toContain('<!-- <script>Example</script> -->')
    expect(elements).toContain('<lumen-button>Continue</lumen-button>')
  })

  it('terminates for long unfinished expressions and embedded blocks', () => {
    const malformed = `<Input value={${'{'.repeat(20_000)}"} >"`
    const scripts = `<Button>Before</Button><script>${'</scripture>'.repeat(20_000)}`

    expect(buildSnippets('Input', malformed)[2]?.code).toContain(malformed)
    expect(buildSnippets('Button', scripts)[1]?.code).toContain('<Button>Before</Button>')
    expect(buildSnippets('Button', scripts)[2]?.code).not.toContain('</scripture>')
  })

  it('uses framework-native ErrorState recovery composition', () => {
    const example = `---
import { Button, ErrorState } from '@santi020k/lumen-astro'
---
<ErrorState title="Could not load projects"><Button slot="actions">Try again</Button></ErrorState>`
    const snippets = buildSnippets('ErrorState', example)
    const react = snippets[1]?.code
    const elements = snippets[2]?.code

    expect(react).toContain('actions={(')
    expect(react).not.toContain('slot="actions"')
    expect(elements).toContain('aria-labelledby="projects-error-title"')
    expect(elements).toContain('data-slot="error-state-actions"')
    expect(elements).not.toContain('title="Could not load projects"')
  })

  it('uses the canonical vector logo dimensions in framework examples', () => {
    const snippets = buildSnippets('Image', '<img src="/logo.svg" alt="Lumen UI logo" />')
    const react = snippets[1]?.code
    const elements = snippets[2]?.code

    expect(react).toContain('src="/logo.svg"')
    expect(react).toContain('width={268}')
    expect(react).not.toContain('invertOnDark')
    expect(elements).toContain('src="/logo.svg"')
    expect(elements).toContain('width="268"')
    expect(elements).not.toContain('ui-image--invert-dark')
    expect(elements).not.toContain('/logo.avif')
    expect(elements).not.toContain('/logo.webp')
  })
})

describe('catalog React snippet syntax', () => {
  const directory = new URL('../examples/', import.meta.url)

  for (const fileName of readdirSync(directory).filter(name => name.endsWith('.astro'))) {
    it(`generates valid JSX for ${fileName}`, () => {
      const source = readFileSync(new URL(fileName, directory), 'utf8')
      const code = buildSnippets(fileName.slice(0, -6), source)[1]?.code ?? ''
      const result = ts.transpileModule(code, {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ESNext },
        fileName: 'Example.tsx',
        reportDiagnostics: true
      })
      const errors =
        result.diagnostics?.map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')) ?? []

      expect(errors).toEqual([])
    })
  }
})

describe('data-driven snippets', () => {
  it('keeps declarations and core type imports in React examples', () => {
    const raw = readFileSync(new URL('../examples/ComboChart.astro', import.meta.url), 'utf8')
    const code = buildSnippets('ComboChart', raw)[1]?.code

    expect(code).toContain('const series = [')
    expect(code).toContain('import type { LumenComboSeries }')
    expect(code).toContain('series={series}')
    expect(code).not.toContain('@santi020k/lumen-astro')
  })

  it('assigns the CalendarHeatmap date formatter as an Elements property', () => {
    const raw = readFileSync(new URL('../examples/CalendarHeatmap.astro', import.meta.url), 'utf8')
    const code = buildSnippets('CalendarHeatmap', raw)[2]?.code

    expect(code).toContain('if (chart) chart.dateFormatter = formatDate')
    expect(code).not.toContain('format-date')
    expect(code).not.toContain('formatDate}')
  })

  it.each(['BarChart', 'ComboChart', 'Heatmap', 'LineChart', 'PieChart', 'RangeChart', 'ScatterChart'])(
    'binds %s data through JSON attributes in Elements',
    name => {
      const raw = readFileSync(new URL(`../examples/${name}.astro`, import.meta.url), 'utf8')
      const code = buildSnippets(name, raw)[2]?.code
      const attribute = name === 'Heatmap' || name === 'RangeChart' ? 'data' : 'series'

      expect(code).toContain(`JSON.stringify(${name === 'PieChart' ? '[series]' : attribute})`)
      expect(code).toContain(`setAttribute('${attribute}'`)
      expect(code).not.toContain(`{${attribute}}`)
      expect(code).not.toContain('import type')
      expect(code).not.toContain('satisfies ')
    }
  )

  it('quotes CSS custom properties and values without corrupting JSX', () => {
    const code = buildSnippets('Stack', '<Stack style="--ui-gap: 1rem; font-family: \'Example\';" />')[1]?.code

    expect(code).toContain('"--ui-gap": "1rem"')
    expect(code).toContain('"fontFamily": "\'Example\'"')
  })

  it('binds explicit and inline chart expressions without retaining Astro attributes', () => {
    const code = buildSnippets('Sparkline', '<Sparkline label="A small trend" values={[1, 3, 2]} area />')[2]?.code

    expect(code).toContain("setAttribute('values', JSON.stringify([1, 3, 2]))")
    expect(code).toContain('label="A small trend"')
    expect(code).not.toContain('values={')
  })

  it('advances through unfinished chart bindings without backtracking', () => {
    const source = `<Sparkline values={${'{'.repeat(20_000)}"unfinished"`
    const code = buildSnippets('Sparkline', source)[2]?.code

    expect(code).toContain(source)
  })
})

test('retains public compound imports alongside their root component', () => {
  const source = readFileSync(new URL('../examples/Card.astro', import.meta.url), 'utf8')
  const code = buildSnippets('Card', source)[1]?.code

  expect(code).toContain('  CardHeader,')
  expect(code).toContain('  CardContent,')
  expect(code).toContain('  CardTitle')
  expect(code).toContain("from '@santi020k/lumen-react'")
})

test('uses an uncontrolled value for React textarea content', () => {
  const code = buildSnippets('Textarea', '<Textarea readonly>Published summary.</Textarea>')[1]?.code

  expect(code).toContain('<Textarea readOnly defaultValue={"Published summary."} />')
})

test("keeps Rating's own readonly prop while native fields take React's readOnly", () => {
  const code = buildSnippets('Rating', '<Rating value={4} readonly />\n<p>A readonly note</p>\n<input readonly />')[1]
    ?.code

  expect(code).toContain('<Rating value={4} readonly />')
  expect(code).toContain('<p>A readonly note</p>')
  expect(code).toContain('<input readOnly />')
})

test('starts an editable React Rating from defaultValue', () => {
  const code = buildSnippets('Rating', '<Rating value={3} max={5} />\n<Rating value={4} readonly />')[1]?.code

  expect(code).toContain('<Rating defaultValue={3} max={5} />')
  expect(code).toContain('<Rating value={4} readonly />')
})

test('maps the CopyButton copied and error slots to React content props', () => {
  const source = readFileSync(new URL('../examples/CopyButton.astro', import.meta.url), 'utf8')
  const code = buildSnippets('CopyButton', source)[1]?.code

  expect(code).toContain('copiedContent={<><Icon name="check" decorative /> Link copied</>}')
  expect(code).toContain('errorContent="Copy failed"')
  expect(code).not.toContain('slot=')
  expect(code).not.toContain('Fragment')
})

test('preserves read-only phone models beside uncontrolled phone inputs', () => {
  const code = buildSnippets(
    'PhoneInput',
    '<PhoneInput countryValue="CO" value="6015550123" /><PhoneNumber value={contact} link />'
  )[1]?.code

  expect(code).toContain('<PhoneInput defaultCountryValue="CO" defaultValue="6015550123" />')
  expect(code).toContain('<PhoneNumber value={contact} link />')
})

test('documents usable uncontrolled and controlled React toggles', () => {
  const source = readFileSync(new URL('../examples/Toggle.astro', import.meta.url), 'utf8')
  const code = buildSnippets('Toggle', source)[1]?.code

  expect(code).toContain('<Toggle defaultPressed>Starred</Toggle>')
  expect(code).toContain('pressed={pinned} onPressedChange={setPinned}')
  expect(code).not.toContain('<Toggle pressed>')
})

test('uses the public Elements phone country and input labeling contract', () => {
  const source = readFileSync(new URL('../examples/PhoneInput.astro', import.meta.url), 'utf8')
  const code = buildSnippets('PhoneInput', source)[2]?.code

  expect(code).toContain('country="CO"')
  expect(code).toContain('input-id="contact-phone"')
  expect(code).toContain('for="contact-phone"')
  expect(code).toContain('visual-size="default"')
  expect(code).not.toContain('country-value=')
  expect(code).not.toContain('country-options=')
})

test('keeps v6 collection examples interactive with React-owned state', () => {
  const reorder = buildSnippets('ReorderableList', '<ReorderableList />')[1]?.code
  const selection = buildSnippets('SelectionBar', '<SelectionBar />')[1]?.code
  const loadMore = buildSnippets('LoadMore', '<LoadMore />')[1]?.code

  expect(reorder).toContain('defaultItems={[')
  expect(selection).toContain('count={selected.length}')
  expect(selection).toContain('onClear={() => setSelected([])}')
  expect(selection).toContain('checked={selected.includes(photo)}')
  expect(loadMore).toContain('hasMore={visibleCount < posts.length}')
  expect(loadMore).toContain('loading={loading}')
  expect(loadMore).toContain('onLoadMore={() => setLoading(true)}')
  expect(loadMore).toContain('setVisibleCount(count => Math.min(count + 3, posts.length))')
  expect(loadMore).toContain('posts.slice(0, visibleCount)')
})

test('documents Elements collection markup and event ownership without Astro expressions', () => {
  const reorder = buildSnippets('ReorderableList', '<ReorderableList />')[2]?.code
  const selection = buildSnippets('SelectionBar', '<SelectionBar />')[2]?.code
  const loadMore = buildSnippets('LoadMore', '<LoadMore />')[2]?.code

  expect(reorder).toContain('data-slot="reorderable-list-item" data-value="cover"')
  expect(reorder).not.toContain('items={')
  expect(selection).toContain("addEventListener('ui:selection-clear', clearSelection)")
  expect(selection).toContain("setAttribute('count', '0')")
  expect(loadMore).toContain("addEventListener('ui:load-more'")
  expect(loadMore).toContain("root.removeAttribute('loading')")
  expect(loadMore).toContain("root.setAttribute('has-more', 'false')")
})

test('terminates for repeated unfinished textarea markup', () => {
  const source = '<Textarea>'.repeat(20_000)

  expect(buildSnippets('Textarea', source)[1]?.code).toContain('<Textarea>')
})

test.each([
  ['RichTextEditor', 'useRichTextEditor'],
  ['ThemeBuilder', 'useThemeBuilder'],
  ['Schedule', 'useSchedule'],
  ['KanbanBoard', 'useKanban'],
  ['KanbanColumn', 'useKanban']
])('reuses the canonical hook example for %s', (name, hookName) => {
  const code = reactHooksReference.find(hook => hook.name === hookName)?.code

  expect(code).toBeDefined()
  expect(buildSnippets(name, '')[1]?.code).toContain(code ?? '')
})
