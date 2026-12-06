import { describe, expect, test as it } from 'vitest'

import { mergeImportStatements, parseImportStatements, resolveImportStatements } from './imports.js'

describe('parseImportStatements', () => {
  it('joins multi-line imports into one statement each', () => {
    const source = [
      'import {',
      '  DropdownMenu,',
      '  DropdownMenuContent,',
      '  DropdownMenuItem,',
      "} from '@santi020k/lumen-react'",
      "import { useState } from 'react';",
      '',
      'export const Menu = () => null'
    ].join('\n')

    expect(parseImportStatements(source)).toEqual({
      incomplete: false,
      statements: [
        "import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '@santi020k/lumen-react'",
        "import { useState } from 'react';"
      ]
    })
  })

  it('reads side-effect, default, namespace and type imports', () => {
    const source = [
      "import '@santi020k/lumen-react/styles/foundation.css'",
      'import React from "react"',
      "import * as Lumen from '@santi020k/lumen-react'",
      "import type { ButtonProps } from '@santi020k/lumen-react'",
      "import{Button}from'@santi020k/lumen-react'"
    ].join('\n')

    expect(parseImportStatements(source).statements).toEqual(source.split('\n'))
  })

  it('stops at the first line outside an import', () => {
    expect(parseImportStatements("const x = 1\nimport { A } from 'a'")).toEqual({ incomplete: false, statements: [] })
    expect(parseImportStatements("importantValue()\nimport { A } from 'a'").statements).toEqual([])
  })

  it('flags text that ends inside an import', () => {
    expect(parseImportStatements('import {')).toEqual({ incomplete: true, statements: [] })
    expect(parseImportStatements("import { A } from 'a'\nimport {\n  B,")).toEqual({
      incomplete: true,
      statements: ["import { A } from 'a'"]
    })
  })

  it('stays linear on adversarial input', () => {
    const started = performance.now()
    const long = parseImportStatements(`import {\n${'  A,\n'.repeat(50_000)}} from 'a'`)
    const quotes = parseImportStatements(`import ${"'".repeat(200_000)}`)
    const unterminated = parseImportStatements(`import {${' from'.repeat(100_000)}`)

    expect(long.statements).toHaveLength(1)
    expect(quotes.statements).toEqual([])
    expect(unterminated.incomplete).toBe(true)
    expect(performance.now() - started).toBeLessThan(1_500)
  })
})

describe('resolveImportStatements', () => {
  const example = [
    'import {',
    '  DropdownMenu,',
    '  DropdownMenuTrigger',
    "} from '@santi020k/lumen-react'",
    '',
    '<DropdownMenu />'
  ].join('\n')

  it('keeps complete declared imports', () => {
    expect(resolveImportStatements("import { Button } from '@santi020k/lumen-react'", example)).toEqual([
      "import { Button } from '@santi020k/lumen-react'"
    ])
  })

  it('falls back to the example when the declared import was cut after its first line', () => {
    expect(resolveImportStatements('import {', example)).toEqual([
      "import { DropdownMenu, DropdownMenuTrigger } from '@santi020k/lumen-react'"
    ])
  })

  it('keeps what it can when neither source has a complete statement', () => {
    expect(resolveImportStatements('import {', 'const x = 1')).toEqual([])
    expect(resolveImportStatements('', '')).toEqual([])
  })
})

describe('mergeImportStatements', () => {
  it('merges named imports per module in first-seen order', () => {
    expect(
      mergeImportStatements([
        "import { Dialog, DialogContent } from '@santi020k/lumen-react'",
        "import { useState } from 'react'",
        "import { Button, Dialog } from '@santi020k/lumen-react';",
        "import{Toast}from'@santi020k/lumen-react'"
      ])
    ).toEqual([
      "import { Dialog, DialogContent, Button, Toast } from '@santi020k/lumen-react'",
      "import { useState } from 'react'"
    ])
  })

  it('keeps aliases and deduplicates other statements as written', () => {
    expect(
      mergeImportStatements([
        "import '@santi020k/lumen-react/styles/foundation.css'",
        "import type { ButtonProps } from '@santi020k/lumen-react'",
        "import { Icon as LumenIcon } from '@santi020k/lumen-react/icons'",
        "import '@santi020k/lumen-react/styles/foundation.css'",
        '',
        "import type { ButtonProps } from '@santi020k/lumen-react'"
      ])
    ).toEqual([
      "import '@santi020k/lumen-react/styles/foundation.css'",
      "import type { ButtonProps } from '@santi020k/lumen-react'",
      "import { Icon as LumenIcon } from '@santi020k/lumen-react/icons'"
    ])
  })

  it('drops specifiers the filter rejects, and statements left empty', () => {
    expect(
      mergeImportStatements(
        ["import { Dialog, Card } from 'lumen'", "import { Card } from 'lumen'", "import { useState } from 'react'"],
        (module, name) => module !== 'lumen' || name !== 'Card'
      )
    ).toEqual(["import { Dialog } from 'lumen'", "import { useState } from 'react'"])
  })

  it('keeps malformed statements verbatim', () => {
    expect(mergeImportStatements(['import { A from', 'import { B } from x'])).toEqual([
      'import { A from',
      'import { B } from x'
    ])
  })

  it('handles adversarial-length input in linear time', () => {
    const names = Array.from({ length: 2000 }, (_, index) => `Name${index}`)
    const long = `import { ${'{'.repeat(50_000)} } from '${'x'.repeat(50_000)}'`
    const start = performance.now()
    const merged = mergeImportStatements([`import { ${names.join(', ')} } from 'm'`, long, long])

    expect(performance.now() - start).toBeLessThan(500)
    expect(merged).toHaveLength(2)
    expect(merged[0]).toContain('Name1999')
  })
})
