import { readFile } from 'node:fs/promises'

import { beforeAll, describe, expect, it } from 'vitest'

const directory = new URL('../templates/react/operational-records/src/lumen/', import.meta.url)

let source = ''
let stylesheet = ''

const coreImports = (): string[] => {
  const block = /import \{([^}]*)\} from '@santi020k\/lumen-core'/u.exec(source)?.[1] ?? ''

  return block
    .split(',')
    .map(name => name.replace(/^\s*type\s+/u, '').trim())
    .filter(Boolean)
}

beforeAll(async () => {
  source = await readFile(new URL('records-workspace.tsx', directory), 'utf8')
  stylesheet = await readFile(new URL('records-workspace.css', directory), 'utf8')
})

describe('records workspace React example', () => {
  it('exports RecordsWorkspace without required props and imports its stylesheet', () => {
    expect(source).toMatch(/export const RecordsWorkspace = \(\) =>/u)
    expect(source).toContain("import './records-workspace.css'")
  })

  it('builds on the public Lumen packages only', () => {
    const modules = [...source.matchAll(/from '([^']+)'/gu)].map(match => match[1])

    expect(new Set(modules)).toEqual(new Set(['@santi020k/lumen-core', '@santi020k/lumen-react', 'react']))
    expect(source).not.toMatch(/className="ui-/u)
  })

  it('uses the data grid edit helpers for validated paste and undo/redo', () => {
    expect(coreImports()).toEqual(
      expect.arrayContaining([
        'planLumenGridEdit',
        'planLumenGridPaste',
        'applyLumenGridChanges',
        'createLumenGridHistory',
        'recordLumenGridTransaction',
        'undoLumenGridHistory',
        'redoLumenGridHistory'
      ])
    )
    expect(source).toContain("getData('text/plain')")
    // An invalid cell rejects the whole paste.
    expect(source).toContain('if (plan.errors.length > 0) {')
    expect(source).toContain('Nothing changed')
  })

  it('formats currency for the chosen locale', () => {
    expect(coreImports()).toContain('formatLumenCurrencyDraft')
    expect(source).toMatch(/type: 'currency', currency, locale/u)
    expect(source).toMatch(/formatLumenCurrencyDraft\(value, \{ currency, locale \}\)/u)
  })

  it('keeps nested filters in the URL and storage and recovers from invalid input', () => {
    expect(coreImports()).toEqual(
      expect.arrayContaining([
        'readLumenFilterSearchParams',
        'createLumenFilterUrl',
        'saveLumenFilter',
        'loadLumenSavedFilters',
        'storeLumenSavedFilters',
        'findLumenSavedFilter',
        'validateLumenFilter',
        'createLumenFilterPredicate'
      ])
    )
    expect(source).toContain('window.history.replaceState')
    expect(source).toContain('urlRecovered: search.has(filterParam) && !parsed')
    // A cleared filter keeps an explicit marker; only an oversized filter drops the parameter.
    expect(source).toContain("const clearedFilterValue = 'none'")
    expect(source).toContain('search.get(filterParam) === clearedFilterValue')
    expect(source).toMatch(/linkOmitted\s*\?\s*null\s*:/u)
    expect(source).toContain('Remove invalid conditions')
    // The default filter nests a group and uses fixed ids for stable server markup.
    expect(source).toMatch(/createLumenFilterGroup\(\{\s*id: 'health'/u)
  })

  it('resets an uncontrolled filter value when its field or comparison changes, not while typing', () => {
    const editor =
      /<Input\s+\/\/[\s\S]*?key=\{([^\n]+)\}\n[\s\S]*?defaultValue=\{valueText\(condition\.value\)\}/u.exec(source)
    const key = editor?.[1] ?? ''

    // Switching "Revenue equals 5" to "Renewal date equals" must clear the displayed text.
    expect(key).toContain('condition.field')
    expect(key).toContain('condition.operator')
    expect(key).toContain('condition.id')
    // The value is not part of the key, so partial text such as "a, " survives each keystroke.
    expect(key).not.toContain('condition.value')
    // Picking another field clears the stored value as well as the displayed text.
    expect(source).toMatch(/field: value,\s*operator: [^\n]+,\s*value: undefined/u)
    // Applying a saved view remounts the whole editor, so its values load fresh.
    expect(source).toContain('key={filterRevision}')
    expect(source).toMatch(/setFilter\(item\.filter\)\s*setFilterRevision\(revision => revision \+ 1\)/u)
  })

  it('explains rejected row id changes', () => {
    expect(source).toMatch(/rowIdChange: '[^']+'/u)
  })

  it('groups activity by month in an expandable timeline', () => {
    expect(source).toMatch(/<Accordion>[\s\S]*<details[\s\S]*<Timeline>[\s\S]*<TimelineItem/u)
    expect(source).toContain('activity.date.slice(0, 7)')
  })

  it('stacks records with CSS so resizing keeps drafts and focus', () => {
    expect(source).toContain('<Table layout="records"')
    expect(source).not.toMatch(/matchMedia|innerWidth|ResizeObserver|addEventListener\('resize'/u)
    expect(source).toMatch(/useState<Record<string, string>>\(\{\}\)/u)
    expect(stylesheet).toContain('container-type: inline-size')
    expect(stylesheet).toMatch(/@container \(max-width: 40rem\)/u)
  })

  it('keeps the stylesheet small, scoped and token based', () => {
    expect(stylesheet).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(/iu)

    for (const [selector] of stylesheet.matchAll(/^[^\s@/{}][^{]*\{/gmu)) {
      expect(selector).toMatch(/^\.lumen-records-workspace/u)
    }
  })
})
