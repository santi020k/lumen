import { describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import {
  propTranslationFor,
  reactTranslationGuide,
  translatedNames,
  translatedProps,
  translationFor,
  translationText
} from './translations.js'
import { validateCode } from './validate.js'

const data = loadLumenData()

const reactParts = new Set(
  data.components.flatMap(component => (component.frameworkDetails.react.parts ?? []).map(part => part.name))
)

const validate = (code: string) => validateCode({ code, framework: 'react' }).data

describe('translations', () => {
  it('translates only names Lumen does not export', () => {
    const exported = new Set([...data.components.map(component => component.name), ...reactParts])

    expect(translatedNames().filter(name => exported.has(name))).toEqual([])
  })

  it('names real components and props the component lacks', () => {
    const byName = new Map(data.components.map(component => [component.name, component]))

    const problems = translatedProps()
      .filter(key => !key.startsWith('*.'))
      .flatMap(key => {
        const [name = '', prop = ''] = key.split('.')
        const component = byName.get(name)

        if (!component) return [`${key}: no component ${name}`]

        return component.frameworkDetails.react.props.some(entry => entry.name === prop)
          ? [`${key}: ${name} has ${prop}`]
          : []
      })

    expect(problems).toEqual([])
  })

  it('falls back to props any component may lack', () => {
    expect(propTranslationFor('Badge', 'leftIcon')?.use).toContain('child')
    expect(propTranslationFor('Badge', 'variant')).toBeUndefined()
  })

  it('joins the sentence and the example', () => {
    const translation = translationFor('Tab')

    expect(translation).toBeDefined()
    expect(translationText(translation ?? { use: '' })).toBe(
      'Use TabsTrigger inside TabsList. For example: <TabsTrigger value="profile">Profile</TabsTrigger>'
    )
  })

  it('groups names that share a translation in the React guide', () => {
    const guide = reactTranslationGuide()

    expect(guide.some(line => line.startsWith('- TableCaption, TableFooter, TableHead'))).toBe(true)
    expect(guide.join('\n').length).toBeLessThan(6000)
  })
})

describe('lumen_validate with translations', () => {
  it('recognizes React parts and requires a label on IconButton even through an alias', () => {
    const parts = ['TabsContent', 'TableBody', 'TableHeader', 'TableRow', 'DialogDescription', 'IconButton']
    for (const part of parts) expect(reactParts.has(part)).toBe(true)

    const report = validate(
      "import { IconButton as Action } from '@santi020k/lumen-react'\n" +
        'export const View = () => <><Action /><Action aria-label="Save" /></>'
    )
    expect(report.issues.filter(issue => issue.ruleId === 'unknown-component')).toHaveLength(0)
    expect(report.issues.filter(issue => issue.ruleId === 'missing-accessible-name')).toHaveLength(1)
  })

  it('checks compound part availability against the imported adapter in an Astro island', () => {
    const check = (source: string) =>
      validateCode({
        framework: 'astro',
        code: `---\nimport { IconButton as Action } from '${source}'\n---\n<Action aria-label="Save" />`
      }).data.issues.filter(issue => issue.ruleId === 'unknown-component')
    expect(check('@santi020k/lumen-react')).toHaveLength(0)
    expect(check('@santi020k/lumen-astro')).toHaveLength(1)
  })

  it('reports a foreign export once, at the import, with the Lumen form', () => {
    const report = validate(
      [
        "import { Dialog, DialogContent, useTheme } from '@santi020k/lumen-react'",
        '',
        'export const Invite = () => (',
        '  <Dialog open onOpenChange={() => {}} aria-label="Invite">',
        '    <DialogContent>Body</DialogContent>',
        '  </Dialog>',
        ')'
      ].join('\n')
    )

    const issues = report.issues.filter(issue => issue.ruleId === 'unknown-component')

    expect(issues.map(issue => [issue.severity, issue.message])).toEqual([
      ['error', '@santi020k/lumen-react has no DialogContent export.'],
      ['error', '@santi020k/lumen-react has no useTheme export.']
    ])
    expect(issues[0]?.suggestion).toContain('DialogHeader, DialogTitle, DialogBody and DialogFooter')
    expect(issues[1]?.suggestion).toContain('useThemeToggle')
    expect(issues[1]?.suggestion).toContain('onClick={toggleTheme}')
  })

  it('suggests the Lumen form for a foreign tag that was not imported by name', () => {
    const report = validate(
      [
        "import * as Lumen from '@santi020k/lumen-react'",
        '',
        'export const Rows = () => <Lumen.Table><Lumen.TableFooter /></Lumen.Table>'
      ].join('\n')
    )

    expect(report.issues.find(issue => issue.ruleId === 'unknown-component')?.suggestion).toContain('<thead>')
  })

  it('reports props from other libraries with the Lumen prop', () => {
    const report = validate(
      [
        "import { Button, Switch } from '@santi020k/lumen-react'",
        '',
        'export const Row = ({ on, setOn }: { on: boolean; setOn: (on: boolean) => void }) => (',
        '  <>',
        '    <Switch checked={on} onCheckedChange={setOn} aria-label="Alerts" />',
        '    <Button leftIcon={<span />}>New</Button>',
        '  </>',
        ')'
      ].join('\n')
    )

    const props = report.issues.filter(issue => issue.ruleId === 'unknown-prop')

    expect(props.map(issue => issue.message)).toEqual([
      'Switch has no onCheckedChange prop.',
      'Button has no leftIcon prop.'
    ])
    expect(props[0]?.suggestion).toContain('event.currentTarget.checked')
  })

  it('leaves props the component has alone', () => {
    const report = validate(
      [
        "import { Select } from '@santi020k/lumen-react'",
        '',
        'export const Zone = () => <Select aria-label="Zone" options={["UTC"]} onChange={() => {}} />'
      ].join('\n')
    )

    expect(report.issues.filter(issue => issue.ruleId === 'unknown-prop')).toEqual([])
  })
})
