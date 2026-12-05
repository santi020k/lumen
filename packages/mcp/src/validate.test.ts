// cspell:words githb serach zq
import { describe, expect, test as it } from 'vitest'

import { type LumenFramework, loadLumenData } from './data.js'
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
        "import { lumenColors, type LumenDateLocale } from '@santi020k/lumen-core'",
        "import type { lumenChart as chart } from '@santi020k/lumen-core/tokens'",
        "import { migrateLumenV2, formatLumenV2Migration } from '@santi020k/lumen'",
        "import { Trash2, Search } from '@santi020k/lumen-react/icons'",
        "import { exportThemeFigmaVariables } from '@santi020k/lumen-core/figma'"
      ].join('\n')
    )

    expect(report.issues.map(issue => [issue.line, issue.column, issue.ruleId, issue.severity])).toEqual([
      [1, 10, 'removed-api', 'error'],
      [1, 28, 'removed-api', 'error'],
      [2, 15, 'removed-api', 'error'],
      [3, 10, 'removed-api', 'error'],
      [3, 26, 'removed-api', 'error'],
      [4, 10, 'removed-api', 'error'],
      [5, 10, 'removed-api', 'error']
    ])
    expect(report.issues.map(issue => issue.suggestion)).toEqual([
      'Import lumenCssColorTokens from @santi020k/lumen-core and use lumenCssColorTokens.light instead.',
      'Import type LumenLocale from @santi020k/lumen-core instead.',
      'Import lumenChartCssColorTokens from @santi020k/lumen-core/tokens and use lumenChartCssColorTokens.light instead.',
      expect.stringContaining('npx @santi020k/lumen@5 migrate v2'),
      expect.stringContaining('lumen_get_migration'),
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

    expect(removed.map(entry => `${entry.module}#${entry.name}`)).toEqual(data.releaseManifest.migration.removedExports)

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
