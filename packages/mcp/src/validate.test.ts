import { describe, expect, test as it } from 'vitest'

import type { LumenFramework } from './data.js'
import { type ValidationRuleId, validateCode } from './validate.js'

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

  it('reports the removed glass surface alias', () => {
    expect(
      ruleIds('import { Dialog } from \'@santi020k/lumen-react\'\n<Dialog surface="glass">Body</Dialog>')
    ).toContain('removed-api')
  })

  it('suggests Lumen equivalents for native controls', () => {
    const report = validate(
      '<select name="plan"><option>A</option></select>\n<input type="checkbox" />\n<input type="hidden" />'
    )

    expect(report.issues.map(issue => [issue.ruleId, issue.component])).toEqual([
      ['native-element', 'Select'],
      ['native-element', 'Checkbox']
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

  it('returns readable text with a scope disclaimer', () => {
    const result = validateCode({ code: '<img src="/a.png" />', framework: 'react' })

    expect(result.text).toContain('1 errors')
    expect(result.text).toContain('1:1 error missing-alt')
    expect(result.text).toContain('do not prove rendered accessibility')
  })
})
