// cspell:words ensp githb nbspx serach textareax thinsp zq
import { describe, expect, test as it } from 'vitest'

import { type LumenFramework, loadLumenData } from './data.js'
import type { LumenProjectComponents, LumenProjectUsage } from './project.js'
import { type ValidationRuleId, validateCode } from './validate.js'
import { normalizedName, scanImports, scanMarkup, staticTextContent } from './validation-scan.js'

const validate = (code: string, framework: LumenFramework = 'react') => validateCode({ code, framework }).data

const ruleIds = (code: string, framework: LumenFramework = 'react'): ValidationRuleId[] =>
  validate(code, framework).issues.map(issue => issue.ruleId)

const reactButton = "import { Button } from '@santi020k/lumen-react'\n"

describe('validateCode', () => {
  it('accepts idiomatic React code without issues', () => {
    const report = validate(
      [
        "import { Button, Card, Input, Label } from '@santi020k/lumen-react'",
        '',
        'export const Signup = () => (',
        '  <Card className="text-ink bg-surface">',
        '    <Label htmlFor="email">Email</Label>',
        '    <Input id="email" type="email" />',
        '    <Button variant={\'ghost\'} size="sm">Subscribe</Button>',
        '  </Card>',
        ')'
      ].join('\n')
    )

    expect(report.issues).toEqual([])
    expect(report.valid).toBe(true)
    expect(report.componentsChecked).toEqual(['Button', 'Card', 'Input', 'Label'])
    expect(report.framework).toBe('react')
  })

  it('reports recreated components without a duplicate native-element warning', () => {
    const report = validate('<button className="ui-button ui-button--ghost">Save</button>')

    expect(report.issues.map(issue => issue.ruleId)).toEqual(['hand-rolled-component'])
    expect(report.issues[0]).toMatchObject({ component: 'Button', severity: 'error' })
    expect(report.valid).toBe(false)
  })

  it('ignores documented ui-* part classes', () => {
    expect(ruleIds('<span className="ui-button__content">Save</span>')).toEqual([])
  })

  it('suggests the custom element for Web Components', () => {
    const [issue] = validate('<div class="ui-card">Body</div>', 'elements').issues

    expect(issue?.suggestion).toContain('<lumen-card>')
  })

  it('rejects unsupported literal prop values with the allowed list', () => {
    const [issue] = validate(`${reactButton}<Button variant="primary">Save</Button>`).issues

    expect(issue).toMatchObject({ column: 9, line: 2, ruleId: 'invalid-prop-value', severity: 'error' })
    expect(issue?.suggestion).toContain('"default"')
    expect(issue?.suggestion).toContain('"ghost"')
  })

  it('skips dynamic prop values', () => {
    expect(ruleIds(`${reactButton}<Button variant={variant}>Save</Button>`)).toEqual([])
  })

  it('resolves aliased and namespace imports', () => {
    expect(
      ruleIds('import { Button as Action } from \'@santi020k/lumen-react\'\n<Action size="huge">Go</Action>')
    ).toEqual(['invalid-prop-value'])

    expect(
      ruleIds('import * as Lumen from \'@santi020k/lumen-react\'\n<Lumen.Button variant="primary">Go</Lumen.Button>')
    ).toEqual(['invalid-prop-value'])
  })

  it('ignores application components that share a Lumen name', () => {
    expect(ruleIds('import { Button } from \'./button\'\n<Button variant="primary" />')).toEqual([])
  })

  it('warns about imports that are not in the catalog', () => {
    expect(ruleIds("import { Gizmo } from '@santi020k/lumen-react'\n<Gizmo />")).toEqual(['unknown-component'])
  })

  it('accepts exported React compound parts without catalog warnings', () => {
    const report = validate(
      [
        "import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Tabs, TabsList, TabsPanel, TabsTrigger, ToastProvider } from '@santi020k/lumen-react'",
        '<ToastProvider>',
        '  <DropdownMenu><DropdownMenuTrigger>Actions</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Edit</DropdownMenuItem></DropdownMenuContent></DropdownMenu>',
        '  <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList><TabsPanel value="a">Panel</TabsPanel></Tabs>',
        '</ToastProvider>'
      ].join('\n')
    )

    expect(report.issues).toEqual([])
    expect(report.componentsChecked).toEqual(['DropdownMenu', 'Tabs'])
  })

  it('accepts the Astro parts that share a React part name', () => {
    const report = validate(
      [
        "import { Steps, StepsItem, Table, TableCell } from '@santi020k/lumen-astro'",
        '<Steps><StepsItem title="Install">Add the package.</StepsItem></Steps>',
        '<Table aria-label="Projects"><table><tbody><tr><TableCell record="title">Docs</TableCell></tr></tbody></table></Table>',
        // Table's Astro behavior runs in UIPrimitives.
        '<UIPrimitives />'
      ].join('\n'),
      'astro'
    )

    expect(report.issues).toEqual([])
    expect(ruleIds("import { TableGizmo } from '@santi020k/lumen-astro'\n<TableGizmo />", 'astro')).toEqual([
      'unknown-component'
    ])
  })

  it('still warns about an invented part name', () => {
    expect(ruleIds("import { DropdownMenuGizmo } from '@santi020k/lumen-react'\n<DropdownMenuGizmo />")).toEqual([
      'unknown-component'
    ])
  })

  it('accepts the native table that Table wraps, and only inside it', () => {
    const imports = "import { Table } from '@santi020k/lumen-react'\n"
    const wrapped = '<Table aria-label="Projects"><table><tbody><tr><td>Docs</td></tr></tbody></table></Table>'

    expect(ruleIds(`${imports}${wrapped}`)).toEqual([])
    expect(ruleIds(`${imports}${wrapped}\n<table><tbody><tr><td>Loose</td></tr></tbody></table>`)).toEqual([
      'native-element'
    ])
    expect(ruleIds(`import { Table as T } from '@santi020k/lumen-react'\n<T><table /></T>`)).toEqual([])
  })

  it('accepts the native dialog child of lumen-dialog', () => {
    const code =
      'defineLumenElements()\n<lumen-dialog id="profile"><dialog aria-label="Profile"><p>Body</p></dialog></lumen-dialog>'

    expect(ruleIds(code, 'elements')).toEqual([])
    expect(ruleIds('defineLumenElements()\n<dialog aria-label="Loose"></dialog>', 'elements')).toEqual([
      'native-element'
    ])
  })

  it('accepts the marked native children of lumen-date-picker and only those', () => {
    const picker = (input: string) =>
      [
        'defineLumenElements()',
        '<lumen-label for="date">Appointment</lumen-label>',
        '<lumen-date-picker>',
        `  ${input}`,
        '  <div class="ui-date-picker__control" data-ui-date-picker-control hidden>',
        '    <button type="button" class="ui-date-picker__trigger" data-ui-date-picker-trigger><span data-ui-date-picker-value></span></button>',
        '  </div>',
        '  <div class="ui-date-picker__popover" data-ui-date-picker-popover hidden><lumen-calendar></lumen-calendar></div>',
        '</lumen-date-picker>'
      ].join('\n')
    const marked = '<input class="ui-date-picker__native" id="date" type="date" data-ui-date-picker-native>'

    expect(ruleIds(picker(marked), 'elements')).toEqual([])
    // Without its marked input the enhancer skips the picker, so the trigger stays unnamed too.
    expect(ruleIds(picker('<input id="date" type="date">'), 'elements')).toEqual([
      'native-element',
      'missing-accessible-name'
    ])
    expect(ruleIds('defineLumenElements()\n<input type="date" data-ui-date-picker-native>', 'elements')).toEqual([
      'native-element'
    ])
    expect(
      ruleIds('defineLumenElements()\n<button type="button" data-ui-date-picker-trigger></button>', 'elements')
    ).toEqual(['missing-accessible-name', 'native-element'])
    // A comment that looks like the closing tag doesn't end the picker.
    expect(ruleIds(picker(`<!-- </lumen-date-picker> -->${marked}`), 'elements')).toEqual([])
  })

  it('accepts the native date inputs of lumen-date-range-picker and only those', () => {
    const range = (inputs: string) =>
      ruleIds(`defineLumenElements()\n<lumen-date-range-picker>${inputs}</lumen-date-range-picker>`, 'elements')

    expect(range('<input aria-label="Start" type="date"><input aria-label="End" type="DATE">')).toEqual([])
    expect(range('<input aria-label="Name" type="text">')).toEqual(['native-element'])
    expect(range('<!-- </lumen-date-range-picker> --><input aria-label="Start" type="date">')).toEqual([])
    expect(ruleIds('defineLumenElements()\n<input aria-label="Start" type="date">', 'elements')).toEqual([
      'native-element'
    ])
  })

  it('reports a date picker trigger that the enhancer cannot name', () => {
    const empty = '<button type="button" data-ui-date-picker-trigger></button>'
    const picker = (input: string, triggers = empty, before = '') =>
      ruleIds(
        `defineLumenElements()\n${before}<lumen-date-picker>${input}<div data-ui-date-picker-control hidden>${triggers}</div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>`,
        'elements'
      )
    const input = (attributes: string) => `<input type="date" data-ui-date-picker-native ${attributes}>`

    // Without a value element or a label on its input, the enhancer has nothing to name the trigger with.
    expect(picker(input('id="when"'))).toEqual(['missing-accessible-name'])
    // A native label names the trigger once the input's id moves to it; lumen-label only styles text.
    expect(picker(input('id="when"'), empty, '<lumen-label for="when">When</lumen-label>')).toEqual([
      'missing-accessible-name'
    ])
    expect(picker(input('id="when"'), empty, '<label for="when">When</label>')).toEqual(['native-element'])
    // An empty label names nothing, while an expression may.
    expect(picker(input('id="when"'), empty, '<lumen-label for="when"></lumen-label>')).toEqual([
      'missing-accessible-name'
    ])
    expect(picker(input('id="when"'), empty, '<label for="when"> </label>')).toEqual([
      'native-element',
      'missing-accessible-name'
    ])
    expect(picker(input('id="when"'), empty, '<label for="when">{label}</label>')).toEqual(['native-element'])
    // HTML reads character references in attributes, and has no htmlFor attribute; that's a React prop.
    expect(picker(input('id="when"'), empty, '<label for="&#119;hen">When</label>')).toEqual(['native-element'])
    expect(picker(input('id="when"'), empty, '<label for="when">&#32;&nbsp;</label>')).toEqual([
      'native-element',
      'missing-accessible-name'
    ])
    // The enhancer writes text into the value element, which an image or another element without rendered text doesn't show.
    const valued = (value: string) => `<button type="button" data-ui-date-picker-trigger>${value}</button>`
    expect(picker(input(''), valued('<img alt="" data-ui-date-picker-value>'))).toEqual(['missing-accessible-name'])
    expect(picker(input('aria-label="When"'), valued('<img alt="" data-ui-date-picker-value>'))).toEqual([])
    expect(picker(input(''), valued('<span data-ui-date-picker-value></span>'))).toEqual([])
    // HTML ignores /> on a span, so the hidden span still wraps the value; on SVG elements it closes them.
    expect(picker(input(''), valued('<span hidden /><span data-ui-date-picker-value></span></span>'))).toEqual([
      'missing-accessible-name'
    ])
    expect(
      picker(input(''), valued('<svg><g aria-hidden="true" /></svg><span data-ui-date-picker-value></span>'))
    ).toEqual([])
    // A textarea holds text, so a closing tag written inside it doesn't end the picker: only the
    // textarea itself is reported, not the picker's required date input.
    expect(
      ruleIds(
        'defineLumenElements()\n<lumen-date-picker><textarea aria-label="Notes"></lumen-date-picker></textarea><input type="date" data-ui-date-picker-native aria-label="When"><div data-ui-date-picker-control hidden><button type="button" data-ui-date-picker-trigger></button></div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>',
        'elements'
      )
    ).toEqual(['native-element'])
    // Hidden label text adds nothing to the name; exposed and visually hidden text do.
    expect(picker(input('id="when"'), empty, '<label for="when"><span aria-hidden="true">When</span></label>')).toEqual(
      ['native-element', 'missing-accessible-name']
    )
    expect(picker(input('id="when"'), empty, '<label for="when"><span>When</span></label>')).toEqual(['native-element'])
    // An empty naming attribute on the label names nothing, so its content still decides.
    expect(picker(input('id="when"'), empty, '<label for="when" aria-label=""></label>')).toEqual([
      'native-element',
      'missing-accessible-name'
    ])
    expect(picker(input('id="when"'), empty, '<label for="when" aria-label="&#32;">When</label>')).toEqual([
      'native-element'
    ])
    expect(picker(input('id="when"'), empty, '<label for="when" aria-label="When"></label>')).toEqual([
      'native-element'
    ])
    expect(
      picker(
        input('id="when"'),
        empty,
        '<label for="when"><span aria-hidden="true">📅</span><span class="sr-only">When</span></label>'
      )
    ).toEqual(['native-element'])
    expect(picker(input('id="when"'), empty, '<label htmlFor="when">When</label>')).toEqual([
      'native-element',
      'missing-accessible-name'
    ])
    // Only label elements label a control; another element's for attribute doesn't.
    expect(picker(input('id="when"'), empty, '<output for="when"></output>')).toEqual(['missing-accessible-name'])
    expect(picker(input('aria-label="Appointment"'))).toEqual([])
    expect(picker(input('aria-labelledby="when-label"'))).toEqual([])
    // The enhancer handles only the first marked trigger, so a second one needs its own name.
    expect(picker(input('aria-label="Appointment"'), `${empty}${empty}`)).toEqual(['missing-accessible-name'])
    // It copies an empty label as it is, which names nothing; an expression may hold a name.
    expect(picker(input('aria-label=""'))).toEqual(['missing-accessible-name'])
    expect(picker(input('aria-label="  " aria-labelledby'))).toEqual(['missing-accessible-name'])
    expect(picker(input('aria-label="&#32;&nbsp;"'))).toEqual(['missing-accessible-name'])
    expect(picker(input('aria-label="" aria-labelledby="when-label"'))).toEqual([])
    expect(picker(input('aria-label={label}'))).toEqual([])
  })

  it('names a date picker trigger only when the enhancer can bind the picker', () => {
    const named = '<button type="button" data-ui-date-picker-trigger><span data-ui-date-picker-value></span></button>'
    const input = (attributes = '') => `<input type="date" data-ui-date-picker-native${attributes}>`
    const native = input(' aria-label="Appointment"')
    const unlabelled = input()
    const control = (triggers: string) => `<div data-ui-date-picker-control hidden>${triggers}</div>`
    const popover = '<div data-ui-date-picker-popover hidden></div>'
    const picker = (parts: string) =>
      ruleIds(`defineLumenElements()\n<lumen-date-picker>${parts}</lumen-date-picker>`, 'elements')

    expect(picker(`${native}${control(named)}${popover}`)).toEqual([])
    // The enhancer leaves a picker without its native input, control or popover unbound and the trigger unnamed.
    expect(picker(`${control(named)}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${native}${named}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${native}${control(named)}`)).toEqual(['missing-accessible-name'])
    // The enhancer fills only an element that carries the value marker as an attribute, and only the
    // picker's first one, which must sit inside the trigger.
    const decoy =
      '<button type="button" data-ui-date-picker-trigger><span data-note="data-ui-date-picker-value"></span></button>'
    expect(picker(`${unlabelled}${control(decoy)}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${unlabelled}${control(`<span data-ui-date-picker-value></span>${named}`)}${popover}`)).toEqual([
      'missing-accessible-name'
    ])
    expect(picker(`${unlabelled}${control(named)}${popover}`)).toEqual([])
    // The value element names the trigger only with text that assistive technology can read. A blank
    // placeholder replaces the default prompt unless a chosen date supplies the text.
    const hiddenValue =
      '<button type="button" data-ui-date-picker-trigger><span data-ui-date-picker-value aria-hidden="true"></span></button>'
    expect(picker(`${unlabelled}${control(hiddenValue)}${popover}`)).toEqual(['missing-accessible-name'])
    const withAttributes = (attributes: string) => input(` ${attributes}`)
    // An encoded space reads as a space, so it's as blank as a literal one.
    // Browsers read a numeric reference without its semicolon, space references such as &thinsp;, and
    // a legacy &nbsp without one.
    for (const placeholder of [
      'placeholder=" "',
      'placeholder="&#32;"',
      'placeholder="&#x20;&Tab;"',
      'placeholder="&thinsp;"',
      'placeholder="&#32"',
      'placeholder="&#x20&ensp;"',
      'placeholder="&nbsp"'
    ])
      expect(picker(`${withAttributes(placeholder)}${control(named)}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${withAttributes('placeholder="Pick &amp; go"')}${control(named)}${popover}`)).toEqual([])
    expect(picker(`${withAttributes('placeholder="&#87hen"')}${control(named)}${popover}`)).toEqual([])
    // In an attribute, &nbsp followed by a letter stays as written, so the prompt has text.
    expect(picker(`${withAttributes('placeholder="&nbspx"')}${control(named)}${popover}`)).toEqual([])
    expect(picker(`${withAttributes('placeholder=" " value="2026-12-14"')}${control(named)}${popover}`)).toEqual([])
    expect(picker(`${withAttributes('placeholder=""')}${control(named)}${popover}`)).toEqual([])
    expect(picker(`${withAttributes('placeholder="Pick a day"')}${control(named)}${popover}`)).toEqual([])
    // A hidden element around the value hides it too, while a hidden sibling icon doesn't.
    const trigger = (content: string) => `<button type="button" data-ui-date-picker-trigger>${content}</button>`
    const value = '<span data-ui-date-picker-value></span>'
    expect(picker(`${unlabelled}${control(trigger(`<span aria-hidden="true">${value}</span>`))}${popover}`)).toEqual([
      'missing-accessible-name'
    ])
    expect(picker(`${unlabelled}${control(trigger(`<svg aria-hidden="true"></svg>${value}`))}${popover}`)).toEqual([])
    // Nested elements of the same name pair up, so the wrapper's own closing tag decides what it wraps.
    const nested = `<span aria-hidden="true"><span></span>${value}</span>`
    expect(picker(`${unlabelled}${control(trigger(nested))}${popover}`)).toEqual(['missing-accessible-name'])
    const closed = `<span aria-hidden="true"><span></span></span>${value}`
    expect(picker(`${unlabelled}${control(trigger(closed))}${popover}`)).toEqual([])
    // A closing tag inside a comment or an attribute value closes nothing.
    for (const content of [
      `<span aria-hidden="true"><!-- </span> -->${value}</span>`,
      `<span aria-hidden="true" title="</span>">${value}</span>`,
      `<span aria-hidden="&#116;rue">${value}</span>`
    ])
      expect(picker(`${unlabelled}${control(trigger(content))}${popover}`)).toEqual(['missing-accessible-name'])
    // A date input keeps only a real calendar date from its value attribute; defaultValue isn't one.
    for (const attributes of ['value="2026-99-99"', 'value="2026-02-29"', 'defaultValue="2026-12-14"'])
      expect(picker(`${withAttributes(`placeholder=" " ${attributes}`)}${control(named)}${popover}`)).toEqual([
        'missing-accessible-name'
      ])
    expect(picker(`${withAttributes('placeholder=" " value="2024-02-29"')}${control(named)}${popover}`)).toEqual([])
    // A popover outside the picker doesn't count.
    expect(
      ruleIds(
        `defineLumenElements()\n<lumen-date-picker>${native}${control(named)}</lumen-date-picker>${popover}`,
        'elements'
      )
    ).toEqual(['missing-accessible-name'])
    // The trigger ends at its paired closing tag, so one inside a comment leaves the value inside it.
    expect(picker(`${unlabelled}${control(trigger(`<!-- </button> -->${value}`))}${popover}`)).toEqual([])
    // The enhancer takes the first element carrying each marker, whatever its tag, so a later button or
    // input isn't the one it names or reads.
    const spanTrigger = '<span data-ui-date-picker-trigger></span>'
    const emptyTrigger = '<button type="button" data-ui-date-picker-trigger></button>'
    expect(picker(`${native}${control(`${spanTrigger}${emptyTrigger}`)}${popover}`)).toEqual([
      'missing-accessible-name'
    ])
    expect(picker(`${native}${control(`${named}${spanTrigger}`)}${popover}`)).toEqual([])
    const spanNative = '<span data-ui-date-picker-native aria-label="Appointment"></span>'
    expect(picker(`${spanNative}${native}${control(emptyTrigger)}${popover}`)).toEqual(['missing-accessible-name'])
    // Template content is a separate tree, so the enhancer finds no part inside a template in the
    // picker. A picker inside a template finds its parts once the template is cloned.
    const templated = (part: string) => `<template>${part}</template>`
    expect(picker(`${native}${control(named)}${templated(popover)}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${templated(native)}${control(named)}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${native}${templated(control(''))}${named}${popover}`)).toEqual(['missing-accessible-name'])
    expect(picker(`${unlabelled}${control(trigger(templated(value)))}${popover}`)).toEqual(['missing-accessible-name'])
    expect(
      ruleIds(
        `defineLumenElements()\n${templated(`<lumen-date-picker>${native}${control(named)}${popover}</lumen-date-picker>`)}`,
        'elements'
      )
    ).toEqual([])
  })

  it('stays fast with many unclosed date pickers', () => {
    const trigger = '<button type="button" data-ui-date-picker-trigger></button>'
    const code = `defineLumenElements()\n${'<lumen-date-picker>'.repeat(2000)}${trigger}`
    const started = performance.now()

    expect(ruleIds(code, 'elements')).toEqual(['missing-accessible-name'])
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('stays linear when many open wrappers precede many native tags', () => {
    const elements = 'defineLumenElements()\n'
    const cases = [
      `${elements}${'<lumen-date-picker>'.repeat(5000)}${'<div>'.repeat(20_000)}`,
      `${elements}${'<lumen-date-picker>'.repeat(4000)}${'<input type="date">'.repeat(5000)}`,
      `${elements}<lumen-date-picker>${'<lumen-dialog>'.repeat(4000)}${'<button data-ui-date-picker-trigger>x</button>'.repeat(2000)}`
    ]

    for (const code of cases) {
      const started = performance.now()

      validate(code, 'elements')
      // A quadratic scope search took over 600 ms on the first case; the linear one takes about 50 ms.
      expect(performance.now() - started).toBeLessThan(500)
    }
  })

  it('stays fast with many unclosed wrappers', () => {
    const imports = "import { Table } from '@santi020k/lumen-react'\n"
    const code = `${imports}${'<Table>'.repeat(2000)}<table />`
    const started = performance.now()

    expect(ruleIds(code)).toEqual([])
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('reports missing required props unless props are spread', () => {
    const imports = "---\nimport { Sparkline } from '@santi020k/lumen-astro'\n---\n"

    const report = validate(`${imports}<Sparkline values={[1, 2]} />`, 'astro')

    expect(report.issues.map(issue => issue.ruleId)).toEqual(['missing-required-prop'])
    expect(report.issues[0]?.message).toContain('label')

    expect(ruleIds(`${imports}<Sparkline {...props} />`, 'astro')).toEqual([])
    expect(ruleIds(`${imports}<Sparkline label="Visits" values={[1, 2]} />`, 'astro')).toEqual([])
  })

  it('requires alt text on images', () => {
    expect(ruleIds('<img src="/a.png" />')).toEqual(['missing-alt'])
    expect(ruleIds('<img src="/a.png" alt="" />')).toEqual([])
    expect(ruleIds('import { Image } from \'@santi020k/lumen-react\'\n<Image src="/a.png" />')).toContain('missing-alt')
  })

  it('requires accessible names on icon-only buttons', () => {
    const icon = `${reactButton}import { Icon } from '@santi020k/lumen-react'\n`

    expect(ruleIds(`${icon}<Button size="icon"><Icon name="x" /></Button>`)).toEqual(['missing-accessible-name'])
    expect(ruleIds(`${icon}<Button size="icon" aria-label="Close"><Icon name="x" /></Button>`)).toEqual([])
    expect(ruleIds(`${icon}<Button>{label}</Button>`)).toEqual([])
    expect(ruleIds('<button type="button" aria-label="Close" className="ui-button" />')).toEqual([
      'hand-rolled-component'
    ])
  })

  it('reports palette utilities and raw colors but accepts token values', () => {
    const report = validate(
      [
        "<div className=\"text-gray-500 hover:bg-white/50 bg-[#fff]\" style={{ color: '#ff0000', background: 'hsl(var(--ui-brand))' }}>",
        '  <style>{`.note { border-color: rgb(0 0 0); color: hsl(var(--ui-ink)); }`}</style>',
        '</div>'
      ].join('\n')
    )

    expect(report.issues.map(issue => issue.ruleId)).toEqual([
      'palette-class',
      'palette-class',
      'raw-color',
      'raw-color',
      'raw-color'
    ])
    expect(report.valid).toBe(true)
  })

  it('does not treat anchors or ids as colors', () => {
    expect(ruleIds('<a href="#add" className="text-ink">Add</a>')).toEqual([])
  })

  it('flags adapters for another framework', () => {
    const [issue] = validate("import { Button } from '@santi020k/lumen-astro'").issues

    expect(issue).toMatchObject({ ruleId: 'framework-package-mismatch', severity: 'error' })
    expect(issue?.suggestion).toContain('@santi020k/lumen-react')
  })

  it('does not run the retired overlay surface="glass" check', () => {
    expect(
      ruleIds('import { Dialog } from \'@santi020k/lumen-react\'\n<Dialog surface="glass">Body</Dialog>')
    ).not.toContain('removed-api')
  })

  it('suggests Lumen equivalents for native controls', () => {
    const report = validate(
      '<select name="plan"><option>A</option></select>\n<input type="checkbox" />\n<input type="button" value="Retry" />\n<input type="color" />\n<input type="date" />\n<input type="hidden" />'
    )

    expect(report.issues.map(issue => [issue.ruleId, issue.component])).toEqual([
      ['native-element', 'Select'],
      ['native-element', 'Checkbox'],
      ['native-element', 'Button'],
      ['native-element', 'ColorPicker'],
      ['native-element', 'DatePicker']
    ])
  })

  it('notes missing Astro runtime and Elements registration', () => {
    const astro = "---\nimport { Dialog } from '@santi020k/lumen-astro'\n---\n<Dialog>Body</Dialog>"

    expect(ruleIds(astro, 'astro')).toEqual(['astro-runtime'])
    expect(ruleIds(`${astro}\n<UIPrimitives />`, 'astro')).toEqual([])

    expect(ruleIds('<lumen-button variant="ghost">Save</lumen-button>', 'elements')).toEqual(['elements-registration'])
    expect(ruleIds('defineLumenElements()\n<lumen-button variant="ghost">Save</lumen-button>', 'elements')).toEqual([])
    expect(ruleIds('defineLumenElements()\n<lumen-button variant="loud">Save</lumen-button>', 'elements')).toEqual([
      'invalid-prop-value'
    ])
    expect(ruleIds('defineLumenElements()\n<lumen-gizmo />', 'elements')).toEqual(['unknown-component'])
  })

  it('does not parse TypeScript generics or comparisons as markup', () => {
    expect(ruleIds(`${reactButton}const ref = useRef<Button>(null)\nconst ok = a<b && c > d`)).toEqual([])
  })

  it('caps the number of reported issues', () => {
    const report = validate('<img src="/a.png" />\n'.repeat(300))

    expect(report.issues).toHaveLength(200)
    expect(report.truncated).toBe(true)
    expect(report.summary.errors).toBe(300)
  })

  it('stays invalid when the only error comes after the issue limit', () => {
    const warnings = "<div style={{ color: '#ff0000' }} />\n".repeat(250)
    const report = validate(`${warnings}<img src="/a.png" />`)

    expect(report.issues).toHaveLength(200)
    expect(report.summary).toEqual({ errors: 1, infos: 0, warnings: 250 })
    expect(report.valid).toBe(false)
  })

  it('stays linear on adversarial input', () => {
    const inputs = [
      '<a '.repeat(60_000),
      'import '.repeat(25_000),
      '{'.repeat(180_000),
      '<div class="'.repeat(15_000),
      '#'.repeat(180_000),
      `<Button>${'<'.repeat(150_000)}`,
      'rgb('.repeat(45_000),
      '<a {{'.repeat(45_000),
      '<button>'.repeat(24_000),
      `import { ${'A, '.repeat(60_000)}`
    ]

    for (const code of inputs) {
      const started = performance.now()

      validate(code)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })

  it('stays linear on nested expressions that never form a tag and on unterminated module specifiers', () => {
    const inputs: [string, LumenFramework][] = [
      [`${'<a {'.repeat(39_999)}${'}'.repeat(39_999)}<b`, 'astro'],
      [`${"<a {'x' ".repeat(20_000)}${'}'.repeat(20_000)}<b`, 'astro'],
      [`${`<a {\`\${`.repeat(19_999)}${'}`}'.repeat(19_999)}<b`, 'react'],
      [`${'<a{x}b=-'.repeat(24_000)} <`, 'react'],
      ["import \\' ".repeat(20_000), 'react']
    ]

    for (const [code, framework] of inputs) {
      const started = performance.now()

      validate(code, framework)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })

  it('returns readable text with a scope disclaimer', () => {
    const result = validateCode({ code: '<img src="/a.png" />', framework: 'react' })

    expect(result.text).toContain('1 errors')
    expect(result.text).toContain('1:1 error missing-alt')
    expect(result.text).toContain('do not prove rendered accessibility')
  })
})

describe('Lumen 7 removed imports', () => {
  it('checks every removed export in the current release against the Lumen 7 contract', () => {
    const data = loadLumenData()

    expect(data.migrationV7.removedExports).toEqual(data.releaseManifest.migration.removedExports)
    for (const key of data.migrationV7.removedExports) {
      const [source, name] = key.split('#')
      if (!source || !name) throw new Error(`Invalid removal key ${key}`)

      const framework = source === '@santi020k/lumen-elements' ? 'elements' : 'react'
      const report = validate(`import { ${name} as OldName } from '${source}'`, framework)

      expect(report.issues).toMatchObject([
        {
          message: `${name} was removed from ${source} in Lumen 7.`,
          ruleId: 'removed-api',
          severity: 'error'
        }
      ])
      expect(report.issues[0]?.suggestion).toContain('@santi020k/lumen')
    }
  })

  it('includes the doctor advice for type-only and /define imports and distinguishes runtime loaders', () => {
    const report = validate(
      [
        "import { type LumenPhoneCountry, getLumenIcon } from '@santi020k/lumen-core'",
        "import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone'",
        "import { LumenPhoneInputElement, LumenBarChartElement } from '@santi020k/lumen-elements/define'",
        "import type { LumenIconName, LumenPhoneInputProps } from '@santi020k/lumen-react-native'",
        "import { resolveLumenPhoneNumber } from '@santi020k/lumen-react-native'",
        "import { migrateLumenVersion } from '@santi020k/lumen'"
      ].join('\n'),
      'elements'
    )

    expect(report.issues.map(issue => issue.suggestion)).toEqual([
      expect.stringContaining('moved-phone-export'),
      expect.stringContaining('@santi020k/lumen-core/icon-loader'),
      expect.stringContaining('loadLumenPhoneFlagSource'),
      expect.stringMatching(/lumen-elements\/phone.*defineLumenPhoneElements/u),
      expect.stringMatching(/lumen-elements\/charts.*defineLumenChartElements/u),
      expect.stringContaining('lumen codemod react-native-icons --dry-run'),
      expect.stringContaining('@santi020k/lumen-react-native/phone'),
      expect.stringContaining('@santi020k/lumen-core/phone'),
      expect.stringContaining('npx @santi020k/lumen@6 migrate v5')
    ])
  })

  it('accepts the new subpaths and unrelated exports with the same names', () => {
    const code = [
      "import { getLumenIcon } from '@santi020k/lumen-core/icons'",
      "import { loadLumenIcon } from '@santi020k/lumen-core/icon-loader'",
      "import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flag-sources'",
      "import { loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'",
      "import { type LumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'",
      "import { LumenPhoneInputElement } from '@santi020k/lumen-elements/phone'",
      "import { LumenBarChartElement } from '@santi020k/lumen-elements/charts'",
      "import type { LumenIconName } from '@santi020k/lumen-react-native/icons'",
      "import type { LumenPhoneInputProps } from '@santi020k/lumen-react-native/phone'",
      "import { migrateLumenVersion } from './local-migration'"
    ].join('\n')

    expect(ruleIds(code, 'elements')).toEqual([])
  })
})

describe('Lumen 6 removals and icon names', () => {
  const reactIcon = "import { Icon } from '@santi020k/lumen-react'\n"
  const astroIcon = "---\nimport { Icon } from '@santi020k/lumen-astro'\n---\n"
  const elements = 'defineLumenElements()\n'

  it('reports removed icon names with the canonical replacement in every framework', () => {
    const cases = [
      { code: `${reactIcon}<Icon name="trash-2" />`, column: 7, framework: 'react', line: 2 },
      { code: `${reactIcon}<Icon name={'trash-2'} />`, column: 7, framework: 'react', line: 2 },
      { code: `${astroIcon}<Icon name="trash-2" />`, column: 7, framework: 'astro', line: 4 },
      { code: `${elements}<lumen-icon name="trash-2"></lumen-icon>`, column: 13, framework: 'elements', line: 2 }
    ] as const

    for (const { code, column, framework, line } of cases) {
      const report = validate(code, framework)

      expect(report.issues).toEqual([
        expect.objectContaining({
          column,
          component: 'Icon',
          line,
          ruleId: 'removed-api',
          severity: 'error',
          suggestion: 'Use name="trash".'
        })
      ])
      expect(report.valid).toBe(false)
    }

    expect(validate(`${reactIcon}<Icon name="brand:x" />`).issues[0]?.suggestion).toBe('Use name="brand:x-twitter".')
    expect(validate(`${reactIcon}<Icon name="TriangleAlert" />`).issues[0]?.suggestion).toBe(
      'Use name="triangle-exclamation-point".'
    )
    expect(validate(`${reactIcon}<Icon name="Trash2" />`).issues[0]).toMatchObject({
      ruleId: 'removed-api',
      suggestion: 'Use name="trash".'
    })
  })

  it('reports unknown icon names with nearest canonical names', () => {
    const [typo] = validate(`${reactIcon}<Icon name="serach" />`).issues

    expect(typo).toMatchObject({ column: 7, component: 'Icon', line: 2, ruleId: 'unknown-icon', severity: 'error' })
    expect(typo?.suggestion).toContain('name="search"')
    expect(typo?.suggestion).toContain('lumen_search_icons')

    expect(ruleIds(`${astroIcon}<Icon name="nope-nope" />`, 'astro')).toEqual(['unknown-icon'])
    expect(validate(`${elements}<lumen-icon name="nope-nope"></lumen-icon>`, 'elements').issues[0]).toMatchObject({
      column: 13,
      line: 2,
      ruleId: 'unknown-icon',
      severity: 'error'
    })

    const brand = validate(`${reactIcon}<Icon name="brand:githb" />`)

    expect(brand.issues[0]).toMatchObject({ ruleId: 'unknown-icon', severity: 'warning' })
    expect(brand.issues[0]?.suggestion).toContain('name="brand:github"')
    expect(brand.valid).toBe(true)
  })

  it('accepts canonical, dynamic and custom-pack icon names', () => {
    expect(
      ruleIds(
        [
          reactIcon,
          '<Icon name={iconName} />',
          `<Icon name={\`arrow-\${direction}\`} />`,
          '<Icon name="trash" />',
          '<Icon name="ArrowDown" />',
          '<Icon name="arrow-down01" />',
          '<Icon name="brand:github" />',
          '<Icon name="my-pack:thing" />',
          '<Icon name="x" />',
          '<Icon name="" />'
        ].join('\n')
      )
    ).toEqual([])
    expect(ruleIds(`${elements}<lumen-icon name="triangle-exclamation-point"></lumen-icon>`, 'elements')).toEqual([])
    expect(ruleIds('import { Icon } from \'./icon\'\n<Icon name="trash-2" />')).toEqual([])
  })

  it('reports removed names in icon attributes of other Lumen components', () => {
    const sidebar = "import { Accordion, SidebarItem } from '@santi020k/lumen-react'\n"

    expect(validate(`${sidebar}<SidebarItem href="/" label="Home" icon="trash-2" />`).issues).toContainEqual(
      expect.objectContaining({ component: 'SidebarItem', ruleId: 'removed-api', suggestion: 'Use icon="trash".' })
    )

    const accordion = ruleIds(`${sidebar}<Accordion icon="plus" />`)

    expect(accordion).not.toContain('removed-api')
    expect(accordion).not.toContain('unknown-icon')
  })

  it('reports the removed Card glass variant without a duplicate prop-value error', () => {
    const card = "import { Card, Stat } from '@santi020k/lumen-react'\n"

    expect(validate(`${card}<Card variant="glass">Body</Card>`).issues).toEqual([
      expect.objectContaining({
        column: 7,
        component: 'Card',
        line: 2,
        ruleId: 'removed-api',
        severity: 'error',
        suggestion: 'Use the glass prop instead: glass, glass="subtle" or glass="strong".'
      })
    ])
    expect(ruleIds(`${card}<Card variant={'glass'}>Body</Card>`)).toEqual(['removed-api'])
    expect(
      ruleIds('---\nimport { Card } from \'@santi020k/lumen-astro\'\n---\n<Card variant="glass">Body</Card>', 'astro')
    ).toEqual(['removed-api'])
    expect(ruleIds(`${elements}<lumen-card variant="glass">Body</lumen-card>`, 'elements')).toEqual(['removed-api'])
    expect(ruleIds(`${card}<Card glass="subtle" variant="muted">Body</Card>`)).toEqual([])
    expect(ruleIds(`${card}<Stat variant="glass" label="Visits" value="12" />`)).not.toContain('removed-api')
  })

  it('reports the removed PhoneInput countries prop', () => {
    const phone = "import { PhoneInput, WorldMap } from '@santi020k/lumen-react'\n"

    expect(validate(`${phone}<PhoneInput countries={['US']} />`).issues).toContainEqual(
      expect.objectContaining({
        column: 13,
        component: 'PhoneInput',
        line: 2,
        ruleId: 'removed-api',
        suggestion: 'Pass countryOptions with LumenPhoneCountry entries instead.'
      })
    )
    expect(ruleIds(`${elements}<lumen-phone-input countries="US"></lumen-phone-input>`, 'elements')).toEqual([
      'removed-api'
    ])
    expect(ruleIds(`${phone}<PhoneInput countryOptions={options} />`)).not.toContain('removed-api')
    expect(ruleIds(`${phone}<WorldMap countries={geometry} />`)).not.toContain('removed-api')
  })

  it('reports imports of removed exports with their replacements', () => {
    const report = validate(
      [
        "import { lumenColors, resolveLumenDateLocale } from '@santi020k/lumen-core'",
        "import type { lumenChart as chart } from '@santi020k/lumen-core/tokens'",
        "import { migrateLumenV2, formatLumenV2Migration } from '@santi020k/lumen'",
        "import { Trash2, Search } from '@santi020k/lumen-react/icons'",
        "import { exportThemeFigmaVariables } from '@santi020k/lumen-core/figma'"
      ].join('\n')
    )

    expect(report.issues.map(issue => [issue.line, issue.column, issue.ruleId, issue.severity])).toEqual([
      [1, 10, 'removed-api', 'error'],
      [1, 23, 'removed-api', 'error'],
      [2, 15, 'removed-api', 'error'],
      [3, 10, 'removed-api', 'error'],
      [3, 26, 'removed-api', 'error'],
      [4, 10, 'removed-api', 'error'],
      [5, 10, 'removed-api', 'error']
    ])
    expect(report.issues.map(issue => issue.suggestion)).toEqual([
      'Import lumenCssColorTokens from @santi020k/lumen-core and use lumenCssColorTokens.light instead.',
      'Import resolveLumenLocale from @santi020k/lumen-core instead.',
      'Import lumenChartCssColorTokens from @santi020k/lumen-core/tokens and use lumenChartCssColorTokens.light instead.',
      expect.stringContaining('npx @santi020k/lumen@5 migrate v2'),
      expect.stringContaining('lumen audit-consumer . --version 6.0.0'),
      'Import Trash from @santi020k/lumen-react/icons instead.',
      expect.stringContaining('Import exportLumenThemePackFigma from @santi020k/lumen-core instead.')
    ])
  })

  it('reads removed imports around comments inside the braces', () => {
    const report = validate(
      [
        "import { /* tokens */ lumenColors } from '@santi020k/lumen-core'",
        'import {',
        '  lumenChart, // legacy chart colors',
        '  /* lumenDarkColors, */ lumenDarkColors',
        "} from '@santi020k/lumen-core'",
        "import { lumenCssColorTokens /* lumenColors, lumenChart */ } from '@santi020k/lumen-core'"
      ].join('\n')
    )

    expect(report.issues.map(issue => [issue.line, issue.column, issue.ruleId])).toEqual([
      [1, 23, 'removed-api'],
      [3, 3, 'removed-api'],
      [4, 26, 'removed-api']
    ])
  })

  it('flags every removed export the Lumen 6 contract lists and nothing else', () => {
    const data = loadLumenData()
    const removed = data.removalsV6.exports

    expect(removed.map(entry => `${entry.module}#${entry.name}`)).toEqual(data.migrationV6.removedExports)

    for (const { module, name } of removed) {
      expect(ruleIds(`import { ${name} } from '${module}'`)).toEqual(['removed-api'])
    }

    expect(
      ruleIds(
        [
          "import { lumenCssColorTokens, lumenLocales, type LumenLocale } from '@santi020k/lumen-core'",
          "import { lumenColors } from './colors'",
          "import { Search, Trash } from '@santi020k/lumen-react/icons'",
          "import { Trash2 } from 'lucide-react'"
        ].join('\n')
      )
    ).toEqual([])
  })

  it('stays linear on adversarial icon names, import clauses and removed props', () => {
    const inputs: { code: string; framework: LumenFramework }[] = [
      { code: `${reactIcon}<Icon name="${'a'.repeat(150_000)}" />`, framework: 'react' },
      {
        code: `${reactIcon}${Array.from({ length: 6_000 }, (_, index) => `<Icon name="zq${index}" />`).join('\n')}`,
        framework: 'react'
      },
      { code: `${reactIcon}${'<Icon name="trash-2" />'.repeat(8_000)}`, framework: 'react' },
      { code: `import {${' type'.repeat(380)} } from '@santi020k/lumen-core'\n`.repeat(80), framework: 'react' },
      {
        code: `import { ${'lumenColors,'.repeat(150)} } from '@santi020k/lumen-core'\n`.repeat(100),
        framework: 'react'
      },
      { code: '<lumen-icon name="'.repeat(10_000), framework: 'elements' },
      { code: '<lumen-card variant="glass">'.repeat(7_000), framework: 'elements' }
    ]

    for (const { code, framework } of inputs) {
      const started = performance.now()

      validate(code, framework)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })
})

describe('label-content-mismatch', () => {
  const labelIssues = (code: string, framework: LumenFramework = 'react') =>
    validate(code, framework).issues.filter(issue => issue.ruleId === 'label-content-mismatch')

  it('flags a link whose aria-label drops its visible text, aria-hidden text included', () => {
    const issues = labelIssues(
      [
        '<a href="#/dashboard" className="brand" aria-label="Fieldnote, go to dashboard">',
        '  <span aria-hidden="true">F</span>',
        '  <span>Fieldnote</span>',
        '</a>'
      ].join('\n')
    )

    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ column: 41, line: 1, severity: 'warning' })
    expect(issues[0]?.message).toContain('doesn\'t contain its visible text "F Fieldnote"')
    expect(issues[0]?.message).toContain('label-content-name-mismatch')
    expect(issues[0]?.suggestion).toBe(
      'Remove the aria-label so the visible text names it, or start the label with "F Fieldnote".'
    )
  })

  it('ignores text that is never rendered, such as SVG titles and inline styles', () => {
    expect(
      labelIssues(
        '<button aria-label="Open navigation"><svg aria-hidden="true"><title>Menu</title><desc>Three lines</desc><path d="M0 0" /></svg></button>'
      )
    ).toEqual([])
    expect(labelIssues('<button aria-label="Theme"><style>.a{}</style>Theme</button>', 'astro')).toEqual([])
    expect(labelIssues('<button aria-label="Open"><svg><title>Menu</title></svg>Close</button>')).toHaveLength(1)
  })

  it('accepts labels that start with the visible text and notes when they only contain it', () => {
    expect(labelIssues('<a href="/" aria-label="Fieldnote home">Fieldnote</a>')).toEqual([])
    expect(labelIssues('<a href="/" aria-label="fieldnote">Fieldnote!</a>')).toEqual([])
    expect(labelIssues('<button aria-label="Save draft">{\'Save\'}</button>')).toEqual([])

    const [issue] = labelIssues('<a href="/" aria-label="Back to top">Top</a>')

    expect(issue).toMatchObject({ column: 13, line: 1, severity: 'info' })
    expect(issue?.message).toBe('<a> aria-label="Back to top" doesn\'t start with its visible text "Top".')
  })

  it('checks Lumen components, name-from-content roles and JSX passed as props', () => {
    expect(labelIssues(`${reactButton}<Button aria-label="Close dialog">Cancel</Button>`)).toMatchObject([
      { component: 'Button', line: 2 }
    ])
    expect(labelIssues('<div role="button" tabIndex={0} aria-label="Go">Start now</div>')).toHaveLength(1)
    expect(labelIssues('<button aria-label="Submit">{\'Save\'}</button>')).toHaveLength(1)
    expect(
      labelIssues(
        "import { AppHeader, Button } from '@santi020k/lumen-react'\n" +
          '<AppHeader actions={<Button aria-label="Invite people">Add</Button>} />'
      )
    ).toMatchObject([{ column: 29, component: 'Button', line: 2 }])
    expect(
      labelIssues('defineLumenElements()\n<lumen-button aria-label="Close dialog">Cancel</lumen-button>', 'elements')
    ).toMatchObject([{ component: 'Button', line: 2 }])
    expect(
      labelIssues(
        '---\nimport { Button } from \'@santi020k/lumen-astro\'\n---\n<Button aria-label="Close dialog">Cancel</Button>',
        'astro'
      )
    ).toMatchObject([{ line: 4 }])
  })

  it('skips names that do not come from content and text it cannot read', () => {
    const vhImport = "import { VisuallyHidden } from '@santi020k/lumen-react'\n"

    const skipped = [
      '<section aria-label="Stats">Weekly totals</section>',
      '<nav aria-label="Primary"><a href="/">Home</a></nav>',
      '<button aria-label="Open">{count}</button>',
      '<button aria-label={label}>Start</button>',
      '<button aria-label="Go" aria-labelledby="start-title">Start</button>',
      '<button {...triggerProps} aria-label="Go">Start</button>',
      '<button aria-label="Close">×</button>',
      '<button aria-label="Close">X</button>',
      `${vhImport}<button aria-label="Delete project"><VisuallyHidden>Delete</VisuallyHidden></button>`,
      '<button aria-label="Delete project"><span className="sr-only">Delete</span></button>',
      `${reactButton}<Button size="icon" aria-label="Close"><Icon name="x" /></Button>`
    ]

    expect(skipped.filter(code => labelIssues(code).length > 0)).toEqual([])
  })

  it('stays linear on adversarial labels and nesting', () => {
    const inputs = [
      '<button aria-label="a">'.repeat(20_000),
      `<a aria-label="x">${'<span>'.repeat(50_000)}`,
      `<a aria-label="x">${'<span hidden>'.repeat(50_000)}y`,
      `<button aria-label="zz">${'b '.repeat(100_000)}</button>`,
      '<a b={<i c={'.repeat(30_000),
      '<a b={<i c={x<1}>} />'.repeat(20_000)
    ]

    for (const code of inputs) {
      const started = performance.now()

      validate(code)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })
})

describe('markup and text scanning', () => {
  it('finds JSX passed in attribute expressions in source order, three levels deep', () => {
    expect(
      scanMarkup(
        '<AppHeader leading={<Button size="icon"><Icon /></Button>} actions={<Badge>New</Badge>}>\n  <Card />\n</AppHeader>'
      ).tags.map(tag => tag.name)
    ).toEqual(['AppHeader', 'Button', 'Icon', 'Badge', 'Card'])
    expect(scanMarkup('<a b={<i c={<i d={<i e={<b />}>}>}>} />').tags.map(tag => tag.name)).toEqual([
      'a',
      'i',
      'i',
      'i'
    ])
    expect(
      scanMarkup('<a b={x<1} c={y < 2} d={items.map(item => <li key={item}>{item}</li>)}>').tags.map(tag => tag.name)
    ).toEqual(['a', 'li'])
  })

  it('keeps nested scans inside their attribute expression', () => {
    expect(scanMarkup('<Table rows={items.filter(i => i.size <limit)} />').tags.map(tag => tag.name)).toEqual(['Table'])

    const nested = scanMarkup('<Card slot={<style>.a{}</style>} /><Button />')

    expect(nested.tags.map(tag => tag.name)).toEqual(['Card', 'style', 'Button'])
    expect(nested.styleBlocks).toEqual([{ start: 19, text: '.a{}' }])
    expect(nested.closingTags).toEqual([{ name: 'style', start: 23 }])

    // Comments, attribute values and raw-text bodies hold no closing tags.
    const closings = scanMarkup('<a title="</b>"><!-- </c> --><style></d></style></a>').closingTags

    expect(closings.map(tag => tag.name)).toEqual(['style', 'a'])
  })

  it('stays linear on unterminated tags inside attribute expressions', () => {
    const started = performance.now()
    const unterminated = scanMarkup(`<A ${'x={<B} '.repeat(25_000)}>`)

    expect(unterminated.tags.map(tag => tag.name)).toEqual(['A'])
    expect(scanMarkup('<A x={<style>} />'.repeat(20_000)).tags).toHaveLength(40_000)
    expect(scanMarkup('<A x={<script>} />'.repeat(20_000)).tags).toHaveLength(40_000)
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('reads character references in date picker attributes in linear time', () => {
    const picker = (placeholder: string) =>
      ruleIds(
        `defineLumenElements()\n<lumen-date-picker><input type="date" data-ui-date-picker-native placeholder="${placeholder}"><div data-ui-date-picker-control hidden><button type="button" data-ui-date-picker-trigger><span data-ui-date-picker-value></span></button></div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>`,
        'elements'
      )
    const started = performance.now()

    expect(picker('&'.repeat(200_000))).toEqual([])
    expect(picker('&#'.repeat(100_000))).toEqual([])
    expect(picker(`&${'x'.repeat(200_000)};`)).toEqual([])
    expect(picker('&#32;'.repeat(40_000))).toEqual(['missing-accessible-name'])
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('reads nested labels once', () => {
    const picker = (labels: string) =>
      ruleIds(
        `defineLumenElements()\n${labels}<lumen-date-picker><input type="date" id="when" data-ui-date-picker-native><div data-ui-date-picker-control hidden><button type="button" data-ui-date-picker-trigger></button></div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>`,
        'elements'
      )
    const started = performance.now()

    // Every native label is reported, so the issue limit ends both lists; only the time matters here.
    expect(picker(`${'<label>'.repeat(10_000)}x${'</label>'.repeat(10_000)}`)).toHaveLength(200)
    expect(picker(`${'<label for="when">'.repeat(6_000)}x${'</label>'.repeat(6_000)}`)).toHaveLength(200)
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('decodes each text run as written', () => {
    const named = (content: string) =>
      ruleIds(
        `defineLumenElements()\n<lumen-button><button type="button">${content}</button></lumen-button>`,
        'elements'
      )

    // Text reads numeric references without a semicolon, and a legacy &nbsp even before a letter.
    expect(named('&#32&thinsp;')).toContain('missing-accessible-name')
    expect(named('&nbspx')).not.toContain('missing-accessible-name')
    expect(named('&ThinSpace;&#x2009')).toContain('missing-accessible-name')
    // Removing whitespace or a tag between the parts of a reference doesn't make one.
    expect(named('& #32;')).not.toContain('missing-accessible-name')
    expect(named('&<b></b>#32;')).not.toContain('missing-accessible-name')
    expect(named('&#32;<b>&nbsp;</b>')).toContain('missing-accessible-name')
  })

  it('finds the elements around a date picker value however the nesting breaks', () => {
    const trigger = (content: string) =>
      ruleIds(
        `defineLumenElements()\n<lumen-date-picker><input type="date" data-ui-date-picker-native><div data-ui-date-picker-control hidden><button type="button" data-ui-date-picker-trigger>${content}<span data-ui-date-picker-value></span></button></div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>`,
        'elements'
      )
    // Unmatched closing tags leave every open element in place, so only a hidden one hides the value.
    expect(trigger(`${'<span>'.repeat(150)}${'</b>'.repeat(150)}`)).toEqual([])
    // A closing tag that ends the control around the trigger ends the trigger too, so the value is
    // outside it and names nothing.
    expect(trigger(`${'<span>'.repeat(150)}</div>`)).toEqual(['missing-accessible-name'])
    expect(trigger('<span></span>')).toEqual([])
    expect(trigger(`<span aria-hidden="true">${'<i>'.repeat(200)}${'</b>'.repeat(200)}`)).toEqual([
      'missing-accessible-name'
    ])
  })

  it('stays linear on many textareas without end tags', () => {
    // Each textarea that finds no end tag would otherwise search the rest of the input again.
    const code = '<textarea></x>'.repeat(20_000)
    const started = performance.now()

    expect(scanMarkup(code).tags).toHaveLength(20_000)
    expect(performance.now() - started).toBeLessThan(1500)
  })

  it('reads a native textarea body as text up to its real end tag', () => {
    const names = (code: string) => scanMarkup(code).tags.map(tag => tag.name)

    // HTML end tags ignore case, and a longer name such as textareax doesn't end the textarea.
    expect(names('<TEXTAREA>x</textarea><button></button>')).toEqual(['TEXTAREA', 'button'])
    expect(names('<textarea></textareax><b></b></TEXTAREA ><i></i>')).toEqual(['textarea', 'i'])
    // A closing tag inside the textarea's text, even after one that shares its prefix, closes nothing.
    const closing = (code: string) => scanMarkup(code).closingTags.map(tag => tag.name)
    expect(closing('<textarea></textarea-other></lumen-date-picker></textarea>')).toEqual(['textarea'])
    expect(
      ruleIds(
        'defineLumenElements()\n<lumen-date-picker><textarea aria-label="Notes"></textarea-other></lumen-date-picker></textarea><input type="date" data-ui-date-picker-native aria-label="When"><div data-ui-date-picker-control hidden><button type="button" data-ui-date-picker-trigger></button></div><div data-ui-date-picker-popover hidden></div></lumen-date-picker>',
        'elements'
      )
    ).toEqual(['native-element'])
    // Without an end tag, the rest is still read as markup; a Textarea component holds markup.
    expect(names('<textarea><button></button>')).toEqual(['textarea', 'button'])
    expect(names('<Textarea><b></b></Textarea>')).toEqual(['Textarea', 'b'])
    expect(
      ruleIds(
        'defineLumenElements()\n<TEXTAREA aria-label="Notes">x</textarea><button type="button"></button>',
        'elements'
      )
    ).toContain('missing-accessible-name')
  })

  it('still finds tags inside text that turned out not to start a tag', () => {
    const loop = 'for (let i = 0; i <count; i++) {\n  rows.push(<Row key={i} />)\n}\nreturn <Table>{rows}</Table>'

    expect(scanMarkup(loop).tags.map(tag => tag.name)).toEqual(['Row', 'Table'])
  })

  it('stays linear on nested expressions and attribute values that never form a tag', () => {
    const started = performance.now()

    expect(scanMarkup(`${'<a {'.repeat(50_000)}${'}'.repeat(50_000)}<b`).tags).toEqual([])
    expect(scanMarkup(`${'<a{x}b=-'.repeat(25_000)} <Button>`).tags.map(tag => tag.name)).toEqual(['Button'])
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('reads a module specifier only up to the end of its line', () => {
    const code =
      "it('handles import', () => {\n  expect(x).toBe('y')\n})\nimport { Button } from '@santi020k/lumen-react'\n"

    expect(scanImports(code).sources.map(entry => entry.source)).toEqual(['@santi020k/lumen-react'])
    expect(scanImports("import { Button } from '@santi020k/lumen-react").sources).toEqual([])
  })

  it('stays linear on repeated unterminated module specifiers', () => {
    const started = performance.now()

    expect(scanImports("import \\' ".repeat(20_000)).sources).toEqual([])
    expect(scanImports(`import from '${'\\'.repeat(150_000)}`).sources).toEqual([])
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('stays linear on closing tags that match nothing open', () => {
    const started = performance.now()

    staticTextContent(`${'<span>'.repeat(30_000)}${'</b>'.repeat(40_000)}`)
    expect(performance.now() - started).toBeLessThan(1_500)
  })

  it('reads static visible text, keeping aria-hidden text and dropping hidden text', () => {
    const text = (markup: string): string | null => {
      const value = staticTextContent(markup)

      return value === null ? null : normalizedName(value)
    }

    expect(text('<span aria-hidden="true">F</span>\n  <span>Fieldnote</span>')).toBe('f fieldnote')
    expect(text('Edit<VisuallyHidden> project</VisuallyHidden>')).toBe('edit')
    expect(text('<span className="sr-only">Delete</span>Remove')).toBe('remove')
    expect(text('<span hidden>No</span>Yes')).toBe('yes')
    expect(text("{'Save'} draft")).toBe('save draft')
    expect(text('{/* note */}Save')).toBe('save')
    expect(text('Save&nbsp;draft')).toBe('save draft')
    expect(text('<>Note</><!-- c -->book')).toBe('notebook')
    expect(text('{count} items')).toBeNull()
  })

  it('stays linear on adversarial markup', () => {
    const inputs = [
      '<span hidden>'.repeat(60_000),
      '{'.repeat(100_000),
      '<b>{"a"}</b>'.repeat(30_000),
      '</'.repeat(100_000),
      '&'.repeat(100_000)
    ]

    for (const markup of inputs) {
      const started = performance.now()

      staticTextContent(markup)
      scanMarkup(markup)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })
})

describe('new-variant', () => {
  const project = (components: LumenProjectComponents, truncated = false): LumenProjectUsage => ({
    components,
    excludedFiles: ['src/pages/New.tsx'],
    root: '/work/app',
    truncated
  })

  const app = project({
    Badge: { count: 2, files: ['src/pages/Dashboard.tsx'], props: { variant: { '{statusVariant(status)}': 2 } } },
    Button: {
      count: 7,
      files: ['src/App.tsx', 'src/pages/Projects.tsx'],
      props: { size: { icon: 2 }, variant: { destructive: 1, ghost: 2, outline: 1 } }
    },
    Card: { count: 5, files: ['src/pages/Dashboard.tsx'] }
  })

  const imports = "import { Alert, Badge, Button, Card } from '@santi020k/lumen-react'\n"

  const compare = (code: string, usage: LumenProjectUsage = app, framework: LumenFramework = 'react') =>
    validateCode({ code, framework, project: usage }).data

  const variantIssues = (code: string, usage: LumenProjectUsage = app, framework: LumenFramework = 'react') =>
    compare(code, usage, framework).issues.filter(issue => issue.ruleId === 'new-variant')

  it('reports a value the project never uses with the values it does use', () => {
    const report = compare(`${imports}<Button variant="secondary">Save</Button>`)
    const issues = report.issues.filter(issue => issue.ruleId === 'new-variant')

    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ column: 9, component: 'Button', line: 2, severity: 'info' })
    expect(issues[0]?.message).toBe(
      'Button variant="secondary" isn\'t used anywhere in the project; its 7 Button tags use variant ' +
        '"destructive" (1), "ghost" (2), "outline" (1) and leave it unset on 3.'
    )
    expect(issues[0]?.suggestion).toBe(
      'Use variant="destructive" or variant="ghost" or variant="outline", or leave variant unset, ' +
        'where the meaning matches an existing page; keep "secondary" only for a new meaning.'
    )
    expect(report.valid).toBe(true)
    expect(report.project).toEqual({
      components: 3,
      excludedFiles: ['src/pages/New.tsx'],
      root: '/work/app',
      truncated: false
    })
  })

  it('reports a prop the project never sets as new', () => {
    expect(variantIssues(`${imports}<Card density="compact">Body</Card>`)).toMatchObject([
      {
        message: 'Card density="compact" is new: the project\'s 5 Card tags never set density.',
        suggestion: 'Leave density unset to match the project, unless "compact" marks a new meaning.'
      }
    ])
  })

  it('compares every recorded variant while keeping long lists out of the finding', () => {
    const counts = Object.fromEntries(Array.from({ length: 1000 }, (_, index) => [`value-${index}`, 1]))
    const usage = project({ Button: { count: 1001, files: ['App.tsx'], props: { variant: { ...counts, ghost: 1 } } } })
    const [issue] = variantIssues(`${imports}<Button variant="outline">Save</Button>`, usage)

    expect(issue?.message).toContain('plus 996 other values')
    expect(issue?.message).not.toContain('unset')
    expect(issue?.suggestion).not.toContain('value-999')
    expect(variantIssues(`${imports}<Button variant="ghost">Save</Button>`, usage)).toEqual([])
  })

  it('accepts used values and leaves dynamic props and unused components alone', () => {
    expect(
      variantIssues(`${imports}<Button variant="ghost" size="icon" aria-label="Menu"><Icon name="menu" /></Button>`)
    ).toEqual([])
    expect(variantIssues(`${imports}<Badge variant="success">Done</Badge>`)).toEqual([])
    expect(variantIssues(`${imports}<Alert variant="warning">Heads up</Alert>`)).toEqual([])
    expect(variantIssues(`${imports}<Button variant={tone}>Save</Button>`)).toEqual([])
    expect(validate(`${imports}<Button variant="secondary">Save</Button>`).issues).toEqual([])
    expect(validate(`${imports}<Button variant="secondary">Save</Button>`).project).toBeUndefined()
  })

  it('notes a partial scan and keys custom elements and Astro imports like the project scanner', () => {
    const partial = variantIssues(`${imports}<Button variant="link">Docs</Button>`, project(app.components, true))

    expect(partial).toHaveLength(1)
    expect(partial[0]?.message).toContain('The project scan stopped early, so a file it skipped may use it.')
    expect(
      variantIssues(
        'defineLumenElements()\n<lumen-button variant="outline">Save</lumen-button>',
        project({ 'lumen-button': { count: 1, files: ['index.html'], props: { variant: { ghost: 1 } } } }),
        'elements'
      )
    ).toMatchObject([
      {
        component: 'lumen-button',
        line: 2,
        message:
          'lumen-button variant="outline" isn\'t used anywhere in the project; its 1 lumen-button tag uses variant "ghost" (1).'
      }
    ])
    expect(
      variantIssues(
        '---\nimport Button from \'@santi020k/lumen-astro/components/Button.astro\'\n---\n<Button variant="link">Docs</Button>',
        project({ Button: { count: 1, files: ['src/pages/index.astro'], props: { variant: { ghost: 1 } } } }),
        'astro'
      )
    ).toMatchObject([{ component: 'Button', line: 4 }])
  })
})

describe('design composition rules', () => {
  const react = (names: string) => `import { ${names} } from '@santi020k/lumen-react'\n`
  const astro = (names: string) => `---\nimport { ${names} } from '@santi020k/lumen-astro'\n---\n`

  const issuesFor = (rule: ValidationRuleId, code: string, framework: LumenFramework = 'react') =>
    validate(code, framework).issues.filter(issue => issue.ruleId === rule)

  const fields = (count: number) =>
    Array.from(
      { length: count },
      (_, index) => `<Field><Label htmlFor="f${index}">F</Label><Input id="f${index}" /></Field>`
    ).join('')

  describe('nested-card', () => {
    it('reports a contained Card inside another Card', () => {
      const code = [
        `${react('Card, CardHeader, CardTitle')}<Card>`,
        '  <CardHeader><CardTitle>Plan</CardTitle></CardHeader>',
        '  <Card>Usage</Card>',
        '</Card>'
      ].join('\n')

      expect(issuesFor('nested-card', code)).toMatchObject([
        { component: 'Card', line: 4, ruleId: 'nested-card', severity: 'warning' }
      ])
      expect(issuesFor('nested-card', code)[0]?.suggestion).toContain('Card variant="muted"')
      expect(
        issuesFor('nested-card', `${astro('Card')}<Card>\n  <Card variant="interactive">Usage</Card>\n</Card>`, 'astro')
      ).toMatchObject([{ component: 'Card', line: 5 }])
      expect(
        issuesFor('nested-card', '<lumen-card>\n  <lumen-card>Usage</lumen-card>\n</lumen-card>', 'elements')
      ).toMatchObject([{ component: 'Card', line: 2 }])
      expect(
        issuesFor('nested-card', '<div className="ui-card">\n  <div className="ui-card p-4">Usage</div>\n</div>')
      ).toMatchObject([{ line: 2 }])
    })

    it('leaves muted, unstyled, dynamic, sibling, overlaid and unclosed cards alone', () => {
      const card = react('Card, CardContent, CardFooter, Dialog')
      const none = (code: string, framework: LumenFramework = 'react') => {
        expect(issuesFor('nested-card', code, framework)).toEqual([])
      }

      none(`${card}<Card><Card variant="muted">Usage</Card></Card>`)
      none(`${card}<Card><Card variant="unstyled">Usage</Card></Card>`)
      none(`${card}<Card><Card variant={variant}>Usage</Card></Card>`)
      none(`${card}<Card><Card {...props}>Usage</Card></Card>`)
      none(`${card}<Card>Plan</Card>\n<Card>Usage</Card>`)
      none(`${card}<Card><CardContent>Plan</CardContent><CardFooter>Save</CardFooter></Card>`)
      none(`${card}<Card><Dialog aria-label="Plan"><Card>Details</Card></Dialog></Card>`)
      none(`${astro('Card')}<Card><Card variant="muted">Usage</Card></Card>`, 'astro')
      none('<div class="ui-card"><div class="ui-card ui-card--muted">Usage</div></div>', 'elements')
      none('<lumen-card><lumen-card>Usage', 'elements')
    })
  })

  describe('multiple-primary-actions', () => {
    it('reports a second primary action in one group', () => {
      const code = [
        `${react('Button, ButtonGroup')}<ButtonGroup>`,
        '  <Button>Save</Button>',
        '  <Button variant="default">Publish</Button>',
        '  <Button>Share</Button>',
        '</ButtonGroup>'
      ].join('\n')
      const dialog = [
        `${astro('Button, DialogClose, DialogFooter')}<DialogFooter>`,
        '  <DialogClose>Cancel</DialogClose>',
        '  <Button type="submit">Save</Button>',
        '</DialogFooter>'
      ].join('\n')
      const links = [
        `${react('ButtonLink')}<div>`,
        '  <ButtonLink href="/start">Start</ButtonLink>',
        '  <ButtonLink href="/plans" variant="primary">Plans</ButtonLink>',
        '</div>'
      ].join('\n')

      expect(issuesFor('multiple-primary-actions', code)).toMatchObject([
        { component: 'Button', line: 4, ruleId: 'multiple-primary-actions', severity: 'warning' }
      ])
      expect(issuesFor('multiple-primary-actions', dialog, 'astro')).toMatchObject([{ component: 'Button', line: 6 }])
      expect(issuesFor('multiple-primary-actions', links)).toMatchObject([{ component: 'ButtonLink', line: 4 }])
      expect(
        issuesFor(
          'multiple-primary-actions',
          `${react('AppHeader, Button')}<AppHeader actions={<><Button>Invite</Button><Button>Upgrade</Button></>} />`
        )
      ).toMatchObject([{ component: 'Button' }])
      expect(
        issuesFor(
          'multiple-primary-actions',
          '<div>\n  <lumen-button>Save</lumen-button>\n  <lumen-button variant="default">Go</lumen-button>\n</div>',
          'elements'
        )
      ).toMatchObject([{ component: 'Button', line: 3 }])
    })

    it('leaves supporting variants, tones, branches and separate groups alone', () => {
      const button = react('Button, ButtonGroup, CardFooter, DialogFooter')
      const none = (code: string, framework: LumenFramework = 'react') => {
        expect(issuesFor('multiple-primary-actions', code, framework)).toEqual([])
      }

      none(`${button}<ButtonGroup><Button>Save</Button><Button variant="outline">Cancel</Button></ButtonGroup>`)
      none(`${button}<DialogFooter><Button tone="danger">Delete</Button><Button>Keep</Button></DialogFooter>`)
      none(`${button}<div>{editing ? <Button>Save</Button> : <Button>Edit</Button>}</div>`)
      none(`${button}<div>{canSave && <Button>Save</Button>}{canPublish && <Button>Publish</Button>}</div>`)
      none(`${button}<div><Button variant={variant}>Save</Button><Button>Publish</Button></div>`)
      none(`${button}<div><Button {...primary}>Save</Button><Button>Publish</Button></div>`)
      none(`${button}<CardFooter><Button>Save</Button></CardFooter><CardFooter><Button>Save</Button></CardFooter>`)
      none(`${button}<Button>Save</Button><Button>Publish</Button>`)
      none(`${button}<div><Button>Save</Button><p>${'Details. '.repeat(60)}</p><Button>Publish</Button></div>`)
      none(
        `${astro('Button')}<form><Button type="submit">Save</Button><Button variant="ghost">Reset</Button></form>`,
        'astro'
      )
    })
  })

  describe('glass-dense-form', () => {
    const form = react('Card, Dialog, Field, Form, Input, Label, SearchField, Toolbar')

    it('reports glass behind a dense form', () => {
      const nativeForm = [
        `${form}<form>`,
        '  <Field glass><Label htmlFor="a">A</Label><Input id="a" /></Field>',
        '  <input name="b" />',
        '  <textarea name="c"></textarea>',
        '</form>'
      ].join('\n')
      const sheet = [
        `${astro('Input, Select, Sheet, Textarea')}<Sheet glass="strong">`,
        '  <form><Input /><Select /><Textarea /></form>',
        '</Sheet>'
      ].join('\n')
      const elements = [
        '<lumen-card glass>',
        '  <lumen-input></lumen-input><lumen-input></lumen-input><lumen-input></lumen-input>',
        '</lumen-card>'
      ].join('\n')

      expect(issuesFor('glass-dense-form', `${form}<Card glass>\n  ${fields(3)}\n</Card>`)).toMatchObject([
        { component: 'Card', line: 2, ruleId: 'glass-dense-form', severity: 'warning' }
      ])
      expect(issuesFor('glass-dense-form', `${form}<Card glass="subtle">${fields(4)}</Card>`)[0]?.message).toBe(
        'Card glass holds 4 form fields on a translucent surface.'
      )
      expect(issuesFor('glass-dense-form', `${form}<Form glass><Input aria-label="Email" /></Form>`)).toMatchObject([
        { component: 'Form' }
      ])
      expect(issuesFor('glass-dense-form', nativeForm)).toMatchObject([{ component: 'Field', line: 3 }])
      expect(issuesFor('glass-dense-form', sheet, 'astro')).toMatchObject([{ component: 'Sheet', line: 4 }])
      expect(issuesFor('glass-dense-form', elements, 'elements')).toMatchObject([{ component: 'Card', line: 1 }])
    })

    it('leaves short forms, opaque surfaces, dynamic glass and floating controls alone', () => {
      const none = (code: string, framework: LumenFramework = 'react') => {
        expect(issuesFor('glass-dense-form', code, framework)).toEqual([])
      }

      none(`${form}<Card glass>${fields(2)}</Card>`)
      none(`${form}<Card>${fields(5)}</Card>`)
      none(`${form}<Card glass={false}>${fields(3)}</Card>`)
      none(`${form}<Card glass={translucent}>${fields(3)}</Card>`)
      none(`${form}<Dialog glass><input type="hidden" /><input type="submit" /><Input aria-label="Name" /></Dialog>`)
      none(`${form}<Toolbar><Field glass><SearchField aria-label="Search" /></Field></Toolbar>`)
      none(`${form}<Card glass>${fields(3)}`)
      none(`${astro('Card, Input')}<Card glass><Input /><Input /></Card>`, 'astro')
    })
  })

  describe('raw-font-size', () => {
    it('reports literal font sizes in styles, style blocks and arbitrary utilities', () => {
      const issues = issuesFor(
        'raw-font-size',
        [
          '<p style={{ fontSize: 14, lineHeight: 1.4 }}>A</p>',
          "<p style={{ fontSize: '0.875rem' }}>B</p>",
          '<p className="md:text-[15px] text-ink">C</p>',
          '<style>{`.intro { font-size: 1.125em; }`}</style>'
        ].join('\n')
      )
      const astroIssues = issuesFor(
        'raw-font-size',
        '---\n---\n<p style="font-size: 18px">A</p>\n<style>\n  .note { font-size: 12pt }\n</style>',
        'astro'
      )

      expect(issues.map(issue => issue.line)).toEqual([1, 2, 3, 4])
      expect(issues[0]).toMatchObject({ message: 'fontSize: 14 in an inline style bypasses the Lumen type scale.' })
      expect(issues[2]?.message).toBe('md:text-[15px] bypasses the Lumen type scale.')
      expect(issues[0]?.suggestion).toContain('--ui-text-body-leading')
      expect(issues[0]?.suggestion).toContain('Typography variant')
      expect(astroIssues.map(issue => issue.line)).toEqual([3, 5])
      expect(issuesFor('raw-font-size', '<p style="font-size:13px">A</p>', 'elements')).toHaveLength(1)
    })

    it('accepts scale variables, keywords, zero and percentages', () => {
      const code = [
        "<p style={{ fontSize: 'var(--ui-text-body)', lineHeight: 'var(--ui-text-body-leading)' }}>A</p>",
        "<p style={{ fontSize: 'inherit' }}>B</p>",
        '<p style={{ fontSize: 0 }}>C</p>',
        "<p style={{ fontSize: '100%' }}>D</p>",
        '<p style={{ fontSize: size }}>E</p>',
        `<p style={{ fontSize: \`\${size}px\` }}>F</p>`,
        '<p className="text-lg text-[color:var(--ui-brand)] text-[#fff] text-[var(--ui-text-lead)]">G</p>',
        '<p style={{ "--hero-font-size": "18px" }}>H</p>'
      ].join('\n')

      expect(issuesFor('raw-font-size', code)).toEqual([])
      expect(issuesFor('raw-font-size', '---\n---\n<p style="font-size: var(--ui-text-lead)">A</p>', 'astro')).toEqual(
        []
      )
    })
  })

  describe('raw-spacing', () => {
    it('reports literal margins, paddings, gaps and insets', () => {
      const issues = issuesFor(
        'raw-spacing',
        [
          "<div style={{ padding: 16, marginTop: '0.5rem', columnGap: '12px' }}>A</div>",
          '<div className="p-[13px] md:gap-[10px] -mt-[2px]">B</div>',
          '<style>{`.panel { padding-inline: 20px; }`}</style>'
        ].join('\n')
      )
      const astroIssues = issuesFor(
        'raw-spacing',
        '---\n---\n<div style="gap: 8px">A</div>\n<style>\n  .card { padding: 12px 16px; margin: 0 auto; }\n</style>',
        'astro'
      )

      expect(issues.map(issue => issue.line)).toEqual([1, 1, 1, 2, 2, 2, 3])
      expect(issues[0]?.message).toBe('padding: 16 in an inline style bypasses the Lumen spacing scale.')
      expect(issues[0]?.suggestion).toContain('--ui-space-related')
      expect(astroIssues.map(issue => issue.line)).toEqual([3, 5])
      expect(issuesFor('raw-spacing', '<div style="inset: 4px">A</div>', 'elements')).toHaveLength(1)
    })

    it('accepts zero, hairlines, tokens, expressions and other properties', () => {
      const code = [
        "<div style={{ margin: 0, padding: '1px', gap: 'var(--ui-space-md)', width: 320, top: 8 }}>A</div>",
        `<div style={{ paddingTop: \`\${offset}px\`, marginLeft: indent * 2 }}>B</div>`,
        '<div className="p-[1px] p-[0] mt-[calc(var(--ui-space-md)+2px)] w-[13px] p-4 gap-x-[var(--gap)]">C</div>',
        '<div style={{ "--card-padding": "8px" }}>D</div>',
        '<style>{`.padding-box { transition: padding 200ms; }`}</style>',
        '<style>{`@media (min-width: 640px) { .a { margin: 0 } }`}</style>'
      ].join('\n')

      expect(issuesFor('raw-spacing', code)).toEqual([])
      expect(
        issuesFor('raw-spacing', '---\n---\n<div style="padding: var(--ui-space-inset)">A</div>', 'astro')
      ).toEqual([])
    })
  })

  describe('heading-level-skip', () => {
    it('reports a heading that skips a level on the way down', () => {
      const page = [
        '<main>',
        '  <h1>Pricing</h1>',
        '  <section>',
        '    <h3>Pro</h3>',
        '  </section>',
        '  <h2>FAQ</h2>',
        '  <h5>Billing</h5>',
        '</main>'
      ].join('\n')
      const components = [
        `${react('CardTitle, PageHeader')}<div>`,
        '  <PageHeader title="Account" />',
        '  <CardTitle as="h3">Plan</CardTitle>',
        '</div>'
      ].join('\n')
      const fragment = [
        'export const Page = () => (',
        '  <>',
        '    <h1>Pricing</h1>',
        '    <section><h3>Pro</h3></section>',
        '  </>',
        ')'
      ].join('\n')

      expect(issuesFor('heading-level-skip', page)).toMatchObject([
        { line: 4, message: '<h3> follows an h1, skipping h2.', ruleId: 'heading-level-skip', severity: 'warning' },
        { line: 7, message: '<h5> follows an h2, skipping h3 to h4.' }
      ])
      expect(issuesFor('heading-level-skip', components)).toMatchObject([
        { component: 'CardTitle', line: 4, message: 'CardTitle (h3) follows an h1, skipping h2.' }
      ])
      const hero = `${react('Hero, SectionHeader')}<div><Hero title="Lumen" /><SectionHeader headingLevel={4} /></div>`
      const astroPage = '---\n---\n<h2>Plans</h2>\n<div><h4>Pro</h4></div>'
      const elements = '<lumen-page-header heading="Account"></lumen-page-header>\n<H3>Plan</H3>'

      expect(issuesFor('heading-level-skip', hero)).toMatchObject([{ component: 'SectionHeader' }])
      expect(issuesFor('heading-level-skip', fragment)).toMatchObject([{ line: 4 }])
      expect(issuesFor('heading-level-skip', astroPage, 'astro')).toMatchObject([{ line: 4 }])
      expect(issuesFor('heading-level-skip', elements, 'elements')).toMatchObject([{ line: 2 }])
    })

    it('leaves steps, moves back up, unknown levels, templates and other components alone', () => {
      const header = react('CardTitle, SectionHeader, SplitText')
      const none = (code: string, framework: LumenFramework = 'react') => {
        expect(issuesFor('heading-level-skip', code, framework)).toEqual([])
      }

      none('<main><h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><h2>E</h2><h3>F</h3></main>')
      none('<main><h4>A</h4><h1>B</h1><h2>C</h2></main>')
      none(`${header}<main><h1>A</h1><SectionHeader title="B" headingLevel={level} /><h4>C</h4></main>`)
      none(`${header}<main><h1>A</h1><SectionHeader {...section} /><h4>C</h4></main>`)
      none(`${header}<main><h1>A</h1><CardTitle>B</CardTitle><SplitText text="C" /><h2>D</h2></main>`)
      none(`${header}<main><h1>A</h1><CardTitle as="div">B</CardTitle><h2>C</h2></main>`)
      none('<main><h1>A</h1><template><h4>B</h4></template><h2>C</h2></main>', 'elements')
      none('<lumen-section-header heading-level="4"></lumen-section-header><h1>A</h1><h2>B</h2>', 'elements')
      none(
        [
          'export const Page = () => (',
          '  <main><h1>Pricing</h1></main>',
          ')',
          '',
          'const Plan = () => (',
          '  <article><h3>Pro</h3></article>',
          ')'
        ].join('\n')
      )
    })
  })

  describe('excess-motion', () => {
    it('reports the fourth motion component once', () => {
      const reveals = `${react('ScrollReveal')}<main>\n${'  <ScrollReveal>Card</ScrollReveal>\n'.repeat(5)}</main>`
      const mixed = [
        `${astro('Marquee, Parallax, ScrollReveal, SplitText')}<ScrollReveal>A</ScrollReveal>`,
        '<Parallax>B</Parallax>',
        '<Marquee>C</Marquee>',
        '<SplitText text="D" />'
      ].join('\n')

      expect(issuesFor('excess-motion', reveals)).toMatchObject([
        { component: 'ScrollReveal', line: 6, ruleId: 'excess-motion', severity: 'warning' }
      ])
      expect(issuesFor('excess-motion', mixed, 'astro')).toMatchObject([{ component: 'SplitText', line: 7 }])
      expect(
        issuesFor('excess-motion', '<lumen-scroll-reveal></lumen-scroll-reveal>'.repeat(4), 'elements')
      ).toHaveLength(1)
    })

    it('allows up to three motion moments and ignores components from other libraries', () => {
      const motion = react('Marquee, Parallax, ScrollReveal')

      expect(
        issuesFor(
          'excess-motion',
          `${motion}<main><Parallax>A</Parallax><ScrollReveal>B</ScrollReveal><Marquee>C</Marquee></main>`
        )
      ).toEqual([])
      expect(issuesFor('excess-motion', `<main>${'<ScrollReveal>A</ScrollReveal>'.repeat(5)}</main>`)).toEqual([])
    })
  })

  it('keeps the composition and length checks linear on adversarial input', () => {
    const imports = react('Button, Card, Field, Input, ScrollReveal, SectionHeader')
    const fieldGlass = `<form>${'<Field glass>'.repeat(8_000)}${'</Field>'.repeat(8_000)}</form>`
    const skippedHeadings = '<SectionHeader title="A" headingLevel={4} /><h1>A</h1>'.repeat(4_000)
    const inputs: { code: string; framework: LumenFramework }[] = [
      { code: `${imports}${'<Card>'.repeat(8_000)}${'</Card>'.repeat(8_000)}`, framework: 'react' },
      { code: `${imports}<div>${'<Button>Go</Button>'.repeat(8_000)}</div>`, framework: 'react' },
      { code: `${imports}<div>${'<Button>Go</Button>{'.repeat(8_000)}</div>`, framework: 'react' },
      { code: `${imports}<Card glass>${'<Input aria-label="A" />'.repeat(8_000)}</Card>`, framework: 'react' },
      { code: `${imports}${fieldGlass}`, framework: 'react' },
      { code: `${imports}${'<ScrollReveal>A</ScrollReveal>'.repeat(8_000)}`, framework: 'react' },
      { code: `${imports}${skippedHeadings}`, framework: 'react' },
      { code: `<main>${'<h1>A</h1><h3>B</h3>'.repeat(8_000)}</main>`, framework: 'react' },
      { code: '<p>A</p> => '.repeat(20_000), framework: 'react' },
      { code: `${'<div>'.repeat(20_000)}${'</div>'.repeat(20_000)}`, framework: 'elements' },
      { code: `<div style="${'padding:'.repeat(50_000)}">A</div>`, framework: 'elements' },
      { code: `<div style={{ ${"fontSize: '".repeat(30_000)} }}>A</div>`, framework: 'react' },
      { code: `<div style={{ fontSize: '${'1.'.repeat(80_000)}px' }}>A</div>`, framework: 'react' },
      { code: `<div style={{ ${'margin: 2,'.repeat(30_000)} }}>A</div>`, framework: 'react' },
      { code: `<div style="${'a-'.repeat(80_000)}: 4px">A</div>`, framework: 'elements' },
      { code: `<style>${'.a{gap:'.repeat(40_000)}</style>`, framework: 'elements' },
      { code: `<div class="${'md:'.repeat(50_000)}p-[13px]">A</div>`, framework: 'elements' },
      { code: `<div class="text-[${'['.repeat(80_000)}">A</div>`, framework: 'elements' },
      { code: `<div class="p-[${'1px_'.repeat(50_000)}]">A</div>`, framework: 'elements' }
    ]

    for (const { code, framework } of inputs) {
      const started = performance.now()

      validate(code, framework)
      expect(performance.now() - started).toBeLessThan(1_500)
    }
  })
})
