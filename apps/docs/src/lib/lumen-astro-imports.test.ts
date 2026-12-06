import { readdirSync, readFileSync } from 'node:fs'

import ts from 'typescript'
import { describe, expect, test as it } from 'vitest'

import {
  lumenAstroComponentImports,
  lumenAstroHelperEntries,
  readLumenAstroComponents,
  rewriteLumenAstroImports
} from './lumen-astro-imports'

const components = new Set(['Button', 'Card', 'Dialog'])
const astroPackage = new URL('../../../../packages/astro/', import.meta.url)
const barrelSource = readFileSync(new URL('index.ts', astroPackage), 'utf8')

describe('Lumen Astro barrel imports in the docs', () => {
  it('reads each component the barrel re-exports from its own module', () => {
    expect([
      ...readLumenAstroComponents(
        [
          "export { default as Button } from './components/Button.astro'",
          "export { default as Card } from './components/Card.astro'",
          "export { default as Alias } from './components/Other.astro'",
          "export { normalizeAstroActionErrors } from './forms.ts'"
        ].join('\n')
      )
    ]).toEqual(['Button', 'Card'])
  })

  it('covers every runtime export of the published barrel', () => {
    const barrelComponents = readLumenAstroComponents(barrelSource)
    const componentFiles = new Set(
      readdirSync(new URL('components/', astroPackage))
        .filter(file => file.endsWith('.astro'))
        .map(file => file.slice(0, -'.astro'.length))
    )
    const source = ts.createSourceFile('index.ts', barrelSource, ts.ScriptTarget.Latest)
    const runtimeExports = source.statements.flatMap(statement =>
      ts.isExportDeclaration(statement) &&
      !statement.isTypeOnly &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
        ? statement.exportClause.elements.filter(element => !element.isTypeOnly).map(element => element.name.text)
        : []
    )

    expect(barrelComponents.size).toBeGreaterThan(200)
    expect([...barrelComponents].filter(name => !componentFiles.has(name))).toEqual([])
    expect(
      runtimeExports.filter(name => !barrelComponents.has(name) && !Object.hasOwn(lumenAstroHelperEntries, name))
    ).toEqual([])
  })

  it('imports each named component from its own module', () => {
    expect(
      rewriteLumenAstroImports("import { Button, Card as Panel } from '@santi020k/lumen-astro'\n", components)
    ).toBe(
      "import Button from '@santi020k/lumen-astro/components/Button'; import Panel from '@santi020k/lumen-astro/components/Card';\n"
    )
  })

  it('keeps the line numbers of the code after a multi-line import', () => {
    const code = ['import {', '  Button,', '  Card', "} from '@santi020k/lumen-astro'", 'throw new Error()'].join('\n')
    const rewritten = rewriteLumenAstroImports(code, components)

    expect(rewritten?.split('\n')).toEqual([
      "import Button from '@santi020k/lumen-astro/components/Button'; import Card from '@santi020k/lumen-astro/components/Card';",
      '',
      '',
      '',
      'throw new Error()'
    ])
  })

  it('imports helpers from their subpath and leaves types and unknown names on the barrel', () => {
    expect(
      rewriteLumenAstroImports(
        "import { Dialog, normalizeAstroActionErrors as normalize, type LumenControlIdMap, Future } from '@santi020k/lumen-astro'",
        components
      )
    ).toBe(
      [
        "import Dialog from '@santi020k/lumen-astro/components/Dialog'",
        "import { normalizeAstroActionErrors as normalize } from '@santi020k/lumen-astro/forms'",
        "import { type LumenControlIdMap, Future } from '@santi020k/lumen-astro';"
      ].join('; ')
    )
  })

  it('rewrites every barrel import in a module and keeps the code around them', () => {
    const code = [
      "import { Card } from '@santi020k/lumen-astro'",
      "import Other from './Other.astro'",
      'const label = "x"',
      "import { Button } from '@santi020k/lumen-astro'"
    ].join('\n')

    expect(rewriteLumenAstroImports(code, components)).toBe(
      [
        "import Card from '@santi020k/lumen-astro/components/Card';",
        "import Other from './Other.astro'",
        'const label = "x"',
        "import Button from '@santi020k/lumen-astro/components/Button';"
      ].join('\n')
    )
  })

  it.each([
    ["import '@santi020k/lumen-astro'", 'a side-effect import'],
    ["import * as Lumen from '@santi020k/lumen-astro'", 'a namespace import'],
    ["import Lumen, { Button } from '@santi020k/lumen-astro'", 'a default import'],
    ["import type { Button } from '@santi020k/lumen-astro'", 'a type-only import'],
    ["import { type LumenControlIdMap } from '@santi020k/lumen-astro'", 'type-only specifiers'],
    ["import { Button } from '@santi020k/lumen-astro/runtime'", 'another entry point'],
    ["const sample = `import { Button } from '@santi020k/lumen-astro'`", 'a code sample in a string'],
    ["export { Button } from '@santi020k/lumen-astro'", 'a re-export'],
    ["import { Button } from './local'", 'code without the barrel']
  ])('leaves %s alone (%s)', code => {
    expect(rewriteLumenAstroImports(code, components)).toBeUndefined()
  })

  it('rewrites compiled application modules and leaves the adapter and other files alone', () => {
    const plugin = lumenAstroComponentImports()
    const code = "import { Button } from '@santi020k/lumen-astro'"
    const rewritten = { code: "import Button from '@santi020k/lumen-astro/components/Button';", map: null }

    expect(plugin.enforce).toBe('post')
    expect(plugin.transform(code, '/site/src/pages/index.astro')).toEqual(rewritten)
    expect(plugin.transform(code, '/site/src/components/Island.tsx?v=1')).toEqual(rewritten)
    expect(plugin.transform(code, '/repo/packages/astro/components/Card.astro')).toBeUndefined()
    expect(plugin.transform(code, '/site/src/styles/global.css')).toBeUndefined()
    expect(
      plugin.transform(`export default ${JSON.stringify(code)}`, '/site/src/examples/Button.astro?raw')
    ).toBeUndefined()
  })
})
