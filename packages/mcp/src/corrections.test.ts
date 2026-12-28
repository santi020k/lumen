// cspell:words buton varient custmer
import { describe, expect, test as it } from 'vitest'

import { editDistance, isPassThroughAttribute, maxCorrectionNameLength, nearestNames } from './corrections.js'
import type { LumenFramework } from './data.js'
import { validateCode } from './validate.js'

const issuesFor = (code: string, framework: LumenFramework = 'react') => validateCode({ code, framework }).data.issues

describe('nearestNames', () => {
  it('measures edits and stops early past the limit', () => {
    expect(editDistance('variant', 'varient')).toBe(1)
    expect(editDistance('button', 'buton')).toBe(1)
    expect(editDistance('dialog', 'sheet')).toBe(3)
    expect(editDistance('a', 'abcdef')).toBe(3)
  })

  it('returns the closest candidates, ignoring case, and never the name itself', () => {
    expect(nearestNames('Buton', ['Badge', 'Button', 'Toast'])).toEqual(['Button'])
    expect(nearestNames('button', ['Button'])).toEqual(['Button'])
    expect(nearestNames('Button', ['Button'])).toEqual([])
    expect(nearestNames('onValueChang', ['onOpenChange', 'onValueChange'])).toEqual(['onValueChange'])
  })

  it('allows one edit for short names so unrelated props never match', () => {
    expect(nearestNames('side', ['size'])).toEqual(['size'])
    expect(nearestNames('tone', ['size'])).toEqual([])
    expect(nearestNames('id', ['as'])).toEqual([])
  })

  it('stays fast and silent on adversarial lengths', () => {
    const long = 'a'.repeat(100_000)

    expect(nearestNames(long, ['a'.repeat(maxCorrectionNameLength)])).toEqual([])
    expect(nearestNames('variant', [long, 'variants'])).toEqual(['variants'])
  })

  it('leaves browser and framework attributes to the browser', () => {
    for (const name of ['aria-label', 'data-state', 'client:load', 'onClick', 'onKeyDownCapture', 'htmlFor', 'width'])
      expect(isPassThroughAttribute(name)).toBe(true)

    for (const name of ['varient', 'onValueChang', 'tone']) expect(isPassThroughAttribute(name)).toBe(false)
  })
})

describe('lumen_validate corrections', () => {
  it('suggests the documented prop for an invented one, with its values', () => {
    const issues = issuesFor(
      'import { Button } from \'@santi020k/lumen-react\'\nexport const Save = () => <Button varient="ghost">Save</Button>'
    )
    const prop = issues.find(issue => issue.ruleId === 'unknown-prop')

    expect(prop).toMatchObject({ component: 'Button', message: 'Button has no varient prop.', severity: 'warning' })
    expect(prop?.suggestion).toContain('Did you mean variant? Rename varient to variant.')
    expect(prop?.suggestion).toContain('"ghost"')
  })

  it('does not report pass-through attributes or documented props', () => {
    const issues = issuesFor(
      [
        "import { Button } from '@santi020k/lumen-react'",
        'export const Save = () => (',
        '  <Button variant="ghost" size="sm" type="submit" data-testid="save" aria-describedby="hint" onClick={save}>',
        '    Save',
        '  </Button>',
        ')'
      ].join('\n')
    )

    expect(issues.filter(issue => issue.ruleId === 'unknown-prop')).toEqual([])
  })

  it('corrects a misspelled component import with where to import it', () => {
    const issue = issuesFor("import { Buton } from '@santi020k/lumen-react'\n<Buton>Save</Buton>").find(
      entry => entry.ruleId === 'unknown-component'
    )

    expect(issue?.suggestion).toBe('Did you mean Button? Import it from @santi020k/lumen-react and render <Button>.')
  })

  it('corrects a misspelled custom element tag', () => {
    const issue = issuesFor('defineLumenElements()\n<lumen-buton>Save</lumen-buton>', 'elements').find(
      entry => entry.ruleId === 'unknown-component'
    )

    expect(issue?.suggestion).toContain('Did you mean <lumen-button>?')
  })

  it('keeps the catalog search hint when nothing is close', () => {
    const issue = issuesFor("import { Gizmo } from '@santi020k/lumen-react'\n<Gizmo />").find(
      entry => entry.ruleId === 'unknown-component'
    )

    expect(issue?.suggestion).toContain('lumen_search')
  })

  it('reports a part rendered after its component closes, with the move that fixes it', () => {
    const issues = issuesFor(
      [
        "import { Tabs, TabsContent, TabsList, TabsTrigger } from '@santi020k/lumen-react'",
        'export const View = () => (',
        '  <>',
        '    <Tabs defaultValue="a">',
        '      <TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList>',
        '    </Tabs>',
        '    <TabsContent value="a">Body</TabsContent>',
        '  </>',
        ')'
      ].join('\n')
    )
    const orphans = issues.filter(issue => issue.ruleId === 'orphan-part')

    expect(orphans).toHaveLength(1)
    expect(orphans[0]).toMatchObject({ component: 'Tabs', line: 7, severity: 'warning' })
    expect(orphans[0]?.suggestion).toContain('Move it inside <Tabs>…</Tabs>')
  })

  it('accepts parts inside their component and parts whose component renders in another file', () => {
    const nested = issuesFor(
      [
        "import { Tabs, TabsContent, TabsList, TabsTrigger } from '@santi020k/lumen-react'",
        'export const View = () => (',
        '  <Tabs defaultValue="a">',
        '    <TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList>',
        '    <TabsContent value="a">Body</TabsContent>',
        '  </Tabs>',
        ')'
      ].join('\n')
    )
    const partsOnly = issuesFor(
      [
        "import { TabsContent } from '@santi020k/lumen-react'",
        'export const Panel = () => <TabsContent value="a">Body</TabsContent>'
      ].join('\n')
    )

    expect(nested.filter(issue => issue.ruleId === 'orphan-part')).toEqual([])
    expect(partsOnly.filter(issue => issue.ruleId === 'orphan-part')).toEqual([])
  })

  it('treats a separate component in the same file as another render tree', () => {
    const issues = issuesFor(
      [
        "import { Tabs, TabsContent } from '@santi020k/lumen-react'",
        'export const View = () => <Tabs defaultValue="a"><Panel /></Tabs>',
        'export const Panel = () => <TabsContent value="a">Body</TabsContent>'
      ].join('\n')
    )

    expect(issues.filter(issue => issue.ruleId === 'orphan-part')).toEqual([])
  })
})
